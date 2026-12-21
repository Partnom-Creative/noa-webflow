// Column Gallery: vanilla port of the Annnimate React component for Webflow.
// Hover a column and a slice of its photo rises from the bottom edge; click and the other columns open
// outward until the slices join into one full-bleed picture, with title, copy and a round detail image on top.
//
// Markup lives in the Designer (section under the hero), so the resting state shows on the canvas:
//   [data-anm-column-gallery]               root. Config attributes (all optional):
//       data-anm-columns="4"                  cap on how many columns are used (3-5); default: all of them
//       data-anm-duration="0.6"               how long a slice takes to rise (0.3-0.9)
//       data-anm-stagger="0.08"               delay between columns as the photo spreads (0-0.16)
//       data-anm-line-alpha="0.3"             how strongly the hairlines show over the photo (0-0.6)
//       data-anm-trigger="click"              "click" or "hover" spreads the photo across every column
//     [data-anm-cg-content]                 headline + [data-anm-cg-cols]
//       [data-anm-cg-col] (one per chapter)   data-position = crop of the photo, e.g. "50% 55%"
//         .cg_label_text (one or more lines)  the column's label (edit on the canvas)
//         .cg_col_data (hidden)               .cg_col_img (big photo), .cg_col_thumb (round photo),
//                                             .cg_col_lead (big name when opened), .cg_col_desc (tagline),
//                                             .cg_col_link (optional button, its text and link)
// Opened layout: big name on the left; label's first line, tagline and button in the middle;
// round photo on the right; previous/next buttons bottom right (arrow keys work too).
//         Photos: set them on the hidden images. Until an image has an asset, the column's
//         data-image / data-thumb attributes are used instead.
//     [data-anm-cg-layers]                  photo layers are built here
// The script rebuilds the columns as buttons from that markup when the page loads.
// Older markup with a hidden [data-anm-cg-chapters] list of [data-anm-cg-chapter] divs still works.
import { gsap, CustomEase } from '../../lib/gsap-global.js';

const RISE_EASE = 'annnimateInOut';
const SPREAD_EASE = 'annnimate';
const CORNER_LAG = 0.06;
const HANDOVER = 0.1;
const DROP_DELAY = 0.08;
const DROP_SCALE = 0.65;
const SPREAD_SCALE = 1.15;
const CLOSE_SCALE = 0.8;
const CLOSE_STAGGER_SCALE = 0.75;
const LABEL_DUR = 0.5;
const PANEL_IN = 0.9;
const PANEL_OUT = 0.35;
const PANEL_AT = 0.12;
const LINE_FADE = 0.6;
const LINE_HOLD = 0.45;
const MASK_PARK = 120;
const WORD_PARK = 110;      // words sit just below their line, masked
const STEP_DUR = 1.1;       // next/previous: how long the new photo takes to fill the page
const WORD_STAGGER = 0.025;
const CLOSE_SVG = '<svg class="cg_close_icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
  '<path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
// Dotted arrow (client's SVG); dots take the pill's text colour (white)
const PILL_ARROW_SVG = '<svg class="cg_pill_icon" width="25" height="24" viewBox="0 0 25 24" fill="none" aria-hidden="true">' +
  '<circle cx="2.31023" cy="21.8234" r="2.1762" fill="currentColor"/>' +
  '<circle cx="21.9571" cy="21.8234" r="2.1762" fill="currentColor"/>' +
  '<circle cx="2.1762" cy="2.1762" r="2.1762" fill="currentColor"/>' +
  '<circle cx="5.79667" cy="18.3374" r="2.1762" fill="currentColor"/>' +
  '<circle cx="21.9571" cy="2.1762" r="2.1762" fill="currentColor"/>' +
  '<circle cx="21.9571" cy="16.9308" r="2.1762" fill="currentColor"/>' +
  '<circle cx="21.9571" cy="11.9997" r="2.1762" fill="currentColor"/>' +
  '<circle cx="21.9571" cy="7.10723" r="2.1762" fill="currentColor"/>' +
  '<circle cx="16.9841" cy="2.1762" r="2.1762" fill="currentColor"/>' +
  '<circle cx="16.2669" cy="7.8667" r="2.1762" fill="currentColor"/>' +
  '<circle cx="12.0102" cy="2.1762" r="2.1762" fill="currentColor"/>' +
  '<circle cx="12.7503" cy="11.3835" r="2.1762" fill="currentColor"/>' +
  '<circle cx="7.09319" cy="2.1762" r="2.1762" fill="currentColor"/>' +
  '<circle cx="9.27311" cy="14.8606" r="2.1762" fill="currentColor"/>' +
  '</svg>';
const CHEVRON_SVG = '<svg class="cg_nav_icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  '<path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

let uid = 0;

function toNumber(value, fallback) {
  const n = parseFloat(value);
  return isNaN(n) ? fallback : n;
}

export function initColumnGalleries() {
  CustomEase.create('annnimate', 'M0,0 C0.3,0.9 0.1,1 1,1');
  CustomEase.create('annnimateInOut', 'M0,0 C0.7,0 0.16,1 1,1');
  const instances = Array.from(document.querySelectorAll('[data-anm-column-gallery]')).map(createColumnGallery).filter(Boolean);
  window.columnGalleries = instances;
  return instances;
}

export function createColumnGallery(container) {
  // --- 1. Selectors ---
  const content = container.querySelector('[data-anm-cg-content]');
  const colsWrap = container.querySelector('[data-anm-cg-cols]');
  const layersWrap = container.querySelector('[data-anm-cg-layers]');
  const chaptersData = container.querySelector('[data-anm-cg-chapters]');
  const sourceEls = colsWrap ? Array.from(colsWrap.querySelectorAll('[data-anm-cg-col]')) : [];
  const chapterEls = sourceEls.length ? sourceEls
    : (chaptersData ? Array.from(chaptersData.querySelectorAll('[data-anm-cg-chapter]')) : []);
  if (!content || !colsWrap || !layersWrap || !chapterEls.length) return null;

  // --- 2. Config ---
  // The opened view is built in the Designer (one template, styled with Webflow classes);
  // every chapter gets a copy filled with its own text and photos.
  const panelTpl = container.querySelector('[data-anm-cg-panel]');
  if (panelTpl) panelTpl.remove();
  const ds = container.dataset;
  const columns = Math.min(5, Math.max(3, Math.trunc(toNumber(ds.anmColumns, chapterEls.length)) || 4));
  const duration = toNumber(ds.anmDuration, 0.6);
  const stagger = toNumber(ds.anmStagger, 0.08);
  const lineAlpha = toNumber(ds.anmLineAlpha, 0.3);
  const trigger = ds.anmTrigger === 'hover' ? 'hover' : 'click';
  // Pill label: a column's own data-pill, else "View <its title>" (e.g. View the input), else this default.
  const pillText = ds.anmPill || 'Explore';
  const pillFor = function (ch) { return ch.pill || (ch.title ? 'View ' + ch.title.toLowerCase() : pillText); };
  // Sticky hold: the section stays put for this much extra scroll (in screen heights) before moving on.
  // data-anm-hold="0" turns it off.
  const hold = Math.max(0, toNumber(ds.anmHold, 0.6));

  // --- 4. State ---
  const id = ++uid;
  const dropDur = duration * DROP_SCALE;
  const spreadDur = duration * SPREAD_SCALE;
  const closeDur = duration * CLOSE_SCALE;
  const closeStagger = stagger * CLOSE_STAGGER_SCALE;
  const n = Math.min(columns, chapterEls.length);
  const chapters = chapterEls.slice(0, n).map(readChapter);
  let cols = [];
  let layers = [];
  let hoverCol = -1;
  let expanded = -1;
  let lastPointer = 'mouse';
  let pointerInside = false;
  let zTop = 1;
  let tl = null;
  let landing = -2;
  // Reduced motion: everything still happens, near-instantly.
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // --- 5. Helpers ---
  function text(el, sel) {
    const t = el.querySelector(sel);
    return t ? t.textContent.trim() : '';
  }

  // An image placed in the Designer counts only once it has a real asset (not Webflow's placeholder).
  function imgSrc(el, sel) {
    const img = el.querySelector(sel);
    const src = img ? img.getAttribute('src') || '' : '';
    return src && !/placeholder/i.test(src) ? src : '';
  }

  function readLink(a) {
    if (!a || !a.textContent.trim()) return null;
    const href = a.getAttribute('href') || '';
    return { text: a.textContent.trim(), href: href === '#' ? '' : href, blank: a.getAttribute('target') === '_blank' };
  }

  function readChapter(el) {
    const ds = el.dataset;
    if (!el.hasAttribute('data-anm-cg-col')) {
      return { title: ds.title || '', lines: [ds.title || ''], lead: ds.lead || '', desc: ds.desc || '', image: ds.image || '', position: ds.position || '', thumb: ds.thumb || '', link: null };
    }
    return {
      title: text(el, '.cg_label_text'),
      lines: Array.from(el.querySelectorAll('.cg_label_text')).map(function (t) { return t.textContent.trim(); }).filter(Boolean),
      lead: text(el, '.cg_col_lead'),
      link: readLink(el.querySelector('.cg_col_link')),
      pill: ds.pill || '',
      desc: text(el, '.cg_col_desc'),
      image: imgSrc(el, '.cg_col_img') || ds.image || '',
      position: ds.position || '',
      thumb: imgSrc(el, '.cg_col_thumb') || ds.thumb || '',
    };
  }

  function cornerVar(i, side) {
    return '--cg-' + i + side;
  }

  function clipTemplate() {
    const pts = ['0% 100%'];
    for (let i = 0; i < n; i++) {
      pts.push((i / n * 100) + '% calc(100% - var(' + cornerVar(i, 'a') + ', 0) * 100%)');
      pts.push(((i + 1) / n * 100) + '% calc(100% - var(' + cornerVar(i, 'b') + ', 0) * 100%)');
    }
    pts.push('100% 100%');
    return 'polygon(' + pts.join(', ') + ')';
  }

  function makeEl(tag, className, parent) {
    const el = document.createElement(tag);
    el.className = className;
    if (parent) parent.appendChild(el);
    return el;
  }

  function buildColumns() {
    container.style.setProperty('--cg-cols', String(n));
    colsWrap.textContent = '';
    cols = chapters.map(function (ch, i) {
      const btn = makeEl('button', 'cg_col', colsWrap);
      btn.type = 'button';
      if (i) makeEl('span', 'cg_col_line', btn);
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'cg-panel-' + id + '-' + i);
      btn.setAttribute('aria-label', ch.title);
      // Hover pill, just above the label
      const pill = makeEl('span', 'cg_pill', btn);
      pill.setAttribute('aria-hidden', 'true');
      makeEl('span', 'cg_pill_text', pill).textContent = pillFor(ch);
      pill.insertAdjacentHTML('beforeend', PILL_ARROW_SVG);
      // Label: one line visible; on hover the line below rolls up and pushes the top one out.
      const label = makeEl('span', 'cg_label', btn);
      label.setAttribute('aria-hidden', 'true');
      const roll = makeEl('span', 'cg_label_roll', label);
      const lines = ch.lines.length ? ch.lines.slice(0, 2) : [ch.title];
      if (lines.length < 2) lines.push(lines[0]);
      lines.forEach(function (line) {
        makeEl('span', 'cg_label_text', roll).textContent = line;
      });
      return btn;
    });
  }

  // Each word in its own mask, so lines can slide up word by word.
  function splitWords(el, str) {
    const inners = [];
    str.split(/\s+/).filter(Boolean).forEach(function (w, i) {
      if (i) el.appendChild(document.createTextNode(' '));
      const mask = makeEl('span', 'cg_w', el);
      const inner = makeEl('span', 'cg_wi', mask);
      inner.textContent = w;
      inners.push(inner);
    });
    return inners;
  }

  // Designer links (prev, next, X) become real buttons: same classes and content.
  function toButton(el, label) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = el.className.replace(/\bw-inline-block\b/g, '').trim();
    Array.from(el.attributes).forEach(function (a) {
      if (a.name.indexOf('data-') === 0) b.setAttribute(a.name, a.value);
    });
    b.setAttribute('aria-label', label);
    while (el.firstChild) b.appendChild(el.firstChild);
    el.replaceWith(b);
    return b;
  }

  function fillWords(el, str, words) {
    if (!el) return;
    if (!str) { el.remove(); return; }
    el.textContent = '';
    words.push.apply(words, splitWords(el, str));
  }

  const DEFAULT_PANEL =
    '<div class="cg_row"><h3 class="cg_title"></h3><div class="cg_info"><p class="cg_kicker"></p><p class="cg_tagline"></p>' +
    '<div class="cg_cta_mask"><a class="cg_cta" href="#"></a></div></div></div>' +
    '<div class="cg_aside"><div class="cg_thumb_slot"><div class="cg_thumb"><img class="cg_thumb_img" alt=""></div></div>' +
    '<div class="cg_nav"><a class="cg_nav_btn" data-cg-prev>' + CHEVRON_SVG + '</a><a class="cg_nav_btn" data-cg-next>' + CHEVRON_SVG + '</a></div></div>' +
    '<a class="cg_close" data-cg-close>' + CLOSE_SVG + '</a>';

  function buildPanel(ch, j, layerEl) {
    let panel;
    if (panelTpl) {
      panel = panelTpl.cloneNode(true);
      panel.classList.remove('is-preview');
      panel.removeAttribute('data-anm-cg-panel');
    } else {
      panel = document.createElement('div');
      panel.className = 'cg_panel';
      panel.innerHTML = DEFAULT_PANEL;
    }
    layerEl.appendChild(panel);
    panel.id = 'cg-panel-' + id + '-' + j;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', ch.lead || ch.title);
    const words = [];
    fillWords(panel.querySelector('.cg_title'), ch.lead || ch.title, words);
    fillWords(panel.querySelector('.cg_kicker'), ch.title, words);
    fillWords(panel.querySelector('.cg_tagline'), ch.desc, words);
    let cta = panel.querySelector('.cg_cta');
    if (cta && ch.link) {
      if (!ch.link.href) {
        const span = document.createElement('span');
        span.className = cta.className;
        cta.replaceWith(span);
        cta = span;
      } else {
        cta.setAttribute('href', ch.link.href);
        if (ch.link.blank) { cta.target = '_blank'; cta.rel = 'noopener'; } else { cta.removeAttribute('target'); }
      }
      cta.textContent = ch.link.text;
      words.push(cta);
    } else if (cta) {
      (cta.closest('.cg_cta_mask') || cta).remove();
    }
    const thumb = panel.querySelector('.cg_thumb');
    const thumbImg = panel.querySelector('.cg_thumb_img');
    if (thumbImg) {
      thumbImg.removeAttribute('srcset');
      thumbImg.removeAttribute('sizes');
      if (ch.thumb) thumbImg.src = ch.thumb; else thumbImg.style.visibility = 'hidden';
      thumbImg.alt = '';
      thumbImg.loading = 'lazy';
    }
    const nav = panel.querySelector('.cg_nav');
    const prev = toButton(panel.querySelector('[data-cg-prev]'), 'Previous chapter');
    const next = toButton(panel.querySelector('[data-cg-next]'), 'Next chapter');
    const close = toButton(panel.querySelector('[data-cg-close]'), 'Back to all chapters');
    return { panel: panel, words: words, thumb: thumb, nav: nav, prev: prev, next: next, close: close, shown: false };
  }

  function buildLayers() {
    layersWrap.textContent = '';
    layers = chapters.map(function (ch, j) {
      const el = makeEl('div', 'cg_layer', layersWrap);
      el.style.clipPath = clipTemplate();
      const media = makeEl('div', 'cg_layer_media', el);
      const img = makeEl('img', 'cg_layer_img', media);
      img.src = ch.image;
      img.alt = '';
      img.loading = 'lazy';
      if (ch.position) img.style.objectPosition = ch.position;
      makeEl('div', 'cg_layer_scrim', media);
      const twin = content.cloneNode(true);
      twin.classList.add('cg_twin');
      twin.removeAttribute('data-anm-cg-content');
      twin.querySelector('[data-anm-cg-cols]').removeAttribute('data-anm-cg-cols');
      twin.setAttribute('aria-hidden', 'true');
      twin.inert = true;
      el.appendChild(twin);
      const parts = buildPanel(ch, j, el);
      parts.el = el;
      parts.media = media;
      parts.labels = Array.from(twin.querySelectorAll('.cg_label_text'));
      parts.lines = [null].concat(Array.from(twin.querySelectorAll('.cg_col_line')));
      return parts;
    });
  }

  function desiredUp(j, i, exp, hov) {
    if (exp >= 0) return j === exp ? 1 : 0;
    return j === hov && i === hov ? 1 : 0;
  }

  function readNum(target, prop) {
    return parseFloat(gsap.getProperty(target, prop)) || 0;
  }

  const liveCur = {
    col: function (j, i, side) { return readNum(layers[j].el, cornerVar(i, side)); },
    line: function (j, i) { return readNum(layers[j].lines[i], 'opacity'); },
  };

  function colFromX(x) {
    const r = container.getBoundingClientRect();
    return Math.max(0, Math.min(n - 1, Math.floor((x - r.left) / r.width * n)));
  }

  function sideOfCenter(i, x) {
    if (x == null) return 1;
    const r = container.getBoundingClientRect();
    return x < r.left + (i + 0.5) * r.width / n ? 1 : -1;
  }

  // Pill text scramble: letters (never symbols) cycle, then settle left to right on the new label.
  const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
  let scrambleTarget = '';
  let scrambleTick = null;
  function scrambleTo(el, text) {
    if (text === scrambleTarget) return;
    scrambleTarget = text;
    if (scrambleTick) { gsap.ticker.remove(scrambleTick); scrambleTick = null; }
    if (reduce.matches || !el.textContent) { el.textContent = text; return; }
    const start = gsap.ticker.time;
    const dur = 0.5;
    let lastSwap = -1;
    scrambleTick = function () {
      const t = gsap.ticker.time - start;
      if (t >= dur) { el.textContent = text; gsap.ticker.remove(scrambleTick); scrambleTick = null; return; }
      const step = Math.floor(t / 0.04); // new random letters every 40ms
      if (step === lastSwap) return;
      lastSwap = step;
      let out = '';
      for (let k = 0; k < text.length; k++) {
        const c = text[k];
        const settle = dur * (0.3 + 0.7 * k / text.length);
        if (t >= settle || !/[a-z]/i.test(c)) { out += c; continue; }
        const r = LETTERS[Math.floor(Math.random() * 26)];
        out += c === c.toUpperCase() ? r.toUpperCase() : r;
      }
      el.textContent = out;
    };
    gsap.ticker.add(scrambleTick);
  }

  // Which column is hovered (resting state only): CSS rolls its label and shows its pill.
  function syncHover() {
    const i = expanded < 0 ? hoverCol : -1;
    if (i >= 0 && cursorText) scrambleTo(cursorText, pillFor(chapters[i]));
    if (i >= 0) container.setAttribute('data-cg-hover', String(i + 1));
    else container.removeAttribute('data-cg-hover');
  }

  function syncAria() {
    cols.forEach(function (btn, i) { btn.setAttribute('aria-expanded', String(i === expanded)); });
    container.classList.toggle('is-expanded', expanded >= 0);
    syncHover();
  }

  function setPanelLive(L, on) {
    L.panel.inert = !on;
    L.panel.setAttribute('aria-hidden', String(!on));
  }

  // --- 6. Animation routines ---
  function addColumn(t, cur, j, i, value, at, lead, ease, dur) {
    const el = layers[j].el;
    const sides = lead === 'b' ? ['b', 'a'] : ['a', 'b'];
    let added = false;
    sides.forEach(function (side, k) {
      if (cur.col(j, i, side) === value) return;
      const vars = { duration: dur, ease: ease };
      vars[cornerVar(i, side)] = value;
      t.to(el, vars, at + (lead && k ? CORNER_LAG : 0));
      added = true;
    });
    return added;
  }

  function raise(t, j, at) {
    t.set(layers[j].el, { zIndex: ++zTop }, at);
  }

  function setLine(t, cur, j, i, value, at, dur) {
    const line = layers[j].lines[i];
    if (!line || cur.line(j, i) === value) return;
    t.to(line, { opacity: value, duration: dur, ease: RISE_EASE }, at);
  }

  function restoreLines(t, cur, j) {
    for (let i = 1; i < n; i++) setLine(t, cur, j, i, lineAlpha, 0, PANEL_OUT);
  }

  // A label can have several lines: park each one below the whole label, not just one line down.
  function parkLabel(i, el) {
    return MASK_PARK * el.parentNode.childElementCount;
  }

  function showPanel(t, L, at) {
    L.shown = true;
    t.call(setPanelLive, [L, true], at);
    t.to(L.labels, { yPercent: parkLabel, duration: LABEL_DUR, ease: RISE_EASE, stagger: 0.03, force3D: true }, at);
    t.to(L.words, { yPercent: 0, duration: PANEL_IN, ease: SPREAD_EASE, stagger: WORD_STAGGER, force3D: true }, at + 0.18);
    t.to(L.thumb, { scale: 1, duration: PANEL_IN, ease: RISE_EASE, force3D: true }, at + 0.2);
    t.to([L.nav, L.close], { opacity: 1, duration: PANEL_IN * 0.6, ease: SPREAD_EASE }, at + 0.44);
  }

  function hidePanel(t, L, at) {
    L.shown = false;
    t.call(setPanelLive, [L, false], at);
    t.to([L.nav, L.close], { opacity: 0, duration: PANEL_OUT, ease: RISE_EASE }, at);
    t.to(L.words, { yPercent: -WORD_PARK, duration: PANEL_OUT + 0.1, ease: RISE_EASE, stagger: WORD_STAGGER * 0.5, force3D: true }, at);
    t.to(L.thumb, { scale: 0, duration: PANEL_OUT + 0.1, ease: RISE_EASE, force3D: true }, at);
    t.set(L.words, { yPercent: WORD_PARK }, at + PANEL_OUT + 0.1 + WORD_STAGGER * 0.5 * L.words.length);
    t.to(L.labels, { yPercent: 0, duration: LABEL_DUR, ease: SPREAD_EASE, stagger: 0.03, force3D: true }, at + 0.2);
  }

  function settlePanels(t, cur, exp, at) {
    layers.forEach(function (L, j) {
      if (j === exp && !L.shown) showPanel(t, L, at);
      if (j !== exp && L.shown) hidePanel(t, L, 0);
    });
  }

  // Back to the resting look, instantly (used for the chapter that was just replaced).
  function restLayer(L) {
    const vars = { zIndex: 1 };
    for (let i = 0; i < n; i++) { vars[cornerVar(i, 'a')] = 0; vars[cornerVar(i, 'b')] = 0; }
    gsap.set(L.el, vars);
    gsap.set(L.media, { scale: 1 });
    gsap.set(L.words, { yPercent: WORD_PARK });
    gsap.set(L.thumb, { scale: 0, force3D: true });
    gsap.set([L.nav, L.close], { opacity: 0 });
    gsap.set(L.labels, { yPercent: 0, y: 0 });
    gsap.set(L.lines.slice(1), { opacity: lineAlpha });
    L.shown = false;
    setPanelLive(L, false);
  }

  // Previous / next while a chapter is open: the new photo grows from nothing to fill the page,
  // the old words slide up and out while the new ones come up from below, the round photo grows over the old one.
  function buildStep(c, k) {
    const t = gsap.timeline();
    const A = layers[c];
    const B = layers[k];
    const open = { zIndex: ++zTop };
    for (let i = 0; i < n; i++) { open[cornerVar(i, 'a')] = 1; open[cornerVar(i, 'b')] = 1; }
    gsap.set(B.el, open);
    gsap.set(B.media, { scale: 0, transformOrigin: '50% 50%' });
    gsap.set(B.lines.slice(1), { opacity: 0 });
    gsap.set(B.labels, { yPercent: parkLabel });
    gsap.set(B.words, { yPercent: WORD_PARK });
    gsap.set(B.thumb, { scale: 0, force3D: true });
    gsap.set([B.nav, B.close], { opacity: 1 });
    gsap.set([A.nav, A.close], { opacity: 0 });
    A.shown = false;
    B.shown = true;
    setPanelLive(A, false);
    setPanelLive(B, true);
    t.to(B.media, { scale: 1, duration: STEP_DUR, ease: RISE_EASE, force3D: true }, 0);
    t.to(A.words, { yPercent: -WORD_PARK, duration: 0.5, ease: RISE_EASE, stagger: WORD_STAGGER, force3D: true }, 0);
    t.to(B.thumb, { scale: 1, duration: STEP_DUR * 0.85, ease: RISE_EASE, force3D: true }, 0.1);
    t.to(B.words, { yPercent: 0, duration: PANEL_IN, ease: SPREAD_EASE, stagger: WORD_STAGGER, force3D: true }, STEP_DUR * 0.45);
    t.call(restLayer, [A], STEP_DUR + 0.05);
    return t;
  }

  function buildHover(cur, to, dir) {
    const t = gsap.timeline();
    let dropped = false;
    layers.forEach(function (L, j) {
      for (let i = 0; i < n; i++) {
        if (desiredUp(j, i, -1, to)) continue;
        if (addColumn(t, cur, j, i, 0, 0, dir > 0 ? 'b' : 'a', RISE_EASE, dropDur)) dropped = true;
      }
    });
    if (to >= 0) {
      const at = dropped ? HANDOVER : 0;
      raise(t, to, at);
      addColumn(t, cur, to, to, 1, at, dir > 0 ? 'a' : 'b', RISE_EASE, duration);
    }
    layers.forEach(function (L, j) { restoreLines(t, cur, j); });
    settlePanels(t, cur, -1, 0);
    return t;
  }

  function buildExpand(cur, c) {
    const t = gsap.timeline();
    const cUp = cur.col(c, c, 'a') === 1 && cur.col(c, c, 'b') === 1;
    const starts = [];
    let last = 0;
    raise(t, c, 0);
    for (let i = 0; i < n; i++) {
      const d = Math.abs(i - c);
      starts[i] = (cUp ? Math.max(0, d - 1) : d) * stagger;
      const lead = i === c ? null : (i > c ? 'a' : 'b');
      if (addColumn(t, cur, c, i, 1, starts[i], lead, SPREAD_EASE, spreadDur)) last = Math.max(last, starts[i]);
    }
    for (let i = 1; i < n; i++) {
      setLine(t, cur, c, i, 0, Math.max(starts[i - 1], starts[i]) + CORNER_LAG + spreadDur * LINE_HOLD, LINE_FADE);
    }
    layers.forEach(function (L, j) {
      if (j === c) return;
      for (let i = 0; i < n; i++) addColumn(t, cur, j, i, 0, 0, null, RISE_EASE, dropDur);
      restoreLines(t, cur, j);
    });
    settlePanels(t, cur, c, PANEL_AT + last * 0.5);
    return t;
  }

  function buildCollapse(cur, c, k, toward) {
    const t = gsap.timeline();
    let maxD = 0;
    for (let i = 0; i < n; i++) maxD = Math.max(maxD, Math.abs(i - toward));
    settlePanels(t, cur, -1, 0);
    layers.forEach(function (L, j) { restoreLines(t, cur, j); });
    for (let i = 0; i < n; i++) {
      if (i === k && k === c) {
        addColumn(t, cur, c, i, 1, 0, null, RISE_EASE, duration);
        continue;
      }
      const d = Math.abs(i - toward);
      const lead = i === toward ? null : (i > toward ? 'b' : 'a');
      addColumn(t, cur, c, i, 0, DROP_DELAY + (maxD - d) * closeStagger, lead, RISE_EASE, closeDur);
    }
    layers.forEach(function (L, j) {
      if (j === c || j === k) return;
      for (let i = 0; i < n; i++) addColumn(t, cur, j, i, 0, 0, null, RISE_EASE, dropDur);
    });
    if (k >= 0 && k !== c) {
      const at = DROP_DELAY + maxD * closeStagger;
      raise(t, k, at);
      addColumn(t, cur, k, k, 1, at, null, RISE_EASE, duration);
    }
    return t;
  }

  function go(build) {
    if (tl) tl.kill();
    landing = -2;
    tl = build(liveCur);
    if (reduce.matches) tl.timeScale(20);
    return tl;
  }

  function step(delta, keyboard) {
    const c = expanded;
    if (c < 0 || n < 2 || landing > -2) return;
    if (tl) tl.progress(1);
    const k = (c + delta + n) % n;
    expanded = k;
    syncAria();
    go(function () { return buildStep(c, k); });
    if (keyboard) (delta > 0 ? layers[k].next : layers[k].prev).focus({ preventScroll: true });
  }

  function expand(i, focusClose) {
    if (i < 0 || i >= n) return;
    expanded = i;
    syncAria();
    go(function (cur) { return buildExpand(cur, i); });
    if (focusClose) tl.call(function () { layers[i].close.focus({ preventScroll: true }); }, null, PANEL_AT + stagger * n);
  }

  function collapse(k, toward) {
    const c = expanded;
    if (c < 0) return;
    expanded = -1;
    syncAria();
    go(function (cur) { return buildCollapse(cur, c, k, toward < 0 ? c : toward); });
    landing = k;
    tl.eventCallback('onComplete', onCollapseLanded);
  }

  // A collapse keeps its direction: hovers that arrive mid-collapse are held and replayed once it lands.
  function onCollapseLanded() {
    const from = landing;
    landing = -2;
    if (hoverCol === from) return;
    if (trigger === 'hover' && hoverCol >= 0) { expand(hoverCol, false); return; }
    const dir = hoverCol >= 0 && from >= 0 ? (hoverCol > from ? 1 : -1) : 1;
    const to = hoverCol;
    go(function (cur) { return buildHover(cur, to, dir); });
  }

  function changeHover(i, x) {
    const prev = hoverCol;
    hoverCol = i;
    syncHover();
    if (landing > -2) return;
    if (trigger === 'hover') {
      if (expanded !== i) expand(i, false);
      return;
    }
    if (expanded >= 0) return;
    const dir = prev >= 0 ? (i > prev ? 1 : -1) : sideOfCenter(i, x);
    go(function (cur) { return buildHover(cur, i, dir); });
  }

  function leave(x) {
    const prev = hoverCol;
    if (prev < 0) return;
    hoverCol = -1;
    syncHover();
    if (landing > -2) return;
    if (expanded >= 0) {
      if (trigger === 'hover') collapse(-1, prev);
      return;
    }
    const dir = -sideOfCenter(prev, x);
    go(function (cur) { return buildHover(cur, -1, dir); });
  }

  function resetRest() {
    layers.forEach(restLayer);
    zTop = 1;
  }

  // --- 7. Event listeners ---
  function onPointerDown(e) {
    lastPointer = e.pointerType || 'mouse';
  }

  // Frosted "Explore" pill that follows the mouse over the columns.
  const cursor = makeEl('div', 'cg_cursor', container);
  cursor.setAttribute('aria-hidden', 'true');
  const cursorText = makeEl('span', 'cg_pill_text', cursor);
  cursor.insertAdjacentHTML('beforeend', PILL_ARROW_SVG);
  const cursorX = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3.out' });
  const cursorY = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3.out' });
  let cursorPlaced = false;

  function moveCursor(e) {
    const r = container.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (!cursorPlaced) {
      gsap.set(cursor, { x: x, y: y });
      cursorPlaced = true;
    }
    cursorX(x);
    cursorY(y);
  }

  function onPointerMove(e) {
    if (e.pointerType === 'touch') return;
    lastPointer = e.pointerType || 'mouse';
    pointerInside = true;
    moveCursor(e);
    const i = colFromX(e.clientX);
    if (i !== hoverCol) changeHover(i, e.clientX);
  }

  function onPointerLeave(e) {
    cursorPlaced = false;
    if (e.pointerType === 'touch') return;
    pointerInside = false;
    leave(e.clientX);
  }

  function onColClick(i, e) {
    const keyboard = e.detail === 0;
    const touch = !keyboard && lastPointer === 'touch';
    if (expanded >= 0) {
      if (touch) collapse(-1, i);
      else collapse(i, i);
      return;
    }
    if (trigger === 'hover' && !touch && !keyboard) return;
    expand(i, keyboard);
  }

  function onColFocus(i) {
    if (i !== hoverCol && !pointerInside && cols[i].matches(':focus-visible')) changeHover(i, null);
  }

  function onFocusOut(e) {
    if (pointerInside || container.contains(e.relatedTarget)) return;
    leave(null);
  }

  function closeFromPanel(e) {
    const c = expanded;
    if (c < 0) return;
    const keyboard = !e || e.detail === 0 || e.key === 'Escape';
    if (keyboard) {
      hoverCol = c;
      collapse(c, c);
      cols[c].focus({ preventScroll: true });
      return;
    }
    if (lastPointer === 'touch') collapse(-1, c);
    else collapse(hoverCol, hoverCol >= 0 ? hoverCol : c);
  }

  function onKeyDown(e) {
    if (expanded < 0) return;
    if (e.key === 'Escape') closeFromPanel(e);
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1, true); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1, true); }
  }

  buildColumns();
  buildLayers();

  let pin = null;
  if (hold > 0 && container.parentNode) {
    pin = document.createElement('div');
    pin.className = 'cg_pin';
    pin.style.setProperty('--cg-hold', String(hold));
    container.parentNode.insertBefore(pin, container);
    pin.appendChild(container);
  }

  const colHandlers = cols.map(function (btn, i) {
    const onClick = function (e) { onColClick(i, e); };
    const onFocus = function () { onColFocus(i); };
    btn.addEventListener('click', onClick);
    btn.addEventListener('focus', onFocus);
    return { btn: btn, onClick: onClick, onFocus: onFocus };
  });
  layers.forEach(function (L) {
    L.close.addEventListener('click', closeFromPanel);
    L.onPrev = function (e) { step(-1, e.detail === 0); };
    L.onNext = function (e) { step(1, e.detail === 0); };
    L.prev.addEventListener('click', L.onPrev);
    L.next.addEventListener('click', L.onNext);
  });
  container.addEventListener('pointerdown', onPointerDown);
  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerleave', onPointerLeave);
  container.addEventListener('focusout', onFocusOut);
  container.addEventListener('keydown', onKeyDown);

  // --- 8. Initial DOM state ---
  resetRest();
  container.classList.add('is-ready');
  // data-anm-open="2" on the section: load with chapter 2 already open (handy for reviewing the opened look).
  const openAt = Math.trunc(toNumber(ds.anmOpen, 0));
  if (openAt >= 1 && openAt <= n) expand(openAt - 1, false);

  // --- 10. Public API ---
  function kill() {
    colHandlers.forEach(function (h) {
      h.btn.removeEventListener('click', h.onClick);
      h.btn.removeEventListener('focus', h.onFocus);
    });
    container.removeEventListener('pointerdown', onPointerDown);
    container.removeEventListener('pointermove', onPointerMove);
    container.removeEventListener('pointerleave', onPointerLeave);
    container.removeEventListener('focusout', onFocusOut);
    container.removeEventListener('keydown', onKeyDown);
    layers.forEach(function (L) {
      L.prev.removeEventListener('click', L.onPrev);
      L.next.removeEventListener('click', L.onNext);
    });
    if (tl) tl.kill();
    cursor.remove();
    if (pin) { pin.parentNode.insertBefore(container, pin); pin.remove(); }
    colsWrap.innerHTML = '';
    layersWrap.innerHTML = '';
    container.style.removeProperty('--cg-cols');
    container.classList.remove('is-ready', 'is-expanded');
  }

  return {
    el: container,
    expand: function (i) { expand(i, false); },
    next: function () { step(1, false); },
    prev: function () { step(-1, false); },
    collapse: function () { hoverCol = -1; collapse(-1, -1); },
    kill: kill,
  };
}
