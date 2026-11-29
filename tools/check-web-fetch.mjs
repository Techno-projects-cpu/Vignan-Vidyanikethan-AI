/** Optional Chromium fixture gate. Upstream HTML/PDF responses are mocked;
 * the actual import, PDF.js extraction, indexing and persistence are not. */
import assert from 'node:assert/strict';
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
  if(r.url().includes('tracker.invalid')){externalLoads++;r.abort();return;}
  if(!r.url().endsWith('/api/fetch')){r.continue();return;}
  requests++;const url=JSON.parse(r.postData()).url;
  if(url.includes('/blocked')){r.respond({status:502,contentType:'application/json',body:JSON.stringify({error:'The website returned HTTP 403.'})});return;}
  if(url.includes('/static')){r.respond({status:200,contentType:'text/html',body:'<html>Static fallback, not a fetch response</html>'});return;}
  const pdf=url.includes('.pdf');
  const html=url.includes('/class10')?'<html><title>Class 10</title><a href="/science.pdf">Science textbook</a></html>':'<html><title>Textbook portal</title><script>window.remoteScriptRan=true</script><img src="https://tracker.invalid/pixel"><iframe src="https://tracker.invalid/frame"></iframe><a href="/class10">Class 10 books</a><a href="/private?token=secret">Private</a><a href="javascript:alert(1)">Bad</a></html>';
  r.respond({status:200,headers:{'Content-Type':'application/octet-stream','X-Vignan-Content-Type':pdf?'application/pdf':'text/html','X-Vignan-Source-URL':encodeURIComponent(url)},body:pdf?samplePdf():html});
 });
 await page.evaluateOnNewDocument(()=>localStorage.setItem('vignan.firstRun.v3','done'));
 await page.setViewport({width:768,height:1024});await page.goto(process.env.CHAT_URL||'http://localhost:4173/',{waitUntil:'networkidle0'});await page.evaluate(()=>document.querySelector('#startup-skip')?.click());await page.waitForFunction(()=>!document.querySelector('#gate-guest-button').disabled);await page.click('#gate-guest-button');await page.waitForFunction(()=>!document.body.classList.contains('auth-locked'));await page.click('.start-tools [data-view="library"]');
 const books=()=>page.evaluate(async()=>{const boot=new URL(document.querySelector('script[src*="js/boot.js"]').src);return (await import('/js/db.js'+boot.search)).getAllBooks();});
 const before=(await books()).length;
 const enter=async url=>page.$eval('#library-url',(n,url)=>n.value=url,url);
 await enter('https://books.example.org/portal');await page.click('#library-url-explore');await page.waitForSelector('.web-fetch-links button');assert.equal(await page.$$eval('.web-fetch-links li',n=>n.length),1);assert.equal((await books()).length,before,'discovery never imports a portal');
 await page.click('.web-fetch-links button');await page.waitForFunction(()=>document.querySelector('.web-fetch-links button')?.textContent==='Import PDF');
 for(const width of [390,768,1366]){await page.setViewport({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
 await page.click('.web-fetch-links button');await page.waitForFunction(()=>document.querySelector('#library-url-status').textContent.includes('ready for offline study'),{timeout:60000});
 const saved=await books();assert.equal(saved.length,before+1);assert.ok(saved.some(book=>book.sourceUrl==='https://books.example.org/science.pdf'));
 assert.equal(externalLoads,0,'inert discovery cannot load remote images or frames');assert.equal(await page.evaluate(()=>Boolean(window.remoteScriptRan)),false);
 await enter('https://books.example.org/blocked');await page.click('#library-url-explore');await page.waitForFunction(()=>document.querySelector('#library-url-status').textContent.includes('HTTP 403'));assert.equal((await books()).length,before+1);
 await enter('https://books.example.org/static');await page.click('#library-url-submit');await page.waitForFunction(()=>document.querySelector('#library-url-status').textContent.includes('server-backed site'));assert.equal((await books()).length,before+1,'static fallback is never imported');
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{timeout:60000});const count=requests;await page.setOfflineMode(true);await enter('https://books.example.org/portal');await page.click('#library-url-explore');await page.waitForFunction(()=>document.querySelector('#library-url-status').textContent.includes('needs an internet connection'));assert.equal(requests,count);
 assert.equal((await books()).length,before+1);assert.deepEqual(errors,[]);
 console.log('Fixture portal → category → PDF, real PDF.js/index/storage, inert discovery, three widths, 403/static-host feedback and offline library preservation: PASS');
}finally{await browser.close();}
