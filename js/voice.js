
const SPEECH_LANGUAGES = {
  en: "en-IN", hi: "hi-IN", bn: "bn-IN", mr: "mr-IN", te: "te-IN", ta: "ta-IN",
  gu: "gu-IN", kn: "kn-IN", ml: "ml-IN", pa: "pa-IN", or: "or-IN", as: "as-IN",
  ur: "ur-PK", ne: "ne-NP", ar: "ar-SA", fa: "fa-IR", fr: "fr-FR", de: "de-DE",
  es: "es-ES", pt: "pt-PT", it: "it-IT", nl: "nl-NL", pl: "pl-PL", ru: "ru-RU",
  uk: "uk-UA", tr: "tr-TR", zh: "zh-CN", ja: "ja-JP", ko: "ko-KR", id: "id-ID",
  vi: "vi-VN", th: "th-TH", sw: "sw-KE",
};

export function speechLanguage(code = "en") {
  const key = String(code || "en").toLowerCase().slice(0, 2);
  return SPEECH_LANGUAGES[key] || key || "en-IN";
}

export function plainSpeech(text = "") {
  return String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, "$1")
    .replace(/\[W?\d+\]/g, " ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/(^|\s)[*_]([^*_]+)[*_](?=\s|$)/g, "$1$2")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*#{1,6}\s*/gm, "")
    .replace(/\bp\.\s?(\d+)/gi, "page $1")
    .replace(/\bpp\.\s?(\d+)/gi, "pages $1")
    .replace(/[“”"«»]/g, "")
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, ", ")
    .replace(/\s*\n\s*/g, ". ")
    .replace(/\.{2,}/g, ".")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/([.!?])\s*\./g, "$1")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s.,;:]+|[\s.,;:]+$/g, "")
    .trim();
}

export function selectVoice(voices = [], language = "en-IN") {
  const list = (voices || []).filter((voice) => voice && voice.lang);
  if (!list.length) return null;
  const wanted = String(language || "").toLowerCase();
  const base = wanted.split("-")[0];
  return (
    list.find((voice) => String(voice.lang).toLowerCase() === wanted)
    || list.find((voice) => String(voice.lang).toLowerCase().replace("_", "-") === wanted)
    || list.find((voice) => String(voice.lang).toLowerCase().split("-")[0] === base)
    || list.find((voice) => voice.default)
    || list[0]
  );
}

export function voiceSupport(env = {}) {
  const synth = env.speechSynthesis || globalThis.speechSynthesis;
  const Recognition = env.SpeechRecognition || env.webkitSpeechRecognition || globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  const speak = Boolean(synth && typeof synth.speak === "function");
  const listen = Boolean(Recognition);
  const online = env.online !== false;
  let reason = "";
  if (!speak && !listen) reason = "This browser has no speech support. Everything still works by typing.";
  else if (!listen) reason = "This browser cannot take spoken answers. You can still type them.";
  else if (!online) reason = "Listening needs a connection in most browsers. You can still type the answer.";
  return { speak, listen, online, reason, Recognition: listen ? Recognition : null, synth: speak ? synth : null };
}

export function speakText(text, { synth = null, voices = [], language = "en-IN", rate = 1, pitch = 1, onEnd = null } = {}) {
  const spoken = plainSpeech(text);
  const engine = synth || globalThis.speechSynthesis;
  if (!spoken) return { ok: false, spoken: "", reason: "empty" };
  if (!engine || typeof engine.speak !== "function" || typeof globalThis.SpeechSynthesisUtterance !== "function") {
    return { ok: false, spoken, reason: "unsupported" };
  }
  try {
    engine.cancel?.();
    const utterance = new globalThis.SpeechSynthesisUtterance(spoken.slice(0, 4000));
    const voice = selectVoice(voices, language);
    if (voice) utterance.voice = voice;
    utterance.lang = language;
    utterance.rate = rate;
    utterance.pitch = pitch;
    if (typeof onEnd === "function") {
      utterance.onend = () => onEnd({ ok: true });
      utterance.onerror = () => onEnd({ ok: false });
    }
    engine.speak(utterance);
    return { ok: true, spoken, cancel: () => engine.cancel?.() };
  } catch (error) {
    return { ok: false, spoken, reason: error?.message || "error" };
  }
}

export function stopSpeaking(synth = null) {
  const engine = synth || globalThis.speechSynthesis;
  try { engine?.cancel?.(); } catch {   }
}

export function availableVoices(synth = null) {
  try { return (synth || globalThis.speechSynthesis)?.getVoices?.() || []; } catch { return []; }
}

export function listenOnce({ recognition = null, language = "en-IN", timeoutMs = 15000, interim = true } = {}) {
  if (!recognition) return Promise.resolve({ text: "", error: "unsupported" });
  return new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const finish = (text, error) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      try { recognition.stop?.(); } catch {   }
      resolve({ text: String(text || "").trim(), error: error || "" });
    };
    try {
      recognition.lang = language;
      recognition.interimResults = Boolean(interim);
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const result = event?.results?.[event.results.length - 1] || event?.results?.[0];
        const text = result?.[0]?.transcript || "";
        const isFinal = result?.isFinal !== false;
        if (text && isFinal) finish(text, "");
      };
      recognition.onerror = (event) => finish("", event?.error || "error");
      recognition.onend = () => {
        finish("", "no-speech");
      };
      timer = setTimeout(() => finish("", "timeout"), Math.max(3000, Number(timeoutMs) || 15000));
      recognition.start();
    } catch (error) {
      finish("", error?.name === "NotAllowedError" ? "denied" : "error");
    }
  });
}

export function microphoneProblem({ error = "", framed = false, permission = "" } = {}) {
  const code = String(error || permission || "").toLowerCase();
  if (framed && ["not-allowed", "service-not-allowed", "denied", "aborted", ""].includes(code)) {
    return {
      code: "framed",
      openTab: true,
      message:
        "The preview window blocks the microphone. Open this app in its own tab and the microphone will work; typing already works here.",
    };
  }
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
    case "denied":
      return {
        code: "denied",
        openTab: false,
        message:
          "Microphone access is blocked for this site. Open the padlock beside the address, allow the microphone, then tap the microphone again. Typing works meanwhile.",
      };
    case "audio-capture":
      return {
        code: "no-device",
        openTab: false,
        message: "No microphone was found on this device. Plug one in, or type the answer.",
      };
    case "network":
      return { code: "network", openTab: false, message: "Listening needs a connection in this browser. Type the answer instead." };
    case "no-speech":
      return { code: "no-speech", openTab: false, message: "I did not hear anything. Tap the microphone and speak a little closer." };
    case "timeout":
      return { code: "timeout", openTab: false, message: "That took too long, so I stopped listening. Try again or type the answer." };
    case "unsupported":
      return { code: "unsupported", openTab: false, message: "This browser cannot take speech. Type the answer instead." };
    default:
      return { code: "unknown", openTab: false, message: "The microphone did not work. Type the answer instead." };
  }
}

export function insideFrame(win = null) {
  const target = win || (typeof window !== "undefined" ? window : null);
  if (!target) return false;
  try {
    return Boolean(target.self) && target.self !== target.top;
  } catch {
    return true;
  }
}

export function listenMessage(error = "") {
  switch (String(error)) {
    case "denied": return "Microphone access was refused. Allow it in the browser or type the answer.";
    case "no-speech": return "I did not hear anything. Tap the microphone and speak a little closer.";
    case "network": return "Listening needs a connection in this browser. Type the answer instead.";
    case "timeout": return "That took too long, so I stopped listening. Try again or type the answer.";
    case "unsupported": return "This browser cannot take a spoken answer. Type it instead.";
    case "empty": return "I did not catch that. Try once more, or type it.";
    default: return "The microphone did not work. Type the answer instead.";
  }
}
