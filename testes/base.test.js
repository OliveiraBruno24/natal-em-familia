// Sala com 3 celulares usando um servidor PeerJS local. PEER_DIR = pasta com node_modules/peer
const { servir } = require('./ferramentas'), assert = require('assert');
(async () => {
  const { PeerServer } = require(process.env.PEER_DIR + '/node_modules/peer'); const ps = PeerServer({ port: 9123, host: '127.0.0.1', path: '/' });
  const { chromium } = require('playwright'), s = await servir(), b = await chromium.launch(), ps2 = [], erros = [];
  const jogo = `Natal.registrar({id:'teste',nome:'Teste',resumo:'t',regras:['a'],duracao:6,montar(c){window.C=c;window.R=[];c.ouvir('x',(d,j)=>R.push([d,j.nome]))},largar(c){window.L=1;window.A=c.aleatorio()}})`;
  const abre = async (uid, h = '') => { const c = await b.newContext({ viewport: { width: 390, height: 780 } }); await c.route(/fonts\./, r => r.abort()); await c.route(/pescaria\.js/, r => r.fulfill({ contentType: 'text/javascript', body: jogo })); const p = await c.newPage(); p.on('pageerror', e => erros.push(uid + ' ' + e.message)); await p.goto(s.url + '?broker=9123&uid=' + uid + h); await p.fill('#nome', uid); ps2.push(p); return p };
  const a = await abre('ana'); await a.click('#criar'); await a.waitForSelector('.cod'); const cod = (await a.textContent('.cod')).trim();
  const x = await abre('bia', '#' + cod), y = await abre('<i>cai'); await x.click('#ir'); await y.fill('#cod', cod.toLowerCase()); await y.click('#ir');
  await a.waitForFunction(() => Natal._estado().jogadores.length === 3); await a.screenshot({ path: process.env.OUT + '/sala.png' });
  const t = await b.newContext({ viewport: { width: 1280, height: 720 } }).then(c => c.newPage()); t.on('pageerror', e => erros.push('tv ' + e.message)); await t.route(/fonts\./, r => r.abort()); await t.route(/pescaria\.js/, r => r.fulfill({ contentType: 'text/javascript', body: jogo }));
  await t.goto(s.url + '?broker=9123&uid=tela'); await t.fill('#cod', cod); await t.click('#tv'); await t.waitForSelector('.tv .cod'); await a.waitForFunction(() => Natal._estado().temTV); assert.equal(await a.evaluate(() => Natal._estado().jogadores.length), 3); await t.screenshot({ path: process.env.OUT + '/tv.png' });
  await a.click('[data-j=teste]'); for (const p of ps2) await p.click('#ok'); await a.waitForFunction(() => Natal._estado().prontos.length === 3); await a.click('#vai');
  for (const p of ps2) await p.waitForFunction(() => window.L);
  assert.equal(new Set(await Promise.all(ps2.map(p => p.evaluate(() => A)))).size, 1);
  await x.evaluate(() => { C.enviar('x', 7); C.somar(50) }); await y.evaluate(() => C.enviar('x', 9, 'bia')); await a.evaluate(() => C.somar(20)); await a.waitForTimeout(1200); assert.match(await t.textContent('.tv .rank'), /bia50/);
  assert.deepEqual(await a.evaluate(() => R), [[7, 'bia']]); assert.deepEqual(await x.evaluate(() => R), [[9, '<i>cai']]); assert.deepEqual(await y.evaluate(() => R), [[7, 'bia']]);
  // bia cai e volta com o mesmo número e pontos
  const n = await x.evaluate(() => C.eu.n); await x.reload(); await x.click('#ir'); await x.waitForFunction(() => window.C); assert.equal(await x.evaluate(() => C.eu.n), n); assert.equal(await x.evaluate(() => C.pontos()), 50);
  await y.waitForSelector('text=venceu', { timeout: 15000 }); await y.screenshot({ path: process.env.OUT + '/fim.png' }); assert.deepEqual(await y.evaluate(() => Natal._estado().estrelas), { bia: 3, ana: 2 });
  await a.click('#prox'); await y.waitForSelector('.cod'); assert.deepEqual(erros, []); console.log('BASE OK'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1) });
