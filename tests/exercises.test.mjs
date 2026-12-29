import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {LIST} from '../exercises/src/catalog.mjs';
import {match,wordsOf} from '../exercises/src/search.mjs';
import {plan,whatsapp} from '../exercises/src/session.mjs';
import {AREAS,GROUPS,PATHS,QUESTIONS,SESSIONS,WORDS} from '../exercises/src/words.mjs';
import {renderExercises} from '../exercises/render.mjs';
import {createCoachServer} from '../server.mjs';
const byId=Object.fromEntries(LIST.map(x=>[x.id,x])),languages=Object.keys(WORDS);

test('Every exercise has a unique name in each language and known muscles',()=>{
  const muscles=Object.values(AREAS).flat();
  for(const lang of languages)assert.equal(new Set(LIST.map(x=>x.name[lang])).size,LIST.length);
  for(const x of LIST){assert.ok(GROUPS.includes(x.group)&&x.sessions.length&&x.sessions.every(s=>SESSIONS.includes(s))&&x.main.length,x.id);assert.ok([...x.main,...x.also].every(m=>muscles.includes(m)),x.id);assert.ok(x.view.look.concat(x.view.dist,x.view.angle,x.view.high).every(Number.isFinite),x.id);}
  for(const lang of languages)assert.ok(WORDS[lang].description.includes(String(LIST.length)));
});
test('The three languages say the same things',()=>{
  const shape=o=>Object.entries(o).map(([k,v])=>v&&typeof v==='object'&&!Array.isArray(v)?k+'{'+shape(v)+'}':k).sort().join();
  for(const lang of languages)assert.equal(shape(WORDS[lang]),shape(WORDS.fr));
});
test('All 45 workouts fit the equipment, in each language',()=>{
  const gym='pullup chinup dips hangknee hangleg backext preacher'.split(' ');let count=0;
  for(const goal of QUESTIONS.goal)for(const gear of QUESTIONS.gear)for(const level of QUESTIONS.level)for(const lang of languages){
    const p=plan({goal,gear,level},lang),ids=p.items.map(x=>x.id),at=[goal,gear,level,lang].join(' ');count++;
    assert.ok(ids.length>=3&&ids.length<=6&&new Set(ids).size===ids.length,at);
    for(const id of ids){assert.ok(byId[id],at+' '+id);if(gear!=='gym')assert.ok(byId[id].group!=='gym'&&!gym.includes(id),at+' '+id);if(gear==='none')assert.equal(byId[id].group,'body',at+' '+id);}
    const url=new URL(whatsapp('21627403004',p,id=>byId[id].name[lang],lang));assert.equal(url.origin+url.pathname,'https://wa.me/21627403004');
    const text=url.searchParams.get('text');assert.ok(ids.every(id=>text.includes(byId[id].name[lang]))&&!/undefined|NaN/.test(text+p.about+p.tips),at);
  }
  assert.equal(count,135);
});
test('Search works in three languages and filters combine',()=>{
  const all=LIST.map(x=>({...x,words:wordsOf(x)})),find=q=>all.filter(x=>match(x,q)).map(x=>x.id);
  for(const [query,id]of [['developpe couche','bench'],['Bench Press','bench'],['سكوات','squat'],['pompes','pushup'],['ischio','legcurl'],['hamstrings','legcurl'],['عقلة','pullup']])assert.ok(find({query}).includes(id),query);
  assert.deepEqual(find({query:'zzz'}),[]);assert.ok(find({muscle:'hams'}).includes('lyingcurl'));assert.ok(!find({muscle:'upper'}).includes('squat'));
  assert.ok(find({session:'pull',group:'gym'}).every(id=>byId[id].group==='gym'&&byId[id].sessions.includes('pull')));
});
test('The published pages are up to date, complete and allowed by the security policy',async t=>{
  const home=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  const directory=await mkdtemp(path.join(tmpdir(),'rk-exercises-')),{server}=await createCoachServer({dataDirectory:directory});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(async()=>{await new Promise(resolve=>server.close(resolve));await rm(directory,{recursive:true,force:true});});
  const base='http://127.0.0.1:'+server.address().port,assets=new Set();
  for(const lang of languages){
    const response=await fetch(base+PATHS[lang]),html=await response.text();assert.equal(response.status,200);
    assert.equal(html.replaceAll('\r\n','\n'),renderExercises(home.replaceAll('\r\n','\n'),lang),'run npm run build in exercises/');
    assert.match(html,new RegExp(`<html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}">`));assert.doesNotMatch(html,/undefined|\sstyle=|\son\w+=|data-i18n|\/admin/);
    assert.equal(html.match(/<article /g).length,LIST.length);for(const code of languages)assert.ok(html.includes(`href="${PATHS[code]}" data-language="${code}"`));
    for(const [,url]of html.matchAll(/(?:src|href)="(\/[^"#]*)/g))assets.add(url);
    const front=await (await fetch(base+{fr:'/',en:'/en/',ar:'/ar/'}[lang])).text();assert.equal(front.split(`data-exercises href="${PATHS[lang]}"`).length,3);assert.ok(front.includes(`data-exercises href="${PATHS[lang]}#all"`));
  }
  assets.add('/exercises-3d/body.dat');for(const url of assets)assert.equal((await fetch(base+url)).status,200,url);
  assert.equal((await fetch(base+'/exercices')).status,200);
});
