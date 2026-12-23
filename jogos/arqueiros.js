/* Arqueiros do Polo: duelos 1 contra 1, por turnos. Vários duelos acontecem ao mesmo tempo.
   O dono da sala guarda o estado; pelos celulares só passam ângulo, força e hora do tiro, e cada tela refaz o mesmo voo.
   Partes: 1 mundo e voo · 2 desenho · 3 duelos (dono e rede) · 4 celular · 5 telão */
{
  const TAU = Math.PI * 2, LARG = 400, G = 240, VMAX = 415, LIMITE = 15, DEPOIS = 1.7;
  const TINTA = '#33110f', NEVE = '#fff8ef', OURO = '#ffc94d', CORES = ['#d63345', '#1c9266'], ESCURAS = ['#8f1322', '#0d4d37'];
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const sorteio = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };

  /* ==================== 1. MUNDO E VOO (y para cima, chão = 0) ==================== */
  function criarCena(sem) {
    const r = sorteio(sem), pinheiro = 55 + r() * 55;
    return { h: [30 + r() * 85, 30 + r() * 85], x: [40, 360], pinheiro, px: 185 + r() * 30, tocha: { x: 165 + r() * 70, y: pinheiro + 65 + r() * 75 }, ventos: [], sem };
  }
  function ventoDe(c, turno) { // muda de lado ou de força em todo turno
    while (c.ventos.length <= turno) {
      const r = sorteio(c.sem * 31 + c.ventos.length * 977), antes = c.ventos[c.ventos.length - 1]; let v; do v = Math.round(r() * 20 - 10); while (antes !== undefined && Math.abs(v - antes) < 3); c.ventos.push(v);
    } return c.ventos[turno];
  }
  function avesDe(c, t) { // aves atravessam o céu sem parar; cada passagem sorteia lado, altura e velocidade
    const l = [];
    for (let j = 0; j < 3; j++) {
      const P = 9 + j * 2.3, s = t + j * 4.1 + 2, k = Math.floor(s / P), r = sorteio(c.sem + j * 7717 + k * 104729), dir = r() < .5 ? 1 : -1, y = 150 + r() * 210, v = 62 + r() * 48, u = (s - k * P - r() * 1.5) * v;
      if (u > 0 && u < 480) l.push({ id: j + '-' + k, x: dir > 0 ? u - 40 : 440 - u, y: y + Math.sin(t * 2 + j) * 6, dir, j });
    } return l;
  }
  // [ângulo, força 0-100, hora do tiro no relógio do duelo, turno] -> voo completo, igual em todas as telas
  function voar(c, lado, [ang, forca, tb, turno], semAves) {
    const s = lado ? -1 : 1, alvo = 1 - lado, a = ang * Math.PI / 180, v = VMAX * forca / 100, passo = 1 / 240, w = ventoDe(c, turno) * 6.5, pontos = [];
    let x = c.x[lado] + s * Math.cos(a) * 20, y = c.h[lado] + 29 + Math.sin(a) * 20, vx = s * Math.cos(a) * v, vy = Math.sin(a) * v, fogo = 0, q = 'longe', dano = 0, ave, perto = 1e9, i = 0;
    const bx = c.x[alvo], by = c.h[alvo];
    for (; i < 1680; i++) {
      if (i % 4 === 0) { pontos.push(x, y); if (!semAves) { const b = avesDe(c, tb + i * passo).find(b => Math.hypot(b.x - x, b.y - y) < 13); if (b) { q = 'ave'; ave = b.id; break } } }
      vx += w * passo; vy -= G * passo; x += vx * passo; y += vy * passo;
      if (!fogo && Math.hypot(x - c.tocha.x, y - c.tocha.y) < 17) fogo = i * passo + .001;
      perto = Math.min(perto, Math.hypot(x - bx, y - by - 24));
      if (Math.hypot(x - bx, y - by - 38) < 10) { q = 'cabeca'; dano = 45; break }
      if (Math.abs(x - bx) < 10 && y > by && y < by + 31) { q = y < by + 13 ? 'perna' : 'corpo'; dano = q === 'perna' ? 20 : 30; break }
      if (y < 0 || c.x.some((p, k) => Math.abs(x - p) < 25 && y < c.h[k])) { q = 'neve'; break }
      if (y < c.pinheiro && Math.abs(x - c.px) < 27 * (1 - y / c.pinheiro) + 2) { q = 'pinheiro'; break }
      if (x < -90 || x > 490) break;
    }
    pontos.push(x, y); if (dano && fogo) dano += 20;
    return { pontos, tf: i * passo, q, dano, fogo, ave, perto, ang: Math.atan2(vy, vx), lado };
  }
  function noVoo(f, t) { // posição e inclinação no instante t
    const n = f.pontos.length / 2 - 1; if (t >= f.tf) return { x: f.pontos[n * 2], y: f.pontos[n * 2 + 1], a: f.ang };
    const i = Math.min(n - 1, Math.max(0, t) * 60 | 0), u = limitar(t * 60 - i, 0, 1), p = f.pontos, dx = p[i * 2 + 2] - p[i * 2], dy = p[i * 2 + 3] - p[i * 2 + 1]; return { x: p[i * 2] + dx * u, y: p[i * 2 + 1] + dy * u, a: Math.atan2(dy, dx) };
  }
  function pontaria(c, lado, turno, erro) { // robô: procura uma força boa e depois erra um pouco
    const ang = 35 + Math.random() * 30; let melhor = [1e9, 60]; for (let f = 30; f <= 100; f += 1.5) { const v = voar(c, lado, [ang, f, 0, turno], true), d = v.dano ? 0 : v.perto; if (d < melhor[0]) melhor = [d, f] }
    const e = () => (Math.random() + Math.random() - 1) * erro; return [Math.round((ang + e() * 1.2) * 10) / 10, Math.round(limitar(melhor[1] + e(), 15, 100) * 10) / 10];
  }

  /* ==================== 2. DESENHO ==================== */
  const pinta = (g, cor, f) => { g.beginPath(); f(g); g.fillStyle = cor; g.fill() };
  const forma = (g, cor, f, linha = 1.6) => { pinta(g, cor, f); g.lineWidth = linha; g.strokeStyle = TINTA; g.lineJoin = 'round'; g.stroke() };
  const bola = (x, y, rx, ry = rx) => g => g.ellipse(x, y, rx, ry, 0, 0, TAU);
  const poli = (...p) => g => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath() };
  const caixa = (x, y, l, a, r) => g => { g.moveTo(x + r, y); g.arcTo(x + l, y, x + l, y + a, r); g.arcTo(x + l, y + a, x, y + a, r); g.arcTo(x, y + a, x, y, r); g.arcTo(x, y, x + l, y, r); g.closePath() };
  const risco = (g, cor, larg, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = g.lineJoin = 'round'; g.stroke() };
  const fonte = px => `400 ${px}px "Lilita One",Nunito,sans-serif`;
  function escrever(g, txt, x, y, px, cor = NEVE, alinha = 'center') { g.font = fonte(px); g.textAlign = alinha; g.textBaseline = 'middle'; g.lineWidth = px * .26; g.lineJoin = 'round'; g.strokeStyle = TINTA; g.strokeText(txt, x, y); g.fillStyle = cor; g.fillText(txt, x, y) }

  function chama(g, x, y, r, t) {
    for (const [cor, k] of [['#ff6a1f', 1], ['#ffb02e', .68], ['#fff1b0', .36]]) { const b = Math.sin(t * 13 + k * 9) * r * .18; pinta(g, cor, h => { h.moveTo(x - r * k * .7, y); h.quadraticCurveTo(x - r * k, y - r * k * .9, x + b, y - r * k * 2.1); h.quadraticCurveTo(x + r * k, y - r * k * .9, x + r * k * .7, y); h.quadraticCurveTo(x, y + r * k * .7, x - r * k * .7, y); h.closePath() }) }
  }
  function flecha(g, p, fogo, t, cor) { // ponta em p
    g.save(); g.translate(p.x, -p.y); g.rotate(-p.a); risco(g, TINTA, 3.6, -24, 0, -2, 0); risco(g, '#e0a560', 1.8, -24, 0, -2, 0); forma(g, '#dfe7ee', poli(2, 0, -6, -3.4, -6, 3.4), 1);
    pinta(g, cor, poli(-25, 0, -29, -4, -22, -4, -18, 0, -22, 4, -29, 4)); g.restore(); if (fogo) { g.save(); g.translate(p.x, -p.y); g.rotate(-p.a - Math.PI / 2); chama(g, 0, 2, 6.5, t); g.restore() }
  }
  function ave(g, b, t, carga) { // passarinho de gorro; se pegou a flecha, sai voando com ela
    g.save(); g.translate(b.x, -b.y); g.scale(b.dir, 1); const asa = Math.sin(t * 15 + b.j) * 8;
    if (carga) { risco(g, TINTA, 3.4, -8, 11, 15, 8); risco(g, '#e0a560', 1.6, -8, 11, 15, 8); risco(g, TINTA, 1.4, -1, 5, 0, 10); risco(g, TINTA, 1.4, 3, 5, 4, 9) }
    forma(g, '#5a3a2a', poli(-8, 0, -17, -4, -16, 4)); forma(g, '#7a4c35', bola(0, 0, 10, 7.4)); pinta(g, '#f08a4b', bola(4, 2.4, 5.4, 4.2)); forma(g, OURO, poli(9, -2, 16, .5, 9, 2.6), 1.2);
    pinta(g, '#fff', bola(6, -2.6, 2.3)); pinta(g, TINTA, bola(6.6, -2.4, 1.2)); forma(g, '#5a3a2a', poli(-4, -2, 3, -2, -3, -4 - asa), 1.3); forma(g, CORES[0], poli(0, -6.5, 8, -5.5, 1, -14), 1.2); pinta(g, NEVE, bola(1, -14, 2)); g.restore();
  }
  // boneco com os pés em (0,0), virado para a direita; mira = {a: graus, f: 0-100}
  function arqueiro(g, time, mira, t, op = {}) {
    const cor = CORES[time], esc = ESCURAS[time], a = -(mira.a || 0) * Math.PI / 180, cx = Math.cos(a), sy = Math.sin(a), puxa = (mira.f || 0) / 100 * 11, bal = Math.sin(t * 2.4) * .5;
    if (op.caiu) { // virou montinho: só gorro e botas de fora
      pinta(g, NEVE, h => { h.moveTo(-24, 1); h.quadraticCurveTo(-16, -17, 0, -17); h.quadraticCurveTo(17, -16, 24, 1); h.closePath() }); g.save(); g.translate(-3, -14); g.rotate(-.25); forma(g, cor, poli(-9, 0, 9, 0, 3, -17)); forma(g, NEVE, caixa(-10, -3, 20, 5, 2.4), 1.2); forma(g, NEVE, bola(3, -17, 3), 1.2); g.restore();
      for (const x of [12, 18]) forma(g, TINTA, caixa(x, -15 + (x - 12) / 2, 4, 9, 2), 1); return;
    }
    risco(g, TINTA, 6.4, -4, -13, -5, -3); risco(g, TINTA, 6.4, 4, -13, 5, -3); risco(g, esc, 3.6, -4, -13, -5, -4); risco(g, esc, 3.6, 4, -13, 5, -4); forma(g, '#4d2413', caixa(-9, -4.5, 9, 5, 2), 1.2); forma(g, '#4d2413', caixa(2, -4.5, 9, 5, 2), 1.2);
    forma(g, '#8a4a22', caixa(-13, -31 + bal, 6, 15, 2), 1.2); for (const x of [-12, -10, -8]) risco(g, x === -10 ? OURO : NEVE, 1.6, x, -31 + bal, x - 1.5, -37 + bal);
    forma(g, cor, h => { h.moveTo(-7, -30 + bal); h.quadraticCurveTo(0, -33 + bal, 7, -30 + bal); h.lineTo(9.5, -11); h.lineTo(-9.5, -11); h.closePath() }); pinta(g, NEVE, caixa(-9.5, -13.5, 19, 3.4, 1.6)); risco(g, TINTA, 2.6, -8, -19, 8, -19); pinta(g, OURO, caixa(-2, -21, 4.4, 4, 1));
    // arco, corda, flecha e braços giram com a mira
    const o = { x: 0, y: -28 + bal }, em = (d, l) => [o.x + cx * d - sy * l, o.y + sy * d + cx * l], mao = em(16, 0), corda = em(9 - puxa, 0), p1 = em(8, -14), p2 = em(8, 14), c1 = em(19, -11), c2 = em(19, 11);
    g.beginPath(); g.moveTo(...p1); g.bezierCurveTo(...c1, ...c2, ...p2); g.strokeStyle = TINTA; g.lineWidth = 4.4; g.lineCap = 'round'; g.stroke(); g.strokeStyle = OURO; g.lineWidth = 2.2; g.stroke(); risco(g, NEVE, 1, ...p1, ...corda, ...p2);
    // cabeça
    if (time) for (const s of [-1, 1]) forma(g, '#ffd7b0', poli(s * 6, -41 + bal, s * 14, -45 + bal, s * 7, -36 + bal), 1.2);
    forma(g, '#ffd7b0', bola(0, -39 + bal, 8, 7.6)); if (!time) forma(g, '#fff', h => { h.moveTo(-8, -40 + bal); h.quadraticCurveTo(-7, -27 + bal, 1, -26 + bal); h.quadraticCurveTo(9, -28 + bal, 8, -40 + bal); h.quadraticCurveTo(1, -34 + bal, -8, -40 + bal); h.closePath() }, 1.2);
    if (op.dor) { risco(g, TINTA, 1.4, 0, -42 + bal, 3, -40 + bal); risco(g, TINTA, 1.4, 3, -42 + bal, 0, -40 + bal); risco(g, TINTA, 1.4, 5, -42 + bal, 7.4, -40 + bal); risco(g, TINTA, 1.4, 7.4, -42 + bal, 5, -40 + bal) } else { pinta(g, TINTA, bola(1.6, -40.5 + bal, 1.2, 1.6)); pinta(g, TINTA, bola(5.6, -40.5 + bal, 1.2, 1.6)) } pinta(g, '#f08a7a', bola(4, -37.4 + bal, 1.9, 1.5));
    forma(g, cor, h => { h.moveTo(-9, -43 + bal); h.quadraticCurveTo(-5, -55 + bal, time ? 0 : -5, time ? -62 : -57); h.quadraticCurveTo(7, -53 + bal, 9, -43 + bal); h.closePath() }); if (!time) { forma(g, cor, poli(-5, -57, -14, -48, -8, -48), 1.2); forma(g, NEVE, bola(-14, -47, 2.8), 1.2) } else forma(g, OURO, bola(0, -62, 2.6), 1.2); forma(g, NEVE, caixa(-10, -46 + bal, 20, 4.6, 2.2), 1.2);
    if (!op.semFlecha) { const pt = em(24 - puxa * .45, 0), rb = em(3 - puxa, 0); risco(g, TINTA, 3, ...rb, ...pt); risco(g, '#e0a560', 1.5, ...rb, ...pt); pinta(g, '#dfe7ee', bola(pt[0], pt[1], 2)) }
    for (const [alvo, de] of [[mao, [3, -27 + bal]], [corda, [-4, -27 + bal]]]) { risco(g, TINTA, 6.4, ...de, ...alvo); risco(g, cor, 4, ...de, ...alvo); forma(g, NEVE, bola(...alvo, 2.8), 1.1) }
    if (op.fumaca) for (let i = 0; i < 3; i++) { const u = (t * .8 + i / 3) % 1; pinta(g, `rgba(60,40,45,${.5 * (1 - u)})`, bola(Math.sin(u * 5 + i) * 6, -44 - u * 26, 3 + u * 5)) }
  }
  function fundo(g, l, a, chao, e) { // céu, aurora, lua, morros e vila; desenhado uma vez por tamanho
    const c = g.createLinearGradient(0, 0, 0, a); c.addColorStop(0, '#2b0d33'); c.addColorStop(.5, '#6b1836'); c.addColorStop(.85, '#d0644e'); g.fillStyle = c; g.fillRect(0, 0, l, a); const r = sorteio(12), X = x => x * l / 400;
    for (const [y, cor] of [[.2, 'rgba(47,196,139,.20)'], [.27, 'rgba(255,201,77,.13)']]) pinta(g, cor, h => { h.moveTo(0, a * y); h.bezierCurveTo(X(120), a * (y - .13), X(230), a * (y + .13), l, a * (y - .05)); h.lineTo(l, a * (y + .06)); h.bezierCurveTo(X(240), a * (y + .25), X(110), a * (y - .01), 0, a * (y + .1)); h.closePath() });
    for (let i = 0; i < 46; i++) pinta(g, `rgba(255,248,239,${.35 + r() * .5})`, bola(r() * l, r() * a * .6, .6 + r() * 1.1)); pinta(g, '#ffe9b8', bola(X(312), a * .3, 25 * e)); pinta(g, '#f7d795', bola(X(305), a * .3 - 5 * e, 5 * e)); pinta(g, '#f7d795', bola(X(320), a * .3 + 7 * e, 3.5 * e));
    const morro = (cor, base, ...p) => pinta(g, cor, h => { h.moveTo(0, a); h.lineTo(0, chao - base * e); for (let i = 0; i < p.length; i += 4) h.quadraticCurveTo(X(p[i]), chao - p[i + 1] * e, X(p[i + 2]), chao - p[i + 3] * e); h.lineTo(l, a); h.closePath() });
    morro('#8c2f45', 90, 60, 170, 150, 95, 250, 30, 400, 135); morro('#a94552', 50, 120, 20, 210, 70, 300, 120, 400, 45);
    for (const [x, y] of [[96, 48], [262, 66], [318, 62]]) { const s = e, bx = X(x), by = chao - y * s; pinta(g, '#5e1a2b', g => g.rect(bx - 9 * s, by - 13 * s, 18 * s, 22 * s)); pinta(g, NEVE, poli(bx - 13 * s, by - 12 * s, bx, by - 24 * s, bx + 13 * s, by - 12 * s)); pinta(g, OURO, g => g.rect(bx - 3 * s, by - 8 * s, 6 * s, 7 * s)) }
    for (let i = 0; i < 9; i++) { const x = X(20 + i * 46 + r() * 16), y = chao - 14 * e, h = (24 + r() * 20) * e; pinta(g, '#6d2338', poli(x - 10 * e, y, x, y - h, x + 10 * e, y)) }
    morro('#f4ddd2', 14, 100, 26, 200, 12, 300, 0, 400, 18);
  }
  function pinheiro(g, x, h) { risco(g, TINTA, 8, x, 0, x, -9); for (const [b, t, l, c] of [[.08, .55, 27, '#0f5c41'], [.32, .8, 20, '#157a55'], [.58, 1, 13, '#1f9468']]) { forma(g, c, poli(x - l, -h * b, x, -h * t, x + l, -h * b), 2); pinta(g, NEVE, poli(x - l * .32, -h * (t - (t - b) * .32), x, -h * t, x + l * .32, -h * (t - (t - b) * .32), x + l * .1, -h * (t - (t - b) * .24), x - l * .1, -h * (t - (t - b) * .38))) } for (const [dx, k, c] of [[-12, .15, OURO], [9, .2, CORES[0]], [-5, .42, CORES[0]], [7, .5, OURO], [0, .72, CORES[0]]]) forma(g, c, bola(x + dx, -h * k, 2.8), 1) }
  function plataforma(g, x, h, time) { // torre de presentes nevada
    pinta(g, 'rgba(90,20,40,.18)', bola(x + 4, 2, 34, 6)); const n = Math.max(1, Math.round(h / 30)), a = h / n;
    for (let i = 0; i < n; i++) { const y = -(i + 1) * a, c = (i + time) % 2 ? ['#c91f35', OURO] : ['#157a55', NEVE], l = 24 - (i % 2) * 1.5; forma(g, c[0], caixa(x - l, y, l * 2, a, 3), 1.8); pinta(g, c[1], h2 => h2.rect(x - 3.5, y + 1, 7, a - 2)); pinta(g, c[1], h2 => h2.rect(x - l + 1, y + a / 2 - 2, l * 2 - 2, 4)); pinta(g, 'rgba(60,8,30,.18)', h2 => h2.rect(x + l - 7, y + 1, 6, a - 2)) }
    forma(g, NEVE, h2 => { h2.moveTo(x - 27, -h + 5); h2.quadraticCurveTo(x - 28, -h - 1, x - 20, -h - 1); h2.lineTo(x + 20, -h - 1); h2.quadraticCurveTo(x + 28, -h - 1, x + 27, -h + 5); h2.quadraticCurveTo(x + 18, -h + 9, x + 10, -h + 5); h2.quadraticCurveTo(x, -h + 11, x - 10, -h + 5); h2.quadraticCurveTo(x - 19, -h + 10, x - 27, -h + 5); h2.closePath() }, 1.6);
  }

  const TEXTOS = { cabeca: 'No gorro!', corpo: 'Acertou!', perna: 'Na canela!', neve: 'Na neve!', pinheiro: 'No pinheiro!', ave: 'A ave pegou!', longe: 'Foi embora!' };

  /* ==================== 3. DUELOS ==================== */
  function criarMesa(ctx) {
    const agora = () => performance.now() / 1000, D = new Map(), pts = new Map(); let uidDono, prontoRede = ctx.dono, seq = 0;
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pessoa = n => ctx.jogadores().find(j => j.n === n), nomeDe = n => n ? (pessoa(n) || { nome: '?' }).nome : 'Quebra-nozes', ligado = n => { const p = n && pessoa(n); return !!(p && p.on) };
    const timeDe = (d, lado) => d.g[lado] ? (d.g[lado] + 1) % 2 : 1 - (d.g[1 - lado] + 1) % 2;
    const vezDe = d => (d.turno + d.sem) & 1;
    const relogio = d => agora() - d.t0;
    function novo(id, a, b, sem) { return { id, g: [a, b], sem, c: criarCena(sem), v: [100, 100], turno: 0, fim: -1, t0: agora(), desde: agora(), tiro: null, f: [null, null], mira: [{ a: 30, f: 0 }, { a: 30, f: 0 }], alvo: [null, null], marcas: [], textos: [], part: [] } }
    const vooFantasma = (d, lado) => { const f = d.f[lado]; if (!f) return; const k = f.join(); if (!d['fk' + lado] || d['fk' + lado].k !== k) d['fk' + lado] = { k, v: voar(d.c, lado, f) }; return d['fk' + lado].v };
    function atirar(d, tiro, passou = 0) { // começa o voo nesta tela
      const lado = vezDe(d); d.tiro = tiro; d.voo = voar(d.c, lado, tiro); d.inicio = agora() - passou; d.bateu = false; d.t0 = agora() - tiro[2] - passou; d.mira[lado] = { a: tiro[0], f: 0 }; if (d === mesa.foco) ctx.som('arremesso');
    }
    function impacto(d) { // efeitos quando a flecha chega
      const f = d.voo, p = noVoo(f, f.tf), alvo = 1 - f.lado, meu = d === mesa.foco; d.bateu = true;
      const solta = (n, cores, forca) => { for (let i = 0; i < (calmo ? 3 : n); i++) { const a = Math.random() * TAU, v = forca * (.3 + Math.random() * .7); d.part.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 30, cor: cores[i % cores.length], r: 1.5 + Math.random() * 2.5, i: 0, vida: .5 + Math.random() * .4 }) } };
      d.textos.push({ txt: f.dano ? `${TEXTOS[f.q]} -${f.dano}` : TEXTOS[f.q], x: limitar(p.x, 70, 330), y: Math.min(400, p.y + 30), t: agora(), cor: f.dano ? OURO : NEVE }); if (f.dano && f.fogo) d.textos.push({ txt: 'Flecha em chamas!', x: limitar(p.x, 95, 305), y: Math.min(424, p.y + 54), t: agora(), cor: '#ff9a3c' });
      if (f.dano) { d.dor = [alvo, agora() + 1.2, f.fogo]; solta(f.fogo ? 26 : 14, f.fogo ? ['#ff6a1f', OURO, '#fff1b0'] : [NEVE, CORES[timeDe(d, alvo)]], 130) } else if (f.q === 'ave') solta(8, ['#7a4c35', '#f08a4b', NEVE], 70); else if (f.q !== 'longe') solta(9, f.q === 'pinheiro' ? ['#1f9468', NEVE] : [NEVE, '#f4ddd2'], 70);
      if (meu) { ctx.som(f.dano ? 'madeira' : f.q === 'ave' ? 'sino' : 'neve'); if (f.dano) { d.tremor = agora(); const eu = d.g.indexOf(ctx.eu.n); if (eu === alvo) { ctx.som('erro'); ctx.vibrar([90, 40, 90]) } else if (eu >= 0) { ctx.som('ponto'); ctx.vibrar(40) } } }
    }
    const linha = d => [d.id, ...d.g, d.sem, ...d.v, d.turno, d.fim, +relogio(d).toFixed(3), d.tiro || 0, d.tiro ? +(agora() - d.inicio).toFixed(3) : 0, d.f[0] || 0, d.f[1] || 0, +(agora() - d.desde).toFixed(2)];

    /* ---- dono ---- */
    const livres = new Map(), ultimo = new Map(); // quem espera rival: n -> desde quando
    const mudou = d => { if (!ctx.solo) ctx.enviar('d', { l: [linha(d)], p: [...pts] }) };
    const tudo = para => ctx.enviar('d', { l: [...D.values()].map(linha), p: [...pts], cheio: 1 }, para);
    const dar = (n, q) => { if (n) pts.set(n, (pts.get(n) || 0) + q) };
    function parear(a, b) { livres.delete(a); livres.delete(b); ultimo.set(a, b); ultimo.set(b, a); if (b && (b + 1) % 2 === 0 && (a + 1) % 2) [a, b] = [b, a]; else if (!b && (a + 1) % 2) [a, b] = [0, a]; const d = novo(++seq, a, b, 1 + (Math.random() * 1e8 | 0)); D.set(d.id, d); mudou(d) }
    function formarDuelos() {
      const t = agora(), on = ctx.jogadores().filter(j => j.on), ocupados = new Set([...D.values()].flatMap(d => d.g)); for (const j of on) if (!ocupados.has(j.n) && !livres.has(j.n)) livres.set(j.n, t); for (const n of livres.keys()) if (!on.some(j => j.n === n)) livres.delete(n);
      if (ctx.restante() < 12) return; const fila = [...livres].sort((a, b) => a[1] - b[1]).map(x => x[0]);
      for (const n of fila) { if (!livres.has(n)) continue; const espera = t - livres.get(n), outros = fila.filter(m => m !== n && livres.has(m)), rival = outros.find(m => (m + n) % 2 && ultimo.get(n) !== m) || (espera > 2.5 || !D.size) && outros.find(m => (m + n) % 2) || espera > 4 && outros[0]; if (rival) parear(n, rival); else if (ctx.solo || espera > 5 || (!D.size && !outros.length)) parear(n, 0) }
      // primeira rodada: quem sobrou sem par não espera
      if (!formarDuelos.ja) { formarDuelos.ja = true; for (const n of [...livres.keys()]) if (livres.has(n)) { const o = [...livres.keys()].find(m => m !== n); parear(n, o || 0) } }
    }
    function pedirTiro(n, id, tiro) { // valida a vez de quem atirou
      const d = D.get(id); if (!d || d.tiro || d.fim >= 0 || !Array.isArray(tiro) || tiro[3] !== d.turno || d.g[vezDe(d)] !== n || !tiro.every(Number.isFinite)) return false;
      tiro = [limitar(tiro[0], -20, 88), limitar(tiro[1], 5, 100), limitar(tiro[2], relogio(d) - 3, relogio(d) + 3), tiro[3]]; atirar(d, tiro); mudou(d); return true;
    }
    function cuidar() {
      if (!ctx.rolando()) return; formarDuelos(); const t = agora();
      for (const d of [...D.values()]) {
        if (d.fim >= 0) { if (t - d.desde > 4) { D.delete(d.id); if (!ctx.solo) tudo() } continue }
        const lado = vezDe(d), n = d.g[lado];
        if (d.tiro) { if (t - d.inicio < d.voo.tf + DEPOIS) continue; const f = d.voo, alvo = 1 - lado; d.f[lado] = d.tiro; d.tiro = d.voo = null; d.desde = t;
          if (f.dano) { d.v[alvo] = Math.max(0, d.v[alvo] - f.dano); dar(n, f.dano * 2) } if (!d.v[alvo]) { d.fim = lado; dar(n, 150) } else d.turno++; mudou(d); continue }
        const auto = !ligado(n); // robô, ou alguém que caiu: joga no lugar
        if (auto) { if (d.pensa === undefined || d.pensaT !== d.turno) { d.pensaT = d.turno; d.pensa = 1.8 + Math.random() * 1.8; d.plano = pontaria(d.c, lado, d.turno, Math.max(5, 13 - d.turno * .7)) } const u = limitar((t - d.desde) / d.pensa, 0, 1); d.alvo[lado] = { a: d.plano[0] * u + 20 * (1 - u), f: d.plano[1] * u }; if (t - d.desde > d.pensa) pedirTiro(n, d.id, [...d.plano, relogio(d), d.turno]) }
        else if (t - d.desde > LIMITE + 1) { d.turno++; d.desde = t; d.textos.push({ txt: 'Tempo esgotado!', x: 200, y: 300, t, cor: NEVE }); mudou(d) }
      }
    }

    /* ---- convidados e telão ---- */
    function receber(m, quem) {
      if (ctx.dono) return; if (quem) uidDono = quem.uid; prontoRede = true; const vistos = new Set(), t = agora();
      for (const [id, a, b, sem, v0, v1, turno, fim, rel, tiro, passou, f0, f1, desde] of m.l) {
        vistos.add(id); let d = D.get(id), nasceu = !d; if (!d) { d = novo(id, a, b, sem); D.set(id, d) } const virou = nasceu || d.turno !== turno || d.fim !== fim;
        d.g = [a, b]; if (nasceu || Math.abs(relogio(d) - rel) > .6 && !d.tiro) d.t0 = t - rel;
        if (virou) { if (!nasceu && !d.tiro && turno > d.turno && fim < 0 && f0 + '' === (d.f[0] || 0) + '' && f1 + '' === (d.f[1] || 0) + '') d.textos.push({ txt: 'Tempo esgotado!', x: 200, y: 300, t, cor: NEVE }); d.turno = turno; d.fim = fim; d.tiro = d.voo = null; d.alvo = [null, null]; d.desde = t - desde }
        d.v = [v0, v1]; d.f = [f0 || null, f1 || null]; if (tiro && !d.tiro) atirar(d, tiro, passou);
      }
      if (m.cheio) for (const id of D.keys()) if (!vistos.has(id)) D.delete(id); m.p.forEach(([n, p]) => pts.set(n, p));
    }
    ctx.ouvir('d', receber);
    ctx.ouvir('m', (d, j) => { const x = d && D.get(d[0]); if (!x || !j || x.tiro) return; const l = x.g.indexOf(j.n); if (l >= 0 && l === vezDe(x)) x.alvo[l] = { a: limitar(+d[1] || 0, -20, 88), f: limitar(+d[2] || 0, 0, 100) } });
    if (ctx.dono) { ctx.ouvir('t', (d, j) => { if (j && Array.isArray(d) && !pedirTiro(j.n, d[0], d[1])) tudo(j.uid) }); ctx.ouvir('quero', (d, j) => { const u = d && d.u || j && j.uid; if (u) tudo(u) }); ctx.cada(100, cuidar); if (!ctx.solo) ctx.cada(4000, () => tudo()) }
    else { const pedir = () => { if (!prontoRede) ctx.enviar('quero', { u: ctx.eu.uid }) }; ctx.depois(300, pedir); ctx.cada(2000, pedir) }

    /* ---- quadro: anda o tempo de um duelo e desenha num retângulo ---- */
    const fundos = new Map(), flocos = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: .8 + Math.random() * 1.5, v: .05 + Math.random() * .06 }));
    function andar(d, dt) {
      if (d.tiro && !d.bateu && agora() - d.inicio >= d.voo.tf) impacto(d); if (d.tiro && !d.pegou && d.voo.fogo && agora() - d.inicio >= d.voo.fogo) { d.pegou = d.tiro; if (d === mesa.foco) { ctx.som('motor'); ctx.vibrar(25) } } if (!d.tiro) d.pegou = null;
      for (const l of [0, 1]) if (d.alvo[l]) { const k = 1 - Math.exp(-dt * 10); d.mira[l].a += (d.alvo[l].a - d.mira[l].a) * k; d.mira[l].f += (d.alvo[l].f - d.mira[l].f) * k }
      d.part = d.part.filter(p => (p.i += dt) < p.vida); for (const p of d.part) { p.vy -= 220 * dt; p.x += p.vx * dt; p.y += p.vy * dt } d.textos = d.textos.filter(x => agora() - x.t < 1.9);
    }
    function desenhar(g, d, X, Y, L, A, op = {}) {
      const base = op.base ?? 96, e = Math.min(L / LARG, (A - base) / 470), chao = A - base, t = agora(), dpr = op.dpr || 1, esq = (L - LARG * e) / 2, vento = ventoDe(d.c, d.turno), k = [L | 0, A | 0, base].join();
      if (!fundos.has(k)) { if (fundos.size > 4) fundos.clear(); const c = document.createElement('canvas'); c.width = Math.ceil(L * dpr); c.height = Math.ceil(A * dpr); const h = c.getContext('2d'); h.scale(dpr, dpr); fundo(h, L, A, chao, e); fundos.set(k, c) }
      g.save(); g.beginPath(); g.rect(X, Y, L, A); g.clip(); g.translate(X, Y); g.drawImage(fundos.get(k), 0, 0, L, A);
      g.save(); const treme = !calmo && d.tremor && t - d.tremor < .3 ? Math.sin(t * 80) * 3 : 0; g.translate(esq + treme, chao); g.scale(e, e); const c = d.c;
      // fantasmas: último tiro de cada um
      for (const l of [0, 1]) { const f = vooFantasma(d, l); if (!f) continue; const claro = ['#ffc2c6', '#a5f0cd'][timeDe(d, l)]; g.globalAlpha = .62; g.beginPath(); for (let i = 0; i < f.pontos.length; i += 2) g[i ? 'lineTo' : 'moveTo'](f.pontos[i], -f.pontos[i + 1]); g.strokeStyle = claro; g.lineWidth = 2; g.lineCap = 'round'; g.setLineDash([1, 6]); g.stroke(); g.setLineDash([]); g.globalAlpha = .5; flecha(g, noVoo(f, f.tf), 0, t, claro); g.globalAlpha = 1 }
      // tocha, pinheiro e torres
      const T = c.tocha; pinta(g, 'rgba(255,176,46,.16)', bola(T.x, -T.y, 30 + Math.sin(t * 9) * 2)); pinta(g, 'rgba(255,176,46,.22)', bola(T.x, -T.y, 19)); risco(g, TINTA, 6, T.x, 0, T.x, -T.y + 10); risco(g, '#8a4a22', 3.4, T.x, 0, T.x, -T.y + 10); forma(g, '#4a2a20', poli(T.x - 7, -T.y + 5, T.x + 7, -T.y + 5, T.x + 4, -T.y + 14, T.x - 4, -T.y + 14)); chama(g, T.x, -T.y + 5, 9.5, t);
      pinheiro(g, c.px, c.pinheiro); pinta(g, NEVE, h => { h.rect(-esq / e - 9, 0, L / e + 18, base / e + 6); for (let x = -10; x < 420; x += 43) h.ellipse(x + 10, 1, 26, 4.5, 0, 0, TAU) }); for (const l of [0, 1]) plataforma(g, c.x[l], c.h[l], l);
      const voando = d.tiro && !d.bateu, saiu = d.tiro ? t - d.inicio : 0;
      for (const l of [0, 1]) { const dor = d.dor && d.dor[0] === l && t < d.dor[1]; g.save(); g.translate(c.x[l], -c.h[l] + (d.fim === l ? -Math.abs(Math.sin(t * 7)) * 9 : 0)); g.scale(l ? -1 : 1, 1); if (dor && !calmo) g.rotate(-Math.sin((d.dor[1] - t) * 9) * .13); arqueiro(g, timeDe(d, l), d.mira[l], t + l, { semFlecha: d.tiro && vezDe(d) === l, dor, fumaca: dor && d.dor[2], caiu: d.fim === 1 - l }); g.restore();
        if (d.fim < 0 && !d.tiro && vezDe(d) === l) { const y = -c.h[l] - 76 - Math.abs(Math.sin(t * 4)) * 5; forma(g, OURO, poli(c.x[l] - 8, y, c.x[l] + 8, y, c.x[l], y + 10)) } }
      for (const b of avesDe(c, relogio(d))) ave(g, b, t, d.tiro && d.bateu && d.voo.ave === b.id);
      if (d.tiro && !(d.bateu && (d.voo.q === 'ave' || d.voo.q === 'longe'))) { // rastro e flecha
        const f = d.voo, cor = CORES[timeDe(d, f.lado)], n = Math.min(f.pontos.length / 2 - 1, saiu * 60 | 0), p = noVoo(f, saiu), arde = f.fogo && saiu >= f.fogo; g.lineCap = 'round';
        for (let i = Math.max(1, n - 16); i <= n; i++) { g.beginPath(); g.moveTo(f.pontos[i * 2 - 2], -f.pontos[i * 2 - 1]); g.lineTo(f.pontos[i * 2], -f.pontos[i * 2 + 1]); g.strokeStyle = arde ? OURO : NEVE; g.globalAlpha = (1 - (n - i) / 17) * .6 * (voando ? 1 : 0); g.lineWidth = arde ? 5 : 2.6; g.stroke() } g.globalAlpha = 1; flecha(g, p, arde, t, cor);
        const teto = (chao - (op.topo || 0)) / e; if (voando && p.y > teto - 6) { forma(g, OURO, poli(limitar(p.x, 10, 390), -teto + 6, limitar(p.x, 10, 390) - 9, -teto + 20, limitar(p.x, 10, 390) + 9, -teto + 20)) }
      }
      for (const p of d.part) { g.globalAlpha = 1 - p.i / p.vida; pinta(g, p.cor, bola(p.x, -p.y, p.r)) } g.globalAlpha = 1;
      for (const x of d.textos) { const u = (t - x.t) / 1.9; g.globalAlpha = u > .75 ? (1 - u) * 4 : 1; escrever(g, x.txt, x.x, -x.y - u * 16, 21 * Math.min(1, .5 + u * 6), x.cor) } g.globalAlpha = 1;
      g.restore();
      for (const f of flocos) { const y = (f.y + t * f.v) % 1, x = ((f.x + mesa.sopro * .012 * (f.v * 14)) % 1 + 1) % 1; g.fillStyle = 'rgba(255,248,239,.75)'; g.fillRect(x * L, y * chao, f.r * 1.6, f.r * 1.6) }
      // placar do duelo e vento
      const s = op.s || 1, lb = (L - 24 * s - 86 * s) / 2; for (const l of [0, 1]) { const x = l ? L - 10 * s - lb : 10 * s, tm = timeDe(d, l), vida = d.tiro && d.bateu && vezDe(d) !== l ? Math.max(0, d.v[l] - d.voo.dano) : d.v[l], y = 10 * s; pinta(g, 'rgba(51,17,15,.82)', caixa(x, y, lb, 44 * s, 11 * s)); g.font = `800 ${14.5 * s}px Nunito,sans-serif`; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = l ? 'right' : 'left'; const nome = nomeDe(d.g[l]) + (d.g[l] && !ligado(d.g[l]) ? ' (saiu)' : ''); g.save(); g.beginPath(); g.rect(x + 6 * s, y, lb - 12 * s, 24 * s); g.clip(); g.fillText(nome, l ? x + lb - 9 * s : x + 9 * s, y + 13 * s); g.restore();
        const lv = lb - 16 * s; pinta(g, '#000', caixa(x + 8 * s, y + 25 * s, lv, 12 * s, 5 * s)); if (vida > 0) pinta(g, vida <= 30 ? OURO : ['#ff5a68', '#2fc48b'][tm], caixa(l ? x + 8 * s + lv * (1 - vida / 100) : x + 8 * s, y + 25 * s, Math.max(10 * s, lv * vida / 100), 12 * s, 5 * s)) }
      const vx = L / 2, vy = 10 * s; pinta(g, 'rgba(51,17,15,.82)', caixa(vx - 40 * s, vy, 80 * s, 62 * s, 11 * s)); g.font = `800 ${13 * s}px Nunito,sans-serif`; g.textAlign = 'center'; g.fillStyle = NEVE; g.fillText('Vento', vx, vy + 12 * s); escrever(g, String(Math.abs(vento)), vx, vy + 48 * s, 20 * s, OURO);
      if (vento) { const q = Math.sign(vento), lg = (9 + Math.abs(vento) * 2) * s, y = vy + 28 * s; risco(g, OURO, 4 * s, vx - q * lg, y, vx + q * (lg - 5 * s), y); pinta(g, OURO, poli(vx + q * (lg + 3 * s), y, vx + q * (lg - 7 * s), y - 7 * s, vx + q * (lg - 7 * s), y + 7 * s)) }
      g.restore();
    }
    const mesa = { D, pts, foco: null, sopro: 0, agora, relogio, vezDe, timeDe, nomeDe, andar, desenhar, atirar, novo, voar, criarCena, ventoDe, avesDe, pontaria, pedirTiro, calmo, mandarTiro: d => { if (ctx.dono) pedirTiro(ctx.eu.n, d[0], d[1]); else ctx.enviar('t', d, uidDono) } };
    ctx.palco.mesaArqueiros = mesa; return mesa; // usado pelos testes
  }

  /* ==================== 4. CELULAR ==================== */
  function montar(ctx) {
    const v = ctx.tela(), g = v.g, M = criarMesa(ctx), eu = ctx.eu.n; let dedo = null, pend = null, mandouMira = 0, avisou = '';
    const meuDuelo = () => { let m; for (const d of M.D.values()) if (d.g.includes(eu) && (!m || d.id > m.id)) m = d; return m };
    const minhaVez = d => d && d.fim < 0 && !d.tiro && d.g[M.vezDe(d)] === eu && ctx.rolando() && !(pend && pend.id === d.id && pend.tiro[3] === d.turno);
    const curso = () => Math.min(150, v.l * .38);
    function mirar(e) { // puxa para trás: a flecha sai para o lado contrário do dedo
      const d = meuDuelo(); if (!d) return; const s = d.g.indexOf(eu) ? -1 : 1, dx = (dedo.x - e.clientX) * s, dy = e.clientY - dedo.y, f = limitar(Math.hypot(dx, dy) / curso() * 100, 0, 100); dedo.f = Math.round(f * 10) / 10; if (f > 4) dedo.a = Math.round(limitar(dx < 0 && dy > 0 ? 88 : Math.atan2(dy, Math.max(.01, dx)) * 180 / Math.PI, -20, 88) * 10) / 10;
      const l = d.g.indexOf(eu); d.alvo[l] = null; d.mira[l] = { a: dedo.a, f: dedo.f }; const t = performance.now(), rival = ctx.jogadores().find(j => j.n === d.g[1 - l]); if (rival && rival.on && t - mandouMira > 260) { mandouMira = t; ctx.enviar('m', [d.id, dedo.a, dedo.f], rival.uid) }
    }
    ctx.evento(v.c, 'pointerdown', e => { const d = meuDuelo(); if (dedo || !minhaVez(d)) return; dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, a: 30, f: 0, turno: d.turno, d: d.id }; try { v.c.setPointerCapture(e.pointerId) } catch {} ctx.som('toque') });
    ctx.evento(v.c, 'pointermove', e => { if (!dedo || e.pointerId !== dedo.id) return; dedo.cx = e.clientX; dedo.cy = e.clientY; mirar(e) });
    const largar = () => { const d = meuDuelo(), l = d && d.g.indexOf(eu); dedo = null; if (d && !d.tiro) d.mira[l] = { a: d.mira[l].a, f: 0 } };
    ctx.evento(v.c, 'pointercancel', e => dedo && e.pointerId === dedo.id && largar());
    ctx.evento(v.c, 'pointerup', e => {
      if (!dedo || e.pointerId !== dedo.id) return; mirar(e); const q = dedo, d = meuDuelo(); if (!minhaVez(d) || d.id !== q.d || d.turno !== q.turno || q.f < 12) { largar(); if (q.f < 12 && minhaVez(d)) ctx.aviso('Puxe mais para trás.', 1300); return }
      dedo = null; const tiro = [q.a, q.f, +M.relogio(d).toFixed(3), d.turno]; if (!ctx.dono) { pend = { id: d.id, tiro, em: performance.now() }; M.atirar(d, tiro) } M.mandarTiro([d.id, tiro]);
    });
    ctx.cada(500, () => { // tiro perdido na rede: manda de novo até a vez virar
      if (pend) { const d = M.D.get(pend.id); if (!d || d.turno !== pend.tiro[3] || d.fim >= 0) pend = null; else if (performance.now() - pend.em > 6500) { pend.em = performance.now(); M.mandarTiro([pend.id, pend.tiro]) } }
      const p = M.pts.get(eu); if (p !== undefined && p !== ctx.pontos()) ctx.definirPontos(p);
    });
    ctx.quadro((dt, t) => {
      for (const d of M.D.values()) M.andar(d, dt); const meu = meuDuelo(), d = meu || [...M.D.values()].find(d => d.fim < 0) || [...M.D.values()][0]; M.foco = d; const L = v.l, A = v.a, base = limitar(A * .15, 84, 112);
      if (!d) { g.fillStyle = '#2b0d33'; g.fillRect(0, 0, L, A); escrever(g, ctx.rolando() ? 'Procurando rival…' : 'Preparem os arcos!', L / 2, A / 2, 26); return }
      M.sopro += M.ventoDe(d.c, d.turno) * dt; M.desenhar(g, d, 0, 0, L, A, { base, dpr: v.c.width / L || 1, topo: 78 });
      const vez = minhaVez(d), resta = Math.max(0, LIMITE - (M.agora() - d.desde)), y = A - base / 2; if (dedo && !vez) largar();
      const chave = d.id + '-' + d.turno; if (vez && avisou !== chave) { avisou = chave; ctx.som('sino'); ctx.vibrar(50) }
      let txt = '', sub = '';
      if (!meu) { txt = 'Esperando rival'; sub = 'Assista a este duelo enquanto isso' } else if (d.fim >= 0) { txt = d.g[d.fim] === eu ? 'Você venceu! +150' : 'Você virou boneco de neve!'; sub = 'Procurando o próximo rival…' }
      else if (vez) { if (dedo) { txt = `${Math.round(dedo.a)}°   ${Math.round(dedo.f)}%`; sub = 'Ângulo e força. Solte para atirar' } else { txt = 'Sua vez! Arraste para trás'; sub = `Atire em ${Math.ceil(resta)} s` } } else if (!d.tiro) { txt = `Vez de ${M.nomeDe(d.g[M.vezDe(d)])}`; sub = 'Os pontilhados são os últimos tiros' }
      if (txt) { g.font = fonte(25); const px = Math.min(25, 25 * (L - 30) / g.measureText(txt).width); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = vez ? '#b3192a' : TINTA; g.font = fonte(px); g.fillText(txt, L / 2, y - 6); g.font = '800 15px Nunito,sans-serif'; g.fillStyle = TINTA; g.fillText(sub, L / 2, y + 18) }
      if (vez) { pinta(g, '#e9cfc4', caixa(20, A - base + 9, L - 40, 7, 3.5)); if (resta > .2) pinta(g, resta < 5 ? '#d63345' : '#12694a', caixa(20, A - base + 9, Math.max(7, (L - 40) * resta / LIMITE), 7, 3.5)) }
      if (dedo) { const r = v.c.getBoundingClientRect(), x0 = dedo.x - r.left, y0 = dedo.y - r.top, x1 = dedo.cx - r.left, y1 = dedo.cy - r.top; g.setLineDash([3, 7]); risco(g, NEVE, 3, x0, y0, x1, y1); g.setLineDash([]); pinta(g, 'rgba(255,248,239,.35)', bola(x0, y0, 9)); g.beginPath(); g.arc(x1, y1, 30, -Math.PI / 2, -Math.PI / 2 + TAU * dedo.f / 100); g.strokeStyle = OURO; g.lineWidth = 5; g.stroke() }
      else if (vez && d.turno < 2) { const s = d.g.indexOf(eu) ? -1 : 1, u = M.calmo ? .7 : Math.min(1, t % 2 / 1.3), x = L / 2 + s * 40 - s * u * 85, yy = A * .5 + u * 55; g.globalAlpha = .85; risco(g, NEVE, 3, L / 2 + s * 40, A * .5, x, yy); forma(g, OURO, bola(x, yy, 13), 2); g.globalAlpha = 1 } // mostra o gesto
    });
  }

  /* ==================== 5. TELÃO ==================== */
  function montarTV(ctx) {
    const v = ctx.tela(), g = v.g, M = criarMesa(ctx); let vento = 0;
    ctx.quadro(dt => {
      const l = [...M.D.values()].slice(0, 10), n = l.length, L = v.l, A = v.a; g.fillStyle = '#2b0d33'; g.fillRect(0, 0, L, A); M.foco = l[0]; if (!n) return escrever(g, 'Preparem os arcos!', L / 2, A / 2, 54);
      const linhas = n > 5 ? 2 : 1, col = Math.ceil(n / linhas), larg = L / col, alt = A / linhas; vento += dt; M.sopro = Math.sin(vento * .3) * 20;
      l.forEach((d, i) => { M.andar(d, dt); const c = i % col, r = i / col | 0, s = limitar(larg / 400, .55, 1.5); M.desenhar(g, d, c * larg + 2, r * alt + 2, larg - 4, alt - 4, { base: 34, dpr: v.c.width / L || 1, topo: 60 * s, s }); if (d.fim >= 0) escrever(g, M.nomeDe(d.g[d.fim]) + ' venceu!', c * larg + larg / 2, r * alt + alt * .42, 30 * s, OURO) });
    });
  }

  Natal.registrar({
    id: 'arqueiros', nome: 'Arqueiros do Polo', resumo: 'duelo de arco e flecha',
    regras: ['Arraste para trás, mire e solte a flecha.', 'Cuidado com as aves: o vento muda todo turno.', 'Passe pela tocha: flecha em chamas fere mais!'],
    duracao: 240, montar, montarTV
  });
}
