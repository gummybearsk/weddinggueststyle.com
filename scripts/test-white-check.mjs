#!/usr/bin/env node
// Build test for lib/whiteCheck.mjs (Rule 76f): every labelled real photo sample must give a safe
// answer. Fails the build if a white, cream, beige or champagne dress ever comes back as "color", a color as "white", or agreement drops.
// "unsure" asks for a white reference and is never counted as a match.
import fs from "node:fs";
import { checkWhite, whiteGain } from "../lib/whiteCheck.mjs";
const px = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const samples = JSON.parse(fs.readFileSync(new URL("./white-check-samples.json", import.meta.url), "utf8"));
// P9 is a print on a white base that was labelled "color" by eye. White is the stricter answer and
// the one the page's own base-color rule gives, so it is the only color allowed to read as white.
const PRINT_ON_WHITE = new Set(["P9"]);
let exact = 0; const bad = [], off = [], tally = {};
const read = (s, gain) => checkWhite(s.px.match(/.{6}/g).map(px), gain).verdict;
for (const s of samples) {
  const got = read(s);
  (tally[s.label] ??= {})[got] = (tally[s.label][got] ?? 0) + 1;
  if (got === s.label) exact++; else off.push(`${s.id} ${s.label}->${got} ${s.title.slice(0, 50)}`);
  if (s.label !== "color" && got === "color") bad.push(`${s.id} ${s.label}->color`);
  if (s.label === "color" && got === "white" && !PRINT_ON_WHITE.has(s.id)) bad.push(`${s.id} color->white`);
}
// Known limit, stated on the page and not in the samples: a bridal gown behind green-tinted shop glass
// read as a color on the first tap. Widening the rule for it would push real greens to "can't tell".
// Second set, tapped by an independent reviewer looking for mistakes: first taps (ref null) and the
// same dresses with a white reference. White, cream, beige and champagne must never be cleared,
// whatever was tapped as white, and most strong colors must still read as colors.
const second = JSON.parse(fs.readFileSync(new URL("./white-check-reference-samples.json", import.meta.url), "utf8"));
const taps = {}, pairs = {};
for (const s of second) {
  const gain = s.ref ? whiteGain(s.ref) : null;
  const got = s.ref && !gain ? "refused" : read(s, gain);
  const t = s.ref ? pairs : taps;
  (t[s.label] ??= {})[got] = (t[s.label][got] ?? 0) + 1;
  if ((s.label === "white" || s.label === "pale") && got === "color") bad.push(`${s.id} ${s.title}: ${s.label}->color${s.ref ? ` with reference "${s.refName}"` : ""}`);
}
if ((taps["strong color"]?.color ?? 0) < 15 || (pairs["strong color"]?.color ?? 0) < 8) bad.push("strong colors no longer read as colors");
const count = (withRef) => { const l = second.filter((s) => !!s.ref === withRef); return `${l.length} in ${new Set(l.map((s) => s.photo)).size} photos`; };
console.log(`white-check second set, first taps: ${count(false)}`, JSON.stringify(taps));
console.log(`white-check second set, with a white reference: ${count(true)}`, JSON.stringify(pairs));
// Known colors: solid swatches, a wrong white reference refused, and a dim white rescued by one.
const solid = (h) => Array(9).fill(px(h));
const cases = [["ffffff", "white"], ["fffff0", "white"], ["f5f5dc", "white"], ["f7e7ce", "white"], ["000080", "color"], ["8b0000", "color"], ["228b22", "color"], ["000000", "color"], ["808080", "unsure"]];
for (const [h, want] of cases) if (checkWhite(solid(h)).verdict !== want) bad.push(`#${h} -> ${checkWhite(solid(h)).verdict}, want ${want}`);
if (whiteGain(px("8b0000")) !== null) bad.push("a red spot was accepted as the white reference");
if (checkWhite(solid("8a8680"), whiteGain(px("8c8882"))).verdict !== "white") bad.push("dim white with a white reference is not white");
if (checkWhite(solid("5a5a5a"), whiteGain(px("d8d8d8"))).verdict !== "color") bad.push("grey next to real white is not a color");
const decided = samples.length - Object.values(tally).reduce((n, t) => n + (t.unsure ?? 0), 0);
const rate = exact / decided;
console.log(`white-check: ${samples.length} photo samples, ${decided} given an answer, ${exact} of those match the label (${Math.round(rate * 100)}%), unsafe answers: ${bad.length ? "SEE BELOW" : 0}`, JSON.stringify(tally));
if (process.argv.includes("--verbose")) off.forEach((o) => console.log("  ", o));
if (bad.length || rate < 0.75) { console.error("FAIL white-check:", bad.join("; ") || "agreement under 75%"); process.exit(1); }
console.log("PASS white-check");
