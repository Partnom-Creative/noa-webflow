// Preview card for outside links: those in a story, and a company's website. Shows on hover, and on keyboard focus.
// The titles, texts and images come from link-previews.json, made by scripts/link-previews.mjs. It is loaded
// the first time a link is hovered. The card itself, [data-sy-preview], is an element on the Stories and
// Portfolio templates in Webflow: its whole look is set there, on the shared sy_preview classes. Here it only gets its content, its place and showing/hiding. A link that is not in there gets the site name and address only.
const GAP = 8;
const EDGE = 16;
const NAV = 96; // space the fixed nav takes at the top

const PARTS = { img: 'img', text: 'div', site: 'div', title: 'div', desc: 'div' };

export function initLinkPreviews(body) {
  const card = document.querySelector('[data-sy-preview]');
  if (!card) return;
  // Keep the empty parts with their classes, and take the sample content out.
  const parts = {};
  Object.entries(PARTS).forEach(([name, tag]) => {
    const sample = card.querySelector(`.sy_preview_${name}`);
    parts[name] = sample ? sample.cloneNode(false) : document.createElement(tag);
    parts[name].classList.add(`sy_preview_${name}`);
  });
  ['src', 'srcset', 'sizes', 'loading'].forEach((name) => parts.img.removeAttribute(name));
  card.replaceChildren();

  if (!matchMedia('(hover: hover)').matches) return;
  const links = [...body.querySelectorAll('a[href^="http"]')].filter((a) => a.hostname !== location.hostname);
  if (!links.length) return;

  let data;
  const load = () => (data ||= import('./link-previews.json').then((m) => m.default, () => ({})));

  const add = (parent, name, text) => {
    const el = parts[name].cloneNode(false);
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  };

  function fill(link, info) {
    card.replaceChildren();
    if (info?.i) {
      const img = add(card, 'img');
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.onerror = () => img.remove();
      img.src = info.i;
    }
    const text = add(card, 'text');
    const site = link.hostname.replace(/^www\./, '');
    if (info) {
      add(text, 'site', site);
      add(text, 'title', info.t);
      if (info.d) add(text, 'desc', info.d);
    } else {
      add(text, 'title', site);
      let path = link.pathname;
      try { path = decodeURIComponent(path); } catch { /* keep it as it is */ }
      if (path !== '/') add(text, 'desc', path);
    }
  }

  // Above the link, or below when there is no room. A link can run over two lines: use the hovered one.
  function place(link, y) {
    const lines = [...link.getClientRects()];
    const line = lines.find((r) => y >= r.top && y <= r.bottom) || lines[0];
    if (!line) return;
    const above = line.top - GAP - card.offsetHeight >= NAV || line.top > innerHeight - line.bottom + NAV;
    card.style.top = above ? 'auto' : `${line.bottom + GAP}px`;
    card.style.bottom = above ? `${innerHeight - line.top + GAP}px` : 'auto';
    const left = line.left + line.width / 2 - card.offsetWidth / 2;
    card.style.left = `${Math.max(EDGE, Math.min(left, document.documentElement.clientWidth - card.offsetWidth - EDGE))}px`;
  }

  let timer;
  let current = null;
  const hide = () => {
    clearTimeout(timer);
    current = null;
    card.classList.remove('is-active');
  };
  const show = (link, y) => {
    clearTimeout(timer);
    current = link;
    const ready = load();
    timer = setTimeout(async () => {
      const all = await ready;
      if (current !== link) return;
      fill(link, all[link.getAttribute('href').trim()]);
      place(link, y);
      card.classList.add('is-active');
    }, 150);
  };

  links.forEach((link) => {
    link.addEventListener('mouseenter', (e) => show(link, e.clientY));
    link.addEventListener('mouseleave', hide);
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) show(link); });
    link.addEventListener('blur', hide);
  });
  // Tabbing to a link can scroll the page: keep the card on that link. With the mouse, scrolling closes it.
  addEventListener('scroll', () => {
    if (current && current.matches(':focus-visible')) place(current);
    else hide();
  }, { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
}
