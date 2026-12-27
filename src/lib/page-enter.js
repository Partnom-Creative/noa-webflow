// When a page's load animations may start. Anything that plays by itself on load should start through this.
// Normally that is right away. When the visitor arrives through the page transition the page opens covered:
// src/loader.js puts  data-page-entering  on <html>, and src/global/page-transition.js takes it off and fires
// noa:page-enter  as the page comes into view. Everything that waited then plays.
export function onPageEnter(fn) {
  if (!document.documentElement.hasAttribute('data-page-entering')) { fn(); return; }
  document.addEventListener('noa:page-enter', () => fn(), { once: true });
}

// Same, but for one element: waits until the green hill has cleared it. The hill leaves through the top, so
// something high on the page shows later than something low. page-transition.js fires  noa:page-uncover  on every
// frame, with  edge(x) = how far down (px) the hill still reaches at that x.
export function onUncovered(el, fn) {
  if (!document.documentElement.hasAttribute('data-page-entering')) { fn(); return; }
  let timer = null;
  const go = () => {
    clearTimeout(timer);
    document.removeEventListener('noa:page-uncover', check);
    document.removeEventListener('noa:page-enter', arm);
    fn();
  };
  function check(e) {
    const r = el.getBoundingClientRect();
    if (e.detail.edge(r.left + r.width / 2) <= r.bottom) go();
  }
  function arm() { timer = setTimeout(go, 1500); } // the hill never reported: play anyway
  document.addEventListener('noa:page-uncover', check);
  document.addEventListener('noa:page-enter', arm);
}
