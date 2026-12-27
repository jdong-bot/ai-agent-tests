#!/bin/bash
# every team once per round, in a shuffled order, five rounds
# bash swarm/all.sh [folder for the agents to work in] [folder for the results]
cd "$(dirname "$0")/.."
W="${1:-$(mktemp -d)}"; O="${2:-results/again}"; mkdir -p "$O"
for rep in 1 2 3 4 5; do
  node -e "
    let s=$rep*7919;const r=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff;
    const a=['apart 1','apart 2','apart 4','apart 8','apart 16','tangled 1','tangled 2','tangled 4','tangled 8','tangled 16','tangled lead8'];
    for(let i=a.length-1;i;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
    console.log(a.join('\n'))" | while read -r job arm; do
    [ -f "$O/$job-$arm-$rep.json" ] || node swarm/run.mjs "$job" "$arm" "$rep" "$W" "$O" < /dev/null || exit 3
  done || exit 3
done
