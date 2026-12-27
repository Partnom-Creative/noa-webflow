// "Related articles" at the end of a story, shown in the home page's Stories slider (lib/stories-slider.js).
//
//   [data-sy-related]   the section. Its Collection List holds every story, newest first, because Webflow can't
//                       filter a list by the current story's Category. Each item carries its Category in the
//                       hidden .st_category.
// Keeps the newest stories of the same category, never the story being read, and tops up with the newest
// others when the category has too few to fill the row. Runs before the slider, so only the kept cards count.
import { $, $$ } from '../../lib/dom.js';

const MAX = 6;
const MIN = 3; // the cards in view on desktop

const text = (el) => (el ? el.textContent.trim() : '');

export function initRelated() {
  const section = $('[data-sy-related]');
  if (!section) return;

  const here = decodeURIComponent(location.pathname.replace(/\/+$/, '').split('/').pop());
  const stories = $$('[data-anm-slider-slide]', section).map((el) => ({
    el,
    slug: $('[data-st-slug]', el)?.getAttribute('data-st-slug') || '',
    category: text($('.st_category', el)),
  }));
  const category = stories.find((s) => s.slug === here)?.category || text($('[data-sy-meta="category"]'));
  const others = stories.filter((s) => s.slug && s.slug !== here);

  const keep = others.filter((s) => category && s.category === category).slice(0, MAX);
  for (const s of others) {
    if (keep.length >= MIN) break;
    if (!keep.includes(s)) keep.push(s);
  }

  stories.filter((s) => !keep.includes(s)).forEach((s) => s.el.remove());
  if (!keep.length) section.remove();
}
