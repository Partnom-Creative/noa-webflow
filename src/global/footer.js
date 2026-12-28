// Footer component: everything you see is in Webflow. This adds the dotted hover to [data-dot-reveal]
// (src/lib/dot-reveal.js), only while the footer is near the screen, and keeps the numbers beside Portfolio and Team right.
import { createDotReveal } from '../lib/dot-reveal.js';
import { refreshCounts } from './nav-menu.js';

export function initFooter() {
  document.querySelectorAll('[data-dot-reveal]').forEach((box) => {
    const dots = createDotReveal(box);
    const footer = box.parentElement;
    let counted = false;
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) { dots.stop(); return; }
      dots.start();
      if (!counted) { counted = true; refreshCounts(footer); }
    }, { rootMargin: '300px 0px' }).observe(box);
  });
}
