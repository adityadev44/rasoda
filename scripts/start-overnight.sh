#!/bin/bash
# Starts the overnight build on its own, so the window that started it can close.
cd "$(dirname "$0")/.." || exit 1
mkdir -p overnight-logs
PID=overnight-logs/pid
if [ -f "$PID" ] && kill -0 "$(cat "$PID")" 2>/dev/null; then echo "Already running. See overnight-logs/summary.log"; exit 0; fi
node scripts/preflight.mjs || exit 1

AWAKE=""; command -v caffeinate >/dev/null && AWAKE="caffeinate -i"
# shellcheck disable=SC2086
nohup perl -MPOSIX -e 'POSIX::setsid(); exec @ARGV' $AWAKE ./scripts/overnight.sh >>overnight-logs/output.log 2>&1 </dev/null &
echo $! > "$PID"

for _ in $(seq 1 45); do
  sleep 2
  if ! kill -0 "$(cat "$PID")" 2>/dev/null; then echo "It stopped straight away. See overnight-logs/output.log"; tail -5 overnight-logs/output.log; exit 1; fi
  if tail -3 overnight-logs/summary.log 2>/dev/null | grep -q "is working"; then
    tail -3 overnight-logs/summary.log
    echo "RUNNING. You can leave. Keep the charger in, the lid open and Wi-Fi on."
    exit 0
  fi
done
echo "Started, but no agent is working yet. See overnight-logs/summary.log"; exit 1
