import test from 'node:test';
import assert from 'node:assert/strict';
import * as db from '../js/db.js';

test('failed book serialization leaves no partial book or chunks in memory fallback',async()=>{
 const id='atomic-bad';
 await assert.rejects(db.saveBookIndex({book:{id},chunks:[{id:'first',bookId:id},{id:'bad',bookId:id,uncloneable:()=>{}}]}));
 assert.equal(await db.getBook(id),null);
 assert.deepEqual(await db.getBookChunks(id),[]);
 await db.saveBookIndex({book:{id:'valid'},chunks:[{id:'valid-chunk',bookId:'valid'}]});
 assert.equal((await db.getBook('valid')).id,'valid');
 assert.equal((await db.getBookChunks('valid')).length,1);
 await db.deleteBook('valid');
});
