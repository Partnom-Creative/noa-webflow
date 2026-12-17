// Home page only. Hover on a team card: the photo smears away (the reverse of a streaky reveal,
// after the user's example clip) into a plain beige card, and the person's name and role come in
// on it. Moving off plays it back. Because the info lives on the card, the name/role row under the
// photos is hidden on devices that can hover (touch screens keep it).
// Markup (Designer): .tm_item > img.tm_img + .tm_meta (.tm_name, .tm_role), inside [data-anm-team].
// The overlay (.tm_fx: a WebGL canvas + .tm_fx_info) is built here. Without WebGL, or with reduced
// motion, the beige card and info simply fade in.
import { gsap } from '../../lib/gsap-global.js';

var BG = [0xe9 / 255, 0xe2 / 255, 0xd5 / 255]; // matches --tm-fx-bg in team.css
var DIR = [-0.33, 1]; // streaks run up and to the left; the photo retreats down and to the right

var VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
var FRAG = [
  'precision mediump float;',
  'varying vec2 v;uniform sampler2D t;uniform float k;uniform vec2 sc,of,dir;uniform vec3 bg;',
  'float h(float x){return fract(sin(x*127.1)*43758.5453);}',
  'float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}',
  'vec3 px(vec2 u){if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return bg;return texture2D(t,u*sc+of).rgb;}',
  'void main(){',
  // local progress: the top of the photo goes first, uneven per column so it reads as streaks
  '  float l=clamp(k*1.9-(1.-v.y)*.9+(n(v.x*14.)-.5)*.35,0.,1.);',
  '  float e=l*l*(3.-2.*l);',
  '  vec2 b=v+dir*e*.28;vec3 c=vec3(0.);float w=0.;',
  '  for(int i=0;i<24;i++){float f=float(i)/23.;float ww=1.-f*.7;c+=px(b+dir*f*e*.45)*ww;w+=ww;}',
  '  c/=w;',
  '  gl_FragColor=vec4(mix(c,bg,smoothstep(.55,1.,l)),1.);',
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
  ['k', 'sc', 'of', 'dir', 'bg'].forEach(function (name) { u[name] = g.getUniformLocation(pr, name); });
  g.uniform3f(u.bg, BG[0], BG[1], BG[2]);
  g.uniform2f(u.dir, DIR[0], DIR[1]);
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
    gsap.to(state, { p: 1, duration: 0.8, ease: 'power2.inOut', overwrite: true, onUpdate: draw });
    gsap.to(info, { autoAlpha: 1, y: 0, duration: 0.5, delay: 0.38, ease: 'power3.out', overwrite: true });
  }
  function leave() {
    gsap.to(info, { autoAlpha: 0, y: 14, duration: 0.25, ease: 'power2.in', overwrite: true });
    gsap.to(state, { p: 0, duration: 0.7, delay: 0.08, ease: 'power2.inOut', overwrite: true, onUpdate: draw });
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
