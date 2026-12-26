// Story page (Stories CMS template, /stories/<slug>).
//
// Markup lives in the Designer (Stories Template page):
//   [data-sy-back]     Back pill: browser back when the visitor came from this site, else the home page
//   [data-sy-meta]     Category, Date, Author; each is taken out when empty
//   [data-sy-media]    Header Image, then Card Image as fallback; the unused one is taken out
//   [data-sy-body]     Body rich text; taken out when empty
//   [data-sy-ext]      "Read the article" link to External Link, new tab; taken out when there is none
import { $, $$ } from '../../lib/dom.js';
import { dottedArrow } from '../../lib/dotted-arrow.js';

const drop = (el) => el?.remove();
const isEmpty = (el) => el.classList.contains('w-dyn-bind-empty') || !el.textContent.trim();

export function initStory() {
  const back = $('[data-sy-back]');
  back?.addEventListener('click', (e) => {
    let sameSite = false;
    try { sameSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (err) { /* no referrer */ }
    if (sameSite && history.length > 1) { e.preventDefault(); history.back(); }
  });

  $$('[data-sy-meta]').filter(isEmpty).forEach(drop);

  const media = $('[data-sy-media]');
  if (media) {
    const [header, card] = media.querySelectorAll('img');
    const has = (img) => img && !img.classList.contains('w-dyn-bind-empty') && img.getAttribute('src');
    drop(has(header) ? card : header);
    if (!has(header) && !has(card)) drop(media);
  }

  const body = $('[data-sy-body]');
  if (body && !body.textContent.trim() && !body.querySelector('img, iframe')) drop(body);
  body?.querySelectorAll('a[href^="http"]').forEach((a) => {
    if (a.hostname !== location.hostname) { a.target = '_blank'; a.rel = 'noopener'; }
  });

  const ext = $('[data-sy-ext]');
  if (ext) {
    const url = (ext.getAttribute('data-sy-ext') || '').trim();
    if (/^https?:/i.test(url)) {
      ext.href = url;
      ext.target = '_blank';
      ext.rel = 'noopener';
      ext.insertAdjacentHTML('beforeend', dottedArrow('sy_ext_icon'));
    } else drop(ext);
  }
}
