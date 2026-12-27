# short check for a small change: regressS.sh page tests…   (always: the page starts with any bar, after an update with a world and a pack, and heals itself)
cd /home/claude/vr; P=$1; shift
for t in "$@"; do echo "=== $t"; PAGE=$P timeout 420 node $t.js 2>&1 | grep -E "FAIL|BAD|GOOD|good|STOP" | cut -c1-300; done
echo "=== bar"; PAGE=$P timeout 90 node /tmp/bar.js 2>&1 | grep starts
echo "=== upgrade"; timeout 250 node upgrade.js live.html $P /home/claude/packs/new.zip 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"
echo "=== heal"; timeout 100 node heal.js $P 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"
echo "=== done"
