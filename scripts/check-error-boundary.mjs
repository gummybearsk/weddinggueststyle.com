#!/usr/bin/env node
/**
 * Rule 62. Fails the build when a Next.js app-router site lacks its own error pages, because a crash
 * then renders Next's generic "Application error" shell, identical on every site, with no canonical.
 *   node scripts/check-error-boundary.mjs [projectDir]
 *   node check-error-boundary.mjs --fleet <folder>     every Next.js project in a folder
 *
 * Sites with several root layouts (route groups such as app/(en), app/(es), each with its own
 * layout, and no app/layout) need error.tsx in every such group and global-error.tsx in app/.
 *
 * Also WARNS (never fails, so existing sites keep building) when an error page carries a robots
 * noindex: Google's renderer can land on that page after a transient failure, such as script files
 * replaced by a deploy between fetch and render, and the noindex then drops a healthy page from the
 * index (weddinggueststyle.com /casual-wedding-guest-dresses, 2026-11-12). Fix: remove the meta and
 * reload once on ChunkLoadError (lib/chunkReload.ts in the trend-track starter).
 */
import fs from "node:fs"; import path from "node:path";
const EXT = ["tsx", "jsx", "ts", "js"];
function check(root) {
  let pkg; try { pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")); } catch { return null; }
  if (!pkg.dependencies?.next && !pkg.devDependencies?.next) return null;
  const app = ["app", "src/app"].map((a) => path.join(root, a)).find((a) => fs.existsSync(a));
  if (!app) return null;
  const faults = [], warns = [];
  const find = (dir, base) => EXT.map((e) => path.join(dir, `${base}.${e}`)).find((p) => fs.existsSync(p));
  // Multiple root layouts (one per language, Rule 74 LANG-MATCH): app/ has no layout, each route
  // group "(xx)" with its own layout is a root and needs its own error page; global-error stays in app/.
  const groupRoots = find(app, "layout") ? [] : fs.readdirSync(app, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^\(.+\)$/.test(d.name) && find(path.join(app, d.name), "layout"))
    .map((d) => path.join(app, d.name));
  const targets = [["global-error", /<html/i, app]];
  if (groupRoots.length) for (const g of groupRoots) targets.unshift(["error", /use client/, g]);
  else targets.unshift(["error", /use client/, app]);
  for (const [base, must, dir] of targets) {
    const f = find(dir, base);
    if (!f) faults.push(`missing ${path.relative(root, dir)}/${base}.tsx`);
    else {
      const read = (p) => fs.readFileSync(p, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      let t = read(f);
      // A route group may re-export the shared boundary: export { default } from '../error'. Judge the
      // file it points to; the re-exporting file still needs its own "use client" (forsakenhub.com, 2026-12-26).
      const re = t.match(/export\s*\{\s*default\s*\}\s*from\s*["'](\.[^"']+)["']/)?.[1];
      if (re && /use client/.test(t)) {
        const to = path.resolve(path.dirname(f), re), src = [to, ...EXT.map((e) => `${to}.${e}`)].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
        if (src) t = read(src);
      }
      if (!must.test(t) || !/export default/.test(t)) faults.push(`${path.relative(root, f)} is not a working boundary`);
      if (/Application error: a (client|server)-side exception/i.test(t)) faults.push(`${path.relative(root, f)} repeats the generic error text`);
      if (/<meta[^>]*name=["']robots["'][^>]*noindex/i.test(t)) warns.push(`${path.relative(root, f)} has a robots noindex (a transient render failure can de-index a good page)`);
    }
  }
  faults.warns = warns;
  return faults;
}
const args = process.argv.slice(2);
if (args[0] === "--fleet") {
  let bad = 0, n = 0, warned = 0;
  for (const d of fs.readdirSync(args[1], { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const r = check(path.join(args[1], d.name)); if (r === null) continue; n++;
    if (r.length) { bad++; console.log(`FAIL ${d.name}: ${r.join("; ")}`); }
    if (r.warns.length) { warned++; console.log(`WARN ${d.name}: ${r.warns.join("; ")}`); }
  }
  console.log(`${bad ? "FAIL" : "PASS"} — ${n - bad}/${n} Next.js projects have error boundaries; ${warned} with a noindex on an error page`);
  process.exit(bad ? 1 : 0);
}
const r = check(path.resolve(args[0] || "."));
if (r?.length) { for (const f of r) console.error(`FAIL error-boundary: ${f}`); console.error("fix: add site-specific app/error.tsx and app/global-error.tsx (Rule 62; template in the quick-site starter)."); process.exit(1); }
for (const w of r?.warns ?? []) console.error(`WARN error-boundary: ${w}`);
console.log("PASS error-boundary");
