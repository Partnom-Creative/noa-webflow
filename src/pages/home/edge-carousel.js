// Edge Carousel: vanilla WebGL port of the Annnimate "Edge Carousel", driven by a Webflow CMS Collection List.
// A row of round photos that never gets cut off at the screen edge: near each side the picture is bent so every
// disc smears into the border as a streak with a blue rim, and grows back out of a streak on the other side.
// The row drifts on its own at a steady speed; page scroll doesn't move it. There is no click or arrow control: hovering a disc
// (or tabbing to its button) eases the row to a stop and shows that item's description and button (the name always shows); leaving
// it hides them and the row drifts on. Reduced motion: the row stays still.
// Touch: tapping a disc does the same, and slides the row just far enough for that item's text to fit on screen; tapping
// it again, tapping anywhere else or scrolling the row out of view hides the text.
//
// Markup lives in the Designer (Portfolio Highlights section, under the Column Gallery):
//   [data-anm-edge-carousel]            root. Config attributes (all optional):
//       data-anm-edge="16"                width of the smear band at each side, % of the row width (6-30)
//       data-anm-split="1"                strength of the blue rim at the outer end of each streak (0-2)
//       data-anm-bump="0"                 how much larger the centre disc grows (0-0.6)
//       data-anm-autoplay="60"            drift speed in px per second (0 = still; negative drifts the other way)
//       data-anm-rim="#2957ff"            colour of the rim
//       data-anm-trail-reach="120"        px from a disc's edge where the cursor starts to pull it (0-400)
//       data-anm-trail-move="40"          how far the cursor pulls a disc, px (0-150; 0 = no trail)
//       data-anm-trail-layers="14"        copies in the motion trail (2-24)
//     [data-anm-ec-band]                  the row; the canvas is added here
//       Collection List (Portfolio, Highlighted = on, sorted by Order)
//         [data-anm-ec-item] (each item)  .ec_name (Name), .ec_img (Cover Image), .ec_info (.ec_desc + .ec_btn)
// Each item stays a real DOM element (links, alt text, focus); the script only lays them out along the row and
// draws the photos with WebGL underneath. Without WebGL the DOM photos show as plain circles.
// Motion trail (after Codrops Sketch 008 "Image Motion Trail (Circle)", MIT): when the mouse comes near a disc, the
// disc leans towards it as a stack of copies that follow at different speeds, so it leaves a trail and settles back
// when the mouse moves away. Drawn in WebGL, so the trail smears at the edges too. Mouse only; off under reduced motion.
import { gsap, SplitText } from '../../lib/gsap-global.js';

gsap.registerPlugin(SplitText);

const TEXT_EASE = 'power3.out';
const DESC_LINES = 3;
const TAP_SLOP = 10;    // px a finger may move and still count as a tap
const TAP_MARGIN = 16;  // px kept free either side of a tapped item's text
const GLIDE_EASE = 7;   // how quickly the row slides a tapped item into place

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
uniform float uAlpha;
varying vec2 vUv;
void main() {
  vec2 c = vUv - 0.5;
  float a = smoothstep(0.5, 0.5 - 1.5 / uPx, length(c)) * uAlpha;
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
const DRIFT_EASE = 2.4;     // how fast the drift eases to a stop on hover and back up after (per second)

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
  const items = band ? Array.from(band.querySelectorAll('[data-anm-ec-item]')) : [];
  if (!band || items.length < 2) return null;
  const list = items[0].parentElement;

  // --- 2. Config ---
  const ds = container.dataset;
  const edge = clamp(toNumber(ds.anmEdge, 16), 6, 30) / 100;
  const split = clamp(toNumber(ds.anmSplit, 1), 0, 2);
  const bump = clamp(toNumber(ds.anmBump, 0), 0, 0.6);
  const autoplay = clamp(toNumber(ds.anmAutoplay, 60), -240, 240);
  const rimColor = parseColor(ds.anmRim, [0.16, 0.34, 1.0]);
  const trail = {};
  readTrail({ reach: toNumber(ds.anmTrailReach, 120), move: toNumber(ds.anmTrailMove, 40), layers: toNumber(ds.anmTrailLayers, 14) });
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // --- 3. State ---
  const count = items.length;          // real items; clones repeat them when the row is wider than the ring
  let slots = [];                      // { el, img, index, info } for every item on the row, clones included
  let w = 0, disc = 0, step = 0, ring = 0, discY = 0, canvasTop = 0, canvasH = 0;
  let offset = 0;                      // px the row has slid; disc k sits at k*step - offset
  let drift = 0;                       // current drift speed (px/s), eases towards autoplay or 0
  let hovered = null;                  // slot under the pointer (or holding focus): the row waits for it
  let glide = null;                    // offset the row slides to after a tap, so the tapped item's text fits
  let press = null;                    // the finger that went down: { id, x, y }
  let lastOffset = 0, speed = 0;
  let dirty = true;
  let gl = null;
  let ro = null;
  let io = null;
  let inView = true;
  const pointer = { x: 0, y: 0, on: false }; // mouse position (viewport px) while it is over the page

  // --- 4. Helpers ---
  function readTrail(o) {
    if (o.reach !== undefined) trail.reach = clamp(+o.reach || 0, 0, 400);
    if (o.move !== undefined) trail.move = clamp(+o.move || 0, 0, 150);
    if (o.layers !== undefined) trail.layers = Math.round(clamp(+o.layers || 2, 2, 24));
  }

  function wrap(v) {
    return ((v + ring / 2) % ring + ring) % ring - ring / 2;
  }

  function measure() {
    // Keep the row where it was, in the new step size.
    const at = step ? offset / step : 0;
    w = band.clientWidth;
    disc = clamp(w / PER_VIEW / SPACING, MIN_DISC, MAX_DISC);
    // On phones the neighbours move in so they peek into the edge bands and smear there.
    step = Math.min(disc * SPACING, w * 0.5 + disc * 0.15);
    container.style.setProperty('--ec-disc', disc + 'px');
    ensureClones();
    ring = slots.length * step;
    // Items are positioned absolutely, so the list keeps the height of the tallest one (its text is only hidden).
    list.style.height = '';
    list.style.height = Math.max(...slots.map((s) => s.el.offsetHeight)) + 'px';
    // Where the disc row sits inside the band, from the first photo's box.
    const img = slots[0].img;
    const bandBox = band.getBoundingClientRect();
    const imgBox = img.getBoundingClientRect();
    discY = imgBox.top - bandBox.top + imgBox.height / 2;
    // Room above and below for the bump and for the trail leaning out of the row.
    canvasH = Math.round(disc * (1 + bump) + 2 * Math.max(disc * CANVAS_PAD, trail.move + 8));
    canvasTop = Math.round(discY - canvasH / 2);
    offset = lastOffset = at * step;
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
  }

  function makeSlot(el, index) {
    const img = el.querySelector('.ec_img') || el.querySelector('img');
    const slot = { el, img, index, info: null, trail: null, moving: false };
    slot.onEnter = (e) => { if (e.pointerType === 'mouse') setHover(slot); };
    slot.onLeave = (e) => { if (e.pointerType === 'mouse' && hovered === slot) setHover(null); };
    slot.onFocusIn = () => setHover(slot);
    slot.onFocusOut = (e) => { if (hovered === slot && !el.contains(e.relatedTarget)) setHover(null); };
    el.addEventListener('pointerenter', slot.onEnter);
    el.addEventListener('pointerleave', slot.onLeave);
    el.addEventListener('focusin', slot.onFocusIn);
    el.addEventListener('focusout', slot.onFocusOut);
    return slot;
  }

  // --- 5. Hover: stop the row and show that item's text ---
  function setHover(slot) {
    if (hovered === slot) return;
    if (hovered) hideInfo(hovered);
    hovered = slot;
    glide = null;
    if (slot) showInfo(slot);
  }

  // Touch has no hover: a tap on a disc shows its text, and slides the row if the text would run off the screen.
  function tapSlot(slot) {
    setHover(slot);
    const info = slot.el.querySelector('.ec_info');
    const room = Math.max(0, (w - (info ? info.offsetWidth : disc)) / 2 - TAP_MARGIN);
    const x = wrap(slots.indexOf(slot) * step - offset);
    glide = offset + x - clamp(x, -room, room);
    drift = 0;
  }

  // The name always shows. On hover the description lines rise out of masks one by one, then the button fades up.
  function showInfo(slot) {
    if (slot.info) {
      slot.info.tl.timeScale(1).play();
      return;
    }
    const el = slot.el;
    el.classList.add('is-shown');
    const desc = el.querySelector('.ec_desc');
    const btn = el.querySelector('.ec_btn');
    const splits = [];
    let descLines = [];
    if (desc) {
      const sp = SplitText.create(desc, { type: 'lines', mask: 'lines' });
      splits.push(sp);
      descLines = sp.lines;
      // Keep the 3-line limit by hand (the CSS clamp can't wrap split lines): drop the rest, end on an ellipsis.
      if (descLines.length > DESC_LINES) {
        const boxes = sp.masks && sp.masks.length ? sp.masks : descLines;
        boxes.slice(DESC_LINES).forEach((m) => m.remove());
        const last = descLines[DESC_LINES - 1];
        last.textContent = last.textContent.replace(/[\s,;:.]*\S*\s*$/, '') + '…';
        descLines = descLines.slice(0, DESC_LINES);
      }
    }
    const info = { splits };
    const fast = reduce.matches;
    info.tl = gsap.timeline({
      onReverseComplete: () => {
        info.splits.forEach((sp) => sp.revert());
        el.classList.remove('is-shown');
        if (slot.info === info) slot.info = null;
      },
    });
    if (fast) {
      info.tl.fromTo([descLines, btn].flat().filter(Boolean), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, ease: 'none' });
    } else {
      info.tl
        .fromTo(descLines, { yPercent: 100 }, { yPercent: 0, duration: 0.6, ease: TEXT_EASE, stagger: 0.08 }, 0);
      if (btn) {
        info.tl.fromTo(btn, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: TEXT_EASE },
          0.25 + 0.08 * Math.max(descLines.length - 1, 0));
      }
    }
    slot.info = info;
  }

  function hideInfo(slot) {
    if (slot.info) slot.info.tl.timeScale(2).reverse();
  }

  function dropInfo(slot) {
    if (!slot.info) return;
    slot.info.tl.kill();
    slot.info.splits.forEach((sp) => sp.revert());
    slot.el.classList.remove('is-shown');
    slot.info = null;
  }

  // --- 6. Layout + rendering ---
  function layout() {
    slots.forEach((s, i) => {
      const x = wrap(i * step - offset);
      const scale = 1 + bump * Math.exp(-Math.pow(x / (w * BUMP_SPREAD), 2));
      s.x = x;
      s.size = disc * scale;
      s.el.style.transform = 'translate3d(' + (w / 2 + x - disc / 2) + 'px,0,0)';
      if (bump) s.img.style.transform = 'scale(' + scale + ')';
      const out = Math.abs(x) > w / 2 + disc;
      s.el.style.visibility = out ? 'hidden' : '';
      // A hovered disc that drifted off the row lets go, so the row never waits on something out of sight.
      if (out && hovered === s) setHover(null);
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
      if (!tex.ready || Math.abs(s.x) > w / 2 + s.size + trail.move) return;
      g.bindTexture(g.TEXTURE_2D, tex.t);
      g.uniform1f(gl.disc.u.uPx, s.size * dpr);
      const cx = w / 2 + s.x, cy = canvasH / 2;
      if (s.moving) {
        // Slowest copy at the back and faintest, the fastest one on top at full strength (as in the sketch).
        const n = s.trail.length;
        s.trail.forEach((l, i) => {
          g.uniform1f(gl.disc.u.uAlpha, i === n - 1 ? 1 : (i + 1) / n);
          g.uniform3f(gl.disc.u.uRect, (cx + l.x) * dpr, (cy + l.y) * dpr, s.size * dpr);
          g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
        });
      } else {
        g.uniform1f(gl.disc.u.uAlpha, 1);
        g.uniform3f(gl.disc.u.uRect, cx * dpr, cy * dpr, s.size * dpr);
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      }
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

  // Each disc's copies ease towards a point pulled out towards the mouse. The pull is full while the mouse is over
  // the disc, fades out over `reach` px past its edge and is zero further away, so the copies settle back.
  function updateTrails(dt) {
    const n = trail.layers;
    let live = !!gl && trail.move > 0 && !reduce.matches && pointer.on;
    let px = 0, py = 0;
    if (live) {
      const r = gl.canvas.getBoundingClientRect();
      px = pointer.x - r.left - w / 2;
      py = pointer.y - r.top - canvasH / 2;
      if (Math.abs(py) > canvasH / 2 + trail.reach + disc) live = false;
    }
    let any = false;
    slots.forEach((s) => {
      if (!s.trail || s.trail.length !== n) s.trail = Array.from({ length: n }, () => ({ x: 0, y: 0 }));
      let tx = 0, ty = 0;
      if (live && Math.abs(s.x) <= w / 2 + s.size) {
        const dx = px - s.x, dy = py;
        const rad = s.size / 2;
        const t = clamp(1 - (Math.hypot(dx, dy) - rad) / Math.max(1, trail.reach), 0, 1);
        const k = (trail.move / (rad + trail.reach)) * t * t * (3 - 2 * t);
        tx = dx * k;
        ty = dy * k;
      }
      let moving = false;
      s.trail.forEach((l, i) => {
        // Same spread of speeds as the sketch (0.05 for the back copy up to ~0.39 for the top one, per 60fps frame).
        const amt = 1 - Math.pow(1 - (0.05 + 0.34 * i / (n - 1)), dt * 60);
        l.x += (tx - l.x) * amt;
        l.y += (ty - l.y) * amt;
        if (Math.abs(l.x) > 0.1 || Math.abs(l.y) > 0.1) moving = true;
        else if (!tx && !ty) { l.x = 0; l.y = 0; }
      });
      if (moving || s.moving) any = true;
      s.moving = moving;
    });
    return any;
  }

  function tick(time, deltaMs) {
    const dt = Math.min(0.05, Math.max(1 / 240, (deltaMs || 16) / 1000));
    // The drift eases to a stop on hover, off screen and under reduced motion, and back up after.
    const want = autoplay && !reduce.matches && !hovered && inView ? autoplay : 0;
    drift += (want - drift) * (1 - Math.exp(-dt * DRIFT_EASE));
    if (glide !== null) {
      offset += (glide - offset) * (reduce.matches ? 1 : 1 - Math.exp(-dt * GLIDE_EASE));
      if (Math.abs(glide - offset) < 0.2) { offset = glide; glide = null; }
      drift = 0;
      dirty = true;
    } else if (Math.abs(drift) > 0.05) {
      offset += drift * dt;
      dirty = true;
    } else if (!want) {
      drift = 0;
    }
    const v = Math.abs(offset - lastOffset) / dt;
    lastOffset = offset;
    const before = speed;
    speed += (v - speed) * Math.min(1, dt * 12);
    if (speed < 1) speed = 0;
    if (speed !== before) dirty = true;
    if (inView && updateTrails(dt)) dirty = true;
    if (!dirty || !inView) return;
    dirty = false;
    layout();
    if (gl) render();
  }

  // --- 7. Event listeners ---
  function handleContextLost(e) {
    e.preventDefault();
    container.classList.add('ec_nogl');
    gl = null;
  }

  function handlePointerMove(e) {
    if (e.pointerType !== 'mouse') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.on = true;
  }

  function handlePointerOut(e) {
    if (!e.relatedTarget) pointer.on = false;
  }

  function handlePointerDown(e) {
    if (e.pointerType !== 'mouse') press = e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
  }

  // A finger that scrolls ends in pointercancel instead, so only real taps get here.
  function handlePointerUp(e) {
    if (!press || e.pointerId !== press.id) return;
    const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);
    press = null;
    if (moved > TAP_SLOP) return;
    const slot = slots.find((s) => s.el.contains(e.target)) || null;
    if (slot && e.target.closest('.ec_info')) return; // the text and button: let the link work
    if (slot && slot !== hovered) tapSlot(slot);
    else setHover(null);
  }

  function handlePointerCancel() {
    press = null;
  }

  // Lets you try other trail settings live, e.g. edgeCarousels[0].setTrail({ reach: 80 }).
  function setTrail(o) {
    readTrail(o || {});
    measure();
    sizeGL();
    dirty = true;
    return { ...trail };
  }

  function handleResize() {
    setHover(null);
    slots.forEach(dropInfo);
    measure();
    sizeGL();
    dirty = true;
  }

  // --- 8. Initial DOM state ---
  slots = items.map((el, i) => makeSlot(el, i));
  container.classList.add('ec_ready');
  // The row moves on its own now, so the old "use the arrow keys" label no longer fits.
  band.setAttribute('aria-label', 'Portfolio highlights');
  measure();
  gl = buildGL();
  if (!gl) container.classList.add('ec_nogl');
  // Start with the first item in the middle, so a disc already sits inside each edge band.
  sizeGL();
  layout();
  if (gl) render();

  ro = new ResizeObserver(handleResize);
  ro.observe(band);
  io = new IntersectionObserver(([entry]) => { 
    inView = entry.isIntersecting;
    if (inView) dirty = true;
    else setHover(null); // a tapped item would otherwise still hold the row when you scroll back
  });
  io.observe(band);
  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  document.addEventListener('pointerout', handlePointerOut);
  document.addEventListener('pointerdown', handlePointerDown, { passive: true });
  document.addEventListener('pointerup', handlePointerUp);
  document.addEventListener('pointercancel', handlePointerCancel);
  gsap.ticker.add(tick);

  // --- 9. Public API ---
  function kill() {
    gsap.ticker.remove(tick);
    window.removeEventListener('pointermove', handlePointerMove);
    document.removeEventListener('pointerout', handlePointerOut);
    document.removeEventListener('pointerdown', handlePointerDown);
    document.removeEventListener('pointerup', handlePointerUp);
    document.removeEventListener('pointercancel', handlePointerCancel);
    if (ro) ro.disconnect();
    if (io) io.disconnect();
    slots.forEach((s) => {
      dropInfo(s);
      s.el.removeEventListener('pointerenter', s.onEnter);
      s.el.removeEventListener('pointerleave', s.onLeave);
      s.el.removeEventListener('focusin', s.onFocusIn);
      s.el.removeEventListener('focusout', s.onFocusOut);
      if (s.el.hasAttribute('data-ec-clone')) s.el.remove();
      else s.el.style.transform = '';
    });
    if (gl) {
      gl.canvas.removeEventListener('webglcontextlost', handleContextLost);
      const ext = gl.g.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      gl.canvas.remove();
      gl = null;
    }
    container.classList.remove('ec_ready', 'ec_nogl');
  }

  return { refresh: handleResize, kill, setTrail, getTrail: () => ({ ...trail }) };
}
