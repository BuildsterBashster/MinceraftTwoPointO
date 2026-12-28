// rails of all kinds: node railpic.js out.png [pack.zip] [looks]
const {open,settle}=require('./lib'); (async()=>{ const [out,pack,looks='vanilla,artwork']=process.argv.slice(2); const [b,p]=await open({viewport:{width:1100,height:560},deviceScaleFactor:1}); await p.waitForTimeout(500); await p.evaluate(()=>{ $('gfx').value=2; newWorld('flat',5); start(false); player.pos.set(16,24,16); $('sky').value='1'; }); await settle(p,120000);
 if(pack&&pack!=='-'){ await p.setInputFiles('#packFile',pack); await p.waitForFunction(()=>!opening&&/pixels|Loaded/.test($('packMsg').textContent),null,{timeout:120000}); }
 await p.evaluate(()=>{ step=()=>{ updateHead(); }; world.pigs=[]; for(const c of chunks.values()){ c.pigs=c.fish=c.bats=true; if(c.plants) c.plants=new Uint16Array(0); } plantsDirty=true; $('fiends').checked=false; const N=number, h=-Math.PI/2;
  window.zPut=(n,x,y,z,yaw=0)=>{ player.yaw=yaw; updateHead(); bar[slot]=n?N(n):0; away=!n; target=cast(new V3(x+.5,y+2,z+.5),new V3(0,-1,0),6); place(); }; const S=N('Stone'), G=N('Block of Redstone');
  for(let i=0;i<5;i++) zPut('Rail',10+i,24,8,h); for(let i=0;i<4;i++) zPut('Rail',15,24,8+i,0); for(let i=0;i<5;i++) zPut('Rail',15-i,24,12,h); for(let i=0;i<4;i++) zPut('Rail',10,24,12-i,0);
  for(const [j,n] of ['Powered Rail','Detector Rail','Activator Rail'].entries()) for(let i=0;i<4;i++){ zPut(n,10+i,24,14+j*1.0+j,h); }
  for(const [j,n] of ['Rail','Powered Rail','Activator Rail'].entries()){ const x=19+j*2; for(let i=1;i<4;i++) for(let y=0;y<i;y++) changeBlock(x,24+y,13-i,S); for(let i=0;i<4;i++) zPut(n,x,24+i,13-i,0); zPut(n,x,24,14,0); }
  changeBlock(9,24,14,G); changeBlock(9,24,18,G); changeMany([[12,24,16,RAILID9[2][1][1]]]); changeBlock(22,24,14,G); changeBlock(24,24,14,G);
  document.querySelectorAll('#hud,#hold,#bar,#open').forEach(e=>e.style.display='none'); target=null; aim=()=>null; player.pos.set(15.5,27.2,21.5); player.yaw=-.03; player.pitch=-.52; updateHead(); });
 for(const l of looks.split(',')){ await p.evaluate(async l=>{ chooseLook(l); await new Promise(r=>setTimeout(r,2600)); },l); await p.screenshot({path:out.replace('.png','_'+l[0]+'.png')}); }
 await p.evaluate(async()=>{ player.pos.set(12.6,24.4,15.4); player.yaw=.0; player.pitch=-.6; updateHead(); await new Promise(r=>setTimeout(r,900)); }); await p.screenshot({path:out.replace('.png','_n.png')});
 console.log(p.errs.filter(e=>!/ReadPixels|GL Driver|WebSocket|ERR_/.test(e)).slice(0,3)); await b.close(); })().catch(e=>{ console.log('STOP',e.message.slice(0,600)); process.exit(1); });
