#!/usr/bin/env node
// Only the mechanical text layer: icons, legal/notices, catalogs and fork constants stay hand-maintained.
// Upstream keeps adding new branded strings, so re-run after every sync. See BRANDING.md.

import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

const ROOT = NodePath.resolve(import.meta.dirname, "..");
const WRITE = process.argv.includes("--write");

// Ordered: most specific first. Keep in sync with the mapping table in BRANDING.md.
const REPLACEMENTS = [
  ["com.t3tools.t3code", "com.github.kongqimissing.kqcode"],
  ["com.t3tools.T3Code", "com.github.kongqimissing.KQCode"],
  ["com.t3tools.", "com.github.kongqimissing."],
  ["T3 Code", "KQ Code"],
  ["T3 Connect", "KQ Connect"],
  ["t3code-dev", "kqcode-dev"],
  ["t3code-preview", "kqcode-preview"],
  ["t3code://", "kqcode://"],
  ['scheme: "t3code"', 'scheme: "kqcode"'],
  ["t3nitro-dev", "kqnitro-dev"],
  ["t3nitro://", "kqnitro://"],
  [
    "/Library/Application Support/T3Code/policy.json",
    "/Library/Application Support/KQCode/policy.json",
  ],
  ["C:\\Program Files\\T3Code\\policy.json", "C:\\Program Files\\KQCode\\policy.json"],
  ["SOFTWARE\\Policies\\T3Tools\\T3Code", "SOFTWARE\\Policies\\KongQi\\KQCode"],
  ["T3-Code", "KQ-Code"],
  ["t3nitro", "kqnitro"],
  ["x-scheme-handler/t3code", "x-scheme-handler/kqcode"],
  ['schemes: ["t3code", "kqcode-dev"]', 'schemes: ["kqcode", "kqcode-dev"]'],
  ['const DESKTOP_PRODUCTION_SCHEME = "t3code";', 'const DESKTOP_PRODUCTION_SCHEME = "kqcode";'],
  ['["kqcode-dev"] : ["t3code"]', '["kqcode-dev"] : ["kqcode"]'],
  [
    'maintainer: "T3 Tools <hello@t3.codes>"',
    'maintainer: "KongQi <kongqi@users.noreply.github.com>"',
  ],
  ['aria-label="T3"', 'aria-label="KQ"'],
];

// Truthful attribution to upstream is required by the trademark policy, so these phrases must
// survive the "T3 Code" replacement.
const PRESERVED_PHRASES = ["the T3 Code source code", "T3 Code 源码"];
const SENTINEL_PREFIX = "\u0000KQ_FORK_BRAND_";

// Files with hand-written fork copy, upstream legal text, or this codemod's own mapping table.
const SKIP_FILES = new Set([
  "README.md",
  "NOTICE.md",
  "BRANDING.md",
  "TRADEMARK.md",
  "SECURITY.md",
  "CONTRIBUTING.md",
  "AGENTS.md",
  ".github/SECURITY.md",
  "docs/README.md",
  "scripts/fork-brand-codemod.mjs",
  "pnpm-lock.yaml",
]);
const SKIP_DIRS = new Set([
  ".git",
  ".repos",
  "node_modules",
  ".t3",
  "dist",
  "dist-electron",
  "build",
  ".vite-plus",
  ".pnpm-store",
  "release",
  "patches",
]);
const BINARY_EXT = new Set([
  ".png",
  ".ico",
  ".webp",
  ".jpg",
  ".jpeg",
  ".gif",
  ".avif",
  ".bmp",
  ".pdf",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".eot",
  ".mp4",
  ".mov",
  ".wasm",
  ".node",
  ".zip",
  ".p12",
  ".p8",
  ".mobileprovision",
  ".dylib",
  ".so",
  ".dll",
  ".exe",
  ".pyc",
  ".db",
  ".sqlite",
  ".icns",
  ".car",
  ".nib",
  ".a",
  ".o",
  ".class",
  ".jar",
  ".apk",
  ".ipa",
  ".dmg",
]);

function transform(text) {
  let out = text;
  for (const [index, phrase] of PRESERVED_PHRASES.entries()) {
    out = out.split(phrase).join(`${SENTINEL_PREFIX}${index}\u0000`);
  }
  for (const [from, to] of REPLACEMENTS) {
    out = out.split(from).join(to);
  }
  for (const [index, phrase] of PRESERVED_PHRASES.entries()) {
    out = out.split(`${SENTINEL_PREFIX}${index}\u0000`).join(phrase);
  }
  return out;
}

function* walk(relative) {
  const absolute = NodePath.join(ROOT, relative);
  for (const entry of NodeFS.readdirSync(absolute, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const childRelative = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      yield* walk(childRelative);
    } else if (entry.isFile()) {
      yield childRelative;
    }
  }
}

const drift = [];
let scanned = 0;
for (const relative of walk("")) {
  if (SKIP_FILES.has(relative) || BINARY_EXT.has(NodePath.extname(relative).toLowerCase()))
    continue;
  let bytes;
  try {
    bytes = NodeFS.readFileSync(NodePath.join(ROOT, relative));
  } catch {
    continue;
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    continue;
  }
  scanned += 1;
  const out = transform(text);
  if (out === text) continue;
  drift.push(relative);
  if (WRITE) {
    // Writing the encoded string preserves the file's existing CRLF/LF line endings.
    NodeFS.writeFileSync(NodePath.join(ROOT, relative), Buffer.from(out, "utf-8"));
  }
}

if (drift.length === 0) {
  console.log(`fork branding: ${scanned} text files scanned, no upstream drift.`);
} else if (WRITE) {
  console.log(`fork branding: re-applied to ${drift.length} of ${scanned} text files:`);
  for (const file of drift) console.log(`  ${file}`);
  console.log("Next: vp run i18n:generate && vp run i18n:check, then commit the drift fix.");
} else {
  console.error(`fork branding drift in ${drift.length} of ${scanned} text files:`);
  for (const file of drift) console.error(`  ${file}`);
  console.error("Run `vp run fork:brand` after an upstream sync, then regenerate i18n catalogs.");
  process.exitCode = 1;
}
