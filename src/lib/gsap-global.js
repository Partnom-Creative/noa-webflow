// GSAP comes from Webflow, not from this bundle.
// Webflow loads it when Site settings > GSAP is on (core + ScrollTrigger, SplitText, CustomEase),
// and Webflow keeps it up to date. Its <script> tags sit at the end of <body>, so they have run
// before our page bundles (loaded on DOMContentLoaded) are evaluated.
// Every file imports GSAP from here, never from the 'gsap' npm package.
const w = window;

if (!w.gsap) {
  console.error('[noa] GSAP not found. Turn on GSAP (and ScrollTrigger, SplitText, CustomEase) in Webflow Site settings, then publish.');
}

export const gsap = w.gsap;
export const ScrollTrigger = w.ScrollTrigger;
export const SplitText = w.SplitText;
export const CustomEase = w.CustomEase;

if (gsap) {
  const plugins = [ScrollTrigger, SplitText, CustomEase].filter(Boolean);
  if (plugins.length) gsap.registerPlugin(...plugins);
}
