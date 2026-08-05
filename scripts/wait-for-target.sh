#!/usr/bin/env bash
# Generic readiness poller for any agent under test.
#
# Polls a URL until it responds (any HTTP status counts — a 404 or 401 still
# proves the process is up and listening, which is all this checks) or a
# timeout is hit. Deliberately knows nothing about how the target was
# started (python, node, docker, already-hosted, ...) — write your own boot
# step and call this after it, e.g.:
#
#   python3 my_agent.py & echo $! > .target.pid
#   bash scripts/wait-for-target.sh "http://localhost:8080/health" 60
#
# Usage:
#   wait-for-target.sh <url> [timeout_seconds] [log_file_to_dump_on_failure]
#
# Exit code 0 once the URL responds, 1 on timeout.
set -euo pipefail

URL="${1:?Usage: wait-for-target.sh <url> [timeout_seconds] [log_file]}"
TIMEOUT="${2:-60}"
LOG_FILE="${3:-}"

echo "Waiting for $URL ..."
for _ in $(seq 1 "$TIMEOUT"); do
  # -o /dev/null + exit code: any response (including 4xx/5xx) means the
  # server is up. --connect-timeout so a hung connection doesn't eat a
  # whole polling cycle by itself.
  if curl -s -o /dev/null --connect-timeout 2 "$URL"; then
    echo "Target is up: $URL"
    exit 0
  fi
  sleep 1
done

echo "Target did not become ready within ${TIMEOUT}s: $URL"
if [ -n "$LOG_FILE" ] && [ -f "$LOG_FILE" ]; then
  echo "--- $LOG_FILE ---"
  cat "$LOG_FILE"
fi
exit 1
