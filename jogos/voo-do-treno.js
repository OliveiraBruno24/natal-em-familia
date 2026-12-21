/* Voo do trenó: pseudo-3D em canvas 2D.
   Mundo em metros: x para a direita, y para cima, z para a frente (absoluto).
   A câmera está em (camX, camY, d) e o trenó voa sempre em z = d + FUNDO.
   A lua, no alto à esquerda, é a única luz direcional: face esquerda clara, direita escura. */
{
  const FUNDO = 11;                              // distância da câmera ao trenó
  const ACIMA = 4.9;                             // a câmera olha por cima do trenó: os anéis ficam à vista
  const LIM_X = 15, Y_MIN = 10, Y_MAX = 26;      // espaço de voo
  const ALCANCE = 235;                           // até onde se desenha
  const FILEIRA = 22, COLUNAS = [-54, -42, -30, -18, -6, 6, 18, 30, 42, 54];
  const FIM_DA_CIDADE = 5000;                    // mais do que dá para voar em 75 s
  const VEL = 36, VEL_TURBO = 56, VEL_BATIDA = 15;
  const RAIO_ANEL = 3.4;
  const TELA_FONTE = '"Lilita One", Nunito, sans-serif';
  const PAREDES = ['#b3192a', '#12694a', '#c9803a', '#e6cfae', '#8c2f45', '#2c6f86'];
  const LACOS = [['#d63345', '#ffc94d'], ['#168a5f', '#fff8ef'], ['#ffc94d', '#b3192a'], ['#fff8ef', '#12694a']];
  const NEVOA = '#75587f';

  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const mistura = (a, b, t) => a + (b - a) * t;

  /* ---------- cores com névoa pela distância (tabela pronta, sem conta por quadro) ---------- */
  const tabela = {};
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const misturaCor = (a, b, t) => {
    const x = rgb(a), y = rgb(b);
    return '#' + x.map((v, i) => Math.round(mistura(v, y[i], t)).toString(16).padStart(2, '0')).join('');
  };
  function cor(base, z) {
    const faixas = tabela[base] || (tabela[base] = Array.from({ length: 13 }, (_, i) => misturaCor(base, NEVOA, Math.pow(i / 12, 1.3) * .94)));
    return faixas[limitar(z / ALCANCE * 12 | 0, 0, 12)];
  }
  const tons = PAREDES.map(p => ({ frente: misturaCor(p, '#1b1f45', .32), clara: misturaCor(p, '#cfdcff', .18), escura: misturaCor(p, '#10132f', .62) }));

  /* ---------- a cidade: igual em todos os celulares ---------- */
  function criarCidade(sorte) {
    const itens = [], aneis = [];
    let x = 0, y = 17, z = 115;
    for (let i = 0; z < FIM_DA_CIDADE; i++) {
      const solta = Math.min(1, .3 + i / 12);    // começa quase reto
      x = limitar(x + (sorte() * 2 - 1) * 11 * solta, -12, 12);
      y = limitar(y + (sorte() * 2 - 1) * 7 * solta, 13, 23.5);
      aneis.push({ tipo: 'anel', x, y, z });
      z += 64 + sorte() * 20;
    }
    itens.push(...aneis);
    let iAnel = 0;
    const rota = quando => {                     // linha que liga os anéis (chamar em ordem crescente)
      while (iAnel < aneis.length - 2 && aneis[iAnel + 1].z < quando) iAnel++;
      const a = aneis[iAnel], b = aneis[iAnel + 1], t = limitar((quando - a.z) / (b.z - a.z), 0, 1);
      return { x: mistura(a.x, b.x, t), y: mistura(a.y, b.y, t) };
    };

    // obstáculos no meio do caminho entre dois anéis
    const torres = {};
    for (let i = 2; i < aneis.length - 1; i++) {
      const meio = (aneis[i].z + aneis[i + 1].z) / 2, p = rota(meio), q = sorte(), lado = sorte() < .5 ? -1 : 1, folga = sorte();
      if (q < .36) {
        const fila = Math.round((meio - 44) / FILEIRA);
        const livres = [-18, -6, 6, 18].filter(c => Math.abs(c - p.x) > 5.5).sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x));
        torres[fila] = { coluna: livres[0], alt: 19 + folga * 10 };
      } else if (q < .66) {
        itens.push({ tipo: 'pipa', x: limitar(p.x + lado * (2.5 + folga * 3), -13, 13), y: limitar(p.y + 1, 13, 23), z: meio, fase: folga * 6, cor: i % LACOS.length });
      } else if (q < .92) {
        itens.push({ tipo: 'nuvem', x: limitar(p.x + lado * (4 + folga * 3), -14, 14), y: limitar(p.y + (folga - .4) * 5, 14, 24), z: meio, fase: folga * 9 });
      }
    }

    // fileiras de casas; algumas chaminés acesas perto da rota
    iAnel = 0;
    for (let k = 0; 44 + k * FILEIRA < FIM_DA_CIDADE; k++) {
      const zf = 44 + k * FILEIRA, p = rota(zf), torre = torres[k];
      const perto = [-18, -6, 6, 18].filter(c => !torre || c !== torre.coluna).sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x));
      const querLuz = sorte() < .5, longe = sorte() < .25;
      const acesa = k > 3 && querLuz ? perto[longe ? 1 : 0] : null;
      for (const c of COLUNAS) {
        const s = [sorte(), sorte(), sorte(), sorte(), sorte()];
        if (torre && torre.coluna === c) { itens.push({ tipo: 'torre', x: c, z: zf, alt: torre.alt }); continue }
        if (c !== acesa && s[0] < .2) {
          itens.push({ tipo: 'pinheiro', x: c - 2, z: zf + 1, alt: 6 + s[1] * 3 }, { tipo: 'pinheiro', x: c + 2.2, z: zf + 5, alt: 5 + s[2] * 3 });
          continue;
        }
        itens.push({ tipo: 'casa', x: c + (s[1] - .5) * 1.4, z: zf, w: 3 + s[2] * .8, h: 2.6 + s[3] * 1.5, r: 2 + s[4] * .9, p: 9, tom: s[0] * 97 % PAREDES.length | 0, chx: s[1] < .5 ? -1.4 : 1.4, acesa: c === acesa });
      }
      itens.push({ tipo: 'pinheiro', x: -12, z: zf + 14, alt: 4.5 + sorte() * 2 }, { tipo: 'pinheiro', x: 12, z: zf + 14, alt: 4.5 + sorte() * 2 }, { tipo: 'poste', x: 0, z: zf + 15 });
    }
    // em cada fileira, de fora para dentro: as casas do meio cobrem as de fora
    return itens.sort((a, b) => a.z - b.z || Math.abs(a.x) - Math.abs(b.x));
  }

  /* ---------- figuras desenhadas uma vez só ---------- */
  function figura(l, a, desenhar) { const c = document.createElement('canvas'); c.width = l; c.height = a; desenhar(c.getContext('2d'), l, a); return c }
  function caminhoEstrela(g, x, y, r, dentro = .46) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 - Math.PI / 2, s = i % 2 ? r * dentro : r; g.lineTo(x + Math.cos(q) * s, y + Math.sin(q) * s) }
    g.closePath();
  }
  const brilho = c => figura(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, c + 'ee'); r.addColorStop(.3, c + '66'); r.addColorStop(1, c + '00'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
  const estrela = (clara, escura) => figura(80, 80, g => {
    g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = escura; g.fillStyle = clara; caminhoEstrela(g, 40, 42, 29); g.stroke(); g.fill();
    g.fillStyle = '#ffffffaa'; g.beginPath(); g.ellipse(32, 32, 7, 4, -.7, 0, 7); g.fill();
  });
  const criarFiguras = () => ({
    luz: brilho('#ffc94d'), luzVermelha: brilho('#ff4a4a'), luzBranca: brilho('#fff8ef'),
    estrela: estrela('#ffd866', '#d98a1c'), estrelaFeita: estrela('#fff8ef', '#5ad19a'),
    facho: figura(64, 256, g => {
      const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#ffc94d00'); v.addColorStop(1, '#ffdd84dd');
      g.fillStyle = v; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 0); g.lineTo(46, 256); g.lineTo(18, 256); g.fill();
      g.globalAlpha = .55; g.beginPath(); g.moveTo(20, 0); g.lineTo(44, 0); g.lineTo(38, 256); g.lineTo(26, 256); g.fill();
    }),
    pinheiro: figura(160, 220, g => {
      g.fillStyle = '#3b1d1c'; g.fillRect(72, 185, 16, 35);
      [[196, 74, 100], [142, 60, 88], [92, 44, 76]].forEach(([base, larg, alt]) => {
        g.fillStyle = '#0d4a3a'; g.beginPath(); g.moveTo(80, base - alt); g.quadraticCurveTo(80 + larg * .5, base - 24, 80 + larg, base); g.quadraticCurveTo(80, base + 15, 80 - larg, base); g.quadraticCurveTo(80 - larg * .5, base - 24, 80, base - alt); g.fill();
        g.fillStyle = '#cddcf5'; g.beginPath(); g.moveTo(80, base - alt); g.quadraticCurveTo(80 - larg * .5, base - 24, 80 - larg, base); g.quadraticCurveTo(80 - larg * .5, base - 3, 80 - larg * .32, base - 22); g.quadraticCurveTo(80 - larg * .1, base - 14, 82, base - 40); g.fill();
      });
    }),
    nuvem: figura(300, 190, g => {
      const bolas = [[72, 108, 48], [122, 72, 56], [186, 76, 52], [234, 112, 44], [150, 116, 60]];
      const pintar = (c, dx, dy, k) => { g.fillStyle = c; bolas.forEach(([x, y, r]) => { g.beginPath(); g.arc(x + dx, y + dy, r * k, 0, 7); g.fill() }) };
      pintar('#201a3d', 0, 0, 1.06); pintar('#4a3f74', 0, 0, .98);
      g.globalCompositeOperation = 'source-atop'; pintar('#7e74a8', -16, -20, .8); pintar('#a9a3cc', -26, -34, .5); pintar('#4a3f74', 10, 22, .74);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#fff8ef'; g.beginPath(); g.ellipse(124, 100, 13, 15, 0, 0, 7); g.ellipse(178, 100, 13, 15, 0, 0, 7); g.fill();
      g.fillStyle = '#201a3d'; g.beginPath(); g.arc(128, 104, 7, 0, 7); g.arc(174, 104, 7, 0, 7); g.fill();
      g.strokeStyle = '#201a3d'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(104, 78); g.lineTo(138, 90); g.moveTo(198, 78); g.lineTo(164, 90); g.moveTo(136, 136); g.quadraticCurveTo(151, 124, 166, 136); g.stroke();
    }),
    arvore: figura(240, 340, g => {             // grande árvore iluminada no fim da avenida
      g.fillStyle = '#4a2422'; g.fillRect(106, 296, 28, 44);
      [[304, 108, 130], [232, 84, 114], [160, 60, 96]].forEach(([b, w, h]) => {
        g.fillStyle = '#0f5a44'; g.beginPath(); g.moveTo(120, b - h); g.lineTo(120 + w, b); g.quadraticCurveTo(120, b + 26, 120 - w, b); g.fill();
        g.fillStyle = '#23845f'; g.beginPath(); g.moveTo(120, b - h); g.lineTo(120 - w, b); g.quadraticCurveTo(120 - w * .6, b + 10, 120 - w * .3, b + 12); g.fill();
        g.strokeStyle = '#ffc94d'; g.lineWidth = 5; g.beginPath(); g.moveTo(120 - w * .62, b - 34); g.quadraticCurveTo(120, b + 6, 120 + w * .7, b - 24); g.stroke();
        for (let i = 0; i < 5; i++) { g.fillStyle = ['#ff5a5a', '#fff8ef', '#ffc94d'][i % 3]; g.beginPath(); g.arc(120 + (i - 2) * w * .36, b - 6 - Math.abs(i - 2) * 5, 8, 0, 7); g.fill() }
      });
      g.fillStyle = '#ffe28a'; caminhoEstrela(g, 120, 50, 36); g.fill();
    })
  });

  // céu, lua, serras e chão: um painel mais largo que a tela, para inclinar e deslizar
  function criarFundo(l, a, hy) {
    const L = l * 1.7, A = a * 1.5, topo = a * .25, h = hy + topo, d = Math.min(1.5, devicePixelRatio || 1);
    const c = figura(Math.ceil(L * d), Math.ceil(A * d), g => {
      g.scale(d, d);
      const ceu = g.createLinearGradient(0, topo * .6, 0, h);
      ceu.addColorStop(0, '#0b1433'); ceu.addColorStop(.5, '#25306a'); ceu.addColorStop(.82, '#71507f'); ceu.addColorStop(1, '#d98275');
      g.fillStyle = ceu; g.fillRect(0, 0, L, h + 2);
      g.fillStyle = '#fff8ef';
      for (let i = 0; i < 130; i++) { g.globalAlpha = .3 + (i * 37 % 60) / 100; g.beginPath(); g.arc(i * 197.3 % L, (i * i * 13.7 + i * 61) % (h * .85), .6 + i % 4 * .4, 0, 7); g.fill() }
      g.globalAlpha = 1;
      const mx = L * .37, my = topo + hy * .36, r = l * .105;
      const halo = g.createRadialGradient(mx, my, r * .8, mx, my, r * 4.5); halo.addColorStop(0, '#ffe9b84d'); halo.addColorStop(.35, '#ffe0b01f'); halo.addColorStop(.7, '#ffe0b008'); halo.addColorStop(1, '#ffe9b800');
      g.fillStyle = halo; g.fillRect(0, 0, L, h);
      g.fillStyle = '#ffeec6'; g.beginPath(); g.arc(mx, my, r, 0, 7); g.fill();
      g.fillStyle = '#eccf9c'; [[-.3, -.2, .2], [.3, .25, .26], [.25, -.45, .12], [-.35, .45, .13]].forEach(([x, y, q]) => { g.beginPath(); g.arc(mx + x * r, my + y * r, q * r, 0, 7); g.fill() });
      const serra = (tom, alt, passo, fase) => { g.fillStyle = tom; g.beginPath(); g.moveTo(0, h + 2); for (let x = 0; x <= L + passo; x += passo) g.lineTo(x, h - alt * (.45 + .55 * Math.abs(Math.sin(x * .021 + fase)))); g.lineTo(L, h + 2); g.fill() };
      serra('#5b4a80', a * .1, l * .13, 1); serra('#664c7b', a * .055, l * .08, 4);
      const chao = g.createLinearGradient(0, h, 0, A);
      chao.addColorStop(0, '#8a6283'); chao.addColorStop(.1, '#6b6597'); chao.addColorStop(.32, '#6480b4'); chao.addColorStop(1, '#7f9cd0');
      g.fillStyle = chao; g.fillRect(0, h, L, A - h);
    });
    return { c, L, A, topo };
  }

  /* ---------- personagens (unidade: metro; origem na base) ---------- */
  function desenharTreno(g, t, inclina) {
    const forma = (c, f) => { g.fillStyle = c; g.beginPath(); f(); g.fill() };
    g.lineCap = 'round'; g.lineJoin = 'round';
    // esquis
    g.strokeStyle = '#8a5a14'; g.lineWidth = .2; g.beginPath(); g.moveTo(-1.05, -.55); g.lineTo(-1.2, .02); g.moveTo(1.05, -.55); g.lineTo(1.2, .02); g.stroke();
    g.strokeStyle = '#ffc94d'; g.lineWidth = .17; g.beginPath(); g.moveTo(-1.5, .02); g.quadraticCurveTo(-1.2, .2, -.95, .02); g.moveTo(.95, .02); g.quadraticCurveTo(1.2, .2, 1.5, .02); g.stroke();
    // presentes e saco, atrás do Noel
    g.save(); g.translate(-.85, -1.5); g.rotate(-.16); g.fillStyle = '#1c9468'; g.fillRect(-.42, -.62, .84, .9); g.fillStyle = '#ffc94d'; g.fillRect(-.08, -.62, .16, .9); g.fillRect(-.42, -.3, .84, .15); g.restore();
    g.save(); g.translate(.92, -1.45); g.rotate(.2); g.fillStyle = '#fff8ef'; g.fillRect(-.38, -.5, .76, .8); g.fillStyle = '#b3192a'; g.fillRect(-.08, -.5, .16, .8); g.restore();
    // Noel de costas
    g.save(); g.translate(0, -1.35); g.rotate(inclina * .35);
    forma('#8f1322', () => g.ellipse(.04, -.3, .72, .84, 0, 0, 7));
    forma('#d63345', () => g.ellipse(-.07, -.33, .62, .78, 0, 0, 7));
    g.strokeStyle = '#d63345'; g.lineWidth = .32; g.beginPath(); g.moveTo(-.5, -.62); g.lineTo(-.86, -.86 + Math.sin(t * 9) * .05); g.stroke();
    g.strokeStyle = '#a81a2c'; g.beginPath(); g.moveTo(.5, -.62); g.lineTo(.86, -.86 - Math.sin(t * 9) * .05); g.stroke();
    forma('#fff8ef', () => { g.arc(-.9, -.92, .17, 0, 7); g.arc(.9, -.92, .17, 0, 7) });
    forma('#fff8ef', () => g.ellipse(0, -1.18, .47, .42, 0, 0, 7));               // cabelo
    forma('#c22236', () => { g.moveTo(-.45, -1.32); g.quadraticCurveTo(-.3, -2.1, .3, -2.02); g.quadraticCurveTo(.68, -1.9, .84, -1.42 + Math.sin(t * 11) * .07); g.quadraticCurveTo(.5, -1.72, .45, -1.32) });
    forma('#fff8ef', () => g.ellipse(0, -1.33, .53, .16, 0, 0, 7));
    forma('#fff8ef', () => g.arc(.86, -1.36 + Math.sin(t * 11) * .07, .18, 0, 7));
    g.restore();
    // encosto do trenó, claro à esquerda (lua)
    const encosto = k => { g.moveTo(-1.32 * k, -1.5); g.quadraticCurveTo(-.7, -1.12, 0, -1.3); g.quadraticCurveTo(.7, -1.12, 1.32 * k, -1.5); g.quadraticCurveTo(1.5 * k, -.7, 1.02 * k, -.42); g.lineTo(-1.02 * k, -.42); g.quadraticCurveTo(-1.5 * k, -.7, -1.32 * k, -1.5) };
    forma('#7d0f1d', () => encosto(1));
    forma('#c5203a', () => { g.moveTo(-1.32, -1.5); g.quadraticCurveTo(-.7, -1.12, 0, -1.3); g.quadraticCurveTo(.4, -1.18, .62, -1.24); g.quadraticCurveTo(.85, -.7, .5, -.42); g.lineTo(-1.02, -.42); g.quadraticCurveTo(-1.5, -.7, -1.32, -1.5) });
    g.strokeStyle = '#ffc94d'; g.lineWidth = .11; g.beginPath(); encosto(1); g.stroke();
    g.fillStyle = '#ffc94d'; caminhoEstrela(g, 0, -.83, .27); g.fill();
    forma('#fff8ef', () => { g.ellipse(-1.28, -1.52, .24, .13, -.3, 0, 7); g.ellipse(1.28, -1.52, .24, .13, .3, 0, 7) });
  }
  function desenharRena(g, t, fase) {
    const p = Math.sin(t * 13 + fase);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#4c2a1d'; g.lineWidth = .15; g.beginPath();
    g.moveTo(-.22, -.5); g.lineTo(-.28, -.12 + p * .16); g.lineTo(-.2, .16 + p * .22); g.moveTo(.22, -.5); g.lineTo(.28, -.12 - p * .16); g.lineTo(.2, .16 - p * .22); g.stroke();
    g.strokeStyle = '#ecd2a2'; g.lineWidth = .08; g.beginPath();
    for (const s of [-1, 1]) { g.moveTo(s * .1, -1.5); g.quadraticCurveTo(s * .52, -1.65, s * .5, -2.12); g.moveTo(s * .4, -1.72); g.lineTo(s * .72, -1.94) }
    g.stroke();
    g.fillStyle = '#7a4a2e'; g.beginPath(); g.ellipse(0, -1.32, .2, .27, 0, 0, 7); g.ellipse(-.27, -1.42, .15, .07, .4, 0, 7); g.ellipse(.27, -1.42, .15, .07, -.4, 0, 7); g.fill();
    g.fillStyle = '#6a3d27'; g.beginPath(); g.ellipse(0, -.72, .42, .5, 0, 0, 7); g.fill();
    g.fillStyle = '#9a6440'; g.beginPath(); g.ellipse(-.09, -.76, .3, .41, 0, 0, 7); g.fill();
    g.strokeStyle = '#d63345'; g.lineWidth = .1; g.beginPath(); g.moveTo(-.4, -.88); g.quadraticCurveTo(0, -1.02, .4, -.88); g.stroke();
    g.fillStyle = '#fff8ef'; g.beginPath(); g.ellipse(0, -.72, .1, .17, 0, 0, 7); g.fill();
  }

  /* ---------- jogo ---------- */
  function montar(ctx) {
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const T = ctx.tela(), g = T.g, F = criarFiguras(), cidade = criarCidade(ctx.aleatorio);
    let fundo, hy, cx, f;                         // f: distância focal em px
    let inicioLista = 0;

    const voo = {                                 // estado
      x: 0, y: 17, alvoX: 0, alvoY: 17, vx: 0, vy: 0, d: -55, v: 15, turbo: 0, zonzo: 0, tremor: 0, giro: 0,
      seq: 0, presentes: [], modo: 'dedo', temGiro: false, largou: false, mira: null, espera: 0, tempo: 0, aneis: 0, entregas: 0, batidas: 0, cidade
    };
    T.c.voo = voo;                                // só leitura, para os testes
    let camX = 0, camY = 21.8;
    const X = (x, z) => cx + (x - camX) * f / z, Y = (y, z) => hy + (camY - y) * f / z;

    const medir = () => { hy = T.a * .37; cx = T.l / 2; fundo = criarFundo(Math.max(T.l, 1), Math.max(T.a, 1), hy) };
    T.aoMudar = medir; medir();

    /* --- textos e partículas --- */
    const textos = [], particulas = [];
    const dizer = (txt, c, x, y, tam = 26) => { if (textos.length > 5) textos.shift(); textos.push({ txt, c, x, y, tam, v: 1 }) };
    function faiscas(n, x, y, z, fig, forca, tam = .8) {
      for (let i = 0; i < n && particulas.length < 110; i++) {
        const q = Math.random() * 6.3, s = forca * (.4 + Math.random() * .6);
        particulas.push({ x, y, z, vx: Math.cos(q) * s, vy: Math.sin(q) * s + forca * .3, vz: 0, fig, tam: tam * (.5 + Math.random() * .7), v: 1, q: 1.2 + Math.random() });
      }
    }

    /* --- controle: inclinar --- */
    const giro = { cruX: 0, cruY: 0, x: 0, y: 0, zeroX: null, zeroY: 0, em: 0 };
    const est = document.createElement('style');
    est.textContent = `.vdt-modo{position:absolute;right:10px;top:10px;z-index:5;display:none;width:auto;min-height:44px;padding:4px;gap:2px;border-radius:99px;background:#0b1433cc;color:var(--neve);box-shadow:none;font-size:14px;line-height:1}
      .vdt-modo.on{display:flex}.vdt-modo span{padding:11px 13px;border-radius:99px}.vdt-modo .sim{background:var(--ouro);color:var(--tinta)}`;
    const botao = document.createElement('button');
    botao.className = 'vdt-modo'; botao.innerHTML = '<span>Inclinar</span><span>Dedo</span>'; botao.setAttribute('aria-label', 'Trocar entre inclinar e dedo');
    ctx.palco.append(est, botao);
    function mudarModo(m) {
      voo.modo = m; botao.classList.toggle('on', voo.temGiro);
      botao.children[0].className = m === 'giro' ? 'sim' : ''; botao.children[1].className = m === 'dedo' ? 'sim' : '';
    }
    const calibrar = () => { giro.zeroX = giro.em && performance.now() - giro.em < 400 ? giro.cruX : null; giro.zeroY = giro.cruY; giro.x = giro.y = 0 };
    ctx.evento(botao, 'pointerdown', e => e.stopPropagation());
    ctx.evento(botao, 'click', () => { mudarModo(voo.modo === 'giro' ? 'dedo' : 'giro'); calibrar(); ctx.som('toque') });
    ctx.evento(window, 'orientationchange', () => { giro.zeroX = null });
    ctx.evento(window, 'deviceorientation', e => {
      if (e.beta == null || e.gamma == null) return;
      // direção da gravidade no aparelho: não dá salto quando o celular está quase em pé
      const G = Math.PI / 180, b = e.beta * G, c = e.gamma * G, r = ((screen.orientation && screen.orientation.angle) || 0) * G;
      const ax = Math.cos(b) * Math.sin(c), ay = -Math.sin(b);
      const lx = ax * Math.cos(r) - ay * Math.sin(r), ly = ax * Math.sin(r) + ay * Math.cos(r);
      giro.cruX = Math.asin(limitar(lx, -1, 1)) / G;
      giro.cruY = Math.atan2(-ly, Math.cos(b) * Math.cos(c)) / G;
      giro.em = performance.now();
      if (!voo.largou) return;
      if (giro.zeroX === null) { giro.zeroX = giro.cruX; giro.zeroY = giro.cruY }
      if (!voo.temGiro) { voo.temGiro = true; mudarModo(voo.usouDedo ? 'dedo' : 'giro') }
      const curva = (v, cheio) => { const s = Math.sign(v), m = Math.max(0, Math.abs(v) - 3); return s * Math.min(1, m / cheio) };
      let dy = giro.cruY - giro.zeroY; if (dy > 180) dy -= 360; if (dy < -180) dy += 360;
      giro.x += (curva(giro.cruX - giro.zeroX, 19) - giro.x) * .35;
      giro.y += (curva(dy, 17) - giro.y) * .35;
    });
    voo.calibrar = calibrar;

    /* --- controle: dedo (arrasto pilota, toque curto solta presente) --- */
    const dedos = new Map();
    ctx.evento(ctx.palco, 'pointerdown', e => { if (ctx.rolando()) dedos.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, arrasta: false }) });
    ctx.evento(window, 'pointermove', e => {
      const p = dedos.get(e.pointerId); if (!p) return;
      if (!p.arrasta) {
        if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 16) return;
        p.arrasta = true; p.x = e.clientX; p.y = e.clientY; voo.usouDedo = true;
        if (voo.modo === 'giro') mudarModo('dedo');
        return;
      }
      voo.alvoX = limitar(voo.alvoX + (e.clientX - p.x) * 40 / Math.min(T.l, 520), -LIM_X, LIM_X);
      voo.alvoY = limitar(voo.alvoY - (e.clientY - p.y) * 27 / Math.min(T.l, 520), Y_MIN, Y_MAX);
      p.x = e.clientX; p.y = e.clientY;
    });
    ctx.evento(window, 'pointerup', e => { const p = dedos.get(e.pointerId); dedos.delete(e.pointerId); if (p && !p.arrasta && ctx.rolando()) soltar() });
    ctx.evento(window, 'pointercancel', e => dedos.delete(e.pointerId));

    /* --- regras --- */
    const topoChamine = c => c.h + c.r + 1.1, zChamine = c => c.z + c.p / 2 - 1.4;
    const tempoQueda = .45;
    function acharMira() {                        // chaminé acesa mais próxima, se alinhada
      const perto = voo.d + FUNDO + voo.v * tempoQueda - 4, longe = perto + 52;
      let melhor = null, menor = 5;
      for (let i = inicioLista; i < cidade.length && cidade[i].z < longe; i++) {
        const c = cidade[i]; if (!c.acesa || c.feita) continue;
        const z = zChamine(c), dx = Math.abs(c.x + c.chx - voo.x);
        if (z > perto && z < longe && dx < menor) { menor = dx; melhor = c }
      }
      return melhor;
    }
    function soltar() {
      if (voo.espera > 0) return;
      voo.espera = .28; ctx.som('arremesso'); ctx.vibrar(12);
      const c = voo.mira = acharMira(), z = voo.d + FUNDO;
      if (c) c.feita = true;
      voo.presentes.push({
        x0: voo.x, y0: voo.y + .5, z0: z, t: 0, casa: c, laco: LACOS[Math.random() * LACOS.length | 0],
        x1: c ? c.x + c.chx : voo.x + voo.vx * .2, y1: c ? topoChamine(c) : 0, z1: c ? zChamine(c) : z + voo.v * tempoQueda + 16
      });
    }
    function chegou(p) {
      if (p.casa) {
        voo.seq++; voo.entregas++; const n = 12 + Math.min(voo.seq >> 1, 5); ctx.somar(n);
        p.casa.festa = 1; dizer('+' + n, '#ffd866', X(p.x1, Math.max(8, p.z1 - voo.d)), Math.min(T.a - 120, Y(p.y1 + 2, Math.max(8, p.z1 - voo.d))), 32);
        faiscas(16, p.x1, p.y1, p.z1, F.estrela, 9, 1); ctx.som('ponto'); ctx.vibrar(30);
      } else {
        voo.seq = 0; faiscas(9, p.x1, .5, p.z1, F.luzBranca, 6, 1.6); ctx.som('neve');
        dizer('Na neve!', '#dfe8ff', X(p.x1, Math.max(8, p.z1 - voo.d)), Math.min(T.a - 130, Y(1, Math.max(8, p.z1 - voo.d))), 20);
      }
    }
    function passarAnel(o) {
      if (Math.hypot(o.x - voo.x, o.y - voo.y - .8) > RAIO_ANEL + .7) return;
      o.feito = true; voo.seq++; voo.aneis++; const n = 10 + Math.min(voo.seq >> 1, 5); ctx.somar(n);
      voo.turbo = Math.min(2.6, voo.turbo + 1.5); ctx.som('sino'); ctx.vibrar(25);
      dizer('+' + n + ' turbo!', '#fff8ef', X(voo.x, FUNDO), Y(voo.y + 3.6, FUNDO), 30);
      faiscas(14, o.x, o.y, o.z + 2, F.estrela, 8, .9);
    }
    const xDe = (o, t) => o.tipo === 'pipa' ? o.x + Math.sin(t * 1.1 + o.fase) * 1.8 : o.x;
    function bater(o, t) {
      if (voo.zonzo > 0) return;
      const dx = Math.abs(xDe(o, t) - voo.x), dy = o.y - (voo.y + 1);
      const pegou = o.tipo === 'torre' ? dx < 3.4 && voo.y < o.alt + 1 : o.tipo === 'pipa' ? Math.hypot(dx, dy) < 2.5 : Math.hypot(dx / 4.3, dy / 2.8) < 1;
      if (!pegou) return;
      voo.zonzo = 1.6; voo.turbo = 0; voo.v = VEL_BATIDA; voo.seq = 0; voo.tremor = 1; voo.batidas++;
      ctx.somar(-10); ctx.som('erro'); ctx.vibrar([70, 40, 90]);
      dizer('-10 ' + { torre: 'Torre!', pipa: 'Pipa!', nuvem: 'Trovão!' }[o.tipo], '#ff9d8f', X(voo.x, FUNDO), Y(voo.y + 3.6, FUNDO), 30);
      faiscas(14, voo.x, voo.y + 1, voo.d + FUNDO, F.luzBranca, 8, 1.3);
    }

    function simular(dt, t) {
      voo.tempo += dt;
      if (voo.largou && voo.modo === 'giro') {
        if (performance.now() - giro.em > 700) giro.x = giro.y = 0;   // sensor parou: não deriva
        voo.alvoX = limitar(voo.alvoX + giro.x * 19 * dt, -LIM_X, LIM_X);
        voo.alvoY = limitar(voo.alvoY + giro.y * 13 * dt, Y_MIN, Y_MAX);
      }
      const antesX = voo.x, antesY = voo.y, segue = 1 - Math.exp(-11 * dt);
      voo.x += (voo.alvoX - voo.x) * segue; voo.y += (voo.alvoY - voo.y) * segue;
      if (dt > 0) {
        const m = 1 - Math.exp(-9 * dt);
        voo.vx += ((voo.x - antesX) / dt - voo.vx) * m; voo.vy += ((voo.y - antesY) / dt - voo.vy) * m;
      }
      voo.giro = limitar(voo.vx * .028, -.5, .5);
      voo.turbo = Math.max(0, voo.turbo - dt); voo.zonzo = Math.max(0, voo.zonzo - dt); voo.espera = Math.max(0, voo.espera - dt); voo.tremor = Math.max(0, voo.tremor - dt * 2.4);
      const alvoV = !voo.largou ? 15 : voo.turbo > 0 ? VEL_TURBO : VEL;
      voo.v += (alvoV - voo.v) * (1 - Math.exp(-(voo.turbo > 0 ? 5 : 1.6) * dt));
      const antes = voo.d + FUNDO; voo.d += voo.v * dt; const agora = voo.d + FUNDO;

      while (inicioLista < cidade.length && cidade[inicioLista].z + 16 < voo.d) inicioLista++;
      if (ctx.rolando()) {
        for (let i = inicioLista; i < cidade.length && cidade[i].z < agora + 1; i++) {
          const o = cidade[i], z = o.tipo === 'torre' ? o.z + 1 : o.z;
          if (z <= antes || z > agora) continue;
          if (o.tipo === 'anel') passarAnel(o); else if (o.tipo === 'torre' || o.tipo === 'pipa' || o.tipo === 'nuvem') bater(o, t);
        }
        voo.mira = acharMira();
      }
      for (let i = voo.presentes.length - 1; i >= 0; i--) { const p = voo.presentes[i]; p.t += dt / tempoQueda; if (p.t >= 1) { voo.presentes.splice(i, 1); chegou(p) } }
      // rastro de estrelas do trenó
      if (particulas.length < 80 && Math.random() < dt * (voo.turbo > 0 ? 60 : 16)) particulas.push({ x: voo.x + (Math.random() < .5 ? -1.2 : 1.2), y: voo.y + .1, z: agora - .3, vx: (Math.random() - .5) * 2, vy: -1 - Math.random() * 2, vz: voo.v - 7, fig: F.estrela, tam: .3 + Math.random() * .3, v: 1, q: 1.8 });
      for (let i = particulas.length - 1; i >= 0; i--) { const p = particulas[i]; p.v -= dt * p.q; if (p.v <= 0) { particulas.splice(i, 1); continue } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 6 * dt }
      for (let i = textos.length - 1; i >= 0; i--) { textos[i].v -= dt * 1.05; textos[i].y -= 46 * dt; if (textos[i].v <= 0) textos.splice(i, 1) }

      camX = voo.x * .82; camY = 18 + (voo.y - 18) * .8 + ACIMA;
      const base = Math.min(T.l * 1.08, T.a * .72), alvoF = base * (voo.turbo > 0 && !calmo ? .84 : 1);
      f = f ? f + (alvoF - f) * (1 - Math.exp(-5 * dt)) : base;
    }

    /* --- desenho do mundo --- */
    function poligono(c, ...p) { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill() }
    function luz(fig, x, y, z, tam) { const s = tam * f / z; g.drawImage(fig, X(x, z) - s / 2, Y(y, z) - s / 2, s, s) }

    function desenharChao() {
      const perto = 5, longe = ALCANCE;
      // avenida central até a árvore do horizonte
      const av = (c, w) => poligono(c, X(-w, perto), Y(0, perto), X(-w, longe), Y(0, longe), X(w, longe), Y(0, longe), X(w, perto), Y(0, perto));
      av('#8794c4', 2.7); av('#5c5f93', 1.9);
      // ruas transversais: passam depressa e dão a velocidade
      for (let k = Math.ceil((voo.d + perto - 60) / FILEIRA); ; k++) {
        const z = 60 + k * FILEIRA - voo.d; if (z > longe) break; if (z < perto) continue;
        const y1 = Y(0, z), y2 = Y(0, z + 3.4);
        g.globalAlpha = limitar(1.2 - z / 190, 0, .8); g.fillStyle = '#5c5f93'; g.fillRect(-T.l * .3, y2, T.l * 1.6, Math.max(1, y1 - y2));
      }
      g.globalAlpha = 1;
    }

    function desenharCasa(o, z) {
      const zf = Math.max(z, 1.6), zb = z + o.p, zm = z + o.p / 2; if (zb < 2.5 || zm < 1.7) return;
      const e = X(o.x - o.w, zf), d = X(o.x + o.w, zf); if (Math.max(d, X(o.x + o.w, zb)) < -60 || Math.min(e, X(o.x - o.w, zb)) > T.l + 60) return;
      const y0 = Y(0, zf), yh = Y(o.h, zf); if (Y(o.h + o.r + 2, zb) > T.a + 40) return;
      const tom = tons[o.tom], cume = o.h + o.r, longe = z > 120;
      // oitão visível
      if (!longe && (camX < o.x - o.w || camX > o.x + o.w)) {
        const s = camX < o.x ? -o.w : o.w, xs = o.x + s;
        poligono(cor(s < 0 ? tom.clara : tom.escura, z), X(xs, zf), y0, X(xs, zf), yh, X(xs, zm), Y(cume, zm), X(xs, zb), Y(o.h, zb), X(xs, zb), Y(0, zb));
      }
      // frente
      g.fillStyle = cor(tom.frente, z); g.fillRect(e, yh, d - e, y0 - yh);
      const m = f / zf, vidro = cor(o.feita ? '#ffe79a' : '#ffc94d', z * .55), xo = X(o.x, zf);
      if (z > 1.6 && yh < T.a) {
        g.fillStyle = vidro;
        const jy = Y(o.h * .74, zf), ja = o.h * .34 * m;
        g.fillRect(xo - o.w * .72 * m, jy, 1.1 * m, ja); g.fillRect(xo + o.w * .72 * m - 1.1 * m, jy, 1.1 * m, ja);
        if (!longe) {
          g.fillStyle = cor('#4a1a22', z); g.fillRect(xo - .5 * m, Y(o.h * .68, zf), m, o.h * .68 * m);
          g.fillRect(xo - (o.w * .72 - .5) * m, jy, .1 * m, ja); g.fillRect(xo + (o.w * .72 - .6) * m, jy, .1 * m, ja);
        }
      }
      // telhado nevado: a água de trás, voltada para a lua, é a mais clara
      const b = .45, xe = o.x - o.w - b, xd = o.x + o.w + b, zi = Math.max(1.6, z - .5);
      if ((camY - cume) * o.p / 2 > zm * o.r) poligono(cor('#f1f5ff', z), X(xe, zm), Y(cume, zm), X(xd, zm), Y(cume, zm), X(xd, zb + .5), Y(o.h - .2, zb + .5), X(xe, zb + .5), Y(o.h - .2, zb + .5));
      const xa = X(xe, zi), xb = X(xd, zi), ya = Y(o.h - .2, zi), xc = X(xe, zm), xf = X(xd, zm), yc = Y(cume, zm);
      poligono(cor('#aebfe6', z), xa, ya, xc, yc, xf, yc, xb, ya);
      if (!longe) {
        poligono(cor('#d3def6', z), xa, ya, xc, yc, mistura(xc, xf, .42), yc, mistura(xa, xb, .24), ya);   // luar
        g.fillStyle = cor('#eef3ff', z); g.fillRect(xa, ya - .05 * m, xb - xa, .3 * m);                    // beiral
      }
      // chaminé
      const zc = z + o.p / 2 - 1.4; if (zc < 2) return;
      const mc = f / zc, larg = o.acesa ? .95 : .5, xh = X(o.x + o.chx, zc), topo = o.acesa ? topoChamine(o) : cume + .5, yt = Y(topo, zc), yb = Y(o.h + o.r * .55, zc);
      if (longe && !o.acesa) return;
      g.fillStyle = cor('#7c2b30', z); g.fillRect(xh - larg * mc, yt, larg * 2 * mc, yb - yt);
      g.fillStyle = cor('#b4523f', z); g.fillRect(xh - larg * mc, yt, larg * .7 * mc, yb - yt);
      const yfundo = Y(topo, zc + 1.5), kf = zc / (zc + 1.5), xfundo = X(o.x + o.chx, zc + 1.5);
      const boca = k => [xh - larg * k * mc, yt, xfundo - larg * k * mc * kf, yfundo, xfundo + larg * k * mc * kf, yfundo, xh + larg * k * mc, yt];
      poligono(cor('#fff8ef', z), ...boca(1.15)); g.fillStyle = cor('#fff8ef', z); g.fillRect(xh - larg * 1.15 * mc, yt, larg * 2.3 * mc, .28 * mc);
      poligono(o.acesa ? (o.feita ? '#5ad19a' : '#ffc94d') : cor('#33203c', z), ...boca(.72));
      if (o.acesa && !o.feita) {
        const alto = 11 * mc, lf = 3.6 * mc;
        g.globalAlpha = limitar((ALCANCE - z) / 60, 0, 1) * (.72 + Math.sin(voo.tempo * 6) * .14);
        g.drawImage(F.facho, xh - lf / 2, yt - alto, lf, alto); g.globalAlpha = 1;
        luz(F.luz, o.x + o.chx, topo, zc, 7);
      }
    }

    function desenharTorre(o, z) {
      const zf = Math.max(z, 1.6), zb = z + 4.6, w = 2.3; if (zb < 2.4) return;
      const m = f / zf, e = X(o.x - w, zf), d = X(o.x + w, zf), alt = o.alt - 6, yt = Y(alt, zf), y0 = Math.min(T.a + 60, Y(0, zf));
      if (camX < o.x - w) poligono(cor('#a99aa9', z), e, y0, e, yt, X(o.x - w, zb), Y(alt, zb), X(o.x - w, zb), y0);
      if (camX > o.x + w) poligono(cor('#3a2748', z), d, y0, d, yt, X(o.x + w, zb), Y(alt, zb), X(o.x + w, zb), y0);
      if (z < 1.6) return;
      g.fillStyle = cor('#7a5a72', z); g.fillRect(e, yt, d - e, y0 - yt);
      g.fillStyle = cor('#957389', z); g.fillRect(e, yt, (d - e) * .3, y0 - yt);
      const xo = X(o.x, zf), yr = Y(alt - 2.6, zf);
      g.fillStyle = cor('#ffc94d', z * .5); g.beginPath(); g.arc(xo, yr, 1.45 * m, 0, 7); g.fill();
      g.fillStyle = cor('#fff8ef', z * .5); g.beginPath(); g.arc(xo, yr, 1.15 * m, 0, 7); g.fill();
      g.strokeStyle = cor('#33110f', z * .5); g.lineWidth = Math.max(1, .18 * m); g.lineCap = 'round'; g.beginPath(); g.moveTo(xo, yr - .85 * m); g.lineTo(xo, yr); g.lineTo(xo + .5 * m, yr - .3 * m); g.stroke();
      g.fillStyle = cor('#ffc94d', z * .5);
      for (let y = alt - 7; y > 3; y -= 4.5) { const yj = Y(y, zf); if (yj < T.a) { g.fillRect(xo - 1.15 * m, yj, .75 * m, 1.7 * m); g.fillRect(xo + .4 * m, yj, .75 * m, 1.7 * m) } }
      // agulha vermelha com neve do lado da lua
      const zc = z + 2.3, xp = X(o.x, zc), yp = Y(o.alt, zc);
      poligono(cor('#7d0f1d', z), X(o.x - w - .4, zf), yt, xp, yp, X(o.x + w + .4, zf), yt);
      poligono(cor('#c5203a', z), X(o.x - w - .4, zf), yt, xp, yp, xo + .2 * m, yt);
      g.fillStyle = cor('#eef3ff', z); g.fillRect(X(o.x - w - .5, zf), yt - .2 * m, (w * 2 + 1) * m, .6 * m);
      luz(F.luzVermelha, o.x, o.alt, zc, 3.6 + Math.sin(voo.tempo * 8) * 1.4);
    }

    const sumir = z => z < FUNDO ? limitar((z - 6) / 5, 0, 1) : 1;   // o que já passou não tapa a tela
    function desenharPipa(o, z, t) {
      if (z < 6) return;
      g.globalAlpha = sumir(z);
      const x = xDe(o, t), m = f / z, px = X(x, z), py = Y(o.y, z), [c1, c2] = LACOS[o.cor], bal = Math.sin(t * 2.3 + o.fase) * .22;
      g.strokeStyle = '#fff8ef88'; g.lineWidth = Math.max(1, .05 * m); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(X(x + 1, z), Y(o.y * .4, z), X(o.x + 4, z), Y(0, z)); g.stroke();
      g.save(); g.translate(px, py); g.scale(m, m); g.rotate(bal);
      g.strokeStyle = '#fff8ef'; g.lineWidth = .1; g.beginPath(); g.moveTo(0, 1.9);
      for (let i = 1; i <= 8; i++) g.lineTo(Math.sin(t * 7 - i * .8) * .16 * i * .5, 1.9 + i * .4);
      g.stroke();
      for (let i = 2; i <= 8; i += 2) { const tx = Math.sin(t * 7 - i * .8) * .08 * i, ty = 1.9 + i * .4; poligono(i % 4 ? c1 : c2, tx - .38, ty - .2, tx + .38, ty + .2, tx + .38, ty - .2, tx - .38, ty + .2) }
      poligono('#33110f', 0, -2.15, 1.7, -.1, 0, 2.15, -1.7, -.1);
      poligono(c1, 0, -1.95, 0, 1.95, -1.52, -.1); poligono(c2, 0, -1.95, 1.52, -.1, 0, 1.95);
      poligono(c2, 0, -.95, 0, .8, -.72, -.1); poligono(c1, 0, -.95, .72, -.1, 0, .8);
      g.restore(); g.globalAlpha = 1;
    }

    function desenharNuvem(o, z, t) {
      if (z < 6) return;
      g.globalAlpha = sumir(z);
      const m = f / z, px = X(o.x, z), py = Y(o.y + Math.sin(t * 1.6 + o.fase) * .3, z), raio = Math.sin(t * 3 + o.fase) > .35;
      if (raio) { g.save(); g.translate(px, py + 1.7 * m); g.scale(m, m); poligono('#ffe28a', -.1, 0, -.9, 1.7, -.15, 1.6, -.7, 3.3, .95, 1.1, .15, 1.15, .7, 0); g.restore() }
      g.drawImage(F.nuvem, px - 4.6 * m, py - 3 * m, 9.2 * m, 5.8 * m); g.globalAlpha = 1;
    }

    function desenharAnel(o, z, t) {
      if (z < 2.5) return;
      const m = f / z, px = X(o.x, z), py = Y(o.y, z), R = RAIO_ANEL * m, some = z < FUNDO ? (z - 2.5) / (FUNDO - 2.5) : 1;
      g.globalAlpha = limitar((ALCANCE - z) / 50, 0, 1) * some;
      g.strokeStyle = o.feito ? '#5ad19a' : '#ffc94d'; g.lineWidth = Math.max(1.5, .2 * m); g.beginPath(); g.arc(px, py, R, 0, 7); g.stroke();
      const n = z > 130 ? 8 : 12, s = 1.75 * m, fig = o.feito ? F.estrelaFeita : F.estrela;
      for (let i = 0; i < n; i++) { const q = i / n * Math.PI * 2 + t * .8; g.drawImage(fig, px + Math.cos(q) * R - s / 2, py + Math.sin(q) * R - s / 2, s, s) }
      g.globalAlpha = 1;
    }

    function desenharItem(o, t) {
      const z = o.z - voo.d;
      switch (o.tipo) {
        case 'casa': return desenharCasa(o, z);
        case 'torre': return desenharTorre(o, z);
        case 'pipa': return desenharPipa(o, z, t);
        case 'nuvem': return desenharNuvem(o, z, t);
        case 'anel': return desenharAnel(o, z, t);
        case 'pinheiro': {
          if (z < 3) return; const a = o.alt * f / z, l = a * .73, x = X(o.x, z), y = Y(0, z);
          if (x + l < 0 || x - l > T.l || y - a > T.a) return;
          g.globalAlpha = limitar((ALCANCE - z) / 130, 0, 1); g.drawImage(F.pinheiro, x - l / 2, y - a, l, a); g.globalAlpha = 1; return;
        }
        case 'poste':
          if (z < 5) return;
          luz(F.luz, -2.9, 2.6, z, 3.2); luz(F.luz, 2.9, 2.6, z, 3.2);
      }
    }

    function desenharPresentes() {
      for (const p of voo.presentes) {
        const x = mistura(p.x0, p.x1, p.t), z = mistura(p.z0, p.z1, p.t) - voo.d, y = mistura(p.y0, p.y1, p.t * p.t) + Math.sin(p.t * Math.PI) * 1.4; if (z < 3) continue;
        const m = f / z * mistura(1, 1.7, p.t);
        g.save(); g.translate(X(x, z), Y(y, z)); g.scale(m, m); g.rotate(p.t * 7);
        g.fillStyle = '#33110f'; g.fillRect(-.62, -.62, 1.24, 1.24); g.fillStyle = p.laco[0]; g.fillRect(-.54, -.54, 1.08, 1.08); g.fillStyle = p.laco[1]; g.fillRect(-.12, -.54, .24, 1.08); g.fillRect(-.54, -.12, 1.08, .24);
        g.restore();
      }
    }

    function desenharComitiva(t) {
      const pisca = voo.zonzo > 0 && Math.sin(t * 38) > .2;
      const balanco = Math.sin(t * 3) * .12, tonto = voo.zonzo > .6 ? Math.sin(t * 20) * .12 : 0;
      const lugar = (dz, dy, dx) => { const z = FUNDO + dz, k = dz * .022; return { x: X(voo.x + voo.vx * k + dx, z), y: Y(voo.y + voo.vy * k + dy + balanco, z), m: f / z } };
      const pares = [lugar(8.5, 2.7, -.95), lugar(8.5, 2.7, .95), lugar(4.4, 1.35, -1.45), lugar(4.4, 1.35, 1.45)], base = lugar(0, 0, 0);
      g.globalAlpha = pisca ? .45 : 1;
      if (voo.turbo > 0) { g.globalAlpha = Math.min(.8, voo.turbo); const s = base.m * 7; g.drawImage(F.luz, base.x - s / 2, base.y - base.m - s / 2, s, s); g.globalAlpha = 1 }
      pares.forEach((p, i) => { g.save(); g.translate(p.x, p.y); g.rotate(voo.giro * .7); g.scale(p.m, p.m); desenharRena(g, t, i * 1.7); g.restore() });
      g.strokeStyle = '#ffc94d'; g.lineWidth = Math.max(1.2, base.m * .06); g.beginPath();
      pares.forEach((p, i) => { const s = i % 2 ? 1 : -1; g.moveTo(base.x + s * .88 * base.m, base.y - 2.25 * base.m); g.quadraticCurveTo((base.x + p.x) / 2 + s * 4, (base.y + p.y) / 2 - base.m * .9, p.x, p.y - .9 * p.m) });
      g.stroke();
      g.save(); g.translate(base.x, base.y); g.rotate(voo.giro + tonto); g.scale(base.m * .92, base.m * .92); desenharTreno(g, t, voo.giro); g.restore();
      g.globalAlpha = 1;
    }

    const flocos = Array.from({ length: 46 }, () => ({ x: Math.random() * 44 - 22, y: Math.random() * 34 - 17, z: Math.random() * 60 }));
    function desenharNeve(dt) {
      g.strokeStyle = '#ffffffb0'; g.lineCap = 'round'; g.lineWidth = 2; g.beginPath();
      const rastro = voo.v * (calmo ? .006 : voo.turbo > 0 ? .05 : .024);
      for (const n of flocos) {
        n.z -= voo.v * dt; n.y -= 1.5 * dt; if (n.z < 3) { n.z += 57; n.x = Math.random() * 44 - 22; n.y = Math.random() * 34 - 17 }
        const z2 = n.z + rastro; g.moveTo(cx + n.x * f / n.z, hy - n.y * f / n.z); g.lineTo(cx + n.x * f / z2, hy - n.y * f / z2 - .5);
      }
      g.stroke();
      if (voo.turbo > 0 && !calmo) {               // riscos de turbo nas bordas
        g.strokeStyle = '#ffe28a'; g.globalAlpha = Math.min(.6, voo.turbo); g.lineWidth = 3; g.beginPath();
        for (let i = 0; i < 18; i++) { const q = i * .349 + (i * 7 % 5) * .05, p = (voo.tempo * 2.2 + i * .37) % 1, r = T.a * (.32 + p * .5); g.moveTo(cx + Math.cos(q) * r, hy + Math.sin(q) * r); g.lineTo(cx + Math.cos(q) * r * 1.16, hy + Math.sin(q) * r * 1.16) }
        g.stroke(); g.globalAlpha = 1;
      }
    }

    function escrever(txt, x, y, tam, c, max = T.l - 24) {
      g.font = tam + 'px ' + TELA_FONTE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      const meia = Math.min(max, g.measureText(txt).width) / 2 + 8; x = limitar(x, meia, T.l - meia);
      g.lineWidth = tam * .24; g.strokeStyle = '#1a1233'; g.strokeText(txt, x, y, max); g.fillStyle = c; g.fillText(txt, x, y, max);
    }
    function desenharAvisos(t) {
      const c = voo.mira;
      if (c && !c.feita) {                         // alvo travado
        const z = zChamine(c) - voo.d, x = X(c.x + c.chx, z), y = Y(topoChamine(c), z), r = Math.max(20, 2.3 * f / z) + Math.sin(t * 12) * 3;
        if (z > 4 && y < T.a + 30) {
          g.strokeStyle = '#1a1233'; g.lineWidth = 8; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
          g.strokeStyle = '#fff8ef'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
          escrever('Toque!', x, Math.min(y + r + 18, T.a - 20), 22, '#fff8ef');
        }
      }
      if (voo.seq > 1) escrever('Sequência ' + voo.seq, 70, 32, 20, '#ffc94d');
      if (voo.passou < 7 || !voo.largou) {
        const giroOk = voo.temGiro ? voo.modo === 'giro' : !voo.largou && giro.em;
        const y = T.a - 118;
        g.globalAlpha = voo.largou ? limitar(7 - voo.passou, 0, 1) : 1;
        g.fillStyle = '#0b1433d9'; g.beginPath(); g.roundRect ? g.roundRect(cx - 160, y, 320, 76, 20) : g.rect(cx - 160, y, 320, 76); g.fill();
        g.font = '800 17px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = '#fff8ef'; g.fillText(giroOk ? 'Incline o celular para pilotar' : 'Arraste o dedo para pilotar', cx, y + 25, 300);
        g.fillStyle = '#ffc94d'; g.fillText('Toque para soltar presente', cx, y + 52, 300); g.globalAlpha = 1;
      }
      for (const p of textos) { g.globalAlpha = Math.min(1, p.v * 2.5); escrever(p.txt, p.x, p.y, Math.round(p.tam * (1 + Math.max(0, p.v - .85) * 2)), p.c) }
      g.globalAlpha = 1;
    }

    ctx.quadro((dt, t) => {
      if (!T.l || !T.a) return;
      if (voo.largou) voo.passou += dt;
      simular(dt, t);
      g.save();
      if (!calmo) {
        g.translate(cx, hy); g.rotate(-voo.giro * .2); g.translate(-cx, -hy);
        if (voo.tremor > 0) g.translate(Math.sin(t * 71) * 9 * voo.tremor, Math.cos(t * 83) * 7 * voo.tremor);
      }
      g.drawImage(fundo.c, (T.l - fundo.L) / 2 - camX * 1.6, -fundo.topo, fundo.L, fundo.A);
      const chegada = limitar(voo.d / 3300, 0, 1), aa = T.a * (.075 + chegada * .13), xa = cx - camX * f / 330;
      g.drawImage(F.luz, xa - aa * .9, hy - aa * 1.45, aa * 1.8, aa * 1.8); g.drawImage(F.arvore, xa - aa * .35, hy - aa * .96, aa * .7, aa);
      desenharChao();
      let i = inicioLista; while (i < cidade.length && cidade[i].z - voo.d < ALCANCE) i++;
      let trenoFeito = false;
      for (i--; i >= inicioLista; i--) {
        if (!trenoFeito && cidade[i].z - voo.d < FUNDO) { desenharPresentes(); desenharComitiva(t); trenoFeito = true }
        desenharItem(cidade[i], t);
      }
      if (!trenoFeito) { desenharPresentes(); desenharComitiva(t) }
      for (const p of particulas) { const z = p.z - voo.d; if (z < 2.5) continue; g.globalAlpha = Math.min(1, p.v * 1.6); luz(p.fig, p.x, p.y, z, p.tam) }
      g.globalAlpha = 1;
      desenharNeve(dt);
      g.restore();
      if (voo.tremor > .55) { g.globalAlpha = (voo.tremor - .55) * .8; g.fillStyle = '#ffb0a0'; g.fillRect(0, 0, T.l, T.a); g.globalAlpha = 1 }
      desenharAvisos(t);
    });

    voo.passou = 0;
    ctx.palco.vooLargar = () => {
      voo.largou = true; calibrar();
      ctx.depois(1000, () => { if (!voo.temGiro) mudarModo('dedo') });
    };
  }

  Natal.registrar({
    id: 'voo-do-treno', nome: 'Voo do trenó', resumo: 'Pilote sobre a cidade',
    regras: ['Incline o celular ou arraste o dedo.', 'Passe nos anéis e desvie dos perigos.', 'Toque para soltar presente na chaminé acesa.'],
    duracao: 75, movimento: true,
    montar, largar: ctx => ctx.palco.vooLargar()
  });
}
