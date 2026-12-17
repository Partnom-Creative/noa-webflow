// Home page only. Hover on a team card: a white-beige negative of the photo (darks go near white,
// lights go soft beige) is built out of the bottom-right corner, streaked towards that corner where it
// has just arrived and sharpening as it settles, after the user's example clip; the colour photo
// smears and dissolves out under it. Then the person's name and role come in
// on it. Moving off plays it back. Because the info lives on the card, the name/role row under the
// photos is hidden on devices that can hover (touch screens keep it).
// Markup (Designer): .tm_item > img.tm_img + .tm_meta (.tm_name, .tm_role), inside [data-anm-team].
// The overlay (.tm_fx: a WebGL canvas + .tm_fx_info) is built here. Without WebGL, or with reduced
// motion, the beige card and info simply fade in.
import { gsap } from '../../lib/gsap-global.js';

var TONE_A = [0xd8 / 255, 0xce / 255, 0xbc / 255]; // what light areas (the backdrop) turn into
var TONE_B = [0xfb / 255, 0xf8 / 255, 0xf2 / 255]; // what dark areas (hair, clothes) turn into

var VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
var FRAG = [
  'precision mediump float;',
  'varying vec2 v;uniform sampler2D t;uniform float k,asp;uniform vec2 sc,of;uniform vec3 ta,tb;',
  'float h(float x){return fract(sin(x*127.1)*43758.5453);}',
  'float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}',
  'vec3 px(vec2 u){return texture2D(t,clamp(u,.001,.999)*sc+of).rgb;}',
  // negative in white-beige: darks go near white, lights go soft beige
  'vec3 neg(vec3 c){float i=smoothstep(.08,.92,1.-dot(c,vec3(.299,.587,.114)));return mix(ta,tb,i);}',
  'void main(){',
  '  vec2 o=vec2(1.,0.);vec2 q=(v-o)*vec2(asp,1.);',
  '  float d=length(q)/length(vec2(asp,1.));', // 0 at the bottom-right corner, 1 at the far corner
  '  float a=atan(q.y,-q.x);',
  '  d+=(n(a*7.)-.5)*.14+(n(a*31.)-.5)*.06;', // ragged, streaky front
  '  float f=k*1.62-.1;',
  '  float l=clamp((f-d)/.4,0.,1.);l=l*l*(3.-2.*l);', // how far the negative has been built here
  '  vec2 dir=normalize(o-v+vec2(1e-4,-1e-4));', // towards the corner
  // The negative is built out of the corner: heavily smeared towards it where it has just arrived,
  // sharpening as it settles. The photo smears the other way and dissolves under it.
  '  float bn=(1.-l)*.5+(1.-k)*.1;float bp=l*.3;',
  '  vec3 cn=vec3(0.),cp=vec3(0.);float w=0.;',
  '  for(int i=0;i<24;i++){float g=float(i)/23.;float ww=1.-g*.75;cn+=px(v+dir*g*bn)*ww;cp+=px(v-dir*g*bp)*ww;w+=ww;}',
  '  cn/=w;cp/=w;',
  '  gl_FragColor=vec4(mix(cp,neg(cn),l),1.);',
  '}',
].join('\n');

var reduced = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

function makeGL(canvas) {
  var g = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false });
  if (!g) return null;
  function sh(type, src) {
    var s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s);
    return g.getShaderParameter(s, g.COMPILE_STATUS) ? s : null;
  }
  var vs = sh(g.VERTEX_SHADER, VERT), fs = sh(g.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  var pr = g.createProgram(); g.attachShader(pr, vs); g.attachShader(pr, fs); g.linkProgram(pr);
  if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
  g.useProgram(pr);
  var buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
  var loc = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
  var tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tex);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
  var u = {};
  ['k', 'sc', 'of', 'asp', 'ta', 'tb'].forEach(function (name) { u[name] = g.getUniformLocation(pr, name); });
  g.uniform3f(u.ta, TONE_A[0], TONE_A[1], TONE_A[2]);
  g.uniform3f(u.tb, TONE_B[0], TONE_B[1], TONE_B[2]);
  return { g: g, u: u };
}

function initCard(item, band) {
  var img = item.querySelector('.tm_img');
  if (!img) return;
  var name = item.querySelector('.tm_name');
  var role = item.querySelector('.tm_role');

  var fx = document.createElement('div');
  fx.className = 'tm_fx';
  fx.setAttribute('aria-hidden', 'true');
  fx.style.aspectRatio = getComputedStyle(img).aspectRatio;
  var info = document.createElement('div');
  info.className = 'tm_fx_info';
  // Copies keep the type classes but not tm_name / tm_role, which the scroll intro animates.
  [[name, 'tm_fx_name'], [role, 'tm_fx_role']].forEach(function (pair) {
    if (!pair[0]) return;
    var el = pair[0].cloneNode(true);
    el.classList.remove('tm_name', 'tm_role');
    el.classList.add(pair[1]);
    el.removeAttribute('style');
    info.appendChild(el);
  });
  fx.appendChild(info);
  item.appendChild(fx);
  gsap.set(info, { autoAlpha: 0, y: 14 });

  var state = { p: 0 }, gl = null, canvas = null, ready = false, tried = false;

  function setup() {
    if (tried) return; tried = true;
    if (reduced()) return;
    canvas = document.createElement('canvas');
    gl = makeGL(canvas);
    if (!gl) { canvas = null; return; }
    fx.insertBefore(canvas, info);
    var pic = new Image();
    pic.crossOrigin = 'anonymous';
    pic.onload = function () {
      var g = gl.g;
      try { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, pic); } catch (err) { dropGL(); return; }
      fit(pic.naturalWidth, pic.naturalHeight);
      ready = true; draw();
    };
    pic.onerror = dropGL;
    pic.src = img.currentSrc || img.src;
  }
  function dropGL() { if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas); canvas = null; gl = null; ready = false; }

  // object-fit: cover, centred (as .tm_img)
  var natW = 1, natH = 1;
  function fit(w, h) {
    if (w) { natW = w; natH = h; }
    if (!gl) return;
    var bw = fx.clientWidth || 1, bh = fx.clientHeight || 1;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bw * dpr); canvas.height = Math.round(bh * dpr);
    gl.g.viewport(0, 0, canvas.width, canvas.height);
    var box = bw / bh, pic = natW / natH, sx = 1, sy = 1;
    if (pic > box) sx = box / pic; else sy = pic / box;
    gl.g.uniform2f(gl.u.sc, sx, sy);
    gl.g.uniform2f(gl.u.of, (1 - sx) / 2, (1 - sy) / 2);
    gl.g.uniform1f(gl.u.asp, box);
  }
  function draw() {
    fx.style.visibility = state.p > 0.001 ? 'visible' : 'hidden';
    if (!gl || !ready) { fx.style.backgroundColor = 'rgba(233,226,213,' + Math.min(1, state.p * 1.4) + ')'; return; }
    fx.style.backgroundColor = '';
    gl.g.uniform1f(gl.u.k, state.p);
    gl.g.drawArrays(gl.g.TRIANGLE_STRIP, 0, 4);
  }

  function enter() {
    if (band.classList.contains('is-dragging')) return;
    setup();
    gsap.to(state, { p: 1, duration: 1.9, ease: 'sine.inOut', overwrite: true, onUpdate: draw });
    gsap.to(info, { autoAlpha: 1, y: 0, duration: 0.6, delay: 1.35, ease: 'power3.out', overwrite: true });
  }
  function leave() {
    gsap.to(info, { autoAlpha: 0, y: 14, duration: 0.25, ease: 'power2.in', overwrite: true });
    gsap.to(state, { p: 0, duration: 1.5, delay: 0.1, ease: 'sine.inOut', overwrite: true, onUpdate: draw });
  }
  item.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') enter(); });
  item.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') leave(); });
  item.addEventListener('focusin', enter);
  item.addEventListener('focusout', leave);
  window.addEventListener('resize', function () { if (gl) { fit(); draw(); } });
}

export function initTeamHover() {
  if (!gsap) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  [].forEach.call(document.querySelectorAll('[data-anm-team]'), function (root) {
    var band = root.querySelector('[data-anm-team-band]');
    var track = root.querySelector('[data-anm-team-track]');
    if (!band || !track) return;
    root.classList.add('has-tm-hover');
    [].forEach.call(track.children, function (item) { initCard(item, band); });
  });
}
