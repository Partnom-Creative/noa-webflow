// Motion blur on an image: a strong blur along one direction plus a little gaussian blur to smooth it out.
// It clears on hover (and on keyboard focus) and comes back after. Used by the Stories slider and by the
// featured section on the Stories page.
//
// SVG blurs only along x and y, so for any angle the image sits in two layers: the outer one is turned to the
// angle and blurred along its own x, the inner one turns the picture back. The result is the picture, upright,
// smeared along the angle. Every image has its own filter, so one can clear while the others stay blurred.
//
//   const blur = blurImage(img, { amount: 40, soft: 6, angle: 'random', trigger: link });
//   blur.set(amount)     new strength in px, 0 = no blur
//   blur.turn(angle)     new direction in degrees, or 'random'
import { gsap } from './gsap-global.js';

const NS = 'http://www.w3.org/2000/svg';
let defs = null;
let count = 0;

function addFilter() {
  if (!defs) {
    defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('aria-hidden', 'true');
    defs.setAttribute('width', '0');
    defs.setAttribute('height', '0');
    defs.style.position = 'absolute';
    document.body.appendChild(defs);
  }
  const filter = document.createElementNS(NS, 'filter');
  filter.id = 'img-blur-' + ++count;
  // A big region: the layer is turned to the angle, so the picture reaches past its box.
  filter.setAttribute('x', '-50%');
  filter.setAttribute('y', '-50%');
  filter.setAttribute('width', '200%');
  filter.setAttribute('height', '200%');
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  // A blur mixes the picture's edges with the nothing around it, which leaves them see-through.
  // The second step makes them solid again; the box around the image cuts off what spills over.
  filter.innerHTML = '<feGaussianBlur stdDeviation="0 0"/>' +
    '<feComponentTransfer><feFuncA type="linear" slope="60"/></feComponentTransfer>';
  defs.appendChild(filter);
  return { id: filter.id, node: filter.firstElementChild };
}

export function blurImage(img, { amount = 40, soft = 6, angle = 'random', trigger = null } = {}) {
  const outer = document.createElement('div');
  const inner = document.createElement('div');
  outer.className = 'img_blur_o';
  inner.className = 'img_blur_i';
  img.parentNode.insertBefore(outer, img);
  outer.appendChild(inner);
  inner.appendChild(img);

  const filter = addFilter();
  const state = { on: 1 }; // 1 = blurred, 0 = sharp
  let clear = false;

  function draw() {
    const x = amount * state.on;
    const y = amount ? soft * state.on : 0;
    filter.node.setAttribute('stdDeviation', `${x.toFixed(2)} ${y.toFixed(2)}`);
    outer.style.filter = x > 0.05 ? `url(#${filter.id})` : 'none';
  }
  function turn(to) {
    const deg = to === 'random' ? Math.round(Math.random() * 180) : +to || 0;
    outer.style.transform = deg ? `rotate(${deg}deg)` : '';
    inner.style.transform = deg ? `rotate(${-deg}deg)` : '';
  }
  function set(to) {
    amount = Math.max(0, +to || 0);
    draw();
  }
  function setClear(to) {
    if (to === clear) return;
    clear = to;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.to(state, { on: to ? 0 : 1, duration: reduced ? 0 : 0.6, ease: 'power2.out', overwrite: true, onUpdate: draw, onComplete: draw });
  }

  turn(angle);
  draw();

  if (trigger) {
    let over = false;
    let focus = false;
    const update = () => setClear(over || focus);
    // A finger has no hover: only a mouse or a pen clears it.
    trigger.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { over = true; update(); } });
    trigger.addEventListener('pointerleave', () => { over = false; update(); });
    trigger.addEventListener('focusin', () => { focus = trigger.matches(':focus-visible'); update(); });
    trigger.addEventListener('focusout', () => { focus = false; update(); });
  }
  return { set, turn };
}
