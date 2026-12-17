export const INLINE_SCRIPT_HASHES = "'sha256-vXoxbqrsSW8Y+7stU23gBzxF6rVmAtILLMNjPJ6CCZ8='";

export const HTML_SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Content-Security-Policy":
    `default-src 'self'; script-src 'self' ${INLINE_SCRIPT_HASHES}; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`.replace(
      /\s+/g,
      " ",
    ),
};
