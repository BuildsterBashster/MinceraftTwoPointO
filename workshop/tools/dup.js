// top-level names that are there twice, functions included
const {parse}=require('acorn'), fs=require('fs'), src=fs.readFileSync('/home/claude/vr/build.py','utf8'), order=[...src.match(/ORDER=\[(.*?)\]\n/s)[1].matchAll(/'(\w*)'/g)].map(m=>m[1]).filter(Boolean), seen=new Map(); let bad=0;
for(const f of order){ if(!fs.existsSync('/home/claude/vr/'+(process.env.SRC||'src')+'/'+f+'.js')) continue; let ast; try{ ast=parse(fs.readFileSync('/home/claude/vr/'+(process.env.SRC||'src')+'/'+f+'.js','utf8'),{ecmaVersion:2024,sourceType:'script',allowAwaitOutsideFunction:true}); }catch(e){ console.log('syntax',f,e.message); bad++; continue; }
 const add=n=>{ if(seen.has(n)){ console.log('twice:',n,'in',seen.get(n),'and',f); bad++; } seen.set(n,f); }, pat=p=>{ if(!p) return; if(p.type==='Identifier') add(p.name); else if(p.type==='ObjectPattern') p.properties.forEach(q=>pat(q.value||q.argument)); else if(p.type==='ArrayPattern') p.elements.forEach(pat); else if(p.type==='AssignmentPattern') pat(p.left); };
 for(const n of ast.body){ if(n.type==='VariableDeclaration') n.declarations.forEach(d=>pat(d.id)); else if(n.type==='FunctionDeclaration'||n.type==='ClassDeclaration') add(n.id.name); } }
console.log(bad?bad+' problems':'names ok, '+seen.size);
if(bad) process.exit(1);
