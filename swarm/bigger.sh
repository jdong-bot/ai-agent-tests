#!/bin/bash
# the same race with a bigger model, one agent against eight, three rounds: does the shape hold?
# bash swarm/bigger.sh [folder for the agents to work in] [folder for the results]
cd "$(dirname "$0")/.."
W="${1:-$(mktemp -d)}"; O="${2:-results/again-bigger}"; mkdir -p "$O"
export MODEL=claude-sonnet-5-5
for rep in 1 2 3; do
  for run in "tangled 8" "apart 1" "tangled 1" "apart 8"; do
    set -- $run
    [ -f "$O/$1-$2-$rep.json" ] || node swarm/run.mjs "$1" "$2" "$rep" "$W" "$O" < /dev/null || exit 3
  done
done
