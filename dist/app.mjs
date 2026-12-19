import {translations} from './translations.mjs';
import {calculateBmi,estimateCalories,validateMeasurements} from './calculators.mjs';
import {siteConfig} from './site-config.mjs';

let language='fr';
try { const preferred=localStorage.getItem('elan-language'); if(Object.hasOwn(translations,preferred)) language=preferred; } catch {}
let activeCalculator='bmi';
const results={bmi:null,calorie:null};
const errors={bmi:{},calorie:{}};
const forms={bmi:document.getElementById('bmi-form'),calorie:document.getElementById('calorie-form')};
const getText=key=>translations[language][key];

function renderErrors(type) {
  const form=forms[type];
  form.querySelectorAll('input,select').forEach(input=>{
    const key=errors[type][input.name];
    const message=document.getElementById(input.id+'-error');
    message.hidden=!key;
    message.textContent=key?getText(key):'';
    if(key) input.setAttribute('aria-invalid','true'); else input.removeAttribute('aria-invalid');
  });
  document.getElementById(type+'-feedback').textContent=Object.keys(errors[type]).length ? getText('errorForm') : '';
}

function renderResult() {
  const result=results[activeCalculator];
  document.getElementById('result-empty').hidden=!!result;
  const content=document.getElementById('result-content');
  content.hidden=!result;
  if(!result) return;
  const isBmi=activeCalculator==='bmi';
  const formatter=new Intl.NumberFormat(language==='ar'?'ar-TN-u-nu-arab':language==='fr'?'fr-FR':'en-GB',{minimumFractionDigits:isBmi?1:0,maximumFractionDigits:isBmi?1:0});
  document.getElementById('result-label').textContent=getText(isBmi?'bmiResultLabel':'calorieResultLabel');
  document.getElementById('result-number').textContent=(isBmi?'':'≈ ')+formatter.format(result.value);
  document.getElementById('result-unit').textContent=getText(isBmi?'bmiUnit':'calorieUnit');
  document.getElementById('result-category').textContent=getText(isBmi?result.category:'calorieCategory');
  document.getElementById('result-explanation').textContent=getText(isBmi?'bmiExplanation':'calorieExplanation');
}

function setLanguage(next,persist=true) {
  if(!Object.hasOwn(translations,next)) return;
  language=next;
  document.documentElement.lang=next;
  document.documentElement.dir=next==='ar'?'rtl':'ltr';
  document.title=getText('pageTitle');
  document.querySelector('meta[name="description"]').content=getText('pageDescription');
  document.querySelectorAll('[data-i18n]').forEach(element=>{element.innerHTML=getText(element.dataset.i18n);});
  document.querySelectorAll('[data-i18n-aria]').forEach(element=>element.setAttribute('aria-label',getText(element.dataset.i18nAria)));
  document.querySelectorAll('[data-i18n-alt]').forEach(element=>element.alt=getText(element.dataset.i18nAlt));
  document.querySelectorAll('[data-language]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.language===next)));
  Object.keys(forms).forEach(renderErrors);
  renderResult();
  if(persist) try {localStorage.setItem('elan-language',next);} catch {}
}

function setCalculator(type,focus=false) {
  if(!Object.hasOwn(forms,type)) return;
  activeCalculator=type;
  document.querySelectorAll('[data-calculator]').forEach(tab=>{
    const selected=tab.dataset.calculator===type;
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex=selected?0:-1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden=!selected;
    if(selected&&focus) tab.focus();
  });
  renderResult();
}

document.querySelectorAll('[data-language]').forEach(button=>button.addEventListener('click',()=>setLanguage(button.dataset.language)));
document.querySelectorAll('[data-calculator]').forEach(button=>button.addEventListener('click',()=>setCalculator(button.dataset.calculator)));
document.querySelector('[role="tablist"]').addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  event.preventDefault();
  const next=event.key==='Home'?'bmi':event.key==='End'?'calorie':activeCalculator==='bmi'?'calorie':'bmi';
  setCalculator(next,true);
});

for(const [type,form] of Object.entries(forms)) {
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const raw=Object.fromEntries(new FormData(form));
    const validation=validateMeasurements(raw,type);
    errors[type]=validation.errors;
    renderErrors(type);
    if(!validation.valid) {
      results[type]=null;
      renderResult();
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    results[type]=type==='bmi'?calculateBmi(validation.values):estimateCalories(validation.values);
    renderResult();
    // Share valid weight and height with the other calculator only if empty.
    const other=forms[type==='bmi'?'calorie':'bmi'];
    for(const name of ['weight','height']) if(!other.elements[name].value) other.elements[name].value=raw[name];
    if(window.matchMedia('(max-width:650px)').matches) document.getElementById('result-content').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'nearest'});
  });
  form.addEventListener('input',event=>{
    const name=event.target.name;
    if(name&&errors[type][name]) {delete errors[type][name];renderErrors(type);}
    if(results[type]) {results[type]=null;renderResult();}
  });
  form.addEventListener('change',()=>{if(results[type]){results[type]=null;renderResult();}});
}

let hasContact=false;
if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(siteConfig.email)) {
  const link=document.getElementById('email-contact');
  link.href='mailto:'+siteConfig.email;
  link.hidden=false;
  hasContact=true;
}
if(/^\d{8,15}$/.test(siteConfig.whatsapp)) {
  const link=document.getElementById('whatsapp-contact');
  link.href='https://wa.me/'+siteConfig.whatsapp;
  link.target='_blank';
  link.rel='noopener noreferrer';
  link.hidden=false;
  hasContact=true;
}
document.getElementById('contact').hidden=!hasContact;
setLanguage(language,false);
