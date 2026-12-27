// Runs only on company profile pages, the Portfolio CMS template (see src/routes.js).
import { ready } from '../../lib/dom.js';
import '../../lib/link-previews.css';
import './company.css';
import { initCompany } from './company.js';

ready(() => {
  initCompany();
});
