// Keeps the browser's own install banner from popping up; the install page's button uses the saved offer.
export const offer={event:null};
addEventListener('beforeinstallprompt',event=>{event.preventDefault();offer.event=event;dispatchEvent(new Event('rk-install-ready'));});
