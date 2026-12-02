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
