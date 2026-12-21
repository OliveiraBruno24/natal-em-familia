// node testes/corrida-de-treno.test.js  (PASTA=... guarda screenshots)
const assert = require('assert'), { abrir } = require('./ferramentas'), pasta = process.env.PASTA;
const foto = (p, n) => pasta && p.screenshot({ path: `${pasta}/${n}.png` });
const pontos = p => p.evaluate(() => +(document.querySelector('#pts') || {}).textContent || 0);

// Toca dentro da página com eventos de ponteiro, em intervalos regulares, e pula quando o jogo avisa.
const jogar = (p, { intervalo, segundos, pula = true, alterna = true }) => p.evaluate(({ intervalo, segundos, pula, alterna }) => new Promise(fim => {
  const c = document.querySelector('#palco canvas'), r = c.getBoundingClientRect(); let lado = 0, id = 100;
  const ev = (tipo, x, y, i) => c.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: i, clientX: x, clientY: y }));
  const ate = performance.now() + segundos * 1000; let prox = performance.now();
  const laco = () => {
    if (!c.isConnected || performance.now() > ate) return fim();
    const x = r.left + r.width * (lado ? .75 : .25), y = r.bottom - 50;
    if (pula && c.dataset.pular === 'agora') { id++; ev('pointerdown', x, y, id); ev('pointermove', x, y - 60, id); ev('pointerup', x, y - 60, id); c.dataset.pular = '' }
    else if (performance.now() >= prox) { prox += intervalo; id++; ev('pointerdown', x, y, id); ev('pointerup', x, y, id); if (alterna) lado = 1 - lado }
    setTimeout(laco, 8);
  }; laco();
}), { intervalo, segundos, pula, alterna });

(async () => {
  // 1. Corrida inteira, no ritmo
  let j = await abrir('corrida-de-treno'); await foto(j.p, 'largada');
  await jogar(j.p, { intervalo: 280, segundos: 9 }); await foto(j.p, 'meio'); const meio = await pontos(j.p); assert(meio > 40, 'pontos sobem');
  const r = jogar(j.p, { intervalo: 280, segundos: 60 });
  for (let i = 0; i < 6; i++) { await j.p.waitForTimeout(2300); await foto(j.p, 'corrida' + i) }
  await j.p.waitForFunction(() => +(document.querySelector('#pts') || {}).textContent >= 600, null, { timeout: 60000 }); await j.p.waitForTimeout(500); await foto(j.p, 'chegada');
  await r; await j.p.waitForSelector('#prox', { timeout: 10000 }); await foto(j.p, 'fim');
  const total = await j.p.evaluate(() => Object.values(Natal._estado().pts)[0]); console.log('ritmo constante, corrida inteira:', total); assert(total > 600);
  assert.deepStrictEqual(j.erros, []); await j.fechar();
  // 2. Ritmo rende mais que pressa; repetir o lado e não pular atrapalham
  const medir = async (nome, op) => { const j = await abrir('corrida-de-treno', { viewport: { width: 360, height: 640 } }); await jogar(j.p, { segundos: 15, ...op }); await foto(j.p, nome); const v = await pontos(j.p); assert.deepStrictEqual(j.erros, []); await j.fechar(); console.log(nome, v); return v };
  const bom = await medir('ritmo', { intervalo: 280 }), pressa = await medir('pressa', { intervalo: 100 }), mesmo = await medir('mesmo-lado', { intervalo: 280, alterna: false }), semPulo = await medir('sem-pulo', { intervalo: 280, pula: false });
  assert(bom > pressa * 1.2 && bom > mesmo * 2 && bom > semPulo);
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1) });
