// Caption swap: the old text leaves word by word upwards through a mask, then the new one rises in word by word
// from below. Words are split only for the swap and reverted afterwards, so resizing or font loading never
// leaves stale splits. Used by the founders video section and the featured stories.
//
//   const swap = createWordSwap('is-leaving');   the class an element carries while its words leave
//   swap.run(el, 'out' | 'in')
//   swap.clear(el)                                stops and tidies up at once
import { gsap, SplitText } from './gsap-global.js';

export function createWordSwap(leavingClass) {
  const swaps = new Map(); // element -> { split, tween }

  function clear(el) {
    const s = swaps.get(el);
    if (!s) return;
    swaps.delete(el);
    s.tween.kill();
    s.split.revert();
    el.classList.remove(leavingClass);
  }

  function run(el, dir) {
    clear(el);
    const texts = el.querySelectorAll('p, h1, h2, h3, h4, h5, h6');
    if (!texts.length) return;
    const split = SplitText.create(texts, { type: 'words', mask: 'words', wordsClass: 'fv_word' });
    const out = dir === 'out';
    if (out) el.classList.add(leavingClass);
    const tween = out
      ? gsap.to(split.words, { yPercent: -110, duration: 0.45, ease: 'power3.in', stagger: 0.015, onComplete: () => clear(el) })
      : gsap.fromTo(split.words, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'power3.out', stagger: 0.025, delay: 0.3, onComplete: () => clear(el) });
    swaps.set(el, { split, tween });
  }

  return { run, clear };
}
