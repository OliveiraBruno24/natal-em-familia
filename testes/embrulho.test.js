// Joga "Embrulha rápido" com gestos de verdade. Uso: node testes/embrulho.test.js [pasta-das-fotos]
const { abrir } = require('./ferramentas'), assert = require('assert'), pasta = process.argv[2];

async function jogar(viewport, desvio) { // desvio em unidades da mesa: 0 = caprichado
  const { p, erros, fechar } = await abrir('embrulho', { viewport }), nome = viewport.width + (desvio ? '-torto' : '');
  const foto = async t => pasta && p.screenshot({ path: `${pasta}/${nome}-${t}.png` });
  const ler = () => p.evaluate(() => {
    const e = document.querySelector('#palco')._embrulho.ver(), q = e.p, r = document.querySelector('#palco').getBoundingClientRect(), i = q.lacos.findIndex(k => !k.ok);
    return { K: e.K, x: r.left + e.ox, y: r.top + e.oy, CX: e.CX, CY: e.CY, indice: e.indice, pilha: e.pilha.length, tipo: q.tipo, etapa: q.etapa, linha: Array.from({ length: 32 }, (_, k) => [36 + k * 10.5, e.linhaDe(q, 36 + k * 10.5)]), abas: q.abas.map(a => ({ lado: a.lado, prof: a.prof, ok: a.ok })), nucleo: q.forma.nucleo, fita: e.alvoFita(), ponta: i < 0 ? null : e.pontaLaco(i), alvo: i < 0 ? null : e.alvoLaco(i), pontos: +document.querySelector('#pts').textContent };
  });
  async function arrastar(s, pts, noMeio) { const tela = ([x, y]) => [s.x + x * s.K, s.y + y * s.K]; await p.mouse.move(...tela(pts[0])); await p.mouse.down(); for (let i = 1; i < pts.length; i++) { await p.mouse.move(...tela(pts[i])); if (noMeio && i === (pts.length * .55 | 0)) { await p.waitForTimeout(60); await foto(noMeio); } } await p.mouse.up(); }
  const reta = (a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);

  await foto('0-inicio'); let anterior = 0;
  for (let vez = 0; vez < 6; vez++) {
    const f = t => vez < 3 || vez === 5 ? `${vez + 1}-${t}` : null; let s = await ler(); assert.equal(s.indice, vez); assert.equal(s.etapa, 'corte');
    await p.waitForTimeout(400); const corte = s.linha.map(([x, y], i) => [x, y + desvio * Math.sin(i)]); await arrastar(s, vez === 3 ? corte.reverse() : corte, f('1-corte')); // a quarta vez corta da direita para a esquerda
    s = await ler(); assert.equal(s.etapa, 'dobra', 'cortou'); await p.waitForTimeout(350);
    if (vez === 4) { // dois dedos ao mesmo tempo nas abas de cima e de baixo
      const cdp = await p.context().newCDPSession(p), [, q] = s.nucleo, dedo = (lado, r) => ({ x: s.x + s.CX * s.K, y: s.y + (s.CY + lado * r) * s.K, id: lado + 1 }), toque = (type, r) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: r === null ? [] : [dedo(-1, r), dedo(1, r)] });
      await toque('touchStart', q + 40); for (let r = q + 30; r > q - 130; r -= 10) await toque('touchMove', r); await toque('touchEnd', null); s = await ler(); assert.equal(s.abas.filter(a => a.ok).length, 2, 'dobrou com dois dedos'); s.abas = s.abas.filter(a => !a.ok);
    }
    for (const a of s.abas) { const n = { e: [-1, 0], d: [1, 0], c: [0, -1], b: [0, 1] }[a.lado], dist = n[0] ? s.nucleo[0] : s.nucleo[1], em = r => [s.CX + n[0] * r, s.CY + n[1] * r], fim = em(dist - a.prof * 1.35); if (desvio) { fim[0] += Math.abs(n[1]) * desvio; fim[1] += Math.abs(n[0]) * desvio; } await arrastar(s, reta(em(dist + a.prof * .5), fim, 14), a === s.abas[1] ? f('2-dobra') : null); }
    s = await ler(); assert.equal(s.etapa, 'fita', 'dobrou'); await p.waitForTimeout(500);
    for (let k = 0; k < 3 && s.etapa === 'fita'; k++) { await arrastar(s, reta([s.fita.rolo - s.fita.s * 20, s.fita.y], [s.fita.fim - s.fita.s * 6, s.fita.y + desvio]), k ? null : f('3-fita')); s = await ler(); }
    assert.equal(s.etapa, 'laco', 'colou'); await p.waitForTimeout(400);
    if (vez % 2) { await foto(f('4-laco') || 'x'); await arrastar(s, Array.from({ length: 50 }, (_, i) => [s.CX + Math.cos(i * .27) * 48, s.CY + Math.sin(i * .27) * (48 - desvio * .7)]), f('4-circulo')); }
    else for (let k = 0; k < 2; k++) { s = await ler(); await arrastar(s, reta(s.ponta, [s.alvo[0], s.alvo[1] + desvio * (k ? -1 : 1)]), k ? f('4-laco') : null); }
    await p.waitForTimeout(250); if (f('')) await foto(f('5-pronto')); s = await ler(); assert.equal(s.indice, vez + 1, 'embrulhou'); assert(s.pontos > anterior, 'pontos sobem'); console.log(nome, vez + 1, s.tipo, s.pontos - anterior); anterior = s.pontos;
  }
  await p.waitForTimeout(1100); const s = await ler(); assert.equal(s.pilha, 6); await foto('9-pilha');
  const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(), q = () => { n++; performance.now() - t < 1500 ? requestAnimationFrame(q) : r(n / 1.5) }; q() }));
  await p.waitForFunction(() => /Fim do treino/.test(document.body.innerText), null, { timeout: 90000 }); await foto('fim');
  assert.deepEqual(erros, []); await fechar(); console.log(nome, 'ok:', anterior, 'pontos,', Math.round(fps), 'quadros/s'); return anterior;
}
Promise.all([jogar({ width: 390, height: 780 }, 0), jogar({ width: 360, height: 640 }, 0), jogar({ width: 390, height: 780 }, 30)]).then(([bom, , torto]) => { assert(bom > torto, 'capricho vale mais'); console.log('tudo certo'); }).catch(e => { console.error(e); process.exit(1); });
