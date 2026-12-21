/* Talhar na madeira: raspe o que sobra do bloco sem invadir o contorno da figura.
   Medidas do bloco em unidades de 0 a 100; a luz vem sempre de cima e da esquerda. */
{
  const N = 256;          // lado da máscara de contagem
  const LADO = 700;       // lado, em pixels, das camadas desenhadas do bloco
  const META = .95;       // parte do excesso que precisa sair
  const DEDO = 58;        // distância (px) entre o dedo e a ponta do formão
  const PESO_DANO = 4;    // cada 1% da figura arrancado custa 4% de capricho
  const VAZIO = 0, SOBRA = 1, BEIRA = 2, FIGURA = 3;
  const TAU = Math.PI * 2;

  // "dentro" é o raio que fere a figura: menor que "raio", dá uma folga ao dedo
  const FORMOES = {
    grosso: { raio: 6.4, dentro: 5, cabo: '#b3192a', caboEscuro: '#7d0f1d', caboLuz: '#e0525f' },
    fino: { raio: 3.2, dentro: 1.5, cabo: '#12694a', caboEscuro: '#0a4430', caboLuz: '#3f9c78' }
  };

  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = t => t * t * (3 - 2 * t);

  function sorteio(semente) {
    let s = semente;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  function novaTela(l, a = l) {
    const c = document.createElement('canvas');
    c.width = l; c.height = a;
    return c;
  }

  /* ---------- contornos das figuras ---------- */
  function poligono(pontos, raio) {
    const p = new Path2D(), n = pontos.length;
    const [ax, ay] = pontos[n - 1], [bx, by] = pontos[0];
    p.moveTo((ax + bx) / 2, (ay + by) / 2);
    pontos.forEach(([x, y], i) => p.arcTo(x, y, ...pontos[(i + 1) % n], raio));
    p.closePath();
    return p;
  }
  const espelhar = metade => metade.concat(metade.filter(p => p[0] !== 50).map(([x, y]) => [100 - x, y]).reverse());

  function contornoEstrela() {
    return poligono(Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 21 : 44, a = -Math.PI / 2 + i * Math.PI / 5;
      return [50 + r * Math.cos(a), 53 + r * Math.sin(a)];
    }), 2.5);
  }
  const contornoPinheiro = () => poligono(espelhar([
    [50, 6], [68, 31], [61, 32], [77, 54], [68, 55], [87, 79], [57, 80], [57, 93], [50, 93]
  ]), 2);
  const contornoSino = () => new Path2D(
    'M50 7C56 7 59 11 58 16C71 20 76 31 77 46C78 60 81 67 89 74C91 77 89 81 85 81L60 81C60 88 56 93 50 93' +
    'C44 93 40 88 40 81L15 81C11 81 9 77 11 74C19 67 22 60 23 46C24 31 29 20 42 16C41 11 44 7 50 7Z');
  function contornoBoneco() {
    const p = new Path2D();
    p.moveTo(38, 8); p.lineTo(62, 8); p.lineTo(63, 23); p.lineTo(71, 23); p.lineTo(71, 29); p.lineTo(61.2, 29);
    p.arc(50, 39, 15, Math.atan2(-10, 11.2), Math.atan2(9.9, 11.2));
    p.arc(50, 69, 23, Math.atan2(-20.1, 11.2), Math.PI - Math.atan2(-20.1, 11.2));
    p.arc(50, 39, 15, Math.PI - Math.atan2(9.9, 11.2), Math.PI - Math.atan2(-10, 11.2));
    p.lineTo(29, 29); p.lineTo(29, 23); p.lineTo(37, 23); p.closePath();
    return p;
  }
  const contornoRena = () => poligono(espelhar([
    [50, 38], [54, 38], [58, 30], [56, 16], [60, 9], [65, 15], [65, 23], [70, 19], [71, 9], [76, 5], [80, 11], [78, 21],
    [86, 17], [92, 22], [87, 29], [74, 34], [66, 40], [71, 43], [85, 38], [94, 42], [87, 52], [72, 55], [70, 65], [65, 80], [58, 92], [50, 94]
  ]), 2);

  /* ---------- pintura final, por cima da madeira ---------- */
  const bola = (g, x, y, r, cor) => { g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  function bolaComLuz(g, x, y, r, cor) {
    bola(g, x, y, r, cor);
    bola(g, x - r * .3, y - r * .35, r * .3, '#fff8efbb');
  }
  function traco(g, d, cor, largura) {
    g.strokeStyle = cor; g.lineWidth = largura; g.lineCap = g.lineJoin = 'round';
    g.stroke(new Path2D(d));
  }
  const mancha = (g, d, cor) => { g.fillStyle = cor; g.fill(new Path2D(d)); };

  function pintarEstrela(g) {
    mancha(g, 'M0 0H100V100H0Z', '#f5b42ecc');
    for (let i = 0; i < 10; i++) { // facetas: claras viradas para a luz
      const a = -Math.PI / 2 + i * Math.PI / 5, b = a + Math.PI / 5;
      const ra = i % 2 ? 21 : 48, rb = i % 2 ? 48 : 21;
      const claro = Math.cos((a + b) / 2 + Math.PI * .75) + (i % 2 ? .35 : -.35);
      g.fillStyle = claro > 0 ? `rgba(255,240,190,${.2 + claro * .3})` : `rgba(140,70,10,${.12 - claro * .2})`;
      g.beginPath(); g.moveTo(50, 53);
      g.lineTo(50 + ra * Math.cos(a), 53 + ra * Math.sin(a));
      g.lineTo(50 + rb * Math.cos(b), 53 + rb * Math.sin(b)); g.fill();
    }
  }
  function pintarPinheiro(g) {
    mancha(g, 'M0 0H100V80.5H0Z', '#12694add');
    mancha(g, 'M50 0H100V80.5H50Z', '#0a44304d');
    mancha(g, 'M0 80H100V100H0Z', '#6b2b1daa');
    [[36, 63, 32], [27, 77, 54], [15, 85, 79]].forEach(([a, b, y]) => traco(g, `M${a} ${y - 1}Q50 ${y + 7} ${b} ${y - 1}`, '#fff8ef', 3.2));
    traco(g, 'M41 24Q52 30 61 24M33 47Q52 56 69 45M24 70Q52 77 77 68', '#ffc94d', 1.6);
    [[49, 21, '#d63345'], [43, 44, '#ffc94d'], [58, 47, '#d63345'], [36, 65, '#d63345'], [53, 66, '#ffc94d'], [68, 64, '#d63345']]
      .forEach(([x, y, cor]) => bolaComLuz(g, x, y, 3.1, cor));
    bolaComLuz(g, 50, 11, 4, '#ffc94d');
  }
  function pintarSino(g) {
    mancha(g, 'M0 0H100V100H0Z', '#f0ad2bcc');
    mancha(g, 'M60 0H100V81H68C76 60 70 30 60 16Z', '#8a470f55');
    mancha(g, 'M36 24C30 34 31 54 25 68L32 68C38 54 36 36 42 23Z', '#fff3c9aa');
    mancha(g, 'M0 66H100V73H0Z', '#b3192ae0');
    mancha(g, 'M0 81H100V100H0Z', '#7d3a12bb');
    bolaComLuz(g, 50, 88, 5, '#c97a1c');
    mancha(g, 'M50 24C42 15 32 17 33 24C32 32 42 33 50 26C58 33 68 32 67 24C68 17 58 15 50 24Z', '#b3192a');
    mancha(g, 'M48 27L41 42L47 40L50 30L53 40L59 42L52 27Z', '#d63345');
    bolaComLuz(g, 50, 25, 3.6, '#e0525f');
  }
  function pintarBoneco(g) {
    mancha(g, 'M0 26H100V100H0Z', '#fff8efe6');
    mancha(g, 'M58 26C70 40 62 48 60 52C80 66 68 86 50 94H100V26Z', '#8fb0c455');
    mancha(g, 'M0 0H100V29H0Z', '#33110fdd');
    mancha(g, 'M30 17.5H70V23H30Z', '#b3192a');
    mancha(g, 'M35 48Q50 56 65 48L66 54Q50 62 34 54Z', '#b3192a');
    mancha(g, 'M57 55L66 53L69 71L61 73Z', '#d63345');
    bola(g, 44, 37, 1.9, '#33110f'); bola(g, 56, 37, 1.9, '#33110f');
    mancha(g, 'M49 40L61 43.5L49 45Z', '#ee7d22');
    traco(g, 'M44 46.5Q50 50 55 47', '#33110f', 1.1);
    [64, 73, 82].forEach(y => bolaComLuz(g, 49, y, 2.2, '#12694a'));
  }
  function pintarRena(g) {
    mancha(g, 'M0 0H100V38H0Z', '#f1cf94aa');
    mancha(g, 'M0 38H100V100H0Z', '#8a4a22c9');
    mancha(g, 'M36 40Q50 32 64 40L74 38L66 58Q50 48 34 58L26 38Z', '#a7602fcc');
    mancha(g, 'M50 60C64 60 67 72 62 84C58 96 42 96 38 84C33 72 36 60 50 60Z', '#f1cf94dd');
    mancha(g, 'M76 46L89 43L84 49L75 51ZM24 46L11 43L16 49L25 51Z', '#f3b9a4');
    [41, 59].forEach(x => { bola(g, x, 56, 3.1, '#33110f'); bola(g, x - 1, 55, 1, '#fff8ef'); });
    bolaComLuz(g, 50, 71, 7, '#d3202f');
    traco(g, 'M43 83Q50 88 57 83', '#33110f', 1.4);
  }

  const FIGURAS = [
    { nome: 'Estrela', contorno: contornoEstrela(), pintar: pintarEstrela },
    { nome: 'Pinheiro', contorno: contornoPinheiro(), pintar: pintarPinheiro },
    { nome: 'Sino', contorno: contornoSino(), pintar: pintarSino },
    { nome: 'Boneco de neve', contorno: contornoBoneco(), pintar: pintarBoneco },
    { nome: 'Rena', contorno: contornoRena(), pintar: pintarRena }
  ];
  const BLOCO = new Path2D('M3 1.5L96 .8Q99 1 99.2 4L98.8 96Q98.6 99 95.5 99.2L4 98.7Q1 98.6 .8 95L1.2 4Q1.3 1.7 3 1.5Z');
  for (const f of FIGURAS) { f.fora = new Path2D('M-20-20H120V120H-20Z'); f.fora.addPath(f.contorno); }

  /* ---------- textura de madeira ---------- */
  function veios(g, larg, alt, r, escuro, claro, passo, nos = []) {
    g.lineCap = 'round';
    const fase = r() * 9;
    for (let y = -4; y < alt + 4; y += passo * (.5 + r())) {
      g.strokeStyle = r() < .7 ? escuro : claro;
      g.globalAlpha = .12 + r() * .4;
      g.lineWidth = passo * (.12 + r() * .4);
      g.beginPath();
      for (let x = -2; x <= larg + 4; x += 2.5) {
        let yy = y + Math.sin(x * .06 + fase + y * .03) * 1.6;
        for (const [nx, ny, nr] of nos) { // os veios desviam dos nós
          const dx = (x - nx) / (nr * 2.4), dy = yy - ny;
          yy += Math.sign(dy || 1) * nr * Math.exp(-dx * dx - Math.abs(dy) / (nr * 2.2));
        }
        g.lineTo(x, yy);
      }
      g.stroke();
    }
    for (const [nx, ny, nr] of nos) for (let k = 4; k > 0; k--) {
      g.globalAlpha = .35; g.fillStyle = k % 2 ? escuro : claro;
      g.beginPath(); g.ellipse(nx, ny, nr * 1.25 * k / 4, nr * .8 * k / 4, .1, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }

  // Cria o bloco: camadas desenhadas + máscara de contagem
  function criarBloco(indice) {
    const fig = FIGURAS[indice % FIGURAS.length], r = sorteio(77 + indice * 131), e = LADO / 100;
    const nos = [[12 + r() * 12, 12 + r() * 10, 3.5], [80 + r() * 8, 84 + r() * 6, 3]];
    const camada = cor => {
      const c = novaTela(LADO), g = c.getContext('2d');
      g.scale(e, e); g.fillStyle = cor; g.fill(BLOCO);
      return { c, g };
    };
    const topo = camada('#a5683a'), g = topo.g;
    g.save(); g.clip(BLOCO);
    const luz = g.createLinearGradient(0, 0, 100, 100);
    luz.addColorStop(0, '#ffd9a03a'); luz.addColorStop(1, '#3a160844');
    veios(g, 100, 100, r, '#5b2c12', '#cf9558', 1.5, nos);
    g.fillStyle = luz; g.fillRect(0, 0, 100, 100);
    g.restore();
    // miolo claro: é a parte que fica
    g.save(); g.clip(fig.contorno);
    g.fillStyle = '#e8bb7c'; g.fillRect(0, 0, 100, 100);
    veios(g, 100, 100, sorteio(501 + indice), '#a9682f', '#fbe0ae', 1.7);
    g.fillStyle = luz; g.fillRect(0, 0, 100, 100);
    g.restore();
    g.lineJoin = 'round';
    g.save(); g.translate(.45, .45); g.strokeStyle = '#fff0cc88'; g.lineWidth = .8; g.stroke(fig.contorno); g.restore();
    g.strokeStyle = '#3b1a0c'; g.lineWidth = 1; g.stroke(fig.contorno);

    // máscara: lida uma única vez, ao criar o bloco
    const m = novaTela(N).getContext('2d', { willReadFrequently: true });
    m.scale(N / 100, N / 100);
    m.fillStyle = '#f00'; m.fill(BLOCO);
    m.strokeStyle = '#0f0'; m.lineWidth = 1.8; m.stroke(fig.contorno);
    m.fillStyle = '#00f'; m.fill(fig.contorno);
    const px = m.getImageData(0, 0, N, N).data, mascara = new Uint8Array(N * N);
    let sobra = 0, area = 0;
    for (let i = 0; i < mascara.length; i++) {
      const k = i * 4;
      if (px[k + 2] > 127) { mascara[i] = FIGURA; area++; }
      else if (px[k + 1] > 60) mascara[i] = BEIRA;
      else if (px[k] > 127) { mascara[i] = SOBRA; sobra++; }
    }
    return { fig, indice, topo, lado: camada('#542710'), luz: camada('#ffe3b0'), mascara, sobra, area, tirado: 0, dano: 0, pintada: null };
  }

  const progresso = b => b.tirado / b.sobra;
  const capricho = b => Math.max(0, 1 - PESO_DANO * b.dano / b.area);

  // Corta do ponto a ao ponto b; devolve quantos pixels da máscara saíram
  function cortar(b, x0, y0, x1, y1, formao) {
    const k = N / 100, ax = x0 * k, ay = y0 * k, dx = x1 * k - ax, dy = y1 * k - ay;
    const comp = dx * dx + dy * dy || 1, R = formao.raio * k, r2 = R * R, d2 = (formao.dentro * k) ** 2, m = b.mascara;
    const xi = limitar(Math.floor(Math.min(ax, ax + dx) - R), 0, N), xf = limitar(Math.ceil(Math.max(ax, ax + dx) + R), 0, N);
    const yi = limitar(Math.floor(Math.min(ay, ay + dy) - R), 0, N), yf = limitar(Math.ceil(Math.max(ay, ay + dy) + R), 0, N);
    let fora = 0, feriu = 0, beira = 0;
    for (let y = yi; y < yf; y++) for (let x = xi; x < xf; x++) {
      const i = y * N + x, tipo = m[i];
      if (!tipo) continue;
      const px = x + .5 - ax, py = y + .5 - ay, t = limitar((px * dx + py * dy) / comp, 0, 1);
      const dist = (px - t * dx) ** 2 + (py - t * dy) ** 2;
      if (dist > (tipo === FIGURA ? d2 : r2)) continue;
      m[i] = VAZIO;
      if (tipo === SOBRA) fora++; else if (tipo === FIGURA) feriu++; else beira++;
    }
    b.tirado += fora; b.dano += feriu;
    if (fora || beira) riscar(b, b.fig.fora, x0, y0, x1, y1, formao.raio);
    if (feriu) riscar(b, b.fig.contorno, x0, y0, x1, y1, formao.dentro);
    return { fora, feriu };
  }

  // Desenha o corte: chanfro claro/escuro na borda e buraco no meio
  function riscar(b, recorte, x0, y0, x1, y1, raio) {
    const linha = (g, d, largura) => {
      g.lineWidth = largura; g.beginPath(); g.moveTo(x0 + d, y0 + d); g.lineTo(x1 + d + .001, y1 + d); g.stroke();
    };
    for (const { g } of [b.topo, b.lado, b.luz]) {
      g.save(); g.clip(recorte, 'evenodd'); g.lineCap = 'round';
      if (g === b.topo.g) {
        g.globalCompositeOperation = 'source-atop';
        g.strokeStyle = '#6d3717'; linha(g, -.55, raio * 2 + 1.1);
        g.strokeStyle = '#f7d59b'; linha(g, .6, raio * 2 + 1.1);
      }
      g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000';
      linha(g, 0, raio * 2);
      g.restore();
    }
  }

  // Tira as rebarbas e prepara a versão lixada e pintada
  function acabar(b) {
    const { fig } = b;
    for (const { g } of [b.topo, b.lado, b.luz]) {
      g.save(); g.globalCompositeOperation = 'destination-in'; g.fill(fig.contorno); g.restore();
    }
    const c = novaTela(LADO), g = c.getContext('2d');
    g.drawImage(b.topo.c, 0, 0); g.scale(LADO / 100, LADO / 100);
    g.globalCompositeOperation = 'source-atop';
    fig.pintar(g);
    g.lineJoin = 'round'; g.lineWidth = 2;
    g.save(); g.translate(-.5, -.5); g.strokeStyle = '#33110f77'; g.stroke(fig.contorno); g.restore();
    g.save(); g.translate(.6, .6); g.strokeStyle = '#fff3d077'; g.stroke(fig.contorno); g.restore();
    b.pintada = c;
  }

  function miniatura(b) {
    const c = novaTela(140), g = c.getContext('2d');
    g.drawImage(b.lado.c, 3, 6, 132, 132);
    g.drawImage(b.pintada, 1, 1, 132, 132);
    return c;
  }

  /* ---------- lascas ---------- */
  const LASCAS = [
    g => { traco(g, 'M-7 3C-8-6 4-9 6-2C7 4-1 5-1 0', '#8a5226', 4.4); traco(g, 'M-7 2.4C-8-6.6 4-9.6 6-2.6C7 3.4-1 4.4-1-.6', '#f3cd92', 3); },
    g => { mancha(g, 'M-10 1L8-3L10 0L-6 4Z', '#8a5226'); mancha(g, 'M-10 0L8-4L9-1L-6 2.4Z', '#e8bb7c'); },
    g => { mancha(g, 'M-5-3L3-5L6 1L0 5L-6 2Z', '#7a441e'); mancha(g, 'M-5-4L3-6L5.4-.4L0 3.4L-6 1Z', '#d79c5b'); }
  ].map(desenho => {
    const c = novaTela(48), g = c.getContext('2d');
    g.translate(24, 24); g.scale(2, 2); desenho(g);
    return c;
  });

  const CSS = `
    .tm-barra{position:absolute;left:12px;right:12px;bottom:calc(10px + env(safe-area-inset-bottom));display:flex;gap:10px;z-index:5}
    .tm-barra button{display:flex;align-items:center;gap:8px;min-height:56px;padding:6px 10px;text-align:left;font-size:17px;line-height:1.1;
      background:#5b2c14;color:var(--neve);box-shadow:inset 0 1px 0 #ffffff33,0 4px 0 #1f0b06;touch-action:none}
    .tm-barra button[aria-pressed=true]{background:var(--ouro);color:var(--tinta);box-shadow:inset 0 2px 0 #fff8,0 4px 0 #a86c10}
    .tm-barra small{display:block;font-size:14px;font-weight:600}
    .tm-barra svg{flex:none;width:34px;height:42px}`;
  const icone = (largura, f) => `<svg viewBox="0 0 34 42" aria-hidden="true"><g transform="rotate(20 17 21)">
    <path d="M${17 - largura} 1h${largura * 2}l-1 9-${largura - 4} 6h-6l-${largura - 4}-6z" fill="#dfe6ea" stroke="#33110f"/>
    <path d="M13 16h8v4h-8z" fill="#c98a1c"/><path d="M12 20h10l1 17q-6 5-12 0z" fill="${f.cabo}" stroke="#33110f"/>
    <path d="M14 22h2l.4 14h-2z" fill="${f.caboLuz}"/></g></svg>`;

  function montar(ctx) {
    const { palco } = ctx;
    const estilo = document.createElement('style'); estilo.textContent = CSS; palco.append(estilo);
    const v = ctx.tela();
    const barra = document.createElement('div'); barra.className = 'tm-barra';
    barra.innerHTML = `<button data-f="grosso">${icone(9, FORMOES.grosso)}<span>Grosso<small>rápido</small></span></button>
      <button data-f="fino">${icone(5, FORMOES.fino)}<span>Fino<small>preciso</small></span></button>`;
    palco.append(barra);

    let formao = 'grosso';
    function escolher(nome) {
      formao = nome;
      for (const b of barra.children) b.setAttribute('aria-pressed', b.dataset.f === nome);
    }
    escolher('grosso');
    // pointerdown responde na hora; click atende teclado e leitor de tela
    for (const b of barra.children) for (const tipo of ['pointerdown', 'click'])
      ctx.evento(b, tipo, () => { if (formao !== b.dataset.f) { escolher(b.dataset.f); ctx.som('toque'); ctx.vibrar(10); } });

    let bloco = criarBloco(0), proximo = null, base = ctx.pontos();
    let fase = 'entra', inicio = 0;                 // entra > talha > lixa > voa (ou quebra)
    let dedo = null, ponta = null, jaTalhou = false, nota = 0, feridaNova = 0;
    const lascas = [], textos = [], prateleira = [];
    const ultimo = { som: 0, vibra: 0, dano: 0, lixa: 0 };
    let L = {}, fundo, serragem, agora = 0;

    /* ---------- medidas e cenário ---------- */
    function medir() {
      const alturaPrat = v.a < 620 ? 88 : 100, topoBloco = alturaPrat + 38, pe = 76;
      const lado = Math.max(120, Math.min(v.l - 28, v.a - topoBloco - pe - 60, 520));
      const folga = v.a - topoBloco - pe - 60 - lado;
      L = { prat: alturaPrat, lado, x: (v.l - lado) / 2, y: topoBloco + Math.min(folga * .35, 60), e: lado / 100 };
      const d = v.c.width / v.l || 1;
      fundo = novaTela(Math.max(1, v.c.width), Math.max(1, v.c.height));
      const g = fundo.getContext('2d'); g.scale(d, d); desenharFundo(g);
      serragem = g;
    }
    function desenharFundo(g) {
      const { l, a } = v, r = sorteio(9), p = L.prat;
      // bancada de tábuas escuras
      for (let y = p, i = 0; y < a; y += 92, i++) {
        g.save(); g.beginPath(); g.rect(0, y, l, 92); g.clip(); g.translate(0, y);
        g.fillStyle = ['#5a2c18', '#532815', '#60301a'][i % 3]; g.fillRect(0, 0, l, 92);
        veios(g, l, 92, r, '#2e1208', '#8a4c2a', 7, i % 2 ? [[l * .82, 40, 9]] : []);
        g.fillStyle = '#2008043f'; g.fillRect(0, 86, l, 6);
        g.fillStyle = '#ffd9a022'; g.fillRect(0, 0, l, 2);
        g.restore();
      }
      const luz = g.createRadialGradient(l * .25, p, 20, l * .4, a * .45, a * .75);
      luz.addColorStop(0, '#ffcf8a40'); luz.addColorStop(.5, '#ffcf8a00'); luz.addColorStop(1, '#14050399');
      g.fillStyle = luz; g.fillRect(0, p, l, a - p);
      // parede e prateleira
      g.fillStyle = '#0f573e'; g.fillRect(0, 0, l, p);
      g.fillStyle = '#0c4a34'; for (let x = 0; x < l; x += 44) g.fillRect(x, 0, 22, p);
      const sombra = g.createLinearGradient(0, p, 0, p + 16);
      sombra.addColorStop(0, '#0009'); sombra.addColorStop(1, '#0000');
      g.fillStyle = sombra; g.fillRect(0, p, l, 16);
      g.fillStyle = '#c98a4e'; g.fillRect(0, p - 24, l, 5);
      g.fillStyle = '#8a4f28'; g.fillRect(0, p - 19, l, 19);
      g.save(); g.beginPath(); g.rect(0, p - 19, l, 19); g.clip(); g.translate(0, p - 19);
      veios(g, l, 19, r, '#4a2210', '#b97a45', 3); g.restore();
    }

    /* ---------- lascas e textos ---------- */
    function soltar(x, y, n, forca = 1) {
      for (let i = 0; i < n && lascas.length < 90; i++) {
        const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, vel = (90 + Math.random() * 190) * forca;
        lascas.push({ x, y, vx: Math.cos(a) * vel, vy: Math.sin(a) * vel, giro: Math.random() * TAU, vg: (Math.random() - .5) * 16,
          tam: 9 + Math.random() * 13, tipo: Math.random() * 3 | 0, vida: .45 + Math.random() * .4 });
      }
    }
    let caidas = 0;
    function moverLascas(g, dt) {
      for (let i = lascas.length - 1; i >= 0; i--) {
        const p = lascas[i];
        p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.giro += p.vg * dt; p.vida -= dt;
        const morta = p.vida <= 0;
        const foraDoBloco = p.y > L.y + L.lado + 12 || p.x < L.x || p.x > L.x + L.lado;
        const alvo = !morta ? g : foraDoBloco && p.y > L.prat + 12 && caidas++ < 260 ? serragem : null;
        if (alvo) { // as que caem fora do bloco ficam na bancada
          alvo.save(); alvo.translate(p.x, p.y); alvo.rotate(p.giro);
          alvo.drawImage(LASCAS[p.tipo], -p.tam / 2, -p.tam / 2, p.tam, p.tam); alvo.restore();
        }
        if (morta) { lascas[i] = lascas[lascas.length - 1]; lascas.pop(); }
      }
    }
    const letra = (g, tam, titulo) => { g.font = titulo ? `${tam}px "Lilita One",Nunito,sans-serif` : `800 ${tam}px Nunito,system-ui,sans-serif`; };
    function escrever(g, texto, x, y, cor) {
      g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 6;
      g.strokeStyle = '#33110f'; g.strokeText(texto, x, y);
      g.fillStyle = cor; g.fillText(texto, x, y);
    }

    function etiqueta(g, texto, tam, y, titulo) { // plaquinha clara abaixo do bloco
      letra(g, tam, titulo);
      const r = tam * .55 + 8, meia = g.measureText(texto).width / 2 + 2;
      g.fillStyle = '#33110f66'; g.fillRect(v.l / 2 - meia, y + r, meia * 2, 3);
      g.fillStyle = '#fff8ef'; g.beginPath();
      g.arc(v.l / 2 - meia, y, r, Math.PI / 2, -Math.PI / 2); g.arc(v.l / 2 + meia, y, r, -Math.PI / 2, Math.PI / 2); g.fill();
      g.textAlign = 'center'; g.fillStyle = '#7d0f1d'; g.fillText(texto, v.l / 2, y + tam * .35);
    }

    /* ---------- talhar ---------- */
    const pontosDaPeca = () => 40 * Math.min(1, progresso(bloco) / META) * capricho(bloco);
    function placar(n) { if (Math.round(n) !== ctx.pontos()) ctx.definirPontos(n); }

    function talharAte(x, y) {
      const px = (x - L.x) / L.e, py = (y - DEDO - L.y) / L.e, de = ponta || { x: px, y: py };
      ponta = { x: px, y: py };
      if (fase !== 'talha' || !ctx.rolando()) return;
      const { fora, feriu } = cortar(bloco, de.x, de.y, px, py, FORMOES[formao]);
      if (!fora && !feriu) return;
      jaTalhou = true;
      const tx = x, ty = y - DEDO, ms = performance.now();
      soltar(tx, ty, limitar(Math.round((fora + feriu) / 90), 1, 5));
      if (ms - ultimo.som > 75) { ultimo.som = ms; ctx.som('madeira'); }
      feridaNova += feriu; // junta os arranhões: só avisa quando já custou capricho
      if (feriu && feridaNova > bloco.area * .003 && ms - ultimo.dano > 650) {
        ultimo.dano = ms; feridaNova = 0; ctx.som('erro'); ctx.vibrar(45);
        textos.push({ texto: 'Lascou!', x: limitar(tx, 60, v.l - 60), y: ty - 26, t: 0, cor: '#ff9a8f' });
      } else if (ms - ultimo.vibra > 110 && ms - ultimo.dano > 150) { ultimo.vibra = ms; ctx.vibrar(8); }
      placar(base + pontosDaPeca());
      if (capricho(bloco) <= 0) quebrar();
      else if (progresso(bloco) >= META) concluir();
    }
    function mudar(nova) { fase = nova; inicio = agora; }
    function concluir() {
      nota = capricho(bloco); acabar(bloco);
      base += 40 * nota + 110 * nota * nota + (nota >= .97 ? 30 : 0);
      placar(base);
      for (let i = 0; i < 5; i++) soltar(L.x + L.lado * (.15 + i * .175), L.y + L.lado * (i % 2 ? .3 : .7), 5, 1.3);
      ctx.som('ponto'); ctx.vibrar([25, 40, 25]); mudar('lixa');
    }
    function quebrar() {
      ctx.som('madeira'); ctx.som('erro'); ctx.vibrar(160);
      soltar(L.x + L.lado / 2, L.y + L.lado / 2, 26, 1.6);
      placar(base); mudar('quebra');
    }
    function trocar(indice) {
      bloco = proximo && proximo.indice === indice ? proximo : criarBloco(indice);
      proximo = null; feridaNova = 0; mudar('entra');
    }

    ctx.evento(v.c, 'pointerdown', ev => {
      if (dedo !== null) return;
      const r = palco.getBoundingClientRect();
      dedo = ev.pointerId; ponta = null;
      try { v.c.setPointerCapture(dedo); } catch { /* ponteiro já solto */ }
      talharAte(ev.clientX - r.left, ev.clientY - r.top);
    });
    ctx.evento(v.c, 'pointermove', ev => {
      if (ev.pointerId !== dedo) return;
      const r = palco.getBoundingClientRect();
      talharAte(ev.clientX - r.left, ev.clientY - r.top);
    });
    for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture'])
      ctx.evento(v.c, tipo, ev => { if (ev.pointerId === dedo) { dedo = null; ponta = null; } });

    /* ---------- desenho ---------- */
    function desenharPeca(g, x, y, lado, topo) {
      const k = lado / 350;
      g.globalAlpha = .38; g.drawImage(bloco.lado.c, x + 9 * k, y + 15 * k, lado, lado); g.globalAlpha = 1;
      for (const i of [2, 1]) g.drawImage(bloco.lado.c, x + i * 1.5 * k, y + i * 3.8 * k, lado, lado);
      g.drawImage(bloco.luz.c, x - 1.1 * k, y - 1.1 * k, lado, lado);
      if (topo) g.drawImage(topo, x, y, lado, lado);
    }
    function desenharFormao(g, x, y, f, perigo) {
      const w = f.raio * L.e * .82;
      g.lineWidth = 2.5; g.strokeStyle = perigo ? '#ff4d4d' : '#fff8ef';
      g.beginPath(); g.arc(x, y, f.raio * L.e, 0, TAU); g.stroke();
      g.save(); g.translate(x, y); g.lineJoin = 'round';
      const corpo = new Path2D(`M${-w}-2Q0 4 ${w}-2L${w * .9} 18L5 32H-5L${-w * .9} 18Z`);
      g.fillStyle = '#c3ced4'; g.fill(corpo);
      g.fillStyle = '#8b9aa3'; g.beginPath(); g.moveTo(w * .25, 1); g.lineTo(w, -2); g.lineTo(w * .9, 18); g.lineTo(5, 32); g.lineTo(1, 32); g.fill();
      g.fillStyle = '#f4f8fa'; g.beginPath(); g.moveTo(-w, -2); g.quadraticCurveTo(0, 4, w, -2); g.lineTo(w * .95, 4); g.quadraticCurveTo(0, 10, -w * .95, 4); g.fill();
      g.strokeStyle = '#33110f'; g.lineWidth = 1.5; g.stroke(corpo);
      g.fillStyle = '#e0a02c'; g.fillRect(-7, 31, 14, 7); g.fillStyle = '#8f5a10'; g.fillRect(2, 31, 5, 7);
      const cabo = new Path2D('M-8 38H8Q12 62 9 92Q0 99-9 92Q-12 62-8 38Z');
      g.fillStyle = f.cabo; g.fill(cabo);
      g.fillStyle = f.caboEscuro; g.fill(new Path2D('M3 38H8Q12 62 9 92L3 95Q7 62 3 38Z'));
      g.fillStyle = f.caboLuz; g.fill(new Path2D('M-6 41H-3Q-6 62-4 88L-7 87Q-9 62-6 41Z'));
      g.stroke(cabo); g.restore();
    }
    function desenharLixa(g, x, y) {
      g.save(); g.translate(x, y); g.rotate(-.12);
      g.fillStyle = '#1f0b0655'; g.fillRect(-24, -32, 58, 80);
      g.fillStyle = '#7a441e'; g.fillRect(-29, -40, 58, 80);
      g.fillStyle = '#d9a566'; g.fillRect(-29, -40, 53, 73);
      g.fillStyle = '#f0c88d'; g.fillRect(-29, -40, 53, 5);
      g.fillStyle = '#b3192a'; g.fillRect(-29, -14, 53, 20);
      g.restore();
    }
    function desenharPrateleira(g) {
      const passo = 66, cabem = Math.floor((v.l - 12) / passo), lado = L.prat - 36;
      const vistos = prateleira.slice(-cabem), x0 = 12;
      for (let i = 0; i < cabem; i++) {
        const x = x0 + i * passo, p = vistos[i];
        if (p) {
          g.drawImage(p.mini, x + (passo - lado) / 2 - 4, 13, lado, lado);
          letra(g, 14); g.textAlign = 'center'; g.fillStyle = '#fff8ef';
          g.fillText(p.nota + '%', x + passo / 2 - 4, L.prat - 5);
        } else if (i < FIGURAS.length && prateleira.length < FIGURAS.length) { // lugar vazio: silhueta do que vem
          g.save(); g.translate(x + (passo - lado) / 2 - 4, 13); g.scale(lado / 100, lado / 100);
          g.fillStyle = '#06291c'; g.globalAlpha = .55; g.fill(FIGURAS[i].contorno); g.restore();
        }
      }
      return { x: x0 + Math.min(prateleira.length, cabem - 1) * passo + (passo - lado) / 2 - 4, y: 13, lado };
    }
    function desenharAndamento(g) {
      const y = L.y - 21, x = L.x, larg = L.lado, f = Math.min(1, progresso(bloco) / META);
      const pct = Math.round(capricho(bloco) * 100);
      letra(g, 18, true); g.textAlign = 'left'; g.fillStyle = '#fff8ef'; g.textBaseline = 'middle';
      g.fillText(bloco.fig.nome, x, y);
      const ini = x + g.measureText(bloco.fig.nome).width + 12;
      letra(g, 15); g.textAlign = 'right'; g.fillStyle = pct >= 85 ? '#ffc94d' : '#ff9a8f';
      const texto = 'Capricho ' + pct + '%';
      g.fillText(texto, x + larg, y);
      const fim = x + larg - g.measureText('Capricho 100%').width - 12;
      g.lineCap = 'round'; g.lineWidth = 12; g.strokeStyle = '#210c06';
      g.beginPath(); g.moveTo(ini + 6, y); g.lineTo(fim - 6, y); g.stroke();
      if (f > .01) { g.lineWidth = 8; g.strokeStyle = '#ffc94d'; g.beginPath(); g.moveTo(ini + 6, y); g.lineTo(ini + 6 + (fim - ini - 12) * f, y); g.stroke(); }
      g.textBaseline = 'alphabetic';
    }
    function desenharAjuda(g, t) {
      const c = (t * .45) % 1, y = L.y + L.lado * (.18 + .6 * (c < .5 ? c * 2 : 2 - c * 2)), x = L.x + L.lado * .09;
      desenharFormao(g, x, y, FORMOES[formao], false);
      g.fillStyle = '#fff8efcc'; g.beginPath(); g.arc(x, y + DEDO + 8, 17, 0, TAU); g.fill();
      etiqueta(g, 'Raspe só a madeira escura', 17, L.y + L.lado + 36);
    }

    const elogio = n => n >= .97 ? 'Perfeita!' : n >= .85 ? 'Linda!' : n >= .65 ? 'Boa!' : 'Rústica!';

    function desenharFase(g, t, destino) {
      const p = t - inicio, { x, y, lado } = L;
      if (fase === 'entra') {
        const k = 1 - (1 - Math.min(1, p / .35)) ** 3;
        desenharPeca(g, x + (1 - k) * v.l, y, lado, bloco.topo.c);
        if (p >= .35) mudar('talha');
      } else if (fase === 'talha') {
        desenharPeca(g, x, y, lado, bloco.topo.c);
      } else if (fase === 'lixa') {
        const k = suave(Math.min(1, p / .6)), corte = x + lado * k;
        desenharPeca(g, x, y, lado, null);
        const parte = LADO * k;
        if (k < 1) g.drawImage(bloco.topo.c, parte, 0, LADO - parte, LADO, corte, y, lado - lado * k, lado);
        if (k > 0) g.drawImage(bloco.pintada, 0, 0, parte, LADO, x, y, lado * k, lado);
        if (k < 1) {
          desenharLixa(g, corte, y + lado * (.5 + .27 * Math.sin(p * 26)));
          if (p - ultimo.lixa > .09 || p < ultimo.lixa) { ultimo.lixa = p; ctx.som('madeira'); soltar(corte, y + lado * .6, 1, .6); }
        } else { // brilho que atravessa a peça
          const b = (p - .6) / .5 * 150 - 25;
          g.save(); g.translate(x, y); g.scale(L.e, L.e); g.clip(bloco.fig.contorno);
          g.fillStyle = '#ffffff99'; g.fill(new Path2D(`M${b} 0h14L${b - 16} 100h-14Z`));
          g.fill(new Path2D(`M${b + 18} 0h4L${b - 8} 100h-4Z`)); g.restore();
          etiqueta(g, `${Math.round(nota * 100)}% ${elogio(nota)}`, 27, y + lado + 32, true);
        }
        if (p >= 1.15) { ctx.som('sino'); mudar('voa'); }
      } else if (fase === 'voa') {
        const k = suave(Math.min(1, p / .4)), l = lado + (destino.lado - lado) * k;
        desenharPeca(g, x + (destino.x - x) * k, y + (destino.y - y) * k - Math.sin(k * Math.PI) * 30, l, bloco.pintada);
        if (p >= .4) { prateleira.push({ mini: miniatura(bloco), nota: Math.round(nota * 100) }); trocar(bloco.indice + 1); }
      } else if (fase === 'quebra') {
        const cai = p * p * 500;
        for (const s of [0, 1]) {
          g.save(); g.translate(x + lado / 2 + (s ? 1 : -1) * p * 70, y + lado / 2 + cai); g.rotate((s ? 1 : -1) * p * .7);
          g.drawImage(bloco.topo.c, s * LADO / 2, 0, LADO / 2, LADO, s ? 0 : -lado / 2, -lado / 2, lado / 2, lado); g.restore();
        }
        letra(g, 34, true); escrever(g, 'Quebrou! De novo…', v.l / 2, y + lado / 2, '#ff9a8f');
        if (p >= 1.1) trocar(bloco.indice);
      }
    }

    medir(); v.aoMudar = medir;
    ctx.quadro((dt, t) => {
      if (!agora) inicio = t;
      agora = t;
      const { g } = v;
      if (v.l < 1 || v.a < 1) return;
      // O próximo bloco nasce enquanto o dedo está fora, para não travar a troca
      if (!proximo && fase === 'talha' && progresso(bloco) > .25 && dedo === null) proximo = criarBloco(bloco.indice + 1);
      g.drawImage(fundo, 0, 0, v.l, v.a);
      const destino = desenharPrateleira(g);
      desenharAndamento(g);
      desenharFase(g, t, destino);
      if (!jaTalhou && fase === 'talha' && dedo === null) desenharAjuda(g, t);
      if (dedo !== null && ponta && fase === 'talha') {
        const mx = ponta.x * N / 100 | 0, my = ponta.y * N / 100 | 0;
        const perigo = mx >= 0 && my >= 0 && mx < N && my < N && bloco.mascara[my * N + mx] === FIGURA;
        desenharFormao(g, L.x + ponta.x * L.e, L.y + ponta.y * L.e, FORMOES[formao], perigo);
      }
      moverLascas(g, dt);
      for (let i = textos.length - 1; i >= 0; i--) {
        const p = textos[i]; p.t += dt;
        g.globalAlpha = limitar(3 - p.t * 3.4, 0, 1); letra(g, 24, true); escrever(g, p.texto, p.x, p.y - p.t * 40, p.cor); g.globalAlpha = 1;
        if (p.t > .88) textos.splice(i, 1);
      }
    });

    // só leitura, usado pelo teste automático
    palco.talhar = () => ({ fase, x: L.x, y: L.y, e: L.e, dedo: DEDO, n: N, formao, raios: FORMOES[formao], mascara: bloco.mascara,
      indice: bloco.indice, progresso: progresso(bloco), capricho: capricho(bloco), notas: prateleira.map(p => p.nota) });
  }

  Natal.registrar({
    id: 'talhar-madeira', nome: 'Talhar na madeira', resumo: 'raspe e revele a figura',
    regras: ['Raspe a madeira escura com o dedo.', 'Não passe da linha: a figura lasca.', 'Grosso é rápido, fino é preciso.'],
    duracao: 90, montar
  });
}
