// Browser failure-path fixtures. No real API key or production request.
import assert from 'node:assert/strict';
import {zipSync,strToU8} from '../vendor/fflate/fflate.js';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE || 'puppeteer-core');
const {default:chromium}=await import(process.env.CHROMIUM_MODULE || '@sparticuz/chromium');
const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:'shell'});
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.setViewport({width:768,height:1024});
 await page.evaluateOnNewDocument(()=>{
  localStorage.setItem('vignan.firstRun.v3','done');
  const nativeTimeout=globalThis.setTimeout;globalThis.fastDeadline=true;
  globalThis.setTimeout=(fn,ms,...args)=>nativeTimeout(fn,ms===45000&&globalThis.fastDeadline?350:ms,...args);
 });
 await page.setRequestInterception(true);let calls=0;
 page.on('request',request=>{
  const url=new URL(request.url());
  if(url.pathname==='/api/health')return request.respond({status:200,contentType:'application/json',body:JSON.stringify({ok:true,ai:true,freeRouter:true})});
  if(url.pathname==='/api/ai'){
   calls++;if(calls<=2)return; // Intentionally stalled requests; must be aborted.
   return request.respond({status:200,contentType:'application/json',body:JSON.stringify({content:'A laptop is a portable computer with a screen, keyboard and battery.',model:'fixture-hosted-model'})});
  }
  request.continue();
 });
 const origin=new URL(process.env.CHAT_URL||'http://localhost:4173').origin;
 await page.goto(origin,{waitUntil:'networkidle0'});
 await page.evaluate(()=>document.querySelector('#startup-skip')?.click());
 await page.waitForFunction(()=>!document.querySelector('#gate-guest-button').disabled);
 await page.click('#gate-guest-button');await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));
 await page.type('#start-question','what is a laptop');await page.$eval('#start-question',input=>input.form.requestSubmit());
 await page.waitForFunction(()=>document.querySelector('#chat-log').textContent.includes('took too long'));
 assert.equal(await page.$eval('#ask-send',b=>b.disabled),false);
 assert.equal(await page.$eval('#typing',n=>n.classList.contains('hidden')),true);
 await page.evaluate(()=>globalThis.fastDeadline=false);
 await page.type('#ask-input','what is a laptop');await page.$eval('#ask-input',input=>input.form.requestSubmit());
 await page.waitForFunction(()=>!document.querySelector('#ask-stop').hidden);await page.click('#ask-stop');
 await page.waitForFunction(()=>document.querySelector('#chat-log').textContent.includes('Answer stopped'));
 await page.type('#ask-input','what is a laptop');await page.$eval('#ask-input',input=>input.form.requestSubmit());
 await page.waitForFunction(()=>document.querySelector('#chat-log').textContent.includes('A laptop is a portable computer'));
 await page.goto(origin+'/library',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));
 const data=zipSync({'[Content_Types].xml':strToU8('<Types><Override ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),'word/document.xml':strToU8('<w:document><w:body><w:p><w:r><w:t>A laptop is a portable computer. It has a keyboard, screen and battery. It can run software and help students read, write, communicate and learn. This document contains enough readable text to build a searchable local library book.</w:t></w:r></w:p></w:body></w:document>')});
 await page.evaluate(array=>{
  const file=new File([new Uint8Array(array)],'Laptop notes.docx',{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  const transfer=new DataTransfer();transfer.items.add(file);const input=document.querySelector('#file-input');input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));
 },Array.from(data));
 await page.click('#upload-submit');await page.waitForFunction(()=>document.querySelector('#upload-status').textContent.includes('1 book added'));
 assert.equal(await page.$eval('#upload-submit',b=>b.disabled),false);assert.deepEqual(errors,[]);
 console.log('PASS: simulated stalled laptop answer times out, Stop cancels another, next hosted fixture answers, DOCX text imports to actual library (Chromium tablet).');
}finally{await browser.close();}
