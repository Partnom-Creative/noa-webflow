// Company profile (Portfolio CMS template, /case-studies/<slug>). Figma "Web Dev - Fund III", node 94:3103.
//
// Markup lives in the Designer (Portfolio Template page):
//   .co_hero_img / .co_more_img      pairs: Hero Image, then Cover Image as the fallback
//   .co_hero_title                   company name; its colour is set on the class in Webflow (motion: company-hero.js)
//   .co_info_*                       Portfolio Info rows, bound to the company's fields
//     [data-co-website] > [data-co-website-text]   website link; the text is the Website Text field ("span.io")
//                                  hovering it shows the preview card, [data-sy-preview] (lib/link-previews.js)
//     [data-co-sector], [data-co-vertical]          shown as "Energy & grid · The Infrastructure"
//   [data-co-intro]                  Intro field; falls back to [data-co-description] when empty
//   [data-co-stories-src]            hidden Collection List: every Story that has a Company set
//     [data-co-story]                  one per story, with [data-co-story-cat] (Category),
//                                      [data-co-story-company] (Company slug), [data-co-story-slug],
//                                      [data-co-story-external] (External Link) and an img (Card Image)
//   [data-co-stories-list]           empty; the big rows are built in here
//   [data-co-stories-frame]          empty; the left photo, one img per row
//   [data-co-more-item]              Portfolio Collection List items sorted by Order (hidden in CSS)
//     [data-co-more-card] > [data-co-more-slug]
//
// Rows: Why we invested, Founder spotlight, Company news. Each shows the newest story of that category linked to
// this company; a row with no story is left out. Hover makes a row active and swaps the photo; click opens the
// story (or the external article for news). Other Investments shows the next two companies by Order, wrapping.
import { gsap, CustomEase } from '../../lib/gsap-global.js';
import { $, $$ } from '../../lib/dom.js';
import { initLinkPreviews } from '../../lib/link-previews.js';
import { initCompanyHero } from './company-hero.js';
import { initInfoIntro } from './info-intro.js';

const ROWS = [
  { label: 'Why we invested', category: 'why we invested' },
  { label: 'Founder spotlight', category: 'founder spotlight' },
  { label: 'Company news', category: 'news' },
];

const ARROW = '<svg class="co_row_arrow" viewBox="0 0 62.2346 61.889" fill="currentColor" aria-hidden="true">'
  + [[5.958, 56.277], [56.623, 56.277], [5.612, 5.612], [14.947, 47.287], [56.623, 5.612], [56.623, 43.66],
    [56.623, 30.944], [56.623, 18.328], [43.797, 5.612], [41.948, 20.286], [30.972, 5.612], [32.879, 29.355],
    [18.291, 5.612], [23.913, 38.322]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.612"/>`).join('')
  + '</svg>';

const text = (el) => (el ? el.textContent.trim() : '');
const isEmpty = (el) => !el || el.classList.contains('w-dyn-bind-empty') || !text(el);
const pageSlug = () => location.pathname.replace(/\/+$/, '').split('/').pop() || '';

let easeReady = false;
function ease() {
  if (!easeReady && gsap && CustomEase) {
    CustomEase.create('annnimateInOut', 'M0,0 C0.7,0 0.16,1 1,1');
    easeReady = true;
  }
  return easeReady ? 'annnimateInOut' : 'power2.inOut';
}

// Hero Image, else the round Cover Image: drop whichever image is not used so it never downloads.
function pickImages() {
  $$('.co_hero_img + .co_hero_img, .co_more_img + .co_more_img').forEach((fallback) => {
    const main = fallback.previousElementSibling;
    const hasMain = main && !main.classList.contains('w-dyn-bind-empty') && main.getAttribute('src');
    (hasMain ? fallback : main)?.remove();
  });
}

function initInfo() {
  const link = $('[data-co-website]');
  const linkText = $('[data-co-website-text]');
  if (link) {
    const href = link.getAttribute('href') || '';
    if (!href || href === '#') link.closest('.co_info_row')?.remove();
    else { link.target = '_blank'; link.rel = 'noopener'; }
  }
  // The clean address comes from the CMS (Website Text). Only a company where that is blank gets it from the link.
  if (link && linkText && isEmpty(linkText)) {
    linkText.textContent = link.hostname.replace(/^www\./i, '');
    linkText.classList.remove('w-dyn-bind-empty');
  }

  const sector = $('[data-co-sector]');
  const vertical = $('[data-co-vertical]');
  if (vertical) {
    if (isEmpty(vertical)) vertical.remove();
    else vertical.textContent = `${isEmpty(sector) ? '' : '· '}The ${text(vertical)}`;
  }
  if (sector && isEmpty(sector)) sector.remove();

  // Rows with nothing to show go.
  $$('.co_info_row').forEach((row) => {
    const value = row.querySelector('.co_info_value, .co_info_link');
    if (value && !text(value)) row.remove();
  });

  const intro = $('[data-co-intro]');
  const desc = $('[data-co-description]');
  if (intro && isEmpty(intro) && !isEmpty(desc)) {
    intro.textContent = text(desc);
    intro.classList.remove('w-dyn-bind-empty');
  }
  const img = $('.co_intro_img');
  if (img && (img.classList.contains('w-dyn-bind-empty') || !img.getAttribute('src'))) img.remove();
  const thesis = $('.co_intro_thesis');
  if (thesis && isEmpty(thesis)) thesis.remove();
}

function initStories() {
  const list = $('[data-co-stories-list]');
  const frame = $('[data-co-stories-frame]');
  const section = list?.closest('.co_stories_wrap');
  if (!list) return;

  const me = pageSlug();
  const stories = $$('[data-co-story]').map((el) => ({
    category: text(el.querySelector('[data-co-story-cat]')).toLowerCase(),
    company: text(el.querySelector('[data-co-story-company]')),
    slug: text(el.querySelector('[data-co-story-slug]')),
    external: text(el.querySelector('[data-co-story-external]')),
    img: el.querySelector('img'),
  })).filter((s) => s.company === me);

  // Stories are sorted newest first in the Designer, so the first match is the newest.
  const rows = ROWS.map((r) => ({ ...r, story: stories.find((s) => s.category === r.category) }))
    .filter((r) => r.story);

  if (!rows.length) { section?.remove(); return; }

  list.innerHTML = '';
  if (frame) frame.innerHTML = '';
  const els = rows.map((r, i) => {
    const a = document.createElement('a');
    a.className = 'co_row';
    const external = r.category === 'news' && /^https?:/i.test(r.story.external);
    a.href = external ? r.story.external : `/stories/${r.story.slug}`;
    if (external) { a.target = '_blank'; a.rel = 'noopener'; }
    a.innerHTML = `<span class="co_row_title u-text-style-display-large">${r.label}</span>${ARROW}`;
    list.appendChild(a);

    let photo = null;
    const src = r.story.img?.getAttribute('src');
    if (frame && src && !r.story.img.classList.contains('w-dyn-bind-empty')) {
      photo = document.createElement('img');
      photo.className = 'co_stories_photo';
      photo.src = src;
      const srcset = r.story.img.getAttribute('srcset');
      if (srcset) { photo.srcset = srcset; photo.sizes = '(max-width: 991px) 0px, 25vw'; }
      photo.alt = '';
      photo.loading = i === 0 ? 'eager' : 'lazy';
      frame.appendChild(photo);
    }
    return { a, photo };
  });

  let active = -1;
  const setActive = (i) => {
    if (i === active) return;
    const prev = els[active];
    active = i;
    els.forEach((e, j) => e.a.classList.toggle('is-active', j === i));
    const next = els[i].photo;
    if (!next) return;
    if (!gsap) {
      els.forEach((e) => e.photo?.classList.toggle('is-active', e.photo === next));
      return;
    }
    // Squish-and-stretch swap: the new photo stretches in from a slightly squashed state; no overshoot.
    gsap.killTweensOf(els.map((e) => e.photo).filter(Boolean));
    els.forEach((e) => { if (e.photo && e.photo !== next && e.photo !== prev?.photo) gsap.set(e.photo, { autoAlpha: 0 }); });
    if (prev?.photo && prev.photo !== next) gsap.to(prev.photo, { autoAlpha: 0, scaleY: 0.96, duration: 0.4, ease: ease() });
    gsap.fromTo(next, { autoAlpha: 0, scaleY: 1.06, scaleX: 0.98 },
      { autoAlpha: 1, scaleY: 1, scaleX: 1, duration: 0.5, ease: ease() });
  };

  els.forEach((e, i) => {
    e.a.addEventListener('mouseenter', () => setActive(i));
    e.a.addEventListener('focus', () => setActive(i));
  });
  if (gsap) els.forEach((e) => e.photo && gsap.set(e.photo, { autoAlpha: 0, transformOrigin: '50% 50%' }));
  setActive(0);
}

function initMore() {
  const items = $$('[data-co-more-item], .co_more_item');
  const section = $('.co_more_wrap');
  if (!items.length) { section?.remove(); return; }

  const me = pageSlug();
  const data = items.map((item) => {
    const card = item.querySelector('[data-co-more-card]');
    const slug = text(item.querySelector('[data-co-more-slug]'));
    if (card && slug) card.href = `/case-studies/${slug}`;
    return { item, slug };
  });
  const others = data.filter((d) => d.slug && d.slug !== me);
  if (!others.length) { section?.remove(); return; }

  const idx = data.findIndex((d) => d.slug === me);
  // Next two after this company in Order, wrapping round to the start.
  const picks = [];
  for (let k = 1; picks.length < Math.min(2, others.length) && k <= data.length; k += 1) {
    const d = data[((idx < 0 ? -1 : idx) + k) % data.length];
    if (d.slug && d.slug !== me && !picks.includes(d)) picks.push(d);
  }
  picks.forEach((d) => d.item.classList.add('is-shown'));
  // Keep the picks in "next, then the one after" order even when they wrap.
  const parent = picks[0].item.parentElement;
  picks.forEach((d) => parent.appendChild(d.item));
}

export function initCompany() {
  if (!$('.co_info_wrap') && !$('[data-co-stories-list]')) return;
  pickImages();
  initCompanyHero();
  initInfo();
  initStories();
  initMore();
  initInfoIntro();
  const info = $('.co_info_card');
  if (info) initLinkPreviews(info);
}
