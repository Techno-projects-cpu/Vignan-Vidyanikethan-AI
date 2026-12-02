/**
 * Explicit static output: never let npm start/serve.mjs become a Vercel function.
 *
 * Vercel serves files; it does not run `serve.mjs`, so the security headers that
 * server sends never reached the static deployment — while `security.html` said
 * they did. The policy now comes from `js/security-policy.mjs`, which both hosts
 * use: `serve.mjs` sends it at runtime, and `vercel.json` carries it for the
 * static build. That file has to be committed, because Vercel reads it before
 * this build command runs, so the check below refuses to publish a deploy whose
 * committed header has gone stale.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {contentSecurityPolicy} from '../js/security-policy.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const output=path.join(root,'dist');
const manifest=JSON.parse(await fs.readFile(path.join(root,'precache.json'),'utf8'));
await fs.rm(output,{recursive:true,force:true});await fs.mkdir(output,{recursive:true});
const files=new Set(['index.html','precache.json','sw.js']);
for(const entry of manifest.urls){
 const url=new URL(entry,'https://build.invalid/');
 if(url.origin!=='https://build.invalid')throw new Error('External file in static manifest');
 const file=decodeURIComponent(url.pathname).replace(/^\//,'');if(!file)continue;
 if(file.split('/').some(part=>part==='..'||(part.startsWith('.')&&part!=='.well-known'))||/^(?:server|tests|tools|android|supabase|node_modules|dist)\//.test(file)||/^(?:serve\.mjs|package(?:-lock)?\.json|vercel\.json|render\.yaml)$/.test(file))throw new Error('Private file in static manifest');
 files.add(file);
}
for(const file of files){
 const source=path.join(root,file);const actual=await fs.realpath(source);
 if(!actual.startsWith(root))throw new Error('Static file outside project');
 const destination=path.join(output,file);await fs.mkdir(path.dirname(destination),{recursive:true});await fs.copyFile(source,destination);
}

// The committed header must be the policy this tree actually needs. An inline
// script edited without regenerating it would otherwise be blocked in production
// and allowed on Render, which is a difference no test could see after deploy.
const config=JSON.parse(await fs.readFile(path.join(root,'vercel.json'),'utf8'));
const published=(config.headers||[]).flatMap(block=>block.headers||[]).find(header=>/^content-security-policy$/i.test(header.key));
if(!published)throw new Error('vercel.json has no Content-Security-Policy header — run npm run headers');
const expected=contentSecurityPolicy();
if(published.value!==expected)throw new Error('vercel.json CSP is stale — run npm run headers');
console.log(`Security headers verified (CSP ${expected.length} chars).`);
console.log(`Vercel static output: ${files.size} public files in dist (no Node backend).`);
