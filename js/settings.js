/** Settings defaults, migration and health checks for the model router. */

import { PROVIDERS, PROVIDER_IDS, defaultProviderConfig } from "./providers.js?v=115";
import { DEFAULT_LOCAL_MODEL_ID, LOCAL_MODELS } from "./local-ai.js?v=115";
import { parseApiKeys } from "./key-pool.js?v=115";
import { cleanStudentKeyVault, defaultStudentKeyVault } from "./student-keys.js?v=115";
import { aiProfile } from "./ai-nicknames.js?v=115";
import { LANGUAGE_CODES } from "./languages.js?v=115";
import { DEFAULT_STYLE, STYLE_ERA, THEMES, migrateStyleChoice } from "./themes.js?v=115";

export const ROUTING_TASKS = ["answer", "quiz", "flashcards", "grade", "verify"];

const DEFAULT_PROVIDER_CONFIGS = Object.fromEntries(
  PROVIDER_IDS.map((id) => [id, defaultProviderConfig(id)]),
);

export const DEFAULT_SETTINGS = {
  // Vignan Vidyanikethan AI is an orchestrator around existing AIs. Each job can be routed to
  // a different provider; "offline" uses the deterministic local engine.
  routing: {
    answer: "offline",
    quiz: "offline",
    flashcards: "offline",
    grade: "offline",
    verify: "offline",
  },
  fallback: "offline",
  autoRecovery: true,
  providers: DEFAULT_PROVIDER_CONFIGS,
  studentKeyFallback: true,
  studentKeys: defaultStudentKeyVault(),
  activeProvider: "webllm",
  localAIModel: DEFAULT_LOCAL_MODEL_ID,
  localAIAutoEnable: true,
  // New installations can search Wikipedia when books have no match. Explicit
  // stored choices (including older opt-outs) are preserved by normalization.
  webEnabled: true,
  webMode: "server",
  searchEndpoint: "",
  searchToken: "",
  language: "en",
  theme: "dark",
  // The look of the app: one of the six styles in js/themes.js.
  // The default style is a painted room, not the classic base look — see
  // DEFAULT_STYLE in js/themes.js for why the default is the thing you see.
  style: DEFAULT_STYLE,
  artwork: 'theme',
  solidSurfaces: false,
  profile: "Student",
  // Monogram avatar (`p0`-`p7`), kept locally so guests get one too.
  avatar: "",
  // Pro Mode: the JARVIS-style easter egg. Off unless it has been activated.
  pro: false,
  // The generation of the style default this device has seen. 0 means "written
  // before the painted themes existed", which is what the migration keys on.
  styleEra: STYLE_ERA,
  // How long an answer should be: brief, balanced or a model exam answer.
  answerDepth: "balanced",
  disclaimerSeen: false,
  freeRouterDismissed: false,
  // Offline mode: no web search, no account or social calls.
  // The device-only study loop keeps working, which is what a demo needs.
  offlineMode: false,
};

function cleanProviderConfig(config = {}, fallback = {}) {
  const keys = parseApiKeys([config.apiKeys, config.apiKey, fallback.apiKeys, fallback.apiKey].join("\n")).slice(0, 12);
  return {
    endpoint: String(config.endpoint ?? fallback.endpoint ?? "").trim(),
    model: String(config.model ?? fallback.model ?? "").trim(),
    apiKey: keys[0] || "",
    apiKeys: keys,
  };
}

function migrateLegacy(raw) {
  if (!raw?.engine || raw.routing) return raw;
  const legacyMap = { server: "server", ollama: "ollama", webllm: "webllm", custom: "openai" };
  const providerId = legacyMap[raw.engine] || (raw.engine === "offline" ? "offline" : "custom");
  const routing = {
    answer: providerId,
    quiz: providerId,
    flashcards: providerId,
    grade: "offline",
    verify: "offline",
  };
  const providers = { ...DEFAULT_PROVIDER_CONFIGS };
  if (providerId !== "offline") {
    providers[providerId] = cleanProviderConfig(
      { endpoint: raw.endpoint, model: raw.model, apiKey: raw.apiKey },
      DEFAULT_PROVIDER_CONFIGS[providerId],
    );
  }
  return { ...raw, routing, providers, activeProvider: providerId === "offline" ? "server" : providerId };
}

export function normalizeSettings(value = {}) {
  const raw = migrateLegacy(value || {});
  const merged = {
    ...DEFAULT_SETTINGS,
    ...raw,
    routing: { ...DEFAULT_SETTINGS.routing, ...(raw.routing || {}) },
    providers: { ...DEFAULT_PROVIDER_CONFIGS },
  };
  for (const id of PROVIDER_IDS) {
    merged.providers[id] = cleanProviderConfig(raw.providers?.[id], DEFAULT_PROVIDER_CONFIGS[id]);
  }
  // Retire the old application-supplied guessed Gemini default; other explicit
  // model IDs remain untouched, and auto can always be replaced manually.
  if(merged.providers.gemini.model==='gemini-3.5-flash-lite')merged.providers.gemini.model='auto';
  merged.studentKeyFallback = raw.studentKeyFallback !== false;
  merged.studentKeys = cleanStudentKeyVault(raw.studentKeys);
  const candidateLocalModel = raw.localAIModel || raw.providers?.webllm?.model || DEFAULT_LOCAL_MODEL_ID;
  merged.localAIModel = LOCAL_MODELS.some((model) => model.id === candidateLocalModel)
    ? candidateLocalModel
    : DEFAULT_LOCAL_MODEL_ID;
  merged.localAIAutoEnable = raw.localAIAutoEnable !== false;
  merged.providers.webllm.model = merged.localAIModel;
  for (const task of ROUTING_TASKS) {
    const route = merged.routing[task];
    if (route !== "offline" && !PROVIDERS[route]) merged.routing[task] = "offline";
  }
  if (merged.fallback !== "offline" && !PROVIDERS[merged.fallback]) merged.fallback = "offline";
  if (!PROVIDERS[merged.activeProvider]) merged.activeProvider = "server";
  if (!["server", "custom"].includes(merged.webMode)) merged.webMode = "server";
  if (!["light", "dark"].includes(merged.theme)) merged.theme = "light";
  if (!LANGUAGE_CODES.includes(merged.language)) merged.language = "en";
  if (!THEMES.some((theme) => theme.id === merged.style)) merged.style = DEFAULT_STYLE;
  // One question, asked in one place: a device that never picked a style is moved
  // to the painted default, and a device that did pick one keeps it. The era is
  // written back so this happens exactly once.
  const style = migrateStyleChoice({ style: merged.style, era: raw.styleEra });
  merged.style = style.style;
  merged.styleEra = style.era;
  merged.artwork = ['theme', 'glass', 'none', ...THEMES.filter(t => t.painted).map(t => t.id)].includes(raw.artwork) ? raw.artwork : 'theme';
  merged.solidSurfaces = raw.solidSurfaces === true;
  merged.freeRouterDismissed = Boolean(raw.freeRouterDismissed);
  merged.offlineMode = raw.offlineMode === true;
  merged.autoRecovery = raw.autoRecovery !== false;
  merged.profile = String(merged.profile || "Student").slice(0, 32);
  // Only the eight known patterns are accepted, so a stored value can never
  // become markup or an arbitrary CSS class.
  merged.avatar = /^p[0-7]$/.test(String(raw.avatar || "")) ? String(raw.avatar) : "";
  merged.pro = Boolean(raw.pro);
  merged.answerDepth = ["brief", "balanced", "exam"].includes(raw.answerDepth) ? raw.answerDepth : "balanced";
  return merged;
}

export function isModelConnected(settings) {
  return ROUTING_TASKS.some((task) => settings?.routing?.[task] && settings.routing[task] !== "offline");
}

export function connectedProviders(settings) {
  return ROUTING_TASKS.map((task) => settings?.routing?.[task]).filter(
    (providerId, index, list) => providerId && providerId !== "offline" && list.indexOf(providerId) === index,
  );
}

export function engineLabel(settings) {
  const primary = settings?.routing?.answer;
  if (!primary || primary === "offline") return "Bolt · Instant offline engine";
  const profile = aiProfile(PROVIDERS[primary] || primary);
  return `${profile.nickname} · ${profile.specialty}`;
}

export function privacyLabel(settings) {
  const providers = connectedProviders(settings);
  const hasStudentKeys =
    settings?.studentKeyFallback !== false &&
    Object.values(settings?.studentKeys || {}).some((entry) => parseApiKeys(entry?.keys).length > 0);
  const web = settings?.webEnabled
    ? "When books have no match, the search query goes to Wikipedia, DuckDuckGo or your chosen search provider, and the top result pages may be read to build a labelled outside answer."
    : "Web fallback is off.";
  const links = "Links you explicitly request are sent to the site server and the linked website.";
  if (!providers.length && !hasStudentKeys) return `Book lookup stays on this device. ${web} ${links}`;
  const allPrivate = providers.every((id) => PROVIDERS[id]?.private);
  const ai = hasStudentKeys
    ? "Short passages go to configured AIs; your keys stay in this browser."
    : allPrivate
      ? "Short passages go to your configured local models."
      : "Short passages go to your configured AI provider(s).";
  return `${ai} ${web} ${links}`;
}

export function providerConfig(settings, providerId = settings?.activeProvider) {
  return settings?.providers?.[providerId] || defaultProviderConfig(providerId);
}

export async function serverHealth({ timeout = 4000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch("api/health", { signal: controller.signal, cache: "no-store" });
    if (!response.ok) throw new Error(`Health check failed (${response.status})`);
    return await response.json();
  } catch {
    return {
      ok: false,
      ai: false,
      aiProviders: [],
      freeRouter: false,
      search: false,
      accountsBackend: "local",
      offlineReady: false,
      keyPool: { serverKeys: 0, coolingKeys: 0, cooldownMs: 60000, studentKeyFallback: true },
    };
  } finally {
    clearTimeout(timer);
  }
}

/** Prefer hosted keys for untouched offline defaults; preserve deliberate choices. */
export function connectHostedDefaults(settings, health) {
  if (!health?.ai || settings.offlineMode) return settings;
  const localRoutes = new Set(["offline", "webllm"]);
  const routing = Object.fromEntries(ROUTING_TASKS.map(task => [task,
    localRoutes.has(settings.routing?.[task] || "offline") ? "server" : settings.routing[task]]));
  if (ROUTING_TASKS.every(task => routing[task] === settings.routing?.[task])) return settings;
  return { ...settings, routing, activeProvider: routing.answer, fallback: settings.fallback || "offline" };
}

/** Pro activation explicitly requests a cloud route, but never overrides Offline
 * mode or invents a working provider. The snapshot contains route names, no keys. */
export function proCloudRouting(settings, health) {
  if (settings.offlineMode || settings.proRoutingBefore) return settings;
  const current = settings.routing?.answer || "offline";
  if (!["offline", "webllm", "ollama", "lmstudio"].includes(current)) return settings;
  const direct = PROVIDER_IDS.find(id => PROVIDERS[id].needsKey
    && (settings.providers?.[id]?.apiKey || settings.providers?.[id]?.apiKeys?.length));
  const route = health?.ai ? "server" : direct;
  if (!route) return settings;
  return { ...settings,
    proRoutingBefore: { routing: { ...settings.routing }, activeProvider: settings.activeProvider, fallback: settings.fallback },
    routing: Object.fromEntries(ROUTING_TASKS.map(task => [task, route])), activeProvider: route, fallback: "offline" };
}

export function restoreProRouting(settings) {
  const previous = settings.proRoutingBefore;
  if (!previous) return settings;
  const { proRoutingBefore, ...rest } = settings;
  return { ...rest, routing: { ...previous.routing }, activeProvider: previous.activeProvider, fallback: previous.fallback };
}
