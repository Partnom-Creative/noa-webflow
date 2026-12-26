// Section links on the left of a story: a numbered list built from the headings in the Body rich text.
// Desktop: stays in view and marks the section being read. Tablet and mobile: sits above the text.
// Styles are in story.css (sy_toc*). Stories with fewer than two headings get no list.

const LINE = 140; // px from the top of the screen; a section is "being read" once its heading passes it

const clean = (el) => el.textContent.replace(/\s+/g, ' ').trim();

const slug = (text) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Stories don't all start at the same heading level: take the highest levels until there are two headings.
export function sectionHeadings(body) {
  const levels = [];
  for (const level of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']) {
    levels.push(level);
    const found = [...body.querySelectorAll(levels.join())];
    if (found.length > 1) return found;
  }
  return [];
}

export function initStoryToc(body) {
  const layout = body.closest('.sy_body_layout');
  const contain = layout?.parentElement;
  const heads = sectionHeadings(body);
  if (!contain || !heads.length) return;

  const nav = document.createElement('nav');
  nav.className = 'sy_toc';
  nav.setAttribute('aria-label', 'Sections in this story');
  const list = document.createElement('ol');
  list.className = 'sy_toc_list';
  nav.append(list);

  const links = heads.map((head, i) => {
    if (!head.id) {
      const base = slug(clean(head)) || `section-${i + 1}`;
      let id = base;
      for (let n = 2; document.getElementById(id); n += 1) id = `${base}-${n}`;
      head.id = id;
    }
    const item = document.createElement('li');
    item.className = 'sy_toc_item';
    const link = document.createElement('a');
    link.className = 'sy_toc_link';
    link.href = `#${head.id}`;
    const num = document.createElement('span');
    num.className = 'sy_toc_num';
    num.textContent = String(i + 1).padStart(2, '0');
    const text = document.createElement('span');
    text.className = 'sy_toc_text';
    text.textContent = clean(head);
    link.append(num, text);
    item.append(link);
    list.append(item);

    link.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation(); // Webflow has its own anchor scrolling on document
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      head.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
      head.tabIndex = -1;
      head.focus({ preventScroll: true });
      // replaceState, so the Back pill and the browser's back button still leave the story in one step
      history.replaceState(history.state, '', link.hash);
    });
    return link;
  });

  contain.classList.add('has-toc');
  layout.before(nav);

  let active = -2;
  const update = () => {
    let now = -1;
    heads.forEach((head, i) => { if (head.getBoundingClientRect().top <= LINE) now = i; });
    const end = document.documentElement.scrollHeight - innerHeight;
    if (end > 0 && scrollY >= end - 2) now = heads.length - 1;
    if (now === active) return;
    active = now;
    nav.classList.toggle('is-reading', now >= 0);
    links.forEach((link, i) => {
      link.classList.toggle('is-active', i === now);
      if (i === now) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    // Long lists scroll inside the column: keep the current row visible.
    if (nav.scrollHeight > nav.clientHeight) {
      const row = links[Math.max(now, 0)].parentElement;
      const top = row.offsetTop - nav.offsetTop;
      if (top < nav.scrollTop) nav.scrollTop = top;
      else if (top + row.offsetHeight > nav.scrollTop + nav.clientHeight) nav.scrollTop = top + row.offsetHeight - nav.clientHeight;
    }
  };

  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();

  // Shared links: the ids don't exist until now, so the browser could not jump there by itself.
  const target = location.hash && heads.find((head) => `#${head.id}` === decodeURIComponent(location.hash));
  if (target) {
    target.scrollIntoView({ block: 'start' });
    update();
  }
}
