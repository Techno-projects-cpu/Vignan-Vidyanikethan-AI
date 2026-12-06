
export const NOTES_KEY = "vignan.reader.notes";
export const NOTE_LIMIT = 300;
export const NOTE_MAX_LENGTH = 280;

export function noteKey(bookId, page) {
  return `${String(bookId || "")}::${Number(page) || 1}`;
}

export function normalizeNote(text = "") {
  return String(text || "").replace(/\s+/g, " ").trim().slice(0, NOTE_MAX_LENGTH);
}

export function normalizeNotes(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const notes = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const text = normalizeNote(entry.text);
    const bookId = String(entry.bookId || "");
    const page = Number(entry.page);
    if (!text || !bookId || !Number.isFinite(page)) continue;
    const id = String(entry.id || noteKey(bookId, page));
    if (seen.has(id)) continue;
    seen.add(id);
    notes.push({
      id,
      bookId,
      page,
      text,
      createdAt: typeof entry.createdAt === "string" ? entry.createdAt : "",
    });
  }
  return notes.slice(0, NOTE_LIMIT);
}

export function addNote(notes = [], { bookId, page, text, createdAt = "" } = {}) {
  const clean = normalizeNote(text);
  if (!clean || !bookId) return normalizeNotes(notes);
  const key = noteKey(bookId, page);
  const without = normalizeNotes(notes).filter((note) => note.id !== key);
  return normalizeNotes([
    ...without,
    { id: key, bookId, page: Number(page) || 1, text: clean, createdAt: createdAt || new Date().toISOString() },
  ]);
}

export function removeNote(notes = [], id = "") {
  return normalizeNotes(notes).filter((note) => note.id !== String(id));
}

export function notesFor(notes = [], bookId = "", page = 1) {
  const key = noteKey(bookId, page);
  return normalizeNotes(notes).filter((note) => note.id === key);
}

export function notesForBook(notes = [], bookId = "") {
  return normalizeNotes(notes)
    .filter((note) => note.bookId === String(bookId))
    .sort((a, b) => (Number(a.page) || 0) - (Number(b.page) || 0));
}

export function notesMarkdown(notes = [], { title = "Notes" } = {}) {
  const rows = normalizeNotes(notes).sort((a, b) => (Number(a.page) || 0) - (Number(b.page) || 0));
  if (!rows.length) return "";
  const head = [`# ${title} — my notes`, "", "_Written by me in the Vignan AI reader. Saved on this device only._", ""];
  for (const note of rows) {
    head.push(`- **p. ${note.page}** — ${note.text}`);
  }
  return `${head.join("\n")}\n`;
}

const memory = { value: null };

export function notesStorage(scope = globalThis) {
  try {
    const storage = scope?.localStorage;
    if (storage) {
      const probe = "__vignan_notes_probe__";
      storage.setItem(probe, "1");
      storage.removeItem(probe);
      return storage;
    }
  } catch {
  }
  return {
    getItem: () => memory.value,
    setItem: (_key, value) => { memory.value = value; },
    removeItem: () => { memory.value = null; },
  };
}

export function readNotes(storage = notesStorage()) {
  try {
    return normalizeNotes(JSON.parse(storage.getItem(NOTES_KEY) || "[]"));
  } catch {
    return [];
  }
}

export function writeNotes(notes = [], storage = notesStorage()) {
  const clean = normalizeNotes(notes);
  try {
    storage.setItem(NOTES_KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return clean;
  }
}
