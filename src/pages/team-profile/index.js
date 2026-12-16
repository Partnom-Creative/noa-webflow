// Runs only on team profiles, the Team CMS template /team/<slug> (see src/routes.js).
import { ready } from '../../lib/dom.js';
import { initTeamProfile } from './team-profile.js';

ready(() => {
  initTeamProfile();
});
