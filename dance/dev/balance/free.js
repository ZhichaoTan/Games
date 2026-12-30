/* The computer players of free play against people: how often does each kind of person beat them?  node dance/dev/balance/free.js [tries]
   Three rivals as on the song screen (skill, +.3, -.4). Wins in % of: first place / better than the one in the middle. */
const DN = require('../../tests/load.js'), P = require('./person.js')(DN), N = +process.argv[2] || 6, WHO = [['slow', 5], ['usual', 5], ['usual', 40], ['quick', 40], ['quick', 200]];
DN.lang = 'en'; const names = ['0 Rookie', '1 Beginner', '2 Steady', '3 Sharp', '4 Star', '5 Legend'], list = DN.SONGS.filter((s, i) => i % 3 === 0);
for (const lv of [0, 1, 2]) for (const mode of DN.Chart.MODES) {
  console.log(`\n${mode} ${['easy', 'normal', 'hard'][lv]}`.padEnd(18) + WHO.map(w => w.join(' ').padStart(11)).join(''));
  names.forEach((nm, sk) => { let o = nm.padEnd(17); const bots = {};
    for (const w of WHO) { let a = 0, b = 0, n = 0; for (const s of list) { const c = DN.Chart.make(s, mode, lv); for (let i = 0; i < N; i++) { const B = bots[s.id + i] = bots[s.id + i] || [0, .3, -.4].map((d, k) => DN.Bot.run(c, DN.clamp(sk + d, 0, 5), i + ':' + k).score).sort((x, y) => y - x), me = P.play(c, P.person(...w), i).score; n++; if (me > B[0]) a++; if (me > B[1]) b++; } } o += `${Math.round(a / n * 100)}/${Math.round(b / n * 100)}`.padStart(11); }
    console.log(o); });
}
