// Real Chromium IndexedDB: a mid-write DataCloneError must roll back all stores.
import assert from 'node:assert/strict';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const {default:chromium}=await import(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:'shell'});
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.CHAT_URL||'http://localhost:4173/',{waitUntil:'networkidle0'});
 const result=await page.evaluate(async()=>{
  const db=await import('/js/db.js');
  const mode=await db.getStorageMode();
  await db.saveBookIndex({book:{id:'existing',title:'Original'},chunks:[{id:'original',bookId:'existing',text:'Original'}]});
  let failed=false;
  try{await db.saveBookIndex({book:{id:'existing',title:'Changed'},chunks:[{id:'partial',bookId:'existing'},{id:'bad',bookId:'existing',bad:()=>{}}]});}catch{failed=true;}
  const title=(await db.getBook('existing')).title;
  const ids=(await db.getBookChunks('existing')).map(c=>c.id);
  await db.saveBookIndex({book:{id:'fresh'},chunks:[{id:'fresh-chunk',bookId:'fresh'}]});
  const saved=(await db.getBookChunks('fresh')).length;
  await db.deleteBook('existing');await db.deleteBook('fresh');
  return {mode,failed,title,ids,saved};
 });
 assert.deepEqual(result,{mode:'indexeddb',failed:true,title:'Original',ids:['original'],saved:1});
 assert.deepEqual(errors,[]);
 console.log('PASS: real IndexedDB rolls back metadata and all chunks after mid-save DataCloneError; previous book unchanged; subsequent valid save/delete succeeds; no page errors.');
}finally{await browser.close();}
