// Portfolio list: every portfolio company from the CMS, filtered by vertical, shown as a list or a grid.
// A vanilla port of Annnimate's Flip Filter (React + GSAP Flip):
//   - Clicking a vertical flies every row/card to its new spot with Flip. The delay of each one comes from how far
//     it travels, so the farthest move last. Rows that drop out of the filter just fade, fast.
//   - One dark pill moves between the filter tabs, so the marker can't drift out of sync with the active state.
//   - Tabs and the list / grid icons follow the Figma (Web Dev - Fund III, node 94:2379).
//   - List <-> grid is one set of items laid out twice in CSS (rows, or a wall of logo cells). The switch is a
//     staggered out / in, not a morph.
//
// Counts come from the CMS items on the page, so they always match what is published.
//
// Markup lives in the Designer (Portfolio page):
//   [data-anm-flip-filter]                 root (.pf_list_wrap). Optional: data-default-view="list" | "grid",
//                                          data-ffg-label (filter group's aria-label), data-ffg-noun (status text)
//   The Team page (src/pages/team) reuses this list with its own rows (tl_*), and so does the Stories page
//   (src/pages/stories/list.js, sl_*), which passes options; see initPortfolioLists at the end.
//     [data-anm-ffg-bar]                     empty; the filter tabs and the list / grid toggle are built in here
//     [data-anm-ffg-cols]                    the Company / Info / Stats header (list view only)
//     [data-anm-ffg-list]                    the Collection List's list (Portfolio, all items)
//       [data-anm-ffg-item][data-category]   each item; data-category = the Vertical option
//         a.pf_list_link[data-anm-ffg-slug]    opens /case-studies/<slug>; the attribute is bound to Slug (Webflow's
//                                              own "Collection page" link comes out as # on this list)
//           .pf_list_name, [data-anm-ffg-media] > img, .pf_list_desc, .pf_list_stats > .pf_list_stat (HQ, vertical, year),
//           img.pf_list_logo (Logo field; only shown in the grid)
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
const PILL_DUR = 0.45;
const VIEW_OUT = 0.3;           // each row / cell lifting out
const VIEW_OUT_STAGGER = 0.03;
const VIEW_IN = 0.6;            // each row / cell coming in
const VIEW_IN_STAGGER = 0.045;
const VIEW_SHIFT = 24;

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

// Icons as in Figma: three stacked bars (list) and a 2x2 of rounded squares (grid). Built from spans so CSS
// sets their colour: obsidian when active, mist when not.
const ICON_GRID = '<span class="pf_list_icon is-grid" aria-hidden="true"><span></span><span></span><span></span><span></span></span>';
const ICON_LIST = '<span class="pf_list_icon is-list" aria-hidden="true"><span></span><span></span><span></span></span>';

function initOne(root, { order = VERTICAL_ORDER, listParts, onView, onFilter }) {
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
      const page = (link.getAttribute('data-anm-ffg-slug') || '').trim();
      if (page) link.setAttribute('href', `/case-studies/${page}`);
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
    const ia = order.indexOf(a), ib = order.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });
  const filters = [{ key: 'all', label: 'All' }, ...keys.map((k) => ({ key: k, label: found.get(k) }))];
  const countFor = (key) => (key === 'all' ? data.length : data.filter((d) => d.key === key).length);

  // --- Build the bar ---
  bar.innerHTML = '';
  const group = document.createElement('div');
  group.className = 'pf_list_filters';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', root.dataset.ffgLabel || 'Filter portfolio by vertical');
  const pill = document.createElement('span');
  pill.className = 'pf_list_pill';
  pill.setAttribute('aria-hidden', 'true');
  pill.innerHTML = '<span class="pf_list_pill_blob"></span>';
  const filterBtns = filters.map((f) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pf_list_filter';
    b.dataset.filter = f.key;
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<span class="pf_list_filter_label"></span><span class="pf_list_filter_count">${countFor(f.key)}</span>`;
    b.firstChild.textContent = f.label;
    group.appendChild(b);
    return b;
  });

  const view = document.createElement('div');
  view.className = 'pf_list_view';
  view.setAttribute('role', 'group');
  view.setAttribute('aria-label', 'View mode');
  const viewBtns = [['list', 'List view', ICON_LIST], ['grid', 'Grid view', ICON_GRID]].map(([mode, label, icon]) => {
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

  const status = document.createElement('p');
  status.className = 'pf_list_sr';
  status.setAttribute('aria-live', 'polite');
  bar.append(group, view, status);

  // --- State ---
  let activeFilter = 'all';
  let viewMode = root.dataset.defaultView === 'grid' ? 'grid' : 'list';
  let viewTl = null;
  let filterTl = null; // only used with "listParts"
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

  // The pill moves into the new tab; Flip animates the gap it crossed, while its inner blob squishes
  // (wider and flatter) in flight and eases back to shape as it lands. No overshoot, no bounce.
  function flipPill(node, btn) {
    if (!btn || node.parentElement === btn) return;
    if (!node.parentElement || reduce) { btn.prepend(node); return; }
    const blob = node.firstChild;
    const from = node.getBoundingClientRect();
    const state = Flip.getState(node);
    btn.prepend(node);
    const to = node.getBoundingClientRect();
    Flip.from(state, { duration: PILL_DUR, ease: EASE, absolute: true });
    // Squish harder the further it travels.
    const k = Math.min(1, Math.abs(to.left - from.left) / 320);
    gsap.killTweensOf(blob);
    gsap.timeline()
      .to(blob, { scaleX: 1 + 0.14 * k, scaleY: 1 - 0.3 * k, duration: PILL_DUR * 0.4, ease: 'power2.out' })
      .to(blob, { scaleX: 1, scaleY: 1, duration: PILL_DUR * 0.6, ease: 'power2.inOut', clearProps: 'transform' });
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

  // The "listParts" option (the Stories page). A transform on a list row would drag along the position: fixed image
  // inside it, so rows only fade and just their parts (the text) move. Grid cards move whole, as on the Portfolio.
  // The view change is the Portfolio's: out one after another, swap, in one by one. Filters: see filterRows.
  // It always applies the latest filter and view, so a click halfway through can't leave them out of step.
  function swapWithParts() {
    if (viewTl) viewTl.kill();
    finishFilter();
    const els = data.map((d) => d.item);
    const parts = els.flatMap(listParts);
    gsap.killTweensOf([...els, ...parts]);
    const onScreen = () => els.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.height && r.bottom > 0 && r.top < window.innerHeight;
    });
    const movers = (el) => (root.classList.contains(GRID) ? el : listParts(el));
    // These rows and cards are big, so few are on screen: spread them wider, or they would seem to move as one.
    const each = (n, base, spread) => Math.max(base, Math.min(spread / n, base * 3));

    const tl = gsap.timeline({ onComplete: () => { viewTl = null; } });
    viewTl = tl;
    const leaving = onScreen();
    const outEach = each(leaving.length || 1, VIEW_OUT_STAGGER, 0.25);
    leaving.forEach((el, i) => {
      tl.to(el, { opacity: 0, duration: VIEW_OUT, ease: 'power2.in' }, i * outEach);
      tl.to(movers(el), { y: -VIEW_SHIFT, duration: VIEW_OUT, ease: 'power2.in' }, i * outEach);
    });
    tl.add(() => {
      data.forEach((d) => d.item.classList.toggle(HIDDEN, !matches(d, activeFilter)));
      const grid = viewMode === 'grid';
      const viewChanged = root.classList.contains(GRID) !== grid;
      root.classList.toggle(GRID, grid);
      if (viewChanged) onView?.(viewMode);
      gsap.set([...els, ...parts], { clearProps: 'opacity,transform' });
      const entering = onScreen();
      const inEach = each(entering.length || 1, VIEW_IN_STAGGER, 0.6);
      const tin = gsap.timeline();
      entering.forEach((el, i) => {
        tin.fromTo(el, { opacity: 0 }, { opacity: 1, duration: VIEW_IN, ease: 'power3.out', clearProps: 'opacity' }, i * inEach);
        tin.fromTo(movers(el), { y: VIEW_SHIFT }, { y: 0, duration: VIEW_IN, ease: 'power3.out', clearProps: 'transform' }, i * inEach);
      });
      tl.add(tin);
    });
  }

  const LAYOUT_PROPS = 'position,top,left,width,height,margin,opacity,transform';

  // Jumps a running filter animation to its end and drops what it left on the items ("listParts" lists only).
  function finishFilter() {
    if (!filterTl) return;
    filterTl.progress(1).kill();
    filterTl = null;
    gsap.killTweensOf(data.map((d) => d.item));
    gsap.set(data.map((d) => d.item), { clearProps: LAYOUT_PROPS });
  }

  // The filter animation below (Flip) for the rows of a "listParts" list, with the same timing. Flip moves things
  // with transforms, which these rows can't have, so they travel with "top", and new rows scale through their parts,
  // around the middle of the row.
  function filterRows(key) {
    const old = new Map();
    data.forEach((d) => {
      if (!visible(d)) return;
      old.set(d.item, { rect: d.item.getBoundingClientRect(), opacity: +getComputedStyle(d.item).opacity });
    });
    if (filterTl) filterTl.kill();
    const els = data.map((d) => d.item);
    const parts = els.flatMap(listParts);
    gsap.killTweensOf([...els, ...parts]);
    gsap.set(els, { clearProps: LAYOUT_PROPS });
    gsap.set(parts, { clearProps: 'transform,transformOrigin' });
    data.forEach((d) => d.item.classList.toggle(HIDDEN, !matches(d, key)));

    const staying = data.filter((d) => old.has(d.item) && matches(d, key));
    const entering = data.filter((d) => !old.has(d.item) && matches(d, key));
    const leaving = data.filter((d) => old.has(d.item) && !matches(d, key));

    // Read everything first, then write.
    const delays = delaysByDistance(staying, new Map(staying.map((d) => [d.item, old.get(d.item).rect])));
    const shift = new Map(staying.map((d) => [d.item, old.get(d.item).rect.top - d.item.getBoundingClientRect().top]));
    const origins = new Map();
    entering.forEach((d) => {
      const row = d.item.getBoundingClientRect();
      listParts(d.item).forEach((part) => {
        const b = part.getBoundingClientRect();
        origins.set(part, `${row.left + row.width / 2 - b.left}px ${row.top + row.height / 2 - b.top}px`);
      });
    });

    const tl = gsap.timeline({
      onComplete: () => {
        filterTl = null;
        leaving.forEach((d) => d.item.classList.add(HIDDEN));
        gsap.set(els, { clearProps: LAYOUT_PROPS });
        onFilter?.();
      },
    });
    filterTl = tl;

    // Rows that drop out stay where they were, out of the flow, and fade fast.
    leaving.forEach((d) => {
      const { rect } = old.get(d.item);
      d.item.classList.remove(HIDDEN);
      gsap.set(d.item, { position: 'absolute', top: 0, left: 0, width: rect.width, height: rect.height, margin: 0 });
    });
    const zero = leaving.map((d) => d.item.getBoundingClientRect());
    leaving.forEach((d, i) => {
      const { rect, opacity } = old.get(d.item);
      gsap.set(d.item, { top: rect.top - zero[i].top, left: rect.left - zero[i].left });
      tl.fromTo(d.item, { opacity }, { opacity: 0, duration: FADE, ease: EASE }, 0);
    });
    staying.forEach((d) => {
      tl.fromTo(d.item, { position: 'relative', top: shift.get(d.item), opacity: old.get(d.item).opacity }, {
        top: 0, opacity: 1, duration: DURATION, ease: EASE,
      }, delays.get(d.item) || 0);
    });
    entering.forEach((d) => {
      tl.fromTo(d.item, { opacity: 0 }, { opacity: 1, duration: DURATION * 1.3, ease: EASE }, 0);
      listParts(d.item).forEach((part) => {
        tl.fromTo(part, { scale: ENTER_SCALE, transformOrigin: origins.get(part) }, {
          scale: 1, duration: DURATION * 1.3, ease: EASE, clearProps: 'transform,transformOrigin',
        }, 0);
      });
    });
  }

  function applyFilter(key, instant) {
    if (key === activeFilter && !instant) return;
    activeFilter = key;
    markActive(filterBtns, 'filter', key);
    flipPill(pill, filterBtns.find((b) => b.dataset.filter === key));
    status.textContent = `Showing ${countFor(key)} of ${data.length} ${root.dataset.ffgNoun || 'companies'}`;

    if (instant) {
      data.forEach((d) => d.item.classList.toggle(HIDDEN, !matches(d, key)));
      return;
    }
    if (listParts) {
      if (viewTl) { swapWithParts(); return; } // mid view change: that one picks the new filter up
      if (viewMode !== 'grid') { filterRows(key); return; }
    }

    const was = new Map(data.map((d) => [d.item, visible(d)]));
    const oldRects = new Map();
    data.forEach((d) => { if (was.get(d.item)) oldRects.set(d.item, d.item.getBoundingClientRect()); });
    // One Flip per item: a function stagger isn't honoured by Flip, so each item's delay is its timeline position.
    const states = new Map(data.map((d) => [d.item, Flip.getState(d.item)]));

    data.forEach((d) => d.item.classList.toggle(HIDDEN, !matches(d, key)));

    const survivors = data.filter((d) => was.get(d.item) && matches(d, key));
    const delays = delaysByDistance(survivors, oldRects);
    const master = gsap.timeline({ onComplete: () => { if (filterTl === master) filterTl = null; onFilter?.(); } });
    if (listParts) filterTl = master;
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
  // List <-> grid (Figma 94:2463: the grid is a wall of logo cells). Nothing morphs: what is on screen lifts and
  // fades out one after another, the layout swaps, and the new rows / cells come in one by one.
  function setView(mode, instant) {
    if (mode === viewMode && !instant) return;
    viewMode = mode;
    markActive(viewBtns, 'view', mode);
    if (listParts && !instant) { swapWithParts(); return; }

    if (viewTl) { viewTl.kill(); viewTl = null; }
    const els = data.map((d) => d.item);
    const head = root.querySelector('[data-anm-ffg-cols]');
    const all = head ? [head, ...els] : els;
    gsap.killTweensOf(all);
    if (instant) {
      root.classList.toggle(GRID, mode === 'grid');
      gsap.set(all, { clearProps: 'opacity,transform' });
      root.classList.remove(MORPH);
      onView?.(mode);
      return;
    }

    const onScreen = () => data.filter(visible).map((d) => d.item).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > -40 && r.top < window.innerHeight + 40;
    });
    root.classList.add(MORPH);
    const leaving = onScreen();
    const tl = gsap.timeline({
      onComplete: () => {
        viewTl = null;
        root.classList.remove(MORPH);
        gsap.set(all, { clearProps: 'opacity,transform' });
      },
    });
    viewTl = tl;
    if (head) tl.to(head, { opacity: 0, duration: VIEW_OUT, ease: 'power2.in' }, 0);
    tl.to(leaving, {
      opacity: 0, y: -VIEW_SHIFT, duration: VIEW_OUT, ease: 'power2.in',
      stagger: { each: VIEW_OUT_STAGGER, from: 'start' },
    }, 0);
    tl.add(() => {
      root.classList.toggle(GRID, viewMode === 'grid');
      gsap.set(els, { clearProps: 'opacity,transform' });
      const entering = onScreen();
      gsap.set(entering, { opacity: 0, y: VIEW_SHIFT });
      const tin = gsap.timeline();
      tin.to(entering, {
        opacity: 1, y: 0, duration: VIEW_IN, ease: 'power3.out', stagger: VIEW_IN_STAGGER,
      }, 0);
      if (head && viewMode !== 'grid') tin.to(head, { opacity: 1, duration: VIEW_IN, ease: 'power2.out' }, 0);
      tl.add(tin);
    });
  }

  filterBtns.forEach((b) => {
    b.addEventListener('click', () => applyFilter(b.dataset.filter, reduce));
  });
  viewBtns.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view, reduce)));

  // A resize landing mid-animation must not strand an item half-faded.
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (viewTl) { viewTl.progress(1).kill(); viewTl = null; }
      finishFilter();
      root.classList.remove(MORPH);
      data.forEach((d) => {
        gsap.killTweensOf(d.item);
        gsap.set(d.item, { clearProps: 'transform,opacity,position,top,left,width,height' });
        if (listParts) {
          gsap.killTweensOf(listParts(d.item));
          gsap.set(listParts(d.item), { clearProps: 'transform' });
        }
      });
    }, 150);
  });

  applyFilter('all', true);
  setView(viewMode, true);
  root.classList.add('is-ffg-ready');
}

// Options, all optional (Portfolio and Team pass none):
//   order      tab order, as slugs; other values come after, alphabetically
//   listParts  (item) => elements: in the list, move only these and never the row itself (see swapWithParts, filterRows)
//   onView     called with 'list' or 'grid' once the layout has changed, and at the start
//   onFilter   called when a filter's animation has ended
export function initPortfolioLists(options = {}) {
  if (!gsap) return;
  ensureEases();
  document.querySelectorAll('[data-anm-flip-filter]').forEach((root) => initOne(root, options));
}
