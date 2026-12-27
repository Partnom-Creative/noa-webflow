// Team page (/team). Figma "Web Dev - Fund III", node 94:3259.
// The filter tabs (All / Investment team / Platform / Venture partners) and the list / grid toggle come from the
// Portfolio list script (src/pages/portfolio/portfolio-list.js); this file points each row at its profile
// and swaps the Designer's placeholder arrow character for the client's dotted arrow.
//
// Markup lives in the Designer (Team page):
//   section.sp_hero_wrap                                 same hero as /stories: h1 + [data-tl-count]
//   section.pf_list_wrap.tl_wrap[data-anm-flip-filter]   data-ffg-noun="people", data-ffg-label
//     [data-anm-ffg-bar]                                   empty; tabs + toggle are built in here
//     .tl_list[data-anm-ffg-list]                          Team Collection List, sorted by Order
//       .tl_item[data-anm-ffg-item]
//         a.tl_link[data-tl-link]
//           .tl_media[data-anm-ffg-media] > img.tl_img     Photo
//           .tl_name, .tl_role, .tl_arrow
//           .tl_slug[data-tl-slug]                         hidden, Slug field
//           .tl_slug[data-anm-ffg-vertical]                hidden, Team group field (drives the filter tabs)
import { $, $$ } from '../../lib/dom.js';
import { dottedArrow } from '../../lib/dotted-arrow.js';

export function initTeamLinks() {
  const links = $$('[data-tl-link]');
  links.forEach((link) => {
    const slug = link.querySelector('[data-tl-slug]')?.textContent.trim();
    if (slug) link.setAttribute('href', `/team/${slug}`);
    const arrow = link.querySelector('.tl_arrow');
    if (arrow) arrow.innerHTML = dottedArrow('tl_arrow_icon');
  });
  // The number beside the page title: everyone in the list.
  const count = $('[data-tl-count]');
  if (count) count.textContent = links.length;
}
