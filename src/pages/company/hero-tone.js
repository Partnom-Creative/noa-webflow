// Company name over the hero image: dark by default, white (is-on-dark) when the image is dark behind the words.
// The part of the image that sits behind the title is measured, so a new Hero Image in the CMS just works.
// White wins unless the area is clearly light: on busy, mid-tone photos white reads better than dark text.
import { $ } from '../../lib/dom.js';

const WHITE = [249, 249, 243]; // font/inverse
const COLS = 48;
const ROWS = 16;
const WHITE_FROM = 0.35; // white when it has 3:1 contrast on at least this share of the area

const channel = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const luminance = (r, g, b) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// The words themselves; the h1's box runs the full width of the page.
function wordsBox(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  const r = range.getBoundingClientRect();
  return r.width ? r : el.getBoundingClientRect();
}

export function initHeroTone() {
  const title = $('.co_hero_title');
  const shown = $('.co_hero_img');
  if (!title || !shown || !shown.getAttribute('src')) return;
  const white = luminance(...WHITE);
  const ctx = Object.assign(document.createElement('canvas'), { width: COLS, height: ROWS })
    .getContext('2d', { willReadFrequently: true });
  // Pixels can only be read from a copy loaded with CORS. The file is already cached by then.
  const copy = new Image();
  copy.crossOrigin = 'anonymous';

  const measure = () => {
    const box = shown.getBoundingClientRect();
    const words = wordsBox(title);
    if (!box.width || !words.width || !ctx) return;
    // Same crop as object-fit: cover, centred.
    const scale = Math.max(box.width / copy.naturalWidth, box.height / copy.naturalHeight);
    const left = box.left + (box.width - copy.naturalWidth * scale) / 2;
    const top = box.top + (box.height - copy.naturalHeight * scale) / 2;
    ctx.fillStyle = '#e0e0dc'; // behind see-through images (the round covers)
    ctx.fillRect(0, 0, COLS, ROWS);
    ctx.drawImage(copy, (words.left - left) / scale, (words.top - top) / scale, words.width / scale,
      words.height / scale, 0, 0, COLS, ROWS);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)'; // .co_hero_overlay
    ctx.fillRect(0, 0, COLS, ROWS);
    const { data } = ctx.getImageData(0, 0, COLS, ROWS);
    let light = 0;
    for (let i = 0; i < data.length; i += 4) {
      const l = luminance(data[i], data[i + 1], data[i + 2]);
      if (contrast(l, white) >= 3) light += 1;
    }
    title.classList.toggle('is-on-dark', light / (COLS * ROWS) >= WHITE_FROM);
  };

  copy.addEventListener('load', () => {
    measure();
    document.fonts?.ready.then(measure);
    let timer;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(measure, 150); });
  });
  const start = () => { copy.src = shown.currentSrc || shown.src; };
  if (shown.complete) start(); else shown.addEventListener('load', start, { once: true });
}
