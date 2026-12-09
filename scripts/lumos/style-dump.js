// Paste/run in the browser on a page to get a fingerprint of how every element looks.
// Used to prove the Lumos rename changed nothing visually: dump before, dump after, diff.
// Returns an array of rows, one per element in DOM order (classes are ignored on purpose,
// since the rename changes them).
(async () => {
  // wait for the preloader to finish so animated states are at rest
  for (let i = 0; i < 80 && document.documentElement.classList.contains('gp-loading'); i++) {
    await new Promise((r) => setTimeout(r, 250));
  }
  window.scrollTo(0, 0);
  await new Promise((r) => setTimeout(r, 800));
  const props = [
    'display', 'position', 'top', 'left', 'right', 'bottom', 'z-index',
    'width', 'height', 'max-width', 'min-height',
    'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
    'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'row-gap', 'column-gap', 'flex-direction', 'justify-content', 'align-items',
    'grid-template-columns',
    'font-family', 'font-size', 'line-height', 'font-weight', 'letter-spacing', 'text-transform', 'text-align',
    'color', 'background-color', 'background-image',
    'border-top-width', 'border-top-color', 'border-left-width', 'border-left-color', 'border-bottom-width', 'border-bottom-color',
    'border-top-left-radius', 'overflow-x', 'overflow-y', 'object-fit', 'white-space', 'pointer-events', 'visibility',
  ];
  const skip = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'TEMPLATE']);
  const rows = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (skip.has(el.tagName)) continue;
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const row = { t: el.tagName.toLowerCase(), box: [r.x, r.y, r.width, r.height].map((v) => Math.round(v)).join(',') };
    for (const p of props) row[p] = cs.getPropertyValue(p);
    rows.push(row);
  }
  return { url: location.href, vw: innerWidth, vh: innerHeight, n: rows.length, rows };
})();
