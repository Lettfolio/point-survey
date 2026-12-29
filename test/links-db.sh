#!/usr/bin/env bash
# Runs every migration in supabase/ on an empty throwaway Postgres, then checks the access rules of the builder links (test/db/links.sql) the signing links (signs.sql) and the AI's daily count (ai.sql).
# Nothing here reaches Supabase. Needs Postgres 15 or later installed (GitHub's Linux runners have it). Postgres won't run as root: there it runs as nobody.
set -euo pipefail
cd "$(dirname "$0")/.."
B="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)}"; D="$(mktemp -d)"; P="${PGPORT:-5547}"
as() { if [ "$(id -u)" = 0 ]; then (cd / && runuser -u nobody -- "$@"); else "$@"; fi; }
[ "$(id -u)" = 0 ] && chown nobody "$D"
trap 'as "$B/pg_ctl" -D "$D/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$D"' EXIT
as "$B/initdb" -D "$D/data" -A trust -U postgres >/dev/null
as "$B/pg_ctl" -D "$D/data" -o "-p $P -k $D -c listen_addresses=" -l "$D/log" -w start >/dev/null
sql() { psql -h "$D" -p "$P" -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
export PGOPTIONS='-c client_min_messages=warning'
sql -f test/db/supabase-stub.sql; for f in supabase/0*.sql; do sql -f "$f"; done
out="$(sql -At -f test/db/links.sql -f test/db/signs.sql -f test/db/ai.sql)"; echo "$out" | sed '/^$/d'
if grep -q '^FAIL' <<<"$out"; then exit 1; fi
