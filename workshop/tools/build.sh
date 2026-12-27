cd /home/claude/vr && node /tmp/ac/dup.js && python3 build.py && python3 -c "
h=open('/home/claude/vr/${PAGE:-index.html}').read(); i=h.rfind('<script>'); open('/tmp/x.js','w').write(h[i+8:h.rfind('</script>')])" && node --check /tmp/x.js && echo syntax ok
