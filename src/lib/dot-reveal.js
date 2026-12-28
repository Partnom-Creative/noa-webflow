// Dotted hover: a faint grid of small square dots that lights up and grows in a soft circle around the pointer.
// The circle trails the pointer a little and fades away when the pointer leaves.
//   const dots = createDotReveal(box);  dots.start();  dots.stop();
// The box is a layer from Webflow (its text colour is the colour of the dots); this adds the canvas inside it.
const SPACING = 16;   // px between dots
const SIZE = 1.5;     // px, side of a dot at rest
const GROWN = 2.5;    // px, side of a dot right under the pointer
const BASE = 0.13;    // opacity of the grid at rest
const RADIUS = 220;   // px, reach of the light around the pointer
const BRIGHT = 0.32;  // opacity of a dot right under the pointer: just enough to see it is lit
const FOLLOW = 0.264; // 0-1, how fast the light catches up with the pointer
const FADE = 0.12;    // 0-1, how fast it comes and goes

export function createDotReveal(box) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  box.append(canvas);

  const mouse = { x: 0, y: 0 }, mid = { x: 0, y: 0 }, pos = { x: 0, y: 0 };
  let presence = 0, target = 0, frame = 0, running = false, seen = false;
  let width = 0, height = 0, color = '#fff';
  const screen = { x: 0, y: 0 }; // the pointer on the screen; the box may scroll under it

  function measure() {
    const rect = box.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ({ width, height } = rect);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    color = getComputedStyle(box).color;
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    const startX = (width % SPACING) / 2, startY = (height % SPACING) / 2; // centred in the box
    for (let y = startY; y <= height; y += SPACING) {
      for (let x = startX; x <= width; x += SPACING) {
        let light = 0; // 0 at rest, 1 right under the pointer
        if (presence > 0) {
          const t = 1 - Math.hypot(x - pos.x, y - pos.y) / RADIUS;
          if (t > 0) light = t * t * (3 - 2 * t) * presence;
        }
        const size = SIZE + (GROWN - SIZE) * light;
        ctx.globalAlpha = BASE + (BRIGHT - BASE) * light;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
    }
  }

  function tick() {
    frame = 0;
    if (!running) return;
    if (presence < 0.02 && target) { Object.assign(mid, mouse); Object.assign(pos, mouse); } // appear where the pointer is, not where it was
    for (const axis of ['x', 'y']) {
      mid[axis] += (mouse[axis] - mid[axis]) * FOLLOW;
      pos[axis] += (mid[axis] - pos[axis]) * FOLLOW;
    }
    presence += (target - presence) * FADE;
    if (Math.abs(target - presence) < 0.002) presence = target;
    draw();
    // Rest once nothing moves any more; the next pointer move wakes it up.
    if (presence !== target || (presence && Math.hypot(mouse.x - pos.x, mouse.y - pos.y) > 0.1)) wake();
  }
  function wake() { if (running && !frame) frame = requestAnimationFrame(tick); }

  function place() {
    if (!box.isConnected) { api.stop(); return; } // the page was swapped for another one
    const rect = box.getBoundingClientRect();
    mouse.x = screen.x - rect.left;
    mouse.y = screen.y - rect.top;
    target = mouse.x >= 0 && mouse.y >= 0 && mouse.x <= rect.width && mouse.y <= rect.height ? 1 : 0;
    wake();
  }
  function move(e) { screen.x = e.clientX; screen.y = e.clientY; seen = true; place(); }
  function scroll() { if (seen) place(); }
  function leave() { seen = false; target = 0; wake(); }
  function lift(e) { if (e.pointerType !== 'mouse') leave(); } // a finger is gone once it lifts
  const observer = new ResizeObserver(measure);

  const api = {
    start() {
      if (running) return;
      running = true;
      observer.observe(box);
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('scroll', scroll, { passive: true });
      window.addEventListener('pointerup', lift);
      window.addEventListener('pointercancel', leave);
      document.documentElement.addEventListener('pointerleave', leave);
    },
    stop() {
      if (!running) return;
      running = false;
      presence = target = 0;
      seen = false;
      cancelAnimationFrame(frame);
      frame = 0;
      observer.disconnect();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('pointerup', lift);
      window.removeEventListener('pointercancel', leave);
      document.documentElement.removeEventListener('pointerleave', leave);
    },
  };
  return api;
}
