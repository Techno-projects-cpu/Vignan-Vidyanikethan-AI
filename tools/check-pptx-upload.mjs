// Real local PowerPoint import through the Library form and persisted index.
import assert from 'node:assert/strict';
import {zipSync,strToU8} from '../vendor/fflate/fflate.js';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const {default:chromium}=await import(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:'shell'});
try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewport({width:768,height:1024});
 await page.evaluateOnNewDocument(()=>localStorage.setItem('vignan.firstRun.v3','done'));
 await page.goto((process.env.CHAT_URL||'http://localhost:4173')+'/library',{waitUntil:'networkidle0'});
 await page.evaluate(()=>document.querySelector('#startup-skip')?.click());
 await page.waitForFunction(()=>!document.querySelector('#gate-guest-button').disabled);await page.click('#gate-guest-button');
 await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));
 const raw={
  '[Content_Types].xml':'<Types><Override ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/></Types>',
  'ppt/presentation.xml':'<p:presentation><p:sldIdLst><p:sldId r:id="second"/><p:sldId r:id="first"/></p:sldIdLst></p:presentation>',
  'ppt/_rels/presentation.xml.rels':'<Relationships><Relationship Id="first" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/><Relationship Id="second" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide2.xml"/></Relationships>',
  'ppt/slides/slide1.xml':'<p:sld><a:p><a:r><a:t>Second slide: Computers help students learn, read, write, communicate, calculate and explore many different subjects at school and at home. A battery lets a laptop work without a power socket.</a:t></a:r></a:p></p:sld>',
  'ppt/slides/slide2.xml':'<p:sld><a:p><a:r><a:t>First slide: A laptop is a portable computer with a screen, keyboard and battery. Its software can help students study and create documents. Portable computers are useful in a classroom.</a:t></a:r></a:p></p:sld>'
 };
 const bytes=zipSync(Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,strToU8(v)])));
 await page.evaluate(array=>{
  const transfer=new DataTransfer();transfer.items.add(new File([new Uint8Array(array)],'Laptop slides.pptx',{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'}));
  const input=document.querySelector('#file-input');input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));
 },Array.from(bytes));
 await page.click('#upload-submit');await page.waitForFunction(()=>document.querySelector('#upload-status').textContent.includes('1 book added'));
 const saved=await page.evaluate(async()=>{
  const db=await import('/js/db.js');const book=(await db.getAllBooks()).find(b=>b.fileName==='Laptop slides.pptx');
  return {pages:book.pages.map(p=>({page:p.page,text:p.text})),chunks:(await db.getBookChunks(book.id)).length};
 });
 assert.equal(saved.pages.length,2);assert.match(saved.pages[0].text,/First slide/);assert.equal(saved.pages[1].page,2);assert.match(saved.pages[1].text,/Second slide/);assert.ok(saved.chunks>0);
 assert.equal(await page.$eval('#upload-submit',n=>n.disabled),false);assert.deepEqual(errors,[]);
 console.log('PASS: actual PPTX imports through Library, persists searchable chunks and two slides in presentation order, unlocks controls, no page errors (Chromium tablet).');
}finally{await browser.close();}
