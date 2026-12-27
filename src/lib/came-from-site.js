// True when going back leads to another page of this site, so a "Back" link can use the browser's history.
export function cameFromSite() {
  const entry = history.state && history.state.noa; // kept by src/global/page-swap.js
  if (entry && entry.i > 0) return true;
  if (history.length < 2 || !document.referrer) return false;
  try { return new URL(document.referrer).origin === location.origin; } catch (e) { return false; }
}
