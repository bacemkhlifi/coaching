import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {HOME,PATHS,WORDS} from '../install/words.mjs';
import {renderInstall,renderManifest} from '../install/render.mjs';
import {createCoachServer} from '../server.mjs';
const languages=Object.keys(PATHS),lines=text=>text.replaceAll('\r\n','\n');

test('The install page says the same things in each language',()=>{
  for(const lang of languages){
    assert.deepEqual(Object.keys(WORDS[lang]),Object.keys(WORDS.fr));
    for(const phone of ['android','iphone'])assert.deepEqual(WORDS[lang][phone].map(([icon,...texts])=>[icon,texts.every(Boolean)]),WORDS.fr[phone].map(([icon])=>[icon,true]));
  }
});
test('The app can be installed: pages, manifests, icons and links',async t=>{
  const home=lines(await readFile(new URL('../dist/index.html',import.meta.url),'utf8'));
  const directory=await mkdtemp(path.join(tmpdir(),'rk-install-')),{server}=await createCoachServer({dataDirectory:directory});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(async()=>{await new Promise(resolve=>server.close(resolve));await rm(directory,{recursive:true,force:true});});
  const base='http://127.0.0.1:'+server.address().port,assets=new Set();
  for(const lang of languages){
    const response=await fetch(base+PATHS[lang]),html=lines(await response.text());assert.equal(response.status,200);
    assert.equal(html,renderInstall(home,lang),'run npm run build:install');
    assert.match(html,new RegExp(`<html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}">`));assert.doesNotMatch(html,/undefined|\sstyle=|\son\w+=|data-i18n|\/admin/);
    for(const code of languages)assert.ok(html.includes(`href="${PATHS[code]}" data-language="${code}"`));
    for(const [,url]of html.matchAll(/(?:src|href)="(\/[^"#]*)/g))assets.add(url);
    const file=await fetch(base+`/app-${lang}.webmanifest`),text=lines(await file.text()),app=JSON.parse(text);
    assert.equal(file.headers.get('content-type'),'application/manifest+json');assert.equal(text,renderManifest(lang),'run npm run build:install');
    assert.deepEqual([app.id,app.name,app.start_url,app.display,app.lang],['/','Coach Rabii',HOME[lang],'standalone',lang]);
    for(const icon of app.icons)assert.equal(await size(icon.src),icon.sizes);
    for(const page of [HOME[lang],{fr:'/exercices/',en:'/en/exercises/',ar:'/ar/exercises/'}[lang]]){
      const other=await (await fetch(base+page)).text();assert.equal(other.split(`href="${PATHS[lang]}"`).length-1,page===HOME[lang]?2:3,page);assert.equal(other.split('rel="manifest"').length,2);assert.ok(other.includes(`href="/app-${lang}.webmanifest"`),page);
    }
  }
  assert.equal(await size('/assets/icon-180.png'),'180x180');
  for(const url of assets)assert.equal((await fetch(base+url)).status,200,url);
  assert.equal((await fetch(base+'/installer')).status,200);
  async function size(url){const data=Buffer.from(await (await fetch(base+url)).arrayBuffer());assert.equal(data.toString('latin1',1,4),'PNG');return data.readUInt32BE(16)+'x'+data.readUInt32BE(20);}
});
test('No service worker, and the browser cannot open its own install popup',async()=>{
  const read=name=>readFile(new URL('../dist/'+name,import.meta.url),'utf8');
  assert.match(await read('installer/prompt.mjs'),/preventDefault/);
  for(const name of ['index.html','app.mjs','installer/page.mjs','installer/prompt.mjs'])assert.doesNotMatch(await read(name),/serviceWorker/);
});
