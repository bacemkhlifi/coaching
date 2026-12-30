const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
import {translations} from '../dist/ui.mjs';
const paths={fr:'/',en:'/en/',ar:'/ar/'};
const exercisePaths={fr:'/exercices/',en:'/en/exercises/',ar:'/ar/exercises/'},installPaths={fr:'/installer/',en:'/en/install/',ar:'/ar/install/'};
const titles={
  fr:'Rabii Khlifi – Coach sportif en Tunisie et en ligne',
  en:'Rabii Khlifi – Personal trainer in Tunisia and online',
  ar:'ربيع الخليفي – مدرب رياضي في تونس وعن بُعد'
};
const locales={fr:'fr_TN',en:'en_US',ar:'ar_TN'};

// Render the same plain-text fields used by the browser, before JavaScript runs.
function renderBody(html,content,lang){
  const copy=content.languages[lang],messages=translations[lang],sections=content.sections;
  const programs=sections.programs?copy.programs.map(p=>
    '<article class="program-card"><h3>'+escape(p.title)+'</h3><p>'+escape(p.description)+'</p></article>').join(''):'';
  const faq=sections.faq?copy.faq.map(q=>
    '<details class="faq-item"><summary>'+escape(q.question)+'</summary><p>'+escape(q.answer)+'</p></details>').join(''):'';
  return html.replace('<html lang="fr" dir="ltr">',`<html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}">`)
    .replace(/data-language="(fr|en|ar)" aria-current="[^"]+"/g,(_,code)=>
      `data-language="${code}" data-page-title="${escape(titles[code])}" aria-current="${code===lang?'page':'false'}"`)
    .replace(/(data-i18n="([^"]+)"[^>]*>)([^<]*)/g,(_,tag,key,text)=>tag+(messages[key]?escape(messages[key]):text))
    .replace(/aria-label="[^"]+" data-i18n-aria="([^"]+)"/g,(_,key)=>`aria-label="${escape(messages[key])}" data-i18n-aria="${key}"`)
    .replace(/(data-content="([^"]+)"[^>]*>)[^<]*/g,(_,tag,key)=>tag+escape(key.startsWith('about')&&!sections.about?'':copy[key]||''))
    .replace(/data-exercises href="[^"#]+/g,()=>`data-exercises href="${exercisePaths[lang]}`)
    .replace(/data-install href="[^"]+/g,()=>`data-install href="${installPaths[lang]}`).replace('/app-fr.webmanifest',()=>`/app-${lang}.webmanifest`)
    .replace(/data-coach-name>[^<]*/g,()=>'data-coach-name>'+escape(content.coach.name))
    .replace(/data-contact-label>[^<]*/g,()=>'data-contact-label>'+escape(copy.buttonLabel))
    .replace(/data-whatsapp href="[^"]+"/g,()=>content.contact.whatsapp?'data-whatsapp href="https://wa.me/'+escape(content.contact.whatsapp)+'"':'data-whatsapp')
    .replace(/<section id="(programs|approach|faq|tools)"/g,(tag,id)=>{
      const enabled=id==='tools'?sections.bilan||sections.calories:sections[id==='approach'?'about':id];
      return enabled?tag:tag+' hidden';
    })
    .replace('id="program-list">',()=>'id="program-list">'+programs)
    .replace('id="faq-list">',()=>'id="faq-list">'+faq);
}

export function renderPublicPage(html,content,origin,pathname='/'){
  const lang=Object.keys(paths).find(code=>paths[code]===pathname||paths[code]===pathname+'/')||'fr';
  const copy=content.languages[lang],title=titles[lang];
  const description=(copy.intro.trim() || 'Coaching sportif avec '+content.coach.name+' : programmes personnalisés, IMC et calories.').replace(/\s+/g,' ').trim().slice(0,240);
  const base=/^(?:(?:www\.)?coachrabii\.tn|rabii-khlifi-coaching\.netlify\.app)$/.test(new URL(origin).hostname)?'https://coachrabii.tn':origin;
  const canonical=new URL(paths[lang],base).href;
  const image=new URL('/assets/rabii-share.jpg',canonical).href;
  const meta=(key,value,attribute='property')=>`  <meta ${attribute}="${key}" content="${escape(value)}">`;
  const block=['<!-- social-preview:start -->',
    ...Object.entries({...paths,'x-default':'/'}).map(([code,path])=>`  <link rel="alternate" hreflang="${code}" href="${escape(new URL(path,base).href)}">`),
    meta('robots','index,follow,max-image-preview:large','name'),
    `  <link rel="canonical" href="${escape(canonical)}">`,
    meta('og:type','website'),meta('og:site_name',content.coach.name),meta('og:title',title),meta('og:description',description),meta('og:url',canonical),
    meta('og:locale',locales[lang]),...Object.keys(paths).filter(code=>code!==lang).map(code=>meta('og:locale:alternate',locales[code])),
    meta('og:image',image),meta('og:image:secure_url',image),meta('og:image:type','image/jpeg'),
    meta('og:image:width','895'),meta('og:image:height','1163'),meta('og:image:alt','Portrait de '+content.coach.name),
    meta('twitter:card','summary_large_image','name'),meta('twitter:title',title,'name'),meta('twitter:description',description,'name'),meta('twitter:image',image,'name'),
    '<script type="application/ld+json">'+JSON.stringify({
      '@context':'https://schema.org','@type':'WebPage',url:canonical,inLanguage:lang,name:title,description,
      mainEntity:{'@type':'Person','@id':new URL('/#coach',base).href,name:'Rabii Khlifi',
        alternateName:content.coach.name,image,jobTitle:copy.role,
        sameAs:[...html.matchAll(/href="(https:\/\/www\.(?:instagram|facebook|tiktok)\.com\/[^"]+)"/g)].map(match=>match[1])}
    }).replaceAll('<','\\u003c')+'</script>',
    '<!-- social-preview:end -->'].join('\n');
  return renderBody(html,content,lang).replace(/<title>[\s\S]*?<\/title>/i,()=>'<title>'+escape(title)+'</title>')
    .replace(/<meta name="description" content="[^"]*">/i,()=>meta('description',description,'name'))
    .replace(/<!-- social-preview:start -->[\s\S]*?<!-- social-preview:end -->/,()=>block);
}
