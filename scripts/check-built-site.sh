#!/usr/bin/env bash
# Starts the finished build on this computer and opens the main pages, so a broken version is never put online.
set -uo pipefail
cd "$(dirname "$0")/../.output/server"
PORT=8791
npx --yes wrangler@4 dev -c wrangler.json --local --port "$PORT" --persist-to "$(mktemp -d)" > /tmp/site-check.log 2>&1 &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null' EXIT
for _ in $(seq 60); do curl -s -o /dev/null -m 5 "localhost:$PORT/studio" && break; sleep 2; done
bad=0
check() { # address, text the page must contain
  local body code
  body=$(curl -sL -m 60 -w '\n%{http_code}' "localhost:$PORT$1")
  code=${body##*$'\n'}
  if [ "$code" = 200 ] && grep -qi -- "$2" <<< "$body"; then echo "ok   $1"; else echo "FAIL $1 ($code)"; bad=1; fi
}
check /library "Fresh Teacher"
check /entertainment "FreshFlix"
check /freshflix "/freshflix/movie/"
check /freshflix/category/luganda-translated "/freshflix/movie/"
check /bookshop "Bookshop"
check /studio "Studio"
if [ "$(curl -s -m 60 "localhost:$PORT/api/public/studio/movies" -o /dev/null -w '%{http_code}')" = 404 ]; then echo "FAIL Studio server is missing"; bad=1; else echo "ok   Studio server"; fi
[ "$bad" = 0 ] || tail -40 /tmp/site-check.log
exit "$bad"
