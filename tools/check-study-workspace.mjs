// Rendered feature regression; local IndexedDB fixture, no AI credentials/calls.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const {default:chromium}=await import(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:'shell'});
try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewport({width:768,height:1024});
 await page.evaluateOnNewDocument(()=>localStorage.setItem('vignan.firstRun.v3','done'));
 await page.goto(process.env.CHAT_URL||'http://localhost:4173/',{waitUntil:'networkidle0'});
 await page.evaluate(()=>document.querySelector('#startup-skip')?.click());
 await page.waitForFunction(()=>!document.querySelector('#gate-guest-button').disabled);await page.click('#gate-guest-button');
 await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));
 assert.match(await page.$eval('#study-dashboard',n=>n.textContent),/Make room for your first idea|Your next chapter is waiting/);
 await page.keyboard.down('Control');await page.keyboard.press('k');await page.keyboard.up('Control');await page.waitForFunction(()=>document.querySelector('#command-overlay').classList.contains('open'));await page.type('#command-search','powerpoint upload');
 await page.waitForFunction(()=>document.querySelector('#command-count').textContent.startsWith('1 result'));
 await page.keyboard.press('ArrowDown');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'upload-pdf');
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>document.querySelector('#command-overlay').hidden);
 // Seed a saved local book with deliberately non-contiguous page labels.
 await page.evaluate(async()=>{
  const db=await import('/js/db.js');const {buildBookIndex}=await import('/js/retrieval.js');
  await db.saveBookIndex(buildBookIndex({id:'workspace-book',title:'Workspace physics notes',subject:'Physics'},[{page:12,text:'Motion is a change in position over time. Speed describes how far an object travels during a measured interval. We can compare journeys using distances and durations.'},{page:14,text:'Forces can change how an object moves. A push or pull may change speed or direction. Balanced forces do not change the velocity of a moving object.'}]));
  localStorage.setItem('vignan.reader.page.workspace-book','14');localStorage.setItem('vignan.reader.at.workspace-book',String(Date.now()));
 });
 await page.reload({waitUntil:'networkidle0'});await page.waitForSelector('.study-resume');
 await page.click('.study-resume');await page.waitForSelector('.reader');
 assert.equal(await page.$eval('.reader-progress',n=>n.value),2);
 assert.match(await page.$eval('.reader-page-text',n=>n.textContent),/Forces/);
 assert.equal(await page.$$eval('.reader-controls a',nodes=>nodes.filter(n=>n.textContent.includes('web source')).length),0,'local books must not show a fake original web source');
 await page.click('.reader-bookmark');assert.equal(await page.$eval('.reader-bookmark',n=>n.getAttribute('aria-pressed')),'true');
 await page.click('.reader-focus-toggle');assert.equal(await page.$eval('.reader-pages',n=>getComputedStyle(n).display),'none');
 await mkdir('.arena',{recursive:true});
 for(const width of [390,768,1366]){
  await page.setViewport({width,height:900});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`reader ${width}: overflow`);
  assert.equal(await page.$eval('.reader-focus-toggle',n=>getComputedStyle(n).display!=='none'),true);
  await page.screenshot({path:`.arena/workspace-reader-${width}.png`});
 }

 await page.click('.reader-focus-toggle');await page.click('.reader-page-button[data-page="1"]');
 await page.click('.reader-bookmark-go');assert.equal(await page.$eval('.reader-progress',n=>n.value),2);
 await page.click('.reader-page-button[data-page="1"]');
 await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('.reader'));
 assert.match(await page.$eval('.study-resume',n=>n.textContent),/Page 12/);
 await page.reload({waitUntil:'networkidle0'});await page.waitForSelector('.study-resume');await page.click('.study-resume');
 assert.equal(await page.$eval('.reader-progress',n=>n.value),1);await page.click('.reader-bookmark-go');assert.equal(await page.$eval('.reader-progress',n=>n.value),2);
 await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('.reader'));
 await page.keyboard.down('Control');await page.keyboard.press('k');await page.keyboard.up('Control');await page.waitForFunction(()=>document.querySelector('#command-overlay').classList.contains('open'));await page.type('#command-search','science write');await page.keyboard.press('Enter');
 await page.waitForFunction(()=>document.querySelector('#view-studio.active'));
 assert.equal(new URL(page.url()).pathname,'/studio');
 await page.waitForFunction(()=>document.querySelector('#command-overlay').hidden);
 await mkdir('.arena',{recursive:true});
 for(const width of [390,768,1366]){
  await page.setViewport({width,height:900});
  for(const view of ['start','library','quiz','settings']){
   await page.evaluate(view=>window.dispatchEvent(new CustomEvent('vignan:view',{detail:{view}})),view);
   await page.waitForFunction(view=>document.querySelector(`#view-${view}.active`),{},view);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${view} ${width}: overflow`);
  }
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('vignan:view',{detail:{view:'start'}})));
  await new Promise(resolve=>setTimeout(resolve,400));
  await page.$eval('#study-dashboard',n=>n.scrollIntoView({block:'center',behavior:'instant'}));
  await new Promise(resolve=>setTimeout(resolve,400));
  await page.screenshot({path:`.arena/workspace-${width}.png`});
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: empty/returning study shelf, unordered command search + keyboard navigation, clean Studio route, reader resume/bookmark/progress/focus + reload persistence, Start/Library/Quiz/Settings no overflow at phone/tablet/desktop; no page errors.');
}finally{await browser.close();}
