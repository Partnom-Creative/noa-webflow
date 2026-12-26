// When a page's load animations may start. Used by the gradient reveal (every page) and the story header.
// Today that is right away. For a page transition:
//   1. put  data-page-entering  on <html> before the new page shows (the cover is still up)
//   2. when the page comes into view, call  document.dispatchEvent(new Event('noa:page-enter'))
//      after taking the attribute off: everything that waited then plays
// If the new page's content is swapped in without a full load, also run the page's init again on it.
export function onPageEnter(fn) {
  if (!document.documentElement.hasAttribute('data-page-entering')) { fn(); return; }
  document.addEventListener('noa:page-enter', () => fn(), { once: true });
}
