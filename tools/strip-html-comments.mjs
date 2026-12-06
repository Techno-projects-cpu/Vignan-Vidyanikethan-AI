import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

const PAGES = readdirSync(ROOT).filter((name) => name.endsWith(".html"));

const SECTION_MARKERS = {
  LIBRARY: "view-library",
  ASK: "view-ask",
  QUIZ: "view-quiz",
  EXAMS: "view-exam",
  FLASHCARDS: "view-flashcards",
  FRIENDS: "view-friends",
  CHAT: "view-hall",
  PLAY: "view-play",
  PROGRESS: "view-progress",
  CODE: "view-code",
  SETTINGS: "view-settings",
};

function markerAnchor(name) {
  const id = SECTION_MARKERS[name];
  return id ? `<span class="section-anchor" id="${id}-anchor" hidden></span>` : "";
}

let removedLines = 0;
let removedBlocks = 0;
let replacedMarkers = 0;

const COMMENT = /<!--([\s\S]*?)-->/g;

for (const page of PAGES) {
  const file = path.join(ROOT, page);
  const before = readFileSync(file, "utf8");
  let after = before.replace(COMMENT, (whole, body) => {
    const text = body.trim();
    if (/^[A-Z][A-Z\s]*$/.test(text) && text.split(/\s+/).length <= 2) {
      const anchor = markerAnchor(text.trim());
      if (anchor) replacedMarkers += 1;
      return anchor;
    }
    removedBlocks += 1;
    removedLines += whole.split("\n").length;
    return "";
  });

  after = after.replace(/\n[ \t]*\n[ \t]*\n/g, "\n\n");
  after = after.replace(/^[ \t]+$/gm, "");

  if (after !== before) writeFileSync(file, after);
}

console.log(
  `Removed ${removedBlocks} comments (${removedLines} lines) from ${PAGES.length} pages; ` +
    `replaced ${replacedMarkers} section markers with id anchors.`,
);
