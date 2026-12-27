// Sets the link of every story card in root, from the two attributes bound in Webflow:
// [data-st-slug] (Slug) and [data-st-ext] (External Link).
// A card opens its External Link in a new tab when it has one, otherwise /stories/<slug>.
export function setStoryLinks(root) {
  root.querySelectorAll('[data-st-slug]').forEach((a) => {
    const ext = (a.getAttribute('data-st-ext') || '').trim();
    const slug = (a.getAttribute('data-st-slug') || '').trim();
    if (ext) {
      a.setAttribute('href', ext);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    } else if (slug) {
      a.setAttribute('href', '/stories/' + slug);
    }
  });
}
