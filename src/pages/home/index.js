// Runs only on the home page (see src/routes.js).
import './home.css';
import { ready } from '../../lib/dom.js';
import { initGooeyPreloader } from './gooey-preloader.js';
import { initGooeyPreloaderLogo, wantsLogoVariant } from './gooey-preloader-logo.js';
import { initHeroIntro } from './hero-intro.js';
import { initHeroShrink } from './hero-shrink.js';
import './column-gallery.css';
import { initColumnGalleries } from './column-gallery.js';
import './edge-carousel.css';
import { initEdgeCarousels } from './edge-carousel.js';
import './founder-video.css';
import './vimeo-lightbox.css';
import { initFounderVideos } from './founder-video.js';
import { initTextFills } from './text-fill.js';
import './team.css';
import './counter.css';
import { initTeam } from './team.js';
import { initTeamIntro } from './team-intro.js';
import '../../lib/stories-slider.css';
import { initStoriesCarousel } from '../../lib/stories-slider.js';
import './footer-scene.css';

ready(() => {
  initHeroIntro(); // before the preloader, so it is listening when the reveal starts
  // ?loader=logo runs the blob-logo test variation instead of the original preloader.
  if (wantsLogoVariant()) initGooeyPreloaderLogo(); else initGooeyPreloader();
  initHeroShrink();
  initColumnGalleries();
  initEdgeCarousels();
  initFounderVideos();
  initTextFills();
  initTeam();
  initTeamIntro();
  initStoriesCarousel();
});
