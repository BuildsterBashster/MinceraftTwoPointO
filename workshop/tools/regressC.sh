# shorter check for new blocks: regressC.sh page extra tests…
cd /home/claude/vr; P=$1; shift
for t in blk1 "$@" bed1 kids4 zoo1 hid shell mp10; do echo "=== $t"; PAGE=$P timeout 420 node $t.js 2>&1 | grep -E "FAIL|BAD|GOOD|good|STOP" | cut -c1-400; done
echo "=== bar"; PAGE=$P timeout 90 node /tmp/bar.js 2>&1 | grep -v agent-proxy | tail -3
for z in /home/claude/packs/old.zip /home/claude/packs/new.zip; do echo "=== upgrade $z"; timeout 250 node upgrade.js live.html $P $z 2>&1 | grep -E "FAIL|BAD|GOOD|STOP|after"; done
echo "=== heal"; timeout 100 node heal.js $P 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"
echo "=== safari"; cd /tmp/wk && timeout 120 node t1.js /home/claude/vr/$P 2>&1 | tail -4; bash /tmp/wk/clean.sh 2>/dev/null
echo "=== all done"
