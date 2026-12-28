// Which page bundle runs on which URL.
// Key = Webflow page path (no trailing slash). Value = folder name in src/pages/.
// A trailing "/*" matches every page under that path (e.g. CMS template pages).
//
// You can also skip this file for a page: in the Webflow Designer, select Body,
// add the custom attribute  data-page = "home"  and that bundle loads instead.
export default {
  '/': 'home',
  '/about': 'about',
  '/portfolio': 'portfolio',
  '/case-studies/*': 'company',
  '/stories': 'stories',
  '/stories/*': 'story',
  '/team': 'team',
  '/team/*': 'team-profile',
  // Legal pages: sticky page name on the left, text on the right.
  '/terms-of-use': 'legal',
  '/privacy': 'legal',
  '/sustainability': 'legal',
  '/esg': 'legal',
};
