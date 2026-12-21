// Founder Video ("Who we back" / "Founders words" section, under Portfolio Highlights).
// A list of founders on the left; on the right a muted Vimeo video of the selected founder loops in the
// background with their quote. The play button opens the Osmo Vimeo lightbox (vimeo-lightbox.js) with sound.
//
// Only one video ever exists: the selected founder's background video is the only iframe on the page, it is
// created the first time the section comes near the screen, and clicking another founder destroys it and loads
// theirs. It pauses whenever the section is off screen, the tab is hidden or the lightbox is open, and it never
// starts at all for visitors who ask for reduced motion (they see the still image).
//
// Markup lives in the Designer:
//   [data-anm-founder-video]                section root
//     [data-fv-tab]  (×n)                     founder buttons, same order as the items
//     [data-fv-stage]                         the video box
//       [data-fv-media]                       background video + still image are added here
//       [data-fv-play]                        play button (opens the lightbox)
//       [data-fv-item][data-fv-vimeo="…"] (×n) quote + name + role for each founder; `is-active` on the shown one
//         img[data-fv-poster] (optional)      still image; without one, Vimeo's own thumbnail is used
import { gsap, SplitText } from '../../lib/gsap-global.js';

const thumbs = new Map(); // vimeo id -> Promise<{ src, ar }>

function vimeoInfo(id) {
  if (!thumbs.has(id)) {
    thumbs.set(id, fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent('https://vimeo.com/' + id)}&width=1920`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d ? { src: d.thumbnail_url, ar: d.width / d.height } : null))
      .catch(() => null));
  }
  return thumbs.get(id);
}

export function initFounderVideos() {
  document.querySelectorAll('[data-anm-founder-video]').forEach(initOne);
}

function initOne(root) {
  if (root.__fv) return;
  root.__fv = true;

  const tabs = Array.from(root.querySelectorAll('[data-fv-tab]'));
  const items = Array.from(root.querySelectorAll('[data-fv-item]'));
  const stage = root.querySelector('[data-fv-stage]');
  const media = root.querySelector('[data-fv-media]') || stage;
  const playBtn = root.querySelector('[data-fv-play]');
  if (!items.length || !stage) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = Math.max(0, items.findIndex((el) => el.classList.contains('is-active')));
  let inView = false;
  let started = false; // background video allowed to exist (section has been near the screen)
  let lightboxOpen = false;
  let player = null;
  let frameEl = null;
  let loadToken = 0;
  let Player = null;
  let lightbox = null;

  const idOf = (i) => (items[i].getAttribute('data-fv-vimeo') || '').trim();

  // Still image layer (shown until the video's first frame, and all the time with reduced motion).
  const poster = document.createElement('img');
  poster.className = 'fv_poster';
  poster.alt = '';
  poster.setAttribute('aria-hidden', 'true');
  poster.decoding = 'async';
  media.prepend(poster);

  async function setPoster(i) {
    const own = items[i].querySelector('img[data-fv-poster]');
    const ownSrc = own && (own.currentSrc || own.getAttribute('src'));
    const info = await vimeoInfo(idOf(i));
    if (i !== active) return;
    if (info && info.ar) stage.style.setProperty('--fv-ar', info.ar.toFixed(4));
    const src = ownSrc || (info && info.src) || '';
    if (src && poster.getAttribute('src') !== src) poster.src = src;
  }

  // ---------- tabs + captions ----------
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', i === active ? 'true' : 'false');
    tab.setAttribute('tabindex', i === active ? '0' : '-1');
    if (tab.tagName === 'A') tab.setAttribute('href', '#');
    tab.addEventListener('click', (e) => { e.preventDefault(); select(i); });
    tab.addEventListener('keydown', (e) => {
      const n = tabs.length;
      let to = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to = (i + 1) % n;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to = (i - 1 + n) % n;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = n - 1;
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); select(i); return; }
      if (to == null) return;
      e.preventDefault();
      tabs[to].focus();
      select(to);
    });
  });
  if (tabs[0] && tabs[0].parentElement) tabs[0].parentElement.setAttribute('role', 'tablist');
  items.forEach((el, i) => {
    el.setAttribute('role', 'tabpanel');
    el.setAttribute('aria-hidden', i === active ? 'false' : 'true');
  });

  // Caption swap: the old quote, name and role leave line by line upwards through a mask, then the new ones
  // rise in line by line from below. Lines are split only for the swap and reverted afterwards, so resizing
  // or font loading never leaves stale line breaks.
  const swaps = new Map(); // item -> { split, tween }

  function clearSwap(el) {
    const s = swaps.get(el);
    if (!s) return;
    swaps.delete(el);
    s.tween.kill();
    s.split.revert();
    el.classList.remove('fv_is-leaving');
  }

  function lineSwap(el, dir) {
    clearSwap(el);
    const texts = el.querySelectorAll('p, h1, h2, h3, h4, h5, h6');
    if (!texts.length) return;
    const split = SplitText.create(texts, { type: 'lines', mask: 'lines', linesClass: 'fv_line' });
    const out = dir === 'out';
    if (out) el.classList.add('fv_is-leaving');
    const tween = out
      ? gsap.to(split.lines, { yPercent: -110, duration: 0.5, ease: 'power3.in', stagger: 0.05, onComplete: () => clearSwap(el) })
      : gsap.fromTo(split.lines, { yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07, delay: 0.35, onComplete: () => clearSwap(el) });
    swaps.set(el, { split, tween });
  }

  function showItem(prev, next) {
    items.forEach((el, i) => {
      el.classList.toggle('is-active', i === next);
      el.setAttribute('aria-hidden', i === next ? 'false' : 'true');
    });
    if (reduce.matches || prev == null) return;
    if (!SplitText) {
      gsap.fromTo(items[next], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', clearProps: 'opacity,transform' });
      return;
    }
    // Any other caption still leaving from a fast earlier click is dropped at once.
    items.forEach((el, i) => { if (i !== prev && i !== next) clearSwap(el); });
    lineSwap(items[prev], 'out');
    lineSwap(items[next], 'in');
  }

  function select(i) {
    if (i === active || !items[i]) return;
    const prev = active;
    active = i;
    tabs.forEach((t, k) => {
      t.classList.toggle('is-active', k === i);
      t.setAttribute('aria-selected', k === i ? 'true' : 'false');
      t.setAttribute('tabindex', k === i ? '0' : '-1');
    });
    showItem(prev, i);
    root.classList.remove('fv_is-playing');
    setPoster(i);
    if (started) loadBackground(i);
  }

  // ---------- background video ----------
  async function destroyBackground() {
    loadToken++;
    const p = player, f = frameEl;
    player = null;
    frameEl = null;
    root.classList.remove('fv_is-playing');
    if (p) { try { await p.destroy(); } catch (e) { /* already gone */ } }
    if (f && f.parentNode) f.parentNode.removeChild(f);
  }

  async function loadBackground(i) {
    await destroyBackground();
    if (reduce.matches) return;
    const id = idOf(i);
    if (!id) return;
    const token = loadToken;
    if (!Player) Player = (await import('@vimeo/player')).default;
    if (token !== loadToken || i !== active) return;

    frameEl = document.createElement('div');
    frameEl.className = 'fv_frame';
    const iframe = document.createElement('iframe');
    // background=1: muted, looping, no controls, no Vimeo UI. autopause=0 so the lightbox player doesn't stop it.
    iframe.src = `https://player.vimeo.com/video/${id}?background=1&autoplay=${shouldPlay() ? 1 : 0}&loop=1&muted=1&autopause=0&dnt=1`;
    iframe.setAttribute('allow', 'autoplay; encrypted-media');
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('tabindex', '-1');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.title = 'Background video';
    frameEl.appendChild(iframe);
    media.appendChild(frameEl);

    const p = new Player(iframe);
    player = p;
    // Hide the still image only once real frames are moving (avoids a black flash while Vimeo buffers).
    p.on('timeupdate', function first(d) {
      if (d.seconds > 0 && p === player) { root.classList.add('fv_is-playing'); p.off('timeupdate', first); }
    });
    p.ready().then(() => { if (p === player) sync(); }).catch(() => {});
  }

  function shouldPlay() {
    return inView && !lightboxOpen && document.visibilityState === 'visible';
  }

  function sync() {
    if (!player) return;
    if (shouldPlay()) player.play().catch(() => {});
    else player.pause().catch(() => {});
  }

  // Load the first video a little before the section scrolls into view; play/pause only while it is visible.
  const near = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting) || started) return;
    started = true;
    near.disconnect();
    loadBackground(active);
  }, { rootMargin: '50% 0px' });
  near.observe(stage);

  const seen = new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting;
    sync();
  }, { threshold: 0.15 });
  seen.observe(stage);

  document.addEventListener('visibilitychange', sync);
  const onReduce = () => (reduce.matches ? destroyBackground() : started && loadBackground(active));
  if (reduce.addEventListener) reduce.addEventListener('change', onReduce);

  // ---------- play button → Osmo lightbox ----------
  if (playBtn) {
    if (playBtn.tagName !== 'BUTTON') {
      playBtn.setAttribute('role', 'button');
      playBtn.setAttribute('tabindex', '0');
    }
    if (!playBtn.getAttribute('aria-label')) playBtn.setAttribute('aria-label', 'Play video with sound');
    const open = async (e) => {
      if (e) e.preventDefault();
      const id = idOf(active);
      if (!id) return;
      lightboxOpen = true;
      sync();
      if (!lightbox) {
        lightbox = await import('./vimeo-lightbox.js');
        lightbox.onVimeoLightboxClose(() => { lightboxOpen = false; sync(); });
      }
      lightbox.openVimeoLightbox(id, poster.getAttribute('src') ? poster : null, playBtn);
    };
    playBtn.addEventListener('click', open);
    playBtn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') open(e); });
  }

  // Initial state
  items.forEach((el, i) => el.classList.toggle('is-active', i === active));
  tabs.forEach((t, k) => t.classList.toggle('is-active', k === active));
  setPoster(active);
  root.classList.add('fv_ready');
}
