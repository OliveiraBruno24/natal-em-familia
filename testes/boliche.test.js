// Boliche: treino (dedo e movimento sintético) e sala com 3 celulares + telão.
// Uso: PEER_DIR=<pasta com node_modules/peer> OUT=<pasta das imagens> node testes/boliche.test.js [treino|rede]
const { servir, abrir } = require('./ferramentas'), assert = require('assert'), OUT = process.env.OUT || '/tmp', PORTA = 9161;
const espera = ms => new Promise(r => setTimeout(r, ms));
const bol = 'document.querySelector("#palco").bol';
// imita um lançamento: aponta para a frente, desce o braço, sobe com aceleração e solta
const gesto = (p, { giro = 0, torcao = 0, pico = 18, ios = false, semOri = false, semAcel = false, soltar = true } = {}) => p.evaluate(async o => {
  const palco = document.querySelector('#palco'), r = palco.getBoundingClientRect(), toque = t => palco.dispatchEvent(new PointerEvent(t, { pointerId: 7, bubbles: true, clientX: r.left + r.width / 2, clientY: r.bottom - 80 })), s = o.ios ? -1 : 1;
  const mede = (u) => {
    const forca = u < .45 ? 3 : o.pico * Math.sin(Math.PI * Math.min(1, (u - .45) / .55)), pitch = 20 - 90 * Math.sin(Math.PI * u) + 25 * u, yaw = (200 - o.giro * u + 360) % 360;
    const graus = o.giro / (32 * .016); // graus por segundo em torno da vertical
    if (!o.semOri) window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: yaw, beta: pitch, gamma: o.torcao * Math.max(0, u - .4) / .6 }));
    window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: o.semAcel ? null : { x: 0, y: s * forca, z: 0 }, accelerationIncludingGravity: { x: 0, y: s * forca, z: s * 9.8 }, rotationRate: { alpha: 0, beta: 0, gamma: -graus }, interval: 16 }));
  };
  if (o.ios) DeviceMotionEvent.requestPermission = DeviceMotionEvent.requestPermission || (async () => 'granted');
  for (let i = 0; i < 6; i++) { mede(0); await new Promise(q => setTimeout(q, 16)) }
  toque('pointerdown'); for (let i = 0; i <= 32; i++) { mede(i / 32); await new Promise(q => setTimeout(q, 16)) } if (o.soltar) toque('pointerup');
}, { giro, torcao, pico, ios, semOri, semAcel, soltar });
const dedo = async (p, dx = 0, curva = 0, dy = 260) => { const v = p.viewportSize(), x = v.width / 2, y = v.height - 80; await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 10; i++) { const u = i / 10; await p.mouse.move(x + dx * u + curva * Math.sin(Math.PI * u), y - dy * u); await espera(12) } await p.mouse.up() };
const pode = p => p.waitForFunction(b => { const M = eval(b); if (!M.E || M.E.fase !== 'joga') return false; const k = M.minhaPista(); if (k < 0) return false; const j = M.pistas[k].jogadas; return !M.ocupada(k) && !M.E.fecha[k] && j.length < 2 && !j.some(q => q.m === 1023) }, bol, { timeout: 30000 });
const ultima = p => p.evaluate(b => { const M = eval(b), J = M.pistas.map(x => x.jogadas).find(x => x.length); const j = J[J.length - 1]; return { d: j.d, f: j.f, e: j.e, m: j.m, n: J.length } }, bol);

async function treino() {
  for (const viewport of [{ width: 390, height: 780 }, { width: 360, height: 640 }]) {
    const w = viewport.width, { p, erros, fechar } = await abrir('boliche', { viewport }), foto = n => p.screenshot({ path: `${OUT}/t${w}-${n}.png` });
    await pode(p); await espera(300); await foto('pronto'); await dedo(p, 0); await espera(450); await foto('rolando'); let j = await ultima(p); assert(Math.abs(j.d) < 150 && j.e === 0, 'dedo reto ' + JSON.stringify(j)); await espera(1100); await foto('queda'); await espera(900); await foto('resultado');
    await pode(p); await dedo(p, 60, 50); j = await ultima(p); assert(j.d > 150 && j.e < -200, 'dedo com curva ' + JSON.stringify(j)); await espera(4000);
    // toque sem deslizar não gasta a bola
    await pode(p); const antes = await p.evaluate(b => eval(b).E.i + '/' + eval(b).pistas[0].jogadas.length, bol); await p.mouse.click(w / 2, viewport.height - 80); assert.equal(await p.evaluate(b => eval(b).E.i + '/' + eval(b).pistas[0].jogadas.length, bol), antes);
    const casos = [['reto', {}, j => Math.abs(j.d) < 120 && j.f > 600], ['esquerda', { giro: -20 }, j => j.d < -250], ['direita', { giro: 20 }, j => j.d > 250], ['fraco', { pico: 6 }, j => j.f < 450 && j.f > 100], ['iphone direita', { giro: 20, ios: true }, j => j.d > 250], ['sem acceleration', { semAcel: true }, j => j.f > 400], ['iphone sem orientação', { giro: 20, ios: true, semOri: true, esperar: 500 }, j => j.d > 200], ['torção', { torcao: 60 }, j => j.e > 250]];
    for (const [nome, o, ok] of casos) { if (await p.evaluate(b => eval(b).E.fase === 'fim', bol)) break; await pode(p); if (o.esperar) await espera(o.esperar); await gesto(p, { ...o, soltar: false }); if (nome === 'reto') await foto('segurando'); await p.evaluate(() => document.querySelector('#palco').dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 }))); const j = await ultima(p); console.log(w, nome, JSON.stringify(j)); assert(ok(j), nome); await espera(3200) }
    while (!(await p.$('text=Fim do treino')) ) { const f = await p.evaluate(b => { const q = document.querySelector('#palco'); return q && q.bol && q.bol.E.fase }, bol); if (f === 'joga') { await dedo(p, 10); await espera(700) } else await espera(300); if (await p.$('.pag')) break }
    await p.waitForSelector('.rank'); await foto('fim'); const pts = +(await p.textContent('.rank b')); console.log(w, 'pontos do treino', pts); assert(pts > 0); assert.deepEqual(erros, []); await fechar();
  }
  console.log('TREINO OK');
}

async function rede() {
  const { PeerServer } = require(process.env.PEER_DIR + '/node_modules/peer'); PeerServer({ port: PORTA, host: '127.0.0.1', path: '/' });
  const { chromium } = require('playwright'), s = await servir(), b = await chromium.launch(), erros = [];
  const pag = async (uid, viewport) => { const c = await b.newContext({ viewport }); await c.route(/fonts\./, r => r.abort()); const p = await c.newPage(); p.uid = uid; p.on('pageerror', e => erros.push(uid + ' ' + e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load|ERR_/.test(m.text()) && erros.push(uid + ' ' + m.text())); return p };
  const url = (uid, h = '') => s.url + '?broker=' + PORTA + '&uid=' + uid + h;
  const entrar = async (nome, cod, viewport = { width: 390, height: 780 }) => { const p = await pag(nome, viewport); await p.goto(url(nome, '#' + cod)); await p.fill('#nome', nome); await p.click('#ir'); await p.waitForSelector('.pag .cod, .partida'); return p };
  const abrirTV = async cod => { const t = await pag('tela', { width: 1280, height: 720 }); await t.goto(url('tela')); await t.fill('#cod', cod); await t.click('#tv'); await t.waitForSelector('.tv .cod, .partida'); return t };
  const ana = await pag('ana', { width: 390, height: 780 }); await ana.goto(url('ana')); await ana.fill('#nome', 'Ana'); await ana.click('#criar'); await ana.waitForSelector('.cod'); const cod = (await ana.textContent('.cod')).trim();
  const bia = await entrar('Bia', cod, { width: 360, height: 640 }), caio = await entrar('Caio', cod), todos = [ana, bia, caio]; let tv = await abrirTV(cod);
  await ana.click('[data-j=boliche]'); for (const p of todos) await p.click('#ok'); await ana.waitForFunction(() => Natal._estado().prontos.length === 3); await ana.click('#vai');
  const fase = (p, f, i) => p.waitForFunction(([b, f, i]) => { try { const M = eval(b); return M.E && (f === '*' || M.E.fase === f) && (i == null || M.E.i >= i) } catch { return false } }, [bol, f, i], { timeout: 40000 });
  const est = p => p.evaluate(b => { const M = eval(b); return { i: M.E.i, fase: M.E.fase, fila: M.E.fila, pts: M.E.pts, j: M.pistas.map(x => x.jogadas.map(j => [j.d, j.f, j.e, j.m, j.sim.caidos])) } }, bol);
  const foto = (p, n) => p.screenshot({ path: `${OUT}/r-${n}.png` });
  const iguais = async (telas, rot) => { const v = await Promise.all(telas.map(est)); for (const x of v) assert.deepEqual(x, v[0], rot); for (const l of v[0].j) for (const j of l) assert.equal(j[3], j[4], 'simulação local difere do juiz'); return v[0] };
  await fase(tv, 'prepara', 0); await espera(600); await foto(tv, 'tv-prepara');
  let caiu = false, voltouTV = false, atrasado = null; const vistos = new Set();
  for (;;) {
    await fase(ana, '*', 0); const e = await est(ana); if (e.fase === 'fim') break; const n = e.i, d = e.fila[n]; if (vistos.has(n)) { await espera(200); continue } vistos.add(n);
    if (n === 1) { await tv.close(); await ana.waitForFunction(() => !Natal._estado().temTV) }
    if (n === 2 && !voltouTV) { tv = await abrirTV(cod); voltouTV = true; await ana.waitForFunction(() => Natal._estado().temTV) }
    await fase(ana, 'joga', n); const jog = d.u.map(u => u && todos.find(p => p.uid === u && !p.isClosed())), fora = todos.find(p => !p.isClosed() && !jog.includes(p)); await espera(400);
    if (n < 3) { for (const p of jog) if (p) await foto(p, `d${n}-joga-${p.uid}`); if (fora) await foto(fora, `d${n}-espera-${fora.uid}`) }
    // duas pessoas lançam ao mesmo tempo
    await Promise.all(jog.map((p, k) => p && (k ? gesto(p, { giro: 6 }) : dedo(p, 8, 0)))); await espera(500); if (fora && !fora.isClosed()) { const bt = await fora.$('[data-t=palma]'); if (bt) { await bt.click(); await espera(750); await fora.click('[data-t=sino]') } }
    if (!tv.isClosed()) await foto(tv, `tv-d${n}-rolando`); if (fora && n < 3) await foto(fora, `d${n}-rolando-${fora.uid}`); await espera(500); if (!tv.isClosed()) await foto(tv, `tv-d${n}-queda`); await espera(1700); if (!tv.isClosed()) await foto(tv, `tv-d${n}-letreiro`);
    await iguais([...todos.filter(p => !p.isClosed()), ...(tv.isClosed() ? [] : [tv])], 'telas diferentes no duelo ' + n);
    if (n === 1) { atrasado = await entrar('Duda', cod); todos.push(atrasado); await fase(atrasado, '*', 0); console.log('Duda chegou no meio e recebeu o estado') }
    if (n === 2 && !caiu) { caiu = true; await caio.close(); console.log('Caio caiu no duelo 2') }
    for (const p of jog) if (p && !p.isClosed()) { const falta = await p.evaluate(b => { const M = eval(b), k = M.minhaPista(); return k >= 0 && M.E.fase === 'joga' && M.pistas[k].jogadas.length === 1 && M.pistas[k].jogadas[0].m !== 1023 }, bol); if (falta) { await pode(p).then(() => dedo(p, -20, 0)).catch(() => {}) } }
    await fase(ana, 'resultado', n).catch(() => {}); await espera(500); const x = await iguais([...todos.filter(p => !p.isClosed()), ...(tv.isClosed() ? [] : [tv])], 'resultado do duelo ' + n); console.log('duelo', n, d.u.join(' x '), JSON.stringify(x.pts)); if (!tv.isClosed()) await foto(tv, `tv-d${n}-resultado`); if (n < 3) await foto(ana, `d${n}-resultado-ana`);
    await ana.waitForFunction(([b, n]) => { const q = document.querySelector('#palco'); return !q || !q.bol || q.bol.E.i > n || q.bol.E.fase === 'fim' }, [bol, n], { timeout: 30000 });
  }
  const pts = (await est(ana)).pts; await foto(tv, 'tv-fim'); await bia.waitForSelector('.pag .rank', { timeout: 15000 }); const S = await bia.evaluate(() => Natal._estado()); for (const j of S.jogadores) assert.equal(S.pts[j.uid] || 0, (pts[j.uid] || []).reduce((a, b) => a + b, 0), 'placar final de ' + j.nome);
  assert(pts.Duda, 'quem chegou tarde jogou'); assert(caiu && voltouTV); assert.deepEqual(erros, []); console.log('REDE OK', JSON.stringify(S.pts)); await b.close(); s.fechar();
}
(async () => { const q = process.argv[2]; if (q !== 'rede') await treino(); if (q !== 'treino') await rede(); process.exit(0) })().catch(e => { console.error(e); process.exit(1) });
