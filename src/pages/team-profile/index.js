// Runs only on team profiles, the Team CMS template /team/<slug> (see src/routes.js).
import { ready } from '../../lib/dom.js';
import { initTeamProfile } from './team-profile.js';
import { initProfileIntro } from './profile-intro.js';
import { initStoriesCarousel } from '../../lib/stories-slider.js';
import '../../lib/stories-slider.css';
import './team-profile.css';

ready(() => {
  initTeamProfile(); // first: takes empty fields out
  initProfileIntro();
  initStoriesCarousel(); // "Articles and press", the home page's Stories slider
});
