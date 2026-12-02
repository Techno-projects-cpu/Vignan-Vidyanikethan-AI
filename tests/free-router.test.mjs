import test from "node:test";
import assert from "node:assert/strict";
import { buildProviderRequest, buildUpstreams, callFreeRouter, FREE_ROUTER_DEFAULT_ORDER, resetKeyCooldownsForTests } from "../server/free-router.mjs";
import { KeyCooldowns } from "../js/key-pool.js";
import { buildStudentUpstreams } from "../server/student-keys.mjs";

function response(ok, status, data) {
  return {
    ok,
    status,
    text: async () => (typeof data === "string" ? data : JSON.stringify(data)),
  };
}

test("free router builds providers only from configured keys", () => {
  const upstreams = buildUpstreams({
    STUDY_AI_GEMINI_KEY: "gemini-key",
    STUDY_AI_GROQ_KEY: "groq-key",
    VIGNAN_AI_CLOUDFLARE_ACCOUNT_ID: "abc123",
    STUDY_AI_CLOUDFLARE_TOKEN: "cf-token",
    STUDY_AI_OPENROUTER_KEY: "or-key",
    STUDY_AI_MISTRAL_KEY: "mistral-key",
    STUDY_AI_COHERE_KEY: "cohere-key",
    STUDY_AI_BYTEZ_KEY: "bytez-key",
    STUDY_AI_ARENA_KEY: "arena-workspace-key",
  });
  assert.deepEqual(
    upstreams.map((item) => item.id),
    ["gemini", "groq", "cloudflare", "openrouter", "mistral", "cohere", "bytez", "arena"],
  );
  assert.equal(upstreams[0].model, "auto");
  assert.equal(upstreams[1].model, "openai/gpt-oss-120b");
  assert.match(upstreams[2].endpoint, /accounts\/abc123\/ai\/v1/);
  assert.equal(upstreams[3].model, "openrouter/free");
  assert.equal(upstreams[4].model, "open-mistral-nemo");
  assert.equal(upstreams[5].model, "command-r-08-2024");
  assert.equal(upstreams[6].kind, "openai");
  assert.equal(upstreams[6].model, "Qwen/Qwen3-4B");
  assert.equal(upstreams[7].kind, "arena");
  assert.equal(upstreams[7].endpoint, "https://api.arena.ai");
  assert.deepEqual(FREE_ROUTER_DEFAULT_ORDER, [
    "gemini", "groq", "cloudflare", "openrouter", "mistral", "cohere", "bytez", "arena", "primary",
  ]);
});

test("bytez keys build one OpenAI-compatible upstream per key", () => {
  const upstreams = buildUpstreams({
    STUDY_AI_BYTEZ_KEY: "bytez-one,bytez-two",
    STUDY_AI_BYTEZ_MODEL: "meta-llama/Llama-3.1-8B-Instruct",
    STUDY_AI_FREE_ROUTER_ORDER: "bytez",
  });
  assert.deepEqual(upstreams.map((item) => item.id), ["bytez", "bytez"]);
  assert.deepEqual(upstreams.map((item) => item.apiKey), ["bytez-one", "bytez-two"]);
  assert.equal(upstreams[0].endpoint, "https://api.bytez.com/models/v2/openai/v1");
  assert.equal(upstreams[0].model, "meta-llama/Llama-3.1-8B-Instruct");
  // The chat route lives under /models/v2/openai/v1, so the request URL has to be
  // that prefix plus /chat/completions — not the bare host.
  const request = buildProviderRequest(upstreams[0], [{ role: "user", content: "Hi" }]);
  assert.equal(request.url, "https://api.bytez.com/models/v2/openai/v1/chat/completions");
  assert.equal(request.headers.Authorization, "Bearer bytez-one");
  assert.equal(request.body.model, "meta-llama/Llama-3.1-8B-Instruct");
  // No key, no provider: the router never calls a paid endpoint by accident.
  assert.deepEqual(buildUpstreams({}).map((item) => item.id), []);
});


test("free router honours custom order, aliases and disable flag", () => {
  const upstreams = buildUpstreams({
    VIGNAN_AI_GEMINI_KEY: "g",
    VIGNAN_AI_GROQ_KEY: "q",
    VIGNAN_AI_FREE_ROUTER_ORDER: "groq,gemini",
    VIGNAN_AI_FREE_ROUTER: "false",
  });
  assert.deepEqual(upstreams.map((item) => item.id), ["groq"]);
});

test("primary upstream supports Arena kind and extra headers", () => {
  const upstreams = buildUpstreams({
    STUDY_AI_AI_BASE_URL: "https://api.arena.ai",
    STUDY_AI_AI_MODEL: "coding-router-preview",
    STUDY_AI_AI_KIND: "arena",
    STUDY_AI_AI_KEY: "workspace-key",
    STUDY_AI_AI_EXTRA_HEADERS: '{"X-School":"Vignan"}',
  });
  assert.equal(upstreams.length, 1);
  assert.equal(upstreams[0].kind, "arena");
  assert.equal(upstreams[0].apiKey, "workspace-key");
  assert.equal(upstreams[0].extraHeaders["X-School"], "Vignan");
});

test("callFreeRouter falls through rate limits and empty replies", async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    if (calls.length === 1) return response(false, 429, { error: { message: "rate limited" } });
    if (calls.length === 2) return response(true, 200, { choices: [] });
    return response(true, 200, { choices: [{ message: { content: "Grounded answer [1]" } }], model: "fallback-model" });
  };
  const upstreams = [
    { id: "a", label: "A", kind: "openai", endpoint: "https://a.example/v1", model: "a", apiKey: "" },
    { id: "b", label: "B", kind: "openai", endpoint: "https://b.example/v1", model: "b", apiKey: "" },
    { id: "c", label: "C", kind: "openai", endpoint: "https://c.example/v1", model: "c", apiKey: "" },
  ];
  const result = await callFreeRouter({
    upstreams,
    messages: [{ role: "user", content: "Why?" }],
    fetchImpl,
  });
  assert.equal(result.content, "Grounded answer [1]");
  assert.equal(result.provider, "c");
  assert.equal(result.model, "fallback-model");
  assert.equal(result.attempts, 3);
  assert.equal(result.fallbackUsed, true);
  assert.equal(calls.length, 3);
  assert.match(result.errors[0], /rate limited/);
});

test("callFreeRouter reports a helpful error when every provider fails", async () => {
  const fetchImpl = async () => response(false, 503, { error: "unavailable" });
  const upstreams = [
    { id: "a", label: "A", kind: "openai", endpoint: "https://a.example/v1", model: "a", apiKey: "" },
  ];
  await assert.rejects(
    callFreeRouter({ upstreams, messages: [{ role: "user", content: "Hi" }], fetchImpl }),
    /All AI providers failed.*unavailable/,
  );
});

test("buildUpstreams expands comma/newline key pools without leaking key values", () => {
  const upstreams = buildUpstreams({
    STUDY_AI_GEMINI_KEY: "GEM-ONE,GEM-TWO",
    STUDY_AI_GEMINI_KEYS: "GEM-THREE\nGEM-ONE",
    STUDY_AI_GROQ_KEYS: "GROQ-ONE,GROQ-TWO",
  });
  assert.deepEqual(upstreams.map((item) => item.id), ["gemini", "gemini", "gemini", "groq", "groq"]);
  assert.deepEqual(upstreams.slice(0, 3).map((item) => item.apiKey), ["GEM-ONE", "GEM-TWO", "GEM-THREE"]);
  assert.deepEqual(upstreams.slice(3).map((item) => item.apiKey), ["GROQ-ONE", "GROQ-TWO"]);
  assert.equal(upstreams[0].keyCount, 3);
  assert.equal(upstreams[0].source, "server");
  assert.ok(upstreams.every((item) => !item.keyId.includes("GEM-")));
  assert.ok(upstreams.every((item) => !item.label.includes("GEM-")));
});

test("callFreeRouter cools down an exhausted key and skips it on the next request", async () => {
  resetKeyCooldownsForTests();
  const upstreams = buildUpstreams({ STUDY_AI_GEMINI_MODEL: "explicit-test", STUDY_AI_GEMINI_KEY: "k1,k2", STUDY_AI_FREE_ROUTER_ORDER: "gemini" });
  assert.equal(upstreams.length, 2);
  const cooldowns = new KeyCooldowns({ cooldownMs: 60_000, now: () => 1000 });
  const calls = [];
  const firstFetch = async (_url, options) => {
    calls.push(options.headers.Authorization);
    if (calls.length === 1) return response(false, 429, { error: { message: "quota exceeded" } });
    return response(true, 200, { choices: [{ message: { content: "Second key works" } }] });
  };
  const first = await callFreeRouter({
    upstreams,
    messages: [{ role: "user", content: "Why?" }],
    fetchImpl: firstFetch,
    cooldowns,
    now: () => 1000,
    cooldownMs: 60_000,
  });
  assert.equal(first.content, "Second key works");
  assert.equal(first.attempts, 2);
  assert.equal(first.fallbackUsed, true);
  assert.equal(first.keySource, "server");
  assert.deepEqual(calls, ["Bearer k1", "Bearer k2"]);

  calls.length = 0;
  const secondFetch = async (_url, options) => {
    calls.push(options.headers.Authorization);
    return response(true, 200, { choices: [{ message: { content: "Still works" } }] });
  };
  const second = await callFreeRouter({
    upstreams,
    messages: [{ role: "user", content: "Again?" }],
    fetchImpl: secondFetch,
    cooldowns,
    now: () => 1000,
    cooldownMs: 60_000,
  });
  assert.equal(second.attempts, 1);
  assert.deepEqual(calls, ["Bearer k2"]);
  assert.equal(cooldowns.status(1000).length, 1);
});

test("callFreeRouter reports ALL_KEYS_EXHAUSTED when every key is rate-limited", async () => {
  resetKeyCooldownsForTests();
  const upstreams = buildUpstreams({ STUDY_AI_GEMINI_KEY: "KEY-AAA,KEY-BBB", STUDY_AI_FREE_ROUTER_ORDER: "gemini" });
  const error = await callFreeRouter({
    upstreams,
    messages: [{ role: "user", content: "Hi" }],
    fetchImpl: async () => response(false, 429, { error: "rate limit" }),
    cooldowns: new KeyCooldowns({ now: () => 5000 }),
    now: () => 5000,
  }).catch((failure) => failure);
  assert.equal(error.code, "ALL_KEYS_EXHAUSTED");
  assert.equal(error.needStudentKeys, true);
  assert.equal(error.attempts, 2);
  assert.equal(error.errors.length, 2);
  assert.match(error.message, /Add a student key/);
  assert.equal(error.exhaustedKeys.length, 2);
  assert.ok(error.exhaustedKeys.every((keyId) => !keyId.includes("KEY-")));
});

test("student keys are tried only after every Render key is exhausted", async () => {
  resetKeyCooldownsForTests();
  const serverUpstreams = buildUpstreams({
    STUDY_AI_GEMINI_MODEL: "explicit-test", STUDY_AI_GEMINI_KEY: "SERVER-ONE,SERVER-TWO",
    STUDY_AI_FREE_ROUTER_ORDER: "gemini",
  });
  const studentUpstreams = buildStudentUpstreams([{ providerId: "gemini", model:"explicit-test", keys: "STUDENT-ONE" }]);
  const upstreams = [...serverUpstreams, ...studentUpstreams];
  const calls = [];
  const fetchImpl = async (_url, options) => {
    calls.push(options.headers.Authorization);
    if (calls.length < 3) return response(false, 429, { error: "quota exceeded" });
    return response(true, 200, { choices: [{ message: { content: "BYOK grounded answer [1]" } }] });
  };
  const result = await callFreeRouter({
    upstreams,
    messages: [{ role: "user", content: "Explain photosynthesis" }],
    fetchImpl,
    cooldowns: new KeyCooldowns({ now: () => 3000 }),
    now: () => 3000,
  });
  assert.deepEqual(calls, ["Bearer SERVER-ONE", "Bearer SERVER-TWO", "Bearer STUDENT-ONE"]);
  assert.equal(result.content, "BYOK grounded answer [1]");
  assert.equal(result.provider, "gemini");
  assert.equal(result.attempts, 3);
  assert.equal(result.studentKeyUsed, true);
  assert.equal(result.keySource, "student");
  assert.ok(!JSON.stringify(result).includes("STUDENT-ONE"));
});

test("router redacts configured and student secrets from upstream responses and errors", async () => {
  const upstreams = [
    ...buildUpstreams({
      STUDY_AI_AI_BASE_URL: "https://provider.example/v1",
      STUDY_AI_AI_MODEL: "school-model",
      STUDY_AI_AI_KEY: "SCHOOL-PRIVATE-KEY-42",
      STUDY_AI_AI_EXTRA_HEADERS: '{"X-Api-Key":"HEADER-PRIVATE-42"}',
    }),
    ...buildStudentUpstreams([{ providerId: "gemini", keys: "STUDENT-PRIVATE-KEY-19" }]),
  ];
  const result = await callFreeRouter({
    upstreams,
    messages: [{ role: "user", content: "Study question" }],
    fetchImpl: async () => response(true, 200, {
      choices: [{ message: { content: "Echo SCHOOL-PRIVATE-KEY-42 / HEADER-PRIVATE-42 / STUDENT-PRIVATE-KEY-19" } }],
      model: "SCHOOL-PRIVATE-KEY-42", usage: { token: "HEADER-PRIVATE-42" },
    }),
  });
  assert.match(result.content, /\[redacted\]/);
  assert.ok(!JSON.stringify(result).includes("SCHOOL-PRIVATE-KEY-42"));
  assert.ok(!JSON.stringify(result).includes("HEADER-PRIVATE-42"));
  assert.ok(!JSON.stringify(result).includes("STUDENT-PRIVATE-KEY-19"));
  const failure = await callFreeRouter({
    upstreams,
    messages: [{ role: "user", content: "Study question" }],
    fetchImpl: async () => response(false, 429, { error: { message: "quota SCHOOL-PRIVATE-KEY-42 HEADER-PRIVATE-42 STUDENT-PRIVATE-KEY-19" } }),
    cooldowns: new KeyCooldowns(),
  }).catch((error) => error);
  assert.ok(!JSON.stringify({ message: failure.message, errors: failure.errors }).includes("SCHOOL-PRIVATE-KEY-42"));
  assert.ok(!JSON.stringify({ message: failure.message, errors: failure.errors }).includes("HEADER-PRIVATE-42"));
  assert.ok(!JSON.stringify({ message: failure.message, errors: failure.errors }).includes("STUDENT-PRIVATE-KEY-19"));
});

test('cloud router skips an HTML success page and uses a valid provider response', async () => {
  const upstreams = buildUpstreams({ STUDY_AI_GROQ_KEYS: 'one,two' });
  let calls = 0;
  const result = await callFreeRouter({ upstreams, messages: [{ role: 'user', content: 'Hello' }],
    fetchImpl: async () => ++calls === 1 ? response(true, 200, '<html>Login</html>') : response(true, 200, { choices: [{ message: { content: 'OK' } }] }),
  });
  assert.equal(result.content, 'OK'); assert.equal(calls, 2);
});

test('cloud key retries share a total timeout budget', async () => {
  const upstreams = buildUpstreams({ STUDY_AI_GROQ_KEYS: 'one,two,three' });
  let calls = 0;
  await assert.rejects(callFreeRouter({ upstreams, messages: [{ role: 'user', content: 'Hello' }], timeoutMs: 15,
    fetchImpl: async (_url, { signal }) => {
      calls++;
      await new Promise((_, reject) => { signal.addEventListener('abort', () => reject(new Error('deadline')), { once: true }); setTimeout(() => reject(new Error('test guard')), 100); });
    },
  }), /All AI providers failed/);
  assert.equal(calls, 1, 'do not start another 45-second call after the client deadline');
});

test('server Gemini auto discovers models and retries quota-limited Pro with advertised Flash',async()=>{
 const upstreams=buildUpstreams({STUDY_AI_GEMINI_KEY:'server-auto-fixture'});const models=[];
 const result=await callFreeRouter({upstreams,messages:[{role:'user',content:'test'}],fetchImpl:async(url,options)=>{
  if(String(url).includes('/models?'))return response(true,200,{models:['gemini-2.5-pro','gemini-2.5-flash'].map(name=>({name:'models/'+name,supportedGenerationMethods:['generateContent']}))});
  const body=JSON.parse(options.body);models.push(body.model);return body.model.includes('pro')?response(false,429,{error:'quota exceeded'}):response(true,200,{choices:[{message:{content:'answer'}}]});
 }});
 assert.deepEqual(models,['gemini-2.5-pro','gemini-2.5-flash']);assert.equal(result.model,'gemini-2.5-flash');assert.equal(result.content,'answer');
});

test('Groq combines base and numbered keys, deduplicates, sorts slots and preserves prefix precedence',()=>{
 const upstreams=buildUpstreams({STUDY_AI_GROQ_KEY:'base',STUDY_AI_GROQ_KEYS:'shared,base',STUDY_AI_GROQ_KEY_10:'ten',STUDY_AI_GROQ_KEY_2:'two',STUDY_AI_GROQ_KEY_1:'shared',VIGNAN_AI_GROQ_KEY_2:'shadowed',GROQ_KEY_3:'three',STUDY_AI_GROQ_MODEL_4:'not-a-key',STUDY_AI_GROQ_KEY_bad:'not-a-key',STUDY_AI_GROQ_KEY_0:'not-a-key'});
 assert.deepEqual(upstreams.map(u=>u.apiKey),['base','shared','two','three','ten']);
 assert.ok(upstreams.every(u=>u.id==='groq' && u.keyCount===5));
});

test('Groq key pool falls through exhausted keys to a working key without returning credentials',async()=>{
 const upstreams=buildUpstreams({STUDY_AI_GROQ_KEYS:'fixture-one,fixture-two,fixture-three'});let calls=0;
 const result=await callFreeRouter({upstreams,messages:[{role:'user',content:'test'}],cooldowns:new KeyCooldowns(),fetchImpl:async()=>{calls++;return calls<3?response(false,429,{error:'quota exceeded'}):response(true,200,{choices:[{message:{content:'Success'}}]});}});
 assert.equal(calls,3);assert.equal(result.content,'Success');assert.equal(result.keyCount,3);
 assert.ok(!JSON.stringify(result).includes('fixture-'));
});

test('stalled Groq attempt leaves time for OpenRouter fallback',async()=>{
 const upstreams=buildUpstreams({STUDY_AI_GROQ_KEY:'slow-groq',STUDY_AI_OPENROUTER_KEY:'working-router'});let calls=0;
 const result=await callFreeRouter({upstreams,messages:[{role:'user',content:'test'}],timeoutMs:1000,attemptTimeoutMs:20,cooldowns:new KeyCooldowns(),fetchImpl:async(_url,{signal})=>{
 calls++;if(calls===1)await new Promise((_,reject)=>{signal.addEventListener('abort',()=>reject(new Error('attempt timeout')),{once:true});setTimeout(()=>reject(new Error('guard')),100);});
 return response(true,200,{model:'resolved-free-model',choices:[{message:{content:'fallback answer'}}]});
 }});
 assert.equal(calls,2);assert.equal(result.provider,'openrouter');assert.equal(result.model,'resolved-free-model');assert.equal(result.fallbackUsed,true);
});

test('provider 503 respects numeric Retry-After cooldown without classifying it as exhausted credit',async()=>{
 const upstreams=buildUpstreams({STUDY_AI_GROQ_KEY:'retry-fixture'}),cooldowns=new KeyCooldowns();
 await assert.rejects(callFreeRouter({upstreams,messages:[{role:'user',content:'test'}],cooldowns,now:()=>1000,fetchImpl:async()=>({...response(false,503,{error:'temporarily unavailable'}),headers:new Headers({'retry-after':'120'})})}),e=>e.code==='AI_UNAVAILABLE');
 assert.equal(cooldowns.status(1000)[0].retryInMs,120000);
});
