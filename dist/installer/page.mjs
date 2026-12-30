import {offer} from './prompt.mjs';
const $=id=>document.getElementById(id),button=$('install'),label=button.textContent,agent=navigator.userAgent;
const device=/android/i.test(agent)?'android':/iphone|ipad|ipod/i.test(agent)||(/macintosh/i.test(agent)&&navigator.maxTouchPoints>1)?'iphone':'computer';
try{localStorage.setItem('rk-language',document.documentElement.lang);}catch{}
function show(){
  const ready=!!offer.event;button.hidden=!ready;
  $('computer').hidden=device!=='computer';
  $('android').hidden=device==='iphone'||(device==='android'&&ready);$('iphone').hidden=device==='android';
  document.querySelectorAll('.phones h2').forEach(title=>{title.hidden=device!=='computer';});
}
function installed(focus=false){$('offer').hidden=true;$('done').hidden=false;if(focus)$('done').querySelector('h1').focus();}
show();addEventListener('rk-install-ready',show);
button.onclick=async()=>{
  const event=offer.event;if(!event)return;offer.event=null;
  try{await event.prompt();if((await event.userChoice).outcome==='accepted'){button.textContent=button.dataset.busy;button.disabled=true;return;}}catch{}
  show();
};
addEventListener('appinstalled',()=>{offer.event=null;button.textContent=label;installed(true);});
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)installed();
else navigator.getInstalledRelatedApps?.().then(list=>{if(list.length)installed();}).catch(()=>{});
// The coach's own settings: name and sections in use.
try{
  const response=await fetch('/api/content',{cache:'no-store'});if(!response.ok)throw new Error();
  const {coach,sections}=await response.json();document.querySelectorAll('[data-coach-name]').forEach(node=>{node.textContent=coach.name;});
  const on={programs:sections.programs,approach:sections.about,tools:sections.bilan||sections.calories};
  document.querySelectorAll('.desktop-nav a,.footer-inner>a').forEach(link=>{const id=link.getAttribute('href').split('#')[1];if(id&&on[id]===false)link.hidden=true;});
}catch{}
