// Runs only on the portfolio page (see src/routes.js).
import { ready } from '../../lib/dom.js';
import './portfolio-hero.css';
import './portfolio-list.css';
import { initPortfolioHeroes } from './portfolio-hero.js';
import { initPortfolioLists } from './portfolio-list.js';

ready(() => {
  initPortfolioHeroes();
  initPortfolioLists();
});
