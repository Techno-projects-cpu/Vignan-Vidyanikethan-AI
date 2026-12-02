// Rendered local tablet/mobile regression; no real accounts or provider keys.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE || 'puppeteer-core');
const {default:chromium}=await import(process.env.CHROMIUM_MODULE || '@sparticuz/chromium');
const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:'shell'});
try {
 const page=await browser.newPage();const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.setViewport({width:768,height:1024});
 await page.evaluateOnNewDocument(()=>localStorage.setItem('vignan.firstRun.v3','done'));
 await page.goto(process.env.CHAT_URL || 'http://localhost:4173/',{waitUntil:'networkidle0'});
 await page.evaluate(()=>document.querySelector('#startup-skip')?.click());
 await page.waitForFunction(()=>!document.querySelector('#gate-guest-button').disabled);
 assert.equal(await page.$eval('#gate-register-form',form=>form.hidden),false);
 await page.click('#gate-guest-button');
 await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));
 await page.waitForFunction(()=>document.querySelector('#view-start.active'));
 assert.equal(new URL(page.url()).searchParams.has('view'),false);
 await page.click('.start-tools [data-view="library"]');
 await page.waitForSelector('#dropzone',{visible:true});
 const select=async(count,big=false)=>page.evaluate(({count,big})=>{
  const transfer=new DataTransfer();
  for(let i=0;i<count;i++)transfer.items.add(new File([big?new Uint8Array(50_000_001):('Plants use sunlight to make food. Water and carbon dioxide support photosynthesis. The leaves absorb light and release oxygen. '.repeat(4))],`Batch ${i}.txt`,{type:'text/plain'}));
  const input=document.querySelector('#file-input');input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));
 },{count,big});
 await select(11);assert.equal(await page.$eval('#selected-file',node=>node.classList.contains('hidden')),true);
 await select(1,true);assert.equal(await page.$eval('#selected-file',node=>node.classList.contains('hidden')),true);
 await select(10);assert.match(await page.$eval('#selected-file',node=>node.textContent),/10 \/ 10 books/);
 assert.equal(await page.$eval('#book-title',node=>node.disabled),true);
 await page.click('#upload-submit');
 await page.waitForFunction(()=>document.querySelector('#upload-status').textContent.includes('10 books added.'),{timeout:60000});
 assert.equal(await page.$eval('#upload-submit',node=>node.disabled),false);
 assert.equal(await page.$eval('#book-title',node=>node.disabled),false);
 await page.setViewport({width:390,height:844});
 await mkdir('.arena',{recursive:true});
 await page.screenshot({path:'.arena/upload-mobile.png',fullPage:false});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'no horizontal overflow on phone');
 assert.deepEqual(errors,[]);
 console.log('PASS: registration default, bare Start URL, 11-book/50MB+1 rejection, ten-book real local indexing, unlocked controls, phone overflow (Chromium).');
}finally{await browser.close();}
