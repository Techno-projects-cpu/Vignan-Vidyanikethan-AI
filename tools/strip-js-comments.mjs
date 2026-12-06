import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(path.join(process.env.ACORN_PATH || "/tmp/acorn", "x.js"));
const acorn = require("acorn");

const files = process.argv.slice(2);

function templateRanges(ast) {
  const ranges = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(walk);
    if (node.type === "TemplateLiteral" || node.type === "Literal") {
      if (typeof node.start === "number" && typeof node.end === "number") {
        ranges.push([node.start, node.end]);
      }
    }
    for (const key of Object.keys(node)) {
      if (key === "start" || key === "end" || key === "loc") continue;
      walk(node[key]);
    }
  };
  walk(ast);
  return ranges;
}

function strip(file) {
  const source = readFileSync(file, "utf8");
  const comments = [];
  let ast;
  for (const sourceType of ["module", "script"]) {
    try {
      ast = acorn.parse(source, {
        ecmaVersion: "latest",
        sourceType,
        allowHashBang: true,
        allowReturnOutsideFunction: true,
        onComment: (isBlock, text, start, end) => comments.push({ start, end }),
      });
      break;
    } catch (error) {
      if (sourceType === "script") throw new Error(`${file}: ${error.message}`);
    }
  }

  if (!comments.length) return { file, removed: 0 };

  const strings = templateRanges(ast);
  const insideString = (pos) => strings.some(([s, e]) => pos > s && pos < e);

  let out = source;
  let removed = 0;
  for (const { start, end } of comments.slice().sort((a, b) => b.start - a.start)) {
    if (insideString(start)) continue;
    const lineStart = out.lastIndexOf("\n", start - 1) + 1;
    const lineEnd = out.indexOf("\n", end);
    const before = out.slice(lineStart, start);
    const after = out.slice(end, lineEnd === -1 ? out.length : lineEnd);

    if (before.trim() === "" && after.trim() === "") {
      const cut = lineEnd === -1 ? out.length : lineEnd + 1;
      out = out.slice(0, lineStart) + out.slice(cut);
    } else {
      out = out.slice(0, start) + " " + out.slice(end);
    }
    removed += 1;
  }

  out = out.replace(/\n{3,}/g, (match, offset) => {
    if (insideString(offset)) return match;
    return "\n\n";
  });
  out = out.replace(/[ \t]+$/gm, "");

  writeFileSync(file, out);
  return { file, removed };
}

let total = 0;
for (const file of files) {
  const { removed } = strip(file);
  total += removed;
}
console.log(`Removed ${total} comments from ${files.length} files.`);
