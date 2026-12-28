#!/usr/bin/env node
/**
 * Rule 76f gate: pages that hand the visitor the same tool in the same state.
 *
 * Wording checks cannot see this. On 2026-12-26 goldcalculatorhub.com had 38 pages running one
 * calculator that opened on the same "10 g of 14K" almost everywhere, under titles promising a
 * making-charge field, a unit converter and a stone deduction it did not have; every wording and
 * structure gate had passed. mortgageamortizationcalc.com had 15 pages on one calculator.
 *
 * ST-1: 4 or more pages with the same tool AND the same opening settings. Fix: merge pages that answer
 * the same searches (Rule 60), or give each page the inputs and defaults its title promises.
 *
 * Not a fault when the tool reads the page's own data from another key (a game's system requirements):
 * that is why this warns by default.
 *
 * Reads page JSON under content/ (src/content/): `tool` or `calculator`, plus any preset / default /
 * variant / compare / family key. WARNS unless package.json has "seoGates": { "sharedTool": "enforce" }.
 *   node check-shared-tool.mjs [projectDir]
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.argv[2] ?? ".");
const LIMIT = 4;
let mode;
try { mode = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).seoGates?.sharedTool; } catch {}

const groups = new Map();
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!e.name.endsWith(".json")) continue;
    let o;
    try { o = JSON.parse(fs.readFileSync(p, "utf8")); } catch { continue; }
    if (!o || !o.slug || o.noindex) continue;
    const tool = o.tool ?? o.calculator;
    if (!tool) continue;
    const name = typeof tool === "string" ? tool : tool.component ?? tool.type ?? tool.name ?? "tool";
    // "calculator" values can be labels for one component, so they are not told apart here.
    const kind = o.tool ? `tool "${name}"` : "main calculator";
    const setup = Object.entries(o).filter(([k]) => /preset|default|variant|compare|family/i.test(k)).sort();
    const key = `${kind} | ${JSON.stringify([typeof tool === "object" ? tool : "", setup])}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(o.slug);
  }
};
for (const d of ["content", "src/content"]) if (fs.existsSync(path.join(ROOT, d))) walk(path.join(ROOT, d));

const bad = [...groups].filter(([, s]) => s.length >= LIMIT);
for (const [k, s] of bad) console.log(`  ST-1 ${s.length} pages open the same ${k.split(" | ")[0]} in the same state: ${s.join(", ")}`);
if (!bad.length) console.log("check-shared-tool: PASS");
else if (mode === "enforce") { console.error("check-shared-tool: FAIL (merge same-search pages, or give each page the inputs its title promises)"); process.exit(1); }
else console.log("check-shared-tool: WARN");
