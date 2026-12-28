import {randomBytes,randomUUID,randomInt} from 'node:crypto';
import {SignJWT,jwtVerify} from 'jose';
import {validateContent} from './default-content.mjs';
import {renderPublicPage} from './public-page.mjs';
import {equalSecret,verifyPassword,passwordRecord,imageExtension} from './security.mjs';

const headers={
  'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
};
const mediaPattern=/^\/media\/([a-f0-9-]{36}\.(jpg|png|webp))$/;
const authPaths=['/api/admin/login','/api/admin/setup'];
const json=(status,data,extra={})=>new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8',...extra}});
async function bytes(request,maximum){
  if(Number(request.headers.get('content-length'))>maximum)throw new Error('tooLarge');
  const reader=request.body?.getReader();if(!reader)return Buffer.alloc(0);
  const chunks=[];let size=0;
  for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>maximum){await reader.cancel();throw new Error('tooLarge');}chunks.push(value);}
  return Buffer.concat(chunks);
}
async function body(request){
  if(!request.headers.get('content-type')?.startsWith('application/json'))throw new Error('invalidRequest');
  const data=await bytes(request,100*1024);try{return JSON.parse(data.toString());}catch{throw new Error('invalidRequest');}
}
function recordFromEnvironment(value){
  if(!value)return null;const record=JSON.parse(value);
  if(!/^[a-f0-9]{32}$/.test(record.salt)||!/^[a-f0-9]{128}$/.test(record.hash))throw new Error('configurationError');
  return record;
}
export function createHostedHandler({getStore,seed,env,authentication=false}){
  return async(request,context={})=>{
    try{
      const url=new URL(request.url),pathname=decodeURIComponent(url.pathname),mutating=!['GET','HEAD'].includes(request.method);
      // The login function alone receives the platform's per-IP rate limit.
      if(authentication!==authPaths.includes(pathname))return json(404,{error:'notFound'});
      if(mutating&&request.headers.get('origin')!==url.origin)return json(403,{error:'invalidOrigin'});
      const production=context.deploy?.context==='production';
      const namespace=production?'rk-coach-production':'rk-coach-preview-'+(context.deploy?.id||'local').replace(/[^a-zA-Z0-9-]/g,'').slice(0,40);
      const store=getStore({name:namespace,consistency:'strong'});
      const sessionSecret=env('RK_SESSION_SECRET');
      if(!sessionSecret||sessionSecret.length<32)throw new Error('configurationError');
      const key=new TextEncoder().encode(sessionSecret);
      let session=null;
      const token=request.headers.get('cookie')?.split(';').map(value=>value.trim()).find(value=>value.startsWith('rk_admin='))?.slice(9);
      if(token)try{const result=await jwtVerify(token,key,{algorithms:['HS256'],issuer:'rk-coach',audience:url.origin});if(typeof result.payload.csrf==='string')session=result.payload;}catch{}
      const cookie=value=>'rk_admin='+value+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+(value?'28800':'0');
      const newSession=async()=>{
        const csrf=randomBytes(32).toString('base64url');
        const token=await new SignJWT({csrf}).setProtectedHeader({alg:'HS256'}).setIssuer('rk-coach').setAudience(url.origin).setIssuedAt().setExpirationTime('8h').sign(key);
        return json(200,{ok:true,csrf},{'Set-Cookie':cookie(token)});
      };
      const configuredRecord=recordFromEnvironment(env('RK_ADMIN_PASSWORD_RECORD'));
      const getAuth=async()=>configuredRecord||await store.get('auth/password',{type:'json'});
      if(pathname==='/api/admin/session'&&request.method==='GET')return json(200,{configured:!!await getAuth(),authenticated:!!session,csrf:session?.csrf||null});
      if(authentication){
        if(request.method!=='POST')return json(405,{error:'methodNotAllowed'});
        const input=await body(request),record=await getAuth();
        if(pathname.endsWith('/setup')){
          if(record)throw new Error('alreadyConfigured');
          if(!env('RK_ADMIN_SETUP_TOKEN')||!equalSecret(input.token,env('RK_ADMIN_SETUP_TOKEN')))throw new Error('invalidSetup');
          if(typeof input.password!=='string'||input.password.length<12||input.password.length>128)throw new Error('passwordLength');
          const saved=await store.setJSON('auth/password',await passwordRecord(input.password),{onlyIfNew:true});
          if(!saved.modified)throw new Error('alreadyConfigured');
        }else if(!await verifyPassword(input.password,record))return json(401,{error:'invalidPassword'});
        return newSession();
      }
      const ensureContent=async()=>{
        let document=await store.getWithMetadata('content/current.json',{type:'json'});
        if(!document){
          for(const [name,base64]of Object.entries(seed.media))await store.set('uploads/'+name,new Uint8Array(Buffer.from(base64,'base64')).buffer,{onlyIfNew:true});
          await store.setJSON('content/current.json',seed.content,{onlyIfNew:true});
          document=await store.getWithMetadata('content/current.json',{type:'json'});
        }
        return document;
      };
      if(['/','/index.html','/en','/en/','/ar','/ar/'].includes(pathname)&&['GET','HEAD'].includes(request.method)){
        const document=await ensureContent();
        return new Response(request.method==='HEAD'?null:renderPublicPage(seed.homeHtml,document.data,url.origin,pathname),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
      }
      if(pathname==='/api/content'&&request.method==='GET')return json(200,(await ensureContent()).data);
      if(pathname.startsWith('/api/admin/')){
        if(!session)return json(401,{error:'authenticationRequired'});
        if(mutating&&!equalSecret(request.headers.get('x-csrf-token'),session.csrf))return json(403,{error:'invalidSession'});
        if(pathname==='/api/admin/content'&&request.method==='GET'){
          const document=await ensureContent();return json(200,document.data);
        }
        if(pathname==='/api/admin/content'&&request.method==='PUT'){
          // CDNs can rewrite HTTP ETags. Keep the storage validator server-side.
          const expected=request.headers.get('x-content-revision');
          if(!expected)throw new Error('contentConflict');
          const next=validateContent(await body(request));
          for(const field of ['heroImage','aboutImage'])if(next.coach[field].startsWith('/media/')&&!await store.getMetadata('uploads/'+next.coach[field].slice(7)))throw new Error('invalidImage');
          // Full document replacement, with a single conditional write; never merge or retry stale edits.
          const previous=await ensureContent();if(!previous.etag||String(previous.data.revision)!==expected||next.revision!==previous.data.revision)throw new Error('contentConflict');
          await store.setJSON('backups/'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID()+'.json',previous.data,{onlyIfNew:true});
          next.revision=randomInt(1,2**48-1); // Opaque change token, not a counter.
          const saved=await store.setJSON('content/current.json',next,{onlyIfMatch:previous.etag});
          if(!saved.modified)throw new Error('contentConflict');
          return json(200,next);
        }
        if(pathname==='/api/admin/photo'&&request.method==='POST'){
          const photo=await bytes(request,4*1024*1024),extension=imageExtension(photo),name=randomUUID()+'.'+extension;
          await store.set('uploads/'+name,new Uint8Array(photo).buffer,{onlyIfNew:true});return json(201,{url:'/media/'+name});
        }
        if(pathname==='/api/admin/logout'&&request.method==='POST')return json(200,{ok:true},{'Set-Cookie':cookie('')});
        return json(404,{error:'notFound'});
      }
      if(!['GET','HEAD'].includes(request.method))return json(405,{error:'methodNotAllowed'});
      if(pathname==='/admin'||pathname==='/admin/'||pathname.startsWith('/admin-assets/')){
        let name=session?'admin.html':'login.html';
        if(pathname.startsWith('/admin-assets/')){
          if(!session)return json(401,{error:'authenticationRequired'});
          name=pathname.slice('/admin-assets/'.length);if(!['admin.mjs','admin.css','photos.mjs'].includes(name))return json(404,{error:'notFound'});
        }
        const type=name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':'text/javascript';
        return new Response(request.method==='HEAD'?null:seed.privateAssets[name],{headers:{...headers,'Content-Type':type+'; charset=utf-8','X-Robots-Tag':'noindex, nofollow'}});
      }
      const media=pathname.match(mediaPattern);
      if(media){
        const data=await store.get('uploads/'+media[1],{type:'arrayBuffer'});
        if(!data)return json(404,{error:'notFound'});
        return new Response(request.method==='HEAD'?null:data,{headers:{...headers,'Content-Type':{jpg:'image/jpeg',png:'image/png',webp:'image/webp'}[media[2]],'Cache-Control':'public, max-age=31536000, immutable'}});
      }
      return json(404,{error:'notFound'});
    }catch(error){
      const codes={invalidRequest:400,invalidContent:400,invalidPhone:400,nameRequired:400,titleRequired:400,invalidImage:400,imageSize:400,imageType:400,passwordLength:400,invalidSetup:403,alreadyConfigured:409,contentConflict:409,tooLarge:413};
      const status=codes[error.message]||500;
      if(status===500)console.error('Coach request failed:',error.name,error.message==='configurationError'?'Missing or invalid private configuration':'Storage or function failure');
      return json(status,{error:status===500?'serverError':error.message});
    }
  };
}
