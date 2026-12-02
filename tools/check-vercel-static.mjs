/** Local built-output regression for configured Vercel rewrites, not a live CDN test. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createServer} from 'node:http';
import {APP_ROUTES} from '../js/shell.js';
const root=new URL('../dist/',import.meta.url);
const config=JSON.parse(await fs.readFile(new URL('../vercel.json',import.meta.url),'utf8'));
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://local');const route=url.pathname;
  const redirect=config.redirects.find(r=>r.source===route.replace(/\/$/,''));
  if(redirect){res.writeHead(308,{Location:redirect.destination+url.search}).end();return;}
  if(route.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'}).end(JSON.stringify({error:'Test server has no live backend'}));return;}
  const rewrite=config.rewrites.find(r=>r.source===route.replace(/\/$/,''));
  let file=(rewrite?rewrite.destination:route).replace(/^\//,'')||'index.html';
  if(file.includes('..')||file.startsWith('.')){res.writeHead(404).end();return;}
  let data;try{data=await fs.readFile(new URL(file,root));}catch{if(!path.extname(file)){file+='.html';data=await fs.readFile(new URL(file,root));}else throw new Error('missing');}
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(data);
 }catch{res.writeHead(404).end('Not found');}
});
await new Promise(resolve=>server.listen(0,'0.0.0.0',resolve));
const origin=`http://127.0.0.1:${server.address().port}`;
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const {default:chromium}=await import(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
let browser;
try{
 for(const route of Object.values(APP_ROUTES)){
  const response=await fetch(origin+route);assert.equal(response.status,200,route);assert.match(await response.text(),/id="view-start"/);
 }
 assert.equal((await fetch(origin+'/missing.js')).status,404);
 assert.equal((await fetch(origin+'/ask',{redirect:'manual'})).headers.get('location'),'/ai');
 browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:'shell'});
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.evaluateOnNewDocument(()=>localStorage.setItem('vignan.firstRun.v3','done'));
 await page.setViewport({width:768,height:1024});
 await page.goto(origin+'/play',{waitUntil:'networkidle0'});
 await page.evaluate(()=>document.querySelector('#startup-skip')?.click());
 await page.waitForFunction(()=>!document.querySelector('#gate-guest-button').disabled);await page.click('#gate-guest-button');
 await page.waitForFunction(()=>!document.body.classList.contains('auth-locked')&&document.body.dataset.view==='play');
 for(const [route,view] of [['/play','play'],['/ask','ask'],['/ai','ask']]){
  const response=await page.goto(origin+route,{waitUntil:'networkidle0'});assert.equal(response.status(),200);
  await page.waitForFunction(view=>document.body.dataset.view===view&&!document.body.classList.contains('auth-locked'),{},view);
  const reloaded=await page.reload({waitUntil:'networkidle0'});assert.equal(reloaded.status(),200);
  await page.waitForFunction(view=>document.body.dataset.view===view&&!document.body.classList.contains('auth-locked'),{},view);
 }
 assert.equal(new URL(page.url()).pathname,'/ai');assert.deepEqual(errors,[]);
 console.log('PASS: built static output serves all13screens; /play /ask /ai direct-load+reload render; /ask aliases /ai; missing assets remain404; no page errors. Local rewrite harness, not live Vercel.');
}finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
