import {mkdir,readFile,writeFile,rename,copyFile,unlink,stat} from 'node:fs/promises';
import {randomBytes,randomUUID} from 'node:crypto';
import {passwordRecord,equalSecret,imageExtension} from './security.mjs';
export {passwordRecord,verifyPassword,equalSecret} from './security.mjs';
import path from 'node:path';
import {defaultContent,validateContent} from './default-content.mjs';
const exists=async file=>{try{await stat(file);return true;}catch(error){if(error.code==='ENOENT')return false;throw error;}};
export class Store{
  constructor(directory){this.directory=path.resolve(directory);this.queue=Promise.resolve();this.contentPath=path.join(this.directory,'content.json');this.authPath=path.join(this.directory,'auth.json');this.tokenPath=path.join(this.directory,'setup-token.txt');}
  async atomic(file,data){const temporary=file+'.'+randomUUID()+'.tmp';await writeFile(temporary,data,{mode:0o600});try{await rename(temporary,file);}catch(error){await unlink(temporary).catch(()=>{});throw error;}}
  async init(){
    await mkdir(this.directory,{recursive:true});await mkdir(path.join(this.directory,'uploads'),{recursive:true});await mkdir(path.join(this.directory,'backups'),{recursive:true});
    if(await exists(this.contentPath))this.content=validateContent(JSON.parse(await readFile(this.contentPath,'utf8')));else{this.content=structuredClone(defaultContent);await this.atomic(this.contentPath,JSON.stringify(this.content,null,2));}
    this.auth=await exists(this.authPath)?JSON.parse(await readFile(this.authPath,'utf8')):null;
    if(!this.auth){this.setupToken=await exists(this.tokenPath)?(await readFile(this.tokenPath,'utf8')).trim():randomBytes(32).toString('base64url');await this.atomic(this.tokenPath,this.setupToken);}return this;
  }
  exclusive(work){const next=this.queue.then(work);this.queue=next.catch(()=>{});return next;}
  async setup(password,token){return this.exclusive(async()=>{
    if(this.auth)throw new Error('alreadyConfigured');if(!equalSecret(token,this.setupToken))throw new Error('invalidSetup');if(typeof password!=='string'||password.length<12||password.length>128)throw new Error('passwordLength');
    const record=await passwordRecord(password);await this.atomic(this.authPath,JSON.stringify(record));this.auth=record;this.setupToken=null;await unlink(this.tokenPath).catch(()=>{});await unlink(path.join(this.directory,'admin-setup-link.txt')).catch(()=>{});
  });}
  async save(input){return this.exclusive(async()=>{
    const next=validateContent(input);if(next.revision!==this.content.revision)throw new Error('contentConflict');for(const field of ['heroImage','aboutImage'])if(next.coach[field].startsWith('/media/')&&!await exists(path.join(this.directory,'uploads',path.basename(next.coach[field]))))throw new Error('invalidImage');
    const backup=path.join(this.directory,'backups','content-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID()+'.json');await copyFile(this.contentPath,backup);next.revision++;await this.atomic(this.contentPath,JSON.stringify(next,null,2));this.content=next;return structuredClone(next);
  });}
  async upload(buffer){
    const extension=imageExtension(buffer);
    const filename=randomUUID()+'.'+extension;await writeFile(path.join(this.directory,'uploads',filename),buffer,{flag:'wx',mode:0o600});return '/media/'+filename;
  }
}
