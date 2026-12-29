import {translations} from './ui.mjs';
import {applyLanguage} from './locale.mjs';
import {calculateBilan,estimateCalories,validateMeasurements} from './calculators.mjs';
let language=document.documentElement.lang,content=null,activeCalculator='bilan';
const results={bilan:null,calorie:null},errors={bilan:{},calorie:{}};
const forms={bilan:document.getElementById('bmi-form'),calorie:document.getElementById('calorie-form')};
const $=id=>document.getElementById(id),t=key=>translations[language][key];
const icons=['<path d="m5 25 9-11 6 6 8-13M22 7h6v6"/>','<circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="5"/><path d="M16 2v4M16 26v4M2 16h4M26 16h4"/>','<path d="M9 16h14M4 11v10M9 7v18M23 7v18M28 11v10"/>'];
function whatsappLink(link,program=''){
  const phone=content?.contact.whatsapp||'';
  if(!phone){link.removeAttribute('href');link.setAttribute('aria-disabled','true');link.removeAttribute('target');return;}
  const message=content.languages[language].whatsappMessage+(program?'\n'+program:'');
  link.href='https://wa.me/'+phone+'?'+new URLSearchParams({text:message});link.target='_blank';link.rel='noopener noreferrer';link.removeAttribute('aria-disabled');
}
function renderContent(){
  if(!content)return;const copy=content.languages[language];
  document.querySelectorAll('[data-coach-name]').forEach(node=>node.textContent=content.coach.name);
  document.querySelectorAll('[data-content]').forEach(node=>node.textContent=copy[node.dataset.content]||'');
  document.querySelectorAll('[data-contact-label]').forEach(node=>node.textContent=copy.buttonLabel);
  $('qualifications').hidden=!copy.qualifications;
  $('hero-photo').style.objectPosition=content.coach.heroPosition;
  const about=$('about-photo');
  about.src=content.coach.aboutImage;
  about.style.objectPosition=content.coach.aboutPosition;
  about.alt=about.src.includes('/assets/')?t('portraitPlaceholder'):content.coach.name;
  $('contact-pending').hidden=!!content.contact.whatsapp;document.querySelectorAll('[data-whatsapp]').forEach(link=>whatsappLink(link));
  const list=$('program-list');list.replaceChildren();
  copy.programs.forEach((program,index)=>{
    const card=document.createElement('article');card.className='program-card'+(index===1?' featured':'');
    const icon=document.createElement('div');icon.className='program-icon';icon.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true">'+icons[index]+'</svg>';
    const heading=document.createElement('h3'),description=document.createElement('p');heading.textContent=program.title;description.textContent=program.description;card.append(icon,heading,description);
    if(program.price){const price=document.createElement('span');price.className='program-price';price.textContent=program.price;card.append(price);}
    const link=document.createElement('a');link.textContent=t('programContact');whatsappLink(link,program.title);card.append(link);list.append(card);
  });
  const faqs=$('faq-list');faqs.replaceChildren();for(const item of copy.faq){const details=document.createElement('details'),summary=document.createElement('summary'),answer=document.createElement('p');details.className='faq-item';summary.textContent=item.question;answer.textContent=item.answer;details.append(summary,answer);faqs.append(details);}
  for(const [id,key]of [['programs','programs'],['approach','about'],['faq','faq']])$(id).hidden=!content.sections[key];
  $('tools').hidden=!content.sections.bilan&&!content.sections.calories;
  document.querySelectorAll('.desktop-nav a[href^="#"]').forEach(link=>{const target=link.getAttribute('href').slice(1);link.hidden=$(target).hidden;});
  document.querySelector('[data-calculator=bilan]').hidden=!content.sections.bilan;document.querySelector('[data-calculator=calorie]').hidden=!content.sections.calories;
  if((activeCalculator==='bilan'&&!content.sections.bilan)||(activeCalculator==='calorie'&&!content.sections.calories))setCalculator(content.sections.bilan?'bilan':'calorie');
}
function renderErrors(type){const form=forms[type];for(const input of form.querySelectorAll('input:not([type=checkbox]),select')){const key=errors[type][input.name],message=$(input.id+'-error');message.hidden=!key;message.textContent=key?t(key):'';if(key)input.setAttribute('aria-invalid','true');else input.removeAttribute('aria-invalid');}$(type+'-feedback').textContent=Object.keys(errors[type]).length?t('errorForm'):'';}
function renderResult(){
  const result=results[activeCalculator];$('result-empty').hidden=!!result;$('result-content').hidden=!result;if(!result)return;
  const metrics=$('result-metrics'),notes=$('result-notes');metrics.replaceChildren();notes.replaceChildren();
  $('bmi-summary').hidden=activeCalculator!=='bilan';
  const format=(number,digits=0)=>new Intl.NumberFormat(language==='ar'?'ar-TN-u-nu-latn':language==='fr'?'fr-FR':'en-GB',{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(number);
  const metric=(label,value,unit='')=>{const block=document.createElement('div');for(const [className,text]of [['metric-label',label],['metric-value',value],['metric-unit',unit]]){if(!text)continue;const node=document.createElement('p');node.className=className;node.textContent=text;block.append(node);}metrics.append(block);};
  const note=text=>{const node=document.createElement('p');node.textContent=text;notes.append(node);};
  if(activeCalculator==='calorie'){metric(t('calorieResultLabel'),'≈ '+format(result.value),t('calorieUnit'));note(t('calorieCategory'));note(t('calorieExplanation'));return;}
  metric(t('bmiMetric'),format(result.value,1));
  const suffix={categoryUnder:'Under',categoryReference:'Reference',categoryOver:'Over',categoryObesity:'Obesity'}[result.category];
  $('bmi-category').textContent=t(result.category);$('bmi-summary').dataset.category=result.category;
  $('bmi-meaning').textContent=t('bmiMeaning'+suffix);$('bmi-next').textContent=t('bmiNext'+suffix);
  $('bmi-marker').style.left=result.position+'%';
  $('bmi-scale').setAttribute('aria-label',t('bmiScaleLabel').replace('{value}',format(result.value,1)).replace('{category}',t(result.category)));
  document.querySelectorAll('[data-bmi-tick]').forEach(node=>node.textContent=format(Number(node.dataset.bmiTick),1));
  note(t('bilanNote'));if(result.roundingNote)note(t('bmiRoundingNote'));if(result.older)note(t('olderNote'));if(result.muscular)note(t('muscleNote'));
}
function setLanguage(next,persist=true){language=applyLanguage(next,persist);renderContent();for(const type of Object.keys(forms))renderErrors(type);renderResult();}
function setCalculator(type,focus=false){activeCalculator=type;document.querySelectorAll('[data-calculator]').forEach(tab=>{const selected=tab.dataset.calculator===type;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;$(tab.getAttribute('aria-controls')).hidden=!selected;if(selected&&focus)tab.focus();});renderResult();}
document.querySelectorAll('[data-language]').forEach(link=>link.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!content)return;
  event.preventDefault();
  const target=new URL(link.href);
  target.search=location.search;
  target.hash=location.hash;
  history.replaceState(null,'',target);
  setLanguage(link.dataset.language);
  const canonical=document.querySelector('link[hreflang="'+language+'"]').href;
  const description=content.languages[language].intro||link.dataset.pageTitle;
  document.title=link.dataset.pageTitle;
  document.querySelector('link[rel=canonical]').href=canonical;
  document.querySelector('meta[property="og:url"]').content=canonical;
  document.querySelectorAll('meta[name=description],meta[property="og:description"],meta[name="twitter:description"]').forEach(tag=>tag.content=description);
  document.querySelectorAll('meta[property="og:title"],meta[name="twitter:title"]').forEach(tag=>tag.content=document.title);
  const schema=document.querySelector('script[type="application/ld+json"]');
  if(schema){
    const data=JSON.parse(schema.textContent);
    Object.assign(data,{name:document.title,inLanguage:language,url:canonical,description});
    data.mainEntity.jobTitle=content.languages[language].role;
    schema.textContent=JSON.stringify(data).replaceAll('<','\\u003c');
  }
}));
document.querySelectorAll('[data-calculator]').forEach(tab=>tab.addEventListener('click',()=>setCalculator(tab.dataset.calculator)));
document.querySelector('[role=tablist]').addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const visible=[...document.querySelectorAll('[data-calculator]')].filter(tab=>!tab.hidden);if(!visible.length)return;const next=event.key==='Home'?visible[0]:event.key==='End'?visible.at(-1):visible.find(tab=>tab.dataset.calculator!==activeCalculator)||visible[0];setCalculator(next.dataset.calculator,true);});
for(const [type,form]of Object.entries(forms)){
  form.addEventListener('submit',event=>{
    event.preventDefault();const raw=Object.fromEntries(new FormData(form)),checked=validateMeasurements(raw,type);errors[type]=checked.errors;renderErrors(type);
    if(!checked.valid){results[type]=null;renderResult();form.querySelector('[aria-invalid=true]')?.focus();return;}
    results[type]=type==='bilan'?calculateBilan(checked.values):estimateCalories(checked.values);renderResult();
    const other=forms[type==='bilan'?'calorie':'bilan'];for(const field of ['weight','height','age','sex'])if(!other.elements[field].value)other.elements[field].value=raw[field];
    if(matchMedia('(max-width:650px)').matches)$('result-content').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'nearest'});
  });
  const change=event=>{if(event.target.name&&errors[type][event.target.name]){delete errors[type][event.target.name];renderErrors(type);}if(results[type]){results[type]=null;renderResult();}};form.addEventListener('input',change);form.addEventListener('change',change);
}
async function refreshContent(){try{const response=await fetch('/api/content',{cache:'no-store'});if(!response.ok)throw new Error();const next=await response.json();if(!content||content.revision!==next.revision){content=next;renderContent();}$('site-status').hidden=true;}catch{$('site-status').hidden=false;$('site-status').textContent=t('loadFailure');}}
setLanguage(language,false);await refreshContent();window.addEventListener('focus',refreshContent);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshContent();});
