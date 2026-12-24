/**
 * Jour ou nuit. Sans choix de la personne : nuit si son appareil est en sombre, ou de 19 h à 7 h.
 * Le script tourne avant le premier affichage (layout.tsx), pour qu'on ne voie jamais un éclair blanc.
 * espTheme() applique, espTheme(true) bascule. Revenir au réglage automatique efface le choix.
 */
export const THEME_SCRIPT = `(function(){var d=document.documentElement,K="esp-market:theme",m=matchMedia("(prefers-color-scheme: dark)");
function auto(){var h=new Date().getHours();return m.matches||h>=19||h<7?"dark":"light"}
function get(){try{return localStorage.getItem(K)}catch(e){return null}}
function put(v){try{v?localStorage.setItem(K,v):localStorage.removeItem(K)}catch(e){}}
var now;window.espTheme=function(flip){var a=auto();if(flip){now=now==="dark"?"light":"dark";put(now===a?null:now)}else now=get()||a;
d.dataset.theme=now;var t=document.querySelector('meta[name="theme-color"]');if(t)t.content=now==="dark"?"#0c1222":"#ffffff"};
espTheme();m.addEventListener("change",function(){espTheme()});setInterval(function(){espTheme()},60000);
document.addEventListener("visibilitychange",function(){document.hidden||espTheme()})})()`;

declare global {
  interface Window {
    espTheme?: (flip?: boolean) => void;
  }
}
