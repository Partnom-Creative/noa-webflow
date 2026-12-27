// Builds src/.
//   node build.mjs          production build into dist/ (committed, served by jsDelivr)
//   node build.mjs --dev    watch + serve .dev/ on http://localhost:3333 (never touches dist/)
import * as esbuild from 'esbuild';
import { readdirSync, existsSync, rmSync } from 'node:fs';

const dev = process.argv.includes('--dev');
const PORT = Number(process.env.DEV_PORT) || 3333;
const OUT = dev ? (process.env.DEV_DIR || '.dev') : 'dist';

const pageNames = readdirSync('src/pages', { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`src/pages/${d.name}/index.js`))
  .map((d) => d.name);

const entryPoints = [
  { in: 'src/global/index.js', out: 'global' },
  ...pageNames.map((name) => ({ in: `src/pages/${name}/index.js`, out: `pages/${name}` })),
];

const common = {
  bundle: true,
  minify: !dev,
  sourcemap: dev ? 'inline' : false,
  target: ['es2020'],
  logLevel: 'info',
  legalComments: 'none',
};

// Global + page bundles: one self-contained script each. Not ES modules, because the page transition runs them
// again in the same window (src/global/page-swap.js) and a browser runs a module only once.
const modules = {
  ...common,
  entryPoints,
  outdir: OUT,
  format: 'iife',
  metafile: true,
};

// Tells the loader which pages exist and which ones have their own CSS.
function pagesManifest(metafile) {
  const out = {};
  for (const name of pageNames) out[name] = { css: false };
  for (const [file, info] of Object.entries(metafile.outputs)) {
    const m = file.match(/^(?:dist|\.dev[\w-]*)\/pages\/([^/]+)\.css$/);
    if (m && info.bytes > 0 && out[m[1]]) out[m[1]].css = true;
  }
  return out;
}

const loader = (manifest) => ({
  ...common,
  entryPoints: ['src/loader.js'],
  outfile: `${OUT}/loader.js`,
  format: 'iife',
  define: { __PAGES__: JSON.stringify(manifest) },
});

// Start every production build from an empty dist/ so removed pages do not linger.
const cleanDist = {
  name: 'clean-dist',
  setup(build) {
    build.onStart(() => rmSync(OUT, { recursive: true, force: true }));
  },
};

if (dev) {
  let loaderCtx = null;
  const rebuildLoader = {
    name: 'rebuild-loader',
    setup(build) {
      build.onEnd(async (result) => {
        if (!result.metafile) return;
        if (loaderCtx) await loaderCtx.dispose();
        loaderCtx = await esbuild.context(loader(pagesManifest(result.metafile)));
        await loaderCtx.rebuild();
      });
    },
  };
  rmSync(OUT, { recursive: true, force: true }); // once at startup, so snapshot pages in .dev/ survive rebuilds
  const ctx = await esbuild.context({ ...modules, plugins: [rebuildLoader] });
  await ctx.watch();
  await ctx.serve({ servedir: OUT, port: PORT, cors: { origin: '*' } });
  console.log(`\nServing .dev/ on http://localhost:${PORT}`);
  console.log(`On the Webflow site, run in the console:  localStorage.noaDev = 'http://localhost:${PORT}'  then reload.\n`);
} else {
  const result = await esbuild.build({ ...modules, plugins: [cleanDist] });
  await esbuild.build(loader(pagesManifest(result.metafile)));
}
