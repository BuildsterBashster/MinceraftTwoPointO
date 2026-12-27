# measurements of a reference model in the notation of bodies.js: shape.py geofile identifier [old=new ...]
import json,sys,subprocess,re,math
name,ident=sys.argv[1:3]; names=dict(a.split('=') for a in sys.argv[3:])
d=json.loads(re.sub(r'^\s*//.*$','',subprocess.check_output(['git','-C','/home/claude/mojang/bedrock-samples','show',f'HEAD:resource_pack/models/entity/{name}.geo.json']).decode(),flags=re.M))
L=d.get('minecraft:geometry') or [dict(v,description={'identifier':k,'texture_width':v.get('texturewidth'),'texture_height':v.get('textureheight')}) for k,v in d.items() if k.startswith('geometry')]
g=[g for g in L if g['description']['identifier']==ident][0]; bones={b['name'].lower():b for b in g['bones']}
STD={'body':'body','head':'head','tail':'tail','neck':'neck','right_front_leg':'foreR','left_front_leg':'foreL','right_hind_leg':'hindR','left_hind_leg':'hindL','leg0':'hindR','leg1':'hindL','leg2':'foreR','leg3':'foreL','legbl':'hindL','legbr':'hindR','legfl':'foreL','legfr':'foreR','earl':'earL','earr':'earR','left_ear':'earL','right_ear':'earR','leftear':'earL','rightear':'earR','rightwing':'wingR','leftwing':'wingL','right_wing':'wingR','left_wing':'wingL'}
def nm(n): return names.get(n) or STD.get(n.lower()) or n
f=lambda v: ('%.4g'%(round(v,4)+0.0)).replace('-0.','-.') if abs(v)<1 and v!=0 else '%.6g'%(round(v,4)+0.0)
f2=lambda v: (lambda s: s.replace('0.','.',1) if s.startswith('0.') else s.replace('-0.','-.',1) if s.startswith('-0.') else s)('%.6g'%(round(v,3)+0.0))
out=[]; skip={'root'}
def hasbox(b): return bool(b.get('cubes')) or any((q.get('parent') or '').lower()==b['name'].lower() and hasbox(q) for q in g['bones'])
for b in g['bones']:
    n=b['name'].lower()
    if n in skip or not hasbox(b): continue
    px,py,pz=b.get('pivot',[0,0,0]); up=(b.get('parent') or '').lower(); par=bones.get(up) if up and up not in skip else None
    r=b.get('rotation') or b.get('bind_pose_rotation') or [0,0,0]; at=[-px,py,pz]
    if par: q=par.get('pivot',[0,0,0]); at=[-(px-q[0]),py-q[1],pz-q[2]]
    rot=[-math.radians(r[0]),-math.radians(r[1]),math.radians(r[2])]
    s=nm(b['name'])+('<'+nm(par['name']) if par else '')+' '+','.join(f2(v) for v in at)+((','+','.join(f2(v) for v in rot)) if any(r) else ''); extra=[]
    for i,c in enumerate(b.get('cubes',[])):
        o,sz=c['origin'],c['size']; uv=c.get('uv'); m=c.get('mirror',b.get('mirror')); infl=c.get('inflate',b.get('inflate',0))
        if isinstance(uv,dict): uv=['?','?']
        def box(p): return f"|{f2(uv[0]) if uv[0]!='?' else '?'},{f2(uv[1]) if uv[1]!='?' else '?'}:"+','.join(f2(v) for v in (p[0]-o[0]-sz[0],o[1]-p[1],o[2]-p[2]))+':'+','.join(f2(v) for v in sz)+(':'+f2(infl) if infl else '')+(':m' if m else '')
        if any(c.get('rotation',[0,0,0])):
            p=c['pivot']; a=c['rotation']; extra.append(f"{nm(b['name'])}{i+2}<{nm(b['name'])} "+','.join(f2(v) for v in (-(p[0]-px),p[1]-py,p[2]-pz))+','+','.join(f2(v) for v in (-math.radians(a[0]),-math.radians(a[1]),math.radians(a[2])))+box(p))
        else: s+=box((px,py,pz))
    out.append(s); out+=extra
i=g['description']; print(f"{i.get('texture_width')},{i.get('texture_height')};"+';'.join(out))
