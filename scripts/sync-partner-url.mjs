// Write the mitra site's address from partner.json into every file that hardcodes it.
//
// The runtime reads the network URL from links.json, the .hocon (tools + link_labels)
// and the origin from agent-manifest.json allowed_peers. The build has no variable for
// those, so partner.json is the one place to change; this script copies the value out.
//
// Usage:
//   node scripts/sync-partner-url.mjs           write the files
//   node scripts/sync-partner-url.mjs --check   report drift, change nothing

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const TOKO_HOCON = "toko-1/toko_sambal_tini.hocon";
const TOKO_LINKS = "toko-1/links.json";
const TOKO_MANIFEST = "toko-1/agent-manifest.json";
const MITRA_SCRIPT = "mitra/script.js";
const MITRA_TEST = "mitra/tests/agentified.test.mjs";

const read = (file) => readFile(path.join(ROOT, file), "utf8");
const write = (file, text) => writeFile(path.join(ROOT, file), text);

/** The tool name the model sees, as the runtime derives it (runner.js, safeName). */
function toolName(url) {
  const name = new URL(url).pathname.replace(/^\//, "");
  return name.replace(/[^A-Za-z0-9_]/g, "_").replace(/^_+/, "").slice(0, 60) || "tool";
}

/** Replace every occurrence and fail loudly when the file is not the shape it expects. */
function replaceExactly(text, from, to, expected, file) {
  const parts = text.split(from);
  const found = parts.length - 1;
  if (found !== expected) {
    throw new Error(`${file}: expected ${expected} occurrence(s) of "${from}", found ${found}. Fix by hand.`);
  }
  return parts.join(to);
}

const mitraUrl = JSON.parse(await read("partner.json")).mitra_url;
const origin = new URL(mitraUrl).origin;
if (mitraUrl.endsWith("/") || mitraUrl !== `${origin}${new URL(mitraUrl).pathname}`) {
  throw new Error(`partner.json mitra_url must be the network URL: origin + folder + network name, no "/" at the end. Got "${mitraUrl}".`);
}
if (toolName(mitraUrl) !== "antar_desa") {
  throw new Error(`partner.json mitra_url must end in the network name "antar_desa". Got "${mitraUrl}".`);
}

// The address currently in use, so the .hocon and the tool name can be found without parsing it.
const links = JSON.parse(await read(TOKO_LINKS));
const previousUrl = links.networks.antar_desa?.pengiriman || mitraUrl;
const renamed = previousUrl !== mitraUrl;

const updates = [];

links.networks.antar_desa = { ...(links.networks.antar_desa || {}), pengiriman: mitraUrl };
updates.push({ file: TOKO_LINKS, next: `${JSON.stringify(links, null, 2)}\n` });

const manifest = JSON.parse(await read(TOKO_MANIFEST));
manifest.allowed_peers = [origin];
updates.push({ file: TOKO_MANIFEST, next: `${JSON.stringify(manifest, null, 2)}\n` });

let hocon = await read(TOKO_HOCON);
if (renamed) {
  // tools entry + link_labels key.
  hocon = replaceExactly(hocon, previousUrl, mitraUrl, 2, TOKO_HOCON);
  // The "How to work" line names the tool the caller gets.
  hocon = replaceExactly(hocon, toolName(previousUrl), toolName(mitraUrl), 1, TOKO_HOCON);
}
updates.push({ file: TOKO_HOCON, next: hocon });

const script = await read(MITRA_SCRIPT);
updates.push({ file: MITRA_SCRIPT, next: script.replace(/(\n\s+site: ")[^"]*(",)/, `$1${origin}/$2`) });

const test = await read(MITRA_TEST);
updates.push({ file: MITRA_TEST, next: test.replace(/(const BASE = ")[^"]*(";)/, `$1${origin}$2`) });

const check = process.argv.includes("--check");
const drifted = [];
for (const { file, next } of updates) {
  if ((await read(file)) === next) continue;
  drifted.push(file);
  if (!check) await write(file, next);
}

if (check) {
  if (drifted.length) {
    console.log(`Drift from partner.json (${mitraUrl}):`);
    for (const file of drifted) console.log(`  - ${file}`);
    console.log("Run: node scripts/sync-partner-url.mjs");
    process.exitCode = 1;
  } else {
    console.log(`OK: every file matches partner.json (${mitraUrl}).`);
  }
} else if (drifted.length) {
  console.log(`Wrote ${mitraUrl} into:`);
  for (const file of drifted) console.log(`  - ${file}`);
  console.log("Now rebuild toko-1: node ../../agentic-web/skills/agentify-website/scripts/build_network.mjs toko_sambal_tini.hocon --manifest agent-manifest.json");
} else {
  console.log(`Nothing to do: every file already uses ${mitraUrl}.`);
}
