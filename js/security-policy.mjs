
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_ROOT = fileURLToPath(new URL("../", import.meta.url));

export const BROWSER_CONNECT_SOURCES = [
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
  "http://localhost:11434",
  "http://127.0.0.1:11434",
  "http://localhost:1234",
  "http://127.0.0.1:1234",
  "https://huggingface.co",
  "https://cdn-lfs.huggingface.co",
  "https://cdn-lfs-us-1.hf.co",
  "https://raw.githubusercontent.com",
  "https://en.wikipedia.org",
  "https://*.wikipedia.org",
  "https://api.duckduckgo.com",
];

export function supabaseConnectSource(supabaseUrl = process.env.STUDY_AI_SUPABASE_URL) {
  try {
    const host = new URL(supabaseUrl).host;
    return host ? [`https://${host}`, `wss://${host}`] : [];
  } catch {
    return [];
  }
}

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

export function contentSecurityPolicy({ root = DEFAULT_ROOT, supabaseUrl } = {}) {
  const hashes = inlineScriptHashes(root);
  const connect = ["'self'", ...BROWSER_CONNECT_SOURCES, ...supabaseConnectSource(supabaseUrl)];
  return [
    "default-src 'self'",
    `script-src 'self' 'wasm-unsafe-eval' ${hashes.join(" ")}`.trim(),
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
    "upgrade-insecure-requests",
  ].join("; ");
}
