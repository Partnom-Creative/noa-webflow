// Exposes the bundled GSAP as window.gsap for older scripts that expect the global
// (e.g. the sphere hero), so GSAP is only downloaded once.
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(CustomEase);
window.gsap = gsap;
window.CustomEase = CustomEase;
export { gsap, CustomEase };
