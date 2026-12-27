/* ---------- small vector and rotation maths ---------- */
class V3{
  constructor(x=0,y=0,z=0){ this.x=x; this.y=y; this.z=z; }
  set(x,y,z){ this.x=x; this.y=y; this.z=z; return this; }
  copy(v){ return this.set(v.x,v.y,v.z); }
  clone(){ return new V3(this.x,this.y,this.z); }
  addScaledVector(v,s){ return this.set(this.x+v.x*s, this.y+v.y*s, this.z+v.z*s); }
  add(v){ return this.addScaledVector(v,1); }
  sub(v){ return this.addScaledVector(v,-1); }
  multiplyScalar(s){ return this.set(this.x*s, this.y*s, this.z*s); }
  divideScalar(s){ return this.multiplyScalar(1/s); }
  dot(v){ return this.x*v.x + this.y*v.y + this.z*v.z; }
  cross(v){ return this.set(this.y*v.z-this.z*v.y, this.z*v.x-this.x*v.z, this.x*v.y-this.y*v.x); }
  length(){ return Math.hypot(this.x,this.y,this.z); }
  normalize(){ return this.divideScalar(this.length()||1); }
  distanceTo(v){ return Math.hypot(this.x-v.x, this.y-v.y, this.z-v.z); }
  lerp(v,t){ return this.set(this.x+(v.x-this.x)*t, this.y+(v.y-this.y)*t, this.z+(v.z-this.z)*t); }
  applyQuaternion(q){
    const {x,y,z} = this, tx = 2*(q.y*z-q.z*y), ty = 2*(q.z*x-q.x*z), tz = 2*(q.x*y-q.y*x);
    return this.set(x+q.w*tx+q.y*tz-q.z*ty, y+q.w*ty+q.z*tx-q.x*tz, z+q.w*tz+q.x*ty-q.y*tx);
  }
  applyAxisAngle(axis,a){ return this.applyQuaternion(new Q().setFromAxisAngle(axis,a)); }
  toArray(){ return [this.x,this.y,this.z]; }
  fromArray(a){ return this.set(a[0],a[1],a[2]); }
}
class Q{
  constructor(x=0,y=0,z=0,w=1){ this.set(x,y,z,w); }
  set(x,y,z,w){ this.x=x; this.y=y; this.z=z; this.w=w; return this; }
  copy(q){ return this.set(q.x,q.y,q.z,q.w); }
  clone(){ return new Q(this.x,this.y,this.z,this.w); }
  invert(){ return this.set(-this.x,-this.y,-this.z,this.w); }
  normalize(){ const l = Math.hypot(this.x,this.y,this.z,this.w)||1; return this.set(this.x/l,this.y/l,this.z/l,this.w/l); }
  setFromAxisAngle(a,r){ const s = Math.sin(r/2); return this.set(a.x*s, a.y*s, a.z*s, Math.cos(r/2)); }
  setYXZ(x,y,z){                                   // turn, then tilt, then roll
    const a=Math.cos(x/2), b=Math.cos(y/2), c=Math.cos(z/2), d=Math.sin(x/2), e=Math.sin(y/2), f=Math.sin(z/2);
    return this.set(d*b*c+a*e*f, a*e*c-d*b*f, a*b*f-d*e*c, a*b*c+d*e*f);
  }
  multiply(b){
    const {x,y,z,w} = this;
    return this.set(x*b.w+w*b.x+y*b.z-z*b.y, y*b.w+w*b.y+z*b.x-x*b.z, z*b.w+w*b.z+x*b.y-y*b.x, w*b.w-x*b.x-y*b.y-z*b.z);
  }
  setFromUnitVectors(a,b){
    const w = a.dot(b)+1;
    if(w < 1e-6) return (Math.abs(a.x)>Math.abs(a.z) ? this.set(-a.y,a.x,0,0) : this.set(0,-a.z,a.y,0)).normalize();
    const c = a.clone().cross(b);
    return this.set(c.x,c.y,c.z,w).normalize();
  }
  slerp(b,t){
    let c = this.x*b.x+this.y*b.y+this.z*b.z+this.w*b.w, s = 1;
    if(c<0){ c = -c; s = -1; }
    let p = 1-t, q = t;
    if(c<.9995){ const a = Math.acos(c), i = 1/Math.sin(a); p = Math.sin((1-t)*a)*i; q = Math.sin(t*a)*i; }
    q *= s;
    return this.set(this.x*p+b.x*q, this.y*p+b.y*q, this.z*p+b.z*q, this.w*p+b.w*q).normalize();
  }
}
const UP = new V3(0,1,0), RAD = Math.PI/180;
