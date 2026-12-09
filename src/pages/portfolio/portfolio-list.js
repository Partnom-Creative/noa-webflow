// Portfolio list: every portfolio company from the CMS, filtered by vertical, shown as a list or a grid.
// A vanilla port of Annnimate's Flip Filter (React + GSAP Flip):
//   - Clicking a vertical flies every row/card to its new spot with Flip. The delay of each one comes from how far
//     it travels, so the farthest move last. Rows that drop out of the filter just fade, fast.
//   - One pill element moves between the filter buttons (and one between the view buttons), so the marker can't
//     drift out of sync with the active state.
//   - The result count rolls digit by digit. Hovering or focusing a filter previews its count.
//   - Grid <-> list is one set of items laid out twice in CSS. Only the image, name and stats morph; the row box
//     itself takes its new shape instantly.
//
// Counts come from the CMS items on the page, so they always match what is published.
//
// Markup lives in the Designer (Portfolio page):
//   [data-anm-flip-filter]                 root (.pf_list_wrap). Optional: data-default-view="list" | "grid"
//     [data-anm-ffg-bar]                     empty; the filters, result count and view toggle are built in here
//     [data-anm-ffg-cols]                    the Company / Info / Stats header (list view only)
//     [data-anm-ffg-list]                    the Collection List's list (Portfolio, all items)
//       [data-anm-ffg-item][data-category]   each item; data-category = the Vertical option
//         a.pf_list_link                       Website link
//           .pf_list_name, [data-anm-ffg-media] > img, .pf_list_desc, .pf_list_stats > .pf_list_stat (HQ, vertical, year)
import { gsap, CustomEase } from '../../lib/gsap-global.js';
import { Flip as BundledFlip } from 'gsap/Flip';

const Flip = window.Flip || BundledFlip;

// Vertical order for the tabs (the home page's four I's). Any other value found in the CMS is added after these.
const VERTICAL_ORDER = ['input', 'infrastructure', 'intelligence', 'impossible'];

const HIDDEN = 'is-ffg-hidden';
const GRID = 'is-grid';
const MORPH = 'is-morphing';
const ACTIVE = 'is-active';

const DURATION = 0.36;
const EASE = 'annnimateInOut';
const STAGGER = 0.09;           // maximum spread across moving items, ordered by distance
const FADE = 0.15;              // filtered-out items
const ENTER_SCALE = 1.04;
const ENTER_STAGGER = 0.025;
const PILL_DUR = 0.32;
const DIGIT_DUR = 0.35;
const VIEW_DUR = DURATION * 2;  // every item morphs on the same clock
const VIEW_STAGGER = 0.02;
const VIEW_PROPS = 'borderRadius,fontSize,lineHeight,letterSpacing';

let easesReady = false;
function ensureEases() {
  if (easesReady || !gsap) return;
  gsap.registerPlugin(Flip, CustomEase);
  if (CustomEase) {
    CustomEase.create('annnimate', 'M0,0 C0.3,0.9 0.1,1 1,1');
    CustomEase.create('annnimateInOut', 'M0,0 C0.7,0 0.16,1 1,1');
  }
  easesReady = true;
}

const slug = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pad = (n) => String(n).padStart(2, '0');

// --- Rolling count (position from the digit, never a measured pixel offset) ---
function buildDigit(ch) {
  const wrap = document.createElement('span');
  wrap.className = 'pf_list_digit';
  const roller = document.createElement('span');
  roller.className = 'pf_list_digit_roller';
  for (let d = 0; d <= 9; d += 1) {
    const s = document.createElement('span');
    s.textContent = String(d);
    roller.appendChild(s);
  }
  wrap.appendChild(roller);
  wrap.dataset.digit = ch;
  gsap.set(roller, { yPercent: -parseInt(ch, 10) * 10 });
  return wrap;
}

function setCount(el, value) {
  el.textContent = '';
  String(value).split('').forEach((ch) => el.appendChild(buildDigit(ch)));
}

function rollCount(el, value) {
  const digits = String(value).split('');
  const cols = Array.from(el.querySelectorAll('.pf_list_digit'));
  if (cols.length !== digits.length) { setCount(el, value); return; }
  cols.forEach((col, i) => {
    if (col.dataset.digit === digits[i]) return;
    col.dataset.digit = digits[i];
    gsap.to(col.firstChild, {
      yPercent: -parseInt(digits[i], 10) * 10, duration: DIGIT_DUR, ease: EASE, overwrite: true,
    });
  });
}

const ICON_GRID = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="1.75" y="1.75" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="9.25" y="1.75" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="1.75" y="9.25" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="9.25" y="9.25" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/></svg>';
const ICON_LIST = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

function initOne(root) {
  if (root.dataset.ffgReady) return;
  const bar = root.querySelector('[data-anm-ffg-bar]');
  const list = root.querySelector('[data-anm-ffg-list]');
  if (!bar || !list) return;
  root.dataset.ffgReady = 'true';

  const items = Array.from(list.querySelectorAll('[data-anm-ffg-item]'));
  if (!items.length) return;

  // Each item's vertical: the bound attribute, or the vertical stat's text as a fallback.
  const data = items.map((item) => {
    const label = (item.getAttribute('data-category') || item.querySelector('[data-anm-ffg-vertical]')?.textContent || '').trim();
    const key = slug(label);
    item.dataset.category = key;
    const link = item.querySelector('a');
    if (link) {
      const href = link.getAttribute('href') || '';
      if (/^https?:/i.test(href)) { link.target = '_blank'; link.rel = 'noopener'; }
      else if (!href || href === '#') link.removeAttribute('href');
    }
    return {
      item,
      key,
      label,
      media: item.querySelector('[data-anm-ffg-media]'),
      name: item.querySelector('.pf_list_name'),
      desc: item.querySelector('.pf_list_desc'),
      stats: item.querySelector('.pf_list_stats'),
    };
  });

  // Filters: All + every vertical found, in the house order.
  const found = new Map();
  data.forEach((d) => { if (d.key && !found.has(d.key)) found.set(d.key, d.label); });
  const keys = Array.from(found.keys()).sort((a, b) => {
    const ia = VERTICAL_ORDER.indexOf(a), ib = VERTICAL_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });
  const filters = [{ key: 'all', label: 'All' }, ...keys.map((k) => ({ key: k, label: found.get(k) }))];
  const countFor = (key) => (key === 'all' ? data.length : data.filter((d) => d.key === key).length);

  // --- Build the bar ---
  bar.innerHTML = '';
  const group = document.createElement('div');
  group.className = 'pf_list_filters';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Filter portfolio by vertical');
  const pill = document.createElement('span');
  pill.className = 'pf_list_pill';
  pill.setAttribute('aria-hidden', 'true');
  const filterBtns = filters.map((f) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pf_list_filter';
    b.dataset.filter = f.key;
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<span class="pf_list_filter_label"></span><span class="pf_list_filter_count">${pad(countFor(f.key))}</span>`;
    b.firstChild.textContent = f.label;
    group.appendChild(b);
    return b;
  });

  const side = document.createElement('div');
  side.className = 'pf_list_side';
  const result = document.createElement('p');
  result.className = 'pf_list_result';
  result.setAttribute('aria-hidden', 'true');
  result.innerHTML = '<span class="pf_list_result_num"></span><span class="pf_list_result_label">Companies</span>';
  const countEl = result.firstChild;

  const view = document.createElement('div');
  view.className = 'pf_list_view';
  view.setAttribute('role', 'group');
  view.setAttribute('aria-label', 'View mode');
  const viewPill = document.createElement('span');
  viewPill.className = 'pf_list_view_pill';
  viewPill.setAttribute('aria-hidden', 'true');
  const viewBtns = [['grid', 'Grid view', ICON_GRID], ['list', 'List view', ICON_LIST]].map(([mode, label, icon]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pf_list_view_btn';
    b.dataset.view = mode;
    b.setAttribute('aria-label', label);
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = icon;
    view.appendChild(b);
    return b;
  });
  side.append(result, view);

  const status = document.createElement('p');
  status.className = 'pf_list_sr';
  status.setAttribute('aria-live', 'polite');
  bar.append(group, side, status);

  // --- State ---
  let activeFilter = 'all';
  let viewMode = root.dataset.defaultView === 'grid' ? 'grid' : 'list';
  let viewTl = null;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visible = (d) => !d.item.classList.contains(HIDDEN);
  const matches = (d, key) => key === 'all' || d.key === key;

  function markActive(btns, attr, value) {
    btns.forEach((b) => {
      const on = b.dataset[attr] === value;
      b.classList.toggle(ACTIVE, on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // The pill moves into the new button; Flip animates the gap it crossed.
  function flipPill(node, btn) {
    if (!btn || node.parentElement === btn) return;
    if (!node.parentElement) { btn.prepend(node); return; }
    const state = Flip.getState(node);
    btn.prepend(node);
    Flip.from(state, { duration: PILL_DUR, ease: EASE, absolute: true });
  }

  function renderCount(key, instant) {
    const v = pad(countFor(key));
    if (instant) setCount(countEl, v); else rollCount(countEl, v);
  }

  // Delay = how far each item actually travels, so near-still items move first and the farthest last.
  function delaysByDistance(ds, oldRects) {
    const dist = new Map();
    let max = 1;
    ds.forEach((d) => {
      const o = oldRects.get(d.item);
      if (!o) return;
      const n = d.item.getBoundingClientRect();
      const dd = Math.hypot(n.left + n.width / 2 - (o.left + o.width / 2), n.top + n.height / 2 - (o.top + o.height / 2));
      dist.set(d.item, dd);
      if (dd > max) max = dd;
    });
    const out = new Map();
    dist.forEach((v, el) => out.set(el, (v / max) * STAGGER));
    return out;
  }

  function applyFilter(key, instant) {
    if (key === activeFilter && !instant) return;
    activeFilter = key;
    markActive(filterBtns, 'filter', key);
    flipPill(pill, filterBtns.find((b) => b.dataset.filter === key));
    renderCount(key, instant);
    status.textContent = `Showing ${countFor(key)} of ${data.length} companies`;

    if (instant) {
      data.forEach((d) => d.item.classList.toggle(HIDDEN, !matches(d, key)));
      return;
    }

    const was = new Map(data.map((d) => [d.item, visible(d)]));
    const oldRects = new Map();
    data.forEach((d) => { if (was.get(d.item)) oldRects.set(d.item, d.item.getBoundingClientRect()); });
    // One Flip per item: a function stagger isn't honoured by Flip, so each item's delay is its timeline position.
    const states = new Map(data.map((d) => [d.item, Flip.getState(d.item)]));

    data.forEach((d) => d.item.classList.toggle(HIDDEN, !matches(d, key)));

    const survivors = data.filter((d) => was.get(d.item) && matches(d, key));
    const delays = delaysByDistance(survivors, oldRects);
    const master = gsap.timeline();
    data.forEach((d) => {
      const now = matches(d, key);
      if (!was.get(d.item) && !now) return;
      master.add(Flip.from(states.get(d.item), {
        duration: DURATION,
        ease: EASE,
        absoluteOnLeave: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: ENTER_SCALE }, {
          opacity: 1, scale: 1, duration: DURATION * 1.3, ease: EASE, stagger: ENTER_STAGGER, overwrite: 'auto',
        }),
        onLeave: (els) => gsap.to(els, { opacity: 0, duration: FADE, ease: EASE, overwrite: 'auto' }),
      }), delays.get(d.item) || 0);
    });
  }

  // Grid <-> list: the image, name and stats morph; the description fades (it only shows in the list).
  function setView(mode, instant) {
    if (mode === viewMode && !instant) return;
    viewMode = mode;
    markActive(viewBtns, 'view', mode);
    flipPill(viewPill, viewBtns.find((b) => b.dataset.view === mode));

    const toGrid = mode === 'grid';
    if (instant) {
      root.classList.toggle(GRID, toGrid);
      return;
    }

    const shown = data.filter(visible);
    if (viewTl) { viewTl.progress(1).kill(); viewTl = null; }
    const parts = [];
    shown.forEach((d) => [d.media, d.name, d.stats].forEach((p) => p && parts.push(p)));
    gsap.killTweensOf(parts);
    root.classList.add(MORPH);

    const states = shown.map((d) => Flip.getState([d.media, d.name, d.stats].filter(Boolean), { props: VIEW_PROPS }));
    root.classList.toggle(GRID, toGrid);

    const master = gsap.timeline({
      onComplete: () => { viewTl = null; root.classList.remove(MORPH); },
    });
    viewTl = master;
    shown.forEach((d, i) => {
      master.add(Flip.from(states[i], { duration: VIEW_DUR, ease: EASE, props: VIEW_PROPS }), i * VIEW_STAGGER);
      if (!toGrid && d.desc) {
        master.fromTo(d.desc, { opacity: 0, y: 12 }, {
          opacity: 1, y: 0, duration: VIEW_DUR, ease: EASE, clearProps: 'opacity,transform',
        }, i * VIEW_STAGGER + VIEW_DUR * 0.35);
      }
    });
    const head = root.querySelector('[data-anm-ffg-cols]');
    if (head && !toGrid) master.fromTo(head, { opacity: 0 }, { opacity: 1, duration: VIEW_DUR, ease: EASE, clearProps: 'opacity' }, 0);
  }

  filterBtns.forEach((b) => {
    b.addEventListener('click', () => applyFilter(b.dataset.filter, reduce));
    // Hover or focus previews how many the filter would show.
    const preview = () => renderCount(b.dataset.filter);
    const back = () => renderCount(activeFilter);
    b.addEventListener('pointerenter', preview);
    b.addEventListener('focus', preview);
    b.addEventListener('pointerleave', back);
    b.addEventListener('blur', back);
  });
  viewBtns.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view, reduce)));

  // A resize landing mid-animation must not strand an item half-faded.
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (viewTl) { viewTl.progress(1).kill(); viewTl = null; }
      root.classList.remove(MORPH);
      data.forEach((d) => {
        gsap.killTweensOf(d.item);
        gsap.set(d.item, { clearProps: 'transform,opacity,position,top,left,width,height' });
      });
    }, 150);
  });

  applyFilter('all', true);
  setView(viewMode, true);
  root.classList.add('is-ffg-ready');
}

export function initPortfolioLists() {
  if (!gsap) return;
  ensureEases();
  document.querySelectorAll('[data-anm-flip-filter]').forEach(initOne);
}
