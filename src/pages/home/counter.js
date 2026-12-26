// Number counter, ported from Annnimate's Counter (https://annnimate.com/animations/counter).
// Any element with [data-anm-counter="<number>"] rolls its digits like an odometer (mode "roll")
// or ticks up smoothly (mode "count"). Options, all optional attributes on the element:
//   data-anm-mode       roll | count            data-anm-start      where it plays (top 80%)
//   data-anm-duration   seconds (1)             data-anm-stagger    delay between digits (0.1)
//   data-anm-cycles     extra full turns (0)    data-anm-ease       power3.inOut
//   data-anm-delay      seconds (0)             data-anm-from       start number (0)
//   data-anm-prefix     e.g. $                  data-anm-suffix     e.g. %, m+, " years"
//   data-anm-decimals   decimal places (0)      data-anm-no-comma   true = no thousands comma
//   data-anm-scrub      true or seconds         data-anm-end        end point when scrubbing
//   data-anm-fade       off = no fade in; or a direction, as in lib/gradient-reveal.js (right)
//   data-anm-fade-duration  seconds (1.1)       data-anm-fade-delay  seconds after the roll starts (0.35)
//   data-anm-fade-soft  width of the fade (0.8)  data-anm-fade-color  leading colour (#5f8a4a), or none
//   data-anm-disable    mobile, tablet, landscape, desktop          data-anm-markers  true
// Changes from the original:
//   - it resets once the number has left the bottom of the screen on scroll up, then plays again
//     on the next way down (the original played once). Leaving fully first means no visible jump.
//   - digits move by a share of their own height, so they stay lined up when the font size changes
//   - the number is invisible until it plays, then fades in behind the gradient-reveal sweep. The fade
//     starts a moment after the roll, so the row of zeros it starts from is never seen
//   - screen readers get the finished text, not the strip of digits
import { gsap, ScrollTrigger } from '../../lib/gsap-global.js';
import { DEFAULTS as REVEAL, setSweep, toAngle } from '../../lib/gradient-reveal.js';

var BREAKPOINTS = {
  mobile: '(max-width: 479px)',
  tablet: '(max-width: 991px)',
  landscape: '(orientation: landscape) and (max-width: 767px)',
  desktop: '(min-width: 992px)',
};

function num(value, fallback) {
  var n = parseFloat(value);
  return isNaN(n) ? fallback : n;
}

function getConfig(el) {
  var d = el.dataset;
  var scrub = d.anmScrub === 'true' ? true : num(d.anmScrub, false);
  return {
    value: d.anmCounter,
    from: num(d.anmFrom, 0),
    prefix: d.anmPrefix || '',
    suffix: d.anmSuffix || '',
    decimals: parseInt(d.anmDecimals, 10) || 0,
    mode: d.anmMode || 'roll',
    start: d.anmStart || 'top 80%',
    end: d.anmEnd || 'bottom 20%',
    scrub: scrub,
    duration: num(d.anmDuration, 1),
    delay: num(d.anmDelay, 0),
    ease: d.anmEase || 'power3.inOut',
    stagger: num(d.anmStagger, 0.1),
    cycles: parseInt(d.anmCycles, 10) || 0,
    markers: d.anmMarkers === 'true',
    noComma: d.anmNoComma === 'true',
  };
}

function isDisabled(el) {
  return (el.dataset.anmDisable || '').split(',').some(function (name) {
    var query = BREAKPOINTS[name.trim()];
    return query && window.matchMedia(query).matches;
  });
}

function format(value, config) {
  var parts = Math.abs(value).toFixed(config.decimals).split('.');
  if (!config.noComma) parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return config.prefix + (value < 0 ? '-' : '') + parts.join('.') + config.suffix;
}

function part(name, text) {
  var span = document.createElement('span');
  span.setAttribute('data-anm-counter-part', name);
  if (text !== undefined) span.textContent = text;
  return span;
}

// Swaps the element's text for a hidden copy (screen readers) and a visible box to animate in.
function mount(el, label) {
  var box = part('visual');
  box.setAttribute('aria-hidden', 'true');
  el.textContent = '';
  el.appendChild(part('label', label));
  el.appendChild(box);
  return box;
}

function buildRoll(box, tl, config) {
  var target = parseFloat(config.value);
  var strip = function (n) { return Math.abs(n).toFixed(config.decimals).replace('.', ''); };
  var leadingZero = /^0\d/.test(config.value);
  var digits = leadingZero ? config.value.replace(/[,.]/g, '') : strip(target);
  var fromDigits = strip(config.from);
  var length = Math.max(digits.length, fromDigits.length);
  digits = digits.padStart(length, '0');
  fromDigits = fromDigits.padStart(length, '0');

  if (config.prefix) box.appendChild(part('prefix', config.prefix));
  if (target < 0 || config.from < 0) {
    var sign = part('sign', '-');
    gsap.set(sign, { opacity: config.from < 0 ? 1 : 0 });
    box.appendChild(sign);
    tl.to(sign, { opacity: target < 0 ? 1 : 0, duration: config.duration * 0.3, ease: config.ease }, 0);
  }

  var row = part('digits');
  var steps = (config.cycles + 1) * 10;
  for (var i = 0; i < length; i++) {
    var fromEnd = length - 1 - i;             // 0 = last digit
    var place = fromEnd - config.decimals;    // 0 = units, negative = decimals
    if (config.decimals && place === -1) row.appendChild(part('decimal', '.'));

    var wrap = part('digit-wrap');
    var roller = part('digit-roller');
    for (var n = 0; n < steps; n++) {
      var cell = document.createElement('span');
      cell.textContent = n % 10;
      roller.appendChild(cell);
    }
    wrap.appendChild(roller);
    row.appendChild(wrap);
    if (!config.noComma && place > 0 && place % 3 === 0) row.appendChild(part('comma', ','));

    // Last digit first, like an odometer.
    tl.fromTo(roller,
      { yPercent: -100 * Number(fromDigits[i]) / steps },
      {
        yPercent: -100 * (config.cycles * 10 + Number(digits[i])) / steps,
        duration: config.duration, ease: config.ease, force3D: true,
      },
      fromEnd * config.stagger);
  }
  box.appendChild(row);
  if (config.suffix) box.appendChild(part('suffix', config.suffix));
}

function buildCount(box, tl, config) {
  var state = { v: config.from };
  var draw = function () { box.textContent = format(state.v, config); };
  tl.to(state, { v: parseFloat(config.value), duration: config.duration, ease: config.ease, onUpdate: draw }, 0);
  draw();
  return draw;
}

// The same sweep as data-anm-reveal, as a mask (the digits move, so they can't carry a text gradient).
// The leading colour is done per character, timed to when the sweep reaches it.
function addFade(el, box, tl) {
  var d = el.dataset;
  if (d.anmFade === 'off' || d.anmFade === 'false') return;
  var duration = num(d.anmFadeDuration, 1.1);
  var delay = num(d.anmFadeDelay, 0.35);
  var color = d.anmFadeColor || REVEAL.color;
  var angle = toAngle(d.anmFade || REVEAL.dir);
  box.setAttribute('data-anm-reveal-mask', '');
  setSweep(box, { angle: angle, soft: num(d.anmFadeSoft, 0.8), color: color }, true);
  tl.fromTo(box, { '--gr-p': 0 }, { '--gr-p': 1, duration: duration, ease: REVEAL.ease }, delay);
  if (color === 'none') return;
  var parts = [].slice.call(box.querySelectorAll('[data-anm-counter-part="prefix"], [data-anm-counter-part="sign"], [data-anm-counter-part="digit-wrap"], [data-anm-counter-part="comma"], [data-anm-counter-part="decimal"], [data-anm-counter-part="suffix"]'));
  if (!parts.length) parts = [box];
  if (Math.sin(angle * Math.PI / 180) < 0) parts.reverse(); // sweeping to the left
  tl.fromTo(parts, { color: color }, {
    color: getComputedStyle(el).color, duration: duration * 0.7, ease: 'sine.inOut', stagger: duration * 0.4 / parts.length,
  }, delay + duration * 0.25);
}

function initOne(el) {
  if (el.hasAttribute('data-anm-counter-ready') || isDisabled(el)) return;
  var config = getConfig(el);
  var target = parseFloat(config.value);
  if (isNaN(target)) return;
  el.setAttribute('data-anm-counter-ready', '');

  var emit = function (name) {
    el.dispatchEvent(new CustomEvent(name, { detail: { element: el, value: config.value } }));
  };
  var tl = gsap.timeline({ paused: true, onComplete: function () { emit('anm-counter-complete'); } });
  var box = mount(el, el.textContent.trim() || format(target, config));
  var redraw = (config.mode === 'count' ? buildCount : buildRoll)(box, tl, config);
  addFade(el, box, tl);

  // Inside the team section, which pins: the start points must include the pinned distance.
  // refreshPriority makes them measure after that pin, which is created later (team-intro.js);
  // without it the numbers play while the section is still pinned and they are off screen.
  var shared = { trigger: el, pinnedContainer: el.closest('[data-anm-team]') || undefined, refreshPriority: -1 };

  if (config.scrub !== false) {
    ScrollTrigger.create(Object.assign({}, shared, {
      start: 'clamp(' + config.start + ')', end: config.end,
      scrub: config.scrub, animation: tl, markers: config.markers,
    }));
    return;
  }

  var played = false;
  ScrollTrigger.create(Object.assign({}, shared, {
    start: 'clamp(' + config.start + ')', end: 'max', markers: config.markers,
    onEnter: function () {
      if (played) return; // came back up a little without leaving the screen
      played = true;
      emit('anm-counter-start');
      gsap.delayedCall(config.delay, function () { if (played) tl.play(0); });
    },
  }));
  ScrollTrigger.create(Object.assign({}, shared, {
    start: 'top bottom', end: 'max',
    onLeaveBack: function () {
      played = false;
      tl.pause(0);
      if (redraw) redraw();
    },
  }));
}

export function initCounters(root) {
  if (!gsap || !ScrollTrigger) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  [].forEach.call((root || document).querySelectorAll('[data-anm-counter]'), initOne);
}
