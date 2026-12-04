// Does the page show the end of a hand as it happened? The showdown scenes of scenes.js are played on the page, and what
// it shows is read back: the crown is on the players who won a pot and on nobody else; my two cards are framed when I won
// and dimmed when I lost at a showdown; the banner names the winner and the size of the pot; every chip count is the one
// in the view; the win sound plays when I won, the losing one when I lost.
// Three scenes are an all-in that is only partly called (refund, refund2, refund3). The engine gives the part that nobody
// called back as a side pot that its owner "wins". The page must not show that as a win: no crown and no win sound for
// it. When its owner lost the hand, the banner leaves it out and the controls say that the chips are returned; when he
// won the hand, his line counts it in, as the pot on the table did. The History tab calls it returned chips both times.
//   python3 -m http.server 8765 --bind 127.0.0.1 (repo root)        node poker/dev/showdown.js
const { chromium } = require('playwright');
const U = process.env.URL || 'http://127.0.0.1:8765/poker/';
const fmt = n => n.toLocaleString('en-US');
(async () => {
  const b = await chromium.launch(); let fails = 0, checks = 0; const errs = [];
  for (const lang of ['zh', 'en']) {
    const SC = require('./scenes.js')(lang);
    const c = await b.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
    await c.addInitScript(`try { localStorage.setItem('mh_lang', ${JSON.stringify(JSON.stringify(lang))}); } catch (e) {}`);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(U); await p.waitForTimeout(400);
    await p.evaluate(() => { window.__snd = []; for (const k of ['win', 'bigwin', 'lose']) { const f = PkSnd[k]; PkSnd[k] = (...a) => { window.__snd.push(k); return f.apply(PkSnd, a); }; } });
    for (const name of ['show', 'royal', 'lose', 'fold', 'refund', 'refund2', 'refund3']) for (const n of [2, 6, 9]) {
      const [a, d] = SC[name](n), rs = d.hand.results, me = d.players.find(q => q.seat === d.me.seat), who = s => d.players.find(q => q.seat === s);
      // the pots somebody won; in the refund scenes the second pot is only chips coming back (lone: to a player who lost)
      const back = name.startsWith('refund') ? rs[1] : null, real = back ? rs.slice(0, 1) : rs, lone = !!back && !real[0].winners.includes(back.winners[0]);
      const winners = [...new Set(real.flatMap(r => r.winners))], iWon = winners.includes(me.seat), showdown = rs.some(r => r.cat >= 0);
      await p.evaluate(v => { window.__snd.length = 0; PKAPP.demo(v); window.dispatchEvent(new Event('resize')); }, a); await p.waitForTimeout(500);
      await p.evaluate(v => PKAPP.demo(v), d); await p.waitForTimeout(2900);
      const g = await p.evaluate(() => {
        const bn = document.querySelector('#banner'), tiny = bn.classList.contains('tiny'), res = document.querySelector('#dock .res'), note = document.querySelector('#dock .rnote');
        return { crowns: [...document.querySelectorAll('.seat.win .nm')].map(e => e.lastChild.textContent).sort(), mine: [...document.querySelectorAll('#mine .card')].map(e => e.classList.contains('hi') ? 'hi' : e.classList.contains('dim') ? 'dim' : '-').join(' '),
          banner: (tiny ? (res ? res.innerText : '') : bn.innerText).replace(/\s+/g, ' ').trim(), note: note ? note.textContent : '', snd: window.__snd.join(' '),
          stacks: Object.fromEntries([...document.querySelectorAll('.seat')].map(e => [e.querySelector('.nm').lastChild.textContent, e.querySelector('.stk b').textContent])) };
      });
      const at = `${lang} ${name}(${n}):`, bad = [];
      const ok = (cond, msg) => { checks++; if (!cond) bad.push(msg); };
      ok(g.crowns.join() === winners.map(s => who(s).name).sort().join(), `the crown is on [${g.crowns.join()}], the winners are [${winners.map(s => who(s).name).join()}]`);
      ok(g.mine === (iWon && me.best ? g.mine.includes('hi') && !g.mine.includes('dim') ? g.mine : 'framed' : showdown && me.best ? 'dim dim' : '- -'), `my cards are "${g.mine}" and I ${iWon ? 'won' : showdown && me.best ? 'lost at the showdown' : 'did not show'}`);
      const pot = real[0].amount + (back && !lone ? back.amount : 0);
      ok(g.banner.includes(fmt(pot)) && (iWon || g.banner.includes(who(real[0].winners[0]).name)), `the banner says "${g.banner}", and ${who(real[0].winners[0]).name} gets ${fmt(pot)}`);
      ok(d.players.every(q => g.stacks[q.name] === fmt(q.chips)), 'a chip count on a plate is not the one in the view: ' + JSON.stringify(g.stacks));
      ok(iWon ? /win/.test(g.snd) && !/lose/.test(g.snd) : me.best ? g.snd === 'lose' : !/win/.test(g.snd), `the sounds were "${g.snd}" and I ${iWon ? 'won' : 'did not win'}`);
      if (back) {
        const mineBack = back.winners[0] === me.seat;
        if (lone) {
          ok(g.note.includes(fmt(back.amount)) && (mineBack || g.note.includes(who(back.winners[0]).name)), `the controls say "${g.note}" about the ${fmt(back.amount)} that come back to ${who(back.winners[0]).name}`);
          ok(!g.banner.includes(fmt(back.amount)) && !g.banner.includes(fmt(real[0].amount + back.amount)), `the banner counts the returned chips: "${g.banner}"`);
        } else ok(!g.note && !g.banner.includes(' ' + fmt(back.amount)), `the winner's own chips come back: the controls say "${g.note}", the banner "${g.banner}"`);
        // the History tab: the returned chips are not a pot that was won
        await p.click('#btnMenu'); await p.waitForTimeout(350); await p.click('#mTabs [data-mt="log"]'); await p.waitForTimeout(350);
        const log = await p.evaluate(() => document.querySelector('#sheet').innerText.replace(/\s+/g, ' '));
        ok(new RegExp((lang === 'zh' ? '退回给' + who(back.winners[0]).name + ' ' : '') + fmt(back.amount) + (lang === 'zh' ? '' : ' returned to ' + who(back.winners[0]).name)).test(log) && !new RegExp((lang === 'zh' ? '赢得 ' : 'wins ') + fmt(back.amount)).test(log), `the History tab says: ${log.slice(-160)}`);
        await p.keyboard.press('Escape'); await p.waitForTimeout(350);
      } else ok(!g.note, `the controls say "${g.note}" and no chips came back`);
      if (bad.length) { fails += bad.length; console.log(at + '\n  ' + bad.join('\n  ')); }
    }
    await c.close();
  }
  console.log(`${checks} checks, ${fails ? fails + ' FAILED' : 'all passed'}` + (errs.length ? '\nPAGE ERRORS\n' + [...new Set(errs)].join('\n') : ', no page errors'));
  await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
