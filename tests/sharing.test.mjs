import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {defaultContent} from '../lib/default-content.mjs';
import {renderPublicPage} from '../lib/public-page.mjs';
const template=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
test('link previews use absolute public image URLs in initial HTML',async()=>{
  const page=renderPublicPage(template,defaultContent,'https://coach.example');
  assert.match(page,/<meta property="og:image" content="https:\/\/coach.example\/assets\/rabii.png">/);
  assert.match(page,/<meta property="og:url" content="https:\/\/coach.example\/">/);
  assert.match(page,/<meta name="twitter:card" content="summary_large_image">/);
  assert.equal([...page.matchAll(/property="og:image"/g)].length,1);
  const png=await readFile(new URL('../dist/assets/rabii.png',import.meta.url));
  assert.equal(png.readUInt32BE(16),895);assert.equal(png.readUInt32BE(20),1163);
});
test('saved descriptions update safely while the portrait stays fixed',()=>{
  const content=structuredClone(defaultContent);content.coach.name='Rabii "Coach" <script>';content.languages.fr.intro='Forme & force <img src=x onerror=alert(1)>';
  content.coach.heroImage='/media/12345678-1234-1234-1234-123456789012.jpg';
  const page=renderPublicPage(template,content,'https://coach.example');
  assert.ok(page.includes('property="og:image" content="https://coach.example/assets/rabii.png"'));
  assert.ok(page.includes('Forme &amp; force &lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!page.includes('<script>'));assert.equal([...page.matchAll(/<title>/g)].length,1);
});
