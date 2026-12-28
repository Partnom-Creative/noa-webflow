// Page transition, on every link to another page of the site.
//   1. A soft green hill rises from the bottom of the screen and swells until its dark core fills it.
//   2. The noa logo sweeps in on the dark core while the hill is still rising, then the next page takes this one's place.
//   3. The next page opens already covered. The logo fades,
//      and the hill shrinks away through the top, uncovering the page from the bottom up.
// The hill is Annnimate's Gradient Reveal (https://annnimate.com/animations/gradient-reveal), played on a timer
// instead of by scrolling, starting and ending off screen, with see-through outer bands so it blends into any page.
// The browser's back and forward buttons play all of it too. That works because the browser never really leaves:
// page-swap.js writes the next page into this one. Two cases play step 3 only, as the old page is already gone:
// swiping back where the browser slides the page in itself, and coming back from another site.
//
// Load animations wait for step 3 through onPageEnter(), hero titles until the hill has cleared them through
// onUncovered() (both in src/lib/page-enter.js).
// Left alone: links to other sites, new tabs, files, #anchors, visitors who prefer
// reduced motion, and any link (or parent of one) with the attribute  data-no-transition .
// For tuning, in the console:  noaTransition.scrub(0 to 2)  (1 = covered),  noaTransition.clear()
import { createMarkWipe } from '../lib/mark-wipe.js';
import { addEntry, addressPath, fetchPage, readEntry, restoreScroll, saveScroll, shownPath, swapPage } from './page-swap.js';
import { COVER_COLOR, FLAG, SWIPE_FLAG, LOGO_COLOR, LOGO_PATH, LOGO_SIZE, LOGO_VIEWBOX, SWIPE_MS } from '../lib/transition-cover.js';

// --- Timing (ms) ---
const RISE = 950;       // hill covers the page
const LOGO_AT = 0.5;     // share of RISE after which the logo starts, just behind the dark core reaching the middle
const LOGO_IN = 500;
const LOGO_HOLD = 250;   // shortest time the logo stays on the new page
const LOGO_OUT = 150;
const LEAVE = 900;      // hill uncovers the new page
const ENTER_AT = 0.5;    // share of LEAVE after which the new page's own animations start
const EDGE_AT = 0.3;     // a hero title starts when this share of the hill has passed it: a little before it shows,
                         // as its wipe starts slowly, so the first letters come in right behind the hill
const MAX_WAIT = 3000;   // never hold a slow page back longer than this

// --- Look ---
const TINT = '#4b5e42';   // the gradient: a pale version of this, then this, then the solid colour
const BANDS = 40;
const FADE_BANDS = 0.3;  // share of the bands, from the outside, that go from see-through to solid
const BLUR = 28;         // px, grows with the hill
const BLUR_GROW = 1.5;

// --- Hill shape: a = peak height, b = base lift (screen heights), s = spread, q = flatness of the shoulders ---
const OFF = -0.2;                      // base lift that puts the whole hill off screen
const RISE_FROM = { s: 0.2, q: 2 };
const LEAVE_TO = { s: 0.5, q: 2 };
const FULL = { b: 0.3, s: 0.56, q: 2.6 };
const CORE = 0.42;                     // share of the hill that is the solid colour
const COVER_AT = 0.9;                  // progress at which the core reaches both sides
const SWELL = 1.7;
const SAMPLES = 96;
const OVERLAP = 1.5;
const EDGE = 0.92;                     // the hill stops just past full cover, so no time is spent on plain dark
const SCALE = 0.5;                     // canvas resolution; it is blurred, so half is plenty and stays smooth

const lerp = (a, b, t) => a + (b - a) * t;
const sineInOut = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

const COLORS = (() => {
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const tint = hex(TINT), pale = [249, 250, 247], solid = hex(COVER_COLOR);
  const stops = [mix(tint, pale, 0.82), mix(tint, pale, 0.45), tint, mix(tint, solid, 0.55), solid];
  return Array.from({ length: BANDS }, (_, k) => {
    const f = ((k + 0.5) / (BANDS + 0.5)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(f));
    const rgb = stops[i].map((v, j) => Math.round(lerp(v, stops[i + 1][j], f - i)));
    return `rgba(${rgb.join(',')},${sineInOut(Math.min(1, (k + 1) / (BANDS * FADE_BANDS))).toFixed(3)})`;
  });
})();

function createCover() {
  const el = document.createElement('div');
  el.className = 'pt_cover';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<canvas class="pt_canvas"></canvas><svg class="pt_logo" viewBox="${LOGO_VIEWBOX}"><path fill="${LOGO_COLOR}" d="${LOGO_PATH}"/></svg>`;
  const canvas = el.firstChild;
  const logo = el.lastChild;
  logo.style.width = LOGO_SIZE;
  const ctx = canvas.getContext('2d');
  const wipe = createMarkWipe(logo, [logo.querySelector('path')]);
  const block = (e) => e.preventDefault(); // no scrolling under the cover
  el.addEventListener('wheel', block, { passive: false });
  el.addEventListener('touchmove', block, { passive: false });
  document.documentElement.appendChild(el);

  const pad = Math.ceil(BLUR * (1 + BLUR_GROW) * 2);
  const hs = new Float32Array(SAMPLES + 1);
  let W, H, unit, peak, last = [0, false];

  function measure() {
    W = el.clientWidth || 1;
    H = el.clientHeight || 1;
    unit = Math.max(W, H * 0.9);
    Object.assign(canvas.style, { left: -pad + 'px', top: -pad + 'px', width: W + 2 * pad + 'px', height: H + 2 * pad + 'px' });
    canvas.width = Math.round((W + 2 * pad) * SCALE);
    canvas.height = Math.round((H + 2 * pad) * SCALE);
    // Peak height at which the core reaches both sides of this screen exactly at COVER_AT.
    const e = COVER_AT ** SWELL;
    peak = Math.max(...[RISE_FROM, LEAVE_TO].map((from) => {
      const s = lerp(from.s, FULL.s, COVER_AT) * unit, q = lerp(from.q, FULL.q, COVER_AT);
      return ((1 + pad / H) / CORE - lerp(OFF, FULL.b, e)) / Math.exp(-0.5 * ((W / 2 + pad) / s) ** q) / e;
    }));
  }

  // The strip between two contours of the hill, reaching a little under the next one so no seam shows.
  function band(outer, inner, flip) {
    const x = (i) => -pad + (i / SAMPLES) * (W + 2 * pad);
    const y = (v) => (flip ? v : H - v);
    ctx.beginPath();
    for (let i = 0; i <= SAMPLES; i++) ctx.lineTo(x(i), y(outer * hs[i]));
    for (let i = SAMPLES; i >= 0; i--) ctx.lineTo(x(i), y(inner === null ? -pad - H : inner * hs[i] - OVERLAP));
    ctx.closePath();
    ctx.fill();
  }

  // p: 0 = off screen, 1 = covered. top: the hill hangs from the top instead of standing on the bottom.
  function draw(p, top) {
    last = [p, top];
    const from = top ? LEAVE_TO : RISE_FROM;
    const e = p ** SWELL;
    const a = peak * e, b = lerp(OFF, FULL.b, e), s = lerp(from.s, FULL.s, p) * unit, q = lerp(from.q, FULL.q, p);
    for (let i = 0; i <= SAMPLES; i++) {
      const u = Math.abs(-pad + (i / SAMPLES) * (W + 2 * pad) - W / 2) / s;
      hs[i] = (a * Math.exp(-0.5 * u ** q) + b) * H;
    }
    canvas.style.filter = `blur(${Math.round(BLUR * (1 + BLUR_GROW * e) * 2) / 2}px)`;
    ctx.setTransform(SCALE, 0, 0, SCALE, pad * SCALE, pad * SCALE);
    ctx.clearRect(-pad, -pad, W + 2 * pad, H + 2 * pad);
    const covered = p >= 1 || CORE * hs[0] >= H + pad;
    el.style.background = covered ? COVER_COLOR : '';
    if (covered) return;
    for (let k = 0; k < BANDS; k++) {
      ctx.fillStyle = COLORS[k];
      band(1 - ((1 - CORE) * k) / BANDS, 1 - ((1 - CORE) * (k + 1)) / BANDS, top);
    }
    ctx.fillStyle = COVER_COLOR;
    band(CORE, null, top);
  }

  // While the hill hangs from the top: how far down it reaches at x, for onUncovered().
  const edge = (x) => {
    const i = Math.round(((x + pad) / (W + 2 * pad)) * SAMPLES);
    return hs[Math.min(SAMPLES, Math.max(0, i))] * EDGE_AT;
  };

  const onResize = () => { measure(); draw(last[0], last[1]); };
  window.addEventListener('resize', onResize);
  measure();
  wipe.configure({ angle: 125, soft: 0.6, from: '#f9f9f3', to: LOGO_COLOR });

  return {
    draw,
    edge,
    logoIn: (p) => { logo.style.opacity = 1; if (p < 1) wipe.set(p); else wipe.off(); },
    logoOpacity: (o) => { logo.style.opacity = o; },
    remove() { window.removeEventListener('resize', onResize); el.remove(); },
  };
}

// Calls fn(0..1) every frame. A slow frame delays it rather than making it jump, and a timer
// finishes it when frames stop altogether (tab in the background).
function animate(duration, fn) {
  return new Promise((resolve) => {
    let t = 0, last = null, ended = false;
    const end = () => { if (ended) return; ended = true; clearTimeout(timer); fn(1); resolve(); };
    const timer = setTimeout(end, duration * 3 + 500);
    fn(0);
    requestAnimationFrame(function frame(now) {
      if (ended) return;
      if (last !== null) t += Math.min(50, now - last);
      last = now;
      if (t >= duration) { end(); return; }
      fn(t / duration);
      requestAnimationFrame(frame);
    });
  });
}

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const root = document.documentElement;
let cover = null;
let leaving = false;

function clear() {
  if (cover) cover.remove();
  cover = null;
  leaving = false;
}

// --- Old page: cover it, then put the next one in its place ---
// Where to go: { href, back, page }. back = the browser already changed the address (back or forward button).
// Pressing back or forward again while the hill rises only changes this, the hill carries on.
let next = null;

async function leave(href, { back = false, covered = false } = {}) {
  next = { href, back, page: fetchPage(href) };
  if (leaving) return;
  leaving = true;

  covered = covered || root.hasAttribute('data-page-entering'); // the last hill still covers the screen
  if (cover) cover.remove();
  const mine = cover = createCover();
  if (covered) {
    root.removeAttribute('data-page-cover');
    mine.draw(1, false);
    mine.logoIn(1);
  } else {
    mine.logoOpacity(0);
    const logoStart = RISE * LOGO_AT;
    const full = Math.max(RISE, logoStart + LOGO_IN); // covered, and the logo complete
    await animate(full, (t) => {
      const ms = t * full;
      mine.draw(ms < RISE ? EDGE * (ms / RISE) : 1, false); // the swell speeds up by itself
      if (ms >= logoStart) mine.logoIn(sineInOut(Math.min(1, (ms - logoStart) / LOGO_IN)));
    });
  }

  let to, page;
  do { to = next; page = await to.page; } while (to !== next);
  if (page) {
    if (!to.back) addEntry(page.url);
    swapPage(page.html); // if back is pressed during this, initPageTransition() of the next page notices
    return;
  }
  // The normal way: the browser loads the page, and src/loader.js opens it covered.
  saveScroll();
  try { sessionStorage.setItem(FLAG, String(Date.now())); } catch (e) { /* the next page just opens uncovered */ }
  if (to.back) location.reload();
  else location.href = to.href;
  setTimeout(() => { if (cover === mine) clear(); }, 12000); // the browser never left (e.g. it was a download)
}

// --- New page: it is already covered; uncover it ---
function pageEntered() {
  if (!root.hasAttribute('data-page-entering')) return;
  root.removeAttribute('data-page-entering');
  document.dispatchEvent(new Event('noa:page-enter'));
}

function showCovered() {
  if (cover) cover.remove();
  cover = createCover();
  cover.draw(1, true);
  cover.logoIn(1);
  return cover;
}

async function enter() {
  const mine = showCovered();
  root.removeAttribute('data-page-cover'); // same picture, now ours to animate
  await Promise.all([
    wait(LOGO_HOLD),
    Promise.race([Promise.all([window.noaPageReady, document.fonts && document.fonts.ready]), wait(MAX_WAIT)]),
  ]);
  if (cover !== mine) return; // on the way to another page already
  restoreScroll();
  await animate(LOGO_OUT, (t) => mine.logoOpacity(1 - t));
  if (cover !== mine) return;
  await animate(LEAVE, (t) => {
    if (cover !== mine) return;
    mine.draw(EDGE * (1 - t), true);
    if (t >= ENTER_AT) pageEntered();
    document.dispatchEvent(new CustomEvent('noa:page-uncover', { detail: { edge: t < 1 ? mine.edge : () => -Infinity } }));
  });
  if (cover === mine) clear();
}

// --- Back and forward ---
const SWIPE_EDGE = 40; // px from the side of a touch screen where the browser's own swipe starts
let swipedAt = 0;

// Written down as it happens: a note left while the page goes away can reach the next page too late.
function swiped() {
  if (Date.now() - swipedAt < 100) return; // a trackpad swipe is a stream of events
  swipedAt = Date.now();
  try { sessionStorage.setItem(SWIPE_FLAG, String(swipedAt)); } catch (e) { /* the swipe just plays the transition */ }
}

function watchSwipes() {
  window.addEventListener('touchstart', (e) => {
    const x = e.touches[0].clientX;
    if (x < SWIPE_EDGE || x > window.innerWidth - SWIPE_EDGE) swiped();
  }, { passive: true });
  window.addEventListener('wheel', (e) => { // two fingers on a trackpad
    // Over the home page team row it scrolls the row (team.js), it doesn't go back.
    if (e.target.closest && e.target.closest('[data-anm-team-band]')) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) swiped();
  }, { passive: true });
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Browsers often keep the old page and show it again as it was, without loading it. So it is put away covered,
// and uncovered when it comes back. Pages that do load again are covered by src/loader.js.
function onPageHide(e) {
  saveScroll();
  if (!e.persisted) return;
  if (reducedMotion()) clear();
  else showCovered();
}

function onPageShow(e) {
  if (!e.persisted) return;
  let swipe = 0;
  try {
    swipe = Number(sessionStorage.getItem(SWIPE_FLAG));
    sessionStorage.removeItem(SWIPE_FLAG);
    sessionStorage.removeItem(FLAG);
  } catch (err) { /* no swipe known: play it */ }
  leaving = false;
  if (reducedMotion() || Date.now() - swipe < SWIPE_MS) { clear(); pageEntered(); } else enter();
}

// Back or forward between pages of the site: the address has changed, the old page is still on screen.
function onPopState(e) {
  if (addressPath() === shownPath() && !leaving) { readEntry(); return; } // an #anchor on this page
  if (!leaving) saveScroll();
  if (reducedMotion()) { location.reload(); return; }
  // True when the browser has slid the page into view itself. Older browsers don't say, so go by the touch.
  const slid = 'hasUAVisualTransition' in e ? e.hasUAVisualTransition : Date.now() - swipedAt < SWIPE_MS;
  leave(location.href, { back: true, covered: slid });
}

function nextPage(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self') || a.closest('[data-no-transition]')) return null;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return null;
  if (url.pathname === location.pathname && url.search === location.search) return null;
  if (/\.(?!html?$)[a-z0-9]{2,5}$/i.test(url.pathname)) return null; // a file
  return url.href;
}

export function initPageTransition() {
  const missed = shownPath() !== addressPath(); // back was pressed while this page was being put in place
  readEntry();
  if (missed) leave(location.href, { back: true, covered: true });
  else if (root.hasAttribute('data-page-cover')) enter();
  else if (document.readyState !== 'complete') window.addEventListener('load', restoreScroll, { once: true }); // a reload
  else restoreScroll();

  // On window, so a page's own click handlers go first and can cancel the click.
  window.addEventListener('click', (e) => {
    if (leaving) { if (e.target.closest && e.target.closest('a[href]')) e.preventDefault(); return; }
    if (reducedMotion()) return;
    const href = nextPage(e);
    if (!href) return;
    e.preventDefault();
    leave(href);
  });

  watchSwipes();
  window.addEventListener('popstate', onPopState);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);

  window.noaTransition = {
    // For code that opens a page of the site without a link.
    go(href) {
      const url = new URL(href, location.href);
      if (reducedMotion() || url.origin !== location.origin) location.href = url.href;
      else if (!leaving) leave(url.href);
    },
    scrub(v) {
      cover = cover || createCover();
      cover.logoOpacity(v === 1 ? 1 : 0);
      if (v === 1) cover.logoIn(1);
      cover.draw(v <= 1 ? v : 2 - v, v > 1);
    },
    clear,
  };
}
