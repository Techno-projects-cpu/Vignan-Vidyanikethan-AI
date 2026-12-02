/**
 * The Content-Security-Policy, in one place, for both hosts that serve it.
 *
 * This policy used to live only inside `serve.mjs`, so the Render deployment
 * sent it and the Vercel static deployment sent nothing — while `security.html`
 * told every reader that "the app sends strict security headers". That was true
 * of one address and false of the one the QR code and the APK point at.
 *
 * Keeping it here means the two hosts cannot drift: `serve.mjs` sends it at
 * runtime, `tools/build-vercel.mjs` writes the same string into the generated
 * `vercel.json`, and `tests/csp.test.mjs` fails the build if the published
 * header ever stops matching the served one.
 */

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_ROOT = fileURLToPath(new URL("../", import.meta.url));

/**
 * The address of every service the browser is allowed to talk to.
 *
 * Until 2.32.0 `connect-src` was `https: http: wss: ws:` — which is to say, any
 * address at all. A policy that permits everything is not a policy; it turns a
 * cross-site-scripting bug from "the attacker can read this page" into "the
 * attacker can send this page's contents anywhere". The list below is the app's
 * actual traffic: the model providers a student may key in, the search fallbacks,
 * the model files WebLLM downloads once, Wikipedia, and the deployment's own
 * Supabase project. Anything else is refused by the browser, not by our judgement.
 */
export const BROWSER_CONNECT_SOURCES = [
  // Model providers the app can call directly, with the student's own key.
  "https://api.openai.com",
  "https://api.anthropic.com",
  "https://api.groq.com",
  "https://api.mistral.ai",
  "https://api.cohere.ai",
  "https://api.deepseek.com",
  "https://api.together.xyz",
  "https://openrouter.ai",
  "https://generativelanguage.googleapis.com",
  "https://api.cloudflare.com",
  "https://api.arena.ai",
  // A local model server the student runs on their own machine, and the two
  // ports the app documents for it.
  "http://localhost:11434",
  "http://127.0.0.1:11434",
  "http://localhost:1234",
  "http://127.0.0.1:1234",
  // Model files for the keyless on-device engine, fetched once, then cached.
  "https://huggingface.co",
  "https://cdn-lfs.huggingface.co",
  "https://cdn-lfs-us-1.hf.co",
  "https://raw.githubusercontent.com",
  // Search fallbacks and the reference shelf.
  "https://en.wikipedia.org",
  "https://*.wikipedia.org",
  "https://api.duckduckgo.com",
];

/**
 * The Supabase project's own origins, read from the deployment's environment.
 * Returns nothing when no project is configured, rather than guessing a host.
 */
export function supabaseConnectSource(supabaseUrl = process.env.STUDY_AI_SUPABASE_URL) {
  try {
    const host = new URL(supabaseUrl).host;
    return host ? [`https://${host}`, `wss://${host}`] : [];
  } catch {
    return [];
  }
}

/**
 * A hash for every inline `<script>` in the pages we serve.
 *
 * The app paints the saved theme before the first frame from a tiny inline
 * script, and the reading pages carry JSON-LD. Both are legitimate; neither
 * needs `unsafe-inline`, which would throw away most of the value of having a
 * policy at all. Instead each page's inline scripts are hashed and the hashes
 * are listed, so an injected tag is refused while our own tags run. Only HTML in
 * the repository is scanned.
 */
export function inlineScriptHashes(root = DEFAULT_ROOT) {
  const hashes = new Set();
  const walk = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === "vendor") continue;
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!entry.name.endsWith(".html")) continue;
      const html = readFileSync(full, "utf8");
      for (const [, attributes, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
        if (/\bsrc\s*=/.test(attributes)) continue;
        if (!body.trim()) continue;
        hashes.add(`'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
      }
    }
  };
  walk(root);
  return [...hashes].sort();
}

/** The full policy string. `root` exists so tests can pin a fixture tree. */
export function contentSecurityPolicy({ root = DEFAULT_ROOT, supabaseUrl } = {}) {
  const hashes = inlineScriptHashes(root);
  const connect = ["'self'", ...BROWSER_CONNECT_SOURCES, ...supabaseConnectSource(supabaseUrl)];
  return [
    "default-src 'self'",
    // Our own bundles, the on-device engine's WebAssembly, and the hashes of the
    // genuinely inline scripts. No 'unsafe-inline', no eval.
    `script-src 'self' 'wasm-unsafe-eval' ${hashes.join(" ")}`.trim(),
    // Inline *style* is unavoidable in a theme gallery (a swatch is set from
    // data); it cannot execute anything, so this one is a real, bounded exception.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data: blob:",
    `connect-src ${connect.join(" ")}`,
    "worker-src 'self' blob:",
    "media-src 'self' data: blob:",
    "frame-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // Framing stays open on purpose: the live preview embeds this page in an
    // iframe. Clickjacking is bounded by CSRF tokens and the same-origin check on
    // every mutation. No frame directive is emitted here at all, and the reason is
    // written down in docs/THREAT-MODEL.md.
    "upgrade-insecure-requests",
  ].join("; ");
}
