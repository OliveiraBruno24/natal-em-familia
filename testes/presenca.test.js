// Quem fecha a página ou fica mudo sai da conta, e a rodada acaba sem esperar. PEER_DIR = pasta com node_modules/peer
const { servir } = require('./ferramentas'), assert = require('assert');
(async () => {
  require(process.env.PEER_DIR + '/node_modules/peer').PeerServer({ port: 9124, host: '127.0.0.1', path: '/' });
  const { chromium } = require('playwright'), s = await servir(), b = await chromium.launch(), erros = [];
  const jogo = `Natal.registrar({id:'teste',nome:'Teste',resumo:'t',regras:['a'],duracao:120,montar(c){window.C=c},largar(){window.L=1}})`;
  const abre = async (uid, h = '') => { const c = await b.newContext(); await c.route(/fonts\./, r => r.abort()); await c.route(/pescaria\.js/, r => r.fulfill({ contentType: 'text/javascript', body: jogo })); const p = await c.newPage(); p.on('pageerror', e => erros.push(uid + ' ' + e.message)); await p.goto(s.url + '?broker=9124&uid=' + uid + h); await p.fill('#nome', uid); return p };
  const a = await abre('ana'); await a.click('#criar'); const cod = (await a.textContent('.cod')).trim();
  const [x, y, z] = [await abre('bia', '#' + cod), await abre('caio', '#' + cod), await abre('duda', '#' + cod)]; for (const p of [x, y, z]) await p.click('#ir');
  await a.waitForFunction(() => Natal._estado().jogadores.length === 4); const on = () => a.evaluate(() => Natal._estado().jogadores.filter(j => j.on).map(j => j.uid).sort().join());
  await a.click('[data-j=teste]'); for (const p of [a, x, y, z]) await p.click('#ok'); await a.click('#vai'); for (const p of [a, x, y, z]) await p.waitForFunction(() => window.L);
  await x.close({ runBeforeUnload: false }); await z.evaluate(() => { const f = Date.now() + 14000; while (Date.now() < f); }).then(() => 0, () => 0); // bia fecha; duda trava 14 s
  assert.equal((await on()).includes('bia'), false, 'bia saiu'); await a.waitForFunction(() => Natal._estado().jogadores.find(j => j.uid === 'duda').on, null, { timeout: 15000 }); // e volta
  await a.evaluate(() => C.terminar()); await y.evaluate(() => C.terminar()); await z.evaluate(() => C.terminar());
  await y.waitForSelector('text=Empate', { timeout: 5000 }); assert.deepEqual(erros, []); console.log('PRESENCA OK'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1) });
