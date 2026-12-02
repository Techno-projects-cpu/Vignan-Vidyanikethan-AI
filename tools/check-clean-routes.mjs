// Real rendered routing/cache regression; no provider keys or model calls.
import assert from 'node:assert/strict';
import {APP_ROUTES} from '../js/shell.js';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE || 'puppeteer-core');
const {default:chromium}=await import(process.env.CHROMIUM_MODULE || '@sparticuz/chromium');
const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:'shell'});
try {
 const page=await browser.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.setViewport({width:768,height:1024});
 await page.evaluateOnNewDocument(()=>localStorage.setItem('vignan.firstRun.v3','done'));
 const origin=process.env.CHAT_URL || 'http://localhost:4173';
 await page.goto(origin+'/?view=ask',{waitUntil:'networkidle0'});
 await page.evaluate(()=>document.querySelector('#startup-skip')?.click());
 await page.waitForFunction(()=>!document.querySelector('#gate-guest-button').disabled);
 await page.click('#gate-guest-button');
 await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));
 await page.waitForFunction(()=>document.body.dataset.view==='ask');
 assert.equal(new URL(page.url()).pathname,'/ai');assert.equal(new URL(page.url()).search,'');
 for(const [view,route] of Object.entries(APP_ROUTES)){
  await page.goto(origin+route,{waitUntil:'networkidle0'});
  await page.waitForFunction(view=>!document.body.classList.contains('auth-locked')&&document.body.dataset.view===view,{},view);
  assert.equal(new URL(page.url()).pathname,route);assert.equal(new URL(page.url()).searchParams.has('view'),false);
 }
 // Exercise actual client navigation, not only deep links.
 await page.goto(origin+'/',{waitUntil:'networkidle0'});
 await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));
 await page.click('.start-tools [data-view="library"]');
 assert.equal(new URL(page.url()).pathname,'/library');
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
 await page.setOfflineMode(true);
 await page.goto(origin+'/ai',{waitUntil:'networkidle0'});
 await page.waitForFunction(()=>!document.body.classList.contains('auth-locked')&&document.body.dataset.view==='ask');
 assert.equal(new URL(page.url()).pathname,'/ai');
 assert.deepEqual(errors,[]);
 console.log('PASS: all 13 screen deep links render, old ?view=ask redirects to /ai, client navigation uses clean paths, and /ai reloads offline (Chromium tablet).');
}finally{await browser.close();}
