// swimming: rise, float, dive, and climb out at an edge; and the auto-jump switch
const {open,settle}=require('./lib'); let bad=0; const ok=(n,c,x='')=>{ if(!c) bad++; console.log((c?'ok   ':'FAIL ')+n,x); };
(async()=>{ const [b,p]=await open({viewport:{width:700,height:340},hasTouch:true,isMobile:true}); await p.evaluate(()=>{ $('gfx').value='1'; newWorld('flat',5); }); await p.waitForTimeout(500); await settle(p);
 // a basin of 7 x 7, four deep; one side is level with the water, one a block higher, one two higher
 await p.evaluate(()=>{ for(let x=0;x<7;x++) for(let z=0;z<7;z++) for(let y=20;y<24;y++) changeBlock(x,y,z,WATER); for(let z=-1;z<8;z++){ for(let x=7;x<10;x++) changeBlock(x,24,z,3); for(const y of [24,25]) changeBlock(-1,y,z,3); } });
 await p.tap('#flat'); await p.waitForTimeout(1500);
 const run=(o)=>p.evaluate(async o=>{ playing=true; player.pos.set(...o.at); player.vy=o.vy||0; player.yaw=o.yaw||0; player.pitch=o.pitch||0; $('autoJump').checked=o.auto!==false; touch.x=0; touch.y=o.go?-1:0; touch.jump=!!o.jump; const ys=[], t0=performance.now(); let top=-9, dry=0; while(performance.now()-t0<o.ms){ await new Promise(r=>setTimeout(r,30)); ys.push(player.pos.y); top=Math.max(top,player.pos.y); if(o.until&&!player.wet&&player.pos.y>=o.until&&(o.jump||player.ground)&&(!o.past||player.pos.x>o.past)){ dry=performance.now()-t0; break; } } touch.x=touch.y=0; touch.jump=false; return {y:+player.pos.y.toFixed(2),x:+player.pos.x.toFixed(2),z:+player.pos.z.toFixed(2),top:+top.toFixed(2),dry:dry|0}; },o);
 let r=await run({at:[3.5,20.2,3.5],jump:true,ms:3000}); ok('holding jump brings you up, and you stay at the surface',r.y>23.2&&r.top<24.3,JSON.stringify(r));
 r=await run({at:[3.5,23.4,3.5],ms:2000}); ok('letting go you sink slowly',r.y<22.9&&r.y>21.6,JSON.stringify(r));
 r=await run({at:[3.5,23.4,3.5],go:1,pitch:-.9,ms:1100}); ok('looking down you dive',r.y<22.2,JSON.stringify(r));
 r=await run({at:[3.5,20.3,4.5],go:1,pitch:.9,ms:1200}); ok('looking up you rise',r.y>22,JSON.stringify(r));
 r=await run({at:[3.5,23.3,1.5],go:1,ms:5000,until:24}); ok('out at an edge level with the water',r.dry>0&&r.z<.35,JSON.stringify(r));
 r=await run({at:[5.5,23.3,3.5],go:1,yaw:-Math.PI/2,ms:5000,until:25}); ok('out at an edge a block higher',r.dry>0&&r.x>6.6,JSON.stringify(r));
 r=await run({at:[1.5,23.3,3.5],go:1,yaw:Math.PI/2,ms:3500,until:26}); ok('not up a wall of two',!r.dry&&r.y<24.5,JSON.stringify(r));
 r=await run({at:[5.5,20.2,3.5],go:1,jump:true,yaw:-Math.PI/2,ms:7000,until:25,past:7}); ok('from the bottom: up and out',r.dry>0,JSON.stringify(r));
 r=await run({at:[5.5,23.3,3.5],go:1,auto:false,yaw:-Math.PI/2,ms:2500,until:25}); ok('auto-jump off: the higher edge needs jump',!r.dry,JSON.stringify(r)); r=await run({at:[5.5,23.3,3.5],go:1,jump:true,auto:false,yaw:-Math.PI/2,ms:5000,until:25,past:7}); ok('and with jump you get out',r.dry>0,JSON.stringify(r));
 // auto-jump on land
 r=await run({at:[4.5,24.1,-6.5],go:1,yaw:Math.PI,ms:200}); await p.evaluate(()=>{ for(let x=12;x<17;x++) changeBlock(x,24,3,3); }); r=await run({at:[14.5,24.05,6.5],go:1,ms:4000,until:25}); ok('auto-jump takes you up a block',r.dry>0,JSON.stringify(r)); r=await run({at:[14.5,24.05,6.5],go:1,auto:false,ms:2500,until:25}); ok('switched off it does not',!r.dry&&r.z>4,JSON.stringify(r)); r=await run({at:[14.5,24.05,4.6],go:1,auto:false,jump:true,ms:2500,until:25}); ok('but jump does',r.dry>0,JSON.stringify(r));
 // lava
 await p.evaluate(()=>{ for(const id of [0,LAVA]) for(let x=0;x<7;x++) for(let z=0;z<7;z++) for(let y=20;y<24;y++) changeBlock(x,y,z,id); }); r=await run({at:[3.5,21.2,3.5],jump:true,ms:4000}); ok('in lava you rise slowly',r.y>22.5,JSON.stringify(r));
 const e=p.errs.filter(e=>!/ReadPixels|GL Driver|WebSocket|ERR_/.test(e)); ok('no errors',!e.length,e.slice(0,3).join('|')); console.log(bad?bad+' BAD':'ALL GOOD'); await b.close(); })().catch(e=>{console.log('STOP',e.message.slice(0,900));process.exit(1)});
