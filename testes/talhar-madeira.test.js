// node testes/talhar-madeira.test.js [pasta-das-fotos]
const assert = require('assert'), path = require('path'), { abrir } = require('./ferramentas');
const pasta = process.argv[2];
const estado = p => p.evaluate(() => { const t = document.querySelector('#palco')?.talhar?.(); if (!t) return null; const { mascara, ...r } = t; return r; });
const pontos = p => p.evaluate(() => Natal._estado().jogadores.map(j => Natal._estado().pts[j.uid] || 0)[0]);

// Um traço do robô: procura a sobra mais perto que dá para raspar sem ferir a figura
const planejar = (p, de) => p.evaluate(de => {
  const t = document.querySelector('#palco').talhar(), { mascara: m, n, raios } = t, k = n / 100, g = 4;
  const alcance = Math.ceil((raios.dentro + 1) * k), raio = raios.raio * k;
  const livre = (x, y) => { // centro permitido: nenhuma parte da figura no raio que fere
    for (let a = 0; a < 16; a++) for (const f of [1, .5]) {
      const xx = Math.round(x + Math.cos(a * Math.PI / 8) * alcance * f), yy = Math.round(y + Math.sin(a * Math.PI / 8) * alcance * f);
      if (xx >= 0 && yy >= 0 && xx < n && yy < n && m[yy * n + xx] === 3) return false;
    }
    return m[Math.round(y) * n + Math.round(x)] !== 3;
  };
  const vale = (x, y) => { let s = 0; for (let j = -raio; j <= raio; j += 3) for (let i = -raio; i <= raio; i += 3) { const xx = Math.round(x + i), yy = Math.round(y + j); if (i * i + j * j < raio * raio && xx >= 0 && yy >= 0 && xx < n && yy < n && m[yy * n + xx] === 1) s++; } return s; };
  let melhor = null, nota = 0;
  for (let y = 2; y < n; y += g) for (let x = 2; x < n; x += g) {
    const s = vale(x, y); if (s < 2 || !livre(x, y)) continue;
    const q = s / (12 + (de ? Math.hypot(x - de.x, y - de.y) : 0)); if (q > nota) { nota = q; melhor = { x, y }; }
  }
  if (!melhor) return null;
  let caminho = !!de;
  if (de) for (let i = 0; i <= 12; i++) if (!livre(de.x + (melhor.x - de.x) * i / 12, de.y + (melhor.y - de.y) * i / 12)) caminho = false;
  const r = document.querySelector('#palco').getBoundingClientRect();
  return { ...melhor, reto: caminho, px: r.left + t.x + melhor.x / k * t.e, py: r.top + t.y + melhor.y / k * t.e + t.dedo };
}, de);

async function dedo(p) {
  const c = await p.context().newCDPSession(p);
  const toque = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y, id: 1 }] });
  return { desce: (x, y) => toque('touchStart', x, y), anda: (x, y) => toque('touchMove', x, y), sobe: () => toque('touchEnd') };
}

async function jogar(tam) {
  const foto = async nome => pasta && p.screenshot({ path: path.join(pasta, `${tam.width}-${nome}.png`) });
  const { p, erros, fechar } = await abrir('talhar-madeira', { viewport: tam });
  await p.waitForTimeout(500); await foto('0-inicio');
  // anota o fim na própria página: um toque atrasado do robô pode acertar "Jogar de novo"
  await p.evaluate(() => { const i = setInterval(() => { const s = Natal._estado(); if (s.fase === 'fim') { window.fimDaRodada = Object.values(s.pts)[0]; clearInterval(i); } }, 5); });
  const d = await dedo(p); let de = null, fotos = {}, invadiu = false, ultima = -1, trocas = 0, inicio = Date.now(), fase = '';
  for (;;) {
    const e = await estado(p); if (!e) break;
    if (e.fase !== fase) { fase = e.fase; if (e.indice < 5 && fase === 'lixa') { console.log(tam.width, 'peça', e.indice, 'capricho', e.capricho.toFixed(3), 'aos', ((Date.now() - inicio) / 1000).toFixed(1), 's'); await p.waitForTimeout(850); await foto('nota-' + e.indice); } }
    if (e.fase !== 'talha') { if (de) { await d.sobe(); de = null; } await p.waitForTimeout(60); continue; }
    if (e.indice !== ultima) { ultima = e.indice; await p.tap('[data-f=grosso]'); assert.equal((await estado(p))?.formao ?? 'grosso', 'grosso'); }
    if (e.progresso > .4 && !fotos[e.indice]) { fotos[e.indice] = 1; await foto('meio-' + e.indice); }
    if (e.indice === 1 && e.progresso > .5 && !invadiu) { // invade de propósito uma vez
      invadiu = true; if (de) await d.sobe(); de = null;
      const r = await p.evaluate(() => document.querySelector('#palco').getBoundingClientRect().top), X = u => e.x + u * e.e, Y = u => r + e.y + u * e.e + e.dedo;
      const antes = (await estado(p)).capricho;
      await d.desce(X(88), Y(66)); await d.anda(X(74), Y(66)); await foto('lascou'); await d.sobe();
      assert((await estado(p)).capricho < antes, 'invadir tem de custar capricho'); continue;
    }
    const alvo = await planejar(p, de).catch(() => null);
    if (!alvo) { if (de) await d.sobe(); de = null; if (e.formao === 'fino') { console.log('robô sem saída em', e.progresso); await foto('preso'); break; } await p.tap('[data-f=fino]').catch(() => {}); trocas++; continue; }
    if (!de || !alvo.reto) { if (de) await d.sobe(); await d.desce(alvo.px, alvo.py); } else await d.anda(alvo.px, alvo.py);
    de = { x: alvo.x, y: alvo.y };
  }
  await p.waitForTimeout(500); await foto('fim');
  const total = await p.evaluate(() => window.fimDaRodada);
  console.log(tam.width, 'pontos no fim', total, 'peças', ultima, 'trocas', trocas, 'erros', erros);
  assert(total > 100, 'a rodada tem de terminar com pontos'); assert(ultima >= 2, 'poucas peças'); assert.deepEqual(erros, []);
  await fechar();
}

// Rabiscar tudo sem cuidado não pode render pontos
async function rabiscar() {
  const { p, erros, fechar } = await abrir('talhar-madeira'); await p.waitForTimeout(500);
  const d = await dedo(p); let quebrou = false;
  await d.desce(30, 260);
  for (let y = 260; y < 640 && !quebrou; y += 14) { await d.anda((y - 260) % 28 ? 370 : 20, y); quebrou = (await estado(p)).fase === 'quebra'; }
  await d.sobe(); assert(quebrou, 'devia quebrar'); assert.equal(await pontos(p), 0);
  await p.waitForTimeout(500); if (pasta) await p.screenshot({ path: path.join(pasta, 'quebrou.png') });
  await p.waitForTimeout(1400); assert.equal((await estado(p)).fase, 'talha'); assert.deepEqual(erros, []); await fechar();
}

(async () => { await rabiscar(); await Promise.all([jogar({ width: 390, height: 780 }), jogar({ width: 360, height: 640 })]); console.log('ok'); })().catch(e => { console.error(e); process.exit(1); });
