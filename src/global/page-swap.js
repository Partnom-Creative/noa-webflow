// Goes to another page of the site without the browser leaving this one, so the back button can play the whole
// page transition: the browser only waits for an animation when it stays on the same page.
//   1. The next page's HTML is fetched while the hill rises.
//   2. Once the screen is covered, the whole document is written anew from that HTML. Every script on it (Webflow's,
//      GSAP, ours) then runs from the start, exactly as on a normal load, so page code needs no clean-up of its own.
// Whenever that is not possible (slow connection, error page, another site) the caller loads the page the normal way.
//
// This module also keeps the scroll position of every history entry, as the browser's own way of restoring it
// would move the old page while it is still in view.
import { COVER_COLOR, coverStyle } from '../lib/transition-cover.js';

const SCROLLS = 'noa:scroll'; // sessionStorage: history entry key -> scroll position
const TIMEOUT = 8000;

const pathOf = (url) => url.pathname + url.search;
let entry = null; // { key, i } of the page on screen. i = how many pages of the site came before it

function scrolls() {
  try { return JSON.parse(sessionStorage.getItem(SCROLLS)) || {}; } catch (e) { return {}; }
}

export function saveScroll() {
  if (!entry) return;
  const all = scrolls();
  all[entry.key] = Math.round(window.scrollY);
  try { sessionStorage.setItem(SCROLLS, JSON.stringify(all)); } catch (e) { /* it opens at the top */ }
}

// Back to where the visitor was on this page, or to the #anchor in the address.
export function restoreScroll() {
  if (history.scrollRestoration !== 'manual') return; // the browser does it
  const y = entry && scrolls()[entry.key];
  const target = y === undefined && location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target) target.scrollIntoView();
  else window.scrollTo({ top: y || 0, behavior: 'instant' });
}

const newKey = () => Math.random().toString(36).slice(2, 10);

// Reads or starts the note this module keeps in the current history entry.
export function readEntry() {
  entry = (history.state && history.state.noa) || null;
  if (entry) return;
  entry = { key: newKey(), i: 0 };
  history.replaceState({ ...history.state, noa: entry }, '');
}

// Before leaving through a link: this entry is kept, a new one is added for the next page.
export function addEntry(href) {
  saveScroll();
  history.scrollRestoration = 'manual'; // the new entry takes this over
  entry = { key: newKey(), i: entry.i + 1 };
  history.pushState({ noa: entry }, '', href);
}

// The page on screen. Differs from the address right after the back button was pressed.
export const shownPath = () => (window.noaSwap ? window.noaSwap.path : (window.noaSwap = { path: pathOf(location) }).path);
export const addressPath = () => pathOf(location);

// Resolves to { html, url }, or null when the page has to be loaded the normal way.
export async function fetchPage(href) {
  const slow = navigator.connection && /2g/.test(navigator.connection.effectiveType || '');
  if (slow) return null; // browsers may refuse scripts written into a page on these
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const res = await fetch(href, { credentials: 'same-origin', signal: abort.signal });
    const url = new URL(res.url);
    if (!res.ok || url.origin !== location.origin || !/text\/html/.test(res.headers.get('content-type') || '')) return null;
    const html = await res.text();
    const site = document.documentElement.getAttribute('data-wf-site');
    if (!site || !html.includes(`data-wf-site="${site}"`)) return null;
    url.hash = new URL(href, location.href).hash;
    return { html, url: url.href };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Stops everything the old page still has running. Its event listeners go with document.open().
function stopOldPage() {
  try { window.ScrollTrigger && window.ScrollTrigger.killAll(); } catch (e) { /* not there */ }
  try { window.UnicornStudio && window.UnicornStudio.destroy && window.UnicornStudio.destroy(); } catch (e) { /* not there */ }
  for (let id = window.setTimeout(() => {}, 0); id > 0; id--) window.clearTimeout(id); // intervals too: they share the ids
  for (let id = window.requestAnimationFrame(() => {}); id > 0; id--) window.cancelAnimationFrame(id);
  // Fresh copies are on their way; left behind, the new ones would hook into the old.
  ['gsap', 'ScrollTrigger', 'SplitText', 'CustomEase', 'Webflow', 'jQuery', '$'].forEach((name) => { try { delete window[name]; } catch (e) { window[name] = undefined; } });
  Object.keys(window).filter((name) => /^webpackChunk/.test(name)).forEach((name) => { try { delete window[name]; } catch (e) { window[name] = undefined; } });
}

// Replaces this page with the fetched one, opening covered. Nothing after this call runs in the old page.
export async function swapPage(html) {
  const path = addressPath(); // now: back may be pressed during the wait below
  // Safari shows the old page's background for a moment while the document is empty, so make that dark first.
  [document.documentElement, document.body].forEach((el) => el.style.setProperty('background', COVER_COLOR, 'important'));
  await new Promise((resolve) => { setTimeout(resolve, 50); });
  const covered = html
    .replace(/<html\b/i, '<html data-page-cover data-page-entering')
    .replace(/<head\b[^>]*>/i, (head) => `${head}<style>${coverStyle()}</style>`);
  window.noaSwap = { path, fresh: true };
  stopOldPage();
  window.scrollTo({ top: 0, behavior: 'instant' }); // under the cover; the new page would open at this page's position
  document.open();
  document.write(covered);
  document.close();
}
