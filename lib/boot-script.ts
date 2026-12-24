import { LANG_COOKIE } from "./i18n/config";

export const INTRO_SEEN_KEY = "saappuwa:intro-seen";

/**
 * Runs in <head> before first paint (no React needed):
 * - data-intro="skip" when the intro was already seen this session, the user
 *   prefers reduced motion, or the device is LOW preset. Otherwise marks the
 *   intro as seen so it plays once per session.
 * - data-lite on low-end devices (<= 4 cores or <= 2 GB), Save-Data, or a slow (2g/3g) connection (LOW preset).
 * - Tap / Esc on the loading screen skips it, even before hydration.
 * - Language menu: a tap on [data-set-lang] remembers the choice in a cookie
 *   (proxy.ts reads it for "/"), and a tap outside closes an open menu.
 * Every storage/API access is wrapped in try/catch.
 */
export const BOOT_SCRIPT = `(function(){var d=document.documentElement,k=${JSON.stringify(INTRO_SEEN_KEY)},skip=false;
try{var n=navigator,c=n.connection;if((c&&(c.saveData||/^(slow-)?[23]g$/.test(c.effectiveType||"")))||(n.hardwareConcurrency&&n.hardwareConcurrency<=4)||(n.deviceMemory&&n.deviceMemory<=2)){d.dataset.lite="";skip=true}}catch(e){}
try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)skip=true}catch(e){}
try{if(sessionStorage.getItem(k))skip=true;else sessionStorage.setItem(k,"1")}catch(e){}
if(skip)d.dataset.intro="skip";
function s(){d.dataset.intro="skip"}
document.addEventListener("click",function(e){var t=e.target;if(!t||!t.closest)return;
if(t.closest("[data-intro-skip]"))s();
var l=t.closest("[data-set-lang]");if(l){try{document.cookie=${JSON.stringify(LANG_COOKIE)}+"="+l.getAttribute("data-set-lang")+";path=/;max-age=31536000;samesite=lax"}catch(e){}}
var m=document.querySelectorAll("details.lang-menu[open]");for(var i=0;i<m.length;i++){if(!m[i].contains(t))m[i].removeAttribute("open")}});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){s();var m=document.querySelectorAll("details.lang-menu[open]");for(var i=0;i<m.length;i++)m[i].removeAttribute("open")}});
})();`;
