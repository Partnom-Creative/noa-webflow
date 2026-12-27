// All stories, under the featured section of the Stories page. The filter tabs and the list / grid toggle are the
// Portfolio page's (portfolio-list.js); this file adds the image window, the current row and the grid's blur.
//
// The image window (idea from kultiveret.com): one window seems to stand still in the middle of the screen while the
// rows scroll past it. Really every row has its own image in that same fixed spot, and shows only the part that is
// over the row itself (clip-path in list.css). Where two rows meet, the window shows a bit of both images. The browser
// does all of that, so it can't lag behind the scroll; the script only decides which row is dark.
// Because of it, nothing above the rows may have a transform or a filter: that would unfix the window.
//
// Markup, in the Designer:
//   [data-anm-flip-filter][data-sl-list]   root, with the attributes portfolio-list.js needs
//     [data-anm-ffg-bar]                     empty, the tabs are built in here
//     [data-anm-ffg-list] > [data-anm-ffg-item]   Collection List: all Stories, newest first
//       a.sl_link[data-st-slug][data-st-ext]   link to the story
//         .sl_media > .sl_window > img           Card Image
//         .sl_title                              Name
//         .sl_meta > .sl_dot, .sl_type[data-anm-ffg-vertical]   Story type
//         [data-sl-arrow]                        the script puts noa's arrow in
//         .sl_more                               "Read more", only in the grid
import { $, $$ } from '../../lib/dom.js';
import { blurImage } from '../../lib/image-blur.js';
import { dottedArrow } from '../../lib/dotted-arrow.js';
import { setStoryLinks } from '../../lib/story-links.js';
import { initPortfolioLists } from '../portfolio/portfolio-list.js';

const ORDER = ['from-the-firm', 'why-we-invested', 'physical-world-dive-perspectives', 'research'];
const BLUR = 40;

export function initStoriesList() {
  const root = $('[data-sl-list]');
  if (!root) return;

  setStoryLinks(root); // before the filter list, which drops links still pointing at "#"
  $$('[data-sl-arrow]', root).forEach((el) => { el.innerHTML = dottedArrow('sl_arrow_icon'); });

  const rows = $$('[data-anm-ffg-item]', root).map((el) => {
    const img = $('.sl_window img', el);
    if (img) img.alt = ''; // the title is in the same link
    return { el, img, link: $('.sl_link', el), angle: Math.round(Math.random() * 180), blur: null, near: false };
  });
  const byEl = new Map(rows.map((r) => [r.el, r]));
  let grid = false;

  // In the grid the images have the motion blur, which clears on hover; in the list they are sharp.
  function setBlur(row) {
    if (!row.img || (!grid && !row.blur)) return;
    if (!row.blur) row.blur = blurImage(row.img, { amount: 0, angle: 0, trigger: row.link });
    row.blur.turn(grid ? row.angle : 0);
    row.blur.set(grid ? BLUR : 0);
  }

  // Only rows within a screen of the view have their image. The windows all share one spot on the screen, so
  // without this the browser would load every image at once.
  const near = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const row = byEl.get(e.target);
      row.near = e.isIntersecting;
      row.el.classList.toggle('is-near', row.near);
      if (row.near) setBlur(row);
    });
    update();
  }, { rootMargin: '100% 0px' });

  // The dark row is the one over the middle of the screen, where the window is. Above the list that is the first
  // row, below it the last.
  let current = null;
  function update() {
    if (grid) return;
    const mid = window.innerHeight / 2;
    let best = null;
    let bestGap = Infinity;
    for (const row of rows) {
      if (!row.near) continue;
      const r = row.el.getBoundingClientRect();
      if (!r.height) continue;
      const gap = Math.max(r.top - mid, mid - r.bottom, 0);
      if (gap < bestGap) { best = row; bestGap = gap; }
      if (r.top > mid) break;
    }
    if (!best || best === current) return;
    if (current) current.el.classList.remove('is-current');
    best.el.classList.add('is-current');
    current = best;
  }
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);

  initPortfolioLists({
    order: ORDER,
    listParts: (el) => $$('.sl_title, .sl_meta, .sl_arrow', el),
    onView(mode) {
      grid = mode === 'grid';
      rows.forEach((row) => { if (row.near || row.blur) setBlur(row); });
      queue();
    },
    onFilter: queue,
  });
  // The number beside the page title. The list holds every story, so its rows are the count.
  const count = $('[data-sl-count]');
  if (count) count.textContent = rows.length;

  rows.forEach((row) => near.observe(row.el)); // also reports rows a filter hides or brings back
}
