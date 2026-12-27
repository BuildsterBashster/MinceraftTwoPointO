# whole check of a page before it goes live: regress.sh page
cd /home/claude/vr; P=$1
PAGE=$P bash /tmp/runall.sh "camel kids4 zoo1 zoo2 zoo3 zoo4 zoo5 zoo6 zoo7 hid shell mp10" 2>&1 | grep -E "===|FAIL|BAD|GOOD|good|STOP"
echo "=== mp14"; PAGE=$P timeout 420 node mp14.js 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"
echo "=== mp15"; PAGE=$P timeout 300 node mp15.js 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"
echo "=== mp17"; PAGE=$P timeout 420 node mp17.js 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"
echo "=== mp18"; PAGE=$P timeout 420 node mp18.js 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"
echo "=== mp19"; PAGE=$P timeout 420 node mp19.js 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"
echo "=== bar"; PAGE=$P timeout 90 node /tmp/bar.js 2>&1 | grep -v agent-proxy | tail -3
for z in /home/claude/packs/old.zip /home/claude/packs/new.zip; do echo "=== upgrade $z"; timeout 250 node upgrade.js live.html $P $z 2>&1 | grep -E "FAIL|BAD|GOOD|STOP|after"; done
echo "=== heal"; timeout 100 node heal.js $P 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"
echo "=== safari"; cd /tmp/wk && timeout 120 node t1.js /home/claude/vr/$P 2>&1 | tail -4; bash /tmp/wk/clean.sh 2>/dev/null
echo "=== all done"
