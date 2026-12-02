/**
 * Response compression.
 *
 * The app ships about 460 kB of text before the service worker is involved. On a
 * phone in a school corridor that is the whole difference between "fast" and
 * "is it broken?", so the server compresses — and, more importantly, these tests
 * prove it does so correctly: the right encoding, the right length, the right
 * Vary header, and never a broken body.
 */

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import test from "node:test";

import { MIN_BYTES, compress, createCompressionCache, isCompressible, pickEncoding } from "../server/compress.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

test("the encoding is negotiated the way browsers ask for it", () => {
  assert.equal(pickEncoding("gzip, deflate, br, zstd"), "br");
  assert.equal(pickEncoding("gzip, deflate"), "gzip");
  assert.equal(pickEncoding(""), "identity");
  assert.equal(pickEncoding(undefined), "identity");
  assert.equal(pickEncoding("identity"), "identity");
  // An explicit refusal is honoured.
  assert.equal(pickEncoding("br;q=0, gzip"), "gzip");
  assert.equal(pickEncoding("gzip;q=0, deflate"), "identity", "deflate does not imply gzip support");
  assert.equal(pickEncoding("br;q=0, gzip;q=0"), "identity");
  // Weights decide between two acceptable encodings.
  assert.equal(pickEncoding("br;q=0.4, gzip;q=0.9"), "gzip");
  assert.equal(pickEncoding("*"), "br");
  assert.equal(pickEncoding("nonsense;q=abc"), "identity");
});

test("only text worth compressing is compressed", () => {
  for (const extension of [".html", ".css", ".js", ".json", ".svg", ".txt", ".webmanifest"]) {
    assert.equal(isCompressible(extension, 5000), true, `${extension} compresses`);
  }
  for (const extension of [".woff2", ".png", ".jpg", ".ico", ".pdf", ".gz"]) {
    assert.equal(isCompressible(extension, 5000), false, `${extension} is already packed`);
  }
  assert.equal(isCompressible(".js", MIN_BYTES - 1), false, "tiny files are left alone");
  assert.equal(isCompressible(".js", MIN_BYTES), true);
});

test("both encodings round-trip to the original bytes", () => {
  const source = Buffer.from("const answer = 42; // ".repeat(400));
  assert.deepEqual(zlib.gunzipSync(compress(source, "gzip")), source);
  assert.deepEqual(zlib.brotliDecompressSync(compress(source, "br")), source);
  assert.deepEqual(compress(source, "identity"), source);
  // Both really save something on repetitive code-like text.
  assert.ok(compress(source, "gzip").length < source.length / 4);
  assert.ok(compress(source, "br").length <= compress(source, "gzip").length);
});

test("the cache is keyed by file, release and encoding", () => {
  const cache = createCompressionCache({ limit: 1024 * 1024 });
  const body = Buffer.from("x".repeat(100));
  assert.equal(cache.get("/app.js", 100, "br"), null);
  cache.set("/app.js", 100, "br", body);
  assert.equal(cache.get("/app.js", 100, "br"), body);
  // A new mtime (a deploy) is a different entry, not a stale hit.
  assert.equal(cache.get("/app.js", 200, "br"), null);
  assert.equal(cache.get("/app.js", 100, "gzip"), null);
  assert.equal(cache.size, 1);
  assert.equal(cache.bytes, 100);
  cache.clear();
  assert.equal(cache.size, 0);
  assert.equal(cache.bytes, 0);
});

test("the cache never grows without limit", () => {
  const cache = createCompressionCache({ limit: 250 });
  cache.set("/a.js", 1, "br", Buffer.alloc(100));
  cache.set("/b.js", 1, "br", Buffer.alloc(100));
  assert.equal(cache.size, 2);
  cache.set("/c.js", 1, "br", Buffer.alloc(100));
  assert.equal(cache.size, 2, "the oldest entry is dropped");
  assert.equal(cache.bytes, 200);
  // A single file larger than the whole cache is simply not stored.
  cache.set("/huge.js", 1, "br", Buffer.alloc(400));
  assert.equal(cache.get("/huge.js", 1, "br"), null);
});

/* --------------------------------------------------------------- live server */

const startServer = async (t) => {
  const child = spawn(process.execPath, ["serve.mjs"], {
    cwd: root,
    env: {
      ...process.env,
      STUDY_AI_HOST: "127.0.0.1",
      STUDY_AI_PORT: "0",
      STUDY_AI_ACCOUNTS_BACKEND: "unavailable",
      STUDY_AI_ALLOWED_ORIGINS: "",
      STUDY_AI_SEARCH_URL: "",
      STUDY_AI_WIKIPEDIA_SEARCH: "false",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stderr.on("data", (chunk) => { output += chunk; });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill("SIGTERM");
      await Promise.race([once(child, "exit"), new Promise((resolve) => setTimeout(resolve, 2000))]);
    }
  });
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Server did not start: ${output}`)), 8000);
    child.stdout.on("data", (chunk) => {
      output += chunk;
      const match = output.match(/running at http:\/\/127\.0\.0\.1:(\d+)\//);
      if (match) { clearTimeout(timer); resolve(Number(match[1])); }
    });
    child.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Server exited ${code}: ${output}`)); });
  });
  return { base: `http://127.0.0.1:${port}` };
};

/** Raw HTTP, so Node's fetch cannot quietly decode the body for us. */
const rawGet = (url, headers = {}) =>
  new Promise((resolve, reject) => {
    const req = request(url, { headers }, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject);
    req.end();
  });

test("a text asset arrives compressed, smaller, and byte-identical once decoded", async (t) => {
  const { base } = await startServer(t);
  const plain = await rawGet(`${base}/js/app.js`, { "Accept-Encoding": "identity" });
  const brotli = await rawGet(`${base}/js/app.js`, { "Accept-Encoding": "br" });
  const gzip = await rawGet(`${base}/js/app.js`, { "Accept-Encoding": "gzip" });

  assert.equal(plain.status, 200);
  assert.equal(plain.headers["content-encoding"], undefined);

  assert.equal(brotli.headers["content-encoding"], "br");
  assert.equal(gzip.headers["content-encoding"], "gzip");
  assert.equal(brotli.headers.vary, "Accept-Encoding", "caches must key on the encoding");

  // Smaller on the wire, and the same file once decoded.
  assert.ok(brotli.body.length < plain.body.length / 2, `${brotli.body.length} vs ${plain.body.length}`);
  assert.deepEqual(zlib.brotliDecompressSync(brotli.body), plain.body);
  assert.deepEqual(zlib.gunzipSync(gzip.body), plain.body);

  // The declared length matches what was actually sent.
  assert.equal(Number(brotli.headers["content-length"]), brotli.body.length);
  const onDisk = readFileSync(path.join(root, "js", "app.js"));
  assert.deepEqual(plain.body, onDisk);
});

test("a page that has no meaningful body is left alone", async (t) => {
  const { base } = await startServer(t);
  const favicon = await rawGet(`${base}/favicon.ico`, { "Accept-Encoding": "br, gzip" });
  if (favicon.status === 200) {
    assert.equal(favicon.headers["content-encoding"], undefined, "binary files are not re-compressed");
  }
  const html = await rawGet(`${base}/`, { "Accept-Encoding": "br" });
  assert.equal(html.status, 200);
  assert.equal(html.headers["content-encoding"], "br", "the page itself is compressed");
  assert.ok(html.body.length < 40000, `index.html over the wire: ${html.body.length} bytes`);
});

test("the security headers survive compression", async (t) => {
  const { base } = await startServer(t);
  const page = await rawGet(`${base}/`, { "Accept-Encoding": "br" });
  assert.ok(page.headers["content-security-policy"], "CSP is still sent");
  assert.equal(page.headers["x-content-type-options"], "nosniff");
  assert.equal(page.headers["content-type"], "text/html; charset=utf-8");
});

test("the server refuses nothing it used to serve", async (t) => {
  const { base } = await startServer(t);
  for (const route of ["/", "/judge", "/privacy", "/styles-next.css?v=1", "/js/viewport.js?v=1"]) {
    const response = await rawGet(`${base}${route}`, { "Accept-Encoding": "br, gzip" });
    assert.equal(response.status, 200, route);
    assert.ok(response.body.length > 0, `${route} has a body`);
  }
  // The blocked directories are still blocked, compressed or not.
  for (const route of ["/serve.mjs", "/tests/", "/.git/config"]) {
    const response = await rawGet(`${base}${route}`, { "Accept-Encoding": "br" });
    assert.ok([403, 404].includes(response.status), `${route} is not served (${response.status})`);
  }
});

test('public HTML URLs redirect to clean addresses preserving queries, which serve real pages', async t=>{
 const {base}=await startServer(t);
 for(const [old,clean] of [['/privacy.html?from=footer','/privacy?from=footer'],['/index.html','/'],['/blog/check-an-ai-answer.html','/blog/check-an-ai-answer']]){
  const response=await fetch(base+old,{redirect:'manual'});
  assert.equal(response.status,308);assert.equal(response.headers.get('location'),clean);
  const page=await fetch(base+clean);assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/text\/html/);
 }
 assert.equal((await fetch(base+'/android/app/src/main/assets/offline.html',{redirect:'manual'})).status,403);
});

test('HTML precache background requests retain their file cache key without a redirect',async t=>{
 const {base}=await startServer(t);
 const page=await fetch(base+'/index.html',{headers:{'Sec-Fetch-Dest':'empty'},redirect:'manual'});
 assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/text\/html/);
});

test('Presentation links use clean route, which serves slides and preserves legacy navigation',async t=>{
 const {base}=await startServer(t);
 const index=await(await fetch(base+'/')).text();
 assert.ok(!index.includes('href="./presentation.html"'));
 assert.match(index,/href="\.\/presentation"/);
 const clean=await fetch(base+'/presentation');assert.equal(clean.status,200);
 assert.match(await clean.text(),/id="present-next"/);
 const legacy=await fetch(base+'/presentation.html?from=old',{redirect:'manual'});
 assert.equal(legacy.status,308);assert.equal(legacy.headers.get('location'),'/presentation?from=old');
});

test('every public HTML page has a working clean route and no local HTML navigation targets',async t=>{
 const {readdirSync,readFileSync}=await import('node:fs');
 const {base}=await startServer(t);
 const ROOT=fileURLToPath(new URL('../',import.meta.url));
 const pages=[...readdirSync(ROOT).filter(f=>f.endsWith('.html')),...readdirSync(path.join(ROOT,'blog')).filter(f=>f.endsWith('.html')).map(f=>'blog/'+f)];
 for(const file of pages){
  const route=file==='index.html'?'/':file.endsWith('/index.html')?'/'+file.replace(/index\.html$/,''):'/'+file.replace(/\.html$/,'');
  const html=readFileSync(path.join(ROOT,file),'utf8');
  for(const [,href] of html.matchAll(/href="([^"]+)"/g)){
   if(!/^https?:/.test(href)||/^https:\/\/vignan[a-z0-9-]*\.onrender\.com\//.test(href))assert.ok(!/\.html(?:[?#]|$)/.test(href),`${file}: stale link ${href}`);
  }
  const response=await fetch(base+route);assert.equal(response.status,200,route);assert.match(response.headers.get('content-type'),/text\/html/);
 }
});

test('all app routes load directly; legacy queries and trailing slashes canonicalise',async t=>{
 const {APP_ROUTES}=await import('../js/shell.js');const {base}=await startServer(t);
 const config=JSON.parse(readFileSync(path.join(root,'vercel.json'),'utf8'));
 const rule=config.rewrites.find(rule=>rule.destination==='/index.html');
 assert.ok(rule);
 for(const [view,route] of Object.entries(APP_ROUTES)){
  const response=await fetch(base+route);assert.equal(response.status,200,route);
  assert.match(await response.text(),/id="view-start"/);
  const legacy=await fetch(base+'/?view='+view+'&ref=friend',{redirect:'manual'});
  assert.equal(legacy.status,308);assert.equal(legacy.headers.get('location'),route+'?ref=friend');
  if(route!=='/'){
   assert.ok(rule.source.includes(route.slice(1)),`Vercel rewrite includes ${route}`);
   const slash=await fetch(base+route+'/',{redirect:'manual'});
   assert.equal(slash.status,308);assert.equal(slash.headers.get('location'),route);
  }
 }
 assert.equal((await fetch(base+'/not-a-screen')).status,404);
});


test("compression never invents gzip support or overrides explicit refusals", () => {
  assert.equal(pickEncoding("deflate"), "identity");
  assert.equal(pickEncoding("br;q=0.5, deflate;q=1"), "br");
  assert.equal(pickEncoding("gzip;q=0, *;q=1, br;q=0"), "identity");
  assert.equal(pickEncoding("x-gzip;q=0, *;q=1, br;q=0"), "identity");
  assert.equal(pickEncoding("gzip;q=0.4, identity;q=1"), "identity");
  assert.equal(pickEncoding("x-gzip"), "gzip");
});
