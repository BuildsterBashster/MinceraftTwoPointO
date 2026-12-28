// a made-up person in a made-up room, seen through the app's bridge the way Walk.java tells it
const fake=()=>{ Object.defineProperty(ScreenOrientation.prototype,'angle',{get:()=>window.ANGLE9||0,configurable:true}); const log=window.appLog=[]; window.P={flags:0,keys:0,sticks:[0,0,0,0],list:[]}; window.HEAT9=0; window.LOST9=''; window.UPSIDE9=false;
 // the person: a list of moments [ms, x, y, z, turned left, looking up]; between them it moves evenly. The room of the phone lies turned by 37 degrees to it
 window.R={path:[[0,0,1.62,0,0,0]],t0:0,on:false}; window.PSI9=37*Math.PI/180; const at=t=>{ const p=R.path; let i=0; while(i<p.length-1&&p[i+1][0]<=t) i++; const a=p[i], b=p[i+1]; if(!b) return a.slice(1); let k=(t-a[0])/(b[0]-a[0]); k=Math.max(0,k); k=k*k*(3-2*k); return a.slice(1).map((v,j)=>v+(b[j+1]-v)*k); };
 window.realNow=(late=0)=>at(performance.now()-R.t0-late);
 const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]], Y=a=>[0,Math.sin(a/2),0,Math.cos(a/2)], X=a=>[Math.sin(a/2),0,0,Math.cos(a/2)], turnV=(q,v)=>{ const c=mul(mul(q,[...v,0]),[-q[0],-q[1],-q[2],q[3]]); return c.slice(0,3); };
 const SHIFT=[3.1,-.4,7.7]; window.JUMP9=[0,0,0]; let n=1000;
 window.cbvrApp={version:()=>3,alive(){},pad:()=>[P.flags,P.keys,P.sticks.join(),''].join(';'),about:()=>'',cut:()=>'0,0,0,0',mode(){},names:()=>'',kept:()=>null,keep(){},drop(){},save:()=>true,share(){},folder(){},list:()=>null,
  walk:y=>{ R.on=y; log.push('walk '+y); },rate:h=>log.push('rate '+h),screen:()=>'60 120',heat:()=>HEAT9,
  where:()=>{ if(!R.on) return 'off'; if(LOST9) return LOST9; const now=performance.now(), born=Math.floor((now-48)/33.3)*33.3, [x,y,z,yaw,pitch]=at(born-R.t0), q=mul(mul(Y(PSI9),mul(Y(yaw),X(pitch))),UPSIDE9?[0,0,1,0]:[0,0,0,1]), e=turnV(Y(PSI9),[x,y,z]), o=turnV(q,[-.043,.021,-.065]); return 'at '+Math.round(born+5000)+' '+Math.round(now-born)+' '+[0,1,2].map(i=>(e[i]+o[i]+SHIFT[i]+JUMP9[i]+(Math.random()-.5)*.002).toFixed(5)).join(' ')+' '+q.map(v=>v.toFixed(6)).join(' '); } }; };
module.exports={fake};
