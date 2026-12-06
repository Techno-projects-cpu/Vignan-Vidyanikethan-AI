
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { reportFor } from "./palette-report.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAINT = path.join(REPO, "assets", "paint");
const MANIFEST = path.join(PAINT, "manifest.json");
const CHECK = process.argv.includes("--check");
const fromIndex = process.argv.indexOf("--from");
const SOURCE_DIR = fromIndex > -1 ? path.resolve(process.argv[fromIndex + 1]) : "";

export const BUDGET = {
  canonicalTotal: 1_200_000,
  canonicalEach: 110_000,
  tileEach: 46_000,
  tileTotal: 620_000,
};

const CANONICAL_WIDTH = 1280;
const TILE_WIDTH = 640;

function convert(args) {
  execFileSync("convert", args, { stdio: "pipe", maxBuffer: 64 * 1024 * 1024 });
}

function size(file) {
  return statSync(file).size;
}

function encode(source, target, width, quality) {
  convert([source, "-resize", `${width}x${width}>`, "-strip", "-quality", String(quality), "-define", "webp:method=6", target]);
}

function encodeAvif(source, target, width, quality) {
  convert([source, "-resize", `${width}x${width}>`, "-strip", "-quality", String(quality), "-define", "heic:speed=4", target]);
}

function dimensions(file) {
  const [w, h] = execFileSync("identify", ["-format", "%w %h", file], { encoding: "utf8" }).trim().split(/\s+/);
  return { width: Number(w), height: Number(h) };
}

function plateNames() {
  return readdirSync(PAINT)
    .filter((name) => name.endsWith(".webp") && !name.includes("-640") && !name.includes("-1280"))
    .map((name) => name.replace(/\.webp$/, ""))
    .sort();
}

function main() {
  let sources = new Map();
  if (SOURCE_DIR) {
    if (!existsSync(SOURCE_DIR)) throw new Error(`no such directory: ${SOURCE_DIR}`);
    for (const name of readdirSync(SOURCE_DIR)) {
      if (!/\.(png|jpe?g)$/i.test(name)) continue;
      sources.set(name.replace(/\.(png|jpe?g)$/i, "").toLowerCase(), path.join(SOURCE_DIR, name));
    }
  }

  if (CHECK) {
    const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
    report(manifest);
    return;
  }

  for (const [name, file] of sources) {
    encode(file, path.join(PAINT, `${name}.webp`), CANONICAL_WIDTH, 52);
  }

  const names = plateNames();
  const plates = [];
  for (const name of names) {
    const canonical = path.join(PAINT, `${name}.webp`);
    if (size(canonical) > 60_000 || dimensions(canonical).width > CANONICAL_WIDTH) {
      encode(canonical, canonical, CANONICAL_WIDTH, 52);
    }
    encode(canonical, path.join(PAINT, `${name}-640.webp`), TILE_WIDTH, 60);
    encodeAvif(canonical, path.join(PAINT, `${name}-1280.avif`), CANONICAL_WIDTH, 42);
    encodeAvif(canonical, path.join(PAINT, `${name}-640.avif`), TILE_WIDTH, 44);

    const { width, height } = dimensions(canonical);
    const palette = reportFor(name);
    plates.push({
      name,
      width,
      height,
      bytes: {
        canonical: size(canonical),
        tileWebp: size(path.join(PAINT, `${name}-640.webp`)),
        canonicalAvif: size(path.join(PAINT, `${name}-1280.avif`)),
        tileAvif: size(path.join(PAINT, `${name}-640.avif`)),
      },
      placeholder: palette.roles[0].hex,
      balance: palette.balance.share,
      ground: palette.balance.within,
    });
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    budget: BUDGET,
    plates,
    totals: {
      canonical: plates.reduce((sum, plate) => sum + plate.bytes.canonical, 0),
      tileWebp: plates.reduce((sum, plate) => sum + plate.bytes.tileWebp, 0),
      tileAvif: plates.reduce((sum, plate) => sum + plate.bytes.tileAvif, 0),
      canonicalAvif: plates.reduce((sum, plate) => sum + plate.bytes.canonicalAvif, 0),
    },
  };
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  report(manifest);
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(0)}KB`;
}

function report(manifest) {
  console.log(`${manifest.plates.length} plates`);
  for (const plate of manifest.plates) {
    console.log(
      `  ${plate.name.padEnd(16)} ${String(plate.width).padStart(5)}px  ` +
        `canon ${kb(plate.bytes.canonical).padStart(7)}  ` +
        `tile ${kb(plate.bytes.tileWebp).padStart(6)} webp / ${kb(plate.bytes.tileAvif).padStart(6)} avif  ` +
        `${plate.ground ? "ground" : "picture"}`,
    );
  }
  const t = manifest.totals;
  console.log(
    `\ntotal  canonical ${kb(t.canonical)} (avif ${kb(t.canonicalAvif)})  ` +
      `tiles ${kb(t.tileWebp)} webp / ${kb(t.tileAvif)} avif`,
  );
  const over = [];
  if (t.canonical > manifest.budget.canonicalTotal) over.push(`canonical total ${kb(t.canonical)} > ${kb(manifest.budget.canonicalTotal)}`);
  if (t.tileAvif > manifest.budget.tileTotal) over.push(`tile total ${kb(t.tileAvif)} > ${kb(manifest.budget.tileTotal)}`);
  for (const plate of manifest.plates) {
    if (plate.bytes.canonical > manifest.budget.canonicalEach) over.push(`${plate.name} canonical ${kb(plate.bytes.canonical)}`);
    if (plate.bytes.tileAvif > manifest.budget.tileEach) over.push(`${plate.name} tile ${kb(plate.bytes.tileAvif)}`);
  }
  if (over.length) {
    console.log(`\nover budget:\n  ${over.join("\n  ")}`);
    process.exitCode = CHECK ? 1 : 0;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
