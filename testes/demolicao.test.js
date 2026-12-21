// Demolição: partida em treino por toques, física quieta, medidas de quadro e nevasca entre 2 celulares.
// Uso: OUT=pasta PEER_DIR=pasta-com-peer node testes/demolicao.test.js [solo|rede]
const { abrir, servir } = require('./ferramentas'), assert = require('assert');
const OUT = process.env.OUT || require('os').tmpdir(), so = process.argv[2];
const E = 'document.getElementById("palco")._demolicao';

async function solo() {
  const { p, erros, fechar } = await abrir('demolicao', { espera: 1500 });
  await p.touchscreen.tap(200, 400); assert.equal(await p.evaluate(E + '.usadas'), 0, 'toque na contagem não vale');
  await p.waitForTimeout(2800); await p.screenshot({ path: OUT + '/inicio.png' });

  // cada construção acordada sem ninguém mexer: não cai nada e volta a dormir
  const quietas = await p.evaluate(`(() => { const e = ${E}, m = e.mundo, r = []; m.dormindo = false; let n = 0; const x = m.blocos.map(b => b.x);
    while (!m.dormindo && n++ < 1200) m.passo(); r.push([n, Math.max(...m.blocos.map((b, i) => Math.abs(b.x - x[i])))]); return r })()`);
  console.log('passos até dormir e maior desvio', JSON.stringify(quietas)); assert(quietas[0][0] < 1200 && quietas[0][1] < 3);

  await p.evaluate(`(() => { window.Q = []; window.D = []; let u = performance.now(); const f = t => { D.push(t - u); u = t; const e = document.getElementById('palco'); if (!e) return; Q.push(e._demolicao.custo); requestAnimationFrame(f) }; requestAnimationFrame(f) })()`);
  let fotos = 0, antes = 0; const ini = Date.now();
  while (Date.now() - ini < 38000) {
    const s = await p.evaluate(`(() => { const e = ${E}, q = e.pendulo(); return { ok: e.pronta && q.vx > 0 && q.x < 100 && q.x > 45 && e.mundo.bolas.length === 0, n: e.obra } })()`);
    if (s.ok) { await p.touchscreen.tap(200, 500); if (fotos < 12) { await p.waitForTimeout(260 + fotos * 60); await p.screenshot({ path: `${OUT}/jogo${fotos++}.png` }) } }
    await p.waitForTimeout(25);
  }
  const f = await p.evaluate(`({ obra: ${E}.obra, pts: +document.getElementById('pts').textContent, Q: Q.sort((a, b) => a - b), D: D.sort((a, b) => a - b) })`);
  const pc = (l, q) => l[l.length * q | 0].toFixed(1);
  console.log('construções passadas', f.obra, 'pontos', f.pts, '| trabalho por quadro ms: mediana', pc(f.Q, .5), 'p95', pc(f.Q, .95), 'p99', pc(f.Q, .99), '| intervalo ms: mediana', pc(f.D, .5), 'p95', pc(f.D, .95));
  assert(f.obra >= 2 && f.pts > antes);
  await p.waitForTimeout(5000); assert.equal(await p.evaluate(E + '.mundo.dormindo'), true, 'parada quando ninguém joga');
  const pts = f.pts; await p.waitForSelector('text=Fim do treino', { timeout: 40000 }); assert(+(await p.textContent('.rank b')) >= pts);
  assert.deepEqual(erros, []); await fechar();
}

async function rede() {
  const { PeerServer } = require(process.env.PEER_DIR + '/node_modules/peer'); PeerServer({ port: 9191, host: '127.0.0.1', path: '/' });
  const { chromium } = require('playwright'), s = await servir(), b = await chromium.launch(), erros = [];
  const abre = async (uid, viewport) => { const c = await b.newContext({ viewport, hasTouch: true, isMobile: true }); await c.route(/fonts\./, r => r.abort()); const p = await c.newPage(); p.on('pageerror', e => erros.push(uid + ' ' + e.message)); await p.goto(s.url + '?broker=9191&uid=' + uid); await p.fill('#nome', uid); return p };
  const a = await abre('ana', { width: 390, height: 780 }), x = await abre('bia', { width: 360, height: 640 });
  await a.click('#criar'); await a.waitForSelector('.cod'); const cod = (await a.textContent('.cod')).trim(); await x.fill('#cod', cod); await x.click('#ir');
  await a.waitForFunction(() => Natal._estado().jogadores.length === 2); await a.click('[data-j=demolicao]'); for (const p of [a, x]) await p.click('#ok');
  await a.waitForFunction(() => Natal._estado().prontos.length === 2); await a.click('#vai'); await a.waitForTimeout(4200);
  const lista = p => p.evaluate(`JSON.stringify(${E}.obras)`); assert.equal(await lista(a), await lista(x), 'mesma sequência');
  // uma bola por toque; o teste só garante que a construção inteira caia com ela
  const umaBola = async () => { await a.waitForFunction(E + '.pronta && ' + E + '.usadas === 0'); await a.touchscreen.tap(200, 400); await a.evaluate(E + '.mundo.blocos.forEach(b => { b.x0 += 99 })') };
  await umaBola(); await x.waitForFunction(E + '.nevasca === "ana"', null, { timeout: 5000 }); await x.waitForTimeout(700); await x.screenshot({ path: OUT + '/nevasca.png' }); await a.screenshot({ path: OUT + '/mandou.png' });
  await x.touchscreen.tap(180, 400); assert.equal(await x.evaluate(E + '.usadas'), 1, 'dá para jogar durante a nevasca');
  const t1 = await a.evaluate(E + '.enviada'); await a.waitForTimeout(1200); await umaBola(); await a.waitForTimeout(500); assert.equal(await a.evaluate(E + '.enviada'), t1, 'uma a cada 8 s');
  await x.waitForTimeout(1500); assert.equal(await x.evaluate(E + '.nevasca'), '');
  await x.reload(); await x.fill('#cod', cod); await x.click('#ir'); await x.waitForFunction('window.palco && ' + E); await x.waitForTimeout(1200); await x.screenshot({ path: OUT + '/voltou.png' });
  await a.click('#acaba'); await x.waitForSelector('text=Aguarde'); assert.deepEqual(erros, []); await b.close(); s.fechar();
}
(async () => { if (so !== 'rede') await solo(); if (so !== 'solo') await rede(); console.log('DEMOLIÇÃO OK'); process.exit(0) })().catch(e => { console.error(e); process.exit(1) });
