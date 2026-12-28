// Phone menu: opens and closes the full-screen menu in the Nav component (767px and below).
// The menu, its button and how they look when open are all in Webflow; this only switches  is-active  on
// [data-nav-menu] and on the two words in the button, stops the page behind from scrolling (global.css), and
// animates it: the panel opens from the top down, its lines rise and wipe in one after the other, and the Contact
// button comes up from below. Closing plays the same timeline backwards. With reduced motion, or without GSAP, it opens and closes at once.
const PHONE = '(max-width: 767px)';
const PANEL = 0.8;        // seconds for the panel to come down
const LINES_AT = 0.35;    // when the first line starts
const WIPE = 0.6;         // seconds for the wipe across a line
const RISE = 1;           // seconds for a line to rise into place
const STAGGER = 0.06;     // between one line and the next
const COUNT_AFTER = 0.25; // the small number follows its word
const BUTTON_AT = 0.7;    // when the Contact button starts to come up
const BUTTON = 0.8;
const CLOSE_SPEED = 1.5;  // closing is the same movement backwards, this much faster
const LINES = '.nav_menu_label, .nav_menu_link, .nav_menu_address > *'; // one after the other, in the order they are in Webflow
const COUNTED = '[data-anm-ffg-item]'; // the companies on /portfolio, the people on /team

// A line rises from below its own edge while the wipe crosses it. Returns the pieces that move: the words, and
// the small number beside them, which keeps its own colour (so it gets the wipe without the green edge).
// Labels stay where they are, because of the rule under them, and only get the wipe.
function splitLine(line) {
  if (line.matches('.nav_menu_label')) { line.setAttribute('data-anm-reveal-mask', ''); return { line, pieces: [line], rises: false }; }
  const words = document.createElement('span');
  const count = line.querySelector('[data-nav-count]');
  words.append(...[...line.childNodes].filter((node) => node !== count));
  line.prepend(words);
  if (line.matches('.nav_menu_link')) words.setAttribute('data-anm-reveal-part', 'inline');
  else { words.setAttribute('data-anm-reveal-mask', ''); words.style.display = 'block'; } // block, or the address loses its underline
  count?.setAttribute('data-anm-reveal-mask', '');
  return { line, pieces: count ? [words, count] : [words], rises: true };
}

// The numbers are typed in Webflow; this keeps them right when the CMS changes. Once per visit. The footer uses it too.
export async function refreshCounts(menu) {
  for (const el of menu.querySelectorAll('[data-nav-count]')) {
    const key = `noa-count-${el.dataset.navCount}`;
    try {
      let total = sessionStorage.getItem(key);
      if (!total) {
        const page = await (await fetch(el.closest('a').href)).text();
        total = new DOMParser().parseFromString(page, 'text/html').querySelectorAll(COUNTED).length;
        if (!total) continue;
        sessionStorage.setItem(key, total);
      }
      el.textContent = el.textContent.replace(/\d+/, total);
    } catch { /* offline or blocked: the number from Webflow stays */ }
  }
}

export function initNavMenu() {
  const toggle = document.querySelector('[data-nav-toggle]');
  const menu = document.querySelector('[data-nav-menu]');
  if (!toggle || !menu) return;

  const root = document.documentElement;
  const words = toggle.querySelectorAll('[data-nav-toggle-text]'); // Menu, Close
  const nav = toggle.closest('nav');
  // Out of reach for keyboards and screen readers while the menu covers it.
  const behind = [...document.body.children].filter((el) => !el.contains(nav)).concat(nav.querySelector('.nav_ticker_wrap') || []);
  let blocked = []; // the ones this menu switched off, so closing leaves alone what the page had off already
  let open = false;
  let timeline = null;

  // Not imported at the top: this file runs from the <head>, before Webflow's GSAP exists.
  import('../lib/gradient-reveal.js').then(({ setSweep, DEFAULTS }) => {
    const gsap = window.gsap;
    if (!gsap || open) return; // opened already: leave this visit without the animation
    const lines = [...menu.querySelectorAll(LINES)].map(splitLine);
    const pieces = lines.flatMap((l) => l.pieces);
    pieces.forEach((el) => setSweep(el, { angle: Number(DEFAULTS.dir), soft: DEFAULTS.soft, color: DEFAULTS.color }, true));
    const settled = (done) => { // done = plain text again, with nothing cut off (focus rings)
      pieces.forEach((el) => el.toggleAttribute('data-anm-reveal-done', done));
      lines.forEach((l) => { if (l.rises) l.line.style.clipPath = done ? '' : 'inset(-0.1em -0.5em)'; });
    };
    settled(false);
    timeline = gsap.timeline({
      paused: true,
      onUpdate() { if (this.progress() < 1) settled(false); },
      onComplete: () => settled(true),
      onReverseComplete: () => menu.classList.remove('is-active'),
    }).fromTo(menu, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: PANEL, ease: 'power3.inOut' }, 0);
    lines.forEach((l, i) => {
      const at = LINES_AT + i * STAGGER;
      timeline.fromTo(l.pieces, { '--gr-p': 0 }, { '--gr-p': 1, duration: WIPE, ease: 'sine.inOut', stagger: COUNT_AFTER }, at);
      if (l.rises) timeline.fromTo(l.pieces, { y: parseFloat(getComputedStyle(l.line).lineHeight) * 1.1 }, { y: 0, duration: RISE, ease: 'power2.out' }, at);
    });
    // Solid all the way: it comes up from under the bottom of the screen.
    const button = menu.querySelector('.nav_contact.is-menu');
    if (button) timeline.fromTo(button, { yPercent: 150 }, { yPercent: 0, duration: BUTTON, ease: 'power3.out' }, BUTTON_AT);
  });

  if (matchMedia(PHONE).matches) (window.requestIdleCallback || setTimeout)(() => refreshCounts(menu));

  function set(state, atOnce) {
    if (state === open) { if (atOnce && !open) rest(); return; }
    open = state;
    words.forEach((word, i) => word.classList.toggle('is-active', i === Number(open)));
    toggle.setAttribute('aria-expanded', String(open));
    root.classList.toggle('nav-menu-open', open);
    menu.inert = !open; // on its way out it can't be tapped
    if (open) blocked = behind.filter((el) => !el.inert);
    blocked.forEach((el) => { el.inert = open; });
    if (open) {
      if (!menu.classList.contains('is-active')) { menu.classList.add('is-active'); menu.scrollTop = 0; }
      if (!timeline) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) timeline.pause().reversed(false).progress(1);
      else timeline.timeScale(1).play();
    } else if (atOnce || !timeline || matchMedia('(prefers-reduced-motion: reduce)').matches) rest();
    else timeline.timeScale(CLOSE_SPEED).reverse();
  }

  function rest() { // closed, with nothing left moving
    if (timeline) timeline.pause(0);
    menu.classList.remove('is-active');
  }

  toggle.addEventListener('click', (e) => { e.preventDefault(); set(!open); });
  toggle.addEventListener('keydown', (e) => { // it is a link in Webflow: make the space bar work like on a button
    if (e.key === ' ') { e.preventDefault(); set(!open); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) { set(false); toggle.focus(); }
  });
  // Links to another page leave the menu open: the page transition covers it. #anchors are on this page, so close.
  menu.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (link) set(false);
  });
  matchMedia(PHONE).addEventListener('change', (e) => { if (!e.matches) set(false, true); });
  window.addEventListener('pagehide', () => set(false, true)); // the browser may show this page again as it was left
}
