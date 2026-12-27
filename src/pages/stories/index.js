// Runs only on the Stories page, /stories (see src/routes.js).
import { ready } from '../../lib/dom.js';
import { initFeaturedStories } from './featured.js';
import { initStoriesList } from './list.js';
import '../../lib/image-blur.css';
import '../portfolio/portfolio-list.css';
import './stories.css';
import './list.css';

ready(() => {
  initFeaturedStories();
  initStoriesList();
});
