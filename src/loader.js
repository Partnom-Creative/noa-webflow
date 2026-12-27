// The only script Webflow knows about. It is added once, site-wide, in the <head>.
// It loads:
//   1. global.css + global.js on every page
//   2. pages/<name>.css + pages/<name>.js only on the page that needs it
//
// Local testing on the live site: open the browser console on the site and run
//   localStorage.noaDev = 'http://localhost:3333'   (then reload)
// The page then loads code from `npm run dev` on your machine instead of GitHub.
// Turn it off with: delete localStorage.noaDev
import routes from './routes.js';
import { coverStyle, FLAG, SWIPE_FLAG, SWIPE_MS } from './lib/transition-cover.js';

(function () {
  var me = document.currentScript;
  var base = me.src.slice(0, me.src.lastIndexOf('/') + 1);
  var dev = null;
  try { dev = localStorage.getItem('noaDev'); } catch (e) {}
  if (dev) {
    base = dev.replace(/\/?$/, '/');
    console.info('[noa] dev mode, loading code from ' + base);
  }
  var pages = __PAGES__; // filled in at build time: page name -> { css: true/false }

  function css(href) {
    // While the <head> is still being parsed, document.write makes the stylesheet
    // render-blocking, so there is no flash of unstyled content. Browsers ignore
    // document.write from async/defer scripts, so those fall back to a normal <link>.
    if (document.readyState === 'loading' && !me.async && !me.defer && !dev) {
      document.write('<link rel="stylesheet" href="' + href + '">');
    } else {
      var l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = href;
      document.head.appendChild(l);
    }
  }
  // Plain scripts, not modules: the page transition writes the next page into this same window
  // (src/global/page-swap.js), and a module would only ever run once in it.
  function run(src) {
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { console.error('[noa] failed to load ' + src); resolve(); };
      document.head.appendChild(s);
    });
  }
  function routeFor(path) {
    path = path.replace(/\/+$/, '') || '/';
    if (routes[path]) return routes[path];
    var best = null, bestLen = -1;
    Object.keys(routes).forEach(function (k) {
      if (k.slice(-2) !== '/*') return;
      var prefix = k.slice(0, -2);
      if ((path === prefix || path.indexOf(prefix + '/') === 0) && prefix.length > bestLen) { best = routes[k]; bestLen = prefix.length; }
    });
    return best;
  }

  // The browser's back or forward button, not a swipe (that has already slid the page into view).
  function cameBack() {
    var swipe = 0;
    try { swipe = Number(sessionStorage.getItem(SWIPE_FLAG)); sessionStorage.removeItem(SWIPE_FLAG); } catch (e) {}
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var back = nav ? nav.type === 'back_forward' : performance.navigation && performance.navigation.type === 2;
    return back && Date.now() - swipe >= SWIPE_MS && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // Arriving through a page transition (src/global/page-transition.js) or by going back: start covered, in the same colour and
  // with the same logo the last page ended on, so there is no flash in between. page-transition.js takes over
  // from here; if it never does, the cover comes off by itself.
  function coverPage() {
    var at = 0;
    try { at = Number(sessionStorage.getItem(FLAG)); sessionStorage.removeItem(FLAG); } catch (e) {}
    var html = document.documentElement;
    var swapped = window.noaSwap && window.noaSwap.fresh; // written by page-swap.js: it opens covered already
    if (swapped) window.noaSwap.fresh = false;
    else {
      var back = cameBack();
      if (!back && (!at || Date.now() - at > 15000)) return;
      var style = document.createElement('style');
      style.textContent = coverStyle();
      document.head.appendChild(style);
      html.setAttribute('data-page-cover', '');
      html.setAttribute('data-page-entering', '');
    }
    setTimeout(function () {
      if (!html.hasAttribute('data-page-cover')) return;
      html.removeAttribute('data-page-cover');
      html.removeAttribute('data-page-entering');
      document.dispatchEvent(new Event('noa:page-enter'));
    }, 7000);
  }
  coverPage();

  // CSS goes in as early as possible (path is known before the body exists).
  css(base + 'global.css');
  var byPath = routeFor(location.pathname);
  if (byPath && pages[byPath] && pages[byPath].css) css(base + 'pages/' + byPath + '.css');

  run(base + 'global.js');

  // Resolves once this page's own code has run, so the transition only lifts off a finished page.
  var pageDone;
  window.noaPageReady = new Promise(function (resolve) { pageDone = resolve; });

  function start() {
    var name = (document.body && document.body.getAttribute('data-page')) || byPath;
    if (!name) { pageDone(); return; }
    if (!pages[name]) { console.warn('[noa] no page bundle called "' + name + '"'); pageDone(); return; }
    if (name !== byPath && pages[name].css) css(base + 'pages/' + name + '.css');
    run(base + 'pages/' + name + '.js').then(pageDone);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
