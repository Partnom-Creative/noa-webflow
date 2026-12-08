// Home page only.
// Hero shrink: the reverse of Annnimate's Word Split Expand. The hero starts full-bleed and, as you
// scroll, the video closes into a rounded card in the middle of the screen. Near the end of the shrink
// the headline (letter by letter) and paragraph (line by line) animate in under it on their own
// timeline; scrolling back plays them out. The wordmark fades in on the card, and the hero title and
// meta fade out. Scrolling back plays it in reverse.
//
// The video is never resized: a clip-path window closes over it while the video itself scales down
// behind it (cover), so the crop stays right at every size and it never stretches.
//
// Markup (built in the Designer):
//   [data-anm-hero-shrink]       the track that wraps the hero; its height is the scroll distance
//     .hero                      sticks to the top while the track scrolls past
//       .gp_page_img             the video, clipped into the card
//       [data-hero-content]      the hero title + meta, fades out
//       [data-anm-hs-logo]       wordmark centred on the card, fades in
//       [data-anm-hs-text]       headline + paragraph that ride under the card
// Attributes on the track:
//   data-scroll-length  how much scrolling the shrink takes, in screen heights (0.6-4, default 1.6)
//   data-hold           extra scroll the finished card stays put for (0-2, default 0.5)
//   data-card-size      card size as a share of the screen height (0.15-0.6, default 0.28)
//   data-card-radius    corner radius as a share of the card size (0-0.5, default 0.24)
import { gsap } from '../../lib/gsap-global.js';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

function num(v, f) { var n = parseFloat(v); return isNaN(n) ? f : n; }
function clamp(a, b, v) { return Math.min(b, Math.max(a, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(a, b, x) { var t = clamp(0, 1, (x - a) / (b - a)); return t * t * (3 - 2 * t); }

export function initHeroShrink() {
  var track = document.querySelector('[data-anm-hero-shrink]');
  if (!track) return;
  var hero = track.querySelector('.hero') || track.firstElementChild;
  var media = track.querySelector('[data-anm-gp-page-img], .gp_page_img');
  var video = media && media.querySelector('video, img');
  var content = track.querySelector('[data-hero-content]');
  var logo = track.querySelector('[data-anm-hs-logo]');
  var text = track.querySelector('[data-anm-hs-text]');
  if (!hero || !media) return;
  // In Webflow the text block sits below the hero so it can be seen and edited in the Designer.
  // On the live page it moves into the sticky hero so it rides under the card.
  if (text && text.parentNode !== hero) hero.appendChild(text);

  gsap.registerPlugin(ScrollTrigger);
  var ds = track.dataset;
  var scrollLength = clamp(0.6, 4, num(ds.scrollLength, 1.6));
  var hold = clamp(0, 2, num(ds.hold, 0.5));
  var cardSize = clamp(0.15, 0.6, num(ds.cardSize, 0.28));
  var cardRadius = clamp(0, 0.5, num(ds.cardRadius, 0.24));
  var ease = gsap.parseEase('power2.inOut');

  var state = { p: 0 };
  var W = 0, H = 0, S = 0, gap = 0, cyEnd = 0, logoW = 0, logoH = 0;
  var resizeTimer = null;

  function measure() {
    W = hero.clientWidth;
    H = hero.clientHeight;
    track.style.height = Math.round(H * (1 + scrollLength + hold)) + 'px';
    // Phones size the card from their width so it never gets tiny.
    S = Math.max(140, Math.min(H * cardSize, W * 0.62));
    gap = clamp(32, 96, H * 0.085);
    var textH = text ? text.offsetHeight : 0;
    // Card + text sit as one group in the middle of the screen, nudged down a touch for the nav.
    var groupTop = (H - (S + gap + textH)) / 2 + H * 0.03;
    cyEnd = Math.max(S / 2 + 72, groupTop + S / 2);
    if (logo) { logoW = logo.offsetWidth; logoH = logo.offsetHeight; }
  }

  function render() {
    if (!W || !H) return;
    var p = state.p;
    var e = ease(p);
    var w = lerp(W, S, e);
    var h = lerp(H, S, e);
    var cy = lerp(H / 2, cyEnd, e);
    var r = lerp(0, S * cardRadius, e);
    var top = cy - h / 2, bottom = H - (cy + h / 2), side = (W - w) / 2;

    media.style.clipPath = p > 0
      ? 'inset(' + top.toFixed(2) + 'px ' + side.toFixed(2) + 'px ' + bottom.toFixed(2) + 'px ' + side.toFixed(2) + 'px round ' + r.toFixed(2) + 'px)'
      : '';
    if (video) {
      var k = Math.max(w / W, h / H);
      video.style.transform = p > 0 ? 'translate3d(0,' + (cy - H / 2).toFixed(2) + 'px,0) scale(' + k.toFixed(4) + ')' : '';
    }

    if (content) {
      var out = smoothstep(0, 0.3, p);
      content.style.opacity = (1 - out).toFixed(3);
      content.style.transform = out ? 'translate3d(0,' + (-48 * out).toFixed(2) + 'px,0)' : '';
      content.style.visibility = out >= 1 ? 'hidden' : '';
    }

    if (logo) {
      var lin = smoothstep(0.55, 0.95, p);
      logo.style.opacity = lin.toFixed(3);
      logo.style.transform = 'translate3d(' + ((W - logoW) / 2).toFixed(2) + 'px,' + (cy - logoH / 2).toFixed(2) + 'px,0) scale(' + lerp(1.2, 1, lin).toFixed(4) + ')';
    }

    if (text) {
      // Sits under the card's bottom edge. The scroll only decides WHEN the text plays: near the end
      // of the shrink it animates in on its own timeline, and scrolling back up plays it out again.
      text.style.transform = 'translate3d(0,' + (cy + h / 2 + gap).toFixed(2) + 'px,0)';
      if (p >= TEXT_SHOW_AT && !textShown) playText(true);
      else if (p < TEXT_HIDE_AT && textShown) playText(false);
    }
  }

  // ---- Text reveal: title in letter by letter, then the paragraph line by line ----
  // Hysteresis (in at 0.8, out below 0.7) stops it flickering when you hover around the trigger.
  var TEXT_SHOW_AT = 0.8, TEXT_HIDE_AT = 0.7;
  var textShown = false;
  var textTl = null;
  var titleEl = text && text.querySelector('[data-anm-hs-title], h1, h2, h3');
  var bodyEl = text && text.querySelector('[data-anm-hs-body], p');
  var titleChars = [], bodyLines = [];

  // Snap the split pieces to the current state (used after every (re)split, e.g. on resize).
  function setTextState() {
    if (textTl) textTl.kill();
    textTl = null;
    gsap.set(titleChars.concat(bodyLines), { yPercent: textShown ? 0 : 110 });
  }

  function playText(on) {
    textShown = on;
    if (textTl) textTl.kill();
    textTl = gsap.timeline();
    if (on) {
      textTl
        .to(titleChars, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.022 })
        .to(bodyLines, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.09 }, 0.3);
    } else {
      textTl
        .to(bodyLines, { yPercent: 110, duration: 0.35, ease: 'power2.in', stagger: { each: 0.04, from: 'end' } })
        .to(titleChars, { yPercent: 110, duration: 0.35, ease: 'power2.in', stagger: { each: 0.008, from: 'end' } }, 0.05);
    }
  }

  if (text) {
    gsap.registerPlugin(SplitText);
    // autoSplit re-splits when fonts load or the width changes, so the lines always match the layout.
    if (titleEl) SplitText.create(titleEl, {
      type: 'lines,words,chars', mask: 'lines', autoSplit: true,
      onSplit: function (self) { titleChars = self.chars; setTextState(); },
    });
    if (bodyEl) SplitText.create(bodyEl, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: function (self) { bodyLines = self.lines; setTextState(); },
    });
    // The block itself stays visible; the masks hide the pieces until they slide up.
    text.style.opacity = '1';
  }

  measure();
  render();

  gsap.to(state, {
    p: 1,
    ease: 'none',
    onUpdate: render,
    scrollTrigger: {
      trigger: track,
      start: 'top top',
      end: function () { return '+=' + Math.round(H * scrollLength); },
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });

  function refresh() { measure(); render(); ScrollTrigger.refresh(); }
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(refresh, 150);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  // The preloader keeps scrolling locked; re-measure once the page is open.
  hero.addEventListener('anm:preloader-done', refresh);
}
