// one animal from five sides, in the look of a pack (upper row) and in the game's own (lower row): look.js "horse:3 camel:0:b" out.png [pack.zip]   (:b = a young one)
const {open,settle}=require('./lib');
(async()=>{ const [,,what,out,pack,only]=process.argv, list=what.split(' ').map(s=>{ const [k,l,b,m]=s.split(':'); return {k,l:Number(l)||0,b:b==='b', s:b==='s'}; }); const {execFileSync}=require('child_process'); const shots=[];
 const [b,p]=await open({viewport:{width:1500,height:700},deviceScaleFactor:1}); await p.waitForTimeout(500); await p.evaluate(()=>{ $('gfx').value=3; newWorld('flat',5); chooseLook('vanilla'); $('sky').value='1'; start(false); }); await settle(p,90000); await p.addStyleTag({content:'#open,#bar,#tip,#rate,#touch,#aim{display:none!important}'});
 await p.evaluate(()=>{ stepPigs=()=>{}; for(const c of chunks.values()) if(c.plants) c.plants=new Uint16Array(0); plantsDirty=true; window.zView=(k,l,b,sad)=>{ world.pigs=[]; close.of=null; const a=ANIMALS[k], kk=b?(k==='camel'?.72:.85):1, tall=a.tall*kk, wide=Math.max(a.half*2*kk*1.7,tall*.95)+.35; for(let i=0;i<5;i++) addPig(8+(i-2)*wide,24,2,{kind:k,look:l,age:b?-600:0,saddle:!!sad,tame:!!sad,led:null,yaw:[Math.PI+.7,Math.PI/2,Math.PI,.6,-Math.PI/2][i],ground:true}); const far=Math.max(wide*5*(window.zFar||.3),tall*1.05)+.25; player.pos.set(8,24,2+far); player.yaw=0; player.pitch=-Math.atan2(1.62-tall*.5,far); return [wide*5/far,tall/far]; }; });
 const row=async tag=>{ for(const [i,q] of list.entries()){ const [w,h]=await p.evaluate(q=>zView(q.k,q.l,q.b,q.s),q); await p.waitForTimeout(700); const f=`/tmp/look_${tag}_${i}.png`; const H=700, y=0; await p.screenshot({path:f,clip:{x:0,y,width:1500,height:Math.min(H,700-y)}}); shots.push([i,tag,f]); } };
 await row('b'); if(pack&&pack!=='-'){ await p.setInputFiles('#packFile',pack); await p.waitForFunction(()=>art!==OWN,null,{timeout:120000}); await p.waitForFunction(()=>art.dressing===false,null,{timeout:90000}); await p.waitForTimeout(800); await row('a'); }
 shots.sort((a,b)=>a[0]-b[0]||(a[1]<b[1]?-1:1)); execFileSync('python3',['-c',`
import sys
from PIL import Image
a=[Image.open(f).convert('RGB') for f in sys.argv[2:]]; w=max(i.width for i in a); W=Image.new('RGB',(w,sum(i.height for i in a))); y=0
for i in a: W.paste(i,(0,y)); y+=i.height
W.save(sys.argv[1])`,out,...shots.map(s=>s[2])]); console.log(p.errs.filter(e=>!/ReadPixels/.test(e)).slice(0,4).join('|')||'no errors'); await b.close(); })().catch(e=>{console.log('STOP',e.message.slice(0,900));process.exit(1)});
