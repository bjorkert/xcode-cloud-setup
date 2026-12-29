// node build.mjs (on a Mac) puts each app's page and signed shortcut in docs/, which GitHub Pages serves. node build.mjs trio builds only that one.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { apps, fill } from './apps.mjs';
const here = p => new URL(p, import.meta.url), read = p => readFileSync(here(p), 'utf8');
const wanted = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(apps);
for (const key of wanted) {
  const app = apps[key]; if (!app) throw new Error('no app called ' + key);
  const source = (app.identifiers ? fill(read('identifiers.js'), app) + '\n' : '') + fill(read('form.js'), app), out = 'docs/' + app.folder; mkdirSync(here(out), { recursive: true });
  const mark = 'javascript:' + encodeURIComponent(source + ';void 0');
  writeFileSync(here(out + 'index.html'), fill(read(app.page || 'page.html'), app).replace('BOOKMARK_TEXT', () => mark));
  writeFileSync(here(`bookmarklet-${key}.txt`), mark);
  const name = `${app.shortcut || `Set Up ${app.name} Builds`}.shortcut`, raw = `${mkdtempSync(tmpdir() + '/xcode-cloud-shortcut-')}/${name}`; // its own folder: two builds at once must not mix
  const setting = /const LATEST = '(\w+)'/.exec(source)?.[1], pattern = /WFMatchTextPattern='([^']+)'/.exec(read('shortcut.py'))?.[1];
  if (!setting || !pattern?.split('|').includes(setting)) throw new Error('the shortcut does not tell the form whether the build script has automatic updates');
  execFileSync('python3', ['-I', here('shortcut.py').pathname, raw, app.name, app.fork, app.branches], { input: source });
  execFileSync('shortcuts', ['sign', '--mode', 'anyone', '--input', raw, '--output', here(out).pathname + name], { timeout: 50000, stdio: ['ignore', 'ignore', 'pipe'] });
  const needle = "HOST = 'appstoreconnect.apple.com'", file = readFileSync(raw);
  if (!file.includes(needle) && !file.includes(Buffer.from(needle, 'utf16le').swap16())) throw new Error('wrong host in the shortcut'); // plists use UTF-16 for text with curly quotes
  execFileSync('python3', ['-I', here('signed.py').pathname, here(out).pathname + name], { input: source }); // a signed Loop shortcut once came out holding Trio's form
  console.log('built', out);
}
