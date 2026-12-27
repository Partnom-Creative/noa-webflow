// Text scramble: letters (never symbols) cycle, then settle left to right on the final text.
// Used by the home page column pill and the small lines under the name on team profiles.
//
//   const stop = scramble(node, 'New label', { duration: 0.5, delay: 0 });
//
// `node` is an element or a single text node (use a text node when the element also holds an icon).
import { gsap } from './gsap-global.js';

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const SWAP = 0.04; // new random letters every 40ms

export function scramble(node, text, { duration = 0.5, delay = 0 } = {}) {
  let start; // set on the first frame: GSAP's clock stands still while nothing moves, so the time now can be old
  let lastSwap = -1;
  const stop = () => gsap.ticker.remove(tick);
  function tick() {
    start ??= gsap.ticker.time + delay;
    const t = gsap.ticker.time - start;
    if (t < 0) return;
    if (t >= duration) { node.textContent = text; stop(); return; }
    const step = Math.floor(t / SWAP);
    if (step === lastSwap) return;
    lastSwap = step;
    let out = '';
    for (let k = 0; k < text.length; k++) {
      const c = text[k];
      const settle = duration * (0.3 + 0.7 * k / text.length);
      if (t >= settle || !/[a-z]/i.test(c)) { out += c; continue; }
      const r = LETTERS[Math.floor(Math.random() * 26)];
      out += c === c.toUpperCase() ? r.toUpperCase() : r;
    }
    node.textContent = out;
  }
  gsap.ticker.add(tick);
  return stop;
}
