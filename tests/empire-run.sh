#!/usr/bin/env bash
# Run inside a frozen source tree with no more than one simulation at a time.
# Pass a directory and one or more seeds. Interrupt and re-run to resume.
set -euo pipefail
dir=${1:?Usage: bash tests/empire-run.sh results 17 73}
shift
(( $# > 0 )) || exit 2
mkdir -p "$dir"
manifest="$dir/controller.sha256"
if [[ -e $manifest ]]; then
  sha256sum --quiet -c "$manifest"
else
  sha256sum src/*.js tests/{campaign-run,mature,empire,endurance}.js >"$manifest"
fi
for seed in "$@"; do
  if [[ ! -s $dir/$seed.json ]]; then
    node tests/campaign-run.js trail --seed "$seed" --save "$dir/$seed.partial" >"$dir/$seed.log"
    mv "$dir/$seed.partial" "$dir/$seed.json"
  fi
done
for hours in 2 10 50 200; do
  for policy in pledge local aid both; do
    if (( hours > 10 )) && [[ $policy != pledge ]]; then continue; fi
    for seed in "$@"; do
      base="$dir/$seed-$policy"
      if [[ ! -s $base.json ]]; then
        node tests/empire.js "$dir/$seed.json" "$base.json" "$policy" >"$base.setup"
      fi
      resume=()
      if [[ -s $base.json.endurance.json ]]; then
        doneAt=$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1])).samples.at(-1)?.to||0)' "$base.json.endurance.json")
        if (( doneAt >= hours*3600 )); then continue; fi
        resume=(--resume)
      fi
      printf '%s seed %s %s to %sh\n' "$(date -u +%FT%TZ)" "$seed" "$policy" "$hours"
      node tests/endurance.js "$base.json" --hours "$hours" --checkpoint 6 "${resume[@]}" >>"$base.log"
    done
  done
done
