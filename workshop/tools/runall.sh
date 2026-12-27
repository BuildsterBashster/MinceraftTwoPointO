cd /home/claude/vr
for t in $1; do echo "=== $t"; timeout 420 node $t.js 2>&1 | grep -E "FAIL|BAD|GOOD|STOP|error|good|^ok" | cut -c1-420 ; done
echo "=== end"
