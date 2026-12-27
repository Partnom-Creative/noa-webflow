// Stories slider: home page ("Decoding the physical world."), team profiles ("Articles and press") and
// story pages ("Related articles").
// A vanilla port of Annnimate's Infinite Parallax Slider (React + GSAP
// Draggable/Inertia), fed by a Stories CMS Collection List (home: 8 newest; profile: the person's Stories field).
// Short lists are repeated behind the scenes so the loop never shows a gap; there is one dash per real story.
//   - The row loops forever: cards that leave one side come back on the other.
//   - Each card's image drifts against the card as it moves (parallax), so the row has depth.
//   - Drag or throw it (inertia, then it settles on the nearest card), use the arrows, the dashes or the
//     arrow keys. It plays on its own when autoplay is set and pauses while hovered.
// Markup (built in the Designer); settings are data-anm-slider-* attributes on [data-anm-slider]:
//   [data-anm-stories]           section; also holds the dashes and arrows
//   [data-anm-slider]            the band that clips the row (st_band)
//     data-anm-slider-per-view   "mobile|tablet|desktop" cards in view, default 1|2|3
//     data-anm-slider-gap        px between cards, default 16
//     data-anm-slider-parallax   image drift strength, 0 turns it off, default 1
//     data-anm-slider-speed      seconds per move, default 0.8
//     data-anm-slider-autoplay   ms between moves, 0 = off (default)
//     data-anm-slider-blur       blur on the images in px, 0 turns it off, default 40
//     data-anm-slider-blur-angle direction in degrees (0 = sideways, 90 = up/down), or "random" for a
//                                different direction per image on every load (default)
//     data-anm-slider-infinite / -pause-hover / -keyboard / -center-mode / -mode (snap|free) / -free-snap
//   [data-anm-slider-track]      the Collection List's list element
//   [data-anm-slider-slide]      each Collection Item
//   [data-anm-slider-image]      the image inside each card
//   [data-anm-slider-dots]       empty; one dash per story is added here
//   [data-anm-slider-prev/next]  the arrow buttons
//   [data-st-slug] [data-st-ext] on each card link, bound to Slug and External Link
// A card opens its External Link in a new tab when it has one, otherwise /stories/<slug>.
// Easing is power3.inOut / inertia with full edge resistance: no bounce or overshoot.
import { gsap } from './gsap-global.js';
import { Draggable as BundledDraggable } from 'gsap/Draggable';
import { InertiaPlugin as BundledInertia } from 'gsap/InertiaPlugin';

var Draggable = window.Draggable || BundledDraggable;
var InertiaPlugin = window.InertiaPlugin || BundledInertia;

var DEFAULTS = {
  mode: 'snap',
  parallax: 1,
  'per-view': '1|2|3',
  gap: 16,
  speed: 0.8,
  infinite: true,
  autoplay: 0,
  'pause-hover': true,
  keyboard: true,
  'center-mode': false,
  'free-snap': true,
  blur: 40,
  'blur-angle': 'random',
};

function getConfig(el, attr) {
  var v = el.getAttribute('data-anm-slider-' + attr);
  if (v === null || v === '') return DEFAULTS[attr];
  if (v === 'true') return true;
  if (v === 'false') return false;
  return isNaN(v) ? v : parseFloat(v);
}

function slidesPerView(cfg) {
  var v = String(cfg).split('|').map(Number);
  var mobile = v[0] || 1, tablet = v[1] || mobile, desktop = v[2] || tablet;
  if (window.matchMedia('(max-width: 479px)').matches) return mobile;
  if (window.matchMedia('(max-width: 991px)').matches) return tablet;
  return desktop;
}

// The shared one-direction blur filter (blurs along its own x axis), added to the page once.
function ensureBlurFilter() {
  var node = document.getElementById('st-blur-node');
  if (node) return node;
  var ns = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  // A big filter region: the blurred layer is turned to the blur angle, so the picture reaches past its box.
  svg.innerHTML = '<filter id="st-blur" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">' +
    '<feGaussianBlur id="st-blur-node" stdDeviation="0 0" edgeMode="duplicate"/></filter>';
  document.body.appendChild(svg);
  return document.getElementById('st-blur-node');
}

// Test-only: true when this browser loads local code (localStorage.noaDev), never for site visitors.
function isDevMode() {
  try { return !!localStorage.getItem('noaDev'); } catch (e) { return false; }
}

// Test-only panel: a strength slider and a button that gives every image a new random direction,
// with the attribute values to put in Webflow.
function blurPanel(slider, blur) {
  var box = document.createElement('div');
  box.className = 'st_blur_panel';
  box.innerHTML =
    '<strong>Story image blur</strong>' +
    '<label>Strength <output></output><input type="range" min="0" max="40" step="0.5"></label>' +
    '<button type="button">Shuffle directions</button>' +
    '<code></code>';
  var input = box.querySelector('input'), out = box.querySelector('output'), code = box.querySelector('code');
  input.value = getConfig(slider, 'blur');
  function update() {
    out.textContent = input.value + 'px';
    code.textContent = 'data-anm-slider-blur="' + input.value + '"  data-anm-slider-blur-angle="random"';
    blur.set(input.value);
  }
  input.addEventListener('input', update);
  box.querySelector('button').addEventListener('click', function () { blur.shuffle(true); });
  document.body.appendChild(box);
  update();
}

function setLinks(root) {
  [].forEach.call(root.querySelectorAll('[data-st-slug]'), function (a) {
    var ext = (a.getAttribute('data-st-ext') || '').trim();
    var slug = (a.getAttribute('data-st-slug') || '').trim();
    if (ext) {
      a.setAttribute('href', ext);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    } else if (slug) {
      a.setAttribute('href', '/stories/' + slug);
    }
  });
}

function initSlider(root) {
  var slider = root.querySelector('[data-anm-slider]');
  if (!slider) return;
  var track = slider.querySelector('[data-anm-slider-track]');
  var slides = [].slice.call(slider.querySelectorAll('[data-anm-slider-slide]'));
  if (!track || !slides.length) return;
  setLinks(root);

  // The loop needs three more cards than are in view, or a gap shows at the side while it moves.
  var real = slides.length;
  if (getConfig(slider, 'infinite') && real > 1) {
    var needed = Math.max.apply(null, String(getConfig(slider, 'per-view')).split('|').map(Number)) + 3;
    var originals = slides.slice();
    while (slides.length < needed) {
      originals.forEach(function (o) {
        var copy = o.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        [].forEach.call(copy.querySelectorAll('a'), function (a) { a.tabIndex = -1; });
        track.appendChild(copy);
        slides.push(copy);
      });
    }
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mode = getConfig(slider, 'mode');
  var parallax = reduced ? 0 : getConfig(slider, 'parallax');
  var perViewCfg = getConfig(slider, 'per-view');
  var gap = getConfig(slider, 'gap');
  var speed = reduced ? 0 : getConfig(slider, 'speed');
  var ease = slider.getAttribute('data-anm-ease') || 'power3.inOut';
  var infinite = getConfig(slider, 'infinite');
  var autoplay = reduced ? 0 : getConfig(slider, 'autoplay');
  var pauseHover = getConfig(slider, 'pause-hover');
  var keyboard = getConfig(slider, 'keyboard');
  var centerMode = getConfig(slider, 'center-mode');
  var freeSnap = getConfig(slider, 'free-snap');

  var prevBtn = slider.querySelector('[data-anm-slider-prev]') || root.querySelector('[data-anm-slider-prev]');
  var nextBtn = slider.querySelector('[data-anm-slider-next]') || root.querySelector('[data-anm-slider-next]');
  var dotsEl = slider.querySelector('[data-anm-slider-dots]') || root.querySelector('[data-anm-slider-dots]');

  var n = slides.length;
  var images = slides.map(function (s) { return s.querySelector('[data-anm-slider-image]'); });
  var s = {
    index: 0, perView: 1, slideW: 0, wrapW: 0, centerOffset: 0,
    current: 0, target: 0, tween: null, timer: null, drag: null, dragging: false, dots: [],
  };

  slider.setAttribute('role', 'region');
  slider.setAttribute('aria-roledescription', 'carousel');
  slider.setAttribute('aria-label', 'Stories');

  function layout() {
    s.perView = Math.min(slidesPerView(perViewCfg), real);
    var w = slider.offsetWidth;
    s.slideW = (w - gap * (s.perView - 1)) / s.perView;
    s.wrapW = s.slideW + gap;
    s.centerOffset = centerMode ? (w - s.slideW) / 2 : 0;
    // Zoom the images just enough that, on every card fully in view, the drift never shows the card's edge.
    // (On a card sliding in or out, the uncovered side is the one outside the band, so it stays hidden.)
    var maxDrift = (((w - s.slideW) / 2) / w) * parallax * 100;
    var scale = parallax > 0 ? Math.max(1 + parallax * 0.15, 1 + (2 * maxDrift + 4) / s.slideW) : 1;
    slides.forEach(function (slide, i) {
      gsap.set(slide, { width: s.slideW, position: 'absolute', left: 0, top: 0, x: i * s.wrapW, force3D: true });
      if (images[i]) gsap.set(images[i], { scale: scale, force3D: true });
    });
    gsap.set(track, { width: w, height: slides[0].offsetHeight, position: 'relative' });
  }

  function position(progress) {
    var w = slider.offsetWidth, total = n * s.wrapW, buffer = 2;
    slides.forEach(function (slide, i) {
      var x = i * s.wrapW + progress + s.centerOffset;
      if (infinite) {
        while (x > w + s.wrapW * buffer) x -= total;
        while (x < -s.wrapW * buffer) x += total;
      }
      gsap.set(slide, { x: x, force3D: true });
      if (parallax > 0 && images[i]) {
        var fromCentre = x + s.slideW / 2 - w / 2;
        gsap.set(images[i], { x: (fromCentre / w) * parallax * -100, force3D: true });
      }
    });
  }

  function normalise() {
    if (!infinite) return;
    var total = n * s.wrapW;
    while (s.current <= -total) s.current += total;
    while (s.current > 0) s.current -= total;
    s.target = s.current;
  }

  function animateTo(p, animated) {
    if (s.tween) s.tween.kill();
    s.target = p;
    if (animated === false || !speed) {
      s.current = p;
      normalise();
      position(s.current);
      s.tween = null;
      return;
    }
    var o = { p: s.current };
    s.tween = gsap.to(o, {
      p: p,
      duration: speed,
      ease: ease,
      onUpdate: function () { s.current = o.p; position(s.current); },
      onComplete: function () { s.current = p; normalise(); position(s.current); s.tween = null; },
    });
  }

  function wrapIndex(i) { return ((i % n) + n) % n; }
  function maxIndex() { return Math.max(0, n - s.perView); }

  function setActive(i) {
    var w = wrapIndex(i) % real;
    s.dots.forEach(function (d, k) {
      d.classList.toggle('is-active', k === w);
      if (k === w) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
    if (!infinite) {
      if (prevBtn) prevBtn.disabled = s.index <= 0;
      if (nextBtn) nextBtn.disabled = s.index >= maxIndex();
    }
  }

  function goTo(i, animated) {
    if (s.dragging) return;
    s.index = infinite ? wrapIndex(i) : gsap.utils.clamp(0, maxIndex(), i);
    animateTo(-s.index * s.wrapW, animated);
    setActive(s.index);
    slider.dispatchEvent(new CustomEvent('anm-slider-change', {
      detail: { index: s.index, slide: slides[s.index] }, bubbles: true,
    }));
  }

  // Go to a real story, by the nearest of its copies.
  function goToStory(i) {
    var best = i;
    for (var k = i; k < n; k += real) if (Math.abs(k - s.index) < Math.abs(best - s.index)) best = k;
    goTo(best);
  }

  function step(dir) {
    if (!infinite) return goTo(s.index + dir);
    // Move on from where the row is heading, so quick clicks add up.
    s.index = wrapIndex(s.index + dir);
    animateTo(s.target - dir * s.wrapW, true);
    setActive(s.index);
  }

  function snapNearest() {
    var nearest = Math.round(-s.current / s.wrapW);
    if (infinite) {
      s.index = wrapIndex(nearest);
      animateTo(-nearest * s.wrapW, true);
    } else {
      s.index = gsap.utils.clamp(0, maxIndex(), nearest);
      animateTo(-s.index * s.wrapW, true);
    }
    setActive(s.index);
  }

  function startAuto() { if (autoplay > 0 && !s.timer) s.timer = setInterval(function () { step(1); }, autoplay); }
  function stopAuto() { if (s.timer) { clearInterval(s.timer); s.timer = null; } }

  // Dashes, one per story.
  if (dotsEl) {
    dotsEl.innerHTML = '';
    slides.slice(0, real).forEach(function (_, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'st_dot';
      b.setAttribute('data-anm-slider-dot', '');
      b.setAttribute('aria-label', 'Go to story ' + (i + 1));
      b.addEventListener('click', function () { goToStory(i); });
      dotsEl.appendChild(b);
      s.dots.push(b);
    });
  }

  // Drag and throw. A drag must not open the card it started on.
  var dragged = false;
  function setupDrag() {
    if (s.drag) s.drag.kill();
    if (!Draggable) return;
    var proxy = document.createElement('div');
    gsap.set(proxy, { x: s.current });
    s.drag = Draggable.create(proxy, {
      type: 'x',
      trigger: track,
      inertia: !!InertiaPlugin && !reduced,
      edgeResistance: infinite ? 1 : 0.65,
      dragClickables: true,
      onPress: function () { dragged = false; gsap.set(proxy, { x: s.current }); this.update(); },
      onDragStart: function () {
        dragged = true;
        s.dragging = true;
        slider.classList.add('is-dragging');
        stopAuto();
        if (s.tween) { s.tween.kill(); s.tween = null; }
      },
      onDrag: function () { s.current = s.target = this.x; position(s.current); },
      onDragEnd: function () { s.dragging = false; slider.classList.remove('is-dragging'); },
      onThrowUpdate: function () { s.current = s.target = this.x; position(s.current); },
      onThrowComplete: function () { settle(); },
    })[0];
    if (!infinite) s.drag.applyBounds({ minX: -maxIndex() * s.wrapW, maxX: 0 });
  }
  function settle() {
    if (mode === 'snap' || freeSnap) snapNearest();
    else {
      var nearest = Math.round(-s.current / s.wrapW);
      s.index = infinite ? wrapIndex(nearest) : gsap.utils.clamp(0, maxIndex(), nearest);
      setActive(s.index);
    }
    if (!(pauseHover && slider.matches(':hover'))) startAuto();
  }
  // Without inertia there is no throw, so settle as soon as the drag ends.
  if (reduced || !InertiaPlugin) {
    slider.addEventListener('pointerup', function () { if (dragged) settle(); });
  }
  track.addEventListener('click', function (e) {
    if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; }
  }, true);
  track.addEventListener('dragstart', function (e) { e.preventDefault(); });

  if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });

  if (keyboard) {
    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'Home') { e.preventDefault(); goToStory(0); }
      else if (e.key === 'End') { e.preventDefault(); goToStory(real - 1); }
    });
  }

  // Tabbing to a card that's out of view brings it to the front.
  slides.forEach(function (slide, i) {
    slide.addEventListener('focusin', function () {
      var x = gsap.getProperty(slide, 'x');
      if (x < 0 || x + s.slideW > slider.offsetWidth + 1) goTo(i);
    });
  });

  if (pauseHover && autoplay > 0) {
    slider.addEventListener('mouseenter', stopAuto);
    slider.addEventListener('mouseleave', function () { if (!s.dragging) startAuto(); });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAuto();
    else if (!s.dragging) startAuto();
  });

  // Directional blur on the card images. SVG blurs only along x or y, so for any angle each image sits in
  // two layers: the outer one is turned to the angle and blurred along its own x, the inner one turns the
  // picture back. The result is the picture, upright, smeared along the angle. One shared filter.
  var blurNode = ensureBlurFilter();
  var blurLayers = [];
  images.forEach(function (img) {
    if (!img) return;
    var outer = document.createElement('div');
    var inner = document.createElement('div');
    outer.className = 'st_blur_o';
    inner.className = 'st_blur_i';
    img.parentNode.insertBefore(outer, img);
    outer.appendChild(inner);
    inner.appendChild(img);
    blurLayers.push([outer, inner]);
  });
  // Angle: a number gives every image that direction; "random" gives each image its own, new on every load.
  var angleCfg = getConfig(slider, 'blur-angle');
  function shuffle(random) {
    blurLayers.forEach(function (l) {
      var deg = random || angleCfg === 'random' ? Math.round(Math.random() * 180) : (+angleCfg || 0);
      l[0].style.transform = deg ? 'rotate(' + deg + 'deg)' : '';
      l[1].style.transform = deg ? 'rotate(' + -deg + 'deg)' : '';
    });
  }
  function setAmount(amount) {
    amount = Math.max(0, +amount || 0);
    blurNode.setAttribute('stdDeviation', amount + ' 0');
    slider.classList.toggle('has-blur', amount > 0);
  }
  shuffle();
  setAmount(getConfig(slider, 'blur'));
  if (isDevMode()) blurPanel(slider, { set: setAmount, shuffle: shuffle });

  layout();
  setupDrag();
  position(0);
  setActive(0);
  startAuto();

  var resizeT;
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return; // mobile URL bar shows/hides
    lastW = window.innerWidth;
    clearTimeout(resizeT);
    resizeT = setTimeout(function () {
      layout();
      setupDrag();
      goTo(s.index, false);
    }, 100);
  });
}

export function initStoriesCarousel() {
  if (!gsap) return;
  if (Draggable) gsap.registerPlugin(Draggable);
  if (InertiaPlugin) gsap.registerPlugin(InertiaPlugin);
  [].forEach.call(document.querySelectorAll('[data-anm-stories]'), initSlider);
}
