// Runs only on the Stories page, /stories (see src/routes.js).
import { ready } from '../../lib/dom.js';
import { initFeaturedStories } from './featured.js';
import { initFilter } from './filter.js';
import { initStoriesList } from './list.js';
import '../../lib/image-blur.css';
import '../portfolio/portfolio-list.css';
import './stories.css';
import './list.css';

ready(() => {
  const featured = initFeaturedStories();
  const list = initStoriesList((type) => { // a tab of the list was clicked
    menu?.set(type);
    featured?.filter(type);
  });
  const menu = initFilter((list || featured)?.types || [], (type) => { // "Filter by" in the hero was used
    featured?.filter(type);
    list?.filter(type);
  });
});
