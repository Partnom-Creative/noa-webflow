// The site's gradient wipe (gradient-reveal), run from code. All text that comes in uses it.
//   const w = createWipe(el);   w.show(delay)   w.hide()
// show() sweeps the words in behind the green edge, hide() sweeps them back out; turned round halfway, it carries on
// from where it is. mask: true for things that are not plain text (buttons, moving digits): the same sweep, no green.
import { gsap } from './gsap-global.js';
import { DEFAULTS, setSweep, toAngle } from './gradient-reveal.js';

const HIDE = 0.4; // sweeping out takes this share of the time in

export function createWipe(el, { mask = false, duration = DEFAULTS.duration } = {}) {
  let box = el;
  if (mask) {
    el.setAttribute('data-anm-reveal-mask', '');
  } else {
    box = document.createElement('span');
    box.setAttribute('data-anm-reveal-part', '');
    box.append(...el.childNodes);
    el.append(box);
  }
  const still = !gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { p: 0 };
  let shown = false;
  const draw = () => box.style.setProperty('--gr-p', state.p);
  const done = (on) => box.toggleAttribute('data-anm-reveal-done', on); // plain text again once it is in

  function run(to, seconds, delay) {
    if (still) { state.p = to; draw(); done(to === 1); return; }
    gsap.to(state, {
      p: to, duration: seconds, delay, ease: DEFAULTS.ease, overwrite: true, onUpdate: draw,
      onComplete: () => { if (to === 1) done(true); },
    });
  }
  return {
    show(delay = 0) {
      if (shown) return;
      shown = true;
      setSweep(box, { angle: toAngle(DEFAULTS.dir), soft: DEFAULTS.soft, color: DEFAULTS.color }, mask);
      run(1, duration * (1 - state.p), state.p ? 0 : delay);
    },
    hide() {
      if (!shown) return;
      shown = false;
      done(false);
      run(0, duration * HIDE * state.p, 0);
    },
  };
}
