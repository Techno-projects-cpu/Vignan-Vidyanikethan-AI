#!/usr/bin/env node
/** Regenerate precache.json for the root-level Vignan Vidyanikethan AI PWA. */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(REPO, "precache.json");
// "docs" is contributor documentation and print artefacts. The worker never
// serves it, so precaching it would only make every student download it once.
// The markdown inside was already skipped by extension; this covers the images
// and anything else that lands there later.
const EXCLUDED_DIRS = new Set(["dist", ".vercel", ".git", ".arena", "node_modules", "android", "server", "supabase", "tools", "tests", "docs", "__pycache__", ".cache"]);
const EXCLUDED_FILES = new Set(["vercel.json",
  "precache.json", ".env", ".env.local", ".env.example", ".gitignore",
  "render.yaml", "package.json", "package-lock.json", "LICENSE", "README.md", "serve.mjs",
]);
const EXCLUDED_EXT = new Set([".log", ".mjs", ".py", ".sql", ".ts", ".yaml", ".yml", ".toml", ".md"]);

async function walk(directory, prefix = "") {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name) || (entry.name.startsWith(".") && entry.name !== ".well-known")) continue;
      files.push(...(await walk(path.join(directory, entry.name), relative)));
    } else if (entry.isFile()) {
      if (EXCLUDED_FILES.has(entry.name)) continue;
      if (entry.name.startsWith(".")) continue;
      if (EXCLUDED_EXT.has(path.extname(entry.name).toLowerCase()) && !relative.startsWith("vendor/pdfjs/")) continue;
      files.push(`./${relative}`);
    }
  }
  return files;
}

// The release number is read from the worker itself. It used to be typed here
// as well, and the two drifted apart on every version bump until a test caught
// it. One source of truth: whatever the worker will cache under is the version.
const swSource = await fs.readFile(path.join(REPO, "sw.js"), "utf8");
const version = Number((swSource.match(/CACHE_NAME = "vignan-vidyanikethan-ai-v(\d+)"/) || [])[1] || 0);
if (!version) throw new Error("Could not read the release version from sw.js");

const files = (await walk(REPO)).sort();
const urls = [...new Set(["./", "./index.html", ...files])];
await fs.writeFile(OUT, `${JSON.stringify({ version, generatedAt: new Date().toISOString(), urls }, null, 2)}\n`);
console.log(`Wrote ${urls.length} URLs to ${path.relative(REPO, OUT)}`);
