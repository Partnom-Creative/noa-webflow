// Runs only on company profile pages, the Portfolio CMS template (see src/routes.js).
import { ready } from '../../lib/dom.js';
import './company.css';
import { initCompany } from './company.js';

ready(() => {
  initCompany();
});
