// Local interaction latency, not internet latency. Hardware/browser-dependent.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const {default:chromium}=await import(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:'shell'});
try{
 const page=await browser.newPage(),errors=[];let requests=0;
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/games/'))requests++;});page.on('dialog',d=>d.accept());
 await page.evaluateOnNewDocument(()=>{
  localStorage.setItem('vignan.firstRun.v3','done');window.workerCount=0;
  const NativeWorker=window.Worker;window.Worker=class extends NativeWorker{constructor(...args){super(...args);if(String(args[0]).includes("solo-chess-worker"))window.workerCount++;}};
 });
 await page.setViewport({width:768,height:1024});
 await page.goto(process.env.CHAT_URL||'http://localhost:4173/',{waitUntil:'networkidle0'});
 await page.evaluate(()=>document.querySelector('#startup-skip')?.click());await page.waitForFunction(()=>!document.querySelector('#gate-guest-button').disabled);await page.click('#gate-guest-button');await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));
 await page.click('.start-tools [data-view="play"]');
 assert.equal(await page.$$eval('[data-solo-start]',n=>n.length),4);
 assert.equal(await page.$eval('#play-online',n=>n.open),false);
 assert.equal(await page.$eval('.solo-settings',n=>n.open),false);
 await mkdir('.arena',{recursive:true});
 for(const width of [390,768,1366]){
  await page.setViewport({width,height:900});await page.$eval('#solo-play',n=>n.scrollIntoView({block:'start',behavior:'instant'}));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`.arena/play-simple-${width}.png`});
 }
 const timings=await page.evaluate(async()=>{
  const samples=[];
  async function measure(label,fn){const start=performance.now();fn();const handlerMs=performance.now()-start;await new Promise(r=>requestAnimationFrame(()=>r()));samples.push({label,handlerMs:+handlerMs.toFixed(2),frameMs:+(performance.now()-start).toFixed(2)});}
  for(const kind of ['quiz','math','word']){
   await measure(`start-${kind}`,()=>document.querySelector(`[data-solo-start="${kind}"]`).click());
   if(!document.querySelector('#solo-prompt'))throw new Error('Game not ready synchronously');
   await measure(`answer-${kind}`,()=>[...document.querySelectorAll('#solo-stage button')].find(n=>n.textContent==='Skip — show answer').click());
   await measure(`next-${kind}`,()=>[...document.querySelectorAll('#solo-stage button')].find(n=>n.textContent==='Next round').click());
   [...document.querySelectorAll('#solo-stage button')].find(n=>n.textContent==='End solo session').click();
  }
  return samples;
 });
 await page.click('[data-solo-start="chess"]');
 const reply=[];
 for(let i=0;i<3;i++){
  reply.push(await page.evaluate(()=>new Promise((resolve,reject)=>{
   const start=performance.now();const stage=document.querySelector('#solo-stage');
   const timeout=setTimeout(()=>{observer.disconnect();reject(new Error('chess reply timed out'));},5000);
   const observer=new MutationObserver(()=>{
    if(!document.querySelector('#solo-chess-moves')?.textContent.includes(' · '))return;
    clearTimeout(timeout);observer.disconnect();resolve(+(performance.now()-start).toFixed(2));
   });observer.observe(stage,{childList:true,subtree:true});
   document.querySelector('[data-square="e2"]').click();document.querySelector('[data-square="e4"]').click();
  })));
  await page.evaluate(()=>[...document.querySelectorAll('#solo-stage button')].find(n=>n.textContent==='Undo last turn').click());
 }
 assert.equal(await page.evaluate(()=>window.workerCount),1,'reuse one chess worker for repeated turns');
 assert.doesNotMatch(await page.$eval('#solo-status',n=>n.textContent),/unavailable/);
 // A stalled worker must not lock a game indefinitely: watchdog chooses a basic legal fallback.
 await page.evaluate(()=>[...document.querySelectorAll('#solo-stage button')].find(n=>n.textContent==='New solo game').click());
 await page.evaluate(()=>{window.Worker=class{postMessage(){}terminate(){}};});
 await page.click('[data-solo-start="chess"]');await page.click('[data-square="e2"]');await page.click('[data-square="e4"]');
 await page.waitForFunction(()=>document.querySelector('#solo-chess-moves').textContent.includes(' · '),{timeout:5000});
 assert.match(await page.$eval('#solo-status',n=>n.textContent),/unavailable/);
 await page.evaluate(()=>[...document.querySelectorAll('#solo-stage button')].find(n=>n.textContent==='New solo game').click());
 await page.click('[data-solo-start="chess"]');await page.click('[data-square="e2"]');await page.click('[data-square="e4"]');
 await page.evaluate(()=>[...document.querySelectorAll('#solo-stage button')].find(n=>n.textContent==='New solo game').click());
 await page.click('[data-solo-start="quiz"]');await new Promise(resolve=>setTimeout(resolve,1700));
 assert.ok(await page.$('#solo-prompt'));assert.equal(await page.$('#solo-chess-board'),null,'cancelled chess must not replace a new game');
 await page.click('#play-online > summary');await page.waitForSelector('#play-panel .social-gate');
 assert.match(await page.$eval('#play-panel',n=>n.textContent),/Multiplayer needs a student account/);
 assert.equal(requests,0);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({localInteractions:timings,chessSelectionThroughReplyDomMs:reply,gameApiRequests:requests,workerReuseAndStallFallback:'PASS'},null,2));
}finally{await browser.close();}
