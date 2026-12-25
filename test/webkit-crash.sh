#!/usr/bin/env bash
# How often does WebKit's own page process crash? Runs the two checks it has crashed in (v58 1c and v59 11d) over and over, and counts.
# Only .github/workflows/webkit-crash.yml runs this: it is an experiment, not a check. A crash, or a check that fails, never makes it exit non-zero;
# only a browser that won't start or a suite that never runs a single check does.
#   RUNS=30 MINUTES=50 LOGS=dir BROWSER=webkit test/webkit-crash.sh      (stops early, and says so, when MINUTES are up)
set -u
cd "$(dirname "$0")/.."
RUNS="${RUNS:-30}"; MINUTES="${MINUTES:-50}"; PORT="${PORT:-8125}"; LOGS="${LOGS:-$(mktemp -d)}"; mkdir -p "$LOGS"
export PORT BROWSER="${BROWSER:-webkit}" URL="http://127.0.0.1:${PORT}/" PS_URL="http://127.0.0.1:${PORT}/"
NAME="${NAME:-$(uname -s) $(uname -r)}"

python3 -m http.server --bind 127.0.0.1 "$PORT" >/dev/null 2>&1 &
SERVER=$!; trap 'kill $SERVER 2>/dev/null' EXIT
for _ in $(seq 1 50); do curl -s -o /dev/null "$URL" && break; sleep 0.2; done
curl -sf -o /dev/null "$URL" || { echo "SETUP ERROR: the app isn't being served on port $PORT"; exit 2; }
node -e "const { chromium } = require('./test/browser.cjs'); (async () => { const b = await chromium.launch(), c = await b.newContext(), p = await c.newPage(); await p.goto(process.env.URL); if (!await p.title()) throw new Error('no title'); await b.close(); })().catch(e => { console.error(e); process.exit(1); });" \
  || { echo "SETUP ERROR: $BROWSER doesn't start, or can't open the app"; exit 2; }

t0=$(date +%s); ran=0; crashes=0; hit=0; other=0; slow=0; checks=0; per=""
one() { # suite, part, run number
  local f="$LOGS/$1-$2-$3.log" n p x code
  ONLY="$2" perl -e 'alarm shift; exec @ARGV' 420 node "test/$1.test.cjs" >"$f" 2>&1; code=$?
  n=$(grep -c '^DIAG the page of phone .* crashed' "$f"); p=$(grep -c '^PASS' "$f"); x=$(grep -c '^FAIL' "$f")
  ran=$((ran + 1)); crashes=$((crashes + n)); checks=$((checks + p + x))
  if [ "$n" -gt 0 ]; then hit=$((hit + 1)); per="$per $1/$2#$3"; grep '^DIAG' "$f" | cut -c1-600 | sed 's/^/    /'
  elif [ "$code" -ge 128 ]; then slow=$((slow + 1)); elif [ "$x" -gt 0 ] || [ "$code" -ne 0 ]; then other=$((other + 1)); grep '^FAIL' "$f" | head -5 | cut -c1-400 | sed 's/^/    /'; fi
  echo "run $3 of $RUNS, $1 $2: $p passed, $x failed, $n crashed. So far: $crashes crashes in $ran runs"
}
# looked at before every run, not only every round: a run can take up to 7 minutes, so the most it goes over by is one run
timeup() { [ $(( $(date +%s) - t0 )) -ge $(( MINUTES * 60 )) ] && echo "Stopped after $ran of $((RUNS * 2)) runs: $MINUTES minutes are up"; }
for i in $(seq 1 "$RUNS"); do
  timeup && break; one v58 1c "$i"
  timeup && break; one v59 11d "$i"
done

echo; echo "RESULT $NAME, $BROWSER: $crashes page crashes, in $hit of $ran runs (v58 1c and v59 11d by turns).${per:+ Crashed in:$per.} $other runs failed another way, $slow were stopped at 7 minutes. $(( ($(date +%s) - t0) / 60 )) minutes."
[ -n "${GITHUB_STEP_SUMMARY:-}" ] && echo "**$NAME, $BROWSER:** $crashes page crashes, in $hit of $ran runs. $other failed another way, $slow stopped at 7 minutes." >>"$GITHUB_STEP_SUMMARY"
[ "$checks" -gt 0 ] || { echo "SETUP ERROR: not one check ran"; exit 2; }
exit 0
