// Home page only.
// Hero intro: the title comes in word by word from behind a mask, then the meta columns
// (label, then value) follow the same way. It waits for the preloader: it starts on
// `anm:preloader-reveal` (fired while the circle is opening), or `anm:preloader-done` if that
// is missed, or straight away when the page has no preloader.
// Markup (built in the Designer): [data-hero-title] for the heading, [data-hero-meta-item]
// for each column; each <p> inside a column becomes one masked line.
import { gsap, CustomEase } from '../../lib/gsap-global.js';


function mask(el, text) {
  var outer = document.createElement('span');
  outer.className = 'hero_mask';
  var inner = document.createElement('span');
  inner.className = 'hero_mask_inner';
  inner.textContent = text;
  outer.appendChild(inner);
  el.appendChild(outer);
  return inner;
}

// Wraps every word in its own mask; keeps the spaces as plain text so the line wraps normally.
function splitWords(el) {
  var words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', words.join(' '));
  el.textContent = '';
  return words.map(function (word, i) {
    if (i) el.appendChild(document.createTextNode(' '));
    var inner = mask(el, word);
    inner.parentNode.setAttribute('aria-hidden', 'true');
    return inner;
  });
}

function splitLine(el) {
  var text = el.textContent;
  el.textContent = '';
  return mask(el, text);
}

export function initHeroIntro() {
  var title = document.querySelector('[data-hero-title]');
  var items = [].slice.call(document.querySelectorAll('[data-hero-meta-item]'));
  if (!title && !items.length) return;

  gsap.registerPlugin(CustomEase);
  CustomEase.create('heroIntro', 'M0,0 C0.3,0.9 0.1,1 1,1'); // same curve as the preloader's 'annnimate'
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var words = title ? splitWords(title) : [];
  var lines = [];
  items.forEach(function (item) {
    [].slice.call(item.querySelectorAll('p')).forEach(function (p) { lines.push(splitLine(p)); });
  });
  var all = words.concat(lines);
  if (reduced) return;

  gsap.set(all, { yPercent: 110, force3D: true });

  var played = false;
  function play() {
    if (played) return;
    played = true;
    var tl = gsap.timeline({ defaults: { ease: 'heroIntro' } });
    tl.to(words, { yPercent: 0, duration: 1.1, stagger: 0.07 }, 0);
    tl.to(lines, { yPercent: 0, duration: 0.9, stagger: 0.05 }, 0.35);
    tl.call(function () { gsap.set(all, { clearProps: 'transform' }); });
  }

  var hero = document.querySelector('[data-anm-gooey-preloader]');
  if (!hero) { play(); return; }
  hero.addEventListener('anm:preloader-reveal', play);
  hero.addEventListener('anm:preloader-done', play);
  // Lets the preloader's replay button (window.gooeyPreloader.play) run the text again too.
  hero.addEventListener('anm:preloader-start', function () {
    played = false;
    gsap.killTweensOf(all);
    gsap.set(all, { yPercent: 110 });
  });
}
