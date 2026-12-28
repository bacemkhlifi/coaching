import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {defaultContent} from '../lib/default-content.mjs';
import {renderPublicPage} from '../lib/public-page.mjs';
const template=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
test('link previews use absolute public image URLs in initial HTML',async()=>{
  const page=renderPublicPage(template,defaultContent,'https://coach.example');
  assert.match(page,/<meta property="og:image" content="https:\/\/coach.example\/assets\/rabii-share.jpg">/);
  assert.match(page,/<meta property="og:url" content="https:\/\/coach.example\/">/);
  assert.match(page,/<meta name="twitter:card" content="summary_large_image">/);
  assert.equal([...page.matchAll(/property="og:image"/g)].length,1);
  const jpeg=await readFile(new URL('../dist/assets/rabii-share.jpg',import.meta.url));
  assert.equal(jpeg.readUInt16BE(0),0xffd8);assert.ok(jpeg.length<300000);
});
test('saved descriptions update safely while the portrait stays fixed',()=>{
  const content=structuredClone(defaultContent);content.coach.name='Rabii "Coach" <script>';content.languages.fr.intro='Forme & force <img src=x onerror=alert(1)>';
  content.coach.heroImage='/media/12345678-1234-1234-1234-123456789012.jpg';
  const page=renderPublicPage(template,content,'https://coach.example');
  assert.ok(page.includes('property="og:image" content="https://coach.example/assets/rabii-share.jpg"'));
  assert.ok(page.includes('Forme &amp; force &lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!page.includes('<script>'));assert.equal([...page.matchAll(/<title>/g)].length,1);
});

test('disabled content stays out of the public markup and edits cannot close structured data',()=>{
  const content=structuredClone(defaultContent);
  content.sections.programs=content.sections.faq=content.sections.about=false;
  content.languages.fr.programs[0].title=content.languages.fr.faq[0].question=content.languages.fr.aboutText='hidden-copy';
  content.languages.fr.intro='Test </script><script>bad()</script>';
  const page=renderPublicPage(template,content,'https://rabii-khlifi-coaching.netlify.app');
  assert.doesNotMatch(page,/hidden-copy|<script>bad/);
  assert.equal(JSON.parse(page.split('application/ld+json">')[1].split('</script>')[0]).description,content.languages.fr.intro);
  assert.ok(page.includes('rel="canonical" href="https://coachrabii.tn/"'));
});
test('production sharing uses HTTPS and a nonempty description',()=>{
  const content=structuredClone(defaultContent);content.languages.fr.intro='';
  const page=renderPublicPage(template,content,'http://www.coachrabii.tn');
  assert.ok(page.includes('property="og:image" content="https://coachrabii.tn/assets/rabii-share.jpg"'));
  assert.match(page,/<meta property="og:description" content="[^"]+"/);
});
