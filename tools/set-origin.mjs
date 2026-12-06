
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalOrigin } from "../tests/canonical.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const EXTS = new Set([".html", ".xml", ".txt", ".md", ".mjs", ".json", ".webmanifest"]);

const SKIP_FILES = new Set([
  "vercel.json",
  "serve.mjs",
  "tests/vercel-routing.test.mjs",
  "tests/origin.test.mjs",
  "tools/set-origin.mjs",
  "tools/make-qr.mjs",
  "tools/check-deployed.mjs",
  "qr/index.html",
]);
const SKIP_DIRS = new Set([".git", "node_modules", "server", "supabase", "vendor", ".cache", "__pycache__"]);

const PROJECT_HOST = /https:\/\/vignan[a-z0-9-]*\.onrender\.com/gi;

export function parseArgs(argv) {
  const args = argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const target = args.find((arg) => !arg.startsWith("--")) || "";
  return { target: target.replace(/\/+$/, ""), dryRun };
}

export function validOrigin(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return "";
  }
  if (url.protocol !== "https:") return "";
  if (url.pathname !== "/" || url.search || url.hash) return "";
  return url.origin;
}

async function walk(directory, prefix = "", out = []) {
  const { readdir } = await import("node:fs/promises");
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith(".") && entry.name !== ".well-known") continue;
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      await walk(path.join(directory, entry.name), relative, out);
    } else if (entry.isFile() && EXTS.has(path.extname(entry.name).toLowerCase())) {
      out.push(relative);
    }
  }
  return out;
}

export function rewrite(text, target) {
  let count = 0;
  const next = text.replace(PROJECT_HOST, (found) => {
    if (found === target) return found;
    count += 1;
    return target;
  });
  return { text: next, count };
}

async function main() {
  const { target: raw, dryRun } = parseArgs(process.argv);
  if (!raw) {
    console.error("usage: npm run set-origin -- https://your-site.onrender.com [--dry-run]");
    console.error(`       currently: ${canonicalOrigin(REPO)}`);
    process.exitCode = 2;
    return;
  }
  const target = validOrigin(raw);
  if (!target) {
    console.error(`"${raw}" is not a bare https address. Expected something like https://name.onrender.com`);
    process.exitCode = 2;
    return;
  }

  const files = await walk(REPO);
  const changed = [];
  let total = 0;
  for (const file of files) {
    if (SKIP_FILES.has(file)) continue;
    const absolute = path.join(REPO, file);
    const before = readFileSync(absolute, "utf8");
    const { text, count } = rewrite(before, target);
    if (!count) continue;
    total += count;
    changed.push({ file, count });
    if (!dryRun) writeFileSync(absolute, text);
  }

  if (!changed.length) {
    console.log(`Nothing to do — every absolute address already names ${target}.`);
    return;
  }
  console.log(`${dryRun ? "Would rewrite" : "Rewrote"} ${total} URL${total === 1 ? "" : "s"} in ${changed.length} file${changed.length === 1 ? "" : "s"} to ${target}:`);
  for (const { file, count } of changed.sort((a, b) => b.count - a.count)) {
    console.log(`  ${String(count).padStart(3)}  ${file}`);
  }
  if (dryRun) console.log("\nDry run: nothing was written.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
