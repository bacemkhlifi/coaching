import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,mkdir,readFile,readdir,rm} from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {createCoachServer} from '../server.mjs';import {Store} from '../lib/store.mjs';
const root=fileURLToPath(new URL('../.qa-data/',import.meta.url));
async function fixture(t){await mkdir(root,{recursive:true});const directory=await mkdtemp(path.join(root,'case-'));const app=await createCoachServer({dataDirectory:directory});await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+app.server.address().port;let cookie='',csrf='';
  t.after(async()=>{app.server.closeAllConnections();await new Promise(resolve=>app.server.close(resolve));const resolved=path.resolve(directory);assert.ok(resolved.startsWith(path.resolve(root)+path.sep)&&path.basename(resolved).startsWith('case-'));await rm(resolved,{recursive:true,force:true});});
  const request=(route,options={})=>fetch(base+route,{...options,headers:{...(options.method?{Origin:base}:{}),...(cookie?{Cookie:cookie}:{}),...(csrf?{'X-CSRF-Token':csrf}:{}),...options.headers}});
  async function setup(){const response=await request('/api/admin/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:app.store.setupToken,password:'test-account-passphrase'})});assert.equal(response.status,200);cookie=response.headers.get('set-cookie').split(';')[0];const data=await response.json();csrf=data.csrf;return response;}
  return {...app,directory,base,request,setup,get cookie(){return cookie;},get csrf(){return csrf;}};
}
test('admin resources and mutations require authentication',async t=>{
  const app=await fixture(t);const publicPage=await (await app.request('/')).text();assert.ok(!publicPage.includes('href="/admin'));
  assert.match(await(await app.request('/admin')).text(),/id="auth-form"/);
  assert.equal((await app.request('/api/admin/content')).status,401);assert.equal((await app.request('/admin-assets/admin.mjs')).status,401);
  for(const route of ['/.local-data/auth.json','/private/admin.html','/lib/store.mjs'])assert.equal((await app.request(route)).status,404);
  assert.equal((await app.request('/api/admin/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:'{}'})).status,401);
  assert.equal((await app.request('/api/admin/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:'wrong',password:'test-account-passphrase'})})).status,403);
});
test('one-time setup, protected session, CSRF and logout',async t=>{
  const app=await fixture(t);const response=await app.setup();assert.match(response.headers.get('set-cookie'),/HttpOnly/);assert.match(response.headers.get('set-cookie'),/SameSite=Strict/);
  assert.match(await(await app.request('/admin')).text(),/id="save-button"/);
  assert.equal((await app.request('/admin-assets/admin.mjs')).status,200);
  const record=JSON.parse(await readFile(path.join(app.directory,'auth.json'),'utf8'));assert.ok(record.hash&&record.salt);assert.ok(!JSON.stringify(record).includes('test-account-passphrase'));
  const payload=await(await app.request('/api/admin/content')).json();
  assert.equal((await app.request('/api/admin/content',{method:'PUT',headers:{'Content-Type':'application/json','X-CSRF-Token':'wrong'},body:JSON.stringify(payload)})).status,403);
  assert.equal((await app.request('/api/admin/content',{method:'PUT',headers:{'Content-Type':'application/json',Origin:'https://example.com'},body:JSON.stringify(payload)})).status,403);
  assert.equal((await app.request('/api/admin/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:'old',password:'test-account-passphrase'})})).status,409);
  assert.equal((await app.request('/api/admin/logout',{method:'POST'})).status,200);assert.equal((await app.request('/api/admin/content')).status,401);
});
test('content, translations, contact and photos persist with backups',async t=>{
  const app=await fixture(t);await app.setup();const content=await(await app.request('/api/admin/content')).json();assert.equal(content.coach.name,'Rabii Khlifi');assert.equal(content.contact.whatsapp,'21627403004');
  content.languages.fr.intro='Une description modifiée.';content.languages.ar.intro='وصف جديد';content.contact.whatsapp='+216 27 403 005';content.sections.faq=false;
  const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV1sAAAAASUVORK5CYII=','base64');
  const upload=await app.request('/api/admin/photo',{method:'POST',headers:{'Content-Type':'image/png'},body:image});assert.equal(upload.status,201);const {url}=await upload.json();content.coach.heroImage=url;
  assert.equal((await app.request(url)).headers.get('content-type'),'image/png');
  const savedResponse=await app.request('/api/admin/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(content)});assert.equal(savedResponse.status,200);const saved=await savedResponse.json();assert.equal(saved.revision,1);assert.equal(saved.contact.whatsapp,'21627403005');
  assert.equal((await app.request('/api/admin/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(content)})).status,409);
  const restored=await new Store(app.directory).init();assert.equal(restored.content.languages.ar.intro,'وصف جديد');assert.equal(restored.content.coach.heroImage,url);assert.equal(restored.content.sections.faq,false);assert.equal((await readdir(path.join(app.directory,'backups'))).length,1);
  const invalid=structuredClone(saved);invalid.coach.heroImage='javascript:alert(1)';assert.equal((await app.request('/api/admin/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(invalid)})).status,400);
  assert.equal((await app.request('/api/admin/photo',{method:'POST',headers:{'Content-Type':'image/png'},body:'not an image'})).status,400);
});
test('incorrect passwords are limited and public content remains available',async t=>{
  const app=await fixture(t);await app.setup();await app.request('/api/admin/logout',{method:'POST'});
  for(let i=0;i<8;i++)assert.equal((await app.request('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'wrong-password'})})).status,401);
  assert.equal((await app.request('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'wrong-password'})})).status,429);
  assert.equal((await app.request('/api/content')).status,200);
});
