/* Fábrica de presentes: arraste da esteira as peças do pedido e monte o brinquedo. */
{
  const TINTA = '#33110f', NEVE = '#fff8ef', OURO = '#ffc94d', VERMELHO = '#d3273a', VERDE = '#1b8a5e';
  const ACO = '#c3cfcc', ACO_ESCURO = '#566b6d', VIDRO = '#bfe3de', PELO = '#b5713a', PELO_CLARO = '#efc791';
  const PELE = '#b87247', CABELO = '#43201a', PAU = '#d9a05f';
  const TITULO = '"Lilita One",Nunito,sans-serif', TEXTO = 'Nunito,system-ui,sans-serif';

  const mistura = (a, b, p) => a + (b - a) * p;
  const limita = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = p => 1 - (1 - p) ** 3;
  const sorteia = lista => lista[Math.random() * lista.length | 0];

  /* ================= FORMAS (textos de caminho SVG) ================= */
  const circ = (x, y, r, ry = r) => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`;
  const ret = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
  const estrela = (x, y, R) => 'M' + Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? R * .5 : R, a = i * Math.PI / 5 - Math.PI / 2;
    return (x + Math.cos(a) * r).toFixed(1) + ' ' + (y + Math.sin(a) * r).toFixed(1);
  }).join('L') + 'Z';
  const coracao = (x, y, s) => `M${x} ${y + s}C${x - s * 1.7} ${y - s * .1} ${x - s} ${y - s * 1.25} ${x} ${y - s * .45}C${x + s} ${y - s * 1.25} ${x + s * 1.7} ${y - s * .1} ${x} ${y + s}Z`;

  /* ================= PINCÉIS =================
     Cada cor tem sempre a mesma estampa, para não depender só da cor. */
  const malha = (passo, f) => {
    let d = '';
    for (let y = -120, i = 0; y <= 120; y += passo, i++) for (let x = -120 + (i % 2) * passo / 2; x <= 120; x += passo) d += f(x, y);
    return new Path2D(d);
  };
  const listras = () => { let d = ''; for (let x = -260; x < 260; x += 20) d += `M${x} -120l240 240h9l-240 -240Z`; return new Path2D(d) };
  const TINTAS = {
    vermelho: { base: VERMELHO, estampa: listras(), cor: NEVE, flexao: ['vermelho', 'vermelha'] },
    verde: { base: VERDE, estampa: malha(16, (x, y) => circ(x, y, 3.4)), cor: NEVE, flexao: ['verde', 'verde'] },
    dourado: { base: OURO, estampa: malha(24, (x, y) => estrela(x, y, 7)), cor: '#c9771a', flexao: ['dourado', 'dourada'] },
    branco: { base: NEVE, flexao: ['branco', 'branca'] }
  };

  let fantasma = null; // {cor, traco}: quando ligado, as formas viram contorno de encaixe
  let espelho = 1;     // -1 dentro de um lado espelhado: mantém a luz vindo da esquerda
  const guardadas = new Map();
  function caminho(d) {
    let c = guardadas.get(d);
    if (!c) {
      const p = new Path2D(d), fora = new Path2D('M-400 -400H400V400H-400Z');
      fora.addPath(p); guardadas.set(d, c = { p, fora });
    }
    return c;
  }
  // forma cheia com contorno, estampa, sombra embaixo à direita e luz em cima à esquerda
  function forma(g, d, tinta, contorno = 3.2) {
    const { p, fora } = caminho(d);
    if (fantasma) { g.fillStyle = fantasma.cor; g.fill(p); g.lineWidth = 2.4; g.strokeStyle = fantasma.traco; g.stroke(p); return }
    const t = TINTAS[tinta];
    g.fillStyle = t ? t.base : tinta; g.fill(p);
    g.save(); g.clip(p);
    if (t && t.estampa) { g.fillStyle = t.cor; g.fill(t.estampa) }
    g.translate(-5 * espelho, -6); g.fillStyle = 'rgba(70,12,30,.24)'; g.fill(fora, 'evenodd');
    g.translate(8 * espelho, 9.5); g.fillStyle = 'rgba(255,255,255,.42)'; g.fill(fora, 'evenodd');
    g.restore();
    if (contorno) { g.lineWidth = contorno; g.strokeStyle = TINTA; g.lineJoin = 'round'; g.stroke(p) }
  }
  function mancha(g, d, cor) { if (fantasma) return; g.fillStyle = cor; g.fill(caminho(d).p) }
  function risco(g, d, cor, w = 3) { if (fantasma) return; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = cor; g.stroke(caminho(d).p) }
  // duas metades espelhadas; juntas na esteira, abertas no brinquedo (m.abre de 0 a 1)
  function par(g, m, junto, aberto, f) {
    for (const lado of [-1, 1]) {
      g.save(); g.translate(lado * mistura(junto, aberto, m.abre), 0); g.scale(lado, 1); espelho = lado; f(); espelho = 1; g.restore();
    }
  }
  // rosto: dormindo enquanto monta, acordado quando o brinquedo ganha vida
  function rosto(g, x, y, d, r, m) {
    if (fantasma) return;
    if (m.vivo) {
      for (const l of [-1, 1]) {
        g.beginPath(); g.arc(x + l * d, y, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = TINTA; g.stroke();
        g.beginPath(); g.arc(x + l * d + 1, y + 1, r * .58, 0, 7); g.fillStyle = TINTA; g.fill();
        g.beginPath(); g.arc(x + l * d - 1.5, y - 2, r * .24, 0, 7); g.fillStyle = '#fff'; g.fill();
      }
      g.beginPath(); g.arc(x, y + r + 1, d * .62, 0, Math.PI); g.closePath(); g.fillStyle = '#7d0f1d'; g.fill(); g.lineWidth = 2.4; g.stroke();
    } else {
      g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = TINTA;
      for (const l of [-1, 1]) { g.beginPath(); g.arc(x + l * d, y - 2, r * .8, .3, Math.PI - .3); g.stroke() }
      g.beginPath(); g.moveTo(x - 4, y + r + 4); g.lineTo(x + 4, y + r + 4); g.stroke();
    }
  }

  /* ================= PEÇAS COMUNS ================= */
  function roda(g, tinta, m) {
    forma(g, circ(0, 78, 22), tinta); forma(g, circ(0, 78, 10), PAU, 2.6);
    g.save(); g.translate(0, 78); g.rotate((m.giro || 0) * espelho); risco(g, 'M-6 0H6M0 -6V6', TINTA, 2.4); g.restore();
  }
  const rodas = aberto => ({ id: 'rodas', tipo: 'rodas', nome: 'rodas', genero: 'fp', caixa: [-49, 54, 98, 48], desenha: (g, t, m) => par(g, m, 26, aberto, () => roda(g, t, m)) });
  function laco(g, x, y, e, tinta) {
    g.save(); g.translate(x, y); g.scale(e, e);
    forma(g, 'M0 0L-29 -15Q-37 0 -29 17Z', tinta); forma(g, 'M0 0L29 -15Q37 0 29 17Z', tinta); forma(g, circ(0, 0, 8), tinta);
    g.restore();
  }

  /* ================= BRINQUEDOS =================
     Espaço de desenho: x de -100 a 100, y de -100 a 100; "chao" é onde ele apoia.
     Peça com "genero" varia na cor; com "formas" varia no formato.
     Peças com a mesma chave (tipo + opção) servem em qualquer brinquedo que as use. */
  const BRINQUEDOS = [
    {
      id: 'robo', nome: 'um robô', chao: 101, vida: 'danca',
      base(g, m) {
        forma(g, ret(-10, -26, 20, 20, 3), ACO_ESCURO); forma(g, ret(-26, 54, 52, 13, 4), ACO_ESCURO);
        forma(g, ret(-40, -12, 80, 70, 14), ACO); forma(g, ret(-27, 0, 54, 28, 6), '#24504a');
        risco(g, m.vivo ? 'M-20 14h8l5 -9 7 17 6 -12 4 4h9' : 'M-20 14H20', m.vivo ? OURO : '#7fb5a8', 3);
        mancha(g, circ(-18, 42, 5), VERMELHO); mancha(g, ret(-5, 37, 10, 10, 2), OURO); mancha(g, 'M13 47l6 -11 6 11Z', VERDE);
      },
      pecas: [
        { id: 'botas', nome: 'botas', genero: 'fp', atras: true, caixa: [-46, 60, 92, 42], desenha: (g, t, m) => par(g, m, 20, 23, () => { forma(g, ret(-8, 60, 15, 26, 3), ACO_ESCURO); forma(g, 'M-12 76H9Q24 82 24 100H-12Z', t) }) },
        { id: 'bracos', nome: 'braços', genero: 'mp', atras: true, caixa: [-34, -10, 68, 78], desenha: (g, t, m) => par(g, m, 18, 53, () => { g.rotate(-.12 * m.abre - (m.agita || 0) * 2.3); forma(g, 'M-7 65A14 14 0 1 1 7 65L4 54A5 5 0 1 0 -4 54Z', ACO_ESCURO); forma(g, ret(-10, -7, 20, 48, 10), t) }) },
        { id: 'antena', nome: 'antena', atras: true, caixa: [-18, -106, 36, 50], formas: { bola: 'antena de bola', estrela: 'antena de estrela', raio: 'antena de raio' }, desenha: (g, f) => { forma(g, ret(-3.5, -84, 7, 30, 2), ACO_ESCURO, 2.6); forma(g, { bola: circ(0, -91, 11), estrela: estrela(0, -88, 17), raio: 'M5 -106L-14 -84H-2L-6 -66L14 -90H2Z' }[f], { bola: VERMELHO, estrela: OURO, raio: NEVE }[f]) } },
        { id: 'cabeca', nome: 'cabeça', caixa: [-46, -72, 92, 56], formas: { quadrada: 'cabeça quadrada', redonda: 'cabeça redonda', coracao: 'cabeça de coração' }, desenha: (g, f, m) => { forma(g, ret(-44, -53, 88, 16, 5), ACO_ESCURO); forma(g, { quadrada: ret(-36, -69, 72, 48, 7), redonda: circ(0, -44, 37, 27), coracao: coracao(0, -46, 32) }[f], ACO); rosto(g, 0, -48, 14, 8, m) } }
      ]
    },
    {
      id: 'urso', nome: 'um ursinho', chao: 101, vida: 'pula',
      base(g, m) {
        par(g, { abre: 1 }, 0, 40, () => { g.save(); g.translate(0, 22); g.rotate(-.5 - (m.agita || 0) * 1.8); forma(g, ret(-10, -4, 20, 42, 10), PELO); g.restore() });
        forma(g, circ(0, 46, 40, 42), PELO); mancha(g, circ(0, 52, 26, 28), PELO_CLARO);
        par(g, { abre: 1 }, 0, 34, () => { forma(g, circ(0, 84, 17, 16), PELO); mancha(g, circ(1, 86, 9, 8), PELO_CLARO) });
        forma(g, circ(0, -20, 45, 38), PELO); mancha(g, circ(0, -5, 20, 15), PELO_CLARO); rosto(g, 0, -22, 19, 8, m);
        forma(g, circ(0, -11, 7, 5), TINTA, 0);
      },
      pecas: [
        { id: 'orelhas', nome: 'orelhas', atras: true, caixa: [-42, -101, 84, 72], formas: { urso: 'orelhas de urso', coelho: 'orelhas de coelho', rena: 'chifres de rena' }, desenha: (g, f, m) => par(g, m, 20, f === 'urso' ? 35 : 30, () => {
          if (f === 'urso') { forma(g, circ(0, -50, 17), PELO); mancha(g, circ(0, -49, 8), PELO_CLARO) }
          else if (f === 'coelho') { forma(g, 'M-9 -34Q-14 -98 2 -100Q18 -96 9 -34Z', NEVE); mancha(g, 'M-3 -44Q-6 -86 2 -88Q10 -84 4 -44Z', '#f2a6a0') }
          else forma(g, 'M-6 -34L-3 -62L-12 -74L-6 -79L0 -72L2 -98L10 -98L9 -74L19 -86L25 -80L10 -60L5 -34Z', '#7a4a26');
        }) },
        { id: 'colo', nome: 'colo', caixa: [-25, 30, 50, 50], formas: { coracao: 'coração no colo', estrela: 'estrela no colo', mel: 'pote de mel' }, tipos: { estrela: 'estrela' }, desenha: (g, f) => {
          if (f === 'mel') { forma(g, ret(-19, 41, 38, 36, 9), '#e9982a'); forma(g, ret(-15, 33, 30, 11, 4), NEVE); mancha(g, 'M-12 41h24v8q-4 6 -8 0q-4 10 -8 0q-4 5 -8 0Z', OURO) }
          else forma(g, f === 'estrela' ? estrela(0, 57, 25) : coracao(0, 53, 21), f === 'estrela' ? OURO : VERMELHO);
        } },
        { id: 'laco', tipo: 'laco', nome: 'laço', genero: 'ms', caixa: [-36, 1, 72, 36], desenha: (g, t) => laco(g, 0, 18, 1, t) },
        { id: 'gorro', nome: 'gorro', genero: 'ms', caixa: [-36, -100, 86, 62], desenha: (g, t) => { forma(g, 'M-28 -46Q-18 -94 12 -96Q36 -92 42 -68Q28 -76 22 -72Q28 -60 28 -46Z', t); forma(g, ret(-34, -54, 68, 14, 7), NEVE); forma(g, circ(41, -66, 8), NEVE) } }
      ]
    },
    {
      id: 'carro', nome: 'um carrinho', chao: 100, vida: 'corre',
      base(g, m) {
        forma(g, 'M-90 40Q-90 22 -72 22H64Q92 25 92 52V68Q92 76 84 76H-82Q-90 76 -90 68Z', PAU);
        risco(g, 'M-82 62H-30M34 62H84', '#a5692f', 3); forma(g, circ(82, 42, 8), OURO); rosto(g, 2, 44, 13, 7, m);
      },
      pecas: [
        { id: 'bandeira', nome: 'bandeira', genero: 'fs', atras: true, caixa: [-81, -64, 46, 92], desenha: (g, t) => { forma(g, ret(-78, -62, 6, 90, 2), ACO_ESCURO, 2.6); forma(g, 'M-72 -58H-36L-44 -44L-36 -28H-72Z', t) } },
        { id: 'carga', nome: 'carga', caixa: [-36, -101, 72, 82], formas: { pinheiro: 'pinheiro no teto', presente: 'presente no teto', neve: 'boneco de neve no teto' }, desenha: (g, f) => {
          if (f === 'pinheiro') { forma(g, ret(-6, -34, 12, 14, 2), '#7a4a26'); forma(g, 'M0 -92L24 -62H14L32 -32H-32L-14 -62H-24Z', '#156b49'); mancha(g, circ(-8, -52, 4) + circ(12, -44, 4) + circ(-14, -39, 4), VERMELHO); forma(g, estrela(0, -90, 11), OURO, 2.4) }
          else if (f === 'presente') { forma(g, ret(-30, -66, 60, 44, 4), VERMELHO); mancha(g, 'M-7 -65H7V-23H-7Z', OURO); laco(g, 0, -74, .7, OURO) }
          else { forma(g, circ(0, -42, 22, 20), NEVE); forma(g, circ(0, -71, 15), NEVE); forma(g, ret(-11, -99, 22, 17, 2), TINTA); mancha(g, 'M-11 -89H11V-85H-11Z', VERMELHO); mancha(g, circ(-5, -73, 2.2) + circ(5, -73, 2.2) + circ(0, -44, 2.4) + circ(0, -35, 2.4), TINTA); mancha(g, 'M0 -70L13 -66L0 -65Z', '#e9822a') }
        } },
        { id: 'cabine', nome: 'cabine', genero: 'fs', caixa: [-56, -26, 112, 54], desenha: (g, t) => { forma(g, 'M-54 27L-38 -18Q-36 -24 -30 -24H26Q32 -24 36 -18L55 27Z', t); forma(g, 'M-38 14L-29 -13H-5V14Z', VIDRO); forma(g, 'M5 14V-13H26L38 14Z', VIDRO) } },
        rodas(52)
      ]
    },
    {
      id: 'boneca', nome: 'uma boneca', chao: 101, vida: 'danca',
      base(g, m) {
        par(g, { abre: 1 }, 0, 14, () => forma(g, ret(-7, 46, 14, 50, 6), PELE));
        par(g, { abre: 1 }, 0, 20, () => { g.save(); g.translate(0, 8); g.rotate(-.6 - (m.agita || 0) * 1.7); forma(g, ret(-7, -4, 14, 48, 7), PELE); g.restore() });
        forma(g, ret(-8, -14, 16, 18, 4), PELE); forma(g, ret(-22, -2, 44, 54, 11), NEVE);
        forma(g, circ(0, -40, 35, 33), PELE); mancha(g, circ(-22, -30, 6, 4) + circ(22, -30, 6, 4), '#d9695a'); rosto(g, 0, -38, 14, 8, m);
      },
      pecas: [
        { id: 'sapatos', nome: 'sapatos', genero: 'mp', caixa: [-38, 80, 76, 22], desenha: (g, t, m) => par(g, m, 13, 14, () => forma(g, 'M-10 82H8Q23 86 23 100H-10Z', t)) },
        { id: 'vestido', nome: 'vestido', genero: 'ms', caixa: [-50, -4, 100, 80], desenha: (g, t) => { forma(g, 'M-22 -2Q0 8 22 -2L25 24L48 66Q0 82 -48 66L-25 24Z', t); forma(g, ret(-26, 20, 52, 10, 4), NEVE) } },
        { id: 'cabelo', nome: 'cabelo', caixa: [-54, -101, 108, 108], formas: { trancas: 'cabelo de tranças', cachos: 'cabelo cacheado', coque: 'cabelo com coque' }, desenha: (g, f) => {
          const franja = 'M-39 -28Q-46 -78 0 -78Q46 -78 39 -28Q34 -52 10 -58Q-10 -50 -30 -48Q-36 -40 -39 -28Z';
          if (f === 'trancas') { for (const l of [-1, 1]) { for (const [y, r] of [[-22, 11], [-7, 10], [6, 9]]) forma(g, circ(l * 42, y, r), CABELO, 2.6); mancha(g, ret(l * 42 - 8, 11, 16, 6, 3), VERMELHO) } forma(g, franja, CABELO) }
          if (f === 'cachos') for (const [x, y, r] of [[-42, -14, 11], [42, -14, 11], [-44, -34, 13], [44, -34, 13], [-37, -56, 14], [37, -56, 14], [-20, -70, 14], [20, -70, 14], [0, -75, 15]]) forma(g, circ(x, y, r), CABELO, 2.6);
          if (f === 'coque') { forma(g, circ(0, -85, 15), CABELO); forma(g, franja, CABELO); mancha(g, ret(-10, -77, 20, 6, 3), OURO) }
        } },
        { id: 'laco', tipo: 'laco', nome: 'laço', genero: 'ms', caixa: [4, -80, 48, 26], desenha: (g, t) => laco(g, 28, -66, .66, t) }
      ]
    },
    {
      id: 'foguete', nome: 'um foguete', chao: 90, vida: 'voa',
      base(g, m) {
        if (m.vivo) { const k = 1 + Math.sin(m.t * 50) * .15; g.save(); g.translate(0, 84); g.scale(1, k); forma(g, 'M-24 0Q-26 30 0 62Q26 30 24 0Z', '#e9822a'); mancha(g, 'M-12 0Q-13 18 0 36Q13 18 12 0Z', OURO); g.restore() }
        forma(g, 'M-32 -42Q-46 10 -32 64H32Q46 10 32 -42Z', '#eadfce'); risco(g, 'M-34 54H34', '#c9b59a', 3); rosto(g, 0, 34, 14, 8, m);
      },
      pecas: [
        { id: 'asas', nome: 'asas', genero: 'fp', atras: true, caixa: [-46, 8, 92, 80], desenha: (g, t, m) => par(g, m, 4, 32, () => forma(g, 'M0 10Q38 28 40 86L0 62Z', t)) },
        { id: 'turbina', nome: 'turbina', genero: 'fs', atras: true, caixa: [-34, 60, 68, 30], desenha: (g, t) => forma(g, 'M-23 61H23L32 84Q0 94 -32 84Z', t) },
        { id: 'bico', nome: 'bico', genero: 'ms', caixa: [-37, -102, 74, 68], desenha: (g, t) => forma(g, 'M-34 -41Q-28 -80 0 -100Q28 -80 34 -41Q0 -33 -34 -41Z', t) },
        { id: 'janela', nome: 'janela', caixa: [-28, -36, 56, 54], formas: { redonda: 'janela redonda', estrela: 'janela de estrela', coracao: 'janela de coração' }, desenha: (g, f) => {
          const d = (r, k) => f === 'redonda' ? circ(0, -8, r) : f === 'estrela' ? estrela(0, -7, r * 1.35) : coracao(0, -10, k);
          forma(g, d(20, 22), ACO_ESCURO); forma(g, d(13, 14), VIDRO, 2.4);
        } }
      ]
    },
    {
      id: 'trem', nome: 'um trenzinho', chao: 100, vida: 'corre',
      base(g, m) {
        forma(g, 'M74 58H90L99 92H76Z', OURO); forma(g, ret(-34, -2, 110, 54, 18), '#7d9a93'); risco(g, 'M56 2V48', '#4f6d67', 4);
        forma(g, ret(-86, 48, 170, 18, 6), ACO_ESCURO); rosto(g, 14, 20, 14, 8, m);
      },
      pecas: [
        { id: 'chamine', nome: 'chaminé', atras: true, caixa: [18, -56, 56, 62], formas: { reta: 'chaminé reta', funil: 'chaminé de funil', redonda: 'chaminé redonda' }, desenha: (g, f) => {
          forma(g, { reta: ret(34, -46, 24, 50, 3), funil: 'M37 4V-14L22 -44H70L55 -14V4Z', redonda: 'M38 4V-8A21 21 0 1 1 54 -8V4Z' }[f], ACO_ESCURO);
          forma(g, { reta: ret(29, -54, 34, 11, 4), funil: ret(19, -54, 54, 11, 4), redonda: ret(34, -54, 24, 9, 4) }[f], OURO);
        } },
        { id: 'cabine', nome: 'cabine', genero: 'fs', caixa: [-93, -62, 80, 114], desenha: (g, t) => { forma(g, ret(-82, -48, 58, 98, 4), t); forma(g, ret(-70, -32, 34, 32, 5), VIDRO); forma(g, ret(-91, -60, 76, 15, 6), ACO_ESCURO) } },
        { id: 'frente', nome: 'frente', caixa: [54, -2, 46, 46], formas: { estrela: 'estrela na frente', farol: 'farol na frente', sino: 'sino na frente' }, tipos: { estrela: 'estrela' }, desenha: (g, f) => {
          if (f === 'estrela') forma(g, estrela(77, 22, 23), OURO);
          if (f === 'farol') { forma(g, circ(77, 21, 20), ACO_ESCURO); forma(g, circ(77, 21, 12), '#fff0b8', 2.6) }
          if (f === 'sino') { forma(g, circ(77, 38, 5), TINTA, 0); forma(g, 'M58 35Q64 30 64 18Q64 3 77 2Q90 3 90 18Q90 30 96 35Z', OURO) }
        } },
        rodas(46)
      ]
    }
  ];
  for (const b of BRINQUEDOS) for (const p of b.pecas) { p.b = b; p.opcoes = p.formas ? Object.keys(p.formas) : Object.keys(TINTAS) }

  const chave = (p, op) => (p.tipos && p.tipos[op] || p.tipo || p.b.id + '-' + p.id) + ':' + op;
  function descreve(p, op) {
    if (p.formas) return p.formas[op];
    return p.nome + ' ' + TINTAS[op].flexao[p.genero[0] === 'f' ? 1 : 0] + (p.genero[1] === 'p' ? 's' : '');
  }
  const PARADO = { abre: 1 };
  // desenha o brinquedo com a origem já no centro; "tem(i)" diz se a peça i está no lugar
  function desenhaBrinquedo(g, ped, tem, m = PARADO, pulo) {
    const cada = atras => ped.b.pecas.forEach((p, i) => {
      if (!!p.atras !== atras || !tem(i)) return;
      const e = pulo ? pulo(i) : 1;
      if (e === 1) return p.desenha(g, ped.op[i], m);
      const [x, y, w, h] = p.caixa; g.save(); g.translate(x + w / 2, y + h / 2); g.scale(e, e); g.translate(-x - w / 2, -y - h / 2); p.desenha(g, ped.op[i], m); g.restore();
    });
    cada(true); ped.b.base(g, m); cada(false);
  }
  // desenha uma peça solta centrada em (x, y)
  function desenhaPeca(g, p, op, x, y, e, abre = 0, giro = 0) {
    const [cx, cy, w, h] = p.caixa;
    g.save(); g.translate(x, y); g.rotate(giro); g.scale(e, e); g.translate(-cx - w / 2, -cy - h / 2); p.desenha(g, op, { abre }); g.restore();
  }

  /* ================= PEDIDOS (iguais em todos os celulares) ================= */
  const CRIANCAS = ['Duda', 'Théo', 'Lia', 'Caio', 'Nina', 'Zeca', 'Malu', 'Ivo', 'Gabi', 'Rafa', 'Cecília', 'Otto'];
  function geraPedidos(rnd, n) {
    const embaralha = v => { v = [...v]; for (let i = v.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [v[i], v[j]] = [v[j], v[i]] } return v };
    const nomes = embaralha(CRIANCAS), lista = []; let saco = [];
    for (let i = 0; i < n; i++) {
      if (!saco.length) { saco = embaralha(BRINQUEDOS); if (i && saco[0] === lista[i - 1].b) saco.push(saco.shift()) }
      const b = saco.shift(), faltam = i < 2 ? 2 : i < 5 ? 3 : 4;
      lista.push({ n: i, b, crianca: nomes[i % nomes.length], op: b.pecas.map(p => p.opcoes[rnd() * p.opcoes.length | 0]), falta: embaralha([0, 1, 2, 3]).slice(0, faltam).sort(), dobro: i % 5 === 4 });
    }
    return lista;
  }

  /* ================= O JOGO ================= */
  function montar(ctx) {
    const v = ctx.tela(), g = v.g, dpr = Math.min(2, devicePixelRatio || 1);
    const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const pedidos = geraPedidos(ctx.aleatorio, 60);
    const L = {};                        // medidas da tela
    let agora = 0, atual = 0, ped = pedidos[0], fase = 'chega', tFase = 0;
    let postas = new Map();              // peça i -> hora em que encaixou
    let inicioPedido = 0, ultimoAcerto = 0, algumAcerto = false, sequencia = 0;
    let esteira = [], errosSeguidos = 0, rolo = 0;
    let mao = null, voos = [];           // peça na mão; peças voando sozinhas
    let particulas = [], textos = [], fala = null, humor = { tipo: 'normal', ate: 0 }, tremor = 0, bipe = 6;
    let fundo, carta, sprites = new Map(), parado = {}; // parado: brinquedo já desenhado

    const folha = (l, a) => { const c = document.createElement('canvas'); c.width = Math.ceil(l * dpr); c.height = Math.ceil(a * dpr); const q = c.getContext('2d'); q.scale(dpr, dpr); return { c, g: q, l, a } };
    const colar = (f, x, y) => g.drawImage(f.c, x, y, f.l, f.a);
    const multiplicador = () => sequencia >= 14 ? 3 : sequencia >= 6 ? 2 : 1;
    const jogando = () => ctx.rolando() && ctx.restante() > 0;
    const faltando = () => ped.falta.filter(i => !postas.has(i));
    const falar = (t, s = 1.6) => { fala = { t, ate: agora + s } };

    /* ---------- medidas e desenhos guardados ---------- */
    function medir() {
      const l = L.l = Math.max(200, v.l), a = L.a = Math.max(300, v.a);
      L.cartaA = 138; L.esteiraA = limita(a * .2, 112, 140); L.esteiraY = a - L.esteiraA; L.pecaY = L.esteiraY + 12 + (L.esteiraA - 34) / 2;
      L.vao = L.esteiraA - 38; L.passo = L.vao + 14;
      L.chao = L.esteiraY - 32; L.x = l / 2; L.topo = L.cartaA + 18;
      L.e = limita(Math.min((L.chao - L.topo) / 208, l / 250), .5, 1.75);
      sprites = new Map(); parado = {}; fundo = pintaFundo(); carta = pintaCarta(ped);
    }
    v.aoMudar = medir;

    function pintaFundo() {
      const f = folha(L.l, L.a), q = f.g, { l, a, chao, esteiraY } = L;
      q.fillStyle = '#0e5a40'; q.fillRect(0, 0, l, a);
      q.fillStyle = '#12694a'; for (let x = 0; x < l; x += 44) q.fillRect(x, 0, 22, chao);
      // luz da luminária sobre o brinquedo
      const luz = q.createRadialGradient(L.x - 20, chao - 105 * L.e, 20, L.x, chao - 90 * L.e, 150 * L.e);
      luz.addColorStop(0, 'rgba(255,240,205,.98)'); luz.addColorStop(.6, 'rgba(255,224,160,.92)'); luz.addColorStop(.82, 'rgba(255,212,120,.45)'); luz.addColorStop(1, 'rgba(255,201,77,0)');
      q.fillStyle = luz; q.fillRect(0, 0, l, chao);
      // janela com a noite lá fora
      const jx = 16, jy = L.topo + 8, jl = 76, ja = Math.min(96, chao - 150 - jy);
      L.janela = null;
      if (ja > 50) {
        L.janela = { x: jx, y: jy, l: jl, a: ja };
        q.fillStyle = '#5b2a1a'; q.beginPath(); q.roundRect(jx - 7, jy - 7, jl + 14, ja + 14, 12); q.fill();
        q.fillStyle = '#16324a'; q.beginPath(); q.roundRect(jx, jy, jl, ja, 7); q.fill(); q.save(); q.clip();
        q.fillStyle = '#ffe9b8'; q.beginPath(); q.arc(jx + 56, jy + 20, 10, 0, 7); q.fill();
        q.fillStyle = '#0c3f33'; q.beginPath(); q.moveTo(jx + 22, jy + ja - 58); q.lineTo(jx + 42, jy + ja); q.lineTo(jx + 2, jy + ja); q.fill();
        q.fillStyle = NEVE; q.beginPath(); q.ellipse(jx + 34, jy + ja + 4, 60, 18, 0, 0, 7); q.fill(); q.restore();
        q.fillStyle = '#7a3d24'; q.fillRect(jx + jl / 2 - 3, jy, 6, ja); q.fillRect(jx, jy + ja / 2 - 3, jl, 6);
        q.fillStyle = NEVE; q.beginPath(); q.roundRect(jx - 11, jy + ja + 2, jl + 22, 11, 5); q.fill();
      }
      // prateleira com potes de tinta (mesmas estampas das peças)
      const py = chao - Math.max(64, 74 * L.e * .8);
      q.fillStyle = '#5b2a1a'; q.fillRect(l - 74, py, 74, 9); q.fillStyle = '#7a3d24'; q.fillRect(l - 74, py, 74, 4);
      [['vermelho', l - 54], ['verde', l - 22]].forEach(([t, x]) => { q.save(); q.translate(x, py); q.scale(.62, .62); forma(q, ret(-20, -40, 40, 40, 5), t); forma(q, ret(-23, -48, 46, 11, 4), ACO); q.restore() });
      // bancada
      q.fillStyle = '#8a4b28'; q.fillRect(0, chao - 30, l, esteiraY - chao + 30);
      q.fillStyle = '#c98a4b'; q.fillRect(0, chao - 30, l, 44); q.fillStyle = '#e2ab6b'; q.fillRect(0, chao - 30, l, 5);
      q.strokeStyle = 'rgba(122,61,36,.4)'; q.lineWidth = 2; for (const [y, x0, x1] of [[chao - 17, 0, .4], [chao - 8, .3, 1], [chao + 4, .05, .7]]) { q.beginPath(); q.moveTo(l * x0, y); q.lineTo(l * x1, y); q.stroke() }
      q.fillStyle = '#6b341c'; q.fillRect(0, chao + 14, l, 5);
      // corpo da esteira
      q.fillStyle = '#4a0c16'; q.fillRect(0, esteiraY, l, a - esteiraY);
      q.fillStyle = '#6d1120'; q.fillRect(0, esteiraY + 12, l, a - esteiraY - 34);
      q.fillStyle = '#e3a834'; q.fillRect(0, esteiraY, l, 12); q.fillStyle = OURO; q.fillRect(0, esteiraY, l, 5);
      q.fillStyle = '#b87f22'; q.fillRect(0, a - 22, l, 22); q.fillStyle = '#e3a834'; q.fillRect(0, a - 22, l, 6);
      return f;
    }

    function pintaCarta(p) {
      const l = L.l - 20, a = L.cartaA, f = folha(l, a), q = f.g;
      q.fillStyle = 'rgba(20,10,10,.28)'; q.beginPath(); q.roundRect(3, 5, l - 3, a - 5, 14); q.fill();
      q.save(); q.beginPath(); q.roundRect(0, 0, l - 3, a - 5, 14); q.clip();
      for (let x = -a, i = 0; x < l; x += 18, i++) { q.fillStyle = p.dobro ? [OURO, '#e39a1f'][i % 2] : [VERMELHO, NEVE, VERDE, NEVE][i % 4]; q.beginPath(); q.moveTo(x, a); q.lineTo(x + 18, a); q.lineTo(x + 18 + a, 0); q.lineTo(x + a, 0); q.fill() }
      q.restore();
      q.fillStyle = p.dobro ? '#fff3cf' : '#fffaf2'; q.beginPath(); q.roundRect(7, 7, l - 17, a - 19, 9); q.fill();
      // retrato do brinquedo pronto
      const lado = 106; q.fillStyle = '#ffe3a6'; q.beginPath(); q.roundRect(13, 13, lado, lado, 8); q.fill();
      q.save(); q.translate(13 + lado / 2, 13 + lado / 2 + 1); q.scale(.485, .485); q.translate(0, (100 - p.b.chao) / 2); desenhaBrinquedo(q, p, () => true); q.restore();
      // texto e lista
      const x = 13 + lado + 13, larg = l - x - 14; q.textBaseline = 'alphabetic'; q.textAlign = 'left';
      const cabe = (t, peso, tam, fam) => { do q.font = `${peso} ${tam}px ${fam}`; while (q.measureText(t).width > larg && --tam > 13) };
      const titulo = `${p.crianca} quer ${p.b.nome}`; q.fillStyle = '#a3172a'; cabe(titulo, 400, 21, TITULO); q.fillText(titulo, x, 32);
      const passo = Math.min(21, 80 / p.falta.length), y0 = 53 + (4 - p.falta.length) * 3;
      p.falta.forEach((i, n) => {
        const y = y0 + n * passo, ok = p === ped && postas.has(i), t = descreve(p.b.pecas[i], p.op[i]);
        q.fillStyle = ok ? VERDE : '#fff'; q.strokeStyle = ok ? VERDE : '#8d6a5c'; q.lineWidth = 2; q.beginPath(); q.roundRect(x, y - 13, 15, 15, 4); q.fill(); q.stroke();
        if (ok) { q.strokeStyle = '#fff'; q.lineWidth = 3; q.lineCap = 'round'; q.beginPath(); q.moveTo(x + 3.5, y - 6); q.lineTo(x + 6.5, y - 2.5); q.lineTo(x + 12, y - 9.5); q.stroke() }
        q.fillStyle = ok ? '#4d6b5e' : TINTA; let tam = 16; do q.font = `800 ${tam}px ${TEXTO}`; while (q.measureText(t).width > larg - 22 && --tam > 13); q.fillText(t, x + 22, y);
      });
      return f;
    }
    const repintaCarta = () => { carta = pintaCarta(ped) };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (L.l) repintaCarta() });

    const escalaNaEsteira = p => Math.min(L.vao / p.caixa[2], L.vao / p.caixa[3], 1.15);
    function sprite(p, op) {
      const k = p.b.id + p.id + op; let s = sprites.get(k);
      if (!s) { const lado = L.vao + 8; s = folha(lado, lado); desenhaPeca(s.g, p, op, lado / 2, lado / 2, escalaNaEsteira(p)); sprites.set(k, s) }
      return s;
    }

    /* ---------- esteira ---------- */
    // pedido para o qual a esteira trabalha: durante a festa do brinquedo, já é o próximo
    const alvo = () => fase === 'vive' ? pedidos[(atual + 1) % pedidos.length] : ped;
    const precisa = () => { const p = alvo(); return p.falta.filter(i => p !== ped || !postas.has(i)).map(i => ({ p: p.b.pecas[i], op: p.op[i], k: chave(p.b.pecas[i], p.op[i]) })) };
    const velocidade = () => 60 + Math.min(1, atual / 9) * 34;

    function novaPeca(x) {
      const quer = precisa(), naEsteira = new Set(esteira.filter(o => o.x > 150 || o === (mao && mao.o)).map(o => o.k));
      const ausentes = quer.filter(q => !naEsteira.has(q.k)), nenhuma = ausentes.length === quer.length;
      // sem peça certa à vista, a próxima é certa; e nunca mais de duas erradas seguidas
      if (ausentes.length && (nenhuma || errosSeguidos >= 2 || Math.random() < .42)) { errosSeguidos = 0; const c = sorteia(ausentes); return { ...c, x, fase: Math.random() * 6 } }
      errosSeguidos++;
      const p = alvo(), proibidas = new Set(p.b.pecas.map((q, i) => chave(q, p.op[i]))); esteira.slice(-2).forEach(o => proibidas.add(o.k));
      const parecida = limita(.1 + atual * .1, .1, .75);
      for (let tenta = 0; tenta < 40; tenta++) {
        const q = Math.random() < parecida && quer.length ? sorteia(quer).p : sorteia(sorteia(BRINQUEDOS).pecas), op = sorteia(q.opcoes), k = chave(q, op);
        if (!proibidas.has(k)) return { p: q, op, k, x, fase: Math.random() * 6 };
      }
      const c = sorteia(quer); return { ...c, x, fase: 0 };
    }
    function andaEsteira(dt) {
      const anda = velocidade() * dt; rolo = (rolo + anda) % 28;
      esteira.forEach(o => { o.x -= anda }); esteira = esteira.filter(o => o.x > -60 || (mao && mao.o === o));
      const ultima = esteira.reduce((m, o) => Math.max(m, o.x), -1e9);
      if (ultima < L.l + 45 - L.passo) esteira.push(novaPeca(L.l + 45));
    }

    /* ---------- efeitos ---------- */
    function estoura(x, y, n, cores, forca = 190) {
      for (let i = 0; i < n && particulas.length < 130; i++) {
        const a = Math.random() * 6.28, f = forca * (.35 + Math.random() * .65);
        particulas.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f - 70, r: 3 + Math.random() * 4, giro: Math.random() * 6, cor: sorteia(cores), tipo: i % 3, t: 0, dura: .5 + Math.random() * .5 });
      }
    }
    const FESTA = [OURO, NEVE, VERMELHO, VERDE];
    const flutua = (t, x, y, cor, tam = 24) => textos.push({ t, x: limita(x, 60, L.l - 60), y, cor, tam, t0: agora });
    const lugar = p => ({ x: L.x + (p.caixa[0] + p.caixa[2] / 2) * L.e, y: L.chao + (p.caixa[1] + p.caixa[3] / 2 - p.b.chao) * L.e });

    /* ---------- toque ---------- */
    const local = e => { const r = v.c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
    ctx.evento(v.c, 'pointerdown', e => {
      if (!jogando() || mao) return;
      const [x, y] = local(e); if (y < L.esteiraY - 24) return;
      let o = null, perto = 66;
      for (const q of esteira) { const d = Math.abs(q.x - x); if (!q.volta && d < perto) { perto = d; o = q } }
      if (!o) return;
      e.preventDefault(); mao = { o, id: e.pointerId, x, y, x0: x, y0: y, px: x, py: L.pecaY, t: 0, longe: 0 };
      ctx.som('toque'); ctx.vibrar(12);
    });
    ctx.evento(window, 'pointermove', e => { if (mao && e.pointerId === mao.id) { [mao.x, mao.y] = local(e); mao.longe = Math.max(mao.longe, Math.hypot(mao.x - mao.x0, mao.y - mao.y0)) } });
    ctx.evento(window, 'pointerup', e => { if (mao && e.pointerId === mao.id) { [mao.x, mao.y] = local(e); solta() } });
    ctx.evento(window, 'pointercancel', e => { if (mao && e.pointerId === mao.id) devolve() });

    const pontoDaPeca = m => ({ x: m.x, y: m.y - 72 });     // a peça fica acima do dedo
    const noBrinquedo = q => Math.abs(q.x - L.x) < Math.min(L.l / 2 - 24, 100 * L.e + 12) && q.y > L.chao - 215 * L.e - 20 && q.y < L.chao + 22;

    function devolve() { // volta para a esteira sem castigo
      const { o, px, py } = mao; mao = null; o.volta = { x: px, y: py, t: 0 };
    }
    function solta() {
      const q = pontoDaPeca(mao);
      if (mao.longe < 24) { falar('Arraste até o brinquedo!'); return devolve() }
      if (!noBrinquedo(q) || fase !== 'monta' || !jogando()) return devolve();
      const { o, px, py } = mao, i = faltando().find(n => chave(ped.b.pecas[n], ped.op[n]) === o.k);
      esteira.splice(esteira.indexOf(o), 1); mao = null;
      if (i === undefined) erra(o, px, py); else acerta(i, o, px, py);
    }

    function erra(o, x, y) {
      sequencia = 0; ctx.som('erro'); ctx.vibrar([40, 40, 90]); tremor = .25;
      humor = { tipo: 'susto', ate: agora + 1 }; falar(sorteia(['Essa não!', 'Olhe a cartinha!', 'Não é essa!']));
      voos.push({ o, x, y, t: 0, dura: .8, vx: (x < L.x ? -1 : 1) * 200, vy: -330 });
      marca = { x, y, ate: agora + .55 };
    }
    let marca = null; // X grande no lugar do erro

    function acerta(i, o, x, y) {
      sequencia++; const antes = multiplicador(), ganho = 4 * antes * (ped.dobro ? 2 : 1);
      postas.set(i, Infinity); ultimoAcerto = agora; algumAcerto = true;
      const p = ped.b.pecas[i], meu = ped;
      voos.push({ o: { p, op: ped.op[i] }, x, y, t: 0, dura: .13, para: lugar(p), fim() {
        if (ped !== meu) return; postas.set(i, agora); const c = lugar(p);
        ctx.som('madeira'); ctx.som('ponto'); ctx.vibrar(25); estoura(c.x, c.y, 12, FESTA); flutua('+' + ganho, c.x, c.y - 24, NEVE); ctx.somar(ganho); repintaCarta();
        humor = { tipo: 'feliz', ate: agora + .6 };
        if (sequencia === 6 || sequencia === 14) { flutua(`Pontos x${multiplicador()}!`, L.x, L.topo + 40, OURO, 32); ctx.som('sino') }
        if (!faltando().length) completa();
      } });
    }
    const bonusAgora = () => { const s = ped.falta.length * 3.2; return Math.round(12 * limita(1 - (agora - inicioPedido - s * .35) / (s * 1.3), 0, 1)) };
    function completa() {
      const bonus = bonusAgora(), ganho = (12 + bonus) * multiplicador() * (ped.dobro ? 2 : 1);
      ped.bonus = bonus; fase = 'vive'; tFase = 0; errosSeguidos = 2;
      ctx.somar(ganho); ctx.som('sino'); ctx.vibrar([30, 30, 70]);
      flutua('+' + ganho, L.x, L.chao - 150 * L.e, OURO, 38); if (bonus >= 8) falar('Que rapidez!'); else falar('Pronto!');
      estoura(L.x, L.chao - 90 * L.e, 34, FESTA, 330); humor = { tipo: 'feliz', ate: agora + 1.2 };
    }
    function proximo() {
      atual = (atual + 1) % pedidos.length; ped = pedidos[atual]; postas = new Map(); fase = 'chega'; tFase = 0; repintaCarta();
      if (ped.dobro) { falar('Este vale o dobro!', 2); ctx.som('sino') }
    }

    /* ---------- atualização ---------- */
    let carimbou = false, partiu = false;
    const VIVE = 1.35, CHEGA = .3;
    function atualiza(dt) {
      agora += dt; tFase += dt; tremor = Math.max(0, tremor - dt);
      if (ctx.rolando()) andaEsteira(dt); else inicioPedido = ultimoAcerto = agora;
      if (fase === 'chega' && tFase > CHEGA) { fase = 'monta'; tFase = 0; inicioPedido = ultimoAcerto = agora; carimbou = partiu = false; ctx.rolando() && ctx.som('madeira') }
      if (fase === 'vive') {
        if (!carimbou && tFase > .16) { carimbou = true; ctx.som('madeira'); ctx.vibrar(40); tremor = .12 }
        if (!partiu && tFase > .75) { partiu = true; ctx.som({ corre: 'motor', voa: 'arremesso' }[ped.b.vida] || 'toque') }
        if (partiu && (ped.b.vida === 'corre' || ped.b.vida === 'voa') && particulas.length < 90) { const q = poseViva(tFase); particulas.push({ x: L.x + q.x - (ped.b.vida === 'corre' ? 80 * L.e : 0), y: L.chao + q.y - 12, vx: (Math.random() - .5) * 90, vy: -20 - Math.random() * 30, r: 7 + Math.random() * 6, cor: NEVE, tipo: 1, giro: 0, t: 0, dura: .5, leve: true }) }
        if (tFase > VIVE) proximo();
      }
      if (mao) {
        mao.t += dt; const q = pontoDaPeca(mao), k = 1 - Math.exp(-dt * 34); mao.px = mistura(mao.px, q.x, k); mao.py = mistura(mao.py, q.y, k);
        if (!jogando()) devolve();
      }
      esteira.forEach(o => { if (o.volta && (o.volta.t += dt / .2) >= 1) o.volta = null });
      const prontos = voos.filter(q => (q.t += dt) >= q.dura); voos = voos.filter(q => q.t < q.dura); prontos.forEach(q => q.fim && q.fim());
      for (const q of particulas) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (!q.leve) q.vy += 520 * dt; q.giro += dt * 6 }
      particulas = particulas.filter(q => q.t < q.dura); textos = textos.filter(q => agora - q.t0 < 1);
      const r = Math.ceil(ctx.restante()); if (ctx.rolando() && r < bipe && r > 0) { bipe = r; ctx.som('bipe') }
    }

    /* ---------- desenho ---------- */
    // movimento do brinquedo vivo: festeja no lugar e depois sai de cena
    function poseViva(t) {
      const e = L.e, tipo = ped.b.vida, sai = Math.max(0, t - .75) / .6, onda = Math.sin(t * 17);
      const q = { x: 0, y: 0, giro: 0, sx: 1, sy: 1, agita: Math.min(1, t * 6) * (.75 + onda * .25) };
      if (tipo === 'corre') { q.x = sai * sai * (L.l * .5 + 120 * e) - (t < .75 ? Math.sin(t * 4.2) * 14 : 0); q.y = -Math.abs(onda) * 5 * e; q.giro = sai ? -.07 : onda * .02 }
      else if (tipo === 'voa') { q.x = sai ? 0 : Math.sin(t * 70) * 2.5; q.y = -sai * sai * (L.chao + 130 * e) - Math.min(1, t * 2) * 12 }
      else { const h = Math.abs(Math.sin(t * 8.5)); q.y = -h * 32 * e; q.sy = .94 + h * .1; q.sx = 1.06 - h * .1; q.giro = tipo === 'danca' ? Math.sin(t * 8.5) * .13 : 0; q.x = sai * sai * (L.l * .5 + 110 * e) }
      return q;
    }
    function sombra(x, y, rx, a = .26) { g.fillStyle = `rgba(60,20,10,${a})`; g.beginPath(); g.ellipse(x, y, rx, rx * .13, 0, 0, 7); g.fill() }

    function desenhaBancada() {
      const e = L.e;
      if (fase === 'vive') {
        const q = poseViva(tFase); sombra(L.x + q.x + 6, L.chao, 74 * e * (ped.b.vida === 'voa' ? Math.max(0, 1 + q.y / 300) : 1));
        g.save(); g.translate(L.x + q.x, L.chao + q.y); g.rotate(q.giro); g.scale(e * q.sx, e * q.sy); g.translate(0, -ped.b.chao);
        desenhaBrinquedo(g, ped, () => true, { abre: 1, vivo: true, agita: q.agita, giro: tFase * tFase * 14, t: tFase }); g.restore(); return;
      }
      const c = fase === 'chega' ? limita(tFase / CHEGA, 0, 1) : 1, queda = (1 - c * c) * -(L.chao - 40);
      sombra(L.x + 6, L.chao, 74 * e * (.5 + c * .5));
      const amassa = fase === 'monta' ? Math.exp(-tFase * 9) * Math.cos(tFase * 28) * .09 : 0;
      g.save(); g.translate(L.x, L.chao + queda); g.scale(e * (1 + amassa), e * (1 - amassa)); g.translate(0, -ped.b.chao);
      const encaixada = i => !ped.falta.includes(i) || (postas.has(i) && postas.get(i) !== Infinity);
      const pulo = i => { const d = agora - (postas.get(i) ?? -9); return d < .3 ? 1 + Math.sin(d / .3 * Math.PI) * .2 : 1 };
      if (ped.falta.some(i => pulo(i) !== 1)) desenhaBrinquedo(g, ped, encaixada, PARADO, pulo);
      else { // sem nada pulando, usa a imagem guardada: poupa o celular
        const k = atual + ':' + ped.falta.filter(encaixada);
        if (parado.k !== k) { const f = folha(210 * e, 216 * e); f.g.scale(e, e); f.g.translate(105, 110); desenhaBrinquedo(f.g, ped, encaixada); parado = { k, f } }
        g.drawImage(parado.f.c, -105, -110, parado.f.c.width / dpr / e, parado.f.c.height / dpr / e);
      }
      // encaixes vazios: contorno tracejado; acendem quando há peça na mão
      const aceso = mao && noBrinquedo(pontoDaPeca(mao)), pulsa = .5 + Math.sin(agora * 6) * .5;
      fantasma = { cor: aceso ? `rgba(255,201,77,${.5 + pulsa * .2})` : `rgba(255,255,255,${.34 + pulsa * .14})`, traco: aceso ? '#7d0f1d' : 'rgba(51,17,15,.72)' };
      g.setLineDash([7, 5]); g.lineDashOffset = -agora * 14;
      ped.falta.forEach(i => { if (!encaixada(i)) ped.b.pecas[i].desenha(g, ped.op[i], PARADO) });
      g.setLineDash([]); fantasma = null; g.restore();
    }

    function pintaDuende(g, tipo) {
      for (const l of [-1, 1]) { g.save(); g.translate(l * 27, -16); g.rotate(tipo === 'normal' ? 0 : l * 2.5); forma(g, ret(-7, -4, 14, 34, 7), VERMELHO); if (tipo !== 'normal') forma(g, circ(0, 31, 8), NEVE); g.restore() }
      forma(g, 'M-30 24Q-32 -26 0 -28Q32 -26 30 24Z', VERMELHO); mancha(g, 'M-8 -26L0 -6L8 -26Z', OURO);
      forma(g, 'M-26 -50L-49 -62Q-44 -40 -24 -38Z', '#e9ab82'); forma(g, 'M26 -50L49 -62Q44 -40 24 -38Z', '#e9ab82');
      forma(g, circ(0, -48, 30, 27), '#f0b88f'); mancha(g, circ(-19, -38, 6, 4) + circ(19, -38, 6, 4), '#e2776a');
      for (const l of [-1, 1]) {
        if (tipo === 'feliz') { risco(g, `M${l * 11 - 6} -47q6 -9 12 0`, TINTA, 3.2); continue }
        const r = tipo === 'susto' ? 8 : 6.5; mancha(g, circ(l * 11, -49, r), '#fff');
      }
      if (tipo === 'susto') forma(g, circ(0, -30, 5, 6), '#7d0f1d', 2); else if (tipo === 'feliz') forma(g, 'M-10 -36H10Q8 -24 0 -24Q-8 -24 -10 -36Z', '#7d0f1d', 2.4); else risco(g, 'M-7 -34Q0 -28 7 -34', TINTA, 3);
      forma(g, circ(1, -41, 4.5), '#e2875f', 0);
      forma(g, 'M-31 -60Q-24 -106 8 -112Q26 -108 34 -92Q20 -94 18 -88Q30 -76 31 -60Z', VERDE); forma(g, ret(-36, -68, 72, 14, 7), NEVE); forma(g, circ(34, -91, 8), OURO);
    }
    function desenhaDuende() {
      const tipo = agora < humor.ate ? humor.tipo : 'normal', e = limita(L.l / 390, .8, 1.1) * .84, pulo = tipo === 'feliz' ? Math.abs(Math.sin(agora * 13)) * 9 : Math.sin(agora * 2.2) * 1.5;
      const olha = mao ? limita((mao.px - 50) / 200, 0, 1) * 3 : 1.5, sobe = mao ? -1.5 : 0;
      g.save(); g.beginPath(); g.rect(0, 0, L.l, L.chao - 30); g.clip();
      g.translate(44 * e / .84, L.chao - 26 - pulo); g.scale(e, e);
      let s = sprites.get('duende-' + tipo);
      if (!s) { s = folha(120 * e, 150 * e); s.g.scale(e, e); s.g.translate(60, 122); pintaDuende(s.g, tipo); sprites.set('duende-' + tipo, s) }
      g.drawImage(s.c, -60, -122, s.c.width / dpr / e, s.c.height / dpr / e);
      if (tipo !== 'feliz') { g.fillStyle = TINTA; for (const l of [-1, 1]) { g.beginPath(); g.arc(l * 11 + olha, -49 + sobe, 3.8, 0, 7); g.fill() } }
      g.restore();
    }

    function desenhaFala() {
      if (!fala || agora > fala.ate) return;
      g.font = `800 16px ${TEXTO}`; g.textAlign = 'left'; const w = g.measureText(fala.t).width + 26, x = 8, y = L.chao - 172;
      g.fillStyle = TINTA; g.beginPath(); g.roundRect(x - 2.5, y - 2.5, w + 5, 39, 15); g.fill();
      g.fillStyle = NEVE; g.beginPath(); g.roundRect(x, y, w, 34, 13); g.moveTo(34, y + 33); g.lineTo(44, y + 46); g.lineTo(54, y + 33); g.fill();
      g.fillStyle = TINTA; g.textBaseline = 'middle'; g.fillText(fala.t, x + 13, y + 18);
    }

    function desenhaSequencia() { // selo com o multiplicador e o arco até o próximo
      const m = multiplicador(), x = L.l - 44, y = L.topo + 44, p = m === 3 ? 1 : m === 2 ? (sequencia - 6) / 8 : sequencia / 6;
      const pulsa = agora - ultimoAcerto < .25 && algumAcerto ? 1.1 : 1;
      g.save(); g.translate(x, y); g.scale(pulsa, pulsa); g.fillStyle = TINTA; g.beginPath(); g.arc(0, 0, 32, 0, 7); g.fill();
      g.fillStyle = [0, '#7d0f1d', '#b3192a', '#e39a1f'][m]; g.beginPath(); g.arc(0, 0, 23, 0, 7); g.fill();
      if (p > 0) { g.strokeStyle = OURO; g.lineWidth = 6; g.lineCap = 'butt'; g.beginPath(); g.arc(0, 0, 27.5, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.stroke() }
      g.fillStyle = m === 3 ? TINTA : NEVE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 25px ${TITULO}`; g.fillText('x' + m, 0, 1); g.restore();
    }

    function desenhaCarta() {
      let y = 8; if (fase === 'chega' && atual) y = mistura(-L.cartaA - 10, 8, suave(limita(tFase / CHEGA, 0, 1)));
      if (fase === 'vive' && tFase > VIVE - .2) y = mistura(8, -L.cartaA - 10, (tFase - VIVE + .2) / .2);
      colar(carta, 10, y);
      if (fase === 'monta') { // vela do bônus de rapidez
        const x = 142, larg = L.l - 20 - x - 8, k = bonusAgora() / 12; g.fillStyle = 'rgba(51,17,15,.16)'; g.beginPath(); g.roundRect(x, y + 120, larg, 6, 3); g.fill();
        if (k > 0) { g.fillStyle = '#d98a1c'; g.beginPath(); g.roundRect(x, y + 120, Math.max(6, larg * k), 6, 3); g.fill() }
      }
      if (ped.dobro) { g.save(); g.translate(L.l / 2, y + L.cartaA + 1); g.fillStyle = '#a3172a'; g.beginPath(); g.roundRect(-60, -14, 120, 27, 9); g.fill(); g.fillStyle = NEVE; g.font = `400 17px ${TITULO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Vale o dobro', 0, 0); g.restore() }
      if (fase === 'vive' && tFase > .04) { // carimbo
        const k = limita((tFase - .04) / .12, 0, 1), e = mistura(2.6, 1, k * k);
        g.save(); g.translate(L.l * .66, y + 70); g.rotate(-.16); g.scale(e, e); g.globalAlpha = k;
        g.fillStyle = 'rgba(255,250,242,.93)'; g.strokeStyle = '#0f6b49'; g.lineWidth = 5; g.beginPath(); g.roundRect(-82, -30, 164, 60, 12); g.fill(); g.stroke();
        g.lineWidth = 2; g.beginPath(); g.roundRect(-75, -23, 150, 46, 8); g.stroke();
        g.fillStyle = '#0f6b49'; g.font = `400 34px ${TITULO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Pronto!', 0, 2, 136); g.restore();
      }
    }

    function desenhaEsteira() {
      const y0 = L.esteiraY + 12, y1 = L.a - 22; g.fillStyle = 'rgba(40,4,12,.42)';
      for (let x = -rolo; x < L.l + 28; x += 28) g.fillRect(x, y0, 4, y1 - y0);
      g.fillStyle = '#7a4a10'; for (let x = 14; x < L.l; x += 38) { g.beginPath(); g.arc(x, L.a - 8, 4, 0, 7); g.fill() }
      const ajuda = agora - ultimoAcerto > 7 && ctx.rolando() && fase === 'monta' ? new Set(precisa().map(q => q.k)) : null;
      for (const o of esteira) {
        if (mao && mao.o === o) { g.strokeStyle = 'rgba(255,248,239,.4)'; g.lineWidth = 2.5; g.setLineDash([6, 6]); g.beginPath(); g.arc(o.x, L.pecaY, L.vao * .4, 0, 7); g.stroke(); g.setLineDash([]); continue }
        const s = sprite(o.p, o.op), t = o.volta ? suave(o.volta.t) : 1, x = o.volta ? mistura(o.volta.x, o.x, t) : o.x, y = (o.volta ? mistura(o.volta.y, L.pecaY, t) : L.pecaY) + Math.sin(agora * 3 + o.fase) * 1.5;
        g.fillStyle = 'rgba(255,232,200,.55)'; g.beginPath(); g.roundRect(o.x - L.vao / 2 - 4, L.pecaY - L.vao / 2 - 2, L.vao + 8, L.vao + 4, 14); g.fill();
        if (ajuda && ajuda.has(o.k)) { g.strokeStyle = OURO; g.lineWidth = 3 + Math.sin(agora * 8) * 1.5; g.stroke() }
        colar(s, x - s.l / 2, y - s.a / 2);
      }
    }

    function desenhaDica() { // até o primeiro acerto: mostra o gesto de arrastar
      if (algumAcerto || mao || fase !== 'monta') return;
      const certas = precisa(), o = esteira.find(q => q.x > 40 && q.x < L.l - 30 && !q.volta && certas.some(c => c.k === q.k)); if (!o) return;
      const i = faltando().find(n => chave(ped.b.pecas[n], ped.op[n]) === o.k), fim = lugar(ped.b.pecas[i]), k = agora % 1.7 / 1.7, p = suave(limita(k * 1.4, 0, 1));
      const em = q => ({ x: mistura(o.x, fim.x, q), y: mistura(L.pecaY, fim.y, q) - Math.sin(q * Math.PI) * 24 });
      g.fillStyle = '#a3172a'; for (let q = .16; q < .95; q += .1) { const c = em(q); g.beginPath(); g.arc(c.x, c.y, 3.6, 0, 7); g.fill() }
      const c = em(p); g.globalAlpha = .85 * limita((1 - k) * 5, 0, 1); desenhaPeca(g, o.p, o.op, c.x, c.y, mistura(escalaNaEsteira(o.p), L.e, p), p);
      g.save(); g.translate(c.x + 4, c.y + 16); g.scale(.8, .8); forma(g, 'M-8 6V-14a7 7 0 0 1 14 0V2l20 4q7 2 6 10l-4 22H-2L-20 18q-3 -8 5 -8Z', NEVE); g.restore(); g.globalAlpha = 1;
    }

    function desenha() {
      g.save(); if (tremor > 0 && !calmo) g.translate(Math.sin(agora * 90) * tremor * 22, 0);
      colar(fundo, 0, 0);
      if (L.janela) { const j = L.janela; g.fillStyle = NEVE; for (let i = 0; i < 9; i++) { const y = (i * 37 + agora * (12 + i % 3 * 5)) % (j.a - 8), x = (i * 29 + Math.sin(agora + i) * 5 + 60) % (j.l - 6); g.fillRect(j.x + 3 + x, j.y + 2 + y, 3, 3) } }
      desenhaDuende(); desenhaSequencia(); desenhaBancada(); desenhaEsteira(); desenhaCarta(); desenhaDica(); desenhaFala();
      for (const q of voos) {
        if (q.para) { const k = suave(q.t / q.dura); desenhaPeca(g, q.o.p, q.o.op, mistura(q.x, q.para.x, k), mistura(q.y, q.para.y, k), L.e, k) }
        else { g.globalAlpha = limita((q.dura - q.t) * 4, 0, 1); desenhaPeca(g, q.o.p, q.o.op, q.x + q.vx * q.t, q.y + q.vy * q.t + 620 * q.t * q.t, L.e * .9, 0, q.t * 6); g.globalAlpha = 1 }
      }
      if (mao) desenhaPeca(g, mao.o.p, mao.o.op, mao.px, mao.py, mistura(escalaNaEsteira(mao.o.p), L.e, suave(limita(mao.t / .18, 0, 1))), 0, limita((mao.x - mao.px) * .012, -.3, .3));
      if (marca && agora < marca.ate) { g.save(); g.translate(marca.x, marca.y); g.lineCap = 'round'; for (const [w, c] of [[17, NEVE], [10, '#b3192a']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(-20, -20); g.lineTo(20, 20); g.moveTo(20, -20); g.lineTo(-20, 20); g.stroke() } g.restore() }
      for (const q of particulas) {
        g.globalAlpha = limita((q.dura - q.t) * 4, 0, 1) * (q.leve ? .7 : 1); g.fillStyle = q.cor;
        if (q.tipo === 0) { g.save(); g.translate(q.x, q.y); g.rotate(q.giro); g.fillRect(-q.r, -q.r / 2, q.r * 2, q.r); g.restore() } else { g.beginPath(); g.arc(q.x, q.y, q.r * (q.leve ? .6 + q.t : .8), 0, 7); g.fill() }
      }
      g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      for (const q of textos) { const k = agora - q.t0; g.globalAlpha = limita((1 - k) * 4, 0, 1); g.font = `400 ${q.tam * (k < .12 ? .6 + k * 3.4 : 1)}px ${TITULO}`; g.lineWidth = 7; g.strokeStyle = TINTA; g.strokeText(q.t, q.x, q.y - suave(k) * 34); g.fillStyle = q.cor; g.fillText(q.t, q.x, q.y - suave(k) * 34) }
      g.globalAlpha = 1; g.restore();
    }

    medir();
    for (let x = L.l * .5; x < L.l + 45; x += L.passo) esteira.push(novaPeca(x)); // já começa com peças à mão
    ctx.quadro(dt => { atualiza(dt); desenha() });

    // só no treino: deixa os testes automáticos lerem a cena
    if (ctx.solo) ctx.palco.fabrica = {
      medidas: L, pedidos,
      ler: () => ({ fase, atual, sequencia, brinquedo: ped.b.id, dobro: ped.dobro, pecas: esteira.filter(o => !o.volta).map(o => ({ x: o.x, y: L.pecaY, certa: faltando().some(i => chave(ped.b.pecas[i], ped.op[i]) === o.k) })) }),
      pular: n => { atual = n - 1; proximo() }
    };
  }

  Natal.registrar({
    id: 'fabrica-de-presentes', nome: 'Fábrica de presentes', resumo: 'Monte os brinquedos pedidos',
    regras: ['Veja o brinquedo na cartinha.', 'Arraste da esteira só as peças pedidas.', 'Rapidez e acertos seguidos valem mais pontos.'],
    duracao: 90, montar
  });
}
