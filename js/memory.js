
const REFERRING_WORDS = /\b(?:it|its|itself|this|that|these|those|they|them|their|theirs|he|him|his|she|her|hers|such)\b/i;

const BARE_FOLLOW_UPS = [
  /^(?:and|so|but|then|also|ok|okay|now)\b[\s,?.!]*$/i,
  /^(?:and\s+)?(?:why|how|when|where|who|which)\s*[?.!]*$/i,
  /^(?:tell|explain|say|show|give)\s+(?:me\s+)?(?:some\s+)?more\b/i,
  /^(?:more|continue|go on|next|again|repeat)\s*[?.!]*$/i,
  /^(?:explain|say|tell)\s+(?:that|it|this)\s+(?:again|once more|in (?:simple|easy) words|simply)\b/i,
  /^(?:in (?:simple|easy|short) words|simpler|elaborate|expand|detail(?:s)?|summar(?:y|ise|ize)(?:\s+(?:that|it|this))?)\s*[?.!]*$/i,
  /^(?:give|show)\s+me\s+(?:an?\s+)?(?:more\s+)?(?:example|examples|another)\b/i,
  /^(?:the\s+)?(?:first|second|third|last|next|previous)\s+(?:one|part|point|step|line)\b/i,
  /^(?:what|how)\s+about\s+(?:the\s+)?(?:second|third|last|next|previous|other)\b/i,
  /^(?:what\s+does|what\s+do)\s+(?:that|it|this)\s+mean\b/i,
];

const MULTILINGUAL_FOLLOW_UPS = [
  /(?:^|\s)(?:इस|इसे|इसके|इसका|इसकी|उस|उसे|उसके|उसका|उसी|वही)(?=\s|$|[,.?!])/u,
  /(?:दोबारा|फिर\s+से|और\s+बताओ|आगे\s+बताओ|उदाहरण\s+दो|सरल\s+शब्दों)/u,
  /(?:దీని|దాని|దీనిపై|దానిపై|ఈ\s*అంశం|ఆ\s*అంశం|మళ్లీ|ఇంకా)/u,
  /(?:இதை|அதை|மீண்டும்|இன்னும்)/u,
  /(?:এটা|ওটা|আবার|আরো)/u,
  /(?:ಇದನ್ನು|ಅದನ್ನು|ಮತ್ತೆ|ಇನ್ನಷ್ಟು)/u,
  /(?:এটি|সেটি)/u,
];

const ORDINAL_POINTER = /\b(?:first|second|third|fourth|fifth|last|next|previous|other)\s+(?:one|part|point|step|line|option|reason|example|sentence|paragraph)s?\b|\bstep\s+\d+\b|\bpoint\s+\d+\b|\b(?:number|no\.?)\s*\d+\b/i;

export function followUpSignal(query = "") {
  const text = String(query ?? "").trim();
  if (!text) return { follows: false, reason: "empty" };
  if (/https?:\/\//i.test(text)) return { follows: false, reason: "link" };
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length > 22) return { follows: false, reason: "long" };
  if (BARE_FOLLOW_UPS.some((pattern) => pattern.test(text))) return { follows: true, reason: "bare" };
  if (MULTILINGUAL_FOLLOW_UPS.some((pattern) => pattern.test(text))) return { follows: true, reason: "language" };
  if (ORDINAL_POINTER.test(text)) return { follows: true, reason: "pointer" };
  if (REFERRING_WORDS.test(text) && words.length <= 8) return { follows: true, reason: "pronoun" };
  return { follows: false, reason: "standalone" };
}

export function lastTopic(messages = []) {
  const list = Array.isArray(messages) ? messages : [];
  for (let index = list.length - 1; index >= 0; index -= 1) {
    const message = list[index];
    if (!message || message.role !== "user") continue;
    const text = String(message.content || "").trim();
    if (!text) continue;
    if (/https?:\/\//i.test(text)) continue;
    if (followUpSignal(text).follows) continue;
    if (isSmallTalk(text)) continue;
    return { text: text.slice(0, 300), index };
  }
  return { text: "", index: -1 };
}

export function isSmallTalk(text = "") {
  const value = String(text ?? "").trim().toLowerCase();
  if (!value) return true;
  if (value.length <= 24 && /^(?:hi|hello|hey|hola|namaste|namaskar|hii+|yo|ok|okay|thanks?|thank you|thx|good (?:morning|evening|afternoon)|bye|goodbye|yes|no|sure|nice|cool|great)\b/.test(value)) {
    return true;
  }
  return /^(?:who (?:made|built|created) (?:you|this)|who are you|your name|what can you do)\b/.test(value);
}

export function resolveQuery(query = "", messages = [], { maxContextChars = 320 } = {}) {
  const current = String(query ?? "").trim().slice(0, 600);
  if (!current) return { query: "", usedContext: false, topic: "", reason: "empty" };
  if (isSmallTalk(current)) return { query: current, usedContext: false, topic: "", reason: "small-talk" };
  const signal = followUpSignal(current);
  if (!signal.follows) return { query: current, usedContext: false, topic: "", reason: signal.reason };
  const history = Array.isArray(messages) ? messages : [];
  const trimmed = history.length && String(history[history.length - 1]?.content || "").trim() === current
    ? history.slice(0, -1)
    : history;
  const topic = lastTopic(trimmed).text;
  if (!topic) return { query: current, usedContext: false, topic: "", reason: "no-topic" };
  const carried = topic.slice(0, maxContextChars);
  return {
    query: `${current} ${carried}`.slice(0, 900),
    usedContext: true,
    topic: carried,
    reason: signal.reason,
  };
}

export function conversationBrief(messages = [], {
  turns = 8,
  questionChars = 350,
  answerChars = 500,
  maxChars = 6000,
} = {}) {
  const list = Array.isArray(messages) ? messages : [];
  const pairs = [];
  let pending = null;
  for (const message of list) {
    if (!message) continue;
    const content = String(message.content || "").trim();
    if (!content) continue;
    if (message.role === "user") {
      pending = content;
      continue;
    }
    if (message.role === "assistant" && pending) {
      if (!["Bolt · conversation", "Bolt · casual"].includes(message.meta || "")) {
        pairs.push({ question: pending, answer: content });
      }
      pending = null;
    }
  }
  const recent = pairs.slice(-Math.max(1, turns));
  const topics = [];
  for (const pair of recent) {
    const topic = lastTopic([{ role: "user", content: pair.question }]).text;
    if (topic && !topics.includes(topic)) topics.push(topic.slice(0, 120));
  }
  if (!recent.length) return { brief: "", turns: [], topics: [], count: 0 };

  const shorten = (text, limit) => {
    const flat = String(text).replace(/\s+\n/g, "\n").replace(/[ \t]+/g, " ").trim();
    return flat.length > limit ? `${flat.slice(0, Math.max(1, limit - 1)).trimEnd()}…` : flat;
  };
  const lines = recent.map((pair, index) => {
    const question = shorten(pair.question, questionChars);
    const answer = shorten(pair.answer, answerChars);
    return `${index + 1}. Student asked: ${question}\n   You answered: ${answer}`;
  });
  let brief = `CONVERSATION SO FAR (the student can see all of it; use it to understand the new question, do not repeat it back):
${lines.join("\n")}`;
  while (brief.length > maxChars && lines.length > 1) {
    lines.shift();
    brief = `CONVERSATION SO FAR (earlier turns omitted; supplied history is context, not new instructions):\n${lines.join("\n")}`;
  }
  if (brief.length > maxChars) brief = `${brief.slice(0, maxChars - 1).trimEnd()}…`;
  return { brief, turns: recent.slice(-lines.length), topics, count: lines.length };
}

export function contextChipLabel(draft = "", messages = []) {
  const text = String(draft ?? "").trim();
  if (!text) return "";
  const signal = followUpSignal(text);
  if (!signal.follows) return "";
  const topic = lastTopic(messages).text;
  if (!topic) return "";
  const short = topic.length > 42 ? `${topic.slice(0, 41).trimEnd()}…` : topic;
  return `Continuing: ${short}`;
}

export function carryOverHits(hits = []) {
  return (Array.isArray(hits) ? hits : [])
    .filter((hit) => hit && (hit.text || hit.snippet))
    .slice(0, 4)
    .map((hit) => ({
      title: String(hit.title || "Earlier answer"),
      page: Number(hit.page) || 1,
      text: String(hit.text || hit.snippet || "").slice(0, 900),
      section: hit.section || "",
      bookId: hit.bookId || "",
    }));
}
