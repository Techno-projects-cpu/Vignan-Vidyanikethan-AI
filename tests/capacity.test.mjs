import test from 'node:test';
import assert from 'node:assert/strict';
import {createCapacityGate,createKeyRotation} from '../server/capacity.mjs';
test('concurrent work has a hard bound and leases release exactly once',()=>{
 const gate=createCapacityGate(8),leases=Array.from({length:8},()=>gate.acquire());assert.equal(gate.active,8);assert.equal(gate.acquire(),null);leases[0]();leases[0]();assert.equal(gate.active,7);const next=gate.acquire();assert.equal(gate.active,8);next();leases.forEach(r=>r());assert.equal(gate.active,0);
});

test('official key first attempts rotate without mutation or loss',()=>{
 const rotate=createKeyRotation(),keys=['a','b','c'];assert.deepEqual(rotate(keys),['a','b','c']);assert.deepEqual(rotate(keys),['b','c','a']);assert.deepEqual(rotate(keys),['c','a','b']);assert.deepEqual(keys,['a','b','c']);assert.deepEqual(rotate([]),[]);
});
