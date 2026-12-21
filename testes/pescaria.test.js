// Joga uma rodada inteira de Pescaria por toques. Uso: node testes/pescaria.test.js [largura altura pasta-das-fotos]
const assert = require('assert'), { abrir } = require('./ferramentas');
const [l = 390, a = 780, pasta] = process.argv.slice(2);
(async () => {
  const { p, erros, fechar } = await abrir('pescaria', { viewport: { width: +l, height: +a } });
  const foto = n => pasta && p.screenshot({ path: `${pasta}/${n}-${l}x${a}.png` });
  const estado = () => p.evaluate(() => { const c = document.querySelector('#palco [data-estado]'); return c && c.dataset.estado });
  const pontos = () => p.evaluate(() => +(document.querySelector('#pts') || {}).textContent || 0);
  const cdp = await p.context().newCDPSession(p);
  const dedo = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await foto('0-dica'); await p.waitForTimeout(300);
  let maior = 0, brigas = 0, antes = '', giros = 0; const fotos = {};
  for (let i = 0; ; i++) {
    const e = await estado(); if (!e) break;
    if (e === 'pesca') { const y = a * (.62 + .3 * Math.sin(i / 9)); await dedo('touchStart', l * .8, y); await dedo('touchMove', l * .8, y + 8); await dedo('touchEnd'); await p.waitForTimeout(90); }
    else if (e === 'puxe' && brigas % 2) { // gira a manivela
      const cx = l * .755, cy = a - 92; await dedo('touchStart', cx + 40, cy);
      for (let k = 1; k <= 14 && await estado() === 'puxe'; k++) { giros++; await dedo('touchMove', cx + 40 * Math.cos(k * .6), cy + 40 * Math.sin(k * .6)); await p.waitForTimeout(25); } await dedo('touchEnd');
    } else if (e === 'puxe') { await p.touchscreen.tap(l * .75, a - 100); await p.waitForTimeout(110); }
    else await p.waitForTimeout(40);
    if (e === 'puxe' && antes !== 'puxe' && antes !== 'espere') brigas++;
    if (e !== antes && (fotos[e] = (fotos[e] || 0) + 1) <= 3) await foto(e + fotos[e]);
    antes = e; const n = await pontos(); if (n > maior) { maior = n; if (!fotos.festa) { fotos.festa = 1; await p.waitForTimeout(180); await foto('festa'); } }
  }
  await p.waitForSelector('text=Fim do treino', { timeout: 5000 });
  console.log({ maior, brigas, giros, erros });
  assert.deepStrictEqual(erros, []); assert(maior > 0, 'os pontos precisam subir'); assert(giros > 0);
  await fechar();
})().catch(e => { console.error(e); process.exit(1) });
