import test from 'node:test';
import assert from 'node:assert/strict';
import {rankGeminiModels,discoverGeminiModel} from '../js/gemini-models.js';
const entry=name=>({name:'models/'+name,supportedGenerationMethods:['generateContent']});
test('Gemini auto ranks advertised stable text models without inventing IDs',()=>{
 assert.deepEqual(rankGeminiModels(['gemini-2.5-flash','gemini-2.5-pro','gemini-3-pro-preview','gemini-2.5-flash-image'].map(entry)),['gemini-2.5-pro','gemini-2.5-flash','gemini-3-pro-preview']);
});
test('Gemini lists models using header auth, caches by key and preserves manual selection',async()=>{
 let calls=0;const provider={model:'auto',endpoint:'https://generativelanguage.googleapis.com/v1beta/openai',apiKey:'test-discovery-key'};
 const fetchImpl=async(url,options)=>{calls++;assert.equal(new URL(url).origin,'https://generativelanguage.googleapis.com');assert.equal(options.headers['x-goog-api-key'],provider.apiKey);assert.ok(!String(url).includes(provider.apiKey));return new Response(JSON.stringify({models:[entry('gemini-2.5-flash')]}));};
 assert.equal((await discoverGeminiModel(provider,{fetchImpl,now:1})).model,'gemini-2.5-flash');await discoverGeminiModel(provider,{fetchImpl,now:2});assert.equal(calls,1);
 assert.equal((await discoverGeminiModel({...provider,model:'my-explicit-model'},{fetchImpl})).model,'my-explicit-model');assert.equal(calls,1);
 await assert.rejects(discoverGeminiModel({...provider,endpoint:'https://other.example/api'},{fetchImpl}),/official/);
});
test('Gemini discovery fails clearly rather than guessing when no text model is available',async()=>{
 await assert.rejects(discoverGeminiModel({model:'auto',endpoint:'https://generativelanguage.googleapis.com/v1beta/openai',apiKey:'no-model-test'},{fetchImpl:async()=>new Response('{"models":[]}')}),/No supported/);
});

test('browser Gemini auto retries an advertised fallback after model quota failure and reports actual model',async()=>{
 const {postModelRequest}=await import('../js/providers.js');const old=globalThis.fetch;const calls=[];
 globalThis.fetch=async(url,options)=>{
  if(String(url).includes('/models?'))return new Response(JSON.stringify({models:[entry('gemini-2.5-pro'),entry('gemini-2.5-flash')]}));
  const body=JSON.parse(options.body);calls.push(body.model);
  return body.model.includes('pro')?new Response('{"error":{"message":"quota exceeded"}}',{status:429}):new Response('{"choices":[{"message":{"content":"answer"}}]}');
 };
 try{const result=await postModelRequest({id:'gemini',kind:'openai',endpoint:'https://generativelanguage.googleapis.com/v1beta/openai',model:'auto',apiKey:'browser-fallback-test',needsKey:true},[{role:'user',content:'test'}]);assert.deepEqual(calls,['gemini-2.5-pro','gemini-2.5-flash']);assert.equal(result.model,'gemini-2.5-flash');}finally{globalThis.fetch=old;}
});
