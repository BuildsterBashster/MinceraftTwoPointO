# whole check with the Cardboard parts: regress3.sh page
cd /home/claude/vr; P=$1
for t in lens1 lens2 tab2 menu1 stat2 sit gard inv; do echo "=== $t"; PAGE=$P timeout 460 node $t.js 2>&1 | grep -E "FAIL|BAD|GOOD|good|STOP" | cut -c1-300; done
echo "=== mp16"; PAGE=$P timeout 420 node mp16.js 2>&1 | grep -E "FAIL|BAD|GOOD|STOP" | cut -c1-300
bash /tmp/regress.sh $P
echo "=== safari menu"; cd /tmp/wk && timeout 150 node t6.js /home/claude/vr/$P 2>&1 | grep -E "FAIL|BAD|GOOD|STOP"; bash /tmp/wk/clean.sh 2>/dev/null
echo "=== everything done"
