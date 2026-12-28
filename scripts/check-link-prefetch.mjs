#!/usr/bin/env node
/**
 * Request-cost gate for Next.js sites. Website Rule 70.
 *
 *   node scripts/check-link-prefetch.mjs [projectDir]
 *   node ~/.claude/skills/_shared/link-prefetch/check-link-prefetch.mjs --fleet "<projects folder>"
 *
 * WHY: next/link prefetches every link as it scrolls into view. On
 * chinesegendercalendar.org that was 58-82% of all requests to Vercel (97-196
 * requests per page view instead of 15-16) and used up the plan's included
 * requests (Oct 26-Nov 25 2026 invoice). All 28 other sites measured the same day
 * had it too (40-81% of homepage requests). Nothing errors, nothing looks slow,
 * and no build check saw it.
 *
 * LK-0  The project uses next/link but has no wrapper at components/Link.tsx.
 * LK-1  A file other than the wrapper imports next/link.
 * LK-2  A link forces prefetching on (prefetch / prefetch={true}).
 * LK-3  An icon / share-image route sets runtime = 'edge', so it is rendered on
 *       every request and never cached. Without the line it is built once.
 *
 * Mode: FAIL (exit 1) when package.json has "seoGates": { "links": "enforce" },
 * otherwise WARN (exit 0). New sites set enforce; an existing site sets it in the
 * session that fixes it. A reviewed exception carries `// link-prefetch: allow <reason>`
 * on the same line.
 */
import fs from 'node:fs';
import path from 'node:path';

const TEMPLATE = '~/.claude/skills/_shared/link-prefetch/Link.tsx';
const EXT = /\.(tsx|jsx|ts|js|mjs)$/;
const SKIP = new Set(['node_modules', '.next', '.vercel', '.git', 'out', 'dist', 'build', 'scripts', 'research', 'public', 'Backlink Research & Outreach']);
const isWrapper = (rel) => /(^|\/)components\/Link\.(tsx|jsx)$/.test(rel);
const isImageRoute = (rel) => /(^|\/)(icon|apple-icon|opengraph-image|twitter-image)\.(tsx|jsx|ts|js)$/.test(rel);
const IMPORT = /(from\s+|import\s*\(\s*|require\s*\(\s*)['"]next\/link(\.js)?['"]/;
const FORCED = /<Link\b[^>]*\sprefetch(\s*=\s*\{\s*true\s*\}|\s*=\s*["']true["']|(?=[\s/>]))/;
const EDGE = /^\s*export\s+const\s+runtime\s*=\s*['"](edge|experimental-edge)['"]/;

function walk(dir, out) {
  let ents = [];
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    if (SKIP.has(e.name) || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (EXT.test(e.name)) out.push(p);
  }
  return out;
}

export function check(root) {
  let pkg;
  try { pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')); } catch { return { skip: 'no package.json' }; }
  if (!pkg.dependencies?.next && !pkg.devDependencies?.next) return { skip: 'not a Next.js project' };
  const findings = [];
  let wrapper = null, importers = 0;
  for (const file of walk(root, [])) {
    const rel = path.relative(root, file).split(path.sep).join('/');
    if (isWrapper(rel)) { wrapper = rel; continue; }
    fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (line.includes('link-prefetch: allow')) return;
      const at = `${rel}:${i + 1}`;
      if (IMPORT.test(line)) { importers++; findings.push(`LK-1  ${at}  imports next/link. Import Link from the wrapper (components/Link) instead.`); }
      if (FORCED.test(line)) findings.push(`LK-2  ${at}  forces prefetch on. Remove the prefetch prop.`);
      if (isImageRoute(rel) && EDGE.test(line)) findings.push(`LK-3  ${at}  runtime = 'edge' renders this image on every request. Delete the line so it is built once.`);
    });
  }
  if (importers && !wrapper) findings.unshift(`LK-0  no components/Link.tsx wrapper. Copy ${TEMPLATE} into the project's components folder, then switch every next/link import to it.`);
  return { findings, importers, enforce: pkg.seoGates?.links === 'enforce' };
}

const args = process.argv.slice(2);
const fleetAt = args.indexOf('--fleet');
if (fleetAt !== -1) {
  const folder = args[fleetAt + 1];
  for (const name of fs.readdirSync(folder).sort()) {
    const r = check(path.join(folder, name));
    if (r.skip) continue;
    const n = (code) => r.findings.filter((f) => f.startsWith(code)).length;
    console.log(`${r.findings.length ? 'OPEN ' : 'CLEAN'}  ${name}  next/link imports: ${n('LK-1')}  forced prefetch: ${n('LK-2')}  edge image routes: ${n('LK-3')}  ${r.enforce ? '(enforced)' : ''}`);
  }
} else {
  const r = check(path.resolve(args.find((a) => !a.startsWith('--')) ?? '.'));
  if (r.skip) console.log(`SKIP  check-link-prefetch: ${r.skip}`);
  else if (!r.findings.length) console.log(`PASS  check-link-prefetch: links prefetch on hover/touch/focus only; image routes are static${r.enforce ? '' : '  (set "seoGates": { "links": "enforce" } to lock it)'}`);
  else {
    const head = r.findings.slice(0, 12).map((f) => '  ' + f).join('\n') + (r.findings.length > 12 ? `\n  … and ${r.findings.length - 12} more` : '');
    if (r.enforce) { console.error(`FAIL  check-link-prefetch: ${r.findings.length} problem(s)\n${head}`); process.exit(1); }
    console.log(`WARN  check-link-prefetch: ${r.findings.length} problem(s) — every visible link is prefetched (Rule 70). Fix, measure, then set "seoGates": { "links": "enforce" }.\n${head}`);
  }
}
