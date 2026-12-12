#!/usr/bin/env bash
# Runs the 100-year check across N seeds in parallel and summarises.
set -euo pipefail
N=${1:-20}
YEARS=${2:-100}
OUT=$(mktemp -d)
seq 1 "$N" | xargs -P "$(nproc)" -I{} sh -c "npx tsx src/headless/century.ts --seed=\$(( {} * 7919 )) --years=$YEARS > $OUT/{}.json"
npx tsx src/headless/summarise.ts "$OUT"
