// Edge Carousel: vanilla WebGL port of the Annnimate "Edge Carousel", driven by a Webflow CMS Collection List.
// A row of round photos that never gets cut off at the screen edge: near each side the picture is bent so every
// disc smears into the border as a streak with a blue rim, and grows back out of a streak on the other side.
// noa changes: the row is still until someone clicks. Clicking a disc (or an arrow, or the arrow keys) slides
// it to the centre with a soft power1.out. Only the centre disc shows its name and info: on each change the old
// name rolls up out of a mask while the new one rises from below, the description lines stagger in, then the button.
//
// Markup lives in the Designer (Portfolio Highlights section, under the Column Gallery):
//   [data-anm-edge-carousel]            root. Config attributes (all optional):
//       data-anm-edge="16"                width of the smear band at each side, % of the row width (6-30)
//       data-anm-split="1"                strength of the blue rim at the outer end of each streak (0-2)
//       data-anm-bump="0"                 how much larger the centre disc grows (0-0.6)
//       data-anm-duration="1.2"           how long a click takes to slide the row (0.3-3)
//       data-anm-rim="#2957ff"            colour of the rim
//     [data-anm-ec-band]                  the row; the canvas is added here
//       Collection List (Portfolio, Highlighted = on, sorted by Order)
//         [data-anm-ec-item] (each item)  .ec_name (Name), .ec_img (Cover Image), .ec_info (Description + button)
//     [data-anm-ec-prev] / [data-anm-ec-next]   arrow buttons
// Each item stays a real DOM element (links, alt text, focus); the script only lays them out along the row and
// draws the photos with WebGL underneath. Without WebGL the DOM photos show as plain circles.
import { gsap } from '../../lib/gsap-global.js';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(SplitText);

const TEXT_EASE = 'power3.out';
const DESC_LINES = 3;

const DISC_VERT = `
attribute vec2 aPos;
uniform vec2 uRes;
uniform vec3 uRect; // centre x, centre y (px, y down from top), size (px)
varying vec2 vUv;
void main() {
  vUv = aPos + 0.5;
  vec2 px = uRect.xy + vec2(aPos.x, -aPos.y) * uRect.z;
  vec2 clip = px / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

// A photo cut to a circle with a soft one-pixel rim. The photo was cover-fitted into a square texture on upload.
const DISC_FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform float uPx;
varying vec2 vUv;
void main() {
  vec2 c = vUv - 0.5;
  float a = smoothstep(0.5, 0.5 - 1.5 / uPx, length(c));
  vec3 col = texture2D(uTex, vUv).rgb;
  gl_FragColor = vec4(col * a, a);
}`;

const POST_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos + 0.5;
  gl_Position = vec4(aPos * 2.0, 0.0, 1.0);
}`;

// Inside a band at each side the image is pulled in from further inside, so the last column repeats into a streak
// at the border. A second copy pulled a little further puts one blue rim at the outer end of each streak.
const POST_FRAG = `
precision mediump float;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uZone;
uniform float uSplit;
uniform float uSwell;
uniform float uBlur;
uniform vec3 uRim;
varying vec2 vUv;

vec2 warp(vec2 uv, float pull) {
  float e = min(uv.x, 1.0 - uv.x);
  float t = clamp(1.0 - e / uZone, 0.0, 1.0);
  float s = t * t;
  float inward = uv.x < 0.5 ? 1.0 : -1.0;
  return vec2(uv.x + inward * uZone * pull * s, 0.5 + (uv.y - 0.5) * (1.0 - uSwell * s));
}

vec3 tap(vec2 uv, float s) {
  float d = uBlur * s / uRes.x;
  return (texture2D(uScene, uv).rgb * 2.0
    + texture2D(uScene, uv + vec2(d, 0.0)).rgb
    + texture2D(uScene, uv - vec2(d, 0.0)).rgb
    + texture2D(uScene, uv + vec2(0.0, d)).rgb
    + texture2D(uScene, uv - vec2(0.0, d)).rgb) / 6.0;
}

void main() {
  float e = min(vUv.x, 1.0 - vUv.x);
  float t = clamp(1.0 - e / uZone, 0.0, 1.0);
  float s = t * t;
  vec3 col = tap(warp(vUv, 0.5), s);
  vec3 far = tap(warp(vUv, 0.5 + 0.06 * uSplit), s);
  float rim = clamp(dot(col - far, vec3(0.299, 0.587, 0.114)) * 1.6, 0.0, 1.0);
  gl_FragColor = vec4(mix(col, uRim, rim), 1.0);
}`;

const SPACING = 1.7;        // centre-to-centre distance, in discs (Figma: 241px discs, 411px apart)
const PER_VIEW = 4.67;      // how many steps fit across the row on desktop (5 discs, the outer two in the bands)
const MIN_DISC = 150;       // px: on phones the discs stop shrinking and fewer fit
const MAX_DISC = 300;
const BUMP_SPREAD = 0.28;
const MIN_ZONE = 0.9;       // the band never gets narrower than most of a disc
const SWELL = 0.2;
const BLUR = 10;
const CANVAS_PAD = 0.25;    // canvas is this much of a disc taller than a disc, above and below
const TEX_SIZE = 512;
const MAX_DPR = 2;
const KICK = 0.6;           // how much the rim and band grow while the row is moving fast

function toNumber(value, fallback) {
  const n = parseFloat(value);
  return isNaN(n) ? fallback : n;
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function parseColor(str, fallback) {
  const hex = /^#?([0-9a-f]{6})$/i.exec((str || '').trim());
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  const rgb = /rgba?\(([^)]+)\)/.exec(str || '');
  if (rgb) {
    const p = rgb[1].split(/[ ,/]+/).map(parseFloat);
    if (p.length >= 3 && (p[3] === undefined || p[3] > 0)) return [p[0] / 255, p[1] / 255, p[2] / 255];
  }
  return fallback;
}

export function initEdgeCarousels() {
  const instances = Array.from(document.querySelectorAll('[data-anm-edge-carousel]')).map(createEdgeCarousel).filter(Boolean);
  window.edgeCarousels = instances;
  return instances;
}

export function createEdgeCarousel(container) {
  // --- 1. Selectors ---
  const band = container.querySelector('[data-anm-ec-band]');
  const prevBtn = container.querySelector('[data-anm-ec-prev]');
  const nextBtn = container.querySelector('[data-anm-ec-next]');
  let items = band ? Array.from(band.querySelectorAll('[data-anm-ec-item]')) : [];
  if (!band || items.length < 2) return null;
  const list = items[0].parentElement;

  // --- 2. Config ---
  const ds = container.dataset;
  const edge = clamp(toNumber(ds.anmEdge, 16), 6, 30) / 100;
  const split = clamp(toNumber(ds.anmSplit, 1), 0, 2);
  const bump = clamp(toNumber(ds.anmBump, 0), 0, 0.6);
  const duration = clamp(toNumber(ds.anmDuration, 1.2), 0.3, 3);
  const rimColor = parseColor(ds.anmRim, [0.16, 0.34, 1.0]);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // --- 3. State ---
  const count = items.length;          // real items; clones repeat them when the row is wider than the ring
  let slots = [];                      // { el, img, index } for every item on the row, clones included
  let w = 0, rowH = 0, disc = 0, step = 0, ring = 0, discY = 0, canvasTop = 0, canvasH = 0;
  const state = { offset: 0 };         // px the row has slid; disc k sits at k*step - offset
  let target = 0;                      // offset the current slide is heading to
  let tween = null;
  let lastOffset = 0, speed = 0;
  let shownIndex = -1;                 // item whose name and info are on the stage
  let stageCur = null;                 // { el, splits, tl } on the stage now
  const stageOut = new Set();          // copies still animating out
  let dirty = true;
  let gl = null;
  let ro = null;
  let io = null;
  let inView = true;

  // --- 4. Helpers ---
  function wrap(v) {
    return ((v + ring / 2) % ring + ring) % ring - ring / 2;
  }

  function activeIndex() {
    return ((Math.round(target / step) % count) + count) % count;
  }

  function measure() {
    // Keep the same disc in the middle: which stop the row is at (or heading to), in the old step size.
    const stop = step ? Math.round(target / step) : 0;
    if (tween) { tween.kill(); tween = null; }
    w = band.clientWidth;
    disc = clamp(w / PER_VIEW / SPACING, MIN_DISC, MAX_DISC);
    // On phones the neighbours move in so they peek into the edge bands and smear there.
    step = Math.min(disc * SPACING, w * 0.5 + disc * 0.15);
    container.style.setProperty('--ec-disc', disc + 'px');
    ensureClones();
    ring = slots.length * step;
    // Items are positioned absolutely, so the list keeps the height of the tallest one (its text is only faded).
    list.style.height = '';
    list.style.height = Math.max(...slots.map((s) => s.el.offsetHeight)) + 'px';
    // Where the disc row sits inside the band, from the first photo's box.
    const img = slots[0].img;
    const bandBox = band.getBoundingClientRect();
    const imgBox = img.getBoundingClientRect();
    discY = imgBox.top - bandBox.top + imgBox.height / 2;
    canvasH = Math.round(disc * (1 + bump + CANVAS_PAD * 2));
    canvasTop = Math.round(discY - canvasH / 2);
    rowH = band.clientHeight;
    target = state.offset = stop * step;
  }

  // The ring must be wider than the row plus a disc either side, or a disc would jump in mid-view.
  function ensureClones() {
    // Whole sets only, so the order keeps repeating (A B C A B C, never A B C A).
    const need = Math.ceil(Math.max(count, Math.ceil((w + disc * 2) / step) + 1) / count) * count;
    while (slots.length < need) {
      const index = slots.length % count;
      const twin = items[index].cloneNode(true);
      twin.setAttribute('aria-hidden', 'true');
      twin.setAttribute('data-ec-clone', '');
      twin.querySelectorAll('a, button, [tabindex]').forEach((el) => el.setAttribute('tabindex', '-1'));
      list.appendChild(twin);
      slots.push(makeSlot(twin, index));
    }
    if (gl) slots.forEach((s) => { if (!s.tex) s.tex = gl.textures[s.index]; });
  }

  function makeSlot(el, index) {
    const img = el.querySelector('.ec_img') || el.querySelector('img');
    const slot = { el, img, index, tex: gl ? gl.textures[index] : null };
    img.addEventListener('click', () => goToSlot(slots.indexOf(slot)));
    return slot;
  }

  // Only the centre item shows its name and info. They live on a "stage": a copy of the item pinned to the
  // centre, so the text can roll in place while the row slides underneath.
  function syncInfo(animate = true) {
    const active = activeIndex();
    slots.forEach((s) => s.el.classList.toggle('is-active', s.index === active));
    if (active === shownIndex) return;
    shownIndex = active;
    showOnStage(active, animate && !reduce.matches);
  }

  function buildStageCopy(index) {
    const el = items[index].cloneNode(true);
    el.removeAttribute('data-anm-ec-item');
    el.removeAttribute('id');
    el.classList.add('ec_stage');
    el.setAttribute('aria-live', 'polite');
    el.style.transform = 'translate3d(' + (w / 2 - disc / 2) + 'px,0,0)';
    const img = el.querySelector('.ec_img');
    if (img) { img.setAttribute('aria-hidden', 'true'); img.alt = ''; }
    list.appendChild(el);
    const name = el.querySelector('.ec_name');
    const desc = el.querySelector('.ec_desc');
    const btn = el.querySelector('.ec_btn');
    const splits = [];
    let nameLines = [], descLines = [];
    if (name) {
      const sp = SplitText.create(name, { type: 'lines', mask: 'lines' });
      splits.push(sp);
      nameLines = sp.lines;
    }
    if (desc) {
      const sp = SplitText.create(desc, { type: 'lines', mask: 'lines' });
      splits.push(sp);
      descLines = sp.lines;
      // Keep the 3-line limit by hand (the CSS clamp can't wrap split lines): drop the rest, end on an ellipsis.
      if (descLines.length > DESC_LINES) {
        const boxes = sp.masks && sp.masks.length ? sp.masks : descLines;
        boxes.slice(DESC_LINES).forEach((m) => m.remove());
        const last = descLines[DESC_LINES - 1];
        last.textContent = last.textContent.replace(/[\s,;:.]*\S*\s*$/, '') + '\u2026';
        descLines = descLines.slice(0, DESC_LINES);
      }
    }
    return { el, splits, nameLines, descLines, btn };
  }

  function dropStageCopy(copy) {
    if (copy.tl) copy.tl.kill();
    copy.splits.forEach((sp) => sp.revert());
    copy.el.remove();
    stageOut.delete(copy);
  }

  function showOnStage(index, animate) {
    // Anything still leaving goes now, so fast clicking never stacks copies.
    stageOut.forEach(dropStageCopy);
    const old = stageCur;
    const next = buildStageCopy(index);
    stageCur = next;
    if (!animate) {
      if (old) dropStageCopy(old);
      return;
    }
    if (old) {
      if (old.tl) old.tl.kill();
      stageOut.add(old);
      old.el.style.pointerEvents = 'none';
      old.tl = gsap.timeline({ onComplete: () => dropStageCopy(old) })
        .to(old.nameLines, { yPercent: -100, duration: 0.45, ease: 'power2.in' }, 0)
        .to(old.descLines, { yPercent: -100, duration: 0.35, ease: 'power2.in', stagger: 0.03 }, 0)
        .to(old.btn, { autoAlpha: 0, y: -8, duration: 0.25, ease: 'power2.in' }, 0);
    }
    const d = old ? 0.3 : 0;
    next.tl = gsap.timeline()
      .from(next.nameLines, { yPercent: 100, duration: 0.7, ease: TEXT_EASE }, d)
      .from(next.descLines, { yPercent: 100, duration: 0.6, ease: TEXT_EASE, stagger: 0.08 }, d + 0.15)
      .from(next.btn, { autoAlpha: 0, y: 12, duration: 0.5, ease: TEXT_EASE }, d + 0.15 + 0.08 * Math.max(next.descLines.length - 1, 0) + 0.25);
  }

  function rebuildStage() {
    stageOut.forEach(dropStageCopy);
    if (stageCur) dropStageCopy(stageCur);
    stageCur = null;
    shownIndex = -1;
    syncInfo(false);
  }

  // --- 5. Motion ---
  function slideTo(nextTarget) {
    target = nextTarget;
    if (tween) tween.kill();
    syncInfo();
    if (reduce.matches) {
      state.offset = target;
      dirty = true;
      return;
    }
    tween = gsap.to(state, {
      offset: target,
      duration,
      ease: 'power1.out',
      onUpdate: () => { dirty = true; },
      onComplete: () => { tween = null; },
    });
  }

  function goToSlot(i) {
    if (i < 0) return;
    const x = wrap(i * step - target);
    if (Math.abs(x) < 1) return;
    slideTo(target + x);
  }

  function stepBy(dir) {
    slideTo(Math.round(target / step) * step + dir * step);
  }

  // --- 6. Layout + rendering ---
  function layout() {
    slots.forEach((s, i) => {
      const x = wrap(i * step - state.offset);
      const scale = 1 + bump * Math.exp(-Math.pow(x / (w * BUMP_SPREAD), 2));
      s.x = x;
      s.size = disc * scale;
      s.el.style.transform = 'translate3d(' + (w / 2 + x - disc / 2) + 'px,0,0)';
      if (bump) s.img.style.transform = 'scale(' + scale + ')';
      const out = Math.abs(x) > w / 2 + disc;
      s.el.style.visibility = out ? 'hidden' : '';
    });
  }

  function compile(g, vs, fs) {
    const make = (type, src) => {
      const sh = g.createShader(type);
      g.shaderSource(sh, src);
      g.compileShader(sh);
      if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(sh));
      return sh;
    };
    const p = g.createProgram();
    g.attachShader(p, make(g.VERTEX_SHADER, vs));
    g.attachShader(p, make(g.FRAGMENT_SHADER, fs));
    g.bindAttribLocation(p, 0, 'aPos');
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
    const u = {};
    const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = g.getActiveUniform(p, i).name;
      u[name] = g.getUniformLocation(p, name);
    }
    return { p, u };
  }

  // Draws the photo cover-fitted into a square power-of-two canvas, so it can be mipmapped (sharp when small).
  function loadTexture(g, img, tex) {
    const src = img.currentSrc || img.getAttribute('src');
    if (!src || /placeholder/i.test(src)) return;
    const pic = new Image();
    pic.crossOrigin = 'anonymous';
    pic.decoding = 'async';
    pic.onload = () => {
      if (!gl) return;
      const c = document.createElement('canvas');
      c.width = c.height = TEX_SIZE;
      const ctx = c.getContext('2d');
      const s = Math.max(TEX_SIZE / pic.naturalWidth, TEX_SIZE / pic.naturalHeight);
      const dw = pic.naturalWidth * s, dh = pic.naturalHeight * s;
      ctx.drawImage(pic, (TEX_SIZE - dw) / 2, (TEX_SIZE - dh) / 2, dw, dh);
      g.bindTexture(g.TEXTURE_2D, tex.t);
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c);
      g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
      tex.ready = true;
      dirty = true;
    };
    pic.src = src;
  }

  function buildGL() {
    const canvas = document.createElement('canvas');
    canvas.className = 'ec_canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const g = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false });
    if (!g) return null;
    let disc_, post_;
    try {
      disc_ = compile(g, DISC_VERT, DISC_FRAG);
      post_ = compile(g, POST_VERT, POST_FRAG);
    } catch (err) {
      return null;
    }
    band.insertBefore(canvas, band.firstChild);
    const quad = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, quad);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0);
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const sceneTex = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, sceneTex);
    [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]
      .forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v));
    const fbo = g.createFramebuffer();
    const textures = items.map((el) => {
      const t = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, t);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      return { t, ready: false, img: el.querySelector('.ec_img') || el.querySelector('img') };
    });
    canvas.addEventListener('webglcontextlost', handleContextLost);
    const result = { g, canvas, disc: disc_, post: post_, sceneTex, fbo, textures, pw: 0, ph: 0, bg: [1, 1, 1] };
    textures.forEach((tex) => loadTexture(g, tex.img, tex));
    return result;
  }

  function sizeGL() {
    if (!gl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const pw = Math.max(2, Math.round(w * dpr));
    const ph = Math.max(2, Math.round(canvasH * dpr));
    gl.canvas.width = pw;
    gl.canvas.height = ph;
    gl.canvas.style.top = canvasTop + 'px';
    gl.canvas.style.height = canvasH + 'px';
    gl.pw = pw;
    gl.ph = ph;
    gl.dpr = dpr;
    const g = gl.g;
    g.bindTexture(g.TEXTURE_2D, gl.sceneTex);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, pw, ph, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    g.bindFramebuffer(g.FRAMEBUFFER, gl.fbo);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, gl.sceneTex, 0);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    // The band clears to the section's own background, so the streaks fade into the page.
    gl.bg = parseColor(getComputedStyle(container).backgroundColor, [0.976, 0.98, 0.969]);
    dirty = true;
  }

  function render() {
    const g = gl.g;
    const dpr = gl.dpr;
    g.bindFramebuffer(g.FRAMEBUFFER, gl.fbo);
    g.viewport(0, 0, gl.pw, gl.ph);
    g.clearColor(gl.bg[0], gl.bg[1], gl.bg[2], 1);
    g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.useProgram(gl.disc.p);
    g.uniform2f(gl.disc.u.uRes, gl.pw, gl.ph);
    g.activeTexture(g.TEXTURE0);
    g.uniform1i(gl.disc.u.uTex, 0);
    slots.forEach((s) => {
      const tex = gl.textures[s.index];
      if (!tex.ready || Math.abs(s.x) > w / 2 + s.size) return;
      g.bindTexture(g.TEXTURE_2D, tex.t);
      g.uniform3f(gl.disc.u.uRect, (w / 2 + s.x) * dpr, (canvasH / 2) * dpr, s.size * dpr);
      g.uniform1f(gl.disc.u.uPx, s.size * dpr);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    });
    g.disable(g.BLEND);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, gl.pw, gl.ph);
    g.useProgram(gl.post.p);
    const kick = Math.min(1, speed / (step * 6)) * KICK;
    // Wide enough to hold most of a disc, but never so wide it reaches the centre disc (phones).
    const zone = Math.min(Math.max(edge, (disc * MIN_ZONE) / Math.max(1, w)), (w / 2 - disc * 0.6) / Math.max(1, w));
    g.uniform1i(gl.post.u.uScene, 0);
    g.bindTexture(g.TEXTURE_2D, gl.sceneTex);
    g.uniform2f(gl.post.u.uRes, gl.pw, gl.ph);
    g.uniform1f(gl.post.u.uZone, Math.min(0.45, zone * (1 + kick * 0.25)));
    g.uniform1f(gl.post.u.uSplit, split * (1 + kick));
    g.uniform1f(gl.post.u.uSwell, SWELL);
    g.uniform1f(gl.post.u.uBlur, BLUR * dpr);
    g.uniform3f(gl.post.u.uRim, rimColor[0], rimColor[1], rimColor[2]);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }

  function tick(time, deltaMs) {
    const dt = Math.max(1 / 240, (deltaMs || 16) / 1000);
    const v = Math.abs(state.offset - lastOffset) / dt;
    lastOffset = state.offset;
    const before = speed;
    speed += (v - speed) * Math.min(1, dt * 12);
    if (speed < 1) speed = 0;
    if (speed !== before) dirty = true;
    if (!dirty || !inView) return;
    dirty = false;
    layout();
    if (gl) render();
  }

  // --- 7. Event listeners ---
  function handleKey(e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    stepBy(e.key === 'ArrowRight' ? 1 : -1);
  }

  function handlePrev() { stepBy(-1); }
  function handleNext() { stepBy(1); }

  function handleContextLost(e) {
    e.preventDefault();
    container.classList.add('ec_nogl');
    gl = null;
  }

  function handleResize() {
    measure();
    sizeGL();
    rebuildStage();
    dirty = true;
  }

  // --- 8. Initial DOM state ---
  slots = items.map((el, i) => makeSlot(el, i));
  container.classList.add('ec_ready');
  measure();
  gl = buildGL();
  if (!gl) container.classList.add('ec_nogl');
  else slots.forEach((s) => { s.tex = gl.textures[s.index]; });
  // Start with the first item in the middle, so a disc already sits inside each edge band.
  sizeGL();
  syncInfo(false);
  layout();
  if (gl) render();

  band.addEventListener('keydown', handleKey);
  if (prevBtn) prevBtn.addEventListener('click', handlePrev);
  if (nextBtn) nextBtn.addEventListener('click', handleNext);
  ro = new ResizeObserver(handleResize);
  ro.observe(band);
  io = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; if (inView) dirty = true; });
  io.observe(band);
  gsap.ticker.add(tick);

  // --- 9. Public API ---
  function kill() {
    gsap.ticker.remove(tick);
    if (tween) tween.kill();
    stageOut.forEach(dropStageCopy);
    if (stageCur) dropStageCopy(stageCur);
    band.removeEventListener('keydown', handleKey);
    if (prevBtn) prevBtn.removeEventListener('click', handlePrev);
    if (nextBtn) nextBtn.removeEventListener('click', handleNext);
    if (ro) ro.disconnect();
    if (io) io.disconnect();
    slots.forEach((s) => { if (s.el.hasAttribute('data-ec-clone')) s.el.remove(); else s.el.style.transform = ''; });
    if (gl) {
      gl.canvas.removeEventListener('webglcontextlost', handleContextLost);
      const ext = gl.g.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      gl.canvas.remove();
      gl = null;
    }
    container.classList.remove('ec_ready', 'ec_nogl');
  }

  return { next: handleNext, prev: handlePrev, goTo: (i) => goToSlot(i), refresh: handleResize, kill };
}
