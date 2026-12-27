# for studying only: prints the measurements of a reference model, one line for each part
import json,sys,subprocess,re
name=sys.argv[1]; want=sys.argv[2:]
d=json.loads(re.sub(r'^\s*//.*$','',subprocess.check_output(['git','-C','/home/claude/mojang/bedrock-samples','show',f'HEAD:resource_pack/models/entity/{name}.geo.json']).decode(),flags=re.M))
L=d.get('minecraft:geometry') or [dict(v,description={'identifier':k,'texture_width':v.get('texturewidth'),'texture_height':v.get('textureheight')}) for k,v in d.items() if k.startswith('geometry')]
for g in L:
    i=g['description']; 
    if want and not any(w==i['identifier'] or w in i['identifier'] for w in want): continue
    print('##',i['identifier'],i.get('texture_width'),i.get('texture_height'))
    for b in g.get('bones',[]):
        print('  ',b['name'],'<',b.get('parent','-'),'pivot',b.get('pivot'),'rot',b.get('rotation',b.get('bind_pose_rotation','')),'mirror' if b.get('mirror') else '', 'neverRender' if b.get('neverRender') else '')
        for c in b.get('cubes',[]): print('       from',c['origin'],'size',c['size'],'uv',c.get('uv'),('inflate %s'%c['inflate']) if 'inflate' in c else '',('rot %s about %s'%(c.get('rotation'),c.get('pivot'))) if 'rotation' in c else '','mirror' if c.get('mirror') else '')
