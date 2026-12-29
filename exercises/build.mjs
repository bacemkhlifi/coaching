// Writes the exercises pages and their script into dist/. Run it after changing anything in exercises/ or the home page's header or footer.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { renderExercises } from './render.mjs';
import { PATHS } from './src/words.mjs';
process.chdir(import.meta.dirname);
const out = '../dist/exercises-3d'; mkdirSync(out, { recursive: true });
for (const f of readdirSync(out)) if (/^stage-\w+\.mjs$|^chunk-\w+\.mjs$/.test(f)) rmSync(`${out}/${f}`);
await build({ entryPoints: ['src/page.mjs'], outdir: out, bundle: true, minify: true, splitting: true, format: 'esm', target: 'es2022', outExtension: { '.js': '.mjs' }, legalComments: 'eof', charset: 'utf8' });
copyFileSync('page.css', `${out}/page.css`);
const home = readFileSync('../dist/index.html', 'utf8').replaceAll('\r\n', '\n');
for (const [lang, path] of Object.entries(PATHS)) { mkdirSync(`../dist${path}`, { recursive: true }); writeFileSync(`../dist${path}index.html`, renderExercises(home, lang)); }
for (const f of readdirSync(out)) { const b = readFileSync(`${out}/${f}`); console.log(f, Math.round(b.length / 1024), 'KB, compressed', Math.round(gzipSync(b).length / 1024), 'KB'); }
