import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {LIST} from '../exercises/src/catalog.mjs';
import {match,wordsOf} from '../exercises/src/search.mjs';
import {draw,fits,places,plan,whatsapp} from '../exercises/src/session.mjs';
import {add,MOST,parse,read,today,toggle,write} from '../exercises/src/saved.mjs';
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
test('All 30 kinds of workout fit the equipment, whatever is drawn, in each language',()=>{
  const gym='pullup chinup dips hangknee hangleg backext'.split(' ');let count=0;
  for(const goal of QUESTIONS.goal)for(const gear of QUESTIONS.gear)for(const level of QUESTIONS.level){
    const answers={goal,gear,level},every=places(answers).reduce((a,b)=>a.flatMap(x=>b.map(y=>[...x,y])),[[]]);
    assert.ok(every.length>=4,`${goal} ${gear} ${level} never changes`);
    for(const list of every)assert.ok(list.length>=3&&list.length<=6&&new Set(list).size===list.length&&fits(answers,list)&&list.every(id=>byId[id]&&(gear==='gym'||(byId[id].group==='body'&&!gym.includes(id)))),`${goal} ${gear} ${level}: ${list}`);
    for(const lang of languages)for(const chosen of [every[0],every.at(-1)]){
    const p=plan(answers,chosen,lang),ids=p.items.map(x=>x.id),at=[goal,gear,level,lang].join(' ');count++;
    const url=new URL(whatsapp('21627403004',p,id=>byId[id].name[lang],lang));assert.equal(url.origin+url.pathname,'https://wa.me/21627403004');
    const text=url.searchParams.get('text');assert.ok(ids.every(id=>text.includes(byId[id].name[lang]))&&!/undefined|NaN/.test(text+p.about+p.tips),at);
  }}
  assert.equal(count,180);
});
test('A new workout differs from the recent ones and keeps its shape',()=>{
  for(const goal of QUESTIONS.goal)for(const gear of QUESTIONS.gear)for(const level of QUESTIONS.level){
    const answers={goal,gear,level},p=places(answers),need=Math.min(2,p.filter(x=>x.length>1).length),recent=[],at=[goal,gear,level].join(' ');
    for(let i=0;i<30;i++){const ids=draw(answers,recent),last=recent.at(-1)?.split('.');assert.ok(fits(answers,ids),at);if(last)assert.ok(ids.filter((id,k)=>id!==last[k]).length>=need,at);recent.push(ids.join('.'));if(recent.length>8)recent.shift();}
  }
  assert.ok(!fits({goal:'push',gear:'none',level:1},['bench','plank']));
});
test('Every exercise of the library appears in some workout',()=>{
  const used=new Set(QUESTIONS.goal.flatMap(goal=>QUESTIONS.gear.flatMap(gear=>QUESTIONS.level.flatMap(level=>places({goal,gear,level}).flat()))));
  assert.deepEqual(LIST.map(x=>x.id).filter(id=>!used.has(id)),[]);
});
test('Saved workouts survive a reload, and damaged data is ignored',()=>{
  const key='legs-gym-2-bbsquat.legpress.rdl.extension.calf',other='core-none-1-crunch.birddog.superman.plank';
  assert.equal(write(read(key)),key);for(const bad of ['','legs-gym-2','legs-gym-9-calf','legs-gym-2-nope','legs-gym-2-calf.calf','<img>-gym-2-calf','legs-free-2-calf'])assert.equal(read(bad),null,bad);
  let list=add(add(parse(null),key,'2026-12-01'),other,'2026-12-02');assert.deepEqual(list.map(x=>x.key),[other,key]);assert.equal(add(list,key,'2026-12-03'),list);
  list=toggle(toggle(list,key,'2026-12-30'),key,'2026-12-28');assert.deepEqual(parse(JSON.stringify(list))[1].done,['2026-12-28','2026-12-30']);
  assert.deepEqual(toggle(list,key,'2026-12-30')[1].done,['2026-12-28']);
  for(const bad of ['{','null','{}','5','[null,1,{"key":"x"}]'])assert.deepEqual(parse(bad),[]);
  assert.deepEqual(parse(JSON.stringify([{key,done:['<b>','2026-13-40','2026-12-01','2026-12-01']},{key}])),[{key,at:'',done:['2026-12-01']}]);
  assert.equal(today(new Date(2026,0,5,0,10)),'2026-01-05');
});
test('A full list lets go of the workout unused for the longest, and stays small',()=>{
  const answers={goal:'legs',gear:'gym',level:'3'},every=places(answers).reduce((a,b)=>a.flatMap(x=>b.map(y=>[...x,y])),[[]]).slice(0,MOST+1).map(ids=>write({answers,ids}));assert.equal(every.length,MOST+1);
  const days=Array.from({length:120},(_,i)=>today(new Date(2026,0,1+i*3)));let list=[];
  every.slice(0,MOST).forEach((key,i)=>{list=add(list,key,today(new Date(2026,0,1+i)));});
  list=toggle(list,every[0],'2026-12-30');const after=add(list,every[MOST],'2026-12-30').map(x=>x.key);
  assert.equal(after.length,MOST);assert.ok(after.includes(every[0])&&!after.includes(every[1])&&after[0]===every[MOST]);
  assert.ok(JSON.stringify(list.map(x=>({...x,done:days}))).length<1e6);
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
    const front=await (await fetch(base+{fr:'/',en:'/en/',ar:'/ar/'}[lang])).text();assert.equal(front.split(`data-exercises href="${PATHS[lang]}"`).length,3);for(const view of ['#all','#saved'])assert.ok(front.includes(`data-exercises href="${PATHS[lang]}${view}"`));
  }
  assets.add('/exercises-3d/body.dat');for(const url of assets)assert.equal((await fetch(base+url)).status,200,url);
  assert.equal((await fetch(base+'/exercices')).status,200);
});
