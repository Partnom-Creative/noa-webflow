// Preview card for the outside links in a story: shows on hover, and on keyboard focus.
// The titles, texts and images come from link-previews.json, made by scripts/link-previews.mjs. It is loaded
// the first time a link is hovered. A link that is not in there gets the site name and address only.
const GAP = 8;
const EDGE = 16;
const NAV = 96; // space the fixed nav takes at the top

export function initLinkPreviews(body) {
  if (!matchMedia('(hover: hover)').matches) return;
  const links = [...body.querySelectorAll('a[href^="http"]')].filter((a) => a.hostname !== location.hostname);
  if (!links.length) return;

  const card = document.createElement('div');
  card.className = 'sy_preview';
  card.setAttribute('aria-hidden', 'true');
  body.parentElement.append(card);

  let data;
  const load = () => (data ||= import('./link-previews.json').then((m) => m.default, () => ({})));

  const add = (parent, tag, name, text) => {
    const el = document.createElement(tag);
    el.className = name;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  };

  function fill(link, info) {
    card.replaceChildren();
    if (info?.i) {
      const img = add(card, 'img', 'sy_preview_img');
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.onerror = () => img.remove();
      img.src = info.i;
    }
    const text = add(card, 'div', 'sy_preview_text');
    const site = link.hostname.replace(/^www\./, '');
    if (info) {
      add(text, 'div', 'sy_preview_site', site);
      add(text, 'div', 'sy_preview_title', info.t);
      if (info.d) add(text, 'div', 'sy_preview_desc', info.d);
    } else {
      add(text, 'div', 'sy_preview_title', site);
      let path = link.pathname;
      try { path = decodeURIComponent(path); } catch { /* keep it as it is */ }
      if (path !== '/') add(text, 'div', 'sy_preview_desc', path);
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
