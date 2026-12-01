// Write the mitra site's address from partner.json into every file that hardcodes it.
//
// Each store reads the network URL from its links.json and its .hocon (tools + link_labels),
// and the peer origin from agent-manifest.json allowed_peers. The build has no variable for
// those, so partner.json is the one place to change; this script copies the value out.
//
// Usage:
//   node scripts/sync-partner-url.mjs           write the files
//   node scripts/sync-partner-url.mjs --check   report drift, change nothing

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

// Every site that calls the mitra network, with the .hocon that names it.
const STORES = [
  { dir: "toko-1", hocon: "toko_sambal_tini.hocon" },
  { dir: "toko-2", hocon: "toko_laundry.hocon" },
  { dir: "toko-3", hocon: "toko_digital.hocon" },
];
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
const parsed = new URL(mitraUrl);
if (mitraUrl.endsWith("/") || mitraUrl !== `${parsed.origin}${parsed.pathname}`) {
  throw new Error(`partner.json mitra_url must be the network URL: origin + folder + network name, no "/" at the end. Got "${mitraUrl}".`);
}
if (toolName(mitraUrl) !== "antar_desa") {
  throw new Error(`partner.json mitra_url must end in the network name "antar_desa". Got "${mitraUrl}".`);
}
const origin = parsed.origin;
const updates = [];

for (const store of STORES) {
  const linksFile = `${store.dir}/links.json`;
  const manifestFile = `${store.dir}/agent-manifest.json`;
  const hoconFile = `${store.dir}/${store.hocon}`;

  const links = JSON.parse(await read(linksFile));
  if (!links.networks || !links.networks.antar_desa) {
    throw new Error(`${linksFile}: no networks.antar_desa entry to fill.`);
  }
  // The address currently in use, so the .hocon and the tool name can be found unparsed.
  const previousUrl = links.networks.antar_desa.pengiriman || mitraUrl;
  links.networks.antar_desa = { ...links.networks.antar_desa, pengiriman: mitraUrl };
  updates.push({ file: linksFile, next: `${JSON.stringify(links, null, 2)}\n` });

  const manifest = JSON.parse(await read(manifestFile));
  manifest.allowed_peers = [origin];
  updates.push({ file: manifestFile, next: `${JSON.stringify(manifest, null, 2)}\n` });

  let hocon = await read(hoconFile);
  if (previousUrl !== mitraUrl) {
    // tools entry + link_labels key.
    hocon = replaceExactly(hocon, previousUrl, mitraUrl, 2, hoconFile);
    // The "Cara kerja" line names the tool the caller gets.
    hocon = replaceExactly(hocon, toolName(previousUrl), toolName(mitraUrl), 1, hoconFile);
  }
  updates.push({ file: hoconFile, next: hocon });
}

const script = await read(MITRA_SCRIPT);
updates.push({ file: MITRA_SCRIPT, next: script.replace(/(\n\s+site: ")[^"]*(",)/, `$1${origin}/$2`) });

const testFile = await read(MITRA_TEST);
updates.push({ file: MITRA_TEST, next: testFile.replace(/(const BASE = ")[^"]*(";)/, `$1${origin}$2`) });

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
  console.log("Now rebuild every store: node ../../agentic-web/skills/agentify-website/scripts/build_network.mjs <network>.hocon --manifest agent-manifest.json");
} else {
  console.log(`Nothing to do: every file already uses ${mitraUrl}.`);
}
