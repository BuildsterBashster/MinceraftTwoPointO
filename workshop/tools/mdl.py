# a block model of the reference pack in the notation of kinds.js, for the measurements: mdl.py name [name ...]
import json,sys,os
D='/tmp/mdl/assets/minecraft/models/block/'
def load(n):
    n=n.split(':')[-1].replace('block/',''); m=json.load(open(D+n+'.json')); 
    if m.get('parent') and os.path.exists(D+m['parent'].split(':')[-1].replace('block/','')+'.json'):
        p=load(m['parent']); t={**p.get('textures',{}),**m.get('textures',{})}; return {'textures':t,'elements':m.get('elements') or p.get('elements')}
    return {'textures':m.get('textures',{}),'elements':m.get('elements'),'parent':m.get('parent')}
K={'west':'w','east':'e','down':'d','up':'u','north':'n','south':'s'}
f=lambda v:('%g'%round(v,3))
for n in sys.argv[1:]:
    m=load(n); T=m['textures']
    def tex(t):
        s=0
        while t.startswith('#') and s<9: t=T.get(t[1:],t[1:]); s+=1
        if isinstance(t,dict): t=t.get('sprite','?')
        return t.split(':')[-1].replace('block/','')
    print('##',n,{k:tex('#'+k) for k in T}, m.get('parent',''))
    for e in m.get('elements') or []:
        a,b=e['from'],e['to']; out=[]
        for k,q in e['faces'].items():
            uv=q.get('uv')
            if uv is None:
                uv={'west':[a[2],16-b[1],b[2],16-a[1]],'east':[16-b[2],16-b[1],16-a[2],16-a[1]],'north':[16-b[0],16-b[1],16-a[0],16-a[1]],'south':[a[0],16-b[1],b[0],16-a[1]],'up':[a[0],a[2],b[0],b[2]],'down':[a[0],16-b[2],b[0],16-a[2]]}[k]
            out.append(f"{K[k]}:['{tex(q['texture'])}',"+','.join(f(v) for v in uv)+(f",{q['rotation']//90}" if q.get('rotation') else '')+']')
        miss=[K[k] for k in K if k not in e['faces']]
        print(' box('+','.join(f(v) for v in a+b)+',{'+','.join(out)+(',' + ','.join(x+':0' for x in miss) if miss else '')+'})'+(' ROT '+json.dumps(e['rotation']) if e.get('rotation') else ''))
