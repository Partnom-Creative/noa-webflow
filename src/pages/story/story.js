// Story page (Stories CMS template, /stories/<slug>).
//
// Markup lives in the Designer (Stories Template page):
//   [data-sy-back]     Back pill: browser back when the visitor came from this site, else the home page
//   [data-sy-meta]     Category, Date, Author; each is taken out when empty. Date and Category go above the
//                      title, Author ("By ...") below it
//   [data-sy-media]    Header Image, then Card Image as fallback; the unused one is taken out
//   [data-sy-body]     Body rich text; taken out when empty. Its headings become the section links (story-toc.js)
//   [data-sy-ext]      "Read the article" link to External Link, new tab; taken out when there is none
import { $, $$ } from '../../lib/dom.js';
import { dottedArrow } from '../../lib/dotted-arrow.js';
import { initStoryToc, sectionHeadings } from './story-toc.js';

const drop = (el) => el?.remove();
const isEmpty = (el) => el.classList.contains('w-dyn-bind-empty') || !el.textContent.trim();

// Imported stories have line breaks at the start or end of paragraphs and headings, which show up as uneven
// gaps. Take those out, and drop blocks left with nothing in them.
function tidy(body) {
  const blank = (n) => n.nodeName === 'BR' || (n.nodeType === 3 && !n.textContent.trim());
  const trim = (el, edge) => {
    while (el[edge] && blank(el[edge])) el[edge].remove();
    if (el[edge]?.nodeType === 1 && /^(STRONG|EM|B|I|SPAN)$/.test(el[edge].nodeName)) trim(el[edge], edge);
  };
  body.querySelectorAll('p, h1, h2, h3, h4, h5, h6').forEach((el) => {
    trim(el, 'firstChild');
    trim(el, 'lastChild');
    if (!el.textContent.trim() && !el.querySelector('img, iframe')) el.remove();
  });
}

// Header order: date + category, title, author.
function arrangeHeader() {
  const title = $('.sy_title');
  const meta = $('.sy_meta');
  if (!title || !meta) return;
  const author = $('[data-sy-meta="author"]', meta);
  if (author) {
    author.textContent = `By ${author.textContent.trim()}`;
    author.classList.add('sy_byline');
    title.after(author);
  }
  const date = $('[data-sy-meta="date"]', meta);
  if (date) meta.prepend(date);
  if (meta.children.length) title.before(meta);
  else drop(meta);
}

export function initStory() {
  const back = $('[data-sy-back]');
  back?.addEventListener('click', (e) => {
    let sameSite = false;
    try { sameSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (err) { /* no referrer */ }
    if (sameSite && history.length > 1) { e.preventDefault(); history.back(); }
  });

  $$('[data-sy-meta]').filter(isEmpty).forEach(drop);
  arrangeHeader();

  const media = $('[data-sy-media]');
  if (media) {
    const [header, card] = media.querySelectorAll('img');
    const has = (img) => img && !img.classList.contains('w-dyn-bind-empty') && img.getAttribute('src');
    drop(has(header) ? card : header);
    if (!has(header) && !has(card)) drop(media);
  }

  const body = $('[data-sy-body]');
  if (body && !body.textContent.trim() && !body.querySelector('img, iframe')) drop(body);
  else if (body) {
    tidy(body);
    // Stories whose sections are h3s or h4s get the same section heading look as the ones that use h2.
    const top = sectionHeadings(body).map((h) => h.localName).sort()[0];
    if (top === 'h3' || top === 'h4') body.classList.add(`is-top-${top}`);
    initStoryToc(body);
  }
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
