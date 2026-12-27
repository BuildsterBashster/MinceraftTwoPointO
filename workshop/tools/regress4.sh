cd /home/claude/vr; P=$1
for t in ar8 lens1 tab2 stat2 menu1 ar3 xr1; do echo "=== $t"; PAGE=$P timeout 460 node $t.js 2>&1 | grep -E "FAIL|BAD|GOOD|good|STOP" | cut -c1-300; done
for t in mp16 mp10; do echo "=== $t"; PAGE=$P timeout 420 node $t.js 2>&1 | grep -E "FAIL|BAD|GOOD|good|STOP" | cut -c1-300; done
for t in shell hid zoo2; do echo "=== $t"; PAGE=$P timeout 420 node $t.js 2>&1 | grep -E "FAIL|BAD|GOOD|good|STOP" | cut -c1-300; done
echo "=== bar"; PAGE=$P timeout 90 node /tmp/bar.js 2>&1 | grep starts
for z in /home/claude/packs/old.zip /home/claude/packs/new.zip; do echo "=== upgrade"; timeout 250 node upgrade.js live.html $P $z 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"; done
echo "=== heal"; timeout 100 node heal.js $P 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"
echo "=== safari"; cd /tmp/wk; for t in t6 t3; do timeout 200 node $t.js /home/claude/vr/$P 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"; bash /tmp/wk/clean.sh 2>/dev/null; done
echo "=== everything done"
