// Team profile (Team CMS template, /team/<slug>). Figma "Web Dev - Fund III", node 94:3508.
//
// Markup lives in the Designer (Team Template page):
//   [data-tp-back]                  Back pill: browser back when the visitor came from this site, else /team
//   [data-tp-linkedin]              LinkedIn field; taken out when empty, opens in a new tab,
//                                   gets the dotted arrow after its text
//   [data-tp-quote]                 Quote field; taken out when empty
//   [data-tp-group]                 Team group field; taken out when empty
//   [data-tp-about]                 About + Quote under the photo; taken out when both are empty
//   [data-tp-press]                 "Articles and press": Collection List of the person's Articles and press field
//     [data-tp-press-card]            each card: Hero Image, then Cover Image as fallback, company name
//       [data-tp-press-slug]          hidden company slug; the card links to /case-studies/<slug>
//   The press section is taken out when no companies are picked.
import { $, $$ } from '../../lib/dom.js';
import { dottedArrow } from '../../lib/dotted-arrow.js';

const isEmpty = (el) => !el || el.classList.contains('w-dyn-bind-empty') || !el.textContent.trim();
const drop = (el) => { if (el && el.parentNode) el.parentNode.removeChild(el); };

export function initTeamProfile() {
  const back = $('[data-tp-back]');
  if (back) {
    back.addEventListener('click', (e) => {
      let sameSite = false;
      try { sameSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (err) { /* no referrer */ }
      if (sameSite && history.length > 1) { e.preventDefault(); history.back(); }
    });
  }

  const linkedin = $('[data-tp-linkedin]');
  if (linkedin) {
    const href = linkedin.getAttribute('href') || '';
    if (!href || href === '#') drop(linkedin);
    else {
      linkedin.target = '_blank';
      linkedin.rel = 'noopener';
      // Inside the text, so it rises in with the word (profile-intro.js).
      linkedin.querySelector('.tp_linkedin_text')?.insertAdjacentHTML('beforeend', dottedArrow('tp_linkedin_icon'));
    }
  }

  const group = $('[data-tp-group]');
  if (isEmpty(group)) drop(group);

  const quote = $('[data-tp-quote]');
  if (isEmpty(quote)) drop(quote);

  const about = $('[data-tp-about]');
  const aboutText = about && about.querySelector('.tp_about_text');
  if (isEmpty(aboutText)) drop(aboutText);
  if (about && !about.querySelector('.tp_about_text, [data-tp-quote]')) drop(about);

  // Press cards: Hero Image, else the round Cover Image (drop the unused one so it never downloads).
  $$('[data-tp-press-card]').forEach((card) => {
    const imgs = card.querySelectorAll('.co_more_img');
    if (imgs.length === 2) {
      const hasMain = !imgs[0].classList.contains('w-dyn-bind-empty') && imgs[0].getAttribute('src');
      drop(hasMain ? imgs[1] : imgs[0]);
    }
    const slug = card.querySelector('[data-tp-press-slug]')?.textContent.trim();
    if (slug) card.setAttribute('href', `/case-studies/${slug}`);
    else card.removeAttribute('href');
  });

  const press = $('[data-tp-press]');
  if (press && !press.querySelector('[data-tp-press-card]')) drop(press);
}
