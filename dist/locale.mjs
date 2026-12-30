import {translations} from './ui.mjs';
const exercisePaths={fr:'/exercices/',en:'/en/exercises/',ar:'/ar/exercises/'},installPaths={fr:'/installer/',en:'/en/install/',ar:'/ar/install/'};
export function currentLanguage(){try{const value=localStorage.getItem('rk-language');if(Object.hasOwn(translations,value))return value;}catch{}return 'fr';}
export function applyLanguage(language,persist=true){
  if(!Object.hasOwn(translations,language))language='fr';const messages=translations[language];document.documentElement.lang=language;document.documentElement.dir=language==='ar'?'rtl':'ltr';
  document.querySelectorAll('[data-i18n]').forEach(node=>{node.textContent=messages[node.dataset.i18n]||node.dataset.i18n;});
  document.querySelectorAll('[data-i18n-aria]').forEach(node=>node.setAttribute('aria-label',messages[node.dataset.i18nAria]));
  document.querySelectorAll('[data-language]').forEach(button=>button.tagName==='A'?button.setAttribute('aria-current',button.dataset.language===language?'page':'false'):button.setAttribute('aria-pressed',String(button.dataset.language===language)));
  document.querySelectorAll('[data-exercises]').forEach(link=>link.setAttribute('href',exercisePaths[language]+link.hash));document.querySelectorAll('[data-install]').forEach(link=>link.setAttribute('href',installPaths[language]));
  document.querySelector('link[rel=manifest]')?.setAttribute('href','/app-'+language+'.webmanifest');
  if(persist)try{localStorage.setItem('rk-language',language);}catch{}return language;
}
