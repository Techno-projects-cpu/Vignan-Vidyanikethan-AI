/** Optional Chromium fixture gate. Upstream HTML/PDF responses are mocked;
 * the actual import, PDF.js extraction, indexing and persistence are not. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir(new URL('../.arena/',import.meta.url),{recursive:true});
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const {default:chromium}=await import(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
function samplePdf(){
 const stream='BT /F1 12 Tf 50 750 Td (Science textbook fixture) Tj 0 -20 Td (Plants use sunlight to make food through photosynthesis.) Tj 0 -20 Td (Roots absorb water from the soil. Leaves exchange gases.) Tj ET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((value,i)=>{offsets.push(Buffer.byteLength(pdf));pdf+=`${i+1} 0 obj\n${value}\nendobj\n`;});
 const xref=Buffer.byteLength(pdf);pdf+=`xref\n0 6\n0000000000 65535 f \n`+offsets.slice(1).map(o=>`${String(o).padStart(10,'0')} 00000 n \n`).join('')+`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;return Buffer.from(pdf);
}
const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:'shell'});
try{
 const page=await browser.newPage(),errors=[];let externalLoads=0,requests=0;
 page.on('pageerror',e=>errors.push(e.message));await page.setRequestInterception(true);
 page.on('request',r=>{
  if(r.url().endsWith('/api/search')){r.respond({status:200,contentType:'application/json',body:JSON.stringify({results:[{title:'Science book search fixture',url:'https://books.example.org/search-science.pdf',snippet:'Readable full-text book fixture',provider:'Fixture catalogue'}]})});return;}
  if(r.url().includes('tracker.invalid')){externalLoads++;r.abort();return;}
  if(!r.url().endsWith('/api/fetch')){r.continue();return;}
  requests++;const url=JSON.parse(r.postData()).url;
  if(url.includes('/blocked')){r.respond({status:502,contentType:'application/json',body:JSON.stringify({error:'The website returned HTTP 403.'})});return;}
  if(url.includes('/static')){r.respond({status:200,contentType:'text/html',body:'<html>Static fallback, not a fetch response</html>'});return;}
  const pdf=url.includes('.pdf');
  const html=url.includes('/class10')?'<html><title>Class 10</title><object title="Science textbook" data="/science.pdf" type="application/pdf"></object></html>':'<html><title>Textbook portal</title><script>window.remoteScriptRan=true</script><img src="https://tracker.invalid/pixel"><iframe src="https://tracker.invalid/frame"></iframe><a href="/class10">Class 10 books</a><a href="/private?token=secret">Private</a><a href="javascript:alert(1)">Bad</a></html>';
  r.respond({status:200,headers:{'Content-Type':'application/octet-stream','X-Vignan-Content-Type':pdf?'application/pdf':'text/html','X-Vignan-Source-URL':encodeURIComponent(url)},body:pdf?samplePdf():html});
 });
 await page.evaluateOnNewDocument(()=>localStorage.setItem('vignan.firstRun.v3','done'));
 await page.setViewport({width:768,height:1024});await page.goto(process.env.CHAT_URL||'http://localhost:4173/',{waitUntil:'networkidle0'});await page.evaluate(()=>document.querySelector('#startup-skip')?.click());await page.waitForFunction(()=>!document.querySelector('#gate-guest-button').disabled);await page.click('#gate-guest-button');await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));await page.click('.start-tools [data-view="library"]');
 const books=()=>page.evaluate(async()=>{const boot=new URL(document.querySelector('script[src*="js/boot.js"]').src);return (await import('/js/db.js'+boot.search)).getAllBooks();});
 // Exercise the actual attachment form: native URL validation used to reject
 // schemeless addresses before its submit handler could normalise them.
 await page.evaluate(()=>{document.querySelector('[data-menu-view="ask"]').click();document.querySelector('#ask-attach').click();});
 await page.click('[data-attach="link"]');await page.type('#attach-link-url','books.example.org/attached.pdf');await page.click('#attach-link-go');
 await page.waitForFunction(()=>document.querySelector('#ask-input').value.includes('https://books.example.org/attached.pdf'),{timeout:60000});
 await page.evaluate(()=>{document.querySelector('#ask-attach').click();});await page.click('[data-attach="link"]');
 await page.$eval('#attach-link-url',n=>n.value='photosynthesis textbook');await page.click('#attach-link-go');
 await page.waitForSelector('#library-search-results button');
 assert.equal(await page.$eval('#library-search-query',n=>n.value),'photosynthesis textbook');
 assert.equal(await page.$eval('#library-search-kind',n=>n.value),'web');
 console.log('Actual attachment form accepts bare domain and topic search without https PASS');
 const before=(await books()).length;
 const enter=async url=>page.$eval('#library-url',(n,url)=>n.value=url,url);
 await enter('https://books.example.org/portal');await page.click('#library-url-explore');await page.waitForSelector('.web-fetch-links button');assert.equal(await page.$$eval('.web-fetch-links li',n=>n.length),1);assert.equal((await books()).length,before,'discovery never imports a portal');
 await page.click('.web-fetch-links button');await page.waitForFunction(()=>document.querySelector('.web-fetch-links button')?.textContent==='Import PDF');
 for(const width of [390,768,1366]){await page.setViewport({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
 await page.click('.web-fetch-links button');await page.waitForFunction(()=>document.querySelector('#library-url-status').textContent.includes('ready for offline study'),{timeout:60000});
 const saved=await books();assert.equal(saved.length,before+1);assert.ok(saved.some(book=>book.sourceUrl==='https://books.example.org/science.pdf'));
 await page.evaluate(async()=>{const boot=new URL(document.querySelector('script[src*="js/boot.js"]').src);const db=await import('/js/db.js'+boot.search);const book=(await db.getAllBooks()).find(b=>b.sourceUrl==='https://books.example.org/science.pdf');const {openReader}=await import('/js/reader.js'+boot.search);openReader({book,pages:[...book.pages,{page:2,text:'Second page for keyboard notes.',heading:'Practice'}]});});
 await page.waitForSelector('.reader-jump');
 assert.ok(await page.$('a[download="science.pdf"]'),'cached original PDF has a download link');
 await page.$eval('.reader-jump',n=>{n.value='2';n.dispatchEvent(new Event('change',{bubbles:true}));});
 assert.match(await page.$eval('.reader-page-text',n=>n.textContent),/Second page/);
 await page.focus('.reader-note-input');await page.keyboard.press('ArrowLeft');assert.equal(await page.$eval('.reader-jump',n=>n.value),'2','typing in notes cannot change pages');
 await page.evaluate(()=>{const original=URL.createObjectURL.bind(URL);URL.createObjectURL=blob=>{window.extractedText=blob.text();return original(blob);};[...document.querySelectorAll('.reader-controls button')].find(b=>b.textContent==='Export extracted text').click();});
 assert.match(await page.evaluate(()=>window.extractedText),/Page 2\nSecond page/);
 for(const width of [390,768,1366]){await page.setViewport({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
 await page.setViewport({width:768,height:1024});await page.screenshot({path:'.arena/document-reader.png'});
 await page.evaluate(async()=>{const boot=new URL(document.querySelector('script[src*="js/boot.js"]').src);(await import('/js/ui.js'+boot.search)).closeModal();});
 assert.equal(externalLoads,0,'inert discovery cannot load remote images or frames');assert.equal(await page.evaluate(()=>Boolean(window.remoteScriptRan)),false);
 await enter('https://books.example.org/blocked');await page.click('#library-url-explore');await page.waitForFunction(()=>document.querySelector('#library-url-status').textContent.includes('HTTP 403'));assert.equal((await books()).length,before+1);
 await enter('https://books.example.org/static');await page.click('#library-url-submit');await page.waitForFunction(()=>document.querySelector('#library-url-status').textContent.includes('server-backed site'));assert.equal((await books()).length,before+1,'static fallback is never imported');
 await enter('science book topic');await page.click('#library-url-submit');await page.waitForSelector('#library-search-results button');
 assert.equal(await page.$eval('#library-search-query',n=>n.value),'science book topic');
 await page.$eval('#library-search-query',n=>n.value='');
 await page.type('#library-search-query','Science fixture');await page.click('#library-search-submit');await page.waitForSelector('#library-search-results button');
 assert.equal((await books()).length,before+1,'search never imports snippets or silently downloads');
 page.once('dialog',dialog=>dialog.accept());await page.click('#library-search-results button');
 await page.waitForFunction(()=>document.querySelector('#library-search-status').textContent.startsWith('Saved '),{timeout:60000});
 assert.equal((await books()).length,before+2);assert.ok((await books()).some(b=>b.sourceUrl==='https://books.example.org/search-science.pdf'));
 console.log('Book search → explicit confirmation → actual PDF indexed in persistent library PASS (search/upstream fixtures)');
 await writeFile('.arena/upload-fixture.txt','Local biology notes. Photosynthesis uses sunlight to turn water and carbon dioxide into food. Roots absorb water and leaves exchange gases.');
 await (await page.$('#file-input')).uploadFile('.arena/upload-fixture.txt');
 await page.evaluate(()=>{const button=document.querySelector('#upload-submit');button.click();button.click();});
 await page.waitForFunction(()=>document.querySelector('#upload-submit').disabled===false && !document.querySelector('#selected-file').textContent.includes('pending'),{timeout:60000});
 await page.waitForFunction(async()=>{const boot=new URL(document.querySelector('script[src*="js/boot.js"]').src);const books=await(await import('/js/db.js'+boot.search)).getAllBooks();return books.some(b=>b.fileName==='upload-fixture.txt');},{timeout:60000});
 assert.equal((await books()).length,before+3,'repeated upload click indexes a local file only once');
 await enter('books.example.org/search-science.pdf');const duplicateRequests=requests;await page.click('#library-url-submit');
 await page.waitForFunction(()=>document.querySelector('#library-url-status').textContent.includes('already saved'));
 assert.equal(requests,duplicateRequests,'normalised duplicate source is not downloaded again');
 console.log('Local file upload, repeated-click guard, scheme-less URL and duplicate web import PASS');
 const beforeOfflineMode=requests;
 await page.$eval('#offline-mode',n=>{n.checked=true;n.dispatchEvent(new Event('change',{bubbles:true}));});
 await enter('books.example.org/another.pdf');await page.click('#library-url-submit');
 await page.waitForFunction(()=>document.querySelector('#library-url-status').textContent.includes('Offline mode is on'));
 await page.click('#library-url-explore');assert.equal(requests,beforeOfflineMode,'app Offline mode blocks import AND discovery while browser is online');
 await page.$eval('#offline-mode',n=>{n.checked=false;n.dispatchEvent(new Event('change',{bubbles:true}));});
 console.log('App Offline mode blocks web import/discovery without sending a fetch PASS');
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{timeout:60000});const count=requests;await page.setOfflineMode(true);await enter('https://books.example.org/portal');await page.click('#library-url-explore');await page.waitForFunction(()=>document.querySelector('#library-url-status').textContent.includes('needs an internet connection'));assert.equal(requests,count);
 assert.equal((await books()).length,before+3);assert.deepEqual(errors,[]);
 console.log('Fixture portal → embedded PDF, real PDF.js/index/storage, original download link/text export/reader navigation, inert discovery, three widths, 403/static-host feedback and offline library preservation: PASS');
}finally{await browser.close();}
