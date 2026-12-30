import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {Store,equalSecret,verifyPassword} from './lib/store.mjs';
import {renderPublicPage} from './lib/public-page.mjs';

const project=fileURLToPath(new URL('.',import.meta.url));
const types={'.xml':'application/xml','.webmanifest':'application/manifest+json','.txt':'text/plain','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
const MAX_PHOTO=4*1024*1024;
export async function createCoachServer({dataDirectory=path.join(project,'.local-data')}={}){
  const store=await new Store(dataDirectory).init();const sessions=new Map(),attempts=new Map();
  const json=(res,status,body,extra={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8',...extra});res.end(JSON.stringify(body));};
  const bytes=async(req,maximum)=>{
    if(Number(req.headers['content-length'])>maximum){req.resume();throw new Error('tooLarge');}
    const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>maximum)throw new Error('tooLarge');chunks.push(chunk);}return Buffer.concat(chunks);
  };
  const body=async req=>{if(!req.headers['content-type']?.startsWith('application/json'))throw new Error('invalidRequest');try{return JSON.parse((await bytes(req,100*1024)).toString());}catch(error){if(error.message==='tooLarge')throw error;throw new Error('invalidRequest');}};
  const getSession=req=>{const value=req.headers.cookie?.split(';').map(v=>v.trim()).find(v=>v.startsWith('rk_admin='))?.slice(9);const session=sessions.get(value);if(!session||session.expires<Date.now()){if(value)sessions.delete(value);return null;}return {...session,id:value};};
  const newSession=res=>{const id=randomBytes(32).toString('base64url'),csrf=randomBytes(32).toString('base64url');sessions.set(id,{csrf,expires:Date.now()+8*60*60*1000});res.setHeader('Set-Cookie','rk_admin='+id+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800');return csrf;};
  async function sendFile(req,res,filename){let file=await readFile(filename);if(filename===path.join(project,'dist','index.html'))file=renderPublicPage(file.toString(),store.content,'http://'+req.headers.host,req.url.split('?')[0]);res.writeHead(200,{'Content-Type':types[path.extname(filename)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:file);}
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    try{
      const port=server.address()?.port;if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)){json(res,403,{error:'invalidHost'});return;}
      const base='http://'+req.headers.host,url=new URL(req.url,base),pathname=decodeURIComponent(url.pathname),session=getSession(req),mutating=!['GET','HEAD'].includes(req.method);
      if(mutating&&req.headers.origin!==base){json(res,403,{error:'invalidOrigin'});return;}
      if(pathname==='/api/content'&&req.method==='GET'){json(res,200,store.content);return;}
      if(pathname==='/api/admin/session'&&req.method==='GET'){json(res,200,{configured:!!store.auth,authenticated:!!session,csrf:session?.csrf||null});return;}
      if(['/api/admin/login','/api/admin/setup'].includes(pathname)&&req.method==='POST'){
        const key=req.socket.remoteAddress,history=attempts.get(key)||{count:0,until:Date.now()+60_000};if(history.until<Date.now()){history.count=0;history.until=Date.now()+60_000;}
        if(history.count>=8){json(res,429,{error:'tooManyAttempts'});return;}
        const input=await body(req);history.count++;attempts.set(key,history);
        if(pathname.endsWith('/setup'))await store.setup(input.password,input.token);else if(!await verifyPassword(input.password,store.auth)){json(res,401,{error:'invalidPassword'});return;}
        attempts.delete(key);const csrf=newSession(res);json(res,200,{ok:true,csrf});return;
      }
      if(pathname.startsWith('/api/admin/')){
        if(!session){json(res,401,{error:'authenticationRequired'});return;}
        if(mutating&&!equalSecret(req.headers['x-csrf-token'],session.csrf)){json(res,403,{error:'invalidSession'});return;}
        if(pathname==='/api/admin/content'&&req.method==='GET'){json(res,200,store.content);return;}
        if(pathname==='/api/admin/content'&&req.method==='PUT'){json(res,200,await store.save(await body(req)));return;}
        if(pathname==='/api/admin/photo'&&req.method==='POST'){json(res,201,{url:await store.upload(await bytes(req,MAX_PHOTO))});return;}
        if(pathname==='/api/admin/logout'&&req.method==='POST'){sessions.delete(session.id);res.setHeader('Set-Cookie','rk_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');json(res,200,{ok:true});return;}
        json(res,404,{error:'notFound'});return;
      }
      if(!['GET','HEAD'].includes(req.method)){json(res,405,{error:'methodNotAllowed'});return;}
      if(pathname==='/admin'||pathname==='/admin/'){res.setHeader('X-Robots-Tag','noindex, nofollow');await sendFile(req,res,path.join(project,'private',session?'admin.html':'login.html'));return;}
      if(pathname.startsWith('/admin-assets/')){
        if(!session){json(res,401,{error:'authenticationRequired'});return;}
        const name=pathname.slice('/admin-assets/'.length);if(!['admin.mjs','admin.css','photos.mjs'].includes(name)){json(res,404,{error:'notFound'});return;}
        await sendFile(req,res,path.join(project,'private',name));return;
      }
      if(pathname.startsWith('/media/')){
        if(!/^\/media\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(pathname)){json(res,404,{error:'notFound'});return;}
        await sendFile(req,res,path.join(store.directory,'uploads',path.basename(pathname)));return;
      }
      const relative=['/en','/ar','/en/','/ar/'].includes(pathname)?'index.html':/^\/(exercices|installer|(en|ar)\/(exercises|install))\/?$/.test(pathname)?pathname.replace(/^\/|\/$/g,'')+'/index.html':pathname.replace(/^\/+/, '')||'index.html',root=path.join(project,'dist'),file=path.resolve(root,relative),inside=path.relative(root,file);
      if(inside.startsWith('..')||path.isAbsolute(inside)||relative.split(/[\\/]/).some(part=>part.startsWith('.'))){json(res,404,{error:'notFound'});return;}
      if(!(await stat(file)).isFile())throw Object.assign(new Error('notFound'),{code:'ENOENT'});await sendFile(req,res,file);
    }catch(error){
      if(res.writableEnded||res.destroyed)return;
      const known=['invalidRequest','invalidContent','invalidPhone','nameRequired','titleRequired','invalidImage','imageSize','imageType','passwordLength','invalidSetup','alreadyConfigured','contentConflict','tooLarge'];
      const message=known.includes(error.message)?error.message:error.code==='ENOENT'?'notFound':'serverError';
      const status=message==='tooLarge'?413:['contentConflict','alreadyConfigured'].includes(message)?409:message==='invalidSetup'?403:message==='notFound'?404:message==='serverError'?500:400;
      if(status===500)console.error('Local server operation failed:',error.code||error.name);json(res,status,{error:message});
    }
  });
  server.requestTimeout=30_000;server.headersTimeout=15_000;return {server,store,sessions};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {server,store}=await createCoachServer({dataDirectory:process.env.COACH_DATA_DIR||undefined});const port=Number(process.env.PORT)||4178;
  server.listen(port,'127.0.0.1',async()=>{
    const actual=server.address().port;console.log('Local: http://127.0.0.1:'+actual);console.log('Admin: http://127.0.0.1:'+actual+'/admin');
    if(store.setupToken){await store.atomic(path.join(store.directory,'admin-setup-link.txt'),'http://127.0.0.1:'+actual+'/admin?setup='+store.setupToken);console.log('First admin setup: use the private link in .local-data/admin-setup-link.txt');}
  });
  process.on('SIGINT',()=>server.close(()=>process.exit(0)));
}
