# the checks that matter most, two at a time: regressQ.sh page tests…
cd /home/claude/vr; P=$1; shift; rm -f /tmp/rq_*.log
one(){ PAGE=$P timeout 420 node $1.js 2>&1 | grep -E "FAIL|BAD|GOOD|good|STOP" | cut -c1-400 > /tmp/rq_$1.log; echo "$1: $(tr '\n' ' ' < /tmp/rq_$1.log)"; }
export -f one; export P; printf '%s\n' "$@" | xargs -P 2 -I{} bash -c 'one {}'
echo "bar: $(PAGE=$P timeout 90 node /tmp/bar.js 2>&1 | grep -c starts)"; for z in /home/claude/packs/new.zip; do echo "upgrade: $(timeout 250 node upgrade.js live.html $P $z 2>&1 | grep -E 'FAIL|BAD|GOOD|STOP' | tr '\n' ' ')"; done; echo "heal: $(timeout 100 node heal.js $P 2>&1 | grep -E 'FAIL|BAD|GOOD|STOP' | tr '\n' ' ')"; echo "=== all done"
