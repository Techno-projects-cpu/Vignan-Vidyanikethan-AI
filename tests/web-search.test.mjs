import test from "node:test";
import assert from "node:assert/strict";
import {
  duckDuckGoUrl,
  mergeSearchResults,
  parseDuckDuckGo,
  parseWikipediaResults,
  searchOutside,
  searchWikipedia,
  wikipediaSearchUrl,
} from "../server/web-search.mjs";

const payload = {
  query: { pages: [
    { title: "Second article", index: 2, extract: "Second article is an example of a public encyclopedic page with readable text.", fullurl: "http://attacker.invalid/" },
    { title: "Quantum mechanics", index: 1, extract: "Quantum mechanics describes physics. ".repeat(25) },
    { title: "Missing", missing: true },
  ] },
};

test("Wikipedia search is fixed-host, keyless, ranked, and returns bounded plain snippets", async () => {
  const url = new URL(wikipediaSearchUrl("quantum mechanics"));
  assert.equal(url.origin, "https://en.wikipedia.org");
  assert.equal(url.searchParams.get("gsrsearch"), "quantum mechanics");
  assert.equal(url.searchParams.get("explaintext"), "1");
  const results = parseWikipediaResults(payload);
  assert.equal(results.length, 2);
  assert.equal(results[0].title, "Quantum mechanics");
  assert.equal(results[1].url, "https://en.wikipedia.org/wiki/Second_article");
  assert.ok(results[0].snippet.length > 220, "excerpts are not reduced to tiny search snippets");
  let options;
  const loaded = await searchWikipedia("quantum mechanics", { fetchImpl: async (target, init) => {
    assert.match(target, /^https:\/\/en\.wikipedia\.org\/w\/api\.php\?/);
    options = init;
    return new Response(JSON.stringify(payload), { headers: { "content-type": "application/json" } });
  } });
  assert.equal(loaded[0].title, "Quantum mechanics");
  assert.match(options.headers["User-Agent"], /VignanVidyanikethanAI/);
  assert.match(options.headers["User-Agent"], /github\.com/);
  assert.equal(options.redirect, "error");
  assert.ok(options.signal);
});

test("Wikipedia failures and oversized responses are rejected rather than fabricated", async () => {
  await assert.rejects(searchWikipedia("test", { fetchImpl: async () => new Response("busy", { status: 429 }) }), /429/);
  await assert.rejects(searchWikipedia("test", { fetchImpl: async () => new Response("{}", { headers: { "content-length": "2000000" } }) }), /too large/i);
  await assert.rejects(searchWikipedia("test", { fetchImpl: async () => new Response(JSON.stringify({ error: { code: "denied" } })) }), /unavailable/i);
  assert.deepEqual(parseWikipediaResults({ query: {} }), []);
});

test("DuckDuckGo abstracts, nested related topics and duplicates are handled safely", async () => {
  const payload = {
    Heading: "Photosynthesis",
    AbstractText: "Photosynthesis is the process by which plants convert light energy into chemical energy.",
    AbstractURL: "https://en.wikipedia.org/wiki/Photosynthesis",
    RelatedTopics: [
      { Text: "Chlorophyll - the green pigment", FirstURL: "https://en.wikipedia.org/wiki/Chlorophyll" },
      { Topics: [{ Text: "Leaf - plant organ", FirstURL: "https://en.wikipedia.org/wiki/Leaf" }, { Text: "", FirstURL: "" }] },
      { Text: "Unsafe", FirstURL: "javascript:alert(1)" },
    ],
  };
  const results = parseDuckDuckGo(payload);
  assert.equal(results.length, 3);
  assert.equal(results[0].domain, "en.wikipedia.org");
  assert.ok(results.every((result) => result.url.startsWith("https://")));
  assert.equal(parseDuckDuckGo({}).length, 0);
  assert.match(duckDuckGoUrl("a b"), /q=a(%20|\+)b/);
  assert.match(duckDuckGoUrl("x"), /format=json/);
  assert.equal(new URL(duckDuckGoUrl("x")).hostname, "api.duckduckgo.com");
});

test("provider results merge without duplicates and keep the best order", () => {
  const merged = mergeSearchResults([
    [{ url: "https://a.example/1", title: "A" }, { url: "https://b.example/2", title: "B" }],
    [{ url: "https://b.example/2#part", title: "B again" }, { url: "https://c.example/3", title: "C" }],
  ], 6);
  assert.deepEqual(merged.map((result) => result.title), ["A", "B", "C"]);
  assert.equal(mergeSearchResults([[], null, undefined]).length, 0);
  assert.equal(mergeSearchResults([[{ url: "https://a.example/1", title: "A" }, { url: "https://b.example/2", title: "B" }]], 1).length, 1);
});

test("outside search asks several keyless providers and survives one of them failing", async () => {
  const wiki = { query: { pages: [{ title: "Photosynthesis", index: 1, extract: "Plants make food from light, water and carbon dioxide." }] } };
  const ddg = { Heading: "Photosynthesis", AbstractText: "Photosynthesis turns light into chemical energy in plants.", AbstractURL: "https://en.wikipedia.org/wiki/Photosynthesis_extra" };
  const seen = [];
  const combined = await searchOutside("photosynthesis", {
    fetchImpl: async (target) => {
      seen.push(String(target));
      if (String(target).includes("duckduckgo")) return new Response(JSON.stringify(ddg), { headers: { "content-type": "application/json" } });
      return new Response(JSON.stringify(wiki), { headers: { "content-type": "application/json" } });
    },
  });
  assert.ok(seen.some((url) => url.includes("wikipedia.org")));
  assert.ok(seen.some((url) => url.includes("duckduckgo")));
  assert.ok(combined.results.length >= 2);
  assert.ok(combined.providers.includes("Wikipedia"));
  assert.ok(combined.providers.includes("DuckDuckGo"));

  const partial = await searchOutside("photosynthesis", {
    fetchImpl: async (target) => {
      if (String(target).includes("duckduckgo")) return new Response("down", { status: 502 });
      return new Response(JSON.stringify(wiki), { headers: { "content-type": "application/json" } });
    },
  });
  assert.equal(partial.results.length, 1);
  assert.ok(partial.errors.some((error) => /DuckDuckGo/.test(error)));

  const failed = await searchOutside("photosynthesis", { fetchImpl: async () => new Response("no", { status: 500 }) });
  assert.equal(failed.results.length, 0);
  assert.ok(failed.errors.length >= 2);
  assert.deepEqual((await searchOutside("   ")).results, []);
});

test("non-English questions also try the matching Wikipedia edition", async () => {
  const hosts = [];
  await searchOutside("विद्यालय", {
    language: "hi",
    fetchImpl: async (target) => {
      hosts.push(new URL(String(target)).hostname);
      if (String(target).includes("duckduckgo")) return new Response("{}", { headers: { "content-type": "application/json" } });
      return new Response(JSON.stringify({ query: { pages: [{ title: "परीक्षण", index: 1, extract: "परीक्षण पाठ जो पर्याप्त लंबा है ताकि परिणाम मान्य हो सके।" }] } }), { headers: { "content-type": "application/json" } });
    },
  });
  assert.ok(hosts.includes("hi.wikipedia.org"), hosts.join(","));
  assert.ok(hosts.includes("en.wikipedia.org"), "an English article is tried as a second opinion");
});

test("Simple English is used only when nothing else returned", async () => {
  const hosts = [];
  const result = await searchOutside("volcano", {
    fetchImpl: async (target) => {
      const host = new URL(String(target)).hostname;
      hosts.push(host);
      if (host.includes("duckduckgo")) return new Response("{}", { headers: { "content-type": "application/json" } });
      if (host.startsWith("en.")) return new Response(JSON.stringify({ query: { pages: [] } }), { headers: { "content-type": "application/json" } });
      return new Response(JSON.stringify({ query: { pages: [{ title: "Volcano", index: 1, extract: "A volcano is a mountain that can erupt with hot rock." }] } }), { headers: { "content-type": "application/json" } });
    },
  });
  assert.ok(hosts.includes("simple.wikipedia.org"));
  assert.equal(result.results.length, 1);
  assert.ok(result.providers.includes("Simple English Wikipedia"));
});

test("each provider gets the query shape it handles best", async () => {
  const asked = [];
  await searchOutside("vignan vidyanikethan school", {
    natural: "Can you tell me more about Vignan Vidyanikethan school?",
    fetchImpl: async (target) => {
      const url = new URL(String(target));
      if (url.hostname.includes("duckduckgo")) asked.push(["ddg", url.searchParams.get("q")]);
      else asked.push(["wiki", url.searchParams.get("gsrsearch")]);
      return new Response(JSON.stringify({ query: { pages: [] } }), { headers: { "content-type": "application/json" } });
    },
  });
  const ddg = asked.find(([source]) => source === "ddg");
  const wiki = asked.find(([source]) => source === "wiki");
  assert.equal(wiki[1], "vignan vidyanikethan school");
  assert.equal(ddg[1], "Can you tell me more about Vignan Vidyanikethan school?");
});

test('book search returns bounded readable public-domain downloads, not metadata or protected books',async()=>{
 const {searchBooks}=await import('../server/web-search.mjs');let requested;
 const outcome=await searchBooks('Pride & Prejudice',{fetchImpl:async url=>{requested=new URL(url);return new Response(JSON.stringify({results:[
 {id:1342,title:'Pride and Prejudice',copyright:false,authors:[{name:'Jane Austen'}],languages:['en'],formats:{'text/plain; charset=utf-8':'https://www.gutenberg.org/ebooks/1342.txt.utf-8'}},
 {id:2,title:'Protected',copyright:true,formats:{'text/plain':'https://www.gutenberg.org/2.txt'}},
 {id:3,title:'Bad host',copyright:false,formats:{'text/plain':'http://127.0.0.1/private'}},
 {id:4,title:'ZIP only',copyright:false,formats:{'text/plain':'https://www.gutenberg.org/4.zip'}}
 ]}),{headers:{'content-type':'application/json'}});}});
 assert.equal(requested.origin,'https://gutendex.com');assert.equal(requested.searchParams.get('search'),'Pride & Prejudice');
 assert.equal(outcome.results.length,1);assert.match(outcome.results[0].url,/1342\.txt/);assert.match(outcome.results[0].snippet,/Jane Austen/);
});

test('full web search keeps the provider credential in the upstream server request only',async()=>{
 const {searchBrave}=await import('../server/web-search.mjs');let auth;
 const results=await searchBrave('class 10 official science textbook',{key:'test-only-brave',fetchImpl:async(url,options)=>{
 assert.equal(new URL(url).origin,'https://api.search.brave.com');auth=options.headers['X-Subscription-Token'];assert.equal(options.redirect,'error');
 return new Response(JSON.stringify({web:{results:[{title:'Official book',url:'https://education.example.org/science.pdf',description:'Download official science book'}]}}));
 }});
 assert.equal(auth,'test-only-brave');assert.equal(results.length,1);assert.match(results[0].provider,/Brave/);assert.ok(!JSON.stringify(results).includes('test-only-brave'));
});

test('Tavily and Serper add real web-index adapters with private header authentication',async()=>{
 const {searchTavily,searchSerper}=await import('../server/web-search.mjs');
 const calls=[];
 const fetchImpl=async(url,options)=>{
  calls.push({url:String(url),...options});
  return new Response(JSON.stringify(String(url).includes('tavily')?{results:[{title:'Official science',url:'https://science.example/topic',content:'Science evidence'}]}:{organic:[{title:'University',link:'https://university.example/research',snippet:'Research evidence'}]}));
 };
 const tavily=await searchTavily('science',{key:'fixture-private',fetchImpl});
 const serper=await searchSerper('science',{key:'fixture-private',fetchImpl});
 assert.equal(tavily[0].provider,'Tavily Web Search');assert.equal(serper[0].provider,'Serper Google Search');
 assert.equal(calls[0].headers.Authorization,'Bearer fixture-private');assert.equal(calls[1].headers['X-API-KEY'],'fixture-private');
 for(const call of calls){assert.ok(!call.url.includes('fixture-private'));assert.equal(call.redirect,'error');}
 assert.ok(!JSON.stringify([tavily,serper]).includes('fixture-private'));
 await assert.rejects(searchTavily('x',{key:'fixture-private',fetchImpl:async()=>new Response('denied',{status:429})}),/429/);
 assert.deepEqual(await searchSerper('x'),[]);
});

test('broad web results are interleaved and a failed index does not hide working sources',async()=>{
 const calls=[];
 const result=await searchOutside('science',{braveKey:'fixture',tavilyKey:'fixture',serperKey:'fixture',fetchImpl:async(url)=>{
  const host=new URL(url).hostname;calls.push(host);
  if(host==='api.search.brave.com')return new Response('busy',{status:503});
  if(host==='api.tavily.com')return new Response(JSON.stringify({results:Array.from({length:6},(_,i)=>({title:'Tavily '+i,url:`https://tavily-result.example/${i}`,content:'Evidence'}))}));
  if(host==='google.serper.dev')return new Response(JSON.stringify({organic:[{title:'Serper',link:'https://serper-result.example/',snippet:'Evidence'}]}));
  return new Response('{}');
 }});
 assert.ok(result.providers.includes('Tavily Web Search'));assert.ok(result.providers.includes('Serper Google Search'));
 assert.ok(result.results.slice(0,2).some(r=>r.provider==='Serper Google Search'));
 assert.ok(result.errors.some(e=>e.startsWith('Brave')));assert.ok(calls.includes('google.serper.dev'));
});

test('freshness and explicit web lookups use search, not canned greetings',async()=>{
 const {requestsWebSearch}=await import('../js/web.js');
 for(const query of ['search the web for science fairs','latest science news','current weather in Guntur','look this up online'])assert.equal(requestsWebSearch(query),true);
 for(const query of ['hey Vignan help me','explain photosynthesis','I studied today'])assert.equal(requestsWebSearch(query),false);
});

test('configured general-web indexes can run with the limited keyless sources disabled',async()=>{
 const calls=[];
 const result=await searchOutside('science',{includeKeyless:false,tavilyKey:'fixture',fetchImpl:async(url)=>{calls.push(String(url));return new Response(JSON.stringify({results:[{title:'Evidence',url:'https://example.org/evidence',content:'Source'}]}));}});
 assert.equal(calls.length,1);assert.match(calls[0],/api.tavily.com/);
 assert.deepEqual(result.providers,['Tavily Web Search']);
});

test("a total provider failure is reported as a failure, not as an empty result", async () => {
  // This was a real bug. Every provider threw, searchOutside() dutifully recorded
  // the reasons, and the API threw them away and answered "No outside results were
  // found for this question yet." A student reading that concludes their question
  // has no sources anywhere, when in fact nothing was searched at all. The message
  // and the status must say which of the two happened.
  const dead = async () => { throw new Error("getaddrinfo ENOTFOUND"); };
  const outcome = await searchOutside("photosynthesis", { fetchImpl: dead, timeoutMs: 1000 });
  assert.equal(outcome.results.length, 0);
  assert.equal(outcome.providers.length, 0, "no provider answered");
  assert.ok(outcome.errors.length >= 2, "each failed provider leaves a reason");
  assert.match(outcome.errors.join(" "), /ENOTFOUND/);
});

test("one working provider still answers when another fails", async () => {
  // The opposite mistake: treating any error as total failure would hide good
  // results behind a network blip on a provider nobody needed.
  const page = { query: { pages: [{ title: "Photosynthesis", index: 1, extract: "Plants make food from light." }] } };
  const mixed = async (url) => {
    if (String(url).includes("wikipedia")) {
      return { ok: true, json: async () => page, text: async () => JSON.stringify(page) };
    }
    throw new Error("ENOTFOUND");
  };
  const outcome = await searchOutside("photosynthesis", { fetchImpl: mixed, timeoutMs: 1000 });
  assert.equal(outcome.results.length, 1, "the working provider's result is kept");
  assert.deepEqual(outcome.providers, ["Wikipedia"]);
  assert.ok(outcome.errors.length >= 1, "the failure is still recorded for diagnostics");
});
