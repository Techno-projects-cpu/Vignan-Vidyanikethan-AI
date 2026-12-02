/** Bounded, key-scoped Gemini text model discovery. Never persists credentials. */
import { fingerprintKey } from './key-pool.js?v=110';
const cache=new Map();
export function rankGeminiModels(models=[]){
 return models.filter(m=>/^models\/gemini-[\w.-]+$/.test(m?.name||'') && m.supportedGenerationMethods?.includes('generateContent') && !/embedding|image|tts|audio|robotics|computer-use|live|research|vision/i.test(m.name)).map(m=>m.name.slice(7)).sort((a,b)=>{
  const score=name=>{const version=name.match(/gemini-(\d+)(?:\.(\d+))?/);return Number(version?.[1]||0)*10000+Number(version?.[2]||0)*1000+(/pro/.test(name)?300:/flash-lite/.test(name)?100:200)-(/preview|exp/.test(name)?50000:0);};
  return score(b)-score(a)||a.localeCompare(b);
 });
}
export async function discoverGeminiModel(provider,{fetchImpl=fetch,signal,now=Date.now()}={}){
 if(provider.model && provider.model!=='auto')return provider;
 if(!/^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/openai\/?$/.test(provider.endpoint||''))throw new Error('Gemini auto selection requires the official Google endpoint. Set an explicit model for a custom endpoint.');
 const identity=fingerprintKey(provider.apiKey||'');const cached=cache.get(identity);
 if(cached?.expires>now)return {...provider,model:cached.models[0],fallbackModels:cached.models.slice(1)};
 let token='',models=[];
 for(let page=0;page<3;page++){
  const url=new URL('https://generativelanguage.googleapis.com/v1beta/models');url.searchParams.set('pageSize','100');if(token)url.searchParams.set('pageToken',token);
  const response=await fetchImpl(url,{headers:{'x-goog-api-key':provider.apiKey,Accept:'application/json'},redirect:'error',signal});
  if(!response.ok)throw new Error(`Gemini model discovery failed (HTTP ${response.status}). Check key permissions/quota or choose a model manually.`);
  const raw=await response.text();if(raw.length>1024*1024)throw new Error('Gemini model list is too large.');
  const data=JSON.parse(raw);models.push(...(Array.isArray(data.models)?data.models:[]));token=data.nextPageToken;if(!token)break;
 }
 const ranked=rankGeminiModels(models).slice(0,3);const model=ranked[0];if(!model)throw new Error('No supported Gemini text model was advertised for this key. Choose a model manually or check Google AI Studio.');
 while(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(identity,{models:ranked,expires:now+5*60000});return {...provider,model,fallbackModels:ranked.slice(1)};
}
