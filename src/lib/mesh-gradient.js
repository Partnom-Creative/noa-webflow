// Flowing mesh gradient: soft spots of colour that drift into each other without stopping.
// The effect is Paper Shaders' Mesh Gradient (https://shaders.paper.design, Apache 2.0, licenses/paper-shaders.txt).
//   const gradient = createMeshGradient(box);  gradient.dispose();
// The box is a layer from Webflow; its colours are in the attribute data-mesh-gradient, split by commas (up to 10,
// a colour written twice covers more). It pauses itself off screen and in a hidden tab, and stands still for people
// who asked for less motion. Without WebGL there is no canvas and the background from Webflow stays.
import { ShaderMount, meshGradientFragmentShader, getShaderColorFromString, defaultObjectSizing, ShaderFitOptions } from '@paper-design/shaders';

const SPEED = 0.35;        // 1 is the effect's own speed
const DISTORTION = 0.45;   // 0-1, how much the colours bend; high values fold them into visible edges
const SWIRL = 0;           // 0-1, how much they turn around the middle
const FALLOFF = 2.8;       // how fast a colour gives way to the next; lower is blurrier (the effect's own is 3.5)
const CORE = 0.035;        // size of the soft middle of a colour; higher is blurrier (the effect's own is 0.001)
const MAX_PIXELS = 400000; // it is all blur, so a small canvas looks the same and costs far less

// The effect with a softer blend, as if seen through frosted glass. Done in the shader: a CSS blur this size over a
// moving canvas is slow.
const softShader = meshGradientFragmentShader
  .replace('pow(dist, 3.5)', `pow(dist, ${FALLOFF.toFixed(3)})`)
  .replace('(dist + 1e-3)', `(dist + ${CORE.toFixed(4)})`);

export function createMeshGradient(box) {
  const colors = box.dataset.meshGradient.split(',').map((c) => c.trim()).filter(Boolean);
  if (!colors.length) return null;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const speed = () => (still.matches ? 0 : SPEED);
  const size = defaultObjectSizing;
  let mount;
  try {
    mount = new ShaderMount(box, softShader, {
      u_colors: colors.map(getShaderColorFromString),
      u_colorsCount: colors.length,
      u_distortion: DISTORTION,
      u_swirl: SWIRL,
      u_grainMixer: 0,
      u_grainOverlay: 0,
      u_fit: ShaderFitOptions.cover,
      u_scale: size.scale,
      u_rotation: size.rotation,
      u_offsetX: size.offsetX,
      u_offsetY: size.offsetY,
      u_originX: size.originX,
      u_originY: size.originY,
      u_worldWidth: size.worldWidth,
      u_worldHeight: size.worldHeight,
    }, undefined, speed(), 0, 1, MAX_PIXELS);
  } catch (e) {
    box.querySelector('canvas')?.remove(); // no WebGL here
    return null;
  }
  const change = () => mount.setSpeed(speed());
  still.addEventListener('change', change);
  return {
    dispose() { still.removeEventListener('change', change); mount.dispose(); },
  };
}
