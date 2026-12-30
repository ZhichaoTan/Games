#!/bin/bash
# tails/dev/with.sh <command ...>   runs a check of the page together with the two small servers it needs, from the root of the repository:
# the web server (PORT, normally 8080) and the signalling server for rooms (PH, normally 9000). Gives back what the command gives back.
# A server that is already there is used as it is; at the end only those that were started here are stopped.
#   tails/dev/with.sh env N=2 node tails/dev/online.js x
cd "$(dirname "$0")/../.." || exit 1
own=()
up() { (exec 3<> "/dev/tcp/127.0.0.1/$1") 2> /dev/null; }
start() { local port=$1; shift; up "$port" && return; "$@" > /dev/null 2>&1 & own+=($!); for _ in $(seq 60); do up "$port" && return; sleep .1; done; echo "nothing answers on port $port" >&2; exit 1; }
trap '[ ${#own[@]} -gt 0 ] && kill "${own[@]}" 2> /dev/null' EXIT
start "${PORT:-8080}" python3 -m http.server "${PORT:-8080}" --bind 127.0.0.1
start "${PH:-9000}" node tails/dev/signal.js "${PH:-9000}"
"$@"
