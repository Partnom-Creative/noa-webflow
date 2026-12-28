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

// Hover and keyboard focus, for every blurred image together. The browser doesn't always say that the mouse has
// left: not when the page is hidden, left or put behind another window while a card is hovered, or when the card
// moves away under a still mouse. So any mouse move elsewhere, and leaving the page, end the hover too.
const watched = [];
let tabbing = false; // the last thing used was the Tab key, not the mouse

function watchHover(el, setClear) {
  if (!watched.length) watchPage();
  const w = { over: false, focus: false };
  w.update = (key, to) => {
    if (w[key] === to) return;
    w[key] = to;
    setClear(w.over || w.focus);
  };
  w.el = el;
  watched.push(w);
  // Only focus from the Tab key counts. A clicked link keeps the focus, and gets it again (as :focus-visible,
  // after any key press) when you come back from the tab it opened, with the mouse long gone.
  el.addEventListener('focusin', () => w.update('focus', tabbing));
  el.addEventListener('focusout', () => w.update('focus', false));
}

function watchPage() {
  const hover = (target) => watched.forEach((w) => w.update('over', !!target && w.el.contains(target)));
  // A finger has no hover: only a mouse or a pen clears the blur.
  const onPointer = (e) => hover(e.pointerType === 'touch' ? null : e.target);
  const none = () => hover(null);
  document.addEventListener('pointerover', onPointer, { passive: true });
  document.addEventListener('pointermove', onPointer, { passive: true }); // also picks the hover up again after none()
  document.documentElement.addEventListener('pointerleave', none);
  document.addEventListener('pointercancel', none);
  document.addEventListener('visibilitychange', () => { if (document.hidden) none(); });
  window.addEventListener('blur', none);
  window.addEventListener('pagehide', none);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) tabbing = true;
  }, true);
  window.addEventListener('pointerdown', () => { tabbing = false; }, true);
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

  if (trigger) watchHover(trigger, setClear);
  return { set, turn };
}
