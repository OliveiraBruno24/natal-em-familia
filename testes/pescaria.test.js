// Pescaria por toques. Uso: node testes/pescaria.test.js <arrasto|tensao|rodada> [largura altura pasta-das-fotos]
// Cada parte leva menos de 1 minuto e pode rodar em paralelo com as outras.
const assert = require('assert'), { servir } = require('./ferramentas');
const [parte = 'tensao', l = 390, a = 780, pasta] = process.argv.slice(2);
(async () => {
  const { chromium } = require('playwright'), s = await servir(), b = await chromium.launch(), erros = [];
  const c = await b.newContext({ viewport: { width: +l, height: +a }, hasTouch: true, isMobile: true });
  await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await c.route(/jogos\/pescaria\.js/, async r => { const q = await r.fetch(); r.fulfill({ response: q, body: (await q.text()).replace('duracao: 90', 'duracao: 40').replace(/peso: ([\d.]+)/g, (t, n) => parte === 'tensao' ? 'peso: ' + n * 3 : t) }) });
  const p = await c.newPage(); p.on('pageerror', e => erros.push(e.message));
  // Na parte 'tensao' os peixes pesam o triplo, para a puxada durar até a linha arrebentar; a regra da tensão é a do jogo.
  // Lê o que foi mesmo desenhado em cada quadro: três zonas e marcador (fillRect), mensagem (letra 27px), aviso e anzol (halo de raio 21)
  await p.addInitScript(() => {
    window.quadros = []; window.anzolY = null; window.textos = {}; let q = [];
    const P = CanvasRenderingContext2D.prototype, { fillRect, fillText, ellipse } = P;
    P.fillRect = function (x, y, w, h) { if (h === 24) { if (q.length >= 3) q = []; q.push({ x, w, acesa: this.globalAlpha === 1 }) } if (h === 34 && q.length === 3) { quadros.push({ t: performance.now(), msg: window.msg, zonas: q, marca: x + 2 }); q = [] } return fillRect.apply(this, arguments) };
    P.fillText = function (t) { if (/^27px/.test(this.font)) window.msg = t; textos[t] = textos[t] || performance.now(); return fillText.apply(this, arguments) };
    P.ellipse = function (x, y, r) { if (r === 21) window.anzolY = y; return ellipse.apply(this, arguments) };
  });
  await p.goto(s.url + '?treino=pescaria'); await p.click('#ok'); await p.waitForTimeout(3900);
  const foto = n => pasta && p.screenshot({ path: `${pasta}/v2-${n}-${l}x${a}.png` });
  const estado = () => p.evaluate(() => (document.querySelector('#palco [data-estado]') || { dataset: {} }).dataset.estado);
  const cdp = await c.newCDPSession(p), dedo = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: /End|Cancel/.test(type) ? [] : [{ x, y }] });
  const mover = async (de, ate) => { for (let i = 1; i <= 8; i++) await dedo('touchMove', l * .7, de + (ate - de) * i / 8) };
  const emBriga = e => ['puxe', 'cuidado', 'solte'].includes(e), meio = a * .55;
  let fase = 0;
  const pescar = async fundo => { fase++; await dedo('touchStart', l * .7, meio); await mover(meio, meio + (fundo || fase % 4 < 2 ? 60 : -50)); await dedo('touchEnd'); await p.waitForTimeout(60) };
  const conferir = async () => { // a zona sob o marcador é a acesa e a escrita, em todos os quadros
    const qs = await p.evaluate(() => quadros), vistas = {};
    for (const q of qs) { if (q.zonas.some(z => Math.abs(q.marca - z.x - z.w) < .01)) continue; // bem em cima da divisa: arredondamento
      const i = q.zonas.findIndex(z => q.marca < z.x + z.w - 1e-6), k = i < 0 ? 2 : i, nome = ['Puxe', 'Cuidado', 'Solte!'][k]; assert.equal(q.msg, nome, JSON.stringify(q)); assert.deepEqual(q.zonas.map(z => z.acesa), [0, 1, 2].map(n => n === k)); vistas[nome] = (vistas[nome] || 0) + 1 }
    return { qs, vistas };
  };
  let saida;
  if (parte === 'arrasto') {
    await foto('dica'); const y = () => p.evaluate(() => anzolY), ys = [await y()];
    // o anzol não pula para o dedo, desce ~1,8x e fica no lugar se o sistema tomar o toque
    let ok = null;
    while (!ok && await estado()) {
      if (await estado() !== 'pesca') { if (emBriga(await estado())) await p.touchscreen.tap(l * .7, meio); await p.waitForTimeout(90); continue }
      await p.waitForTimeout(400); const y0 = await y(); await dedo('touchStart', l * .7, a * .75); await p.waitForTimeout(150); const y1 = await y();
      await mover(a * .75, a * .75 + (y0 > a * .6 ? -40 : 40)); await p.waitForTimeout(350); const y2 = await y(); await dedo('touchCancel'); await p.waitForTimeout(250); const y3 = await y();
      if (await estado() === 'pesca') ok = { pulo: y1 - y0, andou: Math.abs(y2 - y1), depois: y3 - y2 };
    }
    assert(ok, 'nenhum arrasto sem fisgada'); assert(Math.abs(ok.pulo) < 3 && Math.abs(ok.depois) < 6, JSON.stringify(ok)); assert(ok.andou > 60 && ok.andou < 80, JSON.stringify(ok)); saida = ok;
  } else if (parte === 'tensao') { // puxa sem parar até arrebentar
    const fotos = {};
    for (let i = 0; i < 900; i++) {
      const e = await estado(); if (!e || await p.evaluate(() => textos['A linha arrebentou!'])) break;
      if (emBriga(e)) { if (!fotos[e]) { fotos[e] = 1; await foto(e) } await p.evaluate(([x, y]) => { const c = document.querySelector('#palco [data-estado]'); c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 9, clientX: x, clientY: y })) }, [l * .7, meio]); await p.waitForTimeout(75) }
      else if (e === 'pesca') await pescar(true); else await p.waitForTimeout(40);
    }
    const { qs, vistas } = await conferir(), quebrou = await p.evaluate(() => textos['A linha arrebentou!']); assert(quebrou, 'não arrebentou');
    const naFinal = qs.filter(q => q.t > quebrou - 650 && q.t < quebrou), fracao = q => (q.marca - q.zonas[0].x) / q.zonas.reduce((t, z) => t + z.w, 0);
    assert(naFinal.every(q => fracao(q) > .85), 'arrebentou longe do fim da barra'); assert.equal(Object.keys(vistas).length, 3); saida = { quadros: qs.length, vistas, menorNosUltimos650ms: Math.min(...naFinal.map(fracao)).toFixed(2) };
  } else { // rodada curta seguindo só a mensagem: puxa no verde e no amarelo, solta no vermelho
    let maior = 0, brigas = 0, antes = '', n = 0;
    for (; ;) {
      const e = await estado(); if (!e) break;
      if (emBriga(e) && !emBriga(antes)) brigas++;
      if (e === 'pesca') await pescar();
      else if (emBriga(e) && e !== 'solte') {
        if (brigas % 2) { await p.touchscreen.tap(l * .7, meio); await p.waitForTimeout(90) }
        else { const cx = l * .755, cy = a - 130; await dedo('touchStart', cx + 40, cy); for (let k = 1; k <= 12 && ['puxe', 'cuidado'].includes(await estado()); k++) { await dedo('touchMove', cx + 40 * Math.cos(k * .6), cy + 40 * Math.sin(k * .6)); await p.waitForTimeout(25) } await dedo('touchEnd') }
      } else await p.waitForTimeout(40);
      antes = e; const v = await p.evaluate(() => +(document.querySelector('#pts') || {}).textContent || 0); if (v > maior) { maior = v; if (!n++) await foto('festa') }
    }
    await p.waitForSelector('text=Fim do treino', { timeout: 5000 }); const { vistas } = await conferir(); assert(maior > 0);
    saida = { maior, brigas, vistas, arrebentou: !!await p.evaluate(() => textos['A linha arrebentou!']) };
  }
  assert.deepEqual(erros, []); console.log(parte, l + 'x' + a, 'OK', JSON.stringify(saida)); await b.close(); s.fechar();
})().catch(e => { console.error(parte, l + 'x' + a, 'FALHOU', e.message); process.exit(1) });
