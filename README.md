# noa — Webflow custom code

All custom JS and CSS for the noa Webflow site lives here, not in Webflow and not in Slater.
GitHub hosts it, jsDelivr serves it, and Webflow loads it with **one script tag** in the site `<head>`.
No character limits.

## How it's organised

```
src/
  loader.js          the only file Webflow loads; it pulls in everything else
  routes.js          which page bundle runs on which URL
  global/            runs on EVERY page   (index.js + global.css)
  pages/<name>/      runs on ONE page     (index.js, optional <name>.css imported from it)
  lib/               shared helpers, imported where needed
dist/                build output, committed (jsDelivr serves it from the git tag)
_archive/            the old Slater/footer versions, kept for reference
```

- **Site-wide JS/CSS:** edit `src/global/`.
- **Per-page JS/CSS:** create `src/pages/about/index.js` (import `./about.css` from it if you need CSS),
  then either add `'/about': 'about'` to `src/routes.js`, or in the Webflow Designer select **Body** and add the
  custom attribute `data-page="about"`. `'/blog/*': 'post'` matches every page under `/blog/` (CMS templates).
- Libraries: `npm install <lib>` and `import` it. Code used by several bundles is split into `dist/chunks/` and downloaded once.

## Commands

```bash
npm run dev       # watch + serve on http://localhost:3333
npm run build     # production build into dist/
npm run release   # build, bump version, commit, tag, push (add -- minor / -- major)
npm run snapshot  # copy a live page into .dev/ so `npm run dev` runs your local code on real markup
```

## Testing local code on the real site

1. `npm run dev`
2. On the live or staging Webflow site, open the browser console and run `localStorage.noaDev = 'http://localhost:3333'`, then reload.
3. The page now runs your local code. Turn it off with `delete localStorage.noaDev`.

Works in Chrome. Safari blocks loading `http://localhost` from an `https` page.

## Shipping a change

1. `npm run release` prints the new loader URL and its integrity hash.
2. Point the Webflow site's registered script at the new version (Claude does this through the Webflow API).
3. Publish the Webflow site.

Each release is a git tag (`v1.0.4`). Webflow loads it by its commit hash (works on jsDelivr instantly and never changes), so a bad release is undone by pointing Webflow back at the previous version.
