/* Pescaria no gelo: arraste o anzol, fisgue e puxe sem estourar a linha. Contrato em ../CONTRATO.md */
{
  const FONTE = '"Lilita One", Nunito, system-ui, sans-serif';
  const TAU = Math.PI * 2;
  const COR = { vermelho: '#d02a3c', escuro: '#7d0f1d', neve: '#fff8ef', sombraNeve: '#c9dfe8', tinta: '#33110f', verde: '#12694a', verdeEscuro: '#0b4632', ouro: '#ffc94d' };

  // peso: esforço para puxar; de/ate: faixa de profundidade (0 = junto do gelo, 1 = fundo)
  const TIPOS = {
    gorro: { nome: 'Peixe de gorro', pontos: 10, peso: .8, de: .06, ate: .8, dura: [7, 10], meia: 26, alt: 17, chance: 36 },
    rena: { nome: 'Peixe-rena', pontos: 15, peso: 1, de: .3, ate: .92, dura: [6, 9], meia: 28, alt: 18, chance: 21 },
    bengala: { nome: 'Peixe-bengala', pontos: 20, peso: 1.1, de: .4, ate: .97, dura: [5, 7.5], meia: 34, alt: 14, chance: 16 },
    presente: { nome: 'Presente do trenó', pontos: 50, peso: 1.1, de: .55, ate: .95, dura: [9, 12], meia: 20, alt: 20, chance: 8, objeto: true, raro: 'um presente do trenó' },
    dourado: { nome: 'Peixe dourado', pontos: 80, peso: 1.2, de: .84, ate: .98, dura: [4.5, 5.5], meia: 28, alt: 18, chance: 0, raro: 'o peixe dourado' },
    bota: { nome: 'Bota velha', pontos: -15, de: .2, ate: .95, dura: [9, 13], meia: 17, alt: 17, chance: 13, objeto: true, lixo: true },
    lata: { nome: 'Lata velha', pontos: -10, de: .1, ate: .7, dura: [9, 13], meia: 13, alt: 15, chance: 6, objeto: true, lixo: true }
  };
  // Tensão da linha, regra única: a zona em que o marcador está decide desenho, mensagem, cor e vibração.
  const ZONAS = [
    { estado: 'puxe', nome: 'Puxe', dica: 'toque rápido ou gire', de: 0, ate: .36, cor: '#4fd08b' },
    { estado: 'cuidado', nome: 'Cuidado', dica: 'mais devagar', de: .36, ate: .7, cor: '#ffc94d' },
    { estado: 'solte', nome: 'Solte!', dica: 'pare até baixar', de: .7, ate: 1, cor: '#ff5a50' }
  ];
  const zonaTensao = v => ZONAS.find(z => v < z.ate) || ZONAS[2];
  const FIM_DA_BARRA = .93, AGUENTA = .7; // a linha só arrebenta depois de 0,7 s no fim da barra
  const zonaDe = p => p < .34 ? 1 : p < .67 ? 2 : 3;
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- formas básicas ---------- */
  function forma(g, cor, desenho) { g.fillStyle = cor; g.beginPath(); desenho(g); g.fill(); }
  function traco(g, cor, largura, desenho) { g.strokeStyle = cor; g.lineWidth = largura; g.lineCap = g.lineJoin = 'round'; g.beginPath(); desenho(g); g.stroke(); }
  const bola = (g, cor, x, y, r, ry = r) => forma(g, cor, () => g.ellipse(x, y, r, ry, 0, 0, TAU));
  function caixa(g, x, y, l, a, r) { g.moveTo(x + r, y); g.arcTo(x + l, y, x + l, y + a, r); g.arcTo(x + l, y + a, x, y + a, r); g.arcTo(x, y + a, x, y, r); g.arcTo(x, y, x + l, y, r); g.closePath(); }
  function escrever(g, texto, x, y, tam, cor, alinhar = 'center') {
    g.font = tam + 'px ' + FONTE; g.textAlign = alinhar; g.textBaseline = 'middle'; g.fillStyle = cor; g.fillText(texto, x, y);
  }

  /* ---------- bichos e objetos: centro em 0,0, virados para a direita, luz de cima ---------- */
  function corpoPeixe(g, cores, bate, comprido = 30, alto = 17) {
    const [base, luz, barriga, nadadeira] = cores;
    forma(g, nadadeira, () => { // cauda
      g.moveTo(-comprido + 9, 0); g.quadraticCurveTo(-comprido - 5, -5 + bate, -comprido - 16, -15 + bate * 2);
      g.quadraticCurveTo(-comprido - 9, bate, -comprido - 16, 15 + bate * 2); g.quadraticCurveTo(-comprido - 5, 5 + bate, -comprido + 9, 0);
    });
    forma(g, nadadeira, () => { g.moveTo(-12, -alto + 5); g.quadraticCurveTo(-8, -alto - 10, 8, -alto + 2); g.lineTo(6, -alto + 8); }); // dorso
    const contorno = () => { g.moveTo(comprido, 1); g.bezierCurveTo(comprido - 8, -alto - 5, -8, -alto - 5, -comprido + 4, 0); g.bezierCurveTo(-8, alto + 5, comprido - 8, alto + 4, comprido, 1); };
    forma(g, base, contorno);
    forma(g, barriga, () => { g.moveTo(comprido - 2, 4); g.bezierCurveTo(comprido - 9, alto + 4, -8, alto + 5, -comprido + 4, 0); g.quadraticCurveTo(0, alto * .75, comprido - 2, 4); });
    forma(g, luz, () => { g.moveTo(comprido - 9, -alto * .5); g.quadraticCurveTo(4, -alto - 2, -15, -alto * .52); g.quadraticCurveTo(4, -alto + 5, comprido - 9, -alto * .5); });
  }
  function rostoPeixe(g, x = 17, y = -3) {
    bola(g, '#fff', x, y, 5.6); bola(g, COR.tinta, x + 1.6, y + .4, 3.2); bola(g, '#fff', x + .6, y - 1, 1.1);
    traco(g, COR.tinta, 1.8, () => { g.moveTo(x + 10, y + 7); g.quadraticCurveTo(x + 6, y + 10, x + 2, y + 8); });
  }
  const aletaPeixe = (g, cor, bate) => forma(g, cor, () => { g.moveTo(5, 3); g.quadraticCurveTo(-4, 5, -8, 12 + bate); g.quadraticCurveTo(3, 13, 7, 7); });

  const DESENHO = {
    gorro(g, bate) {
      corpoPeixe(g, ['#3fa9a6', '#8fdcd2', '#d7f3e6', '#23807f'], bate); aletaPeixe(g, '#23807f', bate); rostoPeixe(g);
      g.save(); g.translate(9, -14); g.rotate(-.18);
      forma(g, COR.vermelho, () => { g.moveTo(-11, 0); g.quadraticCurveTo(-7, -19, -19, -21); g.quadraticCurveTo(3, -27, 12, 0); });
      forma(g, '#ef5a63', () => { g.moveTo(-3, -4); g.quadraticCurveTo(-3, -16, -9, -20); g.quadraticCurveTo(3, -18, 5, -4); });
      forma(g, COR.neve, () => caixa(g, -14, -4, 29, 8, 4)); bola(g, COR.neve, -20, -19 + bate * .4, 5); g.restore();
    },
    rena(g, bate) {
      for (const [x, cor] of [[3, '#7a4a24'], [12, '#a8713c']]) traco(g, cor, 3.4, () => {
        g.moveTo(x, -13); g.quadraticCurveTo(x - 3, -24, x - 11, -30); g.moveTo(x - 3, -22); g.lineTo(x + 4, -30); g.moveTo(x - 7, -27); g.lineTo(x - 15, -24);
      });
      corpoPeixe(g, ['#a9683a', '#d79a62', '#f1d3a6', '#7a4423'], bate); aletaPeixe(g, '#7a4423', bate); rostoPeixe(g);
      bola(g, '#d9152b', 30, 0, 6); bola(g, '#ff9a96', 28.5, -2.2, 1.9);
    },
    bengala(g, bate) {
      const c = 38, h = 11;
      corpoPeixe(g, ['#fff8ef', '#ffffff', '#e7d5d0', COR.vermelho], bate, c, h);
      for (let x = -22; x <= 10; x += 11) { const m = h * (1 - Math.abs(x) / 62); forma(g, COR.vermelho, () => { g.moveTo(x - 3, -m); g.lineTo(x + 3, -m - .4); g.quadraticCurveTo(x + 5, 0, x - 1, m); g.lineTo(x - 7, m - 1); g.quadraticCurveTo(x - 1, 0, x - 3, -m); }); }
      aletaPeixe(g, COR.verde, bate); rostoPeixe(g, 23, -2);
      forma(g, COR.verde, () => { g.moveTo(14, -9); g.lineTo(5, -17); g.lineTo(4, -7); g.moveTo(14, -9); g.lineTo(23, -17); g.lineTo(23, -7); }); bola(g, COR.ouro, 14, -10, 3.6);
    },
    dourado(g, bate, t) {
      corpoPeixe(g, ['#ffb920', '#fff0a8', '#ffe08a', '#e88a0c'], bate); aletaPeixe(g, '#e88a0c', bate); rostoPeixe(g);
      forma(g, '#ffe36e', () => { g.moveTo(-2, -15); g.lineTo(-5, -28); g.lineTo(2, -22); g.lineTo(7, -31); g.lineTo(11, -22); g.lineTo(19, -26); g.lineTo(16, -13); }); bola(g, COR.vermelho, 7, -18, 2.6);
      for (let i = 0; i < 3; i++) { const f = (t * .9 + i / 3) % 1; estrela(g, -34 + i * 30, -20 + i * 19 - f * 10, 5.5 * Math.sin(f * Math.PI), '#fff6c9'); }
    },
    presente(g) {
      forma(g, COR.vermelho, () => caixa(g, -18, -10, 36, 28, 3)); forma(g, '#a01a2b', () => g.rect(7, -8, 11, 25));
      forma(g, '#e64a58', () => caixa(g, -21, -14, 42, 10, 3)); forma(g, COR.ouro, () => { g.rect(-4, -14, 8, 32); });
      for (const s of [-1, 1]) { forma(g, s < 0 ? '#ffdc7d' : '#e7a624', () => { g.moveTo(0, -14); g.bezierCurveTo(s * 4, -30, s * 20, -28, s * 15, -17); g.quadraticCurveTo(s * 9, -12, 0, -14); }); }
      bola(g, '#ffe7a3', 0, -15, 4);
    },
    bota(g) {
      forma(g, '#57402f', () => { g.moveTo(-13, -19); g.lineTo(6, -19); g.lineTo(6, -1); g.quadraticCurveTo(20, 1, 19, 13); g.lineTo(-13, 13); });
      forma(g, '#7d6047', () => { g.moveTo(-13, -19); g.lineTo(-4, -19); g.lineTo(-5, 11); g.lineTo(-13, 11); });
      forma(g, '#2c1e17', () => caixa(g, -15, 11, 36, 7, 3)); forma(g, '#9b9a7a', () => caixa(g, -16, -22, 25, 7, 3));
      traco(g, '#d8c9a0', 1.8, () => { g.moveTo(-1, -9); g.lineTo(6, -7); g.moveTo(-1, -3); g.lineTo(6, -2); }); bola(g, '#1b2b33', 12, 5, 3);
    },
    lata(g) {
      forma(g, '#8b98a0', () => caixa(g, -12, -15, 24, 31, 4)); forma(g, '#c4ced2', () => g.rect(-9, -13, 5, 27)); forma(g, '#5f7a3f', () => g.rect(-12, -6, 24, 13));
      bola(g, '#dfe6e6', 0, -15, 12, 4); bola(g, '#56636b', 0, -15, 8.5, 2.4); forma(g, '#dfe6e6', () => { g.moveTo(4, -17); g.lineTo(17, -26); g.lineTo(19, -20); g.lineTo(9, -14); });
    }
  };
  function estrela(g, x, y, r, cor) { if (r <= .3) return; forma(g, cor, () => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? r * .35 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); } }); }

  /* ---------- cenário parado: desenhado uma vez por tamanho de tela ---------- */
  function medidas(l, a) {
    const gelo = Math.round(limitar(a * .235, 132, 185)), agua = gelo + 24, chao = a - 44;
    return { l, a, gelo, agua, chao, topoAnzol: agua + 26, fundoAnzol: chao - 14, furo: l * .37, meioFuro: 31, pescador: l * .8, balde: l * .12,
      carretel: { x: l * .755, y: a - 130, r: 58 } };
  }
  function pinheiro(g, x, y, h) {
    forma(g, '#4a2a1d', () => g.rect(x - h * .05, y - h * .12, h * .1, h * .14));
    for (let i = 0; i < 3; i++) {
      const b = y - h * (.08 + i * .27), w = h * (.34 - i * .075), t = b - h * .42;
      forma(g, '#0e5a40', () => { g.moveTo(x, t); g.lineTo(x + w, b); g.lineTo(x - w, b); });
      forma(g, '#083c2b', () => { g.moveTo(x, t); g.lineTo(x + w, b); g.lineTo(x + w * .1, b); });
      forma(g, COR.neve, () => { g.moveTo(x, t); g.lineTo(x + w * .34, t + h * .14); g.lineTo(x, t + h * .11); g.lineTo(x - w * .5, t + h * .21); });
    }
  }
  function pintarFundo(c, M, dpr) {
    c.width = M.l * dpr; c.height = M.a * dpr;
    const g = c.getContext('2d'); g.scale(dpr, dpr); const { l, a, gelo, agua, chao, furo } = M;
    const faixa = (y1, y2, cores) => { const d = g.createLinearGradient(0, y1, 0, y2); cores.forEach((k, i) => d.addColorStop(i / (cores.length - 1), k)); return d; };
    // céu de fim de tarde, sol baixo à esquerda
    g.fillStyle = faixa(0, gelo, ['#27608c', '#7fb5cb', '#ffdca0']); g.fillRect(0, 0, l, gelo);
    bola(g, '#ffeec044', l * .2, gelo - 52, 44); bola(g, '#fff3cf', l * .2, gelo - 52, 25);
    forma(g, '#8fb6cb', () => { g.moveTo(0, gelo); g.lineTo(0, gelo - 40); g.lineTo(l * .16, gelo - 66); g.lineTo(l * .34, gelo - 34); g.lineTo(l * .56, gelo - 86); g.lineTo(l * .8, gelo - 40); g.lineTo(l, gelo - 72); g.lineTo(l, gelo); });
    forma(g, '#e9f3f3', () => { g.moveTo(l * .56, gelo - 86); g.lineTo(l * .47, gelo - 64); g.lineTo(l * .53, gelo - 67); g.lineTo(l * .57, gelo - 60); g.lineTo(l * .6, gelo - 74); });
    forma(g, '#cfe3ea', () => { g.moveTo(0, gelo); g.lineTo(0, gelo - 24); g.quadraticCurveTo(l * .22, gelo - 50, l * .5, gelo - 20); g.quadraticCurveTo(l * .75, gelo - 44, l, gelo - 26); g.lineTo(l, gelo); });
    pinheiro(g, l * .06, gelo - 14, 60); pinheiro(g, l * .5, gelo - 12, 54); pinheiro(g, l * .59, gelo - 8, 74); pinheiro(g, l * .97, gelo - 10, 84);
    // cabana com janela acesa
    const x = l * .27, y = gelo - 12; forma(g, '#7b2f22', () => g.rect(x - 20, y - 26, 40, 26)); forma(g, '#53190f', () => g.rect(x + 6, y - 26, 14, 26)); forma(g, COR.ouro, () => g.rect(x - 12, y - 19, 12, 11));
    forma(g, COR.neve, () => { g.moveTo(x - 27, y - 23); g.lineTo(x, y - 46); g.lineTo(x + 27, y - 23); g.lineTo(x + 20, y - 21); g.lineTo(x, y - 36); g.lineTo(x - 20, y - 21); });
    forma(g, COR.neve, () => { g.moveTo(0, gelo); g.lineTo(0, gelo - 12); g.quadraticCurveTo(l * .3, gelo - 22, l * .6, gelo - 9); g.quadraticCurveTo(l * .8, gelo - 17, l, gelo - 11); g.lineTo(l, gelo + 2); g.lineTo(0, gelo + 2); });
    // água, mais escura no fundo
    g.fillStyle = faixa(gelo, a, ['#4db3c6', '#1f7fa3', '#14547f', '#0c3560', '#082446']); g.fillRect(0, gelo, l, a - gelo);
    forma(g, faixa(agua, chao, ['#d6fbf53a', '#d6fbf500']), () => { g.moveTo(furo - 26, agua); g.lineTo(furo + 26, agua); g.lineTo(furo + 150, chao); g.lineTo(furo - 10, chao); });
    // divisas de profundidade
    const alt = M.fundoAnzol - M.topoAnzol;
    for (const [i, p] of [[1, 0], [2, .34], [3, .67]]) {
      const yy = M.topoAnzol + alt * p;
      if (i > 1) { g.setLineDash([3, 9]); traco(g, '#d6f4fa66', 2, () => { g.moveTo(8, yy); g.lineTo(l - 8, yy); }); g.setLineDash([]); }
      forma(g, i === 3 ? COR.ouro : '#d6f4fa', () => caixa(g, 8, yy + 8, 38, 25, 9)); escrever(g, 'x' + i, 27, yy + 21, 17, COR.tinta);
    }
    // fundo do lago: pedras, algas e areia
    forma(g, '#0a2c50', () => { g.moveTo(0, a); g.lineTo(0, chao - 30); g.quadraticCurveTo(l * .14, chao - 46, l * .27, chao); g.lineTo(l * .7, chao); g.quadraticCurveTo(l * .88, chao - 50, l, chao - 26); g.lineTo(l, a); });
    forma(g, '#2f5f78', () => { g.moveTo(0, a); g.lineTo(0, chao + 8); g.quadraticCurveTo(l * .3, chao - 6, l * .55, chao + 10); g.quadraticCurveTo(l * .8, chao + 20, l, chao + 4); g.lineTo(l, a); });
    forma(g, '#24495f', () => { g.moveTo(0, a); g.lineTo(0, chao + 26); g.quadraticCurveTo(l * .4, chao + 12, l, chao + 28); g.lineTo(l, a); });
    for (const [px, r] of [[.12, 15], [.2, 9], [.62, 11], [.9, 18]]) { bola(g, '#1b3a50', l * px, chao + 16, r, r * .7); bola(g, '#4d7c92', l * px - r * .2, chao + 13, r * .65, r * .32); }
    // placa de gelo com o buraco
    const m = M.meioFuro;
    for (const [x1, x2] of [[-10, furo - m], [furo + m, l + 10]]) {
      forma(g, '#a9dcea', () => caixa(g, x1, gelo, x2 - x1, 24, 7)); forma(g, '#6fbcd3', () => caixa(g, x1, gelo + 15, x2 - x1, 9, 4)); forma(g, COR.neve, () => caixa(g, x1, gelo - 5, x2 - x1, 12, 6));
    }
    forma(g, '#e4f6fa', () => { for (let i = 0; i < 9; i++) { const xx = l * (i * .117 + .03); if (Math.abs(xx - furo) < m + 12) continue; g.moveTo(xx, gelo + 24); g.lineTo(xx + 10, gelo + 24); g.lineTo(xx + 4, gelo + 33 + i % 3 * 5); g.closePath(); } });
  }

  /* ---------- pescador e balde ---------- */
  function pontaDaVara(M, puxando) { return { x: M.furo, y: M.gelo - (puxando ? 66 : 56) }; }
  function desenharPescador(g, M, t, animo, tensao) {
    const puxando = animo === 'briga', x = M.pescador, y = M.gelo - 2, ponta = pontaDaVara(M, puxando);
    const respira = Math.sin(t * 2) * 1.2, inclina = puxando ? .1 + tensao * .08 : animo === 'festa' ? Math.sin(t * 14) * .05 : 0;
    // caixote
    forma(g, '#9a5a30', () => caixa(g, x - 8, y - 30, 48, 31, 3)); forma(g, '#6b371c', () => { g.rect(x - 8, y - 20, 48, 3); g.rect(x - 8, y - 9, 48, 3); g.rect(x + 28, y - 30, 12, 31); });
    // pernas e botas
    traco(g, '#27475f', 17, () => { g.moveTo(x + 12, y - 34); g.lineTo(x - 17, y - 31); g.lineTo(x - 19, y - 11); }); forma(g, COR.tinta, () => caixa(g, x - 36, y - 11, 28, 12, 5));
    g.save(); g.translate(x + 12, y - 32); g.rotate(inclina); g.translate(-x - 12, -y + 32 + respira * .4);
    // casaco
    forma(g, COR.verde, () => { g.moveTo(x - 9, y - 28); g.quadraticCurveTo(x - 14, y - 66, x + 8, y - 72); g.quadraticCurveTo(x + 35, y - 66, x + 34, y - 28); });
    forma(g, COR.verdeEscuro, () => { g.moveTo(x + 18, y - 28); g.quadraticCurveTo(x + 24, y - 54, x + 15, y - 70); g.quadraticCurveTo(x + 37, y - 62, x + 34, y - 28); });
    forma(g, COR.neve, () => caixa(g, x - 12, y - 34, 48, 8, 4));
    // cabeça, barba e gorro
    bola(g, '#f0b48d', x + 5, y - 84, 17); bola(g, '#e58f78', x - 3, y - 79, 4.5); bola(g, '#f3bd98', x - 12, y - 84, 5);
    forma(g, COR.neve, () => { g.moveTo(x - 11, y - 78); g.quadraticCurveTo(x - 14, y - 58, x + 5, y - 58); g.quadraticCurveTo(x + 25, y - 62, x + 22, y - 88); g.quadraticCurveTo(x + 14, y - 74, x - 11, y - 78); });
    if (animo === 'festa') bola(g, COR.escuro, x - 4, y - 73, 4, 4.5); else traco(g, COR.escuro, 2, () => { g.moveTo(x - 8, y - 73); g.quadraticCurveTo(x - 4, y - (animo === 'triste' ? 76 : 70), x, y - 73); });
    if (puxando || animo === 'festa') traco(g, COR.tinta, 2.4, () => { g.moveTo(x - 7, y - 86); g.quadraticCurveTo(x - 4, y - 90, x - 1, y - 86); }); else bola(g, COR.tinta, x - 4, y - 87, 2.4);
    forma(g, COR.vermelho, () => { g.moveTo(x - 13, y - 93); g.quadraticCurveTo(x - 6, y - 121, x + 18, y - 116); g.quadraticCurveTo(x + 35, y - 112, x + 35, y - 95); g.quadraticCurveTo(x + 28, y - 104, x + 22, y - 92); });
    forma(g, '#ef5a63', () => { g.moveTo(x - 8, y - 95); g.quadraticCurveTo(x - 3, y - 115, x + 12, y - 114); g.quadraticCurveTo(x + 1, y - 109, x, y - 95); });
    forma(g, COR.neve, () => caixa(g, x - 16, y - 97, 41, 10, 5)); bola(g, COR.neve, x + 35, y - 92 + respira, 6.5);
    // vara e braço
    const mao = { x: x - 27, y: y - (animo === 'festa' ? 58 : 46) };
    g.restore();
    const treme = puxando && zonaTensao(tensao) === ZONAS[2] ? Math.sin(t * 70) * 1.5 : 0;
    traco(g, '#6b371c', 5, () => { g.moveTo(mao.x + 20, mao.y + 9); g.lineTo(mao.x - 14, mao.y - 7); });
    traco(g, '#c98a45', 3, () => { g.moveTo(mao.x - 10, mao.y - 5); g.quadraticCurveTo((mao.x + ponta.x) / 2, ponta.y - 16 - tensao * 12, ponta.x, ponta.y + treme); });
    traco(g, '#178259', 13, () => { g.moveTo(x + 3, y - 58); g.quadraticCurveTo(x - 8, y - 38, mao.x + 5, mao.y); }); bola(g, COR.ouro, mao.x, mao.y, 7.5);
    bola(g, '#8a95a0', mao.x + 11, mao.y + 11, 6); bola(g, '#dfe6e6', mao.x + 10, mao.y + 10, 2.5);
  }
  function desenharBalde(g, M, guardados) {
    const x = M.balde, y = M.gelo - 3;
    guardados.slice(-3).forEach((tipo, i) => { g.save(); g.translate(x - 11 + i * 11, y - 33 - i % 2 * 4); g.rotate(TIPOS[tipo].objeto ? 0 : Math.PI / 2 + (i - 1) * .25); g.scale(.6, .6); DESENHO[tipo](g, 0, 0); g.restore(); });
    forma(g, '#a8683a', () => { g.moveTo(x - 21, y - 29); g.lineTo(x + 21, y - 29); g.lineTo(x + 16, y + 1); g.lineTo(x - 16, y + 1); });
    forma(g, '#7a4423', () => { g.moveTo(x + 8, y - 29); g.lineTo(x + 21, y - 29); g.lineTo(x + 16, y + 1); g.lineTo(x + 6, y + 1); });
    forma(g, '#d5dde0', () => { g.rect(x - 20, y - 24, 40, 4); g.rect(x - 17, y - 9, 34, 4); });
  }

  /* ---------- roteiro: os mesmos peixes, na mesma hora, em todos os celulares ---------- */
  function criarRoteiro(sorteio, duracao) {
    const lista = [], comuns = Object.keys(TIPOS), total = comuns.reduce((s, k) => s + TIPOS[k].chance, 0);
    const entre = (a, b) => a + sorteio() * (b - a);
    const novo = (tipo, inicio, prof) => { const d = TIPOS[tipo]; lista.push({ tipo, inicio, prof, dura: entre(...d.dura), lado: sorteio() < .5 ? 1 : -1, fase: sorteio() * TAU, fora: false }); };
    const ultimas = [.5, .5, .5]; // alturas recentes: o próximo nasce longe delas
    for (let t = -8; t < duracao - 2; t += entre(.7, 1.15)) {
      let n = sorteio() * total, tipo = comuns.find(k => (n -= TIPOS[k].chance) < 0) || 'gorro';
      const d = TIPOS[tipo]; let prof = 0, folga = -1;
      for (let i = 0; i < 5; i++) { const q = entre(d.de, d.ate), f = Math.min(...ultimas.map(u => Math.abs(u - q))); if (f > folga) { folga = f; prof = q; } }
      ultimas.shift(); ultimas.push(prof); novo(tipo, t, prof);
    }
    for (let t = 12; t < duracao - 8; t += 17) novo('dourado', t + entre(0, 7), entre(.84, .98));
    return lista;
  }

  Natal.registrar({
    id: 'pescaria', nome: 'Pescaria no gelo', resumo: 'Fisgue peixes no lago',
    regras: ['Arraste o dedo para descer o anzol.', 'Fisgou? Toque rápido ou gire a manivela.', 'Barra no vermelho? Solte até baixar!'],
    duracao: 90,
    montar(ctx) {
      const v = ctx.tela(), g = v.g, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
      v.c.setAttribute('role', 'img'); v.c.setAttribute('aria-label', 'Lago congelado com pescador e peixes');
      let M;
      const fundo = document.createElement('canvas'); // camada própria: o cenário não é repintado a cada quadro
      fundo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; v.c.before(fundo);
      const medir = () => { if (!v.l || !v.a) return; M = medidas(v.l, v.a); pintarFundo(fundo, M, Math.min(2, devicePixelRatio || 1)); };
      v.aoMudar = medir; medir();

      const roteiro = criarRoteiro(ctx.aleatorio, ctx.duracao);
      const bolhas = Array.from({ length: 14 }, (_, i) => ({ x: (i * .618) % 1, y: (i * .37) % 1, r: 1.5 + i % 4, v: .04 + i % 5 * .012 }));
      const flocos = Array.from({ length: 22 }, (_, i) => ({ x: (i * .618) % 1, y: (i * .29) % 1, r: 1.2 + i % 3 * .7, v: .1 + i % 4 * .03 }));
      const particulas = [], textos = [], voos = [], soltos = [], guardados = [];
      const dedos = new Map(); // pointerId -> { y, ang }: última altura e último ângulo em volta da manivela
      const anzol = { prof: .12, alvo: .12 };
      let estado = 'pesca';    // pesca | briga | lixo | espera
      let briga = null, espera = 0, animo = 'normal', animoAte = 0, mexeu = false, andou = 0, brigas = 0, manivela = 0, giroSom = 0;
      let relogio = 0, faixa = null, ultimoAviso = -99, avisoPendente = null, tremor = 0;
      const mudar = e => { estado = e; marcar(e); }, marcar = e => { if (v.c.dataset.estado !== e) v.c.dataset.estado = e; };
      marcar('pesca');

      const yDe = p => M.topoAnzol + p * (M.fundoAnzol - M.topoAnzol);
      const escala = () => limitar(v.l / 390, .9, 1.25);
      const tempo = () => ctx.duracao - ctx.restante();
      const reagir = (a, s) => { animo = a; animoAte = relogio + s; };
      const texto = (t, x, y, cor, tam = 26) => textos.push({ t, x, y, cor, tam, vida: 1.5 });
      function espirrar(x, y, n, cor, forca = 170, estrelas = false) {
        for (let i = 0; i < n && particulas.length < 110; i++) { const a = -Math.PI * Math.random(), f = forca * (.4 + Math.random() * .7); particulas.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, r: 2 + Math.random() * 4, cor, vida: .5 + Math.random() * .5, estrelas }); }
      }
      function posicao(p, T) {
        const f = (T - p.inicio) / p.dura, larg = v.l + 130;
        return { f, x: p.lado > 0 ? -65 + f * larg : v.l + 65 - f * larg, y: yDe(p.prof) + Math.sin(relogio * 1.7 + p.fase) * 5 };
      }

      /* ---------- acontecimentos ---------- */
      function fisgar(p) {
        const d = TIPOS[p.tipo], x = M.furo, y = yDe(anzol.prof); p.fora = true;
        espirrar(x, y, 12, '#d6f4fa', 120);
        if (d.lixo) {
          briga = { tipo: p.tipo }; mudar('lixo'); ctx.somar(d.pontos); ctx.som('erro'); ctx.vibrar([40, 40, 40]); reagir('triste', 1.4);
          texto(d.nome + ' −' + -d.pontos, v.l / 2, y - 34, '#ffd0c8', 24); return;
        }
        briga = { tipo: p.tipo, zona: zonaDe(p.prof), tensao: .12, noFim: 0, parado: 0, bravo: false, relogio: 1 + Math.random() * .6 };
        brigas++; mudar('briga'); marcar('puxe'); ctx.som('agua'); ctx.vibrar(d.raro ? [90, 40, 90] : 90);
        texto(d.raro ? d.nome + '!' : 'Fisgou!', v.l / 2, Math.min(y - 40, M.carretel.y - M.carretel.r - 132), d.raro ? COR.ouro : COR.neve, 28); for (const d of dedos.values()) d.ang = null;
      }
      function puxar(forca) { // forca 1 = um toque
        if (estado !== 'briga') return; const d = TIPOS[briga.tipo];
        briga.parado = 0; briga.tensao = Math.min(1, briga.tensao + forca * (briga.bravo ? .18 : .115)); // peixe bravo estica mais a linha
        anzol.prof -= forca * (briga.bravo ? .033 : .046) / d.peso;
        manivela += forca * 1.1; giroSom += forca; if (giroSom >= 1) { giroSom = 0; ctx.som('madeira'); }
        if (anzol.prof <= -.06) pegar();
      }
      function perder(msg, forte) {
        soltos.push({ tipo: briga.tipo, x: M.furo, y: yDe(anzol.prof), v: 190, vida: 2.5 });
        texto(msg, v.l / 2, Math.max(yDe(anzol.prof) - 40, M.agua + 40), '#ffd0c8', 25); ctx.som('erro'); ctx.vibrar(forte ? [120, 50, 120] : 60);
        if (forte && !calmo) tremor = .35; reagir('triste', 1.4); recomecar(.7);
      }
      function pegar() {
        const { tipo, zona } = briga, d = TIPOS[tipo], ganho = d.pontos * zona;
        ctx.somar(ganho); ctx.som(d.raro ? 'sino' : 'ponto'); ctx.som('agua'); ctx.vibrar(d.raro ? [60, 40, 60, 40, 140] : 50); reagir('festa', 1.3);
        voos.push({ tipo, f: 0 }); espirrar(M.furo, M.gelo, 18, '#d6f4fa', 230); if (d.raro) espirrar(M.furo, M.gelo - 20, 22, COR.ouro, 300, true);
        texto('+' + ganho, M.furo, M.agua + 36, COR.ouro, 42); if (zona > 1) texto(d.pontos + ' x' + zona, M.furo, M.agua + 70, COR.neve, 20);
        if (d.raro) avisarTodos(tipo); recomecar(.45);
      }
      function recomecar(s) { briga = null; espera = s; anzol.prof = 0; anzol.alvo = Math.min(anzol.alvo, .12); mudar('espera'); }

      /* ---------- aviso de peixe raro: no máximo um envio a cada 4 s ---------- */
      function avisarTodos(tipo) { avisoPendente = tipo; mostrarFaixa('Você pegou', TIPOS[tipo].raro + '!'); }
      function mostrarFaixa(l1, l2) { faixa = { l1, l2, ate: relogio + 3.2, desde: relogio }; }
      ctx.ouvir('raro', (tipo, quem) => {
        const d = Object.hasOwn(TIPOS, tipo) && TIPOS[tipo]; if (!d || !d.raro || !quem) return;
        mostrarFaixa(quem.nome + ' pegou', d.raro + '!'); if (estado !== 'briga') ctx.som('sino');
      });

      /* ---------- toque ---------- */
      const ponto = e => { const r = v.c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      const angulo = p => { const c = M.carretel, dx = p.x - c.x, dy = p.y - c.y, r = Math.hypot(dx, dy); return r > 14 && r < 150 ? Math.atan2(dy, dx) : null; };
      // Arrasto relativo: vale o quanto o dedo andou, não onde ele está. Assim basta um movimento curto no meio da tela,
      // longe das bordas em que o celular entende o gesto como "minimizar".
      const GANHO = 1.8;
      ctx.evento(ctx.palco, 'pointerdown', e => {
        if (!ctx.rolando() || !M) return; const p = ponto(e); dedos.set(e.pointerId, { y: p.y, ang: angulo(p) });
        if (estado === 'briga') puxar(1);
      });
      ctx.evento(ctx.palco, 'pointermove', e => {
        const dedo = dedos.get(e.pointerId); if (!dedo || !ctx.rolando() || !M) return;
        const p = ponto(e), dy = p.y - dedo.y, antes = dedo.ang, agora = angulo(p); dedo.y = p.y; dedo.ang = agora;
        if (estado === 'pesca') { anzol.alvo = limitar(anzol.alvo + dy * GANHO / (M.fundoAnzol - M.topoAnzol), 0, 1); andou += Math.abs(dy); if (andou > 12) mexeu = true; return; }
        if (estado !== 'briga' || antes == null || agora == null) return;
        let d = agora - antes; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
        if (Math.abs(d) < 1.6) puxar(Math.abs(d) / TAU * 3.2); // uma volta vale uns 3 toques
      });
      // soltar ou perder o dedo (gesto do sistema) deixa o anzol onde estava
      for (const fim of ['pointerup', 'pointercancel']) ctx.evento(window, fim, e => dedos.delete(e.pointerId));

      /* ---------- simulação ---------- */
      function simular(dt, T) {
        if (avisoPendente && relogio - ultimoAviso > 4) { ctx.enviar('raro', avisoPendente); ultimoAviso = relogio; avisoPendente = null; }
        if (estado === 'pesca') {
          const falta = anzol.alvo - anzol.prof; anzol.prof += limitar(falta * Math.min(1, dt * 14), -1.7 * dt, 1.7 * dt);
          const y = yDe(anzol.prof), k = escala();
          if (mexeu) for (const p of roteiro) { // nada morde antes do primeiro arrasto
            if (p.fora || T < p.inicio || T > p.inicio + p.dura) continue; const d = TIPOS[p.tipo], o = posicao(p, T);
            if (Math.abs(o.x - M.furo) < d.meia * k * .8 && Math.abs(o.y - y) < d.alt * k) { fisgar(p); break; }
          }
        } else if (estado === 'briga') {
          const b = briga, d = TIPOS[b.tipo]; b.relogio -= dt; if (zonaTensao(b.tensao) === ZONAS[0]) b.parado += dt; // soltar para baixar a tensão não conta como parado
          if (b.relogio <= 0) {
            b.bravo = !b.bravo; b.relogio = b.bravo ? .95 : (1.3 + Math.random() * .9) / d.peso;
            if (b.bravo) espirrar(M.furo, yDe(anzol.prof), 8, '#d6f4fa', 120);
          }
          b.tensao = Math.max(0, b.tensao - dt * (b.bravo ? .32 : .45));
          b.noFim = Math.max(0, b.noFim + (b.tensao >= FIM_DA_BARRA ? dt : -dt));
          const z = zonaTensao(b.tensao); if (z === ZONAS[2] && b.zonaAntes !== z) { ctx.vibrar(70); ctx.som('bipe'); } b.zonaAntes = z; marcar(z.estado);
          anzol.prof = Math.min(1, anzol.prof + dt * (b.bravo ? .04 : .02) * d.peso);
          if (b.noFim >= AGUENTA) perder('A linha arrebentou!', true); else if (b.parado > 3) perder('Escapou!', false);
        } else if (estado === 'lixo') {
          anzol.prof -= dt * 1.5; if (anzol.prof <= -.06) { voos.push({ tipo: briga.tipo, f: 0, fora: true }); espirrar(M.furo, M.gelo, 10, '#d6f4fa', 170); recomecar(.1); }
        } else if ((espera -= dt) <= 0) mudar('pesca');
      }

      /* ---------- desenho ---------- */
      function criatura(tipo, x, y, virado, giro, k) {
        const d = TIPOS[tipo]; g.save(); g.translate(x, y); g.rotate(giro); g.scale(k * (virado && !d.objeto ? -1 : 1), k); DESENHO[tipo](g, Math.sin(relogio * 11 + x * .02) * 3.5, relogio); g.restore();
      }
      function desenharLinha() {
        const ponta = pontaDaVara(M, estado === 'briga'), y = yDe(anzol.prof), tensa = briga && briga.tensao || 0, vermelha = zonaTensao(tensa) === ZONAS[2];
        if (estado === 'espera') return;
        const solta = estado === 'briga' ? Math.sin(relogio * 60) * tensa * 2.5 : Math.sin(relogio * 2) * 5;
        traco(g, vermelha ? ZONAS[2].cor : '#f4fbff', vermelha ? 2.6 : 1.8, () => { g.moveTo(ponta.x, ponta.y); g.quadraticCurveTo(M.furo + solta, (ponta.y + y) / 2, M.furo, y - 12); });
        if (estado === 'pesca') {
          bola(g, '#ffffff2e', M.furo, y, 21); traco(g, '#eaf6fa', 3.6, () => { g.moveTo(M.furo, y - 12); g.lineTo(M.furo, y + 4); g.arc(M.furo - 6, y + 4, 6, 0, Math.PI * .95); });
          bola(g, COR.vermelho, M.furo, y - 13, 5); bola(g, '#ff9a96', M.furo - 1.5, y - 14.5, 1.6);
        } else {
          const d = TIPOS[briga.tipo], k = escala() * 1.1, balanco = Math.sin(relogio * (briga.bravo ? 32 : 11)) * (briga.bravo ? .38 : .14);
          if (d.objeto) criatura(briga.tipo, M.furo, y + 12 * k, false, balanco, k);
          else criatura(briga.tipo, M.furo + Math.sin(balanco) * 24, y + 22 * k, false, -Math.PI / 2 + balanco, k);
        }
      }
      function desenharBriga() {
        const b = briga, c = M.carretel, z = zonaTensao(b.tensao), barra = 184, x = limitar(c.x - barra / 2, 14, v.l - barra - 14), y = c.y - c.r - 44, meio = x + barra / 2;
        const ensina = brigas <= 2, topo = y - (ensina ? 62 : 46), treme = z === ZONAS[2] && !calmo ? Math.sin(relogio * 60) * 2 : 0;
        forma(g, '#061a33e6', () => caixa(g, x - 8, topo, barra + 16, y + 34 - topo, 16));
        escrever(g, z.nome, meio + treme, topo + 21, 27, z.cor); if (ensina) escrever(g, z.dica, meio, y - 17, 14, COR.neve);
        // as três zonas, com a atual acesa; o marcador usa o mesmo valor que decide a zona
        for (const q of ZONAS) {
          const qx = x + barra * q.de, ql = barra * (q.ate - q.de);
          g.globalAlpha = q === z ? 1 : .42; g.fillStyle = q.cor; g.fillRect(qx, y, ql, 24); g.globalAlpha = 1;
          escrever(g, q.nome, qx + ql / 2, y + 12.5, 13, q === z ? COR.tinta : '#fff');
        }
        g.fillStyle = COR.neve; g.fillRect(x + barra * b.tensao - 2, y - 5, 4, 34);
        if (b.noFim > 0) forma(g, COR.neve, () => g.rect(x, y + 27, barra * Math.min(1, b.noFim / AGUENTA), 3)); // quanto a linha já sofreu
        // manivela
        const pulsa = z !== ZONAS[0] || calmo ? 0 : Math.abs(Math.sin(relogio * 8)) * 3, parar = z === ZONAS[2];
        bola(g, '#061a33d9', c.x, c.y, c.r + 6); bola(g, parar ? '#8a3b3f' : '#a8683a', c.x, c.y, c.r - 2); bola(g, parar ? '#a9565a' : '#cf9152', c.x - 2, c.y - 3, c.r - 9);
        g.save(); g.translate(c.x, c.y); g.rotate(manivela);
        for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); bola(g, '#5a2c17', 0, -31, 7); }
        traco(g, '#e8eef0', 13, () => { g.moveTo(0, 0); g.lineTo(0, -40); }); bola(g, '#8a95a0', 0, 0, 11); bola(g, '#dfe6e6', -1, -2, 6);
        bola(g, COR.escuro, 0, -41, 15 + pulsa); bola(g, COR.vermelho, 0, -42, 12.5 + pulsa); g.restore();
      }
      function desenharDica() { // polegar no meio da tela: um movimento curto já basta
        const x = v.l * .64, meio = M.a * .56, y = meio + Math.sin(relogio * 2.4) * 42;
        traco(g, '#fff8efcc', 4, () => { const a = meio - 78, b = meio + 78, s = x - 36; g.moveTo(s - 8, a + 10); g.lineTo(s, a); g.lineTo(s + 8, a + 10); g.moveTo(s, a); g.lineTo(s, b); g.moveTo(s - 8, b - 10); g.lineTo(s, b); g.lineTo(s + 8, b - 10); });
        bola(g, '#ffffff40', x, y, 27);
        g.save(); g.translate(x, y); g.rotate(-.5); // polegar vindo da direita
        forma(g, COR.verde, () => caixa(g, -17, 62, 40, 20, 6)); forma(g, COR.neve, () => caixa(g, -19, 54, 44, 13, 6));
        forma(g, '#f0b48d', () => caixa(g, -12, -14, 25, 72, 12)); forma(g, '#ffd9bd', () => caixa(g, -7, -10, 15, 18, 7)); g.restore();
        const yt = meio + 112; forma(g, '#061a33e6', () => caixa(g, v.l / 2 - 142, yt - 21, 284, 42, 15)); escrever(g, 'Arraste para mover o anzol', v.l / 2, yt + 1, 20, COR.neve);
      }
      function desenharFaixa() {
        if (!faixa || relogio > faixa.ate) return; const entra = Math.min(1, (relogio - faixa.desde) * 6, (faixa.ate - relogio) * 5);
        g.font = '17px ' + FONTE; const w = Math.min(v.l * .66, Math.max(g.measureText(faixa.l1).width, g.measureText(faixa.l2).width) + 50), x = 8 - (1 - entra) * (w + 20);
        forma(g, COR.escuro, () => caixa(g, x, 8, w, 50, 14)); estrela(g, x + 21, 33, 12, COR.ouro);
        escrever(g, faixa.l1, x + 38, 23, 17, COR.neve, 'left'); escrever(g, faixa.l2, x + 38, 43, 17, COR.ouro, 'left');
      }

      ctx.quadro((dt, t) => {
        if (!M) return; relogio = t; const T = tempo(), k = escala();
        if (ctx.rolando()) simular(dt, T);
        if (relogio > animoAte) animo = 'normal';
        if (tremor > 0) { tremor -= dt; fundo.style.transform = v.c.style.transform = tremor > 0 ? `translate(${Math.sin(t * 90) * tremor * 14}px,${Math.cos(t * 75) * tremor * 10}px) scale(1.03)` : ''; }
        g.clearRect(0, 0, v.l, v.a);

        // neve no céu
        g.fillStyle = '#fff'; g.beginPath();
        for (const f of flocos) { const y = ((f.y + t * f.v) % 1) * (M.gelo - 6), x = ((f.x + Math.sin(t * .6 + f.y * 9) * .02 + 1) % 1) * v.l; g.moveTo(x + f.r, y); g.arc(x, y, f.r, 0, TAU); } g.fill();
        // algas e bolhas
        for (let i = 0; i < 7; i++) { const x = v.l * (.05 + i * .155), h = 26 + i * 17 % 30, b = Math.sin(t * 1.3 + i) * 9; traco(g, i % 2 ? '#12694a' : '#1d8a68', 6, () => { g.moveTo(x, M.chao + 14); g.quadraticCurveTo(x - b, M.chao + 8 - h * .5, x + b, M.chao + 12 - h); }); }
        g.strokeStyle = '#d6f4fa77'; g.lineWidth = 1.5; g.beginPath();
        for (const b of bolhas) { const f = (b.y + t * b.v) % 1, y = M.chao - f * (M.chao - M.agua - 14), x = b.x * v.l + Math.sin(t * 2 + b.x * 20) * 6; g.moveTo(x + b.r, y); g.arc(x, y, b.r, 0, TAU); } g.stroke();

        desenharBalde(g, M, guardados); desenharPescador(g, M, t, estado === 'briga' ? 'briga' : animo, briga && briga.tensao || 0);
        for (const p of roteiro) {
          if (p.fora || T < p.inicio || T > p.inicio + p.dura) continue; const o = posicao(p, T);
          criatura(p.tipo, o.x, o.y, p.lado < 0, TIPOS[p.tipo].objeto ? Math.sin(t + p.fase) * .25 : Math.sin(t * 1.7 + p.fase) * .06, k);
        }
        for (let i = soltos.length; i--;) { const s = soltos[i]; s.x += s.v * dt; s.y += 45 * dt; if ((s.vida -= dt) <= 0) soltos.splice(i, 1); else criatura(s.tipo, s.x, s.y, false, .25, k); }
        desenharLinha();
        for (let i = voos.length; i--;) { // do buraco para o balde; lixo voa para longe
          const o = voos[i]; o.f += dt / .75; const f = Math.min(1, o.f), destino = o.fora ? -60 : M.balde;
          if (o.f >= 1) { voos.splice(i, 1); if (!o.fora) { guardados.push(o.tipo); if (guardados.length > 3) guardados.shift(); } continue; }
          criatura(o.tipo, M.furo + (destino - M.furo) * f, M.gelo - 20 * f - Math.sin(f * Math.PI) * 88, true, -f * 7, k);
        }
        for (let i = particulas.length; i--;) { const p = particulas[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; if ((p.vida -= dt) <= 0) particulas.splice(i, 1); else if (p.estrelas) estrela(g, p.x, p.y, p.r * 1.8, p.cor); else bola(g, p.cor, p.x, p.y, p.r * Math.min(1, p.vida * 3)); }
        if (estado === 'briga') desenharBriga();
        if (!mexeu && estado === 'pesca' && ctx.rolando()) desenharDica();
        for (let i = textos.length; i--;) {
          const o = textos[i]; if ((o.vida -= dt) <= 0) { textos.splice(i, 1); continue; }
          const sobe = (1.5 - o.vida) * 22, tam = o.tam * Math.min(1, .5 + (1.5 - o.vida) * 5); g.globalAlpha = Math.min(1, o.vida * 3); g.font = tam + 'px ' + FONTE; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#061a33'; const x = limitar(o.x, g.measureText(o.t).width / 2 + 10, v.l - g.measureText(o.t).width / 2 - 10); g.strokeText(o.t, x, o.y - sobe); g.fillStyle = o.cor; g.fillText(o.t, x, o.y - sobe); g.globalAlpha = 1;
        }
        desenharFaixa();
      });
    }
  });
}
