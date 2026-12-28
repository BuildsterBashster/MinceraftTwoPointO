/* ---------- start-up: carry on the last world, or bring over the older flat one ---------- */
(function boot(){
  let ok = false; iconsReady = true; try{ markBar(); }catch(e){ console.error(e); }
  try{ ok = initGL(); }catch(e){ console.error(e); }
  if(!ok){ document.body.classList.add('noGL'); showPage('home'); $('status').textContent = 'This browser cannot draw the game. It needs WebGL 2: update the browser, or try Chrome or Safari.'; $('vr').disabled = $('flat').disabled = true; fogDown(); return; }
  resize(); requestAnimationFrame(frame);
  recallPack().catch(e => { console.error(e); packSay('This pack does not work with this version ('+String(e?.message||e).slice(0,90)+').'); }).then(() => readPacks()).catch(e => console.warn('shelf', e));
  try{ const kept = (id, list) => Math.max(0, list.indexOf(Number(localStorage.getItem(KEPT_AS[id])||0))); $('dist').value = kept('dist',FAR_STEPS); $('sim').value = kept('sim',SIM_STEPS); $('cap').value = kept('cap',[0,1,2]); $('autoJump').checked = localStorage.getItem('cbvr-autojump')!=='0'; $('fiends').checked = localStorage.getItem('cbvr-fiends')!=='0'; $('cool').checked = localStorage.getItem('cbvr-cool')!=='0'; $('boomOn').checked = localStorage.getItem('cbvr-boom')!=='0'; $('ownFeet').checked = localStorage.getItem('cbvr-feet')!=='0'; $('feetRow').hidden = !canStroll(); $('gfx').value = Math.max(0, GFX.indexOf(localStorage.getItem('cbvr-gfx') || '')); const t = localStorage.getItem('cbvr-sky'); if(/^[0123]$/.test(t)) $('sky').value = t; const a = localStorage.getItem('cbvr-weather'); if(/^[0123]$/.test(a)) $('weather').value = a; }catch(e){}
  let look = ''; try{ look = localStorage.getItem('cbvr-look'); }catch(e){} chooseLook(look, true); showSlider('dist'); showSlider('sim'); showSlider('cap'); showSlider('gfx'); showSlider('sky'); showSlider('weather');
  const mine = () => { try{ const d = newest(JSON.parse(localStorage.getItem('cbvr2'))); if(d && restore(d)) return true; }catch(e){} try{ const b = JSON.parse(localStorage.getItem('cbvr')); if(b && restore({game:'cardboard-blocks', blocks:b})) return true; }catch(e){} return false; };
  if(!mine()) newWorld('isles'); saveNow(); openWardrobe(); dressMenu(); const said = $('arMsg').textContent; window.cbvrUp = true; try{ shell?.alive?.(); }catch(e){} try{ enterTitle('home'); showPage(said ? 'statues' : !shell && handheld && !onWhole() ? 'tap' : 'home'); }catch(e){ console.error(e); leaveTitle(); showPage('pause'); } if(said) $('arMsg').textContent = said; curtain();
})();
startTogether();
try{
  const hot = window.claude?.hot, again = d => {
    if(typeof d?.seed==='string') $('seed').value = d.seed;
    if(d?.hand){ setBar(d.hand); markBar(); }
  };
  hot?.snapshot?.(() => { saveNow(); return {seed:$('seed').value, hand:{bar,slot}}; });
  hot?.ready ? hot.ready(again) : again(hot?.data);
}catch(e){}
// a newer app than the one that shows this page? Its number is what version() says in MainActivity.java. The link leads past this site, so that the old app hands it to the browser, which fetches the file
const APP_NOW = 3; if(shell){ $('pApp').hidden = !(shell.version()<APP_NOW && /\.github\.io$/.test(location.hostname)); $('pApp').onclick = () => { location.href = 'https://github.com/BuildsterBashster/MinceraftTwoPointO/raw/main/Cardboard-Blocks-VR.apk'; }; }
