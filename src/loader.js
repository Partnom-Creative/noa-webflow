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
  function run(src) {
    return import(src).catch(function (err) { console.error('[noa] failed to load ' + src, err); });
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

  // CSS goes in as early as possible (path is known before the body exists).
  css(base + 'global.css');
  var byPath = routeFor(location.pathname);
  if (byPath && pages[byPath] && pages[byPath].css) css(base + 'pages/' + byPath + '.css');

  run(base + 'global.js');

  function start() {
    var name = (document.body && document.body.getAttribute('data-page')) || byPath;
    if (!name) return;
    if (!pages[name]) { console.warn('[noa] no page bundle called "' + name + '"'); return; }
    if (name !== byPath && pages[name].css) css(base + 'pages/' + name + '.css');
    run(base + 'pages/' + name + '.js');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
