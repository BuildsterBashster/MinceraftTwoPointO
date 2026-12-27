#!/bin/bash
# puts the workshop where its scripts expect it. Run it from a clone of the repository: bash workshop/setup.sh
set -e; W=$(cd "$(dirname "$0")" && pwd); REPO=$(dirname "$W"); V=/home/claude/vr; mkdir -p $V /tmp/ac /tmp/wk /home/claude/broker /home/claude/keep/tools /home/claude/packs
[ "$REPO" = /home/claude/mincerafttwopointo ] || [ -e /home/claude/mincerafttwopointo ] || ln -s "$REPO" /home/claude/mincerafttwopointo          # ship.sh works in there
rm -rf $V/src; cp -r $W/src $V/src; rm -rf $V/src_live; cp -r $W/src $V/src_live; cp -r $W/font $V/; cp $W/build.py $V/; cp $W/news_all.json $V/news.json; cp $W/tests/*.js $V/; cp $REPO/index.html $V/live.html
cp $W/tools/*.sh $W/tools/*.js /tmp/; cp $W/tools/dup.js /tmp/ac/; cp $W/tools/wk/* /tmp/wk/ 2>/dev/null || true; cp $W/tools/*.py /home/claude/keep/tools/ 2>/dev/null || true; cp $W/tools/pack_workshop.sh $W/HANDOVER.md $W/NOTES.md $W/setup.sh /home/claude/keep/tools/; rm -rf /home/claude/android2; cp -r $W/android /home/claude/android2
cd $V && npm init -y >/dev/null 2>&1; npm install --no-audit --no-fund playwright@1.66.1 three@0.128.0 >/dev/null; cd /home/claude/broker && npm init -y >/dev/null 2>&1; npm install --no-audit --no-fund aedes ws >/dev/null; cd /tmp/ac && npm init -y >/dev/null 2>&1; npm install --no-audit --no-fund acorn >/dev/null
CH=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | tail -1); [ -n "$CH" ] || { cd $V && npx playwright install chromium; CH=$(ls -d ~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome | tail -1); }; sed -i "s#/opt/pw-browsers/chromium-[0-9]*/chrome-linux[0-9]*/chrome#$CH#g" $V/lib.js $V/room3.js
cd $V && PAGE=dev.html bash /tmp/build.sh && echo "ready: sources in $V/src, browser $CH"
