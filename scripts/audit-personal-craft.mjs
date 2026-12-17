import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");
const SCREENSHOT_DIR = path.join(os.tmpdir(), "portfolio-craft-qa");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function parseDistHeaders() {
  const headersPath = path.join(DIST_DIR, "_headers");
  if (!fs.existsSync(headersPath)) return {};
  const lines = fs.readFileSync(headersPath, "utf8").split(/\r?\n/);
  const globalHeaders = {};
  let inGlobal = false;
  for (const line of lines) {
    if (line.trim() === "/*") {
      inGlobal = true;
      continue;
    }
    if (/^\S/.test(line)) {
      inGlobal = false;
      continue;
    }
    if (inGlobal && line.trim()) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        const k = line.slice(0, idx).trim();
        const v = line.slice(idx + 1).trim();
        globalHeaders[k] = v;
      }
    }
  }
  return globalHeaders;
}

function startStaticServer() {
  const globalHeaders = parseDistHeaders();
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
    let pathname = decodeURIComponent(reqUrl.pathname);
    if (pathname === "/") pathname = "/index.html";
    const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
    let fullPath = path.join(DIST_DIR, safePath);
    if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      fullPath = path.join(DIST_DIR, "index.html");
    }
    const ext = path.extname(fullPath).toLowerCase();
    const stat = fs.statSync(fullPath);
    const baseHeaders = {
      ...(ext === ".html" ? globalHeaders : {}),
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Accept-Ranges": "bytes",
    };

    const range = req.headers.range;
    if (range && range.startsWith("bytes=")) {
      const [rawStart = "", rawEnd = ""] = range.replace("bytes=", "").split("-");
      let start = 0;
      let end = stat.size - 1;
      if (!rawStart && rawEnd) {
        const suffixLen = Number.parseInt(rawEnd, 10);
        if (Number.isFinite(suffixLen) && suffixLen > 0) {
          start = Math.max(0, stat.size - suffixLen);
        }
      } else {
        start = rawStart ? Number.parseInt(rawStart, 10) : 0;
        end = rawEnd ? Math.min(stat.size - 1, Number.parseInt(rawEnd, 10)) : stat.size - 1;
      }
      if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && start < stat.size) {
        res.writeHead(206, {
          ...baseHeaders,
          "Content-Range": `bytes ${start}-${end}/${stat.size}`,
          "Content-Length": String(end - start + 1),
        });
        fs.createReadStream(fullPath, { start, end }).pipe(res);
        return;
      }
    }

    res.writeHead(200, {
      ...baseHeaders,
      "Content-Length": String(stat.size),
    });
    fs.createReadStream(fullPath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function findChromeBinary() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  for (const cmd of ["google-chrome", "chromium", "chromium-browser"]) {
    try {
      const found = execFileSync("which", [cmd], { encoding: "utf8" }).trim();
      if (found && fs.existsSync(found)) return found;
    } catch {
      // Try next binary candidate.
    }
  }
  const cacheDir = path.join(os.homedir(), ".cache", "ms-playwright");
  if (fs.existsSync(cacheDir)) {
    const entries = fs.readdirSync(cacheDir).sort().reverse();
    for (const entry of entries) {
      const candidates = [
        path.join(cacheDir, entry, "chrome-linux64", "chrome"),
        path.join(cacheDir, entry, "chrome-linux", "chrome"),
        path.join(cacheDir, entry, "chrome-headless-shell-linux64", "chrome-headless-shell"),
      ];
      for (const c of candidates) {
        if (fs.existsSync(c)) return c;
      }
    }
  }
  throw new Error("Could not locate headless Chromium binary.");
}

async function launchChromium() {
  const bin = findChromeBinary();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "craft-audit-chrome-"));
  const proc = spawn(
    bin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );

  const port = await new Promise((resolve, reject) => {
    let stderr = "";
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for DevTools port. stderr=${stderr}`));
    }, 10000);
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
      const m = stderr.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) {
        clearTimeout(timer);
        resolve(Number(m[1]));
      }
    });
    proc.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}). stderr=${stderr}`));
    });
  });

  const targetsRes = await fetch(`http://127.0.0.1:${port}/json/list`);
  const targets = await targetsRes.json();
  const pageTarget = targets.find((t) => t.type === "page") || targets[0];
  if (!pageTarget?.webSocketDebuggerUrl) {
    throw new Error("No DevTools page target found.");
  }

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", () => resolve());
    ws.addEventListener("error", (err) => reject(err));
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();

  ws.addEventListener("message", (evt) => {
    const msg = JSON.parse(String(evt.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method && listeners.has(msg.method)) {
      for (const fn of listeners.get(msg.method)) fn(msg.params);
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const on = (method, fn) => {
    if (!listeners.has(method)) listeners.set(method, []);
    listeners.get(method).push(fn);
  };

  await send("Page.enable");
  await send("Runtime.enable");
  await send("DOM.enable");
  await send("Security.enable");

  return {
    send,
    on,
    close: async () => {
      try {
        ws.close();
      } catch {
        // Ignore close error.
      }
      proc.kill("SIGKILL");
      fs.rmSync(userDataDir, { recursive: true, force: true });
    },
  };
}

async function waitMs(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const AUDIT_EXPRESSION = `(async () => {
  await document.fonts.ready;

  // Poll briefly for video decode readiness
  const video = document.querySelector("video");
  if (video) {
    const deadline = Date.now() + 3000;
    while (Date.now() < deadline && (video.readyState < 2 || video.videoWidth < 960)) {
      await new Promise((r) => setTimeout(r, 80));
    }
  }

  const parseRgb = (str) => {
    const m = str && str.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
    if (!m) return null;
    return {
      r: Number(m[1]),
      g: Number(m[2]),
      b: Number(m[3]),
      a: m[4] !== undefined ? Number(m[4]) : 1,
    };
  };

  const composite = (fg, bg) => {
    const a = fg.a;
    return {
      r: Math.round(fg.r * a + bg.r * (1 - a)),
      g: Math.round(fg.g * a + bg.g * (1 - a)),
      b: Math.round(fg.b * a + bg.b * (1 - a)),
      a: 1,
    };
  };

  const resolveBg = (el) => {
    const chain = [];
    let cur = el;
    const elRect = el.getBoundingClientRect();
    const cx = elRect.left + elRect.width / 2;
    const cy = elRect.top + elRect.height / 2;
    while (cur && cur.nodeType === 1) {
      const bg = parseRgb(getComputedStyle(cur).backgroundColor);
      if (bg && bg.a > 0) chain.push(bg);
      if (cur.parentElement) {
        const siblings = Array.from(cur.parentElement.children);
        const myIdx = siblings.indexOf(cur);
        for (let s = myIdx - 1; s >= 0; s--) {
          const sib = siblings[s];
          const sibCs = getComputedStyle(sib);
          if (sibCs.position === "absolute") {
            const r = sib.getBoundingClientRect();
            if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) {
              const sibBg = parseRgb(sibCs.backgroundColor);
              if (sibBg && sibBg.a > 0) chain.push(sibBg);
            }
          }
        }
      }
      cur = cur.parentElement;
    }
    const htmlBg = parseRgb(getComputedStyle(document.documentElement).backgroundColor) || { r: 246, g: 246, b: 244, a: 1 };
    let acc = { r: htmlBg.r, g: htmlBg.g, b: htmlBg.b, a: 1 };
    for (let i = chain.length - 1; i >= 0; i--) {
      acc = composite(chain[i], acc);
    }
    return acc;
  };

  const relLum = (c) => {
    const chan = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * chan(c.r) + 0.7152 * chan(c.g) + 0.0722 * chan(c.b);
  };

  const contrast = (fg, bg) => {
    const l1 = relLum(fg);
    const l2 = relLum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  const isVisible = (el) => {
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };

  // 1. Banned CupelX colors on global chrome
  const bannedColors = ["201, 75, 53", "243, 240, 232", "184, 165, 106", "23, 32, 31"];
  const chromeNodes = Array.from(
    document.querySelectorAll("body, header, header *, nav, nav *, footer, footer *"),
  );
  const bannedChromeHits = [];
  for (const el of chromeNodes) {
    const cs = getComputedStyle(el);
    const props = [cs.backgroundColor, cs.color, cs.borderTopColor, cs.borderRightColor, cs.borderBottomColor, cs.borderLeftColor];
    for (const p of props) {
      for (const b of bannedColors) {
        if (p.includes(b)) {
          bannedChromeHits.push({ tag: el.tagName, cls: el.className, color: p });
        }
      }
    }
  }

  // 2. Native range / select ban
  const nativeControls = Array.from(document.querySelectorAll("input[type='range'], select")).filter(isVisible).length;

  // 3. Portrait <= 96px
  const portrait = document.querySelector("img[alt='Mohamed Amir']");
  const portraitRect = portrait ? portrait.getBoundingClientRect() : null;

  // 4. Intro copy <= 25 words
  const introViolations = [];
  for (const el of document.querySelectorAll("[data-intro-copy='true']")) {
    const words = (el.textContent || "").trim().split(/\\s+/).filter(Boolean).length;
    if (words > 25) introViolations.push({ words, text: el.textContent });
  }

  // 5. Homepage Anti-Jargon & Word-Budget Gate (with drawers closed)
  const visibleText = (document.body.innerText || "").trim();
  const visibleWordCount = visibleText.split(/\\s+/).filter(Boolean).length;
  const bannedJargon = [
    "PROBE 1",
    "byte:0",
    "0x01",
    "<|DSML|>",
    "<｜DSML｜>",
    "@ref:",
    "IsPassword",
    "DaR95",
    "bps",
    "CBM Base",
    "01 SCOUT",
    "3-VENDOR CRITIC",
    "< 1 ms parse",
    "HTTP 400",
  ];
  const jargonHits = bannedJargon.filter((term) => visibleText.includes(term));

  // 6. Self-hosted Fraunces Italic font check (confirm registered & loaded)
  const frauncesFaceLoaded = Array.from(document.fonts).some(
    (f) => f.family.replace(/["']/g, "") === "Fraunces" && f.style === "italic" && f.status === "loaded",
  );
  const frauncesLoaded = frauncesFaceLoaded && document.fonts.check("italic 600 28px Fraunces");

  // 7. Cinema Video check
  const videoReady = video
    ? { readyState: video.readyState, videoWidth: video.videoWidth, videoHeight: video.videoHeight }
    : null;

  // 8. ZWJ Kashida SVG + Zero Tatweel check
  const kashidaEl = document.querySelector("[data-testid='kashida-word']");
  const kashidaText = kashidaEl?.textContent || "";
  const kashidaOk =
    Boolean(kashidaEl) &&
    kashidaText.includes("\\u200D") &&
    !kashidaText.includes("\\u0640") &&
    Boolean(kashidaEl.querySelector("svg path"));

  // 9. Contrast >= 4.5:1 & tabular-nums & overflow
  const contrastFailures = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const checkedElements = new Set();
  let node;
  while ((node = walker.nextNode())) {
    if (!node.nodeValue || !node.nodeValue.trim()) continue;
    const el = node.parentElement;
    if (!el || checkedElements.has(el) || !isVisible(el)) continue;
    if (el.closest("[aria-hidden='true']")) continue;
    checkedElements.add(el);
    const cs = getComputedStyle(el);
    const fgRaw = parseRgb(cs.color);
    if (!fgRaw) continue;
    const bg = resolveBg(el);
    const fg = fgRaw.a < 1 ? composite(fgRaw, bg) : fgRaw;
    const ratio = contrast(fg, bg);
    if (ratio < 4.5) {
      contrastFailures.push({
        text: (el.textContent || "").trim().slice(0, 48),
        ratio: Number(ratio.toFixed(2)),
        fg: cs.color,
        bg: "rgb(" + bg.r + "," + bg.g + "," + bg.b + ")",
      });
    }
  }

  const nonTabularReadouts = [];
  for (const el of document.querySelectorAll("[data-numeric-readout='true']")) {
    if (!isVisible(el)) continue;
    const fvn = getComputedStyle(el).fontVariantNumeric || "";
    if (!fvn.includes("tabular-nums")) {
      nonTabularReadouts.push((el.textContent || "").trim());
    }
  }

  const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);

  return {
    bannedChromeHits,
    nativeControls,
    portraitHeight: portraitRect ? Math.round(portraitRect.height) : null,
    introViolations,
    visibleWordCount,
    jargonHits,
    frauncesLoaded,
    videoReady,
    kashidaOk,
    contrastFailures,
    nonTabularReadouts,
    overflowPx,
  };
})()`;

async function runAudit() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error("dist/ missing. Run npm run build first.");
  }
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const { server, baseUrl } = await startStaticServer();
  const cdp = await launchChromium();

  const runtimeErrors = [];
  cdp.on("Runtime.consoleAPICalled", (params) => {
    if (params.type === "error") {
      runtimeErrors.push(`console.error: ${JSON.stringify(params.args)}`);
    }
  });
  cdp.on("Runtime.exceptionThrown", (params) => {
    runtimeErrors.push(`exception: ${params.exceptionDetails?.text || "unknown"}`);
  });

  try {
    const viewports = [
      { width: 320, height: 800 },
      { width: 375, height: 812 },
      { width: 768, height: 900 },
      { width: 1440, height: 900 },
    ];
    const themes = ["light", "dark"];

    for (const theme of themes) {
      for (const vp of viewports) {
        await cdp.send("Emulation.setDeviceMetricsOverride", {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 1,
          mobile: vp.width < 768,
        });
        await cdp.send("Page.navigate", { url: `${baseUrl}/?theme=${theme}` });
        await waitMs(550);

        const res = await cdp.send("Runtime.evaluate", {
          expression: AUDIT_EXPRESSION,
          awaitPromise: true,
          returnByValue: true,
        });
        const report = res.result?.value;
        if (!report) throw new Error(`Audit script returned empty on ${theme} ${vp.width}px`);

        const failures = [];
        if (report.bannedChromeHits.length > 0) {
          failures.push(`bannedChromeHits=${JSON.stringify(report.bannedChromeHits.slice(0, 3))}`);
        }
        if (report.nativeControls !== 0) {
          failures.push(`nativeControls=${report.nativeControls}`);
        }
        if (report.portraitHeight === null || report.portraitHeight > 96) {
          failures.push(`portraitHeight=${report.portraitHeight}`);
        }
        if (report.introViolations.length > 0) {
          failures.push(`introViolations=${JSON.stringify(report.introViolations)}`);
        }
        if (report.jargonHits.length > 0) {
          failures.push(`jargonHits=${JSON.stringify(report.jargonHits)}`);
        }
        if (report.visibleWordCount > 245) {
          failures.push(`visibleWordCount=${report.visibleWordCount} (>245)`);
        }
        if (!report.frauncesLoaded) {
          failures.push("frauncesLoaded=false");
        }
        if (!report.videoReady || report.videoReady.readyState < 2 || report.videoReady.videoWidth < 960) {
          failures.push(`videoReady=${JSON.stringify(report.videoReady)}`);
        }
        if (!report.kashidaOk) {
          failures.push("kashidaOk=false");
        }
        if (report.contrastFailures.length > 0) {
          failures.push(`contrastFailures=${JSON.stringify(report.contrastFailures.slice(0, 5))}`);
        }
        if (report.nonTabularReadouts.length > 0) {
          failures.push(`nonTabularReadouts=${JSON.stringify(report.nonTabularReadouts)}`);
        }
        if (report.overflowPx > 1) {
          failures.push(`overflowPx=${report.overflowPx}`);
        }

        console.log(
          `[AUDIT ${theme.toUpperCase()} ${vp.width}px] words=${report.visibleWordCount} fraunces=${report.frauncesLoaded} video=${report.videoReady?.videoWidth}x${report.videoReady?.videoHeight} kashida=${report.kashidaOk} overflow=${report.overflowPx}px contrastFails=${report.contrastFailures.length}`,
        );

        if (failures.length > 0) {
          throw new Error(`Craft audit failed on ${theme} ${vp.width}px: ${failures.join("; ")}`);
        }

        if (vp.width === 1440 || vp.width === 375) {
          if (vp.width === 1440) {
            const foldShot = await cdp.send("Page.captureScreenshot", { format: "png" });
            fs.writeFileSync(
              path.join(SCREENSHOT_DIR, `${theme}-1440-fold.png`),
              Buffer.from(foldShot.data, "base64"),
            );
          }

          const metrics = await cdp.send("Page.getLayoutMetrics");
          const fullShot = await cdp.send("Page.captureScreenshot", {
            format: "png",
            captureBeyondViewport: true,
            clip: {
              x: 0,
              y: 0,
              width: vp.width,
              height: Math.ceil(metrics.cssContentSize.height),
              scale: 1,
            },
          });
          fs.writeFileSync(
            path.join(SCREENSHOT_DIR, `${theme}-${vp.width}.png`),
            Buffer.from(fullShot.data, "base64"),
          );
        }
      }
    }

    // Exercise interactive transitions & overlay stack on 1440px Light
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send("Page.navigate", { url: `${baseUrl}/?theme=light` });
    await waitMs(450);

    // 1. Open CupelX Field Notes sheet, screenshot it, then run interaction checks
    const sheetOpenRes = await cdp.send("Runtime.evaluate", {
      expression: `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const btn = Array.from(document.querySelectorAll("#work-cupelx button")).find((b) => b.textContent?.includes("Field Notes"));
        btn?.click();
        await wait(120);
        const sheet = document.querySelector("[data-testid='engineering-sheet']");
        const hasSvg = Boolean(sheet?.querySelector("svg[role='img']"));
        const pharmaBtn = Array.from(sheet?.querySelectorAll("button") || []).find((b) => b.textContent?.includes("#INV-2604"));
        pharmaBtn?.click();
        let cupelxText = "";
        for (let i = 0; i < 30; i++) {
          await wait(50);
          cupelxText = document.querySelector("[data-testid='cupelx-net-payable']")?.textContent?.trim() || "";
          if (cupelxText === "$0.00") break;
        }
        return { sheetMounted: Boolean(sheet), hasSvg, cupelxText };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    const sheetInfo = sheetOpenRes.result?.value;
    const sheetShot = await cdp.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(
      path.join(SCREENSHOT_DIR, "light-1440-sheet.png"),
      Buffer.from(sheetShot.data, "base64"),
    );

    const interactionResult = await cdp.send("Runtime.evaluate", {
      expression: `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));

        // 2. Escape closes EngineeringSheet cleanly (unmounts from DOM)
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        await wait(80);
        const sheetClosed = document.querySelector("[data-testid='engineering-sheet']") === null;

        // 3. Ctrl+K opens CommandPalette, Escape closes cleanly
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
        await wait(80);
        const paletteOpened = document.querySelector("[data-testid='command-palette']") !== null;
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        await wait(80);
        const paletteClosed = document.querySelector("[data-testid='command-palette']") === null;

        // 4. Mansoub horizon glide updates FY30 debt
        const beforeDebt = document.querySelector("[data-testid='mansoub-fy30-debt']")?.textContent?.trim();
        const mansoubSlider = document.querySelector("#work-mansoub [role='slider']");
        mansoubSlider?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        await wait(80);
        const afterDebt = document.querySelector("[data-testid='mansoub-fy30-debt']")?.textContent?.trim();

        // 5. Forensics optical prism toggle
        const prismBtn = document.querySelector("[data-testid='forensics-prism-toggle']");
        prismBtn?.click();
        await wait(60);
        const forensicsStatus = document.querySelector("[data-testid='forensics-surface-status']")?.textContent?.trim();

        // 6. AmirFlow script morph
        const morphBtn = document.querySelector("[data-testid='amirflow-morph-btn']");
        morphBtn?.click();
        await wait(60);
        const rawScript = document.querySelector("[data-testid='amirflow-script']")?.textContent?.trim() || "";
        morphBtn?.click();
        await wait(60);
        const bilingualScript = document.querySelector("[data-testid='amirflow-script']")?.textContent?.trim() || "";

        // 7. ZWJ Kashida stretch
        const kashidaSvgBefore = Number(document.querySelector("[data-testid='kashida-word'] svg")?.getAttribute("width") || 0);
        const scrubber = document.querySelector("[data-testid='kashida-scrubber']");
        scrubber?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
        await wait(450);
        const kashidaSvgAfter = Number(document.querySelector("[data-testid='kashida-word'] svg")?.getAttribute("width") || 0);

        // 8. Craft Agent .md toggle and back
        const openMdBtn = document.querySelector("[data-testid='craft-open-md']");
        openMdBtn?.click();
        await wait(80);
        const mdVisible = (document.body.textContent || "").includes("Edge Markdown Representation");
        const backBtn = Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Back to Gallery");
        backBtn?.click();
        await wait(80);

        return {
          sheetClosed,
          paletteOpened,
          paletteClosed,
          beforeDebt,
          afterDebt,
          forensicsStatus,
          rawHasArabic: rawScript.includes("ويسبر فلو"),
          bilingualHasLatin: bilingualScript.includes("Wispr Flow"),
          kashidaStretched: kashidaSvgAfter > kashidaSvgBefore,
          mdVisible,
        };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });

    const ix = interactionResult.result?.value;
    console.log("[SHEET]", JSON.stringify(sheetInfo));
    console.log("[INTERACTIONS]", JSON.stringify(ix));
    if (
      !sheetInfo?.sheetMounted ||
      !sheetInfo?.hasSvg ||
      sheetInfo?.cupelxText !== "$0.00" ||
      !ix?.sheetClosed ||
      !ix?.paletteOpened ||
      !ix?.paletteClosed ||
      !ix?.beforeDebt ||
      ix.beforeDebt === ix.afterDebt ||
      ix?.forensicsStatus !== "Tamper Blocked" ||
      !ix?.rawHasArabic ||
      !ix?.bilingualHasLatin ||
      !ix?.kashidaStretched ||
      !ix?.mdVisible
    ) {
      throw new Error(
        `Interactive verification failed: sheet=${JSON.stringify(sheetInfo)} ix=${JSON.stringify(ix)}`,
      );
    }

    if (runtimeErrors.length > 0) {
      throw new Error(`Console/page errors detected: ${runtimeErrors.join(" | ")}`);
    }

    console.log(`audit-personal-craft: ALL 8 VIEWPORTS + INTERACTIONS PASSED. Screenshots in ${SCREENSHOT_DIR}`);
  } finally {
    await cdp.close();
    server.close();
  }
}

runAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
