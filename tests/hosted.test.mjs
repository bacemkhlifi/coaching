import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createHostedHandler} from '../lib/hosted-app.mjs';
import {defaultContent} from '../lib/default-content.mjs';
import {passwordRecord} from '../lib/security.mjs';

// Contract double for document/asset storage; it enforces SDK ETag write conditions.
class MemoryStore{
  values=new Map();
  async get(key,{type='text'}={}){const value=this.values.get(key);if(!value)return null;return type==='json'?JSON.parse(value.data):type==='arrayBuffer'?value.data.slice(0):value.data;}
  async getWithMetadata(key,options){const value=this.values.get(key);return value?{data:await this.get(key,options),etag:value.etag,metadata:{}}:null;}
  async getMetadata(key){const value=this.values.get(key);return value?{etag:value.etag,metadata:{}}:null;}
  async set(key,data,options={}){const old=this.values.get(key);if(options.onlyIfNew&&old||options.onlyIfMatch&&old?.etag!==options.onlyIfMatch)return {modified:false};const etag='"'+randomUUID()+'"';this.values.set(key,{data,etag});return {modified:true,etag};}
  async setJSON(key,data,options){return this.set(key,JSON.stringify(data),options);}
}
async function fixture({configured=true}={}){
  const stores=new Map(),envs={RK_SESSION_SECRET:'test-only-session-key-with-at-least-32-characters',RK_ADMIN_SETUP_TOKEN:'test-only-setup-link'};
  if(configured)envs.RK_ADMIN_PASSWORD_RECORD=JSON.stringify(await passwordRecord('test-account-passphrase'));
  const privateAssets={};for(const name of ['login.html','admin.html','admin.css','admin.mjs','photos.mjs'])privateAssets[name]=await readFile(new URL('../private/'+name,import.meta.url),'utf8');
  const homeHtml=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  const options={getStore:({name,consistency})=>{assert.equal(consistency,'strong');if(!stores.has(name))stores.set(name,new MemoryStore());return stores.get(name);},env:name=>envs[name],seed:{content:structuredClone(defaultContent),media:{},privateAssets,homeHtml}};
  const main=createHostedHandler(options),auth=createHostedHandler({...options,authentication:true}),context={deploy:{context:'production',id:'production-deploy'}};
  let cookie='',csrf='';const origin='https://coach.example';
  const request=(route,init={},ctx=context,handler=null)=>{
    const input=new Request(origin+route,{...init,headers:{...(init.method?{Origin:origin}:{}),...(cookie?{Cookie:cookie}:{}),...(csrf?{'X-CSRF-Token':csrf}:{}),...init.headers}});
    return (handler||(['/api/admin/login','/api/admin/setup'].includes(route)?auth:main))(input,ctx);
  };
  const login=async(setup=false)=>{const response=await request(setup?'/api/admin/setup':'/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'test-account-passphrase',token:envs.RK_ADMIN_SETUP_TOKEN})});assert.equal(response.status,200);cookie=response.headers.get('set-cookie').split(';')[0];csrf=(await response.json()).csrf;return response;};
  return {request,login,stores,options,envs,context,get cookie(){return cookie;}};
}
test('all sitemap pages serve localized HTML, reciprocal links and public profile data',async()=>{
  const app=await fixture({configured:false});
  const sitemap=await readFile(new URL('../dist/sitemap.xml',import.meta.url),'utf8');
  for(const [lang,path] of Object.entries({fr:'/',en:'/en/',ar:'/ar/'})){
    assert.ok(sitemap.includes('<loc>https://coachrabii.tn'+path+'</loc>'));
    const response=await app.request(path+'?utm_source=test');
    assert.equal(response.status,200);
    const html=await response.text();
    assert.ok(html.includes('<html lang="'+lang+'" dir="'+(lang==='ar'?'rtl':'ltr')+'">'));
    assert.ok(html.includes('rel="canonical" href="https://coach.example'+path+'"'));
    assert.equal(html.match(/hreflang=/g).length,4);
    assert.equal(html.match(/<h1>/g).length,1);
    assert.ok(html.includes(defaultContent.languages[lang].programs[0].title));
    assert.ok(html.includes(defaultContent.languages[lang].faq[0].question));
    const data=JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0]);
    assert.equal(data.inLanguage,lang);
    assert.equal(data.mainEntity.sameAs.length,3);
    assert.equal(data.url,'https://coach.example'+path);
    assert.ok(!html.includes('undefined'));
  }
});
test('hosted admin is private and credentials never appear in content or assets',async()=>{
  const app=await fixture();const response=await app.request('/api/content');assert.equal(response.status,200);assert.deepEqual(await response.json(),defaultContent);
  assert.match(await(await app.request('/admin')).text(),/id="auth-form"/);
  assert.equal((await app.request('/api/admin/content')).status,401);
  assert.equal((await app.request('/admin-assets/admin.mjs')).status,401);
  assert.equal((await app.request('/admin-assets/photos.mjs')).status,401);
  for(const route of ['/media/../auth/password','/.local-data/auth.json','/private/admin.html','/admin-assets/../login.html'])assert.equal((await app.request(route)).status,404);
  assert.equal((await app.request('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'wrong'})})).status,401);
  assert.equal((await app.request('/api/admin/login',{method:'POST',body:'{}'},app.context,createHostedHandler(app.options))).status,404);
});
test('hosted sessions survive cold starts and enforce Origin, CSRF and logout',async()=>{
  const app=await fixture(),login=await app.login();assert.match(login.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Strict/);
  const cold=createHostedHandler(app.options);assert.match(await(await app.request('/admin',{},app.context,cold)).text(),/id="save-button"/);
  assert.equal((await app.request('/api/admin/logout',{method:'POST',headers:{Origin:'https://another.example'}})).status,403);
  assert.equal((await app.request('/api/admin/logout',{method:'POST',headers:{'X-CSRF-Token':'wrong'}})).status,403);
  const logout=await app.request('/api/admin/logout',{method:'POST'});assert.equal(logout.status,200);assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
});
test('hosted full document saves, backups, revision conflicts and photos persist across deployments',async()=>{
  const app=await fixture();await app.login();
  const response=await app.request('/api/admin/content'),draft=await response.json();
  const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aVN8AAAAASUVORK5CYII=','base64');
  const upload=await app.request('/api/admin/photo',{method:'POST',headers:{'Content-Type':'image/png'},body:image});assert.equal(upload.status,201);const {url}=await upload.json();
  draft.coach.heroImage=url;draft.languages.fr.intro='Présentation enregistrée en ligne.';draft.contact.whatsapp='21627403004';
  const save=()=>app.request('/api/admin/content',{method:'PUT',headers:{'Content-Type':'application/json','X-Content-Revision':String(draft.revision)},body:JSON.stringify(draft)});
  const saved=await save();assert.equal(saved.status,200);assert.notEqual((await saved.json()).revision,draft.revision);
  assert.equal((await save()).status,409);
  assert.equal((await app.request('/api/admin/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)})).status,409);
  const nextDeploy={deploy:{context:'production',id:'next-deploy'}};
  assert.equal((await(await app.request('/api/content',{},nextDeploy)).json()).languages.fr.intro,draft.languages.fr.intro);
  const photo=await app.request(url,{},nextDeploy);assert.equal(photo.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await photo.arrayBuffer()),image);
  const sharedHtml=await(await app.request('/',{},nextDeploy)).text();
  assert.ok(sharedHtml.includes('property="og:image" content="https://coach.example/assets/rabii-share.jpg"'));
  assert.ok(sharedHtml.includes('property="og:description" content="Présentation enregistrée en ligne."'));
  assert.equal((await app.request('/',{method:'HEAD'},nextDeploy)).headers.get('content-type'),'text/html; charset=utf-8');
  const store=app.stores.get('rk-coach-production');assert.equal([...store.values.keys()].filter(key=>key.startsWith('backups/')).length,1);
  assert.equal((await app.request('/api/admin/photo',{method:'POST',body:'not an image'})).status,400);
  assert.equal((await app.request('/api/admin/photo',{method:'POST',headers:{'Content-Length':String(5*1024*1024)},body:'x'})).status,413);
});
test('preview content is isolated and first-time setup is create-once',async()=>{
  const app=await fixture({configured:false});assert.equal((await(await app.request('/api/admin/session')).json()).configured,false);
  assert.equal((await app.request('/api/admin/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'test-account-passphrase',token:'wrong'})})).status,403);
  await app.login(true);
  assert.equal((await app.request('/api/admin/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({})})).status,409);
  const preview={deploy:{context:'deploy-preview',id:'preview-one'}};await app.request('/api/content',{},preview);
  assert.ok(app.stores.has('rk-coach-preview-preview-one'));assert.ok(app.stores.has('rk-coach-production'));
  assert.equal((await(await app.request('/api/admin/session',{},preview)).json()).configured,false);
});
