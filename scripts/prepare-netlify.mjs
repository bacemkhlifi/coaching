import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {defaultContent,validateContent} from '../lib/default-content.mjs';
const root=new URL('../',import.meta.url);
let seedContent=defaultContent;
try{seedContent=validateContent(JSON.parse(await readFile(new URL('content/initial.json',root),'utf8')));}catch(error){if(error.code!=='ENOENT')throw error;}
const seedMedia={},privateAssets={};
for(const field of ['heroImage','aboutImage'])if(seedContent.coach[field].startsWith('/media/')){
  const name=seedContent.coach[field].slice('/media/'.length);
  seedMedia[name]=(await readFile(new URL('content/media/'+name,root))).toString('base64');
}
for(const name of ['login.html','admin.html','admin.css','admin.mjs','photos.mjs'])privateAssets[name]=await readFile(new URL('private/'+name,root),'utf8');
const homeHtml=await readFile(new URL('dist/index.html',root),'utf8');
await mkdir(new URL('.netlify/',root),{recursive:true});
await writeFile(new URL('.netlify/coach-seed.mjs',root),'// Generated server-only assets. Never place in dist.\nexport const seed='+JSON.stringify({content:seedContent,media:seedMedia,privateAssets,homeHtml})+';\n');
console.log('Prepared private function assets and public content seed.');
