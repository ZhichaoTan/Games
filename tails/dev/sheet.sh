#!/bin/bash
# dev/sheet.sh <name> <columns> 'view.html?...' ['view.html?...' ...]   renders dev pages and tiles them into $OUT/<name>.png (default OUT /home/claude/work/shots)
# W, H = size of one picture, D = pixel ratio, FIT = width of the finished sheet. Needs a web server on port 8080 at the repo root.
n=$1; c=$2; shift 2; OUT=${OUT:-/home/claude/work/shots}; mkdir -p "$OUT"; cd "$(dirname "$0")" && node shot.js "$OUT/_$n" "$@" > "$OUT/_$n.log" 2>&1; sort "$OUT/_$n.log" | uniq -c | sort -rn | head -${LINES_MAX:-10} | cut -c1-600; rm -f "$OUT/_$n.log"
cd "$OUT" || exit 1; if [ $# -gt 1 ]; then montage $(ls _$n-*.png | sort -V | head -$#) -tile ${c}x -geometry +2+2 -background '#222' $n.png; else cp _$n.png $n.png; fi; [ -n "$FIT" ] && mogrify -resize ${FIT}x $n.png; rm -f _$n-*.png _$n.png; true
