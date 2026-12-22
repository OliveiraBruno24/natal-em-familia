/* Macacos x balões: defesa cooperativa. Cada macaco tem um galho e bate no balão que passa pela marca dele: vale o tempo do toque.
   Partes: 1 mapa · 2 macacos · 3 ondas · 4 desenho · 5 partida (rede e regras) · 6 celular · 7 telão */
{
  const TAU = Math.PI * 2, LARG = 300, ALT = 400;          // mapa em unidades, 3:4 em todas as telas
  const TINTA = '#33110f', NEVE = '#fff8ef', OURO = '#ffc94d', VERMELHO = '#d63345', VERDE = '#1c9266';
  const TIMES = ['#b3192a', '#12694a'];
  const VIDAS = 20, ESCOLHA = 20, PAUSA = 6, PONTO_CAMADA = 6, PONTO_MOSCA = 4, BONUS_ONDA = 20;
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const sorteio = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };

  /* ==================== 1. MAPA ==================== */
  const NOS = [[-40, 57], [-14, 59], [60, 53], [150, 63], [238, 56], [272, 97], [240, 140], [150, 149], [62, 141], [28, 184], [62, 232], [150, 226], [236, 234], [272, 280], [236, 324], [160, 318], [92, 330], [60, 336]];
  const ARVORE = { x: 50, y: 338 };
  const trilha = [];                                       // um ponto a cada 2 unidades de caminho
  {
    const finos = [];
    for (let i = 1; i < NOS.length - 2; i++) for (let k = 0; k < 40; k++) {
      const [a, b, c, d] = [NOS[i - 1], NOS[i], NOS[i + 1], NOS[i + 2]], u = k / 40;
      const curva = e => .5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u * u * u);
      finos.push({ x: curva(0), y: curva(1) });
    }
    let sobra = 0; trilha.push(finos[0]);
    for (let i = 1; i < finos.length; i++) {
      const a = finos[i - 1], b = finos[i], t = dist(a, b); let s = 2 - sobra;
      for (; s <= t; s += 2) trilha.push({ x: a.x + (b.x - a.x) * s / t, y: a.y + (b.y - a.y) * s / t });
      sobra = t - (s - 2);
    }
  }
  const FIM = (trilha.length - 1) * 2;
  function noCaminho(d, lado = 0) {                        // posição a d unidades do começo, com desvio lateral
    const f = limitar(d, 0, FIM - .01) / 2, i = f | 0, u = f - i, a = trilha[i], b = trilha[i + 1];
    const nx = (a.y - b.y) / 2, ny = (b.x - a.x) / 2;
    return { x: a.x + (b.x - a.x) * u + nx * lado, y: a.y + (b.y - a.y) * u + ny * lado };
  }
  const GALHO = 47, JANELA = 32;                           // comprimento do braço com o galho; meia largura da marca no caminho
  function marcasDe(p) {                                   // trechos do caminho mais próximos deste ponto (até 2)
    const z = []; trilha.map((q, i) => [dist(p, q), i * 2]).filter(o => o[0] <= GALHO && o[1] > 40 && o[1] < FIM - 40).sort((a, b) => a[0] - b[0]).forEach(o => { if (z.length < 2 && z.every(d => Math.abs(d - o[1]) > 110)) z.push(o[1]) }); return z;
  }
  const LUGARES = [];                                      // pontos fora do caminho, com espaço entre eles
  for (let y = 21; y <= 374; y += 4) for (let x = 26; x <= 274; x += 4) {
    const p = { x, y };
    if (dist(p, ARVORE) < 58 || LUGARES.some(q => dist(p, q) < 41) || trilha.some(q => dist(p, q) < 31)) continue;
    const z = marcasDe(p); if (z.length) LUGARES.push({ ...p, z });
  }

  /* ==================== 2. MACACOS ==================== */
  // recarga em segundos; mosca: meia largura do centro da marca; extra: dano a mais na mosca; max: balões por golpe
  const PADRAO = { recarga: .5, dano: 1, max: 1, mosca: 12, extra: 1 };
  const MACACOS = [
    { nome: 'Vovó Banana', frase: 'Vem cá, menino!', ataque: 'Golpe lento, mas forte', recarga: .8, dano: 2, esp: 'Chuva de chinelo', grito: 'Eu avisei!', custo: 14 },
    { nome: 'Tio do Pavê', frase: 'É pavê ou pacumê?', ataque: 'Deixa o balão tonto', lento: 1.6, esp: 'Piada comprida', grito: 'Essa é ótima, ó!', custo: 12 },
    { nome: 'Primo Turbo', frase: 'Já fui e já voltei!', ataque: 'Bate bem rapidinho', recarga: .3, esp: 'Modo turbo', grito: 'Nem respirei!', custo: 14 },
    { nome: 'Tia do Zap', frase: 'Repassem, é urgente!', ataque: 'O golpe passa ao vizinho', max: 2, esp: 'Corrente da família', grito: 'Bom dia, grupo!', custo: 14 },
    { nome: 'Bebê Trovão', frase: 'BUÁÁÁÁ!', ataque: 'Empurra para trás', empurra: 30, esp: 'Birra', grito: 'NÃO QUERO!', custo: 12 },
    { nome: 'Cunhado Brasa', frase: 'Só mais cinco minutos.', ataque: 'Acerta até 3 juntos', recarga: .65, max: 3, esp: 'Churrasco completo', grito: 'Tá no ponto!', custo: 16 },
    { nome: 'Macaca Noel', frase: 'Foi bonzinho? Não foi.', ataque: 'Na mosca, vale o triplo', extra: 2, esp: 'Entrega expressa', grito: 'Sem devolução!', custo: 14 },
    { nome: 'Mico Ninja', frase: 'Você não me viu.', ataque: 'Acerta na mosca fácil', mosca: 20, esp: 'Mil estrelas', grito: '...', custo: 14 }
  ].map(m => ({ ...PADRAO, ...m }));
  const RAIO_ESP = 110;                                    // especiais de dano valem só em volta do macaco; tontura e birra pegam o mapa todo
  const ESPECIAL = [{ dano: 4, max: 8 }, { dano: 0, max: 80, lento: 5 }, { dano: 3, max: 9 }, { dano: 3, max: 10 }, { dano: 0, max: 80, empurra: 120 }, { dano: 4, max: 14 }, { dano: 3, max: 14 }, { dano: 3, max: 14 }];
  const efeitoDe = (k, esp) => esp ? ESPECIAL[k] : MACACOS[k];
  const danoEm = (k, esp, i, b, moscas = 0) => esp ? (b.tipo === 'peru' ? 8 : ESPECIAL[k].dano) : MACACOS[k].dano + (i < moscas ? MACACOS[k].extra : 0);

  /* ==================== 3. ONDAS ==================== */
  const TIPOS = {                                          // tempo: segundos para cruzar o mapa
    vermelho: { vida: 1, tempo: 24, r: 12, fere: 1 }, verde: { vida: 2, tempo: 26, r: 12.5, fere: 1 }, dourado: { vida: 1, tempo: 15, r: 12, fere: 1 },
    prata: { vida: 4, tempo: 32, r: 13.5, fere: 3 }, presente: { vida: 2, tempo: 29, r: 13.5, fere: 2 }, peru: { vida: 20, tempo: 40, r: 27, fere: 8 }
  };
  const PESOS = [null, { vermelho: 1 }, { vermelho: 3, verde: 3 }, { vermelho: 2, verde: 2, dourado: 3 }, { vermelho: 1, verde: 2, dourado: 1, presente: 3 }, { verde: 2, dourado: 2, prata: 2, presente: 1 }];
  const NOMES_ONDA = ['', 'Os vermelhinhos', 'Verdes de inveja', 'Dourados com pressa', 'Presentes suspeitos', 'Prateados cascudos', 'Confusão na ceia'];
  const nomeDaOnda = o => o.tipo === 'chefe' ? 'O Balão Peru!' : o.tipo === 'bonus' ? 'Sobremesa!' : NOMES_ONDA[Math.min(o.num, 6)];

  // A mesma receita {num, tipo, gente, t0} gera os mesmos balões em qualquer celular
  function gerarOnda(semente, o) {
    const rnd = sorteio(semente + o.num * 7919), lista = [], ritmo = 1 + Math.min(o.num, 8) * .025;
    const por = (tipo, t0, extra) => { const T = TIPOS[tipo], b = { id: o.num * 200 + lista.length, tipo, onda: o.num, vida: T.vida, total: T.vida, v: FIM / T.tempo * ritmo, r: T.r, d0: 0, t0, lento: 0, ativo: true, lado: (rnd() - .5) * 12, fase: rnd() * TAU, pend: 0, corr: 0, bateu: {}, ...extra }; b.mostra = b.vida; lista.push(b); return b };
    const sobe = Math.min(o.num, 7), reforco = Math.round(Math.max(0, o.gente - 1.8) * (.06 + .035 * sobe)), marcas = o.d || []; // em grupo, cada macaco tem balões que entram pouco antes da marca dele (o.d)
    let quantos = Math.round(Math.min(42, Math.max(8 + 1.5 * sobe, o.gente * (1.6 + .2 * sobe)))), janela = 11 + Math.min(4, o.gente / 4), pesos = PESOS[Math.min(o.num, 5)], t = o.t0 + .5;
    if (o.tipo === 'chefe') { const vida = Math.round(8 + 12 * o.gente); por('peru', o.t0 + .5, { vida, total: vida, lado: 0, v: FIM / TIPOS.peru.tempo }).mostra = vida; quantos = Math.round(quantos * .7); janela = 26; t += 3; pesos = PESOS[2] }
    if (o.tipo === 'bonus') { pesos = { vermelho: 2, dourado: 3, presente: 1 }; janela = 9 }
    const nomes = Object.keys(pesos), soma = nomes.reduce((s, n) => s + pesos[n], 0), sorteados = [];
    while (sorteados.length < quantos) {
      let x = rnd() * soma, tipo = nomes[0]; for (const n of nomes) { x -= pesos[n]; if (x <= 0) { tipo = n; break } }
      sorteados.push(tipo);
    }
    sorteados.forEach((tipo, i) => {
      const vez = (i + o.num) % (marcas.length || 1), d0 = marcas.length ? Math.max(0, marcas[vez] - 90) : 0, vida = TIPOS[tipo].vida + (marcas.length ? Math.min(reforco, marcas.length - 1 - vez) : reforco); // quem entra perto da árvore é mais fraco
      const b = por(tipo, t + janela * (i + rnd() * .6) / sorteados.length, { vida, total: vida, d0 }); b.mostra = vida;
      if (tipo === 'presente') { b.filhos = []; for (let k = 0; k < 3; k++) b.filhos.push(por(k ? 'vermelho' : 'verde', b.t0, { ativo: false, vida: 1 + (reforco >> 1), total: 1 + (reforco >> 1) }).id) }
    });
    return lista;
  }
  const LENTIDAO = .4;
  function andou(b, T) { // distância percorrida; balão tonto anda a 40%
    if (T <= b.t0) return b.d0; const tonto = Math.max(0, Math.min(T, b.lento) - b.t0);
    return b.d0 + b.v * (T - b.t0 - tonto * (1 - (b.tipo === 'peru' ? .75 : LENTIDAO)));
  }
  function lugarDo(b, T, corr = 0) { const p = noCaminho(andou(b, T) + corr, b.lado); p.y += Math.sin(T * 3 + b.fase) * 2; return p }

  /* ==================== 4. DESENHO ==================== */
  /* Luz sempre do alto à esquerda: cada forma ganha uma meia-lua de sombra embaixo à direita. */
  function forma(g, cor, tracar, linha = 3) {
    g.beginPath(); tracar(g); g.fillStyle = cor; g.fill();
    g.save(); g.clip(); g.beginPath(); g.rect(-200, -200, 400, 400); g.save(); g.translate(-4, -5); tracar(g); g.restore(); g.fillStyle = 'rgba(60,8,30,.24)'; g.fill('evenodd'); g.restore();
    if (linha) { g.beginPath(); tracar(g); g.lineWidth = linha; g.strokeStyle = TINTA; g.lineJoin = 'round'; g.stroke() }
  }
  const bola = (x, y, rx, ry = rx, giro = 0) => g => { g.moveTo(x + rx * Math.cos(giro), y + rx * Math.sin(giro)); g.ellipse(x, y, rx, ry, giro, 0, TAU); g.closePath() };
  const poli = (...p) => g => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath() };
  const caixa = (x, y, l, a, r) => g => { g.moveTo(x + r, y); g.arcTo(x + l, y, x + l, y + a, r); g.arcTo(x + l, y + a, x, y + a, r); g.arcTo(x, y + a, x, y, r); g.arcTo(x, y, x + l, y, r); g.closePath() };
  const pinta = (g, cor, tracar) => { g.beginPath(); tracar(g); g.fillStyle = cor; g.fill() };
  function risco(g, cor, larg, ...p) { g.beginPath(); g.moveTo(p[0], p[1]); if (p.length === 6) g.quadraticCurveTo(p[2], p[3], p[4], p[5]); else for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = g.lineJoin = 'round'; g.stroke() }
  const estrela = (x, y, r, pontas = 5, dentro = .5, giro = -Math.PI / 2) => g => { for (let i = 0; i < pontas * 2; i++) { const a = giro + i * Math.PI / pontas, q = i % 2 ? r * dentro : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q) } g.closePath() };

  function olho(g, x, y, r, pose, olhaX = 1, olhaY = 1) {
    if (pose === 'sono') return risco(g, TINTA, 3, x - r, y, x, y + r * .9, x + r, y);
    pinta(g, '#fff', bola(x, y, r, pose === 'ataque' ? r * 1.2 : r)); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke();
    pinta(g, TINTA, bola(x + olhaX, y + olhaY, r * (pose === 'ataque' ? .45 : .55))); pinta(g, '#fff', bola(x + olhaX - r * .2, y + olhaY - r * .25, r * .2));
  }
  function boca(g, x, y, l, a, dentes = true) { // boca aberta
    pinta(g, '#6b1020', h => { h.moveTo(x - l, y); h.quadraticCurveTo(x, y - a * .25, x + l, y); h.quadraticCurveTo(x, y + a * 2, x - l, y); h.closePath() });
    pinta(g, '#ff8f8a', bola(x, y + a * .72, l * .45, a * .25)); if (dentes) pinta(g, '#fff', caixa(x - l * .6, y - 1, l * 1.2, a * .28, 1.5)); risco(g, TINTA, 2.4, x - l, y, x, y - a * .25, x + l, y);
  }
  const macacoBase = (g, pelo, pele, { orelha = 11, ox = 31, rx = 30, ry = 28, corpo, focinhoY = 13, fx = 21, fy = 14 }) => {
    forma(g, corpo, h => { h.moveTo(-30, 49); h.quadraticCurveTo(-28, 22, 0, 22); h.quadraticCurveTo(28, 22, 30, 49); h.closePath() });
    for (const s of [-1, 1]) { forma(g, pelo, bola(s * ox, -2, orelha)); pinta(g, pele, bola(s * ox, -1, orelha * .55)) }
    forma(g, pelo, bola(0, -4, rx, ry)); pinta(g, pele, bola(-9, -5, 12, 13)); pinta(g, pele, bola(9, -5, 12, 13)); pinta(g, pele, bola(0, focinhoY, fx, fy));
  };
  const nariz = (g, y = 5) => { pinta(g, TINTA, bola(-3, y, 1.8, 1.4)); pinta(g, TINTA, bola(3, y, 1.8, 1.4)) };
  const chinelo = (g, x, y, giro, e = 1) => { g.save(); g.translate(x, y); g.rotate(giro); g.scale(e, e); forma(g, '#ff9a3c', bola(0, 0, 8, 15), 2.5); risco(g, '#fff', 3.5, -6, 2, 0, -9); risco(g, '#fff', 3.5, 6, 2, 0, -9); g.restore() };
  const mao = (g, pelo, x, y) => forma(g, pelo, bola(x, y, 8), 2.6);

  const RETRATOS = [
    (g, p) => { // Vovó Banana: coque, óculos, xale e chinelo na mão
      forma(g, '#e9e3ee', bola(0, -37, 13, 11)); macacoBase(g, '#a98d86', '#ffdcc0', { corpo: '#c2466f', ry: 27 });
      forma(g, '#e9e3ee', h => { h.moveTo(-30, -6); h.quadraticCurveTo(-30, -36, 0, -35); h.quadraticCurveTo(30, -36, 30, -6); h.quadraticCurveTo(18, -23, 0, -22); h.quadraticCurveTo(-18, -23, -30, -6); h.closePath() });
      olho(g, -11, -4, 6, p); olho(g, 11, -4, 6, p); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 11, -4, 10, 0, TAU); g.strokeStyle = '#8f1322'; g.lineWidth = 3; g.stroke() } risco(g, '#8f1322', 3, -2, -5, 2, -5);
      if (p !== 'sono') { risco(g, '#77676f', 4, -20, -17, -6, -12); risco(g, '#77676f', 4, 20, -17, 6, -12) }
      nariz(g, 8); if (p === 'ataque') boca(g, 0, 15, 11, 9); else { risco(g, '#c21f3c', 4.5, -8, 18, 0, 13, 8, 18) }
      const alto = p === 'ataque' ? -30 : 22; chinelo(g, 41, alto - 6, .5); mao(g, '#a98d86', 38, alto + 8);
    },
    (g, p) => { // Tio do Pavê: careca, bigodão e gargalhada
      macacoBase(g, '#7a4526', '#f0b98a', { corpo: '#12694a', rx: 32, ry: 29, orelha: 12, ox: 34 }); pinta(g, '#f0b98a', bola(0, -20, 21, 12)); pinta(g, '#ffe0bd', bola(-8, -25, 7, 3.4, -.4));
      risco(g, TINTA, 2.5, -3, -32, 3, -45, 12, -38); risco(g, TINTA, 2.5, 1, -32, 10, -41, 17, -33);
      if (p === 'normal') { risco(g, TINTA, 3.5, -17, -4, -11, -12, -5, -4); risco(g, TINTA, 3.5, 5, -4, 11, -12, 17, -4) } else { olho(g, -11, -6, 6.5, p); olho(g, 11, -6, 6.5, p) }
      if (p !== 'sono') { boca(g, 0, 15, p === 'ataque' ? 20 : 16, p === 'ataque' ? 14 : 10) }
      forma(g, '#40200f', h => { h.moveTo(0, 7); h.quadraticCurveTo(-12, 1, -26, 13); h.quadraticCurveTo(-14, 21, 0, 14); h.quadraticCurveTo(14, 21, 26, 13); h.quadraticCurveTo(12, 1, 0, 7); h.closePath() }, 2.4); forma(g, '#e88f6a', bola(0, 4, 7, 6), 2.4);
      forma(g, NEVE, poli(-9, 27, 0, 33, 9, 27, 7, 40, -7, 40), 2.2);
    },
    (g, p) => { // Primo Turbo: boné para trás, óculos espelhados e cabelo ao vento
      for (const [x, y] of [[-34, -27], [-39, -15], [-27, -37]]) forma(g, '#ff8a2b', poli(x, y, x + 20, y + 1, x + 14, y + 15), 2.6);
      macacoBase(g, '#ff8a2b', '#ffe0b0', { corpo: '#223a5e', ry: 27 }); risco(g, OURO, 5, -14, 32, 0, 42, 14, 32);
      forma(g, VERMELHO, h => { h.moveTo(-29, -13); h.quadraticCurveTo(-26, -40, 2, -39); h.quadraticCurveTo(28, -38, 29, -13); h.closePath() }); forma(g, '#8f1322', caixa(-45, -18, 27, 8, 4)); pinta(g, NEVE, estrela(6, -26, 8));
      if (p === 'sono') { olho(g, -11, -2, 6, p); olho(g, 11, -2, 6, p) } else { forma(g, '#1a1030', caixa(-24, -11, 22, 15, 6), 2.6); forma(g, '#1a1030', caixa(2, -11, 22, 15, 6), 2.6); risco(g, TINTA, 4, -3, -6, 3, -6); risco(g, '#66e0ff', 4, -18, -1, -11, -8); risco(g, '#66e0ff', 4, 8, -1, 15, -8) }
      nariz(g, 9); if (p === 'ataque') boca(g, 0, 15, 15, 11); else { risco(g, TINTA, 3, -10, 17, 4, 24, 13, 13) }
    },
    (g, p) => { // Tia do Zap: cabelão cacheado, brincos e telefone
      for (const [x, y, r] of [[-28, -18, 15], [28, -18, 15], [-15, -34, 15], [15, -34, 15], [0, -39, 13], [-34, 4, 13], [34, 4, 13]]) forma(g, '#7c2150', bola(x, y, r));
      macacoBase(g, '#b5603f', '#ffd5b3', { corpo: '#ffb02e', orelha: 7, ox: 29, rx: 27, ry: 26 });
      forma(g, '#7c2150', h => { h.moveTo(-27, -8); h.quadraticCurveTo(-20, -35, 4, -29); h.quadraticCurveTo(28, -32, 27, -8); h.quadraticCurveTo(14, -12, 4, -22); h.quadraticCurveTo(-8, -10, -27, -8); h.closePath() }, 2.4);
      olho(g, -10, -3, 6.5, p); if (p === 'normal') risco(g, TINTA, 3.4, 4, -3, 11, -9, 18, -3); else olho(g, 11, -3, 6.5, p);
      for (const s of [-1, 1]) { risco(g, TINTA, 2.5, s * 16, -7, s * 21, -11); forma(g, OURO, bola(s * 29, 13, 5, 6), 2.2) }
      nariz(g, 7); if (p === 'ataque') boca(g, 0, 14, 12, 11); else { pinta(g, '#d61f4e', bola(-4, 17, 6, 4)); pinta(g, '#d61f4e', bola(4, 17, 6, 4)); risco(g, '#7d0f1d', 2, -9, 17, 0, 20, 9, 17) }
      const y = p === 'ataque' ? -8 : 28; g.save(); g.translate(-38, y); g.rotate(-.25); forma(g, '#1d2430', caixa(-9, -16, 18, 31, 4), 2.6); pinta(g, '#7dffb2', caixa(-6, -12, 12, 21, 2)); pinta(g, '#0c7a4a', caixa(-4, -8, 8, 4, 2)); g.restore(); mao(g, '#b5603f', -36, y + 14);
    },
    (g, p) => { // Bebê Trovão: cabeção, um cacho, chupeta e lágrimas
      forma(g, '#8fd6f2', h => { h.moveTo(-20, 49); h.quadraticCurveTo(-20, 28, 0, 28); h.quadraticCurveTo(20, 28, 20, 49); h.closePath() });
      for (const s of [-1, 1]) { forma(g, '#ffce4a', bola(s * 36, 4, 10)); pinta(g, '#fff0c9', bola(s * 36, 5, 5)) }
      forma(g, '#ffce4a', bola(0, -3, 36, 34)); pinta(g, '#fff0c9', bola(0, 7, 27, 22)); risco(g, TINTA, 4, 0, -36, 16, -50, 5, -43); risco(g, TINTA, 4, 5, -43, -4, -39, 5, -36);
      olho(g, -14, 0, 9.5, p, 1, 0); olho(g, 14, 0, 9.5, p, -1, 0);
      if (p !== 'sono') { risco(g, TINTA, 4.5, -26, -17, -8, -11); risco(g, TINTA, 4.5, 26, -17, 8, -11) }
      if (p === 'ataque') { boca(g, 0, 14, 17, 15, false); pinta(g, '#fff', caixa(-3, 13, 6, 6, 1)); for (const s of [-1, 1]) forma(g, '#6cc7ff', h => { h.moveTo(s * 28, 4); h.quadraticCurveTo(s * 39, 20, s * 29, 21); h.quadraticCurveTo(s * 21, 18, s * 28, 4); h.closePath() }, 2) }
      else { forma(g, VERMELHO, bola(0, 18, 12, 8), 2.6); g.beginPath(); g.arc(0, 21, 6, 0, TAU); g.strokeStyle = NEVE; g.lineWidth = 3.4; g.stroke() }
      forma(g, OURO, poli(2, 32, -8, 42, -1, 42, -4, 50, 8, 39, 1, 39), 2);
    },
    (g, p) => { // Cunhado Brasa: queixão, barba, viseira e espeto
      risco(g, '#8b98a3', 4, 39, 45, 39, -38); if (1) { forma(g, '#8a3d1c', caixa(32, -30, 14, 13, 4), 2.4); forma(g, '#c65a2c', caixa(32, -15, 14, 13, 4), 2.4) }
      macacoBase(g, '#4d2d24', '#d99b75', { corpo: '#4d2d24', rx: 31, ry: 28, fx: 25, fy: 17, focinhoY: 14 }); forma(g, NEVE, caixa(-17, 30, 34, 24, 4), 2.6); pinta(g, VERMELHO, estrela(0, 42, 7));
      forma(g, '#2b1510', h => { h.moveTo(-27, 5); h.quadraticCurveTo(-25, 36, 0, 35); h.quadraticCurveTo(25, 36, 27, 5); h.quadraticCurveTo(16, 13, 0, 9); h.quadraticCurveTo(-16, 13, -27, 5); h.closePath() }, 2.4);
      forma(g, '#12694a', h => { h.moveTo(-30, -14); h.quadraticCurveTo(-24, -39, 0, -38); h.quadraticCurveTo(24, -39, 30, -14); h.closePath() }); forma(g, OURO, caixa(-34, -19, 68, 9, 4), 2.6);
      if (p === 'sono') { olho(g, -11, -3, 6, p); olho(g, 11, -3, 6, p) } else { olho(g, -11, -3, 6.5, p); olho(g, 11, -3, 6.5, p); risco(g, '#2b1510', 5, -19, -10, -5, p === 'ataque' ? -6 : -10); risco(g, '#2b1510', 5, 19, p === 'ataque' ? -10 : -15, 5, p === 'ataque' ? -6 : -11) }
      nariz(g, 6); boca(g, 0, 17, p === 'ataque' ? 16 : 11, p === 'ataque' ? 9 : p === 'sono' ? 3 : 5); mao(g, '#4d2d24', 39, 26);
    },
    (g, p) => { // Macaca Noel: gorro, cachos brancos, bochechas e presente
      for (const [x, y, r] of [[-31, 6, 12], [31, 6, 12], [-32, -10, 11], [32, -10, 11], [-25, 20, 10], [25, 20, 10]]) forma(g, '#fff', bola(x, y, r), 2.6);
      macacoBase(g, '#e8b48f', '#ffe9d6', { corpo: '#c91f35', orelha: 1, ox: 10, rx: 28, ry: 27 }); forma(g, NEVE, bola(0, 30, 21, 6), 2.4);
      forma(g, '#d4213a', h => { h.moveTo(-28, -17); h.quadraticCurveTo(-16, -53, 14, -46); h.quadraticCurveTo(36, -42, 42, -22); h.quadraticCurveTo(26, -32, 27, -17); h.closePath() }); forma(g, '#fff', bola(42, -19, 8)); forma(g, '#fff', caixa(-33, -23, 65, 12, 6), 2.6);
      olho(g, -10, -2, 6.5, p); olho(g, 11, -2, 6.5, p); if (p !== 'sono') for (const s of [-1, 1]) { risco(g, TINTA, 2.4, s * 16, -6, s * 21, -9); risco(g, TINTA, 2.4, s * 17, -2, s * 22, -3) }
      pinta(g, '#ff9b92', bola(-17, 9, 6, 4)); pinta(g, '#ff9b92', bola(17, 9, 6, 4)); nariz(g, 6); if (p === 'ataque') boca(g, 0, 13, 12, 11); else risco(g, '#c21f3c', 3.6, -8, 14, 0, 23, 9, 13);
      const y = p === 'ataque' ? -26 : 36; g.save(); g.translate(-37, y); forma(g, VERDE, caixa(-10, -10, 20, 19, 3), 2.6); pinta(g, OURO, caixa(-2.5, -9, 5, 17, 0)); risco(g, OURO, 4, 0, -10, -7, -15); risco(g, OURO, 4, 0, -10, 7, -15); g.restore();
    },
    (g, p) => { // Mico Ninja: tufos brancos, capuz e só os olhos de fora
      for (const s of [-1, 1]) forma(g, '#f4eee6', estrela(s * 33, -8, 17, 9, .62), 2.6);
      risco(g, TINTA, 12, 22, -20, 43, -33); risco(g, TINTA, 12, 22, -18, 44, -17); risco(g, VERMELHO, 7, 22, -20, 43, -33); risco(g, VERMELHO, 7, 22, -18, 44, -17);
      forma(g, '#2a2340', h => { h.moveTo(-30, 49); h.quadraticCurveTo(-28, 20, 0, 20); h.quadraticCurveTo(28, 20, 30, 49); h.closePath() }); forma(g, '#2a2340', bola(0, -4, 30, 30));
      forma(g, '#e2b08c', caixa(-25, -13, 50, 20, 10), 2.6); forma(g, VERMELHO, caixa(-31, -26, 62, 11, 5), 2.6); pinta(g, OURO, bola(0, -20.5, 5));
      if (p === 'sono') { olho(g, -11, -4, 6, p); olho(g, 11, -4, 6, p) } else { olho(g, -11, -3, 6.5, p, 3, 0); olho(g, 11, -3, 6.5, p, 3, 0); if (p === 'normal') { pinta(g, '#2a2340', poli(-23, -14, -2, -14, -2, -4, -23, -8)); pinta(g, '#2a2340', poli(23, -14, 2, -14, 2, -4, 23, -8)) } }
      risco(g, '#4a4066', 3, -16, 16, 0, 22, 16, 16); forma(g, '#cfd8e2', estrela(-20, 39, 10, 4, .4), 2.2); mao(g, '#f4eee6', 20, 39);
    }
  ];

  // Rostinho dos balões: cada tipo com sua forma, para não depender só da cor
  function carinha(g, y, brava) { for (const s of [-1, 1]) { pinta(g, '#fff', bola(s * 6, y, 4.6, 5.2)); pinta(g, TINTA, bola(s * 6 + 1.2, y + .8, 2.4)); if (brava) risco(g, TINTA, 2.6, s * 11, y - 8, s * 2, y - 4.5) } }
  const gancho = (g, y) => { g.beginPath(); g.arc(0, y - 6, 4, 0, TAU); g.strokeStyle = TINTA; g.lineWidth = 2.4; g.stroke(); forma(g, OURO, caixa(-6, y - 4, 12, 8, 2), 2.2) };
  const ENFEITES = {
    vermelho: g => { gancho(g, -20); forma(g, VERMELHO, bola(0, 1, 20)); pinta(g, '#ff9aa0', bola(-8, -8, 5, 3, -.7)); carinha(g, -1); risco(g, TINTA, 2.6, -5, 9, 1, 14, 7, 8) },
    verde: g => { gancho(g, -22); forma(g, VERDE, h => { h.moveTo(0, -21); h.quadraticCurveTo(23, -8, 19, 8); h.quadraticCurveTo(12, 21, 0, 23); h.quadraticCurveTo(-12, 21, -19, 8); h.quadraticCurveTo(-23, -8, 0, -21); h.closePath() }); g.save(); g.beginPath(); bola(0, 1, 19, 21)(g); g.clip(); risco(g, NEVE, 3.4, -20, 12, -10, 17, 0, 12, 10, 17, 20, 12); g.restore(); carinha(g, -3); risco(g, TINTA, 2.6, -5, 7, 5, 7) },
    dourado: g => { gancho(g, -23); forma(g, OURO, estrela(0, 2, 26, 5, .62)); pinta(g, '#fff3c4', bola(-5, -11, 3, 5, .3)); carinha(g, 0); boca(g, 0, 7, 6, 4.5) },
    prata: (g, dano = 0) => { gancho(g, -21); forma(g, '#b9c6d3', poli(-10, -21, 10, -21, 22, -8, 22, 10, 10, 23, -10, 23, -22, 10, -22, -8)); pinta(g, '#eef4f9', poli(-9, -18, 2, -18, -12, -3, -19, -7)); risco(g, '#6d7d8d', 3.4, -21, 13, 21, 13); carinha(g, -1, true); risco(g, TINTA, 2.6, -6, 10, 0, 6, 6, 10); if (dano) { risco(g, TINTA, 2.2, 8, -20, 13, -12, 9, -8, 16, -2); if (dano > 1) risco(g, TINTA, 2.2, -19, 4, -12, 8, -14, 14, -7, 21) } },
    presente: g => { forma(g, NEVE, caixa(-20, -14, 40, 35, 4)); pinta(g, VERMELHO, caixa(-4, -13, 8, 33, 0)); pinta(g, VERMELHO, caixa(-19, 9, 38, 5, 0)); forma(g, VERMELHO, bola(-9, -20, 9, 6, .4), 2.6); forma(g, VERMELHO, bola(9, -20, 9, 6, -.4), 2.6); forma(g, OURO, bola(0, -17, 4.5), 2.2); carinha(g, -2) },
    peru: g => {
      for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * .42; forma(g, i % 2 ? OURO : '#e2572f', bola(Math.cos(a) * 33, Math.sin(a) * 31, 17, 9, a), 2.4) }
      for (const s of [-1, 1]) { forma(g, '#a04a22', bola(s * 24, 27, 9, 17, s * -.7)); forma(g, NEVE, bola(s * 35, 38, 6), 2.2) }
      forma(g, '#c4662f', bola(0, 8, 31, 28)); pinta(g, '#f0a565', bola(-13, -5, 8, 5, -.6)); forma(g, '#d63345', poli(-4, 7, 9, 7, 8, 27, 1, 30, -3, 24), 2.2); forma(g, OURO, poli(-9, 2, 11, 2, 1, 13), 2.4);
      for (const s of [-1, 1]) { forma(g, '#fff', bola(s * 10, -9, 9, 10), 2.4); pinta(g, TINTA, bola(s * 10 - s * 3, -7, 4)); risco(g, TINTA, 4, s * 20, -23, s * 3, -17) }
      forma(g, NEVE, caixa(-13, -47, 26, 17, 6), 2.4); forma(g, NEVE, caixa(-10, -34, 20, 7, 2), 2.2);
    }
  };

  function desenharMapa(g) {
    const rnd = sorteio(77); g.fillStyle = '#1a7452'; g.fillRect(0, 0, LARG, ALT);
    for (let i = 0; i < 22; i++) pinta(g, i % 2 ? '#1f7f5a' : '#166747', bola(rnd() * 300, rnd() * 400, 24 + rnd() * 30, 9 + rnd() * 10));
    const fita = (cor, larg, traco) => { g.beginPath(); trilha.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x, p.y)); g.strokeStyle = cor; g.lineWidth = larg; g.lineJoin = g.lineCap = 'round'; g.setLineDash(traco || []); if (traco) g.lineCap = 'butt'; g.stroke(); g.setLineDash([]) };
    g.save(); g.translate(2, 4); fita('rgba(10,40,30,.45)', 40); g.restore(); fita(NEVE, 38); fita('#c91f35', 38, [7, 9]); fita('#fbe6cd', 30); fita('#f3d5b5', 2, [3, 14]);
    for (const p of LUGARES) { pinta(g, 'rgba(10,40,30,.35)', bola(p.x + 2, p.y + 15, 17, 7)); pinta(g, NEVE, bola(p.x, p.y + 13, 16, 7)); pinta(g, '#dfe9ea', bola(p.x + 2, p.y + 15, 12, 4)) }
    for (let i = 0; i < 130; i++) { const p = { x: rnd() * 300, y: rnd() * 400 }; if (!trilha.some((q, k) => k % 6 === 0 && dist(p, q) < 24)) pinta(g, 'rgba(255,248,239,.75)', bola(p.x, p.y, .7 + rnd())) }
  }
  function desenharArvore(g, vidas) { // os enfeites caem conforme ela perde vidas
    forma(g, '#6b2b1d', caixa(-7, 30, 14, 16, 2), 2.6); forma(g, '#0f5c41', poli(0, -10, 33, 34, -33, 34)); forma(g, '#157a55', poli(0, -28, 27, 14, -27, 14)); forma(g, '#1f9468', poli(0, -45, 20, -7, -20, -7));
    risco(g, NEVE, 3, -20, 11, 0, 17, 19, 9); risco(g, NEVE, 3, -26, 31, 0, 37, 26, 29); forma(g, OURO, estrela(0, -46, 11), 2.4);
    [[-8, -14], [8, -12], [-14, 6], [2, 4], [15, 5], [-20, 25], [-5, 24], [9, 26], [21, 24], [0, -26]].forEach(([x, y], i) => { if (i < Math.ceil(vidas / 2)) forma(g, i % 2 ? OURO : VERMELHO, bola(x, y, 4.6), 1.8) });
    const triste = vidas <= 8; for (const s of [-1, 1]) { pinta(g, '#fff', bola(s * 6, 13, 4.5, 5.5)); pinta(g, TINTA, bola(s * 6, 14, 2.4)) } risco(g, TINTA, 2.8, -6, triste ? 25 : 21, 0, triste ? 19 : 26, 6, triste ? 25 : 21);
  }
  function desenharGalho(g) { // do centro para a direita, com laço de Natal
    forma(g, '#a5652e', h => { h.moveTo(13, -3); h.lineTo(26, -4.5); h.lineTo(29, -11); h.lineTo(33, -10); h.lineTo(32, -5); h.quadraticCurveTo(43, -7, 43, 0); h.quadraticCurveTo(43, 6, 34, 5); h.lineTo(13, 3); h.closePath() }, 2.2);
    risco(g, '#d99a5b', 1.4, 18, -1, 37, -2); risco(g, VERMELHO, 4, 21, -4, 21, 4); forma(g, '#8a5a3a', bola(14, 0, 4.6), 2);
  }
  const PROJETEIS = {
    0: g => chinelo(g, 0, 0, 0, 1), 2: g => { for (const [x, y] of [[-6, 3], [5, 5], [0, -5]]) forma(g, '#fff6d8', bola(x, y, 7), 2.4); pinta(g, OURO, bola(0, 1, 4)) },
    1: g => { forma(g, NEVE, h => { h.moveTo(-28, -13); h.lineTo(28, -13); h.lineTo(28, 11); h.lineTo(2, 11); h.lineTo(-7, 21); h.lineTo(-7, 11); h.lineTo(-28, 11); h.closePath() }, 2.6); g.fillStyle = '#b3192a'; g.font = '900 18px Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HAHA', 0, 0) },
    3: g => { forma(g, '#7dffb2', caixa(-17, -12, 34, 22, 8), 2.6); for (const x of [-8, 0, 8]) pinta(g, '#0c6b41', bola(x, -1, 2.8)) },
    4: g => { risco(g, TINTA, 9, 0, 0, 0, 22); risco(g, NEVE, 4.5, 0, 0, 0, 21); forma(g, '#8fd6f2', bola(0, -5, 13)); risco(g, VERMELHO, 4, -11, -4, 0, 0, 11, -4) },
    6: g => { forma(g, '#c91f35', caixa(-14, -11, 28, 24, 3)); pinta(g, OURO, caixa(-3, -10, 6, 22, 0)); forma(g, OURO, bola(-6, -15, 7, 4, .5), 2.2); forma(g, OURO, bola(6, -15, 7, 4, -.5), 2.2) },
    7: g => { forma(g, '#dfe7ee', estrela(0, 0, 18, 4, .38), 2.6); pinta(g, TINTA, bola(0, 0, 3.6)) }
  };

  /* ==================== 5. PARTIDA ==================== */
  const ESTILO = `
    .dm{position:absolute;inset:0;display:flex;flex-direction:column;pointer-events:none;font-size:15px;line-height:1.2}
    .dm button{pointer-events:auto;width:auto;min-height:48px;touch-action:manipulation}
    .dm-topo{flex:none;height:40px;display:flex;align-items:center;gap:10px;padding:0 14px;font-size:15px}.dm-topo b{white-space:nowrap}
    .dm-vida{flex:1;height:18px;border-radius:9px;background:#3d0a12;border:2px solid var(--neve);overflow:hidden}.dm-vida i{display:block;height:100%;background:var(--ouro);transform-origin:left}
    .dm-pe{flex:none;margin-top:auto;height:64px;display:flex;gap:8px;padding:6px 10px 10px}
    .dm-pe button{border-radius:14px;padding:4px 10px;font-size:14px;line-height:1.1}.dm-pe [hidden]{display:none}
    .dm-esp{flex:1.5;position:relative;overflow:hidden;color:var(--neve)!important;background:var(--tinta)!important}.dm-esp i{position:absolute;inset:0;background:#8a5a12;transform-origin:left;transform:scaleX(0)}.dm-esp span{position:relative}
    .dm-esp.cheio{background:var(--ouro)!important;color:var(--tinta)!important;font-size:16px;outline:3px solid var(--neve)}.dm-esp.cheio i{background:var(--ouro)}
    .dm-troca{flex:1}.dm-dica{flex:1;display:grid;place-items:center;font-size:24px;color:var(--ouro)}.dm-pe.entre small{display:none}.dm-esp small{display:block;font:600 13px/1.1 Nunito,sans-serif}
    .dm-faixa{position:absolute;left:50%;bottom:78px;transform:translate(-50%,0) rotate(-2deg);background:var(--ouro);color:var(--tinta);border:3px solid var(--tinta);border-radius:14px;padding:10px 18px;text-align:center;font-size:26px;width:max-content;max-width:88%;opacity:0;transition:opacity .2s}
    .dm-faixa.on{opacity:1}.dm-faixa small{display:block;font:800 15px/1.2 Nunito,sans-serif;margin-top:4px}
    .dm-escolha{position:absolute;inset:0;background:var(--escuro);padding:8px 10px;display:flex;flex-direction:column;gap:6px;pointer-events:auto;overflow-y:auto;touch-action:pan-y;z-index:5}.dm-escolha[hidden]{display:none}
    .dm-escolha h2{font-size:23px;text-align:center;flex:none}
    .dm-grade{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(116px,1fr);gap:7px;max-height:660px}
    .dm-grade button{display:grid;grid-template-columns:58px 1fr;align-items:center;gap:2px 6px;padding:6px;text-align:left;border-radius:14px;color:var(--tinta);width:100%;height:100%;align-content:center}
    .dm-grade canvas{width:62px;height:62px;margin-left:-3px}.dm-grade .num{font-size:17px;color:var(--vermelho)}.dm-grade em{grid-column:1/3;font:800 13px/1.15 Nunito,sans-serif}.dm-grade small{grid-column:1/3;font:600 13px/1.15 Nunito,sans-serif}
    @media(min-width:375px) and (min-height:700px){.dm-grade button{grid-template-columns:74px 1fr}.dm-grade canvas{width:78px;height:78px}}
    .dm-tv{position:absolute;top:2.5%;bottom:2.5%;right:3%;display:flex;flex-direction:column;gap:1.6vh;font-size:clamp(18px,1.7vw,34px);line-height:1.2}
    .dm-tv h1{font-size:clamp(34px,3.6vw,72px)}.dm-tv h2{font-size:clamp(24px,2.4vw,48px);color:var(--ouro)}.dm-tv .dm-vida{flex:none;height:3.6vh;border-radius:2vh}
    .dm-tv ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:.9vh 1vw}.dm-tv li{display:flex;gap:.6em;align-items:center;padding:.6vh .7em;border-radius:10px;background:var(--escuro);white-space:nowrap}.dm-tv li.t1{background:var(--verde)}.dm-tv li span{overflow:hidden;text-overflow:ellipsis}.dm-tv li b{margin-left:auto}
    .dm-tv li.off{opacity:.55}.dm-tv img{width:1.9em;height:1.9em;margin:-.3em 0;flex:none}.dm-tv .poucos{grid-template-columns:1fr;font-size:1.35em}`;

  function criarPartida(ctx) {
    ctx.palco.insertAdjacentHTML('beforeend', `<style>${ESTILO}</style>`); ctx.palco.style.background = 'radial-gradient(circle,#fff8ef55 1.6px,transparent 2px) 0 0/46px 38px,radial-gradient(circle,#fff8ef33 2.4px,transparent 3px) 19px 23px/70px 58px,#8f1322';
    const v = ctx.tela(), g = v.g, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const semente = ctx.aleatorio() * 1e9 | 0, minhaN = ctx.eu.n;
    const J = { // fase: escolha, onda, pausa
      fase: 'escolha', ate: ESCOLHA, onda: null, ondas: [], vidas: VIDAS, baloes: new Map(), macacos: new Map(), pts: new Map(), carga: new Map(), seq: null, desvio: 0,
      gente: new Map(), efeitos: [], particulas: [], textos: [], recarregaEm: 0, recargaDe: 1, pendentes: [], posicionando: false, tremor: -9, estouros: 0
    };
    const ouvintes = { onda() {}, recusa() {}, estado() {} };  // a tela do celular ou do telão preenche

    /* ---- relógio: o meu, corrigido aos poucos pelo do dono ---- */
    const amostras = []; let desvioAlvo = 0;
    const T = () => ctx.duracao - ctx.restante() + J.desvio;
    function acertarRelogio(tDono) {
      amostras.push(tDono - (ctx.duracao - ctx.restante())); if (amostras.length > 10) amostras.shift();
      desvioAlvo = Math.max(...amostras); if (Math.abs(desvioAlvo - J.desvio) > .7) J.desvio = desvioAlvo; // a amostra maior é a que menos atrasou na rede
    }
    const naTela = b => b.ativo && b.vida - b.pend > 0;
    const vivos = t => [...J.baloes.values()].filter(b => naTela(b) && t >= b.t0 && andou(b, t) < FIM);

    function atualizarGente() { J.gente.clear(); for (const j of ctx.jogadores()) J.gente.set(j.n, j); if (ctx.solo) ROBOS.forEach(r => J.gente.set(r.n, r)) }
    const ROBOS = [{ n: 91, nome: 'Robô Zé', time: 1, on: true, prox: 0 }, { n: 92, nome: 'Robô Lu', time: 0, on: true, prox: 0 }];
    atualizarGente(); ctx.cada(500, atualizarGente);

    /* ---- mudanças no estado, iguais para dono e convidados ---- */
    function porOnda(o) {
      if (J.ondas.some(x => x.num === o.num)) return; J.ondas.push(o); if (J.ondas.length > 3) J.ondas.shift(); J.onda = o;
      for (const [id, b] of J.baloes) if (b.onda < J.ondas[0].num) J.baloes.delete(id);
      for (const b of gerarOnda(semente, o)) J.baloes.set(b.id, b);
    }
    const miraDe = (m, p) => Math.atan2(p.y - m.y, p.x - m.x);
    function porMacaco(n, k, l) { const p = LUGARES[l], a = J.macacos.get(n); J.macacos.set(n, { golpe: -9, ...a, n, k, l, x: p.x, y: p.y, z: p.z, mira: miraDe(p, noCaminho(p.z[0])) }) }
    function reancorar(b, d, t, lento) { const antes = andou(b, T()) + b.corr; b.d0 = d; b.t0 = t; b.lento = lento; b.corr = b.ativo ? limitar(antes - andou(b, T()), -60, 60) : 0; b.ativo = true }
    function porBalao([id, vida, d, t, lento]) { const b = J.baloes.get(id); if (!b) return; if (d !== undefined) reancorar(b, d, t, lento); const passou = vida === -1; b.vida = passou ? 0 : vida; if (passou) { b.mostra = 0 } mostrarVida(b) }
    function mostrarVida(b) { // estoura na tela o que mudou, uma vez só
      const agora = Math.max(0, b.vida - b.pend); if (agora < b.mostra && T() - b.t0 >= 0) { const p = lugarDo(b, T(), b.corr); estourar(b, p, b.mostra - agora, agora === 0) } b.mostra = agora;
    }

    /* ---- efeitos ---- */
    const CORES = { vermelho: ['#ff7480', VERMELHO], verde: ['#5fe0ab', VERDE], dourado: ['#fff1b0', OURO], prata: ['#fff', '#b9c6d3'], presente: [NEVE, VERMELHO, OURO], peru: ['#f0a565', '#e2572f', OURO] };
    function particula(p, cor, forca, tam) { if (J.particulas.length > 170) return; const a = Math.random() * TAU, f = forca * (.4 + Math.random() * .6); J.particulas.push({ x: p.x, y: p.y, vx: Math.cos(a) * f, vy: Math.sin(a) * f - 25, vida: .35 + Math.random() * .3, idade: 0, cor, tam: tam * (.6 + Math.random() * .7) }) }
    function estourar(b, p, camadas, morreu) {
      J.estouros += camadas; const cores = CORES[b.tipo], n = calmo ? 3 : morreu ? (b.tipo === 'peru' ? 60 : 9) : 4; for (let i = 0; i < n; i++) particula(p, cores[i % cores.length], morreu ? 110 : 60, morreu ? 5 : 3.5);
      if (morreu) J.efeitos.push({ tipo: 'poc', x: p.x, y: p.y, t: T(), dura: .22, r: b.r * 1.7 });
      const agora = performance.now(); if (agora - (estourar.som || 0) > 70) { estourar.som = agora; ctx.som('madeira') }
      if (b.tipo === 'peru' && morreu) { ctx.som('vitoria'); ctx.vibrar([60, 40, 120]); J.textos.push({ x: p.x, y: p.y, txt: 'GLU-GLU... PLOFT!', t: T(), dura: 2, cor: OURO, tam: 24 }) }
    }
    const subirTexto = (p, txt, cor = OURO, tam = 15) => J.textos.length < 14 && J.textos.push({ x: limitar(p.x, Math.max(34, txt.length * tam * .28), LARG - Math.max(34, txt.length * tam * .28)), y: Math.max(42, p.y), txt, t: T(), dura: .8, cor, tam });

    function lancar(m, esp, alvo) { // só desenho: o galho gira na direção do alvo
      m.golpe = T(); if (esp) { m.fala = MACACOS[m.k].grito; m.falaAte = T() + 1.7 } else m.mira = miraDe(m, alvo);
    }
    function chegada(m, esp, x, y, ids) {
      const t = T(), ef = (tipo, dura, r, extra) => J.efeitos.push({ tipo, x, y, t, dura, r, ...extra }), pontosDe = ids.map(id => J.baloes.get(id)).filter(Boolean).map(b => lugarDo(b, t, b.corr));
      if (esp) {
        J.efeitos.push({ tipo: 'anel', x: m.x, y: m.y, t, dura: .5, r: [1, 4].includes(m.k) ? 270 : RAIO_ESP, cor: [OURO, NEVE, OURO, '#7dffb2', '#8fd6f2', '#ff7a2b', VERMELHO, '#dfe7ee'][m.k] });
        if (m.k === 3) J.efeitos.push({ tipo: 'raio', pontos: [{ x: m.x, y: m.y }, ...pontosDe], t, dura: .45 });
        else if (m.k === 5) for (let i = 0; i < 26; i++) particula({ x: m.x + Math.cos(i) * 70 * Math.random(), y: m.y + Math.sin(i) * 70 * Math.random() }, i % 2 ? '#ff7a2b' : OURO, 90, 8);
        else if (PROJETEIS[m.k]) pontosDe.slice(0, 12).forEach((p, i) => J.efeitos.push({ tipo: 'cai', k: m.k, x: p.x, y: p.y, t: t - .02 * i, dura: .35 }));
        return;
      }
      if (!ids.length) return; ef('poc', .2, 17);
      if (m.k === 1) ef('anel', .3, 26, { cor: NEVE }); if (m.k === 4) ef('anel', .3, 26, { cor: '#8fd6f2' });
      if (m.k === 3 && pontosDe.length > 1) J.efeitos.push({ tipo: 'raio', pontos: pontosDe, t, dura: .25 });
      if (m.k === 5) for (let i = 0; i < 7; i++) particula({ x, y }, i % 2 ? '#ff7a2b' : OURO, 100, 6);
      if (m.k === 6) for (let i = 0; i < 7; i++) particula({ x, y }, i % 2 ? OURO : NEVE, 110, 5);
    }

    /* ---- quem o ataque acerta (calculado na tela de quem atirou) ---- */
    const foraDaMarca = (m, d) => m.z.map(z => d - z).sort((a, b) => Math.abs(a) - Math.abs(b))[0]; // negativo: ainda não chegou
    const jaBateu = (b, n, d) => b.tipo !== 'peru' && b.bateu[n] !== undefined && Math.abs(d - b.bateu[n]) < 72; // um golpe por passagem; o peru aguenta vários
    const janelaDe = b => JANELA + Math.max(0, b.r - 14);
    function acertados(m, esp, t) { // devolve { bs, moscas }; os primeiros da lista são os que foram na mosca
      const M = MACACOS[m.k], E = efeitoDe(m.k, esp), lista = vivos(t).map(b => ({ b, p: lugarDo(b, t, b.corr), e: Math.abs(foraDaMarca(m, andou(b, t) + b.corr)) }));
      if (esp) return { bs: ([1, 4].includes(m.k) ? lista : lista.filter(o => dist(o.p, m) <= RAIO_ESP + o.b.r * .6).sort((a, b) => dist(a.p, m) - dist(b.p, m))).slice(0, E.max).map(o => o.b), moscas: 0 };
      const r = lista.filter(o => o.e <= janelaDe(o.b) && !jaBateu(o.b, m.n, andou(o.b, t))).sort((a, b) => a.e - b.e).slice(0, m.k === 3 ? 1 : M.max);
      if (m.k === 3 && r.length) { const v = lista.filter(o => o !== r[0] && dist(o.p, r[0].p) < 60).sort((a, b) => dist(a.p, r[0].p) - dist(b.p, r[0].p))[0]; if (v) r.push({ ...v, e: 99 }) }
      return { bs: r.map(o => o.b), moscas: r.filter(o => o.e <= M.mosca).length };
    }
    const mudaCaminho = (b, k, esp, t) => { // tontura e empurrão: devolve [d, t, lento] ou nada
      const E = efeitoDe(k, esp); if (!E.lento && !E.empurra) return; const peso = b.tipo === 'peru' ? .3 : 1;
      return [Math.round(Math.max(0, andou(b, t) - (E.empurra || 0) * peso) * 10) / 10, Math.round(t * 1000) / 1000, Math.round(Math.max(b.lento, E.lento ? t + E.lento : 0) * 1000) / 1000];
    };

    /* ---- DONO: valida, desconta e manda em lotes ---- */
    const lote = { b: new Map(), a: [], m: new Map(), p: new Set(), k: new Map(), x: [] }; let ultimoEnvio = 0, vazou = false, fichas = new Map(), chefeFoi = false;
    const linhaBalao = b => b.vida <= 0 ? [b.id, b.passou ? -1 : 0] : [b.id, b.vida, b.d0, b.t0, b.lento];
    const linhaPontos = n => [n, Math.round(J.pts.get(n) || 0), J.carga.get(n) || 0];
    const dar = (n, q) => { J.pts.set(n, Math.max(0, (J.pts.get(n) || 0) + q)); lote.p.add(n) };
    const acordado = n => { const j = J.gente.get(n); return j && j.on };
    const pesoDaTurma = () => Math.max(1, [...J.macacos.keys()].filter(acordado).reduce((s, n) => s + (n > 90 ? .4 : 1), 0));

    function escolher(n, k, l) { // devolve o motivo se recusar
      k = k | 0; l = l | 0; if (!MACACOS[k] || !LUGARES[l]) return 'Escolha outro lugar.';
      const tem = J.macacos.get(n); if (tem && J.fase === 'onda' && T() - J.onda.t0 > 2.5) return 'Espere a onda acabar.';
      for (const m of J.macacos.values()) if (m.l === l && m.n !== n) return 'Lugar ocupado. Escolha outro.';
      if (tem && tem.k !== k) { J.carga.set(n, 0); lote.p.add(n) } porMacaco(n, k, l); lote.m.set(n, [n, k, l]);
    }
    function julgar(n, [seq, esp, x, y, ids, moscas = 0]) {
      const m = J.macacos.get(n); lote.k.set(n, seq); if (!m || !Array.isArray(ids)) return;
      const M = MACACOS[m.k], E = efeitoDe(m.k, esp), t = T(), f = fichas.get(n) || { q: 4, t }; ids = [...new Set(ids)].slice(0, E.max); moscas = limitar(moscas | 0, 0, ids.length);
      f.q = Math.min(4, f.q + (t - f.t) / M.recarga * 1.2); f.t = t; fichas.set(n, f);
      const pode = esp ? (J.carga.get(n) || 0) >= M.custo * .7 : f.q >= 1;
      if (!pode) { ids.forEach(id => { const b = J.baloes.get(id); if (b) lote.b.set(id, b) }); lote.p.add(n); return }
      if (esp) { J.carga.set(n, 0); lote.p.add(n) } else f.q--;
      lote.a.push([n, esp, Math.round(x), Math.round(y), ids]); let ajuda = 0;
      ids.forEach((id, i) => {
        const b = J.baloes.get(id); if (!b) return; lote.b.set(id, b); if (!b.ativo || b.vida <= 0 || t < b.t0 - .5) return;
        if (!esp && Math.abs(foraDaMarca(m, andou(b, t - .2))) > janelaDe(b) + 50 + (m.k === 3 && i ? 60 : 0)) return; // longe demais para ser verdade
        if (!esp) { const d = andou(b, t); if (jaBateu(b, 'v' + n, d) && !(m.k === 3 && i)) return; b.bateu['v' + n] = b.bateu[n] = d } // 'v': conferido pelo dono
        const tirou = Math.min(b.vida, danoEm(m.k, esp, i, b, moscas)), novo = mudaCaminho(b, m.k, esp, t);
        if (novo) { reancorar(b, ...novo); if (!tirou) ajuda++ }
        if (tirou) { b.vida -= tirou; dar(n, tirou * PONTO_CAMADA + (i < moscas ? PONTO_MOSCA : 0)); if (!esp) J.carga.set(n, Math.min(M.custo, (J.carga.get(n) || 0) + tirou)); if (b.vida <= 0) morrer(b, t) }
        else if (!esp && novo) J.carga.set(n, Math.min(M.custo, (J.carga.get(n) || 0) + .5));
        mostrarVida(b);
      });
      if (ajuda) dar(n, Math.min(ajuda, 8) * 3);
    }
    function morrer(b, t) {
      if (b.filhos) b.filhos.forEach((id, i) => { const f = J.baloes.get(id); f.d0 = Math.round(Math.max(0, andou(b, t) - i * 13 + 6) * 10) / 10; f.t0 = Math.round(t * 1000) / 1000; f.ativo = true; lote.b.set(id, f) });
      if (b.tipo === 'peru') { for (const n of J.macacos.keys()) dar(n, 60); lote.x.push('peru'); acontece('peru') }
    }
    function passarOnda(t) {
      if (J.fase === 'escolha') { const on = [...J.gente.values()].filter(j => j.on), todos = on.length && on.every(j => J.macacos.has(j.n)); if (todos) J.ate = Math.min(J.ate, t + 2.5); if (t >= J.ate) novaOnda(t); return }
      if (J.fase === 'pausa') { if (t >= J.ate) novaOnda(t); return }
      let restam = 0;
      for (const b of J.baloes.values()) {
        if (!b.ativo || b.vida <= 0) continue; if (andou(b, t) < FIM + b.v * .35) { restam++; continue } // folga para acertos que ainda estão na rede
        b.vida = 0; b.passou = true; b.mostra = 0; lote.b.set(b.id, b); vazou = true; J.vidas -= TIPOS[b.tipo].fere; acontece('vazou'); if (b.tipo === 'peru') { lote.x.push('fugiu'); acontece('fugiu') }
      }
      if (J.vidas <= 0) { // ninguém perde o jogo: a árvore espanta a onda e todos pagam um pouco
        J.vidas = VIDAS / 2; lote.x.push('recuou'); acontece('recuou'); for (const n of J.macacos.keys()) dar(n, -Math.min(50, (J.pts.get(n) || 0) * .1));
        for (const b of J.baloes.values()) if (b.ativo && b.vida > 0 && t >= b.t0) { reancorar(b, Math.round(Math.max(0, andou(b, t) - FIM * .55)), Math.round(t * 1000) / 1000, 0); lote.b.set(b.id, b) }
      }
      if (!restam) { J.fase = 'pausa'; J.ate = t + PAUSA; if (!vazou) { for (const n of J.macacos.keys()) if (acordado(n)) dar(n, BONUS_ONDA); lote.x.push('limpa'); acontece('limpa') } }
      else if (t >= 192 && !chefeFoi) novaOnda(t);
    }
    function novaOnda(t) {
      const num = (J.onda ? J.onda.num : 0) + 1; if (chefeFoi && t > ctx.duracao - 9) { J.ate = 999; return } // fim de festa
      const tipo = chefeFoi ? 'bonus' : t >= 158 ? 'chefe' : 'normal'; if (tipo === 'chefe') chefeFoi = true;
      vazou = false; J.fase = 'onda'; J.ate = 0; const z = [...J.macacos.values()].filter(m => acordado(m.n)).map(m => m.z[0]).sort((a, b) => a - b);
      porOnda({ num, tipo, d: z.length > 3 || !ctx.solo ? z : 0, gente: Math.round(pesoDaTurma() * 10) / 10, t0: Math.round(t * 1000) / 1000 }); ouvintes.onda(J.onda);
    }
    const resumo = () => ({ s: J.seq, T: T(), f: [J.fase, J.ate], o: J.ondas, v: J.vidas });
    function estadoCheio() { return { ...resumo(), cheio: 1, m: [...J.macacos.values()].map(m => [m.n, m.k, m.l]), p: [...J.macacos.keys()].map(linhaPontos), b: [...J.baloes.values()].filter(b => b.vida !== b.total || b.ativo && b.d0 || b.lento).map(linhaBalao) } }
    function mandarLote() {
      const agora = performance.now(), algo = lote.b.size || lote.a.length || lote.m.size || lote.p.size || lote.k.size || lote.x.length; if (agora - ultimoEnvio < (algo ? 250 : 1000)) return; ultimoEnvio = agora; J.seq++;
      if (!ctx.solo) { const m = resumo(); if (lote.b.size) m.b = [...lote.b.values()].map(linhaBalao); if (lote.a.length) m.a = lote.a; if (lote.m.size) m.m = [...lote.m.values()]; if (lote.p.size) m.p = [...lote.p].map(linhaPontos); if (lote.k.size) m.k = [...lote.k]; if (lote.x.length) m.x = lote.x; ctx.enviar('e', m) }
      lote.b.clear(); lote.m.clear(); lote.p.clear(); lote.k.clear(); lote.a = []; lote.x = [];
    }
    function robos(t) { for (const r of ROBOS) { // ajudam de leve e erram bastante
      const m = J.macacos.get(r.n); if (!m || J.fase !== 'onda' || t < r.prox) continue;
      const { bs, moscas } = acertados(m, 0, t); if (!bs.length) continue; r.prox = t + 1 + Math.random() * 1.4; if (Math.random() < .3) { lancar(m, 0, lugarDo(bs[0], t)); continue }
      const p = lugarDo(bs[0], t), ids = bs.map(b => b.id); lancar(m, 0, p); chegada(m, 0, p.x, p.y, ids); julgar(r.n, [0, 0, p.x, p.y, ids, moscas]);
    } }

    function acontece(x) { // avisos do grupo
      if (x === 'vazou') { J.tremor = T(); ctx.som('erro'); if (!ctx.tv) ctx.vibrar(60) }
      if (x === 'recuou') { J.tremor = T(); faixa('A árvore se sacudiu!', 'Balões para trás e todos perdem pontos'); ctx.som('motor'); ctx.vibrar([100, 50, 100]) }
      if (x === 'limpa') { faixa('Nenhum passou!', `+${BONUS_ONDA} para todos`); ctx.som('sino') }
      if (x === 'peru') faixa('Peru estourado!', '+60 para todos'); if (x === 'fugiu') faixa('O peru fugiu!', 'E levou a farofa');
    }
    const elFaixa = document.createElement('div'); elFaixa.className = 'dm-faixa num'; let faixaT = () => {};
    function faixa(a, b = '', ms = 2300) { elFaixa.innerHTML = ctx.esc(a) + (b ? `<small>${ctx.esc(b)}</small>` : ''); elFaixa.classList.add('on'); faixaT(); faixaT = ctx.depois(ms, () => elFaixa.classList.remove('on')) }

    /* ---- CONVIDADO: recebe o estado; se perdeu algum lote, pede tudo de novo ---- */
    let uidDono, pediuEm = -9e9, ouviuEm = performance.now();
    function pedir() { const a = performance.now(); if (a - pediuEm < 1500) return; pediuEm = a; ctx.enviar('quero', { u: ctx.eu.uid }, uidDono) }
    function receber(m, quem) {
      if (quem) uidDono = quem.uid; ouviuEm = performance.now(); acertarRelogio(m.T);
      if (!m.cheio && (J.seq === null || m.s !== J.seq + 1)) pedir(); if (J.seq === null && !m.cheio) return;
      if (m.cheio) { J.baloes.clear(); J.ondas = []; J.pendentes = []; } J.seq = m.s; const antes = J.onda && J.onda.num, primeira = !antes && m.cheio;
      [J.fase, J.ate] = m.f; m.o.forEach(porOnda); J.vidas < m.v || J.vidas === m.v || acontece('vazou'); J.vidas = m.v;
      if (J.onda && J.onda.num !== antes && !primeira) ouvintes.onda(J.onda);
      if (m.cheio) { const meu = J.macacos.get(minhaN); J.macacos.clear(); if (meu && meu.espera && !m.m.some(r => r[0] === minhaN)) J.macacos.set(minhaN, meu) }
      (m.m || []).forEach(r => { porMacaco(...r); if (r[0] === minhaN) J.macacos.get(minhaN).espera = false });
      (m.k || []).forEach(([n, seq]) => { if (n === minhaN) soltarPendentes(p => p.seq <= seq) });
      for (const [n, esp, x, y, ids] of m.a || []) { const a = J.macacos.get(n); if (!a || n === minhaN) continue; lancar(a, esp, { x, y }); chegada(a, esp, x, y, ids) }
      (m.b || []).forEach(m.cheio ? r => { const b = J.baloes.get(r[0]); if (b) { if (r.length > 2) { b.d0 = r[2]; b.t0 = r[3]; b.lento = r[4]; b.ativo = true } b.vida = b.mostra = Math.max(0, r[1]) } } : porBalao);
      (m.p || []).forEach(([n, p, c]) => { J.pts.set(n, p); if (n !== minhaN || !J.pendentes.some(q => q.esp)) J.carga.set(n, c) }); (m.x || []).forEach(acontece); ouvintes.estado(m);
    }
    function soltarPendentes(teste) { J.pendentes = J.pendentes.filter(p => { if (!teste(p)) return true; p.golpes.forEach(([b, q]) => { b.pend = Math.max(0, b.pend - q); mostrarVida(b) }); return false }) }

    /* ---- meu ataque ---- */
    const fila = []; let seqAtaque = 0, ultimaRemessa = 0;
    function atacar(esp = 0) { // devolve false se não saiu
      const m = J.macacos.get(minhaN), t = T(); if (!m || !ctx.rolando()) return false; const M = MACACOS[m.k];
      if (esp) { if ((J.carga.get(minhaN) || 0) < M.custo || !acertados(m, 1, t).bs.length) return false; J.carga.set(minhaN, 0); ctx.som('sino'); ctx.vibrar([40, 30, 80]); lancar(m, 1, m); resolver(m, 1, t); return true }
      if (t < J.recarregaEm) return false; ctx.som('arremesso'); const acertou = resolver(m, 0, t);
      J.recargaDe = M.recarga + (acertou ? 0 : .35); J.recarregaEm = t + J.recargaDe; return true; // errar custa um pouco: não adianta tocar sem parar
    }
    function resolver(m, esp, t) {
      const k = m.k, { bs, moscas } = acertados(m, esp, t), ids = bs.map(b => b.id), perto = !bs.length && vivos(t).filter(b => !jaBateu(b, minhaN, andou(b, t))).map(b => ({ b, e: foraDaMarca(m, andou(b, t)) })).sort((a, b) => Math.abs(a.e) - Math.abs(b.e))[0], alvo = esp ? m : bs.length ? lugarDo(bs[0], t, bs[0].corr) : noCaminho(m.z[0]);
      if (!esp) lancar(m, 0, alvo); const x = Math.round(alvo.x), y = Math.round(alvo.y), seq = ++seqAtaque; let camadas = 0; const golpes = [];
      if (!bs.length) { subirTexto(alvo, perto && Math.abs(perto.e) < 95 ? perto.e < 0 ? 'Cedo!' : 'Tarde!' : 'Errou!', NEVE, 15); J.erros = (J.erros || 0) + 1; return false }
      chegada(m, esp, x, y, ids);
      bs.forEach((b, i) => { const q = Math.min(b.vida - b.pend, danoEm(k, esp, i, b, moscas)); camadas += q; if (ctx.dono) return; if (!esp) b.bateu[minhaN] = andou(b, t); const novo = mudaCaminho(b, k, esp, t); if (novo) reancorar(b, ...novo); if (q) { b.pend += q; golpes.push([b, q]) } mostrarVida(b) });
      if (ctx.dono) julgar(minhaN, [seq, esp, x, y, ids, moscas]); else { J.pendentes.push({ seq, esp, golpes, em: performance.now() }); fila.push([seq, esp, x, y, ids, moscas]); remeter() }
      if (moscas) { subirTexto(alvo, `Na mosca! +${camadas * PONTO_CAMADA + moscas * PONTO_MOSCA}`, OURO, 18); ctx.som('ponto'); ctx.vibrar(30) }
      else if (camadas) { subirTexto(esp ? { x: m.x, y: m.y + 40 } : alvo, '+' + camadas * PONTO_CAMADA, OURO, Math.min(24, 15 + camadas)); ctx.vibrar(18) } else subirTexto(alvo, k === 1 ? 'Tontos!' : 'Pra trás!');
      J.acertos = (J.acertos || 0) + camadas; return true;
    }
    function remeter() { const a = performance.now(); if (!fila.length || a - ultimaRemessa < 300) return; ultimaRemessa = a; ctx.enviar('a', fila.splice(0), uidDono) }

    /* ---- ligações ---- */
    if (ctx.dono) {
      J.seq = 0; ctx.ouvir('quero', (d, j) => { const u = d && d.u || j && j.uid; if (u) ctx.enviar('e', estadoCheio(), u) });
      ctx.ouvir('m', (d, j) => { if (!j) return; const nao = escolher(j.n, d.k, d.l); if (nao) ctx.enviar('nao', { motivo: nao, m: J.macacos.has(j.n) ? [j.n, J.macacos.get(j.n).k, J.macacos.get(j.n).l] : null }, j.uid) });
      ctx.ouvir('a', (d, j) => { if (j && Array.isArray(d)) d.slice(0, 8).forEach(a => julgar(j.n, a)) });
      ctx.cada(80, () => { if (ctx.rolando() && ctx.restante() > 0) { passarOnda(T()); if (ctx.solo) robos(T()) } mandarLote() });
      if (ctx.solo) { const ks = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - .5), ls = LUGARES.map((_, i) => i).sort((a, b) => Math.abs(LUGARES[a].y - 190) - Math.abs(LUGARES[b].y - 190)); escolher(91, ks[0], ls[0]); escolher(92, ks[1], ls[7]) }
    } else {
      ctx.ouvir('e', receber); ctx.ouvir('nao', d => { if (d.m) porMacaco(...d.m); else J.macacos.delete(minhaN); ouvintes.recusa(d.motivo) }); pedir();
      ctx.cada(100, () => { remeter(); const a = performance.now(); if (J.seq === null || a - ouviuEm > 3500) pedir(); soltarPendentes(p => a - p.em > 3000) });
    }

    /* ---- quadro a quadro ---- */
    const area = { x: 0, y: 0, e: 1 }; let sprites = new Map(), mapaPronto;
    const dpr = () => v.c.width / v.l || 1;
    function sprite(chave, lado, desenho, unid = 100) { // figura pré-desenhada; lado em unidades do mapa, desenho numa caixa de "unid"
      let c = sprites.get(chave); if (!c) { c = document.createElement('canvas'); c.width = c.height = Math.ceil(lado * area.e * dpr()); const h = c.getContext('2d'), s = c.width / unid; h.setTransform(s, 0, 0, s, c.width / 2, c.width / 2); desenho(h); sprites.set(chave, c) } return c;
    }
    function encaixar(x, y, l, a) { area.e = Math.min(l / LARG, a / ALT); area.x = x + (l - LARG * area.e) / 2; area.y = y + (a - ALT * area.e) / 2; sprites = new Map(); mapaPronto = null }
    const por = (c, x, y, lado, giro = 0, ex = 1, ey = ex) => { if (!giro && ex === 1 && ey === 1) return g.drawImage(c, x - lado / 2, y - lado / 2, lado, lado); g.save(); g.translate(x, y); g.rotate(giro); g.scale(ex, ey); g.drawImage(c, -lado / 2, -lado / 2, lado, lado); g.restore() };
    const fonte = px => `400 ${px}px "Lilita One",Nunito,sans-serif`;
    function escrever(txt, x, y, px, cor) { g.font = fonte(px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = px * .28; g.lineJoin = 'round'; g.strokeStyle = TINTA; g.strokeText(txt, x, y); g.fillStyle = cor; g.fillText(txt, x, y) }
    function placa(m) { // nome da pessoa com a cor do time
      const j = J.gente.get(m.n) || { nome: '?', time: 0 }, nome = j.nome.length > 8 ? j.nome.slice(0, 7) + '.' : j.nome, chave = 'nome' + m.n + nome + (m.n === minhaN); let c = sprites.get(chave);
      if (!c) { const px = Math.max(13 / area.e, 9.5), s = area.e * dpr(); c = document.createElement('canvas'); let h = c.getContext('2d'); h.font = `800 ${px}px Nunito,sans-serif`; const l = h.measureText(nome).width + 9, a = px * 1.25; c.width = Math.ceil(l * s); c.height = Math.ceil(a * s); c.l = l; c.a = a; h = c.getContext('2d'); h.scale(s, s); pinta(h, m.n === minhaN ? OURO : NEVE, caixa(0, 0, l, a, 5)); pinta(h, TIMES[j.time], caixa(1.2, 1.2, l - 2.4, a - 2.4, 4)); h.font = `800 ${px}px Nunito,sans-serif`; h.fillStyle = '#fff'; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillText(nome, l / 2, a / 2 + .4); sprites.set(chave, c) }
      g.drawImage(c, limitar(m.x - c.l / 2, 1, LARG - c.l - 1), m.y + 16, c.l, c.a);
    }
    function desenharMacaco(m, t) {
      const dorme = !acordado(m.n) && J.gente.size, dt = t - m.golpe, golpe = dt >= 0 && dt < .28, pose = dorme ? 'sono' : golpe || m.falaAte > t ? 'ataque' : 'normal', eu = m.n === minhaN;
      if (eu && t < J.recarregaEm) { g.beginPath(); g.arc(m.x, m.y, 23, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - (J.recarregaEm - t) / J.recargaDe)); g.strokeStyle = OURO; g.lineWidth = 3.5; g.stroke() }
      else if (eu) { g.beginPath(); g.arc(m.x, m.y, 23, 0, TAU); g.strokeStyle = OURO; g.lineWidth = 2.5; g.stroke() }
      const pulo = golpe ? Math.sin(dt / .28 * Math.PI) : 0, respira = calmo || dorme ? 0 : Math.sin(t * 2.6 + m.n) * .025;
      g.globalAlpha = dorme ? .75 : 1; por(sprite('m' + m.k + pose, 44, h => RETRATOS[m.k](h, pose), 104), m.x, m.y - 2 - pulo * 5, 44, 0, 1 - respira + pulo * .08, 1 + respira + pulo * .14); g.globalAlpha = 1; 
      if (!dorme) { const lado = Math.cos(m.mira) < 0 ? -1 : 1, u = dt >= 0 && dt < .24 ? dt / .24 : 2, giro = u < 1 ? m.mira + lado * (-1.5 + 2.1 * Math.min(1, u * 1.7)) : m.mira - lado * (1.15 + respira * 2); if (u < 1 && !calmo) { g.beginPath(); g.arc(m.x, m.y, 36, m.mira - lado * 1.5, giro, lado < 0); g.strokeStyle = `rgba(255,248,239,${.7 * (1 - u)})`; g.lineWidth = 11; g.stroke() } por(sprite('galho', 88, desenharGalho, 88), m.x, m.y + 2, 88, giro) }
      placa(m);
      if (dorme) { const s = t % 1.6 / 1.6; escrever('Z', m.x + 13 + s * 6, m.y - 16 - s * 10, 10 + s * 4, NEVE) }
    }
    function visualDe(b) { if (b.tipo === 'verde' && b.mostra === 1) return ['vermelho', '']; if (b.tipo === 'prata') { const f = b.mostra / b.total; return ['prata', f > .67 ? '' : f > .34 ? 1 : 2] } return [b.tipo, ''] }
    function desenharBaloes(t, dt) {
      const suave = Math.exp(-dt * 9);
      for (const b of J.baloes.values()) {
        if (!b.ativo || b.mostra <= 0 || t < b.t0) continue; b.corr = Math.abs(b.corr) < .1 ? 0 : b.corr * suave; const d = andou(b, t); if (d >= FIM) continue;
        const p = lugarDo(b, t, b.corr), [fig, dano] = visualDe(b), lado = b.r * 2.75 * (calmo ? 1 : Math.min(1, .15 + (t - b.t0) * 2.2) || 1), tonto = t < b.lento, balanco = Math.sin(t * 4 + b.fase) * (tonto ? .5 : .1);
        por(sprite('b' + fig + dano, b.r * 2.75, h => ENFEITES[fig](h, dano), fig === 'peru' ? 108 : 60), p.x, p.y, lado, balanco);
        if (tonto) for (let i = 0; i < 2; i++) { const a = t * 6 + i * Math.PI; por(sprite('tonto', 9, h => forma(h, OURO, estrela(0, 0, 40), 8)), p.x + Math.cos(a) * b.r * .9, p.y - b.r + Math.sin(a) * 3, 9) }
        if (b.mostra > 1 && b.tipo !== 'peru') por(sprite('vida' + b.mostra, 16, h => { pinta(h, TINTA, bola(0, 0, 46)); h.font = fonte(68); h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillStyle = '#fff'; h.fillText(b.mostra, 0, 5) }), p.x + b.r * .8, p.y - b.r * .75, 16);
        if (b.tipo === 'peru') { g.fillStyle = TINTA; g.fillRect(p.x - 30, p.y - 42, 60, 8); g.fillStyle = OURO; g.fillRect(p.x - 28.5, p.y - 40.5, 57 * b.mostra / b.total, 5) }
      }
    }
    function desenharTiros(t) {
      J.efeitos = J.efeitos.filter(e => t < e.t + e.dura);
      for (const e of J.efeitos) {
        const u = limitar((t - e.t) / e.dura, 0, 1); g.globalAlpha = 1 - u * u;
        if (e.tipo === 'anel') { g.beginPath(); g.arc(e.x, e.y, e.r * (.3 + .7 * Math.sqrt(u)), 0, TAU); g.strokeStyle = e.cor; g.lineWidth = 7 * (1 - u) + 1; g.stroke() }
        else if (e.tipo === 'poc') por(sprite('poc', 40, h => { pinta(h, OURO, estrela(0, 0, 48, 9, .6)); pinta(h, '#fff', estrela(0, 0, 32, 9, .6)) }), e.x, e.y, 40, e.x, e.r / 20 * (.5 + u * .6));
        else if (e.tipo === 'raio') { const pts = e.pontos.flatMap((p, i) => i ? [(p.x + e.pontos[i - 1].x) / 2 + (i % 2 ? 6 : -6), (p.y + e.pontos[i - 1].y) / 2 + 5, p.x, p.y] : [p.x, p.y]); if (pts.length === 6) pts.push(pts[4], pts[5]); risco(g, '#0c6b41', 6, ...pts); risco(g, '#a8ffcf', 2.6, ...pts) }
        else if (e.tipo === 'fogo') { g.save(); g.translate(e.x, e.y); g.rotate(e.a); g.scale(.35 + .65 * Math.min(1, u * 2.4), 1); pinta(g, '#ff6a1f', h => { h.moveTo(8, 0); h.quadraticCurveTo(e.r * .6, -34, e.r, -10); h.lineTo(e.r * .9, 0); h.lineTo(e.r, 12); h.quadraticCurveTo(e.r * .6, 34, 8, 0); h.closePath() }); pinta(g, OURO, bola(e.r * .55, 0, e.r * .32, 10)); g.restore() }
        else if (e.tipo === 'corte') risco(g, '#fff', 5 * (1 - u) + 1, e.x + (e.x2 - e.x) * u * .6, e.y + (e.y2 - e.y) * u * .6, e.x2, e.y2);
        else if (e.tipo === 'cai') por(sprite('t' + e.k, 24, PROJETEIS[e.k], 44), e.x, e.y - 50 * (1 - Math.min(1, u * 1.6)), 24, u * 9);
      }
      g.globalAlpha = 1;
    }
    function desenharSoltos(t, dt) {
      J.particulas = J.particulas.filter(p => (p.idade += dt) < p.vida);
      for (const p of J.particulas) { p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const l = p.tam * (1 - p.idade / p.vida * .7); g.fillStyle = p.cor; g.fillRect(p.x - l / 2, p.y - l / 2, l, l) }
      for (const m of J.macacos.values()) if (m.falaAte > t) { g.font = fonte(15); const l = g.measureText(m.fala).width + 14, x = limitar(m.x, l / 2 + 2, LARG - l / 2 - 2), y = Math.max(14, m.y - 34); pinta(g, NEVE, caixa(x - l / 2, y - 12, l, 23, 8)); g.strokeStyle = TINTA; g.lineWidth = 2; g.stroke(); g.fillStyle = '#b3192a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.fala, x, y) }
      J.textos = J.textos.filter(x => t < x.t + x.dura); for (const x of J.textos) { const u = limitar((t - x.t) / x.dura, 0, 1); g.globalAlpha = u > .7 ? (1 - u) / .3 : 1; escrever(x.txt, x.x, x.y - 14 - u * 16, x.tam, x.cor) } g.globalAlpha = 1;
    }
    const lugarLivre = l => ![...J.macacos.values()].some(m => m.l === l && m.n !== minhaN);
    function quadro(dt) {
      if (!ctx.dono) J.desvio += limitar(desvioAlvo - J.desvio, -.12 * dt, .12 * dt); const t = T();
      g.clearRect(0, 0, v.l, v.a); g.save(); g.translate(area.x, area.y); g.scale(area.e, area.e);
      if (!mapaPronto) { mapaPronto = document.createElement('canvas'); const s = area.e * dpr(); mapaPronto.width = Math.ceil(LARG * s); mapaPronto.height = Math.ceil(ALT * s); const h = mapaPronto.getContext('2d'); h.scale(s, s); desenharMapa(h) }
      g.beginPath(); g.rect(0, 0, LARG, ALT); g.clip(); g.drawImage(mapaPronto, 0, 0, LARG, ALT);
      const eu = J.macacos.get(minhaN);
      if (J.posicionando) { const s = 1 + Math.sin(t * 6) * .08; g.fillStyle = 'rgba(20,5,10,.35)'; g.fillRect(0, 0, LARG, ALT); LUGARES.forEach((p, l) => { if (!lugarLivre(l)) return; pinta(g, OURO, bola(p.x, p.y, 16 * s)); g.strokeStyle = TINTA; g.lineWidth = 2; g.stroke(); risco(g, TINTA, 3.5, p.x - 6, p.y, p.x + 6, p.y); risco(g, TINTA, 3.5, p.x, p.y - 6, p.x, p.y + 6) }) }
      else if (eu) for (const z of eu.z) { // a minha marca no caminho: acende quando há balão nela
        const M = MACACOS[eu.k], perto = Math.min(99, ...vivos(t).filter(b => !jaBateu(b, minhaN, andou(b, t))).map(b => Math.abs(andou(b, t) - z) - Math.max(0, b.r - 14))), faixaDe = (q, cor, larg) => { g.beginPath(); for (let d = z - q; d <= z + q; d += 4) { const p = noCaminho(d); g[d === z - q ? 'moveTo' : 'lineTo'](p.x, p.y) } g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = 'butt'; g.stroke() };
        faixaDe(JANELA, perto <= JANELA ? 'rgba(255,201,77,.85)' : 'rgba(255,201,77,.45)', 30); faixaDe(M.mosca, perto <= M.mosca ? '#2fc48b' : 'rgba(28,146,102,.75)', 30);
      }
      const treme = !calmo && t - J.tremor < .4 && t >= J.tremor ? Math.sin(t * 70) * 4 : 0, nivel = Math.ceil(J.vidas / 2) * 2; por(sprite('arvore' + nivel, 84, h => desenharArvore(h, nivel), 112), ARVORE.x + treme, ARVORE.y, 84);
      const ordem = [...J.macacos.values()].sort((a, b) => a.y - b.y); for (const m of ordem) if (!(J.posicionando && m === eu)) desenharMacaco(m, t);
      desenharBaloes(t, dt); desenharTiros(t); desenharSoltos(t, dt); g.restore();
    }
    Object.assign(J, { T, area, faixa, elFaixa, quadro, encaixar, atacar, escolher, mandarEscolha: (k, l) => ctx.enviar('m', { k, l }, uidDono), porMacaco, porOnda, vivos, lugarDo, andou, julgar, v, ouvintes, lugarLivre, minhaN, foraDaMarca, acertados, jaBateu, LUGARES, MACACOS, FIM });
    ctx.palco.partidaMacacos = J; // usado pelos testes
    return J;
  }

  /* ==================== 6. CELULAR ==================== */
  function montar(ctx) {
    const J = criarPartida(ctx), casca = document.createElement('div'); casca.className = 'dm';
    casca.innerHTML = `<div class="dm-topo"><b data-e="onda">Preparem-se</b><div class="dm-vida"><i></i></div><b data-e="vidas"></b></div><div class="dm-pe"><div class="dm-dica num" hidden>Toque num círculo dourado</div><button class="dm-esp" hidden><i></i><span></span></button><button class="dm-troca" data-e="lugar" hidden>Mudar de lugar</button><button class="dm-troca" data-e="macaco" hidden>Trocar macaco</button></div>
      <div class="dm-escolha" hidden><h2>Qual macaco é você?</h2><div class="dm-grade">${MACACOS.map((m, k) => `<button data-k="${k}"><canvas width="156" height="156"></canvas><span class="num">${m.nome}</span><em>“${m.frase}”</em><small>${m.ataque}</small></button>`).join('')}</div></div>`;
    ctx.palco.append(casca); casca.append(J.elFaixa);
    const el = n => casca.querySelector(`[data-e=${n}]`), esp = casca.querySelector('.dm-esp'), painel = casca.querySelector('.dm-escolha'), barra = casca.querySelector('.dm-vida i'), dica = casca.querySelector('.dm-dica');
    painel.querySelectorAll('canvas').forEach((c, k) => { const h = c.getContext('2d'); h.setTransform(1.48, 0, 0, 1.48, 78, 80); RETRATOS[k](h, 'normal') });
    const medir = () => J.encaixar(0, 40, J.v.l, J.v.a - 104); medir(); J.v.aoMudar = medir;
    let escolhido = null, posDesde = 0; const meu = () => J.macacos.get(J.minhaN);

    const abrirPainel = () => { painel.hidden = false; J.posicionando = false };
    function posicionar(k) { escolhido = k; J.posicionando = true; posDesde = J.T(); painel.hidden = true }
    function ficar(l) {
      if (!J.lugarLivre(l)) return; J.posicionando = false; ctx.som('madeira'); ctx.vibrar(25); if (meu() && meu().k !== escolhido) J.carga.set(J.minhaN, 0);
      if (ctx.dono) { const nao = J.escolher(J.minhaN, escolhido, l); if (nao) return ctx.aviso(nao) } else { J.porMacaco(J.minhaN, escolhido, l); meu().espera = true; J.mandarEscolha(escolhido, l) }
      const m = meu(); m.fala = MACACOS[m.k].frase; m.falaAte = J.T() + 1.8;
    }
    painel.querySelectorAll('[data-k]').forEach(b => ctx.evento(b, 'click', () => { ctx.som('toque'); posicionar(+b.dataset.k) }));
    ctx.evento(el('lugar'), 'click', () => meu() && posicionar(meu().k)); ctx.evento(el('macaco'), 'click', abrirPainel);
    ctx.evento(esp, 'click', () => { const m = meu(); if (!m) return; if (!J.atacar(1)) J.faixa((J.carga.get(J.minhaN) || 0) < MACACOS[m.k].custo ? 'Acerte mais balões!' : 'Espere um balão perto!', '', 1000) });
    ctx.evento(J.v.c, 'pointerdown', e => {
      const r = J.v.c.getBoundingClientRect(), p = { x: (e.clientX - r.left - J.area.x) / J.area.e, y: (e.clientY - r.top - J.area.y) / J.area.e };
      if (J.posicionando) { const l = LUGARES.map((q, i) => [dist(q, p), i]).filter(q => J.lugarLivre(q[1])).sort((a, b) => a[0] - b[0])[0]; if (l && l[0] < 30) ficar(l[1]); return }
      if (!ctx.rolando()) return;
      J.atacar(); // vale tocar em qualquer lugar: o que conta é o tempo
    });
    J.ouvintes.onda = o => { J.faixa((o.tipo === 'normal' ? `Onda ${o.num}: ` : '') + nomeDaOnda(o), o.tipo === 'chefe' ? 'Todo mundo nele!' : o.num === 1 ? 'Balão na sua marca? Toque!' : ''); ctx.som(o.tipo === 'chefe' ? 'motor' : 'bipe') };
    J.ouvintes.recusa = motivo => { ctx.aviso(motivo); if (!meu() && escolhido !== null) posicionar(escolhido) };
    if (ctx.dono) abrirPainel(); // convidado espera saber se já tinha macaco

    let ultimo = ''; const por = (e, txt) => { if (e.textContent !== txt) e.textContent = txt };
    ctx.cada(100, () => {
      const m = meu(), t = J.T(), entre = J.fase !== 'onda' && m && !J.posicionando && t < ctx.duracao - 8;
      if (!m && !J.posicionando && painel.hidden && J.seq !== null) abrirPainel(); if (m && !painel.hidden && J.fase === 'onda') painel.hidden = true;
      if (J.posicionando && ctx.rolando() && (J.fase === 'onda' ? t - posDesde > 8 : t > J.ate - .6 && t - posDesde > 2)) { if (m && m.k === escolhido) J.posicionando = false; else { const livres = LUGARES.map((_, i) => i).filter(J.lugarLivre); ficar(livres[Math.random() * livres.length | 0]) } }
      por(el('onda'), J.fase === 'onda' && J.onda ? (J.onda.tipo === 'normal' ? 'Onda ' + J.onda.num : J.onda.tipo === 'chefe' ? 'Chefe!' : 'Bônus') : J.ate > 900 ? 'Fim da festa!' : `Balões em ${Math.max(0, Math.ceil(J.ate - t))}`);
      por(el('vidas'), `Árvore ${J.vidas}`); barra.style.transform = `scaleX(${J.vidas / VIDAS})`; el('lugar').hidden = el('macaco').hidden = !entre; esp.hidden = !m || J.posicionando; dica.parentNode.classList.toggle('entre', !!entre); dica.hidden = !J.posicionando;
      if (m) { const f = Math.min(1, (J.carga.get(J.minhaN) || 0) / MACACOS[m.k].custo), chave = m.k + '|' + f; if (chave !== ultimo) { const cheio = f >= 1; if (cheio && !esp.classList.contains('cheio')) { ctx.som('sino'); ctx.vibrar(40) } ultimo = chave; esp.classList.toggle('cheio', cheio); esp.lastElementChild.innerHTML = `${MACACOS[m.k].esp}<small>${cheio ? 'Toque para usar!' : 'Acerte balões para encher'}</small>`; esp.firstElementChild.style.transform = `scaleX(${f})` } }
    });
    // pontos: o dono é quem conta; o placar geral recebe no máximo uma vez por segundo
    let mandou = 0; ctx.cada(200, () => { const p = J.pts.get(J.minhaN), a = performance.now(); if (p === undefined || Math.round(p) === ctx.pontos() || a - mandou < (ctx.restante() < 2 ? 300 : 1000)) return; mandou = a; ctx.definirPontos(p) });
    ctx.quadro(J.quadro);
  }

  /* ==================== 7. TELÃO ==================== */
  function montarTV(ctx) {
    const J = criarPartida(ctx), lado = document.createElement('div'); lado.className = 'dm-tv'; lado.innerHTML = '<h1>Macacos x balões</h1><h2></h2><b></b><div class="dm-vida"><i></i></div><ol></ol>'; ctx.palco.append(lado);
    const casca = document.createElement('div'); casca.className = 'dm'; casca.append(J.elFaixa); ctx.palco.append(casca); J.elFaixa.style.cssText = 'bottom:3%;font-size:clamp(26px,2.5vw,54px)';
    const fotos = RETRATOS.map(d => { const c = document.createElement('canvas'); c.width = c.height = 128; const h = c.getContext('2d'); h.setTransform(1.2, 0, 0, 1.2, 64, 66); d(h, 'normal'); return c.toDataURL() });
    const medir = () => { const l = J.v.a * .75, x = J.v.l * .03; J.encaixar(x, J.v.a * .02, l, J.v.a * .96); lado.style.left = x + l + J.v.l * .03 + 'px'; casca.style.right = 'auto'; casca.style.left = x + 'px'; casca.style.width = l + 'px' }; medir(); J.v.aoMudar = medir;
    J.ouvintes.onda = o => { J.faixa(nomeDaOnda(o), o.tipo === 'chefe' ? 'Todo mundo nele!' : ''); ctx.som('bipe') };
    const [, onda, vidas, barra, lista] = lado.children; let antes = '';
    ctx.cada(300, () => {
      const t = J.T(); onda.textContent = J.fase === 'onda' && J.onda ? (J.onda.tipo === 'normal' ? `Onda ${J.onda.num}: ` : '') + nomeDaOnda(J.onda) : J.ate > 900 ? 'Fim da festa!' : J.fase === 'escolha' ? `Escolham seus macacos! ${Math.max(0, Math.ceil(J.ate - t))}` : `Próxima onda em ${Math.max(0, Math.ceil(J.ate - t))}`;
      vidas.textContent = `Vidas da árvore: ${J.vidas}`; barra.firstElementChild.style.transform = `scaleX(${J.vidas / VIDAS})`;
      const js = [...J.gente.values()].map(j => ({ ...j, p: Math.max(j.pontos, Math.round(J.pts.get(j.n) || 0)), m: J.macacos.get(j.n) })).sort((a, b) => b.p - a.p);
      const html = js.map(j => `<li class="t${j.time} ${j.on ? '' : 'off'}">${j.m ? `<img alt="" src="${fotos[j.m.k]}">` : ''}<span>${ctx.esc(j.nome)}</span><b>${j.m ? j.p : 'escolhendo'}</b></li>`).join(''); lista.classList.toggle('poucos', js.length < 7); if (html !== antes) lista.innerHTML = antes = html;
    });
    ctx.quadro(J.quadro);
  }

  Natal.registrar({
    id: 'defesa-dos-macacos', cooperativo: true, nome: 'Macacos x balões', resumo: 'todos contra os balões',
    regras: ['Escolha seu macaco e o lugar dele.', 'Balão passou na sua marca? Toque na tela!', 'Não deixe nenhum chegar à árvore!'],
    duracao: 240, montar, montarTV
  });
}
