const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function renderPublicPage(html,content,origin){
  const copy=content.languages.fr,title=content.coach.name+' — '+copy.role;
  const description=(copy.intro.trim() || 'Coaching sportif avec '+content.coach.name+' : programmes personnalisés, IMC et calories.').replace(/\s+/g,' ').trim().slice(0,240);
  const canonical=/^(www\.)?coachrabii\.tn$/.test(new URL(origin).hostname)?'https://coachrabii.tn/':new URL('/',origin).href;
  const image=new URL('/assets/rabii-share.jpg',canonical).href;
  const meta=(key,value,attribute='property')=>`  <meta ${attribute}="${key}" content="${escape(value)}">`;
  const block=['<!-- social-preview:start -->',
    `  <link rel="canonical" href="${escape(canonical)}">`,
    meta('og:type','website'),meta('og:site_name',content.coach.name),meta('og:title',title),meta('og:description',description),meta('og:url',canonical),
    meta('og:locale','fr_FR'),meta('og:locale:alternate','en_US'),meta('og:locale:alternate','ar_TN'),
    meta('og:image',image),meta('og:image:secure_url',image),meta('og:image:type','image/jpeg'),
    meta('og:image:width','895'),meta('og:image:height','1163'),meta('og:image:alt','Portrait de '+content.coach.name),
    meta('twitter:card','summary_large_image','name'),meta('twitter:title',title,'name'),meta('twitter:description',description,'name'),meta('twitter:image',image,'name'),
    '<!-- social-preview:end -->'].join('\n');
  return html.replace(/<title>[\s\S]*?<\/title>/i,()=>'<title>'+escape(title)+'</title>')
    .replace(/<meta name="description" content="[^"]*">/i,()=>meta('description',description,'name'))
    .replace(/<!-- social-preview:start -->[\s\S]*?<!-- social-preview:end -->/,()=>block);
}
