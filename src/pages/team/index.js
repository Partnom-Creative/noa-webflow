// Runs only on the Team page, /team (see src/routes.js).
import { ready } from '../../lib/dom.js';
import '../portfolio/portfolio-list.css';
import './team-list.css';
import { heroWipe } from '../../lib/hero-wipe.js';
import { initTeamLinks } from './team-list.js';
import { initPortfolioLists } from '../portfolio/portfolio-list.js';

ready(() => {
  initTeamLinks(); // before the filter list, which drops links still pointing at "#"
  initPortfolioLists();
  heroWipe([document.querySelector('.sp_hero_title'), document.querySelector('.sp_hero_count')]); // after the count is filled in
});
