# joins src/ into one page, index.html
import base64, time, os
OUT=os.environ.get('PAGE','index.html')      # PAGE=dev.html builds a page beside the real one, while tests are still using that
BUILD=time.strftime('%y%m%d%H%M%S')      # the number of this version: the page on a site of its own compares it with version.txt
R='/home/claude/vr/'
SRC=os.environ.get('SRC','src')
def rd(p): return open(R+(p.replace('src/',SRC+'/',1) if p.startswith('src/') else p)).read()
font=base64.b64encode(open(R+'font/Stepcut.woff2','rb').read()).decode()
HEAD='''<script>
/* Should the game not start because of a mistake in it, this small part still works: it goes on to a newer version as soon as there is one, and says what is wrong */
(function(){ var first = '', tries = 0; addEventListener('error', function(e){ if(!first && e.message) first = e.message+' ('+(e.lineno||0)+')'; });
function look(){ if(window.cbvrUp) return; tries++; fetch('version.txt?'+Date.now(), {cache:'no-store'}).then(function(r){ return r.ok ? r.text() : ''; }).catch(function(){ return ''; }).then(function(v){ v = v.trim(); if(window.cbvrUp) return;
  if(/^\\d{12}$/.test(v) && Number(v)>BUILDNUMBER){ location.replace(location.pathname.replace(/[^/]*$/,'')+'?v='+v+location.hash); return; }
  if(!first && tries<4) return setTimeout(look, 5000); var d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99;box-sizing:border-box;padding:24px;background:#07131f;color:#fff;font:16px/1.5 system-ui,sans-serif;overflow:auto'; d.textContent = 'The game could not start. Your world is safe. It tries again by itself as soon as there is a newer version. Send Claude a picture of this: version '+BUILDNUMBER+', '+(first||'no answer'); document.body.appendChild(d); setInterval(function(){ if(!window.cbvrUp) fetch('version.txt?'+Date.now(), {cache:'no-store'}).then(function(r){ return r.text(); }).then(function(v){ if(Number(v.trim())>BUILDNUMBER) location.replace(location.pathname.replace(/[^/]*$/,'')+'?v='+v.trim()); }).catch(function(){}); }, 20000); }); }
setTimeout(look, 6000); })();
</script>
<script>
"use strict";
const $ = id => document.getElementById(id), BUILD = BUILDNUMBER;
const whiteEnds = setTimeout(() => $('fog').classList.remove('on'), 9000);        // whatever happens at the start, the white goes away

'''
ORDER=['app','','math','','kinds','engine','','textures','stuff','film','','mobart','bodies','hides','','bloom','cine','','gfx','','items','','world','tides','','vanilla','','saves','player','head','pad','aim','step','walk','draw','loop','input','bag','','track','','ar','','statues','garden','','mobs','mobdraw','beasts','cubes','','brain','zoo','air','wilds','night','gear','redstone','pistons','falls','boom','signs','grow','trees','rails','carts','boats','boxes','weather','','pack','','lineup','pace','direct','wire','mates','','skins','paint','','title','show','menu','packs','sight','turn','','boot']
ORDER=[n for n in ORDER if not n or os.path.exists(R+SRC+'/'+n+'.js')]
s=rd('src/page.html').replace('STYLE\n',rd('src/style.css').replace('FONTDATA',font),1)+HEAD+''.join(rd('src/'+n+'.js') if n else '\n' for n in ORDER)+'</script>\n</body>\n</html>\n'
s=s.replace('BUILDNUMBER',BUILD); open(R+OUT,'w').write(s)
if OUT=='index.html': open(R+'version.txt','w').write(BUILD+'\n')
print(len(s)//1024,'KB')
