// Footer component: everything you see is in Webflow. While the footer is near the screen this adds the flowing colours
// to [data-mesh-gradient] (src/lib/mesh-gradient.js) and the dotted hover to [data-dot-reveal] (src/lib/dot-reveal.js),
// and keeps the numbers beside Portfolio and Team right.
import { createDotReveal } from '../lib/dot-reveal.js';
import { createMeshGradient } from '../lib/mesh-gradient.js';
import { refreshCounts } from './nav-menu.js';

const NEAR = { rootMargin: '300px 0px' };

export function initFooter() {
  document.querySelectorAll('[data-mesh-gradient]').forEach((box) => {
    let gradient = null, tried = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!box.isConnected) { gradient?.dispose(); observer.disconnect(); return; } // the page was swapped for another one
      if (entry.isIntersecting && !tried) { tried = true; gradient = createMeshGradient(box); }
    }, NEAR);
    observer.observe(box);
  });

  document.querySelectorAll('[data-dot-reveal]').forEach((box) => {
    const dots = createDotReveal(box);
    const footer = box.parentElement;
    let counted = false;
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) { dots.stop(); return; }
      dots.start();
      if (!counted) { counted = true; refreshCounts(footer); }
    }, NEAR).observe(box);
  });
}
