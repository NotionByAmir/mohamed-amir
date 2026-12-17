import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createServer } from "vite";

const DIST_DIR = path.resolve(process.cwd(), "dist");
const SITE_URL = (process.env.VITE_SITE_URL || "https://mohamed-amir.pages.dev").replace(/\/+$/, "");

function assertNonEmptyFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing static artifact: ${path.relative(process.cwd(), filePath)}`);
  }
  const stat = fs.statSync(filePath);
  if (!stat.isFile() || stat.size === 0) {
    throw new Error(`Empty static artifact: ${path.relative(process.cwd(), filePath)}`);
  }
}

function findWorkers(dir, hits = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.name === "_worker.js") {
      hits.push(fullPath);
    }
    if (entry.isDirectory()) {
      findWorkers(fullPath, hits);
    }
  }
  return hits;
}

function replaceSiteUrlPlaceholders() {
  const targets = [
    "index.html",
    "robots.txt",
    "sitemap.xml",
    "llms.txt",
    "llms-full.txt",
    "agents.json",
  ];
  for (const rel of targets) {
    const fullPath = path.join(DIST_DIR, rel);
    assertNonEmptyFile(fullPath);
    const content = fs.readFileSync(fullPath, "utf8");
    const updated = content.replaceAll("__SITE_URL__", SITE_URL);
    fs.writeFileSync(fullPath, updated, "utf8");
  }
}

function collectInlineScriptHashes(htmlPath) {
  const html = fs.readFileSync(htmlPath, "utf8");
  const hashes = new Set();
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = match[1] ?? "";
    const body = match[2] ?? "";
    if (/\bsrc\s*=/i.test(attrs)) continue;
    if (/application\/ld\+json/i.test(attrs)) continue;
    if (!body.trim()) continue;
    const normalized = body.replace(/\r\n?/g, "\n").replaceAll("\u0000", "\uFFFD");
    const digest = crypto.createHash("sha256").update(normalized, "utf8").digest("base64");
    hashes.add(`'sha256-${digest}'`);
  }
  return [...hashes];
}

async function emitStaticMarkdownAndSchema() {
  const viteServer = await createServer({
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "silent",
  });
  try {
    const mdMod = await viteServer.ssrLoadModule("/src/lib/markdownMirrors.ts");
    const schemaMod = await viteServer.ssrLoadModule("/src/lib/schemaGraph.ts");

    const md = mdMod.renderPortfolioMarkdown(SITE_URL);
    if (typeof md !== "string" || md.trim().length === 0) {
      throw new Error("Empty Markdown mirror rendered.");
    }
    const tokens = mdMod.estimateMarkdownTokens(md);
    if (tokens >= 2800) {
      throw new Error(`Markdown mirror exceeded 2800-token budget (${tokens} tokens).`);
    }
    fs.writeFileSync(path.join(DIST_DIR, "index.md"), `${md}\n`, "utf8");

    const htmlPath = path.join(DIST_DIR, "index.html");
    const rawHtml = fs.readFileSync(htmlPath, "utf8");
    const schemaJson = JSON.stringify(schemaMod.buildSchemaGraph(SITE_URL));
    const updatedHtml = rawHtml.replace("__JSON_LD_GRAPH__", schemaJson);
    fs.writeFileSync(htmlPath, updatedHtml, "utf8");

    return tokens;
  } finally {
    await viteServer.close();
  }
}

function measureGzippedJsBytes() {
  const assetsDir = path.join(DIST_DIR, "assets");
  if (!fs.existsSync(assetsDir)) return 0;
  let totalGz = 0;
  for (const file of fs.readdirSync(assetsDir)) {
    if (!file.endsWith(".js")) continue;
    const buf = fs.readFileSync(path.join(assetsDir, file));
    totalGz += zlib.gzipSync(buf, { level: 9 }).length;
  }
  return totalGz;
}

if (!fs.existsSync(DIST_DIR)) {
  throw new Error("dist/ does not exist. Run vite build first.");
}

assertNonEmptyFile(path.join(DIST_DIR, "index.html"));
assertNonEmptyFile(path.join(DIST_DIR, "favicon.ico"));
assertNonEmptyFile(path.join(DIST_DIR, "favicon-64.png"));
assertNonEmptyFile(path.join(DIST_DIR, "apple-touch-icon.png"));
assertNonEmptyFile(path.join(DIST_DIR, "favicon.svg"));
assertNonEmptyFile(path.join(DIST_DIR, "media/cupelx-cinema-loop.mp4"));
assertNonEmptyFile(path.join(DIST_DIR, "media/cupelx-cinema-poster.webp"));
assertNonEmptyFile(path.join(DIST_DIR, "fonts/cupelx-fraunces-italic-latin.woff2"));
replaceSiteUrlPlaceholders();
const mdTokens = await emitStaticMarkdownAndSchema();

const scriptHashes = collectInlineScriptHashes(path.join(DIST_DIR, "index.html"));
if (scriptHashes.length === 0) {
  throw new Error("Expected inline boot script hash for CSP.");
}
const hashesString = scriptHashes.join(" ");

const distHeadersPath = path.join(DIST_DIR, "_headers");
assertNonEmptyFile(distHeadersPath);
const rawHeaders = fs.readFileSync(distHeadersPath, "utf8");
if (!rawHeaders.includes("__INLINE_SCRIPT_HASHES__")) {
  throw new Error("Expected __INLINE_SCRIPT_HASHES__ placeholder in public/_headers.");
}
fs.writeFileSync(
  distHeadersPath,
  rawHeaders.replace("__INLINE_SCRIPT_HASHES__", hashesString),
  "utf8",
);

const fnSecPath = path.resolve(process.cwd(), "functions/_security-headers.ts");
assertNonEmptyFile(fnSecPath);
const rawFnSec = fs.readFileSync(fnSecPath, "utf8");
fs.writeFileSync(
  fnSecPath,
  rawFnSec.replace(
    /export const INLINE_SCRIPT_HASHES = "[^"]*";/,
    `export const INLINE_SCRIPT_HASHES = "${hashesString}";`,
  ),
  "utf8",
);

const publicRoutesPath = path.resolve(process.cwd(), "public/_routes.json");
assertNonEmptyFile(publicRoutesPath);
fs.copyFileSync(publicRoutesPath, path.join(DIST_DIR, "_routes.json"));

const workerHits = findWorkers(DIST_DIR);
if (workerHits.length > 0) {
  throw new Error(`Unexpected _worker.js in dist/: ${workerHits.join(", ")}`);
}

const jsGzipBytes = measureGzippedJsBytes();
if (jsGzipBytes > 153600) {
  throw new Error(`Client JS gzipped bundle ${jsGzipBytes} bytes exceeds 150 KB (153600 B).`);
}

console.log(
  `finalize-static: SITE_URL=${SITE_URL}, CSP hashes=${scriptHashes.length}, index.md=${mdTokens}t, client JS=${(jsGzipBytes / 1024).toFixed(2)} KB gzipped.`,
);
