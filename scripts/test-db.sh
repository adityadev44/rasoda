#!/bin/bash
# A throwaway Postgres for the tests, on this computer only. Needs the postgres package.
# Run: eval "$(scripts/test-db.sh)". It prints TEST_DATABASE_URL.
set -e
export LC_ALL=C
D="${TMPDIR:-/tmp}/rasoda-test-db"
if [ ! -d "$D/data" ]; then mkdir -p "$D"; initdb -D "$D/data" -U rasoda --auth=trust >/dev/null; fi
pg_ctl -D "$D/data" status >/dev/null 2>&1 || pg_ctl -D "$D/data" -o "-p 54329 -c listen_addresses=127.0.0.1 -c unix_socket_directories=''" -l "$D/log" -w start >/dev/null
URL=postgres://rasoda@127.0.0.1:54329/postgres
DATABASE_ADMIN_URL=$URL node "$(dirname "$0")/migrate.mjs" >&2
echo "export TEST_DATABASE_URL=$URL"
