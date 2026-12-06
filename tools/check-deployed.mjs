
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalOrigin } from "../tests/canonical.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_HOST = canonicalOrigin(REPO);

export function localRelease(root = REPO) {
  const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  const worker = readFileSync(path.join(root, "sw.js"), "utf8");
  const cache = (worker.match(/CACHE_NAME = "vignan-vidyanikethan-ai-v(\d+)"/) || [])[1] || "";
  return { version: pkg.version, cache: cache ? `v${cache}` : "" };
}

export function compareRelease(live, local) {
  const liveVersion = String(live?.version || "");
  const liveCache = String(live?.cache || "");
  const sameVersion = liveVersion === local.version;
  const sameCache = !liveCache || !local.cache || liveCache === local.cache;
  const behind = sameVersion ? "" : describeGap(liveVersion, local.version);
  return {
    ok: sameVersion && sameCache,
    liveVersion,
    localVersion: local.version,
    liveCache,
    localCache: local.cache,
    behind,
    commit: live?.build?.commit || null,
    branch: live?.build?.branch || null,
  };
}

export function describeGap(liveVersion, localVersion) {
  const parse = (value) => String(value || "").split(".").map((part) => Number.parseInt(part, 10) || 0);
  const [liveMajor, liveMinor, livePatch] = parse(liveVersion);
  const [major, minor, patch] = parse(localVersion);
  if (!liveVersion) return "the host reports no version at all";
  if (liveMajor !== major) return `${major - liveMajor} major release(s) behind`;
  if (liveMinor !== minor) return `${minor - liveMinor} minor release(s) behind`;
  if (livePatch !== patch) return `${patch - livePatch} patch release(s) behind`;
  return "the versions match";
}

export function formatReport(result, host) {
  const lines = [];
  lines.push(`host      ${host}`);
  lines.push(`live      ${result.liveVersion || "(none)"}${result.liveCache ? `  ${result.liveCache}` : ""}`);
  lines.push(`this repo ${result.localVersion}${result.localCache ? `  ${result.localCache}` : ""}`);
  if (result.branch || result.commit) {
    lines.push(`built     ${result.branch || "unknown branch"} @ ${result.commit ? result.commit.slice(0, 7) : "unknown commit"}`);
  }
  if (result.ok) {
    lines.push("", "The live site is this repository.");
    return lines.join("\n");
  }
  lines.push("", `The live site is NOT this repository — ${result.behind}.`);
  lines.push(
    "",
    "The code is fine; the deploy is building something else. In the host's dashboard:",
    "  Render → the service → Settings → Build & Deploy → Branch → main, then Manual Deploy.",
    "If the host reports the branch and commit above, that is the branch it built.",
  );
  return lines.join("\n");
}

async function main() {
  const host = (process.argv[2] || process.env.DEPLOY_HOST || DEFAULT_HOST).replace(/\/$/, "");
  let payload;
  try {
    const response = await fetch(`${host}/api/health`, { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
  } catch (error) {
    console.error(`Could not reach ${host}/api/health — ${error.message}`);
    console.error("(A free Render service sleeps; the first request can take a minute. Try again.)");
    process.exit(2);
  }
  const local = localRelease();
  const result = compareRelease({ version: payload.version, cache: "", build: payload.build }, local);
  console.log(formatReport(result, host));
  process.exit(result.ok ? 0 : 1);
}

if (process.argv[1] && process.argv[1].endsWith("check-deployed.mjs")) {
  main();
}
