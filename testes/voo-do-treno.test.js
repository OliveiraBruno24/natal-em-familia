// node testes/voo-do-treno.test.js [pasta-das-imagens]
const { abrir } = require('./ferramentas'), pasta = process.argv[2];
const certo = (ok, txt) => { console.log((ok ? 'ok   ' : 'FALHA ') + txt); if (!ok) process.exitCode = 1 };
const foto = (p, n) => pasta && p.screenshot({ path: pasta + '/' + n + '.png' });
const estado = p => p.evaluate(() => {
  const c = document.querySelector('#palco canvas'); if (!c) return null;
  const v = c.voo, z = v.d + 11;
  const a = v.cidade.find(o => o.tipo === 'anel' && o.z > z + 1);
  const m = v.mira && !v.mira.feita;
  return { x: v.x, y: v.y, alvoX: v.alvoX, alvoY: v.alvoY, d: v.d, v: v.v, modo: v.modo, aneis: v.aneis, entregas: v.entregas, batidas: v.batidas, ax: a.x, ay: a.y - .8, mira: !!m, pts: +document.querySelector('#pts').textContent };
});
const inclinar = (p, beta, gamma) => p.evaluate(([beta, gamma]) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta, gamma })), [beta, gamma]);

// toques de verdade (CDP): um dedo arrasta, depois um toque curto solta o presente
async function comDedo(viewport, nome) {
  const j = await abrir('voo-do-treno', { viewport, espera: 1500 }), { p } = j, toque = await p.context().newCDPSession(p);
  const manda = (type, x, y) => toque.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await foto(p, nome + '-contagem'); await p.waitForTimeout(2400); await foto(p, nome + '-inicio');
  const cx = viewport.width / 2, cy = viewport.height * .6; let n = 0, fotos = 0, ultima = 0, vazio = 0; const t0 = Date.now();
  while (Date.now() - t0 < 85000) {
    const e = await estado(p); if (!e) break;
    if (e.mira && Date.now() - ultima > 450) {
      if (fotos < 4) await foto(p, nome + '-mira' + fotos++);
      await manda('touchStart', cx, cy); await manda('touchEnd'); ultima = Date.now(); n++;
    }
    const dx = limitar((e.ax - e.alvoX) * viewport.width / 40, 120), dy = limitar(-(e.ay - e.alvoY) * viewport.width / 27, 120);
    if (Math.hypot(dx, dy) > 14) {
      const a = Math.hypot(dx, dy), ux = dx / a * 20, uy = dy / a * 20;
      await manda('touchStart', cx, cy); await manda('touchMove', cx + ux, cy + uy); await manda('touchMove', cx + ux + dx, cy + uy + dy); await manda('touchEnd');
    }
    await p.waitForTimeout(60); vazio = e;
    if (Date.now() - t0 > 20000 && fotos < 5) { fotos = 5; await foto(p, nome + '-voo') }
    if (Date.now() - t0 > 60000 && fotos < 6) { fotos = 6; await foto(p, nome + '-tarde') }
  }
  console.log(nome, vazio);
  certo(vazio.aneis > 5 && vazio.entregas > 5, 'dedo: passa por anéis e entrega presentes'); certo(vazio.pts > 100, 'dedo: pontos sobem');
  await p.waitForSelector('text=Fim do treino', { timeout: 8000 }); certo(true, 'rodada termina'); await foto(p, nome + '-fim');
  certo(!j.erros.length, 'sem erros ' + j.erros); await j.fechar();
}
const limitar = (v, m) => Math.max(-m, Math.min(m, v));

// sensor: segura o celular em beta 52, gamma 4 e corrige a rota inclinando
async function inclinando() {
  const j = await abrir('voo-do-treno', { espera: 3000 }), { p } = j;
  for (let i = 0; i < 12; i++) { await inclinar(p, 52, 4); await p.waitForTimeout(60) }
  await p.waitForTimeout(300); for (let i = 0; i < 6; i++) { await inclinar(p, 53, 5); await p.waitForTimeout(40) }
  let e = await estado(p); certo(e.modo === 'giro', 'sensor detectado'); certo(Math.abs(e.x) < .3 && Math.abs(e.y - 17) < .3, 'posição de segurar é neutra (zona morta)');
  for (let i = 0; i < 12; i++) { await inclinar(p, 52, 24); await p.waitForTimeout(40) }
  let f = await estado(p); certo(f.x > e.x + 1.5, 'inclinar à direita vira à direita'); await foto(p, 'giro-direita');
  for (let i = 0; i < 12; i++) { await inclinar(p, 72, 4); await p.waitForTimeout(40) }
  e = await estado(p); certo(e.y > f.y + 1, 'inclinar para trás sobe');
  const t0 = Date.now();
  while (Date.now() - t0 < 25000) { e = await estado(p); await inclinar(p, 52 + limitar((e.ay - e.alvoY) * 6, 22), 4 + limitar((e.ax - e.alvoX) * 6, 25)); if (e.mira) await p.touchscreen.tap(190, 500); await p.waitForTimeout(40) }
  console.log('giro', e); certo(e.aneis > 3 && e.modo === 'giro', 'sensor passa por anéis; toque curto não tira do modo inclinar');
  await p.mouse.move(100, 500); await p.mouse.down(); await p.mouse.move(130, 500); await p.mouse.move(160, 500); await p.mouse.up();
  certo((await estado(p)).modo === 'dedo', 'arrastar assume o comando'); await foto(p, 'giro-dedo');
  await p.click('.vdt-modo'); certo((await estado(p)).modo === 'giro', 'botão volta a inclinar');
  certo(!j.erros.length, 'sem erros ' + j.erros); await j.fechar();
}

// mira de propósito nos obstáculos: bate, perde velocidade, nunca é eliminado
async function batendo() {
  const j = await abrir('voo-do-treno'), { p } = j; let e, b = 0;
  for (let i = 0; i < 600; i++) {
    await p.evaluate(() => { const v = document.querySelector('#palco canvas').voo, o = v.cidade.find(o => /torre|pipa|nuvem/.test(o.tipo) && o.z > v.d + 14 && Math.abs(o.x) < 15); v.alvoX = o.x; v.alvoY = o.tipo === 'torre' ? 14 : o.y - 1 });
    e = await estado(p); if (!e) break; if (e.batidas > b) { b = e.batidas; if (b < 3) await foto(p, 'batida' + b) } await p.waitForTimeout(100); if (b) break }
  certo(b > 0, 'bate nos obstáculos')
  console.log('batendo', e); const d = e.d; await p.waitForTimeout(1500); certo((await estado(p)).d > d + 15, 'depois de bater continua voando');
  const q = await p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(), f = () => ++n < 120 ? requestAnimationFrame(f) : r(Math.round(120000 / (performance.now() - t))); f() })); console.log('quadros por segundo aqui (sem placa de vídeo):', q);
  await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const ms = await p.evaluate(() => new Promise(r => { const o = window.requestAnimationFrame; let n = 0, s = 0; window.requestAnimationFrame = f => o(t => { const a = performance.now(); f(t); s += performance.now() - a; if (++n === 60) { window.requestAnimationFrame = o; r((s / n).toFixed(1)) } }) })); console.log('ms de código por quadro com processador 4x mais lento:', ms);
  certo(!j.erros.length, 'sem erros ' + j.erros); await j.fechar();
}
(async () => { await Promise.all([comDedo({ width: 390, height: 780 }, 'g'), inclinando()]); await Promise.all([comDedo({ width: 360, height: 640 }, 'p'), batendo()]) })().catch(e => { console.error(e); process.exit(1) });
