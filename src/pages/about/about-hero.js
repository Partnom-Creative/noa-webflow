// About hero: one orb, three scenes, one pinned stage.
//   1. The orb sits between the two halves of the heading, which wipe in one after the other on load (lib/hero-wipe.js).
//   2. Scroll: the heading and the story travel up past the orb, and every line parts around it.
//      (Phones and tablets: the orb moves to the left edge and the story curves round its side.)
//   3. The orb moves into the sector ring, and the page rests there. All its text comes in with the gradient wipe
//      (lib/wipe.js), and sweeps back out on the way up.
// Scrolling only gets the orb to the ring. The ring itself turns on click: the chosen sector goes to the top, the
// orb rolls to new colours, its name wipes in bottom left and the figure's digits roll (from Annnimate's Arc Carousel).
//
// Everything you see is a Webflow layer (page About), and all words and figures are edited there:
//   section .ab_wrap [data-anm-about-hero] > .ab_stage
//     .ab_intro   h1 .ab_heading (two .ab_line_part) + .ab_orb
//     .ab_story   .ab_line > two .ab_line_part (left and right of the orb)
//     .ab_panel   .ab_top (.ab_title, .ab_tabs > .ab_tab), .ab_detail (.ab_name, .ab_figure),
//                 .ab_ring > .ab_ring_line + one .ab_step per sector (.ab_step_num, .ab_step_name, .ab_step_figure)
//   A sector's figure is its .ab_step_figure text ("$6.3tn"; "$X.Xtn" while it is unknown). It shows bottom left when chosen.
//   In the Designer the three scenes sit under each other; about.css stacks them into one pinned stage on the site.
//   .ab_orb.is-marker only shows in the Designer, where the orb passes.
//     .ab_verticals > one .ab_step.is-vertical per vertical, in the order of SHAPES in goo.js. A list in the Designer;
//                 on the site they stand on the ring. An .ab_step_figure in one shows bottom left, as with the sectors.
// The tab swaps what the ring holds. Sub-verticals: the sectors and the orb. Verticals: the orb fades out, the seven
// dots of goo.js come up in its place, and choosing a vertical rearranges them. It also fires  noa:about-tab.
import { gsap, ScrollTrigger, CustomEase } from '../../lib/gsap-global.js';
import { heroWipe } from '../../lib/hero-wipe.js';
import { DEFAULTS as REVEAL } from '../../lib/gradient-reveal.js';
import { createWipe } from '../../lib/wipe.js';
import { createOrb } from './orb.js';
import { createGoo } from './goo.js';

// --- Settings (vw / vh = share of the stage) ---
const SMALL = 992;           // below this: the stacked layout
const SCRUB = 0.5;           // seconds the scene trails the scroll
const STORY_GAP = 0.6;       // vh between the heading and the story
const ORB_PAD = 24;          // px kept clear around the orb
const MOVE = 0.9;            // vh of scroll for the orb's move to the ring
const REST = 0.35;           // vh the finished ring stays pinned
const ROLL_BEFORE = 5;       // steps the orb rolls on its way to the ring
const CHURN_SPEED = 1.2;     // screens scrolled per second at which the orb is as agitated as on a click
const LABEL_GAP = 26;        // px from the ring to a label
const DIM = 0.45;            // labels that are not chosen
const TURN = 0.9;            // seconds for a click
const TEXT_AT = 0.5;         // share of the orb's move after which the title, tab, name and figure wipe in
const LABELS_AT = 0.7;       // the same for the sector labels
const SMALL_WIPE = 1;        // seconds for the shorter texts; the title takes the site's standard time
const SWAP = 0.3;            // seconds the new ring waits for the old one to go when the tab changes
const NAME_IN = 0.2;         // seconds a new name waits for the old one to sweep out
const GOO_AT = 0.8;          // share of the orb's move after which the verticals' dots may replace the orb
const GOO_SIZE = 0.75;       // width of the dots' shape, in orbs
const ORB_FADE = 0.5;        // seconds
const EASE = 'noaAboutInOut';
const TEXT_EASE = 'noaAboutOut';
const FACES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'X', ''];
const BLANK = FACES.length - 1;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mod = (v, n) => ((v % n) + n) % n;
const words = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

function h(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

// "$6.3tn" -> { before: '$', whole: '6', tenth: '3', after: 'tn' }
function readFigure(text) {
  const m = text.match(/^(\D*?)([\dX]+)(?:\.([\dX]))?(.*)$/);
  return m ? { before: m[1], whole: m[2], tenth: m[3] || '0', after: m[4] } : { before: '$', whole: 'X', tenth: 'X', after: 'tn' };
}

export function initAboutHero(root) {
  if (!gsap || root.dataset.abReady) return null;
  const $ = (q) => root.querySelector(q);
  const $$ = (q) => Array.from(root.querySelectorAll(q));
  const stage = $('.ab_stage');
  const stepLayers = $$('.ab_step:not(.is-vertical)');
  const verticalLayers = $$('.ab_step.is-vertical');
  if (!stage || !stepLayers.length || !$('.ab_orb') || !$('.ab_story')) return null;
  root.dataset.abReady = 'true';
  CustomEase.create(EASE, 'M0,0 C0.7,0 0.16,1 1,1');
  CustomEase.create(TEXT_EASE, 'M0,0 C0.3,0.9 0.1,1 1,1');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dur = (s) => (reduced ? 0 : s);

  // --- Layers ---
  const read = (layers) => layers.map((el) => {
    const text = words(el.querySelector('.ab_step_figure'));
    return { name: words(el.querySelector('.ab_step_name')), text, figure: text ? readFigure(text) : null };
  });
  // What the ring can hold. pos: how far it is turned, in steps, unbounded so it always takes the short way round.
  const makeSet = (layers) => ({ layers, items: read(layers), n: layers.length, pos: 0, target: 0, active: 0, dots: 0, labelsIn: false });
  const sectorSet = makeSet(stepLayers);
  const verticalSet = verticalLayers.length ? makeSet(verticalLayers) : null;
  const sets = [sectorSet, verticalSet].filter(Boolean);
  let shown = sectorSet;
  const headParts = $$('.ab_heading .ab_line_part');
  const story = $('.ab_story');
  const storyText = $$('.ab_line').map((l) => Array.from(l.querySelectorAll('.ab_line_part')).map(words));
  let lines = [];

  const orbEl = $('.ab_orb:not(.is-marker)');
  orbEl.setAttribute('aria-hidden', 'true');
  orbEl.innerHTML = '<div class="ab_orb_ball"><span></span><span></span><span></span></div><canvas class="ab_orb_canvas"></canvas>';

  const panel = $('.ab_panel');
  const top = $('.ab_top');
  const title = $('.ab_title');
  const tabEls = $$('.ab_tab');
  const pill = h('span', 'ab_tab_pill');
  $('.ab_tabs').prepend(pill);

  // The chosen sector's name and figure: the layers become the moving parts.
  const detail = $('.ab_detail');
  detail.setAttribute('aria-hidden', 'true');
  const nameMask = $('.ab_name');
  nameMask.textContent = '';
  sets.forEach((set) => {
    set.nameWipes = set.items.map((s) => {
      const el = nameMask.appendChild(h('span', `ab_name_text${s.figure ? '' : ' is-alone'}`, s.name));
      return createWipe(el, { duration: SMALL_WIPE });
    });
  });
  const figure = $('.ab_figure');
  figure.textContent = '';

  const ring = $('.ab_ring');
  const circle = $('.ab_ring_line');
  const press = (el, fn) => {
    el.setAttribute('role', 'button');
    el.setAttribute('draggable', 'false');
    el.addEventListener('click', (e) => { e.preventDefault(); fn(); });
    el.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); fn(); } });
  };
  if (verticalSet) ring.append(...verticalLayers);
  sets.forEach((set) => {
    set.steps = set.layers.map((el, i) => {
      const s = set.items[i];
      el.setAttribute('aria-label', !s.figure ? s.name : `${s.name}, ${s.text.includes('X') ? 'figure to come' : s.text}`);
      press(el, () => choose(set, i));
      return {
        el,
        label: el.querySelector('.ab_step_label'),
        dot: el.querySelector('.ab_step_dot'),
        wipes: ['.ab_step_num', '.ab_step_name'].map((q) => el.querySelector(q)).filter(Boolean).map((t) => createWipe(t, { duration: SMALL_WIPE })),
      };
    });
  });

  // --- The figure: one reel per digit, "$" [digits] "." [digit] "tn" ---
  const figures = sets.flatMap((set) => set.items).map((s) => s.figure).filter(Boolean);
  const whole = Math.max(...figures.map((f) => f.whole.length));
  const makeReel = () => {
    const digit = figure.appendChild(h('span', 'ab_digit'));
    const reel = digit.appendChild(h('span', 'ab_reel'));
    FACES.forEach((f) => reel.appendChild(h('span', 'ab_face', f)));
    return { digit, reel };
  };
  figure.appendChild(h('span', '', figures[0].before));
  const reels = Array.from({ length: whole }, makeReel);
  figure.appendChild(h('span', '', '.'));
  reels.push(makeReel());
  figure.appendChild(h('span', '', figures[0].after));
  const facesOf = ({ figure: f }) => (f.whole.padStart(whole, ' ') + f.tenth).split('')
    .map((c) => (c === ' ' ? BLANK : FACES.indexOf(c)));

  // --- Wipes ---
  const titleWipe = createWipe(title);
  const tabsWipe = createWipe($('.ab_tabs'), { mask: true, duration: SMALL_WIPE });
  const figureWipe = createWipe(figure, { mask: true, duration: SMALL_WIPE });
  const figureColor = getComputedStyle(figure).color;
  let textIn = false;
  let figureIn = false;
  let orbFade = null;
  $('.ab_tabs').style.pointerEvents = 'none';
  function showText(on) {
    if (on === textIn) return;
    textIn = on;
    $('.ab_tabs').style.pointerEvents = on ? '' : 'none';
    if (!on) { [titleWipe, tabsWipe, shown.nameWipes[shown.active]].forEach((w) => w.hide()); showFigure(); return; }
    titleWipe.show();
    tabsWipe.show(0.3);
    shown.nameWipes[shown.active].show(0.3);
    showFigure(0.5);
  }
  function showFigure(delay) {
    const on = textIn && !!shown.items[shown.active].figure;
    if (on === figureIn) return;
    figureIn = on;
    if (!on) { figureWipe.hide(); return; }
    figureWipe.show(delay);
    // the digits move, so they can't carry the green edge as a gradient: each one turns from green as the sweep gets to it
    if (!reduced) {
      gsap.fromTo(figure.children, { color: REVEAL.color }, {
        color: figureColor, duration: SMALL_WIPE * 0.7, delay: delay + SMALL_WIPE * 0.25, ease: 'sine.inOut',
        stagger: (SMALL_WIPE * 0.4) / figure.children.length, overwrite: 'auto', clearProps: 'color',
      });
    }
  }
  function showLabels(set, on, delay = 0) {
    if (on === set.labelsIn) return;
    set.labelsIn = on;
    set.steps.forEach((st, i) => st.wipes.forEach((w) => (on ? w.show(delay + i * 0.05) : w.hide())));
  }

  const orb = createOrb(orbEl, { steps: ROLL_BEFORE + sectorSet.n, reduced });
  const goo = verticalSet ? createGoo(ring) : null;
  let gooIn = false;
  function showGoo(on) {
    if (on === gooIn) return;
    gooIn = on;
    if (orbFade) orbFade.kill(); // it may still be waiting on its delay
    orbFade = gsap.to(orbEl, { autoAlpha: on ? 0 : 1, duration: dur(ORB_FADE), delay: on ? 0 : dur(0.15), ease: 'sine.inOut' });
    if (on) goo.show(verticalSet.active);
    else goo.hide();
  }

  // --- State ---
  const state = { p: 0 };        // scroll through the whole scene, 0-1
  let g = null;                  // measured layout
  let lastP = 0;

  // --- Layout ---
  function buildStory(small, slot) {
    story.textContent = '';
    const add = (l, r) => {
      const row = story.appendChild(h('span', 'ab_line'));
      const parts = [l, r].filter(Boolean).map((t) => {
        const part = row.appendChild(h('span', 'ab_line_part', t));
        row.append(' ');
        return part;
      });
      return { parts };
    };
    if (!small) { lines = storyText.map(([l, r]) => add(l, r)); return; }
    // Small screens: break the text again so every line fits beside the orb.
    const probe = story.appendChild(h('span', 'ab_line_part'));
    const rows = [];
    let row = '';
    storyText.flat().join(' ').split(' ').forEach((word) => {
      const next = row ? `${row} ${word}` : word;
      probe.textContent = next;
      if (row && probe.offsetWidth > slot) { rows.push(row); row = word; } else row = next;
    });
    rows.push(row);
    story.textContent = '';
    lines = rows.map((t) => add(t));
  }

  function measure() {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const small = W < SMALL;
    root.classList.toggle('is-small', small);
    const stageTop = stage.getBoundingClientRect().top;

    // The nav floats over the page; the ring and the title keep clear of it.
    const bars = Array.from(document.querySelectorAll('.nav_bar, .nav_ticker_wrap')).map((el) => el.getBoundingClientRect()).filter((b) => b.width);
    const bar = bars.length ? {
      left: Math.min(...bars.map((b) => b.left)),
      right: Math.max(...bars.map((b) => b.right)),
      bottom: Math.min(130, Math.max(...bars.map((b) => b.bottom)) - Math.max(0, Math.min(...bars.map((b) => b.top)) - 16)),
    } : { left: 0, right: 0, bottom: 0 };

    const hero = small
      ? { x: W / 2, y: H * 0.52, d: Math.min(W * 0.56, H * 0.36) }
      : { x: W / 2, y: H * 0.56, d: Math.min(W * 0.177, H * 0.315) };
    const side = small ? { x: W * 0.08, y: H * 0.52, d: Math.min(W * 0.5, H * 0.34) } : hero;

    nameMask.style.setProperty('--ab-figure-h', `${detail.offsetHeight - nameMask.offsetTop - nameMask.offsetHeight}px`);

    top.style.top = '';
    const end = {};
    if (small) {
      top.style.top = `${bar.bottom + 24}px`;
      const free0 = top.offsetTop + top.offsetHeight + 16;
      const free1 = detail.offsetTop - 16;
      end.r = Math.max(70, Math.min((W - 32) / 2 - 34, (free1 - free0) / 2 - 34));
      end.x = W / 2;
      end.y = (free0 + free1) / 2;
    } else {
      const titleRight = top.offsetLeft + title.offsetWidth;
      if (titleRight > bar.left - 16 && bar.right) top.style.top = `${Math.max(H * 0.056, bar.bottom + 24)}px`;
      end.x = W * 0.682;
      end.y = H * 0.5;
      end.r = Math.min(W * 0.2117, H * 0.3763);
      const labelH = 46 + LABEL_GAP;
      const under = end.x - 48 < bar.right && end.x + 48 > bar.left;
      const ceiling = (under ? bar.bottom + 8 : 24) + labelH;
      const floor = H - 24 - labelH;
      end.r = Math.min(end.r, (floor - ceiling) / 2);
      end.y = Math.max(end.y, ceiling + end.r);
    }
    end.d = end.r * 2 * 0.525;

    const max = Math.max(hero.d, end.d);
    orbEl.style.width = orbEl.style.height = `${max}px`;
    ring.style.transform = `translate(${end.x}px, ${end.y}px)`;
    circle.style.width = circle.style.height = `${end.r * 2}px`;

    const edge = side.x + side.d / 2 + ORB_PAD;
    buildStory(small, W - 16 - edge);
    lines.forEach((l) => { l.w = l.parts.map((p) => p.offsetWidth); });
    const lineH = lines[0].parts[0].offsetHeight;
    const headW = headParts.map((p) => p.offsetWidth);
    const headH = headParts[0].offsetHeight;
    const space = lineH * 0.22;

    const storyStart = hero.y + H * STORY_GAP;
    // the move starts once the last line has cleared the top of the orb
    const moveAt = storyStart + lines.length * lineH - (side.y - side.d / 2) + ORB_PAD;
    const total = moveAt + H * (MOVE + REST);
    g = { W, H, small, hero, side, end, max, lineH, headW, headH, space, storyStart, moveAt, total, stageTop };
    root.style.height = `${Math.round(total + H)}px`;
    if (goo) goo.resize(end.d * GOO_SIZE);
    placePill(false);
  }

  // --- Scene ---
  // Half the width a line must leave free at height y for the orb to pass.
  function halfGap(y, half, o) {
    const r = o.d / 2 + ORB_PAD;
    const dy = Math.max(0, Math.abs(y - o.y) - half);
    return dy < r ? Math.sqrt(r * r - dy * dy) : 0;
  }

  function placeLine(parts, w, y, o, wide) {
    const out = y < -g.lineH || y > g.H + g.lineH;
    parts.forEach((p) => { p.style.visibility = out ? 'hidden' : 'inherit'; });
    if (out) return;
    if (parts.length === 1) {
      const gap = halfGap(y, g.lineH * 0.3, o);
      parts[0].style.transform = `translate(${gap ? Math.max(16, o.x + gap) : 16}px, ${y}px) translateY(-50%)`;
      return;
    }
    const gap = Math.max(halfGap(y, g.lineH * 0.3, o), g.space / 2, wide || 0);
    // A closed line is centred as a whole; as it opens it settles on the orb's centre.
    const open = clamp01(gap / (o.d / 2 + ORB_PAD));
    const mid = lerp(g.W / 2 + (w[0] - w[1]) / 2, g.W / 2, open);
    parts[0].style.transform = `translate(${mid - gap - w[0]}px, ${y}px) translateY(-50%)`;
    parts[1].style.transform = `translate(${mid + gap}px, ${y}px) translateY(-50%)`;
  }

  function render() {
    if (!g) return;
    const s = state.p * g.total;
    const m = clamp01((s - g.moveAt) / (g.H * MOVE));
    const move = smooth(0, 0.8, m);

    // the orb
    const aside = g.small ? smooth(0, g.H * 0.45, s) : 1;
    const from = { x: lerp(g.hero.x, g.side.x, aside), y: g.hero.y, d: lerp(g.hero.d, g.side.d, aside) };
    const o = { x: lerp(from.x, g.end.x, move), y: lerp(from.y, g.end.y, move), d: lerp(from.d, g.end.d, move) };
    orbEl.style.transform = `translate(${o.x - g.max / 2}px, ${o.y - g.max / 2}px) scale(${o.d / g.max})`;

    // the heading
    if (g.small) {
      const off = g.hero.d / 2 + ORB_PAD + g.headH / 2;
      headParts.forEach((p, i) => {
        p.style.transform = `translate(${(g.W - g.headW[i]) / 2}px, ${g.hero.y + (i ? off : -off) - s}px) translateY(-50%)`;
      });
      // the second half would cross the orb on its way up, so it goes first
      headParts[1].style.opacity = 1 - smooth(0, 60, s);
    } else {
      headParts[1].style.opacity = '';
      const wide = lerp(g.W * 0.189, 0, smooth(0, g.H * 0.45, s));
      placeLine(headParts, g.headW, g.hero.y - s, o, wide);
    }

    // the story
    lines.forEach((l, i) => placeLine(l.parts, l.w, g.storyStart + (i + 0.5) * g.lineH - s, o));

    // the ring and its text
    circle.style.opacity = smooth(0.45, 0.8, m);
    circle.style.transform = `translate(-50%, -50%) scale(${lerp(0.8, 1, smooth(0.45, 0.9, m))})`;
    sets.forEach((set) => {
      set.steps.forEach((st, i) => {
        const seen = smooth(0.6 + i * 0.025, 0.78 + i * 0.025, m) * set.dots;
        st.dot.style.opacity = seen;
        st.el.style.visibility = seen ? 'inherit' : 'hidden';
        st.el.style.pointerEvents = seen && set === shown ? '' : 'none';
      });
      showLabels(set, set === shown && m >= LABELS_AT, set === shown && set.dots < 1 ? SWAP : 0);
    });
    showText(m >= TEXT_AT);
    if (goo) showGoo(shown === verticalSet && m >= GOO_AT);
    panel.style.visibility = m > 0.1 ? 'visible' : 'hidden'; // low, so a quick scroll up still shows the text sweep out

    orb.roll(smooth(0, 1, s / (g.moveAt + g.H * MOVE)) * ROLL_BEFORE + sectorSet.active);
    placeSteps();
  }

  // Labels stay upright, each anchored on its outer side.
  function placeSteps() {
    sets.forEach((set) => set.steps.forEach((st, i) => {
      const a = ((i - set.pos) * 2 * Math.PI) / set.n - Math.PI / 2;
      const c = Math.cos(a), sn = Math.sin(a);
      const gap = g.small ? 12 : LABEL_GAP;
      st.el.style.transform = `translate(${c * g.end.r}px, ${sn * g.end.r}px)`;
      st.label.style.transform = `translate(${c * gap}px, ${sn * gap}px) translate(${-50 + 50 * c}%, ${-50 + 50 * sn}%)`;
    }));
  }

  // --- Clicks ---
  function setFigure(item, now) {
    if (!item.figure) return;
    facesOf(item).forEach((face, k) => {
      const { reel, digit } = reels[k];
      const vars = { yPercent: (-100 * face) / FACES.length, duration: now ? 0 : dur(TURN), delay: now ? 0 : dur(k * 0.06), ease: EASE, overwrite: true };
      gsap.to(reel, vars);
      gsap.to(digit, { width: face === BLANK ? 0 : face === 10 ? '0.66em' : '0.56em', duration: vars.duration, ease: EASE, overwrite: 'auto' }); // auto: leaves the wipe's colour alone
    });
  }

  function choose(set, i, now) {
    if (i === set.active && !now) return;
    const prev = set.active;
    // the short way round
    let d = mod(i - set.target, set.n);
    if (d > set.n / 2) d -= set.n;
    set.target += d;
    set.active = i;
    gsap.to(set, { pos: set.target, duration: now ? 0 : dur(TURN), ease: EASE, overwrite: 'auto', onUpdate: placeSteps });
    set.steps.forEach((st, k) => {
      st.el.classList.toggle('is-active', k === i);
      st.el.setAttribute('aria-pressed', String(k === i));
      gsap.to(st.label, { opacity: k === i ? 1 : DIM, duration: now ? 0 : dur(0.5), ease: TEXT_EASE, overwrite: true });
    });
    if (set === shown) {
      if (textIn && prev !== i) {
        set.nameWipes[prev].hide();
        set.nameWipes[i].show(NAME_IN);
        showFigure(NAME_IN);
      }
      setFigure(set.items[i], now);
    }
    if (gooIn && set === verticalSet) goo.show(i);
    if (g) render();
  }

  // Puts the sectors or the verticals on the ring.
  function showSet(set, now) {
    if (!set || (set === shown && !now)) return;
    const prev = shown;
    shown = set;
    sets.forEach((x) => {
      gsap.killTweensOf(x, 'dots'); // also one still waiting on its delay, which overwrite: 'auto' would let through
      gsap.to(x, {
        dots: x === set ? 1 : 0, duration: now ? 0 : dur(0.4), delay: now || x !== set ? 0 : dur(SWAP), ease: 'sine.inOut', onUpdate: render,
      });
    });
    if (textIn && prev !== set) {
      prev.nameWipes[prev.active].hide();
      set.nameWipes[set.active].show(NAME_IN);
      showFigure(NAME_IN);
    }
    setFigure(set.items[set.active], now);
    if (g) render();
  }

  // --- Tab ---
  let tab = 0;
  function placePill(animate) {
    const el = tabEls[tab];
    gsap.to(pill, { x: el.offsetLeft, width: el.offsetWidth, duration: animate ? dur(0.5) : 0, ease: EASE, overwrite: true });
  }
  function setTab(i, silent) {
    tab = i;
    tabEls.forEach((el, k) => {
      el.classList.toggle('is-active', k === i);
      el.setAttribute('aria-pressed', String(k === i));
    });
    placePill(!silent);
    showSet(i === 0 && verticalSet ? verticalSet : sectorSet, silent);
    if (!silent) root.dispatchEvent(new CustomEvent('noa:about-tab', { bubbles: true, detail: { index: i, orb } }));
  }
  tabEls.forEach((el, i) => press(el, () => { if (i !== tab) setTab(i); }));

  // --- Start ---
  setTab(Math.max(0, tabEls.findIndex((el) => el.classList.contains('is-active'))), true);
  measure();
  sets.forEach((set) => choose(set, 0, true));
  orb.resize();
  render();
  heroWipe(headParts);
  gsap.to(state, {
    p: 1,
    ease: 'none',
    onUpdate: () => {
      // the faster the scroll, the more the paint churns
      const dt = Math.max(gsap.ticker.deltaRatio(60) / 60, 0.004);
      orb.agitate((Math.abs(state.p - lastP) * g.total) / g.H / dt / CHURN_SPEED);
      lastP = state.p;
      render();
    },
    scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: reduced ? true : SCRUB },
  });

  let size = `${stage.clientWidth}x${stage.clientHeight}`;
  let timer = null;
  function relayout() {
    measure();
    orb.resize();
    render();
    ScrollTrigger.refresh();
  }
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const now = `${stage.clientWidth}x${stage.clientHeight}`;
      if (now === size) return;
      size = now;
      relayout();
    }, 150);
  });
  if (document.fonts) {
    document.fonts.ready.then(relayout);
    document.fonts.addEventListener('loadingdone', relayout);
  }
  return { choose: (i) => choose(shown, i), setTab, orb };
}
