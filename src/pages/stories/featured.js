// Featured stories, under the hero of the Stories page. The founders section of the home page (fv_* classes)
// with an article where the video was: story types on the left, the featured article of the selected type on
// the right. Its image has the motion blur, which clears on hover.
//
// Which articles: the ones with "Featured" switched on in the Stories collection. When a type (the "Story type"
// field) has more than one, the newest wins (the list is sorted by Date). A type without a featured article gets no
// link, and a new type in Webflow gets its link by itself once one of its stories is featured.
//
// Markup, in the Designer:
//   [data-anm-featured-stories]     section root
//     [data-fs-tabs] > [data-fs-tab]   the links; the text is the Story type, their order is the order here
//     [data-fs-stage]                  the box, holding the Stories Collection List
//       [data-fs-item]                   Collection Item
//         a[data-st-slug][data-st-ext]     link to the story
//           [data-fs-media] > img ×2         Header Image, then Card Image for stories without one
//           .fs_caption                      Name and Date
//         .fs_category                     Story type, hidden
import { gsap, SplitText } from '../../lib/gsap-global.js';
import { $, $$ } from '../../lib/dom.js';
import { blurImage } from '../../lib/image-blur.js';
import { setStoryLinks } from '../../lib/story-links.js';
import { createWordSwap } from '../../lib/word-swap.js';

const text = (el) => (el ? el.textContent.trim() : '');
const key = (s) => s.toLowerCase().replace(/\s+/g, ' ');

// Returns { types, filter(type) } for the hero's filter, or nothing when no story is featured.
export function initFeaturedStories() {
  const root = $('[data-anm-featured-stories]');
  return root ? initOne(root) : undefined;
}

function initOne(root) {
  const tabList = $('[data-fs-tabs]', root);
  const stage = $('[data-fs-stage]', root);
  if (!tabList || !stage) return undefined;

  // One article per type: the first of each, as the list is newest first.
  const byType = new Map();
  $$('[data-fs-item]', stage).forEach((el) => {
    const type = text($('.fs_category', el));
    if (!type || byType.has(key(type))) el.remove();
    else byType.set(key(type), { type, el });
  });
  if (!byType.size) { root.remove(); return undefined; }

  // One link per type.
  const model = $('[data-fs-tab]', tabList);
  if (!model) return undefined;
  const slides = [];
  $$('[data-fs-tab]', tabList).forEach((tab) => {
    const found = byType.get(key(text(tab)));
    if (!found) { tab.remove(); return; }
    byType.delete(key(text(tab)));
    slides.push({ tab, el: found.el, type: found.type });
  });
  byType.forEach(({ type, el }) => {
    const tab = model.cloneNode(true);
    tab.textContent = type;
    tab.classList.remove('is-active');
    tabList.appendChild(tab);
    slides.push({ tab, el, type });
  });

  setStoryLinks(stage);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const swap = createWordSwap('is-leaving');

  slides.forEach((s, i) => {
    s.link = $('[data-st-slug]', s.el);
    s.media = $('[data-fs-media]', s.el);
    s.caption = $('.fs_caption', s.el);
    // Header Image, or Card Image when the story has none.
    const images = $$('img', s.media);
    const img = images.find((im) => im.getAttribute('src') && !im.classList.contains('w-dyn-bind-empty'));
    images.forEach((im) => { if (im !== img) im.remove(); });
    if (img) {
      img.alt = ''; // the title is in the same link
      blurImage(img, { trigger: s.link });
    }

    s.el.id = s.el.id || `featured-story-${i + 1}`;
    s.tab.id = s.tab.id || `featured-story-tab-${i + 1}`;
    s.el.setAttribute('role', 'tabpanel');
    s.el.setAttribute('aria-labelledby', s.tab.id);
    s.tab.setAttribute('role', 'tab');
    s.tab.setAttribute('aria-controls', s.el.id);
    s.tab.setAttribute('href', '#');
    s.tab.addEventListener('click', (e) => { e.preventDefault(); select(i); });
    s.tab.addEventListener('keydown', (e) => {
      // Only the links the filter leaves on show.
      const shown = slides.map((_, k) => k).filter((k) => !slides[k].tab.hidden);
      const n = shown.length;
      const at = shown.indexOf(i);
      let to = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to = shown[(at + 1) % n];
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to = shown[(at - 1 + n) % n];
      else if (e.key === 'Home') to = shown[0];
      else if (e.key === 'End') to = shown[n - 1];
      else if (e.key === ' ' || e.key === 'Enter') to = i;
      if (to == null) return;
      e.preventDefault();
      slides[to].tab.focus();
      select(to);
    });
  });
  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-label', 'Featured stories by type');

  let active = -1;
  select(Math.max(0, slides.findIndex((s) => s.tab.classList.contains('is-active'))));
  stage.classList.add('fs_ready');

  return {
    types: slides.map((s) => s.type),
    // One type: only its link and story. No type, or one without a featured story: every link, story unchanged.
    filter(to) {
      const type = slides.some((s) => s.type === to) ? to : '';
      slides.forEach((s) => { s.tab.hidden = !!type && s.type !== type; });
      if (type) select(slides.findIndex((s) => s.type === type));
    },
  };

  function select(i) {
    if (i === active) return;
    const prev = slides[active];
    const next = slides[i];
    active = i;
    slides.forEach((s) => {
      const on = s === next;
      s.tab.classList.toggle('is-active', on);
      s.tab.setAttribute('aria-selected', on ? 'true' : 'false');
      s.tab.setAttribute('tabindex', on ? '0' : '-1');
      s.el.classList.toggle('is-active', on);
    });
    if (!prev) return;

    slides.forEach((s) => {
      gsap.killTweensOf(s.media);
      if (s !== prev) swap.clear(s.caption);
    });
    if (reduce.matches) {
      slides.forEach((s) => { s.el.classList.remove('is-under'); gsap.set(s.media, { clearProps: 'opacity,zIndex' }); });
      return;
    }

    // The new image fades in over the old ones, which stay underneath until it is solid.
    slides.forEach((s) => {
      if (s === next) return;
      gsap.set(s.media, { zIndex: (+gsap.getProperty(s.media, 'zIndex') || 0) - 1 });
    });
    prev.el.classList.add('is-under');
    next.el.classList.remove('is-under');
    gsap.fromTo(next.media, { opacity: 0, zIndex: 1 }, {
      opacity: 1,
      duration: 0.6,
      ease: 'power2.inOut',
      onComplete: () => slides.forEach((s) => {
        s.el.classList.remove('is-under');
        gsap.set(s.media, { clearProps: 'opacity,zIndex' });
      }),
    });

    if (SplitText) {
      swap.run(prev.caption, 'out');
      swap.run(next.caption, 'in');
    }
  }
}
