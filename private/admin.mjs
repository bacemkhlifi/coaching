import {translations} from '/ui.mjs';import {applyLanguage,currentLanguage} from '/locale.mjs';
import {preparePhoto} from './photos.mjs';
let language=currentLanguage(),contentLanguage='fr',draft=null,published=null,csrf='',dirty=false,busy=false,uploading=0,program=0,statusKey='loading',statusError=false,contentETag='';
const $=id=>document.getElementById(id),t=key=>translations[language][key]||translations[language].serverError;
function status(key,error=false){statusKey=key;statusError=error;$('admin-status').textContent=t(key);$('admin-status').classList.toggle('error',error);}
function updateSave(){$('save-button').disabled=!draft||busy||uploading>0||!dirty;$('save-button').textContent=t(busy?'saving':'save');$('logout-button').disabled=busy||uploading>0;document.querySelectorAll('.admin-main input,.admin-main textarea,.admin-main select,[data-reset-photo]').forEach(input=>input.disabled=!draft||busy||uploading>0);}
function changed(){dirty=true;status('unsaved');renderPreview();updateSave();}
async function api(url,options={}){
  const response=await fetch(url,{...options,headers:{...(options.method?{'X-CSRF-Token':csrf}:{}),...options.headers}});let data;try{data=await response.json();}catch{throw new Error('serverError');}
  if(response.status===401){dirty=false;location.replace('/admin');throw new Error('authenticationRequired');}
  if(!response.ok)throw new Error(data.error||'serverError');if(url==='/api/admin/content'&&response.headers.has('etag'))contentETag=response.headers.get('etag');return data;
}
function renderPreview(){if(!draft)return;const copy=draft.languages[contentLanguage];for(const key of ['role','title','intro'])$('preview-'+key).textContent=copy[key];$('preview-accent').textContent=copy.titleAccent;$('profile-preview-copy').dir=contentLanguage==='ar'?'rtl':'ltr';$('profile-preview-photo').src='/assets/rabii.png';$('profile-preview-photo').style.objectPosition=draft.coach.heroPosition;}
function renderPrograms(){const options=$('program-choice').options;draft.languages[contentLanguage].programs.forEach((item,index)=>options[index].textContent=item.title);const item=draft.languages[contentLanguage].programs[program];for(const [id,key]of [['program-name','title'],['program-description','description'],['program-price','price']]){$(id).value=item[key];$(id).dir=contentLanguage==='ar'?'rtl':'ltr';}}
function renderFaq(){const container=$('faq-editor');container.replaceChildren();draft.languages[contentLanguage].faq.forEach((item,index)=>{const box=document.createElement('article');box.className='editor-box faq-edit-box';for(const [key,label,max]of [['question','faqQuestion',200],['answer','faqAnswer',1000]]){const field=document.createElement('div'),caption=document.createElement('label'),input=document.createElement(key==='answer'?'textarea':'input');field.className='field';caption.htmlFor='faq-'+index+'-'+key;caption.textContent=t(label)+' '+(index+1);input.id=caption.htmlFor;input.value=item[key];input.maxLength=max;input.dir=contentLanguage==='ar'?'rtl':'ltr';if(key==='answer')input.rows=4;else input.type='text';input.addEventListener('input',()=>{draft.languages[contentLanguage].faq[index][key]=input.value;changed();});field.append(caption,input);box.append(field);}container.append(box);});}
function renderEditor(){if(!draft)return;$('coach-name').value=draft.coach.name;$('whatsapp-number').value=draft.contact.whatsapp;document.querySelectorAll('[data-edit]').forEach(input=>{input.value=draft.languages[contentLanguage][input.dataset.edit];input.dir=contentLanguage==='ar'?'rtl':'ltr';});document.querySelectorAll('[data-section]').forEach(input=>input.checked=draft.sections[input.dataset.section]);document.querySelectorAll('[data-content-language]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.contentLanguage===contentLanguage)));for(const key of ['hero','about']){$(key+'-photo-preview').src=key==='hero'?'/assets/rabii.png':draft.coach.aboutImage;$(key+'-photo-preview').style.objectPosition=draft.coach[key+'Position'];$(key+'-position').value=draft.coach[key+'Position'];}renderPreview();renderPrograms();renderFaq();updateSave();}
function setLanguage(next,persist=true){language=applyLanguage(next,persist);document.title='Rabii Khlifi — '+t('adminTitle');status(statusKey,statusError);if(draft){renderPrograms();renderFaq();}updateSave();}
document.querySelectorAll('[data-language]').forEach(button=>button.addEventListener('click',()=>setLanguage(button.dataset.language)));
document.querySelectorAll('[data-content-language]').forEach(button=>button.addEventListener('click',()=>{contentLanguage=button.dataset.contentLanguage;renderEditor();}));
document.querySelectorAll('[data-page]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-page]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));document.querySelectorAll('[data-panel]').forEach(panel=>panel.hidden=panel.dataset.panel!==button.dataset.page);}));
document.querySelectorAll('[data-edit]').forEach(input=>input.addEventListener('input',()=>{draft.languages[contentLanguage][input.dataset.edit]=input.value;changed();}));
$('coach-name').addEventListener('input',event=>{draft.coach.name=event.target.value;changed();});$('whatsapp-number').addEventListener('input',event=>{draft.contact.whatsapp=event.target.value;changed();});
document.querySelectorAll('[data-section]').forEach(input=>input.addEventListener('change',()=>{draft.sections[input.dataset.section]=input.checked;changed();}));
$('program-choice').addEventListener('change',event=>{program=Number(event.target.value);renderPrograms();});
for(const [id,key]of [['program-name','title'],['program-description','description'],['program-price','price']])$(id).addEventListener('input',event=>{draft.languages[contentLanguage].programs[program][key]=event.target.value;changed();});
document.querySelectorAll('[data-position]').forEach(select=>select.addEventListener('change',()=>{draft.coach[select.dataset.position+'Position']=select.value;$(select.dataset.position+'-photo-preview').style.objectPosition=select.value;changed();}));
const writeContent=next=>api('/api/admin/content',{method:'PUT',headers:{'Content-Type':'application/json',...(contentETag?{'If-Match':contentETag}:{})},body:JSON.stringify(next)});
async function publishPhoto(key,url){
  // Publish this photo using the last saved document. Unfinished text stays in the editor.
  const next=structuredClone(published);next.coach[key+'Image']=url;
  published=await writeContent(next);draft.coach[key+'Image']=published.coach[key+'Image'];draft.revision=published.revision;
  dirty=JSON.stringify(draft)!==JSON.stringify(published);renderEditor();status(dirty?'photoSavedDraft':'photoSaved');
}
document.querySelectorAll('[data-reset-photo]').forEach(button=>button.addEventListener('click',async()=>{
  if(!draft||busy||uploading)return;busy=true;updateSave();status('saving');
  try{const key=button.dataset.resetPhoto;await publishPhoto(key,key==='hero'?'/assets/coach-placeholder.svg':'/assets/training-placeholder.svg');}catch(error){status(error.message,true);}finally{busy=false;updateSave();}
}));
document.querySelectorAll('[data-photo]').forEach(input=>input.addEventListener('change',async()=>{
  const file=input.files?.[0];if(!file||!draft||busy||uploading)return;
  uploading++;updateSave();status('uploading');try{
    const photo=await preparePhoto(file);
    const result=await api('/api/admin/photo',{method:'POST',headers:{'Content-Type':photo.type},body:photo});
    await publishPhoto(input.dataset.photo,result.url);
  }catch(error){status(error.message,true);}finally{uploading--;input.value='';updateSave();}
}));
$('save-button').addEventListener('click',async()=>{if(!draft||busy||uploading)return;busy=true;updateSave();status('saving');try{published=await writeContent(draft);draft=structuredClone(published);dirty=false;renderEditor();status('saved');}catch(error){status(error.message,true);}finally{busy=false;updateSave();}});
$('logout-button').addEventListener('click',async()=>{if(dirty&&!confirm(t('discardChanges')))return;try{await api('/api/admin/logout',{method:'POST'});dirty=false;location.replace('/admin');}catch(error){status(error.message,true);}});
window.addEventListener('beforeunload',event=>{if(dirty||uploading){event.preventDefault();event.returnValue='';}});
setLanguage(language,false);try{const session=await api('/api/admin/session');if(!session.authenticated){location.replace('/admin');}else{csrf=session.csrf;published=await api('/api/admin/content');draft=structuredClone(published);renderEditor();status('adminLocalNote');}}catch(error){status(error.message,true);}
