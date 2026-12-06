
export const DEPTHS = [
  { id: "brief", label: "Brief", hint: "One short answer, about 80 words." },
  { id: "balanced", label: "Balanced", hint: "A clear answer with the key steps." },
  { id: "exam", label: "Exam", hint: "A model exam answer with labelled points." },
];

export const DEFAULT_DEPTH = "balanced";

export function normalizeDepth(value) {
  return DEPTHS.some((depth) => depth.id === value) ? value : DEFAULT_DEPTH;
}

export function depthDirective(depth = DEFAULT_DEPTH) {
  switch (normalizeDepth(depth)) {
    case "brief":
      return "LENGTH: brief. Answer in at most 80 words, one short paragraph or three bullet points, with citations. No preamble.";
    case "exam":
      return [
        "LENGTH: model exam answer, 180-260 words, in this shape:",
        "1. **Definition** — a one-sentence definition with a citation.",
        "2. **Key points** — 3 to 5 numbered points, each cited.",
        "3. **Formula or example** — include it only if a passage contains one.",
        "4. **Examiner note** — one closing line naming the detail students usually miss.",
        "Do not add facts that are not in the passages.",
      ].join("\n");
    default:
      return "LENGTH: balanced. 110-180 words. Lead with the answer, then the reasoning in short steps, each with a citation. Use a list only when the passage is itself a list.";
  }
}

export function citationCoverage(text = "") {
  const lines = String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const sentences = [];
  const marker = "(?:\\[\\d+\\]|\\[W\\d+\\])";
  for (const line of lines) {
    const leading = line.match(new RegExp(`^(?:${marker}\\s*)+`));
    if (leading && sentences.length) {
      sentences[sentences.length - 1] += ` ${leading[0].trim()}`;
      const rest = line.slice(leading[0].length).trim();
      if (rest) sentences.push(rest);
      continue;
    }
    if (new RegExp(`^(?:${marker})+$`).test(line) && sentences.length) {
      sentences[sentences.length - 1] += ` ${line}`;
      continue;
    }
    sentences.push(line);
  }
  const counted = sentences.filter((line) => line.length > 24 && !/^\|/.test(line) && !/^[-*]\s*$/.test(line));
  if (!counted.length) return { sentences: 0, cited: 0, ratio: 0 };
  const cited = counted.filter((line) => /\[\d+\]|\[W\d+\]/.test(line)).length;
  return { sentences: counted.length, cited, ratio: cited / counted.length };
}

export function looksUncited(text = "", { minimumSentences = 4, threshold = 0.5 } = {}) {
  const coverage = citationCoverage(text);
  if (coverage.sentences < minimumSentences) return false;
  return coverage.ratio < threshold;
}

export function followUpsFor({ query = "", mode = "answer", hits = [], hasSheet = false, depth = DEFAULT_DEPTH } = {}) {
  const topic = cleanTopic(query);
  const grounded = hits.length > 0;
  const chips = [];

  if (grounded && mode !== "explain" && depth !== "exam") {
    chips.push({ id: "explain", label: "Explain step by step", prompt: `Explain step by step: ${topic}`, mode: "explain" });
  }
  if (depth !== "exam") {
    chips.push({ id: "exam", label: "Model exam answer", prompt: `Write a model exam answer: ${topic}`, mode: "answer", depth: "exam" });
  }
  if (!hasSheet) {
    chips.push({ id: "sheet", label: "Key terms sheet", prompt: `Key terms of ${topic}`, mode: "answer" });
  }
  if (grounded) {
    chips.push({ id: "quiz", label: "Quiz me on this", action: "quiz" });
  }
  return chips.slice(0, 3);
}

function cleanTopic(query = "") {
  const text = String(query || "")
    .replace(/^(please\s+)?(can you\s+)?(key ?terms?|keywords?|study sheet|cheat sheet|formula sheet|revision notes?|glossary)\s+(of|for|on|in)\s+/i, "")
    .replace(/^(please\s+)?(can you\s+)?(explain|tell me|what is|what are|how does|why is|why do|write a model exam answer( for| on)?)\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
  const trimmed = text || String(query || "").trim();
  return trimmed.length > 90 ? `${trimmed.slice(0, 87).trimEnd()}…` : trimmed;
}

export function matchedTerms(query = "", text = "", limit = 4) {
  const haystack = String(text || "").toLowerCase();
  if (!haystack.trim()) return [];
  return queryTerms(query, 8).filter((term) => haystack.includes(term)).slice(0, limit);
}


export function citedMarkers(text = "") {
  const body = String(text || "").replace(/```[\s\S]*?```/g, " ");
  const library = [...new Set([...body.matchAll(/\[(\d+)\](?!\()/g)].map((m) => Number(m[1])))]
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const web = [...new Set([...body.matchAll(/\[W(\d+)\]/gi)].map((m) => Number(m[1])))]
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  return { library, web };
}

export function citationAudit(text = "", sources = []) {
  const { library, web } = citedMarkers(text);
  const available = sources
    .map((source) => Number(source?.n))
    .filter((n) => Number.isFinite(n) && n > 0);
  return {
    library,
    web,
    available,
    unknown: library.filter((n) => !available.includes(n)),
    used: available.filter((n) => library.includes(n)),
    unused: available.filter((n) => !library.includes(n)),
  };
}

export function citationWarning(audit) {
  if (!audit?.unknown?.length) return "";
  const marks = audit.unknown.map((n) => `[${n}]`).join(", ");
  const open = audit.available.length;
  const noun = open === 1 ? "passage was" : "passages were";
  return `_This answer cites ${marks}, but only ${open} ${noun} open. Treat those lines as unchecked — they did not come from your books._`;
}

export function citationSummary(audit) {
  if (!audit?.available?.length || !audit.used.length) return "";
  if (!audit.unused.length) return `all ${audit.available.length} pages cited`;
  return `${audit.used.length} of ${audit.available.length} pages cited`;
}

const STOP = new Set((
  "the a an and or but of in on at to for from with without into onto about as is are was were be been being do does did " +
  "can could should would will shall may might must i you he she it we they me my your our their this that these those " +
  "what why how when where which who whom whose please explain describe tell show give make write list define compare " +
  "difference between step steps work works mean means example examples question answer book books page pages chapter " +
  "class subject topic notes note help need want know understand using use used also more most very much many any some"
).split(/\s+/));

export function queryTerms(query = "", limit = 4) {
  const words = String(query || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  const seen = new Set();
  const terms = [];
  for (const word of words) {
    if (word.length < 4 || STOP.has(word) || seen.has(word)) continue;
    seen.add(word);
    terms.push(word);
    if (terms.length >= limit) break;
  }
  return terms;
}

export function missingTerms(query = "", hits = []) {
  const terms = queryTerms(query);
  if (!terms.length) return [];
  const haystack = hits
    .map((hit) => `${hit?.text || hit?.quote || ""} ${hit?.section || ""} ${hit?.title || ""}`)
    .join(" ")
    .toLowerCase();
  if (!haystack.trim()) return terms;
  return terms.filter((term) => !haystack.includes(term));
}

export function ungroundedNumbers(text = "", sources = []) {
  const clean = String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[\d+\]|\[W\d+\]/g, " ");
  const found = clean.match(/-?\d+(?:\.\d+)?(?:\s?[×x]\s?10\s?\^?\s?-?\d+)?/g) || [];
  const pageText = sources
    .map((source) => `${source?.text || ""} ${source?.quote || ""}`)
    .join(" ")
    .replace(/\s+/g, " ");
  const seen = new Set();
  const missing = [];
  for (const raw of found) {
    const value = raw.replace(/\s+/g, "");
    if (seen.has(value)) continue;
    seen.add(value);
    const bare = value.replace(/[×x]10\^?-?\d+$/, "");
    const number = Number(bare);
    if (Number.isFinite(number) && Math.abs(number) < 100 && Number.isInteger(number)) continue;
    if (pageText.includes(bare) || pageText.includes(value)) continue;
    missing.push(value);
    if (missing.length >= 5) break;
  }
  return missing;
}
