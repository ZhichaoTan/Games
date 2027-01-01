/* The animals' own constellations, for the Galaxy coat (星河, coat 'd'): above the back, in the lobby's sky, on the ball and on the certificate.
   Each is [Chinese name, English name, stars, lines]. stars: "x y size" in hundredths, x to the right, y up, size 1 to 3; lines: runs of letters, a = the first star. In the order of TT.ANIMALS, as on the sheets with the faces. */
(function (g) {
  'use strict';
  const TT = g.TT, S = TT.STARS = {
    pig: ['小猪座', 'The Piglet', '-68 92 3,-26 52 1,26 52 1,68 92 3,84 6 2,46 -62 1,-46 -62 1,-84 6 2,-22 -16 2,22 -16 2', 'habcdefgh ij'],
    shiba: ['柴犬座', 'The Shiba', '-98 30 2,-62 58 1,-46 96 3,-24 46 1,30 28 1,54 74 2,92 78 1,84 34 3,44 -10 1,52 -78 2,-32 -78 2,-50 -8 1', 'abcdefghe eij dlk la'],
    corgi: ['柯基座', 'The Corgi', '-100 22 2,-72 48 1,-70 98 3,-40 54 1,-14 96 3,-14 30 1,62 28 1,94 6 3,64 -56 2,-28 -58 2,-52 -10 1', 'abcdefghi akj kf'],
    cat: ['小猫座', 'The Kitten', '-66 96 3,-54 50 1,-24 70 1,2 94 3,2 44 1,34 -12 1,40 -76 2,82 -66 1,98 -20 2,78 14 3,-42 -78 2,-36 4 1', 'abcdefghij blkg'],
    bunny: ['兔子座', 'The Bunny', '-52 100 3,-24 24 1,24 24 1,52 100 3,72 -20 2,36 -80 1,-36 -80 1,-72 -20 2,-54 26 1,54 26 1,0 -34 2', 'iabcdjefghi'],
    lamb: ['小羊座', 'The Lamb', '-98 14 2,-72 48 1,-36 40 1,-10 78 2,34 82 3,70 52 1,92 10 2,60 -28 1,10 -32 1,-34 -20 1,-74 -14 1,-16 -84 2,52 -84 2', 'abcdefghijc jka il hm'],
    capybara: ['水豚座', 'The Capybara', '-100 30 2,-92 -8 1,-58 -16 1,-44 58 1,-32 80 2,-14 46 1,56 44 1,92 6 2,74 -74 2,-30 -74 2,-66 98 3', 'abcj adefghi'],
    redpanda: ['小熊猫座', 'The Red Panda', '-82 92 3,-34 60 1,34 60 1,82 92 3,96 4 2,46 -48 1,0 -78 2,-46 -48 1,-96 4 2,-34 18 2,34 18 2,0 -26 1', 'iabcdefghi jh kf'],
    fox: ['狐狸座', 'The Fox', '-84 96 3,-30 38 1,30 38 1,84 96 3,94 0 2,40 -34 1,0 -90 3,-40 -34 1,-94 0 2,0 -22 1', 'iabcdefghi hjf jg'],
    duckling: ['小鸭座', 'The Duckling', '-100 40 3,-66 52 1,-54 86 2,-18 86 2,-8 42 1,36 10 1,96 46 3,64 -46 1,4 -72 2,-46 -44 1,-50 6 1', 'abcdefghijkb'],
    hedgehog: ['刺猬座', 'The Hedgehog', '-100 -36 3,-66 6 1,-62 54 2,-34 34 1,-12 88 3,10 44 1,46 86 2,52 34 1,92 44 2,74 -8 1,98 -44 2,46 -62 1,-36 -62 1', 'abcdefghijklma'],
    panda: ['熊猫座', 'The Panda', '-78 80 3,-38 70 1,38 70 1,78 80 3,92 2 2,48 -66 1,-48 -66 1,-92 2 2,-34 12 2,34 12 2,0 -22 1', 'habcdefgh ikj'],
    otter: ['水獭座', 'The Otter', '-100 44 2,-72 74 3,-40 52 1,-2 28 1,42 26 1,74 -12 1,100 -70 3,34 -28 1,28 -74 2,-34 -72 2,-46 -8 1,-80 16 1', 'abcdefghkla hi kj'],
    penguin: ['企鹅座', 'The Penguin', '0 100 3,-36 62 1,-44 18 1,-92 -40 2,-42 -58 1,-26 -96 2,26 -96 2,42 -58 1,92 -40 2,44 18 1,36 62 1,0 34 2', 'abcdefghijka blk'],
    deer: ['小鹿座', 'The Fawn', '-96 52 2,-58 44 1,-64 98 3,-18 6 1,18 6 1,58 44 1,96 52 2,64 98 3,38 -34 2,0 -92 2,-38 -34 2', 'abc bdkjief fg fh de'],
    croc: ['小鳄座', 'The Croc', '-100 4 2,-52 16 1,-36 46 3,-16 14 1,4 40 2,22 10 1,44 34 2,62 0 1,98 -34 3,40 -24 1,46 -64 2,-14 -26 1,-20 -64 2,-60 -20 1', 'abcdefghijlna jk lm'],
    tiger: ['老虎座', 'The Tiger', '-72 94 3,-38 66 1,38 66 1,72 94 3,94 -6 2,44 -78 1,-44 -78 1,-94 -6 2,-24 40 1,24 40 1,-18 12 1,18 12 1,-28 -18 1,28 -18 1,0 40 2,0 -18 2', 'habcdefgh ioj kl mpn op'],
    elephant: ['小象座', 'The Little Elephant', '-98 -62 3,-90 -10 1,-62 42 2,-22 78 2,6 34 1,-24 -6 1,58 56 2,92 8 1,72 -78 2,-2 -78 2', 'abcdefc dghi ej'],
    koala: ['考拉座', 'The Koala', '-60 56 1,-98 78 2,-94 28 1,-62 0 1,-34 -66 2,34 -66 2,62 0 1,94 28 1,98 78 2,60 56 1,0 78 2,0 14 3,0 -20 2', 'abcdefghijka lm'],
    kangaroo: ['袋鼠座', 'The Kangaroo', '-92 56 2,-60 72 1,-44 100 3,-34 52 1,4 4 1,24 -48 2,70 -76 1,100 -58 3,-14 -78 1,-62 -86 2,-28 -14 1,-66 -6 2', 'abcdefgh fij dkl kf'],
    squirrel: ['松鼠座', 'The Squirrel', '-96 28 2,-66 56 1,-54 92 3,-40 44 1,-30 -10 1,-64 -20 2,-10 -74 2,34 -56 1,62 4 2,86 56 1,52 92 3,20 62 1,30 24 2', 'abcdehijklm ef egh'],
    calf: ['小牛座', 'The Calf', '-46 98 2,-28 58 1,28 58 1,46 98 2,-98 42 3,98 42 3,-46 14 1,46 14 1,-34 -56 1,34 -56 1,0 -82 2', 'abcd begikjhfc'],
    hamster: ['仓鼠座', 'The Hamster', '-62 82 2,-34 58 1,34 58 1,62 82 2,92 -2 3,52 -76 1,-52 -76 1,-92 -2 3,-22 -30 1,0 -8 2,22 -30 1,0 -52 2', 'habcdefgh ijkli'],
  };
  for (const k in S) { const [zh, en, n, l] = S[k]; S[k] = { zh, en, n: n.split(',').map(q => q.split(' ').map((v, i) => i < 2 ? v / 100 : +v)), l: [] }; for (const r of l.split(' ')) for (let i = 1; i < r.length; i++) S[k].l.push([r.charCodeAt(i - 1) - 97, r.charCodeAt(i) - 97]); }
  /* the constellation of an animal as a drawing: the lines first, then the stars light up one after the other */
  let gid = 0; TT.starArt = kind => {
    const S = TT.STARS[kind], id = 'gxg' + ++gid, f = v => v.toFixed(3), n = S.n.length, spark = (x, y, r) => `M${f(x)} ${f(y - r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + r)}Q${f(x)} ${f(y)} ${f(x - r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y - r)}Z`;
    return `<svg viewBox="-1.25 -1.2 2.5 2.4" aria-hidden="true" class="gxs"><defs><radialGradient id="${id}"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".18" stop-color="#cfd4ff" stop-opacity=".55"/><stop offset="1" stop-color="#8f7bff" stop-opacity="0"/></radialGradient></defs>` + S.l.map(([a, b], i) => `<path class="gl" style="--i:${i}" pathLength="1" d="M${f(S.n[a][0])} ${f(-S.n[a][1])}L${f(S.n[b][0])} ${f(-S.n[b][1])}"/>`).join('') + S.n.map(([x, y, s], i) => `<g class="gs" style="--i:${i / n * 10 | 0};transform-origin:${f(x)}px ${f(-y)}px"><circle cx="${f(x)}" cy="${f(-y)}" r="${f(.07 + s * .045)}" fill="url(#${id})"/><path d="${spark(x, -y, .035 + s * .032)}"/></g>`).join('') + '</svg>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
