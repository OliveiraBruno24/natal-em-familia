/* Fábrica de brinquedos em 3D: dois jogos no mesmo cenário.
   "infiltrados": Noel (e a rena, com 10 ou mais) caça jogadores disfarçados entre duendes de verdade.
   "ultimo-duende": todos disfarçados, quem leva soco sai.
   O dono da sala simula tudo e manda 5 retratos por segundo. Ninguém recebe quem é jogador: só o próprio corpo.
   Partes: 1 mapa e caminhos · 2 partida (dono) · 3 cena 3D · 4 celular · 5 telão */
{
  const W = 6.5, H = 8.5, ANDA = 1.9, CORRE = 3.2, V_NOEL = 2.6, V_RENA = 3, INTRO = 6, FINAL = 6, TAU = Math.PI * 2;
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v)), sorte = (a, b) => a + Math.random() * (b - a), um = l => l[Math.random() * l.length | 0];
  // sala pequena e em pé: cabe inteira na tela do celular, com todos à vista
  const LUGAR = { // [x, z, largura, fundura]
    fornalha: [[-4.6, -7.4, 3.4, 2]], estante: [[-3.3, 7.8, 4.2, 1.1], [2.4, 7.8, 4.2, 1.1]], esteira: [[-1.35, 0, 6.7, 1.3]], treno: [[5.1, 0, 2.6, 3.6]],
    bancada: [[-3.2, -3.7, 2.2, 1.1], [1.6, -3.7, 2.2, 1.1], [-3.2, 3.8, 2.2, 1.1], [1.6, 3.8, 2.2, 1.1]], caldeira: [[5.2, -7.3, 2, 1.8]], arvore: [[.6, -7.6, 1.6, 1.5]]
  };
  const MOLDE = { fornalha: [-17, -12.2, 5, 3.2], estante: [-12, 12.9, 7, 1.4], esteira: [1, 0, 18, 1.7], treno: [15.6, 0, 4.2, 5.4], bancada: [-13.5, 5, 3.2, 1.6], caldeira: [9.6, 12.4, 3, 2.4], arvore: [17, 11, 3, 3] }; // medidas em que cada móvel foi desenhado
  const PAREDES = Object.values(LUGAR).flat();
  let ultimoFim = null; // para a tela de resultado da base

  /* ==================== 1. MAPA E CAMINHOS ==================== */
  const noRet = (x, z, r, f) => Math.abs(x - r[0]) < r[2] / 2 + f && Math.abs(z - r[1]) < r[3] / 2 + f;
  const distRet = (x, z, r) => Math.hypot(Math.max(0, Math.abs(x - r[0]) - r[2] / 2), Math.max(0, Math.abs(z - r[1]) - r[3] / 2));
  const perto = (e, nome, d = .95) => LUGAR[nome].some(r => distRet(e.x, e.z, r) < d);
  const livre = (x, z, f = .4) => Math.abs(x) < W - f && Math.abs(z) < H - f && !PAREDES.some(r => noRet(x, z, r, f));
  function empurrar(p, f = .36) { // tira o corpo de dentro dos móveis
    p.x = limitar(p.x, f - W, W - f); p.z = limitar(p.z, f - H, H - f);
    for (const r of PAREDES) if (noRet(p.x, p.z, r, f)) { const dx = p.x - r[0], dz = p.z - r[1], sx = r[2] / 2 + f - Math.abs(dx), sz = r[3] / 2 + f - Math.abs(dz); if (sx < sz) p.x += (dx < 0 ? -1 : 1) * sx; else p.z += (dz < 0 ? -1 : 1) * sz }
    p.x = limitar(p.x, f - W, W - f); p.z = limitar(p.z, f - H, H - f);
  }
  const C = W * 4, L = H * 4, casa = (x, z) => limitar(Math.floor((z + H) * 2), 0, L - 1) * C + limitar(Math.floor((x + W) * 2), 0, C - 1), meio = i => [(i % C) / 2 - W + .25, (i / C | 0) / 2 - H + .25], ABERTA = Array.from({ length: C * L }, (_, i) => livre(...meio(i), .42));
  const reto = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .3); for (let i = 1; i < n; i++) if (!livre(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true };
  const casaAberta = (x, z) => { let m = casa(x, z), d = 1e9; if (ABERTA[m]) return m; for (let i = 0; i < ABERTA.length; i++) if (ABERTA[i]) { const [a, b] = meio(i), k = Math.hypot(a - x, b - z); if (k < d) { d = k; m = i } } return m };
  function caminho(x, z, X, Z) {
    if (reto([x, z], [X, Z])) return [[X, Z]]; const a = casaAberta(x, z), b = casaAberta(X, Z), de = new Int16Array(C * L).fill(-1), custo = new Float32Array(C * L).fill(1e9), [bx, bz] = meio(b), fila = [[0, a]]; custo[a] = 0;
    while (fila.length) { let k = 0; for (let i = 1; i < fila.length; i++) if (fila[i][0] < fila[k][0]) k = i; const i = fila.splice(k, 1)[0][1]; if (i === b) break; const cx = i % C, cz = i / C | 0;
      for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= C || nz >= L) continue; const j = nz * C + nx; if (!ABERTA[j] || (dx && dz && (!ABERTA[cz * C + nx] || !ABERTA[nz * C + cx]))) continue; const c = custo[i] + (dx && dz ? 1.41 : 1); if (c < custo[j] - .001) { custo[j] = c; de[j] = i; const [x, z] = meio(j); fila.push([c + Math.hypot(x - bx, z - bz) * 2, j]) } } }
    const p = [[X, Z]]; for (let i = b, n = 0; i >= 0 && i !== a && n < 400; i = de[i], n++) p.unshift(meio(i)); const s = []; let o = [x, z]; // corta as curvas à toa
    for (let i = 0; i < p.length;) { let j = p.length - 1; while (j > i && !reto(o, p[j])) j--; s.push(p[j]); o = p[j]; i = j + 1 } return s;
  }
  function pontoEm(nome) { for (let k = 0; k < 40; k++) { const r = um(LUGAR[nome]), l = Math.random() * 4 | 0, f = .62, x = l < 2 ? r[0] + sorte(-.5, .5) * r[2] : r[0] + (l === 2 ? 1 : -1) * (r[2] / 2 + f), z = l < 2 ? r[1] + (l ? 1 : -1) * (r[3] / 2 + f) : r[1] + sorte(-.5, .5) * r[3]; if (livre(x, z)) return [x, z] } return [-1, 2] }
  function pontoLivre() { for (;;) { const x = sorte(1 - W, W - 1), z = sorte(1 - H, H - 1); if (livre(x, z, .5)) return [x, z] } }

  /* ==================== 2. PARTIDA (só no celular do dono) ==================== */
  // item: 0 nada, 1 brinquedo, 2 presente, 3 carvão. est: o que o corpo está fazendo (vai no retrato)
  const E = { parado: 0, anda: 1, corre: 2, mexe: 3, tonto: 4, soco: 5, caido: 6, some: 7, danca: 8, costas: 12 }; // 8 a 11: direções da dança
  function criarPartida(ctx, modo, op) {
    const caca = modo === 'infiltrados', ents = [], P = new Map(), pts = new Map(), eventos = []; let t = 0, fase = 0, fim = null, carvao = 0, meta = 20, chave = -1, chaveEm = 0, danca = null, proxDanca = 38, saiu = 0, proxSaida = 150, comecaram = 0, seqDanca = 0;
    const ev = (...a) => eventos.push(a.map(v => typeof v === 'number' ? Math.round(v * 10) / 10 : v)), dar = (n, q) => { if (n > 0) pts.set(n, (pts.get(n) || 0) + q) };
    const nova = tipo => { const [x, z] = pontoLivre(), e = { id: ents.length, tipo, x, z, d: Math.random() * TAU, est: 0, ate: 0, item: 0, dono: 0, rota: [], espera: sorte(0, 3), alvo: null, corre: false }; ents.push(e); return e };
    const on = ctx.jogadores().filter(j => j.on), ordem = [...on].sort(() => Math.random() - .5);
    if (caca) { // entidade 0 é o Noel; a rena entra com 10 ou mais (duas com 17 ou mais)
      const noel = nova('N'); noel.x = 3.6; noel.z = 2.6; const nR = on.length >= 17 ? 2 : on.length >= 10 ? 1 : 0; let papelNoel = op.papel === 'noel' ? ctx.eu.n : op.papel === 'duende' && ctx.solo ? 0 : (ordem.pop() || {}).n || 0; if (op.papel === 'noel') ordem.splice(ordem.findIndex(j => j.n === papelNoel), 1);
      if (papelNoel) P.set(papelNoel, { papel: 'noel', e: noel }); for (let i = 0; i < nR; i++) { const r = nova('R'), j = ordem.pop(); r.x = 4.6 + i; r.z = 3.4; P.set(j.n, { papel: 'rena', e: r }) }
    }
    const jogam = ordem.map(j => j.n), robos = ctx.solo ? (caca ? (op.papel === 'noel' ? 4 : 2) : 5) : 0; for (let i = 0; i < robos; i++) jogam.push(-1 - i); // n negativo: robô que joga
    const nNpc = limitar(17 - (jogam.length >> 1), 9, 15), lugares = []; for (let i = 0; i < jogam.length + nNpc; i++) lugares.push(nova('D')); lugares.sort(() => Math.random() - .5);
    for (const n of jogam) { const e = lugares.pop(); e.dono = n; P.set(n, { papel: 'duende', e }) } comecaram = jogam.length; meta = Math.max(12, jogam.length * 6);
    const ligado = n => n < 0 || (ctx.jogadores().find(j => j.n === n) || {}).on, vivos = () => [...P].filter(([n, p]) => p.papel === 'duende' && ligado(n));
    const avisar = n => { const p = P.get(n); if (n > 0 && p) op.privado(n, { id: p.papel === 'fora' ? -1 : p.e.id, papel: p.papel, preso: !!p.preso, caiu: !!p.caiu }) };
    const trava = (e, est, s) => { e.est = est; e.ate = t + s; e.rota = []; e.fazer = null }, solto = e => t >= e.ate && e.est !== E.some && e.est !== E.costas;
    const donoDe = e => e.tipo === 'D' ? e.dono : ([...P].find(([, p]) => p.e === e) || [0])[0];
    const frente = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; return (Math.sin(a.d) * dx + Math.cos(a.d) * dz) / d };
    const alvoDe = (e, raio) => { let m, k = raio; for (const o of ents) { if (o === e || o.tipo !== 'D' || o.est === E.some || o.est === E.costas || o.est === E.caido) continue; const d = Math.hypot(o.x - e.x, o.z - e.z); if (d < k && (d < .6 || frente(e, o) > .25)) { k = d; m = o } } return m };
    const cargas = e => ents.filter(o => o.est === E.costas && o.por === e);

    function prender(e) { // chegou ao trenó com alguém nas costas
      if (chave >= 0) return; for (const o of cargas(e)) { o.est = E.some; o.por = null; o.x = 3.3; o.z = 0; const p = P.get(o.dono); if (p) { p.preso = true; avisar(o.dono) } else { o.est = 0 } ev('preso', o.x, o.z) }
    }
    function soltarTodos() { // cada um volta no corpo de outro duende, para ninguém saber quem é
      let n = 0; for (const [k, p] of P) if (p.preso) { n++; const npc = ents.filter(o => o.tipo === 'D' && !o.dono && o.est !== E.some && o.est !== E.costas); p.preso = false; const velho = p.e, novo = um(npc) || velho; velho.dono = 0; velho.est = 0; velho.item = 0; [velho.x, velho.z] = pontoEm('treno'); velho.ate = 0; novo.dono = k; novo.alvo = null; novo.rota = []; p.e = novo; avisar(k) } return n;
    }
    function pegar(e, n) { // Noel ou rena agarra
      if (!solto(e) || t < (e.recarga || 0) || cargas(e).length >= (e.tipo === 'N' ? 3 : 1)) return; e.recarga = t + .5; const o = alvoDe(e, 1.6); if (!o) return; // quem caça nunca para: só o botão recarrega
      const p = o.dono && P.get(o.dono); if (p && ligado(o.dono)) { o.est = E.costas; o.por = e; o.item = 0; o.rota = []; if (chave === o.id) { chave = -1; ev('chavevolta', o.x, o.z) } dar(n, 100); ev('pegou', o.x, o.z); avisar(o.dono) }
      else { e.recarga = t + 2.5; trava(o, E.tonto, 1.2); ev('errou', o.x, o.z, e.id) }
    }
    function terminar(o) { // fim de uma ação demorada
      const k = o.fazendo, n = o.dono; o.fazendo = null;
      if (k === 'carvao') o.item = 3; else if (k === 'brinquedo') o.item = 1; else if (k === 'embrulhar') { o.item = 2; dar(n, 10) }
      else if (k === 'por' || k === 'caldeira') { o.item = 0; dar(n, caca ? 5 : 20) } else if (k === 'trocar') { o.item = 0; if (carvao < meta) carvao++; dar(n, 50); ev('troca', o.x, o.z) }
      else if (k === 'roubar') { const N = ents[0]; if (chave < 0 && Math.hypot(N.x - o.x, N.z - o.z) < 2.6) { chave = o.id; chaveEm = t; dar(n, 60); ev('roubo', 0, 0) } }
      else if (k === 'abrir' && chave === o.id) { const q = soltarTodos(); chave = -1; dar(n, 60 + q * 60); ev('abriu', 4, 0, q) }
    }
    const DURA = { carvao: .9, brinquedo: .7, embrulhar: 1.6, por: .7, caldeira: .8, trocar: 1, roubar: .9, abrir: 2.6 };
    const pode = { carvao: e => !e.item && perto(e, 'fornalha', 1.3), brinquedo: e => !e.item && perto(e, 'estante', 1.3), embrulhar: e => e.item === 1 && perto(e, 'bancada', 1.3), por: e => (e.item === 1 || e.item === 2) && perto(e, 'esteira', 1.3), caldeira: e => e.item === 3 && perto(e, 'caldeira', 1.3), trocar: e => caca && e.item === 3 && perto(e, 'esteira', 1.3),
      roubar: e => caca && chave < 0 && Math.hypot(ents[0].x - e.x, ents[0].z - e.z) < 1.9 && frente(ents[0], e) < .35, abrir: e => caca && chave === e.id && perto(e, 'treno', 1.5) };
    function agir(e, k) { if (!solto(e) || !Object.hasOwn(pode, k) || !pode[k](e)) return false; trava(e, E.mexe, DURA[k]); e.fazendo = k; return true }
    function soco(e) { if (caca || danca || !solto(e)) return; trava(e, E.soco, 1.25); e.batida = t + .25 }
    function acertar(e) {
      const o = alvoDe(e, 1.4); if (!o) return ev('vento', e.x, e.z); const p = o.dono && P.get(o.dono); o.fazendo = null; o.batida = 0; ev('soco', o.x, o.z);
      if (p && ligado(o.dono)) { trava(o, E.caido, 2); o.sai = t + 2; p.papel = 'fora'; p.caiu = true; avisar(o.dono); o.dono = 0; dar(e.dono, 150); for (const [n] of vivos()) dar(n, 15); ev('fora', o.x, o.z, (ctx.jogadores().find(j => j.n === (o.era = [...P].find(([, q]) => q === p)[0])) || { nome: 'Robô' }).nome) } else trava(o, E.caido, 1.6);
    }
    function pedido(n, k) { const p = P.get(n); if (!p || p.preso || p.papel === 'fora' || fase !== 1) return; if (k === 'pegar') { if (p.papel !== 'duende') pegar(p.e, n) } else if (p.papel !== 'duende') return; else if (k === 'soco') soco(p.e); else if (!danca) agir(p.e, k) }
    function mover(n, d) { const p = P.get(n); if (!p || p.papel === 'fora' || p.preso || !Array.isArray(d) || !d.every(Number.isFinite)) return; p.e.alvo = [limitar(d[0], -W, W), limitar(d[1], -H, H)]; p.e.vira = d[2]; p.e.corre = !!d[3]; p.e.pose = d[4] | 0; p.e.sinal = t }
    function entrou(n) { // chegou atrasado ou voltou
      if (fase === 2 || n < 1) return; if (!P.has(n)) { const npc = ents.filter(o => o.tipo === 'D' && !o.dono && solto(o)); if (caca && npc.length > 4) { const e = um(npc); e.dono = n; e.rota = []; e.alvo = null; P.set(n, { papel: 'duende', e }); meta += 6 } else P.set(n, { papel: 'fora', e: ents[0] }) } avisar(n);
    }

    /* robôs */
    const irAte = (e, x, z) => { e.rota = caminho(e.x, e.z, x, z) }, levar = (e, nome, k) => { irAte(e, ...pontoEm(nome)); e.fazer = k };
    function rotina(e) { // o que um duende da fábrica faz
      const r = Math.random(); if (e.item === 1) return r < .85 ? levar(e, 'bancada', 'embrulhar') : levar(e, 'esteira', 'por'); if (e.item === 2) return levar(e, 'esteira', 'por');
      if (e.item === 3) return e.dono < 0 && caca ? levar(e, 'esteira', 'trocar') : caca && r < .28 ? levar(e, 'esteira', null) : levar(e, 'caldeira', 'caldeira');
      if (r < (e.dono < 0 && caca ? .55 : .27)) return levar(e, 'fornalha', 'carvao'); if (r < .68) return levar(e, 'estante', 'brinquedo'); if (r < .86) return irAte(e, ...pontoLivre()); e.espera = sorte(.6, 3);
    }
    function andarRota(e, v, dt) {
      if (!e.rota.length) return false; let resta = v * dt; while (resta > 0 && e.rota.length) { const [x, z] = e.rota[0], dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (d <= resta) { e.x = x; e.z = z; resta -= d; e.rota.shift() } else { e.x += dx / d * resta; e.z += dz / d * resta; virar(e, Math.atan2(dx, dz), dt); resta = 0 } } return true;
    }
    const virar = (e, a, dt) => { const d = Math.atan2(Math.sin(a - e.d), Math.cos(a - e.d)); e.d += d * Math.min(1, dt * 11) };
    function npc(e, dt) {
      if (e.saindo) { if (!andarRota(e, ANDA, dt)) { e.est = E.some; e.ate = 1e9 } else e.est = E.anda; return }
      if (e.espera > 0) { e.espera -= dt; e.est = 0; return } if (!e.rota.length) { if (e.fazer) { const k = e.fazer; e.fazer = null; e.espera = sorte(.1, .9); const r = PAREDES.reduce((m, q) => distRet(e.x, e.z, q) < distRet(e.x, e.z, m) ? q : m); e.d = Math.atan2(limitar(e.x, r[0] - r[2] / 2, r[0] + r[2] / 2) - e.x, limitar(e.z, r[1] - r[3] / 2, r[1] + r[3] / 2) - e.z); agir(e, k); return } rotina(e); if (!e.rota.length) return; e.trote = Math.random() < .05 }
      if (Math.random() < dt * .06) { e.espera = sorte(.3, 1.4); return } andarRota(e, e.trote ? CORRE : ANDA, dt); e.est = e.trote ? E.corre : E.anda; if (!e.rota.length && !e.fazer) e.espera = sorte(.2, 1.8);
    }
    function robo(e, dt) { // robô que joga: rotina normal e, de vez em quando, um soco ou o roubo da chave
      if (!caca) { e.vontade = (e.vontade || sorte(9, 20)) - dt; if (e.vontade < 0) { const o = alvoDe(e, 1.3); if (o && (o.dono > 0 ? Math.random() < .5 : Math.random() < .12)) { soco(e); e.vontade = sorte(9, 20); return } e.vontade = .5 } } else if (chave === e.id && e.fazer !== 'abrir') { levar(e, 'treno', 'abrir'); e.espera = 0 } else if (chave < 0 && [...P].some(([, p]) => p.preso) && pode.roubar(e) && Math.random() < dt * .5) { agir(e, 'roubar'); return } npc(e, dt);
    }
    function cacador(e, dt) { // Noel ou rena sem ninguém no comando
      const v = (e.tipo === 'N' ? V_NOEL : V_RENA) * .92; if (cargas(e).length) { if (!e.indo) { e.indo = true; irAte(e, ...pontoEm('treno')) } if (!andarRota(e, v, dt)) e.indo = false; e.est = E.anda; return } e.indo = false;
      if (e.presa) { const o = e.presa, d = Math.hypot(o.x - e.x, o.z - e.z); if (o.est === E.some || o.est === E.costas || t > e.desiste) e.presa = null; else if (d < 1.2) { virar(e, Math.atan2(o.x - e.x, o.z - e.z), 1); e.presa = null; pegar(e, donoDe(e)); return } else { if (t > (e.recalc || 0)) { e.recalc = t + .4; irAte(e, o.x, o.z) } andarRota(e, v, dt); e.est = E.anda; return } }
      if (t > (e.olha || 0)) { e.olha = t + 1.3; const vis = ents.filter(o => o.tipo === 'D' && solto(o) && Math.hypot(o.x - e.x, o.z - e.z) < 5), s = vis.filter(o => o.dono && ligado(o.dono) && (o.item === 3 && perto(o, 'esteira', 1.6) || o.est === E.corre || chave === o.id)), a = s.length && Math.random() < .55 ? um(s) : vis.length && Math.random() < .06 ? um(vis) : null; if (a) { e.presa = a; e.desiste = t + 7; return } }
      if (!andarRota(e, v * .7, dt)) irAte(e, ...(Math.random() < .5 ? pontoEm(um(['esteira', 'fornalha', 'treno'])) : pontoLivre())); e.est = E.anda;
    }

    /* passo da simulação */
    function acabar(titulo, texto, ganhou) { if (fase === 2) return; fase = 2; fim = [titulo, texto, ganhou]; danca = null; for (const e of ents) if (e.est < 3) e.est = 0 }
    const pct = () => Math.round(carvao / meta * 100);
    function passo(dt) {
      if (fase === 2) return; if (fase === 0) { if (!ctx.rolando()) return; t += dt; if (t >= INTRO) { fase = 1; for (const n of P.keys()) avisar(n) } if (t < 2) return } else t += dt;
      if (!caca && fase === 1) { // hora da dança
        if (!danca && t > proxDanca) { danca = { i: -1, muda: t + 2.2, dir: 0 }; for (const e of ents) if (e.est < 3) e.est = 0; ev('danca', 0, 0) }
        if (danca && t >= danca.muda) { danca.i++; if (danca.i >= 6) { danca = null; proxDanca = t + sorte(28, 38) } else { let d; do d = 1 + (Math.random() * 4 | 0); while (d === danca.dir); danca.dir = d; danca.seq = ++seqDanca; danca.muda = t + Math.max(1.35, 2.1 - danca.i * .13); for (const e of ents) { e.dancou = 0; e.pose = 0; e.passo = t + sorte(.4, .95); e.erra = Math.random() < .05 ? 1 + (Math.random() * 4 | 0) : 0 } } }
        if (t > proxSaida) { proxSaida = t + 7; const l = ents.filter(o => !o.dono && o.est !== E.some && !o.saindo && solto(o)); if (l.length > 3 && !danca) { const e = um(l); e.saindo = true; e.item = 0; irAte(e, -W + .6, 0); e.espera = 0 } } }
      for (const e of ents) {
        if (e.sai && t > e.sai) { e.sai = 0; e.est = E.some; e.ate = 1e9 } if (e.est === E.some) continue; if (e.est === E.costas) { e.x = e.por.x; e.z = e.por.z; continue }
        if (e.batida && t >= e.batida) { e.batida = 0; acertar(e) } if (t < e.ate) { if (e.alvo) e.alvo = [e.x, e.z]; continue } if (e.fazendo) terminar(e); if (e.est >= 3 && e.est < 8) e.est = 0;
        const n = donoDe(e), gente = n > 0 && ligado(n);
        if (danca) { const eu = gente ? e.pose : t > e.passo ? e.erra || danca.dir : 0; e.est = eu && danca.i >= 0 ? E.danca + eu - 1 : 0; if (gente && eu === danca.dir && e.dancou !== danca.seq) { e.dancou = danca.seq; dar(n, 5) } continue } if (e.est >= 8) e.est = 0;
        if (gente) { const lim = e.tipo === 'N' ? V_NOEL : e.tipo === 'R' ? V_RENA : e.corre ? CORRE : ANDA; if (e.alvo) { const dx = e.alvo[0] - e.x, dz = e.alvo[1] - e.z, d = Math.hypot(dx, dz), anda = Math.min(d, Math.max(lim * .9, Math.min(d / .24, lim * 1.35)) * dt); if (d > 4) { e.x = e.alvo[0]; e.z = e.alvo[1] } else if (d > .04) { e.x += dx / d * anda; e.z += dz / d * anda; virar(e, Math.atan2(dx, dz), dt); e.est = e.corre ? E.corre : E.anda; e.parou = t } else { if (t - (e.parou || 0) > .12) e.est = 0; if (Number.isFinite(e.vira)) virar(e, e.vira, dt) } empurrar(e) } else e.est = 0 }
        else if (e.tipo !== 'D') { if (fase === 1) cacador(e, dt) } else if (n < 0) robo(e, dt); else npc(e, dt);
        if (e.tipo !== 'D' && perto(e, 'treno', 1.1) && cargas(e).length) prender(e);
      }
      if (fase !== 1) return; if (chave >= 0) { const l = ents[chave]; if (t - chaveEm > 20 || !l.dono || l.est === E.some) { chave = -1; ev('chavevolta', ents[0].x, ents[0].z) } }
      const v = vivos();
      if (caca) { const soltos = v.filter(([, p]) => !p.preso); // fim da caçada
        if (v.length && !soltos.length) { for (const [n, p] of P) if (p.papel !== 'duende') dar(n, 250); acabar('O Natal foi salvo!', `Noel prendeu todos. O saco ficou com ${pct()}% de carvão.`, 'noel') }
        else if (carvao >= meta || ctx.restante() <= FINAL) { for (const [n, p] of v) dar(n, p.preso ? 60 : 180); acabar('O Natal acabou!', `${pct()}% do saco de brinquedos é carvão.`, 'duendes') } }
      else if ((comecaram > 1 && v.length <= 1) || !v.length || ctx.restante() <= FINAL) { for (const [n] of v) dar(n, v.length === 1 ? 250 : 100); const nm = v.map(([n]) => (ctx.jogadores().find(j => j.n === n) || { nome: 'Um robô' }).nome); acabar(v.length === 1 ? nm[0] + ' venceu!' : v.length ? 'Empate!' : 'Ninguém sobrou!', v.length === 1 ? 'Foi o último duende em pé.' : v.length ? 'Sobraram: ' + nm.slice(0, 6).join(', ') + (nm.length > 6 ? ' e outros' : '') + '.' : 'Todos caíram.', 'ultimo') }
    }
    const temChave = () => chave;
    function retrato(comPontos) {
      const l = []; for (const e of ents) l.push(Math.round(e.x * 20), Math.round(e.z * 20), Math.round(((e.d % TAU + TAU) % TAU) * 10), e.est === E.costas ? E.costas + cargas(e.por).indexOf(e) : e.est, e.est === E.costas ? e.por.id : e.item + (chave === e.id ? 10 : 0));
      const v = vivos(), m = { t: Math.round(t * 1000), k: ents.map(e => e.tipo).join(''), e: l, j: [fase, pct(), caca ? v.filter(([, p]) => p.preso).length : comecaram - v.length, caca ? v.length : comecaram, chave >= 0 ? 1 : 0], v: eventos.splice(0) }; if (danca) m.d = [danca.i, danca.dir]; if (fim) m.f = fim; if (comPontos) m.p = [...pts]; return m;
    }
    return { ents, P, pts, passo, retrato, pedido, mover, entrou, avisar, temChave, get t() { return t }, get fase() { return fase }, get danca() { return danca }, pode, _: { soltarTodos, agir, pegar, soco, trava, dancar: () => { proxDanca = 0 }, avancar: s => { t += s } } };
  }

  /* ==================== 3. CENA 3D ==================== */
  let lib; const carregar3D = () => lib = lib || new Promise((ok, nao) => { if (window.THREE) return ok(); const s = document.createElement('script'); s.src = 'lib/three.min.js?v=160'; s.onload = ok; s.onerror = () => { lib = null; s.remove(); nao(Error('sem internet')) }; document.head.append(s) });
  const PELE = '#ffd3a8', ROUPAS = ['#1f9e5a', '#2f7fd1', '#d63345', '#8a4fc4', '#e08a1e', '#1aa3a3'];
  function criarCena(ctx, topoTV) {
    const T = THREE, c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none'; ctx.palco.prepend(c);
    const R = new T.WebGLRenderer({ canvas: c, antialias: (devicePixelRatio || 1) < 2.5, powerPreference: 'high-performance' }); R.outputColorSpace = T.SRGBColorSpace;
    const S = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 120); S.background = new T.Color('#2a0f1c'); S.add(new T.HemisphereLight('#fff1dc', '#7a4038', 2.1)); const sol = new T.DirectionalLight('#ffe2b0', 1.7); sol.position.set(-8, 18, 10); S.add(sol); const fogo = new T.PointLight('#ff7a2a', 22, 7, 1.7); fogo.position.set(-4.6, 1.6, -5.6); S.add(fogo);
    const lixo = [R], mat = o => { const m = new T.MeshLambertMaterial(o); lixo.push(m); return m }, porCor = mat({ vertexColors: true }), tingido = mat({ color: '#fff' });
    const peca = (g, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, ex = 1, ey = 1, ez = 1) => [g, cor, new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(ex, ey, ez))];
    function juntar(l) { // uma malha só, com a cor em cada vértice: poucas chamadas de desenho
      const p = [], n = [], k = [], cor = new T.Color(); for (const [g0, cc, m] of l) { const g = (g0.index ? g0.toNonIndexed() : g0.clone()).applyMatrix4(m); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); cor.set(cc); for (let i = 0; i < g.attributes.position.count; i++) k.push(cor.r, cor.g, cor.b); g.dispose() }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(k, 3)); lixo.push(g); return g;
    }
    const cx = (x, y, z) => new T.BoxGeometry(x, y, z), cil = (a, b, h, s = 10) => new T.CylinderGeometry(a, b, h, s), esf = (r, a = 12, b = 9) => new T.SphereGeometry(r, a, b), cone = (r, h, s = 10) => new T.ConeGeometry(r, h, s);

    /* sala */
    const tela2 = (l, a, f) => { const k = document.createElement('canvas'); k.width = l; k.height = a; f(k.getContext('2d')); const x = new T.CanvasTexture(k); x.colorSpace = T.SRGBColorSpace; lixo.push(x); return x };
    const piso = tela2(256, 256, g => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.fillStyle = ['#b97a4a', '#ad7042', '#c28452', '#b37447'][(i * 3 + j * 2) % 4]; g.fillRect(j * 128 + (i % 2 ? 64 : 0), i * 64, 128, 64); if (i % 2 && j) g.fillRect(-64, i * 64, 128, 64); g.fillStyle = '#7f4a2a'; g.fillRect(0, i * 64, 256, 3); g.fillRect((j * 128 + (i % 2 ? 64 : 0)) % 256, i * 64, 3, 64) } }); piso.wrapS = piso.wrapT = T.RepeatWrapping; piso.repeat.set(W / 1.6, H / 1.6);
    const chao = new T.Mesh(new T.PlaneGeometry(W * 2, H * 2), mat({ map: piso })); chao.rotation.x = -Math.PI / 2; S.add(chao); lixo.push(chao.geometry);
    const F = [], por = (...a) => F.push(peca(...a));
    // leva as peças desenhadas no molde para o lugar e o tamanho de verdade
    const encaixar = (de, m, a, alt) => { const M = new T.Matrix4().makeTranslation(a[0], 0, a[1]).multiply(new T.Matrix4().makeScale(a[2] / m[2], alt, a[3] / m[3])).multiply(new T.Matrix4().makeTranslation(-m[0], 0, -m[1])); for (let i = de; i < F.length; i++) F[i][2].premultiply(M) };
    const movel = (nome, alt, f) => LUGAR[nome].forEach(a => { const de = F.length; f(...MOLDE[nome]); encaixar(de, MOLDE[nome], a, alt) });
    por(cx(W * 2 + .8, 2.8, .4), '#8f2338', 0, 1.4, -H - .2); por(cx(W * 2 + .8, .3, .5), '#f6e6d3', 0, .15, -H - .1); por(cx(W * 2 + .8, .25, .55), '#f6e6d3', 0, 2.8, -H - .15); for (const s of [-1, 1]) { por(cx(.4, .7, H * 2 + .8), '#7a1c30', s * (W + .2), .35, 0); por(cx(.46, .14, H * 2 + .8), '#f6e6d3', s * (W + .2), .74, 0) } por(cx(W * 2 + .8, .3, .4), '#7a1c30', 0, .15, H + .2);
    for (const X of [-1.7, 2.9]) { const de = F.length, x = 0; por(cx(3.2, 2.4, .2), '#f6e6d3', x, 2.7, .05); por(cx(2.8, 2, .24), '#27406e', x, 2.7, .07); por(cx(.14, 2, .3), '#f6e6d3', x, 2.7, .08); por(cx(2.8, .14, .3), '#f6e6d3', x, 2.7, .08); por(cx(3.5, .3, .5), '#fffaf2', x, 1.55, .2); for (let i = 0; i < 6; i++) por(esf(.06, 5, 4), '#fff', x - 1.2 + i * .47, 2.1 + (i * 37 % 13) / 10, .22); encaixar(de, [0, 0, 1, 1], [X, -H, .52, .6], .56) }
    for (let i = 0; i < 26; i++) por(esf(.09, 6, 5), ['#ffd45e', '#ff5a5a', '#58d68d', '#5ab4ff'][i % 4], -W + .25 + i * .5, 2.6 - Math.abs(Math.sin(i * .6)) * .25, -H + .15); // luzinhas
    movel('fornalha', 0.62, (x, z, l, f) => { por(cx(l, 3, f), '#8c4a3a', x, 1.5, z); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) por(cx(.85, .42, .06), (i + j) % 2 ? '#a55a45' : '#7c3f32', x - 2 + i * 1 + (j % 2) * .1, .35 + j * .58, z + f / 2 + .02); por(cx(2.2, 1.5, .2), '#2a1512', x, 1, z + f / 2 + .06); por(cone(.7, 1.1, 7), '#ff7a1f', x, .85, z + f / 2 + .12, 0, 0, 0, 1, 1, .3); por(cone(.4, .75, 7), '#ffd45e', x, .7, z + f / 2 + .22, 0, 0, 0, 1, 1, .3); por(cil(.7, .9, 3, 10), '#6d3a30', x, 4.2, z); for (let i = 0; i < 16; i++) por(new T.DodecahedronGeometry(.3), i % 3 ? '#2d2a33' : '#403c49', x + 1.5 + (i * 7 % 10) / 9, .2 + (i % 4) * .18, z + f / 2 + .1 + (i * 3 % 5) / 12, i, i * 2) });
    movel('estante', 0.72, (x, z, l, f) => { por(cx(l, .15, f), '#7a4526', x, .3, z); por(cx(l, .15, f), '#7a4526', x, 1.2, z); for (const s of [-1, 0, 1]) por(cx(.15, 1.3, f), '#5f3419', x + s * (l / 2 - .08), .65, z); for (let i = 0; i < 9; i++) { const X = x - l / 2 + .55 + i * .74, k = ROUPAS[i % 6]; if (i % 3 === 0) { por(cx(.45, .4, .45), k, X, 1.5, z) } else if (i % 3 === 1) por(esf(.26, 8, 6), k, X, 1.54, z); else { por(esf(.24, 8, 6), '#a8693c', X, 1.48, z); por(esf(.18, 8, 6), '#a8693c', X, 1.8, z) } por(cx(.4, .35, .5), ROUPAS[(i + 2) % 6], X, .58, z) } });
    movel('esteira', 0.75, (x, z, l, f) => { por(cx(l, .5, f - .3), '#5a5f70', x, .35, z); por(cx(l, .12, f - .35), '#33363f', x, .66, z); for (const s of [-1, 1]) por(cx(l, .22, .16), '#e2b13c', x, .72, z + s * (f / 2 - .08)); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) por(cil(.12, .16, .5, 7), '#3a3d48', x - l / 2 + 1 + i * (l - 2) / 6, .2, z + s * .6); por(cx(1.4, 1.5, f + .3), '#c0293f', x - l / 2 + .3, 1.05, z); por(cx(1.5, .2, f + .4), '#fff', x - l / 2 + .3, 1.85, z) });
    movel('bancada', 0.72, (x, z, l, f) => { por(cx(l, .16, f), '#c98a55', x, .95, z); for (const a of [-1, 1]) for (const b of [-1, 1]) por(cx(.18, .9, .18), '#7a4526', x + a * (l / 2 - .2), .45, z + b * (f / 2 - .2)); por(cx(.8, .6, .7), '#d63345', x - .8, 1.33, z); por(cx(.82, .62, .14), '#ffd45e', x - .8, 1.33, z); por(cil(.16, .16, .8, 8), '#58b7e8', x + .5, 1.15, z - .2, 0, 0, Math.PI / 2); por(cil(.16, .16, .8, 8), '#58d68d', x + .6, 1.15, z + .25, 0, .3, Math.PI / 2) });
    movel('caldeira', 0.62, (x, z) => { por(cil(1.1, 1.2, 2, 12), '#3d6b78', x, 1, z); por(esf(1.1, 12, 8), '#4d8394', x, 2, z); por(cil(.25, .25, 2, 8), '#2c4d57', x, 3.4, z); por(cx(.9, .7, .2), '#ff8a30', x, .8, z - 1.15); por(cil(1.24, 1.24, .15, 12), '#e2b13c', x, 1.5, z) });
    movel('arvore', 0.56, (x, z) => { por(cil(.3, .35, 1, 8), '#6d3a20', x, .5, z); [[1.8, 2, 1.7], [1.4, 1.8, 2.8], [1, 1.6, 3.8]].forEach(([r, h, y], k) => { por(cone(r, h, 12), ['#14663f', '#1a7c4c', '#22935b'][k], x, y, z); for (let i = 0; i < 7; i++) por(esf(.13, 6, 5), ['#ffd45e', '#ff5a5a', '#5ab4ff'][i % 3], x + Math.cos(i * .9 + k) * r * .72, y - h * .22, z + Math.sin(i * .9 + k) * r * .72) }); por(new T.OctahedronGeometry(.35), '#ffd45e', x, 4.85, z); for (let i = 0; i < 3; i++) por(cx(.7, .5, .7), ROUPAS[i + 1], x - 1.4 + i * 1.2, .25, z - 1.4) });
    movel('treno', 0.62, (x, z, l, f) => { for (const s of [-1, 1]) { por(cx(.16, .16, f + .8), '#e2b13c', x + s * 1.5, .12, z); for (const q of [-1.6, 1.6]) por(cx(.14, .5, .14), '#e2b13c', x + s * 1.5, .4, z + q) } por(cx(l - .6, .3, f - .4), '#a81a30', x, .75, z); for (const s of [-1, 1]) por(cx(.25, 1, f - .4), '#c8243c', x + s * (l / 2 - .4), 1.2, z); por(cx(l - .6, 1.6, .25), '#c8243c', x, 1.5, z - f / 2 + .3); por(cx(l - .4, .16, .35), '#ffd45e', x, 2.35, z - f / 2 + .3); por(cx(l - .6, .8, .25), '#c8243c', x, 1.1, z + f / 2 - .3) });
    por(cx(5, .02, 1.9), '#b3192a', -.8, .01, 5.75); por(cx(4.7, .03, 1.6), '#f6e6d3', -.8, .01, 5.75); por(cx(4.4, .04, 1.3), '#12694a', -.8, .01, 5.75);
    S.add(new T.Mesh(juntar(F), porCor));
    const saco = new T.Mesh(juntar([peca(esf(1.35, 14, 10), '#9c6b3f', 0, 1, 0, 0, 0, 0, 1, .95, 1), peca(cil(.35, .6, .5, 10), '#8a5b33', 0, 2.25, 0), peca(cil(.48, .48, .14, 10), '#ffd45e', 0, 2.12, 0), peca(cx(.5, .45, .2), '#ffd45e', 0, 1.7, 1.2), peca(new T.TorusGeometry(.17, .05, 6, 10), '#d9d9e2', 0, 2, 1.2), peca(cx(.09, .18, .05), '#33110f', 0, 1.68, 1.32)]), porCor); saco.position.set(5.1, .5, 0); saco.rotation.y = -Math.PI / 2; S.add(saco);
    const letreiro = (txt, x, y, z) => { const t = tela2(256, 64, g => { g.font = '400 40px "Lilita One",Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 11; g.lineJoin = 'round'; g.strokeStyle = '#33110f'; g.strokeText(txt, 128, 33); g.fillStyle = '#fff8ef'; g.fillText(txt, 128, 33) }), m = new T.SpriteMaterial({ map: t, depthTest: false, transparent: true }); lixo.push(m); const s = new T.Sprite(m); s.scale.set(2.5, .62, 1); s.position.set(x, y, z); s.renderOrder = 5; S.add(s); return s };
[['Fornalha', -4.6, 2.2, -6.5], ['Brinquedos', -3.3, 1.5, 7.8], ['Brinquedos', 2.4, 1.5, 7.8], ['Esteira', -1.2, 1.1, .75], ['Trenó', 5.1, 2.5, 0], ['Caldeira', 5.2, 1.9, -6.6], ...LUGAR.bancada.map(b => ['Embrulho', b[0], .55, b[1] + .75])].forEach(a => letreiro(...a));

    /* duendes: várias cópias das mesmas peças */
    const MAX = 48, inst = (g, m, n = MAX) => { const i = new T.InstancedMesh(g, m, n); i.frustumCulled = false; i.count = 0; S.add(i); lixo.push(i); return i };
    const G = {
      fixo: inst(juntar([peca(esf(.36), PELE, 0, 1.08, 0), peca(cone(.1, .38, 6), PELE, .42, 1.12, 0, 0, 0, -1.25), peca(cone(.1, .38, 6), PELE, -.42, 1.12, 0, 0, 0, 1.25), peca(esf(.055, 6, 5), '#2a1512', .13, 1.13, .33), peca(esf(.055, 6, 5), '#2a1512', -.13, 1.13, .33), peca(esf(.07, 6, 5), '#ff9d7a', 0, 1.04, .37), peca(cil(.375, .375, .13, 12), '#fffaf2', 0, 1.27, 0), peca(cil(.33, .34, .1, 10), '#33110f', 0, .55, 0), peca(cx(.16, .13, .06), '#ffd45e', 0, .55, .33), peca(esf(.11, 7, 6), '#fffaf2', 0, 1.98, -.16)]), porCor),
      roupa: inst(juntar([peca(cil(.22, .4, .55, 10), '#fff', 0, .6, 0)]), tingido), gorro: inst(juntar([peca(cone(.35, .72, 10), '#fff', 0, 1.62, -.06, -.17)]), tingido),
      braco: inst(juntar([peca(cil(.09, .1, .4, 7), '#fff', 0, -.18, 0)]), tingido, MAX * 2), mao: inst(juntar([peca(esf(.11, 7, 6), '#fffaf2', 0, -.42, 0)]), porCor, MAX * 2), perna: inst(juntar([peca(cil(.09, .09, .3, 7), '#fffaf2', 0, -.12, 0), peca(cx(.17, .13, .32), '#7a2a1c', 0, -.28, .06), peca(esf(.06, 6, 5), '#ffd45e', 0, -.24, .24)]), porCor, MAX * 2),
      brinquedo: inst(juntar([peca(esf(.2, 8, 6), '#c98a55', 0, 0, 0), peca(esf(.15, 8, 6), '#c98a55', 0, .26, 0), peca(esf(.06, 6, 5), '#a8693c', .12, .38, 0), peca(esf(.06, 6, 5), '#a8693c', -.12, .38, 0)]), porCor), presente: inst(juntar([peca(cx(.44, .36, .4), '#d63345'), peca(cx(.46, .38, .1), '#ffd45e'), peca(cx(.1, .38, .42), '#ffd45e')]), porCor), carvao: inst(juntar([peca(new T.DodecahedronGeometry(.2), '#2d2a33', 0, 0, 0), peca(new T.DodecahedronGeometry(.15), '#46414f', .17, .04, .05, 1), peca(new T.DodecahedronGeometry(.14), '#1c1a21', -.13, .07, .06, 2)]), porCor),
      chave: inst(juntar([peca(new T.TorusGeometry(.12, .04, 6, 10), '#ffd45e', 0, .12, 0), peca(cx(.06, .3, .06), '#ffd45e', 0, -.12, 0), peca(cx(.14, .05, .05), '#ffd45e', .06, -.24, 0)]), porCor, 4), sombra: inst(new T.CircleGeometry(.42, 14).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#3a1410', transparent: true, opacity: .32, depthWrite: false }))
    }; lixo.push(G.sombra.geometry, G.sombra.material);
    const sem = ctx.aleatorio() * 1e6 | 0, corDe = i => { const h = (i * 2654435761 + sem) >>> 0; return [ROUPAS[h % 6], ROUPAS[(h >>> 5) % 6]] }, tint = new T.Color(); for (let i = 0; i < MAX; i++) { const [a, b] = corDe(i); G.roupa.setColorAt(i, tint.set(a)); G.gorro.setColorAt(i, tint.set(b)); G.braco.setColorAt(i * 2, tint.set(a)); G.braco.setColorAt(i * 2 + 1, tint.set(a)) }
    function grande(rena) { // Noel ou rena: peças separadas, só há um ou dois
      const g = new T.Group(), M = l => { const m = new T.Mesh(juntar(l), porCor); return m }; let corpo, b, p;
      if (!rena) { corpo = M([peca(esf(.62), '#c8182e', 0, 1.05, 0, 0, 0, 0, 1, 1.08, .92), peca(cil(.6, .64, .16, 14), '#33110f', 0, .92, 0), peca(cx(.26, .22, .1), '#ffd45e', 0, .92, .6), peca(cil(.6, .68, .18, 14), '#fffaf2', 0, .55, 0), peca(esf(.4), PELE, 0, 1.92, 0), peca(esf(.4), '#fffaf2', 0, 1.72, .12, 0, 0, 0, 1, .95, .8), peca(esf(.09, 7, 6), '#ff9d7a', 0, 1.93, .4), peca(esf(.055, 6, 5), '#2a1512', .14, 2.02, .35), peca(esf(.055, 6, 5), '#2a1512', -.14, 2.02, .35), peca(cil(.42, .42, .16, 12), '#fffaf2', 0, 2.17, 0), peca(cone(.39, .8, 12), '#c8182e', 0, 2.55, -.1, -.25), peca(esf(.13, 7, 6), '#fffaf2', 0, 2.92, -.21)]); b = [-1, 1].map(s => { const m = M([peca(cil(.14, .16, .6, 8), '#c8182e', 0, -.28, 0), peca(cil(.18, .18, .1, 8), '#fffaf2', 0, -.55, 0), peca(esf(.15, 8, 6), '#12694a', 0, -.68, 0)]); m.position.set(s * .6, 1.42, 0); return m }); p = [-1, 1].map(s => { const m = M([peca(cil(.17, .17, .4, 8), '#a31326', 0, -.15, 0), peca(cx(.28, .22, .44), '#2a1512', 0, -.38, .06)]); m.position.set(s * .25, .5, 0); return m }) }
      else { corpo = M([peca(esf(.45), '#9a6236', 0, .95, 0, 0, 0, 0, 1, 1.2, .9), peca(esf(.3), '#e8c79a', 0, .9, .22, 0, 0, 0, 1, 1.2, .8), peca(cil(.36, .4, .16, 12), '#c8182e', 0, 1.38, 0), peca(esf(.36), '#9a6236', 0, 1.72, 0), peca(esf(.24), '#c99a66', 0, 1.62, .28), peca(esf(.12, 8, 6), '#ff2d3d', 0, 1.7, .52), peca(esf(.06, 6, 5), '#2a1512', .16, 1.84, .28), peca(esf(.06, 6, 5), '#2a1512', -.16, 1.84, .28), ...[-1, 1].flatMap(s => [peca(cone(.1, .34, 6), '#9a6236', s * .42, 1.82, 0, 0, 0, -s * 1.2), peca(cil(.045, .06, .6, 6), '#5f3419', s * .24, 2.25, 0, 0, 0, -s * .35), peca(cil(.035, .045, .32, 6), '#5f3419', s * .44, 2.35, 0, 0, 0, -s * 1.1), peca(cil(.03, .04, .26, 6), '#5f3419', s * .27, 2.58, 0, 0, 0, s * .3)])]); b = [-1, 1].map(s => { const m = M([peca(cil(.1, .11, .5, 7), '#9a6236', 0, -.22, 0), peca(cil(.12, .13, .14, 7), '#33110f', 0, -.5, 0)]); m.position.set(s * .43, 1.25, 0); return m }); p = [-1, 1].map(s => { const m = M([peca(cil(.12, .12, .4, 7), '#9a6236', 0, -.15, 0), peca(cil(.15, .16, .16, 7), '#33110f', 0, -.38, 0)]); m.position.set(s * .2, .47, 0); return m }) }
      const sm = new T.Mesh(G.sombra.geometry, G.sombra.material); sm.scale.setScalar(1.6); sm.position.y = .03; g.add(corpo, ...b, ...p, sm); g.b = b; g.p = p; g.corpo = corpo; g.visible = false; S.add(g); return g;
    }
    const grandes = [grande(false), grande(true), grande(true)];
    const chato = (g, cor, o = 1) => { const m = new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: o, depthWrite: false }); lixo.push(m, g); const k = new T.Mesh(g, m); k.visible = false; k.renderOrder = 2; S.add(k); return k };
    const anel = chato(new T.RingGeometry(.52, .68, 26).rotateX(-Math.PI / 2), '#ffc94d', .95), mira = chato(new T.RingGeometry(.55, .78, 26).rotateX(-Math.PI / 2), '#ff3b4e', .95), f2 = new T.Shape(); f2.moveTo(0, 1.55); f2.lineTo(.34, .95); f2.lineTo(-.34, .95); const seta = chato(new T.ShapeGeometry(f2).rotateX(Math.PI / 2), '#ffc94d', .95); seta.material.side = T.DoubleSide;
    const gota = new T.Mesh(cone(.2, .36, 4), new T.MeshBasicMaterial({ color: '#ffc94d', depthTest: false })); gota.rotation.x = Math.PI; gota.renderOrder = 6; gota.visible = false; lixo.push(gota.geometry, gota.material); S.add(gota);
    const poeira = inst(new T.OctahedronGeometry(.14), mat({ color: '#fff' }), 60), graos = []; lixo.push(poeira.geometry); for (let i = 0; i < 60; i++) poeira.setColorAt(i, tint.set('#fff'));
    const estouro = (x, z, cor, n = 12, y = 1) => { for (let i = 0; i < n && graos.length < 60; i++) { const a = Math.random() * TAU, v = sorte(1, 4); graos.push({ x, y, z, a: Math.cos(a) * v, b: sorte(2, 5), c: Math.sin(a) * v, v: sorte(.5, 1), cor }) } };
    const carga = Array.from({ length: 7 }, (_, i) => ({ u: i / 7, c: false, q: i % 2 }));

    const base = new T.Matrix4(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), um3 = new T.Vector3(1, 1, 1), nada = new T.Matrix4().makeScale(0, 0, 0);
    const matriz = (m, x, y, z, rx, ry, rz, s = 1) => m.compose(v3.set(x, y, z), q.setFromEuler(eu.set(rx, ry, rz, 'YXZ')), um3.setScalar(s));
    // pose: braços [frente], pernas, inclinação. est segue a tabela E
    function pose(est, t, i, item) {
      const w = est === 2 ? 13 : 9, s = Math.sin(t * w + i), o = { be: 0, bd: 0, pe: 0, pd: 0, y: 0, rx: 0, rz: 0, le: .22, ld: .22 };
      if (est === 1 || est === 2) { const k = est === 2 ? .95 : .6; o.pe = s * k; o.pd = -s * k; o.be = -s * k; o.bd = s * k; o.y = Math.abs(Math.cos(t * w + i)) * .06; o.rx = est === 2 ? .2 : .05 } else if (est === 0) o.y = Math.sin(t * 2.2 + i) * .012;
      if (item) { o.be = o.bd = -1.25; o.le = o.ld = -.1 } if (est === 3) { o.be = -1.2 + Math.sin(t * 16) * .4; o.bd = -1.2 - Math.sin(t * 16) * .4; o.rx = .18 }
      if (est === 4) { o.rz = Math.sin(t * 9) * .2; o.be = o.bd = -2.7 } if (est === 5) { o.bd = -1.6; o.rx = .22; o.be = .5 }
      if (est >= 8 && est < 12) { const b = Math.abs(Math.sin(t * 7)) * .07; o.y = b; if (est === 8) { o.be = o.bd = -3; o.le = o.ld = .3 } else if (est === 9) { o.y = -.12; o.be = o.bd = -.5; o.le = o.ld = .9; o.pe = -.7; o.pd = .7 } else { const e = est === 10; o.rz = e ? .3 : -.3; o.le = o.ld = 1.5; if (e) o.ld = 2.4; else o.le = 2.4 } } return o; // 8 cima, 9 baixo, 10 esquerda, 11 direita
    }
    function duende(i, e, t) {
      const des = e.est === 7; if (des) { for (const k of ['fixo', 'roupa', 'gorro', 'sombra']) G[k].setMatrixAt(i, nada); for (const k of ['braco', 'mao', 'perna']) { G[k].setMatrixAt(i * 2, nada); G[k].setMatrixAt(i * 2 + 1, nada) } return }
      const costas = e.est >= 12, o = pose(costas ? 4 : e.est, t, i, costas ? 0 : e.item % 10); let ry = e.d; if (e.est >= 8 && e.est < 12) ry = 0;
      if (e.est === 6) matriz(base, e.x, .22, e.z, -Math.PI / 2, ry, 0); else if (costas) matriz(base, e.x, e.y, e.z, .5, ry, o.rz); else matriz(base, e.x, o.y, e.z, o.rx, ry, o.rz);
      for (const k of ['fixo', 'roupa', 'gorro']) G[k].setMatrixAt(i, base); G.sombra.setMatrixAt(i, costas ? nada : matriz(m2, e.x, .03, e.z, 0, 0, 0));
      for (const s of [0, 1]) { const l = s ? 1 : -1; m2.multiplyMatrices(base, matriz(m1, l * .27, .82, 0, s ? o.bd : o.be, 0, l * (s ? o.ld : o.le))); G.braco.setMatrixAt(i * 2 + s, m2); G.mao.setMatrixAt(i * 2 + s, m2); m2.multiplyMatrices(base, matriz(m1, l * .14, .34, 0, s ? o.pd : o.pe, 0, 0)); G.perna.setMatrixAt(i * 2 + s, m2) }
      if (!costas && e.item) { const k = e.item % 10; if (k) { const M = G[['', 'brinquedo', 'presente', 'carvao'][k]]; M.setMatrixAt(M.count++, m2.multiplyMatrices(base, matriz(m1, 0, .78, .5, 0, 0, 0))) } if (e.item >= 10) G.chave.setMatrixAt(G.chave.count++, m2.multiplyMatrices(base, matriz(m1, .42, .6 + Math.sin(t * 6) * .03, .1, 0, t * 3, 0, 1.25))) }
    }
    const dim = { l: 0, a: 0 }, cantos = [-1, 1].flatMap(x => [[x * (W + .4), 0, H + .4], [x * (W + .4), .8, H + .4], [x * (W + .4), 0, -H - .4], [x * (W + .4), 2.9, -H - .4]]).map(p => new T.Vector3(...p)); let qual = Math.min(topoTV ? 1.5 : 2, devicePixelRatio || 1), lento = 0;
    function medir() { // câmera parada: a sala inteira cabe entre o placar e os botões
      const r = ctx.palco.getBoundingClientRect(); dim.l = r.width || 1; dim.a = r.height || 1; R.setPixelRatio(qual); R.setSize(dim.l, dim.a, false); cam.aspect = dim.l / dim.a; cam.updateProjectionMatrix();
      const alto = 1 - 2 * (topoTV ? 10 : 38) / dim.a, baixo = -1 + 2 * (topoTV ? 10 : 156) / dim.a; let melhor = null;
      const ver = (p, d) => { cam.position.set(0, d * Math.sin(p), d * Math.cos(p)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); let x = 0, y0 = 9, y1 = -9; for (const c of cantos) { v3.copy(c).project(cam); x = Math.max(x, Math.abs(v3.x)); y0 = Math.min(y0, v3.y); y1 = Math.max(y1, v3.y) } return [x, y0, y1] };
      for (let g = 62; g >= 44; g -= 2) { const p = g * Math.PI / 180; let a = 14, b = 110; for (let i = 0; i < 14; i++) { const d = (a + b) / 2, [x, y0, y1] = ver(p, d); if (x < .99 && y1 - y0 < alto - baixo) b = d; else a = d } if (!melhor || b < melhor[1] - .4) melhor = [p, b] }
      const [, y0, y1] = ver(...melhor); cam.projectionMatrix.elements[9] = -((alto + baixo) / 2 - (y0 + y1) / 2); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    } medir(); const ro = new ResizeObserver(medir); ro.observe(ctx.palco);
    ctx.aoLimpar(() => { ro.disconnect(); lixo.forEach(x => { try { x.dispose() } catch {} }); try { R.forceContextLoss() } catch {} c.remove() });
    return {
      estouro, cam, R, corDe,
      desenhar(l, t, dt, q0) { // l: corpos já no lugar; q0: { eu, mira, meta, pct, presos }
        if (dt > .034) { if (++lento > 90 && qual > .8) { qual = Math.max(.75, qual * .8); lento = 0; medir() } } else if (lento > 0) lento -= .5; // celular fraco: menos pontos na tela
        for (const k of ['brinquedo', 'presente', 'carvao', 'chave']) G[k].count = 0; let nd = 0, ng = 1; grandes.forEach(g => { g.visible = false });
        for (const e of l) if (e.tipo !== 'D') { const g = e.tipo === 'N' ? grandes[0] : grandes[ng++]; if (!g) continue; const o = pose(e.est === 5 ? 3 : e.est, t, 0, 0); g.visible = true; g.position.set(e.x, o.y, e.z); g.rotation.set(o.rx, e.d, o.rz, 'YXZ'); g.b[0].rotation.set(o.be, 0, -.3 - o.le * .5); g.b[1].rotation.set(o.bd, 0, .3 + o.ld * .5); g.p[0].rotation.x = o.pe; g.p[1].rotation.x = o.pd }
        for (const e of l) if (e.tipo === 'D') { if (e.est >= 12) { const p = l[e.item]; if (p) { e.x = p.x - Math.sin(p.d) * .6; e.z = p.z - Math.cos(p.d) * .6; e.y = 1 + (e.est - 12) * .7; e.d = p.d } } duende(nd++, e, t) } G.fixo.count = G.roupa.count = G.gorro.count = G.sombra.count = nd; G.braco.count = G.mao.count = G.perna.count = nd * 2;
        if (!q0.semItens) for (const k of carga) { k.u += dt * .09; if (k.u > 1) { k.u -= 1; k.c = Math.random() * 100 < q0.pct } const x = -4.2 + k.u * 6, M = k.c ? G.carvao : k.q ? G.presente : G.brinquedo; M.setMatrixAt(M.count++, matriz(m1, x, .74, 0, 0, k.q, 0, 1)) }
        for (let i = graos.length - 1; i >= 0; i--) { const p = graos[i]; if ((p.v -= dt) <= 0) { graos.splice(i, 1); continue } p.b -= 9 * dt; p.x += p.a * dt; p.y = Math.max(.1, p.y + p.b * dt); p.z += p.c * dt } poeira.count = graos.length; graos.forEach((p, i) => { poeira.setMatrixAt(i, matriz(m1, p.x, p.y, p.z, t * 4, t * 3 + i, 0, Math.min(1, p.v * 2))); poeira.setColorAt(i, tint.set(p.cor)) }); if (poeira.instanceColor) poeira.instanceColor.needsUpdate = true;
        for (const k in G) G[k].instanceMatrix.needsUpdate = true; poeira.instanceMatrix.needsUpdate = true; const inc = Math.min(1, q0.presos / 5), tr = q0.presos ? Math.sin(t * 11) * .035 : 0; saco.scale.set(1 + inc * .22 + tr, 1 + inc * .22 - tr, 1 + inc * .22 + tr).multiplyScalar(.68); saco.rotation.z = tr; fogo.intensity = 20 + Math.sin(t * 13) * 4 + Math.sin(t * 7.3) * 3;
        const e = q0.eu; anel.visible = gota.visible = !!e; seta.visible = !!(e && q0.meta); if (e) { anel.position.set(e.x, .05, e.z); gota.position.set(e.x, (e.tipo === 'N' ? 3.5 : 2.6) + Math.sin(t * 4) * .1, e.z); gota.rotation.y = t * 2; if (q0.meta) { seta.position.set(e.x, .06, e.z); seta.rotation.y = Math.atan2(q0.meta[0] - e.x, q0.meta[1] - e.z) } } mira.visible = !!q0.mira; if (q0.mira) mira.position.set(q0.mira.x, .06, q0.mira.z);
        R.render(S, cam);
      }
    };
  }

  /* recebe retratos e devolve os corpos no lugar certo, um pouco atrasados para o movimento ficar liso */
  function criarFilme() {
    const fila = []; let folga = null, ult; const ler = (m, i) => { const e = m.e, o = i * 5; return { tipo: m.k[i], x: e[o] / 20, z: e[o + 1] / 20, d: e[o + 2] / 10, est: e[o + 3], item: e[o + 4] } };
    return { get ult() { return ult }, por(m) { const a = performance.now(); if (ult && m.t < ult.t) return; const f = a - m.t; folga = folga === null || Math.abs(f - folga) > 2500 ? f : f < folga ? f : folga + (f - folga) * .03; ult = m; fila.push(m); if (fila.length > 12) fila.shift() },
      ler, agora() { // corpos no instante mostrado
        if (!ult) return []; const t = performance.now() - folga - 290; while (fila.length > 2 && fila[1].t <= t) fila.shift(); const a = fila[0], b = fila[1] || a, u = b.t > a.t ? limitar((t - a.t) / (b.t - a.t), 0, 1) : 1, l = [];
        for (let i = 0; i < b.k.length; i++) { const q = ler(b, i); if (i < a.k.length) { const p = ler(a, i); if (Math.hypot(p.x - q.x, p.z - q.z) < 4) { q.x = p.x + (q.x - p.x) * u; q.z = p.z + (q.z - p.z) * u } q.d = p.d + Math.atan2(Math.sin(q.d - p.d), Math.cos(q.d - p.d)) * u; if (u < .5) { q.est = p.est; q.item = p.item } } l.push(q) } return l } };
  }

  /* ==================== 4. CELULAR ==================== */
  const CSS = `<style>.fd [hidden]{display:none!important}.fd{position:absolute;inset:0;pointer-events:none;font-weight:800;color:#fff8ef;overflow:hidden}.fd-alto{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:6px;justify-content:center;flex-wrap:wrap}.fd-alto span{background:#33110fd9;border-radius:99px;padding:5px 13px;font-size:15px}.fd-alto .al{background:#ffc94d;color:#33110f}
  .fd-dica{position:absolute;left:12px;right:12px;top:43px;text-align:center;font-size:17px;text-shadow:0 2px 0 #33110f,0 0 8px #33110f,0 0 3px #33110f}.fd-b{position:absolute;pointer-events:auto;touch-action:none;border-radius:50%;display:grid;place-items:center;text-align:center;line-height:1.05;border:4px solid #33110f;color:#33110f;box-shadow:0 5px 0 #33110f88}.fd-b.off{opacity:.42}.fd-b.ap{transform:translateY(4px);box-shadow:none}.fd-a{right:14px;bottom:62px;width:90px;height:90px;background:#ffc94d;font:400 16px "Lilita One",Nunito,sans-serif}.fd-c{right:114px;bottom:66px;width:70px;height:70px;background:#fff8ef;font-size:14px;overflow:hidden}
  .fd-p{position:absolute;width:112px;height:112px;margin:-56px;border-radius:50%;border:4px solid #fff8ef99;background:#33110f44}.fd-p i{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px;border-radius:50%;background:#fff8ef}
  .fd-papel{position:absolute;inset:0;display:grid;place-content:center;gap:10px;text-align:center;padding:24px;background:#33110fcc;font-size:18px}.fd-papel h2{font-size:38px}.fd-papel b{color:#ffc94d;font:400 72px "Lilita One",Nunito,sans-serif;line-height:1}.fd-seta{position:absolute;left:50%;bottom:26px;width:124px;height:124px;margin-left:-62px}.fd-tv .fd-seta{left:84%;bottom:36%;width:22vh;height:22vh;margin-left:-11vh}.fd-tv .fd-danca{left:66%;top:18%}.fd-tv .fd-alto{right:66%;flex-direction:column;align-items:flex-start}.fd-seta svg{width:100%;height:100%;display:block;filter:drop-shadow(0 5px 0 #33110f)}.fd-danca{position:absolute;left:0;right:0;top:40px;text-align:center;font:400 25px "Lilita One",Nunito,sans-serif;text-shadow:0 3px 0 #33110f,0 0 6px #33110f}.fd-vinheta{position:absolute;inset:0;box-shadow:inset 0 0 70px 24px #ff2d3d;opacity:0;transition:opacity .25s}</style>`;
  const FLECHA = '<svg viewBox="0 0 100 100"><path d="M50 6 92 50H68V94H32V50H8Z" fill="#ffc94d" stroke="#33110f" stroke-width="6" stroke-linejoin="round"/></svg>', GIRO = { 1: 0, 2: 180, 3: -90, 4: 90 };
  const NOME = { carvao: 'Pegar carvão', brinquedo: 'Pegar brinquedo', embrulhar: 'Embru&shy;lhar', por: 'Pôr na esteira', caldeira: 'Jogar na caldeira', trocar: 'Trocar por carvão', roubar: 'Roubar a chave', abrir: 'Abrir o saco', pegar: 'Agarrar', soco: 'Soco' };
  const DURACAO = { carvao: .9, brinquedo: .7, embrulhar: 1.6, por: .7, caldeira: .8, trocar: 1, roubar: .9, abrir: 2.6, soco: 1.25 };

  function jogar(ctx, modo) {
    const caca = modo === 'infiltrados', tv = ctx.tv, filme = criarFilme(), hud = document.createElement('div'); ultimoFim = null; hud.className = tv ? 'fd fd-tv' : 'fd'; ctx.palco.insertAdjacentHTML('beforeend', CSS); ctx.palco.append(hud);
    let cena, eu = null, papel = '', preso = false, corpo = null, travado = 0, pegaEm = 0, uidDono, folego = 1, corre = false, partida = null, ultT = -1, acabou = false, dancaVista = '', chaveSumiu = 0, mandouPedido = 0;
    const Qs = new URLSearchParams(location.search); let papelTreino = Qs.get('papel'); if (caca && ctx.solo && !papelTreino) { try { papelTreino = localStorage.getItem('fd-papel') === 'duende' ? 'noel' : 'duende'; localStorage.setItem('fd-papel', papelTreino) } catch { papelTreino = 'duende' } }

    hud.innerHTML = tv ? '<div class="fd-alto" style="font-size:2vw"></div><div class="fd-danca" style="font-size:3.4vw"></div><div class="fd-seta" hidden></div><div class="fd-papel" hidden></div>' : `<div class="fd-vinheta"></div><div class="fd-alto"></div><div class="fd-danca"></div><div class="fd-seta" hidden></div><div class="fd-dica"></div><div class="fd-p" hidden><i></i></div><div class="fd-b fd-c"${caca ? '' : ' style="right:214px"'}>Correr</div><div class="fd-b fd-a off"></div>${caca ? '' : '<div class="fd-b fd-a fd-s" style="right:114px;background:#ff6b5e;font-size:20px">Soco</div>'}<div class="fd-papel"><p>Montando a fábrica…</p></div>`;
    const $ = s => hud.querySelector(s), alto = $('.fd-alto'), painel = $('.fd-papel'), seta = $('.fd-seta'), txtDanca = $('.fd-danca'), dica = $('.fd-dica'), bA = $('.fd-a:not(.fd-s)'), bC = $('.fd-c'), bS = $('.fd-s'), pau = $('.fd-p'); seta.innerHTML = FLECHA; const por = (el, h) => { if (el && el.h !== h) { el.h = h; el.innerHTML = h } };

    function receberPapel(m) { const troca = eu !== m.id; eu = m.id; papel = m.papel; preso = m.preso; if (troca) corpo = null; if (papel === 'fora' && m.caiu) { ctx.aviso('Você levou um soco e saiu!', 3000); ctx.som('erro'); ctx.vibrar([160, 60, 160]) } if (preso) { ctx.som('erro'); ctx.vibrar([120, 60, 120]) } }
    function receber(m) { // retrato novo
      filme.por(m); if (m.p) { const p = m.p.find(q => q[0] === ctx.eu.n); if (p && p[1] !== ctx.pontos()) ctx.definirPontos(p[1]) }
      for (const [k, x, z, extra] of m.v || []) { const cor = { pegou: '#ff5a5a', errou: '#5ab4ff', preso: '#ffd45e', soco: '#ffd45e', abriu: '#ffd45e', roubo: '#ffd45e' }[k]; if (cor && cena && k !== 'roubo') cena.estouro(x, z, cor, k === 'abriu' ? 30 : 12);
        const eMeu = corpo && Math.hypot(corpo.x - x, corpo.z - z) < 9; if (k === 'pegou') { ctx.som('sino'); ctx.aviso('Um infiltrado foi agarrado!', 1800) } else if (k === 'errou') { if (eMeu || tv) ctx.som('erro'); if (papel === 'noel' || papel === 'rena') { if (extra === eu) { pegaEm = performance.now() + 2500; ctx.aviso('Esse era um duende de verdade!', 2200) } } } else if (k === 'roubo') { ctx.som('motor'); ctx.aviso('Roubaram a chave do Noel!', 2600) } else if (k === 'chavevolta') ctx.aviso('A chave voltou para o Noel.', 2000); else if (k === 'abriu') { ctx.som('vitoria'); ctx.aviso(extra ? `O saco abriu: ${extra} ${extra > 1 ? 'fugiram' : 'fugiu'}!` : 'O saco abriu, mas estava vazio.', 2600) } else if (k === 'troca') { if (caca && (papel !== 'duende' || eMeu)) ctx.som('madeira') } else if (k === 'soco') { if (eMeu || tv) ctx.som('madeira') } else if (k === 'fora') ctx.aviso(extra + ' caiu fora!', 2000); else if (k === 'danca') { ctx.som('sino'); ctx.vibrar(60) } }
      if (m.f && !acabou) { acabou = true; ultimoFim = { titulo: m.f[0], texto: m.f[1] }; const p = /(\d+)%/.exec(m.f[1]); painel.hidden = false; por(painel, `<h2>${ctx.esc(m.f[0])}</h2>${p ? `<b>${p[1]}%</b><p>${ctx.esc(m.f[1])}</p>` : `<p>${ctx.esc(m.f[1])}</p>`}`); ctx.som('vitoria'); if (!tv) ctx.depois(5200, () => ctx.terminar()) }
      else if (caca && !m.f) ultimoFim = { titulo: 'Fim de jogo!', texto: `${m.j[1]}% do saco de brinquedos é carvão.` }
    }
    ctx.ouvir('s', (m, j) => { if (ctx.dono) return; if (j) uidDono = j.uid; receber(m) }); ctx.ouvir('eu', m => receberPapel(m));
    if (ctx.dono) {
      partida = criarPartida(ctx, modo, { papel: papelTreino, privado: (n, m) => { if (n === ctx.eu.n) receberPapel(m); else { const j = ctx.jogadores().find(j => j.n === n); if (j) ctx.enviar('eu', m, j.uid) } } }); ctx.palco.fabrica = partida; receberPapel({ id: partida.P.get(ctx.eu.n).e.id, papel: partida.P.get(ctx.eu.n).papel });
      ctx.ouvir('i', (d, j) => j && partida.mover(j.n, d)); ctx.ouvir('a', (k, j) => j && partida.pedido(j.n, k)); ctx.ouvir('quero', (d, j) => j && partida.entrou(j.n));
      let ant = performance.now(), n = 0; ctx.cada(50, () => { const a = performance.now(); let dt = Math.min(1, (a - ant) / 1000); ant = a; while (dt > 0) { partida.passo(Math.min(.1, dt)); dt -= .1 } }); ctx.cada(200, () => { const m = partida.retrato(++n % 5 === 0 || partida.fase === 2); receber(m); if (!ctx.solo) ctx.enviar('s', m) });
    } else if (!tv) { const pedir = () => { if (!papel) ctx.enviar('quero', 1, uidDono) }; ctx.depois(250, pedir); ctx.cada(1500, pedir) }

    const acao = k => { if (k === 'pegar') pegaEm = performance.now() + 620; else travado = performance.now() + DURACAO[k] * 1000 + 120; ctx.som(k === 'soco' ? 'arremesso' : 'toque'); ctx.vibrar(20); if (ctx.dono) partida.pedido(ctx.eu.n, k); else ctx.enviar('a', k, uidDono) };
    let agora = null; const dedo = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, teclas = {};
    if (!tv) {
      const zona = ctx.palco; ctx.evento(zona, 'pointerdown', e => { if (dedo.id !== null || e.target.closest('.fd-b')) return; dedo.id = e.pointerId; const r = zona.getBoundingClientRect(); dedo.x = e.clientX; dedo.y = e.clientY; dedo.dx = dedo.dy = 0; pau.hidden = false; pau.style.left = e.clientX - r.left + 'px'; pau.style.top = e.clientY - r.top + 'px'; pau.firstChild.style.transform = '' });
      ctx.evento(window, 'pointermove', e => { if (e.pointerId !== dedo.id) return; let dx = e.clientX - dedo.x, dy = e.clientY - dedo.y; const d = Math.hypot(dx, dy); if (d > 46) { dx *= 46 / d; dy *= 46 / d } dedo.dx = dx / 46; dedo.dy = dy / 46; pau.firstChild.style.transform = `translate(${dx}px,${dy}px)` });
      const larga = e => { if (e.pointerId === dedo.id) { dedo.id = null; dedo.dx = dedo.dy = 0; pau.hidden = true } }; ctx.evento(window, 'pointerup', larga); ctx.evento(window, 'pointercancel', larga);
      const botao = (b, f, g) => { ctx.evento(b, 'pointerdown', e => { b.classList.add('ap'); b.dedo = e.pointerId; f() }); const s = e => { if (b.dedo === e.pointerId) { b.dedo = null; b.classList.remove('ap'); g && g() } }; ctx.evento(window, 'pointerup', s); ctx.evento(window, 'pointercancel', s) };
      botao(bA, () => { if (agora && performance.now() > travado) acao(agora) }); botao(bC, () => { corre = true }, () => { corre = false }); if (bS) botao(bS, () => { if (papel === 'duende' && performance.now() > travado && !filme.ult?.d && filme.ult?.j[0] === 1) acao('soco') });
      ctx.evento(window, 'keydown', e => { teclas[e.key.toLowerCase()] = 1; if (e.key === ' ' && agora && !e.repeat && performance.now() > travado) acao(agora); if (e.key.toLowerCase() === 'x' && bS && !e.repeat && papel === 'duende' && performance.now() > travado) acao('soco') }); ctx.evento(window, 'keyup', e => { teclas[e.key.toLowerCase()] = 0 });
      ctx.cada(200, () => { if (!corpo || preso || papel === 'fora' || !filme.ult) return; const d = [Math.round(corpo.x * 100) / 100, Math.round(corpo.z * 100) / 100, Math.round(corpo.d * 100) / 100, corpo.correndo ? 1 : 0, corpo.pose || 0], k = d.join(); if (k === ultT && performance.now() - mandouPedido < 1000) return; ultT = k; mandouPedido = performance.now(); if (ctx.dono) partida.mover(ctx.eu.n, d); else ctx.enviar('i', d, uidDono) });
    }
    const controle = () => { let x = dedo.dx + (teclas.arrowright || teclas.d ? 1 : 0) - (teclas.arrowleft || teclas.a ? 1 : 0), y = dedo.dy + (teclas.arrowdown || teclas.s ? 1 : 0) - (teclas.arrowup || teclas.w ? 1 : 0); const d = Math.hypot(x, y); return d < .28 ? [0, 0] : [x / d, y / d] };
    const centro = (nome, e) => { let m, k = 1e9; for (const r of LUGAR[nome]) { const d = distRet(e.x, e.z, r); if (d < k) { k = d; m = r } } return [limitar(e.x, m[0] - m[2] / 2, m[0] + m[2] / 2), limitar(e.z, m[1] - m[3] / 2, m[1] + m[3] / 2)] };

    function intro(m) { // papel secreto, enquanto a partida não começa
      const falta = Math.ceil(INTRO - m.t / 1000); if (m.j[0] !== 0) { if (!acabou) painel.hidden = true; return } painel.hidden = false; if (tv) return por(painel, `<h2 style="font-size:6vw">${caca ? 'Quem é infiltrado?' : 'O último duende'}</h2><p>${caca ? 'Noel procura os falsos duendes.' : 'Finja ser da fábrica e ache os outros.'}</p>`);
      const c = { noel: ['Você é o Noel!', 'Ache os infiltrados e agarre.', 'Leve ao trenó. Se errar, a mão recarrega.'], rena: ['Você é a rena!', 'Ajude o Noel a agarrar infiltrados.', 'Você corre mais e leva um por vez.'], duende: caca ? ['Você é infiltrado!', 'Pegue carvão e ponha na esteira.', 'Finja ser um duende da fábrica.'] : ['Qual é você?', 'Mexa-se e descubra seu duende.', 'Ache os outros jogadores e dê um soco.'], fora: ['Você entrou tarde', 'Assista a esta partida.', ''] }[papel] || ['Quase lá…', '', '']; por(painel, `<h2>${c[0]}</h2><p>${c[1]}<br>${c[2]}</p><b>${falta > 0 && ctx.rolando() ? falta : ''}</b>`);
    }
    let quadroAnt = performance.now(); ctx.quadro((dt, tq) => {
      const aq = performance.now(); dt = Math.min(.25, (aq - quadroAnt) / 1000); quadroAnt = aq; // celular lento anda na mesma velocidade
      const m = filme.ult; if (!cena || !m) return; const l = filme.agora(), J = m.j, vivo = eu !== null && eu >= 0 && m.k[eu] && !preso && papel !== 'fora'; let meu = null, meta = null, mira = null; agora = null; intro(m);
      if (!tv && vivo) {
        const s = filme.ler(m, eu), preso2 = s.est >= 12 || s.est === 7 || s.est === 6; if (!corpo) corpo = { x: s.x, z: s.z, d: s.d, pose: 0 }; const trav = J[0] !== 1 || preso2 || (s.est >= 3 && s.est < 8) || performance.now() < travado, [cx, cz] = controle();
        corpo.pose = m.d && (cx || cz) ? (Math.abs(cx) > Math.abs(cz) ? (cx < 0 ? 3 : 4) : cz < 0 ? 1 : 2) : 0; const andando = !trav && !m.d && (cx || cz); corpo.correndo = !!(andando && papel === 'duende' && (corre || teclas.shift) && folego > .02 && !corpo.cansou); if (corpo.correndo) folego = Math.max(0, folego - dt / 3); else folego = Math.min(1, folego + dt / 7); if (folego <= .02) corpo.cansou = true; else if (folego > .3) corpo.cansou = false;
        if (preso2) { const k = l[eu]; corpo.x = k.x; corpo.z = k.z } else if (andando) { const v = papel === 'noel' ? V_NOEL : papel === 'rena' ? V_RENA : corpo.correndo ? CORRE : ANDA; for (let i = 0, n = Math.ceil(dt / .04); i < n; i++) { corpo.x += cx * v * dt / n; corpo.z += cz * v * dt / n; empurrar(corpo) } const a = Math.atan2(cx, cz), dd = Math.atan2(Math.sin(a - corpo.d), Math.cos(a - corpo.d)); corpo.d += dd * Math.min(1, dt * 14) } else if (Math.hypot(s.x - corpo.x, s.z - corpo.z) > 2) { corpo.x = s.x; corpo.z = s.z }
        meu = l[eu]; if (!preso2) { meu.x = corpo.x; meu.z = corpo.z; meu.d = corpo.d; if (s.est >= 3 && s.est < 8) meu.est = s.est; else meu.est = m.d ? (corpo.pose ? 7 + corpo.pose : 0) : andando ? (corpo.correndo ? 2 : 1) : performance.now() < travado ? 3 : 0; meu.item = s.item } meu.tipo = m.k[eu];
        const c = { x: corpo.x, z: corpo.z }, item = s.item % 10, chave = s.item >= 10, solto = !trav && !m.d; let d = '';
        if (papel === 'noel' || papel === 'rena') { const cheio = l.filter(o => o.est >= 12 && o.item === eu).length; let k = 1.6; for (const o of l) if (o.tipo === 'D' && o.est < 12 && o.est !== 7 && o.est !== 6) { const dx = o.x - c.x, dz = o.z - c.z, q = Math.hypot(dx, dz), f = (Math.sin(corpo.d) * dx + Math.cos(corpo.d) * dz) / (q || 1); if (q < k && (q < .6 || f > .25)) { k = q; mira = o } } if (cheio) { meta = centro('treno', c); d = J[4] ? 'Sem a chave, o trenó não abre!' : 'Leve ao trenó para trancar'; if (cheio >= (papel === 'noel' ? 3 : 1)) mira = null } else d = 'Observe: quem leva carvão à esteira?'; if (J[4] && !cheio) d = 'Ache quem está com a chave dourada!'; if (mira && solto && performance.now() > pegaEm) agora = 'pegar' }
        else { const N = caca && l[0], atras = N && !J[4] && Math.hypot(N.x - c.x, N.z - c.z) < 1.6 && (Math.sin(N.d) * (c.x - N.x) + Math.cos(N.d) * (c.z - N.z)) / (Math.hypot(N.x - c.x, N.z - c.z) || 1) < .25; let k = null;
          if (chave && perto(c, 'treno', 1.1)) k = 'abrir'; else if (atras) k = 'roubar'; else if (caca && item === 3 && perto(c, 'esteira')) k = 'trocar'; else if (item === 3 && perto(c, 'caldeira')) k = 'caldeira'; else if (!item && perto(c, 'fornalha')) k = 'carvao'; else if (!item && perto(c, 'estante')) k = 'brinquedo'; else if (item === 1 && perto(c, 'bancada')) k = 'embrulhar'; else if ((item === 1 || item === 2) && perto(c, 'esteira')) k = 'por'; if (solto) agora = k;
          const ir = chave ? 'treno' : item === 3 ? (caca ? 'esteira' : 'caldeira') : item === 1 ? 'bancada' : item === 2 ? 'esteira' : caca ? 'fornalha' : 'estante'; meta = centro(ir, c); d = s.est >= 12 ? 'Você foi agarrado! Torça pela chave' : chave ? 'Corra ao trenó e abra o saco!' : item === 3 && caca ? 'Leve o carvão à esteira' : item === 3 ? 'Leve o carvão à caldeira' : item === 1 ? 'Embrulhe na bancada' : item === 2 ? 'Ponha na esteira' : caca ? (J[2] ? 'Roube a chave por trás do Noel!' : 'Pegue carvão na fornalha') : 'Pegue um brinquedo e finja trabalhar'; if (caca && N && !J[4]) $('.fd-vinheta').style.opacity = limitar(1 - (Math.hypot(N.x - c.x, N.z - c.z) - 1.1) / 2.4, 0, .5); }
        por(dica, m.d || J[0] !== 1 ? '' : caca ? d : 'Mexa-se e descubra qual é você');
      } else if (!tv) { por(dica, preso ? 'Preso no saco! Alguém precisa roubar a chave' : J[0] === 1 && papel === 'fora' ? 'Você está fora. Assista até o fim' : ''); $('.fd-vinheta').style.opacity = 0 }
      if (!tv) { const mostra = vivo && J[0] === 1 && !m.d; bA.style.display = mostra ? '' : 'none'; bC.style.display = mostra && papel === 'duende' ? '' : 'none'; if (bS) bS.style.display = mostra ? '' : 'none'; const r = agora || (papel === 'noel' || papel === 'rena' ? 'pegar' : null); if (caca) por(bA, r === 'pegar' && performance.now() < pegaEm ? 'Espere' : r ? NOME[r] : 'Ação'); if (!caca) por(bA, 'Ação'); bA.classList.toggle('off', caca && !agora); if (bS) bS.classList.toggle('off', performance.now() < travado); bC.style.background = `linear-gradient(#fff8ef ${100 - folego * 100}%, #58d68d 0)` }
      por(alto, J[0] === 0 ? '' : caca ? `<span>Presos ${J[2]} de ${J[3]}</span><span>Carvão ${J[1]}%</span>${J[4] ? '<span class="al">Chave roubada!</span>' : ''}` : `<span>Restam ${J[3] - J[2]} de ${J[3]}</span>`);
      if (m.d) { const k = m.d.join(); if (k !== dancaVista) { dancaVista = k; if (m.d[0] >= 0) ctx.som('bipe') } por(txtDanca, m.d[0] < 0 ? 'Hora da dança!' : tv ? 'Siga a seta!' : 'Arraste para o lado da seta!'); seta.hidden = m.d[0] < 0; seta.style.transform = `rotate(${GIRO[m.d[1]] || 0}deg)` } else { por(txtDanca, ''); seta.hidden = true }
      cena.desenhar(tv && caca ? l.map(o => o.est >= 12 ? o : { ...o, item: 0 }) : l, tq, dt, { eu: caca && meu && meu.est < 12 ? meu : null, mira, meta: caca && J[0] === 1 ? meta : null, pct: caca ? J[1] : 0, presos: caca ? J[2] : 0 });
    });
    const montarCena = (vez = 0) => carregar3D().then(() => { if (!ctx.palco.isConnected) return; try { cena = criarCena(ctx, tv); ctx.palco.cena3d = cena } catch (e) { console.error(e); painel.hidden = false; por(painel, '<h2>Sem 3D aqui</h2><p>Este celular não abriu o 3D. Atualize o navegador ou assista no telão.</p>') } }, () => { if (vez < 6 && ctx.palco.isConnected) ctx.depois(1500, () => montarCena(vez + 1)); else por(painel, '<h2>Sem internet</h2><p>Não consegui baixar a fábrica.</p>') }); montarCena();
  }

  const comum = modo => ({ montar: ctx => jogar(ctx, modo), montarTV: ctx => jogar(ctx, modo), cooperativo: true, resultado: () => ultimoFim || { titulo: 'Fim de jogo!', texto: '' } });
  Natal.registrar({ id: 'infiltrados', nome: 'Duendes infiltrados', resumo: 'Noel caça falsos duendes', regras: ['Infiltrados trocam brinquedos por carvão na esteira.', 'Noel agarra os infiltrados e tranca no trenó.', 'Roube a chave por trás para soltar todos.'], duracao: INTRO + 300 + FINAL, ...comum('infiltrados') });
  Natal.registrar({ id: 'ultimo-duende', nome: 'O último duende', resumo: 'ache e soque os outros', regras: ['Mexa-se para descobrir qual duende é você.', 'Um soco tira um jogador. Errou? Fica parado.', 'Na dança, siga a seta e veja quem erra.'], duracao: INTRO + 240 + FINAL, ...comum('ultimo-duende') });
}
