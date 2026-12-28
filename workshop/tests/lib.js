const {chromium}=require('playwright');
exports.open=async(opt={},file=process.env.PAGE||'index.html')=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:900,height:420},...opt}); const p=await ctx.newPage(); await p.addInitScript(()=>{ try{ if(localStorage['cbvr-weather']===undefined) localStorage['cbvr-weather']='1'; }catch(e){} });        // dry, or the weather of the clock gets into the pictures
  p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); p.on('console',m=>['error','warning'].includes(m.type())&&p.errs.push(m.text().slice(0,400)));
  await p.route('**/three.min.js',r=>r.fulfill({path:'node_modules/three/build/three.min.js',contentType:'application/javascript'}));
  const home=opt.https?'https://game.test/':'http://game.test/'; await p.route(home,r=>r.fulfill({path:file,contentType:'text/html'}));
  await p.route('**/version.txt*',r=>r.fulfill({body:'0',contentType:'text/plain'}));
  if(opt.before) await p.addInitScript(opt.before);
  await p.goto(home); await exports.easy(p); p.keepTitle=!!opt.title; if(!opt.title) await exports.indoors(p); else if(!opt.tap) await p.evaluate(()=>{ if(typeof menu==='object'&&menu.page==='tap') showPage('home',true); }).catch(()=>{}); return [b,p,ctx];
};
// a tap on something in the menu opens its page first
exports.easy=async p=>{ if(p.easy) return; p.easy=true; const again=p.reload.bind(p); p.reload=async(...o)=>{ const r=await again(...o); if(!p.keepTitle) await exports.indoors(p); return r; }; for(const k of ['tap','click','isVisible']){ const old=p[k].bind(p); p[k]=async(sel,o)=>{ if(typeof sel==='string') await p.evaluate(sel=>{ let e=null; try{ e=document.querySelector(sel); }catch(x){} const q=e&&e.closest('.page'); if(q&&!q.classList.contains('on')&&typeof showPage==='function'&&!playing&&!ar.on) showPage(q.id.slice(2)); },sel).catch(()=>{}); const r=await old(sel,o); if(sel==='#open'&&!p.keepTitle) await exports.indoors(p); return r; }; } };
// away from the islands, into the own world, as it was at the start before there were islands
exports.indoors=async p=>{ await p.evaluate(()=>{ if(typeof stance==='object') stance.free=true; window.toMenu=()=>{ openMenu(true); if(typeof inGarden==='function'&&inGarden()) leaveGarden(); if(title.on){ leaveTitle(); showPage('pause',true); } }; if(typeof leaveTitle==='function'){ leaveTitle(); if(menu.page==='home'||menu.page==='tap') showPage('pause',true); } }).catch(()=>{}); };
// wait until every chunk in range is loaded
exports.settle=async(p,ms=60000)=>{ await p.waitForFunction(()=>chunks.size>4&&!queue.length&&!done.length&&(typeof farQueue==='undefined'||!farQueue.length)&&workers.every(w=>!w.load)&&[...chunks.values()].every(c=>c.data),null,{timeout:ms,polling:200}); await p.waitForTimeout(400); };
