// Phone menu: opens and closes the full-screen menu in the Nav component (767px and below).
// The menu, its button and how they look when open are all in Webflow; this only switches  is-active  on
// [data-nav-menu] and on the two words in the button, and stops the page behind from scrolling (global.css).
const PHONE = '(max-width: 767px)';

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

  function set(state) {
    if (state === open) return;
    open = state;
    menu.classList.toggle('is-active', open);
    words.forEach((word, i) => word.classList.toggle('is-active', i === Number(open)));
    toggle.setAttribute('aria-expanded', String(open));
    root.classList.toggle('nav-menu-open', open);
    if (open) blocked = behind.filter((el) => !el.inert);
    blocked.forEach((el) => { el.inert = open; });
    if (open) menu.scrollTop = 0;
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
  matchMedia(PHONE).addEventListener('change', (e) => { if (!e.matches) set(false); });
  window.addEventListener('pagehide', () => set(false)); // the browser may show this page again as it was left
}
