// When a page's load animations may start. Anything that plays by itself on load should start through this.
// Normally that is right away. When the visitor arrives through the page transition the page opens covered:
// src/loader.js puts  data-page-entering  on <html>, and src/global/page-transition.js takes it off and fires
// noa:page-enter  as the page comes into view. Everything that waited then plays.
export function onPageEnter(fn) {
  if (!document.documentElement.hasAttribute('data-page-entering')) { fn(); return; }
  document.addEventListener('noa:page-enter', () => fn(), { once: true });
}
