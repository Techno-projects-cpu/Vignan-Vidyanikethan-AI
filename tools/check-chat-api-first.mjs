// Rendered tablet regression; mock model responses, never production keys.
import assert from 'node:assert/strict';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE || 'puppeteer-core');
const {default:chromium}=await import(process.env.CHROMIUM_MODULE || '@sparticuz/chromium');
const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:'shell'});
try {
 const page=await browser.newPage();await page.setViewport({width:768,height:1024});
 await page.evaluateOnNewDocument(()=>localStorage.setItem('vignan.firstRun.v3','done'));
 await page.setRequestInterception(true);let calls=0;let searches=0;
 page.on('request',request=>{
  const url=new URL(request.url());
  if(url.pathname==='/api/health')return request.respond({status:200,contentType:'application/json',body:JSON.stringify({ok:true,ai:true,aiProviders:['groq','openrouter'],freeRouter:true})});
  if(url.pathname==='/api/ai'){
   const body=JSON.parse(request.postData());assert.equal(body.messages.at(-1).content,'hey Vignan help me');calls++;
   return request.respond({status:200,contentType:'application/json',body:JSON.stringify({content:'Hi! What subject or question would you like help with?',model:'fixture-hosted-model',providerLabel:'Groq fixture'})});
  }
  if(url.pathname.includes('/api/search'))searches++;
  request.continue();
 });
 await page.goto(process.env.CHAT_URL || 'http://localhost:4173/',{waitUntil:'networkidle0'});
 await page.evaluate(()=>document.querySelector('#startup-skip')?.click());
 await page.waitForFunction(()=>!document.querySelector('#gate-guest-button').disabled);
 await page.click('#gate-guest-button');
 await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));
 await page.waitForFunction(()=>document.querySelector('#view-start.active'));
 await page.type('#start-question','hey Vignan help me');
 await page.$eval('#start-question',input=>input.form.requestSubmit());
 await page.waitForFunction(()=>document.body.innerText.includes('Hi! What subject or question would you like help with?'));
 assert.equal(calls,1);assert.equal(searches,0);
 console.log('PASS: rendered tablet greeting uses one hosted API call, no search, shows clarification (mock API fixture).');
}finally{await browser.close();}
