// Joga uma rodada inteira por toques. OUT = pasta das imagens; TELA = 390x780 (padrão)
const { abrir } = require('./ferramentas'), assert = require('assert');
(async () => {
  const [width, height] = (process.env.TELA || '390x780').split('x').map(Number), OUT = process.env.OUT;
  const { p, erros, fechar } = await abrir('fabrica-de-presentes', { viewport: { width, height }, espera: 1500 });
  const foto = n => OUT && p.screenshot({ path: `${OUT}/${width}-${n}.png` });
  await foto('0-contagem'); await p.waitForTimeout(3000); await foto('1-dica');
  // mede quanto tempo o jogador fica sem nenhuma peça certa ao alcance, e os quadros por segundo
  await p.evaluate(() => { const l = window.leitura = { espera: 0, pior: 0, q: 0, t0: performance.now() }; let u = l.t0;
    const f = t => { const pal = document.querySelector('#palco'); if (!pal || !pal.fabrica) return; const e = pal.fabrica.ler(), larg = pal.fabrica.medidas.l; l.q++;
      if (e.fase === 'monta' && !e.pecas.some(x => x.certa && x.x > 10 && x.x < larg - 10)) l.espera += t - u; else l.espera = 0; l.pior = Math.max(l.pior, l.espera); l.fps = l.q / (t - l.t0) * 1000; l.fim = e; u = t; requestAnimationFrame(f) }; requestAnimationFrame(f) });
  const caixa = await p.locator('#palco').boundingBox(), M = await p.evaluate(() => document.querySelector('#palco').fabrica.medidas);
  const cdp = await p.context().newCDPSession(p), toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + caixa.x, y: y + caixa.y }] });
  const ler = () => p.evaluate(() => { const f = document.querySelector('#palco')?.fabrica; return f && Natal._estado().fase === 'jogo' ? { ...f.ler(), pontos: +document.querySelector('#pts').textContent } : null });
  const arrasta = async (q, x, y, meio) => { await toque('touchStart', q.x, q.y); for (let i = 1; i <= 6; i++) { await toque('touchMove', q.x + (x - q.x) * i / 6, q.y + (y - q.y) * i / 6); await p.waitForTimeout(25) } if (meio) await meio(); await toque('touchEnd') };
  const X = M.x, Y = M.chao - 90 * M.e + 72, visto = {}; let n = 0, e, errou = 0, ultimo;
  // toque sem arrastar não custa nada
  e = await ler(); await toque('touchStart', e.pecas[0].x, e.pecas[0].y); await toque('touchEnd'); await p.waitForTimeout(300); assert.equal((await ler()).pontos, 0);
  while ((e = await ler())) {
    ultimo = e;
    if (e.fase === 'vive' && !visto['vive' + e.brinquedo]) { visto['vive' + e.brinquedo] = 1; await p.waitForTimeout(250); await foto('vive-' + e.brinquedo) }
    if (e.fase === 'monta' && !visto[e.brinquedo + e.dobro]) { visto[e.brinquedo + e.dobro] = 1; await foto('monta-' + e.brinquedo + (e.dobro ? '-dobro' : '')) }
    if (e.fase !== 'monta') { await p.waitForTimeout(80); continue }
    const alcance = q => q.x > 25 && q.x < width - 25, errada = e.pecas.find(q => !q.certa && alcance(q)), certa = e.pecas.find(q => q.certa && alcance(q));
    if (n === 9 && !errou && errada) { errou = 1; await arrasta(errada, X, Y); await p.waitForTimeout(150); await foto('erro'); const d = await ler(); assert.equal(d.sequencia, 0); assert.equal(d.pontos, e.pontos); continue }
    if (!certa) { await p.waitForTimeout(80); continue }
    n++; await arrasta(certa, X, Y, n === 3 && (() => foto('arrasto'))); await p.waitForTimeout(+process.env.PAUSA || 450);
  }
  await p.waitForSelector('text=Fim do treino', { timeout: 5000 }); await foto('fim');
  const r = await p.evaluate(() => leitura);
  console.log({ pecas: n, pedidos: ultimo.atual, pontos: ultimo.pontos, piorEsperaMs: Math.round(r.pior), fps: Math.round(r.fps), erros });
  assert(ultimo.pontos > 100); assert(errou); assert(r.pior < 3000); assert.deepEqual(erros, []); await fechar(); console.log('FÁBRICA OK');
})().catch(e => { console.error(e); process.exit(1) });
