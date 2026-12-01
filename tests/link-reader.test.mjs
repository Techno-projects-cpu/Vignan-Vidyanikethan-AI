import test from 'node:test';
import assert from 'node:assert/strict';

test('pasted public domains gain HTTPS without allowing non-web or credential URLs',async()=>{
 const {normalizePublicUrl}=await import('../js/link-reader.js');
 assert.equal(normalizePublicUrl('  example.org/notes.pdf  '),'https://example.org/notes.pdf');
 assert.throws(()=>normalizePublicUrl('javascript:alert(1)'),/public/);
 assert.throws(()=>normalizePublicUrl('https://user:pass@example.org/a'),/credentials/);
 assert.throws(()=>normalizePublicUrl('https://example.org/a?token=secret'),/credentials/);
});
