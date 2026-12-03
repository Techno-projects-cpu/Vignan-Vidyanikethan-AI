import { initLearningStudio } from "./learning-studio.js?v=124";
/**
 * Vignan Vidyanikethan AI — application controller.
 *
 * Architecture: local textbook index -> evidence retrieval -> task-based model
 * router (existing AI providers) -> citation UI. The offline extractive engine
 * is the guaranteed fallback. No model is trained in this repository.
 */

import * as db from "./db.js?v=124";
import { buildBookIndex, retrieveChapter, retrievePreferBooks } from "./retrieval.js?v=124";
import { ingestPdf, ingestText } from "./ingest.js?v=124";
import { splitSentences } from "./text.js?v=124";
import { validateUploadBatch, processUploadBatch, inspectFile } from "./files.js?v=124";
import { classifyWebInput, normalizePublicUrl, discoverPublicLinks, downloadPublicLink, firstLink, hasLinkCredentials, readPublicLink } from "./link-reader.js?v=124";
import { asksAboutCreator, casualReply, consecutiveCasualTurns, conversationReply, creatorAnswer, isFollowUp, safetyReply, searchTopic } from "./conversation.js?v=124";
import { carryOverHits, contextChipLabel, conversationBrief, resolveQuery } from "./memory.js?v=124";
import {
  LANGUAGES as CODE_LANGUAGES,
  checkPrediction,
  codeExplanationMarkdown,
  explainCode,
  extractCode,
  guessLanguage,
  lessonById,
  lessonCount,
  lessonMarkdown,
  lessonsFor,
  looksLikeCode,
  predictOutput,
  requestedCodeLesson,
  unpredictableReason,
} from "./code-mode.js?v=124";
import { answerOutOfView, isFollowing, readChatBox, scrollForAnswer, scrollForLatest } from "./chat-scroll.js?v=124";
import { lastCitedStudyContext, parseChatIntent, requestedChatMode } from "./chat-intents.js?v=124";
import { stopGlass } from "./glass-lens.js?v=124";
import { TOUR_LENGTH, TOUR_STEPS, tourAtStart, tourKey, tourNextLabel, tourStepAt, tourStepLabel } from "./tour.js?v=124";
import { buildModelPaper, modelPaperText } from "./model-paper.js?v=124";
import { composeLinkAnswer, composeOutsideAnswer, composeWebAnswer } from "./external-answer.js?v=124";
import { asksForStudySheet, buildStudySheet, studySheetMarkdown, studySheetTopic } from "./study-sheet.js?v=124";
import { buildRevisionPlan, revisionPlanText } from "./revision-plan.js?v=124";
import {
  PRO_META, PRO_NAME, PRO_TYPING, matchesActivation, matchesPowerDown, matchesStatusQuery, splitActivation,
  proBootLines, proBriefing, proGreeting, proStatusReport,
} from "./pro-mode.js?v=124";
import { playProActivation, setProChrome } from "./pro-ui.js?v=124";
import { RELEASE, startUpdateWatch } from "./updates.js?v=124";
import { CRITICAL_FILES, runOfflineCheck } from "./offline-check.js?v=124";
import {
  SHORTCUTS,
  fitComposerHeight,
  focusableWithin,
  nextFocusTarget,
  prefersReducedMotion,
  shouldSendOnEnter,
  readingState,
  shouldShowToTop,
  shortcutForKey,
  windowScrollState,
} from "./viewport.js?v=124";
import {
  OFFLINE_MODE_LABEL,
  OFFLINE_MODE_NOTE,
  isOfflineMode,
  networkAllowed,
  setOfflineMode,
} from "./offline-mode.js?v=124";
import { clampMinutes, readHistory as readFocusHistory, totalFocusMinutes } from "./focus-mode.js?v=124";
import { endFocus, startFocus } from "./focus-lock.js?v=124";
import { DEFAULT_DEPTH, citationAudit, citationSummary, citationWarning, followUpsFor, looksUncited, matchedTerms, normalizeDepth, ungroundedNumbers } from "./answer-quality.js?v=124";
import { avatarInitials, decorateAvatar, renderAvatarSwatches } from "./avatars.js?v=124";
import { knowledgeFactAnswer, knowledgeTopicAnswer } from "./knowledge.js?v=124";
import { composeGroundedAnswer, confidenceLabel, sourcesFromHits } from "./answer.js?v=124";
import {
  answerOutsideWithModel,
  answerWithModel,
  chatWithModel,
  generateFlashcardsWithModel,
  generateQuizWithModel,
  gradeShortWithModel,
  testModel,
} from "./llm.js?v=124";
import { FREE_API_PROVIDERS, FREE_API_WARNING } from "./free-apis.js?v=124";
import {
  DEFAULT_LOCAL_MODEL_ID,
  LOCAL_MODELS,
  clearLocalModelCache,
  getLocalAIState,
  loadLocalModel,
  localAIStatusText,
  localModelLabel,
  refreshLocalAIStatus,
  subscribeLocalAI,
  testLocalAI,
} from "./local-ai.js?v=124";
import {
  EXAMS,
  MODES,
  OFFICIAL,
  blueprint,
  examAdvice,
  examByIdOrFirst,
  getExam,
  paceLabel,
  paceSeconds,
  pacingLine,
  scoreExam,
  syllabusCoverage,
  nextUp,
} from "./exam-packs.js?v=124";
import { isStarterBookId, shelfBooks, shelfMarkdown, shelfSummary } from "./starter-shelf.js?v=124";
import { availableVoices, insideFrame, listenMessage, listenOnce, microphoneProblem, speakText, speechLanguage, stopSpeaking, voiceSupport } from "./voice.js?v=124";
import { examinerLine, probeFor, vivaQuestionsFromSentences, vivaReport } from "./viva.js?v=124";
import { TASKS } from "./model-router.js?v=124";
import { PROVIDERS, providerList } from "./providers.js?v=124";
import {
  DEFAULT_SETTINGS,
  connectHostedDefaults,
  proCloudRouting,
  restoreProRouting,
  engineLabel,
  isModelConnected,
  normalizeSettings,
  privacyLabel,
  providerConfig,
  serverHealth,
} from "./settings.js?v=124";
import { parseApiKeys } from "./key-pool.js?v=124";
import {
  STUDENT_KEY_PROVIDERS,
  cleanStudentEndpoint,
  cleanStudentKeyVault,
  studentKeySummary,
} from "./student-keys.js?v=124";
import {
  generateQuiz,
  gradeQuiz,
  makeQuiz,
  recomputeResult,
} from "./quiz.js?v=124";
import {
  buildFlashcards,
  deckStats,
  dueCards,
  writeProgress as writeFlashProgress,
} from "./flashcards.js?v=124";
import {
  STUDY_DECKS_KEY, activeDeck, addDeck, cardsFromMistakes, emptyDeckCollection, makeStudyDeck,
  nextReviewIndex, nextStudyStep, normalizeDeckCollection, removeDeck, reviewDeck, selectDeck,
} from "./study-decks.js?v=124";
import {
  accuracy,
  currentStreak,
  leaderboard,
  mergeServerProgress,
  readProgress as readStudyProgress,
  recordResult,
  resetProgress,
  streakMessage,
  topicMastery,
  unsyncedResults,
  writeProgress as writeStudyProgress,
} from "./progress.js?v=124";
import { requestsWebSearch, externalSearchUrl, searchWeb } from "./web.js?v=124";
import { openEditStudio } from "./edit-studio.js?v=124";
import { openReader, readingShelf } from "./reader.js?v=124";
import { applyTranslations, languageName, setLanguage, t } from "./i18n.js?v=124";
import { LANGUAGE_CATALOGUE, languageGlyphFor, languageLabel, languageGroups, languageMeta, matchesLanguageQuery } from "./languages.js?v=124";
import { CLASSIC_STYLE, DEFAULT_STYLE, STYLE_ERA, THEMES, isKnownStyle, isPaintedStyle, normalizeStyle, resolveStyle, switchLockedReason, themeById, themeSupportsSwitch } from "./themes.js?v=124";
import { askFromUrl, cardIndex, goalCards } from "./goal-cards.js?v=124";
import { viewFromUrl, viewUrl, badgeText, bindEdgeSwipe, chatStarters, edgeSwipeIntent, hasConversation, historyItems, viewportBox } from "./shell.js?v=124";
import { withNetworkDeadline, clamp, downloadBlob, formatDate, localDay, safeUrl, truncate, uid } from "./util.js?v=124";
import * as ui from "./ui.js?v=124";
import {
  clearReferral,
  getLeaderboard,
  getSession,
  inviteLink,
  logout,
  openAuthModal,
  readReferral,
  syncProgress,
} from "./auth.js?v=124";
import { aiOptionLabel, aiProfile } from "./ai-nicknames.js?v=124";
import {
  closeCommandMenu,
  initPremiumUI,
  openCommandMenu,
  setPremiumAI,
  setPremiumView,
  toggleSources,
} from "./premium-ui.js?v=124";
import { initMotion, revealVisible } from "./motion.js?v=124";
import { focusFriendsTab, initFriendsUI, renderFriends as renderSocialFriends, updateSocialBadges } from "./friends-ui.js?v=124";
import { recentQuestions, todaySummary, whenText } from "./ask-recent.js?v=124";
import { buildStudyCard, cardTitle } from "./study-card.js?v=124";
import { initChatUI as initSocialChatUI, renderChat as renderSocialChat } from "./chat-ui.js?v=124";
import { initPlayUI as initSocialPlayUI, renderPlay as renderSocialPlay } from "./play-ui.js?v=124";
import { resetSocial, socialState, startSocialPolling, stopSocialPolling, syncSocial } from "./social.js?v=124";

import { initRecoveryMonitoring, subscribeRecovery, recoveryMessage, recoverySnapshot, resetRecovery } from "./recovery.js?v=124";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];


const VIEW_META = {
  start: { kicker: "YOUR STUDY SPACE", title: "Start", subtitle: "One place to learn, practise and grow." },
  ask: { kicker: "view.ask.kicker", title: "view.ask.title", subtitle: "view.ask.subtitle" },
  library: { kicker: "view.library.kicker", title: "view.library.title", subtitle: "view.library.subtitle" },
  quiz: { kicker: "view.quiz.kicker", title: "view.quiz.title", subtitle: "view.quiz.subtitle" },
  exam: { kicker: "view.exam.kicker", title: "view.exam.title", subtitle: "view.exam.subtitle" },
  flashcards: { kicker: "view.flashcards.kicker", title: "view.flashcards.title", subtitle: "view.flashcards.subtitle" },
  code: { kicker: "view.code.kicker", title: "view.code.title", subtitle: "view.code.subtitle" },
  progress: { kicker: "view.progress.kicker", title: "view.progress.title", subtitle: "view.progress.subtitle" },
  friends: { kicker: "view.friends.kicker", title: "view.friends.title", subtitle: "view.friends.subtitle" },
  chat: { kicker: "view.chat.kicker", title: "view.chat.title", subtitle: "view.chat.subtitle" },
  play: { kicker: "view.play.kicker", title: "view.play.title", subtitle: "view.play.subtitle" },
  studio: { kicker: "SPEAK & WRITE", title: "Learning studio", subtitle: "Practise an essay, a debate or a science presentation." },
  settings: { kicker: "view.settings.kicker", title: "view.settings.title", subtitle: "view.settings.subtitle" },
};

const SUGGESTIONS = [
  { label: "Why do leaves look green?", prompt: "Why do leaves look green?", mode: "answer" },
  { label: "Explain photosynthesis", prompt: "Explain photosynthesis step by step", mode: "explain" },
  { label: "Quiz me on forces", prompt: "Make a quiz on forces", mode: "answer" },
  { label: "Make flashcards", prompt: "Make flashcards on photosynthesis", mode: "answer" },
  { label: "Key terms sheet", prompt: "Make a study sheet of the key terms and formulas in this chapter", mode: "answer" },
];

const state = {
  settings: normalizeSettings(DEFAULT_SETTINGS),
  indexes: [],
  books: [],
  messages: [],
  results: [],
  mode: "answer",
  currentView: "start",
  lastAnswer: {},
  selectedFiles: [],
  askBusy: false,
  linkContext: null,
  paper: null,
  paperSelection: new Map(),
  quiz: null,
  exam: { examId: "jee-main", mode: "mock", count: 10, chapter: "", subjectId: "" },
  quizResponses: {},
  quizIndex: 0,
  quizContext: null,
  quizTimer: null,
  quizDeadline: null,
  quizSubmitting: false,
  quizSubmissionPrompt: false,
  result: null,
  studyDecks: emptyDeckCollection(),
  storageMode: "indexeddb",
  flashcards: [],
  flashDeck: [],
  flashProgress: {},
  flashIndex: 0,
  flashFlipped: false,
  flashPracticeAll: false,
  deckStorageError: false,
  studyProgress: readStudyProgress(),
  serverHealth: { ok: false, ai: false, aiProviders: [], freeRouter: false, search: false, accountsBackend: "local", keyPool: { serverKeys: 0, studentKeyFallback: true, cooldownMs: 60000 } },
  localAI: getLocalAIState(),
  localStatusRequested: false,
  studentKeyProvider: STUDENT_KEY_PROVIDERS[0]?.id || "gemini",
  account: null,
  authAvailable: false,
  serverLeaderboard: [],
  referral: "",
  bound: false,
};

function renderRecoveryStatus(snapshot = recoverySnapshot()) {
  const status = $("#ai-recovery-status");
  if (status) status.textContent = state.settings?.autoRecovery === false
    ? "Automatic rerouting and route cooldowns are off. Your explicitly configured fallback still applies."
    : recoveryMessage(snapshot);
}
initRecoveryMonitoring();
subscribeRecovery(renderRecoveryStatus);

/* ------------------------------------------------------------------ init */


/**
 * Focus session: read the number the student typed, then block the app.
 *
 * The short buttons fill the field rather than starting straight away, so a
 * student always sees the length before it begins and can correct it.
 */
function wireFocusSession() {
  const field = $("#focus-minutes");
  const start = $("#focus-start");
  const note = $("#focus-note");
  if (!field || !start) return;

  document.querySelectorAll("[data-focus-minutes]").forEach((button) => {
    button.addEventListener("click", () => {
      field.value = button.dataset.focusMinutes;
      field.focus();
    });
  });

  field.addEventListener("blur", () => { field.value = String(clampMinutes(field.value)); });

  start.addEventListener("click", () => {
    const minutes = clampMinutes(field.value);
    field.value = String(minutes);
    startFocus(minutes, {
      done: (result) => {
        if (!note) return;
        if (!result) return;
        const left = result.minutes < result.planned;
        note.textContent = `${result.minutes} of ${result.planned} min${left ? " (ended early)" : ""} · ${focusInterruptions(result)} · saved to Progress.`;
      },
    });
  });
}

function focusInterruptions(result) {
  const count = Number(result?.interruptions) || 0;
  if (!count) return "no interruptions";
  return count === 1 ? "1 interruption" : `${count} interruptions`;
}

async function init({ initialUser = null, guest = false, sessionKnown = false } = {}) {
  try {
    // Local storage and the optional health check run in parallel.
    const healthPromise = serverHealth();
    const stored = await db.getSetting("settings", null);
    state.settings = normalizeSettings(stored || DEFAULT_SETTINGS);
    // The settings value is the source of truth; the standalone key exists so the
    // network modules can refuse without importing the settings model.
    setOfflineMode(Boolean(state.settings.offlineMode));
    state.studyProgress = readStudyProgress();
    state.storageMode = await db.getStorageMode();
    state.studyDecks = normalizeDeckCollection(await db.getSetting(STUDY_DECKS_KEY, null));
    syncActiveDeck();
    $("#deck-create").open = !state.studyDecks.decks.length;
    state.results = await db.getResults();
    state.messages = await db.getMessages(100);
    state.lastAnswer = [...state.messages].reverse().find((message) => message.role === "assistant" && (message.sources?.length || message.webSources?.length)) || {};
    setLanguage(state.settings.language);
    setTheme(state.settings.theme, { save: false });
    // The mirror is what the first frame already painted, so it is the truth
    // for this device; the database copy is the backup. Boot must not claim
    // either as a fresh choice, or the school default could never apply.
    let mirroredStyle = "";
    try { mirroredStyle = localStorage.getItem(STYLE_MIRROR_KEY) || ""; } catch { /* private mode */ }
    // One case has to beat the mirror: a device that has been here since before
    // the painted edition. Its mirror says `minimal` — the old default, written
    // before the paintings existed — and settings have already moved it forward.
    // Restoring the mirror there is what kept the whole release invisible: every
    // screen stayed the same grey app, because the default *was* the one theme
    // that is not painted.
    const restoredOldDefault = (Number(stored?.styleEra) || 0) < STYLE_ERA
      && mirroredStyle === CLASSIC_STYLE && state.settings.style !== CLASSIC_STYLE;
    const bootStyle = isKnownStyle(mirroredStyle) && !restoredOldDefault ? mirroredStyle : state.settings.style;
    const restoredFromMirror = state.settings.style !== bootStyle;
    applyStyle(bootStyle, { save: false, remember: false });
    if (restoredFromMirror) {
      state.settings.style = bootStyle;
      void saveSettings();
    }
    if (restoredOldDefault) {
      // Say it once, and name the way back. A restyle you did not ask for is a
      // surprise; a restyle that explains itself is a feature.
      try { localStorage.setItem(STYLE_MIRROR_KEY, bootStyle); } catch { /* private mode */ }
      void saveSettings();
      setTimeout(() => ui.showToast(
        `Every screen is painted now. The old look is still here: Settings, Style, then ${themeById(CLASSIC_STYLE).name}.`,
        "success",
        6400,
      ), 1600);
    }
    setProChrome(Boolean(state.settings.pro));
    await reloadIndexes();
    await ensureStarterShelf();
    if (!state.messages.length) addWelcomeMessage();
    bindEvents();
    // The switch and the chip must be right before the first frame, not after a
    // visit to Settings.
    renderOfflineMode();
    applyLinkedQuestion();
    subscribeLocalAI((snapshot) => {
      state.localAI = snapshot;
      renderLocalAIStatus(snapshot);
    });
    state.referral = readReferral();
    state.serverHealth = await healthPromise;
    const hosted = connectHostedDefaults(state.settings, state.serverHealth);
    if (hosted !== state.settings) {
      state.settings = hosted;
      await saveSettings();
      ui.showToast("Online AI is ready. Your configured server models are connected; keys stay on the server.", "info", 6000);
    }
    applySchoolDefaultStyle();
    if (guest) {
      state.account = null;
      state.authAvailable = Boolean(state.serverHealth.ok && state.serverHealth.accounts);
      if (state.authAvailable) void refreshLeaderboard();
    } else if (sessionKnown) {
      state.account = initialUser;
      state.authAvailable = true;
      void refreshLeaderboard();
    } else {
      await refreshAuth();
    }
    renderAll();
    $$(".view .card, .premium-hero, .command-group").forEach((element) => {
      if (!element.hasAttribute("data-reveal")) element.setAttribute("data-reveal", "");
    });
    initPremiumUI({
      currentAI: currentAIId(),
      currentView: state.currentView,
      onView: (view) => setView(view),
      onAction: (action, dataset) => handlePremiumAction(action, dataset),
      onAi: (providerId) => setActiveAI(providerId),
    });
    initMotion();
    initSocialScreens();
    initLearningStudio({ getSettings: () => state.settings, getUser: () => state.account });
    const requestedView = viewFromUrl(location.href);
    setView(VIEW_META[requestedView] ? requestedView : "start");
    // The tour starts last, so its first step cannot be contradicted a moment
    // later by the view in the address bar.
    initTour();
    registerServiceWorker();
    if (state.storageMode === "memory") {
      ui.showToast("This browser blocked storage. Your work will last only until this tab closes.", "warning", 9000);
    }
  } catch (error) {
    console.error("[vignan-ai] init failed", error);
    ui.showToast(`Vignan Vidyanikethan AI could not start: ${error.message}`, "error", 8000);
    bindEvents();
    renderAll();
  }
}

const rebuiltLegacyIndexes = new Map();
async function reloadIndexes() {
  const loaded = await db.loadAllIndexes();
  // Retire only the old auto-installed sample. Never delete student uploads,
  // notes, decks, chat history or quiz results during this migration.
  for (const index of loaded.filter((item) => item.book.demo === true)) {
    try { await db.deleteBook(index.book.id); }
    catch { ui.showToast("The old sample could not be removed from device storage; it is hidden from the library.", "warning"); }
  }
  const stored = loaded.filter((index) => index.book.demo !== true);
  const activeIds = new Set(stored.map((index) => index.book.id));
  for (const id of rebuiltLegacyIndexes.keys()) if (!activeIds.has(id)) rebuiltLegacyIndexes.delete(id);
  state.indexes = stored.map((index) => {
    if (Number(index.book.indexVersion) >= 2 || !index.book.pages?.length) return index;
    // Rebuild older tokenization without deleting or mutating stored books. If
    // storage is interrupted, the original textbook and PDF remain untouched.
    let rebuilt = rebuiltLegacyIndexes.get(index.book.id);
    if (!rebuilt) {
      rebuilt = buildBookIndex(index.book, index.book.pages);
      rebuiltLegacyIndexes.set(index.book.id, rebuilt);
    }
    return rebuilt;
  });
  state.books = state.indexes.map((index) => index.book);
}

async function saveSettings() {
  await db.setSetting("settings", state.settings);
}

let swRegistration = null;

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  try {
    const script = new URL("../sw.js", import.meta.url);
    const scope = new URL("../", import.meta.url).pathname;
    navigator.serviceWorker
      .register(script, { scope })
      .then((registration) => {
        swRegistration = registration;
        watchForUpdates(registration);
      })
      .catch(() => {});
  } catch {
    // Service workers are optional; the app still works from a static host.
  }
}

/**
 * Releases arrive on their own.
 *
 * The worker takes over as soon as it is installed (sw.js) and this reloads the
 * page once — but not while an answer is being written, because a reload would
 * throw away the question the student just asked. There is nothing to press:
 * Settings has no update button, and no banner ever appears.
 */
function watchForUpdates(registration) {
  startUpdateWatch(registration, {
    // Two things are worth waiting for, and both are the student's own work:
    // an answer being written, and a question typed but not yet sent. Neither
    // is a permission prompt — the reload happens by itself as soon as the box
    // is empty again.
    shouldWait: () => Boolean(state.askBusy) || Boolean($("#ask-input")?.value.trim()) || Boolean(state.quizSubmitting) || $(".link-import-card")?.dataset.busy === "1" || $("#solo-play")?.dataset.active === "1" || $("#learning-studio")?.dataset.busy === "1" || $("#studio-online")?.dataset.busy === "1" || Boolean($("#online-speech")?.value.trim()) || Boolean($("#essay-draft")?.value.trim() || $("#debate-speech")?.value.trim()) || Boolean($("#debate-transcript")?.children.length),
  });
}

/** The version row in Settings. Honest, and the only place a release is named. */
function renderAppVersion() {
  const version = $("#app-version");
  if (version) version.textContent = `Release ${RELEASE}`;
  // Also in the drawer, so the release can be read without going into Settings.
  // `RELEASE` comes from this module's own `?v=` query, which the release bump
  // rewrites with every other file: it cannot drift from the worker.
  const stamp = $("#app-release");
  if (stamp) stamp.textContent = `Release ${RELEASE}`;
  const offline = $("#app-offline-state");
  if (offline && !offline.dataset.checked) offline.textContent = state.settings ? "Checking…" : "—";
}

/** The "Check offline readiness" button: counts what the worker really stored. */
async function checkOfflineReadiness({ announce = true } = {}) {
  const node = $("#app-offline-state");
  const report = await runOfflineCheck({ version: RELEASE, critical: CRITICAL_FILES });
  if (node) {
    node.dataset.checked = "1";
    node.textContent = report.ready
      ? `Ready · ${report.cached}/${report.total || "?"} files`
      : report.installed
        ? `Incomplete · ${report.cached}/${report.total} files`
        : "Not installed yet";
    node.dataset.state = report.ready ? "ready" : report.installed ? "partial" : "none";
  }
  if (announce) {
    ui.showToast(report.summary, report.ready ? "success" : "warning", 6000);
    const result = $("#offline-check-result");
    if (result) {
      result.textContent = report.ready
        ? `${report.summary} Answers, study sheets, revision and quizzes work with the network off.`
        : `${report.summary} Open the app once while online so the worker can store the release.`;
    }
  }
  return report;
}

/* ------------------------------------------------------------- navigation */

function setView(view, { skipHistory = false } = {}) {
  if (!VIEW_META[view]) view = "ask";
  if (view !== state.currentView) rememberScroll();
  if (view === "settings") {
    renderAppVersion();
    void checkOfflineReadiness({ announce: false });
  }
  state.currentView = view;
  $$(".view").forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === view));
  $$(".nav-item, .mobile-nav-item, .gg-seg-item").forEach((button) => {
    const active = button.dataset.view === view;
    button.classList.toggle("active", active);
    // Colour is not an accessible name. Screen readers get the state too.
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const meta = VIEW_META[view];
  $("#view-kicker").textContent = t(meta.kicker);
  $("#view-title").textContent = t(meta.title);
  $("#view-subtitle").textContent = t(meta.subtitle);
  // The numbered section label, kept in step with the nav order so the header
  // and the sidebar never disagree about where you are.
  const order = Object.keys(VIEW_META);
  const index = order.indexOf(view) + 1;
  const indexNode = $("#view-index");
  if (indexNode) indexNode.textContent = String(index).padStart(2, "0");
  // Small screens and the print sheet style themselves from this attribute.
  document.body.dataset.view = view;
  if (!skipHistory) {
    const url = viewUrl(location.href, view);
    history.replaceState(null, "", url);
  }
  if (view === "progress") {
    renderProgress();
    renderAccount();
  }
  if (view === "start") renderStudyDashboard();
  if (view === "settings") renderSettings();
  if (view === "quiz") renderQuizState();
  if (view === "exam") renderExamView();
  if (view === "flashcards") renderFlashcards();
  if (view === "code") renderCode();
  if (view === "friends" || view === "chat" || view === "play") {
    if (state.account && (view !== "play" || $("#play-online")?.open)) syncSocial().catch(() => {});
    if (view === "friends") renderSocialFriends();
    if (view === "chat") renderSocialChat();
    if (view === "play") renderSocialPlay();
  }
  restoreScroll(view);
  queueScrollPaint();
  if (view === "ask") queueComposerFit();
  setPremiumView(view);
  requestAnimationFrame(() => revealVisible());
}

/**
 * Scroll memory, per screen.
 *
 * The window is the scroll container, so the old `$("#main").scrollTop = 0` did
 * nothing: switching from the bottom of a long Settings page to Ask left the
 * student halfway down a screen they had never seen. Coming back to a screen now
 * returns to where they were, which is what a two-way app should do.
 */
const scrollMemory = new Map();

function mainScrollTop() {
  const main = $("#main");
  if (main && main.scrollHeight > main.clientHeight + 4 && getComputedStyle(main).overflowY !== "visible") {
    return main;
  }
  return null;
}

function currentScroll() {
  const scroller = mainScrollTop();
  return scroller ? scroller.scrollTop : window.scrollY || 0;
}

/**
 * Remember where the screen being left was.
 *
 * This has to run *before* `state.currentView` changes. It used to be inside
 * `restoreScroll`, which is called after the switch, so `previous` was already
 * the incoming screen: every switch saved the old page's offset under the new
 * page's name and then scrolled straight back to it — memory that could only
 * ever remember the screen you had just left.
 */
function rememberScroll() {
  const leaving = state.currentView;
  if (leaving) scrollMemory.set(leaving, currentScroll());
}

function restoreScroll(view) {
  const scroller = mainScrollTop();
  const top = scrollMemory.get(view) || 0;
  const scrollTo = () => {
    if (scroller) scroller.scrollTop = top;
    else window.scrollTo({ top, left: 0, behavior: "auto" });
  };
  scrollTo();
  // The view was not laid out yet on the first paint; once it is, put it back.
  requestAnimationFrame(scrollTo);
}

/* ------------------------------------------------- reading position & keys */

let scrollFrame = 0;

/** One listener, one frame: the scroll path never does work it does not paint. */
function paintScrollTools() {
  scrollFrame = 0;
  const numbers = windowScrollState(window);
  const state = readingState(numbers);
  const bar = $("#read-progress-bar");
  const track = $("#read-progress");
  if (bar && track) {
    bar.style.transform = `scaleX(${state.fraction})`;
    // The hairline only belongs on a page you can actually scroll.
    track.classList.toggle("on", state.scrollable && state.fraction > 0.01);
  }
  const top = $("#to-top");
  if (top) {
    const show = shouldShowToTop(numbers);
    if (show !== !top.hidden) top.hidden = !show;
  }
}

function queueScrollPaint() {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(paintScrollTools);
}

/**
 * The question box grows with the question.
 *
 * Measured from `scrollHeight` after a reset to `auto` (the only way to read the
 * content's own height), then clamped so a pasted paragraph scrolls instead of
 * eating the screen. The arithmetic is in js/viewport.js and tested there.
 */
let composerFrame = 0;

function fitComposer() {
  composerFrame = 0;
  const input = $("#ask-input");
  if (!input) return;
  input.style.height = "auto";
  const styles = getComputedStyle(input);
  const lineHeight = parseFloat(styles.lineHeight) || 24;
  const border = (parseFloat(styles.borderTopWidth) || 0) + (parseFloat(styles.borderBottomWidth) || 0);
  // The same breakpoint as the stylesheet: eight rows on a desktop, five on a
  // phone, so the ceiling the script measures is the ceiling the page clamps to.
  const phone = typeof window.matchMedia === "function" && window.matchMedia("(max-width: 640px)").matches;
  const { height, capped } = fitComposerHeight(
    { scrollHeight: input.scrollHeight, lineHeight, border },
    { minRows: 2, maxRows: phone ? 5 : 8 },
  );
  input.style.height = `${height}px`;
  input.classList.toggle("composer-capped", capped);
}

function queueComposerFit() {
  if (composerFrame) return;
  composerFrame = requestAnimationFrame(fitComposer);
}

function backToTop() {
  const behavior = prefersReducedMotion(window) ? "auto" : "smooth";
  const scroller = mainScrollTop();
  if (scroller) scroller.scrollTo({ top: 0, behavior });
  else window.scrollTo({ top: 0, left: 0, behavior });
}

/** The sheet lists what SHORTCUTS says, so it can never claim a dead key. */
function renderShortcuts() {
  const list = $("#shortcuts-list");
  if (!list) return;
  list.replaceChildren();
  for (const shortcut of SHORTCUTS) {
    const row = ui.element("div", "shortcut-row");
    const keys = ui.element("span", "shortcut-keys");
    for (const key of shortcut.keys) keys.appendChild(ui.element("kbd", "", key));
    row.append(keys, ui.element("span", "shortcut-label", shortcut.label));
    list.appendChild(row);
  }
}

/** Where focus was before the sheet opened, so it can be given back. */
let shortcutReturnFocus = null;

function openShortcuts() {
  const overlay = $("#shortcuts-overlay");
  if (!overlay) return;
  renderShortcuts();
  // The element itself, not a check against the global element constructor:
  // that name does not exist everywhere this app runs, and a <body> is not a
  // useful place to return focus to.
  const active = document.activeElement;
  shortcutReturnFocus = active && active !== document.body && typeof active.focus === "function" ? active : null;
  overlay.hidden = false;
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("shortcuts-open");
  $("#shortcuts-close")?.focus();
}

function closeShortcuts() {
  const overlay = $("#shortcuts-overlay");
  if (!overlay || overlay.hidden) return false;
  overlay.hidden = true;
  overlay.setAttribute("aria-hidden", "true");
  document.body.classList.remove("shortcuts-open");
  // Focus goes back where it came from. Without this a keyboard user who
  // pressed "?" and Escape was left with no focus ring and no idea where they
  // were, and the next Tab started from the top of the document.
  const target = shortcutReturnFocus;
  shortcutReturnFocus = null;
  if (target?.isConnected) target.focus({ preventScroll: true });
  else $("#ask-input")?.focus({ preventScroll: true });
  return true;
}

/** Tab and Shift+Tab stay inside the open sheet. */
function trapShortcutsFocus(event) {
  const panel = $(".shortcuts-panel");
  if (!panel || event.key !== "Tab") return;
  const items = focusableWithin(panel);
  const next = nextFocusTarget({ items, active: document.activeElement, shift: event.shiftKey });
  if (next) {
    event.preventDefault();
    next.focus();
  }
}

/**
 * Keyboard shortcuts.
 *
 * "/" and "?" are the two everyone tries, and both are only useful if they do
 * not fire while a student is typing — that check is in js/viewport.js, tested
 * there. Escape closes whatever is open, in the order a person would expect.
 */
function initShortcuts() {
  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented) return;
    if (!$("#shortcuts-overlay")?.hidden) trapShortcutsFocus(event);
    const action = shortcutForKey(event);
    if (!action) return;
    if (action === "escape") {
      if (closeShortcuts()) { event.preventDefault(); return; }
      const overlay = $("#command-overlay");
      if (overlay && !overlay.hidden) { document.querySelector("#command-close")?.click(); event.preventDefault(); }
      return;
    }
    if (action === "help") { event.preventDefault(); openShortcuts(); return; }
    if (action === "tour") { event.preventDefault(); startTour(); return; }
    if (action === "focus-ask") {
      event.preventDefault();
      if (state.currentView !== "ask") setView("ask");
      const input = $("#ask-input");
      input?.focus();
      return;
    }
    if (action === "menu") {
      event.preventDefault();
      document.querySelector("#command-menu-button")?.click();
    }
  });
  $("#shortcuts-close")?.addEventListener("click", closeShortcuts);
  $("#shortcuts-overlay")?.addEventListener("click", (event) => {
    if (event.target?.id === "shortcuts-overlay") closeShortcuts();
  });
  window.addEventListener("scroll", queueScrollPaint, { passive: true });
  window.addEventListener("resize", queueScrollPaint, { passive: true });
  $("#to-top")?.addEventListener("click", backToTop);
  paintScrollTools();
}

/**
 * The "Continuing: …" line above the question box.
 *
 * Context that is invisible is indistinguishable from context that is wrong, so
 * when a follow-up is typed the app names the topic it will read it against.
 * It is written with textContent, so a question full of angle brackets cannot
 * become markup.
 */
function syncContextChip() {
  const chip = $("#composer-context");
  const input = $("#ask-input");
  if (!chip || !input) return;
  const label = contextChipLabel(input.value, state.messages.slice(-8));
  chip.textContent = label;
  chip.hidden = !label;
}

/* ------------------------------------------------------------ code practice */

/**
 * Code practice: twelve lessons, an explainer and a prediction check.
 *
 * The arithmetic is in js/code-mode.js and is unit-tested. This section is the
 * screen: which language, which lesson, and what to do with the answer. It is
 * the only part of the app that shows code, so it is also the only place where
 * a monospaced block is the right answer to a design question.
 */

const CODE_READ_KEY = "vignan.code.read";

/** The lessons this device has opened, so progress is visible on the list. */
function codeReadSet() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CODE_READ_KEY) || "[]");
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

function markCodeLessonRead(id) {
  if (!id) return;
  const read = codeReadSet();
  read.add(id);
  try { localStorage.setItem(CODE_READ_KEY, JSON.stringify([...read].slice(-40))); } catch { /* private mode */ }
}

let codeLanguage = "python";
let codeLessonId = null;

function renderCodeLanguages() {
  const host = $("#code-languages");
  if (!host) return;
  host.replaceChildren();
  for (const language of CODE_LANGUAGES) {
    const button = ui.element("button", "code-language");
    button.type = "button";
    button.role = "tab";
    button.dataset.language = language.id;
    button.setAttribute("aria-selected", String(language.id === codeLanguage));
    button.classList.toggle("active", language.id === codeLanguage);
    button.appendChild(ui.element("span", "code-glyph", language.glyph));
    button.appendChild(ui.element("span", "", language.label));
    button.title = language.note;
    host.appendChild(button);
  }
}

function renderCodeLessonList() {
  const host = $("#code-lesson-list");
  if (!host) return;
  const lessons = lessonsFor(codeLanguage);
  const read = codeReadSet();
  host.replaceChildren();
  if (!codeLessonId && lessons.length) codeLessonId = lessons[0].id;
  lessons.forEach((lesson, index) => {
    const button = ui.element("button", "code-lesson-item");
    button.type = "button";
    button.role = "listitem";
    button.dataset.lesson = lesson.id;
    button.classList.toggle("active", lesson.id === codeLessonId);
    button.setAttribute("aria-current", String(lesson.id === codeLessonId));
    button.appendChild(ui.element("span", "code-lesson-index", String(index + 1).padStart(2, "0")));
    const copy = ui.element("span", "code-lesson-copy");
    copy.appendChild(ui.element("strong", "", lesson.title));
    copy.appendChild(ui.element("small", "", lesson.goal));
    button.appendChild(copy);
    button.appendChild(ui.element("span", "code-lesson-done", read.has(lesson.id) ? "read" : ""));
    host.appendChild(button);
  });
}

/** One code block, as text a student can select and copy. */
function codeBlock(code) {
  const pre = ui.element("pre", "code-block");
  pre.appendChild(ui.element("code", "", code));
  return pre;
}

function renderCodeLesson() {
  const body = $("#code-lesson-body");
  const empty = $("#code-lesson-empty");
  if (!body) return;
  const lesson = lessonById(codeLessonId);
  body.replaceChildren();
  if (empty) empty.hidden = Boolean(lesson);
  if (!lesson) return;
  markCodeLessonRead(lesson.id);
  body.appendChild(ui.element("h3", "", lesson.title));
  body.appendChild(ui.element("p", "code-goal", lesson.goal));
  for (const paragraph of lesson.idea) body.appendChild(ui.element("p", "", paragraph));
  body.appendChild(codeBlock(lesson.code));
  const tryIt = ui.element("div", "code-try");
  tryIt.appendChild(ui.element("strong", "", "Try it"));
  tryIt.appendChild(ui.element("span", "", lesson.tryIt));
  body.appendChild(tryIt);
  const expected = ui.element("div", "code-try");
  expected.appendChild(ui.element("strong", "", "Expected"));
  expected.appendChild(ui.element("span", "", lesson.check));
  body.appendChild(expected);
  const mistake = ui.element("div", "code-mistake");
  mistake.appendChild(ui.element("strong", "", "The mistake almost everyone makes"));
  mistake.appendChild(ui.element("span", "", lesson.mistake));
  body.appendChild(mistake);

  const actions = ui.element("div", "code-actions");
  const explainThis = ui.element("button", "button primary", "Explain this example");
  explainThis.type = "button";
  explainThis.dataset.codeAction = "explain-example";
  explainThis.addEventListener("click", () => {
    const input = $("#code-input");
    if (input) input.value = lesson.code;
    explainFromInput();
    $("#code-explanation")?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  });
  const copy = ui.element("button", "button ghost", "Copy the code");
  copy.type = "button";
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(lesson.code);
      ui.showToast("Code copied. Paste it wherever you like.", "success");
    } catch {
      ui.showToast("Your browser would not let me copy. Select the code and copy it by hand.", "info", 4000);
    }
  });
  const ask = ui.element("button", "button ghost", "Ask Bolt about this");
  ask.type = "button";
  ask.addEventListener("click", () => {
    const input = $("#ask-input");
    if (input) input.value = `Explain ${lesson.title.toLowerCase()} in ${lesson.language === "html" ? "HTML" : lesson.language} with an example`;
    setView("ask");
    requestAnimationFrame(() => input?.focus({ preventScroll: true }));
  });
  actions.append(explainThis, copy, ask);
  body.appendChild(actions);
}

function renderCode() {
  renderCodeLanguages();
  renderCodeLessonList();
  renderCodeLesson();
}

/** Read the box, explain it, and show every line. */
function explainFromInput() {
  const input = $("#code-input");
  const output = $("#code-explanation");
  if (!input || !output) return;
  const code = input.value.trim();
  output.replaceChildren();
  if (!code) {
    output.appendChild(ui.element("p", "code-note", "Paste a program above and I will read it line by line."));
    return;
  }
  const language = guessLanguage(code);
  const result = explainCode(code, language);
  output.appendChild(ui.element("p", "code-summary", result.summary));
  for (const line of result.lines) {
    if (line.kind === "blank") continue;
    const row = ui.element("div", "code-line");
    row.classList.toggle("unknown", line.kind === "unknown");
    row.appendChild(ui.element("span", "code-line-number", String(line.number)));
    const copy = ui.element("div", "code-line-copy");
    copy.appendChild(ui.element("p", "code-line-source", line.text.trim()));
    copy.appendChild(ui.element("p", "code-line-say", line.explain));
    row.appendChild(copy);
    output.appendChild(row);
  }
  if (result.notes.length) {
    const list = ui.element("ul", "code-warnings");
    for (const note of result.notes) list.appendChild(ui.element("li", "", note));
    output.appendChild(list);
  }
  // The language the rules actually used, so a student is never surprised by an
  // explanation that assumed the wrong one.
  const named = CODE_LANGUAGES.find((entry) => entry.id === language);
  output.appendChild(ui.element("p", "code-foot", `Read with the ${named ? named.label : "Python"} rules, on this device. Nothing was sent anywhere.`));
}

/** A tiny program whose output is certain, for the prediction check. */
const PREDICT_SAMPLE = `a = 5
b = 3
print(a * b + 2)
print("Done")`;

function checkCodePrediction() {
  const input = $("#code-input");
  const guess = $("#code-prediction");
  const verdict = $("#code-verdict");
  if (!guess || !verdict) return;
  const code = input?.value.trim() || PREDICT_SAMPLE;
  const language = guessLanguage(code);
  const result = checkPrediction(code, guess.value, language);
  verdict.classList.remove("correct", "wrong");
  if (!result.checkable) {
    verdict.classList.add("wrong");
    verdict.textContent = result.reason;
    return;
  }
  if (result.correct) {
    verdict.classList.add("correct");
    verdict.textContent = "Correct. That is exactly what the program prints.";
    return;
  }
  verdict.classList.add("wrong");
  const expected = result.expected.split("\n").join(" / ");
  verdict.textContent = `${result.hint || "Not quite."} The program prints: ${expected}`;
}

function initCodeMode() {
  $("#code-languages")?.addEventListener("click", (event) => {
    const button = event.target.closest?.("[data-language]");
    if (!button) return;
    codeLanguage = button.dataset.language;
    codeLessonId = null;
    renderCode();
  });
  $("#code-lesson-list")?.addEventListener("click", (event) => {
    const button = event.target.closest?.("[data-lesson]");
    if (!button) return;
    codeLessonId = button.dataset.lesson;
    renderCodeLessonList();
    renderCodeLesson();
  });
  $("#code-explain")?.addEventListener("click", () => explainFromInput());
  $("#code-clear")?.addEventListener("click", () => {
    const input = $("#code-input");
    if (input) input.value = "";
    $("#code-explanation")?.replaceChildren();
    const verdict = $("#code-verdict");
    if (verdict) verdict.textContent = "";
    $("#code-prediction") && ($("#code-prediction").value = "");
  });
  $("#code-predict-sample")?.addEventListener("click", () => {
    const input = $("#code-input");
    if (input) input.value = PREDICT_SAMPLE;
    const verdict = $("#code-verdict");
    if (verdict) verdict.textContent = "";
    $("#code-explanation")?.replaceChildren();
    explainFromInput();
  });
  $("#code-check")?.addEventListener("click", () => checkCodePrediction());
  // Enter writes a new line here, because a program's output has lines. The
  // shortcut is Ctrl/Cmd + Enter, and the button is the obvious path.
  $("#code-prediction")?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    checkCodePrediction();
  });
}

/* ------------------------------------------------------------ simple shell */

/**
 * One chat, and a logo in the corner.
 *
 * The ten screens are not gone — they are folded behind the logo. This section
 * is the whole navigation of the simple app: a menu, a history sheet, and the
 * "+" beside the question box that adds a textbook, fetches a website, or starts
 * a quiz without ever sending the student to Settings.
 */

let menuReturnFocus = null;
let installPromptEvent = null;

function openAppMenu() {
  const overlay = $("#app-menu");
  const logo = $("#home-logo");
  if (!overlay) return;
  menuReturnFocus = document.activeElement && document.activeElement !== document.body ? document.activeElement : logo;
  renderMenuAccount();
  renderMenuBadges();
  overlay.hidden = false;
  overlay.setAttribute("aria-hidden", "false");
  logo?.setAttribute("aria-expanded", "true");
  document.body.classList.add("menu-open");
  $("#app-menu-close")?.focus({ preventScroll: true });
}

function closeAppMenu({ restoreFocus = true } = {}) {
  const overlay = $("#app-menu");
  if (!overlay || overlay.hidden) return false;
  overlay.hidden = true;
  overlay.setAttribute("aria-hidden", "true");
  $("#home-logo")?.setAttribute("aria-expanded", "false");
  document.body.classList.remove("menu-open");
  if (restoreFocus && menuReturnFocus?.isConnected) menuReturnFocus.focus({ preventScroll: true });
  menuReturnFocus = null;
  return true;
}

function toggleAppMenu() {
  const overlay = $("#app-menu");
  if (!overlay) return;
  if (overlay.hidden) openAppMenu();
  else closeAppMenu();
}

/** Who is using the app, in one row at the top of the menu. */
function renderMenuAccount() {
  const host = $("#app-menu-account");
  if (!host) return;
  host.replaceChildren();
  const row = ui.element("div", "app-menu-account-row");
  if (state.account) {
    const initials = avatarInitials(state.account.username || "Student") || "S";
    row.appendChild(ui.element("span", "app-menu-avatar", initials));
    const copy = ui.element("div", "app-menu-account-copy");
    copy.appendChild(ui.element("strong", "", state.account.username || "Signed in"));
    copy.appendChild(ui.element("small", "", "Progress is saved to this account"));
    row.appendChild(copy);
    host.appendChild(row);
    const actions = ui.element("div", "app-menu-account-actions");
    const account = ui.element("button", "", "Account");
    account.type = "button";
    account.addEventListener("click", () => { closeAppMenu({ restoreFocus: false }); openAccountModal("account"); });
    actions.appendChild(account);
    host.appendChild(actions);
    return;
  }
  row.appendChild(ui.element("span", "app-menu-avatar", "G"));
  const copy = ui.element("div", "app-menu-account-copy");
  copy.appendChild(ui.element("strong", "", "Guest"));
  copy.appendChild(ui.element("small", "", "Progress stays in this browser"));
  row.appendChild(copy);
  host.appendChild(row);
  const actions = ui.element("div", "app-menu-account-actions");
  const login = ui.element("button", "", "Log in");
  login.type = "button";
  login.addEventListener("click", () => {
    closeAppMenu({ restoreFocus: false });
    window.dispatchEvent(new CustomEvent("vignan:auth-required", { detail: { mode: "login" } }));
  });
  const register = ui.element("button", "primary", "Register");
  register.type = "button";
  register.addEventListener("click", () => {
    closeAppMenu({ restoreFocus: false });
    window.dispatchEvent(new CustomEvent("vignan:auth-required", { detail: { mode: "register" } }));
  });
  actions.append(login, register);
  host.appendChild(actions);
}

/** Unread friend requests and messages, copied from the badges that already track them. */
function renderMenuBadges() {
  for (const kind of ["friends", "chat"]) {
    const source = $(`[data-social-badge="${kind}"]`);
    const target = $(`[data-menu-badge="${kind}"]`);
    if (!target) continue;
    target.textContent = badgeText(source && !source.hidden ? source.textContent : "");
  }
  const count = $("#app-menu-history-count");
  if (count) {
    const asked = state.messages.filter((message) => message.role === "user").length;
    count.textContent = asked ? String(asked) : "";
  }
}

/* --- sheets -------------------------------------------------------------- */

function openSheet(id) {
  const sheet = $(`#${id}`);
  if (!sheet) return;
  sheet.hidden = false;
  sheet.setAttribute("aria-hidden", "false");
  document.body.classList.add("sheet-open");
  sheet.querySelector("button, input, [tabindex]")?.focus({ preventScroll: true });
}

function closeSheet(id, { restoreFocus = true } = {}) {
  const sheet = $(`#${id}`);
  if (!sheet || sheet.hidden) return false;
  sheet.hidden = true;
  sheet.setAttribute("aria-hidden", "true");
  if (!document.querySelector(".sheet-overlay:not([hidden]), #app-menu:not([hidden])")) {
    document.body.classList.remove("sheet-open");
  }
  if (restoreFocus) $("#ask-input")?.focus({ preventScroll: true });
  return true;
}

/**
 * History is what this device actually asked, newest first.
 *
 * It is deliberately not a list of separate conversations: the app keeps one
 * running chat, so pretending otherwise would be a lie in a menu.
 */
function openHistory() {
  const list = $("#history-list");
  if (!list) return;
  list.replaceChildren();
  const items = historyItems(state.messages, { limit: 40 });
  if (!items.length) {
    list.appendChild(ui.element("p", "history-empty", "Nothing yet. Ask your first question and it will appear here."));
  }
  for (const entry of items) {
    const item = ui.element("button", "history-item");
    item.type = "button";
    item.appendChild(ui.element("span", "", entry.text));
    item.appendChild(ui.element("small", "", entry.when));
    item.addEventListener("click", () => {
      closeSheet("history-overlay", { restoreFocus: false });
      const input = $("#ask-input");
      if (!input) return;
      input.value = entry.full;
      queueComposerFit();
      setView("ask");
      input.focus({ preventScroll: true });
    });
    list.appendChild(item);
  }
  openSheet("history-overlay");
}

/* --- attach: textbook, website, practice --------------------------------- */

function openAttach() {
  $("#attach-link-form").hidden = true;
  openSheet("attach-overlay");
  $("#ask-attach")?.setAttribute("aria-expanded", "true");
}

function closeAttach() {
  const closed = closeSheet("attach-overlay");
  $("#ask-attach")?.setAttribute("aria-expanded", "false");
  return closed;
}

/**
 * A website the student wants to ask about.
 *
 * The reading happens on the server, through the same guarded fetcher the
 * Library uses — the browser never fetches the page itself, so nothing in the
 * app can bypass the private-address and redirect rules. What comes back is
 * labelled as a web source, exactly like any other import.
 */
async function fetchWebsiteForChat(url) {
  const input = $("#library-url");
  const button = $("#library-url-submit");
  if (!input || !button) return;
  input.value = url;
  ui.showToast("Reading the public page… This can take up to 25 seconds.", "info", 5000);
  const book = await handleLinkImport();
  if (!book) return;
  const ask = $("#ask-input");
  if (ask) {
    ask.value = `Explain this page in simple words: ${url}`;
    queueComposerFit();
    setView("ask");
    ask.focus({ preventScroll: true });
    ui.showToast(`${book.title} is ready. Send your question to read it.`, "success", 6000);
  }
}

function bindAttach() {
  $("#ask-attach")?.addEventListener("click", () => openAttach());
  $("#attach-overlay")?.addEventListener("click", (event) => {
    if (event.target?.id === "attach-overlay") closeAttach();
  });
  $("#attach-overlay")?.addEventListener("click", (event) => {
    const item = event.target.closest?.("[data-attach]");
    if (!item) return;
    const kind = item.dataset.attach;
    if (kind === "link") {
      const form = $("#attach-link-form");
      if (form) {
        form.hidden = false;
        $("#attach-link-url")?.focus({ preventScroll: true });
      }
      return;
    }
    closeAttach();
    if (kind === "upload") { setView("library"); $("#file-input")?.click(); return; }
    if (kind === "notes") {
      setView("library");
      requestAnimationFrame(() => {
        $("#paste-card")?.scrollIntoView?.({ behavior: "smooth", block: "center" });
        $("#paste-title")?.focus({ preventScroll: true });
      });
      return;
    }
    if (kind === "quiz") { void prepareQuizFromText(); return; }
    if (kind === "flashcards") { void handlePremiumAction("flashcards"); return; }
    if (kind === "exam") { setView("exam"); }
  });
  $("#attach-link-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const url = String($("#attach-link-url")?.value || "").trim();
    if (!url) { ui.showToast("Paste the address of a public page.", "warning"); return; }
    try{
      const input=classifyWebInput(url);closeAttach();
      if(input.kind==='url')void fetchWebsiteForChat(input.value);
      else {setView('library');$('#library-search-query').value=input.value;$('#library-search-kind').value='web';void handleLibrarySearch();}
    }catch(error){ui.showToast(error.message,'warning');}
  });
}

/* --- install ------------------------------------------------------------- */

/**
 * The app is a website; what can be installed here is the website.
 *
 * A real APK or EXE is a build step on a machine that has the Android SDK or
 * Tauri installed, not something a static host can hand out — so this sheet
 * says that plainly and gives the two routes a student can actually take today.
 */
function renderInstallSheet() {
  const steps = $("#install-steps");
  const note = $("#install-note");
  const fine = $("#install-fine");
  const button = $("#install-now");
  if (!steps) return;
  steps.replaceChildren();
  const rows = [
    ["On Android", "Open this site in Chrome, tap the ⋮ menu, then Add to Home screen. It opens full screen and works offline."],
    ["On a laptop", "In Chrome or Edge, click the install icon in the address bar. It gets its own window and Start-menu entry."],
    ["Android preview APK", "The Start screen links to the Android build. It opens the deployed website and includes a small offline excerpt finder—not bundled LLM weights. Preview signing may require uninstalling before an update; export your data first."],
    ["iPhone / iPad", "Open in Safari, tap Share, then Add to Home Screen. Installation cannot be triggered automatically on iOS."],
  ];
  for (const [title, body] of rows) {
    const row = ui.element("div", "install-step");
    row.appendChild(ui.element("strong", "", title));
    row.appendChild(ui.element("span", "", body));
    steps.appendChild(row);
  }
  if (note) note.textContent = "Add Vignan to your home screen and it opens like an app, works offline, and keeps your books on this device.";
  if (fine) fine.textContent = "The in-browser model downloads once and then runs on the device; the Android preview does not bundle those weights. Its offline guide is keyword-based, not generative AI.";
  if (button) button.hidden = !installPromptEvent;
}

function openInstallSheet() {
  renderInstallSheet();
  openSheet("install-overlay");
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPromptEvent = event;
  renderInstallSheet();
});

/**
 * The drawer opens the way a drawer opens on a phone: a finger dragged in from
 * the left edge. Tapping the logo is the same door for anyone using a mouse.
 */
const EDGE_ZONE = 28;
const EDGE_THRESHOLD = 48;

function initMenuSwipe() {
  bindEdgeSwipe(document, {
    zone: EDGE_ZONE,
    threshold: EDGE_THRESHOLD,
    isOpen: () => Boolean($("#app-menu") && !$("#app-menu").hidden),
    rtl: () => document.documentElement.dir === "rtl",
    width: () => window.innerWidth,
    onOpen: () => openAppMenu(),
    onClose: () => closeAppMenu(),
  });
}

/**
 * Keep the chat layer the height of the visible window.
 *
 * Without this, opening the keyboard on a phone slides the keyboard over the
 * question box instead of under it. The numbers come from `viewportBox` and
 * are written to two CSS variables the layout already reads.
 */
function initViewportBox() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const apply = () => {
    const box = viewportBox({
      viewportHeight: viewport.height,
      viewportOffset: viewport.offsetTop,
      innerHeight: window.innerHeight,
    });
    const root = document.documentElement.style;
    root.setProperty("--vn-viewport-height", box.height);
    root.setProperty("--vn-viewport-offset", box.top);
    // The Ask screen is anchored with `top`/`bottom`; this is the one number it
    // needs, and it is zero unless a keyboard is really on screen.
    const editing = document.activeElement?.matches("textarea, input, [contenteditable='true']");
    const keyboard = editing && Math.abs(viewport.scale - 1) < 0.05 ? box.keyboard : 0;
    root.setProperty("--vn-keyboard", `${keyboard}px`);
    document.body.classList.toggle("keyboard-open", keyboard > 0);
  };
  apply();
  viewport.addEventListener("resize", apply);
  viewport.addEventListener("scroll", apply);
  document.addEventListener("focusin", apply);
  document.addEventListener("focusout", () => requestAnimationFrame(apply));
}

async function initSimpleShell() {
  // A bare element name rather than an id matched nothing here once, so the
  // logo looked alive and did nothing. The drawer is the only navigation the
  // app has; a click that silently disappears is the worst bug this screen can
  // have, and tests/simple-shell.test.mjs now checks the selector itself.
  $("#home-logo")?.addEventListener("click", () => toggleAppMenu());
  initChatScroll();
  initMenuSwipe();
  initViewportBox();
  $("#app-menu")?.addEventListener("click", (event) => {
    if (event.target?.id === "app-menu") closeAppMenu();
  });
  $("#app-menu-close")?.addEventListener("click", () => closeAppMenu());

  $("#app-menu")?.addEventListener("click", (event) => {
    const view = event.target.closest?.("[data-menu-view]");
    if (view) {
      closeAppMenu({ restoreFocus: false });
      setView(view.dataset.menuView);
      return;
    }
    const action = event.target.closest?.("[data-menu-action]");
    if (!action) return;
    const kind = action.dataset.menuAction;
    if (kind === "new-chat") {
      closeAppMenu({ restoreFocus: false });
      setView("ask");
      // "New chat" throws the conversation away, so it asks first — the menu
      // also has a plain "Chat" item for coming back without losing anything.
      const asked = hasConversation(state.messages);
      void (async () => {
        if (asked) {
          const confirmed = await ui.confirmDialog({
            title: "Start a new chat?",
            message: "The conversation on this device is cleared. Your books, decks and progress stay.",
            confirmLabel: "Start a new chat",
          });
          if (!confirmed) { $("#ask-input")?.focus({ preventScroll: true }); return; }
        }
        await clearChat();
        requestAnimationFrame(() => $("#ask-input")?.focus({ preventScroll: true }));
      })();
      return;
    }
    if (kind === "history") { closeAppMenu({ restoreFocus: false }); openHistory(); return; }
    if (kind === "upload") { closeAppMenu({ restoreFocus: false }); setView("library"); $("#file-input")?.click(); return; }
    if (kind === "install") { closeAppMenu({ restoreFocus: false }); openInstallSheet(); return; }
    if (kind === "theme") {
      setTheme(state.settings.theme === "dark" ? "light" : "dark");
      const label = $("#app-menu-theme-label");
      if (label) label.textContent = state.settings.theme === "dark" ? "Light theme" : "Dark theme";
    }
  });

  $("#history-clear")?.addEventListener("click", () => {
    closeSheet("history-overlay", { restoreFocus: false });
    void clearChat();
  });
  $("#start-install")?.addEventListener("click", openInstallSheet);
  $("#install-now")?.addEventListener("click", async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    try { await installPromptEvent.userChoice; } catch { /* dismissed */ }
    installPromptEvent = null;
    $("#install-now").hidden = true;
  });

  for (const button of $$("[data-sheet-close]")) {
    button.addEventListener("click", () => {
      const id = button.dataset.sheetClose;
      if (id === "attach-overlay") closeAttach();
      else closeSheet(id);
    });
  }
  for (const id of ["history-overlay", "install-overlay"]) {
    $(`#${id}`)?.addEventListener("click", (event) => {
      if (event.target?.id === id) closeSheet(id);
    });
  }

  bindAttach();

  // Tab stays inside whatever is open, so the keyboard cannot end up in a page
  // the student cannot see. Same rule the shortcuts sheet uses.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const open = !$("#app-menu")?.hidden
      ? $("#app-menu .app-menu-panel")
      : [".sheet-overlay:not([hidden]) .sheet-panel"].map((selector) => $(selector)).find(Boolean);
    if (!open) return;
    const next = nextFocusTarget({
      items: focusableWithin(open),
      active: document.activeElement,
      shift: event.shiftKey,
    });
    if (next) {
      event.preventDefault();
      next.focus();
    }
  });

  // Escape closes the menu first, then a sheet — the order a person expects.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (closeAppMenu()) { event.preventDefault(); return; }
    if (closeAttach()) { event.preventDefault(); return; }
    for (const id of ["history-overlay", "install-overlay"]) {
      if (closeSheet(id)) { event.preventDefault(); return; }
    }
  });

  $("#ask-sources-toggle")?.addEventListener("click", () => {
    const layout = $("#view-ask .ask-layout");
    const open = !layout?.classList.contains("show-sources");
    toggleSources();
    $("#ask-sources-toggle")?.setAttribute("aria-expanded", String(open));
    if (open) requestAnimationFrame(() => $(".source-column")?.scrollIntoView?.({ behavior: "smooth", block: "start" }));
  });

  globalThis.__vignanMenu = { open: openAppMenu, close: closeAppMenu, swipe: edgeSwipeIntent };
  renderMenuAccount();
  renderChatStarters();
}

/**
 * Four ordinary suggestion chips while the conversation is empty.
 *
 * The stacked goal blocks still exist for wide screens and the command menu;
 * this is the same list, shown the way every chat app shows suggestions.
 */
function renderChatStarters() {
  const host = $("#chat-starters");
  if (!host) return;
  const cards = chatStarters(
    goalCards({ hasBooks: state.indexes.length > 0, starterReady: true }),
    { hasConversation: hasConversation(state.messages), limit: 4 },
  );
  host.hidden = cards.length === 0;
  host.replaceChildren();
  if (!cards.length) return;
  for (const card of cards) {
    const chip = ui.element("button", "chat-starter", card.title);
    chip.type = "button";
    chip.dataset.goal = card.id;
    chip.addEventListener("click", () => openGoal(card, chip));
    host.appendChild(chip);
  }
}

/** The Sources button only means something once an answer has sources. */
function syncSourcesToggle() {
  const button = $("#ask-sources-toggle");
  if (!button) return;
  const count = Number(state.lastAnswer?.sources?.length || 0) + Number(state.lastAnswer?.webSources?.length || 0);
  button.hidden = count === 0;
  button.textContent = count ? `Sources (${count})` : "Sources";
  button.setAttribute("aria-expanded", String(Boolean($("#view-ask .ask-layout")?.classList.contains("show-sources"))));
}

function setMode(mode) {
  if (!mode) return;
  state.mode = mode;
  $$(".mode-chip[data-mode]").forEach((chip) => chip.classList.toggle("active", chip.dataset.mode === mode));
}

/** Answer length: brief, balanced or a model exam answer. */
async function setAnswerDepth(depth) {
  state.settings.answerDepth = normalizeDepth(depth || DEFAULT_DEPTH);
  $$(".mode-chip[data-depth]").forEach((chip) => chip.classList.toggle("active", chip.dataset.depth === state.settings.answerDepth));
  await saveSettings();
  const chosen = state.settings.answerDepth;
  ui.showToast(chosen === "exam" ? "Answers will come as model exam answers." : chosen === "brief" ? "Answers will stay brief." : "Answers will be balanced.", "info", 2200);
}

const THEME_MIRROR_KEY = "vignan.theme";

function setTheme(theme, { save = true } = {}) {
  if (!themeSupportsSwitch(state.settings.style)) {
    // Three things can call this — the header button, Settings, and a command.
    // Refusing here means none of them can flip a palette that has no twin.
    if (save) ui.showToast(switchLockedReason(state.settings.style), "info", 3200);
    syncThemeSwitchLock();
    return;
  }
  document.documentElement.dataset.theme = theme === "dark" ? "dark" : "light";
  state.settings.theme = theme === "dark" ? "dark" : "light";
  const use = $("#theme-toggle use");
  if (use) use.setAttribute("href", theme === "dark" ? "#i-sun" : "#i-moon");
  // The styles mirror to localStorage for the first frame; the theme did not,
  // so a student who chose dark saw a white flash on every load. Same reason,
  // same fix, and only for a value this app wrote itself.
  try { localStorage.setItem(THEME_MIRROR_KEY, theme === "dark" ? "dark" : "light"); } catch { /* private mode */ }
  syncBrowserChrome();
  if (save) saveSettings();
}

/**
 * The strip of colour a phone draws above the page is an inline <meta>, so a
 * theme change used to leave a black band on top of a white app (or the other
 * way round) until the next reload. Read the real background and write it back.
 */
function syncBrowserChrome() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const background = getComputedStyle(document.body).backgroundColor;
  if (background && background !== "rgba(0, 0, 0, 0)") meta.setAttribute("content", background);
}

/**
 * Apply one of the six looks.
 *
 * The stylesheet reads `data-style` on <html>; "minimal" is the absence of the
 * attribute so the original look is byte-for-byte what it was. The choice is
 * mirrored into localStorage synchronously so the next page load can paint the
 * right colours before the first frame instead of flashing the default.
 */
const STYLE_MIRROR_KEY = "vignan.style";
const SCHOOL_STYLE_KEY = "vignan.style.school";

/**
 * Grey out any control that cannot do anything in the current style, and say
 * why in one line. A disabled button with no explanation is a bug from the
 * student's point of view, so the reason travels with it.
 */
function syncThemeSwitchLock() {
  const style = normalizeStyle(state.settings.style);
  const locked = !themeSupportsSwitch(style);
  const reason = switchLockedReason(style);
  const toggle = $("#theme-toggle");
  if (toggle) {
    toggle.disabled = locked;
    toggle.setAttribute("aria-disabled", locked ? "true" : "false");
    toggle.title = locked ? reason : "Toggle theme";
    toggle.setAttribute("aria-label", locked ? `Light/dark is fixed in this style. ${reason}` : "Toggle theme");
  }
  const select = $("#settings-theme");
  if (select) select.disabled = locked;
  const invert = document.querySelector('[data-premium-action="theme"]');
  if (invert) {
    invert.disabled = locked;
    invert.title = locked ? reason : "";
  }
  const note = $("#theme-locked-note");
  if (note) {
    note.textContent = locked ? reason : "";
    note.hidden = !locked;
  }
}

/**
 * The school's default style, for a device that has never chosen one.
 *
 * Only a device with no saved choice is touched, and the school's value is kept
 * in its own key so a later change by the school still reaches that device.
 */
function applySchoolDefaultStyle() {
  let chosen = "";
  try { chosen = localStorage.getItem(STYLE_MIRROR_KEY) || ""; } catch { /* private mode */ }
  if (isKnownStyle(chosen)) return;
  const school = resolveStyle({ schoolDefault: state.serverHealth?.defaultStyle });
  try { localStorage.setItem(SCHOOL_STYLE_KEY, school); } catch { /* private mode */ }
  if (school !== normalizeStyle(state.settings.style)) applyStyle(school, { save: false, remember: false });
}

/**
 * Is this a device that should get the glass without the expensive parts of it?
 *
 * Blur is the whole cost of the glass theme and it is per panel, so on a phone
 * with four cores and 3GB of RAM it is the difference between a page and a
 * slideshow. The decision is made once, from what the browser will tell us, and
 * it is deliberately conservative: an unknown device is treated as capable.
 */
function preferLiteGlass() {
  try {
    const cores = navigator.hardwareConcurrency || 8;
    const memory = navigator.deviceMemory || 8;
    if (navigator.connection?.saveData === true) return true;
    return cores <= 4 || memory <= 4;
  } catch {
    return false;
  }
}

// Background is a separate preference: changing colour/type never discards it.
function applyBackground() {
  const root = document.documentElement;
  const allowed = ['theme', 'glass', 'none', ...THEMES.filter(t => t.painted).map(t => t.id)];
  const selected = allowed.includes(state.settings.artwork) ? state.settings.artwork : 'theme';
  const resolved = selected === 'theme' ? (isPaintedStyle(state.settings.style) ? state.settings.style : 'glass') : selected;
  const plate = themeById(resolved).plate;
  root.dataset.artwork = resolved;
  root.dataset.surface = state.settings.solidSurfaces === true ? 'solid' : 'glass';
  root.style.setProperty('--appearance-wall', resolved === 'none' ? 'none' : `url("./assets/${plate ? plate.replace(/^assets\//, '') : 'walls/study-afternoon-wide.webp'}?v=124")`);
  try { localStorage.setItem('vignan.appearance', JSON.stringify({artwork: resolved, surface: root.dataset.surface, wall: root.style.getPropertyValue('--appearance-wall')})); } catch { /* private mode */ }
}

function applyStyle(id, { save = true, remember = true } = {}) {
  const style = normalizeStyle(id);
  state.settings.style = style;
  const root = document.documentElement;
  // Only the classic look is the *absence* of the attribute: it is the base sheet.
  // Every other style — painted or not — sets it, including the default when the
  // default is painted.
  if (style === CLASSIC_STYLE) root.removeAttribute("data-style");
  else root.dataset.style = style;
  // A painted theme is a plate behind frosted glass; every other style is a flat
  // surface. One attribute switches the whole treatment in styles-painted.css, so
  // a style that is not painted cannot inherit a painting's ground by accident.
  if (isPaintedStyle(style)) root.dataset.paint = "1";
  else root.removeAttribute("data-paint");
  // Glass is the only style that has a cheap mode, because it is the only one
  // whose look depends on a full-screen blur composited per panel.
  if (preferLiteGlass()) root.dataset.lite = "1";
  else root.removeAttribute("data-lite");
  // Shared CSS frosting needs no SVG lens observers or displacement raster work.
  stopGlass();
  if (remember) {
    try { localStorage.setItem(STYLE_MIRROR_KEY, style); } catch { /* private mode */ }
  }
  applyBackground();
  const chip = $("#style-chip");
  if (chip) chip.textContent = themeById(style).name;
  syncThemeSwitchLock();
  // The palette changed, so the browser's own strip has to follow it.
  requestAnimationFrame(syncBrowserChrome);
  if (save) void saveSettings();
}

/** One tile per style, each showing its own colours before you commit to it. */
function renderStyleTiles() {
  const host = $("#style-grid");
  if (!host) return;
  const active = normalizeStyle(state.settings.style);
  host.replaceChildren();
  const artwork = $("#settings-artwork");
  if (artwork) {
    artwork.replaceChildren();
    for (const [value, label] of [['theme', 'Follow theme'], ['glass', 'Anime classroom'], ...THEMES.filter(t => t.painted).map(t => [t.id, t.name]), ['none', 'No image']]) {
      const option = ui.element('option', '', label);
      option.value = value;
      artwork.appendChild(option);
    }
    artwork.value = state.settings.artwork || 'theme';
    const solid = $('#settings-solid-surfaces');
    if (solid) solid.checked = state.settings.solidSurfaces === true;
  }
  const gallery=$('#artwork-grid');
  if(gallery){
    gallery.replaceChildren();
    for(const [id,label] of [['glass','Anime classroom'],...THEMES.filter(t=>t.painted).map(t=>[t.id,t.name]),['none','No image']]){
      const button=ui.element('button','artwork-tile');button.type='button';button.dataset.artworkChoice=id;
      button.setAttribute('aria-label',`${label} — background image only`);
      button.setAttribute('aria-pressed',String(state.settings.artwork===id));
      const preview=ui.element('span','artwork-preview');preview.setAttribute('aria-hidden','true');
      if(id!=='none')preview.style.backgroundImage=`url("${id==='glass'?'./assets/walls/study-afternoon-wide.webp':themeById(id).plate.replace(/\.webp$/,'-640.webp')}?v=124")`;
      button.append(preview,ui.element('span','',label));
      button.addEventListener('click',()=>{
        state.settings.artwork=id;applyBackground();renderStyleTiles();void saveSettings();
        gallery.querySelector(`[data-artwork-choice="${id}"]`)?.focus({preventScroll:true});
        ui.showToast('Background image changed. Theme, colours and fonts unchanged.','success',2600);
      });gallery.append(button);
    }
  }
  for (const theme of THEMES) {
    const tile = ui.element("button", `style-tile${theme.id === active ? " active" : ""}`);
    tile.type = "button";
    tile.dataset.style = theme.id;
    tile.setAttribute("aria-pressed", theme.id === active ? "true" : "false");
    tile.setAttribute("aria-label", `${theme.name}. ${theme.note}`);
    const preview = ui.element("span", `style-preview${theme.painted ? " painted" : ""}`);
    preview.setAttribute("aria-hidden", "true");
    if (theme.plate) {
      // A painted theme is chosen by its painting, not by three rectangles: the
      // tile shows the actual plate, and the three swatches become the strip
      // underneath it, which is what the interface will look like over it. The
      // tile is 176px wide, so it asks for the 640px twin — seventeen full plates
      // would be a megabyte spent on thumbnails.
      preview.style.backgroundImage = `url("${theme.plate.replace(/\.webp$/, "")}-640.webp?v=124")`;
    }
    if (theme.glass) {
      preview.classList.add("painted");
      preview.style.backgroundImage = 'url("./assets/walls/study-afternoon-wide.webp?v=124")';
    }
    const strips = ui.element("span", "style-swatches");
    for (const colour of theme.swatches) {
      const swatch = ui.element("span", "");
      swatch.style.background = colour;
      strips.appendChild(swatch);
    }
    preview.appendChild(strips);
    const name = ui.element("span", "style-name", theme.name);
    const note = ui.element("span", "style-note", theme.note);
    const tags = ui.element("span", "style-tags");
    for (const tag of theme.tags) tags.appendChild(ui.element("span", "style-tag", tag));
    tile.append(preview, name, note, tags);
    tile.addEventListener("click", () => {
      applyStyle(theme.id);
      renderStyleTiles();
      ui.showToast(`${theme.name} applied.`, "success", 2600);
    });
    host.appendChild(tile);
  }
}

/**
 * Settings tabs.
 *
 * The page had grown into a long scroll of twelve cards. The cards are tagged with
 * `data-settings-group` in the markup, so the tabs only decide what is visible —
 * nothing moves, nothing is rebuilt, and a card that forgets its tag stays on
 * screen in every tab rather than disappearing.
 */
const SETTINGS_TABS = ["appearance", "ai", "privacy"];

function setSettingsTab(tab = "appearance") {
  const chosen = SETTINGS_TABS.includes(tab) ? tab : "appearance";
  state.settingsTab = chosen;
  $$("#view-settings [data-settings-group]").forEach((node) => {
    const group = node.dataset.settingsGroup;
    node.classList.toggle("settings-hidden", Boolean(group) && group !== chosen);
  });
  $$("#settings-tabs .settings-tab").forEach((button) => {
    const selected = button.dataset.settingsTab === chosen;
    button.setAttribute("aria-selected", selected ? "true" : "false");
    button.tabIndex = selected ? 0 : -1;
  });
}

function wireSettingsTabs() {
  const tabs = $("#settings-tabs");
  if (!tabs) return;
  $$("#settings-tabs .settings-tab").forEach((button) => {
    button.addEventListener("click", () => setSettingsTab(button.dataset.settingsTab));
  });
  // Arrow keys move between tabs, as a tablist should.
  tabs.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const list = $$("#settings-tabs .settings-tab");
    const index = Math.max(0, list.findIndex((button) => button.dataset.settingsTab === state.settingsTab));
    const next = event.key === "Home" ? 0
      : event.key === "End" ? list.length - 1
        : event.key === "ArrowRight" ? (index + 1) % list.length
          : (index - 1 + list.length) % list.length;
    event.preventDefault();
    setSettingsTab(list[next].dataset.settingsTab);
    list[next].focus();
  });
  setSettingsTab(state.settingsTab || "appearance");
}

/**
 * The guided tour.
 *
 * Eight steps, one screen each, in the order somebody showing the app would go:
 * ask, then the library behind the answer, then the three ways to practise,
 * then the progress, then the settings. The steps themselves live in
 * `js/tour.js` — as data, with the test suite resolving every selector against
 * the real markup — because the version that used to live here described a
 * product the app had stopped being (five goal blocks that no longer rendered,
 * six styles that no longer existed).
 *
 * It appears once per device, in the corner, and never blocks the app: there is
 * no overlay behind it, so a student can ignore it and start typing. It can be
 * replayed at any time from the menu or with T, which is what matters when the
 * thing is being demonstrated to a room.
 */
const FIRST_RUN_KEY = "vignan.firstRun.v3";
let tourTarget = null;

/** Ring the control a step is talking about, and bring it into view. */
function highlightTourTarget(selector) {
  tourTarget?.classList.remove("tour-target");
  tourTarget = null;
  if (!selector) return;
  const element = $(selector);
  if (!element) return;
  tourTarget = element;
  element.classList.add("tour-target");
  try {
    element.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  } catch {
    // An element inside a `display: none` panel has nothing to scroll to yet.
  }
}

function paintTourDots(index) {
  const dots = $("#first-run-dots");
  if (!dots) return;
  if (dots.children.length !== TOUR_LENGTH) {
    dots.replaceChildren(...TOUR_STEPS.map(() => ui.element("span")));
  }
  [...dots.children].forEach((dot, at) => dot.classList.toggle("on", at === index));
}

function firstRunStep(index) {
  const card = $("#first-run");
  if (!card) return;
  const step = tourStepAt(TOUR_STEPS, index);
  const at = TOUR_STEPS.indexOf(step);
  card.dataset.step = String(at);
  $("#first-run-step").textContent = tourStepLabel(at);
  $("#first-run-title").textContent = step.title;
  $("#first-run-body").textContent = step.body;
  const back = $("#first-run-back");
  if (back) back.disabled = tourAtStart(at);
  $("#first-run-next").textContent = tourNextLabel(at);
  paintTourDots(at);
  card.hidden = false;
  // The step goes to its own screen: "look at the Library" while the app shows
  // something else is half a tour.
  if (VIEW_META[step.view] && state.currentView !== step.view) setView(step.view);
  // Keep the guide in document flow on its screen, never over a control.
  $(`#view-${step.view}`)?.prepend(card);
  highlightTourTarget(step.target);
  card.scrollIntoView({ block: "start", behavior: "instant" });
  // Focus lands on the forward button, so Enter advances a step on a stage
  // without anyone reaching for the mouse.
  requestAnimationFrame(() => $("#first-run-next")?.focus({ preventScroll: true }));
}

function endFirstRun({ returnToStart = false } = {}) {
  const card = $("#first-run");
  if (card) card.hidden = true;
  highlightTourTarget(null);
  try { localStorage.setItem(FIRST_RUN_KEY, "done"); } catch { /* private mode */ }
  // Finishing the tour puts the student back where it started, which is the
  // question box — the whole point of the last eight sentences. Skipping it
  // leaves them exactly where they were, because they chose to stop there.
  if (returnToStart && state.currentView !== "start") setView("start");
}

/** Start (or replay) the tour. Replaying does not need the once-only flag. */
function startTour() {
  const card = $("#first-run");
  if (!card) return;
  firstRunStep(0);
}

function tourOpen() {
  const card = $("#first-run");
  return Boolean(card && !card.hidden);
}

/**
 * Wire the card once, and decide once whether to show it.
 *
 * The listeners used to be bound inside the "show it" branch, which was fine
 * while the tour could only be seen on the first run. Now that it can be
 * replayed from the menu, the binding has to be unconditional — otherwise the
 * replay shows a card whose buttons do nothing, which is exactly what a
 * demonstration cannot afford.
 */
function initTour() {
  const card = $("#first-run");
  if (!card) return;
  const stepFrom = (delta) => firstRunStep((Number(card.dataset.step) || 0) + delta);
  $("#first-run-skip")?.addEventListener("click", endFirstRun);
  $("#first-run-back")?.addEventListener("click", () => stepFrom(-1));
  $("#first-run-next")?.addEventListener("click", () => {
    const at = Number(card.dataset.step) || 0;
    if (at >= TOUR_LENGTH - 1) endFirstRun({ returnToStart: true });
    else firstRunStep(at + 1);
  });
  // Arrows walk the tour, Escape puts it away. Enter is left alone: the step may
  // be pointing at the question box, and Enter in there sends a question.
  document.addEventListener("keydown", (event) => {
    if (!tourOpen()) return;
    const action = tourKey(event);
    if (!action) return;
    event.preventDefault();
    if (action === "close") { endFirstRun(); return; }
    firstRunStep((Number(card.dataset.step) || 0) + (action === "next" ? 1 : -1));
  });
  maybeStartFirstRun();
}

function maybeStartFirstRun() {
  const card = $("#first-run");
  if (!card) return;
  try {
    if (localStorage.getItem(FIRST_RUN_KEY)) return;
  } catch {
    return;
  }
  firstRunStep(0);
}

function updateOfflineChip() {
  const chip = $("#offline-chip");
  if (chip && state.settings?.offlineMode) {
    chip.classList.remove("offline");
    chip.classList.add("mode");
    const modeLabel = $("#offline-chip span[data-i18n]") || $("#offline-chip span");
    if (modeLabel) modeLabel.textContent = t("app.offlineMode");
    return;
  }
  if (chip) chip.classList.remove("mode");
  const online = navigator.onLine !== false;
  chip.classList.toggle("offline", !online);
  const label = $("span[data-i18n]", chip);
  if (label) label.textContent = online ? t("app.online") : t("app.offline");
}

/** The avatar pinned on the student account, if Friends has loaded it. */
function socialSeed() {
  const seed = String(socialState()?.data?.self?.avatarSeed || globalThis.__vignanSocialSeed || "");
  return /^p[0-7]$/.test(seed) ? seed : "";
}

function updateStatus() {
  $("#engine-label").textContent = engineLabel(state.settings);
  const displayName = state.account?.username || state.settings.profile || "Student";
  const seed = socialSeed() || state.settings.avatar || "";
  const initial = $("#profile-initial");
  if (initial) {
    initial.textContent = avatarInitials(displayName);
    decorateAvatar(initial, { name: displayName, seed });
  }
  const chip = $("#profile-button");
  if (chip) chip.dataset.avatar = initial?.dataset.avatar || "";
  const preview = $("#settings-avatar-preview");
  if (preview) decorateAvatar(preview, { name: displayName, seed });
  const accountChip = $("#account-chip");
  const accountName = $("#account-name");
  if (accountChip) {
    accountChip.textContent = state.account ? `@${state.account.username}` : state.authAvailable ? "Guest" : "Offline guest";
    accountChip.classList.toggle("online", Boolean(state.account));
  }
  if (accountName) {
    accountName.textContent = state.account ? `@${state.account.username}` : "";
    accountName.classList.toggle("hidden", !state.account);
  }
  $("#profile-button")?.classList.toggle("online", Boolean(state.account));
  const connected = isModelConnected(state.settings);
  // The banner moved to Settings; the guard keeps older caches from throwing.
  $("#connect-banner")?.classList.toggle("hidden", connected || state.settings.disclaimerSeen);
  const health = state.serverHealth;
  const startStatus = $("#start-ai-status");
  if (startStatus) startStatus.textContent = state.settings.offlineMode
    ? "Offline mode · your saved study tools are ready."
    : state.settings.routing.answer === "server" && health.ai
      ? "Online study assistant connected · keys stay private on the server."
      : ["webllm", "ollama", "lmstudio"].includes(state.settings.routing.answer)
        ? "On-device AI selected · readiness is shown in Settings."
        : "Your study tools are ready · choose an AI in Settings.";
  const providerList = (health.aiProviders || []).slice(0, 4).join(" → ");
  const serverKeys = health.keyPool?.serverKeys || 0;
  const keyLabel = serverKeys ? ` · ${serverKeys} key${serverKeys === 1 ? "" : "s"}` : "";
  $("#server-status").textContent = health.ai
    ? health.freeRouter
      ? `Free AI router · ${providerList || "configured"}${keyLabel}`
      : `Server AI ready · ${health.aiModel || "configured"}${keyLabel}`
    : health.ok
      ? health.keyPool?.studentKeyFallback
        ? "Server online · add your key or use offline AI"
        : "Server online · no free AI keys yet"
      : "No local server model";
  renderQuizEngineNote();
  renderLocalAIStatus(state.localAI);
  updateOfflineChip();
  setPremiumAI(currentAIId());
}

function renderQuizEngineNote() {
  const route = state.settings.routing.quiz;
  const useModel = $("#quiz-use-model")?.checked;
  const label =
    route === "offline" || !useModel
      ? t("common.offlineQuiz") || "Offline quiz writer"
      : `AI writer: ${aiProfile(route).nickname}`;
  const note = $("#quiz-engine-note");
  const context = state.quizContext;
  const usingAnswer = context && $("#quiz-topic")?.value.trim() === context.topic && $("#quiz-book-scope")?.value === context.bookScope;
  if (note) note.textContent = `${label}${usingAnswer ? " · using cited answer pages" : ""}`;
}

function renderAll() {
  applyTranslations(document);
  for (const button of $$(".nav-item, .mobile-nav-item")) {
    const label = button.textContent.trim();
    button.title = label;
    button.setAttribute("aria-label", label);
  }
  $$(".mode-chip[data-depth]").forEach((chip) =>
    chip.classList.toggle("active", chip.dataset.depth === normalizeDepth(state.settings.answerDepth)));
  $$(".mode-chip[data-mode]").forEach((chip) => chip.classList.toggle("active", chip.dataset.mode === state.mode));
  const meta = VIEW_META[state.currentView];
  if (meta) {
    $("#view-kicker").textContent = t(meta.kicker);
    $("#view-title").textContent = t(meta.title);
    $("#view-subtitle").textContent = t(meta.subtitle);
  }
  renderSuggestions();
  renderGoalCards();
  renderChat();
  renderSources(state.lastAnswer);
  renderBookScopes();
  renderLibrary();
  renderQuizState();
  renderFlashcards();
  renderProgress();
  renderAccount();
  renderSettings();
  updateStatus();
}

/* ------------------------------------------------------- accounts & squad */

/**
 * Bring this device and the account into agreement.
 *
 * Runs whenever a session is established — a fresh login, a page load with a
 * cookie, or returning to a tab. Sending was never the broken half: every quiz
 * already reached the account. Nothing ever read it back, so a second device
 * signed into the same account showed an empty Progress screen while the server
 * held the history. This is the read.
 *
 * Order matters. Upload local results the account has not seen (so a quiz taken
 * offline is not lost when the account is read), then merge the account's own
 * history into the device, then persist. Each step is idempotent: running it
 * twice, or on two devices at once, leaves the same numbers.
 */
let reconciling = null;
async function reconcileProgress({ quiet = true } = {}) {
  if (!state.account || !state.authAvailable) return false;
  if (reconciling) return reconciling;
  reconciling = (async () => {
    try {
      let account = state.account;
      // 1. Tell the account about anything it has never heard of.
      const pending = unsyncedResults(state.studyProgress.history, account).slice(0, 25);
      for (const entry of pending) {
        const updated = await syncProgress({
          id: entry.id,
          topic: entry.topic,
          percent: entry.percent,
          score: entry.score,
          total: entry.total,
          xp: entry.xp,
          date: entry.date,
        });
        if (updated) account = updated;
      }
      // 2. Read the account back into this device.
      const merged = mergeServerProgress(state.studyProgress, account);
      if (merged.changed) {
        state.studyProgress = writeStudyProgress(merged.state);
        renderProgress();
        if (!quiet) {
          ui.showToast(
            `Brought in ${merged.added.length} result${merged.added.length === 1 ? "" : "s"} from your account.`,
            "success",
            5000,
          );
        }
      }
      // 3. Adopt the account's own counters, which see every device.
      if (account) state.account = account;
      renderAccount();
      updateStatus();
      return true;
    } catch {
      // Sync is best-effort by design: with no network the app keeps working from
      // this device, and the next session tries again.
      return false;
    } finally {
      reconciling = null;
    }
  })();
  return reconciling;
}

async function refreshLeaderboard() {
  try {
    const board = state.authAvailable ? await getLeaderboard() : [];
    state.serverLeaderboard = board;
  } catch {
    state.serverLeaderboard = [];
  }
  renderAccount();
}

async function refreshAuth() {
  try {
    const session = await getSession();
    state.authAvailable = session.accountsAvailable !== false;
    state.account = session.user || null;
  } catch {
    state.authAvailable = false;
    state.account = null;
  }
  updateStatus();
  renderAccount();
  void reconcileProgress();
  void refreshLeaderboard();
}

/** Reflect a successful entry-screen login without reloading the application. */
export async function setAccountSession(user = null, { guest = false } = {}) {
  state.account = user || null;
  document.dispatchEvent(new Event("vignan:account-changed"));
  if (user) {
    startSocialPolling();
    syncSocial().catch(() => {});
  } else {
    stopSocialPolling();
    resetSocial();
  }
  updateSocialBadges();
  state.authAvailable = Boolean(user) || Boolean(state.serverHealth.ok && state.serverHealth.accounts);
  state.serverLeaderboard = [];
  if (user) {
    clearReferral();
    state.referral = "";
  }
  updateStatus();
  renderAccount();
  renderProgress();
  // Signing in is exactly the moment a student expects their other device's work
  // to appear, so the read happens here rather than waiting for a reload.
  if (user) void reconcileProgress({ quiet: false });
  if (state.authAvailable) void refreshLeaderboard();
}

/** Friends, chat and games share the account session and boot lazily. */
function initSocialScreens() {
  initFriendsUI();
  initSocialChatUI();
  initSocialPlayUI();
  if (state.account) {
    startSocialPolling();
    syncSocial().catch(() => {});
  }
  window.addEventListener("vignan:view", (event) => {
    const view = event.detail?.view;
    if (view && VIEW_META[view]) setView(view);
  });
  window.addEventListener("vignan:friends-tab", (event) => {
    focusFriendsTab(event.detail?.tab || "friends");
    setView("friends");
  });
  window.addEventListener("vignan:social-refresh", () => {
    if (state.account) syncSocial().catch(() => {});
  });
  $("#social-bell")?.addEventListener("click", () => {
    if (!state.account) {
      window.dispatchEvent(new CustomEvent("vignan:auth-required", { detail: { mode: "login" } }));
      return;
    }
    focusFriendsTab("alerts");
    setView("friends");
    syncSocial().catch(() => {});
  });
}

function openAccountModal(mode = "login") {
  openAuthModal({
    account: state.account,
    mode,
    referral: state.referral,
    onAuthenticated: async (user) => {
      state.account = user || null;
  document.dispatchEvent(new Event("vignan:account-changed"));
      state.authAvailable = true;
      if (user) {
        clearReferral();
        state.referral = "";
      }
      try {
        state.serverLeaderboard = await getLeaderboard();
      } catch {
        state.serverLeaderboard = [];
      }
      updateStatus();
      renderAccount();
      renderProgress();
    },
    onLogout: async () => {
      await setAccountSession(null, { guest: true });
    },
    onViewProgress: () => setView("progress"),
  });
}

async function signOut() {
  try {
    await logout();
    await setAccountSession(null, { guest: true });
    ui.showToast("You have been logged out.", "info");
    window.dispatchEvent(new CustomEvent("vignan:auth-required", { detail: { mode: "login" } }));
  } catch {
    ui.showToast("Could not log out while the account server is offline. Please reconnect and try again.", "warning", 7000);
  }
}

function copyInvite(link) {
  if (!link) return;
  navigator.clipboard
    ?.writeText(link)
    .then(() => ui.showToast("Invite link copied. Send it to your friends!", "success"))
    .catch(() => ui.showToast("Could not copy automatically. Select the invite link and copy it.", "warning"));
}

function renderAccount() {
  const body = $("#account-body");
  const board = $("#server-leaderboard-list");
  if (!body || !board) return;
  body.replaceChildren();
  board.replaceChildren();
  const account = state.account;

  if (account) {
    const hero = ui.element("div", "account-hero");
    hero.appendChild(ui.element("div", "account-avatar", String(account.username || "V").charAt(0).toUpperCase()));
    const copy = ui.element("div", "account-hero-copy");
    copy.appendChild(ui.element("strong", "", `You're in, @${account.username}!`));
    copy.appendChild(
      ui.element(
        "p",
        "",
        `${account.ageBand || "Private"} age band · ${account.referrals || 0} friends joined · best score ${account.best || 0}%`,
      ),
    );
    hero.appendChild(copy);
    body.appendChild(hero);

    const stats = ui.element("div", "account-stats");
    for (const [label, value] of [
      ["XP", account.xp || 0],
      ["Streak", `${account.streak || 0} 🔥`],
      ["Best", `${account.best || 0}%`],
      ["Friends", account.referrals || 0],
    ]) {
      const cell = ui.element("div", "account-stat");
      cell.appendChild(ui.element("strong", "", String(value)));
      cell.appendChild(ui.element("span", "", label));
      stats.appendChild(cell);
    }
    body.appendChild(stats);

    const link = inviteLink(account.refCode);
    const invite = ui.element("div", "invite-row");
    const input = ui.element("input");
    input.readOnly = true;
    input.value = link;
    input.setAttribute("aria-label", "Your invite link");
    const copyButton = ui.element("button", "button primary small", "Copy invite link");
    copyButton.type = "button";
    copyButton.addEventListener("click", () => copyInvite(link));
    invite.append(input, copyButton);
    body.appendChild(invite);
    body.appendChild(
      ui.element(
        "p",
        "hint",
        `Squad code ${account.refCode || "VIGNAN-YOU"}. Put this link in your edit video caption and bring your friends to Vignan Vidyanikethan AI.`,
      ),
    );

    const actions = ui.element("div", "account-actions");
    const manage = ui.element("button", "button ghost small", "My account");
    manage.type = "button";
    manage.addEventListener("click", () => openAccountModal());
    const keys = ui.element("button", "button ghost small", "My AI keys");
    keys.type = "button";
    keys.addEventListener("click", () => openSettingsPanel("student-key-card"));
    const leave = ui.element("button", "button ghost small danger", "Log out");
    leave.type = "button";
    leave.addEventListener("click", signOut);
    const inviteAgain = ui.element("button", "button ghost small", "Invite more friends");
    inviteAgain.type = "button";
    inviteAgain.addEventListener("click", () => copyInvite(link));
    actions.append(manage, keys, inviteAgain, leave);
    body.appendChild(actions);
  } else {
    const hero = ui.element("div", "account-hero");
    hero.appendChild(ui.element("div", "account-avatar", "V"));
    const copy = ui.element("div", "account-hero-copy");
    copy.appendChild(ui.element("strong", "", "Study solo or with your squad"));
    copy.appendChild(
      ui.element(
        "p",
        "",
        "Log in or create a free student account to sync streaks, join the live leaderboard and get a personal invite code.",
      ),
    );
    hero.appendChild(copy);
    body.appendChild(hero);

    const actions = ui.element("div", "account-actions");
    const login = ui.element("button", "button primary small", "Log in");
    login.type = "button";
    login.addEventListener("click", () => window.dispatchEvent(new CustomEvent("vignan:auth-required", { detail: { mode: "login" } })));
    const join = ui.element("button", "button ghost small", "Create an account");
    join.type = "button";
    join.addEventListener("click", () => window.dispatchEvent(new CustomEvent("vignan:auth-required", { detail: { mode: "register" } })));
    const keys = ui.element("button", "button ghost small", "Add my AI key");
    keys.type = "button";
    keys.addEventListener("click", () => openSettingsPanel("student-key-card"));
    actions.append(login, join, keys);
    body.appendChild(actions);
    body.appendChild(
      ui.element(
        "p",
        "hint",
        state.authAvailable
          ? "Username and password live on the local Vignan server. Only an age band is stored; gender stays private."
          : "Accounts need the local Vignan Vidyanikethan AI server. Offline books, quizzes and progress still work as a guest.",
      ),
    );
    if (state.referral) {
      body.appendChild(
        ui.element("p", "hint", `You were invited with code ${state.referral}. Register to credit your friend.`),
      );
    }
  }

  if (!state.authAvailable) {
    board.appendChild(
      ui.element("p", "hint", "Start the local server to see the live class leaderboard. Your local scores are below."),
    );
  } else if (!state.serverLeaderboard.length) {
    board.appendChild(ui.element("p", "hint", "No live scores yet. Log in and finish a quiz to claim the top spot."));
  } else {
    for (const entry of state.serverLeaderboard) {
      const row = ui.element("div", "server-leaderboard-row");
      const rank = Number(entry.rank) || 0;
      const rankClass = rank === 1 ? "gold" : rank === 2 ? "silver" : rank === 3 ? "bronze" : "";
      row.appendChild(ui.element("div", `rank ${rankClass}`.trim(), String(rank)));
      const who = ui.element("div", "who");
      who.appendChild(ui.element("strong", "", `@${entry.username || "student"}`));
      who.appendChild(
        ui.element(
          "span",
          "",
          `${entry.quizzes || 0} quizzes · ${entry.xp || 0} XP · ${entry.streak || 0} 🔥 · ${entry.referrals || 0} friends`,
        ),
      );
      row.appendChild(who);
      row.appendChild(ui.element("div", "score", `${entry.best || 0}%`));
      board.appendChild(row);
    }
  }
}

/* ------------------------------------------------------------------- chat */

function addMessage(message, { persist = true } = {}) {
  // Locally generated actions can finish within one millisecond. Preserve the
  // user/assistant order when IndexedDB restores messages after a reload.
  const previousTime = Date.parse(state.messages.at(-1)?.createdAt || "") || 0;
  const createdAt = new Date(Math.max(Date.now(), previousTime + 1)).toISOString();
  const full = {
    id: uid("msg"),
    role: message.role === "user" ? "user" : "assistant",
    content: String(message.content || ""),
    createdAt,
    sources: message.sources || [],
    webSources: message.webSources || [],
    meta: message.meta || "",
    confidence: message.confidence || 0,
    verification: message.verification || null,
    flashcards: message.flashcards || [],
    studySheet: message.studySheet && !message.studySheet.empty ? message.studySheet : null,
    suggest: message.suggest || null,
    citationAudit: message.citationAudit || null,
    query: String(message.query || ""),
  };
  state.messages.push(full);
  if (persist) db.addMessage(full).catch(() => {});
  renderChat();
  return full;
}

function addWelcomeMessage() {
  const starter = state.books.some((book) => isStarterBookId(book.id));
  addMessage({
    role: "assistant",
    content: starter
      ? "**Welcome.** Starter pages written for this project are already in your library, so you can ask a question and get a cited answer straight away. Add your own books whenever you like; they are searched first."
      : "**Welcome.** Ask a question or add study material you have permission to use in Library. Connected AI can explain topics; textbook answers include page references, and web lookups use the sources available on this server.",
    meta: "Offline ready",
  });
}

async function prepareQuizFromText(topic = "", bookId = "", sources = []) {
  if (state.quizSubmitting) { ui.showToast("Please wait while your quiz is graded.", "info"); return; }
  if (state.quiz && !state.result) {
    const confirmed = await ui.confirmDialog({
      title: "Start a different quiz?",
      message: "Your current unfinished quiz will be discarded.",
      confirmLabel: "Start a new quiz",
    });
    if (!confirmed) return;
  }
  newQuizHandler();
  renderBookScopes();
  $("#quiz-topic").value = topic;
  const select = $("#quiz-book-scope");
  select.value = [...select.options].some((option) => option.value === bookId) ? bookId : "all";
  if (sources.length) state.quizContext = { topic, bookScope: select.value, sources };
  setView("quiz");
  $("#quiz-topic").focus({ preventScroll: true });
}

function renderSuggestions() {
  const container = $("#chat-suggestions");
  const lastAnswer = [...state.messages].reverse().find((message) => message.role === "assistant");
  const asked = state.messages.some((message) => message.role === "user");
  const suggestions = asked && lastAnswer?.sources?.length
    ? followUpsFor({
        query: [...state.messages].reverse().find((message) => message.role === "user")?.content || "",
        hits: lastAnswer.sources,
        hasSheet: Boolean(lastAnswer.studySheet),
        depth: state.settings.answerDepth,
      })
    : SUGGESTIONS;
  container.classList.toggle("hidden", asked && !suggestions.length);
  container.replaceChildren();
  const heading = ui.element("span", "suggestion-label", asked ? "Next" : "Try");
  container.appendChild(heading);
  for (const suggestion of suggestions) {
    const button = ui.element("button", "suggestion-chip", suggestion.label);
    button.type = "button";
    button.addEventListener("click", () => {
      if (suggestion.view === "quiz") {
        void prepareQuizFromText(suggestion.prompt);
        return;
      }
      if (suggestion.action === "quiz") {
        const sources = lastAnswer?.sources || [];
        const question = [...state.messages].reverse().find((message) => message.role === "user")?.content || "";
        const ids = [...new Set(sources.map((source) => source.bookId).filter(Boolean))];
        void prepareQuizFromText(question, ids.length === 1 ? ids[0] : "", sources);
        return;
      }
      if (suggestion.depth) void setAnswerDepth(suggestion.depth);
      $("#ask-input").value = suggestion.prompt;
      queueComposerFit();
      setMode(suggestion.mode);
      $("#ask-form").requestSubmit();
    });
    container.appendChild(button);
  }
}

/**
 * "Pick up where you left off", and how today is going.
 *
 * Both are read from what this device already stores, so they are honest with the
 * Wi-Fi off. The row hides itself when there is nothing to resume: an empty
 * "recent" strip is worse than no strip, and a first-time student should see the
 * five starting sentences and nothing else competing with them.
 */
function renderAskRecent() {
  const wrap = $("#ask-continue");
  const row = $("#ask-continue-row");
  const head = $("#ask-continue-head");
  const today = $("#ask-today");
  if (!wrap || !row || !today) return;

  const draft = $("#ask-input")?.value || "";
  const recent = recentQuestions(state.messages, { skip: draft });

  row.replaceChildren();
  if (!recent.length) {
    wrap.hidden = true;
  } else {
    wrap.hidden = false;
    if (head) head.textContent = "Pick up where you left off";
    for (const item of recent) {
      const chip = ui.element("button", "ask-continue-chip");
      chip.type = "button";
      chip.appendChild(ui.element("span", "ask-continue-text", item.text));
      const when = whenText(item.at);
      if (when) chip.appendChild(ui.element("span", "ask-continue-when", when));
      chip.setAttribute("aria-label", `Ask again: ${item.text}${when ? ` (${when})` : ""}`);
      chip.addEventListener("click", () => {
        const input = $("#ask-input");
        if (!input) return;
        input.value = item.text;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        queueComposerFit();
        $("#ask-form")?.requestSubmit();
      });
      row.appendChild(chip);
    }
  }

  const summary = todaySummary({ messages: state.messages, streak: currentStreak(state.studyProgress || {}) });
  today.textContent = summary.text;
  today.hidden = summary.empty;
}

/**
 * Starting sentences above the composer.
 *
 * They disappear the moment there is a conversation, because at that point the
 * student already knows what they came for. With an empty library the notes say
 * where the pages will come from instead of pretending everything is ready.
 */
function renderGoalCards() {
  const host = $("#goal-stack");
  if (!host) return;
  renderAskRecent();
  const hasBooks = state.indexes.length > 0;
  const cards = goalCards({ hasBooks, starterReady: true });
  host.replaceChildren();
  cards.forEach((card, index) => {
    const button = ui.element("button", `goal-card${card.empty ? " goal-card-empty" : ""}`);
    button.type = "button";
    button.dataset.goal = card.id;
    button.dataset.num = cardIndex(index, cards.length);
    button.setAttribute("aria-label", `${card.title}. ${card.note}`);

    const head = ui.element("span", "goal-top");
    head.appendChild(ui.element("span", "goal-index", cardIndex(index, cards.length)));
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("class", "goal-icon");
    icon.setAttribute("aria-hidden", "true");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", `#${card.icon}`);
    icon.appendChild(use);
    head.appendChild(icon);

    const copy = ui.element("span", "goal-copy");
    copy.appendChild(ui.element("strong", "", card.title));
    copy.appendChild(ui.element("small", "", card.note));

    button.append(head, copy, ui.element("span", "goal-arrow", "↗"));
    button.addEventListener("click", () => openGoal(card, button));
    host.appendChild(button);
  });
}

/**
 * A block either opens an existing tool or asks its question immediately.
 *
 * The question is complete before it is tapped — that is why each one ends by
 * asking for a page — so nothing is left half-written in the composer. The brief
 * colour change is the only confirmation the student gets that the tap landed,
 * so it must not depend on the answer arriving.
 */
function openGoal(card, element) {
  if (element && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    element.classList.add("goal-card-launching");
    setTimeout(() => element.classList.remove("goal-card-launching"), 620);
  }
  if (card.action === "quiz") {
    setView("quiz");
    $("#quiz-topic")?.focus({ preventScroll: true });
    return;
  }
  if (card.action === "viva") {
    examPreferences().mode = "viva";
    setView("exam");
    return;
  }
  if (!card.prompt) return;
  setMode(card.mode || "answer");
  const input = $("#ask-input");
  input.value = card.prompt;
  queueComposerFit();
  setView("ask");
  $("#ask-form")?.requestSubmit();
}

/**
 * A shared link can carry the question: `?ask=…`. It only fills the composer, it
 * never sends, so nothing is asked to a model without the student tapping send.
 */
function applyLinkedQuestion(search = location.search) {
  const input = $("#ask-input");
  const question = askFromUrl(search);
  if (!input || !question) return "";
  input.value = question;
  queueComposerFit();
  setView("ask");
  input.focus({ preventScroll: true });
  ui.showToast("Your question is ready. Edit it or send it.", "info", 3600);
  return question;
}

function renderChat() {
  const log = $("#chat-log");
  renderChatStarters();
  syncSourcesToggle();
  $("#view-ask")?.classList.toggle("has-conversation", state.messages.some((message) => message.role === "user"));
  log.replaceChildren();
  let lastQuestion = "";
  for (const message of state.messages) {
    const wrapper = ui.element("div", `message ${message.role}`);
    wrapper.dataset.role = message.role;
    const avatar = ui.element("div", "message-avatar", message.role === "user" ? "S" : "V");
    const body = ui.element("div", "message-body");
    if (message.role === "user") {
      body.textContent = message.content;
      lastQuestion = message.content;
    } else {
      ui.renderRichText(body, message.content, {
        sources: message.sources,
        webSources: message.webSources,
        onSource: (number, source) => openSource(source),
        onWebSource: (number, source) => openWebSource(source),
      });
      const meta = ui.element("div", "message-meta");
      if (message.meta) meta.appendChild(ui.element("span", "", message.meta));
      if (message.confidence) meta.appendChild(ui.element("span", "", `${Math.round(message.confidence * 100)}% text match`));
      const cited = citationSummary(message.citationAudit);
      if (cited) meta.appendChild(ui.element("span", "", cited));
      if (message.verification?.enabled && message.verification.supported) {
        meta.appendChild(ui.element("span", "", "✓ Second AI check"));
      }
      if (meta.childNodes.length) body.appendChild(meta);
      if (message.suggest?.bookId) {
        // A refusal that names a page should also be able to open it. One tap
        // beats the student hunting through Library for the book mentioned.
        const nearest = message.suggest;
        const openNearest = ui.element(
          "button",
          "message-suggest",
          `Open the closest page · ${truncate(nearest.title || "your book", 32)} p. ${nearest.page ?? 1}`,
        );
        openNearest.type = "button";
        openNearest.setAttribute("aria-label", "Open the closest page found for this question");
        openNearest.addEventListener("click", () => openSource(nearest));
        body.appendChild(openNearest);
      }
      if (lastQuestion) {
        const actions = ui.element("div", "message-actions");
        const copy = ui.element("button", "message-action", "Copy answer");
        copy.type = "button";
        copy.addEventListener("click", () => copyText(formatAnswerForCopy(message), "Answer and citations copied."));
        actions.appendChild(copy);
        // A cited answer is worth more to the classmate who has the book open
        // than to the student reading it alone. The card is the answer, the
        // citation and a link that reopens the question.
        const handOn = ui.element("button", "message-action", "Hand this on");
        handOn.type = "button";
        handOn.setAttribute("aria-label", "Copy this answer, its citation and a link to the question as a study card");
        handOn.addEventListener("click", () => handOnAnswer(message, lastQuestion));
        actions.appendChild(handOn);
        if (voiceEnv().speak) {
          const speak = ui.element("button", "message-action", "Read aloud");
          speak.type = "button";
          speak.setAttribute("aria-label", "Read this answer aloud");
          speak.addEventListener("click", () => sayText(message.content, { label: "Reading the answer aloud." }));
          actions.appendChild(speak);
        }
        // A study sheet is a revision handout: let it leave the app as a file so
        // it can be printed or pasted into a notebook.
        if (message.studySheet && !message.studySheet.empty) {
          const save = ui.element("button", "message-action", "Save sheet");
          save.type = "button";
          save.setAttribute("aria-label", "Save this study sheet as a Markdown file");
          save.addEventListener("click", () => {
            const name = (message.studySheet.topic || "study-sheet").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "study-sheet";
            downloadBlob(new Blob([studySheetMarkdown(message.studySheet)], { type: "text/markdown;charset=utf-8" }), `${name}.md`);
            ui.showToast("Study sheet saved.", "success");
          });
          actions.appendChild(save);
        }
        if (message.sources?.length) {
          const question = lastQuestion;
          const ids = [...new Set(message.sources.map((source) => source.bookId).filter(Boolean))];
          const quiz = ui.element("button", "message-action", "Quiz me on this");
          quiz.type = "button";
          quiz.addEventListener("click", () => prepareQuizFromText(question, ids.length === 1 ? ids[0] : "", message.sources));
          actions.appendChild(quiz);
        }
        body.appendChild(actions);
      }
    }
    wrapper.append(avatar, body);
    log.appendChild(wrapper);
  }
  renderSuggestions();
  renderGoalCards();
  // Put the newest answer where the student is already looking. `mode` says
  // what "latest" means: while the typing hint is up the interesting line is
  // the bottom of the conversation, and once an answer lands the interesting
  // thing is the first line of that answer.
  pinChat({ mode: $("#typing")?.classList.contains("hidden") ? "answer" : "latest" });
}

function showTyping(visible) {
  $("#typing").classList.toggle("hidden", !visible);
  const label = $("#typing-label");
  if (label) label.textContent = state.settings.pro ? PRO_TYPING : "Contacting AI — you can stop this request.";
  $("#ask-send").disabled = visible;
  $("#ask-stop").hidden = !visible;
  // A new question is a deliberate act, so following resumes: the student is
  // shown the last line of the conversation while the answer is written.
  if (visible) {
    chatPinned = true;
    pinChat({ mode: "latest", force: true });
  } else {
    // The answer has been written. Pin it: its first line goes to the top of
    // the reading area, so the student reads the answer, not its conclusion.
    pinChat({ mode: "answer" });
  }
}

/* ------------------------------------------------------------------ */
/* Keeping the answer on screen                                        */
/* ------------------------------------------------------------------ */

/**
 * Is the reader following the conversation?
 *
 * True until they scroll up to re-read something. After that the app stops
 * moving the page under them — being yanked to the bottom while reading is as
 * bad as having to hunt for the answer — and offers the jump control instead.
 */
let chatPinned = true;
let pinFrame = 0;

/** The newest answer, which is what the reading area is pinned to. */
function newestAnswer() {
  const log = $("#chat-log");
  if (!log) return null;
  const answers = log.querySelectorAll('.message[data-role="assistant"]');
  return answers.length ? answers[answers.length - 1] : log.lastElementChild;
}

/**
 * Scroll the conversation so the newest answer starts at the top of the reading
 * area, and keep it there while the browser settles the layout.
 *
 * The repeat pass matters: the first call runs before the answer's paragraphs,
 * code blocks and source chips have been measured, so on a long answer it lands
 * short by a few hundred pixels — which is exactly the "scroll down to see the
 * answer" the student complained about. Two frames later the height is final,
 * and a ResizeObserver catches anything later than that (a font arriving, an
 * image, the typing hint collapsing).
 */
function pinChat({ mode = "answer", force = false } = {}) {
  const log = $("#chat-log");
  if (!log) return;
  const settle = () => {
    const answer = newestAnswer();
    const box = readChatBox(log, answer);
    if (!box) return;                      // no layout yet: never guess
    if (mode === "answer" && !force && !chatPinned) {
      syncChatJump();
      return;
    }
    log.scrollTop =
      mode === "latest"
        ? scrollForLatest(box)
        : scrollForAnswer(box);
    syncChatJump();
  };
  settle();
  cancelAnimationFrame(pinFrame);
  pinFrame = requestAnimationFrame(() => {
    settle();
    pinFrame = requestAnimationFrame(settle);
  });
}

/** Show the "latest answer" control only when the answer has drifted away. */
function syncChatJump() {
  const jump = $("#chat-jump");
  const log = $("#chat-log");
  if (!jump || !log) return;
  const box = readChatBox(log, newestAnswer());
  const stray = box ? answerOutOfView(box) : false;
  jump.hidden = !stray;
  log.classList.toggle("is-scrolled-back", stray);
}

/** Wire the scroll region: follow, or stop following, and keep the pill honest. */
function initChatScroll() {
  const log = $("#chat-log");
  if (!log) return;
  // Throttled to a frame: reading a bounding box on every scroll event is how a
  // conversation starts to feel sticky on a cheap phone.
  let scrollFrame = 0;
  log.addEventListener("scroll", () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      const box = readChatBox(log, newestAnswer());
      chatPinned = box ? isFollowing(box) : true;
      syncChatJump();
    });
  }, { passive: true });
  $("#chat-jump")?.addEventListener("click", () => {
    chatPinned = true;
    pinChat({ mode: "answer", force: true });
    $("#ask-input")?.focus({ preventScroll: true });
  });
  // Late layout — a font, an image, the typing hint going away — is re-pinned
  // rather than left to move the answer out of view.
  if (typeof ResizeObserver === "function") {
    let guard = false;
    const observer = new ResizeObserver(() => {
      if (guard || !chatPinned) { syncChatJump(); return; }
      guard = true;
      pinChat({ mode: "answer" });
      setTimeout(() => { guard = false; }, 120);
    });
    observer.observe(log);
    const stream = log.parentElement;
    if (stream) observer.observe(stream);
  }
  syncChatJump();
}

function chatActionText(key, language = state.settings.language, values = {}) {
  const copies = {
    missingContext: {
      en: "I need a recent cited library answer for “that”. Ask about a chapter first, or name the topic in your request. Web snippets must be imported into Library before I can make study materials from them.",
      te: "‘దాని’ కోసం ఇటీవల పుస్తక మూలాలతో వచ్చిన సమాధానం కావాలి. ముందుగా అధ్యాయం గురించి అడగండి లేదా అంశం పేరు చెప్పండి. వెబ్ సమాచారాన్ని ముందుగా Library లో చేర్చండి.",
      hi: "‘उस’ के लिए हाल का स्रोत सहित लाइब्रेरी उत्तर चाहिए। पहले अध्याय के बारे में पूछें या विषय का नाम बताएँ। वेब सामग्री पहले Library में जोड़ें।",
    },
    cancelled: { en: "Cancelled. Your unfinished quiz is still here.", te: "రద్దు చేశాను. మీ అసంపూర్తి క్విజ్ అలాగే ఉంది.", hi: "रद्द किया। आपकी अधूरी क्विज़ सुरक्षित है।" },
    quiz: { en: "I started a quiz with {count} cited questions. Open Quiz to begin.", te: "{count} మూలాలతో కూడిన ప్రశ్నల క్విజ్ మొదలైంది. Quiz తెరిచి ప్రారంభించండి.", hi: "{count} स्रोत सहित प्रश्नों की क्विज़ शुरू है। Quiz खोलकर शुरू करें।" },
    cards: { en: "I made {count} cited flashcards and opened your deck.", te: "{count} మూలాలతో ఫ్లాష్ కార్డులు తయారు చేసి డెక్ తెరిచాను.", hi: "{count} स्रोत सहित फ़्लैशकार्ड बनाकर डेक खोल दिया है।" },
    paper: { en: "I assembled {count} practice questions from the selected local documents. The preview shows source pages; questions can be reused and the paper does not predict the exam. No answer key was inferred.", te: "ఎంచుకున్న ఫైళ్ల నుండి {count} సాధన ప్రశ్నలు తయారు చేశాను. మూల పేజీలు ప్రివ్యూలో ఉన్నాయి. ప్రశ్నలు తిరిగి వాడవచ్చు; ఇది పరీక్ష అంచనా కాదు. సమాధానాలు ఊహించలేదు.", hi: "चुनी हुई फ़ाइलों से {count} अभ्यास प्रश्न बनाए हैं। स्रोत पृष्ठ प्रीव्यू में हैं। प्रश्न दोबारा उपयोग हो सकते हैं; यह परीक्षा की भविष्यवाणी नहीं है। उत्तरमाला का अनुमान नहीं लगाया।" },
  };
  let value = copies[key]?.[language] || copies[key]?.en || "";
  for (const [name, replacement] of Object.entries(values)) value = value.replaceAll(`{${name}}`, String(replacement));
  return value;
}

async function executeChatAction(intent, history) {
  if(intent.action==='find-book'){
    $('#library-search-query').value=intent.topic;$('#library-search-kind').value='books';
    await handleLibrarySearch();
    return {text:'Opened book search in your library. Choose a matching result and confirm Import to save the actual book; nothing is downloaded automatically. Public-domain catalogue coverage is limited, so modern textbooks may need an official URL.',view:'library',sources:[]};
  }
  if (intent.action === "web-search") {
    await setWebChoice(intent.enabled);
    return { text: intent.enabled
      ? state.settings.offlineMode
        ? "Web search is enabled in your preferences, but Offline mode is on. Turn off Offline mode in Settings before searching online."
        : "Web search is now on. Ask your question; if your saved pages have no match, I will search online and label the sources."
      : "Web search is now off. I will use your saved pages.", sources: [] };
  }
  if(intent.action==='install'){openInstallSheet();return {text:'Opened installation options. Install only after reviewing the browser prompt.',sources:[]};}
  if (intent.action === "navigate") {
    if(intent.tab)document.querySelector(`[data-studio-tab="${intent.tab}"]`)?.click();
    return { text: `Opened ${intent.tab||intent.view}.`, view: intent.view, sources: [] };
  }
  const context = intent.contextual ? lastCitedStudyContext(history) : null;
  if (intent.contextual && !context) return { text: chatActionText("missingContext"), sources: [] };
  const topic = intent.contextual ? (intent.topic || context.topic) : intent.topic;
  const ids = intent.contextual
    ? [...new Set(context.sources.map((source) => source.bookId).filter(Boolean))]
    : scopeIds("#ask-book-scope");

  if (intent.action === "quiz") {
    if (state.quizSubmitting) return { text: "Please wait while your current quiz is graded.", sources: [] };
    const guard = { quiz: state.quiz, result: state.result };
    if (state.quiz && !state.result) {
      const confirmed = await ui.confirmDialog({
        title: "Start a different quiz?", message: "Your current unfinished quiz will be discarded only if the new quiz is ready.", confirmLabel: "Start a new quiz",
      });
      if (!confirmed) return { text: chatActionText("cancelled"), sources: [] };
      if (state.quiz !== guard.quiz || state.result !== guard.result || state.quizSubmitting) return { text: "Your quiz changed while the confirmation was open. Please try again.", sources: [] };
    }
    const prior = { context: state.quizContext, topic: $("#quiz-topic").value, scope: $("#quiz-book-scope").value };
    renderBookScopes();
    $("#quiz-topic").value = topic || "";
    const select = $("#quiz-book-scope");
    select.value = ids.length === 1 && [...select.options].some((option) => option.value === ids[0]) ? ids[0] : "all";
    $("#quiz-count").value = String(intent.count || 5);
    $("#quiz-type").value = intent.type || "mcq";
    $("#quiz-difficulty").value = intent.difficulty || "medium";
    $("#quiz-timed").value = "no";
    state.quizContext = context ? { topic: topic || "", bookScope: select.value, sources: context.sources } : null;
    const result = await generateQuizHandler({ guard });
    if (!result?.ok) {
      state.quizContext = prior.context;
      $("#quiz-topic").value = prior.topic;
      select.value = prior.scope;
      return { text: result?.message || "I could not make that quiz.", sources: [] };
    }
    return { text: chatActionText("quiz", undefined, { count: result.quiz.questions.length }), sources: sourcesFromHits(result.hits), view: "quiz", focus: "#quiz-question" };
  }

  if (intent.action === "flashcards") {
    $("#flash-topic").value = topic || "";
    const select = $("#flash-book-scope");
    select.value = ids.length === 1 && [...select.options].some((option) => option.value === ids[0]) ? ids[0] : "all";
    const result = await generateFlashcardsHandler({ topic: topic || "", bookIds: ids, count: intent.count || 10, ...(context ? { sources: context.sources } : {}) });
    if (!result?.ok) return { text: result?.message || "I could not make those flashcards.", sources: [] };
    const notSaved = result.saved ? "" : " The deck is only available in this tab because saving failed.";
    return { text: chatActionText("cards", undefined, { count: result.cards.length }) + notSaved, sources: sourcesFromHits(result.hits), view: "flashcards", focus: "#flashcard-area .flashcard" };
  }

  if (intent.action === "paper") {
    const chosen = context ? ids : [...state.paperSelection].filter(([, checked]) => checked).map(([id]) => id);
    const result = generateModelPaper({ bookIds: chosen, topic: context ? intent.topic : topic, count: intent.count || 10 });
    if (!result.ok) return { text: result.message, sources: [] };
    if (context) {
      for (const book of state.books) state.paperSelection.set(book.id, chosen.includes(book.id));
      renderPaperSources();
    }
    $("#paper-builder").open = true;
    return { text: chatActionText("paper", undefined, { count: result.paper.questions.length }), sources: [], view: "library", focus: "#paper-preview-title" };
  }
  return { text: "I could not complete that action.", sources: [] };
}

/** Swap the assistant's name for the Pro Mode voice without touching the answer. */
function proPersonaMeta(meta = "") {
  const base = String(meta || "").replace(/^Bolt\s*·\s*/, "").replace(/^V\.I\.G\.N\.A\.N\..*?·\s*/, "");
  return base ? `${PRO_NAME} · pro · ${base}` : PRO_META;
}

/** Live numbers for Pro Mode readouts: real state, never invented. */
function proStatus() {
  const books = Array.isArray(state.books) ? state.books : [];
  const decks = normalizeDeckCollection(state.studyDecks).decks;
  const today = localDay();
  const pageTotal = books.reduce((sum, book) => sum + (Array.isArray(book?.pages) ? book.pages.length : Number(book?.pageCount) || 0), 0);
  const route = state.settings.routing.answer;
  const offline = route === "offline" || navigator.onLine === false;
  return {
    books: books.length,
    pages: pageTotal,
    decks: decks.length,
    dueCards: decks.reduce((sum, deck) => sum + dueCards(deck.cards, deck.progress, today).length, 0),
    streaks: currentStreak(state.studyProgress),
    quizzes: state.studyProgress.totalQuizzes || 0,
    accuracy: accuracy(state.studyProgress),
    model: route === "offline" ? "local engine" : aiProfile(route).nickname,
    offline,
  };
}

async function engageProMode({ announce = true } = {}) {
  state.serverHealth = await serverHealth({ timeout: 4000 });
  state.settings = proCloudRouting(state.settings, state.serverHealth);
  const status = proStatus();
  state.settings.pro = true;
  await saveSettings();
  setProChrome(true);
  await playProActivation({
    title: "WELCOME, NEZAAD",
    duration: 2400,
    lines: proBootLines({
      books: status.books, pages: status.pages, dueCards: status.dueCards,
      decks: status.decks, streaks: status.streaks, offline: status.offline, model: status.model,
    }),
  });
  updateStatus();
  if (!announce) return;
  const answer = {
    text: proBriefing(status, { date: new Date() }),
    sources: [], webSources: [], flashcards: [], grounded: false, confidence: 0,
    meta: PRO_META, verification: { enabled: false },
  };
  state.lastAnswer = answer;
  addMessage({ role: "assistant", content: answer.text, meta: answer.meta });
  renderSources(answer);
  ui.showToast("Pro Mode engaged.", "success");
}

async function disengageProMode() {
  state.settings = restoreProRouting(state.settings);
  state.settings.pro = false;
  await saveSettings();
  setProChrome(false);
  updateStatus();
  const answer = {
    text: `Pro Mode powered down. ${PRO_NAME} returns to plain Bolt — same cited engine, fewer lights.`,
    sources: [], webSources: [], flashcards: [], grounded: false, confidence: 0,
    meta: "Bolt · pro mode off", verification: { enabled: false },
  };
  state.lastAnswer = answer;
  addMessage({ role: "assistant", content: answer.text, meta: answer.meta });
  ui.showToast("Pro Mode off.", "info");
}

let askController = null;
async function handleAsk(event) {
  event.preventDefault();
  if (state.askBusy) return;
  const input = $("#ask-input");
  let query = input.value.trim();
  if (!query) return;
  const submittedLink = firstLink(query);
  if (submittedLink && hasLinkCredentials(submittedLink)) {
    ui.showToast("Please remove usernames, passwords or signed tokens and use a public link.", "warning", 6500);
    return;
  }
  const history = state.messages.slice(-12);
  addMessage({ role: "user", content: query });
  input.value = "";
  queueComposerFit();
  syncContextChip();
  state.askBusy = true;
  showTyping(true);
  const controller = new AbortController();
  askController = controller;

  try {
    await withNetworkDeadline(async signal => {
    if (!state.settings.offlineMode && navigator.onLine !== false
      && ["offline", "webllm"].includes(state.settings.routing.answer)) {
      // Retry a cold-start/failed boot health probe when the student actually asks.
      state.serverHealth = await serverHealth({timeout:8000});
      const hosted = connectHostedDefaults(state.settings, state.serverHealth);
      if (hosted !== state.settings) { state.settings = hosted; await saveSettings(); }
    }
    signal.throwIfAborted();
    const requestedLink = submittedLink;
    const previousAssistant = [...history].reverse().find((message) => message.role === "assistant" && !["Bolt · conversation", "Bolt · casual"].includes(message.meta));
    const recentLink = state.linkContext && previousAssistant?.webSources?.some((source) =>
      String(source.url || "").split("#")[0] === state.linkContext.resource.url.split("#")[0],
    );
    let answer = null;
    let hits = [];
    const language = state.settings.language;
    // The easter egg: any sentence in which the student says they are Nezaad
    // ("I am Nezaad", "this is Nezaad", "main Nezaad hoon") boots Pro Mode.
    if (matchesActivation(query)) {
      // Boot the easter egg, then answer whatever was asked alongside the
      // introduction: "I am Nezaad, explain photosynthesis" does both.
      const { question } = splitActivation(query);
      await engageProMode();
      if (!question) {
        showTyping(false);
        state.askBusy = false;
        return;
      }
      query = question;
    }
    if (matchesPowerDown(query) && state.settings.pro) {
      showTyping(false);
      state.askBusy = false;
      await disengageProMode();
      return;
    }
    if (matchesStatusQuery(query) && state.settings.pro) {
      showTyping(false);
      state.askBusy = false;
      const report = {
        text: proStatusReport(proStatus()), sources: [], webSources: [], flashcards: [],
        grounded: false, confidence: 0, meta: PRO_META, verification: { enabled: false },
      };
      state.lastAnswer = report;
      addMessage({ role: "assistant", content: report.text, meta: report.meta });
      renderSources(report);
      return;
    }
    // A pasted program is not a question about a chapter: it goes to the code
    // reader, which explains it line by line on this device.
    const pastedCode = !requestedLink && looksLikeCode(query) ? extractCode(query) : "";
    const safety = safetyReply(query, language);
    const intent = !safety && !asksAboutCreator(query) ? parseChatIntent(query) : null;
    const greeting = conversationReply(query, language);
    const casual = requestedLink ? "" : casualReply(query, language, consecutiveCasualTurns(history));
    const requestMode = requestedChatMode(query) || state.mode;
    // Hosted models get the ordinary conversation BEFORE local canned lessons,
    // casual replies or snippet search. Keep explicit app actions and public-link
    // security/import flows intact. Only grounded retrieval may supply citations.
    let modelFirst = null;
    let primaryAttempted = false;
    if (!safety && !asksAboutCreator(query) && !intent && !asksForStudySheet(query) && !requestedLink
      && !(recentLink && isFollowUp(query)) && !state.settings.offlineMode
      && navigator.onLine !== false && state.settings.routing.answer !== "offline") {
      signal.throwIfAborted();
      primaryAttempted = true;
      try {
        const retrieved = retrievePreferBooks(query, state.indexes, {topK:5, bookIds:scopeIds("#ask-book-scope")});
        const relevant = !greeting && !casual && retrieved.grounded ? retrieved.hits : [];
        let outside = [];
        if (state.settings.webEnabled && requestsWebSearch(query)) {
          $("#typing-label").textContent = "Searching available web sources…";
          const search = await searchWeb(searchTopic(query), state.settings, {natural:query,signal});
          outside = search.results || [];
          if (!outside.length) throw new Error("No live web sources available for this lookup.");
        }
        const model = outside.length
          ? await answerOutsideWithModel({query,results:outside,history,settings:state.settings,signal})
          : relevant.length
          ? await answerWithModel({query,hits:relevant,mode:requestMode,history,settings:state.settings,verify:false,signal})
          : await chatWithModel({query,history,settings:state.settings,signal});
        if (!model.offline && model.content) {
          hits = outside.length ? [] : relevant;
          modelFirst = {text:model.content,sources:sourcesFromHits(hits),webSources:outside,flashcards:[],
            grounded:hits.length > 0,confidence:hits.length ? retrieved.confidence : 0,
            meta:`${model.label || model.providerId} · ${model.model}${model.fallbackUsed ? " · fallback" : ""}${outside.length ? " · web sources (check linked evidence)" : relevant.length ? " · library context" : " · general conversation (not source-verified)"}`,
            verification:{enabled:false}};
        }
      } catch (error) {
        console.warn("Primary conversation model unavailable; using study fallback.", error?.name || "Error");
      }
    }

    if (safety) {
      state.linkContext = null;
      answer = { text: safety, sources: [], webSources: [], flashcards: [], grounded: false, confidence: 0, meta: "Bolt · support", verification: { enabled: false } };
    } else if (asksAboutCreator(query)) {
      state.linkContext = null;
      answer = {
        text: creatorAnswer(language), sources: [], webSources: [], flashcards: [],
        grounded: false, confidence: 0, meta: "About Vignan AI", verification: { enabled: false },
      };
    } else if (intent) {
      const action = await executeChatAction(intent, history);
      signal.throwIfAborted();
      answer = { text: action.text, sources: action.sources || [], webSources: [], flashcards: [], grounded: Boolean(action.sources?.length), confidence: 0, meta: "Bolt · study action", verification: { enabled: false } };
      state.lastAnswer = answer;
      addMessage({ role: "assistant", content: answer.text, sources: answer.sources, meta: answer.meta });
      renderSources(answer);
      if (action.view) {
        setView(action.view);
        if (action.focus) requestAnimationFrame(() => $(action.focus)?.focus({ preventScroll: false }));
      }
      return;
    } else if (modelFirst) {
      answer = modelFirst;
    } else if (!state.settings.offlineMode && (primaryAttempted
      || (!state.serverHealth.ai && state.settings.routing.answer === "offline"))) {
      // Do not conceal an unavailable cloud model behind unrelated canned notes.
      const friendly = greeting || "";
      answer = {text: `${friendly ? friendly + "\n\n" : ""}Online AI is unavailable right now. I couldn't get an answer from the configured API models. Please try again shortly. You can still use saved books and study tools in Offline mode.`,
        sources:[],webSources:[],flashcards:[],grounded:false,confidence:0,
        meta:"Online AI unavailable — no generated answer",verification:{enabled:false}};
    } else if (pastedCode) {
      const codeLanguageGuess = guessLanguage(pastedCode);
      const reading = explainCode(pastedCode, codeLanguageGuess);
      const named = CODE_LANGUAGES.find((entry) => entry.id === codeLanguageGuess);
      answer = {
        text: codeExplanationMarkdown(reading, { title: `Code, line by line · ${named ? named.label : "Python"}` }),
        sources: [], webSources: [], flashcards: [], grounded: false, confidence: 0,
        meta: "Bolt · code reader (offline rules)",
        verification: { enabled: false },
      };
    } else if (greeting || casual) {
      // In Pro Mode a greeting gets an in-character readout rather than a
      // generic hello; the wording still comes from the same local replies.
      const persona = state.settings.pro && greeting ? `${proGreeting(new Date())} Systems nominal.\n\n` : "";
      answer = {
        text: persona + (greeting || casual), sources: [], webSources: [], flashcards: [],
        grounded: false, confidence: 0, meta: greeting ? "Bolt · conversation" : "Bolt · casual", verification: { enabled: false },
      };
    } else if (requestedLink || (recentLink && isFollowUp(query))) {
      if (requestedLink) {
        $("#typing-label").textContent = "Reading the public page…";
        const resource = await readPublicLink(requestedLink, { signal });
        signal.throwIfAborted();
        const index = buildBookIndex({ id: uid("link"), title: resource.title, subject: "Public web source", sourceUrl: resource.url }, resource.pages);
        state.linkContext = { resource, index };
      }
      answer = composeLinkAnswer({ query, ...state.linkContext });
    } else {
      state.linkContext = null;
      // Carry the topic forward when the question leans on the last one, and
      // keep a short brief of the conversation for the model below.
      const resolved = resolveQuery(query, history);
      const effectiveQuery = resolved.query;

      // A programming request is answered by the lesson we wrote, before
      // retrieval. A student who types "teach me loops in python" should not be
      // handed a chapter on current electricity because the word "teach"
      // matched a passage — the lesson is the better answer, and it is honest
      // about being written for this project.
      const requestedLesson = requestedCodeLesson(effectiveQuery) || requestedCodeLesson(query);
      if (requestedLesson) {
        // Asking again about the lesson we are already on ("why?", "and then?")
        // gets that lesson's example read line by line, not the same page again.
        const repeating = resolved.usedContext && state.lastLesson === requestedLesson.id;
        if (repeating) {
          const reading = explainCode(requestedLesson.code, requestedLesson.language);
          answer = {
            text: `_Continuing the lesson "${requestedLesson.title}"._\n\n${codeExplanationMarkdown(reading, { title: "That lesson's example, line by line" })}`,
            sources: [], webSources: [], flashcards: [], grounded: false, confidence: 0,
            meta: "Bolt · code lesson · written for this project",
            verification: { enabled: false },
          };
        } else {
          answer = {
            text: lessonMarkdown(requestedLesson),
            sources: [], webSources: [], flashcards: [], grounded: false,
            confidence: 0, meta: "Bolt · code lesson · written for this project",
            verification: { enabled: false },
          };
        }
      }
      const bookIds = scopeIds("#ask-book-scope");
      const retrieval = retrievePreferBooks(effectiveQuery, state.indexes, { topK: 5, bookIds });
      hits = retrieval.hits;
      // Grounded hits go empty when retrieval refuses, which used to leave the
      // refusal with nothing to point at. The pages it considered but did not
      // stand behind are still real pages in the student's library.
      const contextHits = (retrieval.allHits?.length ? retrieval.allHits : hits).slice(0, 3);
      // Books first: the built-in notes are a fallback for topics no uploaded
      // page covers, not a shortcut past the student's own textbook.
      const schoolAnswer = retrieval.grounded
        ? null
        : knowledgeTopicAnswer(effectiveQuery, language) || knowledgeTopicAnswer(query, language);
      if (schoolAnswer) {
        answer = schoolAnswer;
      } else {
      // "Key terms of chapter 3" is a revision request, not a question: build a
      // cited sheet from the matched pages instead of asking a model to guess.
      if (hits.length && asksForStudySheet(effectiveQuery)) {
        const topic = studySheetTopic(effectiveQuery) || (hits[0]?.section || hits[0]?.title || "");
        const sheet = buildStudySheet(hits, { topic });
        if (!sheet.empty) {
          answer = {
            text: studySheetMarkdown(sheet),
            sources: sourcesFromHits(hits),
            webSources: [], flashcards: [], grounded: true,
            confidence: retrieval.confidence,
            meta: "Bolt · cited study sheet",
            verification: { enabled: false },
            studySheet: sheet,
          };
        }
      }

      const online = navigator.onLine !== false;
      // Offline mode overrides the web preference without erasing it: switching
      // offline mode off restores exactly what the student had chosen.
      const webEnabled = networkAllowed({
        offlineMode: state.settings.offlineMode,
        webEnabled: state.settings.webEnabled,
        online,
      });
      const webSkippedOffline = Boolean(state.settings.webEnabled) && (!online || state.settings.offlineMode);
      // A follow-up that finds no new page still has the pages the last answer
      // stood on. A teacher answers "why?" from the same paragraph.
      if (!answer && !hits.length && resolved.usedContext && state.lastHits?.length) {
        hits = carryOverHits(state.lastHits);
        if (hits.length) {
          answer = composeGroundedAnswer({
            query, evidenceQuery: effectiveQuery, hits, mode: requestMode,
            reason: "follow-up", confidence: 0.4, webResults: [], webEnabled: false,
            language: state.settings.language, depth: state.settings.answerDepth,
            partial: true, contextHits: hits,
          });
          answer.meta = "Bolt · continuing from the last answer";
          answer.verification = { enabled: false };
          answer.text = `_Continuing from the pages cited a moment ago — the question did not name a new topic._\n\n${answer.text}`;
        }
      }

      // A follow-up to a lesson continues that lesson, line by line, instead of
      // drifting into a search for the words in the question.
      if (!answer && resolved.usedContext && state.lastLesson) {
        const lesson = lessonById(state.lastLesson);
        if (lesson) {
          const reading = explainCode(lesson.code, lesson.language);
          answer = {
            text: `_Continuing the lesson "${lesson.title}"._\n\n${codeExplanationMarkdown(reading, { title: "That lesson's example, line by line" })}`,
            sources: [], webSources: [], flashcards: [], grounded: false, confidence: 0,
            meta: "Bolt · code reader (offline rules)", verification: { enabled: false },
          };
        }
      }

      let webResults = [];
      let searchProvider = "Web search";
      let searchProviders = [];
      let searchError = null;
      if (!retrieval.grounded && webEnabled && retrieval.reason !== "too-vague") {
        try {
          $("#typing-label").textContent = "Searching the web…";
          const search = await searchWeb(searchTopic(effectiveQuery), { ...state.settings, webEnabled: true }, { natural: effectiveQuery });
          webResults = search.results || [];
          searchProvider = search.provider || "Web search";
          searchProviders = search.providers || [];
        } catch (error) {
          searchError = error;
          ui.showToast(`Web fallback failed: ${error.message}`, "warning");
        }
      }

      let modelError = null;
      const connected = !primaryAttempted && state.settings.routing.answer !== "offline";
      // A ready study sheet is already grounded in the book; a model must not
      // replace it with prose that could drift from the pages.
      if (!answer && hits.length && connected) {
        try {
          const model = await answerWithModel({
            query,
            hits,
            mode: requestMode,
            history: history.slice(-16).map(({ role, content }) => ({ role, content })),
            memory: conversationBrief(history).brief,
            settings: state.settings,
          });
          if (!model.offline && model.content) {
            const webImportNotice = hits.some((hit) => hit.sourceUrl)
              ? "_This answer includes a website you imported; it is not an independently verified textbook._\n\n"
              : "";
            // A long answer with few citations is the failure mode judges notice.
            const thinCitations = looksUncited(model.content)
              ? "_Some sentences here are not tied to a page. Check the sources panel before you rely on them._\n\n"
              : "";
            // A figure no cited page contains is the clearest sign a connected
            // model added something. Name the figures rather than hiding it.
            const strayNumbers = ungroundedNumbers(model.content, sourcesFromHits(hits));
            // A marker like [4] with three passages open is a citation to
            // nothing. The student cannot see that; this can.
            const audit = citationAudit(model.content, sourcesFromHits(hits));
            const citationNote = citationWarning(audit);
            const numbersWarning = strayNumbers.length
              ? `_These figures do not appear on the cited pages: ${strayNumbers.join(", ")}. Check them against your book before you write them down._\n\n`
              : "";
            answer = {
              text: webImportNotice + thinCitations + numbersWarning + (citationNote ? `${citationNote}\n\n` : "") + model.content,
              sources: sourcesFromHits(hits), webSources: [], grounded: true,
              confidence: retrieval.confidence, verification: model.verification,
              meta: `${aiProfile(model.engine).nickname} · AI answer${model.fallbackUsed ? " (fallback)" : ""}`,
              citationAudit: audit,
              flashcards: [],
            };
          } else if (model.error) modelError = model.error;
        } catch (error) { modelError = error; }
      }
      if (!answer && !hits.length && webResults.length) {
        // A connected model writes the outside answer from labelled source text;
        // the extractive composer is the no-key fallback.
        if (connected) {
          try {
            const model = await answerOutsideWithModel({
              query: effectiveQuery,
              results: webResults,
              history: history.slice(-12).map(({ role, content }) => ({ role, content })),
              memory: conversationBrief(history).brief,
              settings: state.settings,
            });
            if (!model.offline && model.content) {
              answer = {
                text: model.content,
                sources: [], webSources: webResults.slice(0, 2), flashcards: [],
                grounded: false, confidence: 0, meta: model.meta,
                verification: { enabled: false },
              };
            } else if (model.error) modelError = model.error;
          } catch (error) { modelError = error; }
        }
        if (!answer) {
          answer = composeOutsideAnswer({ query: effectiveQuery, results: webResults, provider: searchProvider, providers: searchProviders })
            || composeWebAnswer({ query: effectiveQuery, results: webResults, provider: searchProvider });
        }
      }
      if (!answer && !hits.length) {
        // Nothing in the library and no usable web text: the built-in fact pack
        // is the last resort, never a substitute for a page the student owns.
        answer = knowledgeFactAnswer(effectiveQuery, language) || knowledgeFactAnswer(query, language);
      }
      if (!answer && !hits.length && !webResults.length && retrieval.reason !== "too-vague"
        && (webEnabled || webSkippedOffline)) {
        // Offline is not a failure mode: say what still works instead of
        // offering a web link that cannot open.
        const query$ = searchTopic(effectiveQuery) || effectiveQuery;
        const webLines = [
          `**${t("knowledge.notFound")}**`,
          t("knowledge.outsideHelp"),
          `- [DuckDuckGo](${externalSearchUrl(query$, "duckduckgo")})`,
          `- [Google](${externalSearchUrl(query$, "google")})`,
          searchError ? `_${searchError.message}_` : t("knowledge.webEmpty"),
        ];
        const offlineLines = [
          `**${t("knowledge.notFound")}**`,
          state.settings.offlineMode
            ? "_Offline mode is on, so outside search was skipped on purpose. Your books, quizzes, flashcards, cited study sheets and today's revision all still work._"
            : "_You are offline, so web search was skipped. Your books, quizzes, flashcards, cited study sheets and today's revision all still work; saved pages answer questions with their page numbers._",
        ];
        answer = {
          text: (webSkippedOffline ? offlineLines : webLines).join("\n\n"),
          sources: [], webSources: [], flashcards: [], grounded: false, confidence: 0,
          meta: webSkippedOffline ? "Bolt · offline" : "Bolt · outside search unavailable",
          verification: { enabled: false },
        };
      }
      if (!answer) {
        answer = composeGroundedAnswer({
          query, evidenceQuery: effectiveQuery, hits, mode: requestMode,
          reason: retrieval.reason, confidence: retrieval.confidence, webResults, webEnabled,
          language: state.settings.language, depth: state.settings.answerDepth,
          // Grounded but not a strong match: the pages answer part of the
          // question. Say so in the body instead of only in a tag.
          partial: retrieval.confidence > 0 && retrieval.confidence < 0.62,
          contextHits,
        });
        answer.meta = modelError ? "Model unavailable — cited excerpts shown"
          : hits.length ? "Bolt · cited library excerpts" : "Bolt · no matching source";
        answer.verification = { enabled: false };
        if (!hits.length && !webEnabled) {
          answer.text = `${answer.text}\n\n_${webSkippedOffline ? "Offline — saved pages only." : t("knowledge.webOff")}_`;
        }
        showKeyExhaustedToast(modelError);
      }
      // A refusal is only useful if the student can get somewhere. Offer the
      // closest page as a button, not just a sentence they have to re-find.
      if (!answer.sources?.length && contextHits.length) {
        const nearest = contextHits[0];
        answer.suggest = {
          bookId: nearest.bookId, title: nearest.title,
          page: nearest.page, section: nearest.section, text: nearest.text,
        };
      }
      if (requestMode === "flashcards" && hits.length && !answer.flashcards?.length) {
        answer.flashcards = buildFlashcards(hits, 6, { language: state.settings.language });
      }
      }
    }
    signal.throwIfAborted();
    if (state.settings.pro) answer.meta = proPersonaMeta(answer.meta);
    // The sources panel explains each page by the words it shares with the
    // question, so the question travels with the answer.
    answer.query = query;
    state.lastAnswer = answer;
    // Kept only in memory, only for the next follow-up: if "why?" finds no new
    // page, the pages behind this answer are the honest place to continue.
    state.lastHits = answer.sources?.length ? answer.sources.map((source) => ({ ...source })) : [];
    // Which lesson we were on, so "why?" after a lesson continues the lesson
    // rather than searching for the words in the question.
    state.lastLesson = /code lesson/.test(answer.meta || "") ? (requestedCodeLesson(query) || lessonById(state.lastLesson))?.id || "" : "";
    addMessage({
      role: "assistant", content: answer.text, sources: answer.sources,
      webSources: answer.webSources, meta: answer.meta, confidence: answer.confidence,
      verification: answer.verification, flashcards: answer.flashcards,
      studySheet: answer.studySheet, suggest: answer.suggest, citationAudit: answer.citationAudit,
      query: answer.query || query,
    });
    renderSources(answer);
    if (answer.flashcards?.length) {
      const { saved } = await saveNewDeck({ cards: answer.flashcards, topic: query, bookIds: hits.map((hit) => hit.bookId) });
      if (saved) ui.showToast(state.storageMode === "memory" ? "Cited cards are ready for this session." : "A cited revision deck was saved in Flashcards.", "success");
    }
    }, {signal:controller.signal, timeoutMs:45000});
  } catch (error) {
    // Never leave a submitted message unanswered, even for a blocked link.
    const message = error.name === "AbortError" ? "Answer stopped. You can ask another question."
      : error.name === "TimeoutError" ? "The AI took too long to respond. Please retry. Your chat is ready for another question."
      : firstLink(query)
      ? `I could not read that link. ${error.message || "Please use a public webpage, PDF or text file."}`
      : "I could not complete that answer. Please try again.";
    const answer = { text: message, sources: [], webSources: [], meta: "Bolt · request not completed", confidence: 0 };
    state.lastAnswer = answer;
    addMessage({ role: "assistant", content: answer.text, meta: answer.meta });
    renderSources(answer);
    ui.showToast(message, "warning", 6500);
  } finally {
    if (askController === controller) askController = null;
    state.askBusy = false;
    showTyping(false);
  }
}

async function clearChat() {
  if (state.askBusy) { ui.showToast("Wait for the current answer before clearing the chat.", "info"); return; }
  await db.clearMessages();
  state.messages = [];
  state.linkContext = null;
  addWelcomeMessage();
  state.lastAnswer = {};
  renderSources({});
  ui.showToast("Chat cleared.", "success");
}

/* ---------------------------------------------------------------- sources */

function renderSources(answer = {}) {
  const sources = answer.sources || [];
  const webSources = answer.webSources || [];
  $("#source-count").textContent = String(sources.length + webSources.length);
  const list = $("#source-list");
  list.replaceChildren();
  if (!sources.length) {
    list.appendChild(ui.emptyState("⌕", t("ask.sources"), t("ask.sourcesEmpty")));
  } else {
    sources.forEach((source) => list.appendChild(sourceCard(source, answer.query || "")));
  }

  const confidenceBox = $("#confidence-box");
  if (sources.length && answer.confidence) {
    confidenceBox.classList.remove("hidden");
    const percent = Math.round(answer.confidence * 100);
    $("#confidence-value").textContent = `${percent}%`;
    $("#confidence-bar").style.width = `${percent}%`;
    $("#confidence-label").textContent = confidenceLabel(answer.confidence);
  } else {
    confidenceBox.classList.add("hidden");
  }

  renderVerification(answer.verification);
  renderWebResults(webSources);
}

function sourceCard(source, query = "") {
  const card = ui.element("div", "source-card");
  const top = ui.element("div", "source-card-top");
  top.appendChild(ui.element("span", "source-number", String(source.n)));
  top.appendChild(ui.element("div", "source-title", `${source.sourceUrl ? "Web import · " : ""}${truncate(source.title, 54)}`));
  top.appendChild(ui.element("span", "source-page", source.sourceUrl && source.sourceKind !== "pdf" ? `section ${source.page}` : `p. ${source.page}`));
  const snippet = ui.element("p", "source-snippet", truncate(source.quote || source.text, 190));
  // Why this page? The words it shares with the question, in plain sight. When
  // there are none, that is said too — a page can arrive for its neighbours.
  const matched = matchedTerms(query, `${source.text || ""} ${source.section || ""}`);
  const matchLine = ui.element(
    "p",
    `source-match${matched.length ? "" : " none"}`,
    matched.length ? t("source.matched", { terms: matched.join(", ") }) : t("source.noSharedWords"),
  );
  // The actions row has to exist before the card is assembled: this line used to
  // sit above its own declaration, which threw "cannot access 'actions' before
  // initialization" every time a source card was built. The answer then arrived
  // followed by "I could not complete that answer", because the throw was caught
  // by the ask handler, not by the card.
  const read = ui.element("button", "", t("ask.reader"));
  read.type = "button";
  read.addEventListener("click", () => openSource(source));
  const copy = ui.element("button", "", "Copy quote");
  copy.type = "button";
  copy.addEventListener("click", () => copyText(source.quote || source.text));
  const actions = ui.element("div", "source-actions");
  actions.append(read, copy);
  card.append(top, snippet, matchLine, actions);
  return card;
}

function renderVerification(verification) {
  const box = $("#verification-box");
  box.replaceChildren();
  if (!verification?.enabled) {
    box.classList.add("hidden");
    return;
  }
  box.classList.remove("hidden");
  box.classList.toggle("warn", Boolean(verification.error || verification.supported === false));
  if (verification.error) {
    box.appendChild(ui.element("strong", "", "Second AI check unavailable"));
    box.appendChild(ui.element("span", "", verification.error));
    return;
  }
  if (verification.supported) {
    box.appendChild(ui.element("strong", "", "✓ Second AI check: claims supported"));
    box.appendChild(
      ui.element(
        "span",
        "",
        verification.note || `Checked by ${PROVIDERS[verification.providerId]?.label || "another model"}.`,
      ),
    );
  } else {
    box.appendChild(ui.element("strong", "", "Check these claims against the pages"));
    const issues = [...(verification.unsupported || []), ...(verification.missingCitations || [])]
      .slice(0, 3)
      .map((issue) => `• ${issue}`)
      .join("\n");
    box.appendChild(ui.element("span", "", issues || "The verifier found unsupported or uncited claims."));
  }
}

function renderWebResults(results) {
  const container = $("#web-results");
  container.replaceChildren();
  if (!results.length) {
    container.classList.add("hidden");
    return;
  }
  container.classList.remove("hidden");
  container.appendChild(ui.element("div", "external-label", "⚠ OUTSIDE YOUR TEXTBOOKS — VERIFY INDEPENDENTLY"));
  for (const result of results.slice(0, 5)) {
    const link = ui.element("a", "web-result");
    link.href = result.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.appendChild(ui.element("strong", "", result.title));
    link.appendChild(ui.element("span", "", result.domain));
    link.appendChild(ui.element("span", "", result.snippet));
    container.appendChild(link);
  }
  const open = ui.element("button", "text-button", "Open a wider web search ↗");
  open.type = "button";
  open.addEventListener("click", () => {
    const query = $("#ask-input").value || state.messages.filter((m) => m.role === "user").slice(-1)[0]?.content || "study topic";
    window.open(externalSearchUrl(query), "_blank", "noopener,noreferrer");
  });
  container.appendChild(open);
}

function openSource(source) {
  if (!source) return;
  const index = state.indexes.find((entry) => entry.book.id === source.bookId);
  if (!index) {
    ui.showToast("This book is no longer in your library.", "warning");
    return;
  }
  openReader({
    book: index.book,
    pages: index.book.pages || [],
    initialPage: source.page || 1,
    highlight: source.text || source.quote || "",
  });
}

function openWebSource(source) {
  if (source?.url) window.open(source.url, "_blank", "noopener,noreferrer");
}

function studySourceLabel(source = {}) {
  source ||= {};
  const kind = source.sourceUrl && source.sourceKind !== "pdf" ? "section" : "page";
  return `${source.sourceUrl ? "Web import · " : ""}${source.title || "Library source"} · ${kind} ${source.page || "?"}`;
}

function formatAnswerForCopy(message) {
  const references = (message.sources || []).map((source, index) => `[${source.n || index + 1}] ${source.sourceUrl ? "Web import: " : ""}${source.title || "Library source"} · ${source.sourceUrl && source.sourceKind !== "pdf" ? "section" : "page"} ${source.page || "?"}${source.sourceUrl ? ` — ${source.sourceUrl}` : ""}`);
  const outside = (message.webSources || []).map((source, index) => `[W${index + 1}] ${source.title || "Outside source"} — ${source.url || ""}`);
  return [message.content || "", ...(references.length ? ["", "Textbook sources:", ...references] : []), ...(outside.length ? ["", "Outside sources:", ...outside] : [])].join("\n");
}

/**
 * Hand a cited answer to somebody else.
 *
 * Two routes, decided by what the student can actually do right now: a signed-in
 * student gets the card copied *and* the Study Hall opened with it as a draft;
 * a guest gets the card on the clipboard and a sentence saying why that is all
 * the app can offer. Neither route sends anything on its own.
 */
async function handOnAnswer(message, question) {
  const base = globalThis.location ? `${globalThis.location.origin}${globalThis.location.pathname}` : "";
  const card = buildStudyCard({ question, answer: message.content, sources: message.sources, base });
  const social_ = socialState();
  const hallId = social_.data?.threads?.find?.((row) => row.kind === "hall")?.id || social_.data?.studyHallId || "";
  await copyText(card, "");
  if (!social_.signedIn || !hallId) {
    ui.showToast(`Study card copied: “${cardTitle(question)}”. A student account adds the Study Hall.`, "success", 6000);
    return;
  }
  window.dispatchEvent(new CustomEvent("vignan:open-chat", { detail: { threadId: hallId, draft: card } }));
  ui.showToast("Study card copied, and open in Study Hall as a draft. Send it when you are ready.", "success", 6000);
}

async function copyText(text, successMessage = "Quote copied.") {
  try {
    await navigator.clipboard.writeText(text || "");
    ui.showToast(successMessage, "success");
  } catch {
    ui.showToast("Clipboard is not available here.", "warning");
  }
}

/* ---------------------------------------------------------------- library */

function renderBookScopes() {
  for (const selector of ["#ask-book-scope", "#quiz-book-scope", "#flash-book-scope"]) {
    const select = $(selector);
    if (!select) continue;
    const previous = select.value;
    select.replaceChildren(ui.option("all", t("common.allBooks")));
    for (const book of state.books) select.appendChild(ui.option(book.id, truncate(book.title, 42)));
    select.value = [...select.options].some((option) => option.value === previous) ? previous : "all";
  }
}

function scopeIds(selector) {
  const value = $(selector)?.value || "all";
  return value === "all" ? [] : [value];
}

function citedHitsFromLibrary(sources = []) {
  return sources.flatMap((source) => {
    const index = state.indexes.find((entry) => entry.book.id === source.bookId);
    const chunk = index?.chunks?.find((entry) => entry.id === source.chunkId);
    if (!chunk) return [];
    return [{
      ...source, bookId: index.book.id, chunkId: chunk.id, title: index.book.title,
      page: chunk.page, section: chunk.section, text: chunk.text,
      sourceUrl: index.book.sourceUrl || "", sourceKind: index.book.type || "text",
    }];
  });
}

function topicSearchMessage(reason) {
  if (reason === "empty-library") return "Add a textbook or choose a book with readable text first.";
  if (reason === "too-vague") return "Name a topic, or leave it blank for general practice.";
  if (reason === "partial-topic") return "Only part of that topic matched. Try a shorter, more specific topic or another book.";
  return "That topic wasn't found in the selected books. Try another topic or add the right chapter.";
}

function renderStudyDashboard() {
  const host=$('#study-dashboard');if(!host)return;
  host.replaceChildren();
  const heading=ui.element('div','study-dashboard-head');
  heading.append(ui.element('h3','',t('workspace.continue')),ui.element('p','hint',t('workspace.device')));
  const list=ui.element('div','study-shelf');
  const shelf=readingShelf(state.books);
  if(!shelf.length){
    const empty=ui.element('div','study-shelf-empty');
    empty.append(ui.element('strong','',state.books.length?t('workspace.waiting'):t('workspace.empty')),ui.element('p','hint',state.books.length?t('workspace.openHint'):t('workspace.addHint')));
    const action=ui.element('button','button ghost',state.books.length?t('workspace.library'):t('workspace.add'));action.type='button';action.addEventListener('click',()=>setView('library'));empty.append(action);list.append(empty);
  }
  for(const {book,page} of shelf){
    const button=ui.element('button','study-resume');button.type='button';
    button.append(ui.element('span','eyebrow',t('workspace.resume')),ui.element('strong','',book.title),ui.element('span','hint',`${t("workspace.page", { page })} · ${book.subject||t('reader.untitled')}`));
    button.addEventListener('click',()=>openReader({book,pages:book.pages||[]}));list.append(button);
  }
  host.append(heading,list);
}

function renderLibrary() {
  renderStudyDashboard();
  renderStarterCard();
  renderPaperSources();
  const list = $("#book-list");
  list.replaceChildren();
  const totalPages = state.books.reduce((sum, book) => sum + (book.pageCount || 0), 0);
  const totalChunks = state.books.reduce((sum, book) => sum + (book.chunkCount || 0), 0);
  $("#book-summary").textContent = `${state.books.length} ${state.books.length === 1 ? "book" : "books"} · ${totalPages} pages · ${totalChunks} passages`;
  if (!state.books.length) {
    list.appendChild(ui.emptyState("▤", t("library.yourBooks"), t("library.empty")));
    return;
  }
  for (const book of state.books) {
    const card = ui.element("div", "card book-card");
    const top = ui.element("div", "book-card-top");
    top.appendChild(ui.element("div", "book-icon", (book.subject || "B").slice(0, 2).toUpperCase()));
    const copy = document.createElement("div");
    copy.appendChild(ui.element("h4", "", book.title));
    copy.appendChild(ui.element("p", "", `${book.sourceUrl ? "WEB IMPORT · " : ""}${book.type?.toUpperCase() || "TEXT"} · ${book.fileName || "local notes"}`));
    top.appendChild(copy);
    const meta = ui.element("div", "book-meta");
    [
      book.subject,
      book.grade ? `Class ${book.grade}` : "",
      book.board,
      `${book.pageCount || 0} ${t("common.pages")}`,
      `${book.chunkCount || 0} passages`,
    ]
      .filter(Boolean)
      .forEach((value) => meta.appendChild(ui.element("span", "book-tag", value)));
    const actions = ui.element("div", "book-actions");
    const buttons = [
      ["ask", t("library.askThis")],
      ["quiz", t("library.quizThis")],
      ["read", t("library.openReader")],
      ["delete", t("library.deleteBook")],
    ];
    for (const [action, label] of buttons) {
      const button = ui.element("button", action === "delete" ? "danger" : "", label);
      button.type = "button";
      button.dataset.action = action;
      button.dataset.bookId = book.id;
      actions.appendChild(button);
    }
    card.append(top, meta, actions);
    list.appendChild(card);
  }
}

function renderPaperSources() {
  const container = $("#paper-sources");
  if (!container) return;
  container.replaceChildren();
  const ids = new Set(state.books.map((book) => book.id));
  for (const id of state.paperSelection.keys()) if (!ids.has(id)) state.paperSelection.delete(id);
  if (!state.books.length) {
    container.appendChild(ui.element("p", "hint", t("paper.empty")));
    return;
  }
  for (const book of state.books) {
    const label = ui.element("label", "paper-source-choice");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = book.id;
    input.checked = state.paperSelection.has(book.id) ? state.paperSelection.get(book.id) : true;
    state.paperSelection.set(book.id, input.checked);
    input.addEventListener("change", () => state.paperSelection.set(book.id, input.checked));
    const pageCount = book.pageCount || 0;
    const text = ui.element("span", "", `${book.sourceUrl ? "Web import · " : ""}${book.title} · ${pageCount} ${t(pageCount === 1 ? "common.page" : "common.pages")}`);
    label.append(input, text);
    container.appendChild(label);
  }
}

function renderModelPaper(paper) {
  const preview = $("#paper-preview");
  preview.hidden = !paper?.questions?.length;
  if (preview.hidden) return;
  $("#paper-preview-title").textContent = paper.title;
  const stats = paper.analysis;
  $("#paper-analysis").textContent = t("paper.stats", {
    found: stats.extracted, duplicates: stats.duplicates, selected: paper.questions.length,
    choices: stats.types["multiple-choice"] || 0, other: stats.types.written || 0,
    limited: stats.truncated ? t("paper.limited") : "",
  });
  const list = $("#paper-questions");
  list.replaceChildren();
  for (const item of paper.questions) {
    const li = document.createElement("li");
    li.appendChild(ui.element("div", "paper-question-text", item.text));
    const source = ui.element("button", "source-link paper-question-source", `${item.source.sourceUrl ? "Web import · " : ""}${item.source.title} · page ${item.source.page} ↗`);
    source.type = "button";
    source.addEventListener("click", () => openSource(item.source));
    li.appendChild(source);
    list.appendChild(li);
  }
}

function clearModelPaperPreview() {
  state.paper = null;
  $("#paper-preview").hidden = true;
  $("#paper-questions").replaceChildren();
  $("#paper-analysis").textContent = "";
}

function generateModelPaper({ bookIds, topic, count } = {}) {
  const chosen = Array.isArray(bookIds) ? bookIds : [...state.paperSelection].filter(([, checked]) => checked).map(([id]) => id);
  const indexes = state.indexes.filter((index) => chosen.includes(index.book.id));
  if (!indexes.length) {
    clearModelPaperPreview();
    const message = t("paper.selectSources");
    $("#paper-status").textContent = message;
    return { ok: false, message };
  }
  const target = typeof topic === "string" ? topic.trim() : $("#paper-topic").value.trim();
  const requested = clamp(Number(count) || Number($("#paper-count").value) || 10, 1, 30);
  const paper = buildModelPaper(indexes, { topic: target, count: requested });
  if (!paper.questions.length) {
    clearModelPaperPreview();
    const message = target ? t("paper.noTopic", { topic: target }) : t("paper.noQuestions");
    $("#paper-status").textContent = message;
    return { ok: false, message };
  }
  state.paper = paper;
  $("#paper-topic").value = target;
  $("#paper-count").value = String(requested);
  $("#paper-status").textContent = paper.questions.length < requested
    ? t("paper.builtFewer", { selected: paper.questions.length, requested })
    : t("paper.built", { selected: paper.questions.length });
  renderModelPaper(paper);
  return { ok: true, paper };
}

function handleFile(input) {
  const files = Array.from(input || []);
  if (!files.length) return; // Cancelling the picker preserves the selection.
  if ($("#upload-submit").disabled || $("#paste-submit").disabled || $('.link-import-card')?.dataset.busy === '1') {
    ui.showToast("Wait for the current import to finish.", "info"); return;
  }
  try {
    const batch = validateUploadBatch(files);
    state.selectedFiles = batch.files;
    $("#book-title").value = files.length === 1 ? files[0].name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") : "";
    $("#book-title").disabled = files.length > 1;
    $("#book-title").placeholder = files.length > 1 ? "Each book uses its filename" : "e.g. Class 8 Science";
    if (!$("#book-subject").value) $("#book-subject").value = "General";
    const selected = $("#selected-file");
    selected.textContent = `${files.length} / 10 books · ${(batch.bytes / 1_000_000).toFixed(2)} / 50 MB — ${files.map(file => file.name).join(", ")}`;
    selected.classList.remove("hidden");
  } catch (error) {
    // Invalid replacement must never leave an invisible stale upload queued.
    state.selectedFiles = [];
    $("#file-input").value = "";
    $("#book-title").disabled = false;
    $("#selected-file").classList.add("hidden");
    ui.showToast(error.message, "warning");
  }
}

function uploadProgress(event) {
  const wrap = $("#upload-progress");
  const meter = $("#upload-meter");
  const status = $("#upload-status");
  wrap.classList.remove("hidden");
  if (event.phase === "reading") {
    const percent = Math.round((event.current / Math.max(1, event.total)) * 100);
    meter.style.width = `${percent}%`;
    status.textContent = `Extracting text — page ${event.current} of ${event.total}`;
  } else if (event.phase === "indexing") {
    meter.style.width = "94%";
    status.textContent = "Building the local passage index and cached vectors…";
  } else if (event.phase === "done") {
    meter.style.width = "100%";
    status.textContent = "Done.";
  } else if (event.phase === "notice") {
    ui.showToast(event.message, "warning");
  }
}

async function handleUpload() {
  if ($('#upload-submit').disabled || $('#paste-submit').disabled || $('.link-import-card')?.dataset.busy === '1') {
    ui.showToast('Wait for the current import to finish.', 'warning'); return;
  }
  let files;
  try { files = validateUploadBatch(state.selectedFiles).files; }
  catch(error) { ui.showToast(error.message, "warning"); return; }
  const button = $("#upload-submit");
  const common = {subject:$("#book-subject").value.trim() || "General",grade:$("#book-grade").value.trim(),board:$("#book-board").value.trim()};
  const singleTitle = files.length === 1 ? $("#book-title").value.trim() : "";
  ui.setBusy(button, true, "Importing…");
  $("#upload-progress").classList.remove("hidden");
  $("#dropzone").setAttribute("aria-disabled", "true");
  try {
    const result = await processUploadBatch(files, async (file, position) => {
      const meta = {...common,title:singleTitle || file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),fileName:file.name};
      const progress = event => {
        uploadProgress(event);
        if (event.phase !== "notice") $("#upload-status").textContent = `Book ${position + 1} of ${files.length} · ${file.name} — ${$("#upload-status").textContent}`;
      };
      const inspected = await inspectFile(file);
      const index = await withNetworkDeadline(async importSignal => inspected.kind === "pdf" ? ingestPdf(file, meta, event => { if (!importSignal.aborted) progress(event); }, importSignal) : ingestText(inspected.text, meta, progress), {timeoutMs:60000});
      if (!index.chunks.length) throw new Error("No readable text to index. Scanned PDFs need OCR first.");
      await db.saveBookIndex(index);
      return index.book.title;
    }, ({file,current,total}) => {
      $("#upload-meter").style.width = "0%";
      $("#upload-status").textContent = `Book ${current} of ${total} · Reading ${file.name}…`;
    });
    // Remove saved files immediately; a later UI/storage refresh failure must
    // not cause successful books to be inserted again on Retry.
    state.selectedFiles = result.failed.map(item => item.file);
    $("#file-input").value = "";
    $("#selected-file").classList.toggle("hidden", !result.failed.length);
    $("#selected-file").textContent = result.failed.map(item => `${item.file.name}: ${item.message}`).join(" · ");
    $("#book-title").disabled = state.selectedFiles.length > 1;
    await reloadIndexes();
    renderBookScopes(); renderLibrary();
    $("#upload-status").textContent = `${result.saved.length} book${result.saved.length === 1 ? "" : "s"} added.${result.failed.length ? ` ${result.failed.length} failed — only failed files remain selected for retry.` : " Ready to study."}`;
    if (!result.failed.length) {
      $("#book-title").value = ""; $("#book-title").placeholder = "e.g. Class 8 Science"; $("#book-grade").value = ""; $("#book-board").value = "";
    }
    ui.showToast($("#upload-status").textContent, result.failed.length ? "warning" : "success");
  } catch(error) {
    $("#upload-status").textContent = error.message || "Could not finish this import.";
    ui.showToast($("#upload-status").textContent, "error");
  } finally {
    ui.setBusy(button, false);
    $("#dropzone").removeAttribute("aria-disabled");
  }
}

async function handleWebEntry(){
 try{
  const input=classifyWebInput($('#library-url').value);
  if(input.kind==='url'){$('#library-url').value=input.value;return await handleLinkImport();}
  $('#library-search-query').value=input.value;$('#library-search-kind').value='web';
  return await handleLibrarySearch();
 }catch(error){$('#library-url-status').textContent=error.message;}
}

async function handleLibrarySearch(event) {
  event?.preventDefault();
  const query=$('#library-search-query').value.trim(), status=$('#library-search-status'),host=$('#library-search-results'),button=$('#library-search-submit');
  if(!query || button.disabled)return;
  if(state.settings.offlineMode || navigator.onLine===false){status.textContent='Search needs an internet connection and Offline mode turned off. Your saved books still work.';return;}
  ui.setBusy(button,true,'Searching…');host.replaceChildren();status.textContent='Searching public sources…';
  try{
    const response=await fetch('api/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,kind:$('#library-search-kind').value,language:state.settings.language,read:false}),signal:AbortSignal.timeout(25000)});
    let data;try{data=await response.json();}catch{throw new Error('Search needs the server-backed deployment, not static hosting.');}
    if(!response.ok)throw new Error(data.error||'Search is unavailable.');
    const results=Array.isArray(data.results)?data.results.slice(0,12):[];
    status.textContent=results.length?`Found ${results.length} sources. Check the title, edition, language and rights before importing. Nothing is saved until you choose Import.`:data.message||'No results found. Try title and author or paste an official book URL.';
    for(const result of results){
      if(typeof result.url!=='string' || !/^https?:\/\//i.test(result.url) || !safeUrl(result.url)||hasLinkCredentials(result.url))continue;
      const row=ui.element('article','card'),link=ui.element('a','',result.title||result.url);link.href=result.url;link.target='_blank';link.rel='noopener noreferrer';
      row.append(link,ui.element('p','hint',result.snippet||''),ui.element('small','',result.provider||new URL(result.url).hostname));
      const action=ui.element('button','button ghost small','Import into library');action.type='button';
      action.addEventListener('click',async()=>{
        if($('.link-import-card').dataset.busy==='1'){status.textContent='Wait for the current import to finish.';return;}
        if(!confirm(`Download and save “${result.title||result.url}” on this device? Only import material you have permission to use.`))return;
        action.disabled=true;$('#library-url').value=result.url;
        try{const book=await handleLinkImport();status.textContent=book?`Saved ${book.title} in your library for offline reading.`:'Import failed. Try an official direct document link or explore the source page.';}finally{action.disabled=false;}
      });row.append(action);host.append(row);
    }
  }catch(error){status.textContent=`${error.name==='TimeoutError'?'Search timed out.':error.message} Saved books are unchanged.`;}
  finally{ui.setBusy(button,false);}
}

async function handleLinkDiscovery() {
  const input = $('#library-url'), status = $('#library-url-status'), host = $('#library-url-results');
  if (!input.value.trim()) { status.textContent = 'Paste a public portal or webpage URL first.'; input.focus(); return; }
  const button = $('#library-url-explore');
  if(state.settings.offlineMode){status.textContent='Offline mode is on. Turn it off in Settings to fetch websites; saved books still work.';return;}
  if (button.disabled || $('#library-url-submit').disabled || $('#upload-submit').disabled || $('#paste-submit').disabled) { status.textContent='Wait for the current import to finish.'; return; }
  ui.setBusy(button, true, 'Finding links…');
  $('#library-url-submit').disabled = true;
  $('.link-import-card').dataset.busy = '1';
  host.replaceChildren(); status.textContent = 'Fetching the page through this site’s server…';
  try {
    input.value=normalizePublicUrl(input.value);
    const result = await discoverPublicLinks(input.value.trim());
    input.value = result.url;
    status.textContent = result.document ? 'This is a direct PDF. Choose Import link to save it.' : result.links.length ? `Found ${result.links.length} public links (up to 60 shown; PDFs first). Choose a document to import or explore a category. A portal is not the textbook itself.` : 'No ordinary links found. This page may require JavaScript or a login. Open it in your browser, download the PDF and upload it here.';
    const filter=ui.element('input','');filter.type='search';filter.placeholder='Filter book links by class, subject or language';filter.setAttribute('aria-label','Filter discovered links');
    filter.addEventListener('input',()=>{const term=filter.value.trim().toLowerCase();for(const row of list.children)row.hidden=!row.textContent.toLowerCase().includes(term);});
    if(result.links.length)host.append(filter);
    const list = ui.element('ul', 'web-fetch-links');
    for (const link of result.links) {
      const row = ui.element('li', '');
      const title = ui.element('a', '', `${link.pdf ? 'PDF · ' : ''}${link.title}`);
      title.href = link.url; title.target = '_blank'; title.rel = 'noopener noreferrer';
      const source = ui.element('small', '', new URL(link.url).hostname);
      const action = ui.element('button', 'button ghost small', link.pdf ? 'Import PDF' : 'Explore links');
      action.type = 'button'; action.addEventListener('click', () => { if($('#library-url-submit').disabled || $('#library-url-explore').disabled)return; input.value = link.url; if(link.pdf) void handleLinkImport(); else void handleLinkDiscovery(); });
      row.append(title, source, action); list.append(row);
    }
    host.append(list);
  } catch (error) { status.textContent = `${error.message || 'Could not fetch this page.'} Try a direct PDF link, or download the book in your browser and upload it here. Your library is unchanged.`; }
  finally { ui.setBusy(button, false); $('#library-url-submit').disabled = false; delete $('.link-import-card').dataset.busy; status.tabIndex = -1; status.focus(); }
}

async function handleLinkImport() {
  const input = $("#library-url");
  let url = input.value.trim();
  if(state.settings.offlineMode){$("#library-url-status").textContent="Offline mode is on. Turn it off in Settings to fetch websites; saved books still work.";return;}
  if (!url) { ui.showToast("Enter a public webpage, PDF or text-file URL.", "warning"); return; }
  const button = $("#library-url-submit");
  if (button.disabled || $("#upload-submit").disabled || $("#paste-submit").disabled || $("#library-url-explore").disabled) { ui.showToast("An import or link discovery is already running. Please wait for it to finish.", "info"); return; }
  try{url=normalizePublicUrl(url);input.value=url;}catch(error){$('#library-url-status').textContent=error.message;ui.showToast(error.message,'warning');return;}
  const existing=state.books.find(book=>book.sourceUrl && book.sourceUrl.split('#')[0]===url.split('#')[0]);
  if(existing){$('#library-url-status').textContent=`${existing.title} is already saved on this device.`;return existing;}
  ui.setBusy(button, true, "Importing…");
  const status = $("#library-url-status");
  $(".link-import-card").dataset.busy = "1";
  status.textContent = "Fetching and indexing this source…";
  $("#library-url-explore").disabled = true;
  try {
    const { url: finalUrl, file, inspected } = await downloadPublicLink(url);
    const saved=state.books.find(book=>book.sourceUrl?.split('#')[0]===finalUrl.split('#')[0]);
    if(saved){status.textContent=`${saved.title} is already saved on this device.`;return saved;}
    const fallbackTitle = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") || new URL(finalUrl).hostname;
    const meta = { title: inspected.title || fallbackTitle, subject: "Web import", fileName: file.name, sourceUrl: finalUrl };
    const index = await withNetworkDeadline(async importSignal => {
      const progress = event => { if (!importSignal.aborted) uploadProgress(event); };
      const result = inspected.kind === "pdf" ? await ingestPdf(file, meta, progress, importSignal) : ingestText(inspected.text, meta);
      importSignal.throwIfAborted();
      return result;
    }, { timeoutMs: 60000 });
    if (!index.chunks.length) throw new Error("That source does not contain enough readable text to index.");
    await db.saveBookIndex(index);
    await reloadIndexes();
    status.textContent = `${index.book.title} saved on this device and ready for offline study.`;
    $("#library-url-results").replaceChildren();
    input.value = "";
    $("#upload-progress").classList.add("hidden");
    renderBookScopes();
    renderLibrary();
    ui.showToast(`${index.book.title} imported. It remains labelled as a web source.`, "success", 5500);
    return index.book;
  } catch (error) {
    $("#upload-progress").classList.add("hidden");
    status.textContent = `${error.message || "Could not import that link."} Try Find book links for a portal, or download the PDF in your browser and upload it here.`;
    ui.showToast(error.message || "Could not import that link.", "warning", 6500);
  } finally { ui.setBusy(button, false); $("#library-url-explore").disabled = false; delete $(".link-import-card").dataset.busy; status.tabIndex = -1; status.focus(); }
}

async function handlePaste() {
  if($('#paste-submit').disabled || $('#upload-submit').disabled || $('.link-import-card')?.dataset.busy==='1'){ui.showToast('Wait for the current import to finish.','warning');return;}
  const raw = $("#paste-text").value.trim();
  if (raw.length < 40) {
    ui.showToast("Paste at least a paragraph of notes.", "warning");
    return;
  }
  if (new TextEncoder().encode(raw).length > 4 * 1024 * 1024) {
    ui.showToast("Notes are limited to 4 MB. Split the material into chapters first.", "warning");
    return;
  }
  const button = $("#paste-submit");
  ui.setBusy(button, true, "Indexing…");
  try {
    const index = ingestText(raw, {
      title: $("#paste-title").value.trim() || "Pasted notes",
      subject: "General",
      fileName: "pasted-notes.txt",
    });
    await db.saveBookIndex(index);
    await reloadIndexes();
    $("#paste-text").value = "";
    $("#paste-title").value = "";
    renderBookScopes();
    renderLibrary();
    ui.showToast("Notes added to your library.", "success");
  } catch (error) {
    ui.showToast(error.message, "error");
  } finally {
    ui.setBusy(button, false);
  }
}

async function handleBookAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const book = state.books.find((entry) => entry.id === button.dataset.bookId);
  if (!book) return;
  const action = button.dataset.action;
  if (action === "ask") {
    renderBookScopes();
    $("#ask-book-scope").value = book.id;
    setView("ask");
    $("#ask-input").focus();
  } else if (action === "quiz") {
    await prepareQuizFromText("", book.id);
  } else if (action === "read") {
    // No page in mind: the reader continues where this device stopped. A
    // citation passes its own page and is never affected by this.
    openReader({ book, pages: book.pages || [] });
  } else if (action === "delete") {
    const confirmed = await ui.confirmDialog({
      title: "Remove this book?",
      message: `${book.title} and its cached passages will be deleted from this device.`,
      confirmLabel: t("common.delete"),
      danger: true,
    });
    if (!confirmed) return;
    await db.deleteBook(book.id);
    if (state.paper?.questions.some((item) => item.source?.bookId === book.id)) {
      clearModelPaperPreview();
      $("#paper-status").textContent = "A source was removed. Build the paper again from the remaining documents.";
    }
    await reloadIndexes();
    renderBookScopes();
    renderLibrary();
    ui.showToast("Book removed.", "success");
  }
}

/* --------------------------------------------------------------- voice, viva */

/** What this browser can do, asked once and remembered for the tab. */
let voiceCache = null;
function voiceEnv() {
  if (!voiceCache) {
    voiceCache = voiceSupport({
      speechSynthesis: globalThis.speechSynthesis,
      SpeechRecognition: globalThis.SpeechRecognition,
      webkitSpeechRecognition: globalThis.webkitSpeechRecognition,
      online: typeof navigator === "undefined" ? true : navigator.onLine !== false,
    });
  }
  return voiceCache;
}

function sayText(text, { label = "" } = {}) {
  const env = voiceEnv();
  if (!env.speak) {
    ui.showToast(env.reason || "This browser cannot read aloud. Everything still works by typing.", "info", 6000);
    return false;
  }
  stopSpeaking();
  const result = speakText(text, {
    synth: env.synth,
    voices: availableVoices(env.synth),
    language: speechLanguage(state.settings.language),
  });
  if (!result.ok) {
    ui.showToast(result.reason === "empty" ? "There is nothing to read on this screen." : "Reading aloud did not start. Try again, or read the page yourself.", "info", 5000);
    return false;
  }
  if (label) ui.showToast(label, "info", 1800);
  return true;
}

function speakCurrentQuestion() {
  const question = state.quiz?.questions?.[state.quizIndex];
  if (!question) return;
  const options = question.type === "mcq" ? ` The options are: ${question.options.join(", ")}.` : "";
  sayText(`${examinerLine(question)}${options}`, { label: "Reading the question aloud." });
}

/**
 * One spoken answer, dropped into whichever box the question uses.
 * Speech is a shortcut for typing, never a replacement: on any failure the box
 * keeps its text and the student is told what happened.
 */
/**
 * Put a microphone failure where the student can read it and act on it.
 *
 * A toast disappears in five seconds and cannot carry a link. This notice stays
 * until it is fixed or dismissed, says which failure happened, and when the page
 * is inside a preview frame it offers the one action that works: open the app in
 * its own tab.
 */
function showVoiceHelp(problem) {
  const box = $("#voice-help");
  if (!box) {
    ui.showToast(problem.message, "info", 7000);
    return;
  }
  box.replaceChildren();
  box.appendChild(document.createTextNode(problem.message));
  if (problem.openTab) {
    const link = ui.element("a", "voice-help-link", "Open in a new tab ↗");
    link.href = location.href;
    link.target = "_blank";
    link.rel = "noopener";
    box.appendChild(link);
  }
  const close = ui.element("button", "voice-help-close", "Dismiss");
  close.type = "button";
  close.addEventListener("click", hideVoiceHelp);
  box.appendChild(close);
  box.classList.remove("hidden");
  box.dataset.code = problem.code;
}

function hideVoiceHelp() {
  const box = $("#voice-help");
  if (!box) return;
  box.classList.add("hidden");
  box.replaceChildren();
  delete box.dataset.code;
}

/**
 * Ask the browser what it thinks before blaming the student.
 *
 * Chrome reports a blocked frame and a refused permission with the same error
 * code, so the frame check comes first; the Permissions API, where it exists,
 * distinguishes a refusal the student made themselves.
 */
async function voiceProblem(error) {
  let permission = "";
  try {
    const status = await navigator.permissions?.query?.({ name: "microphone" });
    if (status?.state === "denied") permission = "denied";
  } catch {
    // Firefox and Safari do not expose the microphone here; carry on.
  }
  return microphoneProblem({ error: permission || error, framed: insideFrame(), permission });
}

async function dictateAnswer(button) {
  const env = voiceEnv();
  if (!env.listen) {
    ui.showToast(env.reason || listenMessage("unsupported"), "info", 6500);
    return;
  }
  const Recognition = env.Recognition;
  let recognition = null;
  try { recognition = new Recognition(); } catch { recognition = null; }
  if (!recognition) {
    showVoiceHelp(microphoneProblem({ error: "unsupported", framed: insideFrame() }));
    return;
  }
  const input = $("#quiz-question textarea.short-input") || $("#quiz-question input.fill-input");
  if (!input) {
    ui.showToast("This kind of question is answered by choosing an option, not by speaking.", "info", 5000);
    return;
  }
  const original = button.textContent;
  button.disabled = true;
  button.textContent = "Listening…";
  button.classList.add("listening");
  const { text, error } = await listenOnce({ recognition, language: speechLanguage(state.settings.language) });
  button.disabled = false;
  button.textContent = original;
  button.classList.remove("listening");
  if (text) {
    hideVoiceHelp();
    input.value = input.value ? `${input.value.trim()} ${text}` : text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
    return;
  }
  showVoiceHelp(await voiceProblem(error || "empty"));
}

async function dictateQuestion(button) {
  const env = voiceEnv();
  const input = $("#ask-input");
  if (!env.listen || !input) {
    ui.showToast(env.reason || listenMessage("unsupported"), "info", 6500);
    return;
  }
  let recognition = null;
  try { recognition = new (env.Recognition)(); } catch { recognition = null; }
  if (!recognition) {
    showVoiceHelp(microphoneProblem({ error: "unsupported", framed: insideFrame() }));
    return;
  }
  button.disabled = true;
  button.classList.add("listening");
  const { text, error } = await listenOnce({ recognition, language: speechLanguage(state.settings.language) });
  button.disabled = false;
  button.classList.remove("listening");
  if (text) {
    hideVoiceHelp();
    input.value = text;
    input.focus();
    return;
  }
  showVoiceHelp(await voiceProblem(error || "empty"));
}

/** The viva report card, built from the questions the examiner actually asked. */
/** The current mark for one answer, using the same rule as the final result. */
function currentAward(question, answer) {
  if (!String(answer || "").trim()) return 0;
  try {
    const single = makeQuiz({ questions: [question], type: question.type });
    const graded = gradeQuiz(single, { [question.id]: answer });
    return Number(graded.perQuestion?.[0]?.awarded) || 0;
  } catch {
    return 0;
  }
}

function vivaCard(report, quiz) {
  const card = ui.element("div", "card viva-card");
  card.appendChild(ui.element("span", "eyebrow", `VIVA · ${(quiz?.examName || "Oral practice").toUpperCase()}`));
  const head = ui.element("div", "viva-head");
  head.appendChild(ui.element("strong", "viva-marks", `${report.marks} / ${report.outOf}`));
  head.appendChild(ui.element("span", `viva-band band-${report.band.toLowerCase().replace(/\s+/g, "-")}`, report.band));
  card.appendChild(head);
  card.appendChild(ui.element("p", "hint", report.bandNote));

  if (report.strengths.length) {
    card.appendChild(ui.element("h4", "exam-subhead", "Answered well"));
    card.appendChild(ui.element("p", "viva-list", report.strengths.slice(0, 5).join(" · ")));
  }
  if (report.weaknesses.length) {
    card.appendChild(ui.element("h4", "exam-subhead", "Needs another sentence"));
    card.appendChild(ui.element("p", "viva-list", report.weaknesses.slice(0, 5).join(" · ")));
  }
  if (report.misconception) {
    card.appendChild(ui.element("h4", "exam-subhead", `Examiner's note${report.misconceptionTopic ? ` on ${report.misconceptionTopic}` : ""}`));
    card.appendChild(ui.element("p", "viva-note", report.misconception));
  }
  card.appendChild(ui.element("p", "viva-next", report.nextStep));
  card.appendChild(ui.element("p", "hint", report.honesty));
  return card;
}

/* ------------------------------------------------------------ starter shelf */

const STARTER_SHELF_FLAG = "starterShelfAdded";

/**
 * Add our own study pages to the library.
 *
 * These are the pages the app can always answer from, written for this project
 * so that nothing here depends on a publisher's permission. They are stored
 * exactly like a pasted note, which means a citation points at a real page a
 * student can open, and deleting them deletes them for good.
 */
async function installStarterShelf({ announce = true } = {}) {
  const books = shelfBooks();
  const existing = new Set(state.books.map((book) => book.id));
  let added = 0;
  let pages = 0;
  for (const book of books) {
    if (existing.has(book.id)) continue;
    const index = ingestText(shelfMarkdown(book), {
      id: book.id,
      title: book.title,
      subject: book.subject,
      grade: book.grade,
      board: "Starter pages",
      language: "English",
      fileName: "starter-pages.txt",
    });
    await db.saveBookIndex(index);
    added += 1;
    pages += index.book.pageCount;
  }
  await reloadIndexes();
  renderBookScopes();
  renderLibrary();
  if ($("#view-exam")?.classList.contains("active")) renderExamView();
  if (announce) {
    ui.showToast(
      added
        ? `Starter pages added: ${pages} pages across ${added} ${added === 1 ? "book" : "books"}. Replace them with your own books any time.`
        : "The starter pages are already in your library.",
      added ? "success" : "info",
      7000,
    );
  }
  return { added, pages };
}

/** On the first open only: a student should never meet an empty workspace. */
async function ensureStarterShelf() {
  try {
    if (await db.getSetting(STARTER_SHELF_FLAG, false)) return false;
    await db.setSetting(STARTER_SHELF_FLAG, true);
    if (state.indexes.length) return false;
    await installStarterShelf({ announce: false });
    return true;
  } catch (error) {
    console.error("[vignan-ai] starter pages", error);
    return false;
  }
}

async function removeStarterShelf() {
  const starter = state.books.filter((book) => isStarterBookId(book.id));
  if (!starter.length) return false;
  const confirmed = await ui.confirmDialog({
    title: "Remove the starter pages?",
    message: `This deletes ${starter.length} ${starter.length === 1 ? "book" : "books"} written for this project. Your own uploads, notes and results stay untouched.`,
    confirmLabel: "Remove them",
  });
  if (!confirmed) return false;
  for (const book of starter) {
    try { await db.deleteBook(book.id); } catch (error) { console.error(error); }
  }
  await reloadIndexes();
  renderBookScopes();
  renderLibrary();
  if ($("#view-exam")?.classList.contains("active")) renderExamView();
  ui.showToast("Starter pages removed. Add them again from Library whenever you want.", "info", 6000);
  return true;
}

function renderStarterCard() {
  const card = $("#starter-card");
  if (!card) return;
  const starter = state.books.filter((book) => isStarterBookId(book.id));
  const summary = shelfSummary();
  const status = $("#starter-status");
  const add = $("#starter-add");
  const remove = $("#starter-remove");
  if (starter.length) {
    const pages = starter.reduce((total, book) => total + (book.pageCount || 0), 0);
    card.classList.add("installed");
    if (status) status.textContent = `${starter.length} ${starter.length === 1 ? "book" : "books"} · ${pages} pages · written for this project`;
    if (add) add.hidden = true;
    if (remove) remove.hidden = false;
  } else {
    card.classList.remove("installed");
    if (status) status.textContent = `${summary.pages} pages across ${summary.books} subjects, ready in one click.`;
    if (add) add.hidden = false;
    if (remove) remove.hidden = true;
  }
}

/* ------------------------------------------------------------------ exams */

const EXAM_COUNTS = [5, 10, 15, 20];

/** Exam-practice choices the student made last, kept for this session. */
function examPreferences() {
  if (!state.exam) state.exam = { examId: EXAMS[0].id, mode: "mock", count: 10, vivaCount: 3, chapter: "", subjectId: "" };
  const exam = examByIdOrFirst(state.exam.examId);
  state.exam.examId = exam.id;
  if (!MODES.some((mode) => mode.id === state.exam.mode)) state.exam.mode = MODES[0].id;
  if (!EXAM_COUNTS.includes(Number(state.exam.count))) state.exam.count = 10;
  if (![3, 5].includes(Number(state.exam.vivaCount))) state.exam.vivaCount = 3;
  if (!state.exam.subjectId || !exam.subjects.some((subject) => subject.id === state.exam.subjectId)) {
    state.exam.subjectId = exam.subjects[0]?.id || "";
  }
  return state.exam;
}

let examCorpusCache = { key: null, text: "" };

/** Every page the student owns, lowercased. Cached until the library changes. */
function examCorpusText() {
  const key = state.indexes.map((index) => `${index.book?.id || "book"}:${index.book?.pages?.length || 0}`).join("|");
  if (examCorpusCache.key === key) return examCorpusCache.text;
  const parts = [];
  // Four million characters is far more than a school library, and it keeps
  // this scan from stalling a phone when a student has added many PDFs.
  let budget = 4000000;
  for (const index of state.indexes) {
    for (const page of index.book?.pages || []) {
      const text = String(page.text || "").trim();
      if (!text) continue;
      parts.push(text);
      budget -= text.length;
      if (budget <= 0) break;
    }
    if (budget <= 0) break;
  }
  examCorpusCache = { key, text: parts.join("\n").toLowerCase() };
  return examCorpusCache.text;
}

function examCoverage(exam) {
  return syllabusCoverage(exam, examCorpusText());
}

/** "+4 right, -1 wrong", in the exam's own units. */
function markingLine(exam) {
  const marking = exam.marking || {};
  const right = Number(marking.correct) || 0;
  const wrong = Number(marking.wrong) || 0;
  if (wrong < 0) return `+${right} for a right answer, ${wrong} for a wrong one. Leaving it blank costs nothing.`;
  return `+${right} for a right answer, no negative marking.`;
}

/** Chapters already present in the student's pages come first. */
function chapterQueue(subject, coverage) {
  const covered = coverage.present.filter((entry) => entry.subjectId === subject.id).map((entry) => entry.chapter);
  const rest = (subject.chapters || []).filter((chapter) => !covered.includes(chapter));
  return [...covered, ...rest];
}

function subjectForChapter(exam, chapter) {
  return (exam.subjects || []).find((subject) => (subject.chapters || []).includes(chapter)) || exam.subjects[0];
}

/**
 * Questions for one chapter, written by the same offline engine as every other
 * quiz in the app, then tagged with the exam subject so marking can be exact.
 */
function examChapterQuestions(exam, { chapter, subjectId, count, type = "mcq" }) {
  const { hits } = retrieveChapter(chapter, state.indexes, { topK: Math.max(10, count * 4) });
  if (!hits.length) return [];
  const quiz = generateQuiz({
    hits,
    topic: chapter,
    count,
    type,
    difficulty: "medium",
    timed: false,
    secondsPerQuestion: 45,
    language: state.settings.language,
  });
  return quiz.questions.map((question) => ({ ...question, examId: exam.id, subjectId, chapter }));
}

/** A mock paper: subjects in the exam's own proportion, questions across chapters. */
function buildExamMock(exam, count) {
  const coverage = examCoverage(exam);
  const questions = [];
  for (const row of blueprint(exam, count)) {
    const subject = exam.subjects.find((entry) => entry.id === row.subjectId);
    if (!subject) continue;
    let taken = 0;
    let attempts = 0;
    for (const chapter of chapterQueue(subject, coverage)) {
      if (taken >= row.count || questions.length >= count) break;
      if (attempts >= row.count * 6) break;
      attempts += 1;
      const batch = examChapterQuestions(exam, { chapter, subjectId: subject.id, count: row.count - taken });
      for (const question of batch) {
        if (taken >= row.count || questions.length >= count) break;
        questions.push(question);
        taken += 1;
      }
    }
  }
  return questions;
}

function buildExamDrill(exam, chapter, count) {
  const subject = subjectForChapter(exam, chapter);
  return examChapterQuestions(exam, { chapter, subjectId: subject?.id || "general", count });
}

/**
 * A viva asks the student to explain, so the examiner hands over a sentence from
 * the student's own page and asks for it in their own words. One sentence per
 * page keeps the questions varied, and every one carries its citation.
 */
function buildExamViva(exam, chapter, count) {
  const subject = subjectForChapter(exam, chapter);
  const { hits } = retrieveChapter(chapter, state.indexes, { topK: Math.max(8, count * 3) });
  const rows = [];
  for (const hit of hits) {
    if (rows.length >= count) break;
    const usable = splitSentences(String(hit.text || ""))
      .map((line) => line.replace(/\s+/g, " ").trim())
      .filter((line) => line.split(/\s+/).filter(Boolean).length >= 10 && line.length <= 260);
    // A chapter can be one page long, so take a few sentences from each page
    // rather than one; the examiner still never repeats a sentence.
    for (const sentence of usable.slice(0, 3)) {
      if (rows.length >= count) break;
      rows.push({
        sentence,
        topic: hit.section || chapter,
        source: {
          bookId: hit.bookId,
          chunkId: hit.chunkId,
          title: hit.title,
          page: hit.page,
          section: hit.section,
          sourceUrl: hit.sourceUrl || "",
          quote: sentence,
        },
      });
    }
  }
  const questions = vivaQuestionsFromSentences(rows, { count });
  return questions.map((question) => ({ ...question, examId: exam.id, subjectId: subject?.id || "general", chapter }));
}

function examQuizFrom(exam, mode, questions) {
  const timed = mode === "mock";
  // A mock is paced at the real paper's rate, so a ten-question set takes as
  // long per question as the actual exam allows - that is the lesson.
  const perQuestion = timed
    ? Math.max(20, Math.round(paceSeconds(exam, questions.length) / Math.max(1, questions.length)))
    : 45;
  const bookIds = [...new Set(questions.map((question) => question.source?.bookId).filter(Boolean))];
  const quiz = makeQuiz({
    questions,
    topic: mode === "drill" ? questions[0]?.chapter || exam.name : exam.name,
    bookIds,
    type: "mcq",
    difficulty: "medium",
    timed,
    secondsPerQuestion: perQuestion,
    generatedBy: "offline",
    hits: [],
  });
  quiz.title = mode === "drill" ? `${quiz.topic} - ${exam.name} drill` : `${exam.name} mock test`;
  quiz.examId = exam.id;
  quiz.examMode = mode;
  quiz.examName = exam.name;
  if (mode === "viva") {
    quiz.viva = true;
    quiz.title = `${exam.name} viva - ${questions[0]?.chapter || "mixed"}`;
  }
  return quiz;
}

async function startExamSession(options = {}) {
  const preferences = examPreferences();
  const exam = examByIdOrFirst(options.examId || preferences.examId);
  const mode = options.mode === "drill" ? "drill" : options.mode === "viva" ? "viva" : "mock";
  const count = clamp(Number(options.count || preferences.count) || 10, 3, 40);
  const chapter = String(options.chapter || preferences.chapter || "").trim();

  if (!state.indexes.length) {
    const message = "Add a textbook or your notes in Library first - every question here comes from your own pages.";
    ui.showToast(message, "warning", 6500);
    return { ok: false, message };
  }
  if ((mode === "drill" || mode === "viva") && !chapter) {
    const message = mode === "viva" ? "Choose the chapter the examiner should ask about." : "Choose the chapter you want to drill.";
    ui.showToast(message, "warning");
    return { ok: false, message };
  }

  const button = $("#exam-start");
  if (button) ui.setBusy(button, true, "Building the paper…");
  try {
    const questions = mode === "drill"
      ? buildExamDrill(exam, chapter, count)
      : mode === "viva"
        ? buildExamViva(exam, chapter, count)
        : buildExamMock(exam, count);
    if (!questions.length) {
      const message = `No usable pages were found for ${mode === "drill" ? chapter : exam.name} in your library. Add more of the chapter, then try again.`;
      ui.showToast(message, "warning", 7000);
      return { ok: false, message };
    }
    const quiz = examQuizFrom(exam, mode, questions);
    state.quiz = quiz;
    state.quizContext = null;
    state.quizResponses = {};
    state.quizIndex = 0;
    state.result = null;
    $("#quiz-topic-title").textContent = quiz.title;
    $("#quiz-run-note").textContent = `${quiz.questions.length} ${quiz.questions.length === 1 ? "question" : "questions"} · ${
      mode === "mock" ? "exam pace, exam marking" : mode === "viva" ? "answer aloud or type, marked out of ten" : "untimed, no penalty"
    } · from your books`;
    setView("quiz");
    startQuizTimer();
    if (quiz.questions.length < count) {
      ui.showToast(`Your pages had enough material for ${quiz.questions.length} of the ${count} questions.`, "info", 6000);
    }
    return { ok: true, quiz };
  } catch (error) {
    console.error(error);
    const message = error?.message || "Could not build that paper.";
    ui.showToast(message, "error");
    return { ok: false, message };
  } finally {
    if (button) ui.setBusy(button, false);
  }
}

function examFactGrid(rows) {
  const grid = ui.element("div", "exam-facts");
  for (const [value, label] of rows) {
    const cell = ui.element("div", "exam-fact");
    cell.appendChild(ui.element("strong", "", String(value)));
    cell.appendChild(ui.element("span", "", label));
    grid.appendChild(cell);
  }
  return grid;
}

function examTab(active, label, onPick, title) {
  const tab = ui.element("button", `exam-tab${active ? " active" : ""}`, label);
  tab.type = "button";
  tab.setAttribute("aria-pressed", active ? "true" : "false");
  if (title) tab.title = title;
  tab.addEventListener("click", onPick);
  return tab;
}

function renderExamMock(preferences, exam, coverage) {
  const card = ui.element("div", "card exam-card");
  card.appendChild(ui.element("h3", "", `${exam.name} mock test`));
  card.appendChild(ui.element("p", "hint", "The real shape: the same subject split, the same marking and the real paper's pace per question."));
  card.appendChild(
    examFactGrid([
      [exam.questions, "questions in the real paper"],
      [exam.marks, "marks"],
      [`${exam.minutes} min`, "exam time"],
    ]),
  );
  card.appendChild(ui.element("p", "exam-marking", markingLine(exam)));

  const counts = ui.element("div", "exam-counts");
  counts.appendChild(ui.element("span", "exam-count-label", "Questions here"));
  for (const value of EXAM_COUNTS) {
    counts.appendChild(
      examTab(Number(preferences.count) === value, String(value), () => {
        preferences.count = value;
        renderExamView();
      }, `A ${value}-question set`),
    );
  }
  card.appendChild(counts);

  const split = ui.element("div", "exam-split");
  for (const row of blueprint(exam, preferences.count)) {
    const line = ui.element("div", "exam-split-row");
    line.appendChild(ui.element("span", "", row.name));
    line.appendChild(ui.element("strong", "", `${row.count} ${row.count === 1 ? "question" : "questions"}`));
    split.appendChild(line);
  }
  card.appendChild(split);
  card.appendChild(ui.element("p", "hint", `${pacingLine(exam, preferences.count)} ${paceLabel(exam)} at the real pace.`));

  const actions = ui.element("div", "exam-actions");
  const start = ui.element("button", "button primary", "Start mock test");
  start.type = "button";
  start.id = "exam-start";
  start.addEventListener("click", () => void startExamSession({ mode: "mock", examId: exam.id }));
  actions.appendChild(start);
  if (!state.indexes.length) {
    const shelf = ui.element("button", "button ghost small", "Add the starter pages");
    shelf.type = "button";
    shelf.addEventListener("click", async () => {
      ui.setBusy(shelf, true, "Adding pages…");
      try {
        await installStarterShelf();
        renderExamView();
      } finally {
        ui.setBusy(shelf, false);
      }
    });
    actions.appendChild(shelf);
  } else if (!coverage.covered) {
    actions.appendChild(ui.element("span", "hint", "Nothing in your library matches this syllabus yet, so the paper may come up short."));
  }
  card.appendChild(actions);
  return card;
}

function renderExamDrill(preferences, exam, coverage) {
  const card = ui.element("div", "card exam-card");
  card.appendChild(ui.element("h3", "", `${exam.name} chapter drill`));
  card.appendChild(ui.element("p", "hint", "One chapter, untimed, no penalty. For the day you learn something, not the day you test yourself."));

  const subject = exam.subjects.find((entry) => entry.id === preferences.subjectId) || exam.subjects[0];
  const grid = ui.element("div", "exam-selects");

  const subjectLabel = ui.element("label", "");
  subjectLabel.appendChild(ui.element("span", "", "Subject"));
  const subjectSelect = document.createElement("select");
  subjectSelect.id = "exam-subject";
  for (const entry of exam.subjects) {
    const option = document.createElement("option");
    option.value = entry.id;
    option.textContent = entry.name;
    option.selected = entry.id === subject.id;
    subjectSelect.appendChild(option);
  }
  subjectSelect.addEventListener("change", () => {
    preferences.subjectId = subjectSelect.value;
    const next = exam.subjects.find((entry) => entry.id === subjectSelect.value);
    preferences.chapter = next?.chapters?.[0] || "";
    renderExamView();
  });
  subjectLabel.appendChild(subjectSelect);
  grid.appendChild(subjectLabel);

  const coveredHere = new Set(
    coverage.present.filter((entry) => entry.subjectId === subject.id).map((entry) => entry.chapter),
  );
  const chapters = subject.chapters || [];
  const chosen = chapters.includes(preferences.chapter) ? preferences.chapter : chapters[0] || "";
  preferences.chapter = chosen;

  const chapterLabel = ui.element("label", "");
  chapterLabel.appendChild(ui.element("span", "", "Chapter"));
  const chapterSelect = document.createElement("select");
  chapterSelect.id = "exam-chapter";
  for (const chapter of chapters) {
    const option = document.createElement("option");
    option.value = chapter;
    option.textContent = coveredHere.has(chapter) ? `${chapter} - in your library` : chapter;
    option.selected = chapter === chosen;
    chapterSelect.appendChild(option);
  }
  chapterSelect.addEventListener("change", () => {
    preferences.chapter = chapterSelect.value;
    renderExamView();
  });
  chapterLabel.appendChild(chapterSelect);
  grid.appendChild(chapterLabel);
  card.appendChild(grid);

  const counts = ui.element("div", "exam-counts");
  counts.appendChild(ui.element("span", "exam-count-label", "Questions"));
  for (const value of [5, 10]) {
    counts.appendChild(
      examTab(Number(preferences.count) === value, String(value), () => {
        preferences.count = value;
        renderExamView();
      }, `A ${value}-question drill`),
    );
  }
  card.appendChild(counts);
  card.appendChild(
    ui.element(
      "p",
      "hint",
      coveredHere.has(chosen)
        ? "This chapter is in your library, so the drill will be grounded in your own pages."
        : "This chapter is not in your library yet. Add its pages in Library and the drill fills in.",
    ),
  );

  const actions = ui.element("div", "exam-actions");
  const start = ui.element("button", "button primary", "Start drill");
  start.type = "button";
  start.id = "exam-start";
  start.addEventListener("click", () =>
    void startExamSession({ mode: "drill", examId: exam.id, chapter: preferences.chapter, count: preferences.count }),
  );
  actions.appendChild(start);
  card.appendChild(actions);
  return card;
}

function renderExamViva(preferences, exam, coverage) {
  const card = ui.element("div", "card exam-card");
  card.appendChild(ui.element("h3", "", `${exam.name} viva`));
  card.appendChild(ui.element("p", "hint", "An examiner asks about one chapter. Explain out loud or type it; the answer is marked out of ten, and the examiner names what went wrong instead of only saying so."));

  const subject = exam.subjects.find((entry) => entry.id === preferences.subjectId) || exam.subjects[0];
  const grid = ui.element("div", "exam-selects");

  const subjectLabel = ui.element("label", "");
  subjectLabel.appendChild(ui.element("span", "", "Subject"));
  const subjectSelect = document.createElement("select");
  for (const entry of exam.subjects) {
    const option = document.createElement("option");
    option.value = entry.id;
    option.textContent = entry.name;
    option.selected = entry.id === subject.id;
    subjectSelect.appendChild(option);
  }
  subjectSelect.addEventListener("change", () => {
    preferences.subjectId = subjectSelect.value;
    const next = exam.subjects.find((entry) => entry.id === subjectSelect.value);
    preferences.chapter = next?.chapters?.[0] || "";
    renderExamView();
  });
  subjectLabel.appendChild(subjectSelect);
  grid.appendChild(subjectLabel);

  const coveredHere = new Set(coverage.present.filter((entry) => entry.subjectId === subject.id).map((entry) => entry.chapter));
  const chapters = subject.chapters || [];
  const chosen = chapters.includes(preferences.chapter) ? preferences.chapter : chapters[0] || "";
  preferences.chapter = chosen;
  const chapterLabel = ui.element("label", "");
  chapterLabel.appendChild(ui.element("span", "", "Chapter"));
  const chapterSelect = document.createElement("select");
  for (const chapter of chapters) {
    const option = document.createElement("option");
    option.value = chapter;
    option.textContent = coveredHere.has(chapter) ? `${chapter} - in your library` : chapter;
    option.selected = chapter === chosen;
    chapterSelect.appendChild(option);
  }
  chapterSelect.addEventListener("change", () => {
    preferences.chapter = chapterSelect.value;
    renderExamView();
  });
  chapterLabel.appendChild(chapterSelect);
  grid.appendChild(chapterLabel);
  card.appendChild(grid);

  const counts = ui.element("div", "exam-counts");
  counts.appendChild(ui.element("span", "exam-count-label", "Questions"));
  for (const value of [3, 5]) {
    counts.appendChild(examTab(Number(preferences.vivaCount) === value, String(value), () => {
      preferences.vivaCount = value;
      renderExamView();
    }, `A ${value}-question viva`));
  }
  card.appendChild(counts);

  const env = voiceEnv();
  card.appendChild(
    ui.element(
      "p",
      "hint",
      env.speak && env.listen
        ? "This browser can read the questions aloud and take a spoken answer. Both are optional; every question can be typed."
        : env.speak
          ? "This browser can read the questions aloud. Spoken answers are not available here, so type them."
          : "Type the answers here. This browser cannot read aloud or listen; the marking is the same either way.",
    ),
  );

  const actions = ui.element("div", "exam-actions");
  const start = ui.element("button", "button primary", "Start viva");
  start.type = "button";
  start.id = "exam-start";
  start.addEventListener("click", () =>
    void startExamSession({ mode: "viva", examId: exam.id, chapter: preferences.chapter, count: preferences.vivaCount }),
  );
  actions.appendChild(start);
  card.appendChild(actions);
  return card;
}

function renderExamCoverage(preferences, exam, coverage) {
  const card = ui.element("div", "card exam-card");
  card.appendChild(ui.element("h3", "", `${exam.name} syllabus coverage`));
  card.appendChild(
    ui.element(
      "p",
      "hint",
      state.indexes.length
        ? `${coverage.covered} of ${coverage.total} chapters of this syllabus are already answered by your own pages. The rest need a book before a question about them can be honest.`
        : "Your library is empty. Add a chapter in Library and this fills in from your own pages.",
    ),
  );

  const headline = ui.element("div", "exam-coverage-head");
  headline.appendChild(ui.element("strong", "exam-coverage-value", `${coverage.percent}%`));
  headline.appendChild(ui.element("span", "hint", `${coverage.covered} of ${coverage.total} chapters covered`));
  card.appendChild(headline);
  const meter = ui.element("div", "meter");
  const fill = ui.element("span", "");
  fill.style.width = `${coverage.percent}%`;
  meter.appendChild(fill);
  card.appendChild(meter);

  for (const row of coverage.bySubject) {
    if (!row.total) continue;
    const line = ui.element("div", "topic-bar");
    line.appendChild(ui.element("span", "", row.name));
    const bar = ui.element("div", "meter");
    const barFill = ui.element("span", "");
    barFill.style.width = `${row.percent}%`;
    bar.appendChild(barFill);
    line.appendChild(bar);
    line.appendChild(ui.element("span", "", `${row.covered}/${row.total}`));
    card.appendChild(line);
  }

  const mastery = topicMastery(state.results).map((entry) => ({ topic: entry.topic, accuracy: entry.percent }));
  const suggestions = nextUp({ exam, coverage, mastery, limit: 3 });
  if (suggestions.length) {
    card.appendChild(ui.element("h4", "exam-subhead", "Study next"));
    const list = ui.element("div", "exam-next");
    for (const entry of suggestions) {
      const row = ui.element("div", "exam-next-row");
      const copy = ui.element("div", "exam-next-copy");
      copy.appendChild(ui.element("strong", "", entry.chapter));
      copy.appendChild(ui.element("span", "hint", `${entry.subjectName} · ${entry.reason}`));
      row.appendChild(copy);
      const drill = ui.element("button", "button ghost small", "Drill");
      drill.type = "button";
      drill.addEventListener("click", () => {
        preferences.mode = "drill";
        preferences.subjectId = entry.subjectId;
        preferences.chapter = entry.chapter;
        renderExamView();
      });
      row.appendChild(drill);
      list.appendChild(row);
    }
    card.appendChild(list);
  }

  if (coverage.missing.length) {
    card.appendChild(ui.element("h4", "exam-subhead", "Not in your library yet"));
    const list = ui.element("div", "exam-missing");
    const shown = coverage.missing.slice(0, 12);
    for (const entry of shown) {
      list.appendChild(ui.element("span", "exam-missing-item", `${entry.chapter} · ${entry.subjectName}`));
    }
    card.appendChild(list);
    if (coverage.missing.length > shown.length) {
      card.appendChild(ui.element("p", "hint", `and ${coverage.missing.length - shown.length} more chapters.`));
    }
  }
  return card;
}

function renderExamView() {
  const root = $("#exam-panel");
  if (!root) return;
  const preferences = examPreferences();
  const exam = examByIdOrFirst(preferences.examId);
  const coverage = examCoverage(exam);
  root.replaceChildren();

  const packs = ui.element("div", "exam-packs");
  for (const pack of EXAMS) {
    packs.appendChild(
      examTab(pack.id === exam.id, pack.name, () => {
        preferences.examId = pack.id;
        preferences.chapter = "";
        preferences.subjectId = "";
        renderExamView();
      }, pack.full || pack.name),
    );
  }
  root.appendChild(packs);

  const modes = ui.element("div", "exam-tabs");
  for (const mode of MODES) {
    modes.appendChild(
      examTab(mode.id === preferences.mode, mode.name, () => {
        preferences.mode = mode.id;
        renderExamView();
      }, mode.line),
    );
  }
  root.appendChild(modes);

  if (preferences.mode === "coverage") root.appendChild(renderExamCoverage(preferences, exam, coverage));
  else if (preferences.mode === "drill") root.appendChild(renderExamDrill(preferences, exam, coverage));
  else if (preferences.mode === "viva") root.appendChild(renderExamViva(preferences, exam, coverage));
  else root.appendChild(renderExamMock(preferences, exam, coverage));

  const note = document.createElement("details");
  note.className = "exam-note";
  const summary = document.createElement("summary");
  summary.textContent = "Where these numbers come from";
  note.appendChild(summary);
  const body = ui.element("div", "");
  body.appendChild(
    ui.element(
      "p",
      "",
      "Counts, timing and marking are the pattern published by the exam body. Questions are never downloaded: each one is written from a page you added, so the citation points at your own book.",
    ),
  );
  body.appendChild(
    ui.element(
      "p",
      "",
      "No previous-year papers, coaching material or textbook scans are stored or fetched here. Patterns change - check the official page before you rely on them.",
    ),
  );
  const official = OFFICIAL[exam.id];
  if (official) {
    const link = ui.element("a", "text-button", `${exam.name} official page`);
    link.href = official;
    link.target = "_blank";
    link.rel = "noreferrer noopener";
    body.appendChild(link);
  }
  if (exam.check) body.appendChild(ui.element("p", "hint", exam.check));
  note.appendChild(body);
  root.appendChild(note);
}

function examResultCard(entry) {
  const card = ui.element("div", "card exam-result");
  card.appendChild(ui.element("span", "eyebrow", `EXAM MARKING · ${entry.name.toUpperCase()}`));
  card.appendChild(ui.element("h3", "", `${entry.score.marks} / ${entry.score.maxMarks} marks`));
  card.appendChild(
    examFactGrid([
      [entry.score.correct, "right"],
      [entry.score.wrong, "wrong"],
      [entry.score.skipped, "left blank"],
    ]),
  );
  card.appendChild(
    ui.element(
      "p",
      "hint",
      entry.score.negativeMarking
        ? "Negative marking was applied exactly as the exam applies it."
        : "This exam has no negative marking, so an attempt never costs you.",
    ),
  );
  card.appendChild(ui.element("p", "exam-advice", entry.advice));
  const actions = ui.element("div", "exam-actions");
  const back = ui.element("button", "button ghost small", "Back to exam practice");
  back.type = "button";
  back.addEventListener("click", () => setView("exam"));
  actions.appendChild(back);
  card.appendChild(actions);
  return card;
}

/* ------------------------------------------------------------------- quiz */

async function generateQuizHandler(options = {}) {
  const topic = $("#quiz-topic").value.trim();
  const bookIds = scopeIds("#quiz-book-scope");
  const count = clamp(Number($("#quiz-count").value) || 5, 3, 10);
  const type = $("#quiz-type").value;
  const difficulty = $("#quiz-difficulty").value;
  const timed = $("#quiz-timed").value === "yes";
  const useModel = $("#quiz-use-model").checked;
  const button = $("#quiz-generate");
  ui.setBusy(button, true, "Writing questions…");

  try {
    const context = state.quizContext;
    const usingAnswer = context && topic === context.topic && $("#quiz-book-scope").value === context.bookScope;
    let retrieval;
    if (usingAnswer) {
      const hits = citedHitsFromLibrary(context.sources);
      if (!hits.length) {
        const message = "Those cited pages are no longer in your library. Choose another book or topic.";
        ui.showToast(message, "warning", 6500);
        return { ok: false, message };
      }
      retrieval = { hits, reason: "answer-sources" };
    } else {
      retrieval = retrieveChapter(topic, state.indexes, { topK: Math.max(12, count * 2), bookIds });
    }
    if (!retrieval.hits.length) {
      const message = topicSearchMessage(retrieval.reason);
      ui.showToast(message, "warning", 6500);
      return { ok: false, message };
    }
    let quiz = null;
    let engine = "offline";
    if (useModel && state.settings.routing.quiz !== "offline") {
      try {
        const questions = await generateQuizWithModel({
          topic,
          hits: retrieval.hits,
          count,
          type,
          difficulty,
          settings: state.settings,
        });
        if (questions.length) {
          quiz = makeQuiz({
            questions,
            topic,
            bookIds,
            type,
            difficulty,
            timed,
            secondsPerQuestion: 45,
            generatedBy: "model",
            hits: retrieval.hits,
          });
          engine = "model";
        }
      } catch (error) {
        ui.showToast(`AI writer unavailable — offline quiz used. ${error.message}`, "warning");
        showKeyExhaustedToast(error);
      }
    }
    if (!quiz) {
      quiz = generateQuiz({
        hits: retrieval.hits,
        topic,
        count,
        type,
        difficulty,
        timed,
        secondsPerQuestion: 45,
        bookIds,
        language: state.settings.language,
      });
    }
    if (!quiz.questions.length) {
      const message = "Not enough readable text was found for a quiz.";
      ui.showToast(message, "warning");
      return { ok: false, message };
    }
    if (options.guard && (state.quiz !== options.guard.quiz || state.result !== options.guard.result || state.quizSubmitting)) {
      const message = "The current quiz changed while questions were being written. Your current work was kept; please try again.";
      ui.showToast(message, "warning", 6500);
      return { ok: false, message };
    }
    state.quiz = quiz;
    state.quizResponses = {};
    state.quizIndex = 0;
    state.result = null;
    $("#quiz-setup").classList.add("hidden");
    $("#quiz-results").classList.add("hidden");
    $("#quiz-runner").classList.remove("hidden");
    $("#quiz-topic-title").textContent = quiz.title;
    // The model router may have fallen back to another provider; this API
    // returns questions, not the final route, so do not mislabel the writer.
    $("#quiz-run-note").textContent = `${quiz.questions.length} ${quiz.questions.length === 1 ? "question" : "questions"} · ${engine === "model" ? "AI writer · from your books" : "Bolt · from your books"}`;
    if (quiz.questions.length < count) ui.showToast(`Found enough material for ${quiz.questions.length} of the ${count} requested questions.`, "info", 5000);
    startQuizTimer();
    renderQuizQuestion();
    return { ok: true, quiz, hits: retrieval.hits };
  } catch (error) {
    console.error(error);
    const message = error.message || "Could not generate the quiz.";
    ui.showToast(message, "error");
    return { ok: false, message };
  } finally {
    ui.setBusy(button, false);
  }
}

function renderQuizState() {
  if (state.result) {
    $("#quiz-setup").classList.add("hidden");
    $("#quiz-runner").classList.add("hidden");
    $("#quiz-results").classList.remove("hidden");
    renderQuizResults(state.result);
  } else if (state.quiz) {
    $("#quiz-setup").classList.add("hidden");
    $("#quiz-results").classList.add("hidden");
    $("#quiz-runner").classList.remove("hidden");
    renderQuizQuestion();
  } else {
    $("#quiz-setup").classList.remove("hidden");
    $("#quiz-runner").classList.add("hidden");
    $("#quiz-results").classList.add("hidden");
  }
  renderQuizEngineNote();
}

function renderQuizQuestion() {
  const quiz = state.quiz;
  if (!quiz) return;
  const total = quiz.questions.length;
  state.quizIndex = clamp(state.quizIndex, 0, total - 1);
  const question = quiz.questions[state.quizIndex];
  $("#quiz-progress-label").textContent = `${t("quiz.question")} ${state.quizIndex + 1} ${t("common.of") || "of"} ${total}`;
  $("#quiz-progress-bar").style.width = `${((state.quizIndex + 1) / total) * 100}%`;
  const container = $("#quiz-question");
  container.replaceChildren();
  container.appendChild(
    ui.element(
      "div",
      "question-type",
      `${question.type === "mcq" ? "Multiple choice" : question.type === "fill" ? "Fill in the blank" : "Short answer"} · ${question.topic || "General"}`,
    ),
  );
  if (quiz.viva) {
    container.appendChild(ui.element("div", "question-prompt viva-prompt", examinerLine(question)));
  } else {
    container.appendChild(ui.element("div", "question-prompt", question.prompt));
  }

  const voiceRow = ui.element("div", "question-voice");
  const env = voiceEnv();
  if (env.speak) {
    const read = ui.element("button", "question-voice-button", "Read aloud");
    read.type = "button";
    read.addEventListener("click", speakCurrentQuestion);
    voiceRow.appendChild(read);
  }
  if (env.listen && question.type !== "mcq" && (quiz.viva || question.type === "short" || question.type === "fill")) {
    const mic = ui.element("button", "question-voice-button mic", "Answer aloud");
    mic.type = "button";
    mic.setAttribute("aria-label", "Answer this question by speaking");
    mic.addEventListener("click", () => void dictateAnswer(mic));
    voiceRow.appendChild(mic);
  }
  if (voiceRow.childNodes.length) container.appendChild(voiceRow);

  const promptNode = container.querySelector('.question-prompt');
  promptNode.id = 'quiz-current-prompt'; promptNode.tabIndex = -1;
  const saved = state.quizResponses[question.id] || "";
  if (question.type === "mcq") {
    const options = ui.element("div", "options");
    options.setAttribute("role", "radiogroup"); options.setAttribute("aria-labelledby", "quiz-current-prompt");
    for (const [index, optionText] of question.options.entries()) {
      const label = ui.element("label", `option${saved === optionText ? " selected" : ""}`);
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `quiz-option-${question.id}`;
      radio.value = optionText;
      radio.checked = saved === optionText;
      radio.addEventListener("change", () => {
        saveQuizResponse(optionText);
        $$(".option", options).forEach((node) => node.classList.remove("selected"));
        label.classList.add("selected");
      });
      label.append(radio, ui.element("span", "", `${String.fromCharCode(65 + index)}. ${optionText}`));
      options.appendChild(label);
    }
    container.appendChild(options);
  } else if (question.type === "fill") {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "fill-input";
    input.placeholder = "Type the missing word or phrase";
    input.setAttribute("aria-labelledby", "quiz-current-prompt");
    input.value = saved;
    input.addEventListener("input", () => saveQuizResponse(input.value));
    container.appendChild(input);
  } else {
    const textarea = document.createElement("textarea");
    textarea.className = "short-input";
    textarea.placeholder = "Write your answer in your own words…";
    textarea.setAttribute("aria-labelledby", "quiz-current-prompt");
    textarea.value = saved;
    textarea.addEventListener("input", () => saveQuizResponse(textarea.value));
    container.appendChild(textarea);
  }
  if (quiz.viva) {
    // The probe updates as the student types or speaks, so a thin answer can be
    // repaired before it is marked. That is the point of a viva.
    const probeNode = ui.element("p", "viva-probe hidden", "");
    const refreshProbe = () => {
      const said = String(state.quizResponses[question.id] || "");
      const probe = probeFor({ question, answer: said, awarded: currentAward(question, said), probes: 0 });
      const line = probe && probe.kind !== "silent" ? probe.line : "";
      probeNode.textContent = line;
      probeNode.classList.toggle("hidden", !line);
    };
    refreshProbe();
    container.appendChild(probeNode);
    const box = container.querySelector(".short-input, .fill-input");
    box?.addEventListener("input", refreshProbe);
  }
  const source = ui.element("p", "hint", studySourceLabel(question.source));
  container.appendChild(source);

  const clear = ui.element('button', 'button ghost small', 'Clear this answer');
  clear.type = 'button'; clear.id = 'quiz-clear-answer';
  clear.addEventListener('click', () => { delete state.quizResponses[question.id]; renderQuizQuestion(); $('#quiz-current-prompt').focus(); });
  container.append(clear);
  updateQuizAnswerStatus();
  $("#quiz-prev").disabled = state.quizIndex === 0;
  const last = state.quizIndex === total - 1;
  $("#quiz-next").classList.toggle("hidden", last);
  $("#quiz-submit").classList.toggle("hidden", !last);
}

function updateQuizAnswerStatus() {
  if (!state.quiz) return;
  const answered = state.quiz.questions.filter(q => String(state.quizResponses[q.id] || '').trim()).length;
  const summary = `${answered}/${state.quiz.questions.length} answered · You can change answers before submitting.`;
  if ($('#quiz-answer-status').textContent !== summary) $('#quiz-answer-status').textContent = summary;
  const clear = $('#quiz-clear-answer');
  if (clear) clear.disabled = !String(state.quizResponses[state.quiz.questions[state.quizIndex]?.id] || '').trim();
}

function saveQuizResponse(value) {
  const question = state.quiz?.questions[state.quizIndex];
  if (question) { state.quizResponses[question.id] = value; updateQuizAnswerStatus(); }
}

function startQuizTimer() {
  clearQuizTimer();
  const timer = $("#quiz-timer");
  if (!state.quiz?.timed) {
    timer.classList.add("hidden");
    return;
  }
  timer.classList.remove("hidden");
  const totalSeconds = state.quiz.questions.length * (state.quiz.secondsPerQuestion || 45);
  state.quizDeadline = Date.now() + totalSeconds * 1000;
  const update = () => {
    const remaining = Math.max(0, Math.ceil((state.quizDeadline - Date.now()) / 1000));
    timer.textContent = formatTime(remaining);
    timer.classList.toggle("urgent", remaining <= 30);
    if (remaining <= 0) {
      clearQuizTimer();
      ui.showToast("Time is up — submitting your quiz.", "warning");
      submitQuiz({ auto: true });
    }
  };
  update();
  state.quizTimer = setInterval(update, 250);
}

function clearQuizTimer() {
  if (state.quizTimer) clearInterval(state.quizTimer);
  state.quizTimer = null;
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

async function submitQuiz(options = {}) {
  if (!state.quiz || state.quizSubmitting || state.result) return;
  const quiz = state.quiz;
  const auto = options.auto === true;
  const unanswered = quiz.questions.filter((question) => !String(state.quizResponses[question.id] ?? "").trim()).length;
  if (!auto && unanswered) {
    state.quizSubmissionPrompt = true;
    const confirmed = await ui.confirmDialog({
      title: "Submit with unanswered questions?",
      message: `${unanswered} ${unanswered === 1 ? "question is" : "questions are"} blank and will receive no points.`,
      confirmLabel: "Submit anyway",
    });
    state.quizSubmissionPrompt = false;
    if (!confirmed || state.quiz !== quiz || state.quizSubmitting || state.result) return;
  }
  state.quizSubmitting = true;
  // A timed quiz can expire while the unanswered-question prompt is open.
  if (auto && state.quizSubmissionPrompt) ui.closeModal();
  clearQuizTimer();
  const button = $("#quiz-submit");
  ui.setBusy(button, true, "Grading…");
  try {
    let result = gradeQuiz(state.quiz, state.quizResponses);
    const hasShortWritten = result.perQuestion.some(
      (item) => item.question.type === "short" && item.submitted.trim().length > 2,
    );
    if (state.settings.routing.grade !== "offline" && hasShortWritten) {
      ui.showToast("A connected AI is reviewing the written answers…");
      for (const item of result.perQuestion) {
        if (item.question.type !== "short" || item.submitted.trim().length < 3) continue;
        try {
          const grade = await gradeShortWithModel({
            question: item.question,
            submitted: item.submitted,
            settings: state.settings,
          });
          if (grade) {
            item.awarded = grade.awarded;
            item.status = grade.awarded >= 1 ? "correct" : grade.awarded >= 0.5 ? "partial" : "wrong";
            item.feedback = grade.feedback;
          }
        } catch (error) {
          // Keep the deterministic grade if the AI grader is unavailable.
          showKeyExhaustedToast(error);
        }
      }
      result = recomputeResult(result);
    }
    if (quiz.viva) {
      const rows = result.perQuestion.map((item) => ({
        question: item.question,
        submitted: item.submitted,
        awarded: item.awarded,
      }));
      result.viva = vivaReport(rows);
    } else if (quiz.examId) {
      const exam = getExam(quiz.examId);
      if (exam) {
        const items = result.perQuestion.map((item) => ({
          subjectId: item.question.subjectId,
          status: item.awarded >= 1 ? "correct" : String(item.submitted || "").trim() ? "wrong" : "skipped",
        }));
        const score = scoreExam(exam, items);
        result.exam = {
          examId: exam.id,
          name: exam.name,
          mode: quiz.examMode || "mock",
          official: OFFICIAL[exam.id] || "",
          score,
          advice: examAdvice(exam, score),
        };
      }
    }
    result.profile = state.account?.username || state.settings.profile || "Student";
    state.result = result;
    state.studyProgress = recordResult(state.studyProgress, result, { profile: result.profile });
    writeStudyProgress(state.studyProgress);
    let savedLocally = state.storageMode !== "memory";
    try { await db.addResult(result); } catch (error) { savedLocally = false; console.error("Could not save quiz result", error); }
    state.results.unshift(result);
    renderQuizResults(result);
    renderProgress();
    $("#quiz-runner").classList.add("hidden");
    $("#quiz-results").classList.remove("hidden");
    ui.showToast(savedLocally ? `Quiz complete — ${result.percent}% · +${result.xp} XP` : `Quiz complete — ${result.percent}%. This result could not be saved on this device.`, savedLocally ? "success" : "warning", 6000);
    if (state.account && state.authAvailable) {
      syncProgress(result)
        .then(async (user) => {
          if (user) state.account = user;
          try {
            state.serverLeaderboard = await getLeaderboard();
          } catch {
            state.serverLeaderboard = [];
          }
          updateStatus();
          renderAccount();
        })
        .catch(() => ui.showToast(savedLocally ? "Your result is on this device, but its score could not be added to your account." : "The result is only in this tab, and its score could not be added to your account.", "warning", 6000));
    }
  } catch (error) {
    console.error(error);
    ui.showToast(error.message || "Could not grade the quiz.", "error");
  } finally {
    state.quizSubmitting = false;
    ui.setBusy(button, false);
  }
}

function renderQuizResults(result) {
  const root = $("#quiz-results");
  root.replaceChildren();

  const hero = ui.element("div", "card result-hero");
  const ring = ui.element("div", "score-ring");
  ring.style.setProperty("--percent", String(result.percent));
  ring.appendChild(ui.element("span", "", `${result.percent}%`));
  hero.appendChild(ring);
  hero.appendChild(ui.element("h2", "", t("quiz.resultsTitle")));
  hero.appendChild(
    ui.element(
      "p",
      "",
      `${Number(result.score).toFixed(Number.isInteger(result.score) ? 0 : 1)} / ${result.total} points · ${truncate(result.topic, 44)}`,
    ),
  );
  hero.appendChild(ui.element("p", "hint", streakMessage(state.studyProgress)));
  const card = ui.element("button", "result-edit-cta");
  card.type = "button";
  const cardIcon = ui.element("span", "result-edit-icon", "✳");
  cardIcon.setAttribute("aria-hidden", "true");
  const cardCopy = ui.element("span", "result-edit-copy");
  cardCopy.append(ui.element("strong", "", t("quiz.card")), ui.element("small", "", "Your score, remixed into a short video"));
  const cardArrow = ui.element("span", "result-edit-arrow", "↗");
  cardArrow.setAttribute("aria-hidden", "true");
  card.append(cardIcon, cardCopy, cardArrow);
  card.addEventListener("click", () => openPerformanceCard(result));
  hero.appendChild(card);
  const actions = ui.element("div", "result-actions");
  const newQuiz = ui.element("button", "button ghost small", t("quiz.newQuiz"));
  newQuiz.addEventListener("click", newQuizHandler);
  const canRetake = Boolean(state.quiz && state.quiz.id === result.quizId);
  const retake = ui.element("button", "button ghost small", canRetake ? t("quiz.retake") : "Practice this topic");
  retake.type = "button";
  retake.addEventListener("click", () => {
    if (canRetake) return retakeQuiz();
    newQuizHandler();
    $("#quiz-topic").value = result.topic === "Chapter quiz" ? "" : (result.topic || "");
    const bookId = result.perQuestion?.find((item) => item.question?.source?.bookId)?.question.source.bookId;
    if (bookId && [...$("#quiz-book-scope").options].some((option) => option.value === bookId)) $("#quiz-book-scope").value = bookId;
    $("#quiz-topic").focus();
  });
  actions.append(newQuiz, retake);
  if ((result.perQuestion || []).some((item) => item.question?.prompt && Number(item.awarded || 0) < 1)) {
    const reviseCards = ui.element("button", "button ghost small result-revise-cards", "Make cards from mistakes");
    reviseCards.type = "button";
    reviseCards.addEventListener("click", async () => {
      reviseCards.disabled = true;
      try { await reviewMistakes(result); } finally { reviseCards.disabled = false; }
    });
    actions.appendChild(reviseCards);
  }
  hero.appendChild(actions);
  root.appendChild(hero);
  if (result.viva) root.appendChild(vivaCard(result.viva, state.quiz));
  if (result.exam) root.appendChild(examResultCard(result.exam));

  const detail = ui.element("div", "result-detail");

  if (result.reviseList?.length) {
    const revise = ui.element("section", "card result-section");
    revise.appendChild(ui.element("h3", "", t("quiz.revise")));
    for (const item of result.reviseList.slice(0, 6)) {
      const box = ui.element("div", "revise-card");
      box.appendChild(ui.element("strong", "", `${item.topic} · ${item.title}, p. ${item.page}`));
      box.appendChild(ui.element("div", "", truncate(item.answer || item.quote, 160)));
      revise.appendChild(box);
    }
    detail.appendChild(revise);
  }

  const topics = ui.element("section", "card result-section");
  topics.appendChild(ui.element("h3", "", t("quiz.topicBreakdown")));
  for (const topic of result.topicBreakdown || []) {
    const row = ui.element("div", `topic-bar${topic.percent < 50 ? " low" : ""}`);
    row.appendChild(ui.element("span", "", truncate(topic.topic, 22)));
    const meter = ui.element("div", "meter");
    const fill = ui.element("span");
    fill.style.width = `${topic.percent}%`;
    meter.appendChild(fill);
    row.append(meter, ui.element("strong", "", `${topic.percent}%`));
    topics.appendChild(row);
  }
  detail.appendChild(topics);

  const review = ui.element("section", "card result-section");
  review.appendChild(ui.element("h3", "", t("quiz.perQuestion")));
  for (const [index, item] of (result.perQuestion || []).entries()) {
    const box = ui.element("div", "review-item");
    const top = ui.element("div", "review-top");
    top.appendChild(ui.element("span", `status-pill ${item.status}`, item.status));
    top.appendChild(ui.element("span", "review-prompt", `${index + 1}. ${truncate(item.question.prompt, 100)}`));
    box.appendChild(top);
    box.appendChild(ui.element("p", "", `Your answer: ${item.submitted || "(empty)"}`));
    box.appendChild(ui.element("p", "", `${item.feedback} Correct: ${truncate(item.correctText, 120)}`));
    const source = ui.element("button", "source-link", `${studySourceLabel(item.question.source)} ↗`);
    source.type = "button";
    source.addEventListener("click", () => openQuestionSource(item.question.source));
    box.appendChild(source);
    review.appendChild(box);
  }
  detail.appendChild(review);
  root.appendChild(detail);
}

function newQuizHandler() {
  clearQuizTimer();
  state.quizContext = null;
  state.quiz = null;
  state.result = null;
  state.quizResponses = {};
  state.quizIndex = 0;
  renderQuizState();
}

function retakeQuiz() {
  if (!state.quiz) return;
  state.result = null;
  state.quizResponses = {};
  state.quizIndex = 0;
  $("#quiz-results").classList.add("hidden");
  $("#quiz-setup").classList.add("hidden");
  $("#quiz-runner").classList.remove("hidden");
  startQuizTimer();
  renderQuizQuestion();
}

function openQuestionSource(source) {
  openSource(source);
}

/* ------------------------------------------------------- performance card */

function openPerformanceCard(result) {
  const share = {
    refCode: state.account?.refCode || "",
    link: state.account ? inviteLink(state.account.refCode) : "",
    username: state.account?.username || state.settings.profile || "Student",
  };
  openEditStudio({ result, progress: { ...state.studyProgress, current: currentStreak(state.studyProgress) }, profile: share.username, account: state.account, share });
}

/* ------------------------------------------------------------- flashcards */

let deckWriteQueue = Promise.resolve();

function syncActiveDeck() {
  const deck = activeDeck(state.studyDecks);
  state.flashcards = deck?.cards || [];
  state.flashProgress = deck?.progress || {};
}

function updateDeckStorageNote() {
  const note = $("#deck-storage-note");
  if (!note) return;
  note.textContent = state.storageMode === "memory"
    ? "Storage is blocked; these decks last only for this tab."
    : state.deckStorageError
      ? "The latest changes could not be saved and are only available in this tab."
      : "Cards and review dates stay on this device; they do not sync to your account.";
}

async function persistStudyDecks() {
  const snapshot = state.studyDecks;
  const write = deckWriteQueue.catch(() => {}).then(() => db.setSetting(STUDY_DECKS_KEY, snapshot));
  deckWriteQueue = write;
  try {
    await write;
    state.deckStorageError = false;
    updateDeckStorageNote();
    return true;
  } catch (error) {
    state.deckStorageError = true;
    updateDeckStorageNote();
    console.error("Could not save revision decks", error);
    ui.showToast("Your deck changes could not be saved; they are only available in this tab.", "warning", 7000);
    return false;
  }
}

async function saveNewDeck({ cards, topic = "", title = "", bookIds = [], originResultId = "" }) {
  const deck = makeStudyDeck({ cards, topic, title, bookIds, originResultId });
  state.studyDecks = addDeck(state.studyDecks, deck);
  syncActiveDeck();
  state.flashIndex = 0;
  state.flashFlipped = false;
  state.flashPracticeAll = false;
  $("#deck-create").open = false;
  renderFlashcards();
  renderStudyNext();
  const saved = await persistStudyDecks();
  return { deck, saved };
}

function openSavedDeck(deckId) {
  state.studyDecks = selectDeck(state.studyDecks, deckId);
  syncActiveDeck();
  state.flashIndex = 0;
  state.flashFlipped = false;
  state.flashPracticeAll = false;
  void persistStudyDecks();
  setView("flashcards");
}

async function reviewMistakes(result) {
  const cards = cardsFromMistakes(result);
  if (!cards.length) {
    ui.showToast("No missed questions to turn into cards yet.", "info");
    return;
  }
  const existing = state.studyDecks.decks.find((deck) => deck.originResultId && deck.originResultId === result.id);
  if (existing) {
    openSavedDeck(existing.id);
    ui.showToast("Opened your existing revision deck.", "info");
    return;
  }
  const { saved } = await saveNewDeck({
    cards,
    topic: result.topic || "Quiz review",
    title: `Revise: ${result.topic || "Quiz"}`,
    bookIds: cards.map((card) => card.source?.bookId).filter(Boolean),
    originResultId: result.id || "",
  });
  setView("flashcards");
  if (saved) ui.showToast(state.storageMode === "memory" ? "Revision cards are ready for this session." : "Missed questions saved as a revision deck.", "success");
}

async function generateFlashcardsHandler(options = {}) {
  const topic = typeof options.topic === "string" ? options.topic : $("#flash-topic").value.trim();
  const bookIds = Array.isArray(options.bookIds) ? options.bookIds : scopeIds("#flash-book-scope");
  const count = clamp(Number(options.count) || Number($("#flash-count").value) || 10, 3, 15);
  const useModel = $("#flash-use-model")?.checked !== false;
  const button = $("#flash-generate");
  ui.setBusy(button, true, "Writing cards…");
  try {
    const retrieval = Array.isArray(options.sources)
      ? { hits: citedHitsFromLibrary(options.sources), reason: "missing-cited-pages" }
      : retrieveChapter(topic, state.indexes, { topK: Math.max(12, count), bookIds });
    if (!retrieval.hits.length) {
      const message = retrieval.reason === "missing-cited-pages"
        ? "Those cited pages are no longer in your library. Choose another book or topic."
        : topicSearchMessage(retrieval.reason);
      ui.showToast(message, "warning", 6500);
      return { ok: false, message };
    }
    let cards = [];
    if (useModel && state.settings.routing.flashcards !== "offline" && retrieval.hits.length) {
      try {
        cards = await generateFlashcardsWithModel({
          topic,
          hits: retrieval.hits,
          count,
          settings: state.settings,
        });
      } catch (error) {
        ui.showToast(`AI writer unavailable — offline cards used. ${error.message}`, "warning");
        showKeyExhaustedToast(error);
      }
    }
    if (!cards.length) cards = buildFlashcards(retrieval.hits, count, { language: state.settings.language });
    if (!cards.length) {
      const message = "Not enough readable sentences for flashcards. Try another topic.";
      ui.showToast(message, "warning");
      return { ok: false, message };
    }
    const { saved } = await saveNewDeck({ cards, topic, bookIds: bookIds.length ? bookIds : retrieval.hits.map((hit) => hit.bookId) });
    if (saved) {
      const message = state.storageMode === "memory" ? "ready for this session" : "saved on this device";
      const fewer = cards.length < count ? ` (${cards.length} of ${count} requested)` : "";
      ui.showToast(`${cards.length} cited cards ${message}${fewer}.`, "success", 5000);
    }
    return { ok: true, cards, hits: retrieval.hits, saved };
  } catch (error) {
    console.error(error);
    const message = error.message || "Could not make flashcards.";
    ui.showToast(message, "error");
    return { ok: false, message };
  } finally {
    ui.setBusy(button, false);
  }
}

function renderFlashcards() {
  const area = $("#flashcard-area");
  const savedPanel = $("#saved-decks");
  const select = $("#flash-deck-select");
  const deck = activeDeck(state.studyDecks);
  savedPanel.hidden = !state.studyDecks.decks.length;
  // This panel starts hidden, so it must not remain transparent while waiting
  // for an IntersectionObserver after the first deck is created.
  savedPanel.classList.add("is-revealed");
  updateDeckStorageNote();
  select.replaceChildren();
  for (const entry of state.studyDecks.decks) {
    const dueCount = dueCards(entry.cards, entry.progress).length;
    select.appendChild(ui.option(entry.id, `${truncate(entry.title, 54)} · ${dueCount} due`, entry.id === deck?.id));
  }
  const stats = deckStats(state.flashcards, state.flashProgress);
  $("#deck-stats").textContent = deck ? `${stats.due} due · ${state.flashcards.length} cards` : "";
  area.replaceChildren();
  if (!state.flashcards.length) {
    area.appendChild(ui.emptyState("◇", "No decks yet", "Make a deck from a topic or turn quiz mistakes into cards."));
    return;
  }

  const due = dueCards(state.flashcards, state.flashProgress);
  if (!due.length && !state.flashPracticeAll) {
    const complete = ui.element("div", "card deck-complete");
    complete.appendChild(ui.element("span", "study-kicker", "NICE WORK"));
    complete.appendChild(ui.element("h3", "", "You're all caught up."));
    const nextDay = Object.values(state.flashProgress).map((item) => item?.due).filter(Boolean).sort()[0];
    complete.appendChild(ui.element("p", "", nextDay ? `Next review: ${nextDay}.` : "Your next review will appear here."));
    const practice = ui.element("button", "button ghost", "Practice anyway");
    practice.type = "button";
    practice.dataset.action = "practice-all";
    complete.appendChild(practice);
    complete.appendChild(ui.element("small", "", "Practice mode does not change your review schedule."));
    area.appendChild(complete);
    return;
  }

  state.flashDeck = state.flashPracticeAll ? state.flashcards : due;
  state.flashIndex = clamp(state.flashIndex, 0, state.flashDeck.length - 1);
  const card = state.flashDeck[state.flashIndex];
  const flashcard = ui.element("button", `flashcard${state.flashFlipped ? " flipped" : ""}`);
  flashcard.type = "button";
  flashcard.dataset.cardId = card.id;
  const inner = ui.element("div", "flashcard-inner");
  const front = ui.element("div", "flashcard-face flashcard-front");
  front.appendChild(ui.element("div", "flashcard-kicker", `Tap or press to reveal · ${state.flashIndex + 1}/${state.flashDeck.length}`));
  front.appendChild(ui.element("div", "flashcard-text", card.front));
  front.appendChild(ui.element("div", "flashcard-source", studySourceLabel(card.source)));
  const back = ui.element("div", "flashcard-face flashcard-back");
  const plainBack = card.back.replace(/\*\*(.*?)\*\*/g, "$1");
  back.appendChild(ui.element("div", "flashcard-kicker", "Answer · press to see question"));
  back.appendChild(ui.element("div", "flashcard-text", plainBack));
  inner.append(front, back);
  flashcard.appendChild(inner);
  area.appendChild(flashcard);

  const sourceButton = ui.element("button", "text-button deck-source", `Open ${studySourceLabel(card.source)} ↗`);
  sourceButton.type = "button";
  sourceButton.disabled = !card.source?.bookId;
  sourceButton.addEventListener("click", () => openQuestionSource(card.source));
  area.appendChild(sourceButton);

  const progress = ui.element("div", "deck-progress");
  const meter = ui.element("div", "meter");
  const fill = ui.element("span");
  fill.style.width = `${((state.flashIndex + 1) / state.flashDeck.length) * 100}%`;
  meter.appendChild(fill);
  progress.appendChild(meter);
  area.appendChild(progress);

  const controls = ui.element("div", "flash-controls");
  let again = null;
  let gotIt = null;
  if (state.flashPracticeAll) {
    const next = ui.element("button", "button primary", "Next card");
    next.type = "button";
    next.dataset.action = "practice-next";
    const backToDue = ui.element("button", "button ghost", "Back to schedule");
    backToDue.type = "button";
    backToDue.dataset.action = "practice-done";
    controls.append(next, backToDue, ui.element("span", "flash-hint", "Practice only · schedule unchanged"));
  } else {
    again = ui.element("button", "button ghost", t("flashcards.again"));
    again.type = "button";
    again.dataset.action = "again";
    again.dataset.cardId = card.id;
    gotIt = ui.element("button", "button primary", t("flashcards.gotIt"));
    gotIt.type = "button";
    gotIt.dataset.action = "got";
    gotIt.dataset.cardId = card.id;
    controls.append(again, gotIt, ui.element("span", "flash-hint", `${due.length} due · reveal, then rate your recall`));
  }
  area.appendChild(controls);

  function updateFlip() {
    flashcard.classList.toggle("flipped", state.flashFlipped);
    flashcard.setAttribute("aria-pressed", String(state.flashFlipped));
    front.setAttribute("aria-hidden", String(state.flashFlipped));
    back.setAttribute("aria-hidden", String(!state.flashFlipped));
    if (again) again.disabled = !state.flashFlipped;
    if (gotIt) gotIt.disabled = !state.flashFlipped;
  }
  flashcard.addEventListener("click", () => { state.flashFlipped = !state.flashFlipped; updateFlip(); });
  updateFlip();
}

function handleFlashAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "practice-all" || action === "practice-done") {
    state.flashPracticeAll = action === "practice-all";
    state.flashIndex = 0;
    state.flashFlipped = false;
    renderFlashcards();
    if (event.detail === 0) $(".flashcard, .deck-complete button", $("#flashcard-area"))?.focus({ preventScroll: true });
    return;
  }
  if (action === "practice-next") {
    state.flashIndex = (state.flashIndex + 1) % state.flashDeck.length;
    state.flashFlipped = false;
    renderFlashcards();
    if (event.detail === 0) $(".flashcard", $("#flashcard-area"))?.focus({ preventScroll: true });
    return;
  }
  if (!["again", "got"].includes(action) || !state.flashFlipped) return;
  const deck = activeDeck(state.studyDecks);
  const cardId = button.dataset.cardId;
  if (!deck || state.flashDeck[state.flashIndex]?.id !== cardId) return;
  const before = state.flashDeck;
  state.studyDecks = reviewDeck(state.studyDecks, deck.id, cardId, action === "got");
  syncActiveDeck();
  const after = dueCards(state.flashcards, state.flashProgress);
  state.flashIndex = nextReviewIndex(before, cardId, after);
  state.flashFlipped = false;
  renderFlashcards();
  renderStudyNext();
  void persistStudyDecks();
  if (event.detail === 0) $(".flashcard, .deck-complete button", $("#flashcard-area"))?.focus({ preventScroll: true });
}

async function deleteActiveDeck() {
  const deck = activeDeck(state.studyDecks);
  if (!deck) return;
  const confirmed = await ui.confirmDialog({
    title: "Delete this deck?",
    message: `“${deck.title}” and its review dates will be removed from this device. Your books and quiz results stay.`,
    confirmLabel: "Delete deck",
    danger: true,
  });
  if (!confirmed) return;
  state.studyDecks = removeDeck(state.studyDecks, deck.id);
  syncActiveDeck();
  state.flashIndex = 0;
  state.flashFlipped = false;
  state.flashPracticeAll = false;
  if (!state.studyDecks.decks.length) $("#deck-create").open = true;
  renderFlashcards();
  renderStudyNext();
  if (await persistStudyDecks()) ui.showToast("Deck deleted from this device.", "success");
}

/* --------------------------------------------------------------- progress */

/**
 * "Today's revision": up to three cited, actionable steps built from cards that
 * are due and topics that were weak in real quiz results. Nothing invented.
 */
function renderRevisionPlan() {
  const host = $("#revision-plan");
  if (!host) return;
  const decks = normalizeDeckCollection(state.studyDecks).decks;
  const today = localDay();
  const dueDeck = decks
    .map((deck) => ({ deck, count: dueCards(deck.cards, deck.progress, today).length }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)[0];
  const plan = buildRevisionPlan({
    mastery: topicMastery(state.results),
    dueCards: decks.reduce((sum, deck) => sum + dueCards(deck.cards, deck.progress, today).length, 0),
    totalCards: decks.reduce((sum, deck) => sum + deck.cards.length, 0),
    history: state.results,
    streak: currentStreak(state.studyProgress),
    today,
  });
  host.replaceChildren();
  for (const step of plan.steps) {
    const row = ui.element("div", "revision-step");
    row.appendChild(ui.element("span", "revision-step-time", `${step.minutes} min`));
    const copy = ui.element("div", "revision-step-copy");
    copy.appendChild(ui.element("strong", "", step.title));
    copy.appendChild(ui.element("small", "", step.detail));
    row.appendChild(copy);
    const go = ui.element("button", "button ghost small", "Start");
    go.type = "button";
    go.addEventListener("click", () => {
      if (step.action === "review-cards" && dueDeck) openSavedDeck(dueDeck.deck.id);
      else if (step.action === "quiz-topic") {
        setView("quiz");
        const topic = $("#quiz-topic");
        if (topic) {
          topic.value = step.topic || "";
          requestAnimationFrame(() => topic.focus({ preventScroll: false }));
        }
      } else if (step.action === "quiz-mixed") setView("quiz");
      else setView("library");
    });
    row.appendChild(go);
    host.appendChild(row);
  }
  const total = $("#revision-plan-total");
  if (total) total.textContent = plan.steps.length ? `${plan.headline} About ${plan.minutes} minutes in total.` : plan.headline;
  const copyButton = $("#revision-plan-copy");
  if (copyButton && !copyButton.dataset.wired) {
    copyButton.dataset.wired = "1";
    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(revisionPlanText(state.revisionPlan || plan));
        ui.showToast("Revision plan copied.", "success");
      } catch {
        ui.showToast("Copy is blocked in this browser.", "warning");
      }
    });
  }
  state.revisionPlan = plan;
}

function renderStudyNext() {
  renderRevisionPlan();
  const step = nextStudyStep(state.studyDecks, state.results);
  const copy = $("#study-next-copy");
  const action = $("#study-next-action");
  if (!copy || !action) return;
  action.disabled = false;
  if (step.kind === "due") {
    copy.textContent = `${step.count} ${step.count === 1 ? "card is" : "cards are"} ready for a quick review.`;
    action.textContent = "Review due cards  →";
    action.onclick = () => openSavedDeck(step.deckId);
  } else if (step.kind === "mistakes") {
    copy.textContent = `${step.count} ${step.count === 1 ? "question" : "questions"} from a recent quiz could use another look.`;
    action.textContent = "Make review cards  →";
    action.onclick = async () => {
      const result = state.results.find((entry) => entry.id === step.resultId);
      if (!result) return;
      action.disabled = true;
      try { await reviewMistakes(result); } finally { action.disabled = false; }
    };
  } else {
    copy.textContent = state.results.length ? "Keep your momentum going with a short quiz." : "Start with a short quiz from your books.";
    action.textContent = "Start a quiz  →";
    action.onclick = () => setView("quiz");
  }
}

async function openSavedQuizResult(result) {
  if (state.quizSubmitting) { ui.showToast("Please wait while your quiz is graded.", "info"); return; }
  if (state.quiz && !state.result) {
    const confirmed = await ui.confirmDialog({
      title: "Leave your current quiz?",
      message: "Opening a past result will discard this unfinished quiz.",
      confirmLabel: "Open past result",
    });
    if (!confirmed) return;
  }
  clearQuizTimer();
  state.quiz = null;
  state.quizResponses = {};
  state.quizIndex = 0;
  state.result = result;
  setView("quiz");
}


/** The focus card, shown only once a session has been finished. */
function focusCard() {
  const minutes = totalFocusMinutes();
  const history = readFocusHistory();
  if (!minutes) {
    return { label: "Focus", value: "—", sub: "Finish a focus session to count time here" };
  }
  const count = history.length;
  return {
    label: "Focus",
    value: `${minutes} min`,
    sub: `${count} ${count === 1 ? "session" : "sessions"} · ${history[0]?.interruptions || 0} interruptions last time`,
  };
}

function renderProgress() {
  renderStudyNext();
  const grid = $("#stat-grid");
  grid.replaceChildren();
  const streak = currentStreak(state.studyProgress);
  const cards = [
    { label: t("progress.streak"), value: `${streak} ${streak === 1 ? "day" : "days"}`, sub: streakMessage(state.studyProgress) },
    { label: t("progress.xp"), value: String(state.studyProgress.xp || 0), sub: `${state.studyProgress.best || 0} day best streak` },
    { label: t("progress.quizzes"), value: String(state.studyProgress.totalQuizzes || 0), sub: `${state.results.length} saved results` },
    { label: t("progress.accuracy"), value: `${accuracy(state.studyProgress)}%`, sub: `${state.studyProgress.totalCorrect || 0} / ${state.studyProgress.totalQuestions || 0} marks` },
    focusCard(),
  ];
  for (const item of cards) {
    const card = ui.element("div", "card stat-card");
    card.appendChild(ui.element("div", "stat-icon", "✦"));
    card.appendChild(ui.element("div", "stat-label", item.label));
    card.appendChild(ui.element("div", "stat-value", item.value));
    card.appendChild(ui.element("div", "hint", item.sub));
    grid.appendChild(card);
  }

  const mastery = $("#mastery-list");
  mastery.replaceChildren();
  const topics = topicMastery(state.results);
  if (!topics.length) mastery.appendChild(ui.element("p", "hint", "Finish a quiz to see which topics need revision."));
  for (const topic of topics) {
    const row = ui.element("div", "list-row");
    const main = ui.element("div", "list-row-main");
    main.appendChild(ui.element("strong", "", topic.topic));
    const meter = ui.element("div", "meter");
    const fill = ui.element("span");
    fill.style.width = `${topic.percent}%`;
    meter.appendChild(fill);
    main.appendChild(meter);
    row.append(main, ui.element("span", "list-row-value", `${topic.percent}%`));
    mastery.appendChild(row);
  }

  const board = $("#leaderboard-list");
  board.replaceChildren();
  const ranks = leaderboard(state.results);
  if (!ranks.length) board.appendChild(ui.element("p", "hint", "No scores yet. Finish a quiz to join the local board."));
  ranks.forEach((entry, index) => {
    const row = ui.element("div", "list-row");
    row.appendChild(ui.element("div", "rank", String(index + 1)));
    const main = ui.element("div", "list-row-main");
    main.appendChild(ui.element("strong", "", entry.name));
    main.appendChild(ui.element("span", "", `${entry.quizzes} quizzes · ${entry.xp} XP · avg ${entry.average}%`));
    row.append(main, ui.element("span", "list-row-value", `${entry.best}%`));
    board.appendChild(row);
  });

  const recent = $("#recent-results");
  recent.replaceChildren();
  if (!state.results.length) recent.appendChild(ui.element("p", "hint", "Your recent quiz results will appear here."));
  for (const result of state.results.slice(0, 8)) {
    const row = ui.element("div", "list-row");
    row.appendChild(ui.element("div", "rank", "✓"));
    const main = ui.element("div", "list-row-main");
    main.appendChild(ui.element("strong", "", truncate(result.topic || "Chapter quiz", 48)));
    main.appendChild(ui.element("span", "", `${formatDate(result.date)} · ${result.profile || "Student"}`));
    const score = ui.element("span", "list-row-value", `${result.percent}%`);
    const review = ui.element("button", "button ghost small recent-review", "Review");
    review.type = "button";
    review.setAttribute("aria-label", `Review result: ${result.topic || "Chapter quiz"}, ${result.percent}%`);
    review.addEventListener("click", () => openSavedQuizResult(result));
    row.append(main, score, review);
    recent.appendChild(row);
  }
  $("#profile-name").value = state.settings.profile || "Student";
}

async function saveProfile() {
  state.settings.profile = ($("#profile-name").value || "Student").trim().slice(0, 32) || "Student";
  await saveSettings();
  updateStatus();
  renderProgress();
  ui.showToast("Profile name saved.", "success");
}

async function resetProgressHandler() {
  if (state.quizSubmitting) { ui.showToast("Please wait while your quiz is graded.", "info"); return; }
  const confirmed = await ui.confirmDialog({
    title: "Reset study progress?",
    message: "This clears streaks, XP and saved quiz results on this device. Your books and flashcard decks stay.",
    confirmLabel: "Reset progress",
    danger: true,
  });
  if (!confirmed) return;
  state.studyProgress = resetProgress();
  await db.clearResults();
  state.results = [];
  state.result = null;
  state.quiz = null;
  state.quizContext = null;
  clearQuizTimer();
  renderProgress();
  renderQuizState();
  ui.showToast("Local progress reset. Your squad account stats stay on the server.", "success");
}

/* --------------------------------------------------------------- settings */

let lastKeyToastAt = 0;
function showKeyExhaustedToast(error) {
  if (error?.code !== "ALL_KEYS_EXHAUSTED" && !error?.needStudentKeys) return;
  const now = Date.now();
  if (now - lastKeyToastAt < 60_000) return;
  lastKeyToastAt = now;
  ui.showToast(
    "All school AI keys are exhausted. Add your own in Settings → Your own API keys, or keep using offline answers.",
    "warning",
    9000,
  );
}

function renderSettings() {
  renderRecoveryStatus();
  if ($("#settings-auto-recovery")) $("#settings-auto-recovery").checked = state.settings.autoRecovery !== false;
  renderStyleTiles();
  setSettingsTab(state.settingsTab || "appearance");
  renderRoutingTable();
  renderProviderEditor();
  renderWebSettings();
  renderAppearanceSettings();
  renderStorageSummary();
  renderLocalAISettings();
  renderFreeAPILinks();
  renderStudentKeySettings();
  syncAdvancedSettingsButton();
  updateStatus();
  if (!state.localStatusRequested) {
    state.localStatusRequested = true;
    refreshLocalAIStatus(state.settings.localAIModel).catch(() => {});
  }
}

function renderLocalAISettings() {
  const select = $("#local-model-select");
  if (!select) return;
  select.replaceChildren();
  for (const model of LOCAL_MODELS) {
    const label = `${model.label} · ${model.download} · ${model.device}`;
    select.appendChild(ui.option(model.id, label, model.id === state.settings.localAIModel));
  }
  select.value = state.settings.localAIModel || DEFAULT_LOCAL_MODEL_ID;
  const snapshot = getLocalAIState();
  $("#local-recommended").value = localModelLabel(snapshot.recommendedModelId);
  $("#local-device-info").value = snapshot.webgpuReady
    ? `WebGPU + Worker ready${snapshot.capabilities.deviceMemory ? ` · ~${snapshot.capabilities.deviceMemory} GB` : ""}`
    : "WebGPU or Worker unavailable";
  renderLocalAIStatus(snapshot);
}

function renderLocalAIStatus(snapshot = state.localAI) {
  if (!snapshot) return;
  const chip = $("#local-ai-chip");
  if (chip) {
    chip.textContent = snapshot.ready
      ? "Model ready"
      : snapshot.status === "loading" || snapshot.status === "retrying" || snapshot.status === "generating"
        ? "Working…"
        : snapshot.webgpuReady
          ? "WebGPU ready"
          : "Fallback mode";
    chip.classList.toggle("online", snapshot.ready);
    chip.classList.toggle("warning", !snapshot.webgpuReady && !snapshot.ready);
  }
  const status = $("#local-ai-status");
  if (status) status.textContent = localAIStatusText(snapshot);
  const progressBar = $("#local-progress-bar");
  if (progressBar) progressBar.style.width = `${Math.round((snapshot.progress || 0) * 100)}%`;
  const progressText = $("#local-progress-text");
  if (progressText) progressText.textContent = snapshot.progressText || "Local model status will appear here.";
  const cacheInfo = $("#local-cache-info");
  if (cacheInfo) {
    cacheInfo.value = snapshot.cachedModels.length
      ? `Cached: ${snapshot.cachedModels.map((id) => localModelLabel(id)).join(", ")}`
      : "No model cached yet — first download needs internet";
  }
  const engineModel = $("#engine-model");
  if (engineModel) {
    engineModel.textContent = snapshot.ready
      ? snapshot.modelLabel
      : snapshot.cachedModels.length
        ? "Model cached"
        : "Offline extractive";
  }
  const engineDetail = $("#engine-detail");
  if (engineDetail) engineDetail.textContent = localAIStatusText(snapshot);
  const card = $("#local-engine-card");
  if (card) card.classList.toggle("ready", snapshot.ready);
}

function renderFreeAPILinks() {
  const warning = $("#free-api-warning");
  if (warning) warning.textContent = FREE_API_WARNING;
  const grid = $("#free-api-links");
  if (!grid) return;
  grid.replaceChildren();
  for (const provider of FREE_API_PROVIDERS) {
    const link = ui.element("a", "key-card");
    link.href = provider.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const nickname = provider.nickname || provider.name;
    const specialty = provider.specialty || provider.free;
    link.dataset.nickname = nickname;
    link.dataset.specialty = specialty;
    link.setAttribute("aria-label", `Open ${nickname} key page in a new tab`);
    const head = ui.element("div", "key-card-head");
    head.appendChild(ui.element("strong", "", nickname));
    const badge = ui.element("span", `key-badge${provider.local ? " local" : provider.recommended ? " recommended" : ""}`,
      provider.local ? "KEYLESS" : provider.recommended ? "START HERE" : "FREE TIER");
    head.appendChild(badge);
    link.appendChild(head);
    link.appendChild(ui.element("span", "key-specialty", specialty));
    link.appendChild(ui.element("p", "key-free", provider.free));
    const meta = ui.element("div", "key-meta");
    meta.appendChild(ui.element("code", "", provider.model));
    meta.appendChild(ui.element("code", "", provider.env));
    link.appendChild(meta);
    link.appendChild(ui.element("span", "key-cta", provider.local ? "Open local model guide ↗" : "Create my own key ↗"));
    grid.appendChild(link);
  }
}

function selectedStudentProvider() {
  return STUDENT_KEY_PROVIDERS.find((provider) => provider.id === state.studentKeyProvider) || STUDENT_KEY_PROVIDERS[0];
}

function renderStudentKeySummary() {
  const container = $("#student-key-summary");
  const chip = $("#student-key-chip");
  const summary = studentKeySummary(state.settings);
  if (chip) {
    chip.textContent = !summary.enabled
      ? "Paused"
      : summary.keys
        ? `${summary.keys} local key${summary.keys === 1 ? "" : "s"}`
        : "Local only";
  }
  if (!container) return;
  container.replaceChildren();
  if (!summary.keys) {
    container.appendChild(ui.element("span", "vault-empty", "No student keys saved on this device yet."));
    return;
  }
  for (const entry of summary.entries.filter((item) => item.count > 0)) {
    const badge = ui.element("span", "vault-chip");
    badge.appendChild(ui.element("strong", "", entry.label));
    badge.appendChild(ui.element("span", "", `${entry.count} key${entry.count === 1 ? "" : "s"}`));
    container.appendChild(badge);
  }
}

function renderStudentKeySettings() {
  const select = $("#student-provider-select");
  const provider = selectedStudentProvider();
  if (!select || !provider) return;
  select.replaceChildren();
  for (const item of STUDENT_KEY_PROVIDERS) {
    select.appendChild(ui.option(item.id, aiOptionLabel(item), item.id === provider.id));
  }
  select.value = provider.id;
  const vault = cleanStudentKeyVault(state.settings.studentKeys);
  const entry = vault[provider.id];
  $("#student-provider-endpoint").value = entry.endpoint;
  $("#student-provider-model").value = entry.model;
  $("#student-provider-keys").value = entry.keys.join("\n");
  $("#student-key-enabled").checked = state.settings.studentKeyFallback !== false;
  const cooldown = Math.round((state.serverHealth?.keyPool?.cooldownMs || 60_000) / 1000);
  $("#student-key-status").textContent =
    "Keys are tried one by one after the Render pool. A rate-limited key is paused for about " +
    `${cooldown}s. Keys never appear in exports, leaderboards or account data.`;
  renderStudentKeySummary();
}

function handleStudentProviderChange(event) {
  state.studentKeyProvider = event.target.value;
  renderStudentKeySettings();
}

async function handleStudentKeyToggle(event) {
  state.settings.studentKeyFallback = event.target.checked;
  await saveSettings();
  renderStudentKeySummary();
  renderStorageSummary();
  ui.showToast(
    state.settings.studentKeyFallback
      ? "Your keys will be used only after Render keys are exhausted."
      : "Student key fallback paused. Your saved keys remain on this device.",
    "success",
  );
}

async function saveStudentKeys() {
  const provider = selectedStudentProvider();
  if (!provider) return;
  const vault = cleanStudentKeyVault(state.settings.studentKeys);
  vault[provider.id] = {
    endpoint: cleanStudentEndpoint($("#student-provider-endpoint").value, provider.endpoint),
    model: $("#student-provider-model").value.trim().slice(0, 120) || provider.model,
    keys: parseApiKeys($("#student-provider-keys").value)
      .map((key) => key.slice(0, 512))
      .slice(0, 12),
  };
  state.settings.studentKeys = vault;
  state.settings.studentKeyFallback = $("#student-key-enabled").checked;
  await saveSettings();
  renderStudentKeySettings();
  renderStorageSummary();
  $("#student-key-status").textContent = `Saved ${vault[provider.id].keys.length} key(s) for ${provider.label} on this device only.`;
  ui.showToast("Student keys saved locally. They are excluded from exports.", "success");
}

async function clearStudentKeys() {
  const provider = selectedStudentProvider();
  if (!provider) return;
  const confirmed = await ui.confirmDialog({
    title: "Clear your saved keys?",
    message: `This removes all saved ${provider.label} API keys from this browser. Your account, books and progress are not affected.`,
    confirmLabel: "Clear keys",
    danger: true,
  });
  if (!confirmed) return;
  const vault = cleanStudentKeyVault(state.settings.studentKeys);
  vault[provider.id].keys = [];
  state.settings.studentKeys = vault;
  await saveSettings();
  renderStudentKeySettings();
  renderStorageSummary();
  $("#student-key-status").textContent = `No saved keys remain for ${provider.label}.`;
  ui.showToast("Student keys cleared from this device.", "success");
}

async function testStudentKeys(event) {
  const provider = selectedStudentProvider();
  const keys = parseApiKeys($("#student-provider-keys").value);
  if (!provider || !keys.length) {
    ui.showToast("Paste at least one API key before testing.", "warning");
    return;
  }
  const vault = cleanStudentKeyVault(state.settings.studentKeys);
  vault[provider.id] = {
    endpoint: cleanStudentEndpoint($("#student-provider-endpoint").value, provider.endpoint),
    model: $("#student-provider-model").value.trim().slice(0, 120) || provider.model,
    keys: keys.map((key) => key.slice(0, 512)).slice(0, 12),
  };
  const draft = normalizeSettings({
    ...state.settings,
    studentKeyFallback: true,
    studentKeys: vault,
    activeProvider: "server",
  });
  const button = event.currentTarget;
  const status = $("#student-key-status");
  ui.setBusy(button, true, "Testing…");
  status.textContent = "Testing your keys through this site's /api/ai proxy…";
  try {
    const reply = await testModel(draft, "server", { forceStudentKeys: true });
    status.textContent = `Success. ${provider.label} replied: ${reply}`;
    ui.showToast("Your student key works.", "success");
  } catch (error) {
    status.textContent = `Test failed: ${error.message}`;
    ui.showToast(`Student key test failed: ${error.message}`, "error", 7000);
    showKeyExhaustedToast(error);
  } finally {
    ui.setBusy(button, false);
  }
}

function renderRoutingTable() {
  const table = $("#routing-table");
  table.replaceChildren();
  for (const task of TASKS) {
    const row = ui.element("div", "routing-row");
    const info = ui.element("div", "routing-task");
    info.appendChild(ui.element("strong", "", task.label));
    info.appendChild(ui.element("span", "", task.help));
    const select = document.createElement("select");
    select.dataset.task = task.id;
    select.appendChild(ui.option("offline", "Offline engine (private)", state.settings.routing[task.id] === "offline"));
    for (const provider of providerList()) {
      select.appendChild(ui.option(provider.id, aiOptionLabel(provider), state.settings.routing[task.id] === provider.id));
    }
    select.value = state.settings.routing[task.id] || "offline";
    row.append(info, select);
    table.appendChild(row);
  }
}

function renderProviderEditor() {
  const select = $("#provider-select");
  select.replaceChildren();
  for (const provider of providerList()) {
    select.appendChild(ui.option(provider.id, aiOptionLabel(provider), provider.id === state.settings.activeProvider));
  }
  select.value = state.settings.activeProvider;
  const config = providerConfig(state.settings);
  $("#provider-endpoint").value = config.endpoint || "";
  $("#provider-model").value = config.model || "";
  $("#provider-key").value = (config.apiKeys?.length ? config.apiKeys : parseApiKeys(config.apiKey)).join("\n");
  const definition = PROVIDERS[state.settings.activeProvider];
  const isWebLLM = definition?.kind === "webllm";
  $("#provider-endpoint").disabled = isWebLLM;
  $("#provider-key").disabled = isWebLLM;
  $("#provider-description").textContent = `${definition?.description || ""}${
    isWebLLM
      ? " Choose and download the model in the Real local model panel above."
      : definition?.needsKey
        ? " Paste one or more keys (comma/newline separated); Vignan rotates to the next key on quota errors. For production, prefer the local server proxy so keys never reach student browsers."
        : " No API key is needed for local/private providers."
  }`;

  const fallback = $("#fallback-provider");
  fallback.replaceChildren();
  fallback.appendChild(ui.option("offline", "Offline engine", state.settings.fallback === "offline"));
  for (const provider of providerList()) {
    fallback.appendChild(ui.option(provider.id, aiOptionLabel(provider), provider.id === state.settings.fallback));
  }
  fallback.value = state.settings.fallback || "offline";
}

function renderWebChoice() {
  const enabled = Boolean(state.settings.webEnabled);
  $("#settings-web-enabled").checked = enabled;
  $("#ask-web-fallback").checked = enabled && !state.settings.offlineMode;
  const label = state.settings.offlineMode
    ? (state.settings.language === "en" ? "Off — offline mode" : t("ask.webOff"))
    : t(enabled ? "ask.webOn" : "ask.webOff");
  $("#web-search-state").textContent = label;
  $("#settings-web-state").textContent = label;
}

let webPreferenceWrites = Promise.resolve();
async function setWebChoice(enabled) {
  state.settings.webEnabled = enabled;
  if (enabled && state.settings.webMode === "custom" && !state.settings.searchEndpoint) {
    state.settings.webMode = "server";
    $("#settings-web-mode").value = "server";
    ui.showToast("Using the built-in search because no custom search source was set.", "info");
  }
  renderWebChoice();
  try {
    webPreferenceWrites = webPreferenceWrites.catch(() => {}).then(() => saveSettings());
    await webPreferenceWrites;
    void renderStorageSummary();
  } catch {
    ui.showToast("That web preference could not be saved; it applies only to this session.", "warning");
  }
}

/**
 * The address and password fields only mean anything for a custom service.
 *
 * They used to be on screen permanently, which is how a student ended up looking
 * at "Endpoint with {q} placeholder" and a URL full of braces in a Settings card
 * they had no reason to open. A field that cannot do anything should not be
 * visible; when it can, it explains itself in one sentence.
 */
function syncCustomSearchFields() {
  const mode = $("#settings-web-mode")?.value || "server";
  const fields = $("#web-custom-fields");
  if (fields) fields.hidden = mode !== "custom";
}

/**
 * The offline mode row, its note, and the web switch it overrides.
 *
 * The switch is left visible and its own value is kept, so turning offline mode
 * off restores the student's real preference instead of silently rewriting it.
 */
function renderOfflineMode() {
  const toggle = $("#offline-mode");
  const on = Boolean(state.settings.offlineMode);
  if (toggle) toggle.checked = on;
  const note = $("#offline-mode-note");
  if (note) {
    note.textContent = on ? OFFLINE_MODE_NOTE : "Off. The app uses the network when it helps: web fallback, friends and the leaderboard.";
    note.classList.toggle("on", on);
  }
  const chip = $("#offline-mode-chip");
  if (chip) {
    chip.hidden = !on;
    chip.textContent = "Offline mode";
  }
  const web = $("#ask-web-fallback");
  if (web) {
    web.disabled = on;
    web.setAttribute("aria-disabled", String(on));
  }
  const webSetting = $("#settings-web-enabled");
  if (webSetting) {
    webSetting.disabled = on;
    webSetting.setAttribute("aria-disabled", String(on));
  }
  const help = $("#web-search-help");
  if (help) {
    if (on) help.textContent = "Offline mode is on, so questions never leave this device. Turn it off in Settings to use outside search.";
  }
  updateOfflineChip();
}

async function setOfflineModeOn(on) {
  state.settings.offlineMode = Boolean(on);
  setOfflineMode(Boolean(on));
  renderOfflineMode();
  renderWebChoice();
  updateStatus();
  try {
    await saveSettings();
  } catch {
    ui.showToast("Offline mode could not be saved; it applies to this session.", "warning");
  }
  ui.showToast(
    on
      ? "Offline mode is on: answers come from this device only, and nothing leaves the device."
      : "Offline mode is off: outside search, friends and the leaderboard are available again.",
    on ? "success" : "info",
    5200,
  );
}

function renderWebSettings() {
  renderWebChoice();
  renderOfflineMode();
  $("#settings-web-mode").value = state.settings.webMode;
  $("#settings-web-endpoint").value = state.settings.searchEndpoint || "";
  $("#settings-web-token").value = state.settings.searchToken || "";
  syncCustomSearchFields();
}

/** Build the grouped language picker from the catalogue (33 languages). */
function renderLanguageOptions() {
  const select = $("#settings-language");
  if (!select) return;
  const selected = state.settings.language;
  select.replaceChildren();
  for (const group of languageGroups()) {
    const optgroup = document.createElement("optgroup");
    optgroup.label = t(group.labelKey);
    if (!t(group.labelKey) || t(group.labelKey) === group.labelKey) optgroup.label = group.label;
    for (const language of group.languages) {
      const option = document.createElement("option");
      option.value = language.code;
      option.textContent = languageLabel(language.code);
      option.lang = language.code;
      if (language.dir === "rtl") option.dir = "rtl";
      optgroup.appendChild(option);
    }
    select.appendChild(optgroup);
  }
  select.value = selected;
  renderLanguageGrid();
  const name = languageName(state.settings.language, { native: true });
  const chip = $("#language-chip");
  if (chip) chip.textContent = name;
  const answers = $("#language-answers");
  if (answers) answers.textContent = t("settings.answersIn", { language: name });
}

let languageFilterText = "";

/** Does a language match what was typed? Native name, English name or code. */
// The search rule lives in languages.js so the app and the tests run the same
// code. It used to be copied into the test, which is how "francais" stayed
// unable to find Français for two releases.
function matchesLanguageFilter(language, term) {
  return matchesLanguageQuery(language.code, term);
}

/**
 * Thirty-three languages as a screen of tiles, not a dropdown.
 *
 * Each tile leads with a character from the language's own script, because that
 * is what a student recognises from across the room; the native name sits under
 * it and the English name under that for anyone searching in English. The hidden
 * <select> stays as the single source of truth for the current language and for
 * keyboard and screen-reader users, and the tiles are the same choice, visible.
 */
function renderLanguageGrid() {
  const host = $("#language-grid");
  if (!host) return;
  host.replaceChildren();
  let shown = 0;
  for (const group of languageGroups()) {
    const visible = group.languages.filter((language) => matchesLanguageFilter(language, languageFilterText));
    if (!visible.length) continue;
    shown += visible.length;
    const labelKey = t(group.labelKey);
    const section = ui.element("div", "language-group");
    section.appendChild(ui.element("span", "eyebrow", labelKey && labelKey !== group.labelKey ? labelKey : group.label));
    const tiles = ui.element("div", "language-tiles");
    for (const language of visible) {
      const meta = languageMeta(language.code);
      const active = state.settings.language === language.code;
      const tile = ui.element("button", `language-tile${active ? " active" : ""}`);
      tile.type = "button";
      // A picker where exactly one is chosen behaves as a set of toggle buttons:
      // each one is reachable with Tab and says whether it is the current choice.
      tile.setAttribute("aria-pressed", active ? "true" : "false");
      tile.dataset.language = language.code;
      tile.lang = language.code;
      // The tile shows two scripts, so its accessible name has to spell out
      // both; "తెలుగు" alone is not a language name to an English screen reader.
      // Whether it is the current one is already carried by aria-pressed, which
      // is the state a screen reader announces — no English word needed.
      tile.setAttribute("aria-label", languageLabel(language.code));
      if (meta.dir === "rtl") tile.dir = "rtl";
      tile.title = languageLabel(language.code);
      // Unique on the whole board: "EN" and "ES", not two tiles both reading "E".
      const glyph = languageGlyphFor(language.code);
      tile.appendChild(ui.element("span", `language-glyph${[...glyph].length > 1 ? " wide" : ""}`, glyph));
      tile.appendChild(ui.element("span", "language-name", meta.native));
      if (meta.name && meta.name !== meta.native) tile.appendChild(ui.element("span", "language-latin", meta.name));
      tile.addEventListener("click", () => {
        const select = $("#settings-language");
        if (!select) return;
        if (select.value === language.code) {
          // Tapping the tile you already have used to do nothing at all, which
          // reads as a broken button. Say what is already true instead.
          ui.showToast(t("settings.languageAlready", { language: meta.native }), "info", 2200);
          return;
        }
        select.value = language.code;
        void handleLanguageChange();
      });
      tiles.appendChild(tile);
    }
    section.appendChild(tiles);
    host.appendChild(section);
  }
  // The total comes from the catalogue, never from a number typed into a
  // sentence: the placeholder, the counter and the empty state all agree.
  const total = LANGUAGE_CATALOGUE.length;
  if (!shown) {
    const empty = ui.element("div", "language-empty");
    empty.appendChild(ui.element("p", "", t("settings.languageEmpty", { term: languageFilterText.trim(), count: total })));
    // Telling someone to clear the box is not the same as letting them.
    const showAll = ui.element("button", "button ghost small", t("settings.languageShowAll", { count: total }));
    showAll.type = "button";
    showAll.addEventListener("click", () => {
      languageFilterText = "";
      if ($("#language-filter")) $("#language-filter").value = "";
      renderLanguageGrid();
      $("#language-filter")?.focus({ preventScroll: true });
    });
    empty.appendChild(showAll);
    host.appendChild(empty);
  }
  const count = $("#language-count");
  if (count) {
    count.textContent = shown === total
      ? t("settings.languageCount", { count: total })
      : t("settings.languageCountFiltered", { shown, total });
  }
  const filter = $("#language-filter");
  const placeholder = t("settings.languageFilterPlaceholder", { count: total });
  if (filter && filter.placeholder !== placeholder) filter.placeholder = placeholder;
  const totals = $("#language-count");
  if (totals) totals.dataset.empty = shown ? "no" : "yes";
}

async function handleLanguageChange() {
  const select = $("#settings-language");
  if (!select) return;
  state.settings.language = select.value;
  setLanguage(state.settings.language);
  await saveSettings();
  renderAll();
  renderLanguageOptions();
  ui.showToast(t("settings.answersIn", { language: languageName(state.settings.language, { native: true }) }), "success", 4000);
}

function renderAppearanceSettings() {
  renderAvatarSettings();
  renderLanguageOptions();
  $("#settings-language").value = state.settings.language;
  $("#settings-theme").value = state.settings.theme;
  $("#settings-profile").value = state.settings.profile;
}

/** Eight swatches in Settings, so the avatar is visible without opening Friends. */
function renderAvatarSettings() {
  const host = $("#settings-avatar-swatches");
  if (!host) return;
  const name = state.account?.username || state.settings.profile || "Student";
  host.replaceChildren(
    renderAvatarSwatches({
      name,
      seed: state.settings.avatar || socialSeed(),
      id: "settings-avatar-options",
      label: "Choose your avatar",
      onPick: async (seed) => {
        state.settings.avatar = seed;
        await saveSettings();
        updateStatus();
        renderAvatarSettings();
        ui.showToast("Avatar saved.", "success");
        // Signed-in students also update the avatar their classmates see.
        if (state.account) {
          try {
            const { social } = await import("./social.js?v=124");
            await social.setAvatar(seed);
            globalThis.__vignanSocialSeed = seed;
            window.dispatchEvent(new CustomEvent("vignan:avatar", { detail: { seed } }));
          } catch {
            // Local choice still applies; the shared one can be retried in Friends.
          }
        }
      },
    }),
  );
}

async function renderStorageSummary() {
  const summary = await db.storageSummary();
  const vault = studentKeySummary(state.settings);
  const usage = summary.quota ? `${(summary.quota.usage / 1024 / 1024).toFixed(1)} MB used` : "Storage estimate unavailable";
  $("#storage-summary").textContent = [
    `${summary.mode === "indexeddb" ? "Browser database" : "Temporary memory"} · ${usage}`,
    `${summary.books} books · ${summary.chunks} cached passages · ${summary.results} results · ${summary.messages} chat messages`,
    vault.keys
      ? `${vault.keys} student key${vault.keys === 1 ? "" : "s"} across ${vault.providers} provider${vault.providers === 1 ? "" : "s"} · excluded from exports`
      : "No student API keys saved on this device",
    privacyLabel(state.settings),
  ].join("\n");
}

async function handleRoutingChange(event) {
  const select = event.target.closest("select[data-task]");
  if (!select) return;
  state.settings.routing[select.dataset.task] = select.value;
  state.settings.freeRouterDismissed = true;
  await saveSettings();
  updateStatus();
  ui.showToast("Model routing saved.", "success");
}

async function handleProviderChange(event) {
  state.settings.activeProvider = event.target.value;
  await saveSettings();
  renderProviderEditor();
}

async function saveProvider() {
  const id = $("#provider-select").value;
  const definition = PROVIDERS[id];
  if (!definition) return;
  const isLocal = definition.kind === "webllm";
  const endpoint = isLocal ? definition.endpoint : $("#provider-endpoint").value.trim();
  const model = $("#provider-model").value.trim() || (isLocal ? definition.model : "");
  const apiKeys = isLocal ? [] : parseApiKeys($("#provider-key").value).map((key) => key.slice(0, 512)).slice(0, 12);
  if (definition.kind !== "server" && !isLocal && !endpoint) {
    ui.showToast("Add an endpoint for this provider.", "warning");
    return;
  }
  if (definition.kind !== "server" && !model) {
    ui.showToast("Add a model name for this provider.", "warning");
    return;
  }
  if (isLocal && !LOCAL_MODELS.some((item) => item.id === model)) {
    ui.showToast("Choose a supported local model from the list above.", "warning");
    return;
  }
  state.settings.activeProvider = id;
  state.settings.providers[id] = { endpoint, model, apiKey: apiKeys[0] || "", apiKeys };
  if (isLocal) {
    state.settings.localAIModel = model;
    state.settings.providers.webllm.model = model;
  }
  state.settings.fallback = $("#fallback-provider").value;
  state.settings.freeRouterDismissed = true;
  if ($("#provider-use-now").checked && id !== "offline") {
    for (const task of TASKS) state.settings.routing[task.id] = id;
  }
  await saveSettings();
  renderRoutingTable();
  renderLocalAISettings();
  updateStatus();
  ui.showToast(`${definition.label} saved${$("#provider-use-now").checked ? " and routed to every AI task" : ""}.`, "success");
}

async function resetProvider() {
  const id = $("#provider-select").value;
  const definition = PROVIDERS[id];
  if (!definition) return;
  state.settings.providers[id] = {
    endpoint: definition.endpoint,
    model: definition.model,
    apiKey: "",
    apiKeys: [],
  };
  if (definition.kind === "webllm") state.settings.localAIModel = definition.model;
  state.settings.freeRouterDismissed = true;
  await saveSettings();
  renderProviderEditor();
  renderLocalAISettings();
  ui.showToast("Provider defaults restored.", "success");
}

async function testProviderConnection() {
  const id = $("#provider-select").value;
  const draft = normalizeSettings({
    ...state.settings,
    activeProvider: id,
    providers: {
      ...state.settings.providers,
      [id]: {
        endpoint: $("#provider-endpoint").value.trim(),
        model: $("#provider-model").value.trim(),
        apiKey: $("#provider-key").value.trim(),
        apiKeys: parseApiKeys($("#provider-key").value),
      },
    },
  });
  const button = $("#provider-test");
  const result = $("#provider-test-result");
  ui.setBusy(button, true, "Testing…");
  result.textContent = "";
  try {
    const reply = await testModel(draft, id);
    result.textContent = `Connected: ${reply}`;
    ui.showToast("Provider connection works.", "success");
  } catch (error) {
    result.textContent = `Failed: ${error.message}`;
    ui.showToast(`Connection failed: ${error.message}`, "error", 6000);
  } finally {
    ui.setBusy(button, false);
  }
}

async function saveWebSettings() {
  const enabled = $("#settings-web-enabled").checked;
  const mode = $("#settings-web-mode").value;
  const endpoint = $("#settings-web-endpoint").value.trim();
  if (enabled && mode === "custom" && !endpoint) {
    ui.showToast("Add a custom JSON search endpoint first.", "warning");
    return;
  }
  state.settings.webEnabled = enabled;
  state.settings.webMode = mode;
  state.settings.searchEndpoint = endpoint;
  state.settings.searchToken = $("#settings-web-token").value.trim();
  await saveSettings();
  renderWebSettings();
  ui.showToast("Web fallback settings saved.", "success");
}

async function saveAppearance() {
  state.settings.language = $("#settings-language").value;
  state.settings.theme = $("#settings-theme").value;
  state.settings.profile = ($("#settings-profile").value || "Student").trim().slice(0, 32) || "Student";
  await saveSettings();
  setLanguage(state.settings.language);
  setTheme(state.settings.theme, { save: false });
  renderAll();
  ui.showToast("Appearance saved.", "success");
}

async function exportData() {
  try {
    await deckWriteQueue.catch(() => {});
    const data = await db.exportData();
    // Include the current in-memory decks even if a recent disk write failed.
    data.settings = data.settings.filter((entry) => entry.key !== STUDY_DECKS_KEY);
    data.settings.push({ key: STUDY_DECKS_KEY, value: state.studyDecks });
    data.localProgress = state.studyProgress;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    downloadBlob(blob, `vignan-vidyanikethan-ai-export-${new Date().toISOString().slice(0, 10)}.json`);
    ui.showToast("Study data exported. Textbook pages and PDF files are not included.", "success", 6000);
  } catch (error) {
    console.error("Could not export study data", error);
    ui.showToast("Could not export your study data on this device.", "error");
  }
}

async function deleteAllData() {
  if (state.quizSubmitting) { ui.showToast("Please wait while your quiz is graded.", "info"); return; }
  const confirmed = await ui.confirmDialog({
    title: "Delete all local data?",
    message: "Books, chats, flashcard decks, quiz results, settings and cached passages will be removed from this device. This cannot be undone.",
    confirmLabel: t("settings.deleteAll"),
    danger: true,
  });
  if (!confirmed) return;
  await deckWriteQueue.catch(() => {});
  await webPreferenceWrites.catch(() => {});
  await db.clearAllData();
  state.studyProgress = resetProgress();
  writeFlashProgress({});
  state.settings = normalizeSettings(DEFAULT_SETTINGS);
  await db.setSetting("settings", state.settings);
  state.messages = [];
  state.results = [];
  state.linkContext = null;
  state.paper = null;
  state.paperSelection.clear();
  $("#paper-preview").hidden = true;
  $("#paper-questions").replaceChildren();
  $("#paper-preview-title").textContent = "Practice model paper";
  $("#paper-analysis").textContent = "";
  $("#paper-status").textContent = "";
  $("#paper-topic").value = "";
  state.quiz = null;
  state.result = null;
  state.quizResponses = {};
  state.quizContext = null;
  state.studyDecks = emptyDeckCollection();
  state.deckStorageError = false;
  state.flashcards = [];
  state.flashProgress = {};
  state.flashPracticeAll = false;
  $("#deck-create").open = true;
  state.lastAnswer = {};
  clearQuizTimer();
  await reloadIndexes();
  addWelcomeMessage();
  setLanguage(state.settings.language);
  setTheme(state.settings.theme, { save: false });
  renderAll();
  ui.showToast("All local data deleted. Your library is empty.", "success");
}

/* ----------------------------------------------------------------- events */

function syncAdvancedSettingsButton() {
  const button = $("#toggle-advanced-settings");
  if (!button) return;
  const shown = Boolean($("#view-settings")?.classList.contains("show-advanced"));
  button.textContent = shown ? t("settings.hideAdvanced") : t("settings.advanced");
  button.setAttribute("aria-expanded", String(shown));
}

function toggleAdvancedSettings() {
  $("#view-settings")?.classList.toggle("show-advanced");
  syncAdvancedSettingsButton();
}

function openSettingsPanel(id) {
  const target = document.getElementById(id);
  if (target && ($("#advanced-settings")?.contains(target) || $("#view-settings .settings-grid")?.contains(target) || target.id === "advanced-settings")) {
    $("#view-settings")?.classList.add("show-advanced");
  }
  setView("settings");
  syncAdvancedSettingsButton();
  requestAnimationFrame(() => {
    const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    target?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  });
}

function currentAIId() {
  return state.settings.routing.answer || "offline";
}

async function setActiveAI(providerId) {
  const id = providerId === "offline" ? "offline" : PROVIDERS[providerId] ? providerId : "server";
  for (const task of TASKS) state.settings.routing[task.id] = id === "offline" ? "offline" : id;
  state.settings.activeProvider = id === "offline" ? "server" : id;
  state.settings.fallback = "offline";
  state.settings.disclaimerSeen = true;
  state.settings.freeRouterDismissed = true;
  await saveSettings();
  renderSettings();
  updateStatus();
  const profile = aiProfile(id);
  ui.showToast(`${profile.nickname} selected — ${profile.specialty}.`, "success", 4500);
}

async function handlePremiumAction(action) {
  switch (action) {
    case "menu":
      openCommandMenu();
      return;
    case "tour":
      startTour();
      return;
    case "upload-pdf":
      setView("library");
      // Open while the click's user gesture is active (important on phones).
      $("#file-input")?.click();
      return;
    case "instant-ai":
      await setActiveAI("offline");
      setView("ask");
      requestAnimationFrame(() => $("#ask-input")?.focus({ preventScroll: true }));
      return;
    case "deep-ai":
      await setActiveAI("webllm");
      openSettingsPanel("local-ai-panel");
      return;
    case "quiz":
      await prepareQuizFromText();
      return;
    case "flashcards":
      setView("flashcards");
      $("#deck-create").open = true;
      requestAnimationFrame(() => $("#flash-topic")?.focus({ preventScroll: true }));
      return;
    case "sources":
      setView("ask");
      toggleSources();
      return;
    case "advanced":
      openSettingsPanel("advanced-settings");
      return;
    case "keys":
      openSettingsPanel("student-key-card");
      return;
    case "theme":
      setTheme(state.settings.theme === "dark" ? "light" : "dark");
      return;
    case "export":
      $("#export-data")?.click();
      return;
    case "account":
      if (state.account) openAccountModal("account");
      else window.dispatchEvent(new CustomEvent("vignan:auth-required", { detail: { mode: "login" } }));
      return;
    default:
      if (VIEW_META[action]) setView(action);
      else if (action === "close-menu") closeCommandMenu();
  }
}

function selectedLocalModelId() {
  return $("#local-model-select")?.value || state.settings.localAIModel || DEFAULT_LOCAL_MODEL_ID;
}

function routeEveryTaskToLocal() {
  for (const task of TASKS) state.settings.routing[task.id] = "webllm";
  state.settings.activeProvider = "webllm";
  state.settings.fallback = "offline";
  state.settings.disclaimerSeen = true;
  state.settings.freeRouterDismissed = true;
}

async function activateLocalAI(button, { requireCached = false } = {}) {
  const modelId = selectedLocalModelId();
  const snapshot = getLocalAIState();
  if (requireCached && !snapshot.cachedModels.includes(modelId) && !(snapshot.ready && snapshot.modelId === modelId)) {
    ui.showToast("That model is not cached yet. Press Download & enable once first.", "warning", 6000);
    return;
  }
  ui.setBusy(button, true, requireCached ? "Loading…" : "Downloading…");
  try {
    state.settings.localAIModel = modelId;
    state.settings.providers.webllm.model = modelId;
    state.settings.providers.webllm.endpoint = PROVIDERS.webllm.endpoint;
    state.settings.providers.webllm.apiKey = "";
    routeEveryTaskToLocal();
    await saveSettings();
    const result = await loadLocalModel(modelId);
    state.settings.localAIModel = result.modelId;
    state.settings.providers.webllm.model = result.modelId;
    await saveSettings();
    await refreshLocalAIStatus(result.modelId);
    renderRoutingTable();
    renderProviderEditor();
    renderLocalAISettings();
    updateStatus();
    ui.showToast(`${result.label} is ready. Answers, quizzes, cards, grading and verification can run on this device.`, "success", 7000);
  } catch (error) {
    for (const task of TASKS) state.settings.routing[task.id] = "offline";
    state.settings.fallback = "offline";
    await saveSettings();
    renderRoutingTable();
    updateStatus();
    ui.showToast(`Local AI unavailable — cited excerpts kept. ${error.message}`, "warning", 9000);
  } finally {
    ui.setBusy(button, false);
  }
}

async function handleLocalModelChange() {
  const modelId = selectedLocalModelId();
  state.settings.localAIModel = modelId;
  state.settings.providers.webllm.model = modelId;
  state.settings.providers.webllm.endpoint = PROVIDERS.webllm.endpoint;
  state.settings.activeProvider = "webllm";
  await saveSettings();
  renderProviderEditor();
  renderLocalAISettings();
  await refreshLocalAIStatus(modelId).catch(() => {});
}

async function testLocalAIHandler(button) {
  const result = $("#local-ai-status");
  ui.setBusy(button, true, "Testing…");
  if (result) result.textContent = "Running a tiny local prompt…";
  try {
    const reply = await testLocalAI(selectedLocalModelId());
    if (result) result.textContent = `Local AI replied: ${reply}`;
    ui.showToast("Local AI is working on this device.", "success");
  } catch (error) {
    if (result) result.textContent = `Local AI test failed: ${error.message}`;
    ui.showToast(error.message || "Local AI test failed.", "warning", 7000);
  } finally {
    ui.setBusy(button, false);
  }
}

async function clearLocalModelHandler(button) {
  const modelId = selectedLocalModelId();
  const ok = await ui.confirmDialog({
    title: "Clear cached model?",
    message: `${localModelLabel(modelId)} will be removed from this browser. You can download it again later; textbooks and results are not deleted.`,
    confirmLabel: "Clear model",
    danger: true,
  });
  if (!ok) return;
  ui.setBusy(button, true, "Clearing…");
  try {
    await clearLocalModelCache(modelId);
    if (state.settings.routing.answer === "webllm") {
      for (const task of TASKS) state.settings.routing[task.id] = "offline";
      state.settings.fallback = "offline";
      await saveSettings();
    }
    await refreshLocalAIStatus(modelId).catch(() => {});
    renderRoutingTable();
    updateStatus();
    ui.showToast("Local model cache cleared.", "success");
  } catch (error) {
    ui.showToast(error.message || "Could not clear the model cache.", "warning");
  } finally {
    ui.setBusy(button, false);
  }
}

function bindEvents() {
  if (state.bound) return;
  state.bound = true;
  $("#open-science-events")?.addEventListener("click", () => { setView("studio"); document.querySelector('[data-studio-tab="events"]')?.click(); });
  $("#start-question-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const question = $("#start-question").value.trim();
    if (!question) return;
    setView("ask");
    $("#ask-input").value = question;
    $("#start-question").value = "";
    $("#ask-form").requestSubmit();
  });
  $$("[data-start-prompt]").forEach(button => button.addEventListener("click", () => {
    $("#start-question").value = button.dataset.startPrompt;
    $("#start-question").focus();
  }));

  $$(".start-tools [data-view]").forEach(button => button.addEventListener("click", () => setView(button.dataset.view)));
  $$(".nav-item, .mobile-nav-item").forEach((button) => {
    const label = button.textContent.trim();
    button.title = label;
    button.setAttribute("aria-label", label);
    button.addEventListener("click", () => setView(button.dataset.view));
  });
  // The glass kit's segmented control is a navigation control, not a picture of
  // one: it goes through the same setView the sidebar and the phone bar use, so
  // there is one definition of "which screen is open".
  $$(".gg-seg-item").forEach((button) => {
    button.title = button.textContent.trim();
    button.addEventListener("click", () => setView(button.dataset.view));
  });
  // The reader builds a question from the page in front of the student. It fills
  // the composer and stops there: nothing is sent without a tap on Send.
  window.addEventListener("vignan:reading-updated", renderStudyDashboard);
  window.addEventListener("vignan:ask-page", (event) => {
    const input = $("#ask-input");
    if (!input) return;
    input.value = String(event.detail?.question || "");
    queueComposerFit();
    setMode("answer");
    setView("ask");
    input.focus({ preventScroll: true });
    ui.showToast("Your question is ready. Edit it or send it.", "info", 3600);
  });
  $("#theme-toggle").addEventListener("click", () =>
    setTheme(state.settings.theme === "dark" ? "light" : "dark"),
  );
  $("#profile-button").addEventListener("click", () => {
    if (state.account) openAccountModal("account");
    else window.dispatchEvent(new CustomEvent("vignan:auth-required", { detail: { mode: "login" } }));
  });
  window.addEventListener("online", updateOfflineChip);
  window.addEventListener("offline", updateOfflineChip);
  $("#pro-menu-powerdown")?.addEventListener("click", () => { closeAppMenu(); void disengageProMode(); });
  $("#pro-chip")?.addEventListener("click", () => { void disengageProMode(); });
  // The phone tab bar carries five screens; this is the way to the other five.
  initShortcuts();
  initCodeMode();
  void initSimpleShell();
  $("#mobile-more")?.addEventListener("click", () => {
    const button = $("#command-menu-button");
    if (button) button.click();
    else window.dispatchEvent(new CustomEvent("vignan:command-menu"));
  });
  $("#settings-artwork")?.addEventListener("change", event => {
    state.settings.artwork = event.target.value;
    applyBackground();
    renderStyleTiles();
    void saveSettings();
    ui.showToast('Background changed. Your palette stays the same.', 'success', 2400);
  });
  $('#reset-background')?.addEventListener('click', () => {
    state.settings.artwork = 'theme';
    state.settings.solidSurfaces = false;
    applyBackground();
    renderStyleTiles();
    void saveSettings();
    ui.showToast('Matching background and glass restored. Your palette is unchanged.', 'success', 2600);
  });
  $('#settings-solid-surfaces')?.addEventListener('change', event => {
    state.settings.solidSurfaces = event.target.checked;
    applyBackground();
    void saveSettings();
  });
  $("#recovery-reset")?.addEventListener("click", () => resetRecovery());
  $("#settings-auto-recovery")?.addEventListener("change", async event => {
    state.settings.autoRecovery = event.target.checked;
    renderRecoveryStatus();
    try { await saveSettings(); } catch { ui.showToast("Recovery preference applies to this session only.", "warning"); }
  });
  wireFocusSession();
  $("#offline-mode")?.addEventListener("change", (event) => void setOfflineModeOn(event.target.checked));
  $("#run-offline-check")?.addEventListener("click", () => { void checkOfflineReadiness(); });

  $("#ask-form").addEventListener("submit", handleAsk);
  $("#ask-mic")?.addEventListener("click", (event) => void dictateQuestion(event.currentTarget));
  $("#ask-web-fallback").addEventListener("change", (event) => void setWebChoice(event.target.checked));
  $("#settings-web-enabled").addEventListener("change", (event) => void setWebChoice(event.target.checked));
  $("#ask-input").addEventListener("input", queueComposerFit);
  $("#ask-input").addEventListener("input", syncContextChip);
  $("#ask-input").addEventListener("paste", queueComposerFit);
  $("#ask-input").addEventListener("paste", () => setTimeout(syncContextChip, 0));
  $("#ask-input").addEventListener("keydown", (event) => {
    // Enter sends — unless it belongs to a keyboard that is still composing a
    // word, which is every Hindi, Telugu, Japanese and suggestion-bar keyboard.
    // Without this, the confirm key asked a half-finished word as a question.
    if (shouldSendOnEnter(event)) {
      event.preventDefault();
      $("#ask-form").requestSubmit();
    }
  });
  $("#mode-row").addEventListener("click", (event) => {
    const chip = event.target.closest(".mode-chip");
    if (chip) {
      setMode(chip.dataset.mode);
      const disclosure = chip.closest("details");
      if (disclosure) disclosure.open = false;
    }
  });
  $("#depth-row")?.addEventListener("click", (event) => {
    const chip = event.target.closest(".mode-chip[data-depth]");
    if (chip) {
      void setAnswerDepth(chip.dataset.depth);
      const disclosure = chip.closest("details");
      if (disclosure) disclosure.open = false;
    }
  });
  $("#clear-chat").addEventListener("click", clearChat);
  $("#use-local-ai-button")?.addEventListener("click", () => openSettingsPanel("local-ai-panel"));
  $("#sidebar-local-ai")?.addEventListener("click", () => openSettingsPanel("local-ai-panel"));
  $("#open-student-keys")?.addEventListener("click", () => openSettingsPanel("student-key-card"));
  $("#toggle-advanced-settings")?.addEventListener("click", toggleAdvancedSettings);
  $("#use-free-ai-button")?.addEventListener("click", async () => {
    if (!state.serverHealth.ai) {
      ui.showToast(
        "No Render AI keys are configured yet. Add your own key in Settings → Advanced settings → Your own API keys, then reload.",
        "warning",
        8000,
      );
      openSettingsPanel("free-api-card");
      return;
    }
    for (const task of TASKS) state.settings.routing[task.id] = "server";
    state.settings.fallback = "offline";
    state.settings.activeProvider = "server";
    state.settings.disclaimerSeen = true;
    state.settings.freeRouterDismissed = false;
    await saveSettings();
    renderSettings();
    updateStatus();
    ui.showToast("Vignan Vidyanikethan AI free router connected.", "success");
  });
  $("#connect-model-button")?.addEventListener("click", () => {
    openSettingsPanel("student-key-card");
    requestAnimationFrame(() => $("#student-provider-keys")?.focus({ preventScroll: true }));
  });

  const dropzone = $("#dropzone");
  dropzone.addEventListener("click", (event) => { if (event.target.id !== "file-input" && !$("#upload-submit").disabled) $("#file-input").click(); });
  dropzone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      $("#file-input").click();
    }
  });
  dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropzone.classList.add("dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropzone.classList.remove("dragover");
    handleFile(event.dataTransfer.files);
  });
  $("#file-input").addEventListener("change", (event) => handleFile(event.target.files));
  $("#ask-stop").addEventListener("click", () => askController?.abort());
  $("#upload-submit").addEventListener("click", handleUpload);
  $("#library-search-form").addEventListener("submit", handleLibrarySearch);
  $("#library-url-explore").addEventListener("click", () => void handleLinkDiscovery());
  $("#library-url-submit").addEventListener("click", handleWebEntry);
  $("#library-url").addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); void handleWebEntry(); }
  });
  $("#paste-submit").addEventListener("click", handlePaste);
  $("#book-list").addEventListener("click", handleBookAction);
  $("#paper-generate").addEventListener("click", () => generateModelPaper());
  $("#paper-download").addEventListener("click", () => {
    if (state.paper) downloadBlob(new Blob([modelPaperText(state.paper)], { type: "text/plain;charset=utf-8" }), "vignan-practice-paper.txt");
  });
  $("#paper-print").addEventListener("click", () => {
    if (!state.paper) return;
    document.body.classList.add("paper-printing");
    try { window.print(); } finally { document.body.classList.remove("paper-printing"); }
  });

  $("#starter-add")?.addEventListener("click", async () => {
    const button = $("#starter-add");
    ui.setBusy(button, true, "Adding pages…");
    try { await installStarterShelf(); } finally { ui.setBusy(button, false); renderStarterCard(); }
  });
  $("#starter-remove")?.addEventListener("click", () => void removeStarterShelf());
  $("#quiz-generate").addEventListener("click", generateQuizHandler);
  $("#quiz-use-model").addEventListener("change", renderQuizEngineNote);
  $("#quiz-topic").addEventListener("input", renderQuizEngineNote);
  $("#quiz-book-scope").addEventListener("change", renderQuizEngineNote);
  $("#quiz-prev").addEventListener("click", () => {
    state.quizIndex -= 1;
    renderQuizQuestion();
    $("#quiz-current-prompt").focus();
  });
  $("#quiz-next").addEventListener("click", () => {
    state.quizIndex += 1;
    renderQuizQuestion();
    $("#quiz-current-prompt").focus();
  });
  $("#quiz-submit").addEventListener("click", submitQuiz);

  $("#flash-generate").addEventListener("click", generateFlashcardsHandler);
  $("#flash-deck-select").addEventListener("change", (event) => {
    state.studyDecks = selectDeck(state.studyDecks, event.target.value);
    syncActiveDeck();
    state.flashIndex = 0;
    state.flashFlipped = false;
    state.flashPracticeAll = false;
    renderFlashcards();
    void persistStudyDecks();
  });
  $("#flash-deck-delete").addEventListener("click", deleteActiveDeck);
  $("#flashcard-area").addEventListener("click", handleFlashAction);

  $("#save-profile").addEventListener("click", saveProfile);
  $("#reset-progress").addEventListener("click", resetProgressHandler);

  $("#local-model-select").addEventListener("change", handleLocalModelChange);
  $("#local-ai-download").addEventListener("click", (event) =>
    activateLocalAI(event.currentTarget, { requireCached: false }),
  );
  $("#local-ai-use").addEventListener("click", (event) =>
    activateLocalAI(event.currentTarget, { requireCached: true }),
  );
  $("#local-ai-test").addEventListener("click", (event) => testLocalAIHandler(event.currentTarget));
  $("#local-ai-clear").addEventListener("click", (event) => clearLocalModelHandler(event.currentTarget));
  $("#routing-table").addEventListener("change", handleRoutingChange);
  $("#provider-select").addEventListener("change", handleProviderChange);
  $("#provider-save").addEventListener("click", saveProvider);
  $("#provider-reset").addEventListener("click", resetProvider);
  $("#provider-test").addEventListener("click", testProviderConnection);
  $("#student-provider-select").addEventListener("change", handleStudentProviderChange);
  $("#student-key-enabled").addEventListener("change", handleStudentKeyToggle);
  $("#student-key-save").addEventListener("click", saveStudentKeys);
  $("#student-key-clear").addEventListener("click", clearStudentKeys);
  $("#student-key-test").addEventListener("click", testStudentKeys);
  $("#web-save").addEventListener("click", saveWebSettings);
  $("#settings-web-mode").addEventListener("change", syncCustomSearchFields);
  $("#appearance-save").addEventListener("click", saveAppearance);
  // The Friends picker saves to the account; mirror it locally so the header,
  // Settings and offline use all agree.
  window.addEventListener("vignan:avatar", (event) => {
    const seed = String(event.detail?.seed || "");
    if (!/^p[0-7]$/.test(seed) || state.settings.avatar === seed) return;
    state.settings.avatar = seed;
    saveSettings()
      .then(() => {
        updateStatus();
        renderAvatarSettings();
      })
      .catch(() => {});
  });
  $("#settings-language").addEventListener("change", handleLanguageChange);
  wireSettingsTabs();
  const languageFilter = $("#language-filter");
  languageFilter?.addEventListener("input", (event) => {
    languageFilterText = event.target.value;
    renderLanguageGrid();
  });
  languageFilter?.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !languageFilter.value) return;
    event.preventDefault();
    languageFilter.value = "";
    languageFilterText = "";
    renderLanguageGrid();
  });
  $("#export-data").addEventListener("click", exportData);
  $("#clear-chat-data").addEventListener("click", async () => {
    await clearChat();
    renderStorageSummary();
  });
  $("#delete-all").addEventListener("click", deleteAllData);
}

let initPromise;
export function initApp(options = {}) {
  if (!initPromise) {
    initPromise = init(options).catch((error) => {
      initPromise = null;
      throw error;
    });
  }
  return initPromise;
}

// Boot module controls startup on the live site. Direct loads still work.
if (!globalThis.__VIGNAN_BOOT__) initApp();
