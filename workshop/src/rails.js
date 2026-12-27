/* ---------- rails ----------
   They join by themselves, by the rules of Java Edition: a new rail looks for neighbours that still have an end free, on its own height or one higher or lower, takes the shape that fits, and turns the
   neighbours towards it. Only plain rails make curves. Where three meet, power decides which way the curve goes. A powered rail hands its power on to the eight after it on each side.
   A shape is a number: 0 north-south, 1 east-west, 2 to 5 climbing to the east, west, north, south, 6 to 9 the curves south-east, south-west, north-west, north-east */
const RAILNO9 = new Map([[PLANT+RAIL,[0,0,0]],[PLANT+RAIL+1,[0,1,0]]]), RAILID9 = [[],[],[],[]]; SPROUTS.forEach((o,k) => { if(o.rail) RAILNO9.set(plantId(32+k),o.rail); }); for(const [id,[t,s,on]] of RAILNO9) (RAILID9[t][s] || (RAILID9[t][s] = []))[on] = id;
const ENDS9 = [[[0,0,-1],[0,0,1]],[[-1,0,0],[1,0,0]],[[-1,0,0],[1,1,0]],[[-1,1,0],[1,0,0]],[[0,1,-1],[0,0,1]],[[0,0,-1],[0,1,1]],[[1,0,0],[0,0,1]],[[-1,0,0],[0,0,1]],[[-1,0,0],[0,0,-1]],[[1,0,0],[0,0,-1]]];
for(const [id,[t]] of RAILNO9) PART9[id] = t===1 || t===3 ? 8 : t===0 ? 9 : PART9[id]; for(const l of RAILID9[2]) KIND9[l && l[1]] = 1;          // redstone reaches powered rails and switches, and a detector rail gives power (redstone.js)
for(const l of RAILID9[2]) if(l && l[1]) REST.set(l[1],l[0]);
const railAt = (x,y,z) => RAILNO9.get(whatIs(x,y,z)) || null, layAt = (x,y,z) => { const r = railAt(x,y,z); return r && {x,y,z,t:r[0],s:r[1],on:r[2],ends:ENDS9[r[1]].map(([a,b,c]) => [x+a,y+b,z+c])}; }, railBy = (x,y,z) => layAt(x,y,z) || layAt(x,y+1,z) || layAt(x,y-1,z);
const joins9 = (l, q) => l.ends.some(e => e[0]===q.x && e[2]===q.z), looseEnds = l => { l.ends = l.ends.map(e => { const n = railBy(...e); return n && joins9(n,l) ? [n.x,n.y,n.z] : null; }).filter(Boolean); }, setRail = (l, s) => { const id = RAILID9[l.t][s][l.on]; if(whatIs(l.x,l.y,l.z)!==id) changeBlock(l.x,l.y,l.z,id); l.s = s; };
const climb9 = (x, y, z, s) => { if(s===0){ if(railAt(x,y+1,z-1)) s = 4; if(railAt(x,y+1,z+1)) s = 5; } if(s===1){ if(railAt(x+1,y+1,z)) s = 2; if(railAt(x-1,y+1,z)) s = 3; } return s; };
function turnTowards(l, q){                                              // a neighbour takes the new rail as its other end
  l.ends.push([q.x,q.y,q.z]); const has = (a,c) => l.ends.some(e => e[0]===l.x+a && e[2]===l.z+c), n = has(0,-1), s = has(0,1), w = has(-1,0), e = has(1,0); let to = null; if(n || s) to = 0; if(w || e) to = 1;
  if(!l.t){ if(s && e && !n && !w) to = 6; if(s && w && !n && !e) to = 7; if(n && w && !s && !e) to = 8; if(n && e && !s && !w) to = 9; } setRail(l, climb9(l.x,l.y,l.z,to===null ? 0 : to));
}
function joinRail(x, y, z, fresh=true){
  const l = layAt(x,y,z); if(!l) return; const wants = (a,c) => { const q = railBy(x+a,y,z+c); if(!q) return false; looseEnds(q); return joins9(q,l) || q.ends.length!==2; }, n = wants(0,-1), s = wants(0,1), w = wants(-1,0), e = wants(1,0), v = n || s, h = w || e, was = l.s; let to = null;
  if(v && !h) to = 0; if(h && !v) to = 1; if(!l.t){ if(s && e && !n && !w) to = 6; if(s && w && !n && !e) to = 7; if(n && w && !s && !e) to = 8; if(n && e && !s && !w) to = 9; }
  if(to===null){ if(v && h) to = was; else if(v) to = 0; else if(h) to = 1; if(!l.t){ const list = [[s && e,6],[s && w,7],[n && e,9],[n && w,8]]; for(const [yes,k] of powered(x,y,z) ? list : list.reverse()) if(yes) to = k; } }
  to = climb9(x,y,z,to===null ? was : to); if(!fresh && to===was) return; setRail(l,to); l.ends = ENDS9[to].map(([a,b,c]) => [x+a,y+b,z+c]); for(const p of l.ends){ const q = railBy(...p); if(q){ looseEnds(q); if(joins9(q,l) || q.ends.length!==2) turnTowards(q,l); } }
}
const potential9 = (x,y,z) => E.SIDES4.filter(([a,c]) => railBy(x+a,y,z+c)).length;
/* power along a line of powered (or activator) rails: all of them that hang together are worked out at once */
function railPower(x, y, z){
  const r = railAt(x,y,z); if(!r) return; const way = s => s===0 || s===4 || s===5 ? 0 : 1, axis = way(r[1]), [a,c] = axis ? [1,0] : [0,1], line = [[x,y,z,r]];
  for(const d of [1,-1]){ let [i,j,k,q] = line[d>0 ? line.length-1 : 0]; for(let n=0;n<80;n++){ const up = ENDS9[q[1]].find(e => (axis ? e[0] : e[2])===d)[1]; i += a*d; k += c*d; j += up; let next = railAt(i,j,k); if(!next && !up){ next = railAt(i,j-1,k); if(next) j--; } if(!next || next[0]!==r[0] || way(next[1])!==axis) break; q = next; if(d>0) line.push([i,j,k,q]); else line.unshift([i,j,k,q]); } }
  const direct = line.map(p => powered(p[0],p[1],p[2])), list = []; line.forEach(([i,j,k,q],n) => { let on = 0; for(let m=Math.max(0,n-8);m<=n+8 && m<line.length;m++) if(direct[m]) on = 1; if(on!==q[2]) list.push([i,j,k,RAILID9[q[0]][q[1]][on]]); }); if(list.length) changeMany(list);
}
function railSense(x, y, z, w){                                          // called by redstone.js when something near a rail has changed
  if(w===8) return railPower(x,y,z); const on = powered(x,y,z), n = wireKey(x,y,z), was = !!wires.fed.get(n); wires.fed.set(n,on); if(on!==was && potential9(x,y,z)===3) joinRail(x,y,z,false);
}
