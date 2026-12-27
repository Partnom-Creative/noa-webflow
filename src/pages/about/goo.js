// The verticals: seven dots joined by gooey links, drawn as one SVG path (Figma 472:1837).
// Every vertical is the same seven dots on a hexagon, one in the middle; only the links and the turn differ.
// The dots gather in the middle, turn, and spread into the next shape. Links stretch, pinch and snap on the way.
//
//   const goo = createGoo(parent);
//   goo.show(0)     come up in the middle and spread into shape 0; called again with another number, change shape
//   goo.hide()      gather in the middle and go
//   goo.resize(px)  width of a shape
import { gsap } from '../../lib/gsap-global.js';

// Dot 0 is the middle one; 1-6 go clockwise. `first` is the angle of dot 1 (0 = right, -90 = top).
// dot = radius of a dot, neck = half the width of a link as a share of that radius; both measured in Figma (gap 1 = dot to dot).
const SHAPES = [
  // The Input: right, bottom right, bottom left, left, top left, top right
  { first: 0, dot: 0.3848, neck: 0.25, links: ['05', '06', '12', '23', '34'] },
  // The Infrastructure: top, top right, bottom right, bottom, bottom left, top left
  { first: -90, dot: 0.3848, neck: 0.25, links: ['01', '04', '12', '16', '23', '56'] },
  // The Intelligence: as The Input
  { first: 0, dot: 0.3848, neck: 0.25, links: ['01', '04', '03', '06', '12', '45'] },
  // The Impossible: as The Infrastructure
  { first: -90, dot: 0.3434, neck: 0.16, links: ['01', '04', '03', '05', '23', '56'] },
];
const WIDE = 2.77;         // a shape's width in gaps
const GATHER = 0.2;        // how close to the middle the dots come between two shapes (0 = all on one spot)
const FAT = 1.3;           // how much bigger the dots are while gathered
const IN = 0.5;            // seconds to gather
const OUT = 0.95;          // seconds to spread
const STAGGER = 0.035;     // seconds between dots
const LINK = 0.6;          // seconds for a link to form
const NEAR = [2.05, 2.45]; // distance in radii under which any two dots melt together, and where they let go
const PINHOLE = 1.92;      // distance in radii under which the gap between three dots closes

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const f2 = (v) => v.toFixed(2);

// A link between two dots of radius r: two arcs that touch both dots. `on` 1 = the full neck; towards 0 it thins,
// snaps in the middle and the two tips sink back into their dots.
function neck(a, b, r, width, on) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const D = Math.hypot(dx, dy) / 2;
  if (D < r * 0.02 || on <= 0) return '';
  const cut = D < r ? Math.sqrt(r * r - D * D) : 0;     // half the seam of two overlapping dots
  const n = lerp(D < r ? cut : r - D, cut + (r - cut) * width, on);
  const f = (D * D - r * r + n * n) / (2 * (r - n));    // radius of the arcs
  const h = f + n;                                      // their distance from the axis
  if (!(f > 0.01) || h < 0) return '';
  const ux = dx / (2 * D), uy = dy / (2 * D), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const at = (x, y) => `${f2(mx + ux * x - uy * y)} ${f2(my + uy * x + ux * y)}`;
  const tx = D - (r * D) / (r + f), ty = (r * h) / (r + f);
  const arc = `A${f2(f)} ${f2(f)} 0 0 1 `;
  if (n > 0) return `M${at(-tx, ty)}${arc}${at(tx, ty)}L${at(tx, -ty)}${arc}${at(-tx, -ty)}Z`;
  const tip = Math.sqrt(Math.max(0, f * f - h * h));
  return `M${at(-tx, ty)}${arc}${at(-tip, 0)}${arc}${at(-tx, -ty)}Z`
    + `M${at(tx, -ty)}${arc}${at(tip, 0)}${arc}${at(tx, ty)}Z`;
}

export function createGoo(parent) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'ab_goo');
  svg.setAttribute('aria-hidden', 'true');
  const path = svg.appendChild(document.createElementNS(NS, 'path'));
  parent.appendChild(svg);

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dots = Array.from({ length: 7 }, () => ({ far: 0, angle: 0 }));   // distance from the middle and angle, in gaps and degrees
  const body = { dot: 0, neck: 0.25 };
  const links = {};
  for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) links[`${i}${j}`] = { i, j, on: 0 };
  const all = Object.values(links);
  let unit = 100;
  let shape = -1;
  let turned = 0;     // the hexagon's angle, always growing, so every change turns the dots
  let shift = 0;      // which place of the shape dot 1 stands on
  let tl = null;

  function draw() {
    const r = body.dot * unit;
    if (r < 0.1) { path.setAttribute('d', ''); return; }
    const at = dots.map((d) => {
      const a = (d.angle * Math.PI) / 180;
      return { x: Math.cos(a) * d.far * unit, y: Math.sin(a) * d.far * unit };
    });
    let d = '';
    at.forEach((p) => { d += `M${f2(p.x + r)} ${f2(p.y)}a${f2(r)} ${f2(r)} 0 1 0 ${f2(-2 * r)} 0a${f2(r)} ${f2(r)} 0 1 0 ${f2(2 * r)} 0Z`; });
    all.forEach((l) => {
      const gap = Math.hypot(at[l.i].x - at[l.j].x, at[l.i].y - at[l.j].y) / r;
      const on = Math.max(l.on, 1 - smooth(NEAR[0], NEAR[1], gap));
      d += neck(at[l.i], at[l.j], r, body.neck, on);
    });
    // three dots about to close up: fill the pinhole left between them
    for (let i = 1; i < 7; i++) {
      const p = at[0], q = at[(i % 6) + 1], o = at[i];
      const wide = Math.max(Math.hypot(p.x - q.x, p.y - q.y), Math.hypot(q.x - o.x, q.y - o.y), Math.hypot(o.x - p.x, o.y - p.y));
      if (wide < r * PINHOLE) d += `M${f2(p.x)} ${f2(p.y)}L${f2(q.x)} ${f2(q.y)}L${f2(o.x)} ${f2(o.y)}Z`;
    }
    path.setAttribute('d', d);
  }

  // Which dots a shape links, given where dot 1 stands.
  const place = (dot) => (dot ? ((dot - 1 + shift) % 6) + 1 : 0);
  const linked = (to, l) => {
    const p = [place(l.i), place(l.j)].sort();
    return to.links.includes(p.join(''));
  };

  function show(next) {
    if (next === shape) return;
    const from = shape;
    const to = SHAPES[next];
    shape = next;
    // on to the new shape's angle, at least a sixth of a turn further
    const before = turned;
    turned += 60;
    while ((((turned - to.first) % 60) + 60) % 60) turned += 30;
    shift = ((Math.round((turned - to.first) / 60) % 6) + 6) % 6;
    if (tl) tl.kill();
    tl = gsap.timeline({ onUpdate: draw });
    const t0 = from < 0 ? 0.25 : IN * 0.55;
    if (from < 0) {
      if (body.dot < 0.01) dots.forEach((d, k) => { d.far = 0; d.angle = before + (k - 1) * 60; });
      tl.to(body, { dot: to.dot * FAT, neck: to.neck, duration: 0.45, ease: 'power2.out' }, 0);
      tl.to(all, { on: 0, duration: 0.2, ease: 'none' }, 0);   // left over when it comes back halfway through leaving
    } else {
      tl.to(all, { on: 0, duration: IN * 0.7, ease: 'power2.in' }, 0);
      tl.to(body, { dot: to.dot * FAT, neck: to.neck, duration: IN, ease: 'sine.inOut' }, 0);
      tl.to(dots.slice(1), { far: GATHER, angle: (k) => lerp(before, turned, 0.4) + k * 60, duration: IN, ease: 'power2.inOut' }, 0);
    }
    dots.slice(1).forEach((d, k) => {
      tl.to(d, { far: 1, angle: turned + k * 60, duration: OUT, ease: 'noaAboutInOut' }, t0 + k * STAGGER);
    });
    tl.to(body, { dot: to.dot, duration: OUT, ease: 'noaAboutInOut' }, t0 + 0.08);
    tl.to(all.filter((l) => linked(to, l)), { on: 1, duration: LINK, ease: 'sine.inOut' }, t0 + OUT * 0.45);
    if (still) tl.progress(1);
  }

  function hide() {
    if (shape < 0) return;
    shape = -1;
    if (tl) tl.kill();
    tl = gsap.timeline({ onUpdate: draw });
    tl.to(all, { on: 0, duration: 0.3, ease: 'power2.in' }, 0);
    tl.to(dots.slice(1), { far: 0, duration: 0.4, ease: 'power2.inOut' }, 0);
    tl.to(body, { dot: 0, duration: 0.3, ease: 'power2.in' }, 0.22);
    if (still) tl.progress(1);
  }

  return { show, hide, resize: (px) => { unit = px / WIDE; draw(); } };
}
