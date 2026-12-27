/* ---------- the shelf of texture packs ----------
   Every pack that was added stays on this phone, and a tap changes to it. A whole folder can be added as well: the game then shows what lies in it, zips and unpacked packs alike. What is
   picked there is copied to the shelf, so it still works when the folder is gone or shut. In the store: 'list' what is on the shelf, 'zip:' + id the packs themselves, 'dirs' the folders. */
const packs = {list:[], dirs:[], now:'', busy:false, read:false}, packKey = k => packStore('readonly', s => s.get(k)), keepKey = (k, v) => packStore('readwrite', s => v===null ? s.delete(k) : s.put(v,k));
const plainText = d => (typeof d==='string' ? d : Array.isArray(d) ? d.map(plainText).join('') : d && typeof d==='object' ? (d.text||d.fallback||'')+(d.extra ? plainText(d.extra) : '') : '').replace(/§./g,'').replace(/\s+/g,' ').trim();
// its name, its few words and its little picture, without unpacking the rest
async function packAbout(file){
  const zip = await openZip(file), top = re => zip.names.filter(n => re.test(n)).sort((a,b) => a.length-b.length)[0], meta = top(/(^|\/)pack\.mcmeta$/), pic = top(/(^|\/)pack\.png$/); if(!zip.names.some(n => /textures\/(blocks?|entity)\/.+\.png$|(^|\/)(terrain|mob\/[^/]+)\.png$/.test(n))) throw new Error('There are no pictures of blocks or animals in it. Packs for Minecraft Java Edition fit.');
  let text = ''; if(meta) try{ text = plainText(JSON.parse(new TextDecoder().decode(await zip.read(meta)).replace(/^\uFEFF/,'')).pack.description).slice(0,90); }catch(e){}
  let icon = null; if(pic) try{ const png = await zip.read(pic), im = await createImageBitmap(new Blob([png],{type:'image/png'})), c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.imageSmoothingEnabled = im.width>64; g.drawImage(im,0,0,64,64); im.close?.(); icon = c.toDataURL('image/png'); }catch(e){}
  return {name:shortName(file.name), text, icon};
}
const shortName = n => (n||'Pack').replace(/\.(zip|jar)$/i,'').replace(/§./g,'').replace(/^[!\s]+/,'').replaceAll('_',' ').slice(0,60) || 'Pack';
// onto the shelf; the same one twice is only kept once
async function shelve(file){
  const old = packs.list.find(p => p.file===file.name && p.size===file.size); if(old) return old; const a = await packAbout(file), it = {id:Date.now().toString(36)+(Math.random()*1296|0).toString(36), file:file.name, size:file.size, ...a};
  await keepKey('zip:'+it.id, new Blob([await file.arrayBuffer()])); packs.list.unshift(it); await keepKey('list', packs.list); return it;             // byte by byte: a phone may lose the way back to a file that was picked
}
const pause0 = () => new Promise(r => setTimeout(r,30));
async function alone(what){ if(packs.busy) return; packs.busy = true; drawPacks(); try{ await what(); }catch(e){ if(e.name!=='AbortError') packSay(/quota|storage/i.test(e.name+e.message) ? 'There is no room left on this phone for that pack. Remove another one first.' : e.message || 'That did not work.'); } packs.busy = false; drawPacks(); }
const usePackOf = it => alone(async () => { packSay('Opening '+it.name+'…'); await pause0(); const zip = await packKey('zip:'+it.id); if(!zip) throw new Error('This pack is not on the phone any more. Add it once more.'); await loadPack(new File([zip],it.file), it.id); });
const addPacks = files => alone(async () => {
  let last = null, bad = ''; for(const [i,f] of files.entries()){ packSay(files.length>1 ? 'Adding '+(i+1)+' of '+files.length+'…' : 'Opening the pack…'); await pause0(); try{ last = await shelve(f); }catch(e){ if(/quota|storage/i.test(e.name+e.message)){ if(files.length===1){ await loadPack(f); return; } bad = 'There was no room left for all of them.'; break; } bad = files.length>1 ? shortName(f.name)+': '+e.message : e.message; } }
  if(files.length===1 && last){ const zip = await packKey('zip:'+last.id); await loadPack(new File([zip||files[0]],last.file), last.id); } else packSay(bad || files.length+' packs added. Tap one to use it.');
});
const dropFromShelf = it => alone(async () => { packs.list = packs.list.filter(p => p!==it); await keepKey('list', packs.list); await keepKey('zip:'+it.id, null); if(packs.now===it.id) dropPack(); });

/* folders. The browser asks whether the game may look into it, and may ask again next time */
const appDirs = !!(shell && shell.folder), folderOK = appDirs || typeof showDirectoryPicker==='function' && !shell;
/* Inside the app Android itself shows its folders. This makes them look like those of a browser: list() names what lies in one, and the files come as if from the site */
const fileOf = (at, name, size) => ({kind:'file', name, app:at, getFile:async () => { const r = await fetch('__file?u='+encodeURIComponent(at)); if(!r.ok) throw new Error('The app cannot read '+name+' any more.'); return new File([await r.blob()], name); }, size});
const dirOf = (at, name) => { let all = null; const list = () => all || (all = JSON.parse(shell.list(at)||'null')); return {kind:'directory', name, app:at, queryPermission:async () => { all = null; return list() ? 'granted' : 'denied'; }, requestPermission:async () => 'denied', isSameEntry:async o => o.app===at,
  entries:async function*(){ for(const [n,dir,u,size] of list()||[]) yield [n, dir ? dirOf(u,n) : fileOf(u,n,size)]; }, getDirectoryHandle:async n => { const f = (list()||[]).find(q => q[0]===n && q[1]); if(!f) throw new Error(n); return dirOf(f[2],n); }, getFileHandle:async n => { const f = (list()||[]).find(q => q[0]===n && !q[1]); if(!f) throw new Error(n); return fileOf(f[2],n,f[3]); }}; };
const pickDir = () => appDirs ? new Promise((yes, no) => { window.cbvrFolder = (at, name) => { window.cbvrFolder = null; at ? yes(dirOf(at,name)) : no(Object.assign(new Error('nothing chosen'),{name:'AbortError'})); }; shell.folder(); }) : showDirectoryPicker({id:'packs', mode:'read'});
const keepDirs = () => keepKey('dirs', packs.dirs.map(({id,name,handle}) => ({id, name, handle:handle.app ? {app:handle.app} : handle})));
const addFolder = () => alone(async () => { const h = await pickDir(); let d = null; for(const q of packs.dirs) if(await q.handle.isSameEntry?.(h).catch(() => false)) d = q; if(!d) packs.dirs.push(d = {id:Date.now().toString(36), name:h.name, handle:h}); await keepDirs(); await lookInto(d); });
async function lookInto(d, ask){
  const opt = {mode:'read'}; let may = await d.handle.queryPermission?.(opt) ?? 'granted'; if(may!=='granted' && ask) may = await d.handle.requestPermission(opt); if(may!=='granted'){ d.found = null; return; }
  const found = []; packSay('Looking into '+d.name+'…'); for await (const [name,h] of d.handle.entries()){ if(name.startsWith('.')) continue; if(h.kind==='file' ? /\.(zip|jar)$/i.test(name) : await looksUnpacked(h)) found.push({name, h, title:shortName(name)}); if(found.length>199) break; }
  found.sort((a,b) => a.title.localeCompare(b.title)); d.found = found; packSay(found.length ? '' : 'No packs in '+d.name+'. Put the .zip files in there and look again.'); drawPacks();
  for(const f of found) if(f.h.kind==='file' && !f.icon) try{ const file = await f.h.getFile(); f.size = file.size; Object.assign(f, await packAbout(file)); f.title = f.name2 = shortName(f.h.name); }catch(e){ f.bad = true; } drawPacks();
}
const looksUnpacked = async h => { for(const n of ['pack.mcmeta','assets']) try{ n==='assets' ? await h.getDirectoryHandle(n) : await h.getFileHandle(n); return true; }catch(e){} return false; };
const useFound = f => alone(async () => { packSay('Opening '+f.title+'…'); await pause0(); const file = f.h.kind==='file' ? await f.h.getFile() : await zipUp(f.h), it = await shelve(file); await loadPack(file, it.id); });
// an unpacked pack is put into one file, without squeezing it: only the pictures the game can use
async function zipUp(dir){
  const all = [], walk = async (d, path, deep) => { for await (const [name,h] of d.entries()){ const p = path+name; if(h.kind==='file'){ if(/^pack\.(mcmeta|png)$|textures\/(blocks?|items?|entity|colormap|misc)\/.*\.png(\.mcmeta)?$/i.test(p)) all.push([p,h]); } else if(deep<9 && (!/^assets\//.test(path) || /^assets\/minecraft\/(textures\/(blocks?|items?|entity|colormap|misc)\/.*|textures\/)?$/i.test(path+name+'/') || path==='assets/' && name==='minecraft')) await walk(h, p+'/', deep+1); } };
  await walk(dir,'',0); const parts = [], list = [], enc = new TextEncoder(); let at = 0, n = 0;
  for(const [p,h] of all){ const data = new Uint8Array(await (await h.getFile()).arrayBuffer()), name = enc.encode(p), head = new DataView(new ArrayBuffer(30)), row = new DataView(new ArrayBuffer(46)); head.setUint32(0,0x04034b50,true); head.setUint16(4,20,true); head.setUint32(18,data.length,true); head.setUint32(22,data.length,true); head.setUint16(26,name.length,true); parts.push(head.buffer,name,data);
    row.setUint32(0,0x02014b50,true); row.setUint16(4,20,true); row.setUint16(6,20,true); row.setUint32(20,data.length,true); row.setUint32(24,data.length,true); row.setUint16(28,name.length,true); row.setUint32(42,at,true); list.push(row.buffer,name); at += 30+name.length+data.length; if(++n%60===0) packSay('Reading the folder: '+Math.round(n/all.length*100)+'%'); }
  const size = list.reduce((a,b) => a+b.byteLength,0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0,0x06054b50,true); end.setUint16(8,all.length&65535,true); end.setUint16(10,all.length&65535,true); end.setUint32(12,size,true); end.setUint32(16,at,true); return new File([...parts,...list,end.buffer], dir.name+'.zip');
}

/* the page */
function packRow(title, text, icon, on, use, gone){
  const row = document.createElement('div'), b = document.createElement('button'), t = document.createElement('span'), im = icon ? new Image() : document.createElement('canvas'); row.className = 'packrow'; b.className = on ? 'alt on' : 'alt'; if(icon) im.src = icon; else { im.width = im.height = 24; drawPic(im,'1'); } im.alt = '';
  t.append(Object.assign(document.createElement('b'),{textContent:title})); if(text) t.append(Object.assign(document.createElement('i'),{textContent:text})); b.append(im,t); b.disabled = packs.busy; b.onclick = use; row.append(b); if(gone){ const x = document.createElement('button'); x.className = 'alt x'; x.textContent = '×'; x.setAttribute('aria-label','Remove '+title); x.disabled = packs.busy; x.onclick = () => { if(x.dataset.armed) gone(); else { x.dataset.armed = 1; x.textContent = 'Remove?'; setTimeout(() => { delete x.dataset.armed; x.textContent = '×'; }, 3000); } }; row.append(x); } return row;
}
function drawPacks(){
  const box = $('packs'); if(!box || menu.page!=='pack') return; box.textContent = ''; const head = t => box.append(Object.assign(document.createElement('h3'),{textContent:t}));
  box.append(packRow('The game’s own look', '', null, art===OWN, () => { if(art!==OWN) dropPack(); }));
  for(const p of packs.list) box.append(packRow(p.name, p.text, p.icon, packs.now===p.id && art!==OWN, () => usePackOf(p), () => dropFromShelf(p)));
  for(const d of packs.dirs){ head('Folder: '+d.name); if(!d.found) box.append(packRow('Look into this folder', 'The browser may ask if the game is allowed to', null, false, () => alone(() => lookInto(d,true)), () => alone(async () => { packs.dirs = packs.dirs.filter(q => q!==d); await keepDirs(); })));
    else { for(const f of d.found){ const have = packs.list.find(p => p.file===f.h.name && (!f.size || p.size===f.size)); box.append(packRow(f.title, f.bad ? 'This one does not fit' : have ? 'Already on your shelf' : f.text||(f.h.kind==='file' ? '' : 'Unpacked folder'), f.icon, false, () => have ? usePackOf(have) : useFound(f))); }
      box.append(packRow('Look again', '', null, false, () => alone(() => lookInto(d,true)), () => alone(async () => { packs.dirs = packs.dirs.filter(q => q!==d); await keepDirs(); }))); } }
  $('packDir').hidden = !folderOK;
}
// what is on the shelf from last time. The pack from before there was a shelf comes onto it as well
async function readPacks(now){
  packs.list = (await packKey('list').catch(() => null))||[]; packs.dirs = ((await packKey('dirs').catch(() => null))||[]).map(d => d.handle && d.handle.app ? {...d, handle:dirOf(d.handle.app,d.name)} : d); packs.read = true;
  now = now || await packKey('now').catch(() => null); if(now && now.id) packs.now = now.id; else if(now && now.zip) try{ const it = await shelve(new File([now.zip],(now.name||'Pack')+'.zip')); packs.now = it.id; await keepKey('now', {...now, zip:null, id:it.id}); }catch(e){ console.warn('shelf', e); }
  drawPacks();
}
ENTER.pack = drawPacks;
$('packLoad').onclick = () => $('packFile').click(); $('packDir').onclick = addFolder;
$('packFile').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if(f.length) addPacks(f); };
