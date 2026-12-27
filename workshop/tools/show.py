# for studying only: prints how a movement of the reference goes, one line for each part. Nothing of this goes into the game
import json,sys,subprocess
name,want=sys.argv[1],sys.argv[2:]
d=json.loads(subprocess.check_output(['git','-C','/home/claude/mojang/bedrock-samples','show',f'HEAD:resource_pack/animations/{name}.animation.json']))['animations']
def v(x):
    if isinstance(x,dict):
        m=x.get('lerp_mode',''); p=x.get('post',x.get('pre')); pre=x.get('pre'); s=v(p)
        if pre is not None and pre!=p: s=v(pre)+'>'+s
        return s+('~' if m else '')
    if isinstance(x,list): return '('+','.join(str(round(q,1)) if not isinstance(q,str) else '"'+q[:60]+'"' for q in x)+')'
    return str(x)
for k,a in d.items():
    if want and not any(w in k for w in want): continue
    print('##',k,'loop',a.get('loop'),'length',a.get('animation_length'))
    for b,c in a.get('bones',{}).items():
        for ch,val in c.items():
            if isinstance(val,dict) and all(q.replace('.','',1).isdigit() for q in val): print('  %-16s %-8s'%(b,ch),' '.join(f'{float(t):.2f}:{v(x)}' for t,x in val.items()))
            else: print('  %-16s %-8s'%(b,ch),v(val))
