
export const CACHE_PREFIX = "vignan-vidyanikethan-ai-v";

export function normalizeUrl(url = "") {
  return String(url || "")
    .replace(/^https?:\/\/[^/]+/i, "")
    .replace(/^\.\//, "")
    .replace(/^\/+/, "")
    .replace(/\?.*$/, "")
    .trim();
}

export function summarize({ expected = [], cached = [], critical = [] } = {}) {
  const have = new Set(cached.map(normalizeUrl));
  const required = [...new Set(expected.map(normalizeUrl))].filter(Boolean);
  const missing = required.filter((url) => !have.has(url));
  const missingCritical = [...new Set(critical.map(normalizeUrl))].filter((url) => url && !have.has(url));
  const total = required.length;
  const cachedCount = total - missing.length;
  const ratio = total ? cachedCount / total : 0;
  const ready = total > 0 && missingCritical.length === 0 && ratio >= 0.98;
  return {
    ready,
    total,
    cached: cachedCount,
    missing: missing.slice(0, 12),
    missingCount: missing.length,
    missingCritical,
    ratio,
    summary: total === 0
      ? "Nothing is cached yet. Open the app once while online."
      : ready
        ? `Ready offline: ${cachedCount} of ${total} files cached.`
        : `${missing.length} of ${total} files are missing from the offline cache.`,
  };
}

export function pickCacheName(names = [], version = "") {
  const mine = names.filter((name) => String(name).startsWith(CACHE_PREFIX));
  if (version) {
    const exact = mine.find((name) => name === `${CACHE_PREFIX}${version}`);
    if (exact) return exact;
  }
  return mine.sort().at(-1) || "";
}

export async function runOfflineCheck({ cachesRef = globalThis.caches, version = "", critical = [] } = {}) {
  if (!cachesRef?.keys) {
    return { ...summarize({ expected: [], cached: [], critical }), installed: false, reason: "no-cache-api" };
  }
  try {
    const names = await cachesRef.keys();
    const cacheName = pickCacheName(names, version);
    if (!cacheName) {
      return { ...summarize({ expected: [], cached: [], critical }), installed: false, cacheName: "", reason: "not-installed" };
    }
    const cache = await cachesRef.open(cacheName);
    const requests = await cache.keys();
    const cached = requests.map((request) => (typeof request === "string" ? request : request.url));
    const manifest = await readManifest(cache, cachesRef);
    const report = summarize({ expected: manifest, cached, critical });
    return { ...report, installed: true, cacheName, reason: report.ready ? "" : "incomplete" };
  } catch (error) {
    return { ...summarize({ expected: [], cached: [], critical }), installed: false, reason: error?.message || "error" };
  }
}

async function readManifest(cache, cachesRef) {
  try {
    const hit = await cache.match("./precache.json") || await cache.match("precache.json");
    if (hit) {
      const data = await hit.json();
      return Array.isArray(data?.urls) ? data.urls : [];
    }
  } catch {
  }
  try {
    const response = await globalThis.fetch?.("./precache.json", { cache: "no-store" });
    if (response?.ok) {
      const data = await response.json();
      return Array.isArray(data?.urls) ? data.urls : [];
    }
  } catch {
  }
  return [];
}

export const CRITICAL_FILES = [
  "./",
  "./index.html",
  "./js/app.js",
  "./js/boot.js",
  "./js/ui.js",
  "./sw.js",
  "./styles.css",
];
