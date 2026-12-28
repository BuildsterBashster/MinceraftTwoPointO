# writes everything that was ever added: history.json (for the game) and changes.html (to read in a browser). python3 log.py [folder]
import json,sys,base64,html,datetime
R='/home/claude/vr/'; OUT=(sys.argv[1] if len(sys.argv)>1 else '/home/claude/mincerafttwopointo').rstrip('/')+'/'
seen=set(); news=[]
for n in json.load(open(R+'news.json'))+json.load(open(R+'history_start.json')):
    if n['name'] in seen: continue
    seen.add(n['name']); news.append(n)
news.sort(key=lambda n:n['v'],reverse=True); json.dump(news,open(OUT+'history.json','w'),ensure_ascii=False,indent=0)
font=base64.b64encode(open(R+'font/Stepcut.woff2','rb').read()).decode(); E=html.escape
days={}
for n in news: days.setdefault(n['v'][:6],[]).append(n)
def day(k): d=datetime.date(2000+int(k[:2]),int(k[2:4]),int(k[4:6])); return d.strftime('%A ')+str(d.day)+d.strftime(' %B')
body=''
for k,l in days.items():
    body+=f'<section><h2>{day(k)}<small>{len(l)} new</small></h2>\n'
    for n in l: body+=f'<article><time>{n["v"][6:8]}:{n["v"][8:10]}</time><div><h3>{E(n["name"])}</h3>'+''.join(f'<p>{E(x)}</p>' for x in n.get('how',[]))+'</div></article>\n'
    body+='</section>\n'
page=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Everything new in Cardboard Blocks VR</title>
<meta name="theme-color" content="#0d2235"><style>
@font-face{{font-family:Stepcut;src:url(data:font/woff2;base64,{font}) format("woff2");font-display:block}}
*{{box-sizing:border-box}} html{{-webkit-text-size-adjust:100%}}
body{{margin:0;background:#0d2235;color:#dce8f2;font:17px/1.5 system-ui,sans-serif}}
main{{max-width:760px;margin:0 auto;padding:max(24px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) 60px max(18px,env(safe-area-inset-left))}}
h1,h2,h3{{font-family:Stepcut,system-ui,sans-serif;font-weight:400;color:#fff;margin:0;line-height:1.25;text-wrap:balance}}
h1{{font-size:clamp(28px,8vw,46px)}} .lead{{margin:10px 0 18px;max-width:34em}}
.play{{display:inline-block;font:400 20px/1 Stepcut,system-ui,sans-serif;color:#fff;background:#3c8527;text-decoration:none;padding:14px 26px 16px;border:2px solid #131313;box-shadow:inset 0 -5px 0 #1d4d13,inset 2px 2px 0 #ffffff55,inset -2px 0 0 #ffffff33}}
.play:active{{box-shadow:inset 0 0 0 #1d4d13,inset 2px 2px 0 #ffffff33;transform:translateY(3px)}} .play:focus-visible{{outline:3px solid #fff;outline-offset:3px}}
h2{{font-size:23px;position:sticky;top:0;background:#0d2235;padding:26px 0 10px;border-bottom:3px solid #2b4f6d;display:flex;justify-content:space-between;align-items:baseline;gap:12px;z-index:1}}
h2 small{{font:14px/1 system-ui,sans-serif;color:#9fb9cd;white-space:nowrap}}
article{{display:grid;grid-template-columns:52px 1fr;gap:12px;padding:16px 0;border-bottom:1px solid #1f3d56}}
time{{color:#8fd16f;font-variant-numeric:tabular-nums;padding-top:1px}} h3{{font-size:19px;margin-bottom:4px}} p{{margin:0 0 6px}} p:last-child{{margin:0}}
</style></head><body><main>
<h1>Everything new in Cardboard Blocks VR</h1><p class="lead">{len(news)} things so far, the newest first. It began on Christmas Day 2026 at {[n for n in news][-1]['v'][6:8]}:{[n for n in news][-1]['v'][8:10]}.</p><a class="play" href="./">Play</a>
{body}</main></body></html>
'''
open(OUT+'changes.html','w').write(page); print(len(news),'things,',len(page)//1024,'KB')
