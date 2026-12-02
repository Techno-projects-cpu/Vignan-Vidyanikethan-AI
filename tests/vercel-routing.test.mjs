import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('Vercel forwards same-origin APIs to the existing Render backend, not static files',()=>{
 const config=JSON.parse(read('vercel.json'));
 assert.equal(config.cleanUrls,true);
 assert.deepEqual(config.rewrites.filter(rule=>rule.source.startsWith('/api/')),[ {source:'/api/:path*',destination:'https://vignan-vidyanikethan-ai-1.onrender.com/api/:path*'}]);
 const server=read('serve.mjs');
 assert.ok(server.includes('https://vignanvidyanikethanai.vercel.app,'));
 assert.ok(server.includes('accountMutation && !csrfAllowed(request)'),'cross-host proxy does not remove CSRF');
});
test('failed primary model cannot silently fall into built-in knowledge',()=>{
 const app=read('js/app.js');
 assert.ok(app.indexOf('Online AI unavailable — no generated answer')<app.indexOf('knowledgeTopicAnswer(effectiveQuery'));
});

test('Vercel publishes explicit static output and routes every screen to the clean root',async()=>{
 const {APP_ROUTES,viewFromUrl}=await import('../js/shell.js');
 const config=JSON.parse(read('vercel.json'));
 assert.equal(config.buildCommand,'node tools/build-vercel.mjs');assert.equal(config.outputDirectory,'dist');assert.equal(config.framework,null);
 for(const route of Object.values(APP_ROUTES).filter(r=>r!=='/'))assert.ok(config.rewrites.some(r=>r.source===route&&r.destination==='/'),route);
 assert.ok(config.redirects.some(r=>r.source==='/ask'&&r.destination==='/ai'));
 assert.equal(viewFromUrl('https://example.org/ask'),'ask');
 assert.equal(viewFromUrl('https://example.org/ask/'),'ask');
 assert.ok(!config.rewrites.some(r=>r.source==='/:path*'),'unknown assets must remain real 404s');
});

test('static build contains the complete shell but never backend, hidden config or credentials',async()=>{
 const {execFileSync}=await import('node:child_process');
 const {existsSync}=await import('node:fs');
 const {fileURLToPath}=await import('node:url');
 execFileSync(process.execPath,['tools/build-vercel.mjs'],{cwd:fileURLToPath(new URL('../',import.meta.url))});
 for(const file of ['index.html','sw.js','precache.json','js/boot.js','js/app.js','assets/icons/study.svg','.well-known/security.txt'])assert.ok(existsSync(new URL('../dist/'+file,import.meta.url)),file);
 for(const file of ['serve.mjs','server','tests','tools','node_modules','.env','.git','.impeccable','package.json'])assert.equal(existsSync(new URL('../dist/'+file,import.meta.url)),false,file);
 assert.doesNotMatch(read('precache.json'),/\.impeccable|\.vercel|\.\/dist\//);
});

test('cached screen navigation recovers from host 404 without swallowing unknown page errors',async()=>{
 const vm=await import('node:vm');
 const cache={match:async key=>key==='./index.html'?new Response('<main>cached workspace</main>'):undefined,put:async()=>{}};
 const context=vm.createContext({URL,Response,fetch:async()=>new Response('host missing',{status:404}),caches:{open:async()=>cache},self:{addEventListener(){},location:{origin:'https://example.org'}}});
 vm.runInContext(read('sw.js'),context);
 for(const path of ['/play','/ask','/ai']){
  context.request={url:'https://example.org'+path};const result=await vm.runInContext('networkFirst(request)',context);
  assert.equal(result.status,200);assert.match(await result.text(),/cached workspace/);
 }
 context.request={url:'https://example.org/not-a-screen'};
 assert.equal((await vm.runInContext('networkFirst(request)',context)).status,404);
});
