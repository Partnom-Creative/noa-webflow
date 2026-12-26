// Runs only on team profiles, the Team CMS template /team/<slug> (see src/routes.js).
import { ready } from '../../lib/dom.js';
import { initTeamProfile } from './team-profile.js';
import { initProfileIntro } from './profile-intro.js';
import './team-profile.css';

ready(() => {
  initTeamProfile(); // first: takes empty fields out
  initProfileIntro();
});
