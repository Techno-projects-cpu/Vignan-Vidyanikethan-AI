import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalOrigin } from "./canonical.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (file) => readFileSync(path.join(root, file), "utf8");
// Read from index.html rather than restated here: when the deploy moves,
// `npm run set-origin` rewrites the pages and this constant follows.
const domain = canonicalOrigin();

test("user-supplied AI mark is a self-contained, scalable vector", () => {
  const mark = read("assets/brand/vignan-ai-mark.svg");
  const icon = read("icons/icon.svg");
  assert.match(mark, /<svg\b[^>]*viewBox=/);
  assert.doesNotMatch(mark, /<rect\b/, "the reusable mark has a transparent background");
  assert.ok((mark.match(/<path\b/g) || []).length >= 5);
  assert.match(icon, /<rect\b[^>]*fill="#fafaf8"/, "the favicon has a contrasting background");
  for (const svg of [mark, icon]) assert.doesNotMatch(svg, /<image\b|(?:href|src)=["']https?:/i);
});

test("favicons and installed-app icons exist with the advertised dimensions", () => {
  const html = read("index.html");
  assert.match(html, /rel="icon" href="\.\/icons\/icon\.svg\?v=124"/);
  assert.match(html, /rel="icon" href="\.\/icons\/icon-48\.png\?v=124"/);
  assert.match(html, /rel="apple-touch-icon" href="\.\/icons\/icon-192\.png\?v=124"/);
  const manifest = JSON.parse(read("manifest.webmanifest"));
  const maskableSizes = manifest.icons.filter((icon) => icon.purpose === "maskable").map((icon) => icon.sizes).sort();
  assert.deepEqual(maskableSizes, ["192x192", "512x512"]);
  for (const icon of manifest.icons) {
    assert.match(icon.src, /\?v=124$/);
    const file = icon.src.replace(/^\.\//, "").split("?")[0];
    assert.ok(existsSync(path.join(root, file)), `${file} exists`);
    if (icon.type === "image/png") {
      const bytes = readFileSync(path.join(root, file));
      assert.equal(bytes.toString("ascii", 1, 4), "PNG");
      const [width, height] = icon.sizes.split("x").map(Number);
      assert.equal(bytes.readUInt32BE(16), width, file);
      assert.equal(bytes.readUInt32BE(20), height, file);
    }
  }
  const favicon = readFileSync(path.join(root, "favicon.ico"));
  assert.equal(favicon.readUInt16LE(2), 1);
  assert.ok(favicon.readUInt16LE(4) >= 3, "legacy favicon contains multiple resolutions");
});

test("crawlable canonical URLs, sitemap and social metadata agree", () => {
  const html = read("index.html");
  const robots = read("robots.txt");
  const sitemap = read("sitemap.xml");
  assert.ok(html.includes(`<link rel="canonical" href="${domain}/">`));
  assert.ok(html.includes(`<meta property="og:url" content="${domain}/">`));
  assert.ok(html.includes(`${domain}/icons/icon-512.png?v=124`));
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, /^Disallow: \/api\/$/m);
  assert.ok(robots.includes(`Sitemap: ${domain}/sitemap.xml`));
  for (const page of ["/", "/privacy", "/terms"]) {
    assert.ok(sitemap.includes(`<loc>${domain}${page}</loc>`));
  }
  for (const page of ["privacy.html", "terms.html"]) {
    assert.ok(read(page).includes(`<link rel="canonical" href="${domain}/${page.replace(/\.html$/, '')}">`));
  }
});

test('visible website logo uses an offline-cached raster asset, with favicon fallback',()=>{
 const html=read('index.html');
 assert.match(html, /class="home-logo"[\s\S]*?<img src="\.\/icons\/icon-192\.png\?v=124"/);
 assert.match(html, /rel="icon" href="\.\/icons\/icon-48\.png\?v=124" type="image\/png"/);
 assert.ok(read('sw.js').includes('./icons/icon-192.png?v=124'));
 for(const page of ['index.html','welcome.html','judge.html']){
  const source=read(page);
  assert.doesNotMatch(source, /<img\b[^>]*src="[^"\n]*icons\/icon\.svg/);
 }
});

test('Start icons are locally bundled and Android download targets the current published preview',()=>{
 const html=read('index.html');
 assert.equal((html.match(/class="start-tool-mark"/g)||[]).length,13);
 // Read the release from the build file rather than typing it here: a hard-coded
 // tag is how the home page came to offer a 2.61.0 APK from a 2.62.3 tree.
 // The Start page used to name a release tag built from package.json, which
 // produced a 404 whenever that release had not been published. It now sends
 // people to the build instructions, so this checks the safer thing: no tag.
 assert.doesNotMatch(html,/releases\/download\/android-preview-v/, 'no link to an unpublished release');
 const sprite=read('assets/icons/study.svg');
 for(const [,id] of html.matchAll(/\/assets\/icons\/study\.svg#([a-z0-9-]+)/g))assert.ok(sprite.includes(`id="${id}"`),id);
 assert.doesNotMatch(sprite,/<script|<image|(?:href|src)=|onload=/i);
 assert.match(read('assets/icons/LICENSE.txt'),/ISC License/);
});
