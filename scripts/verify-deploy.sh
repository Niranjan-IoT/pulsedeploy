#!/usr/bin/env bash
# Usage: verify-deploy.sh <namespace> <deployment> <expected-version> [local-port]
set -u

NS="${1:?namespace required}"
DEPLOY="${2:?deployment name required}"
EXPECTED="${3:?expected version required}"
PORT="${4:-18081}"
TIMEOUT="${TIMEOUT:-90s}"

echo "[1/3] Checking rollout status (timeout $TIMEOUT)..."
if ! kubectl rollout status "deployment/$DEPLOY" -n "$NS" --timeout="$TIMEOUT"; then
  echo "FAIL: rollout did not complete"
  exit 1
fi

echo "[2/3] Opening port-forward on localhost:$PORT..."
kubectl port-forward -n "$NS" "service/$DEPLOY" "$PORT:80" >/dev/null 2>&1 &
PF_PID=$!
trap 'kill $PF_PID 2>/dev/null' EXIT
sleep 3

echo "[3/3] Running HTTP checks..."
CODE=$(curl -s -o /dev/null -w '%{http_code}' -m 5 "http://localhost:$PORT/health")
if [ "$CODE" != "200" ]; then
  echo "FAIL: /health returned HTTP $CODE"
  exit 1
fi

ACTUAL=$(curl -s -m 5 "http://localhost:$PORT/version" | sed -n 's/.*"version":"\([^"]*\)".*/\1/p')
if [ "$ACTUAL" != "$EXPECTED" ]; then
  echo "FAIL: expected version $EXPECTED but got '$ACTUAL'"
  exit 1
fi

echo "PASS: rollout complete, /health is 200, version is $ACTUAL"
exit 0
