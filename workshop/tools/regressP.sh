# short check for changes to packs only: regressP.sh page
cd /home/claude/vr; P=$1
for t in packs1 packs2 kids4 zoo1 shell mp10 menu1 lens1 stat2; do echo "=== $t"; PAGE=$P timeout 420 node $t.js 2>&1 | grep -E "FAIL|BAD|GOOD|good|STOP"; done
echo "=== bar"; PAGE=$P timeout 90 node /tmp/bar.js 2>&1 | grep -v agent-proxy | tail -3
for z in /home/claude/packs/old.zip /home/claude/packs/new.zip; do echo "=== upgrade $z"; timeout 250 node upgrade.js live.html $P $z 2>&1 | grep -E "FAIL|BAD|GOOD|STOP|after"; done
echo "=== heal"; timeout 100 node heal.js $P 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"
echo "=== safari"; cd /tmp/wk && timeout 120 node t1.js /home/claude/vr/$P 2>&1 | tail -4; bash /tmp/wk/clean.sh 2>/dev/null
echo "=== all done"
