// Applies rename-map.json to a saved copy of the live page and its Webflow CSS, the way the
// Webflow rename will, so the result can be compared locally before anything changes in Webflow.
//   node scripts/lumos/simulate.mjs [outDir]     (default .dev-lumos)
import { readFileSync, writeFileSync } from 'node:fs';

const out = process.argv[2] || '.dev-lumos';
const map = JSON.parse(readFileSync(new URL('./rename-map.json', import.meta.url)));
let html = readFileSync(new URL('./fixtures/index-before.html', import.meta.url), 'utf8');
let css = readFileSync(new URL('./fixtures/wf-before.css', import.meta.url), 'utf8');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// CSS: combos first (only in their parent's compound selector), then base classes.
for (const c of map.combos) {
  css = css.replace(new RegExp(`\\.${esc(c.parent)}\\.${esc(c.old)}(?![\\w-])`, 'g'), `.${c.parent}.${c.new}`);
}
for (const [a, b] of Object.entries(map.classes)) {
  css = css.replace(new RegExp(`\\.${esc(a)}(?![\\w-])`, 'g'), `.${b}`);
}
for (const [a, b] of Object.entries(map.variables)) {
  const cn = (n) => '--_spacing---' + n.replace('/', '--');
  css = css.replace(new RegExp(`${esc(cn(a))}(?![\\w-])`, 'g'), cn(b));
}

// HTML: class attributes only.
html = html.replace(/class="([^"]*)"/g, (_, list) => {
  const t = list.split(/\s+/).filter(Boolean);
  const set = new Set(t);
  const next = t.map((k) => {
    const combo = map.combos.find((c) => c.old === k && set.has(c.parent));
    if (combo) return combo.new;
    return map.classes[k] || k;
  });
  return `class="${next.join(' ')}"`;
});

writeFileSync(`${out}/wf.css`, css);
html = html.replace(/<link href="https:\/\/cdn\.prod\.website-files\.com\/[^"]+\.webflow\.shared\.[^"]+\.css"[^>]*>/, '<link href="/wf.css" rel="stylesheet" type="text/css">');
writeFileSync(`${out}/index.html`, html);
console.log('simulated rename ->', out);
