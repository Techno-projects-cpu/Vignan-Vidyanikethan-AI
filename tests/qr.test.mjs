/**
 * The QR posters are shipped files a judge may print, so a silent breakage is
 * expensive: a poster that points at the wrong address, or a matrix that cannot
 * be decoded, is worse than no poster. These tests read the real generated files
 * and check the geometry that makes a code scannable.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildMatrix, posterSvg, qrPng, TARGETS } from "../tools/make-qr.mjs";
import { qrcode } from "../vendor/qr/qrcode.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(fileURLToPath(new URL(path, root)));

/** Decode our own matrix back through an independent reader path. */
function decodeReference(url) {
  const code = qrcode(0, "M");
  code.addData(url);
  code.make();
  return code;
}

test("both addresses have a QR poster, an SVG and a raster", () => {
  assert.equal(TARGETS.length, 2, "the website and the backend");
  const urls = TARGETS.map((target) => target.url);
  assert.ok(urls.some((url) => url.includes("vignanvidyanikethanai.vercel.app")), "the public website is encoded");
  assert.ok(urls.some((url) => url.includes("vignan-vidyanikethan-ai-1.onrender.com")), "the backend is encoded");
  for (const target of TARGETS) {
    for (const suffix of [".svg", ".png", "-poster.png"]) {
      const file = read(`qr/${target.slug}${suffix}`);
      assert.ok(file.length > 500, `${target.slug}${suffix} is a real file`);
    }
  }
});

test("the encoded matrix matches the vendored encoder module for module", () => {
  for (const target of TARGETS) {
    const matrix = buildMatrix(target.url);
    const reference = decodeReference(target.url);
    assert.equal(matrix.count, reference.getModuleCount(), `${target.slug} uses the same version`);
    for (let row = 0; row < matrix.count; row += 1) {
      for (let column = 0; column < matrix.count; column += 1) {
        assert.equal(
          matrix.rows[row][column],
          reference.isDark(row, column),
          `${target.slug} module ${row},${column}`,
        );
      }
    }
  }
});

test("every poster keeps a four-module quiet zone and square modules", () => {
  for (const target of TARGETS) {
    const matrix = buildMatrix(target.url);
    const svg = posterSvg(target, matrix);
    // The white plate behind the symbol is the quiet zone; it must be the
    // symbol's own size, which is (count + 8) modules.
    const plate = svg.match(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="#ffffff"\/>/);
    assert.ok(plate, "the poster draws a white plate behind the symbol");
    const width = Number(plate[3]);
    const height = Number(plate[4]);
    assert.equal(width, height, "the plate is square");
    const moduleSize = width / (matrix.count + 8);
    assert.ok(moduleSize > 4, `modules stay printable at ${moduleSize.toFixed(1)}px`);
    // Dark modules must start exactly one quiet zone in.
    const inked = [...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"\/>/g)]
      .map((match) => match.slice(1, 5).map(Number));
    assert.ok(inked.length > 50, "the symbol has modules drawn");
    const left = Math.min(...inked.map(([x]) => x));
    const top = Math.min(...inked.map(([, y]) => y));
    const expected = Number(plate[1]) + 4 * moduleSize;
    assert.ok(Math.abs(left - expected) < 1, "the first column sits one quiet zone in");
    assert.ok(Math.abs(top - (Number(plate[2]) + 4 * moduleSize)) < 1, "the first row sits one quiet zone in");
  }
});

test("the raster carries the quiet zone too, so it scans from a screen", () => {
  for (const target of TARGETS) {
    const matrix = buildMatrix(target.url);
    const png = qrPng(matrix);
    // PNG signature and IHDR give us the real dimensions.
    assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    assert.equal(width, height, "the raster is square");
    assert.equal(width % (matrix.count + 8), 0, "each module is a whole number of pixels");
  }
});

test("the poster text names the address it encodes", () => {
  for (const target of TARGETS) {
    const svg = posterSvg(target, buildMatrix(target.url));
    const host = new URL(target.url).host;
    assert.ok(svg.includes(host), `${target.slug} prints ${host} under the code`);
    assert.ok(svg.includes("<title>"), "the SVG is labelled for screen readers");
    assert.ok(svg.includes('role="img"'), "and announced as an image");
  }
});

test("the QR page exists, shows both posters and links every download", () => {
  const page = read("qr/index.html").toString("utf8");
  for (const target of TARGETS) {
    // The page must show the poster and offer all three files, or a visitor
    // arrives at a page that cannot print anything.
    for (const suffix of [".svg", ".png", "-poster.png"]) {
      assert.match(page, new RegExp(`href="/qr/${target.slug}${suffix.replace(".", "\\.")}"`), `${target.slug}${suffix} is linked`);
    }
    assert.match(page, new RegExp(`src="/qr/${target.slug}\\.svg"`), `${target.slug} poster is shown on the page`);
    assert.ok(page.includes(target.url), `the page prints the address the ${target.slug} code encodes`);
  }
  assert.match(page, /<link rel="canonical" href="[^"]*\/qr">/, "the canonical address matches where it is served");
});

test("the QR page uses root-absolute paths, because the address has no trailing slash", () => {
  // This page is published at /qr, not /qr/, so a relative "./vignan-website.svg"
  // resolves against / and asks for a file that does not exist. That is exactly
  // what happened the first time: the page went live and every image 404ed.
  const page = read("qr/index.html").toString("utf8");
  const relative = [...page.matchAll(/(?:href|src)="(\.{1,2}\/[^"]*)"/g)].map((match) => match[1]);
  assert.deepEqual(relative, [], "no relative link can drift with the trailing slash");
});

test("the QR page is reachable from the legal index", () => {
  const legal = read("legal.html").toString("utf8");
  assert.match(legal, /href="\.\/qr\/"/, "the legal index links the QR page, so it is not an orphan");
});

test("the QR page and its images reach the published build", () => {
  // The deploy copies what the precache manifest lists, so a file the cache does
  // not know about is a file the website does not have.
  const manifest = JSON.parse(read("precache.json").toString("utf8"));
  const listed = new Set(Array.isArray(manifest) ? manifest : manifest.urls || []);
  for (const path of ["qr/index.html", ...TARGETS.flatMap((target) => [".svg", ".png", "-poster.png"].map((suffix) => `qr/${target.slug}${suffix}`))]) {
    assert.ok(listed.has(`./${path}`), `${path} is in the offline cache and the deploy`);
  }
});
