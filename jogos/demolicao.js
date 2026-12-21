/* Demolição de Natal: um enfeite gigante balança no guindaste; um toque solta a bola na construção. */
{
  /* ---------- medidas do mundo (a tela é escalada para caber) ---------- */
  const LARG = 390, ALT_MIN = 600, U = 30;      // U = lado de um bloco comum
  const CENTRO = 284;                            // meio da construção
  const PIVO = { x: 128, alto: 352 }, CORDA = 126, ABERTURA = 1.02, RITMO = 2.75; // balanço
  const RAIO = 23, MASSA_BOLA = 16, IMPULSO = 1.55, VX_MIN = 340, G = 950;
  const PASSO = 1 / 120, VOLTAS = 9, FOLGA = .4;
  const META = .8, BOLAS = 3;
  const TINTA = '#33110f', NEVE = '#fff8ef', OURO = '#ffc94d', VERMELHO = '#d42a3c', VERDE = '#1b8a61';
  const TAU = Math.PI * 2;

  /* ---------- materiais ----------
     vida: quantas pancadas fortes aguenta; peso: densidade; cacos: cores das lascas */
  const MATERIAL = {
    b: { vida: 2, peso: 1, cacos: ['#c9803f', '#e2a463', NEVE] },          // biscoito
    v: { vida: 1, peso: .8, cacos: ['#c9803f', '#ffe08a', NEVE] },         // janela
    p: { vida: 2, peso: 1, cacos: ['#7a3b1f', NEVE, OURO] },               // porta
    c: { vida: 2, peso: .8, cacos: [VERMELHO, NEVE] },                     // bengala doce
    t: { vida: 2, peso: .8, cacos: [VERMELHO, NEVE, '#8f1322'] },          // telhado
    g: { vida: 4, peso: 1.5, cacos: ['#a9e4f5', '#e4f9ff', '#5fb8d8'] },   // gelo resistente
    n: { vida: 2, peso: .9, cacos: ['#ffffff', '#dbe9ee'] },               // neve
    x: { vida: 1, peso: .7, cacos: [VERMELHO, VERDE, OURO, NEVE] },        // presente
    m: { vida: 2, peso: 1.1, cacos: ['#4f8f8b', '#7fbdb4', OURO] },        // chapa da fábrica
    e: { vida: 3, peso: 1, cacos: ['#3c3a44', OURO] },                     // esteira
    k: { vida: 2, peso: 1, cacos: ['#b8473a', NEVE] },                     // chaminé
    s: { vida: 3, peso: .7, cacos: [VERDE, NEVE] },                        // cachecol
    h: { vida: 3, peso: .55, cacos: ['#ffffff', '#ff8a2b'] },              // cabeça de neve
    a: { vida: 2, peso: .6, cacos: ['#2d2a3a', VERMELHO] },                // cartola
    f: { vida: 1, peso: .8, cacos: [VERMELHO, OURO, '#ff8a2b'] },          // foguete explosivo
    o: { vida: 1, peso: 1.2, cacos: [OURO, '#fff0b0', '#d98e12'] }         // ouro
  };

  /* ---------- plantas: andares de baixo para cima, [altura, 'tipo+largura ...'], _ é vão ---------- */
  const PLANTAS = [
    { nome: 'Casa de biscoito', andares: [[1, 'b2 f1 b1 b2'], [1.5, 'b1 v1.2 p1.6 v1.2 b1'], [.55, 'c3 c3'], [1.1, 'b1.2 o1 f1 b1.2'], [.6, 't5'], [.8, 't3.6'], [.8, 't2'], [.9, 'k1']] },
    { nome: 'Castelo de gelo', andares: [[1, 'n1.2 n1.8 n1.8 n1.2'], [1.3, 'g1.2 n.9 p1.8 f.9 g1.2'], [.55, 'n3 n3'], [1.2, 'n1.2 _.8 o1 f1 _.8 n1.2'], [1.1, 'g1.2 _.8 n2 _.8 g1.2'], [.9, 't1.2 _.8 t2 _.8 t1.2']] },
    { nome: 'Torre de presentes', andares: [[1.4, 'x1.6 x1.8 x1.6'], [1.2, 'x1.3 f1 x1.5 x1'], [1.3, 'x1.5 x1.1 x1.5'], [1, 'x1.2 f1 x1.2'], [1.1, 'x1.6 x1.2'], [1, 'x1.4'], [.8, 'o.8']] },
    { nome: 'Fábrica abandonada', andares: [[1.1, 'm1.5 f1 m1 f1 m1.5'], [1.3, 'm1 v1.2 m1.6 v1.2 m1'], [.5, 'e3 e3'], [1.1, 'x1 m1 o1 x1 m1 x1'], [.5, 'e3 e3'], [1.1, 'k1 _.6 x1.2 f1 _.6 k1'], [1.1, 'k1 _3.4 k1']] },
    { nome: 'Bonecão de neve', andares: [[1, 'n1.6 n1.8 n1.6'], [1.1, 'n1.4 f1.4 n1.4 n1.4'], [1.1, 'n1.6 n1.8 n1.6'], [1.1, 'n1.3 o1.2 n1.3'], [.5, 's3.4'], [2, 'h2.6'], [.35, 'a3.2'], [1.1, 'a2']] }
  ];

  // sorteia a lista de construções logo no começo: igual em todos os celulares
  function sortearObras(sorte) {
    const obras = []; let ordem = [];
    for (let i = 0; i < 25; i++) {
      if (!ordem.length) { ordem = [0, 1, 2, 3, 4]; for (let k = 4; k > 0; k--) { const j = sorte() * (k + 1) | 0; [ordem[k], ordem[j]] = [ordem[j], ordem[k]] } }
      const planta = PLANTAS[ordem.pop()], espelhar = sorte() < .5, gelo = Math.min(.42, .05 * i), blocos = [];
      let pe = 0;
      planta.andares.forEach(([alto, texto]) => {
        const pecas = [...texto.matchAll(/([a-z_])([\d.]+)/g)].map(m => [m[1], +m[2]]); if (espelhar) pecas.reverse();
        let x = -pecas.reduce((s, p) => s + p[1], 0) / 2;
        pecas.forEach(([tipo, larg]) => {
          const a = sorte(), b = sorte();
          if (tipo !== '_') { if (a < gelo && 'bxnmv'.includes(tipo)) tipo = 'g'; blocos.push({ tipo, x: CENTRO + (x + larg / 2) * U, pe: (pe + alto / 2) * U, l: larg * U - .6, a: alto * U, jeito: b * 4 | 0 }) }
          x += larg;
        });
        pe += alto;
      });
      const extra = sorte() * blocos.length | 0; if (i > 1 && 'bxnmv'.includes(blocos[extra].tipo)) blocos[extra].tipo = 'o';
      obras.push({ nome: planta.nome, blocos, dureza: 1 + Math.min(.6, i * .05) });
    }
    return obras;
  }

  /* ---------- física: caixas giratórias com impulsos acumulados ---------- */
  const limitar = (v, a, b) => v < a ? a : v > b ? b : v;
  const CHAO = { im: 0, ii: 0, x: 0, y: 0, vx: 0, vy: 0, w: 0, chao: true };

  function eixos(b) { b.c = Math.cos(b.ang); b.s = Math.sin(b.ang) }

  // devolve {nx,ny,p:[{x,y,sep,id}]} com a normal de A para B, ou null
  function caixaCaixa(A, B) {
    const dx = B.x - A.x, dy = B.y - A.y;
    let melhor = -1e9, qual = -1;
    for (let i = 0; i < 4; i++) {
      const R = i < 2 ? A : B, O = i < 2 ? B : A, dir = i % 2;
      const nx = dir ? -R.s : R.c, ny = dir ? R.c : R.s;
      const proj = O.hl * Math.abs(O.c * nx + O.s * ny) + O.ha * Math.abs(-O.s * nx + O.c * ny);
      const sep = Math.abs(dx * nx + dy * ny) - (dir ? R.ha : R.hl) - proj;
      if (sep > 0) return null;
      if (sep > melhor + (qual < 0 ? 0 : .25)) { melhor = sep; qual = i } // histerese: não troca de face à toa
    }
    const daA = qual < 2, R = daA ? A : B, O = daA ? B : A, dir = qual % 2;
    let nx = dir ? -R.s : R.c, ny = dir ? R.c : R.s;
    if ((O.x - R.x) * nx + (O.y - R.y) * ny < 0) { nx = -nx; ny = -ny }
    const tx = -ny, ty = nx, meiaN = dir ? R.ha : R.hl, meiaT = dir ? R.hl : R.ha;
    // face do outro bloco mais voltada para a face de referência
    const ex = O.c * nx + O.s * ny, ey = -O.s * nx + O.c * ny;
    let fx, fy, ax, ay, face;
    if (Math.abs(ex) > Math.abs(ey)) { const k = ex > 0 ? -1 : 1; fx = O.c * k * O.hl; fy = O.s * k * O.hl; ax = -O.s * O.ha; ay = O.c * O.ha; face = k > 0 ? 0 : 1 }
    else { const k = ey > 0 ? -1 : 1; fx = -O.s * k * O.ha; fy = O.c * k * O.ha; ax = O.c * O.hl; ay = O.s * O.hl; face = k > 0 ? 2 : 3 }
    const px = O.x + fx - R.x, py = O.y + fy - R.y;
    const meio = px * tx + py * ty, meia = ax * tx + ay * ty;         // posição da aresta no eixo tangente
    let k0 = -1, k1 = 1;                                               // recorta a aresta nos lados da referência
    if (Math.abs(meia) > 1e-6) { const a = (-meiaT - meio) / meia, b = (meiaT - meio) / meia; k0 = Math.max(k0, Math.min(a, b)); k1 = Math.min(k1, Math.max(a, b)); if (k0 > k1) return null }
    else if (Math.abs(meio) > meiaT) return null;
    const p = [], base = qual * 8 + face * 2;
    for (let i = 0; i < 2; i++) {
      const k = i ? k1 : k0, x = px + ax * k, y = py + ay * k, sep = x * nx + y * ny - meiaN;
      if (sep <= FOLGA) p.push({ x: R.x + x, y: R.y + y, sep, id: base + i });
    }
    return p.length ? { nx: daA ? nx : -nx, ny: daA ? ny : -ny, p } : null;
  }

  function bolaCaixa(A, B) { // A é a bola
    const dx = A.x - B.x, dy = A.y - B.y, lx = dx * B.c + dy * B.s, ly = -dx * B.s + dy * B.c;
    let qx = limitar(lx, -B.hl, B.hl), qy = limitar(ly, -B.ha, B.ha), ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey), sep;
    if (d > A.r) return null;
    if (d < 1e-4) { // centro dentro do bloco: sai pelo lado mais perto
      if (B.hl - Math.abs(lx) < B.ha - Math.abs(ly)) { ex = lx < 0 ? -1 : 1; ey = 0; sep = -(B.hl - Math.abs(lx)) - A.r; qx = ex * B.hl } else { ey = ly < 0 ? -1 : 1; ex = 0; sep = -(B.ha - Math.abs(ly)) - A.r; qy = ey * B.ha }
    } else { ex /= d; ey /= d; sep = d - A.r }
    return { nx: -(ex * B.c - ey * B.s), ny: -(ex * B.s + ey * B.c), p: [{ x: B.x + qx * B.c - qy * B.s, y: B.y + qx * B.s + qy * B.c, sep, id: 0 }] };
  }

  // chão: A = CHAO, normal para cima
  function chaoCorpo(B, y0) {
    if (B.r) return B.y + B.r > y0 ? { nx: 0, ny: -1, p: [{ x: B.x, y: y0, sep: y0 - B.y - B.r, id: 0 }] } : null;
    if (B.y + B.alcance < y0 - FOLGA) return null;
    const p = [];
    for (let i = 0; i < 4; i++) {
      const lx = i & 1 ? B.hl : -B.hl, ly = i & 2 ? B.ha : -B.ha, x = B.x + lx * B.c - ly * B.s, y = B.y + lx * B.s + ly * B.c;
      if (y > y0 - FOLGA) p.push({ x, y, sep: y0 - y, id: i });
    }
    return p.length ? { nx: 0, ny: -1, p } : null;
  }

  function criarMundo(aoBater) {
    const M = { blocos: [], bolas: [], chao: 0, dormindo: true, quieto: 0, contatos: new Map(), acordar() { M.dormindo = false; M.quieto = 0 } };
    let num = 1;
    M.novoCorpo = o => { const b = Object.assign({ num: num++, ang: 0, vx: 0, vy: 0, w: 0, c: 1, s: 0 }, o); b.alcance = b.r || Math.hypot(b.hl, b.ha); return b };

    function juntar(novos, A, B, m) {
      const chave = A.chao ? B.num : A.num * 65536 + B.num, velho = M.contatos.get(chave);
      const k = { A, B, nx: m.nx, ny: m.ny, p: m.p, atrito: .62, quica: A.r || B.r ? .18 : 0 };
      if (!velho) { // primeira pancada entre os dois
        const q = m.p[0], vn = (B.vx - B.w * (q.y - B.y) - A.vx + A.w * (q.y - A.y)) * m.nx + (B.vy + B.w * (q.x - B.x) - A.vy - A.w * (q.x - A.x)) * m.ny;
        if (vn < -90) aoBater(A, B, -vn, q.x, q.y);
      }
      for (const q of m.p) {
        q.jn = q.jt = 0; const v = velho && velho.p.find(o => o.id === q.id); if (v) { q.jn = v.jn; q.jt = v.jt }
        q.ax = q.x - A.x; q.ay = q.y - A.y; q.bx = q.x - B.x; q.by = q.y - B.y;
        const an = q.ax * k.ny - q.ay * k.nx, bn = q.bx * k.ny - q.by * k.nx, at = q.ax * k.nx + q.ay * k.ny, bt = q.bx * k.nx + q.by * k.ny;
        q.mn = 1 / (A.im + B.im + A.ii * an * an + B.ii * bn * bn); q.mt = 1 / (A.im + B.im + A.ii * at * at + B.ii * bt * bt);
        const vn = (B.vx - B.w * q.by - A.vx + A.w * q.ay) * k.nx + (B.vy + B.w * q.bx - A.vy - A.w * q.ax) * k.ny;
        q.alvo = Math.min(110, .16 / PASSO * Math.max(0, -q.sep - FOLGA)); if (vn < -140) q.alvo = Math.max(q.alvo, -vn * k.quica);
      }
      novos.set(chave, k);
    }
    const empurra = (k, q, jx, jy) => { const { A, B } = k; A.vx -= jx * A.im; A.vy -= jy * A.im; A.w -= A.ii * (q.ax * jy - q.ay * jx); B.vx += jx * B.im; B.vy += jy * B.im; B.w += B.ii * (q.bx * jy - q.by * jx) };

    M.passo = () => {
      const h = PASSO, vivos = M.blocos, bolas = M.bolas;
      for (const b of bolas) { b.vy += G * h; b.w *= .995 }
      if (M.dormindo) { // construção parada: só acorda quando uma bola encosta
        for (const b of bolas) for (const o of vivos) if (Math.hypot(b.x - o.x, b.y - o.y) < b.r + o.alcance && bolaCaixa(b, o)) M.dormindo = false, M.quieto = 0;
      }
      if (!M.dormindo) for (const b of vivos) { b.vy += G * h; const v = Math.abs(b.vx) + Math.abs(b.vy - G * h), f = v < 14 && Math.abs(b.w) < .3 ? .96 : .9992; b.vx *= f; b.w *= f }
      const novos = new Map(), todos = M.dormindo ? bolas : bolas.concat(vivos), nb = bolas.length;
      for (const b of todos) { const m = chaoCorpo(b, M.chao); m && juntar(novos, CHAO, b, m) }
      if (!M.dormindo) for (let i = 0; i < todos.length; i++) {
        const A = todos[i];
        for (let j = i + 1; j < todos.length; j++) {
          const B = todos[j], s = A.alcance + B.alcance, dx = B.x - A.x, dy = B.y - A.y;
          if (dx > s || dx < -s || dy > s || dy < -s || dx * dx + dy * dy > s * s || B.r) continue;
          const m = i < nb ? bolaCaixa(A, B) : caixaCaixa(A, B); m && juntar(novos, A, B, m);
        }
      }
      M.contatos = novos; const ks = [...novos.values()];
      for (const k of ks) for (const q of k.p) if (q.jn) empurra(k, q, k.nx * q.jn - k.ny * q.jt, k.ny * q.jn + k.nx * q.jt);
      for (let n = 0; n < VOLTAS; n++) for (const k of ks) {
        const { A, B, nx, ny } = k;
        for (const q of k.p) {
          let vx = B.vx - B.w * q.by - A.vx + A.w * q.ay, vy = B.vy + B.w * q.bx - A.vy - A.w * q.ax;
          const jt = limitar(q.jt - (vx * -ny + vy * nx) * q.mt, -k.atrito * q.jn, k.atrito * q.jn), dt = jt - q.jt; q.jt = jt; empurra(k, q, -ny * dt, nx * dt);
          vx = B.vx - B.w * q.by - A.vx + A.w * q.ay; vy = B.vy + B.w * q.bx - A.vy - A.w * q.ax;
          const jn = Math.max(0, q.jn - (vx * nx + vy * ny - q.alvo) * q.mn), dn = jn - q.jn; q.jn = jn; empurra(k, q, nx * dn, ny * dn);
        }
      }
      let agito = 0;
      for (const b of todos) {
        b.vx = limitar(b.vx, -1100, 1100); b.vy = limitar(b.vy, -1100, 1100); b.w = limitar(b.w, -16, 16);
        b.x += b.vx * h; b.y += b.vy * h; b.ang += b.w * h; eixos(b);
        if (!b.r) agito = Math.max(agito, Math.abs(b.vx), Math.abs(b.vy), Math.abs(b.w) * 25);
      }
      if (!M.dormindo) { M.quieto = agito < 7 ? M.quieto + h : 0; if (M.quieto > .35 || !vivos.length) { M.dormindo = true; for (const b of vivos) b.vx = b.vy = b.w = 0 } }
    };
    return M;
  }

  /* ---------- pintura dos blocos (cada desenho é feito uma vez e guardado) ---------- */
  function caixa(g, x, y, l, a, r) { r = Math.min(r, l / 2, a / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + l, y, x + l, y + a, r); g.arcTo(x + l, y + a, x, y + a, r); g.arcTo(x, y + a, x, y, r); g.arcTo(x, y, x + l, y, r); g.closePath() }
  function bola(g, x, y, r, cor) { g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
  function estrela(g, x, y, r, pontas = 5, dentro = .48) { g.beginPath(); for (let i = 0; i < pontas * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pontas, q = i % 2 ? r * dentro : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } g.closePath() }
  function glace(g, l, a, alto, cor = NEVE) { // cobertura escorrida no topo do bloco
    const n = Math.max(2, Math.round(l / 13)), p = l / n; g.fillStyle = cor; g.beginPath(); g.moveTo(-l / 2, -a / 2); g.lineTo(l / 2, -a / 2); g.lineTo(l / 2, -a / 2 + alto);
    for (let i = n; i > 0; i--) { const x = -l / 2 + i * p; g.quadraticCurveTo(x - p / 2, -a / 2 + alto * (i % 2 ? 2.3 : 1.7), x - p, -a / 2 + alto) } g.closePath(); g.fill();
  }
  // fundo comum: sombra embaixo à direita, luz em cima à esquerda, depois o detalhe e o contorno grosso
  function peca(g, l, a, raio, cor, luz, sombra, detalhe) {
    g.save(); caixa(g, -l / 2, -a / 2, l, a, raio); g.fillStyle = sombra; g.fill(); g.clip();
    g.fillStyle = cor; caixa(g, -l / 2 - 6, -a / 2 - 6, l + 2.5, a + 2, raio + 3); g.fill();
    detalhe && detalhe();
    g.strokeStyle = luz; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-l / 2 + 4, a / 2 - 8); g.lineTo(-l / 2 + 4, -a / 2 + 4); g.lineTo(l / 2 - 9, -a / 2 + 4); g.stroke();
    g.restore(); caixa(g, -l / 2 + 1, -a / 2 + 1, l - 2, a - 2, raio); g.strokeStyle = TINTA; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
  }
  const PINTAR = {
    b: (g, l, a, j) => peca(g, l, a, 6, '#cf8744', '#eeb676', '#a35c28', () => { glace(g, l, a, 5); for (let i = 0; i < 3; i++) bola(g, (i - 1) * l * .3, a * .28 + (i % 2) * 2, 2.6, [VERMELHO, VERDE, OURO][(i + j) % 3]) }),
    v: (g, l, a) => peca(g, l, a, 6, '#cf8744', '#eeb676', '#a35c28', () => {
      const x = l * .56, y = a * .62; caixa(g, -x / 2, -y / 2, x, y, 5); g.fillStyle = '#ffdf7e'; g.fill(); g.fillStyle = '#fff3c4'; g.beginPath(); g.moveTo(-x / 2, y / 2); g.lineTo(-x / 2, -y / 2); g.lineTo(x / 3, -y / 2); g.fill();
      g.strokeStyle = NEVE; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -y / 2); g.lineTo(0, y / 2); g.moveTo(-x / 2, 0); g.lineTo(x / 2, 0); g.stroke(); caixa(g, -x / 2, -y / 2, x, y, 5); g.lineWidth = 3.5; g.stroke() }),
    p: (g, l, a) => peca(g, l, a, 6, '#cf8744', '#eeb676', '#a35c28', () => {
      const x = l * .62, y = a * .84; g.beginPath(); g.moveTo(-x / 2, a / 2); g.lineTo(-x / 2, a / 2 - y * .55); g.quadraticCurveTo(0, a / 2 - y * 1.35, x / 2, a / 2 - y * .55); g.lineTo(x / 2, a / 2); g.closePath(); g.fillStyle = '#7a3b1f'; g.fill(); g.strokeStyle = NEVE; g.lineWidth = 3.5; g.stroke(); bola(g, x * .28, a * .2, 3, OURO) }),
    c: (g, l, a) => peca(g, l, a, 7, NEVE, '#ffffff', '#e2c4c0', () => { g.fillStyle = VERMELHO; for (let x = -l / 2 - a; x < l / 2; x += 18) { g.beginPath(); g.moveTo(x, a / 2); g.lineTo(x + 9, a / 2); g.lineTo(x + 9 + a, -a / 2); g.lineTo(x + a, -a / 2); g.fill() } }),
    t: (g, l, a) => peca(g, l, a, 8, VERMELHO, '#ffffff', '#8f1322', () => { g.strokeStyle = '#a01a2a'; g.lineWidth = 2; for (let x = -l / 2 + 9; x < l / 2; x += 18) { g.beginPath(); g.arc(x, a * .12, 8, 0, Math.PI); g.stroke() } glace(g, l, a, 6) }),
    g: (g, l, a) => peca(g, l, a, 5, '#8fd6ee', '#ffffff', '#4a9fc4', () => { g.strokeStyle = '#e9fbff'; g.lineWidth = 4; g.beginPath(); g.moveTo(-l * .22, a * .3); g.lineTo(l * .12, -a * .22); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.moveTo(l * .02, a * .3); g.lineTo(l * .24, -a * .06); g.stroke(); g.strokeStyle = '#4a9fc4'; g.lineWidth = 2; caixa(g, -l / 2 + 6, -a / 2 + 6, l - 12, a - 12, 3); g.stroke() }),
    n: (g, l, a, j) => peca(g, l, a, 11, '#f4f8f8', '#ffffff', '#b6d0db', () => { g.strokeStyle = '#cddfe6'; g.lineWidth = 2.5; g.beginPath(); g.arc(l * (j - 1.5) * .12, a * .1, a * .2, .3, 2.2); g.stroke() }),
    x: (g, l, a, j) => { const [c, luz, s, fita] = [[VERMELHO, '#ff7a80', '#8f1322', OURO], [VERDE, '#5fcf9f', '#0d5a3d', NEVE], ['#f3d9b0', '#fff6df', '#c99c62', VERMELHO], ['#3f86b5', '#8fcbee', '#245a80', OURO]][j];
      peca(g, l, a, 5, c, luz, s, () => { g.fillStyle = fita; g.fillRect(-4, -a / 2, 8, a); g.fillRect(-l / 2, -a * .06, l, 7);
        g.lineWidth = 2; g.strokeStyle = TINTA; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 7, -a / 2 + 8, 7, 4.5, k * .4, 0, TAU); g.fill(); g.stroke() } bola(g, 0, -a / 2 + 8.5, 3.2, fita) }) },
    m: (g, l, a, j) => peca(g, l, a, 4, '#5f9f98', '#a8dbd2', '#36706c', () => { for (const x of [-1, 1]) for (const y of [-1, 1]) bola(g, x * (l / 2 - 8), y * (a / 2 - 8), 2.2, '#28504e'); if (j < 2) { g.fillStyle = '#b8683c'; g.beginPath(); g.ellipse(l * .2, a * .24, l * .2, a * .13, .3, 0, TAU); g.fill() } else { g.strokeStyle = '#36706c'; g.lineWidth = 3; g.beginPath(); g.moveTo(-l * .25, a * .2); g.lineTo(l * .25, a * .2); g.stroke() } }),
    e: (g, l, a) => peca(g, l, a, 7, '#4a4754', '#8a8798', '#2c2a34', () => { for (let x = -l / 2 + 9; x < l / 2 - 4; x += 14.5) { bola(g, x, 1, 4.4, OURO); bola(g, x, 1, 1.8, '#2c2a34') } }),
    k: (g, l, a) => peca(g, l, a, 4, '#c25243', '#f08a72', '#8c3227', () => { g.strokeStyle = '#8c3227'; g.lineWidth = 2; g.beginPath(); for (const y of [.02, .27]) { g.moveTo(-l / 2, a * y); g.lineTo(l / 2, a * y) } g.moveTo(0, a * .02); g.lineTo(0, a * .27); g.moveTo(-l * .25, a * .27); g.lineTo(-l * .25, a / 2); g.moveTo(l * .25, a * .27); g.lineTo(l * .25, a / 2); g.stroke(); glace(g, l, a, 6) }),
    s: (g, l, a) => peca(g, l, a, 7, VERDE, '#5fcf9f', '#0d5a3d', () => { g.fillStyle = NEVE; for (let x = -l / 2 + 10; x < l / 2; x += 22) g.fillRect(x, -a / 2, 7, a) }),
    h: (g, l, a) => peca(g, l, a, 26, '#f4f8f8', '#ffffff', '#b6d0db', () => { g.fillStyle = '#ff8a2b'; g.strokeStyle = TINTA; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-4, a * .02); g.lineTo(-34, a * .13); g.lineTo(-2, a * .2); g.closePath(); g.fill(); g.stroke(); bola(g, l * .32, a * .14, 6, '#ffb9ae') }),
    a: (g, l, a) => peca(g, l, a, 4, '#3b3748', '#7a758e', '#211e2b', () => { if (a > 20) { g.fillStyle = VERMELHO; g.fillRect(-l / 2, a / 2 - 13, l, 8) } }),
    f: (g, l, a) => peca(g, l, a, 7, '#ee3b2f', '#ff9a80', '#9c1a1a', () => { g.fillStyle = TINTA; g.fillRect(-l / 2, -a / 2, l, 5); g.fillRect(-l / 2, a / 2 - 5, l, 5); const r = Math.min(l, a) * .4; estrela(g, 0, 0, r, 8, .6); g.fillStyle = OURO; g.fill(); g.strokeStyle = TINTA; g.lineWidth = 2; g.stroke(); estrela(g, 0, 0, r * .5, 8, .6); g.fillStyle = '#fff6df'; g.fill() }),
    o: (g, l, a) => peca(g, l, a, 6, OURO, '#fffbe0', '#c77f12', () => { estrela(g, 0, 1, Math.min(l, a) * .32); g.fillStyle = '#fff6cf'; g.fill(); g.strokeStyle = '#c77f12'; g.lineWidth = 2; g.stroke() })
  };

  Natal.registrar({
    id: 'demolicao', nome: 'Demolição de Natal', resumo: 'Solte a bola na hora',
    regras: ['Toque para soltar a bola gigante.', 'Derrube quase tudo com até 3 bolas.', 'Com uma bola só, você manda uma nevasca!'],
    duracao: 75,
    montar(ctx) {
      const v = ctx.tela(), g = v.g, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const obras = sortearObras(ctx.aleatorio), sorteio = (a, b) => a + Math.random() * (b - a);
      let esc = 1, margem = 0, alto = ALT_MIN, pivoY = 0, fundo = null, desenhos = new Map();
      let tempo = 0, sobra = 0, freio = 0, tremor = 0, molaMastro = 0, molaPoste = 0, clarao = 0;
      let obraN = -1, obra, total = 1, caidos = 0, bolasRestam = BOLAS, usadas = 0, recarga = 0, entrada = 0, festa = 0, espera = 0, bateu = false;
      let corrente = 0, correnteT = 0, jogou = false, ultimaNevasca = -99, barra = 0;
      let nevasca = { ate: 0, nome: '' };
      const particulas = [], palavras = [], ondas = [], ultimoSom = {};
      const flocos = Array.from({ length: 70 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: i % 5 ? sorteio(3, 8) : sorteio(12, 20), v: sorteio(.5, 1.1), f: sorteio(0, 6) }));

      const mundo = criarMundo(bateram);
      const estado = ctx.palco._demolicao = { mundo, get obra() { return obraN }, get caidos() { return caidos }, get total() { return total }, get bolas() { return bolasRestam }, get usadas() { return usadas }, get pronta() { return pronta() }, get nevasca() { return nevasca.ate > tempo ? nevasca.nome : '' }, get enviada() { return ultimaNevasca }, tempo: () => tempo, pendulo, mandarNevasca, obras };

      /* ----- utilidades ----- */
      function tocar(nome, pausa = .07) { if (tempo - (ultimoSom[nome] ?? -9) < pausa) return; ultimoSom[nome] = tempo; ctx.som(nome) }
      function tremer(n) { if (!calmo) tremor = Math.min(13, Math.max(tremor, n)) }
      const letra = px => `400 ${Math.max(px, 13.5 / esc)}px "Lilita One", Nunito, sans-serif`;
      function palavra(txt, x, y, tam, cor = OURO, dur = .95) { if (tam > 38) for (const p of palavras) if (p.tam > 38) p.t = Math.max(p.t, p.dur - .12); if (palavras.length > 14) palavras.shift(); palavras.push({ txt, x, y, tam, cor, dur, t: 0, giro: sorteio(-.08, .08) }) }
      function lascas(x, y, cores, n, forca) { for (let i = 0; i < n && particulas.length < 170; i++) { const a = sorteio(0, TAU), q = sorteio(.3, 1) * forca; particulas.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - forca * .45, r: sorteio(3, 6.5), ang: a, w: sorteio(-9, 9), t: 0, dur: sorteio(.5, .95), cor: cores[i % cores.length], po: false }) } }
      function poeira(x, y, n, forca) { for (let i = 0; i < n && particulas.length < 170; i++) { const a = sorteio(0, TAU); particulas.push({ x, y, vx: Math.cos(a) * forca * Math.random(), vy: Math.sin(a) * forca * .5 * Math.random() - 25, r: sorteio(7, 14), ang: 0, w: 0, t: 0, dur: sorteio(.4, .75), cor: i % 2 ? '#ffffff' : '#ffe9df', po: true }) } }

      /* ----- partida ----- */
      function novaObra() {
        obra = obras[++obraN % obras.length]; mundo.contatos.clear(); mundo.bolas = []; mundo.dormindo = true;
        mundo.blocos = obra.blocos.map((q, i) => { const m = MATERIAL[q.tipo], massa = q.l * q.a / 900 * m.peso * obra.dureza;
          return mundo.novoCorpo({ tipo: q.tipo, jeito: q.jeito, x: q.x, y: mundo.chao - q.pe, x0: q.x, y0: mundo.chao - q.pe, hl: q.l / 2, ha: q.a / 2, im: 1 / massa, ii: 12 / (massa * (q.l * q.l + q.a * q.a)), vida: m.vida, dano: 0, mola: 0, molaV: 0, pavio: 0, caiu: false, some: 0, idade: 0, olhos: q.tipo === 'h' || (!'fovpcetsak'.includes(q.tipo) && q.l > 27 && q.a > 27 && (i + q.jeito) % 2 === 0) }) });
        total = mundo.blocos.length; caidos = 0; usadas = 0; bolasRestam = BOLAS; espera = 0; bateu = false; entrada = 0; festa = 0; barra = 0; recarga = Math.min(recarga, .25);
      }
      function pronta() { return bolasRestam > 0 && recarga <= 0 && !festa }
      function pendulo() { // posição e velocidade da bola presa
        const fase = tempo * RITMO, a = -ABERTURA * Math.cos(fase), w = ABERTURA * RITMO * Math.sin(fase) * IMPULSO;
        // perto das pontas o balanço quase para: um mínimo de velocidade evita que a bola caia sem graça
        const vx = Math.cos(a) * CORDA * w, lado = w >= 0 ? 1 : -1;
        return { x: PIVO.x + Math.sin(a) * CORDA, y: pivoY + Math.cos(a) * CORDA, vx: lado * Math.max(VX_MIN, Math.abs(vx)), vy: -Math.sin(a) * CORDA * w, ang: -a };
      }
      function soltar() {
        if (!ctx.rolando() || ctx.restante() <= 0 || !pronta()) return;
        const p = pendulo(); jogou = true; bolasRestam--; usadas++; recarga = .75; espera = 0; bateu = false;
        mundo.bolas.push(mundo.novoCorpo({ r: RAIO, x: p.x, y: p.y, vx: p.vx, vy: p.vy, ang: p.ang, w: 3, im: 1 / MASSA_BOLA, ii: 2 / (MASSA_BOLA * RAIO * RAIO), idade: 0, toque: 0, mola: 0, molaV: 5 }));
        ctx.som('arremesso'); ctx.vibrar(15); lascas(p.x, p.y - RAIO, [OURO, NEVE], 5, 110);
      }

      // o mundo avisa cada primeira pancada; aqui viram dano, som e poeira
      function bateram(A, B, forca, x, y) {
        const daBola = A.r || B.r;
        if (daBola) {
          const bolaC = A.r ? A : B, outro = A.r ? B : A; bolaC.molaV = Math.min(9, forca / 50);
          if (outro.chao) { if (forca > 160) { poeira(x, y, 5, 90); tocar('neve', .15) } if (!bolaC.toque) bolaC.toque = tempo; return }
          if (!bolaC.toque) { // primeira batida da bola: o grande momento
            bolaC.toque = tempo; tremer(4 + forca / 90); if (!calmo) freio = .045; ctx.vibrar(35); tocar('neve', 0); palavra('CRAC!', Math.min(x + 10, 300), y - 46, 34, NEVE, .7); poeira(x, y, 8, 170);
          }
          bateu = true; machucar(outro, forca > 420 ? 2 : forca > 200 ? 1 : 0, x, y);
          return;
        }
        for (const b of [A, B]) if (!b.chao) { b.molaV = Math.max(b.molaV, Math.min(6, forca / 55)); if (forca > 330) machucar(b, 1, x, y) }
        if (forca > 170) { tocar('madeira', .06); poeira(x, y, 2, 70) }
      }
      function machucar(b, dano, x, y) {
        if (!dano || b.fora) return; b.molaV = 6;
        if (b.tipo === 'f') { if (!b.pavio) b.pavio = .07; return }
        b.dano += dano; lascas(x, y, MATERIAL[b.tipo].cacos, 3, 130); tocar('madeira', .05);
        if (b.dano >= b.vida) quebrar(b);
      }
      function contar(b) { // um bloco derrubado: pontos com multiplicador da reação em cadeia
        if (b.caiu) return; b.caiu = true; b.some = sorteio(1, 1.9); caidos++;
        corrente = correnteT > 0 ? corrente + 1 : 1; correnteT = .7;
        const vezes = corrente > 14 ? 3 : corrente > 6 ? 2 : 1, n = (b.tipo === 'o' ? 12 : 2) * vezes; ctx.somar(n);
        if (corrente === 7 || corrente === 15) { palavra('CADEIA x' + vezes, 250, mundo.chao - 285, 30, OURO); tocar('ponto', .1) }
        if (b.tipo === 'o') { palavra('+' + n, b.x, b.y - 20, 30, OURO); tocar('sino', .2); lascas(b.x, b.y, [OURO, '#fff6cf'], 9, 190) } else if (caidos % 2) palavra('+' + n, b.x, b.y - 14, 19, NEVE, .6);
      }
      function quebrar(b) {
        if (b.fora) return; contar(b); b.fora = true; mundo.acordar();
        lascas(b.x, b.y, MATERIAL[b.tipo].cacos, 8, 210); poeira(b.x, b.y, 3, 90); tocar('madeira', .05);
      }
      function explodir(b) {
        if (b.fora) return; contar(b); b.fora = true; mundo.acordar();
        const ALCANCE = 92; ondas.push({ x: b.x, y: b.y, t: 0, r: ALCANCE }); clarao = calmo ? 0 : .12; tremer(10); ctx.vibrar([45, 25, 60]); tocar('neve', .05); tocar('motor', .1);
        palavra('BUM!', b.x, b.y - 24, 36, '#ff9a3d', .75); lascas(b.x, b.y, MATERIAL.f.cacos, 16, 330); poeira(b.x, b.y, 8, 210);
        for (const o of [...mundo.blocos, ...mundo.bolas]) {
          if (o === b || o.fora) continue; const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1; if (d > ALCANCE) continue;
          const q = 1 - d / ALCANCE, im = Math.min(1.4, o.im), f = 620 * (.25 + q) * im; o.vx += dx / d * f; o.vy += dy / d * f - 130 * im; o.w += sorteio(-5, 5) * im; o.molaV = 7;
          if (o.r) continue; if (o.tipo === 'f') { if (!o.pavio) o.pavio = sorteio(.1, .2) } else if (d < ALCANCE * .62) machucar(o, 2, o.x, o.y);
        }
      }
      function mandarNevasca() { // no máximo uma a cada 8 s, para alguém do outro time
        if (ctx.solo || tempo - ultimaNevasca < 8) return false;
        const alvos = ctx.jogadores().filter(j => j.on && j.time !== ctx.eu.time); if (!alvos.length) return false;
        const alvo = alvos[Math.random() * alvos.length | 0]; ultimaNevasca = tempo; ctx.enviar('nevasca', 1, alvo.uid);
        palavra('Nevasca para ' + alvo.nome + '!', LARG / 2, mundo.chao - 20, 24, '#bff0ff', 1.7); return true;
      }
      ctx.ouvir('nevasca', (_, quem) => { if (!quem || !ctx.rolando()) return; nevasca = { ate: tempo + 3, nome: quem.nome }; ctx.som('neve'); ctx.vibrar(60) });

      function concluir(ganhou) {
        festa = ganhou ? 1.15 : .75;
        if (!ganhou) { palavra('QUASE!', LARG / 2 + 20, mundo.chao - 200, 46, NEVE, 1); ctx.som('erro'); return }
        const so = usadas === 1; ctx.somar(so ? 40 : 15 + bolasRestam * 5); tremer(9); ctx.vibrar([40, 30, 90]); ctx.som('vitoria');
        palavra('DESABOU!', LARG / 2, mundo.chao - 235, 58, OURO, 1.25); if (so) { palavra('Com UMA bola! +40', LARG / 2, mundo.chao - 188, 26, NEVE, 1.4); mandarNevasca() }
        mundo.blocos.forEach((b, i) => { contar(b); b.some = .1 + i * .035; b.vy -= 160; b.vx += sorteio(-90, 90); b.w += sorteio(-4, 4); b.festa = true }); mundo.acordar();
      }

      function regras(dt) {
        recarga = Math.max(0, recarga - dt); correnteT -= dt; entrada += dt; molaMastro *= Math.pow(.02, dt); molaPoste *= Math.pow(.02, dt);
        for (const b of mundo.blocos) {
          if (b.pavio) { b.pavio -= dt; if (b.pavio <= 0) { b.pavio = 0; explodir(b) } }
          if (b.fora) continue;
          if (!b.caiu && (Math.abs(b.x - b.x0) > 20 || Math.abs(b.y - b.y0) > 17 || Math.abs(b.ang) > .8)) contar(b);
          if (b.x > LARG + 45 || b.x < -45) { contar(b); b.fora = true; continue }
          if (b.caiu) { b.idade += dt; if (b.festa || b.idade > 3 || Math.abs(b.vx) + Math.abs(b.vy) < 70) b.some -= dt; if (b.some <= 0) { b.fora = true; mundo.acordar(); poeira(b.x, b.y, 4, 80); lascas(b.x, b.y, MATERIAL[b.tipo].cacos, 3, 120); tocar('toque', .08) } }
        }
        if (mundo.blocos.some(b => b.fora)) mundo.blocos = mundo.blocos.filter(b => !b.fora);
        for (const b of mundo.bolas) {
          b.idade += dt; if (b.x < RAIO + 14 && b.vx < 0) { b.vx = -b.vx; b.molaV = 7; molaMastro = 1; tocar('sino', .2); palavra('BOING!', 80, b.y - 34, 24, NEVE, .6) }
          if (b.x > LARG - RAIO - 8 && b.vx > 0) { b.vx = -b.vx * .75; b.molaV = 7; molaPoste = 1; tocar('sino', .2); palavra('BOING!', 320, b.y - 34, 24, NEVE, .6) } // a bengala gigante devolve a bola
          const v = Math.hypot(b.vx, b.vy); b.fora = b.x > LARG + 60 || b.x < -60 || (b.toque && (tempo - b.toque > 2.4 || (v < 40 && tempo - b.toque > .7))) || b.idade > 6; if (b.fora && b.x < LARG + 20) { poeira(b.x, b.y, 7, 120); lascas(b.x, b.y, [VERMELHO, OURO, '#ff7a80'], 8, 170) }
        }
        mundo.bolas = mundo.bolas.filter(b => !b.fora);
        if (festa) { festa -= dt; if (festa <= 0) novaObra(); return }
        if (caidos / total >= META) concluir(true);
        else if (!bolasRestam && !mundo.bolas.length) { espera += dt; if ((mundo.dormindo && espera > .35 && !mundo.blocos.some(b => b.caiu)) || espera > 3) concluir(false) }
      }

      function animar(dt) { // molas de amassar, partículas e palavras
        for (const l of [mundo.blocos, mundo.bolas]) for (const b of l) if (b.mola || b.molaV) { b.molaV += (-420 * b.mola - 13 * b.molaV) * dt; b.mola = limitar(b.mola + b.molaV * dt, -.28, .28); if (Math.abs(b.mola) < .003 && Math.abs(b.molaV) < .05) b.mola = b.molaV = 0 }
        for (const p of particulas) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.po) { p.vx *= .94; p.vy *= .94 } else { p.vy += 640 * dt; p.ang += p.w * dt; if (p.y > mundo.chao - 3 && p.vy > 0) { p.vy *= -.35; p.vx *= .6 } } }
        for (const l of [particulas, palavras]) { for (const p of l) if (l === palavras) p.t += dt; let n = 0; for (const p of l) if (p.t < p.dur) l[n++] = p; l.length = n }
        for (const o of ondas) o.t += dt; while (ondas.length && ondas[0].t > .35) ondas.shift();
        tremor *= Math.pow(.004, dt); if (tremor < .2) tremor = 0; clarao = Math.max(0, clarao - dt); barra += (caidos / total - barra) * Math.min(1, dt * 12);
      }

      /* ----- desenho ----- */
      function medir() {
        esc = Math.min(v.l / LARG, v.a / ALT_MIN); alto = v.a / esc; margem = (v.l / esc - LARG) / 2; const chao = alto - 58 - (alto - ALT_MIN) * .32, d = chao - mundo.chao; mundo.chao = chao; pivoY = chao - PIVO.alto;
        for (const b of mundo.blocos) { b.y += d; b.y0 += d } for (const b of mundo.bolas) b.y += d; desenhos = new Map(); pintarFundo();
      }
      function pintarFundo() {
        const k = v.c.width / v.l * esc; fundo = document.createElement('canvas'); fundo.width = v.c.width; fundo.height = v.c.height; const f = fundo.getContext('2d'); f.setTransform(k, 0, 0, k, margem * k, 0);
        const E = -margem, D = LARG + margem, c = mundo.chao, ceu = f.createLinearGradient(0, 0, 0, c); ceu.addColorStop(0, '#1f6179'); ceu.addColorStop(.6, '#6fb7b6'); ceu.addColorStop(1, '#ffe2b4'); f.fillStyle = ceu; f.fillRect(E, 0, D - E, alto);
        bola(f, 62, c - 235, 62, '#ffffff22'); bola(f, 62, c - 235, 44, '#fff0c2'); // sol de inverno: luz vem da esquerda
        const nuvem = (x, y, s) => { f.fillStyle = '#ffffffb0'; f.beginPath(); f.ellipse(x, y, 40 * s, 11 * s, 0, 0, TAU); f.ellipse(x - 12 * s, y - 9 * s, 17 * s, 14 * s, 0, 0, TAU); f.ellipse(x + 11 * s, y - 6 * s, 14 * s, 11 * s, 0, 0, TAU); f.fill() }; nuvem(318, c - 330, 1); nuvem(215, c - 372, .65); nuvem(352, c - 455, .75);
        const morro = (y, altura, cor, fase) => { f.fillStyle = cor; f.beginPath(); f.moveTo(E, alto); for (let x = E; x <= D + 12; x += 12) f.lineTo(x, y - altura * (.5 + .5 * Math.sin(x / 62 + fase))); f.lineTo(D, alto); f.fill() };
        const pinheiro = (x, y, s, cor, neve) => { f.fillStyle = cor; for (let i = 0; i < 3; i++) { const l = (21 - i * 5) * s, t = y - i * 14 * s; f.beginPath(); f.moveTo(x - l, t); f.lineTo(x, t - 25 * s); f.lineTo(x + l, t); f.fill(); if (neve) { f.fillStyle = NEVE; f.beginPath(); f.moveTo(x, t - 25 * s); f.lineTo(x - l * .5, t - 12 * s); f.lineTo(x - l * .1, t - 14 * s); f.fill(); f.fillStyle = cor } } };
        morro(c - 66, 62, '#a9cfcb', 0); for (let x = E - 5; x < D + 20; x += 27) pinheiro(x, c - 62 - 14 * Math.sin(x / 62), .8 + (Math.abs(x * 7) % 5) / 10, '#5d9e97'); morro(c - 38, 36, '#d6e8e2', 2.2);
        for (const [x, s] of [[66, 1.25], [104, .95], [148, 1.1], [382, 1.3], [-60, 1.2], [450, 1.2], [520, 1]]) pinheiro(x, c - 14, s, '#17694d', true);
        f.fillStyle = '#c4d9dd'; f.beginPath(); f.moveTo(E, alto); f.lineTo(E, c); f.lineTo(D, c); f.lineTo(D, alto); f.fill();
        f.fillStyle = NEVE; f.beginPath(); f.moveTo(E, c); f.lineTo(D, c); f.lineTo(D, c + 24); for (let x = D; x > E; x -= 46) f.quadraticCurveTo(x - 23, c + 46, x - 46, c + 24); f.fill();
        f.strokeStyle = TINTA; f.lineWidth = 3.5; f.beginPath(); f.moveTo(E, c + 1.5); f.lineTo(D, c + 1.5); f.stroke();
        guindaste(f, c);
      }
      function guindaste(f, c) {
        const topo = pivoY - 12, ferro = (x, y, l, a) => { f.fillStyle = '#d98e12'; caixa(f, x, y, l, a, 3); f.fill(); f.fillStyle = OURO; f.fillRect(x + 1, y + 1, l > a ? l - 2 : l * .6, l > a ? a * .6 : a - 2); f.strokeStyle = TINTA; f.lineWidth = 3; caixa(f, x, y, l, a, 3); f.stroke() };
        const treli = (x1, y1, x2, y2) => { f.strokeStyle = TINTA; f.lineWidth = 6.5; f.beginPath(); f.moveTo(x1, y1); f.lineTo(x2, y2); f.stroke(); f.strokeStyle = OURO; f.lineWidth = 2.5; f.stroke() };
        for (let y = topo; y < c - 50; y += 30) { treli(8, y, 32, y + 30); treli(32, y, 8, y + 30) } ferro(3, topo - 16, 8, c - topo - 20); ferro(29, topo - 16, 8, c - topo - 20); // mastro
        for (let x = 36; x < 150; x += 24) { treli(x, topo - 14, x + 12, topo + 4); treli(x + 12, topo + 4, x + 24, topo - 14) } ferro(-12, topo - 20, 184, 8); ferro(-12, topo + 2, 184, 8); // braço
        f.fillStyle = NEVE; f.strokeStyle = TINTA; f.lineWidth = 3; f.beginPath(); f.moveTo(42, topo - 20); f.quadraticCurveTo(50, topo - 33, 74, topo - 29); f.quadraticCurveTo(102, topo - 36, 126, topo - 28); f.quadraticCurveTo(150, topo - 32, 160, topo - 20); f.closePath(); f.fill(); f.stroke();
        f.save(); f.translate(30, c - 44); f.scale(1.25, 1.1); peca(f, 62, 50, 9, VERMELHO, '#ff8a8a', '#8f1322', () => { caixa(f, -4, -17, 28, 22, 4); f.fillStyle = '#bfeaf2'; f.fill(); f.fillStyle = '#fff'; f.beginPath(); f.moveTo(0, 3); f.lineTo(12, -15); f.lineTo(18, -15); f.lineTo(6, 3); f.fill(); f.strokeStyle = TINTA; f.lineWidth = 2.5; caixa(f, -4, -17, 28, 22, 4); f.stroke() }); f.restore();
        f.save(); f.translate(32, c - 9); peca(f, 92, 18, 9, '#4a4754', '#8a8798', '#2c2a34', () => { for (let x = -36; x < 40; x += 18) bola(f, x, 1, 4.5, OURO) }); f.restore();
      }
      function bengala() { // poste de mola na direita: entorta quando a bola bate
        const x = LARG - 7, c = mundo.chao, t = c - 330, e = (calmo ? 0 : molaPoste) * 13 * Math.sin(tempo * 40), caminho = () => { g.beginPath(); g.moveTo(x, c); g.quadraticCurveTo(x + e, c - 150, x + e * .4, t + 24); g.quadraticCurveTo(x + e * .4, t - 6, x - 20, t); g.quadraticCurveTo(x - 38, t + 6, x - 34, t + 24) };
        g.lineCap = 'round'; g.lineWidth = 17; g.strokeStyle = TINTA; caminho(); g.stroke(); g.lineWidth = 11; g.strokeStyle = NEVE; g.stroke(); g.lineCap = 'butt'; g.setLineDash([11, 13]); g.strokeStyle = VERMELHO; g.stroke(); g.setLineDash([]);
      }
      function desenhoDe(b) { // figura pronta do bloco, já na resolução da tela
        const l = b.hl * 2, a = b.ha * 2, chave = b.tipo + b.jeito + '|' + l + '|' + a; let d = desenhos.get(chave); if (d) return d;
        const k = v.c.width / v.l * esc; d = document.createElement('canvas'); d.width = Math.ceil((l + 4) * k); d.height = Math.ceil((a + 4) * k); const f = d.getContext('2d'); f.setTransform(k, 0, 0, k, d.width / 2, d.height / 2); PINTAR[b.tipo](f, l, a, b.jeito); d.l = d.width / k; d.a = d.height / k; desenhos.set(chave, d); return d;
      }
      function olhinhos(b, alvo) { // olham para a bola; arregalam quando ela vem
        const medo = mundo.bolas.length > 0 || b.caiu, t = b.tipo === 'h' ? 1.7 : 1, r = (medo ? 6.2 : 4.8) * t, sx = 7.5 * t, y = b.tipo === 'h' ? -9 : 1; let dx = alvo.x - b.x, dy = alvo.y - b.y; const d = Math.hypot(dx, dy) || 1, lx = (dx * b.c + dy * b.s) / d, ly = (-dx * b.s + dy * b.c) / d;
        const pisca = !medo && Math.sin(tempo * 1.7 + b.num * 2.1) > .985; g.strokeStyle = TINTA; g.lineWidth = 2;
        for (const k of [-1, 1]) { if (pisca) { g.beginPath(); g.moveTo(k * sx - 4, y); g.lineTo(k * sx + 4, y); g.stroke(); continue } g.fillStyle = '#fff'; g.beginPath(); g.arc(k * sx, y, r, 0, TAU); g.fill(); g.stroke(); bola(g, k * sx + lx * r * .42, y + ly * r * .42, medo ? 2 * t : 2.5 * t, TINTA) }
        if (medo && b.ha > 14) { g.fillStyle = TINTA; g.beginPath(); g.ellipse(0, y + (b.tipo === 'h' ? 31 : 10.5), 3.4 * t, 2.6 * t, 0, 0, TAU); g.fill() }
      }
      function rachaduras(b) {
        const q = b.dano / b.vida; g.strokeStyle = b.tipo === 'g' ? '#1f6f94' : TINTA; g.lineWidth = 2; g.beginPath(); g.moveTo(-b.hl * .1, -b.ha + 2); g.lineTo(b.hl * .16, -b.ha * .3); g.lineTo(-b.hl * .2, b.ha * .1); g.lineTo(b.hl * .1, b.ha * .6); if (q >= .5) { g.moveTo(b.hl * .16, -b.ha * .3); g.lineTo(b.hl * .75, -b.ha * .1); g.moveTo(-b.hl * .2, b.ha * .1); g.lineTo(-b.hl * .8, b.ha * .45) } g.stroke();
      }
      function desenharBloco(b, alvo, ad) {
        const d = desenhoDe(b); let y = b.y + b.vy * ad, m = b.mola, some = b.caiu && b.some < .16 ? Math.max(0, b.some / .16) : 1;
        if (entrada < .75) { const q = limitar(entrada / .42 - (mundo.chao - b.y0) / 640, 0, 1); y -= (1 - q * q) * 460; if (q === 1) m += .13 * Math.exp(-(entrada - .3) * 9) * Math.sin(entrada * 34) }
        g.save(); g.translate(b.x + b.vx * ad, y); g.rotate(b.ang); if (m || some < 1) g.scale((1 + m) * some, (1 - m) * some); if (b.pavio) g.scale(1.18, 1.18);
        g.drawImage(d, -d.l / 2, -d.a / 2, d.l, d.a); if (b.dano) rachaduras(b); if (b.olhos) olhinhos(b, alvo); g.restore();
      }
      function enfeite(x, y, r, ang, mola) { // a bola de demolição é um enfeite de árvore
        g.save(); g.translate(x, y); g.scale(1 + mola, 1 - mola); g.save(); g.rotate(ang);
        g.fillStyle = OURO; g.strokeStyle = TINTA; g.lineWidth = 3; caixa(g, -8, -r - 8, 16, 12, 3); g.fill(); g.stroke();
        bola(g, 0, 0, r, VERMELHO); g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.fillStyle = NEVE; g.fillRect(-r, -7, r * 2, 14); g.fillStyle = VERDE; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(i * 12 - 6, 5); g.lineTo(i * 12, -5); g.lineTo(i * 12 + 6, 5); g.fill() } g.restore(); g.restore();
        g.strokeStyle = '#7d0f1d88'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, r - 4, .1, 1.7); g.stroke(); g.fillStyle = '#ffffffd0'; g.beginPath(); g.ellipse(-r * .42, -r * .48, 6.5, 4, -.7, 0, TAU); g.fill();
        g.strokeStyle = TINTA; g.lineWidth = 3.5; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.restore();
      }
      function corda(p) {
        g.strokeStyle = TINTA; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(PIVO.x, pivoY); g.lineTo(p.x, p.y); g.stroke(); g.strokeStyle = '#f0d9b5'; g.lineWidth = 2.5; g.stroke();
        bola(g, PIVO.x, pivoY, 9, TINTA); bola(g, PIVO.x, pivoY, 5.5, OURO);
      }
      function mira(p) { // pontinhos mostram para onde a bola vai se soltar agora
        let { x, y, vx, vy } = p; for (let i = 1; i < 60; i++) { vy += G / 90; x += vx / 90; y += vy / 90; if (x < RAIO + 14 && vx < 0) vx = -vx; if (y > mundo.chao - RAIO || x > LARG - RAIO) break; if (i % 6 === 0) { bola(g, x, y, 6.4 - i * .05, TINTA); bola(g, x, y, 4.2 - i * .04, p.vx > 0 ? OURO : NEVE) } }
      }
      function escrever(txt, x, y, tam, cor, alinhar = 'center', maxL = 370) { g.font = letra(tam); const l = g.measureText(txt).width; if (l > maxL) g.font = letra(tam * maxL / l); g.textAlign = alinhar; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = Math.max(4, tam * .2); g.strokeStyle = TINTA; g.strokeText(txt, x, y); g.fillStyle = cor; g.fillText(txt, x, y); return Math.min(l, maxL) }
      function placar() {
        for (let i = 0; i < BOLAS; i++) { const x = 24 + i * 30, tem = i < bolasRestam; bola(g, x, 28, 12, tem ? VERMELHO : '#1f617988'); if (tem) bola(g, x - 4, 24, 3, '#ffb3b3'); g.strokeStyle = TINTA; g.lineWidth = 3; g.beginPath(); g.arc(x, 28, 12, 0, TAU); g.stroke(); if (tem) { g.fillStyle = OURO; g.fillRect(x - 4, 11, 8, 6); g.strokeRect(x - 4, 11, 8, 6) } }
        const x = 178, l = 196, y = 34; escrever(obra.nome, x + l / 2, 20, 18, NEVE, 'center', l);
        caixa(g, x, y, l, 16, 8); g.fillStyle = TINTA; g.fill(); const q = limitar(barra / META, 0, 1); if (q > .03) { caixa(g, x + 3, y + 3, (l - 6) * q, 10, 5); g.fillStyle = q >= 1 ? '#4fd08f' : OURO; g.fill() }
      }
      function desenhar(ad) {
        const k = v.c.width / v.l * esc; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fundo, 0, 0); const sx = tremor ? sorteio(-tremor, tremor) : 0, sy = tremor ? sorteio(-tremor, tremor) * .7 : 0;
        if (tremor) g.drawImage(fundo, sx * k, sy * k); g.setTransform(k, 0, 0, k, (margem + sx) * k, sy * k);
        const p = pendulo(), solta = mundo.bolas[mundo.bolas.length - 1], alvo = solta || p;
        g.fillStyle = '#7ba3ad55'; for (const b of mundo.blocos) if (b.y > mundo.chao - 70 && entrada > .4) { g.beginPath(); g.ellipse(b.x + 7, mundo.chao + 5, b.hl + 5, 5, 0, 0, TAU); g.fill() }
        if (molaMastro > .05 && !calmo) { g.strokeStyle = `rgba(255,255,255,${molaMastro})`; g.lineWidth = 5; g.beginPath(); g.moveTo(44, pivoY + 20); g.quadraticCurveTo(44 - molaMastro * 26, mundo.chao - 200, 44, mundo.chao - 90); g.stroke() }
        bengala(); for (const b of mundo.blocos) desenharBloco(b, alvo, mundo.dormindo ? 0 : ad);
        for (const o of ondas) { const q = o.t / .35; g.globalAlpha = 1 - q; estrela(g, o.x, o.y, o.r * (.5 + q * .7), 11, .68); g.fillStyle = '#ff9a3d'; g.fill(); estrela(g, o.x, o.y, o.r * (.32 + q * .4), 11, .68); g.fillStyle = '#fff3c4'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6 * (1 - q); g.beginPath(); g.arc(o.x, o.y, o.r * (.5 + q), 0, TAU); g.stroke() } g.globalAlpha = 1;
        const comBola = pronta(); if (comBola && ctx.restante() > 0) mira(p); if (comBola) { corda(p); enfeite(p.x, p.y, RAIO, p.ang, 0) } else { corda(p); g.strokeStyle = TINTA; g.lineWidth = 7; g.beginPath(); g.arc(p.x, p.y + 6, 7, -1.2, 2.9); g.stroke(); g.strokeStyle = OURO; g.lineWidth = 3; g.stroke() }
        for (const b of mundo.bolas) { const r = Math.hypot(b.vx, b.vy); if (r > 260) { g.lineCap = 'round'; g.strokeStyle = '#ffffff66'; for (const [d, l] of [[-12, .045], [0, .07], [12, .045]]) { const nx = -b.vy / r * d, ny = b.vx / r * d; g.lineWidth = 7; g.beginPath(); g.moveTo(b.x + nx - b.vx * .02, b.y + ny - b.vy * .02); g.lineTo(b.x + nx - b.vx * l, b.y + ny - b.vy * l); g.stroke() } } enfeite(b.x + b.vx * ad, b.y + b.vy * ad, RAIO, b.ang, b.mola) }
        for (const q of particulas) { const f = q.t / q.dur; if (q.po) { g.globalAlpha = .8 * (1 - f); bola(g, q.x, q.y, q.r * (.6 + f), q.cor) } else { g.globalAlpha = f > .7 ? (1 - f) / .3 : 1; g.save(); g.translate(q.x, q.y); g.rotate(q.ang); g.fillStyle = TINTA; g.fillRect(-q.r - 1.2, -q.r * .7 - 1.2, q.r * 2 + 2.4, q.r * 1.4 + 2.4); g.fillStyle = q.cor; g.fillRect(-q.r, -q.r * .7, q.r * 2, q.r * 1.4); g.restore() } } g.globalAlpha = 1;
        g.setTransform(k, 0, 0, k, margem * k, 0);
        if (clarao) { g.fillStyle = `rgba(255,244,214,${clarao * 2.6})`; g.fillRect(-margem, 0, LARG + margem * 2, alto) }
        placar(); const agora = nevasca.ate - tempo; if (agora > 0) nevar(agora);
        for (const q of palavras) { const f = q.t / q.dur, e = q.t < .12 ? .4 + q.t / .12 * .8 : 1 + .2 * Math.max(0, 1 - (q.t - .12) / .1); g.save(); g.globalAlpha = f > .75 ? (1 - f) / .25 : 1; g.font = letra(q.tam); const m = Math.min(185, g.measureText(q.txt).width / 2 + 8); g.translate(limitar(q.x, m, LARG - m), q.y - f * 26); g.rotate(calmo ? 0 : q.giro); g.scale(e, e); escrever(q.txt, 0, 0, q.tam, q.cor); g.restore() }
        if (!jogou && ctx.rolando()) { const e = 1 + (calmo ? 0 : .05 * Math.sin(tempo * 7)); g.save(); g.translate(LARG / 2, mundo.chao + 27); g.scale(e, e); escrever('TOQUE PARA SOLTAR!', 0, 0, 30, OURO); g.restore() }
      }
      function nevar(falta) { // flocos leves por cima; dá para continuar jogando
        const forca = Math.min(1, falta * 2, (3 - falta) * 4 + .1), lt = LARG + margem * 2; g.fillStyle = '#fff';
        for (const f of flocos) { const y = (f.y + tempo * f.v * .55) % 1 * (alto + 40) - 20, x = ((f.x + tempo * .16 * f.v + Math.sin(tempo * 2 + f.f) * .02) % 1) * (lt + 40) - margem - 20; g.globalAlpha = forca * (f.r > 11 ? .5 : .9); g.beginPath(); g.arc(x, y, f.r, 0, TAU); g.fill() }
        g.globalAlpha = 1; escrever('Nevasca de ' + nevasca.nome + '!', LARG / 2, 78, 24, '#bff0ff', 'center', 340);
      }

      v.aoMudar = medir; medir(); novaObra(); ctx.evento(ctx.palco, 'pointerdown', e => { e.preventDefault(); soltar() });
      ctx.quadro(dt => {
        if (!v.l || !v.a) return; const ini = performance.now(); tempo += dt; let q = dt; if (freio > 0) { freio -= dt; q = dt * .12 }
        if (ctx.restante() > 0 || !ctx.rolando()) { sobra = Math.min(sobra + q, PASSO * 5); while (sobra >= PASSO) { mundo.passo(); sobra -= PASSO } regras(q) }
        animar(dt); desenhar(sobra); estado.custo = performance.now() - ini;
      });
    }
  });
}
