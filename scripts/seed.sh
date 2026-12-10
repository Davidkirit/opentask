#!/usr/bin/env bash
# Seed a running local node with the same story as the website's demo data:
# 4 projects, 12 tasks in every status, 3 contributors with history and endorsements.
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

# call <key> <Func> [args...]
call() {
  local key="$1" fn="$2"; shift 2
  local a=()
  for x in "$@"; do a+=(-args "$x"); done
  printf '  %-9s %s\n' "$key" "$fn"
  echo "" | gnokey maketx call -pkgpath "$REALM" -func "$fn" "${a[@]}" \
    -gas-fee 1000000ugnot -gas-wanted 50000000 -broadcast -chainid "$CHAIN_ID" -remote "$REMOTE" \
    -insecure-password-stdin -home "$KEY_HOME" -quiet "$key" >/dev/null
}

day=86400
now=$(date +%s)
days() { echo $((now + $1 * day)); }

echo "Projects"
call realmkit CreateProject "Realmkit" "Developer toolkit for Gno realms: test helpers, a formatter and docs." "https://github.com/realmkit/realmkit"
call tidepool CreateProject "Tidepool" "A concentrated-liquidity exchange written in Gno." "https://github.com/tidepool-gno/tidepool"
call gnopad   CreateProject "Gnopad" "A browser IDE for writing, testing and deploying realms." "https://github.com/gnopad/gnopad"
call opentask CreateProject "OpenTask" "This app. Open-source tasks with portable, on-chain contributor reputation." "https://github.com/Davidkirit/opentask"

echo "Tasks"
call realmkit PublishTask 0 "Add avl.Tree iterator examples to the docs" "The avl package has ReverseIterate and IterateByOffset but no runnable examples. Add three example realms and link them from the docs page." "gno,docs" "150 GNOT" "$(days 30)"
call realmkit PublishTask 0 "Fix watch mode on nested packages" "Editing a file in a nested package does not trigger a reload when the realm imports it transitively. Reproduce, fix and add a test." "go,tooling" "400 GNOT" "$(days 30)"
call tidepool PublishTask 1 "Gas benchmark for the swap router" "Write a benchmark suite comparing gas for single-hop and multi-hop swaps, and publish the numbers in the README." "gno,defi,testing" "300 GNOT" "$(days 30)"
call gnopad   PublishTask 2 "Dark-mode syntax theme for the editor" "Ship a high-contrast dark theme for Gno syntax highlighting that passes WCAG AA." "typescript,css,design" "200 GNOT" "$(days 30)"
call tidepool PublishTask 1 "Document the fee-tier math" "Explain how fee tiers map to tick spacing, with worked examples." "docs,defi" "120 GNOT" "$(days 30)"
call realmkit PublishTask 0 "Fuzz tests for the bech32 address parser" "Add go-fuzz style tests for address parsing and fix any crashes found." "go,testing,security" "350 GNOT" "$(days 4)"
call gnopad   PublishTask 2 "One-click deploy to a test network" "Add a Deploy button that signs an AddPackage with Adena and shows the resulting realm link." "typescript,react,adena" "500 GNOT" "$(days 9)"
call tidepool PublishTask 1 "Position NFT metadata renderer" "Render an SVG for each liquidity position NFT showing range and fees." "gno,svg" "250 GNOT" "$(days 6)"
call opentask PublishTask 3 "Embeddable reputation badge" "Serve an SVG shield at /badge/<address> showing the number of verified contributions." "typescript,svg" "100 GNOT" "$(days 14)"
call opentask PublishTask 3 "Endorsement UI for maintainers" "Let maintainers write a short public endorsement after accepting work." "react,gno" "150 GNOT" "$(days 12)"
call realmkit PublishTask 0 "Translate the Getting Started guide to French" "Translate docs/getting-started into French and keep code samples intact." "docs,i18n" "80 GNOT" "$(days 20)"
call gnopad   PublishTask 2 "Realm test runner panel" "Run gno test in the browser and show pass/fail per test with output." "typescript,wasm,go" "450 GNOT" "$(days 18)"

echo "Work"
# accepted: 0 ada, 1 kofi, 2 ada, 3 mei, 4 ada
work() { # <contributor> <task> <url> <maintainer> <feedback>
  call "$1" ClaimTask "$2"; call "$1" SubmitWork "$2" "$3"; call "$4" Review "$2" true "$5"
}
work ada  0 "https://github.com/realmkit/realmkit/pull/31"    realmkit "Clear examples, merged as-is."
work kofi 1 "https://github.com/realmkit/realmkit/pull/36"    realmkit "Great root-cause write-up. Thank you."
work ada  2 "https://github.com/tidepool-gno/tidepool/pull/12" tidepool "Exactly what we needed for the audit."
work mei  3 "https://github.com/gnopad/gnopad/pull/88"         gnopad   "Beautiful and accessible."
work ada  4 "https://github.com/tidepool-gno/tidepool/pull/17" tidepool "Very readable."
# submitted, waiting for review
call kofi ClaimTask 5; call kofi SubmitWork 5 "https://github.com/realmkit/realmkit/pull/44"
# claimed
call mei ClaimTask 6
# changes requested
call kofi ClaimTask 7; call kofi SubmitWork 7 "https://github.com/tidepool-gno/tidepool/pull/21"
call tidepool Review 7 false "Close! Range labels overflow on narrow positions. Please fix and resubmit."

echo "Endorsements"
call realmkit Endorse 0 "Ada writes docs people actually read. Would hire again."
call tidepool Endorse 2 "Rigorous benchmarks, careful methodology."
call realmkit Endorse 1 "Kofi found a bug three of us missed."
call gnopad   Endorse 3 "Strong eye for accessibility."

echo "Done. Open http://127.0.0.1:8888${REALM#gno.land}"
