// Vimeo lightbox: Osmo "Custom Vimeo Lightbox (Advanced)" (Dennis Snellenberg, osmo.supply), ported to a module.
// Changes from the Osmo original:
//   - the lightbox markup is created here and added to <body>, so nothing has to be built in the Designer and
//     position: fixed is never trapped inside an animated section
//   - uses the bundled @vimeo/player instead of the player.js <script> tag
//   - open/close are exported (openVimeoLightbox, onVimeoLightboxClose) so a section can pause its own
//     background video while the lightbox plays, and start it again after
//   - [data-vimeo-lightbox-control="open"] buttons anywhere on the page still work as in Osmo's docs
//   - focus moves to the close button on open and back to the button that opened it on close
import Player from '@vimeo/player';

const PLAY_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" class="vimeo-lightbox__btn-play-svg"><path fill-rule="evenodd" clip-rule="evenodd" d="M6.38178 6.13982C6.40762 5.94017 6.48425 5.74878 6.60555 5.58089C6.72686 5.413 6.88949 5.27326 7.08049 5.17279C7.2715 5.07232 7.48559 5.01391 7.70574 5.00219C7.92587 4.99048 8.14597 5.02579 8.3485 5.10532C9.37235 5.50436 11.6669 6.45272 14.5784 7.98469C17.4908 9.51754 19.5395 10.8562 20.4294 11.4635C21.1891 11.9829 21.191 13.013 20.4304 13.5342C19.5491 14.1381 17.5256 15.4591 14.5784 17.0113C11.6283 18.5635 9.36078 19.5005 8.34657 19.8942C7.47311 20.2343 6.49554 19.7183 6.38178 18.8597C6.24873 17.856 6 15.5769 6 12.4989C6 9.42262 6.24777 7.14443 6.38178 6.13982Z" fill="currentColor"/></svg>';
const PAUSE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" class="vimeo-lightbox__btn-pause-svg"><path d="M8 6.5C8 6.22386 8.22386 6 8.5 6H10.5C10.7761 6 11 6.22386 11 6.5V17.5C11 17.7761 10.7761 18 10.5 18H8.5C8.22386 18 8 17.7761 8 17.5V6.5Z" fill="currentColor"/><path d="M14 6.5C14 6.22386 14.2239 6 14.5 6H16.5C16.7761 6 17 6.22386 17 6.5V17.5C17 17.7761 16.7761 18 16.5 18H14.5C14.2239 18 14 17.7761 14 17.5V6.5Z" fill="currentColor"/></svg>';
const LOADING_SVG = '<svg class="vimeo-lightbox__loading-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%"><path fill="currentColor" d="M73,50c0-12.7-10.3-23-23-23S27,37.3,27,50 M30.9,50c0-10.5,8.5-19.1,19.1-19.1S69.1,39.5,69.1,50"><animateTransform attributeName="transform" attributeType="XML" type="rotate" dur="1s" from="0 50 50" to="360 50 50" repeatCount="indefinite"/></path></svg>';
const VOL_UP_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" class="vimeo-lightbox__volume-up-svg"><path d="M3 8.99998V15H7L12 20V3.99998L7 8.99998H3ZM16.5 12C16.5 10.23 15.48 8.70998 14 7.96998V16.02C15.48 15.29 16.5 13.77 16.5 12ZM14 3.22998V5.28998C16.89 6.14998 19 8.82998 19 12C19 15.17 16.89 17.85 14 18.71V20.77C18.01 19.86 21 16.28 21 12C21 7.71998 18.01 4.13998 14 3.22998Z" fill="currentColor"/></svg>';
const VOL_MUTE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" class="vimeo-lightbox__volume-mute-svg"><path d="M16.5 12C16.5 10.23 15.48 8.71 14 7.97V10.18L16.45 12.63C16.48 12.43 16.5 12.22 16.5 12ZM19 12C19 12.94 18.8 13.82 18.46 14.64L19.97 16.15C20.63 14.91 21 13.5 21 12C21 7.72 18.01 4.14 14 3.23V5.29C16.89 6.15 19 8.83 19 12ZM4.27 3L3 4.27L7.73 9H3V15H7L12 20V13.27L16.25 17.52C15.58 18.04 14.83 18.45 14 18.7V20.76C15.38 20.45 16.63 19.81 17.69 18.95L19.73 21L21 19.73L12 10.73L4.27 3ZM12 4L9.91 6.09L12 8.18V4Z" fill="currentColor"/></svg>';
const FS_SCALE_SVG = '<svg class="vimeo-lightbox__fullscreen-scale-svg" xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none"><rect x="3" y="14" width="2" height="7" fill="currentColor"/><rect x="3" y="3" width="2" height="7" fill="currentColor"/><rect x="19" y="3" width="2" height="7" fill="currentColor"/><rect x="19" y="14" width="2" height="7" fill="currentColor"/><rect x="3" y="19" width="7" height="2" fill="currentColor"/><rect x="14" y="19" width="7" height="2" fill="currentColor"/><rect x="3" y="3" width="7" height="2" fill="currentColor"/><rect x="14" y="3" width="7" height="2" fill="currentColor"/></svg>';
const FS_SHRINK_SVG = '<svg class="vimeo-lightbox__fullscreen-shrink-svg" xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none"><rect x="7" y="2" width="2" height="7" fill="currentColor"/><rect x="15" y="2" width="2" height="7" fill="currentColor"/><rect x="15" y="15" width="2" height="7" fill="currentColor"/><rect x="8" y="15" width="2" height="7" fill="currentColor"/><rect x="2" y="7" width="7" height="2" fill="currentColor"/><rect x="3" y="15" width="7" height="2" fill="currentColor"/><rect x="15" y="7" width="7" height="2" fill="currentColor"/><rect x="15" y="15" width="7" height="2" fill="currentColor"/></svg>';

const MARKUP = `
<div data-vimeo-lightbox-control="close" class="vimeo-lightbox__bg">${LOADING_SVG}</div>
<div class="vimeo-lightbox__calc">
  <div class="vimeo-lightbox__calc-wrap">
    <div data-vimeo-lightbox-player class="vimeo-lightbox__player">
      <div class="vimeo-lightbox__before"></div>
      <iframe src="" width="640" height="360" frameborder="0" allowfullscreen="true" allow="autoplay; fullscreen; encrypted-media" class="vimeo-lightbox__iframe" title="Video player"></iframe>
      <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="" class="vimeo-lightbox__placeholder">
      <div class="vimeo-lightbox__dark"></div>
      <div data-vimeo-control="play" class="vimeo-lightbox__play" role="button" tabindex="0" aria-label="Play"><div class="vimeo-lightbox__btn">${PLAY_SVG}</div></div>
      <div data-vimeo-control="pause" class="vimeo-lightbox__pause" role="button" tabindex="0" aria-label="Pause"><div class="vimeo-lightbox__btn">${PAUSE_SVG}</div></div>
      <div class="vimeo-lightbox__interface">
        <div class="vimeo-lightbox__interface-bottom">
          <div class="vimeo-lightbox__duration"><span data-vimeo-duration class="vimeo-lightbox__duration-span">0:00</span></div>
          <div class="vimeo-lightbox__timeline">
            <progress min="0" max="100" value="0" class="vimeo-lightbox__timeline-progress"></progress>
            <input type="range" min="0" max="100" step="0.01" value="0" data-vimeo-control="timeline" class="vimeo-lightbox__timeline-input" aria-label="Seek">
          </div>
          <div data-vimeo-control="mute" class="vimeo-lightbox__mute" role="button" tabindex="0" aria-label="Mute">${VOL_UP_SVG}${VOL_MUTE_SVG}</div>
          <div data-vimeo-control="fullscreen" class="vimeo-lightbox__fullscreen" role="button" tabindex="0" aria-label="Fullscreen">${FS_SCALE_SVG}${FS_SHRINK_SVG}</div>
        </div>
      </div>
      <div class="vimeo-lightbox__loading">${LOADING_SVG}</div>
    </div>
  </div>
</div>
<button type="button" data-vimeo-lightbox-control="close" class="vimeo-lightbox__close" aria-label="Close video"><div class="vimeo-lightbox__close-bar"></div><div class="vimeo-lightbox__close-bar is--duplicate"></div></button>`;

let api = null;
const closeListeners = new Set();

/** Calls fn every time the lightbox closes (close button, background, Esc or the video ending). Returns an unsubscribe. */
export function onVimeoLightboxClose(fn) {
  closeListeners.add(fn);
  return () => closeListeners.delete(fn);
}

/** Opens the lightbox and plays the Vimeo video `id`. `placeholderImg` (optional) is an <img> whose src is shown while it loads. */
export function openVimeoLightbox(id, placeholderImg, opener) {
  if (!api) api = createLightbox();
  return api.open(String(id), placeholderImg, opener);
}

export function initVimeoLightbox() {
  const buttons = document.querySelectorAll('[data-vimeo-lightbox-control="open"]');
  buttons.forEach((btn) => {
    if (btn.__vlb) return;
    btn.__vlb = true;
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-vimeo-lightbox-id');
      if (id) openVimeoLightbox(id, btn.querySelector('[data-vimeo-lightbox-placeholder]'), btn);
    });
  });
}

function createLightbox() {
  const lightbox = document.createElement('div');
  lightbox.className = 'vimeo-lightbox';
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', 'Video');
  const attrs = { 'data-vimeo-lightbox-init': '', 'data-vimeo-activated': 'false', 'data-vimeo-playing': 'false',
    'data-vimeo-fullscreen': 'false', 'data-vimeo-hover': 'false', 'data-vimeo-loaded': 'false',
    'data-vimeo-update-size': 'true', 'data-vimeo-muted': 'false' };
  Object.entries(attrs).forEach(([k, v]) => lightbox.setAttribute(k, v));
  lightbox.innerHTML = MARKUP;
  document.body.appendChild(lightbox);

  let iframe = lightbox.querySelector('iframe');
  const placeholder = lightbox.querySelector('.vimeo-lightbox__placeholder');
  const calcEl = lightbox.querySelector('.vimeo-lightbox__calc');
  const wrapEl = lightbox.querySelector('.vimeo-lightbox__calc-wrap');
  const playerContainer = lightbox.querySelector('[data-vimeo-lightbox-player]');
  const closeBtn = lightbox.querySelector('.vimeo-lightbox__close');

  let player = null;
  let currentVideoID = null;
  let videoAspectRatio = null;
  let globalMuted = lightbox.getAttribute('data-vimeo-muted') === 'true';
  let returnFocus = null;
  let openToken = 0;
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const playedOnce = new Set();
  const isOpen = () => lightbox.getAttribute('data-vimeo-activated') !== 'false';

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  }

  function clampWrapSize(ar) {
    const w = calcEl.offsetWidth;
    const h = calcEl.offsetHeight;
    wrapEl.style.maxWidth = Math.min(w, h / ar) + 'px';
  }

  function adjustCoverSizing() {
    if (!videoAspectRatio) return;
    const cH = playerContainer.offsetHeight;
    const cW = playerContainer.offsetWidth;
    const r = cH / cW;
    const wEl = lightbox.querySelector('.vimeo-lightbox__iframe');
    if (r > videoAspectRatio) {
      wEl.style.width = (r / videoAspectRatio * 100) + '%';
      wEl.style.height = '100%';
    } else {
      wEl.style.height = (videoAspectRatio / r * 100) + '%';
      wEl.style.width = '100%';
    }
  }

  function closeLightbox() {
    if (!isOpen()) return;
    openToken++;
    lightbox.setAttribute('data-vimeo-activated', 'false');
    if (player) {
      player.pause().catch(() => {});
      lightbox.setAttribute('data-vimeo-playing', 'false');
    }
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    }
    if (returnFocus && document.contains(returnFocus)) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
    closeListeners.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
  }

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });
  lightbox.querySelectorAll('[data-vimeo-lightbox-control="close"]').forEach((btn) => btn.addEventListener('click', closeLightbox));

  // The timeline/fullscreen/hover listeners live on elements that persist across videos, so they are wired once
  // and always talk to the current `player`.
  const durEl = lightbox.querySelector('[data-vimeo-duration]');
  const tl = lightbox.querySelector('[data-vimeo-control="timeline"]');
  const pr = lightbox.querySelector('progress');
  ['input', 'change'].forEach((evt) => tl.addEventListener(evt, (e) => {
    const v = e.target.value;
    if (player) player.setCurrentTime(v).catch(() => {});
    pr.value = v;
  }));

  let hoverTimer;
  playerContainer.addEventListener('mousemove', () => {
    lightbox.setAttribute('data-vimeo-hover', 'true');
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => lightbox.setAttribute('data-vimeo-hover', 'false'), 3000);
  });

  const fsBtn = lightbox.querySelector('[data-vimeo-control="fullscreen"]');
  const isFS = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) fsBtn.style.display = 'none';
  fsBtn.addEventListener('click', () => {
    if (isFS()) {
      lightbox.setAttribute('data-vimeo-fullscreen', 'false');
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      lightbox.setAttribute('data-vimeo-fullscreen', 'true');
      (playerContainer.requestFullscreen || playerContainer.webkitRequestFullscreen).call(playerContainer);
    }
  });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((evt) =>
    document.addEventListener(evt, () => lightbox.setAttribute('data-vimeo-fullscreen', isFS() ? 'true' : 'false')));

  function setupPlayerEvents() {
    player.on('play', () => {
      lightbox.setAttribute('data-vimeo-loaded', 'true');
      lightbox.setAttribute('data-vimeo-playing', 'true');
    });
    player.on('ended', closeLightbox);
    player.on('pause', () => lightbox.setAttribute('data-vimeo-playing', 'false'));
    player.getDuration().then((d) => {
      durEl.textContent = formatTime(d);
      tl.max = d;
      pr.max = d;
    });
    player.on('timeupdate', (data) => {
      tl.value = data.seconds;
      pr.value = data.seconds;
      durEl.textContent = formatTime(Math.trunc(data.seconds));
    });
  }

  async function runSizing() {
    const mode = lightbox.getAttribute('data-vimeo-update-size');
    const w = await player.getVideoWidth();
    const h = await player.getVideoHeight();
    const ar = h / w;
    const bef = lightbox.querySelector('.vimeo-lightbox__before');
    if (mode === 'true') {
      if (bef) bef.style.paddingTop = (ar * 100) + '%';
      clampWrapSize(ar);
    } else if (mode === 'cover') {
      videoAspectRatio = ar;
      if (bef) bef.style.paddingTop = '0%';
      adjustCoverSizing();
    } else {
      clampWrapSize(ar);
    }
  }

  window.addEventListener('resize', () => { if (player && isOpen()) runSizing(); });

  function startPlayback() {
    player.setVolume(globalMuted ? 0 : 1).then(() => {
      lightbox.setAttribute('data-vimeo-playing', 'true');
      setTimeout(() => player.play().catch(() => {}), 50);
    });
  }

  async function open(id, placeholderBtn, opener) {
    const token = ++openToken;
    returnFocus = opener || document.activeElement;
    lightbox.setAttribute('data-vimeo-activated', 'loading');
    lightbox.setAttribute('data-vimeo-loaded', 'false');

    if (player && id !== currentVideoID) {
      await player.pause().catch(() => {});
      await player.unload().catch(() => {});
      const oldIframe = iframe;
      const newIframe = document.createElement('iframe');
      newIframe.className = oldIframe.className;
      newIframe.title = oldIframe.title;
      newIframe.setAttribute('frameborder', '0');
      newIframe.setAttribute('allowfullscreen', 'true');
      newIframe.setAttribute('allow', 'autoplay; fullscreen; encrypted-media');
      oldIframe.parentNode.replaceChild(newIframe, oldIframe);
      iframe = newIframe;
      player = null;
      currentVideoID = null;
      lightbox.setAttribute('data-vimeo-playing', 'false');
    }

    if (placeholderBtn) {
      ['src', 'srcset', 'sizes', 'alt', 'width'].forEach((attr) => {
        const val = placeholderBtn.getAttribute(attr);
        if (val != null) placeholder.setAttribute(attr, val);
      });
    }

    if (!player) {
      iframe.src = `https://player.vimeo.com/video/${id}?api=1&background=1&autoplay=0&loop=0&muted=0&dnt=1`;
      player = new Player(iframe);
      setupPlayerEvents();
      currentVideoID = id;
      await runSizing();
    }
    if (token !== openToken) return; // closed (or another video opened) while this one was loading

    lightbox.setAttribute('data-vimeo-activated', 'true');
    closeBtn.focus({ preventScroll: true });

    if (!isTouch || playedOnce.has(currentVideoID)) startPlayback();
  }

  lightbox.querySelector('[data-vimeo-control="play"]').addEventListener('click', () => {
    if (!player) return;
    if (isTouch && !playedOnce.has(currentVideoID)) {
      // iOS only allows sound after a muted start inside the tap
      player.setVolume(0).then(() => {
        lightbox.setAttribute('data-vimeo-playing', 'true');
        player.play().catch(() => {});
        if (!globalMuted) {
          setTimeout(() => {
            player.setVolume(1);
            lightbox.setAttribute('data-vimeo-muted', 'false');
          }, 100);
        }
        playedOnce.add(currentVideoID);
      });
    } else {
      startPlayback();
    }
  });

  lightbox.querySelector('[data-vimeo-control="pause"]').addEventListener('click', () => { if (player) player.pause(); });

  lightbox.querySelector('[data-vimeo-control="mute"]').addEventListener('click', () => {
    globalMuted = !globalMuted;
    if (!player) return;
    player.setVolume(globalMuted ? 0 : 1).then(() =>
      lightbox.setAttribute('data-vimeo-muted', globalMuted ? 'true' : 'false'));
  });

  // role="button" divs: Enter / Space act like a click
  lightbox.querySelectorAll('[role="button"]').forEach((el) => el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
  }));

  return { open, close: closeLightbox };
}
