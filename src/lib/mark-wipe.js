// Gradient wipe for an inline SVG logo: the same idea as the text reveal (gradient-reveal.js), as an SVG
// gradient so it can fill paths. The fill sweeps across the logo; its leading edge is `from` and it
// settles into `to` behind that. Ahead of the sweep the fill is see-through.
//   var wipe = createMarkWipe(svg, shapes);
//   wipe.configure({ angle: 125, soft: 0.6, from: '#f9f9f3', to: '#d6f0d2' });
//   wipe.set(0..1)   how far across it is      wipe.off()   back to the SVG's own fill
var NS = 'http://www.w3.org/2000/svg';
var STOPS = [[0, 'to', 1], [0.45, 'from', 1], [0.6, 'from', 0.85], [0.75, 'from', 0.5], [0.9, 'from', 0.15], [1, 'from', 0]];

export function createMarkWipe(svg, shapes) {
  var id = 'mark-wipe-' + (window.noaMarks = (window.noaMarks || 0) + 1);
  var defs = document.createElementNS(NS, 'defs');
  var grad = document.createElementNS(NS, 'linearGradient');
  grad.id = id;
  grad.setAttribute('gradientUnits', 'userSpaceOnUse');
  var stops = STOPS.map(function (s) {
    var el = document.createElementNS(NS, 'stop');
    el.setAttribute('offset', s[0]);
    el.setAttribute('stop-opacity', s[2]);
    return grad.appendChild(el);
  });
  defs.appendChild(grad);
  svg.insertBefore(defs, svg.firstChild);

  var config = null, last = 0;
  function set(p) {
    last = p;
    if (!config) return;
    var b = svg.viewBox.baseVal, a = config.angle * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a);
    var length = Math.abs(b.width * dx) + Math.abs(b.height * dy);
    // The gradient itself moves (stop offsets can't go below 0 or above 1): solid behind it, clear ahead.
    var t = p * (1 + config.soft) - config.soft;
    [t, t + config.soft].forEach(function (u, i) {
      grad.setAttribute('x' + (i + 1), (b.x + b.width / 2 + dx * length * (u - 0.5)).toFixed(3));
      grad.setAttribute('y' + (i + 1), (b.y + b.height / 2 + dy * length * (u - 0.5)).toFixed(3));
    });
  }
  return {
    configure: function (next) {
      config = next;
      stops.forEach(function (el, i) { el.style.stopColor = config[STOPS[i][1]]; });
      shapes.forEach(function (el) { el.style.fill = 'url(#' + id + ')'; });
      set(last);
    },
    set: set,
    off: function () { config = null; shapes.forEach(function (el) { el.style.fill = ''; }); },
  };
}
