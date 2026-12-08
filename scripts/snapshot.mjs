// Saves a copy of a live Webflow page into .dev/ with its loader swapped for the local one,
// so `npm run dev` can show real markup running your local code at http://localhost:3333/
//   npm run snapshot                 home page -> .dev/index.html
//   npm run snapshot -- /about       /about    -> .dev/about/index.html
import { mkdirSync, writeFileSync } from 'node:fs';

const SITE = 'https://noa-db068e.webflow.io';
const path = process.argv[2] || '/';
const html = await (await fetch(SITE + path)).text();
const out = html.replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/gh\/[^"]*\/dist\/loader\.js"[^>]*>/, '<script src="/loader.js">');
if (out === html) console.warn('Loader tag not found on the page; saved it unchanged.');
const dir = '.dev' + (path === '/' ? '' : path.replace(/\/$/, ''));
mkdirSync(dir, { recursive: true });
writeFileSync(dir + '/index.html', out);
console.log(`Saved ${SITE}${path} -> ${dir}/index.html  (open http://localhost:3333${path})`);
