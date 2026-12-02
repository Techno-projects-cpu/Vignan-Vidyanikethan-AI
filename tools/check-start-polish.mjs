// Local SVG rendering and responsive Start regression; no API or account fixtures.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const {default:chromium}=await import(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:'shell'});
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.evaluateOnNewDocument(()=>localStorage.setItem('vignan.firstRun.v3','done'));
 await page.goto(process.env.CHAT_URL||'http://localhost:4173/',{waitUntil:'networkidle0'});
 await page.evaluate(()=>document.querySelector('#startup-skip')?.click());
 await page.waitForFunction(()=>!document.querySelector('#gate-guest-button').disabled);
 await page.click('#gate-guest-button');await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));
 await mkdir('.arena',{recursive:true});
 for(const style of ['glass','minimal']){
  await page.evaluate(()=>document.querySelector('.start-tools [data-view="settings"]').click());
  await page.evaluate(style=>document.querySelector(`#style-grid [data-style="${style}"]`).click(),style);
  await page.evaluate(()=>document.querySelector('[data-menu-view="start"]').click());
  for(const width of [390,768,1366]){
   await page.setViewport({width,height:900});
   await page.waitForFunction(()=>[...document.querySelectorAll('.start-tool-mark svg')].every(svg=>svg.getBBox().width>0));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${style} ${width} overflow`);
   assert.equal(await page.$$eval('.start-tool-mark svg',nodes=>nodes.length),13);
   assert.match(await page.$eval('#start-apk',a=>a.href),/android-preview-v2\.60\.0/);
   await page.$eval('.start-intro',n=>n.scrollIntoView({block:'start'}));
   await page.screenshot({path:`.arena/start-${style}-${width}.png`});
  }
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: all 13 Lucide SVGs render; Glass/Minimal Start at phone/tablet/desktop widths has no horizontal overflow; current APK link; no page errors.');
}finally{await browser.close();}
