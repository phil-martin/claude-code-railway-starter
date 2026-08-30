#!/usr/bin/env bash
# Stops anything this project left listening on its ports.
set -uo pipefail

for port in "${@:-5173 3000}"; do :; done
PORTS=${*:-"5173 3000"}

for port in $PORTS; do
  pids=$(
    { command -v lsof >/dev/null 2>&1 && lsof -ti ":$port" -sTCP:LISTEN 2>/dev/null; } ||
    { command -v ss   >/dev/null 2>&1 && ss -ltnpH "sport = :$port" 2>/dev/null |
        grep -oE 'pid=[0-9]+' | cut -d= -f2; } || true
  )
  for pid in $pids; do
    [ "$pid" = "$$" ] && continue
    kill "$pid" 2>/dev/null && echo "stopped process $pid on port $port"
  done
done
exit 0
