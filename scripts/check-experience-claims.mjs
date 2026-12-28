#!/usr/bin/env node
/**
 * No invented experience — global Rules 22 and 25. Universal: every project, every content format.
 *
 *   node scripts/check-experience-claims.mjs [projectDir]          # one project (prebuild)
 *   node check-experience-claims.mjs --fleet "<projects folder>"   # report every project, change nothing
 *   node check-experience-claims.mjs --self-test                   # prove it fails and passes correctly
 *
 * WHY: the owner never supplies personal stories, and AI writers keep inventing them in the owner's
 * voice: "I tested…", "In March 2026 I started a 14-week cut", "my friend J", "readers who emailed me",
 * "she tests marketplaces with her own inventory". Google's raters score invented experience lowest,
 * and tdeecalculatorhub.com was demoted site-wide on 2026-10-07 after 40 such stories. Until
 * 2026-11-28 the gate existed only as six hand-made per-project copies, so every other site and every
 * new one had no protection. This is the shared version, installed by install-seo-gates.mjs.
 *
 * WHAT IT FAILS ON (shapes invented experience takes, not every pronoun — reader-voice "my baby",
 * UI labels like "Save my plan" and method statements stay legal):
 *   - first-person testing / using / buying / owning / trying claims ("I tested", "we tried it",
 *     "after testing 12 kettles", "hands-on", "I've been using");
 *   - "in my experience", "from personal experience", "speaking from experience";
 *   - personal history ("when I first", "years ago I", "back in 2023 I", "I learned the hard way",
 *     "saved me", "my first time");
 *   - personal circle (my friend / partner / husband / kids / clients / students / readers,
 *     "a friend of mine", "people ask me", "readers who emailed me", "I get asked");
 *   - personal credentials nobody supplied ("as a mom of two, I", "as a nurse, I");
 *   - third-person author-experience claims ("she tests", "he personally tried", "her own kitchen");
 *   - an "anecdote" / "field note" / "personal story" section type in page JSON.
 * Content files (content/, data/, posts/, *.md, *.mdx, page JSON) get all patterns. Code files
 * (app/, components/, lib/) get the same patterns except the possessive ones, since UI copy says
 * "my results". Quoted speech and questions (reader voice) are skipped. JSON keys that are not page
 * copy (slug, url, href, src, id, brief, question…) are skipped.
 *
 * REAL STORIES THE OWNER SUPPLIED: only when the owner wrote that story for that site. Allow the exact
 * sentence in package.json → "seoGates": { "experienceAllow": ["<regex>", …] }, or on a code line
 * with `// experience: allow <reason>`. Never allow a pattern wholesale.
 *
 * MODE: FAIL blocks the build. "seoGates": { "experience": "warn" } reports without blocking. The
 * installer sets "warn" only on an existing site that already fails, so a deploy is not broken
 * mid-task. The findings must still be removed (Rule 22), and then the key goes back to "enforce".
 */
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);

// ── patterns ───────────────────────────────────────────────────────────────────────────────────────
const SUBJ = String.raw`\b(?:I|I've|I have|I had|we|we've|we have|our team|our testers?|our editors?|our reviewers?)`;
// Past-tense acts only: present tense ("Can I use…", "if I buy…", "I own the 2x pass" checkbox) is reader voice.
const ACT = "tested|tried out|road-tested|bought|ordered|owned|wore|cooked|baked|grew(?! up)|planted|installed|reviewed|returned|lived in|stayed at|visited|switched to|sold|traded|unboxed|ate|drank|applied|painted|flipped|liquidated";
const PATTERNS_ALL = [
  // testing / hands-on claims ("I tested", "we bought", "our team tested", "I tried every…")
  [new RegExp(String.raw`${SUBJ}\s+(?:personally |actually |also |even |first |all |each |then |recently |finally )?(?:${ACT})\b`, "i"), "testing / using claim"],
  [/\b(?:I|we) tried (?:it|them|this|these|every|each|all|both|\d+|out|on|a few|several|dozens|hundreds|the (?:\w+ ){0,2}(?:on|for|at) (?:my|our))\b/i, "testing claim"],
  [/\b(?:after|from|in) (?:testing|trying|using|wearing|cooking with|playing) (?:\d+|dozens|hundreds|several|many|every|each|all|over|more than)\b/i, "testing claim"],
  [/\b(?:my|our) (?:own )?(?:hands-on|first-hand|firsthand) (?:test|testing|review|experience|use|trial)s?\b|\bfrom (?:my|our) (?:own )?hands-on\b|\bhands-on (?:test|tests|testing) (?:showed|shows|found|finds|revealed|confirmed)\b/i, "hands-on claim"],
  [/\bin (?:my|our) (?:own )?(?:tests?|testing|trials?|kitchen|garden|home|house|apartment|lab|studio|salon|practice|clinic)\b/i, "personal-setting claim"],
  [/\bI(?:'ve| have)? been (?:using|testing|wearing|cooking|playing|trading|selling|buying|collecting|growing|doing this|making|logging|coaching)\b/i, "personal history"],
  // "in my experience"
  [/\b(?:in|from|speaking from) (?:my|our) (?:own |personal )?experience\b|\bfrom (?:personal|first-hand|firsthand) experience\b|\bmy personal experience\b/i, "\"in my experience\""],
  // personal history
  [/\bwhen I (?:first|was|started|began|tried|bought|moved|got|had)\b|\byears ago,? I\b|\bI (?:remember|recall) (?:when|the first|my)\b|\bI learned (?:this )?the hard way\b|\b(?:saved|cost|taught|burned) me\b|\bmy (?:first|last|own) (?:time|attempt|cut|bulk|batch|pair|kit|build|season|trip|baby|pregnancy|wedding)\b/i, "personal history"],
  [/\b(?:in|during|back in|around)\s+(?:(?:early|late|mid-?)\s*)?(?:(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+)?(?:19\d\d|20\d\d),?\s+I\b(?!['’]d)/i, "dated first-person story"],
  // personal circle
  [/\bmy (?:best )?(?:friend|friends|partner|husband|wife|boyfriend|girlfriend|fiancée?|brother|sister|mom|mum|dad|mother|father|son|daughter|kids|children|toddler|grandma|grandmother|grandpa|aunt|uncle|cousin|niece|nephew|clients?|patients?|students?|readers|followers|subscribers|coach|trainer|neighbou?r|colleague|coworkers?|co-workers?|boss|teammates?)\b/i, "personal-circle claim"],
  [/\ba (?:friend|client|reader|colleague|neighbou?r) of mine\b|\bfriends? of mine\b|\b(?:people|readers?|clients?|followers|someone|friends) (?:who |that )?(?:always |often |keep |kept )?(?:ask|asks|asked|tell|tells|told|email|emails|emailed|message|messaged|send|sends|sent|show|showed|DM) me\b|\bI (?:get|got|am|'m) (?:often |always |constantly )?asked\b|\b(?:clients?|people|students|readers) I(?:'ve| have)? (?:coached|coach|worked with|helped|trained|taught)\b/i, "personal-circle claim"],
  // credentials nobody supplied
  [/\bas an? (?:mom|mum|mother|dad|father|parent|nurse|doctor|dietitian|nutritionist|trainer|coach|teacher|stylist|nail tech|technician|electrician|plumber|contractor|engineer|gamer|player|trader|bride|planner|lawyer|accountant)(?: of [\w -]{1,30})?(?: myself)?,? I\b/i, "personal-credential claim"],
  // the author's invented experience, in bios and bylines (games are full of "she uses her ult", so
  // only testing verbs with a product/marketplace object, and the author's own possessions)
  [/\b(?:she|he) (?:personally |actually )?(?:tests|tested|reviews|reviewed) (?:every|each|all|marketplaces?|products?|them|it|with)\b|\bwith (?:her|his) own (?:inventory|account|money|kitchen|salon|tools|kit)\b|\bfirsthand (?:observations?|testing)\b/i, "author-experience claim"],
];
const NEGATION = /\b(?:not|no|never|nor|don't|doesn't|didn't|do not|does not|did not|without|instead of|avoid|invent\w*|fake|fabricat\w*|pretend\w*)\b/i;
const COMPUTED = /\b(?:fonts?|browsers?|Chrome|Safari|Firefox|Edge|renderers?|devices?|emulators?|boards?|puzzles?|archive|combinations?|formula|formulas|calculators?|script|dataset|data set|engine|API|endpoint|code|unit tests?|inputs?|test cases?|Unicode|U\+[0-9A-F]{4,6}|glyphs?|code ?points?|painting|public-domain)\b/i;
// Possessive-noun patterns are unsafe in UI code ("Save my plan", "My results"); used on content only.
const POSSESSIVE = new Set(["personal-circle claim", "personal history"]);
const SECTION_TYPES = /^(anecdote|field-?note|personal-?story|my-?story|experience)$/i;
const SKIP_KEYS = new Set(["slug", "url", "href", "src", "image", "id", "key", "path", "canonical", "brief", "question", "q", "keyword", "keywords", "tags", "category", "sources", "source", "citation", "citations", "credit", "name", "license", "date", "datePublished", "dateModified", "publishDate", "authorId", "schema", "jsonLd", "icon", "color", "className", "type", "layout", "template"]);

// ── text helpers ───────────────────────────────────────────────────────────────────────────────────
const unquote = (t, code) => {
  let x = String(t)
    .replace(/<[^>]+>/g, " ")
    .replace(/&apos;|&rsquo;|&#39;/g, "'")
    .replace(/&[lr]dquo;[^&]{0,400}&[lr]dquo;/g, " ")
    .replace(/“[^”]{0,400}”/g, " ")
    .replace(/‘[^’]{0,400}’/g, " ")
    .replace(/[’]/g, "'");
  if (code) x = x.replace(/(["'`])(?:(?!\1)[^\n\\]){0,400}\?\s*\1/g, " ");
  if (!code)
    x = x
      .replace(/"[^"\n]{0,400}"/g, " ")
      .replace(/(^|[^A-Za-z])'(?:[^'\n]|(?<=[A-Za-z])'(?=[A-Za-z])){1,300}?'(?=[^A-Za-z]|$)/g, "$1 ");
  return x;
};
// A short line that ends in "?" is a reader-voice heading or FAQ question as a whole ("My teammates
// are bad. How do I find better matches?"), so it is dropped before it is cut into sentences.
const sentences = (t, code) =>
  unquote(t, code).split(/\n+/).filter((l) => !(l.trim().length < 220 && /\?\s*\**\s*$/.test(l.trim()))).join("\n").split(/\n+|(?<=[.!?])\s+/).map((s) => s.replace(/^[#>*\-\s|]+/, "").trim()).filter(Boolean);

function scanText(where, text, { code = false, allow = [], fails }) {
  for (const s of sentences(text, code)) {
    if (/\?\s*\**\s*$/.test(s)) continue; // a question is the reader's voice
    if (allow.some((a) => a.test(s))) continue;
    for (const [re, label, opt] of PATTERNS_ALL) {
      if (code && POSSESSIVE.has(label) && /\bmy\b/i.test(re.source) && !/\bI\b/.test(s)) continue;
      const m = s.match(re);
      if (!m) continue;
      // "we do not claim hands-on tests", "never 'I tested'", "Nor … a machine we owned": a denial, not a claim
      if (NEGATION.test(s.slice(0, m.index))) continue;
      // a test the build itself ran on software or data (fonts, browsers, an archive of boards) is
      // original data (Rule 22d), not invented experience
      if (/test|setting/.test(label) && COMPUTED.test(s)) continue;
      fails.push(`${where}: ${label} "${m[0].trim()}" in "${s.slice(0, 150)}${s.length > 150 ? "…" : ""}"`);
      break;
    }
  }
}

// Walk a parsed JSON page: every string value that is page copy.
function scanJson(where, node, ctx, key = "") {
  if (node == null) return;
  if (typeof node === "string") return scanText(`${where}${key ? " " + key : ""}`, node, ctx);
  if (Array.isArray(node)) return node.forEach((v, i) => scanJson(where, v, ctx, `${key}[${i}]`));
  if (typeof node === "object") {
    if (typeof node.type === "string" && SECTION_TYPES.test(node.type))
      ctx.fails.push(`${where} ${key}: "${node.type}" section — use a labelled illustrative example with computed numbers (Rule 22)`);
    for (const [k, v] of Object.entries(node)) {
      if (SKIP_KEYS.has(k)) continue;
      scanJson(where, v, ctx, key ? `${key}.${k}` : k);
    }
  }
}

const IGNORE_DIRS = new Set(["node_modules", ".next", ".git", "out", "build", "dist", ".vercel", "public", "scripts", "research", "Backlink Research & Outreach", "coverage", ".turbo"]);
const walk = (d) =>
  fs.existsSync(d)
    ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? (IGNORE_DIRS.has(e.name) || e.name.startsWith(".") ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)])
    : [];

function checkProject(ROOT) {
  const fails = [];
  let pkg = {};
  try { pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")); } catch {}
  const allow = (pkg.seoGates?.experienceAllow ?? []).map((r) => new RegExp(r, "i"));
  const ctx = { fails, allow };
  let files = 0;

  // content: any JSON / Markdown under the usual content folders
  for (const dir of ["content", "data", "posts", "blog", "articles", "guides", "_posts"]) {
    for (const f of walk(path.join(ROOT, dir))) {
      const rel = path.relative(ROOT, f);
      if (/\.json$/i.test(f)) {
        let j; try { j = JSON.parse(fs.readFileSync(f, "utf8")); } catch { continue; }
        files++; scanJson(rel, j, ctx);
      } else if (/\.(md|mdx|markdown)$/i.test(f) && !/^[A-Z0-9_-]+\.md$/.test(path.basename(f))) {
        files++;
        const body = fs.readFileSync(f, "utf8").replace(/^---[\s\S]*?\n---/, (fm) => fm.replace(/^(?!\s*(title|description|excerpt|summary)\s*:).*$/gim, "")).replace(/```[\s\S]*?```/g, " ").replace(/^\s*>.*$/gm, " ");
        scanText(rel, body, ctx);
      }
    }
  }
  // code: JSX copy in app/, components/, lib/, src/
  for (const dir of ["app", "components", "lib", "src", "pages"]) {
    for (const f of walk(path.join(ROOT, dir)).filter((x) => /\.(tsx|jsx|ts|js|mdx?)$/.test(x))) {
      if (/\.(md|mdx)$/.test(f) && dir !== "app" && dir !== "src" && dir !== "pages") continue;
      files++;
      const rel = path.relative(ROOT, f);
      fs.readFileSync(f, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "))
        .split("\n")
        .forEach((line, n) => {
          if (/^\s*\/\//.test(line) || /experience:\s*allow/i.test(line)) return;
          if (/^\s*(import|export \{|const \w+ = require)/.test(line)) return;
          scanText(`${rel}:${n + 1}`, line.replace(/\s\/\/\s.*$/, "").replace(/\{' '\}/g, " "), { ...ctx, code: true });
        });
    }
  }
  const mode = pkg.seoGates?.experience === "warn" ? "warn" : "enforce";
  return { fails: [...new Set(fails)], files, mode };
}

function report(ROOT, { fails, files, mode }) {
  console.log(`\nNo-invented-experience gate (Rules 22/25) — ${ROOT}`);
  console.log("-".repeat(72));
  if (!fails.length) {
    console.log(`PASS  ${files} file(s): no first-person testing, history, personal-circle or credential claims.`);
    return 0;
  }
  const tag = mode === "warn" ? "WARN" : "FAIL";
  for (const f of fails.slice(0, 80)) console.log(`${tag}  ${f}`);
  if (fails.length > 80) console.log(`…and ${fails.length - 80} more`);
  console.log(`${fails.length} finding(s). The owner supplied no personal stories. Delete the claim, or state the point`);
  console.log(`neutrally or as a labelled illustrative example with computed numbers (Rule 22). A story the owner`);
  console.log(`really wrote for this site goes in package.json "seoGates.experienceAllow" as its exact sentence.`);
  if (mode === "warn") console.log(`(seoGates.experience = "warn": not blocking. Remove the findings, then set "enforce".)`);
  return mode === "warn" ? 0 : 1;
}

// ── self-test: must fail on real defects AND pass on valid copy (Rule 45) ──────────────────────────
if (argv.includes("--self-test")) {
  const bad = [
    "I tested all 12 kettles over three weeks.", "We tried every brand on the list.", "In my experience, gel lasts longer.",
    "After testing 40 paddles, the Joola won.", "My friend Sarah swears by it.", "Readers who emailed me said the same.",
    "In March 2026 I started a 14-week cut.", "As a mom of two, I know this struggle.", "She tests marketplaces with her own inventory.",
    "I've been using this calculator for years.", "This saved me $200 last spring.", "A friend of mine had the same problem.",
    "I get asked this every week.", "Hands-on testing showed it overheats.", "In our kitchen the dough rose in 2 hours.",
  ];
  const good = [
    "Why won't my baby sleep?", "Type 'I tested positive' into the box.", "An illustrative 34-year-old, 165 cm, 68 kg, burns 2,050 kcal.",
    "The calculator uses the Mifflin–St Jeor equation.", "Save my plan to this browser.", "The study tested 200 adults (NIH, 2021).",
    "If you've tried everything, start with the schedule below.", "Brands tested their formulas against the ASTM standard.",
    "You can use it on any device.", "Players often ask whether the event is live.", "The wiki lists 14 weapons as of 20 November 2026.",
    "No study we found tested rinsing before a cold brew.", "Two studios publish a rate, so we used them as our basis.",
    "The page returned an error when we tried to open it.", "When Calling Card is charged, she uses it to finish.",
    "We have tried to keep this readable.", "We do not claim hands-on tests we did not do.", "The same list appears in detailed hands-on reviews.",
    "The 24 reserved slots are drawn by no font we tested.", "We tested every possible combination of quiz answers.", "I grew up in Beijing.", "My teammates are bad. How do I find better matches?", "Can I use a reverse mortgage to buy a home I bought in 2019?",
  ];
  let ok = true;
  for (const s of bad) { const f = []; scanText("t", s, { fails: f, allow: [] }); if (!f.length) { ok = false; console.log(`MISSED   ${s}`); } }
  for (const s of good) { const f = []; scanText("t", s, { fails: f, allow: [] }); if (f.length) { ok = false; console.log(`FALSE+   ${s}  →  ${f[0]}`); } }
  for (const s of ["My results", "Save my plan", "Reset my schedule", '{ question: "Can I use TDEE for weight loss?", answer: "Yes." }', "I own the 2x Money pass"]) { const f = []; scanText("t", s, { fails: f, allow: [], code: true }); if (f.length) { ok = false; console.log(`FALSE+ (code)  ${s}`); } }
  console.log(ok ? `PASS  self-test: ${bad.length} invented claims caught, ${good.length + 3} valid lines passed.` : "FAIL  self-test");
  process.exit(ok ? 0 : 1);
}

// ── fleet mode: report only ────────────────────────────────────────────────────────────────────────
const fi = argv.indexOf("--fleet");
if (fi >= 0) {
  const base = path.resolve(argv[fi + 1] ?? ".");
  const rows = [];
  for (const e of fs.readdirSync(base, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name === "Void" || / - VOID$/i.test(e.name)) continue;
    const dir = path.join(base, e.name);
    if (!fs.existsSync(path.join(dir, "package.json"))) continue;
    const r = checkProject(dir);
    rows.push([e.name, r.fails.length, r.files]);
  }
  rows.sort((a, b) => b[1] - a[1]);
  for (const [n, c, f] of rows) console.log(`${c ? "FAIL" : "PASS"}  ${String(c).padStart(4)}  ${n}  (${f} files)`);
  process.exit(0);
}

const ROOT = path.resolve(argv.find((a) => !a.startsWith("--")) ?? ".");
process.exit(report(ROOT, checkProject(ROOT)));
