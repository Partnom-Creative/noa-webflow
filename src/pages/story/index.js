// Runs only on story pages, the Stories CMS template /stories/<slug> (see src/routes.js).
import { ready } from '../../lib/dom.js';
import { initStory } from './story.js';
import { initStoryIntro } from './story-intro.js';
import './story.css';

ready(() => {
  initStory(); // first: takes empty fields out
  initStoryIntro();
});
