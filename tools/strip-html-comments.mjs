import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import path from "node:path";

/**
 * Remove comments from the pages that are served to a browser.
 *
 * Kept in tools/ rather than done by hand so the rule is repeatable: an HTML
 * comment ships to every visitor, and a page full of design essays reads as
 * machine-written. Nothing here is needed by the code that runs.
 *
 * Section markers are a special case: tests use them to slice the document.
 * Rather than break those tests, each "<!-- NAME -->" becomes an empty
 * <section id="..."> anchor — the same landmark, without a paragraph about it.
 */

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

// Files served to a browser. tools/ and docs/ are not shipped.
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

/** A marker line `<!-- LIBRARY -->` becomes a real anchor with the same id. */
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
    // A bare marker such as LIBRARY: keep the landmark, drop the comment.
    if (/^[A-Z][A-Z\s]*$/.test(text) && text.split(/\s+/).length <= 2) {
      const anchor = markerAnchor(text.trim());
      if (anchor) replacedMarkers += 1;
      return anchor;
    }
    removedBlocks += 1;
    removedLines += whole.split("\n").length;
    return "";
  });

  // Collapse the blank line a removed block leaves behind.
  after = after.replace(/\n[ \t]*\n[ \t]*\n/g, "\n\n");
  // A marker swap leaves a lonely whitespace line on its own.
  after = after.replace(/^[ \t]+$/gm, "");

  if (after !== before) writeFileSync(file, after);
}

console.log(
  `Removed ${removedBlocks} comments (${removedLines} lines) from ${PAGES.length} pages; ` +
    `replaced ${replacedMarkers} section markers with id anchors.`,
);
