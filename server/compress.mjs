
import zlib from "node:zlib";

const COMPRESSIBLE = new Set([
  ".html", ".htm", ".css", ".js", ".mjs", ".json", ".webmanifest",
  ".svg", ".txt", ".xml", ".md", ".map", ".csv",
]);

export const MIN_BYTES = 1024;

const MAX_CACHE_BYTES = 32 * 1024 * 1024;

export function pickEncoding(header = "") {
  const value = String(header || "").toLowerCase();
  if (!value) return "identity";
  const weights = new Map();
  for (const part of value.split(",")) {
    const [name, ...params] = part.trim().split(";");
    const token = name.trim();
    if (!token) continue;
    let quality = 1;
    for (const param of params) {
      const match = param.trim().match(/^q=([0-9.]+)$/);
      if (match) quality = Number(match[1]);
    }
    weights.set(token, Number.isFinite(quality) ? quality : 1);
  }
  const weightOf = (token) => {
    if (weights.has(token)) return weights.get(token);
    return weights.get("*") ?? 0;
  };
  const brotliWanted = typeof zlib.brotliCompressSync === "function" ? weightOf("br") : 0;
  const gzipWanted = weights.has("gzip") ? weights.get("gzip")
    : weights.has("x-gzip") ? weights.get("x-gzip") : weightOf("gzip");
  const identityWanted = weights.get("identity") ?? 0;
  if (identityWanted > Math.max(brotliWanted, gzipWanted)) return "identity";
  if (brotliWanted > 0 && brotliWanted >= gzipWanted) return "br";
  if (gzipWanted > 0) return "gzip";
  return "identity";
}

export function isCompressible(extension = "", size = 0) {
  return COMPRESSIBLE.has(String(extension).toLowerCase()) && size >= MIN_BYTES;
}

export function compress(buffer, encoding) {
  if (encoding === "br") {
    return zlib.brotliCompressSync(buffer, {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 9,
        [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buffer.length,
      },
    });
  }
  if (encoding === "gzip") return zlib.gzipSync(buffer, { level: 9 });
  return buffer;
}

export function createCompressionCache({ limit = MAX_CACHE_BYTES } = {}) {
  const entries = new Map();
  let held = 0;

  const key = (file, mtimeMs, encoding) => `${file}::${mtimeMs}::${encoding}`;

  return {
    get(file, mtimeMs, encoding) {
      const hit = entries.get(key(file, mtimeMs, encoding));
      if (!hit) return null;
      entries.delete(key(file, mtimeMs, encoding));
      entries.set(key(file, mtimeMs, encoding), hit);
      return hit.buffer;
    },

    set(file, mtimeMs, encoding, buffer) {
      if (buffer.length > limit) return;
      const entryKey = key(file, mtimeMs, encoding);
      const existing = entries.get(entryKey);
      if (existing) held -= existing.buffer.length;
      entries.set(entryKey, { buffer, size: buffer.length });
      held += buffer.length;
      while (held > limit && entries.size > 1) {
        const oldest = entries.keys().next().value;
        held -= entries.get(oldest).size;
        entries.delete(oldest);
      }
    },

    get bytes() {
      return held;
    },

    get size() {
      return entries.size;
    },

    clear() {
      entries.clear();
      held = 0;
    },
  };
}
