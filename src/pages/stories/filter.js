// "Filter by" in the hero of the Stories page: a menu with All and every story type.
// It filters the featured section and the list of all stories; index.js keeps the three in step.
//
// Markup, in the Designer:
//   [data-sp-filter]                 position: relative, holds the menu this script adds
//     button[data-sp-filter-btn]
//       [data-sp-filter-value]         the selected type
//       [data-sp-filter-arrow]         the script puts noa's arrow in, pointing down
import { $, $$ } from '../../lib/dom.js';
import { dottedArrow } from '../../lib/dotted-arrow.js';

// types: the story types. onChoose(type): called when a visitor picks one, '' = All.
// Returns { set(type) }, which shows a type as selected without calling onChoose.
export function initFilter(types, onChoose) {
  const root = $('[data-sp-filter]');
  if (!root) return undefined;
  if (!types.length) { root.remove(); return undefined; } // nothing to filter
  const btn = $('[data-sp-filter-btn]', root);
  const value = $('[data-sp-filter-value]', root);
  const arrow = $('[data-sp-filter-arrow]', root);
  if (!btn || !value) return undefined;
  if (arrow) arrow.innerHTML = dottedArrow('sp_filter_icon');

  const menu = document.createElement('div');
  menu.className = 'sp_filter_menu';
  menu.id = 'story-filter-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Filter stories by type');
  const all = ['', ...types];
  all.forEach((type) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'sp_filter_item u-text-style-small';
    item.textContent = type || 'All';
    item.tabIndex = -1;
    item.setAttribute('role', 'menuitemradio');
    item.setAttribute('aria-checked', type ? 'false' : 'true');
    item.addEventListener('click', () => { mark(type); onChoose(type); close(true); });
    menu.appendChild(item);
  });
  root.appendChild(menu);
  const items = $$('.sp_filter_item', menu);

  btn.type = 'button';
  btn.setAttribute('aria-haspopup', 'menu');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', menu.id);

  const isOpen = () => root.classList.contains('is-open');
  const checked = () => items.find((it) => it.getAttribute('aria-checked') === 'true');

  function mark(type) {
    items.forEach((it, i) => it.setAttribute('aria-checked', all[i] === type ? 'true' : 'false'));
    value.textContent = type || 'All';
  }
  function open(focusItem) {
    root.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    if (focusItem) focusItem.focus({ preventScroll: true });
  }
  function close(focusBtn) {
    root.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    if (focusBtn) btn.focus({ preventScroll: true });
  }

  // detail is 0 when the click comes from Enter or Space: then the focus goes into the menu.
  btn.addEventListener('click', (e) => { if (isOpen()) close(); else open(e.detail === 0 ? checked() : null); });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) { e.preventDefault(); close(true); return; }
    if (e.key === 'Tab') { close(); return; }
    const at = items.indexOf(document.activeElement);
    const n = items.length;
    let to = null;
    if (e.key === 'ArrowDown') to = at < 0 ? checked() : items[(at + 1) % n];
    else if (e.key === 'ArrowUp') to = at < 0 ? checked() : items[(at - 1 + n) % n];
    else if (e.key === 'Home' && at >= 0) to = items[0];
    else if (e.key === 'End' && at >= 0) to = items[n - 1];
    if (!to) return;
    e.preventDefault();
    open(to);
  });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !root.contains(e.target)) close(); });
  return { set: mark };
}
