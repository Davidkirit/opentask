#!/usr/bin/env bash
# Start gnodev with the OpenTask realm loaded and the demo accounts funded.
# Then, in another terminal: scripts/seed.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/dev-accounts.sh"
args=()
for a in "${DEV_ADDRS[@]}"; do args+=(-add-account "$a=100000000000ugnot"); done
cd "$here/../gno/r/opentask"
exec gnodev "${args[@]}" "$@" .
