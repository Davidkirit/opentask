# Local test accounts shared by dev.sh and seed.sh.
# Derived from gnodev's public dev mnemonic (gno.land/pkg/integration DefaultAccount_Seed)
# at HD index 1..8; index 0 is gnodev's own test1. The website demo data (web/lib/mock.ts)
# uses the same addresses. DEV ONLY: anyone can derive these keys.
DEV_SEED="source bonus chronic canvas draft south burst lottery vacant surface solve popular case indicate oppose farm nothing bullet exhibit title speed wink action roast"
DEV_NAMES=(realmkit tidepool gnopad opentask ada kofi mei newcomer)
DEV_ADDRS=(
  g1kcdd3n0d472g2p5l8svyg9t0wq6h5857nq992f
  g1d598tyfatprdstalqutk62cnzpm3thvyy9mypg
  g1w4qqmxdk59xsh3x5hnp2z78s4ymyva8pnenfem
  g14supzhx0v5sza947sdh4x74wnws9xvcfwdecef
  g1apl4u79zhexrxcf4h48y5qlyjncskdlrxtz6vg
  g12g569s05c293zu2kxk0z426yylxmmthx8hcudd
  g1dag2p05ax7s2dvmj77j0tgfez4duspdyeh48pv
  g1u72w5pflnegza4akd2dpqmrmtf76xkp9q5gkkv
)
REALM="${REALM:-gno.land/r/davidkirit/opentask}"
REMOTE="${REMOTE:-127.0.0.1:26657}"
CHAIN_ID="${CHAIN_ID:-dev}"
KEY_HOME="${KEY_HOME:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/.gnokey-dev}"
