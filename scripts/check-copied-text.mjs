#!/usr/bin/env node
/**
 * Copied-wording gate (Rules 21 / 35 / 63). Shared; installed as `postbuild` by install-seo-gates.mjs.
 *
 * This is the WORDING half of check-templating.mjs, which runs it on every build and refuses to pass
 * without it (owner, 2026-12-26: "the template check should check wording, not only structure"). Alone it
 * is used for --live reads. It compares the WORDING of
 * every page that asks to be indexed: numbers are masked, each page becomes a set of six-word phrases,
 * and a page is "copied" when at least half of its phrases also appear in one other page.
 *
 * FAIL when 5 or more pages are copied AND they are over 20% of the indexable pages. Measured 2026-12-26
 * on 31 live sites: 29 had none, one had 12%, and energypips.com (dropped by Google 12-13) had 31% even
 * after a first cut. Fix: noindex or drop the copies nobody searches for, or give each page its own
 * content. Never add filler: it makes this number worse.
 *
 * It BLOCKS by default, published pages included, because noindexing a page is not a rewrite.
 * package.json "seoGates": { "copiedText": "warn" } reports only (owner-protected sites).
 *
 * Unpublished pages are stricter: ONE scheduled page repeating half of any other page fails, before it
 * ships. check-templating.mjs passes source pages the build has not rendered on stdin (--extra).
 *
 *   node scripts/check-copied-text.mjs [projectDir]
 *   node check-copied-text.mjs --live=example.com     every sitemap URL of a live site
 */
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";

const argv = process.argv.slice(2);
const ROOT = path.resolve(argv.find((a) => !a.startsWith("--")) ?? ".");
const LIVE = argv.find((a) => a.startsWith("--live="))?.slice(7);
const COPIED = 0.5, MAX_SHARE = 0.2, MIN_PAGES = 5, MIN_WORDS = 120;

let mode = "enforce";
if (!LIVE) try { mode = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).seoGates?.copiedText ?? mode; } catch {}
// Owner-protected sites: report only, never block.
if (!LIVE) try {
  const ex = JSON.parse(fs.readFileSync(path.join(process.env.HOME ?? "", ".claude/skills/_shared/templating/owner-exempt.json"), "utf8"));
  if ((ex.domains ?? []).some((d) => path.basename(ROOT).toLowerCase() === d.toLowerCase())) mode = "warn";
} catch {}

function phrases(html) {
  if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) return null;
  const main = html.match(/<main[\s\S]*<\/main>/i)?.[0] ?? html;
  const text = main
    .replace(/<(script|style|svg|nav|footer|form)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").toLowerCase()
    .replace(/\d+/g, "#");
  // Any script (CJK has no spaces, so its characters count as words).
  const w = text.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]|[\p{L}#]+/gu) ?? [];
  if (w.length < MIN_WORDS) return null;
  const s = new Set();
  for (let i = 0; i + 6 <= w.length; i++) s.add(w.slice(i, i + 6).join(" "));
  return s;
}

const curl = (u) => new Promise((ok) => execFile("curl", ["-sL", "--max-time", "25", u], { maxBuffer: 5e7 }, (e, out) => ok(out ?? "")));
const pages = [], unread = [];
if (LIVE) {
  const urls = [...(await curl(`https://${LIVE}/sitemap.xml`)).matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
  if (!urls.length) { console.error(`FAIL  copied-text: no URLs in https://${LIVE}/sitemap.xml`); process.exit(1); }
  let i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < urls.length) { const u = urls[i++]; 
      let h = ""; for (let t = 0; t < 4 && !/<\/html>/i.test(h); t++) { if (t) await new Promise((r) => setTimeout(r, 1500 * t)); h = await curl(u); }
      if (!/<\/html>/i.test(h)) { unread.push(u); continue; }
      const p = phrases(h); if (p) pages.push({ id: new URL(u).pathname, p }); }
  }));
  // A page that could not be read is not a page that passed: refuse a verdict on a partial read.
  if (unread.length) { console.log(`UNKNOWN  copied-text: ${unread.length} of ${urls.length} URLs could not be read (e.g. ${unread[0]}); run it again`); process.exit(2); }
} else {
  const base = [".next/server/app", "out", "dist", "build"].map((d) => path.join(ROOT, d)).find((d) => fs.existsSync(d));
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f);
      else if (e.name.endsWith(".html") && !/^(_not-found|_global-error|404|500|_error)/.test(e.name)) {
        const p = phrases(fs.readFileSync(f, "utf8"));
        if (p) pages.push({ id: "/" + path.relative(base, f).replace(/(^|\/)index\.html$|\.html$/, ""), p });
      }
    }
  };
  if (base) walk(base);
}
// Source pages the build has not rendered: [{ id, html, unpublished }].
let newBad = [];
if (argv.includes("--extra")) {
  const seen = new Set(pages.map((p) => p.id.split("/").pop()));
  const extra = JSON.parse(fs.readFileSync(0, "utf8")).filter((x) => x.unpublished || !seen.has(x.id.split("/").pop()))
    .map((x) => ({ id: "/" + x.id, unpublished: x.unpublished, p: phrases(x.html) })).filter((x) => x.p);
  const all = [...pages.filter((p) => !extra.some((x) => x.id.split("/").pop() === p.id.split("/").pop())), ...extra];
  for (const a of extra.filter((x) => x.unpublished)) {
    let best = 0, near = "";
    for (const b of all) {
      if (a === b) continue;
      let n = 0;
      for (const x of a.p) if (b.p.has(x)) n++;
      if (n / a.p.size > best) { best = n / a.p.size; near = b.id; }
    }
    if (best >= COPIED) newBad.push({ id: a.id, near, best });
  }
  const un = extra.filter((x) => x.unpublished).length;
  if (newBad.length) {
    console.log(`${mode === "enforce" ? "FAIL" : "WARN"}  copied-text: ${newBad.length} of ${un} unpublished page(s) repeat at least half of another page's wording`);
    for (const c of newBad.slice(0, 10)) console.log(`      ${c.id} ~ ${c.near}  ${Math.round(c.best * 100)}%`);
    console.log("      Fix: rewrite or drop these unpublished pages before they ship.");
  } else if (un) console.log(`PASS  copied-text: ${un} unpublished page(s), none repeats half of another page's wording`);
}
const newFail = newBad.length > 0 && mode === "enforce";
if (pages.length < MIN_PAGES) { console.log(`SKIP  copied-text: ${pages.length} indexable page(s) with text to compare`); process.exit(newFail ? 1 : 0); }

const copied = [];
for (const a of pages) {
  let best = 0, near = "";
  for (const b of pages) {
    if (a === b) continue;
    let n = 0;
    for (const x of a.p) if (b.p.has(x)) n++;
    if (n / a.p.size > best) { best = n / a.p.size; near = b.id; }
  }
  if (best >= COPIED) copied.push({ id: a.id, near, best });
}
const share = copied.length / pages.length;
const line = `${copied.length} of ${pages.length} indexable pages (${Math.round(share * 100)}%) repeat at least half of another page's wording (limit ${MAX_SHARE * 100}%)`;
const bad = copied.length >= MIN_PAGES && share > MAX_SHARE;
console.log(`${bad ? (mode === "enforce" ? "FAIL" : "WARN") : "PASS"}  copied-text: ${line}`);
for (const c of copied.sort((a, b) => b.best - a.best).slice(0, bad ? 10 : 3)) console.log(`      ${c.id} ~ ${c.near}  ${Math.round(c.best * 100)}%`);
if (bad) console.log("      Fix: noindex or drop the copies nobody searches for, or give each its own content. Never add filler text.");
process.exit((bad && mode === "enforce") || newFail ? 1 : 0);
