/* Embrulha rápido: cortar, dobrar, colar e dar o laço. Tudo é desenhado em canvas.
   Medidas da mesa em unidades virtuais (390 de largura); K converte para px de tela. */
{
  const COR = { vermelho: '#b3192a', escuro: '#7d0f1d', neve: '#fff8ef', tinta: '#33110f', verde: '#12694a', mata: '#0a3f2e', ouro: '#ffc94d', avesso: '#fff1da', papelao: '#c08a54' };
  const LETRA = '"Lilita One", Nunito, sans-serif';
  const CX = 195, CY = 205;             // centro do presente na mesa
  const FOLHA = { x: 40, l: 310, topo: 58, base: 352, linha: 126 };
  const COLUNAS = 40;                   // amostras do corte
  const PACOTE = { l: 320, a: 280 };    // tamanho do sprite do pacote
  const ETAPAS = ['corte', 'dobra', 'fita', 'laco'];
  const ROTULO = { corte: 'Cortar', dobra: 'Dobrar', fita: 'Colar', laco: 'Laço' };
  const INSTRUCAO = { corte: 'Corte na linha pontilhada', dobra: 'Dobre as abas para dentro', fita: 'Puxe a fita até o outro lado', laco: 'Puxe as pontas ou gire 2 vezes' };

  const limitar = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mistura = (a, b, t) => a + (b - a) * t;
  const suave = t => 1 - (1 - limitar(t)) ** 3;
  const mola = t => t >= 1 ? 1 : 1 - Math.cos(t * 9) * Math.exp(-5 * t);
  const sorteio = (a, b) => a + Math.random() * (b - a); // só para enfeite, nunca para a sequência

  /* ---------- ajudas de desenho ---------- */
  function poligono(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
  function caixaRedonda(g, x, y, l, a, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + l, y, x + l, y + a, r); g.arcTo(x + l, y + a, x, y + a, r);
    g.arcTo(x, y + a, x, y, r); g.arcTo(x, y, x + l, y, r); g.closePath();
  }
  function disco(g, x, y, r, cor) { g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function elipse(g, x, y, rx, ry, cor) { g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
  function risco(g, pts, w, cor) { g.strokeStyle = cor; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  function estrela(g, x, y, r, cor, giro = 0) {
    g.fillStyle = cor; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = giro + i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath(); g.fill();
  }
  function texto(g, t, x, y, tam, cor, alinhar = 'center', borda) {
    g.font = tam + 'px ' + LETRA; g.textAlign = alinhar; g.textBaseline = 'middle';
    if (borda) { g.strokeStyle = borda; g.lineWidth = tam * .28; g.lineJoin = 'round'; g.strokeText(t, x, y); }
    g.fillStyle = cor; g.fillText(t, x, y);
  }
  function folhaNova(l, a, escala) {
    const c = document.createElement('canvas'); c.width = Math.ceil(l * escala); c.height = Math.ceil(a * escala);
    const g = c.getContext('2d'); g.scale(escala, escala); return { c, g };
  }

  /* ---------- papéis: cada um é um azulejo de 48 que se repete ---------- */
  const PAPEIS = [
    { nome: 'bala', fundo: '#fff4e6', fita: '#12694a', pintar(g) { g.strokeStyle = '#cf2438'; g.lineWidth = 12; for (let i = -48; i < 97; i += 24) { g.beginPath(); g.moveTo(i - 6, 54); g.lineTo(i + 54, -6); g.stroke(); } } },
    { nome: 'poas', fundo: '#12694a', fita: '#cf2438', pintar(g) { [[12, 12], [36, 36]].forEach(([x, y]) => disco(g, x, y, 7, '#ffc94d')); [[36, 12], [12, 36]].forEach(([x, y]) => disco(g, x, y, 3, '#fff8ef')); } },
    { nome: 'xadrez', fundo: '#c22034', fita: '#ffc94d', pintar(g) { g.fillStyle = '#0a3f2e99'; g.fillRect(0, 12, 48, 16); g.fillRect(12, 0, 16, 48); g.fillStyle = '#ffe2a0'; g.fillRect(0, 38, 48, 2.5); g.fillRect(38, 0, 2.5, 48); } },
    { nome: 'pinheiros', fundo: '#fff1da', fita: '#cf2438', pintar(g) { [[12, 6], [36, 28]].forEach(([x, y]) => { g.fillStyle = '#6b2b1d'; g.fillRect(x - 1.5, y + 14, 3, 5); g.fillStyle = '#12694a'; poligono(g, [[x, y - 3], [x + 9, y + 14], [x - 9, y + 14]]); g.fill(); }); [[36, 9], [12, 37]].forEach(([x, y]) => estrela(g, x, y, 5, '#e0a11f')); } },
    { nome: 'estrelas', fundo: '#ffc94d', fita: '#12694a', pintar(g) { estrela(g, 13, 13, 9, '#b3192a'); estrela(g, 37, 37, 9, '#fff8ef'); disco(g, 37, 12, 2.5, '#b3192a'); disco(g, 12, 37, 2.5, '#b3192a'); } },
    { nome: 'flocos', fundo: '#a3142a', fita: '#fff8ef', pintar(g) { [[13, 13, 9], [37, 37, 7]].forEach(([x, y, r]) => { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; risco(g, [[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 2.2, '#fff8ef'); } }); disco(g, 37, 12, 2.4, '#ffc94d'); disco(g, 12, 37, 2.4, '#ffc94d'); } }
  ];
  function estampaDe(papel) {
    if (papel.azulejo) return papel.azulejo;
    const { c, g } = folhaNova(48, 48, 2); g.fillStyle = papel.fundo; g.fillRect(0, 0, 48, 48); papel.pintar(g);
    papel.azulejo = g.createPattern(c, 'repeat');
    if (papel.azulejo.setTransform) papel.azulejo.setTransform(new DOMMatrix([.5, 0, 0, .5, 0, 0]));
    return papel.azulejo;
  }

  /* ---------- formas ----------
     item(g,cor): o objeto antes de embrulhar
     partes: silhueta do pacote (linhas grossas ou polígonos) que recebe a estampa
     nucleo: metade da largura e da altura da base da dobra; abas: [lado, profundidade] */
  const circulo = (x, y, r) => Array.from({ length: 28 }, (_, i) => [x + Math.cos(i * Math.PI / 14) * r, y + Math.sin(i * Math.PI / 14) * r]);
  const raios = (g, x, y, r) => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + .2; risco(g, [[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 1.4, '#8d9aa3'); } };
  const roda = (g, x, y) => { raios(g, x, y, 33); g.strokeStyle = COR.tinta; g.lineWidth = 7; g.beginPath(); g.arc(x, y, 34, 0, 7); g.stroke(); disco(g, x, y, 5, '#8d9aa3'); };
  const girar = (pts, a) => pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);

  const FORMAS = {
    caixa: {
      nomes: ['Meias, de novo', 'Caixa surpresa', 'Jogo de copos', 'Pijama novo'], vale: 1, ideal: 10, nucleo: [84, 62],
      abas: [['e', 80], ['d', 80], ['c', 62], ['b', 62]], no: [-8, 2], fitas: [[-8, 6, 1]], linhas: ['reta', 'diagonal', 'onda'],
      partes: [{ pts: [[-86, -34], [-60, -62], [94, -62], [94, 40], [70, 68], [-86, 68]] }],
      item(g) {
        g.fillStyle = '#e2b27a'; poligono(g, [[-80, -30], [-56, -54], [86, -54], [64, -30]]); g.fill();
        g.fillStyle = '#c08a54'; g.fillRect(-80, -30, 144, 88);
        g.fillStyle = '#93622f'; poligono(g, [[64, -30], [86, -54], [86, 36], [64, 58]]); g.fill();
        g.fillStyle = '#f2d3a3'; poligono(g, [[-20, -30], [2, -54], [20, -54], [0, -30]]); g.fill(); g.fillRect(-20, -30, 20, 26);
        risco(g, [[-58, 38], [-58, 20], [-64, 26], [-58, 20], [-52, 26]], 3, '#7a4c22'); risco(g, [[-36, 38], [-36, 20], [-42, 26], [-36, 20], [-30, 26]], 3, '#7a4c22');
      },
      faces(g) {
        g.fillStyle = '#ffffff3d'; poligono(g, [[-90, -34], [-60, -66], [98, -66], [70, -34]]); g.fill();
        g.fillStyle = '#2a060a4d'; poligono(g, [[70, -34], [98, -66], [98, 44], [70, 72]]); g.fill();
        risco(g, [[-86, -34], [70, -34], [70, 68]], 1.6, '#ffffff66');
      },
      faixas: [[[-8, 72], [-8, -34], [18, -66]], [[-90, 14], [70, 14], [98, -14]]]
    },
    cilindro: {
      nomes: ['Lata de biscoito', 'Panetone', 'Rolo de pôster'], vale: 1, ideal: 8, nucleo: [96, 48],
      abas: [['c', 88], ['b', 88]], no: [0, 0], fitas: [[0, 4, 1]], linhas: ['reta', 'onda', 'diagonal'],
      partes: [{ pts: [[-62, -44], [62, -44], [76, -18], [112, -46], [104, -16], [122, 2], [104, 18], [112, 46], [76, 18], [62, 44], [-62, 44], [-76, 18], [-112, 46], [-104, 18], [-122, 2], [-104, -16], [-112, -46], [-76, -18]] }],
      sombra: [{ pts: [[-84, -30], [-66, -42], [80, -40], [88, 0], [80, 40], [-66, 42], [-84, 30]] }],
      item(g) {
        g.fillStyle = '#1b7d59'; g.fillRect(-70, -40, 140, 80); elipse(g, 70, 0, 16, 40, '#1b7d59');
        g.fillStyle = '#ffffff2e'; g.fillRect(-70, -34, 146, 16); g.fillStyle = '#0a3f2e66'; g.fillRect(-70, 20, 148, 20);
        g.fillStyle = COR.neve; g.fillRect(-34, -40, 62, 80); estrela(g, -3, 1, 23, COR.vermelho);
        elipse(g, -70, 0, 16, 40, '#ffc94d'); elipse(g, -70, 0, 11, 32, '#e3a92f'); g.fillStyle = COR.ouro; g.fillRect(56, -40, 8, 80);
      },
      faces(g) {
        g.fillStyle = '#ffffff42'; g.fillRect(-70, -34, 140, 15); g.fillStyle = '#2a060a38'; g.fillRect(-76, 18, 152, 28);
        [-1, 1].forEach(s => { [[-26, 100], [0, 112], [26, 100]].forEach(([y, x]) => risco(g, [[74 * s, y * .3], [x * s, y]], 2, '#2a060a55')); risco(g, [[72 * s, -20], [70 * s, 0], [72 * s, 20]], 5, '#2a060a55'); });
      },
      faixas: [[[0, -48], [0, 48]], [[-74, 4], [74, 4]]]
    },
    bicicleta: {
      nomes: ['Bicicleta'], vale: 1.5, ideal: 13, dificil: true, nucleo: [84, 60],
      abas: [['e', 82], ['d', 82], ['c', 64], ['b', 64]], no: [2, 4], fitas: [[4, -14, 1], [-52, 34, -1]], linhas: ['zigue', 'ondona'],
      partes: [{ pts: circulo(-60, 30, 43) }, { pts: circulo(60, 30, 43) }, { w: 26, pts: [[-60, 30], [-26, -20], [38, -22], [8, 30], [-60, 30]] }, { w: 22, pts: [[8, 30], [-34, -46]] }, { w: 22, pts: [[60, 30], [34, -52], [12, -62]] }, { w: 24, pts: [[-54, -48], [-18, -48]] }],
      item(g) {
        roda(g, -60, 30); roda(g, 60, 30);
        risco(g, [[8, 30], [-34, -44]], 7, '#8d1220'); risco(g, [[-60, 30], [-26, -20], [38, -22], [8, 30], [-60, 30]], 8, '#d62a3e'); risco(g, [[60, 30], [34, -50]], 8, '#d62a3e');
        risco(g, [[-24, -22], [36, -24]], 2.4, '#ff8f9b'); risco(g, [[34, -50], [14, -60], [8, -54]], 6, COR.tinta); risco(g, [[-50, -47], [-22, -46]], 11, COR.tinta);
        disco(g, 8, 30, 10, '#8d9aa3'); risco(g, [[8, 30], [16, 46], [24, 46]], 4, COR.tinta);
      },
      faces(g) { [-60, 60].forEach(x => { g.strokeStyle = '#2a060a40'; g.lineWidth = 3; g.beginPath(); g.arc(x, 30, 32, 0, 7); g.stroke(); disco(g, x, 30, 6, '#2a060a40'); g.strokeStyle = '#ffffff66'; g.lineWidth = 5; g.beginPath(); g.arc(x, 30, 37, 3.3, 4.6); g.stroke(); }); risco(g, [[-28, -27], [38, -29]], 4, '#ffffff66'); },
      faixas: [[[2, -40], [2, 60]], [[-110, 8], [110, 8]]]
    },
    violao: {
      nomes: ['Violão'], vale: 1.5, ideal: 13, dificil: true, nucleo: [88, 54],
      abas: [['e', 84], ['d', 84], ['c', 62], ['b', 62]], no: [2, 0], fitas: [[-46, 30, 1], [56, -10, -1]], linhas: ['ondona', 'zigue'],
      partes: [{ pts: girar(circulo(-58, 4, 54), -.2) }, { pts: girar(circulo(-4, 4, 40), -.2) }, { w: 30, pts: girar([[20, 4], [98, 4]], -.2) }, { w: 40, pts: girar([[104, 4], [116, 4]], -.2) }],
      item(g) {
        g.save(); g.rotate(-.2);
        g.fillStyle = '#5a2414'; poligono(g, [[20, -4], [100, -4], [100, 12], [20, 12]]); g.fill(); caixaRedonda(g, 96, -10, 30, 28, 5); g.fill();
        disco(g, -58, 6, 50, '#8a3f1c'); disco(g, -4, 6, 36, '#8a3f1c'); disco(g, -58, 3, 47, '#e09a48'); disco(g, -4, 3, 33, '#e09a48'); g.fillStyle = '#e09a48'; g.fillRect(-34, -29, 28, 64);
        g.strokeStyle = '#ffd08a'; g.lineWidth = 4; g.beginPath(); g.arc(-58, 3, 41, 3.3, 4.6); g.stroke();
        disco(g, -14, 4, 15, '#5a2414'); disco(g, -14, 4, 11, '#2d0f08'); g.fillStyle = '#5a2414'; caixaRedonda(g, -78, -9, 9, 26, 3); g.fill();
        [-3, 1, 5, 9].forEach(y => risco(g, [[-74, y], [102, y]], 1.1, '#fff1da')); [102, 112, 121].forEach(x => { disco(g, x, -14, 4, COR.ouro); disco(g, x, 22, 4, COR.ouro); });
        g.restore();
      },
      faces(g) { g.save(); g.rotate(-.2); g.strokeStyle = '#ffffff66'; g.lineWidth = 6; g.beginPath(); g.arc(-58, 4, 45, 3.2, 4.7); g.stroke(); risco(g, [[34, -6], [96, -6]], 4, '#ffffff66'); g.strokeStyle = '#2a060a38'; g.lineWidth = 4; g.beginPath(); g.arc(-4, 4, 17, 0, 7); g.stroke(); g.restore(); },
      faixas: [[[2, -60], [2, 60]], [[-120, 18], [130, -18]]]
    },
    cacto: {
      nomes: ['Cacto (cuidado!)'], vale: 1.5, ideal: 13, dificil: true, nucleo: [78, 66],
      abas: [['e', 76], ['d', 76], ['c', 68], ['b', 68]], no: [0, 14], fitas: [[0, -30, 1], [0, 54, -1]], linhas: ['zigue', 'ondona'],
      partes: [{ w: 58, pts: [[0, 30], [0, -52]] }, { w: 34, pts: [[-10, 14], [-58, 12], [-58, -22]] }, { w: 34, pts: [[10, -2], [58, -4], [58, -42]] }, { pts: [[-42, 30], [42, 30], [34, 84], [-34, 84]] }],
      item(g) {
        risco(g, [[0, 12], [-54, 12], [-54, -22]], 25, '#0f5a3f'); risco(g, [[0, -4], [54, -4], [54, -40]], 25, '#0f5a3f'); risco(g, [[0, 36], [0, -50]], 48, '#17805a');
        risco(g, [[-13, 34], [-13, -52]], 4, '#3aa57c'); risco(g, [[3, 34], [3, -58]], 3, '#0f5a3f'); risco(g, [[-58, 4], [-58, -22]], 4, '#3aa57c'); risco(g, [[50, -12], [50, -40]], 4, '#3aa57c');
        espinhos(g); for (let i = 0; i < 5; i++) disco(g, 8 + Math.cos(i * 1.26) * 8, -72 + Math.sin(i * 1.26) * 8, 6.5, '#e84a6a'); disco(g, 8, -72, 5, COR.ouro);
        disco(g, -8, -26, 4, COR.tinta); disco(g, 12, -26, 4, COR.tinta); g.strokeStyle = COR.tinta; g.lineWidth = 3; g.beginPath(); g.arc(2, -19, 7, .3, 2.8); g.stroke();
        g.fillStyle = '#c8562c'; poligono(g, [[-32, 42], [32, 42], [25, 78], [-25, 78]]); g.fill(); g.fillStyle = '#e5733f'; caixaRedonda(g, -37, 32, 74, 14, 4); g.fill();
      },
      faces(g) { risco(g, [[-17, 24], [-17, -56]], 7, '#ffffff5c'); risco(g, [[-65, 4], [-65, -22]], 5, '#ffffff5c'); risco(g, [[51, -14], [51, -44]], 5, '#ffffff5c'); g.fillStyle = '#2a060a33'; poligono(g, [[14, -90], [34, -90], [34, 90], [14, 90]]); g.fill(); risco(g, [[-42, 34], [42, 34]], 3, '#2a060a55'); },
      depois: espinhos, faixas: [[[0, -90], [0, 90]], [[-80, 14], [80, 14]]]
    }
  };
  function espinhos(g) { [[-26, -46, -1], [-30, -8, -1], [30, -60, 1], [31, 14, 1], [-74, -4, -1], [-74, -26, -1], [73, -20, 1], [73, -44, 1], [-50, 28, 0], [40, 14, 0]].forEach(([x, y, s]) => risco(g, [[x - s * 7, y + (s ? 2 : -5)], [x + s * 7, y + (s ? -4 : 8)]], 2.4, '#fffbe8')); }

  /* linhas de corte: u de 0 a 1 devolve o desvio vertical */
  const LINHAS = {
    reta: () => 0, diagonal: u => (u - .5) * 44, onda: u => Math.sin(u * Math.PI * 2) * 15,
    ondona: u => Math.sin(u * Math.PI * 3) * 23, zigue: u => (Math.abs((u * 3) % 2 - 1) - .5) * 46
  };
  const linhaDe = (p, x) => FOLHA.linha + LINHAS[p.linha](limitar((x - FOLHA.x) / FOLHA.l));
  const elogio = n => n > .86 ? 'Perfeito!' : n > .62 ? 'Caprichado!' : n > .35 ? 'Passou…' : 'Que torto!';

  /* ---------- a sequência é sorteada uma vez, igual em todos os celulares ---------- */
  function sortearPresentes(aleatorio, quantos) {
    const de = l => l[Math.floor(aleatorio() * l.length)], lista = []; let dificeis = [], papelAntes = -1;
    for (let i = 0; i < quantos; i++) {
      let tipo;
      if (i % 3 === 2) { if (!dificeis.length) dificeis = ['bicicleta', 'violao', 'cacto']; tipo = dificeis.splice(Math.floor(aleatorio() * dificeis.length), 1)[0]; }
      else tipo = i === 0 ? 'caixa' : i === 1 ? 'cilindro' : de(['caixa', 'cilindro']);
      let papel = Math.floor(aleatorio() * PAPEIS.length); if (papel === papelAntes) papel = (papel + 1) % PAPEIS.length; papelAntes = papel;
      const forma = FORMAS[tipo];
      lista.push({ tipo, forma, nome: de(forma.nomes), papel: PAPEIS[papel], linha: i === 0 ? 'reta' : de(forma.linhas), rugas: Array.from({ length: 5 }, () => [aleatorio(), aleatorio(), aleatorio()]) });
    }
    return lista;
  }
  function prepararPresente(base) {
    return { ...base, etapa: 'corte', t: 0, tempo: 0, notas: [], giro: 0, tortoCorte: 0,
      corte: { sentido: 0, feito: 0, desvios: [] }, abas: base.forma.abas.map(([lado, prof]) => ({ lado, prof, c: 1, torto: 0, ok: false, preso: false, bate: 0 })), ordem: [],
      coladas: [], puxada: null, lacos: [novoLaco(), novoLaco()], sprite: null };
  }
  const novoLaco = () => ({ p: 0, tam: 1, ang: 0, ok: false, ponta: null, bate: 0 });

  /* ---------- pacote pronto: vira um sprite para não redesenhar estampa a cada quadro ---------- */
  function preencherPartes(g, partes, estilo, folga = 0) {
    g.fillStyle = g.strokeStyle = estilo; g.lineJoin = g.lineCap = 'round';
    partes.forEach(({ pts, w }) => {
      if (w) { g.lineWidth = w + folga * 2; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
      else { poligono(g, pts); g.fill(); if (folga) { g.lineWidth = folga * 2; g.stroke(); } }
    });
  }
  function pintarFaixas(g, p, largura) {
    p.forma.faixas.forEach(pts => { g.lineCap = 'butt'; g.lineJoin = 'miter'; const passa = (w, cor) => { g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }; passa(largura + 3, '#2a060a40'); passa(largura, p.papel.fita); passa(largura * .22, '#ffffff4d'); });
  }
  function montarSprite(p, comLaco) {
    const { c, g } = folhaNova(PACOTE.l, PACOTE.a, 2), f = p.forma; g.translate(PACOTE.l / 2, PACOTE.a / 2);
    preencherPartes(g, f.partes, estampaDe(p.papel));
    g.globalCompositeOperation = 'source-atop'; f.faces(g);
    p.rugas.forEach(([a, b, d]) => { const x = (a - .5) * 170, y = (b - .5) * 100, q = 10 + d * 14; risco(g, [[x, y], [x + q, y + q * .5], [x + q * 1.7, y + q * .3]], 1.8, '#2a060a38'); risco(g, [[x, y - 2], [x + q, y + q * .5 - 2]], 1.4, '#ffffff59'); });
    if (p.tortoCorte > .3) { // faltou papel: aparece o que está dentro
      const q = p.tortoCorte, [, embaixo] = f.nucleo, x = f.dificil ? 30 : 24; g.fillStyle = f.dificil ? '#fff1da' : COR.papelao;
      poligono(g, [[x, embaixo + 40], [x + 6, embaixo + 6 - q * 34], [x + 18, embaixo + 2 - q * 14], [x + 30, embaixo - q * 44], [x + 44, embaixo - q * 18], [x + 60, embaixo + 4 - q * 46], [x + 90, embaixo - q * 6], [x + 90, embaixo + 40]]); g.fill();
      g.strokeStyle = '#2a060a66'; g.lineWidth = 2; g.stroke();
    }
    if (p.etapa === 'laco' || comLaco) pintarFaixas(g, p, f.dificil ? 15 : 17);
    g.globalCompositeOperation = 'destination-over';
    p.abas.forEach((a, i) => { // aba torta escapa pela borda, mostrando o avesso
      if (Math.abs(a.torto) < 16) return; const s = i % 2 ? 1 : -1, q = Math.abs(a.torto) / 45; g.save(); g.translate(s * f.nucleo[0] * .72, (i < 2 ? -1 : 1) * f.nucleo[1] * .72); g.rotate(s * (i < 2 ? -.6 : .5));
      g.fillStyle = COR.avesso; poligono(g, [[-16, -20], [s * 38 * q + s * 20, -8], [s * 20, 20], [-16, 20]]); g.fill(); g.strokeStyle = '#2a060a55'; g.lineWidth = 2; g.stroke(); g.restore();
    });
    preencherPartes(g, f.partes, '#3d0a10', 2.5);
    g.globalCompositeOperation = 'source-over'; if (f.depois) f.depois(g);
    p.coladas.forEach(t => pintarFita(g, t.x0, t.y0, t.x1, t.y1));
    if (comLaco) pintarLaco(g, f.no[0], f.no[1], p.lacos, p.papel.fita);
    p.sprite = c;
  }
  function pintarFita(g, x0, y0, x1, y1, esticada) {
    const d = Math.hypot(x1 - x0, y1 - y0) || 1, a = Math.atan2(y1 - y0, x1 - x0); g.save(); g.translate(x0, y0); g.rotate(a);
    g.fillStyle = '#fffdf2d9'; g.beginPath(); g.moveTo(0, -11); g.lineTo(d, -11); for (let i = 0; i < 4; i++) { g.lineTo(d + 4, -11 + i * 5.5 + 2.7); g.lineTo(d, -11 + (i + 1) * 5.5); } g.lineTo(0, 11); if (!esticada) for (let i = 3; i >= 0; i--) { g.lineTo(-4, -11 + i * 5.5 + 2.7); g.lineTo(0, -11 + i * 5.5); } g.closePath(); g.fill();
    g.strokeStyle = '#8a6a4566'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#ffffff'; g.fillRect(4, -7, Math.max(0, d - 8), 3); g.restore();
  }
  function pintarLaco(g, x, y, lacos, cor) {
    g.save(); g.translate(x, y);
    lacos.forEach((k, i) => { if (!k.ok) return; const s = i ? 1 : -1; g.save(); g.rotate(k.ang); g.scale(s, 1); // pontas caídas
      g.fillStyle = cor; poligono(g, [[-2, 0], [10, -4], [44, 44], [32, 45], [26, 56]]); g.fill(); g.fillStyle = '#2a060a38'; g.fill(); g.restore(); });
    lacos.forEach((k, i) => {
      const q = (k.ok ? 1 : k.p * .85) * k.tam * (1 + k.bate * .25); if (q < .05) return; const s = i ? 1 : -1;
      g.save(); g.rotate(k.ang); g.scale(s * q, q); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(14, -44, 74, -48, 68, -10); g.bezierCurveTo(64, 18, 24, 14, 0, 0); g.fillStyle = cor; g.fill(); g.strokeStyle = '#2a060a55'; g.lineWidth = 2 / Math.max(q, .4); g.stroke();
      g.beginPath(); g.moveTo(14, -4); g.bezierCurveTo(26, -30, 58, -32, 56, -12); g.bezierCurveTo(52, 4, 30, 4, 14, -4); g.fillStyle = '#2a060a59'; g.fill();
      g.strokeStyle = '#ffffff80'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, -26); g.quadraticCurveTo(34, -39, 52, -34); g.stroke(); g.restore();
    });
    g.fillStyle = cor; caixaRedonda(g, -11, -11, 22, 21, 7); g.fill(); g.strokeStyle = '#2a060a59'; g.lineWidth = 2; g.stroke(); risco(g, [[-5, -5], [3, -6]], 3, '#ffffff80'); g.restore();
  }

  /* ---------- figuras soltas ---------- */
  function pintarTesoura(g, x, y, sentido, abre) {
    g.save(); g.translate(x, y); g.scale(sentido, 1);
    [1, -1].forEach(s => { g.save(); g.rotate(s * abre); g.fillStyle = s > 0 ? '#9aa8b0' : '#dfe7ea'; poligono(g, [[30, -s * 1.5], [26, s * 1], [-22, s * 7], [-24, -s * 1]]); g.fill(); g.strokeStyle = s > 0 ? COR.escuro : '#d62a3e'; g.lineWidth = 7; g.beginPath(); g.ellipse(-39, s * 13, 15, 10, s * .35, 0, 7); g.stroke(); g.restore(); });
    disco(g, -14, 0, 4, COR.ouro); g.restore();
  }
  function pintarMao(g, x, y, aperta) { // luva do Noel; a ponta do dedo fica em x,y
    g.save(); g.translate(x, y); g.rotate(-.32); const e = aperta ? .94 : 1.04; g.scale(e, e);
    const luva = (w, cor) => { risco(g, [[0, 8], [0, 40]], 15 + w, cor); risco(g, [[-19, 34], [-8, 50]], 13 + w, cor); risco(g, [[3, 44], [18, 44]], 30 + w, cor); };
    luva(5, COR.tinta); g.fillStyle = COR.tinta; caixaRedonda(g, -13, 56, 48, 20, 7); g.fill(); luva(0, '#ffffff'); risco(g, [[11, 32], [11, 44]], 2, '#c9b8ab'); risco(g, [[22, 32], [22, 43]], 2, '#c9b8ab');
    g.fillStyle = '#d62a3e'; caixaRedonda(g, -10.5, 58.5, 43, 15, 5); g.fill(); g.restore();
  }
  function pintarRolo(g, p, y) {
    g.fillStyle = '#5a2414'; caixaRedonda(g, FOLHA.x - 22, y - 7, FOLHA.l + 44, 14, 7); g.fill();
    g.save(); g.translate(0, y - 18); g.fillStyle = estampaDe(p.papel); caixaRedonda(g, FOLHA.x - 6, 0, FOLHA.l + 12, 36, 8); g.fill(); g.fillStyle = '#ffffff40'; g.fillRect(FOLHA.x - 4, 5, FOLHA.l + 8, 7); g.fillStyle = '#2a060a40'; g.fillRect(FOLHA.x - 4, 24, FOLHA.l + 8, 11); g.restore();
  }
  function pintarQuadriculado(g, x, y, l, a) { g.strokeStyle = '#e9cfa9'; g.lineWidth = 1; g.beginPath(); for (let i = x + 24; i < x + l; i += 24) { g.moveTo(i, y); g.lineTo(i, y + a); } for (let j = y + 24; j < y + a; j += 24) { g.moveTo(x, j); g.lineTo(x + l, j); } g.stroke(); }

  /* ---------- cenário parado ---------- */
  function pintarCenario(l, a, mesaY) {
    const { c, g } = folhaNova(l, a, Math.min(2, window.devicePixelRatio || 1));
    g.fillStyle = COR.mata; g.fillRect(0, 0, l, mesaY); g.fillStyle = '#0d4d37'; for (let x = 0; x < l; x += 44) g.fillRect(x, 0, 22, mesaY);
    // janela com a noite lá fora
    const jl = Math.min(150, l * .38), ja = mesaY * .62, jx = l * .07, jy = mesaY * .2; g.fillStyle = '#5a2414'; g.fillRect(jx - 8, jy - 8, jl + 16, ja + 16); g.save(); g.beginPath(); g.rect(jx, jy, jl, ja); g.clip();
    g.fillStyle = '#16304d'; g.fillRect(jx, jy, jl, ja); disco(g, jx + jl * .74, jy + ja * .3, ja * .15, '#ffe9b8'); for (let i = 0; i < 22; i++) disco(g, jx + (i * 61.7 + i * i * 3.1) % jl, jy + (i * 27.3 + i * i * 1.7) % ja, 1 + i % 2, '#fff8ef'); elipse(g, jx + jl * .3, jy + ja * 1.08, jl * .6, ja * .3, '#c9d6e4'); elipse(g, jx + jl * .85, jy + ja * 1.12, jl * .5, ja * .28, '#fff8ef'); g.restore();
    g.fillStyle = '#7a3420'; g.fillRect(jx + jl / 2 - 3, jy, 6, ja); g.fillRect(jx, jy + ja / 2 - 3, jl, 6); g.fillStyle = COR.neve; caixaRedonda(g, jx - 12, jy + ja + 3, jl + 24, 10, 5); g.fill();
    // pinheiro
    const px = l * .82, pb = mesaY + 6, ph = mesaY * .86; g.fillStyle = '#5a2414'; g.fillRect(px - 7, pb - 24, 14, 24);
    [[.12, .46, 60], [.36, .7, 46], [.58, .96, 32]].forEach(([b, t, w]) => { const y0 = pb - ph * b, y1 = pb - ph * t; g.fillStyle = '#1b7d59'; poligono(g, [[px - w, y0], [px + w, y0], [px, y1]]); g.fill(); g.fillStyle = '#12573e'; poligono(g, [[px, y0], [px + w, y0], [px, y1]]); g.fill(); });
    [[-34, .16], [2, .2], [34, .15], [-20, .42], [18, .4], [-8, .63], [10, .74]].forEach(([dx, h], i) => { const y = pb - ph * h; disco(g, px + dx, y, 6, ['#d62a3e', '#ffc94d', '#fff8ef'][i % 3]); disco(g, px + dx - 2, y - 2, 1.8, '#ffffffaa'); }); estrela(g, px, pb - ph * .95, 13, COR.ouro);
    // mesa: tábuas claras com a luz vindo da esquerda
    g.fillStyle = '#dca765'; g.fillRect(0, mesaY, l, a - mesaY); const n = 5, at = (a - mesaY) / n; for (let i = 0; i < n; i++) { const y = mesaY + i * at; g.fillStyle = ['#e0ad6c', '#d49d5a', '#dba564', '#d09855', '#d8a160'][i]; g.fillRect(0, y, l, at); g.fillStyle = '#9c653055'; g.fillRect(0, y, l, 2); g.strokeStyle = '#a86f3833'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); const yy = y + at * (.25 + k * .25); g.moveTo(0, yy); g.bezierCurveTo(l * .3, yy + 7 - i * 3, l * .6, yy - 8 + k * 4, l, yy + 3); g.stroke(); } }
    g.fillStyle = '#f0c78c'; g.fillRect(0, mesaY, l, 5); g.fillStyle = '#2a060a2e'; g.fillRect(0, mesaY - 5, l, 5); return c;
  }

  Natal.registrar({
    id: 'embrulho', nome: 'Embrulha rápido', resumo: 'corte, dobre, cole, laço',
    regras: ['Corte o papel e dobre as abas.', 'Puxe a fita e faça o laço.', 'Capricho e rapidez valem mais pontos.'],
    duracao: 75,
    montar(ctx) {
      const v = ctx.tela(), g = v.g, presentes = sortearPresentes(ctx.aleatorio, 40);
      let indice = 0, p = prepararPresente(presentes[0]), K = 1, ox = 0, oy = 0, mesaY = 0, cenario;
      const pilha = [], voando = [], confetes = [], frases = [], dedos = new Map(), jaFez = { corte: 0, dobra: 0, fita: 0, laco: 0 };
      let parado = 9, agora = 0, rastro = [];
      v.aoMudar = () => { if (!v.l || !v.a) return; mesaY = Math.max(90, Math.min(v.a * .32, v.a - 430 * v.l / 390)); K = Math.min(v.l / 390, (v.a - mesaY) / 430, 1.5); ox = (v.l - 390 * K) / 2; oy = mesaY + Math.max(0, v.a - mesaY - 430 * K) * .4; cenario = pintarCenario(v.l, v.a, mesaY); };
      v.aoMudar();
      ctx.palco._embrulho = { ver: () => ({ p, K, ox, oy, indice, pilha, CX, CY, linhaDe, alvoFita, pontaLaco, alvoLaco }) }; // usado só pelo teste

      /* ---------- efeitos ---------- */
      function soltarConfete(x, y, n, cores) { for (let i = 0; i < n && confetes.length < 110; i++) confetes.push({ x, y, vx: sorteio(-190, 190), vy: sorteio(-280, -40), r: sorteio(3, 7), a: sorteio(0, 6), va: sorteio(-9, 9), cor: cores[i % cores.length], t: sorteio(.5, 1), estrela: i % 4 === 0 }); }
      const coresDoPapel = () => [p.papel.fundo, p.papel.fita, COR.ouro, COR.neve];
      function dizer(t, x, y, cor = COR.tinta, tam = 26) { frases.push({ t, x: limitar(x, 85, 305), y, cor, tam, v: 0 }); }
      function pontuar(nota, x, y, calado) {
        p.notas.push(nota); const pts = Math.round((8 + 12 * nota) * p.forma.vale); ctx.somar(pts);
        if (!calado) { dizer(elogio(nota), x, y, nota > .62 ? COR.verde : COR.vermelho); dizer('+' + pts, x, y + 27, COR.tinta, 22); }
        if (nota > .86) ctx.som('ponto'); else if (nota <= .35) ctx.som('erro'); else ctx.som('toque'); ctx.vibrar(nota > .62 ? 25 : [20, 40, 20]); return pts;
      }
      const notaMedia = () => p.notas.reduce((s, n) => s + n, 0) / (p.notas.length || 1);
      function irPara(etapa) { jaFez[p.etapa]++; p.etapa = etapa; p.t = 0; dedos.clear(); parado = jaFez[etapa] < 2 ? 9 : 0; rastro = []; if (etapa === 'fita' || etapa === 'laco') montarSprite(p); }

      /* ---------- 1. corte ---------- */
      function cortarAte(x, y) {
        const c = p.corte; if (!c.sentido) { if (x < FOLHA.x + 95) c.sentido = 1; else if (x > FOLHA.x + FOLHA.l - 95) c.sentido = -1; else return; }
        const passo = FOLHA.l / COLUNAS, naFrente = c.sentido > 0 ? (x - FOLHA.x) / passo : (FOLHA.x + FOLHA.l - x) / passo;
        if (naFrente <= c.feito) return; const u = c.ultimo || { n: c.feito, d: y - linhaDe(p, x), y };
        while (c.feito <= COLUNAS && c.feito <= naFrente) { // preenche as colunas entre um toque e outro
          const xx = c.sentido > 0 ? FOLHA.x + c.feito * passo : FOLHA.x + FOLHA.l - c.feito * passo, f = naFrente > u.n ? limitar((c.feito - u.n) / (naFrente - u.n)) : 1;
          const yy = mistura(u.y, y, f), l = linhaDe(p, xx); c.desvios.push([xx, l + limitar(yy - l, -44, 44)]); if (c.feito % 5 === 0) { ctx.som('madeira'); soltarConfete(xx, yy, 1, [COR.avesso]); } c.feito++;
        }
        c.ultimo = { n: naFrente, y }; if (c.feito > COLUNAS - 1) terminarCorte();
      }
      function terminarCorte() {
        const d = p.corte.desvios, erro = d.reduce((s, [x, y]) => s + Math.abs(y - linhaDe(p, x)), 0) / d.length, nota = 1 - limitar((erro - 3) / 20);
        p.tortoCorte = 1 - nota; pontuar(nota, CX, FOLHA.linha - 14); irPara('dobra');
      }

      /* ---------- 2. dobra ---------- */
      const EIXOS = { e: { n: [-1, 0], t: [0, 1] }, d: { n: [1, 0], t: [0, 1] }, c: { n: [0, -1], t: [1, 0] }, b: { n: [0, 1], t: [1, 0] } };
      const beirada = a => { const [cl, ca] = p.forma.nucleo, h = a.lado === 'e' || a.lado === 'd'; return { ...EIXOS[a.lado], dist: h ? cl : ca, meio: h ? ca : cl }; };
      function acharAba(x, y) {
        let melhor = null, perto = 1e9; p.abas.forEach(a => { if (a.ok || a.preso) return; const b = beirada(a), fora = (x - CX) * b.n[0] + (y - CY) * b.n[1] - b.dist, lado = Math.abs((x - CX) * b.t[0] + (y - CY) * b.t[1]);
          if (fora < -34 || fora > a.prof + 40 || lado > b.meio + 45) return; const nota = Math.max(0, lado - b.meio) + Math.max(0, -fora); if (nota < perto) { perto = nota; melhor = a; } }); return melhor;
      }
      function fecharAba(a) {
        a.ok = true; a.preso = false; a.c = -1; a.bate = 1; p.ordem.push(a); p.giro += a.torto * .0011; ctx.som('neve'); ctx.vibrar(18); const b = beirada(a); soltarConfete(CX + b.n[0] * b.dist * .4, CY + b.n[1] * b.dist * .4, 5, coresDoPapel());
        if (p.abas.every(k => k.ok)) { const nota = p.abas.reduce((s, k) => s + 1 - limitar((Math.abs(k.torto) - 7) / 34), 0) / p.abas.length; pontuar(nota, CX, CY - 105); irPara('fita'); soltarConfete(CX, CY, 14, coresDoPapel()); }
      }

      /* ---------- 3. fita ---------- */
      function alvoFita() { const [x, y, s] = p.forma.fitas[p.coladas.length] || p.forma.fitas[0]; return { s, y: CY + y, x: CX + x, rolo: s > 0 ? 342 : 48, inicio: CX + x + s * 46, fim: CX + x - s * 46 }; }
      function colarFita(x, y) {
        const f = alvoFita(), nota = 1 - limitar((Math.abs(y - f.y) - 5) / 34), sobe = (y - f.y) / (x - f.rolo); // o pedaço fica no ângulo em que foi puxado
        p.coladas.push({ x0: f.inicio - CX, y0: f.y + sobe * (f.inicio - f.rolo) - CY, x1: f.fim - CX, y1: y - CY }); p.notasFita = (p.notasFita || []).concat(nota); p.puxada = null; dedos.clear(); ctx.som('neve'); ctx.vibrar(25); soltarConfete(f.fim, y, 5, [COR.neve, COR.ouro]);
        if (p.coladas.length < p.forma.fitas.length) { montarSprite(p); p.t = 0; return; }
        pontuar(p.notasFita.reduce((s, n) => s + n, 0) / p.notasFita.length, CX, CY - 105); irPara('laco');
      }

      /* ---------- 4. laço ---------- */
      const noDoLaco = () => [CX + p.forma.no[0], CY + p.forma.no[1]];
      const pontaLaco = i => { const [x, y] = noDoLaco(); return [x + (i ? 44 : -44), y + 62]; };
      const alvoLaco = i => { const [x, y] = noDoLaco(); return [x + (i ? 134 : -134), y + 74]; };
      function fecharLaco(i, tam, ang, nota) {
        const k = p.lacos[i]; k.ok = true; k.p = 1; k.tam = tam; k.ang = ang; k.bate = 1; k.ponta = null; k.nota = nota; ctx.som('sino'); ctx.vibrar(25); const [x, y] = noDoLaco(); soltarConfete(x + (i ? 40 : -40), y - 10, 6, [p.papel.fita, COR.ouro]);
        if (p.lacos.every(q => q.ok)) concluir(pontuar((p.lacos[0].nota + p.lacos[1].nota) / 2, CX, CY, true));
      }
      function girarDedo(d, x, y) { // soma as curvas do traço; uma volta inteira vale uma alça, em qualquer lugar da mesa
        const dx = x - d.px, dy = y - d.py; if (Math.hypot(dx, dy) < 7) return; const a = Math.atan2(dy, dx);
        if (d.a !== undefined) { let q = a - d.a; q = Math.atan2(Math.sin(q), Math.cos(q)); d.volta += q; } d.a = a; d.px = x; d.py = y; d.x0 = Math.min(d.x0, x); d.x1 = Math.max(d.x1, x); d.y0 = Math.min(d.y0, y); d.y1 = Math.max(d.y1, y);
        rastro.push([x, y]); if (rastro.length > 40) rastro.shift(); const i = p.lacos.findIndex(k => !k.ok); if (i < 0) return; const f = Math.abs(d.volta) / 5.6; if (d.ponta === undefined || f > .6) p.lacos[i].p = Math.max(p.lacos[i].p, limitar(f));
        if (f >= 1) { const l = d.x1 - d.x0, h = d.y1 - d.y0, redondo = Math.min(l, h) / Math.max(l, h, 1), tam = limitar((l + h) / 190, .5, 1.45); if (d.ponta !== undefined) { p.lacos[d.ponta].ponta = null; d.ponta = undefined; }
          fecharLaco(i, tam, (1 - redondo) * (d.volta > 0 ? .7 : -.7), limitar(.25 + redondo * .85 - Math.abs(tam - 1) * .7)); Object.assign(d, { volta: 0, x0: x, x1: x, y0: y, y1: y }); }
      }
      function puxarPonta(d, x, y) {
        const i = d.ponta, k = p.lacos[i]; if (k.ok) return; const [ax, ay] = pontaLaco(i), [bx, by] = alvoLaco(i), L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
        const ex = x - d.x, ey = y - d.y, anda = ex * ux + ey * uy, desvia = -ex * uy + ey * ux; k.ponta = [ax + ex, ay + ey]; k.p = limitar(anda / L);
        if (k.p >= .92) { const t = Math.abs(desvia); d.ponta = undefined; d.morto = true; fecharLaco(i, 1 + limitar(desvia / 110, -.4, .35), limitar(desvia / 75, -.6, .6), 1 - limitar((t - 8) / 48)); }
      }
      function concluir(doLaco) {
        const media = notaMedia(), sobra = limitar(1 - (p.tempo - p.forma.ideal * .55) / p.forma.ideal), bonus = Math.round(20 * sobra * p.forma.vale); if (bonus > 0) ctx.somar(bonus);
        dizer(elogio(media), CX, CY + 102, media > .62 ? COR.verde : COR.vermelho, 30); dizer('+' + doLaco + (bonus > 0 ? '  rapidez +' + bonus : ''), CX, CY + 132, COR.tinta, 22);
        p.lacos.forEach(k => k.bate = 0); montarSprite(p, true); const mini = folhaNova(PACOTE.l, PACOTE.a, .75); mini.g.drawImage(p.sprite, 0, 0, PACOTE.l, PACOTE.a); // cópia pequena para a pilha
        voando.push({ grande: p.sprite, mini: mini.c, giro: p.giro, estrelas: media > .82 ? 3 : media > .5 ? 2 : 1, t: 0, base: Math.max(...p.forma.partes.flatMap(q => q.pts.map(k => k[1] + (q.w || 0) / 2))), lugar: pilha.length + voando.length });
        soltarConfete(CX, CY - 20, 30, coresDoPapel()); ctx.som('ponto'); ctx.vibrar([30, 40, 60]); jaFez.laco++; indice++; p = prepararPresente(presentes[indice % presentes.length]); dedos.clear(); rastro = []; parado = jaFez.corte < 2 ? 9 : 0;
      }

      /* ---------- toques (vários dedos ao mesmo tempo) ---------- */
      const valendo = () => ctx.rolando() && ctx.restante() > 0;
      const posicao = e => { const r = v.c.getBoundingClientRect(); return [(e.clientX - r.left - ox) / K, (e.clientY - r.top - oy) / K]; };
      ctx.evento(v.c, 'pointerdown', e => {
        e.preventDefault(); if (!valendo()) return; try { v.c.setPointerCapture(e.pointerId); } catch {} const [x, y] = posicao(e), d = { etapa: p.etapa, de: p, x, y }; parado = 0;
        if (p.etapa === 'corte') { const c = p.corte, passo = FOLHA.l / COLUNAS, fx = c.sentido > 0 ? FOLHA.x + c.feito * passo : FOLHA.x + FOLHA.l - c.feito * passo; if (Math.abs(y - linhaDe(p, x)) > 75 || (c.sentido && Math.abs(x - fx) > 90)) return; c.ultimo = null; cortarAte(x, y); }
        else if (p.etapa === 'dobra') { d.aba = acharAba(x, y); if (!d.aba) return; d.aba.preso = true; d.c0 = d.aba.c; ctx.som('toque'); }
        else if (p.etapa === 'fita') { const f = alvoFita(); if (p.puxada || Math.abs(y - f.y) > 60 || Math.abs(x - f.rolo) > 95) return; p.puxada = { x, y, som: x }; }
        else { [0, 1].forEach(i => { const [a, b] = pontaLaco(i); if (!p.lacos[i].ok && !p.lacos[i].ponta && Math.hypot(x - a, y - b) < 34) d.ponta = i; }); Object.assign(d, { px: x, py: y, volta: 0, x0: x, x1: x, y0: y, y1: y }); rastro = []; }
        dedos.set(e.pointerId, d);
      });
      ctx.evento(v.c, 'pointermove', e => {
        const lista = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (lista.length ? lista : [e]).forEach(q => { const d = dedos.get(e.pointerId); if (d && valendo() && d.de === p && d.etapa === p.etapa) mover(d, ...posicao(q)); });
      });
      function mover(d, x, y) {
        parado = 0;
        if (d.etapa === 'corte') cortarAte(x, y);
        else if (d.etapa === 'dobra') { const a = d.aba, b = beirada(a); a.c = limitar(d.c0 + ((x - d.x) * b.n[0] + (y - d.y) * b.n[1]) / a.prof, -1, 1); a.torto = limitar((x - d.x) * b.t[0] + (y - d.y) * b.t[1], -46, 46); if (a.c < -.8) fecharAba(a); }
        else if (d.etapa === 'fita' && p.puxada) { const f = alvoFita(); p.puxada.x = f.s > 0 ? Math.min(f.rolo, x) : Math.max(f.rolo, x); p.puxada.y = limitar(y, f.y - 70, f.y + 70); if (Math.abs(x - p.puxada.som) > 26) { p.puxada.som = x; ctx.som('madeira'); } if ((f.fim - x) * f.s >= 0) colarFita(x, p.puxada.y); }
        else if (d.etapa === 'laco' && !d.morto) { if (d.ponta !== undefined) puxarPonta(d, x, y); if (d.de === p && !d.morto) girarDedo(d, x, y); }
      }
      const soltar = e => {
        const d = dedos.get(e.pointerId); dedos.delete(e.pointerId); if (!d || d.de !== p || d.etapa !== p.etapa) return; // o que ficou pela metade volta sozinho
        if (d.aba && !d.aba.ok) { d.aba.preso = false; if (d.aba.c < -.25 && valendo()) fecharAba(d.aba); }
        if (d.etapa === 'fita') p.puxada = null; if (d.etapa === 'laco') { p.lacos.forEach(k => { if (!k.ok) k.ponta = null; }); rastro = []; } if (d.etapa === 'corte') p.corte.ultimo = null;
      };
      ctx.evento(v.c, 'pointerup', soltar); ctx.evento(v.c, 'pointercancel', soltar);

      /* ---------- desenho de cada etapa ---------- */
      function desenharItem(x, y, escala = 1) { g.save(); g.translate(x, y); g.scale(escala, escala); g.save(); g.translate(8, 10); preencherPartes(g, p.forma.sombra || p.forma.partes, '#3b16082b'); g.restore(); p.forma.item(g); g.restore(); }
      function desenharCorte() {
        const entra = indice ? suave(p.t / .3) : 1, c = p.corte, { x, l, topo, base } = FOLHA; g.save(); g.translate(0, (1 - entra) * -60); g.globalAlpha = entra;
        g.fillStyle = '#3b16082b'; g.fillRect(x + 8, topo, l, base - topo + 9); g.fillStyle = COR.avesso; g.fillRect(x, topo, l, base - topo); pintarQuadriculado(g, x, topo, l, base - topo);
        g.fillStyle = estampaDe(p.papel); poligono(g, [[x + l, base - 54], [x + l - 54, base], [x + l - 46, base - 46]]); g.fill(); g.fillStyle = '#d49d5a'; poligono(g, [[x + l + 1, base - 54], [x + l + 1, base + 10], [x + l - 54, base + 10], [x + l - 54, base]]); g.fill(); risco(g, [[x + l, base - 54], [x + l - 54, base]], 1.5, '#2a060a44');
        const cai = indice ? limitar((p.t - .75) / .3) : 1; if (cai > 0) desenharItem(CX, 262 - (1 - suave(cai)) * 40, .94 * mola(cai));
        const pts = []; for (let i = 0; i <= 62; i++) { const q = x + i * l / 62; pts.push([q, linhaDe(p, q)]); } risco(g, pts, 11, '#ffffffcc'); g.setLineDash([9, 9]); risco(g, pts, 4, COR.vermelho); g.setLineDash([]);
        if (c.desvios.length > 1) { risco(g, c.desvios, 8, '#b97f40'); risco(g, c.desvios.map(([a, b]) => [a, b - 4]), 1.6, '#6b2b1d'); }
        pintarRolo(g, p, topo); const s = c.sentido || 1, u = c.desvios[c.desvios.length - 1] || [x + 22, linhaDe(p, x + 22)]; pintarTesoura(g, u[0] + s * 4, u[1], s, dedos.size ? .12 + Math.abs(Math.sin(c.feito * .9)) * .25 : .2 + Math.sin(agora * 4) * .1); g.restore();
      }
      function trapezio(a) { const m = beirada(a).meio, k = a.lado === 'c' || a.lado === 'b' ? .84 : .8; return [[-m, 0], [m, 0], [m * k, a.prof], [-m * k, a.prof]]; }
      function desenharAba(a) { // a aba é um plano que gira na beirada: cosseno = projeção, seno = altura
        const b = beirada(a), alto = Math.sqrt(Math.max(0, 1 - a.c * a.c)), dentro = limitar((1 - a.c) / 2), x = CX + b.n[0] * b.dist, y = CY + b.n[1] * b.dist, inclina = a.torto * dentro / a.prof, forma = trapezio(a);
        if (alto > .05) { g.save(); g.transform(b.t[0], b.t[1], b.n[0] * a.c + b.t[0] * inclina, b.n[1] * a.c + b.t[1] * inclina, x + 7, y + 9); poligono(g, forma); g.fillStyle = '#3b160826'; g.fill(); g.restore(); }
        g.save(); g.transform(b.t[0], b.t[1], b.n[0] * a.c + b.t[0] * inclina, b.n[1] * a.c + b.t[1] * inclina - alto * .42, x, y); poligono(g, forma); g.fillStyle = a.c > 0 ? COR.avesso : estampaDe(p.papel); g.fill();
        const sombra = alto * .28 + (a.lado === 'd' || a.lado === 'b' ? .07 : 0); if (a.c < 1) { g.fillStyle = `rgba(60,12,10,${sombra.toFixed(3)})`; g.fill(); } if (a.bate > 0) { g.fillStyle = `rgba(255,255,255,${(a.bate * .6).toFixed(3)})`; g.fill(); }
        g.strokeStyle = a.c > 0 ? '#caa474' : '#2a060a59'; g.lineWidth = 1.6; g.stroke(); g.restore();
      }
      function desenharDobra() {
        const e = suave(p.t / .28), [cl, ca] = p.forma.nucleo; if (e < 1) { g.save(); g.globalAlpha = 1 - e; pintarRolo(g, p, FOLHA.topo - e * 60); g.restore(); }
        g.save(); g.translate(CX, CY); g.scale(.86 + .14 * mola(p.t / .4), .86 + .14 * mola(p.t / .4)); g.translate(-CX, -CY);
        g.fillStyle = '#3b16082b'; g.fillRect(CX - cl + 8, CY - ca + 10, cl * 2, ca * 2); p.abas.filter(a => a.c >= 1).forEach(desenharAba); g.fillStyle = COR.avesso; g.fillRect(CX - cl - .5, CY - ca - .5, cl * 2 + 1, ca * 2 + 1); pintarQuadriculado(g, CX - cl, CY - ca, cl * 2, ca * 2);
        g.setLineDash([6, 6]); g.strokeStyle = '#c48b4f'; g.lineWidth = 2; g.strokeRect(CX - cl, CY - ca, cl * 2, ca * 2); g.setLineDash([]);
        p.abas.forEach(a => { if (a.c < 1) return; const b = beirada(a), pulo = Math.sin(agora * 5) * 4, x = CX + b.n[0] * (b.dist + a.prof * .5 - pulo), y = CY + b.n[1] * (b.dist + a.prof * .5 - pulo); disco(g, x, y, 17, COR.vermelho); const q = 7, [nx, ny] = b.n; risco(g, [[x + nx * q, y + ny * q], [x - nx * q, y - ny * q]], 4, COR.neve); risco(g, [[x - nx * 1 + b.t[0] * 6, y - ny * 1 + b.t[1] * 6], [x - nx * q, y - ny * q], [x - nx * 1 - b.t[0] * 6, y - ny * 1 - b.t[1] * 6]], 4, COR.neve); });
        p.abas.filter(a => a.c < 1 && a.c > 0 && !a.ok).forEach(desenharAba); desenharItem(CX, mistura(262, CY, e), .94); p.ordem.forEach(desenharAba); p.abas.filter(a => a.c <= 0 && !a.ok).forEach(desenharAba); g.restore();
      }
      function desenharPacote(x, y, escala, giro, imagem = p.sprite) { g.save(); g.translate(x, y); g.rotate(giro); g.scale(escala, escala); g.drawImage(imagem, -PACOTE.l / 2, -PACOTE.a / 2, PACOTE.l, PACOTE.a); g.restore(); }
      const sombraPacote = () => { const [cl, ca] = p.forma.nucleo; elipse(g, CX + 10, CY + ca + 14, cl + 26, 17, '#3b160833'); };
      function desenharFita() {
        sombraPacote(); const pop = p.coladas.length ? 1 : .7 + .3 * mola(p.t / .5); desenharPacote(CX, CY, pop, p.giro); const f = alvoFita();
        const pisca = .6 + Math.sin(agora * 6) * .4; g.save(); g.setLineDash([7, 6]); g.lineWidth = 3; const x = Math.min(f.inicio, f.fim); caixaRedonda(g, x, f.y - 14, 92, 28, 5); g.fillStyle = `rgba(255,248,239,${(.35 + pisca * .3).toFixed(2)})`; g.fill(); g.strokeStyle = COR.tinta; g.stroke(); g.restore();
        const q = p.puxada || { x: f.rolo - f.s * 26, y: f.y }; pintarFita(g, f.rolo, f.y, q.x, q.y, true); // suporte da fita
        g.save(); g.translate(f.rolo + f.s * 10, f.y); g.scale(f.s, 1); g.fillStyle = COR.escuro; caixaRedonda(g, -16, 4, 60, 32, 8); g.fill(); g.fillStyle = '#d62a3e'; caixaRedonda(g, -16, 4, 60, 26, 8); g.fill(); disco(g, 8, 4, 26, '#f3dfb9'); disco(g, 8, 4, 19, '#fffaf0'); g.save(); g.translate(8, 4); g.rotate((p.puxada ? q.x : 0) * .05); disco(g, 0, 0, 12, COR.verde); risco(g, [[-6, 0], [6, 0]], 3, COR.neve); risco(g, [[0, -6], [0, 6]], 3, COR.neve); g.restore(); g.restore();
        if (!p.puxada) { const px = q.x + f.s * 8; disco(g, px, q.y, 17, COR.ouro); risco(g, [[px + f.s * 7, q.y], [px - f.s * 7, q.y]], 4, COR.tinta); risco(g, [[px - f.s, q.y - 6], [px - f.s * 7, q.y], [px - f.s, q.y + 6]], 4, COR.tinta); }
      }
      function desenharLaco() {
        sombraPacote(); desenharPacote(CX, CY, 1 + .05 * (1 - mola(p.t / .5)), p.giro); const [x, y] = noDoLaco();
        [0, 1].forEach(i => { const k = p.lacos[i]; if (k.ok) return; const s = i ? 1 : -1, [ax, ay] = k.ponta || pontaLaco(i), [bx, by] = alvoLaco(i);
          g.setLineDash([5, 6]); g.strokeStyle = COR.escuro; g.lineWidth = 3; g.beginPath(); g.arc(bx, by, 20, 0, 7); g.fillStyle = '#fff8ef99'; g.fill(); g.stroke(); g.setLineDash([]);
          const passa = (w, cor) => { g.strokeStyle = cor; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(k.ponta ? (x + ax) / 2 : x + s * 46, k.ponta ? (y + ay) / 2 - 6 : y + 14, ax, ay); g.stroke(); }; passa(15, '#2a060a66'); passa(12, p.papel.fita); passa(2.5, '#ffffff66');
          const pulo = k.ponta ? 0 : Math.sin(agora * 5) * 3; disco(g, ax + s * pulo, ay, 19, COR.tinta); disco(g, ax + s * pulo, ay, 16.5, COR.ouro); const q = ax + s * pulo; risco(g, [[q - s * 7, ay], [q + s * 7, ay]], 4, COR.tinta); risco(g, [[q + s, ay - 6], [q + s * 7, ay], [q + s, ay + 6]], 4, COR.tinta); });
        pintarLaco(g, x, y, p.lacos, p.papel.fita); if (rastro.length > 1 && ![...dedos.values()].some(d => d.ponta !== undefined)) { risco(g, rastro, 12, '#2a060a55'); risco(g, rastro, 9, p.papel.fita); }
      }

      /* dica: a luva mostra o gesto nas duas primeiras vezes, ou quando a pessoa trava */
      function desenharDica() {
        if (dedos.size || (jaFez[p.etapa] >= 2 ? parado < 5 : parado < 1.2) || p.t < .35) return; const u = (agora * .75) % 1, q = suave(limitar((u - .12) / .62)); let x, y;
        if (p.etapa === 'corte') { const c = p.corte, de = c.sentido < 0 ? FOLHA.x + FOLHA.l - c.feito * FOLHA.l / COLUNAS : FOLHA.x + c.feito * FOLHA.l / COLUNAS, ate = c.sentido < 0 ? FOLHA.x : FOLHA.x + FOLHA.l; x = mistura(de, ate, q); y = linhaDe(p, x); }
        else if (p.etapa === 'dobra') { const a = p.abas.find(k => !k.ok); if (!a) return; const b = beirada(a), r = mistura(b.dist + a.prof * .6, b.dist - a.prof * .8, q); x = CX + b.n[0] * r; y = CY + b.n[1] * r; }
        else if (p.etapa === 'fita') { const f = alvoFita(); x = mistura(f.rolo - f.s * 20, f.fim, q); y = f.y; }
        else { const i = p.lacos.findIndex(k => !k.ok), [ax, ay] = pontaLaco(i), [bx, by] = alvoLaco(i); x = mistura(ax, bx, q); y = mistura(ay, by, q); }
        g.globalAlpha = limitar(Math.min(u / .1, (1 - u) / .14)); pintarMao(g, x, y, u > .1 && u < .8); g.globalAlpha = 1;
      }

      /* ---------- pilha, voo e letreiros (em px de tela) ---------- */
      function lugarNaPilha(n) { const e = v.l * .0009 * (mesaY < 160 ? .8 : 1), passo = v.l / 5.4, fila = Math.floor(n / 5), i = n % 5, ordem = [2, 1, 3, 0, 4][i]; return { x: v.l / 2 + (ordem - 2) * passo + (fila % 2 ? passo * .35 : 0), y: mesaY + 3 - fila * 126 * e, e }; }
      function desenharNaPilha(q) { const l = lugarNaPilha(q.lugar); desenharPacote(l.x, l.y - q.base * l.e, l.e, q.giro, q.mini); }
      function desenharVoo(dt) {
        for (let i = voando.length - 1; i >= 0; i--) { const q = voando[i]; q.t += dt; const u = suave((q.t - .55) / .45), l = lugarNaPilha(q.lugar), sx = ox + CX * K, sy = oy + CY * K, salto = q.t < .55 ? Math.sin(Math.min(1, q.t / .4) * Math.PI) * 18 * K : 0;
          desenharPacote(mistura(sx, l.x, u), mistura(sy, l.y - q.base * l.e, u) - salto - Math.sin(u * Math.PI) * 50, mistura(K, l.e, u), q.giro + Math.sin(u * Math.PI) * .5, u > .7 ? q.mini : q.grande);
          if (u < .05) for (let s = 0; s < 3; s++) { const r = 20 * K * mola(limitar((q.t - s * .09) / .3)); if (q.t > s * .09) { const x = sx + (s - 1) * 46 * K, y = sy - (s === 1 ? 118 : 108) * K; estrela(g, x, y, r + 4, COR.tinta); estrela(g, x, y, r, s < q.estrelas ? COR.ouro : '#b98d63'); } }
          if (q.t > 1) { q.grande = null; voando.splice(i, 1); pilha.push(q); ctx.som('neve'); } }
      }
      function desenharLetreiros() { // em unidades virtuais, encostados nas bordas da mesa
        const alto = (mesaY - oy) / K, baixo = (v.a - oy) / K; texto(g, p.nome, 16, alto + 26, 22, COR.tinta, 'left'); g.font = '22px ' + LETRA; const largo = g.measureText(p.nome).width;
        if (p.forma.dificil) { caixaRedonda(g, 24 + largo, alto + 14, 78, 24, 12); g.fillStyle = COR.vermelho; g.fill(); texto(g, 'vale mais', 63 + largo, alto + 26.5, 15, COR.neve); }
        const sobra = limitar(1 - (p.tempo - p.forma.ideal * .55) / p.forma.ideal); texto(g, sobra > 0 ? 'rapidez' : 'sem bônus', 374, alto + 18, 15, COR.tinta, 'right'); caixaRedonda(g, 294, alto + 28, 80, 9, 4.5); g.fillStyle = '#33110f40'; g.fill(); if (sobra > .06) { caixaRedonda(g, 294, alto + 28, 80 * sobra, 9, Math.min(4.5, 40 * sobra)); g.fillStyle = sobra > .4 ? COR.verde : COR.vermelho; g.fill(); }
        texto(g, INSTRUCAO[p.etapa], CX, baixo - 56, 23, COR.tinta, 'center', '#ffe9c4'); const vez = ETAPAS.indexOf(p.etapa);
        ETAPAS.forEach((e, i) => { const x = 16 + i * 91; caixaRedonda(g, x, baixo - 36, 85, 26, 13); g.fillStyle = i < vez ? COR.verde : i === vez ? COR.ouro : '#33110f2e'; g.fill(); texto(g, ROTULO[e], x + 42.5 + (i < vez ? 8 : 0), baixo - 22.5, 16, i < vez ? COR.neve : COR.tinta); if (i < vez) risco(g, [[x + 11, baixo - 23], [x + 15, baixo - 19], [x + 22, baixo - 28]], 3, COR.neve); });
      }

      /* ---------- laço de animação ---------- */
      ctx.quadro((dt, t) => {
        if (!v.l || !cenario) return; agora = t; p.t += dt; parado += dt; if (valendo()) p.tempo += dt;
        p.abas.forEach(a => { if (!a.ok && !a.preso && a.c < 1) { a.c = Math.min(1, a.c + dt * 6); if (a.c === 1) a.torto = 0; } a.bate = Math.max(0, a.bate - dt * 5); }); p.lacos.forEach(k => { k.bate = Math.max(0, k.bate - dt * 5); if (!k.ok && !dedos.size) k.p = Math.max(0, k.p - dt * 3); });
        g.drawImage(cenario, 0, 0, v.l, v.a); pilha.forEach(desenharNaPilha);
        g.save(); g.translate(ox, oy); g.scale(K, K); ({ corte: desenharCorte, dobra: desenharDobra, fita: desenharFita, laco: desenharLaco })[p.etapa](); desenharLetreiros(); g.restore();
        desenharVoo(dt); g.save(); g.translate(ox, oy); g.scale(K, K); if (!ctx.rolando() || valendo()) desenharDica();
        for (let i = confetes.length - 1; i >= 0; i--) { const c = confetes[i]; c.t -= dt; if (c.t <= 0) { confetes.splice(i, 1); continue; } c.vy += 620 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt; if (c.estrela) estrela(g, c.x, c.y, c.r, c.cor, c.a); else { g.save(); g.translate(c.x, c.y); g.rotate(c.a); g.fillStyle = c.cor; g.fillRect(-c.r, -c.r * .5, c.r * 2, c.r); g.restore(); } }
        for (let i = frases.length - 1; i >= 0; i--) { const f = frases[i]; f.v += dt; if (f.v > 1.1) { frases.splice(i, 1); continue; } g.globalAlpha = limitar((1.1 - f.v) * 4); const e = mola(f.v / .35); g.save(); g.translate(f.x, f.y - f.v * 26); g.scale(e, e); texto(g, f.t, 0, 0, f.tam, f.cor, 'center', COR.neve); g.restore(); } g.globalAlpha = 1; g.restore();
        if (ctx.rolando() && !valendo()) { g.fillStyle = '#33110f80'; g.fillRect(0, 0, v.l, v.a); texto(g, 'Acabou o papel!', v.l / 2, v.a / 2, 40 * K, COR.ouro, 'center', COR.tinta); }
      });
    }
  });
}
