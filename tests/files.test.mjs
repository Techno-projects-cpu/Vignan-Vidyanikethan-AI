import test from "node:test";
import assert from "node:assert/strict";
import { extractHtmlText, inspectFileBytes, MAX_TEXT_BYTES } from "../js/files.js";
import { firstLink, hasLinkCredentials, publicLinksFromCandidates } from "../js/link-reader.js";

const bytes = (value) => new TextEncoder().encode(value);

test("accepts a broad range of actual readable text files, including UTF-16", () => {
  for (const name of ["notes.txt", "class.md", "data.csv", "formulae.tex", "notes.rst", "subjects.yaml", "my_notes", "chapter.unknown"]) {
    const result = inspectFileBytes(bytes("Plants make food using sunlight.\nWater is important."), { name });
    assert.equal(result.kind, "text", name);
    assert.match(result.text, /Plants make food/);
  }
  const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("తెలుగు text in a UTF-16 note.", "utf16le")]);
  assert.match(inspectFileBytes(utf16, { name: "lesson.txt" }).text, /తెలుగు/);
  assert.equal(inspectFileBytes(bytes("%PDF-1.7\ncontent"), { name: "book.pdf", mime: "application/pdf" }).kind, "pdf");
});

test("blocks executable/script/archive extensions and binary signatures even when renamed", () => {
  for (const name of ["setup.exe", "command.sh", "file.PS1", "script.js", "binary.wasm", "archive.zip", "book.docx", "file.rar", "app.apk"]) {
    assert.throws(() => inspectFileBytes(bytes("this is disguised readable text"), { name }), /not accepted/i, name);
  }
  for (const data of [
    [0x4d, 0x5a, 0x41, 0x41], [0x7f, 0x45, 0x4c, 0x46], [0x50, 0x4b, 3, 4], [0x50, 0x4b, 5, 6],
    [0x1f, 0x8b, 8, 0], [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c], [0x00, 0x61, 0x73, 0x6d],
  ]) assert.throws(() => inspectFileBytes(Uint8Array.from(data), { name: "innocent.txt" }), /archive|executable/i);
  assert.throws(() => inspectFileBytes(bytes("#!/bin/sh\necho bad"), { name: "notes.txt" }), /script/i);
  assert.throws(() => inspectFileBytes(Uint8Array.from([65, 66, 0, 67]), { name: "notes.txt" }), /binary|non-text/i);
  assert.throws(() => inspectFileBytes(Uint8Array.from([0xff, 0x00, 0x42]), { name: "notes.txt" }), /UTF-8|UTF-16/i);
  assert.throws(() => inspectFileBytes(bytes("not a PDF"), { name: "fake.pdf" }), /not a valid PDF/i);
  assert.throws(() => inspectFileBytes(bytes("plain text"), { name: "notes.txt", mime: "application/zip" }), /archive/i);
});

test("size caps and empty files are enforced before indexing", () => {
  assert.throws(() => inspectFileBytes(new Uint8Array(), { name: "blank.txt" }), /empty/i);
  assert.throws(() => inspectFileBytes(new Uint8Array(MAX_TEXT_BYTES + 1).fill(65), { name: "huge.txt" }), /50 MB/i);
});

test("webpage extraction is inert, strips active content and preserves readable words", () => {
  const html = `<!doctype html><html><head><title>Science &amp; Nature</title><script>throw 'head'</script></head><body>
    <h1>Photosynthesis</h1><p>Plants use light &amp; water &#x2600; to make food.</p>
    <img src="https://tracker.invalid/pixel" onerror="alert(1)"><iframe src="https://evil.invalid">Hidden</iframe>
    <script>fetch('https://evil.invalid'); alert('XSS')</script><style>body {display:none}</style>
    <form action="https://evil.invalid"><input value="secret"></form><p>More facts.</p></body></html>`;
  const result = extractHtmlText(html);
  assert.equal(result.title, "Science & Nature");
  assert.match(result.text, /Plants use light & water ☀ to make food/);
  assert.match(result.text, /More facts/);
  assert.doesNotMatch(result.text, /tracker|evil|alert|display:none|secret/);
  const inspected = inspectFileBytes(bytes(html), { name: "lesson.html", mime: "text/html" });
  assert.equal(inspected.kind, "html");
  assert.equal(inspected.title, result.title);
  assert.equal(inspected.text, result.text);
});

test("pasted public URLs retain balanced parentheses and ignore trailing punctuation", () => {
  assert.equal(firstLink("Read https://en.wikipedia.org/wiki/Mercury_(planet) please"), "https://en.wikipedia.org/wiki/Mercury_(planet)");
  assert.equal(firstLink("(https://example.org/file.pdf)."), "https://example.org/file.pdf");
  assert.equal(firstLink("No links here"), "");
  assert.equal(hasLinkCredentials("https://reader:password@example.org/page"), true);
  assert.equal(hasLinkCredentials("https://example.org/page?token=secret"), true);
  assert.equal(hasLinkCredentials("https://example.org/page?X-Amz-Signature=secret"), true);
  assert.equal(hasLinkCredentials("https://example.org/page?id=123"), false);
});


test('portal discovery resolves relative PDF links against the final page and ranks them first',()=>{
 const links=publicLinksFromCandidates([{href:'/about',title:'About'},{href:'books/science.PDF?download=1#page=3',title:'Science textbook'},{href:'books/science.PDF?download=1',title:'Duplicate'}],'https://example.com/portal/');
 assert.equal(links.length,2);assert.equal(links[0].url,'https://example.com/portal/books/science.PDF?download=1');assert.equal(links[0].pdf,true);
});
test('portal discovery excludes credentials, private literals, non-web schemes and executable links',()=>{
 const blocked=['javascript:alert(1)','mailto:a@example.com','https://localhost/a','http://127.0.0.1/a','https://example.com/a?token=private','https://u:p@example.com/a','https://example.com/x.exe','https://example.com/x.zip','#anchor'];
 assert.deepEqual(publicLinksFromCandidates(blocked.map(href=>({href,title:'bad'})),'https://example.com/'),[]);
});
test('portal discovery bounds results, normalizes titles and does not mutate input',()=>{
 const candidates=Array.from({length:100},(_,i)=>({href:`/book-${i}.pdf`,title:'   Study \n book   '}));
 const copy=JSON.stringify(candidates),links=publicLinksFromCandidates(candidates,'https://example.com/');assert.equal(links.length,60);assert.equal(links[0].title,'Study book');assert.equal(JSON.stringify(candidates),copy);
});

test('upload batch accepts exactly 50 MB and 10 books, rejects one byte/book over before reading',async()=>{
 const {validateUploadBatch,MAX_UPLOAD_BYTES,MAX_UPLOAD_BOOKS,inspectFile}=await import('../js/files.js');
 const file=(size,name='book.pdf')=>({size,name,type:'application/pdf',arrayBuffer(){throw new Error('must not read oversized input');}});
 assert.equal(MAX_UPLOAD_BYTES,50_000_000);assert.equal(MAX_UPLOAD_BOOKS,10);
 assert.equal(validateUploadBatch([file(MAX_UPLOAD_BYTES)]).bytes,MAX_UPLOAD_BYTES);
 assert.equal(validateUploadBatch(Array.from({length:10},(_,i)=>file(5_000_000,`book${i}.pdf`))).files.length,10);
 assert.throws(()=>validateUploadBatch([file(MAX_UPLOAD_BYTES+1)]),/50 MB/);
 assert.throws(()=>validateUploadBatch([file(25_000_000),file(25_000_001)]),/50 MB/);
 assert.throws(()=>validateUploadBatch(Array.from({length:11},()=>file(1))),/10 books/);
 assert.throws(()=>validateUploadBatch([]),/at least one/);
 assert.throws(()=>validateUploadBatch([file(0)]),/empty/);
 assert.throws(()=>validateUploadBatch([file(NaN)]),/invalid size/);
 assert.throws(()=>validateUploadBatch([file(12,'unsafe.zip')]),/not accepted/);
 await assert.rejects(inspectFile(file(MAX_UPLOAD_BYTES+1)),/50 MB/);
});

test('batch import is sequential and retains only failed files for retry',async()=>{
 const {processUploadBatch}=await import('../js/files.js');
 const files=['one','broken','three'].map(name=>({name:name+'.txt',size:100,type:'text/plain'}));
 let running=0;const order=[];
 const result=await processUploadBatch(files,async(file)=>{
  running++;assert.equal(running,1);order.push(file.name);
  await new Promise(resolve=>setTimeout(resolve,1));running--;
  if(file.name==='broken.txt')throw new Error('Bad text');
  return file.name;
 });
 assert.deepEqual(order,['one.txt','broken.txt','three.txt']);
 assert.deepEqual(result.saved,['one.txt','three.txt']);
 assert.deepEqual(result.failed,[{file:files[1],message:'Bad text'}]);
 let read=false;
 await assert.rejects(processUploadBatch(Array(11).fill(files[0]),()=>{read=true;}),/10 books/);
 assert.equal(read,false);
});


test('PDF byte inspection accepts the exact 50 MB boundary and rejects one byte over',async()=>{
 const {MAX_UPLOAD_BYTES,inspectFileBytes}=await import('../js/files.js');
 const bytes=new Uint8Array(MAX_UPLOAD_BYTES+1);
 bytes.set(new TextEncoder().encode('%PDF-1.7\n'));
 assert.equal(inspectFileBytes(bytes.subarray(0,MAX_UPLOAD_BYTES),{name:'boundary.pdf'}).kind,'pdf');
 assert.throws(()=>inspectFileBytes(bytes,{name:'oversize.pdf'}),/50 MB/);
});

test('Android native picker supports batches without bypassing web validation',async()=>{
 const {readFileSync}=await import('node:fs');
 const java=readFileSync(new URL('../android/app/src/main/java/ai/vignan/study/MainActivity.java',import.meta.url),'utf8');
 assert.match(java,/Intent\.EXTRA_ALLOW_MULTIPLE/);assert.match(java,/data\.getClipData\(\)/);
 assert.match(java,/count>10/);assert.match(java,/MAX_UPLOAD_BYTES=50_000_000L/);
 assert.match(java,/total>MAX_UPLOAD_BYTES/);assert.match(java,/web\.restoreState\(saved\)/);
 assert.doesNotMatch(java,/addJavascriptInterface|onReceivedSslError|setAllowFileAccess\(true\)/);
 const manifest=readFileSync(new URL('../android/app/src/main/AndroidManifest.xml',import.meta.url),'utf8');
 assert.match(manifest,/android:icon="@mipmap\/ic_launcher"/);
 assert.match(manifest,/android:label="Vignan Vidyanikethan AI"/);
});

test('DOCX imports inert Word text without opening links, images or embedded content',async()=>{
 const {zipSync,strToU8}=await import('../vendor/fflate/fflate.js');
 const {extractDocx}=await import('../js/docx.js');
 const {inspectFile}=await import('../js/files.js');
 const parts={'[Content_Types].xml':strToU8('<Types><Override ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),'word/document.xml':strToU8('<w:document><w:body><w:p><w:r><w:t>A laptop is a portable computer.</w:t></w:r></w:p><w:p><w:r><w:t>Plants use sunlight &amp; water to make food.</w:t></w:r></w:p></w:body></w:document>'),'word/_rels/document.xml.rels':strToU8('<Relationship Target="https://do-not-fetch.invalid"/>')};
 const data=zipSync(parts);assert.match(extractDocx(data).text,/laptop is a portable computer/);
 const file={name:'notes.docx',type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',size:data.length,arrayBuffer:async()=>data.buffer};
 assert.equal((await inspectFile(file)).kind,'docx');
 assert.match((await inspectFile(file)).text,/sunlight & water/);
 assert.throws(()=>extractDocx(new Uint8Array([80,75])),/valid DOCX/);
 assert.throws(()=>extractDocx(zipSync({'word/document.xml':strToU8('no types')})),/valid DOCX/);
 assert.throws(()=>extractDocx(zipSync({...parts,'word/vbaProject.bin':new Uint8Array([0])})),/Macros/);
 assert.throws(()=>extractDocx(zipSync({...parts,'word/document.xml':strToU8('<!DOCTYPE doc [<!ENTITY evil SYSTEM "https://invalid">]><w:t>&evil;</w:t>')})),/entities/);
 assert.throws(()=>extractDocx(zipSync({...parts,'word/document.xml':strToU8('A'.repeat(9*1024*1024))})),/safe limits/);
});

test('PPTX imports text in presentation order, preserving slide numbers and safety limits',async()=>{
 const {zipSync,strToU8}=await import('../vendor/fflate/fflate.js');
 const {extractPptx}=await import('../js/pptx.js');
 const {inspectFile}=await import('../js/files.js');
 const {parsePages}=await import('../js/text.js');
 const raw={
  '[Content_Types].xml':'<Types><Override ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/></Types>',
  'ppt/presentation.xml':'<p:presentation><p:sldIdLst><p:sldId r:id="rId2"/><p:sldId r:id="rId1"/></p:sldIdLst></p:presentation>',
  'ppt/_rels/presentation.xml.rels':'<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide2.xml"/></Relationships>',
  'ppt/slides/slide1.xml':'<p:sld><a:p><a:r><a:t>Second slide text.</a:t></a:r></a:p></p:sld>',
  'ppt/slides/slide2.xml':'<p:sld><a:p><a:r><a:t>First &amp; foremost.</a:t></a:r></a:p></p:sld>'
 };
 const zip=(overrides={})=>zipSync(Object.fromEntries(Object.entries({...raw,...overrides}).map(([k,v])=>[k,strToU8(v)])));
 const bytes=zip();const result=extractPptx(bytes);
 assert.deepEqual(parsePages(result.text).map(p=>[p.page,p.text]),[[1,'First & foremost.'],[2,'Second slide text.']]);
 for(const type of ['application/vnd.openxmlformats-officedocument.presentationml.presentation','application/zip','']){
  const imported=await inspectFile({name:'slides.pptx',type,size:bytes.length,arrayBuffer:async()=>bytes.buffer});
  assert.equal(imported.kind,'pptx');
 }
 assert.throws(()=>extractPptx(new Uint8Array([80,75])),/valid PPTX/);
 assert.throws(()=>extractPptx(zip({'ppt/vbaProject.bin':'macro'})),/Macros/);
 assert.throws(()=>extractPptx(zip({'ppt/embeddings/object.bin':'embedded'})),/embedded/);
 assert.throws(()=>extractPptx(zip({'../unsafe.xml':'x'})),/Unsafe/);
 assert.throws(()=>extractPptx(zip({'ppt/slides/slide2.xml':'<!DOCTYPE evil><a:t>Text</a:t>'})),/entities/);
 assert.throws(()=>extractPptx(zip({'ppt/slides/slide2.xml':'A'.repeat(9*1024*1024)})),/safe limits/);
 assert.throws(()=>extractPptx(zip({'ppt/_rels/presentation.xml.rels':raw['ppt/_rels/presentation.xml.rels'].replace('slides/slide2.xml','https://invalid/slide.xml')})),/relationship/);
 assert.throws(()=>extractPptx(zip({'ppt/slides/slide1.xml':'<p:sld/>','ppt/slides/slide2.xml':'<p:sld/>'})),/no readable/);
 assert.throws(()=>extractPptx(zip({'[Content_Types].xml':'application/vnd.ms-powerpoint.presentation.macroEnabled.main+xml'})),/non-macro/);
});
