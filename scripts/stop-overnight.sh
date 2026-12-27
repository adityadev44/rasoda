#!/bin/bash
# Stops the overnight build and the agent it is running.
cd "$(dirname "$0")/.." || exit 1
PID=overnight-logs/pid
[ -f "$PID" ] || { echo "Not running."; exit 0; }
kill -TERM -- "-$(cat "$PID")" 2>/dev/null && echo "Stopped." || echo "It had already stopped."
rm -f "$PID"
