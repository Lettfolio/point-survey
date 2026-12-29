#!/usr/bin/env bash
# Runs every test suite against the app served from this checkout, and prints a table of results.
#   test/run-all.sh                 serves the repo on port 8123 (or $PORT) and runs them all
#   PORT=8501 test/run-all.sh       another port, when 8123 is busy
#   test/run-all.sh v54 sync        only the suites whose file names contain those words
#   BROWSER=webkit test/run-all.sh  in WebKit instead of Chromium (test/browser.cjs; needs `npx playwright install webkit`)
#   SHARD=1/2 test/run-all.sh       every other suite, starting with the first (CI splits the suites over two jobs this way)
#   LOGS=dir test/run-all.sh        keep each suite's full output in dir (CI uploads it when a suite fails)
# Needs Node, Python 3 and Playwright with Chromium (require('playwright')). Exits non-zero if any suite fails.
set -u
cd "$(dirname "$0")/.."
PORT="${PORT:-8123}"
export PORT URL="http://127.0.0.1:${PORT}/" PS_URL="http://127.0.0.1:${PORT}/"

SUITES=(app sw-release release-c v27 v28 v29 lidar scan-file raw-scan v36 sync v37 v38 v39 v40 v41 v42 v43 v44 v45 v46 v47 v48 v49 v50 v52 v53 v54 v55 v56 v57 v58 v59 v60 v61a v61b v62 v63 v65 v66 v68 v69 v70 v71a v71b v71c)
if [ "$#" -gt 0 ]; then
  pick=(); for s in "${SUITES[@]}"; do for w in "$@"; do [[ "$s" == *"$w"* ]] && { pick+=("$s"); break; }; done; done
  SUITES=("${pick[@]}")
fi

if [ -n "${SHARD:-}" ]; then
  k="${SHARD%/*}"; n="${SHARD#*/}"; pick=(); i=0
  for s in "${SUITES[@]}"; do [ $(( i % n + 1 )) -eq "$k" ] && pick+=("$s"); i=$((i + 1)); done
  SUITES=("${pick[@]}")
fi

if curl -s -o /dev/null "http://127.0.0.1:${PORT}/" 2>/dev/null; then
  echo "Port ${PORT} is already in use. Stop what is on it, or run with PORT=<another port>." >&2; exit 2
fi
python3 -m http.server --bind 127.0.0.1 "$PORT" >/dev/null 2>&1 & # this machine only: the checkout is never served to the network
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
for _ in $(seq 1 50); do curl -s -o /dev/null "http://127.0.0.1:${PORT}/" && break; sleep 0.2; done

LOGS="${LOGS:-$(mktemp -d)}"; mkdir -p "$LOGS"
rows=(); failed=0; total_pass=0; total_fail=0; t0=$(date +%s)
for s in "${SUITES[@]}"; do
  f="test/${s}.test.cjs"
  [ -f "$f" ] || { rows+=("$(printf '%-12s %-6s %6s %6s %7s' "$s" MISSING - - -)"); failed=$((failed + 1)); continue; }
  st=$(date +%s)
  node "$f" >"$LOGS/$s.log" 2>&1; code=$?
  secs=$(( $(date +%s) - st ))
  p=$(grep -c '^PASS' "$LOGS/$s.log"); x=$(grep -c '^FAIL' "$LOGS/$s.log")
  total_pass=$((total_pass + p)); total_fail=$((total_fail + x))
  if [ "$code" -eq 0 ] && [ "$x" -eq 0 ]; then r=ok; else r=FAILED; failed=$((failed + 1)); fi
  rows+=("$(printf '%-12s %-6s %6s %6s %6ss' "$s" "$r" "$p" "$x" "$secs")")
  echo "$(printf '%-12s %-6s %6s %6s %6ss' "$s" "$r" "$p" "$x" "$secs")" >&2
  if [ "$r" = FAILED ]; then grep -E '^FAIL|Error' "$LOGS/$s.log" | head -20 | sed 's/^/    /' >&2
    # v58.1: DIAG lines are what a failed check recorded to explain itself (WebKit is only run in CI, and its artifact can't always be fetched)
    grep -E '^DIAG' "$LOGS/$s.log" | head -60 | cut -c1-4000 | sed 's/^/    /' >&2
    # v58: and how it ended, so a suite that stops early (no FAIL line) can be read from the job's own log; CI's artifact can't always be fetched
    echo "    -- last lines of $s:" >&2; tail -n 12 "$LOGS/$s.log" | cut -c1-600 | sed 's/^/    | /' >&2; fi
done

echo
printf '%-12s %-6s %6s %6s %7s\n' suite result passed failed time
printf '%s\n' "${rows[@]}"
printf '%-12s %-6s %6s %6s %6ss\n' "all ${#SUITES[@]}" "$([ $failed -eq 0 ] && echo ok || echo FAILED)" "$total_pass" "$total_fail" "$(( $(date +%s) - t0 ))"
echo "Full output: $LOGS (browser: ${BROWSER:-chromium})"
[ "$failed" -eq 0 ]
