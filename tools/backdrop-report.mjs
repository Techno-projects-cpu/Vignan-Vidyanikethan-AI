
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { composite, contrast, luminance, toHex } from "../js/colour.js";
import { GLASS_THEME, auroraHex8, tintHex8 } from "../js/theme-glass.js";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WALLS = path.join(REPO, "assets", "walls");

export const STACK = {
  veil: { hex: GLASS_THEME.bg, alpha: GLASS_THEME.wall.veil },
  fieldAlpha: GLASS_THEME.wall.fieldAlpha,
  sheetAlpha: GLASS_THEME.glass,
};

function sample(file, width = 96, height = 54) {
  const raw = execFileSync("convert", [file, "-resize", `${width}x${height}!`, "-depth", "8", "rgb:-"], {
    maxBuffer: 32 * 1024 * 1024,
  });
  const pixels = [];
  for (let i = 0; i + 2 < raw.length; i += 3) pixels.push(toHex([raw[i], raw[i + 1], raw[i + 2]]));
  return pixels;
}

const alpha8 = (alpha) => Math.round(alpha * 255).toString(16).padStart(2, "0");
const veilHex = `${STACK.veil.hex.replace("#", "")}${alpha8(STACK.veil.alpha)}`;

const FIELD_HEXES = GLASS_THEME.aurora.map((field) => `${field.hex}${alpha8(STACK.fieldAlpha)}`);

const INKS = [
  ["ink", GLASS_THEME.ink, 7],
  ["muted", GLASS_THEME.muted, 4.5],
  ["accent", GLASS_THEME.accent, 4.5],
];

function worstOver(pixels, under) {
  let worst = Infinity;
  for (const pixel of pixels) {
    const value = under(pixel);
    if (value < worst) worst = value;
  }
  return worst;
}

function measure(pixels) {
  const measured = { withSheet: {}, raw: {}, field: {} };
  const fields = FIELD_HEXES;
  for (const [name, ink] of INKS) {
    measured.withSheet[name] = worstOver(pixels, (pixel) => {
      const worstField = fields
        .map((field) => composite(field, pixel))
        .sort((a, b) => luminance(a) - luminance(b))[0];
      const veil = composite(veilHex, worstField);
      return contrast(ink, composite(tintHex8(), veil));
    });
    measured.raw[name] = worstOver(pixels, (pixel) => contrast(ink, pixel));
    measured.field[name] = worstOver(pixels, (pixel) => {
      const worstField = fields
        .map((field) => composite(field, pixel))
        .sort((a, b) => luminance(a) - luminance(b))[0];
      return contrast(ink, composite(veilHex, worstField));
    });
  }
  return measured;
}

const ROOMS = [GLASS_THEME.wall.room];

function run() {
  const check = process.argv.includes("--check");
  const plates = existsSync(WALLS) ? ROOMS.filter((room) => existsSync(path.join(WALLS, `${room}-wide.webp`))) : [];
  if (!plates.length) {
    console.error("No wall found. Expected assets/walls/<room>-wide.webp — run node tools/optimise-walls.mjs");
    process.exit(1);
  }
  const generated = [];
  let failed = 0;
  for (const name of plates) {
    const pixels = sample(path.join(WALLS, `${name}-wide.webp`));
    const measured = measure(pixels);
    const report = {
      plate: name,
      accent: GLASS_THEME.accent,
      stack: {
        veil: `${STACK.veil.hex}${alpha8(STACK.veil.alpha)}`,
        fields: FIELD_HEXES,
        sheet: tintHex8(),
      },
      sheet: {
        ink: Number(measured.withSheet.ink.toFixed(2)),
        muted: Number(measured.withSheet.muted.toFixed(2)),
        accent: Number(measured.withSheet.accent.toFixed(2)),
      },
      raw: {
        ink: Number(measured.raw.ink.toFixed(2)),
        muted: Number(measured.raw.muted.toFixed(2)),
        accent: Number(measured.raw.accent.toFixed(2)),
      },
      measured: true,
    };
    const file = path.join(WALLS, `${name}.backdrop.json`);
    const text = `${JSON.stringify(report, null, 2)}\n`;
    for (const [ink, , floor] of INKS) {
      const value = report.sheet[ink];
      if (value < floor) {
        failed += 1;
        console.error(`  ${name}: ${ink} through the sheet is ${value}:1, below the ${floor}:1 floor`);
      }
    }
    if (check) {
      const committed = existsSync(file) ? readFileSync(file, "utf8") : "";
      if (committed !== text) {
        failed += 1;
        console.error(`  ${name}: assets/walls/${name}.backdrop.json is stale — run node tools/backdrop-report.mjs`);
      }
    } else {
      writeFileSync(file, text);
    }
    generated.push(report);
    console.log(
      `  ${name.padEnd(12)} sheet  ink ${report.sheet.ink.toFixed(1)}:1  muted ${report.sheet.muted.toFixed(1)}:1  ` +
        `accent ${report.sheet.accent.toFixed(1)}:1   raw ink ${report.raw.ink.toFixed(1)}:1`,
    );
  }
  if (failed) {
    console.error(`\n${check ? "STALE" : "TOO THIN"} — ${failed} problem${failed === 1 ? "" : "s"}.`);
    process.exit(1);
  }
  console.log(`\nBACKDROP ${check ? "OK" : "WRITTEN"} — ${generated.length} plates, ${PLATES_NOTE}`);
}

const PLATES_NOTE = "ink clears 7:1 through the sheet over the darkest pixel of the wall";

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run();
