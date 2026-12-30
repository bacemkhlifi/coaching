// Writes the install pages, the app manifests and the icons into dist/. Run it after changing install/, the logo, or the home page's header or footer.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { PATHS } from './words.mjs';
import { renderInstall, renderManifest } from './render.mjs';
process.chdir(import.meta.dirname);
const home = readFileSync('../dist/index.html', 'utf8').replaceAll('\r\n', '\n');
for (const [lang, path] of Object.entries(PATHS)) {
  mkdirSync(`../dist${path}`, { recursive: true });
  writeFileSync(`../dist${path}index.html`, renderInstall(home, lang)); writeFileSync(`../dist/app-${lang}.webmanifest`, renderManifest(lang));
}
const logo = readFileSync('../dist/assets/rk-mark.svg', 'utf8'), [, letters] = logo.match(/(<path[\s\S]*<\/svg>)/);
// full colour to the edges, because the phone cuts the shape itself; the letters stay in the safe middle
const square = (k) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#ff783e"/><g transform="translate(${24 - 24 * k} ${24 - 24 * k}) scale(${k})">${letters.replace('</svg>', '</g></svg>')}`;
const png = (svg, size, name) => sharp(Buffer.from(svg), { density: 72 * size / 48 * 2 }).resize(size, size).png({ compressionLevel: 9 }).toFile(`../dist/assets/${name}.png`);
await Promise.all([png(logo, 192, 'icon-192'), png(logo, 512, 'icon-512'), png(square(0.8), 512, 'icon-maskable-512'), png(square(0.9), 180, 'icon-180')]);
