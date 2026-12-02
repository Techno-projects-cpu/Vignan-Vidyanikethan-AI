/** Inert DOCX text only: bounded ZIP parts, no HTML rendering, macros or relationships. */
import {unzipSync} from '../vendor/fflate/fflate.js';
const MAX_XML_BYTES=8*1024*1024;
function decodeXml(text){
 return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(all,key)=>{
  if(key[0]==='#'){const n=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):parseInt(key.slice(1),10);return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):'';}
  return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[key.toLowerCase()] || all;
 });
}
export function extractDocx(bytes){
 if(bytes.length<22 || bytes[0]!==0x50 || bytes[1]!==0x4b)throw new Error("Not a valid DOCX archive. Export as PDF or text.");
 let parts,entries=0,total=0;const seen=new Set();
 try{
  parts=unzipSync(bytes,{filter:entry=>{
   if(++entries>1024||entry.name.split('/').includes('..')||entry.name.startsWith('/')||entry.name.includes('\\'))throw new Error('Unsafe DOCX archive');
   if(/vbaProject|^word\/embeddings\//i.test(entry.name))throw new Error('Macros and embedded files are not supported');
   if(!['[Content_Types].xml','word/document.xml','word/footnotes.xml','word/endnotes.xml'].includes(entry.name))return false;
   if(seen.has(entry.name))throw new Error('Duplicate DOCX parts');seen.add(entry.name);
   if(![0,8].includes(entry.compression)||entry.size>MAX_XML_BYTES||(entry.compression===0&&entry.size!==entry.originalSize))throw new Error("Invalid DOCX part size or compression");
   total+=entry.originalSize;
   if(total>MAX_XML_BYTES||entry.originalSize>Math.max(65536,entry.size*200))throw new Error('DOCX expands beyond safe limits');
   return true;
  }});
 }catch(error){throw new Error(`Could not read DOCX: ${error.message || 'invalid archive'}. Export it as PDF or plain text.`);}
 if(!parts['word/document.xml']||!parts['[Content_Types].xml'])throw new Error('Not a valid DOCX document. A renamed ZIP or old .doc file will not work.');
 const decoder=new TextDecoder('utf-8',{fatal:true});let text='';
 for(const [name,data] of Object.entries(parts)){
  const xml=decoder.decode(data);
  if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw new Error('DOCX XML entities are not supported.');
  if(name==='[Content_Types].xml'){
   if(!xml.includes('application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'))throw new Error('Only standard, non-macro DOCX documents are supported.');
   continue;
  }
  // Read Word text nodes only. Relationships, images, objects and scripts are never opened.
  for(const match of xml.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<\/w:p\s*>|<w:(?:tab|br|cr)\b[^>]*\/?\s*>/g))text+=match[1]!==undefined?decodeXml(match[1]):'\n';
 }
 text=text.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
 if(!text)throw new Error('This DOCX contains no readable text. Image-only documents need OCR first.');
 return {kind:'docx',text};
}
