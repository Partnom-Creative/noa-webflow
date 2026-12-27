// The living orb: a glass ball of paint, drawn in raw WebGL.
// Ported from Annnimate's Orb Process (annnimate.com/animations/orb-process), split from its ring so the same
// orb can travel across the page. A step is one framing of a seamless painting; moving between steps rolls the
// ball through it, and rolling stirs the paint. Without WebGL the CSS orb in about.css shows instead.
//
//   const orb = createOrb(el, { steps: 11 });
//   orb.roll(2.4);        where the ball should roll to, in steps (it follows with inertia)
//   orb.agitate(0.8);     churn the paint, 0-1; it calms down by itself
//   orb.setPalette([...]) six hex colours, deepest first
import { gsap } from '../../lib/gsap-global.js';

const PALETTE = ['#33452d', '#8fa67a', '#a8bb96', '#c3d1b4', '#dee1da', '#f2f2ef'];
const RIM_COLOR = '#8fa67a';
const LOOK = { warp: 0.8, bulge: 1, rim: 0.3, grain: 0.35, shade: 0.5, soft: 0.3 };
const SEED = 7;
const INERTIA = 0.35;      // seconds
const PAINT_SIZE = 256;
const PAINT_PERIOD = 3;
const PAINT_OCTAVES = 4;
const PAINT_FLOW = 0.3;
const PAINT_LO = 0.2;
const PAINT_HI = 0.56;
const POOL_COUNT = 6;
const POOL_GAP = 0.22;
const POOL_REACH = 0.25;
const CORE_JITTER = 0.1;
const ROLL_STEP = [0.06, -0.32];
const DRIFT = 0.12;
const STIR_GAIN = 0.9;
const STIR_RISE = 0.12;
const STIR_SETTLE = 0.7;
const CHURN = 0.45;        // extra paint flow while agitated
const CALM = 0.45;         // seconds for agitate() to settle
const RIPPLE_SLOTS = 3;
const RIPPLE_REACH = 1.6;
const RIPPLE_LIFE = 1.6;
const RIPPLE_DAMP = 3;
const TURN_STEP = 0.9;     // CSS fallback: radians per step
const AMBIENT_GAP = 0.03;  // about 30fps while nothing moves
const DPR_CAP = 1.5;

// 3D simplex noise: Ashima Arts / Stefan Gustavson, MIT (github.com/stegu/webgl-noise)
const NOISE_GLSL = `
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }
`;

const VERT = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
  precision highp float;
  uniform sampler2D uPaint;
  uniform float uTime, uPx, uStir, uWarp, uBulge, uGrain, uShade, uSoft, uRim;
  uniform vec4 uFrame;               // x zoom, y turn, zw offset
  uniform vec4 uRip[${RIPPLE_SLOTS}]; // xy origin, z age, w strength
  uniform vec3 uRimColor;
  varying vec2 vUv;
  ${NOISE_GLSL}
  const float LIFE = ${RIPPLE_LIFE.toFixed(2)};
  const float REACH = ${RIPPLE_REACH.toFixed(2)};
  const float DAMP = ${RIPPLE_DAMP.toFixed(2)};
  const vec3 SHADE_TINT = vec3(0.8, 0.83, 0.92);
  const vec2 LIGHT = vec2(0.57, 0.82);
  float hash2(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float fbm(vec3 p) {
    float sum = 0.0, amp = 0.5;
    for (int i = 0; i < 3; i++) { sum += amp * snoise(p); p = p * 2.03 + 11.7; amp *= 0.5; }
    return sum;
  }
  vec3 frame(vec4 fr, vec2 uv) {
    vec2 p = (uv - 0.5) / fr.x;
    float c = cos(fr.y), s = sin(fr.y);
    p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    return texture2D(uPaint, p + 0.5 + fr.zw).rgb;
  }
  float travel(float a) { return (1.0 - exp(-DAMP * a)) / (1.0 - exp(-DAMP)) * REACH; }
  // distance over the ball's surface, so a ripple slows toward the rim
  float across(vec2 a, vec2 b) {
    vec3 pa = vec3(a, sqrt(max(1.0 - dot(a, a), 0.0)));
    vec3 pb = vec3(b, sqrt(max(1.0 - dot(b, b), 0.0)));
    float arc = acos(clamp(dot(pa, pb), -1.0, 1.0)) / 1.5707963;
    return mix(length(a - b), arc, clamp(uBulge, 0.0, 1.0));
  }
  vec3 overlay(vec3 a, vec3 b) { return mix(2.0 * a * b, 1.0 - 2.0 * (1.0 - a) * (1.0 - b), step(0.5, a)); }
  void main() {
    vec2 rim = (vUv - 0.5) * 2.0;
    float dist = length(rim);
    float depth = pow(sqrt(1.0 - clamp(dist * dist, 0.0, 1.0)), 1.1);
    depth = max(mix(1.0, depth, uBulge), 0.05);
    vec2 uv = rim / ((depth + 1.0) * 1.5) * 0.5 + 0.5;
    float glow = 0.0, slope = 0.0;
    for (int i = 0; i < ${RIPPLE_SLOTS}; i++) {
      vec4 rp = uRip[i];
      if (rp.w <= 0.0) continue;
      vec2 d = rim - rp.xy;
      float rd = max(across(rim, rp.xy), 0.001);
      float a = clamp(rp.z / LIFE, 0.0, 1.0);
      float radius = travel(a);
      float width = 0.12 * (1.0 + radius * 0.6);
      float fade = rp.w * 2.4 * exp(-2.0 * a) / sqrt(1.0 + radius) * (1.0 - smoothstep(0.85, 1.0, a)) * smoothstep(0.0, 0.15, rd);
      float band = (rd - radius) / width;
      float wave = band * exp(-band * band);
      uv += d / max(length(d), 0.001) * wave * 0.03 * fade;
      glow += max(wave, 0.0) * fade;
      slope += wave * fade;
    }
    float t = uTime;
    float twist = uStir * 0.7 * (1.0 - dist * dist);
    vec2 tc = uv - 0.5;
    uv = vec2(cos(twist) * tc.x - sin(twist) * tc.y, sin(twist) * tc.x + cos(twist) * tc.y) + 0.5;
    float stir = 1.0 + uStir * 1.2;
    vec2 w = uv * 1.1;
    vec2 q = vec2(fbm(vec3(w, t * 0.4)), fbm(vec3(w + vec2(5.2, 1.3), t * 0.4)));
    vec2 r = vec2(fbm(vec3(w + 1.6 * q + vec2(1.7, 9.2), t)), fbm(vec3(w + 1.6 * q + vec2(8.3, 2.8), t * 0.9)));
    float f = fbm(vec3(w + 1.6 * r, t * 0.5));
    uv += (rim * f * 0.12 + r * 0.07) * uWarp * stir;
    uv += vec2(snoise(vec3(vUv * 0.7, t * 0.6)), snoise(vec3(vUv * 0.7 + 54.0, t * 0.6))) * 0.05 * uWarp * stir;
    vec3 col = clamp(frame(uFrame, uv) * 1.06, 0.0, 1.0);
    col = mix(col, vec3(1.0), clamp(glow * 0.05, 0.0, 1.0));
    col *= 1.0 - clamp(slope, -1.0, 1.0) * 0.06;
    float shade = smoothstep(0.35, 1.05, dist) * (0.5 - 0.5 * dot(rim, LIGHT));
    col = mix(col, col * SHADE_TINT, shade * uShade);
    float rimMix = smoothstep(0.35, 1.0, dist);
    col = mix(col, uRimColor, rimMix * rimMix * uRim);
    float g = hash2(floor(gl_FragCoord.xy));
    col = mix(col, overlay(col, vec3(0.5 + (g - 0.5) * 0.28)), uGrain);
    float soft = max(uPx * 2.0, uSoft * 0.18);
    float alpha = 1.0 - smoothstep(1.0 - soft, 1.0 + uPx, dist);
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

// --- The painting ---
function hexToRgb(hex) {
  const v = parseInt(hex.replace('#', ''), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

// Value noise on a wrapping lattice, so the painting tiles without a seam.
function lattice(rand, period) {
  const cells = Float32Array.from({ length: period * period }, rand);
  const wrap = (v) => ((v % period) + period) % period;
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const x0 = wrap(xi), y0 = wrap(yi), x1 = (x0 + 1) % period, y1 = (y0 + 1) % period;
    const a = cells[y0 * period + x0], b = cells[y0 * period + x1];
    const c = cells[y1 * period + x0], d = cells[y1 * period + x1];
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

function field(rand) {
  const octaves = [];
  for (let o = 0; o < PAINT_OCTAVES; o++) octaves.push(lattice(rand, PAINT_PERIOD << o));
  return (u, v) => {
    let sum = 0, amp = 0.5, norm = 0;
    for (let o = 0; o < PAINT_OCTAVES; o++) {
      const p = PAINT_PERIOD << o;
      sum += amp * octaves[o](u * p, v * p);
      norm += amp;
      amp *= 0.5;
    }
    return sum / norm;
  };
}

const wrapDelta = (x) => x - Math.round(x);

// Returns the painting and its darkest spots; each step frames one, so every step has a deep core.
function paint(palette) {
  const size = PAINT_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const img = g.createImageData(size, size);
  const rand = seeded(SEED);
  const tone = field(rand), flowX = field(rand), flowY = field(rand);
  const ramp = palette.map(hexToRgb);
  const last = ramp.length - 1;
  const values = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size, i = y * size + x;
      const raw = tone(u + PAINT_FLOW * (flowX(u, v) - 0.5), v + PAINT_FLOW * (flowY(u, v) - 0.5));
      const c = Math.min(Math.max((raw - PAINT_LO) / (PAINT_HI - PAINT_LO), 0), 1);
      const t = c * c * (3 - 2 * c);
      const k = Math.min(Math.floor(t * last), last - 1);
      const f = t * last - k;
      values[i] = t;
      for (let ch = 0; ch < 3; ch++) img.data[i * 4 + ch] = ramp[k][ch] + (ramp[k + 1][ch] - ramp[k][ch]) * f;
      img.data[i * 4 + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const spots = [];
  for (let gy = 0; gy < 24; gy++) {
    for (let gx = 0; gx < 24; gx++) {
      const u = (gx + 0.5) / 24, v = (gy + 0.5) / 24;
      spots.push([values[Math.floor(v * size) * size + Math.floor(u * size)], u, v]);
    }
  }
  spots.sort((a, b) => a[0] - b[0]);
  const pools = [];
  spots.forEach(([, u, v]) => {
    if (pools.length >= POOL_COUNT) return;
    if (pools.every((q) => Math.hypot(wrapDelta(u - q[0]), wrapDelta(v - q[1])) >= POOL_GAP)) pools.push([u, v]);
  });
  return { canvas, pools };
}

// One framing per step: [zoom, turn, offset x, offset y], each a roll further across the painting.
function framings(pools, n) {
  const rand = seeded(SEED + 101);
  const out = [];
  const used = [0];
  let at = pools[0].slice();
  for (let k = 0; k < n; k++) {
    if (k > 0) {
      const want = [at[0] + ROLL_STEP[0], at[1] + ROLL_STEP[1]];
      let best = -1, bestGap = POOL_REACH;
      pools.forEach((p, i) => {
        if (used.includes(i)) return;
        const gap = Math.hypot(wrapDelta(p[0] - want[0]), wrapDelta(p[1] - want[1]));
        if (gap < bestGap) { bestGap = gap; best = i; }
      });
      at = best === -1 ? want : [want[0] + wrapDelta(pools[best][0] - want[0]), want[1] + wrapDelta(pools[best][1] - want[1])];
      if (best !== -1) used.push(best);
      if (used.length >= pools.length) used.length = 0;
    }
    out.push([
      0.7 + 0.2 * rand(),
      (rand() - 0.5) * 0.6,
      at[0] - 0.5 + (rand() - 0.5) * 2 * CORE_JITTER,
      at[1] - 0.5 + (rand() - 0.5) * 2 * CORE_JITTER,
    ]);
  }
  return out;
}

function compile(ctx, type, source) {
  const sh = ctx.createShader(type);
  ctx.shaderSource(sh, source);
  ctx.compileShader(sh);
  if (ctx.getShaderParameter(sh, ctx.COMPILE_STATUS)) return sh;
  console.warn('[noa] orb shader: ' + ctx.getShaderInfoLog(sh));
  return null;
}

export function createOrb(el, { steps = 2, reduced = false } = {}) {
  const canvas = el.querySelector('canvas');
  const n = Math.max(steps, 2);
  const ripples = Array.from({ length: RIPPLE_SLOTS }, () => ({ x: 0, y: 0, age: 0, w: 0 }));
  const rippleData = new Float32Array(RIPPLE_SLOTS * 4);
  const frameNow = new Float32Array(4);
  let gl = null;
  let frames = null;
  let target = 0, pos = 0, stir = 0, time = 0, push = 0;
  let nextRipple = 0, looping = false, onScreen = false, dirty = true, lastFrame = 0;

  function setPalette(palette) {
    el.style.setProperty('--orb-c1', palette[1]);
    el.style.setProperty('--orb-c2', palette[0]);
    el.style.setProperty('--orb-c3', palette[palette.length - 1]);
    if (!gl) return;
    const art = paint(palette);
    frames = framings(art.pools, n);
    gl.ctx.texImage2D(gl.ctx.TEXTURE_2D, 0, gl.ctx.RGBA, gl.ctx.RGBA, gl.ctx.UNSIGNED_BYTE, art.canvas);
    draw();
  }

  function createGL() {
    const ctx = canvas && canvas.getContext('webgl', {
      alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true,
    });
    if (!ctx) return null;
    const vs = compile(ctx, ctx.VERTEX_SHADER, VERT);
    const fs = compile(ctx, ctx.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const prog = ctx.createProgram();
    ctx.attachShader(prog, vs);
    ctx.attachShader(prog, fs);
    ctx.linkProgram(prog);
    if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) return null;
    ctx.useProgram(prog);
    ctx.bindBuffer(ctx.ARRAY_BUFFER, ctx.createBuffer());
    ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), ctx.STATIC_DRAW);
    const aPos = ctx.getAttribLocation(prog, 'aPos');
    ctx.enableVertexAttribArray(aPos);
    ctx.vertexAttribPointer(aPos, 2, ctx.FLOAT, false, 0, 0);
    ctx.bindTexture(ctx.TEXTURE_2D, ctx.createTexture());
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, ctx.LINEAR);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, ctx.LINEAR);
    const u = (name) => ctx.getUniformLocation(prog, name);
    ctx.uniform1f(u('uPx'), 0.01);
    ctx.uniform1f(u('uWarp'), LOOK.warp);
    ctx.uniform1f(u('uBulge'), LOOK.bulge);
    ctx.uniform1f(u('uRim'), LOOK.rim);
    ctx.uniform1f(u('uGrain'), LOOK.grain);
    ctx.uniform1f(u('uShade'), LOOK.shade);
    ctx.uniform1f(u('uSoft'), LOOK.soft);
    ctx.uniform3fv(u('uRimColor'), hexToRgb(RIM_COLOR).map((v) => v / 255));
    return { ctx, uTime: u('uTime'), uFrame: u('uFrame'), uStir: u('uStir'), uPx: u('uPx'), uRip: u('uRip') };
  }

  function draw() {
    if (!gl || !frames) return;
    dirty = false;
    const p = Math.min(Math.max(pos, 0), n - 1);
    const i = Math.min(Math.floor(p), n - 2);
    for (let k = 0; k < 4; k++) frameNow[k] = frames[i][k] + (frames[i + 1][k] - frames[i][k]) * (p - i);
    ripples.forEach((r, k) => rippleData.set([r.x, r.y, r.age, r.w], k * 4));
    gl.ctx.uniform1f(gl.uTime, time);
    gl.ctx.uniform4fv(gl.uFrame, frameNow);
    gl.ctx.uniform1f(gl.uStir, stir);
    gl.ctx.uniform4fv(gl.uRip, rippleData);
    gl.ctx.clearColor(0, 0, 0, 0);
    gl.ctx.clear(gl.ctx.COLOR_BUFFER_BIT);
    gl.ctx.drawArrays(gl.ctx.TRIANGLE_STRIP, 0, 4);
  }

  function tick(now) {
    const dt = Math.min(gsap.ticker.deltaRatio(60) / 60, 0.1);
    time += dt * (DRIFT + push * CHURN);
    ripples.forEach((r) => {
      if (!r.w) return;
      r.age += dt;
      if (r.age > RIPPLE_LIFE) r.w = 0;
      dirty = true;
    });
    const before = pos;
    pos += (target - pos) * (1 - Math.exp(-dt / INERTIA));
    const want = Math.max(push, Math.min(Math.abs(pos - before) / Math.max(dt, 0.001) * STIR_GAIN, 1));
    push *= Math.exp(-dt / CALM);
    stir += (want - stir) * (1 - Math.exp(-dt / (want > stir ? STIR_RISE : STIR_SETTLE)));
    if (Math.abs(target - pos) > 0.0005 || stir > 0.002) dirty = true;
    if (!dirty && now - lastFrame < AMBIENT_GAP) return;
    lastFrame = now;
    draw();
  }

  function syncLoop() {
    const want = !!gl && !reduced && onScreen && !document.hidden;
    if (want === looping) return;
    looping = want;
    if (want) gsap.ticker.add(tick);
    else gsap.ticker.remove(tick);
  }

  function roll(to) {
    target = to;
    if (!gl) { el.style.setProperty('--orb-turn', (to * TURN_STEP) + 'rad'); return; }
    if (!looping) { pos = reduced ? Math.round(to) : to; stir = 0; draw(); }
  }

  function agitate(amount) {
    if (looping) push = Math.max(push, Math.min(amount, 1));
  }

  function resize() {
    if (!gl || !canvas.clientWidth) return;
    const side = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, DPR_CAP));
    if (canvas.width !== side) {
      canvas.width = canvas.height = side;
      gl.ctx.viewport(0, 0, side, side);
      gl.ctx.uniform1f(gl.uPx, 2 / side);
    }
    draw();
  }

  // A click sends a ripple through the paint.
  el.addEventListener('click', (e) => {
    const b = el.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width - 0.5) * 2;
    const y = -((e.clientY - b.top) / b.height - 0.5) * 2;
    if (!looping || x * x + y * y > 1) return;
    Object.assign(ripples[nextRipple], { x, y, age: 0, w: 1 });
    nextRipple = (nextRipple + 1) % RIPPLE_SLOTS;
  });
  if (canvas) {
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      gl = null;
      syncLoop();
      el.classList.remove('is-gl');
      roll(target);
    });
  }
  document.addEventListener('visibilitychange', syncLoop);
  new IntersectionObserver((entries) => { onScreen = entries[entries.length - 1].isIntersecting; syncLoop(); }, { rootMargin: '200px 0px' }).observe(el);

  gl = createGL();
  el.classList.toggle('is-gl', !!gl);
  setPalette(PALETTE);
  resize();
  return { roll, agitate, resize, setPalette };
}
