// Runs only on story pages, the Stories CMS template /stories/<slug> (see src/routes.js).
import { ready } from '../../lib/dom.js';
import { initStory } from './story.js';
import { initStoryIntro } from './story-intro.js';
import { initRelated } from './related.js';
import { initStoriesCarousel } from '../../lib/stories-slider.js';
import '../../lib/stories-slider.css';
import '../../lib/link-previews.css';
import './story.css';

ready(() => {
  initStory(); // first: takes empty fields out
  initRelated(); // before the slider: leaves only the related cards
  initStoryIntro();
  initStoriesCarousel(); // "Related articles", the home page's Stories slider
});
