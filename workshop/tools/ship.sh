# puts a page on the user's site as one new thing: ship.sh page.html "Name" "how to try it" "…"      (KEEP=1: leave the "version before" as it is)
P=$1; T=$2; shift 2; R=/home/claude/mincerafttwopointo; V=$(date +%y%m%d%H%M%S)
cd $R && git fetch -q origin && git merge -q --ff-only origin/main 2>/dev/null; [ -z "$KEEP" ] && git show HEAD:index.html > before.html
python3 - "$P" "$V" "$T" "$@" <<'PY'
import sys,re,json
page,v,name,*how=sys.argv[1:]; R='/home/claude/mincerafttwopointo/'; N='/home/claude/vr/news.json'
try: news=json.load(open(N))
except Exception: news=[]
news=[{'v':v,'name':name,'how':how}]+news; json.dump(news,open(N,'w'),ensure_ascii=False,indent=1); json.dump(news[:12],open(R+'news.json','w'),ensure_ascii=False,indent=1)
s=open(page).read(); assert len(re.findall(r'BUILD = \d{12};',s))==1 and s.count('/*NEWS*/')==1
old=re.search(r'BUILD = (\d{12});',s).group(1); s=s.replace(old,v); assert s.count(v)>=1; s=re.sub(r'/\*NEWS\*/.*?/\*END\*/',lambda m:'/*NEWS*/'+json.dumps(news[:12],ensure_ascii=False).replace('</','<\\/')+'/*END*/',s,flags=re.S)
open(R+'index.html','w').write(s); open(R+'version.txt','w').write(v+'\n'); open('/home/claude/vr/live.html','w').write(s)
PY
[ $? = 0 ] || exit 1
python3 /home/claude/vr/log.py; git add index.html version.txt news.json before.html history.json changes.html && { echo "$T"; echo; for l in "$@"; do echo "- $l"; done; echo; echo "Co-Authored-By: Claude <noreply@anthropic.com>"; } | git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -F - && git push -q origin main 2>&1 | grep -v "moved\|github.com"; S=$(git rev-parse HEAD); echo "pushed ${S:0:7} version $V"
for i in $(seq 1 30); do r=$(gh api "repos/BuildsterBashster/MinceraftTwoPointO/actions/runs?head_sha=$S&per_page=1" --jq '.workflow_runs[0] | .status+" "+(.conclusion//"-")' 2>/dev/null); case "$r" in completed*) break;; esac; sleep 5; done; echo "pages: $r"; date
