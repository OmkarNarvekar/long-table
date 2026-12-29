#!/usr/bin/env bash
# Everything about letters, side by side: the gate, the Corner's table, the second edition (src/headless/letters.ts), and the cards, over a
# few years for many players and through the whole century for the ones that belong to one time,
# and the second edition's (src/headless/cards.ts). About three minutes.
# Usage: ./scripts/check-letters.sh [SEED]
cd "$(dirname "$0")/.." || exit 1
out=$(mktemp -d); bad=0; pids=()
for p in gate table v2; do npx tsx src/headless/letters.ts "${1:-4242}" "$p" > "$out/$p" 2>&1 & pids+=($!); done
npx tsx src/headless/cards.ts "${1:-4242}" 4 > "$out/cards" 2>&1 & pids+=($!)
npx tsx src/headless/cards.ts "${1:-4242}" 2 '' eras > "$out/eras" 2>&1 & pids+=($!)
npx tsx src/headless/cards.ts "${1:-4242}" 4 '' v2 > "$out/v2cards" 2>&1 & pids+=($!)
for i in "${!pids[@]}"; do wait "${pids[$i]}" || bad=1; done
cat "$out"/*; rm -r "$out"
exit $bad
