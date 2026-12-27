// Collects a preview (title, description, image) for every outside link in the stories and every company's website, so hovering a link can
// show it without calling any other service. Writes src/lib/link-previews.json (committed).
//   npm run previews              only looks up links that are new, or that failed last time
//   npm run previews -- --all     looks up every link again
// `npm run release` runs it too. It reads the published stories, so publish a new story first.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const SITE = 'https://noa-db068e.webflow.io';
const FILE = 'src/lib/link-previews.json';
// Stories no page links to, so following the site's links does not reach them.
const UNLISTED = [
  'aether-raises-2-5m-for-al-for-rooftop-solar',
  'ai-in-the-built-world',
  'ai-startup-splight-raises-12-million-for-tech-allowing-more-clean-energy-on-the-grid',
  'decarbonising-the-built-world',
  'ers-secures-eu5m-in-funding-to-expand-certification-capacity',
  'european-vc-investment-rises-as-money-flows-to-the-energy-sector',
  'exclusive-climate-risk-startup-climate-x-raises-18m-series-a-to-expand-to-the-us',
  'green-energy-installer-training-startup-smalt-raises-eu8m',
  'quantum-development-and-the-future-of-robotics',
  'state-of-built-world-tech-2',
  'the-future-of-buildings',
  'under-construction-why-built-world-startups-attract-vc-cash',
  'varm-raises-eu5-7m-seed-to-address-skill-gaps-in-building-insulation',
  'webinar---sobwt',
  'what-european-vcs-are-betting-on-for-2025',
  'why-we-invested-in-span',
  'will-dry-powder-boost-european-vc-investment'
];
const all = process.argv.includes('--all');
const UA = 'Mozilla/5.0 (compatible; LinkPreview/1.0)';

const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&(quot|apos|lt|gt|nbsp|amp|rsquo|lsquo|rdquo|ldquo|ndash|mdash|hellip);/g, (_, n) => ({
    quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', amp: '&', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…',
  })[n]);
const clean = (s, max) => {
  const t = decode(decode(s || '')).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max).replace(/\s+\S*$/, '') + '…' : t;
};

async function pool(items, size, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await fn(queue.shift()); }));
}

async function page(path) {
  try {
    const res = await fetch(SITE + path, { signal: AbortSignal.timeout(20000) });
    return res.ok ? await res.text() : '';
  } catch { return ''; }
}

// Follow the site's own pages (home, portfolio, team, companies, stories) to find every story.
async function findLinks() {
  const seen = new Set();
  const links = new Set();
  let stories = 0;
  let companies = 0;
  let next = ['/', '/portfolio', '/team', ...UNLISTED.map((s) => '/stories/' + s)];
  while (next.length) {
    const found = new Set();
    await pool(next, 6, async (path) => {
      seen.add(path);
      const html = await page(path);
      for (const [, p] of html.matchAll(/href="(\/(?:stories|case-studies|team)\/[^"#?]+)"/g)) found.add(p);
      for (const [, s] of html.matchAll(/data-(?:st|co|pf)[a-z-]*slug="([a-z0-9-]+)"/g)) found.add('/stories/' + s);
      for (const [, s] of html.matchAll(/data-[a-z-]*slug="[^"]*"[^>]*>\s*([a-z0-9-]+)\s*</g)) ['/stories/', '/case-studies/', '/team/'].forEach((d) => found.add(d + s));
      if (path.startsWith('/case-studies/')) {
        for (const [tag] of html.matchAll(/<a\s[^>]*data-co-website[^>]*>/g)) {
          const href = tag.match(/\shref="(https?:[^"]+)"/)?.[1];
          if (href) { links.add(decode(href).trim()); companies += 1; }
        }
        return;
      }
      if (!path.startsWith('/stories/') || !html) return;
      stories += 1;
      const body = html.split('data-sy-body')[1] || '';
      for (const [, href] of body.matchAll(/<a[^>]*\shref="(https?:[^"]+)"/g)) {
        const url = decode(href).trim();
        try { if (new URL(url).host !== new URL(SITE).host) links.add(url); } catch { /* not a real address */ }
      }
    });
    next = [...found].filter((p) => !seen.has(p));
  }
  console.log(`${stories} stories, ${companies} company websites, ${links.size} different links`);
  if (process.argv.includes('--list')) console.log([...seen].filter((p) => p.startsWith('/stories/')).join('\n'));
  return [...links].sort();
}

// Only images that load from the noa site and are not huge.
async function usable(src) {
  const res = await fetch(src, { headers: { 'User-Agent': UA, Referer: SITE + '/' }, signal: AbortSignal.timeout(15000) });
  if (!res.ok || !/^image\//.test(res.headers.get('content-type') || '')) { await res.body?.cancel(); return false; }
  return (await res.arrayBuffer()).byteLength < 1500000;
}

async function preview(url) {
  if (/^https:\/\/(www\.youtube\.com\/watch|youtu\.be\/)/.test(url)) {
    const res = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url), { signal: AbortSignal.timeout(20000) });
    if (!res.ok) return null;
    const v = await res.json();
    return { t: clean(v.title, 110), d: clean(v.author_name, 170), i: v.thumbnail_url };
  }
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml' },
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok || !/html/.test(res.headers.get('content-type') || '')) return null;
  const html = (await res.text()).slice(0, 600000);
  const meta = {};
  for (const [tag] of html.matchAll(/<meta\s[^>]*>/gi)) {
    const key = tag.match(/(?:property|name)\s*=\s*["']?([^"'\s>]+)/i)?.[1]?.toLowerCase();
    const value = tag.match(/content\s*=\s*"([^"]*)"/i)?.[1] ?? tag.match(/content\s*=\s*'([^']*)'/i)?.[1];
    if (key && value && !meta[key]) meta[key] = value;
  }
  const title = clean(meta['og:title'] || meta['twitter:title'] || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 110);
  // Pages that only show a robot check are no use as a preview.
  if (!title || /just a moment|access denied|attention required|are you a robot|robot or human|captcha|page not found|^40\d|^error|^security check/i.test(title)) return null;
  // Old addresses sometimes get taken over by gambling or spam sites.
  if (/casino|betting|slot gacor|poker|viagra/i.test(title)) { console.warn(`Looks taken over, check this link: ${url}`); return false; }
  const out = { t: title };
  if (/(^|\.)linkedin\.com$/.test(new URL(url).host)) return out; // people: name only
  const text = clean(meta['og:description'] || meta.description || meta['twitter:description'], 170);
  if (text) out.d = text;
  try {
    const img = new URL(decode(meta['og:image:secure_url'] || meta['og:image'] || meta['twitter:image'] || ''), res.url);
    const src = img.href.replace(/^http:/, 'https:');
    if ((meta['og:image'] || meta['twitter:image']) && await usable(src)) out.i = src;
  } catch { /* no image */ }
  return out;
}

const old = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
const links = await findLinks();
if (!links.length) { console.warn('No links found (site unreachable?); previews left as they are.'); process.exit(0); }
const out = {};
const failed = [];
await pool(links, 8, async (url) => {
  if (old[url] && !all) { out[url] = old[url]; return; }
  let p = null;
  try { p = await preview(url); } catch { /* unreachable */ }
  if (p || (old[url] && p !== false)) out[url] = p || old[url];
  else failed.push(url);
});
writeFileSync(FILE, JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + '\n');
console.log(`${Object.keys(out).length} previews saved, ${failed.length} sites gave none (those links show the site name only)`);
if (process.argv.includes('--list')) console.log(failed.sort().join('\n'));
