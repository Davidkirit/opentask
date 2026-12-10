#!/usr/bin/env bash
# Seed a running local node with the same story as the website's demo data
# (web/lib/demo-story.json): 4 projects, 12 opportunities, 5 verified records,
# a revision, a rejection and applications.
# Usage: scripts/dev.sh (in one terminal), then scripts/seed.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/dev-accounts.sh"

# Import the dev keys (empty password) once.
for i in "${!DEV_NAMES[@]}"; do
  name="${DEV_NAMES[$i]}"
  if ! gnokey list --home "$KEY_HOME" 2>/dev/null | grep -q " $name "; then
    printf '%s\n\n\n' "$DEV_SEED" | gnokey add "$name" --recover --index $((i + 1)) \
      --insecure-password-stdin --home "$KEY_HOME" --quiet >/dev/null
  fi
done

# Replay the demo story (web/lib/demo-story.json) as real transactions.
REALM="$REALM" REMOTE="$REMOTE" CHAIN_ID="$CHAIN_ID" KEY_HOME="$KEY_HOME" node "$here/seed.mjs"
echo "Open http://127.0.0.1:8888${REALM#gno.land}"
