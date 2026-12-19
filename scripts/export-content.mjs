// Export public content only. Passwords, sessions and backups are never read.
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {validateContent} from '../lib/default-content.mjs';
const root=new URL('../',import.meta.url),content=validateContent(JSON.parse(await readFile(new URL('.local-data/content.json',root),'utf8')));
await mkdir(new URL('content/media/',root),{recursive:true});
for(const field of ['heroImage','aboutImage'])if(content.coach[field].startsWith('/media/')){
  const filename=content.coach[field].slice('/media/'.length);
  await copyFile(new URL('.local-data/uploads/'+filename,root),new URL('content/media/'+filename,root));
}
await writeFile(new URL('content/initial.json',root),JSON.stringify(content,null,2)+'\n');
console.log('Public content snapshot exported. Private local data excluded.');
