// Builds, bumps the version, commits, tags and pushes. jsDelivr then serves the tag.
//   npm run release            1.0.3 -> 1.0.4
//   npm run release -- minor   1.0.3 -> 1.1.0
//   npm run release -- major   1.0.3 -> 2.0.0
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sh = (cmd) => execSync(cmd, { stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
const kind = process.argv[2] || 'patch';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const [maj, min, pat] = pkg.version.split('.').map(Number);
const next = kind === 'major' ? `${maj + 1}.0.0` : kind === 'minor' ? `${maj}.${min + 1}.0` : `${maj}.${min}.${pat + 1}`;
const tag = `v${next}`;

const remote = sh('git remote get-url origin');
const repo = remote.replace(/^.*github\.com[:/]/, '').replace(/\.git$/, '');

// Previews for links in new stories. Never blocks a release.
try { execSync('node scripts/link-previews.mjs', { stdio: 'inherit', timeout: 180000 }); } catch { console.warn('Link previews not refreshed.'); }

execSync('node build.mjs', { stdio: 'inherit' });
pkg.version = next;
writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');

sh('git add -A');
sh(`git commit -m "Release ${tag}"`);
sh(`git tag -a ${tag} -m "Release ${tag}"`);
execSync('git push origin HEAD --follow-tags', { stdio: 'inherit' });

// Commit hash, not the tag: jsDelivr can take a while to notice new tags, a commit URL works at once
// and can never change.
const sha = sh(`git rev-list -n 1 ${tag}`);
const url = `https://cdn.jsdelivr.net/gh/${repo}@${sha}/dist/loader.js`;
// Hash the file exactly as committed in the tag (what jsDelivr serves), not the working copy.
const tagged = execSync(`git show ${tag}:dist/loader.js`);
const sri = 'sha384-' + createHash('sha384').update(tagged).digest('base64');
writeFileSync('.last-release.json', JSON.stringify({ version: next, tag, sha, url, integrity: sri }, null, 2) + '\n');

console.log(`\nReleased ${tag}`);
console.log(`Loader URL: ${url}`);
console.log(`Integrity:  ${sri}`);
console.log('\nNext: point the Webflow site script at this version and publish the site.');
