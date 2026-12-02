/** Inert, bounded PowerPoint text extraction; never renders slides or follows URLs. */
import {unzipSync} from '../vendor/fflate/fflate.js';
const LIMIT=8*1024*1024;
function decode(text){
 return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(all,key)=>{
  if(key[0]==='#'){const n=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):parseInt(key.slice(1),10);return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):'';}
  return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[key.toLowerCase()]||all;
 });
}
function attrs(tag){return Object.fromEntries([...tag.matchAll(/([\w:]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1],decode(m[2]??m[3])]));}
export function extractPptx(bytes){
 if(bytes.length<22||bytes[0]!==80||bytes[1]!==75)throw new Error('Not a valid PPTX archive. Export as PDF or text.');
 let entries=0,total=0;const seen=new Set();
 const parts=unzipSync(bytes,{filter:entry=>{
  if(++entries>2048||entry.name.split('/').includes('..')||entry.name.startsWith('/')||entry.name.includes('\\'))throw new Error('Unsafe PPTX archive');
  if(/vbaProject|^ppt\/embeddings\//i.test(entry.name))throw new Error('Macros and embedded files are not supported');
  if(!['[Content_Types].xml','ppt/presentation.xml','ppt/_rels/presentation.xml.rels'].includes(entry.name)&&!/^ppt\/slides\/slide\d+\.xml$/.test(entry.name))return false;
  if(seen.has(entry.name))throw new Error('Duplicate PPTX parts');seen.add(entry.name);
  total+=entry.originalSize;
  if(![0,8].includes(entry.compression)||entry.size>LIMIT||total>LIMIT||entry.originalSize>Math.max(65536,entry.size*200)||(entry.compression===0&&entry.size!==entry.originalSize))throw new Error('PPTX expands beyond safe limits');
  return true;
 }});
 const decoder=new TextDecoder('utf-8',{fatal:true});const xml={};
 for(const [name,data] of Object.entries(parts)){
  xml[name]=decoder.decode(data);
  if(/<!DOCTYPE|<!ENTITY/i.test(xml[name]))throw new Error('PPTX XML entities are not supported');
 }
 if(!xml['[Content_Types].xml']?.includes('application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml')||!xml['ppt/presentation.xml']||!xml['ppt/_rels/presentation.xml.rels'])throw new Error('Only standard, non-macro PPTX presentations are supported. Old .ppt files need PDF export.');
 const relationships=new Map();
 for(const match of xml['ppt/_rels/presentation.xml.rels'].matchAll(/<Relationship\b[^>]*>/g)){
  const a=attrs(match[0]);if(!a.Type?.endsWith('/slide'))continue;
  if(!a.Id||relationships.has(a.Id)||a.TargetMode==='External'||! /^(?:slides\/slide\d+\.xml|\/ppt\/slides\/slide\d+\.xml)$/.test(a.Target||''))throw new Error('Invalid PPTX slide relationship');
  relationships.set(a.Id,a.Target.startsWith('/')?a.Target.slice(1):'ppt/'+a.Target);
 }
 const pages=[];const used=new Set();
 for(const match of xml['ppt/presentation.xml'].matchAll(/<p:sldId\b[^>]*>/g)){
  const path=relationships.get(attrs(match[0])['r:id']);
  if(!path||!xml[path]||used.has(path))throw new Error('Missing or duplicate PPTX slide');
  used.add(path);let text='';
  for(const node of xml[path].matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>|<\/a:p\s*>|<a:br\b[^>]*\/?\s*>/g))text+=node[1]!==undefined?decode(node[1]):'\n';
  pages.push(text.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim());
 }
 if(!pages.some(Boolean))throw new Error('This PPTX has no readable slide text. Export image-only slides with OCR first.');
 // Existing text ingestion preserves explicit page markers, so citations follow
 // presentation order (not ZIP order or slide filename numbering).
 return {kind:'pptx',text:pages.map((text,i)=>`[[page:${i+1}]]\n${text}`).join('\n\n')};
}
