#!/usr/bin/env bash
# The four parts of the letters check side by side (src/headless/letters.ts). Usage: ./scripts/check-letters.sh [SEED]
cd "$(dirname "$0")/.." || exit 1
out=$(mktemp -d); bad=0; pids=()
for p in gate scenes table v2; do npx tsx src/headless/letters.ts "${1:-4242}" "$p" > "$out/$p" 2>&1 & pids+=($!); done
for i in "${!pids[@]}"; do wait "${pids[$i]}" || bad=1; done
cat "$out"/*; rm -r "$out"
exit $bad
