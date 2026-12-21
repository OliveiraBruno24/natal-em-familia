// Convidados votam; o dono liga ou desliga a democracia. PEER_DIR = pasta com node_modules/peer
const { servir } = require('./ferramentas'), assert = require('assert');
(async () => {
  require(process.env.PEER_DIR + '/node_modules/peer').PeerServer({ port: 9125, host: '127.0.0.1', path: '/' });
  const { chromium } = require('playwright'), s = await servir(), b = await chromium.launch(), erros = [];
  const abre = async (uid, h = '') => { const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }); await c.route(/fonts\./, r => r.abort()); const p = await c.newPage(); p.on('pageerror', e => erros.push(uid + ' ' + e.message)); await p.goto(s.url + '?broker=9125&uid=' + uid + h); if (uid !== 'tela') await p.fill('#nome', uid); return p };
  const a = await abre('ana'); await a.tap('#criar'); const cod = (await a.textContent('.cod')).trim();
  const x = await abre('bia', '#' + cod), y = await abre('caio', '#' + cod); await x.tap('#ir'); await y.tap('#ir'); const t = await abre('tela'); await t.fill('#cod', cod); await t.tap('#tv');
  await a.waitForFunction(() => Natal._estado().jogadores.length === 3 && Natal._estado().temTV);
  const votos = n => a.waitForFunction(n => Object.keys(Natal._estado().votos).length === n, n);
  assert.equal(await x.locator('.jogos button').count(), await a.locator('.jogos button').count());
  await x.tap('[data-j=pescaria]'); await y.tap('[data-j=pescaria]'); await votos(2); await a.waitForSelector('[data-j=pescaria] .voto:text("2")');
  await y.tap('[data-j=pescaria]'); await votos(1); await y.tap('[data-j=embrulho]'); await votos(2); // desfaz e troca
  await a.tap('#demo'); await x.waitForSelector('text=Democracia ligada'); await a.tap('[data-j=embrulho]'); await votos(3); assert.equal(await a.evaluate(() => Natal._estado().fase), 'sala');
  await t.waitForSelector('text=Votação'); await a.screenshot({ path: process.env.OUT + '/voto-dono.png', fullPage: true }); await x.locator('[data-j=embrulho]').scrollIntoViewIfNeeded(); await x.screenshot({ path: process.env.OUT + '/voto-convidado.png' });
  await a.tap('#urna'); await x.waitForSelector('#ok'); assert.equal(await x.evaluate(() => Natal._estado().jogo), 'embrulho');
  await a.tap('#volta'); await a.tap('#demo'); await a.tap('[data-j=oficina-do-treno]'); await x.waitForFunction(() => Natal._estado().jogo === 'oficina-do-treno'); // sem democracia o dono decide
  assert.deepEqual(erros, []); console.log('VOTACAO OK'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1) });
