import test from 'node:test';
import assert from 'node:assert/strict';

test('pasted public domains gain HTTPS without allowing non-web or credential URLs',async()=>{
 const {normalizePublicUrl}=await import('../js/link-reader.js');
 assert.equal(normalizePublicUrl('  example.org/notes.pdf  '),'https://example.org/notes.pdf');
 assert.throws(()=>normalizePublicUrl('javascript:alert(1)'),/public/);
 assert.throws(()=>normalizePublicUrl('https://user:pass@example.org/a'),/credentials/);
 assert.throws(()=>normalizePublicUrl('https://example.org/a?token=secret'),/credentials/);
});

test('one web input accepts searches and bare domains, but never searches dangerous URL schemes',async()=>{
 const {classifyWebInput}=await import('../js/link-reader.js');
 for(const query of ['class 10 science book','photosynthesis explained','site:ncert.nic.in science','Physics: heat'])assert.deepEqual(classifyWebInput(query),{kind:'search',value:query});
 assert.deepEqual(classifyWebInput('example.org/book.pdf'),{kind:'url',value:'https://example.org/book.pdf'});
 assert.deepEqual(classifyWebInput('https://example.org/a'),{kind:'url',value:'https://example.org/a'});
 for(const raw of ['javascript:alert(1)','file:///etc/passwd','https://u:p@example.org','https://example.org?token=x',''])assert.throws(()=>classifyWebInput(raw));
});

test('streamed remote downloads cancel at the cap even with no Content-Length',async()=>{
 const {readLimitedDownload}=await import('../js/link-reader.js');let cancelled=false;
 const source=new ReadableStream({start(controller){controller.enqueue(new Uint8Array(5));controller.enqueue(new Uint8Array(5));},cancel(){cancelled=true;}});
 await assert.rejects(readLimitedDownload(new Response(source),8),/larger/);assert.equal(cancelled,true);
 assert.deepEqual([...await readLimitedDownload(new Response(new Uint8Array([1,2,3])),3)],[1,2,3]);
});
