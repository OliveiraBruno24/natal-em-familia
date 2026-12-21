// Grafite: 2 celulares + telão numa rodada curta. PEER_DIR = pasta com node_modules/peer; OUT = pasta das imagens
const { servir } = require('./ferramentas'), assert = require('assert'), fs = require('fs'), path = require('path');
(async () => {
  const PORTA = 9171, OUT = process.env.OUT || '/tmp', { PeerServer } = require(process.env.PEER_DIR + '/node_modules/peer'); PeerServer({ port: PORTA, host: '127.0.0.1', path: '/' });
  const { chromium } = require('playwright'), s = await servir(), erros = [], b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const jogo = fs.readFileSync(path.join(__dirname, '../jogos/grafite.js'), 'utf8').replace('duracao: 240', 'duracao: 95');
  const abre = async (uid, viewport, h = '') => { const c = await b.newContext({ viewport, hasTouch: true }); await c.route(/fonts\./, r => r.abort()); await c.route(/grafite\.js/, r => r.fulfill({ contentType: 'text/javascript', body: jogo })); const p = await c.newPage(); p.on('pageerror', e => erros.push(uid + ' ' + e.message)); await p.goto(s.url + '?broker=' + PORTA + '&uid=' + uid + h); return p };
  const foto = (p, n) => p.screenshot({ path: `${OUT}/rede-${n}.png` }), G = f => `(() => { const g = document.querySelector('#palco').grafite; return ${f} })()`;
  const a = await abre('ana', { width: 390, height: 780 }); await a.fill('#nome', 'Ana'); await a.click('#criar'); await a.waitForSelector('.cod'); const cod = (await a.textContent('.cod')).trim();
  const x = await abre('beto', { width: 360, height: 640 }, '#' + cod); await x.fill('#nome', 'Beto'); await x.click('#ir'); await a.waitForFunction(() => Natal._estado().jogadores.length === 2);
  const t = await abre('tela', { width: 1280, height: 720 }); await t.fill('#cod', cod); await t.click('#tv'); await a.waitForFunction(() => Natal._estado().temTV);
  await a.click('[data-j=grafite]'); for (const p of [a, x]) await p.click('#ok'); await a.waitForFunction(() => Natal._estado().prontos.length === 2); await a.click('#vai');
  await a.waitForFunction(() => document.querySelector('#palco') && document.querySelector('#palco').grafite && !document.querySelector('.conta'));

  // câmera negada: cai na parede virtual; a mira segue a pose que o teste escolhe
  const pintar = (p, cor, pontos) => p.evaluate(async ([cor, pontos]) => {
    const toca = (s, t) => { const e = typeof s === 'string' ? document.querySelector(s) : s; e.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1 })) }, v = document.querySelector('#palco').grafite.vista;
    document.querySelectorAll('.gf-cores button')[cor].dispatchEvent(new PointerEvent('pointerdown')); for (let i = 0; i < 8; i++) toca('.gf-lata', 'pointerdown'); [v.x, v.y] = pontos[0]; v.d = 620; await new Promise(r => setTimeout(r, 80)); toca('.gf-spray', 'pointerdown');
    for (let k = 1; k < pontos.length; k++) { const [x0, y0] = pontos[k - 1], [x1, y1] = pontos[k], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 16); for (let i = 1; i <= n; i++) { v.x = x0 + (x1 - x0) * i / n; v.y = y0 + (y1 - y0) * i / n; await new Promise(r => setTimeout(r, 25)) } } toca('.gf-spray', 'pointerup');
  }, [cor, pontos]);
  assert.equal(await a.evaluate(G('g.estado().virtual')), true);
  await Promise.all([pintar(a, 0, [[-900, 300], [-650, -300], [-400, 300]]), pintar(x, 1, [[400, 300], [650, -300], [900, 300], [400, 300]])]);
  await foto(t, 'tv'); await Promise.all([pintar(a, 3, [[-650, -330], [-650, -300]]), pintar(x, 4, [[500, 0], [800, 0]])]); await a.waitForTimeout(1500);
  const resumo = p => p.evaluate(G('[...g.mural.tracos.values()].map(t => [t.i, t.c, t.p.length, t.p.slice(0, 40).join()]).sort().join("|")')), igual = await resumo(a);
  assert.ok(igual.length > 100); assert.equal(await resumo(x), igual); assert.equal(await resumo(t), igual);

  // lado do outro time não pinta
  const antes = await a.evaluate(G('g.mural.tracos.size')); await pintar(a, 0, [[500, 500], [600, 500]]); await foto(a, 'lado'); assert.equal(await a.evaluate(G('g.mural.tracos.size')), antes);
  // desfazer some nos três
  await x.locator('.gf-desfaz').dispatchEvent('pointerdown'); await a.waitForTimeout(900); for (const p of [a, x, t]) assert.equal(await p.evaluate(G('[...g.mural.tracos.values()].filter(t => t.fora).length')), 1);
  const pts = await x.evaluate(() => +document.querySelector('#pts').textContent); assert.ok(pts > 20, 'pontos ' + pts);
  // quem volta no meio recebe o mural
  await x.reload(); await x.fill('#nome', 'Beto'); await x.click('#ir'); await x.waitForFunction(() => document.querySelector('#palco') && document.querySelector('#palco').grafite); await x.waitForFunction(n => [...document.querySelector('#palco').grafite.mural.tracos.values()].filter(t => t.p.length).length >= n, antes - 1, { timeout: 15000 });
  assert.equal(await x.evaluate(() => +document.querySelector('#pts').textContent), pts); await x.waitForTimeout(600); await foto(x, 'voltou'); await foto(a, 'jogo'); await foto(t, 'tv2');

  // votação
  for (const p of [a, x]) await p.waitForSelector('.gf-notas', { timeout: 90000 }); await foto(a, 'voto-a'); await foto(x, 'voto-x'); await foto(t, 'tv-voto');
  const pa = await a.evaluate(() => +document.querySelector('#pts').textContent), px = await x.evaluate(() => +document.querySelector('#pts').textContent);
  await a.click('.gf-notas [data-n="5"]'); await a.waitForTimeout(400); await x.click('.gf-notas [data-n="3"]'); for (const p of [a, x]) await p.waitForSelector('.gf-dupla'); await a.waitForTimeout(500); await foto(a, 'resultado-a'); await foto(x, 'resultado-x'); await foto(t, 'tv-fim');
  assert.equal(await a.evaluate(() => +document.querySelector('#pts').textContent), pa); assert.equal(await x.evaluate(() => +document.querySelector('#pts').textContent), px + 300);
  await a.waitForSelector('text=venceu!', { timeout: 20000 }); await a.waitForSelector('#prox', { timeout: 20000 }); await foto(a, 'fim'); assert.deepEqual(erros, []); console.log('GRAFITE OK'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1) });
