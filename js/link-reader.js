import { withNetworkDeadline } from "./util.js?v=121";
/** Read public links through the bounded, same-origin server fetcher. */
import { inspectFileBytes, MAX_REMOTE_BYTES } from "./files.js?v=121";
import { extractPdfPages } from "./ingest.js?v=121";
import { safeUrl } from "./util.js?v=121";

/** Accept ordinary pasted domains without weakening the server URL guard. */
export function normalizePublicUrl(value=''){
 const raw=String(value).trim();
 const candidate=/^[a-z0-9](?:[a-z0-9.-]*\.)[a-z]{2,}(?::\d+)?(?:[/?#]|$)/i.test(raw)?'https://'+raw:raw;
 if(!safeUrl(candidate))throw new Error('Enter a public http or https URL, such as https://example.org/book.pdf.');
 if(hasLinkCredentials(candidate))throw new Error('Use a public link without passwords or signed credentials.');
 return new URL(candidate).href;
}

/** Distinguish searches from addresses without making ordinary questions URLs. */
export function classifyWebInput(value='') {
 const text=String(value).trim();
 if(!text)throw new Error('Type a topic, book title or website address.');
 if(text.length>2048)throw new Error('Use a shorter search or website address (up to 2048 characters).');
 if(/^(?:[a-z][a-z\d+.-]*:\/\/|(?:javascript|data|file|vbscript|mailto):)/i.test(text) || /^(?:www\.|[^\s/]+\.[a-z]{2,}(?::\d+)?(?:[/?#]|$))/i.test(text))return {kind:'url',value:normalizePublicUrl(text)};
 return {kind:'search',value:text.slice(0,300)};
}

export function firstLink(text = "") {
  const match = String(text).match(/https?:\/\/[^\s<>"'`]+/i);
  if (!match) return "";
  // Punctuation following a pasted URL is usually part of the sentence.
  let value = match[0].replace(/[.,!?;:]+$/, "");
  if (value.endsWith(")") && (value.match(/\)/g) || []).length > (value.match(/\(/g) || []).length) value = value.slice(0, -1);
  return safeUrl(value) || "";
}

export function hasLinkCredentials(url) {
  try {
    const parsed = new URL(url);
    if (parsed.username || parsed.password) return true;
    return [...parsed.searchParams.keys()].some((key) => /^(?:token|access[_-]?token|api[_-]?key|key|credential|session(?:id)?|jwt|auth(?:orization)?|password|passwd|secret|signature|sig|policy|key-pair-id|awsaccesskeyid|googleaccessid|__cf_chl_tk|x-amz-.+|x-goog-.+)$/i.test(key));
  } catch { return false; }
}

function safeFileName(url) {
  try {
    const path = new URL(url).pathname.split("/").filter(Boolean).pop() || "webpage";
    return decodeURIComponent(path).replace(/[\\/\u0000-\u001f]/g, "_").slice(0, 140) || "webpage";
  } catch { return "webpage"; }
}

/** Enforce the byte cap while streaming even when Content-Length is absent. */
export async function readLimitedDownload(response,limit=MAX_REMOTE_BYTES){
 if(!response.body?.getReader){const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length>limit)throw new Error('The remote file is larger than 12 MB.');return bytes;}
 const reader=response.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new Error('The remote file is larger than 12 MB.');}chunks.push(value);}}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes;
}

async function downloadPublicLinkInternal(url, { signal, discover = false } = {}) {
  if (globalThis.navigator?.onLine === false) throw new Error("Web fetch needs an internet connection. Previously imported books remain available offline.");
  url=normalizePublicUrl(url);
  if (hasLinkCredentials(url)) throw new Error("Please use a public link without usernames, passwords or signed credentials.");
  const response = await fetch("api/fetch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
    signal,
  });
  if (!response.ok) {
    let error = [404, 405].includes(response.status) ? "Web fetch is not available on this deployment. Use the full server-backed site, or upload the downloaded PDF." : "Could not read that public link.";
    try { error = (await response.json()).error || error; } catch { /* use generic message */ }
    throw new Error(error);
  }
  if (!response.headers.get("X-Vignan-Content-Type")) throw new Error("This deployment did not return a web-fetch response. Use the server-backed site or upload the downloaded PDF.");
  const length = Number(response.headers.get("Content-Length"));
  if (Number.isFinite(length) && length > MAX_REMOTE_BYTES) throw new Error("The remote file is larger than 12 MB.");
  let finalUrl = url;
  try { finalUrl = decodeURIComponent(response.headers.get("X-Vignan-Source-URL") || "") || url; } catch { /* preserve the requested URL */ }
  if (!safeUrl(finalUrl) || hasLinkCredentials(finalUrl)) throw new Error("The website returned an invalid or private source URL.");
  const type = response.headers.get("X-Vignan-Content-Type") || "";
  const bytes = await readLimitedDownload(response,MAX_REMOTE_BYTES);
  if (bytes.length > MAX_REMOTE_BYTES) throw new Error("The remote file is larger than 12 MB.");
  if (discover) {
    if (bytes[0]===37 && bytes[1]===80 && bytes[2]===68 && bytes[3]===70) return {url:finalUrl,document:true,links:[]};
    const html = new TextDecoder().decode(bytes);
    if (!/html/i.test(type) && !/^\s*(?:<!doctype\s+html|<html\b)/i.test(html)) throw new Error('This is a document, not a webpage. Use Import link to save it.');
    const template = document.createElement('template');
    template.innerHTML = html; // Inert template: never attach remote markup or execute it.
    const candidates = [...template.content.querySelectorAll('a[href]')].slice(0, 2000).map(a=>({href:a.getAttribute('href'),title:a.textContent}));
    // Static document viewers often expose the PDF as an embed, not an anchor.
    for (const node of [...template.content.querySelectorAll('iframe[src],embed[src],object[data]')].slice(0,100)) {
      const href=node.getAttribute('src')||node.getAttribute('data');
      if (/\.pdf(?:[?#]|$)/i.test(href||'')) candidates.unshift({href,title:node.getAttribute('title')||'Embedded PDF document'});
    }
    return {url:finalUrl,links:publicLinksFromCandidates(candidates,finalUrl)};
  }
  let name = safeFileName(finalUrl);
  // A repository named e.g. "demo.js" is still a text README, not a script.
  // The server supplies a filename only for its structured repository reader.
  try {
    const supplied = response.headers.get("X-Vignan-File-Name");
    if (supplied) name = decodeURIComponent(supplied).slice(0, 140);
  } catch { /* retain the URL-derived name */ }
  const inspected = inspectFileBytes(bytes, { name, mime: type });
  const file = new File([bytes], inspected.name, { type: inspected.kind === "pdf" ? "application/pdf" : "text/plain" });
  return { url: finalUrl, file, inspected };
}

async function readPublicLinkInternal(url, { signal, onProgress } = {}) {
  const result = await downloadPublicLink(url, { signal });
  const { inspected, file } = result;
  const pages = inspected.kind === "pdf"
    ? await extractPdfPages(file, onProgress, signal)
    : [{ page: 1, text: inspected.text, heading: inspected.title || "Online source" }];
  const title = inspected.title || inspected.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") || new URL(result.url).hostname;
  return { ...result, title: title.slice(0, 120), pages };
}

/** Bound PDF extraction too, not just the HTTP response. */
export function readPublicLink(url, options = {}) {
  return withNetworkDeadline(signal => readPublicLinkInternal(url, { ...options, signal }), { signal: options.signal, timeoutMs: 60000 });
}

export function downloadPublicLink(url, options = {}) {
  return withNetworkDeadline(signal => downloadPublicLinkInternal(url, { ...options, signal }), { signal: options.signal, timeoutMs: 25000 });
}


/** Bounded discovery only: links are never fetched until the student chooses one. */
export function publicLinksFromCandidates(candidates,baseUrl){
 const seen=new Set(),links=[];
 for(const candidate of candidates.slice(0,2000)){
  const raw=String(candidate.href||'').trim();if(!raw||raw.startsWith('#'))continue;
  let url;try{url=new URL(raw,baseUrl);}catch{continue;}
  if(!safeUrl(url.href)||hasLinkCredentials(url.href))continue;
  const host=url.hostname.toLowerCase().replace(/\.$/,'');
  if(host==='localhost'||!host.includes('.')||/\.(local|internal|lan|home|arpa)$/.test(host)||/^\[|^\d+\.\d+\.\d+\.\d+$/.test(host))continue;
  if(/\.(?:exe|zip|rar|7z|js|css|png|jpe?g|gif|svg|webp|avif|mp[34])$/i.test(url.pathname))continue;
  url.hash='';if(url.href.length>2048||url.href===baseUrl||seen.has(url.href))continue;seen.add(url.href);
  const title=String(candidate.title||'').replace(/\s+/g,' ').trim().slice(0,180)||url.pathname.slice(-100)||host;
  const pdf=/\.pdf$/i.test(url.pathname);
  links.push({url:url.href,title,pdf});
 }
 return links.sort((a,b)=>Number(b.pdf)-Number(a.pdf)||Number(/textbook|e-?book|పాఠ్య|పుస్తక/i.test(b.title+b.url))-Number(/textbook|e-?book|పాఠ్య|పుస్తక/i.test(a.title+a.url))).slice(0,60);
}

export function discoverPublicLinks(url,options={}){
 return withNetworkDeadline(signal=>downloadPublicLinkInternal(url,{...options,signal,discover:true}),{signal:options.signal,timeoutMs:25000});
}
