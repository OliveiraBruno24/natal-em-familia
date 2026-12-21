// Joga a Oficina do trenó inteira com gestos. Uso: node testes/oficina-do-treno.test.js [largura altura pastaDeFotos]
const assert = require('assert'), { abrir } = require('./ferramentas');
const [larg = 390, alt = 780, pasta] = process.argv.slice(2);
(async () => {
  const { p, erros, fechar } = await abrir('oficina-do-treno', { viewport: { width: +larg, height: +alt }, espera: 1200 });
  const foto = n => pasta && p.screenshot({ path: `${pasta}/${larg}-${n}.png` });
  const ver = () => p.evaluate(() => {
    const o = document.querySelector('#palco')?.oficina; if (!o) return { fase: 'saiu' };
    const conv = v => Array.isArray(v) ? v.map(conv) : v && v.de ? { de: o.naTela(v.de), para: o.naTela(v.para) } : v && 'x' in v ? { ...v, ...o.naTela(v) } : v, { J } = o;
    return { fase: J.fase, id: J.id, volta: J.volta, passo: J.passo, tf: J.tf, seq: J.seq, acertos: J.acertos, alvo: J.fase === 'conserto' ? conv(o.alvo()) : null, pontos: +document.querySelector('#pts').textContent };
  });
  const ate = async (f, ms = 12000) => { const fim = Date.now() + ms; for (;;) { const e = await ver(); if (f(e)) return e; if (Date.now() > fim) throw Error('esperou demais: ' + JSON.stringify(e)); await p.waitForTimeout(12) } };
  const arrastar = async ({ de, para }) => { await p.mouse.move(de.x, de.y); await p.mouse.down(); await p.mouse.move(para.x, para.y, { steps: 8 }); await p.waitForTimeout(40); await p.mouse.up() };
  const jogar = {
    async aperte({ x, y }) { const r = 100; await p.mouse.move(x + r, y); await p.mouse.down(); for (let i = 1; i < 60 && (await ver()).fase === 'conserto'; i++) { await p.mouse.move(x + Math.cos(i * .35) * r, y + Math.sin(i * .35) * r); if (i === 14) await foto('aperte') } await p.mouse.up() },
    async encha() { let e; while ((e = await ver()).fase === 'conserto') { if (e.alvo.p < e.alvo.ini + .01) { await p.touchscreen.tap(e.alvo.x, e.alvo.y); if (e.alvo.p > .45) await foto('encha') } await p.waitForTimeout(60) } },
    async ligue(a) { for (const [i, q] of a.entries()) { await arrastar(q); if (!i) await foto('ligue') } },
    async martele() { let e; while ((e = await ver()).fase === 'conserto') { if (e.alvo.livre && Math.abs(e.alvo.pos) < 16) { await p.touchscreen.tap(e.alvo.x, e.alvo.y); await foto('martele') } else await p.waitForTimeout(8) } },
    async engraxe({ x, y }) { const s = larg / 390; await p.mouse.move(x - 110 * s, y - 130 * s); await p.mouse.down(); for (let k = 0, l = 1; k < 7; k++, l = -l) { const h = (-130 + k * 43) * s; await p.mouse.move(x - l * 135 * s, y + h, { steps: 2 }); await p.mouse.move(x + l * 135 * s, y + h, { steps: 6 }); if (k === 3) await foto('engraxe') } await p.mouse.up() },
    async encaixe(a) { for (const [i, q] of a.entries()) { await arrastar(q); if (i === 1) await foto('encaixe') } }
  };
  await foto('contagem');
  const feitos = {}; let falhou = false, antes = 0, voltas = 0;
  for (;;) {
    let e; try { e = await ate(x => x.fase === 'saiu' || x.fase === 'conserto' && x.tf > .3 || x.fase === 'partida' && x.tf > 1.2, 14000) } catch (x) { erros.push(x.message); break }
    if (e.fase === 'saiu') break;
    if (e.fase === 'partida') { voltas++; await foto('partida' + voltas); await ate(x => x.fase !== 'partida' || x.tf > 2.25); await foto('voo' + voltas); await ate(x => x.fase !== 'partida'); await p.waitForTimeout(600); await foto('volta' + (voltas + 1)); continue }
    if (e.volta === 1 && !falhou) { falhou = true; await foto('dica-ou-inicio-v2'); await ate(x => x.fase !== 'conserto'); await p.waitForTimeout(400); await foto('falha'); await ate(x => x.fase !== 'resultado'); await p.waitForTimeout(700); await foto('remendo'); continue }
    if (e.volta === 0) { await p.waitForTimeout(350); await foto('ini-' + e.id) }
    await jogar[e.id](e.alvo); const d = await ate(x => x.fase !== 'conserto' || x.id !== e.id); if (d.fase === 'saiu' || d.fase === 'fim') { await p.waitForTimeout(150); await foto('expediente'); break }
    if (d.acertos > (feitos.total || 0)) { feitos.total = d.acertos; feitos[e.id] = (feitos[e.id] || 0) + 1; if (e.volta === 0) { await p.waitForTimeout(350); await foto('ok-' + e.id) } const q = await ate(x => x.pontos > antes, 2000); antes = q.pontos }
    else console.log('não acertou', e.id, 'na volta', e.volta + 1);
    if (e.passo === 2 && !e.volta) { await ate(x => x.fase === 'treno'); await p.waitForTimeout(700); await foto('treno-meio') }
  }
  await p.waitForSelector('#dnv', { timeout: 15000 }); await foto('fim');
  console.log({ feitos, voltas, pontos: antes, erros }); await fechar();
  for (const id of ['aperte', 'encha', 'ligue', 'martele', 'engraxe', 'encaixe']) assert(feitos[id], 'faltou completar ' + id);
  assert(falhou && voltas >= 1 && antes > 100); assert.deepStrictEqual(erros, []); console.log('ok');
})().catch(e => { console.error(e); process.exit(1) });
