// 12 celulares + telão na mesma sala, passando por vários jogos. PEER_DIR = pasta com node_modules/peer; JOGOS = ids separados por vírgula
const { servir } = require('./ferramentas'), assert = require('assert');
(async () => {
  const t0 = Date.now(), seg = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
  require(process.env.PEER_DIR + '/node_modules/peer').PeerServer({ port: 9126, host: '127.0.0.1', path: '/' });
  const { chromium } = require('playwright'), s = await servir(), b = await chromium.launch(), erros = [], N = 12;
  const abre = async (uid, h = '') => { const c = await b.newContext({ viewport: uid === 'tela' ? { width: 1280, height: 720 } : { width: 360, height: 640 }, hasTouch: true, isMobile: uid !== 'tela' }); await c.route(/fonts\./, r => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => erros.push(uid + ' ' + e.message)); await p.goto(s.url + '?broker=9126&uid=' + uid + h); if (uid !== 'tela') await p.fill('#nome', uid); return p };
  const dono = await abre('p1'); await dono.click('#criar'); const cod = (await dono.textContent('.cod')).trim();
  const outros = await Promise.all(Array.from({ length: N - 1 }, (_, i) => abre('p' + (i + 2), '#' + cod))); await Promise.all(outros.map(p => p.click('#ir')));
  const tv = await abre('tela'); await tv.fill('#cod', cod); await tv.click('#tv');
  await dono.waitForFunction(n => Natal._estado().jogadores.length === n && Natal._estado().temTV, N); console.log('12 + telão na sala', seg());
  assert.equal(new Set(await dono.evaluate(() => Natal._estado().jogadores.map(j => j.n))).size, N);
  const todos = [dono, ...outros];
  for (const id of process.env.JOGOS.split(',')) {
    await dono.evaluate(id => document.querySelector(`[data-j="${id}"]`).click(), id); await Promise.all(todos.map(p => p.evaluate(() => new Promise(r => { const i = setInterval(() => { const b = document.querySelector('#ok'); if (b) { clearInterval(i); b.click(); r() } }, 50) }))));
    await dono.waitForFunction(n => Natal._estado().prontos.length === n, N); await dono.evaluate(() => document.querySelector('#vai').click());
    await Promise.all([...todos, tv].map(p => p.waitForFunction(() => Natal._estado().fase === 'jogo' && document.querySelector('#palco') && !document.querySelector('.conta')))); await dono.waitForTimeout(2500);
    assert.equal(await dono.evaluate(() => Natal._estado().jogadores.filter(j => j.on).length), N, 'alguém caiu em ' + id);
    await tv.screenshot({ path: `${process.env.OUT}/reg/tv-${id}.png` }); await outros[3].screenshot({ path: `${process.env.OUT}/reg/12-${id}.png` });
    await dono.evaluate(() => document.querySelector('#acaba').click()); await outros[5].waitForFunction(() => Natal._estado().fase === 'fim'); await dono.waitForSelector('#prox:not([disabled])'); await dono.evaluate(() => document.querySelector('#prox').click()); await dono.waitForSelector('.jogos'); console.log(id, 'ok', seg());
  }
  assert.deepEqual(erros, []); console.log('FESTA OK', seg()); process.exit(0);
})().catch(e => { console.error(e); process.exit(1) });
