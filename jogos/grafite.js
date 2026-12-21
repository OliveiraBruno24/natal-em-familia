/* Grafite de Natal: o celular é uma lata de spray e a tinta fica na parede, em realidade aumentada.
   Medidas da parede em mm: origem no centro da primeira folha vista, x para a direita, y para baixo.
   A pose é guardada como "quadro": os 4 pontos da parede vistos pelos cantos da metade central da tela. */
{
  /* ---------- medidas ---------- */
  const LADO_FOLHA = 190 * 6 / 8;              // lado do quadrado preto impresso
  const LARG = 3072, ALT = 2048, MM_PX = 2;    // mural em mm; 2 mm por pixel
  const MP_L = LARG / MM_PX, MP_A = ALT / MM_PX, LADRILHO = 256;
  const AMOSTRA = 1 / 30;                      // um ponto de tinta a cada 33 ms
  const SEM_FOLHA = .7;                        // segundos que a pose aguenta sem ver folha
  const TEMPO_VOTO = 35, TEMPO_FIM = 7, CELULA = 24, PONTOS_AREA = 600, PONTOS_CELULA = .4, BONUS = 300;

  const CORES = [
    ['Vermelho', '#d8202f'], ['Verde', '#17a35c'], ['Pinheiro', '#0c5639'], ['Dourado', '#ffc02e'],
    ['Neve', '#fffaf0'], ['Gelo', '#4fb4ea'], ['Madeira', '#80482a'], ['Carvão', '#221d28']];
  const TEMAS = ['Pinheiro', 'Trenó', 'Boneco de neve', 'Papai Noel', 'Rena', 'Presentes', 'Sino', 'Casinha na neve', 'Meia de Natal', 'Vela'];
  const TIMES = ['Noel', 'Duendes'];
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- álgebra ---------- */
  function resolver(A, b) { // sistema linear por eliminação; null se não tiver solução
    const n = b.length, M = A.map((l, i) => [...l, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
      if (!(Math.abs(M[p][c]) > 1e-14)) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let i = c + 1; i < n; i++) { const f = M[i][c] / M[c][c]; if (f) for (let j = c; j <= n; j++) M[i][j] -= f * M[c][j] }
    }
    const x = Array(n);
    for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i] }
    return x;
  }
  const passar = (h, x, y) => { const w = h[6] * x + h[7] * y + h[8]; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w] };
  const vezes = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r };
  const inversa = m => { const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, t = a * A + b * B + c * C;
    return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / t) };
  function homografia(de, para) { // pares [x,y] -> [x,y]; com mais de 4, mínimos quadrados
    const centro = de.reduce((s, p) => [s[0] + p[0] / de.length, s[1] + p[1] / de.length], [0, 0]);
    const alvo = para.reduce((s, p) => [s[0] + p[0] / de.length, s[1] + p[1] / de.length], [0, 0]);
    const raio = (l, c) => l.reduce((s, p) => s + Math.hypot(p[0] - c[0], p[1] - c[1]), 0) / l.length || 1;
    const e = raio(de, centro), k = raio(para, alvo), N = Array.from({ length: 8 }, () => Array(8).fill(0)), b = Array(8).fill(0);
    de.forEach((p, i) => {
      const x = (p[0] - centro[0]) / e, y = (p[1] - centro[1]) / e, u = (para[i][0] - alvo[0]) / k, v = (para[i][1] - alvo[1]) / k;
      for (const [l, r] of [[[x, y, 1, 0, 0, 0, -u * x, -u * y], u], [[0, 0, 0, x, y, 1, -v * x, -v * y], v]])
        for (let m = 0; m < 8; m++) { b[m] += l[m] * r; for (let n = 0; n < 8; n++) N[m][n] += l[m] * l[n] }
    });
    const h = resolver(N, b); if (!h) return null;
    return vezes(vezes([k, 0, alvo[0], 0, k, alvo[1], 0, 0, 1], [...h, 1]), [1 / e, 0, -centro[0] / e, 0, 1 / e, -centro[1] / e, 0, 0, 1]);
  }
  function ajustar(p, residuos, voltas = 5) { // Gauss-Newton com derivada numérica
    let r = residuos(p), erro = r.reduce((s, v) => s + v * v, 0), freio = 1e-6;
    for (let v = 0; v < voltas; v++) {
      const n = p.length, J = p.map((_, i) => { const q = [...p], d = Math.max(1e-6, Math.abs(p[i]) * 1e-5); q[i] += d; return residuos(q).map((x, k) => (x - r[k]) / d) });
      const N = J.map((a, i) => J.map((b, j) => a.reduce((s, x, k) => s + x * b[k], 0) * (i === j ? 1 + freio : 1)));
      const passo = resolver(N, J.map(a => -a.reduce((s, x, k) => s + x * r[k], 0))); if (!passo) break;
      const q = p.map((x, i) => x + passo[i]), rq = residuos(q), eq = rq.reduce((s, x) => s + x * x, 0);
      if (eq < erro) { const fim = erro - eq < erro * 1e-4; p = q; r = rq; erro = eq; freio /= 5; if (fim) break } else freio = Math.max(freio, 1e-4) * 20;
    }
    return { p, rms: Math.sqrt(erro / r.length) };
  }
  // cantos de uma folha na parede, na mesma ordem dos cantos que o leitor devolve
  const cantosFolha = f => { const c = Math.cos(f.a), s = Math.sin(f.a), m = LADO_FOLHA / 2; return [[-m, -m], [m, -m], [m, m], [-m, m]].map(([x, y]) => [f.x + x * c - y * s, f.y + x * s + y * c]) };
  const sorteador = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const novaTela = (l, a) => { const c = document.createElement('canvas'); c.width = l; c.height = a; return c };

  /* ---------- pontos em texto compacto: x, y, largura e jato em 6 letras ---------- */
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', NUM = {}; [...ABC].forEach((c, i) => NUM[c] = i);
  const dois = v => { v = limitar(Math.round(v), 0, 4095); return ABC[v >> 6] + ABC[v & 63] };
  const escrever = (p, de = 0) => { let s = ''; for (let i = de * 4; i < p.length; i += 4) s += dois(p[i] + LARG / 2) + dois(p[i + 1] + ALT / 2) + ABC[limitar(Math.round(p[i + 2] / 6), 0, 63)] + ABC[limitar(p[i + 3], 0, 63)]; return s };
  const lerPontos = s => { const p = []; for (let i = 0; i + 5 < s.length; i += 6) p.push(NUM[s[i]] * 64 + NUM[s[i + 1]] - LARG / 2, NUM[s[i + 2]] * 64 + NUM[s[i + 3]] - ALT / 2, NUM[s[i + 4]] * 6, NUM[s[i + 5]]); return p };
  const JATO = 40, CUSPE = 50; // jato cheio = 40; acima de 50 é respingo grosso

  /* ---------- mural: a tinta na parede ---------- */
  let carimbos;
  function fazerCarimbos() { // manchas de spray: miolo macio e borda granulada
    if (carimbos) return carimbos; const T = 112, sorte = sorteador(77);
    const mascaras = Array.from({ length: 5 }, () => {
      const c = novaTela(T, T), g = c.getContext('2d'), d = g.createImageData(T, T);
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const r = Math.hypot(x - T / 2 + .5, y - T / 2 + .5) / (T / 2); if (r >= 1) continue;
        const miolo = Math.exp(-Math.pow(r * 1.55, 2.6)), borda = 1 - r;
        d.data[(y * T + x) * 4 + 3] = 255 * limitar(miolo * .72 + (sorte() < miolo * .8 ? .3 : 0) + (sorte() < borda * .22 ? .45 : 0), 0, 1);
      }
      g.putImageData(d, 0, 0); return c;
    });
    return carimbos = CORES.map(([, cor]) => mascaras.map(m => { const c = novaTela(T, T), g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, T, T); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0); return c }));
  }
  function criarMural() {
    const c = novaTela(MP_L, MP_A), g = c.getContext('2d'), manchas = fazerCarimbos();
    const tracos = new Map(), sujos = new Set(), COLS = Math.ceil(LARG / CELULA), LINS = Math.ceil(ALT / CELULA), grade = new Uint8Array(COLS * LINS);
    let escorridos = [];
    const sujar = (x0, y0, x1, y1) => { for (let j = Math.max(0, y0 / LADRILHO | 0); j <= Math.min(MP_A / LADRILHO - 1, y1 / LADRILHO | 0); j++) for (let i = Math.max(0, x0 / LADRILHO | 0); i <= Math.min(MP_L / LADRILHO - 1, x1 / LADRILHO | 0); i++) sujos.add(j * 64 + i) };
    const recortar = lado => { g.save(); if (lado < 2) { g.beginPath(); g.rect(lado ? MP_L / 2 : 0, 0, MP_L / 2, MP_A); g.clip() } };
    function marcar(x, y, w) { // células novas cobertas de tinta
      const r = w * .36, dentro = v => Math.floor(v / CELULA); let n = 0;
      for (let j = dentro(y + ALT / 2 - r); j <= dentro(y + ALT / 2 + r); j++) for (let i = dentro(x + LARG / 2 - r); i <= dentro(x + LARG / 2 + r); i++)
        if (i >= 0 && j >= 0 && i < COLS && j < LINS && !grade[j * COLS + i]) { grade[j * COLS + i] = 1; n++ }
      return n;
    }
    function escorrer(e, ate) { // desenha o escorrido de onde parou até "ate" (0..1)
      const de = e.f; e.f = ate; g.fillStyle = CORES[e.c][1]; g.globalAlpha = .95;
      const y0 = e.y + e.h * de, y1 = e.y + e.h * ate; g.fillRect(e.x - e.l / 2, y0, e.l, y1 - y0 + .5);
      g.beginPath(); g.arc(e.x, y1, e.l * .72, 0, 7); g.fill(); g.globalAlpha = 1; sujar(e.x - 9, y0 - 9, e.x + 9, y1 + 9);
    }
    function ponto(t, k, vivo) { // um ponto (33 ms de jato), ligado ao anterior; devolve a área nova
      const p = t.p, i = k * 4, x = p[i], y = p[i + 1], w = p[i + 2], f = p[i + 3], sorte = t.sorte; if (!f || !w) return 0;
      const novo = !k || !p[i - 1], px = novo ? x : p[i - 4], py = novo ? y : p[i - 3], pw = novo ? w : p[i - 2], d = Math.hypot(x - px, y - py);
      const X = v => (v + LARG / 2) / MM_PX, Y = v => (v + ALT / 2) / MM_PX, lista = manchas[t.c]; let novas = 0;
      t.caixa = [Math.min(t.caixa[0], x - w), Math.min(t.caixa[1], y - w), Math.max(t.caixa[2], x + w), Math.max(t.caixa[3], y + w + 220)];
      sujar(X(Math.min(x, px) - w), Y(Math.min(y, py) - w), X(Math.max(x, px) + w), Y(Math.max(y, py) + w)); g.fillStyle = CORES[t.c][1];
      if (f >= CUSPE) { // lata sem pressão: gotas grossas
        for (let n = 0; n < 7; n++) { const a = sorte() * 7, r = sorte() * sorte() * w * .7, q = 1 + sorte() * 3.2; g.beginPath(); g.arc(X(x + Math.cos(a) * r), Y(y + Math.sin(a) * r), q, 0, 7); g.fill() }
        return marcar(x, y, w * .4);
      }
      const forca = f / JATO, taxa = 24 * Math.pow(55 / w, 1.7) * forca, n = Math.max(1, Math.ceil(d / (w * .16))), alfa = 1 - Math.exp(-taxa * AMOSTRA / n), carga = Math.max(alfa, .13);
      for (let s = 1; s <= n; s++) {
        const u = s / n, cx = px + (x - px) * u, cy = py + (y - py) * u, l = (pw + (w - pw) * u) * 1.25 / MM_PX;
        if (sorte() * carga < alfa) { g.globalAlpha = carga; g.drawImage(lista[sorte() * lista.length | 0], X(cx) - l / 2 + sorte() * 2 - 1, Y(cy) - l / 2 + sorte() * 2 - 1, l, l) }
        if (!(s % 2)) novas += marcar(cx, cy, w);
      }
      g.globalAlpha = .8; // respingos fora do cone
      for (let s = 0; s < 3; s++) { const a = sorte() * 7, r = w * (.35 + sorte() * sorte() * .65), q = .5 + sorte() * (w > 90 ? 1.3 : .8); g.fillRect(X(x + Math.cos(a) * r), Y(y + Math.sin(a) * r), q, q) }
      g.globalAlpha = 1; novas += marcar(x, y, w);
      // parado, a tinta acumula e escorre
      t.poca = d < w * .07 ? t.poca + taxa * AMOSTRA : Math.max(0, t.poca - taxa * AMOSTRA * 1.5);
      if (t.poca > 8.5) {
        t.poca = 3.8; const e = { c: t.c, x: X(x + (sorte() - .5) * w * .5), y: Y(y + w * .12), l: 1.6 + sorte() * 2.2, h: 18 + sorte() * 70, f: 0, i: t.i, lado: t.l };
        if (t.l < 2) e.x = t.l ? Math.max(e.x, MP_L / 2 + 4) : Math.min(e.x, MP_L / 2 - 4);
        if (vivo) escorridos.push(e); else escorrer(e, 1);
      }
      return novas;
    }
    function reiniciar(t) { let s = 7; for (const c of t.i) s = Math.imul(s, 31) + c.charCodeAt(0) | 0; t.sorte = sorteador(s); t.poca = 0; t.feitos = 0; t.caixa = t.caixa || [1e9, 1e9, -1e9, -1e9] }
    return {
      c, sujos, tracos,
      // junta pontos a um traço (cria se preciso), ignorando os que já tem; devolve a área nova
      juntar({ i, c: cor, l }, de, pontos, vivo = true) {
        let t = tracos.get(i); if (!t) { t = { i, c: limitar(cor | 0, 0, CORES.length - 1), l, p: [] }; reiniciar(t); tracos.set(i, t) }
        if (t.fora) return 0; const pular = Math.max(0, t.p.length / 4 - de) * 4; for (let k = pular; k < pontos.length; k++) t.p.push(pontos[k]);
        let novas = 0; recortar(t.l); while (t.feitos < t.p.length / 4) novas += ponto(t, t.feitos++, vivo); g.restore(); return novas;
      },
      apagar(i) { // tira um traço e refaz só a região dele
        const t = tracos.get(i); if (!t) { tracos.set(i, { i, c: 0, l: 2, p: [], fora: true, caixa: [0, 0, 0, 0] }); return } if (t.fora) return; t.fora = true;
        const [a, b, d, e] = t.caixa, toca = o => o.caixa[0] < d && o.caixa[2] > a && o.caixa[1] < e && o.caixa[3] > b;
        const x = (a + LARG / 2) / MM_PX, y = (b + ALT / 2) / MM_PX, l = (d - a) / MM_PX, h = (e - b) / MM_PX; t.p = [];
        escorridos.forEach(q => { recortar(q.lado); escorrer(q, 1); g.restore() }); escorridos = [];
        g.save(); g.beginPath(); g.rect(x, y, l, h); g.clip(); g.clearRect(x, y, l, h);
        const antes = grade.slice(); // refazer não dá pontos de novo
        for (const o of tracos.values()) if (!o.fora && toca(o)) { reiniciar(o); recortar(o.l); while (o.feitos < o.p.length / 4) ponto(o, o.feitos++, false); g.restore() }
        grade.set(antes); g.restore(); sujar(x, y, x + l, y + h);
      },
      animar(dt) { if (!escorridos.length) return; escorridos = escorridos.filter(e => { recortar(e.lado); escorrer(e, Math.min(1, e.f + dt * (1.15 - e.f) * .9)); g.restore(); return e.f < 1 }) },
      recorte(lado) { // retângulo (px) com a pintura de um lado; 2 = mural todo
        const ini = lado === 1 ? COLS / 2 : 0, fim = lado === 0 ? COLS / 2 : COLS; let a = 1e9, b = 1e9, d = -1, e = -1;
        for (let j = 0; j < LINS; j++) for (let i = ini; i < fim; i++) if (grade[j * COLS + i]) { a = Math.min(a, i); d = Math.max(d, i + 1); b = Math.min(b, j); e = Math.max(e, j + 1) }
        const k = CELULA / MM_PX; return d < 0 ? null : { x: a * k, y: b * k, l: (d - a) * k, a: (e - b) * k };
      },
      vazio: () => !tracos.size
    };
  }

  /* ---------- parede de tijolos ilustrada ---------- */
  let tijolos;
  function paredeDeTijolos() {
    if (tijolos) return tijolos; const c = novaTela(MP_L, MP_A), g = c.getContext('2d'), sorte = sorteador(24), L = 128, A = 32;
    g.fillStyle = '#5b6475'; g.fillRect(0, 0, MP_L, MP_A); // cinza-azulado: todas as cores da lata aparecem
    for (let j = 0; j < MP_A / A; j++) for (let i = -1; i < MP_L / L; i++) {
      const x = i * L + (j % 2) * L / 2, y = j * A, k = sorte(), cor = `hsl(${212 + k * 14} ${13 + sorte() * 7}% ${50 + sorte() * 9}%)`;
      for (const xx of i < 0 ? [x, x + MP_L] : [x]) { g.fillStyle = cor; g.beginPath(); g.roundRect ? g.roundRect(xx + 2, y + 2, L - 4, A - 4, 4) : g.rect(xx + 2, y + 2, L - 4, A - 4); g.fill(); g.fillStyle = '#ffffff16'; g.fillRect(xx + 5, y + 3, L - 10, 3); g.fillStyle = '#00000020'; g.fillRect(xx + 5, y + A - 6, L - 10, 3) }
      if (k > .87 && i >= 0) { g.fillStyle = '#fff8efdd'; g.beginPath(); g.ellipse(x + L / 2, y + 3, L * (.22 + sorte() * .2), 5, 0, 0, 7); g.fill() }
    }
    for (let n = 0; n < 9000; n++) { g.fillStyle = sorte() < .5 ? '#0000001c' : '#ffffff14'; g.fillRect(sorte() * MP_L, sorte() * MP_A, 2, 2) }
    g.fillStyle = '#fff8ef'; // neve no topo e no pé da parede
    for (let x = -20; x < MP_L + 20; x += 34) { const q = Math.min(x < 34 || x > MP_L - 60 ? 16 : 14 + sorte() * 26, 40); g.beginPath(); g.ellipse(x + 17, 0, 24, q, 0, 0, 7); g.ellipse(x + 17, MP_A, 40, 14 + sorte() * 22, 0, 0, 7); g.fill() }
    return tijolos = c;
  }
  function desenharQuadro(g, mural, r, x, y, l, a) { // recorte frontal do mural sobre os tijolos
    g.drawImage(paredeDeTijolos(), r.x, r.y, r.l, r.a, x, y, l, a); g.drawImage(mural.c, r.x, r.y, r.l, r.a, x, y, l, a);
  }
  function enquadrar(mural, lado, prop) { // recorte com folga, na proporção pedida, sem sair do próprio lado
    const min = lado === 1 ? MP_L / 2 : 0, max = lado === 0 ? MP_L / 2 : MP_L, r = mural.recorte(lado) || { x: (min + max) / 2 - 100, y: MP_A / 2 - 100, l: 200, a: 200 };
    let l = Math.max(r.l * 1.12, r.a * 1.12 * prop, 180); l = Math.min(l, max - min, MP_A * prop); const a = l / prop;
    return { x: limitar(r.x + r.l / 2 - l / 2, min, max - l), y: limitar(r.y + r.a / 2 - a / 2, 0, MP_A - a), l, a };
  }

  /* ---------- pintura na tela, em WebGL ---------- */
  const FRAG = `precision highp float;
    uniform mat3 M; uniform float alt, virtual, divide, grao; uniform vec3 luz; uniform sampler2D tinta, ruido, parede;
    void main() {
      vec3 p = M * vec3(gl_FragCoord.x, alt - gl_FragCoord.y, 1.); if (p.z <= 0.) { gl_FragColor = vec4(0.); return; }
      vec2 w = p.xy / p.z, uv = w / vec2(${LARG}., ${ALT}.) + .5;
      float dentro = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
      float n = texture2D(ruido, w / 150.).r, m = texture2D(ruido, w / 41. + .37).r;
      vec4 t = texture2D(tinta, clamp(uv, 0., 1.)) * dentro; vec3 cor = t.rgb / max(t.a, .004);
      float a = clamp(t.a + (n * .6 + m * .4 - .5) * 5. * grao * t.a * (1. - t.a), 0., 1.);
      cor *= luz * (1. + (m - .5) * .16 * grao);
      float faixa = (1. - smoothstep(5., 7., abs(w.x))) * divide * step(.3, fract(w.y / 90.)) * dentro * .85;
      vec4 s = vec4(cor * a, a);
      s = mix(s, vec4(w.x < 0. ? vec3(.86, .13, .2) : vec3(.1, .6, .36), 1.), faixa);
      if (virtual > .5) {
        vec3 f = texture2D(parede, vec2(fract(uv.x), clamp(uv.y, 0., 1.))).rgb;
        f *= 1. - .1 * grao * (m - .5);
        float ceu = -(w.y + ${ALT / 2}.); if (ceu > 0.) f = mix(vec3(.2, .06, .13), vec3(.07, .04, .12), clamp(ceu / 700., 0., 1.)) + step(.985, m) * .5;
        if (w.y > ${ALT / 2}.) f = mix(vec3(1., .97, .94), vec3(.75, .8, .9), clamp((w.y - ${ALT / 2}.) / 500., 0., 1.));
        s = vec4(s.rgb + f * (1. - s.a), 1.);
      }
      gl_FragColor = s;
    }`;
  function criarPintor(palco) {
    const c = document.createElement('canvas'); c.className = 'gf-cheio'; palco.append(c);
    const g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!g) return null;
    const aux = novaTela(LADRILHO, LADRILHO), ga = aux.getContext('2d'); let u, temParede = false, mural, perdido = false;
    const textura = (n, larg, alt, repete, fonte) => {
      g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      if (fonte) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, fonte); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, larg, alt, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, repete], [g.TEXTURE_WRAP_T, repete]]) g.texParameteri(g.TEXTURE_2D, k, v);
    };
    function preparar() {
      const prog = g.createProgram(); for (const [tipo, txt] of [[g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [g.FRAGMENT_SHADER, FRAG]]) { const s = g.createShader(tipo); g.shaderSource(s, txt); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw Error(g.getShaderInfoLog(s)); g.attachShader(prog, s) }
      g.linkProgram(prog); g.useProgram(prog); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(prog, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(prog, 'p'), 2, g.FLOAT, false, 0, 0);
      u = {}; for (const n of ['M', 'alt', 'virtual', 'divide', 'grao', 'luz', 'tinta', 'ruido', 'parede']) u[n] = g.getUniformLocation(prog, n);
      const r = novaTela(256, 256), gr = r.getContext('2d'), d = gr.createImageData(256, 256), sorte = sorteador(5); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = sorte() * 255; d.data[i + 3] = 255 } gr.putImageData(d, 0, 0);
      textura(0, MP_L, MP_A, g.CLAMP_TO_EDGE); textura(1, 0, 0, g.REPEAT, r); textura(2, 1, 1, g.CLAMP_TO_EDGE); temParede = false;
      g.uniform1i(u.tinta, 0); g.uniform1i(u.ruido, 1); g.uniform1i(u.parede, 2);
    }
    preparar();
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); perdido = true });
    c.addEventListener('webglcontextrestored', () => { perdido = false; preparar(); if (mural) for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) mural.sujos.add(j * 64 + i) });
    return {
      c,
      enviarTinta(m, max = 6) { // só os ladrilhos alterados
        mural = m; if (perdido || !m.sujos.size) return; g.activeTexture(g.TEXTURE0); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        for (const k of m.sujos) { if (!max--) break; m.sujos.delete(k); const x = (k & 63) * LADRILHO, y = (k >> 6) * LADRILHO; ga.clearRect(0, 0, LADRILHO, LADRILHO); ga.drawImage(m.c, x, y, LADRILHO, LADRILHO, 0, 0, LADRILHO, LADRILHO); g.texSubImage2D(g.TEXTURE_2D, 0, x, y, g.RGBA, g.UNSIGNED_BYTE, aux) }
      },
      desenhar(H, l, a, { virtual, divide, luz, mmPorPx }) { // H: tela (px CSS) -> parede (mm)
        if (perdido) return; const d = Math.min(1.5, devicePixelRatio || 1), L = Math.round(l * d), A = Math.round(a * d); if (c.width !== L || c.height !== A) { c.width = L; c.height = A }
        g.viewport(0, 0, L, A); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); if (!H) return;
        if (virtual && !temParede) { temParede = true; textura(2, 0, 0, g.CLAMP_TO_EDGE, paredeDeTijolos()) }
        const M = vezes(H, [1 / d, 0, 0, 0, 1 / d, 0, 0, 0, 1]), s = M[6] * L / 2 + M[7] * A / 2 + M[8] < 0 ? -1 : 1;
        g.uniformMatrix3fv(u.M, false, [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]].map(v => v * s));
        g.uniform1f(u.alt, A); g.uniform1f(u.virtual, virtual ? 1 : 0); g.uniform1f(u.divide, divide ? 1 : 0); g.uniform1f(u.grao, limitar(1.6 / mmPorPx, .15, 1)); g.uniform3f(u.luz, ...luz); g.drawArrays(g.TRIANGLES, 0, 3);
      }
    };
  }

  /* ---------- rastreador: das folhas para a pose ---------- */
  function criarRastreador(video) {
    const lupa = novaTela(16, 16), gl = lupa.getContext('2d', { willReadFrequently: true }), giros = [];
    const r = { q: null, v: Array(8).fill(0), visto: -9, mapa: {}, folhas: [], luz: [1, 1, 1], leituras: 0, custo: 0 };
    let saltos = 0, ultima = 0, tela = null, vistas = [];

    // canto exato: ajusta uma reta a cada borda preto/branco na imagem em tamanho original
    function refinar(m) {
      const k = m.cantos, xs = k.map(p => p.x), ys = k.map(p => p.y), f = Math.max(4, m.t * .14), x0 = Math.floor(Math.max(0, Math.min(...xs) - f)), y0 = Math.floor(Math.max(0, Math.min(...ys) - f));
      const L = Math.ceil(Math.min(video.videoWidth, Math.max(...xs) + f)) - x0, A = Math.ceil(Math.min(video.videoHeight, Math.max(...ys) + f)) - y0, e = Math.min(1, 300 / Math.max(L, A)), l = Math.max(8, Math.round(L * e)), a = Math.max(8, Math.round(A * e));
      if (lupa.width < l || lupa.height < a) { lupa.width = Math.max(l, lupa.width); lupa.height = Math.max(a, lupa.height) }
      gl.drawImage(video, x0, y0, L, A, 0, 0, l, a); const d = gl.getImageData(0, 0, l, a).data, ex = l / L, ey = a / A;
      const cinza = (x, y) => { x = limitar(x - .5, 0, l - 1.01); y = limitar(y - .5, 0, a - 1.01); const i = x | 0, j = y | 0, u = x - i, v = y - j, o = (j * l + i) * 4, q = n => d[n] * .3 + d[n + 1] * .59 + d[n + 2] * .11; return (q(o) * (1 - u) + q(o + 4) * u) * (1 - v) + (q(o + l * 4) * (1 - u) + q(o + l * 4 + 4) * u) * v };
      const c = k.map(p => [(p.x - x0) * ex, (p.y - y0) * ey]), alcance = Math.max(2.5, m.t * e * .055), retas = [], branco = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = c[i], [bx, by] = c[(i + 1) % 4], t = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / t, dy = (by - ay) / t; let nx = dy, ny = -dx;
        const mx = (c[0][0] + c[2][0]) / 2, my = (c[0][1] + c[2][1]) / 2; if ((ax - mx) * nx + (ay - my) * ny < 0) { nx = -nx; ny = -ny }
        let pts = []; const passo = .5, n = Math.ceil(alcance / passo);
        for (let s = 0; s < 15; s++) {
          const u = .1 + .8 * s / 14, cx = ax + (bx - ax) * u, cy = ay + (by - ay) * u, g = []; for (let j = -n; j <= n; j++) g.push(cinza(cx + nx * (j * passo + .75), cy + ny * (j * passo + .75)) - cinza(cx + nx * (j * passo - .75), cy + ny * (j * passo - .75)));
          let soma = 0, peso = 0, pico = Math.max(...g); if (pico < 14) continue; const w = g.indexOf(pico); for (let j = Math.max(0, w - 3); j <= Math.min(2 * n, w + 3); j++) { const v = Math.max(0, g[j] - pico * .25); soma += v * (j - n) * passo; peso += v }
          const o = soma / peso; pts.push([cx + nx * o, cy + ny * o]);
        }
        const o = Math.min(alcance * 1.6, m.t * e * .09), px = (ax + bx) / 2 + nx * o, py = (ay + by) / 2 + ny * o; if (px > 0 && py > 0 && px < l && py < a) { const q = ((py | 0) * l + (px | 0)) * 4; branco[0] += d[q]; branco[1] += d[q + 1]; branco[2] += d[q + 2]; branco[3]++ }
        let reta; for (let v = 0; v < 2; v++) { // reta por mínimos quadrados, tirando os pontos fora dela
          if (pts.length < 6) return false; const N = pts.length, X = pts.reduce((s, p) => s + p[0], 0) / N, Y = pts.reduce((s, p) => s + p[1], 0) / N; let xx = 0, xy = 0, yy = 0; for (const p of pts) { xx += (p[0] - X) ** 2; xy += (p[0] - X) * (p[1] - Y); yy += (p[1] - Y) ** 2 }
          const an = .5 * Math.atan2(2 * xy, xx - yy); reta = [-Math.sin(an), Math.cos(an)]; reta.push(reta[0] * X + reta[1] * Y); const res = pts.map(p => Math.abs(p[0] * reta[0] + p[1] * reta[1] - reta[2])), lim = Math.max(.35, [...res].sort((a, b) => a - b)[N >> 1] * 3); pts = pts.filter((_, j) => res[j] < lim);
        }
        retas.push(reta);
      }
      const novos = k.map((p, i) => { const [a1, b1, c1] = retas[(i + 3) % 4], [a2, b2, c2] = retas[i], t = a1 * b2 - a2 * b1; return { x: ((c1 * b2 - c2 * b1) / t) / ex + x0, y: ((a1 * c2 - a2 * c1) / t) / ey + y0 } });
      if (novos.some((p, i) => !(Math.hypot(p.x - k[i].x, p.y - k[i].y) < Math.max(5, m.t * .12)))) return false; m.cantos = novos;
      if (branco[3]) for (let i = 0; i < 3; i++) r.luz[i] += (limitar(branco[i] / branco[3] / 225, .3, 1.12) - r.luz[i]) * .12;
      return true;
    }
    // desconhecida: pose da folha nova junto com a homografia, num ajuste só
    function aprender(conhecidas, nova) {
      const E = video.videoWidth, h0 = homografia(conhecidas.flatMap(m => cantosFolha(r.mapa[m.n])), conhecidas.flatMap(m => m.cantos.map(p => [p.x, p.y]))); if (!h0) return;
      const inv = inversa(h0), c = nova.cantos.map(p => passar(inv, p.x, p.y)), x = c.reduce((s, p) => s + p[0], 0) / 4, y = c.reduce((s, p) => s + p[1], 0) / 4, a = Math.atan2(c[1][1] - c[0][1] + c[2][1] - c[3][1], c[1][0] - c[0][0] + c[2][0] - c[3][0]);
      const n = vezes([1 / E, 0, 0, 0, 1 / E, 0, 0, 0, 1], vezes(h0, [500, 0, 0, 0, 500, 0, 0, 0, 1])), z = n[8], ini = [...n.slice(0, 8).map(v => v / z), x / 500, y / 500, a];
      const residuos = p => { const h = [...p.slice(0, 8), 1], o = []; const por = (f, m) => cantosFolha(f).forEach(([X, Y], i) => { const [u, v] = passar(h, X / 500, Y / 500); o.push(u * E - m.cantos[i].x, v * E - m.cantos[i].y) }); conhecidas.forEach(m => por(r.mapa[m.n], m)); por({ x: p[8] * 500, y: p[9] * 500, a: p[10] }, nova); return o };
      const f = ajustar(ini, residuos, 8); if (f.rms > 1.6) return; return { x: f.p[8] * 500, y: f.p[9] * 500, a: f.p[10] };
    }
    const estimativas = {};
    r.ler = (agora, { aoAprender, aoVerPrimeira, l, a }) => {
      if (video.readyState < 2 || !video.videoWidth) return; const ini = performance.now(), VL = video.videoWidth, VA = video.videoHeight; r.leituras++;
      let regiao, max = 800; const firme = agora - r.visto < .3 && vistas.length;
      if (firme && r.leituras % 6) { // perto do que já achou: mais rápido e mais preciso
        const xs = vistas.flatMap(m => m.cantos.map(p => p.x)), ys = vistas.flatMap(m => m.cantos.map(p => p.y)), f = Math.max(...vistas.map(m => m.t)) * .7, x = Math.max(0, Math.min(...xs) - f), y = Math.max(0, Math.min(...ys) - f); regiao = { x, y, l: Math.min(VL, Math.max(...xs) + f) - x, a: Math.min(VA, Math.max(...ys) + f) - y };
        max = limitar(Math.max(regiao.l, regiao.a) * 60 / Math.min(...vistas.map(m => m.t)), 260, 640);
      } else if (!firme && r.leituras % 3 === 2) regiao = { x: VL * .2, y: VA * .2, l: VL * .6, a: VA * .6 }; // folha longe
      const achadas = Marcadores.lerParede(video, regiao, max).filter((m, i, t) => m.t > 16 && t.findIndex(o => o.n === m.n) === i); r.regiao = regiao;
      for (const m of achadas) m.fino = refinar(m);
      vistas = achadas; r.folhas = achadas.map(m => m.n);
      let boas = achadas.filter(m => r.mapa[m.n]);
      if (!Object.keys(r.mapa).length) { const m = achadas.sort((p, q) => q.t - p.t)[0]; if (m && m.fino) aoVerPrimeira(m); r.custo = performance.now() - ini; return }
      const finas = boas.filter(m => m.fino); if (finas.length || agora - r.visto < .35) boas = finas; // folha cortada ou borrada engana
      if (boas.length) {
        const par = lista => homografia(lista.flatMap(m => m.cantos.map(p => [p.x, p.y])), lista.flatMap(m => cantosFolha(r.mapa[m.n])));
        let h = par(boas); if (!h) return;
        if (boas.length > 1) { const pior = Math.max(...boas.map(m => { const c = cantosFolha(r.mapa[m.n]); return Math.max(...m.cantos.map((p, i) => { const [x, y] = passar(h, p.x, p.y); return Math.hypot(x - c[i][0], y - c[i][1]) })) })); if (pior > 40) { boas = [boas.sort((p, q) => q.t - p.t)[0]]; h = par(boas) } }
        for (const m of achadas) if (!r.mapa[m.n] && m.fino && m.t > 34 && boas.every(b => b.fino && b.t > 34)) {
          const f = aprender(boas, m), e = estimativas[m.n] = estimativas[m.n] || []; if (f) e.push(f);
          if (e.length >= 9) { const meio = k => e.map(o => o[k]).sort((p, q) => p - q)[e.length >> 1], s = { x: meio('x'), y: meio('y'), a: meio('a') }; const perto = e.filter(o => Math.hypot(o.x - s.x, o.y - s.y) < 12).length; if (perto >= 6) { aoAprender(m.n, s); delete estimativas[m.n] } else e.splice(0, 4) }
        }
        medir(cantosTela(l, a).map(([x, y]) => { const [vx, vy] = naImagem(x, y, l, a); return passar(h, vx, vy) }).flat(), agora, Math.max(...boas.map(m => m.t)) , boas.length);
      }
      r.custo = performance.now() - ini;
    };
    // tela (object-fit: cover) -> pixel do vídeo
    const naImagem = r.naImagem = (x, y, l, a) => { const e = Math.max(l / video.videoWidth, a / video.videoHeight); return [(x - l / 2) / e + video.videoWidth / 2, (y - a / 2) / e + video.videoHeight / 2] };
    const cantosTela = r.cantosTela = (l, a) => [[l / 4, a / 4], [l * 3 / 4, a / 4], [l * 3 / 4, a * 3 / 4], [l / 4, a * 3 / 4]];
    function medir(alvo, agora, tamanho, n) {
      r.cru = alvo;
      const lado = Math.hypot(alvo[2] - alvo[0], alvo[3] - alvo[1]); if (!(lado > 20 && lado < 4000) || alvo.some(v => !isFinite(v))) return;
      const dt = agora - ultima; if (!r.q || agora - r.visto > SEM_FOLHA) { r.q = alvo; r.v.fill(0); r.nova = (r.nova || 0) + 1 } else {
        const res = alvo.map((v, i) => v - r.q[i]), centro = Math.hypot(res[0] + res[2] + res[4] + res[6], res[1] + res[3] + res[5] + res[7]) / 4;
        if (centro > Math.max(40, lado * .3) && saltos < 2) { saltos++; return } // leitura estranha: espera confirmar
        if (saltos >= 2) { r.q = alvo; r.v.fill(0); r.nova++ } else {
          const ruido = LADO_FOLHA / tamanho * (n > 1 ? .6 : 1), a = limitar(.36 + centro / (ruido * 7), .36, .92), b = a * a / (2 - a);
          for (let i = 0; i < 8; i++) { r.q[i] += a * res[i]; r.v[i] += b * res[i] / Math.max(.05, dt) }
        }
      }
      saltos = 0; ultima = r.visto = agora;
    }
    // giroscópio: x, y e z em graus/s (alpha, beta e gamma nos navegadores de Android e iPhone)
    r.girar = (t, g) => { giros.push([t, g.alpha || 0, g.beta || 0, g.gamma || 0]); if (giros.length > 40) giros.shift() };
    r.avancar = (de, ate, foco) => { // leva a pose até o quadro de vídeo atual; foco em meias larguras de tela
      const dt = limitar(ate - de, 0, .1); if (!r.q || !dt) return; const q = r.q, idade = ate - r.visto;
      if (idade > .12) { const f = Math.exp(-dt * 14); r.v = r.v.map(v => v * f) } for (let i = 0; i < 8; i++) q[i] += r.v[i] * dt;
      if (idade > SEM_FOLHA || idade < .1) return; // com folha à vista a câmera basta
      const usados = giros.filter(g => g[0] > de - .08 && g[0] <= ate - .05), g = usados.length ? [1, 2, 3].map(i => usados.reduce((s, o) => s + o[i], 0) / usados.length * Math.PI / 180) : null; if (!g) return;
      const ex = [q[2] - q[0], q[3] - q[1]], m = Math.hypot(...ex) || 1, D = m * foco, ux = [ex[0] / m, ex[1] / m], uy = [-ux[1], ux[0]], sx = -g[1] * D * dt, sy = -g[0] * D * dt, c = Math.cos(-g[2] * dt), s = Math.sin(-g[2] * dt), mx = (q[0] + q[2] + q[4] + q[6]) / 4, my = (q[1] + q[3] + q[5] + q[7]) / 4;
      for (let i = 0; i < 8; i += 2) { const x = q[i] - mx, y = q[i + 1] - my; q[i] = mx + x * c - y * s + ux[0] * sx + uy[0] * sy; q[i + 1] = my + x * s + y * c + ux[1] * sx + uy[1] * sy }
    };
    return r;
  }

  /* ---------- sons próprios: jato contínuo e bolinha na lata ---------- */
  function criarSom(ctx) {
    let ac, ganho; const criar = () => {
      if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return }
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume().catch(() => {}); const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(); ganho = ac.createGain(); ganho.gain.value = 0; s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = .5; s.connect(f).connect(ganho).connect(ac.destination); s.start();
      } catch { ac = null }
    };
    ctx.aoLimpar(() => { if (ac) ac.close().catch(() => {}) });
    return {
      criar, jato: v => { if (ganho) ganho.gain.setTargetAtTime(v * .16, ac.currentTime, .025) },
      bolinha() { criar(); if (!ac) return; const t = ac.currentTime; for (const [f, v] of [[2300 + Math.random() * 700, .16], [4100 + Math.random() * 900, .07]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .07); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .08) } }
    };
  }

  /* ---------- rede: mesmos dados no celular e no telão ---------- */
  function criarRede(ctx, mural, { aoMapa, aoPintar = () => {}, aoVoto = () => {}, aoFim = () => {} }) {
    const fila = [], pedidos = [], tardio = ctx.restante() < ctx.duracao - .5 && !ctx.dono; let esperando = tardio, guardados = [], volta = 0;
    const aplicar = (lista, j) => { for (const m of lista || []) if (m[0] === 'x') mural.apagar(String(m[1])); else { const [i, c, l, de, s] = m, p = lerPontos(String(s)); mural.juntar({ i: String(i), c, l }, de, p); aoPintar(j, c, p) } };
    const pronto = () => { if (!esperando) return; esperando = false; guardados.forEach(([l, j]) => aplicar(l, j)); guardados = [] };
    ctx.ouvir('tr', (d, j) => { if (!Array.isArray(d)) return; esperando ? guardados.push([d, j]) : aplicar(d, j) });
    ctx.ouvir('mapa', d => d && aoMapa(d));
    ctx.ouvir('voto', (d, j) => j && aoVoto(j.uid, d));
    ctx.ouvir('fim', d => aoFim(d));
    ctx.ouvir('folha', d => ctx.dono && rede.proporFolha(d));
    ctx.ouvir('quero', d => { // só o dono responde, em pedaços
      if (!ctx.dono || !d) return; const partes = [[]]; let tam = 0;
      for (const t of mural.tracos.values()) { const s = t.fora ? ['x', t.i] : [t.i, t.c, t.l, 0, escrever(t.p)]; tam += (s[4] || '').length + 40; if (tam > 45000) { partes.push([]); tam = 0 } partes[partes.length - 1].push(s) }
      partes.forEach((p, i) => pedidos.push([d.uid, { t: p, m: rede.mapa, f: i === partes.length - 1 }]));
    });
    ctx.ouvir('mural', d => { if (d.m) aoMapa(d.m); for (const m of d.t || []) if (m[0] === 'x') mural.apagar(m[1]); else mural.juntar({ i: m[0], c: m[1], l: m[2] }, m[3], lerPontos(m[4]), false); if (d.f) pronto() });
    if (tardio) { ctx.enviar('quero', { uid: ctx.eu.uid }); ctx.depois(15000, pronto) }
    const rede = {
      mapa: {},
      proporFolha(d) { // o dono decide a posição de cada folha, uma vez só
        if (!d || !(d.n >= 21 && d.n <= 26) || rede.mapa[d.n] || (d.origem && Object.keys(rede.mapa).length)) return; rede.mapa = { ...rede.mapa, [d.n]: { x: +d.x, y: +d.y, a: +d.a } }; aoMapa(rede.mapa); if (!ctx.solo) ctx.enviar('mapa', rede.mapa);
      },
      contarFolha: d => ctx.dono ? rede.proporFolha(d) : ctx.enviar('folha', d),
      traco: m => { if (!ctx.solo) fila.push(m) }
    };
    ctx.cada(250, () => { volta++; if (fila.length) ctx.enviar('tr', fila.splice(0)); else if (pedidos.length && volta % 2) ctx.enviar('mural', ...pedidos.shift().reverse()); if (fila.length === 0 && pedidos.length && volta % 4 === 0) ctx.enviar('mural', ...pedidos.shift().reverse()) });
    return rede;
  }
  const doisTimes = ctx => { const on = ctx.jogadores().filter(j => j.on); return [0, 1].every(t => on.some(j => j.time === t)) };
  const sortearTemas = ctx => { const a = Math.floor(ctx.aleatorio() * TEMAS.length), b = Math.floor(ctx.aleatorio() * (TEMAS.length - 1)); return [TEMAS[a], TEMAS[b >= a ? b + 1 : b]] };
  const media = l => l.length ? l.reduce((s, v) => s + v, 0) / l.length : 0;
  const nota = v => v ? v.toFixed(1).replace('.', ',') : '–';

  /* ---------- aparência ---------- */
  const ESTILO = `<style>
    .gf-cheio{position:absolute;inset:0;width:100%;height:100%;display:block}
    .gf-cena{position:absolute;left:0;right:0;top:0;bottom:calc(166px + env(safe-area-inset-bottom));overflow:hidden}
    video.gf-cheio{object-fit:cover;background:#2a0f10}
    .gf [hidden]{display:none!important}
    .gf button{box-shadow:none;touch-action:none}
    .gf-topo{position:absolute;left:8px;right:8px;top:8px;display:flex;gap:8px;align-items:flex-start;pointer-events:none}
    .gf-tema{background:var(--escuro);border-radius:14px;padding:7px 12px;font-size:14px;line-height:1.2;flex:1}
    .gf-tema b{display:block;font:400 21px/1.1 "Lilita One",Nunito,sans-serif}
    .gf-tema.t1{background:var(--verde)}
    .gf-topo button{pointer-events:auto;width:auto;min-width:48px;min-height:48px;padding:0 12px;font-size:14px;display:flex;align-items:center;gap:6px}
    .gf-topo svg{width:24px;height:24px;flex:none}
    .gf-mira{position:absolute;left:50%;top:50%;border:2px solid #fff;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 1.5px #0008,inset 0 0 0 1.5px #0008;pointer-events:none}
    .gf-mira i{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px;border-radius:50%;border:1.5px solid #fff;box-shadow:0 0 0 1px #0008}
    .gf-dica{position:absolute;left:16px;right:16px;top:76px;text-align:center;pointer-events:none}
    .gf-dica span{display:inline-block;background:var(--tinta);border-radius:14px;padding:9px 16px;font:400 21px/1.15 "Lilita One",Nunito,sans-serif;max-width:100%}
    .gf-dica button{pointer-events:auto;width:auto;min-height:48px;margin:10px auto 0;display:block}
    .gf-dica .gf-folha{display:block;width:74px;margin:0 auto 10px;border-radius:4px;transform:rotate(-3deg)}
    .gf-base{position:absolute;left:0;right:0;bottom:0;height:calc(180px + env(safe-area-inset-bottom));background:var(--escuro);border-radius:22px 22px 0 0;padding:6px 4px calc(8px + env(safe-area-inset-bottom))}
    .gf-cores{display:flex}
    .gf-cores button{flex:1;min-width:0;min-height:46px;padding:0;background:none;display:grid;place-items:center}
    .gf-cores i{width:32px;height:32px;border-radius:50%;border:2px solid #fff8ef88;transition:transform .12s}
    .gf-cores .on i{transform:scale(1.18);border:3px solid #fff;outline:3px solid var(--ouro)}
    .gf-acoes{display:grid;grid-template-columns:104px 1fr 104px;align-items:center;gap:6px;padding:4px 8px 0}
    .gf-lata{background:none!important;padding:0;min-height:112px;height:112px;display:flex;align-items:center;justify-content:center;gap:4px}
    .gf-lata svg{height:112px;flex:none;display:block;overflow:visible}
    .gf-spray{width:112px!important;height:112px;border-radius:50%;margin:auto;font:400 23px/1 "Lilita One",Nunito,sans-serif;padding:0;background:var(--neve);border:6px solid var(--cor,#d8202f);color:var(--tinta)}
    .gf-spray.on{transform:scale(.94);background:var(--ouro)}
    .gf-lado{display:grid;gap:8px}
    .gf-lado button{min-height:48px;padding:0 4px;font-size:14px;display:flex;align-items:center;justify-content:center;gap:7px;background:#0004;color:var(--neve)}
    .gf-lado svg{width:22px;height:22px}
    .gf-zoom{position:absolute;right:8px;top:auto;bottom:calc(192px + env(safe-area-inset-bottom));display:grid;gap:8px}
    .gf-zoom button{width:72px;min-height:52px;padding:0;font-size:14px}
    .gf-painel{position:absolute;inset:0;z-index:20;background:var(--escuro);display:flex;flex-direction:column;align-items:center;gap:10px;padding:12px 14px calc(14px + env(safe-area-inset-bottom));text-align:center;overflow:hidden}
    .gf-painel h2{font-size:27px}.gf-painel p{margin:0;font-size:16px}
    .gf-moldura{flex:1;min-height:0;width:100%;position:relative}
    .gf-moldura canvas,.gf-moldura img{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:100%;max-height:100%;border:6px solid var(--neve);border-radius:10px;display:block}
    .gf-moldura img{-webkit-touch-callout:default!important;-webkit-user-select:auto!important;user-select:auto!important;touch-action:auto;pointer-events:auto}
    .gf-notas{display:flex;gap:6px;width:100%;max-width:400px}
    .gf-notas button{flex:1;padding:0;min-height:60px;background:#0004;color:#fff8ef66}
    .gf-notas .on{color:var(--ouro)}.gf-notas svg{width:36px;height:36px;display:block;margin:auto}
    .gf-dupla{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;flex:1;min-height:0}
    .gf-dupla>div{display:flex;flex-direction:column;gap:6px;border-radius:16px;padding:8px;background:var(--vermelho);min-height:0}
    .gf-dupla>div+div{background:var(--verde)}.gf-dupla .venceu{outline:4px solid var(--ouro)}.gf-dupla .num{font-size:34px}
  </style>`;
  const ICONE = {
    foto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.6"/></svg>',
    volta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5L4 9l4 4M4 9h10a5 5 0 010 10H9"/></svg>',
    fino: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>', grosso: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/></svg>',
    estrela: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>'
  };
  const LATA = `<svg viewBox="0 0 84 140" aria-hidden="true">
    <g class="gf-corpo"><path d="M22 20h12v-9q0-3 3-3h6v12h2v8H22z" fill="#fff8ef"/><circle cx="25" cy="14" r="2.6" fill="#33110f"/>
      <path d="M12 44q0-16 16-16h0q16 0 16 16z" fill="#cfc4bb"/><rect x="6" y="42" width="44" height="92" rx="7" class="gf-tinta"/><rect x="6" y="42" width="44" height="7" rx="3" fill="#e9dfd6"/><rect x="6" y="127" width="44" height="8" rx="3" fill="#e9dfd6"/>
      <rect x="6" y="66" width="44" height="44" fill="#fff8ef"/><g stroke="#b3192a" stroke-width="3" stroke-linecap="round"><path d="M28 73v30M15 80.5l26 15M15 95.5l26-15M24 75l4 4 4-4M24 101l4-4 4 4"/></g><rect x="11" y="50" width="5" height="76" rx="2.5" fill="#ffffff55"/></g>
    <rect x="62" y="8" width="18" height="126" rx="9" fill="#33110f"/><rect x="65" y="11" width="12" height="120" rx="6" class="gf-nivel"/><path d="M62 104h18" stroke="#fff8ef" stroke-width="2" stroke-dasharray="3 3"/></svg>`;

  function montar(ctx) {
    const { palco } = ctx, temas = sortearTemas(ctx), mural = criarMural(), eu = ctx.eu, raiz = document.createElement('div');
    let dividido = doisTimes(ctx), fase = 'pintar';
    raiz.className = 'gf gf-cheio'; raiz.innerHTML = ESTILO + '<div class="gf-cena"><video class="gf-cheio" playsinline muted autoplay></video></div>'; palco.append(raiz);
    const cena = raiz.querySelector('.gf-cena'); // imagem acima dos controles: a mira fica no centro dela
    const video = raiz.querySelector('video'); video.muted = true; let pintor = null; try { pintor = criarPintor(cena) } catch (e) { console.warn(e) } if (!pintor) ctx.aviso('Este celular não mostra a tinta na parede. Veja no telão.', 6000);
    if (ctx.stream) { video.srcObject = ctx.stream; video.play().catch(() => {}) }
    cena.insertAdjacentHTML('beforeend', '<div class="gf-mira"><i></i></div>');
    raiz.insertAdjacentHTML('beforeend', `
      <div class="gf-topo"><div class="gf-tema t${eu.time}"><span></span><b></b></div><button class="gf-cam" hidden>Câmera</button><button class="gf-foto">${ICONE.foto}Foto</button></div>
      <div class="gf-dica" hidden></div>
      <div class="gf-zoom" hidden><button data-z="-1">Perto</button><button data-z="1">Longe</button></div>
      <div class="gf-base"><div class="gf-cores">${CORES.map(([n, c], i) => `<button data-c="${i}" aria-label="${n}"><i style="background:${c}"></i></button>`).join('')}</div>
      <div class="gf-acoes"><button class="gf-lata" aria-label="Chacoalhar a lata">${LATA}</button><button class="gf-spray">Segure<br>e pinte</button>
      <div class="gf-lado"><button class="gf-bico"></button><button class="gf-desfaz">${ICONE.volta}Desfazer</button></div></div></div>`);
    const $ = s => raiz.querySelector(s), dica = $('.gf-dica'), mira = $('.gf-mira'), spray = $('.gf-spray'), corpo = $('.gf-corpo'), nivel = $('.gf-nivel'), som = criarSom(ctx);
    const escreverTema = () => { $('.gf-tema span').textContent = dividido ? `Time ${TIMES[eu.time]}, pinte ${eu.time ? 'à direita' : 'à esquerda'}` : 'Pintem juntos'; $('.gf-tema b').textContent = temas[dividido ? eu.time : 0] }; escreverTema();

    let cor = eu.time ? 1 : 0, grosso = true, pressao = .3, apertado = false, traco = null, seq = 0, resto = 0, enviados = 0, novas = Math.min(PONTOS_AREA, ctx.pontos()) / PONTOS_CELULA, base = ctx.pontos() - Math.min(PONTOS_AREA, ctx.pontos());
    let virtual = !ctx.stream, temSensor = false, agito = 0, falha = 0, relogio = 0, quadroVideo = 0, proxima = 0, primeiras = 0, dimensao = { l: 1, a: 1 };
    const vista = { x: dividido ? (eu.time ? 420 : -420) : 0, y: 0, d: 700 }, meus = [], marca = Math.random().toString(36).slice(2, 6);
    const rastro = criarRastreador(video), agoraS = () => performance.now() / 1000;
    const rede = criarRede(ctx, mural, {
      aoMapa: m => { rede && (rede.mapa = m); rastro.mapa = m },
      aoVoto: (uid, n) => { votos.set(uid, n); if (fase === 'votar') conferirVotos() }, aoFim: m => mostrarResultado(m)
    });
    palco.grafite = { rastro, mural, vista, estado: () => ({ pressao, virtual, fase, novas, relogio, H: homografiaTela() }) }; // para os testes

    /* ----- pose da tela ----- */
    const medirPalco = () => { const r = cena.getBoundingClientRect(); dimensao = { l: r.width, a: r.height } }; medirPalco(); const olho = new ResizeObserver(medirPalco); olho.observe(cena); ctx.aoLimpar(() => olho.disconnect());
    if (video.requestVideoFrameCallback) { const f = t => { quadroVideo = t / 1000; if (raiz.isConnected) video.requestVideoFrameCallback(f) }; video.requestVideoFrameCallback(f) }
    const FOCO = .8; // foco típico da câmera traseira, em partes do lado maior do vídeo
    const temPose = () => virtual || (rastro.q && relogio - rastro.visto < SEM_FOLHA);
    function homografiaTela() { // tela -> parede
      const { l, a } = dimensao; if (virtual) { const k = vista.d / (l * 1.55); return [k, 0, vista.x - k * l / 2, 0, k, vista.y - k * a / 2, 0, 0, 1] }
      if (!rastro.q) return null; const q = rastro.q; return homografia(rastro.cantosTela(l, a), [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]]);
    }
    function distancia(mmPx) { if (virtual) return vista.d; const { l, a } = dimensao, e = Math.max(l / video.videoWidth, a / video.videoHeight); return mmPx * e * FOCO * Math.max(video.videoWidth, video.videoHeight) }
    const largura = d => limitar(d * (grosso ? .19 : .085), grosso ? 34 : 14, grosso ? 330 : 150);

    /* ----- folhas ----- */
    const leitura = {
      aoVerPrimeira(m) { // a primeira folha vira a origem, endireitada para a parede ficar em pé
        if (++primeiras < 4 || primeiras % 8 !== 4) return; const a = Math.atan2(m.cantos[1].y - m.cantos[0].y, m.cantos[1].x - m.cantos[0].x); rede.contarFolha({ n: m.n, x: 0, y: 0, a: Math.round(a / (Math.PI / 2)) * Math.PI / 2, origem: true });
      },
      aoAprender: (n, f) => rede.contarFolha({ n, x: f.x, y: f.y, a: f.a })
    };

    /* ----- controles ----- */
    const escolherCor = i => { cor = i; raiz.querySelectorAll('.gf-cores button').forEach((b, k) => b.classList.toggle('on', k === i)); $('.gf-tinta').style.fill = CORES[i][1]; spray.style.setProperty('--cor', CORES[i][1]); fecharTraco() };
    const mudarBico = v => { grosso = v; $('.gf-bico').innerHTML = (v ? ICONE.grosso + 'Grosso' : ICONE.fino + 'Fino'); fecharTraco() };
    function fecharTraco() { if (!traco) return; mandarTraco(); traco = null; enviados = 0 }
    function mandarTraco() { const n = traco.p.length / 4; if (n > enviados) { rede.traco([traco.i, traco.c, traco.l, enviados, escrever(traco.p, enviados)]); enviados = n } }
    escolherCor(cor); mudarBico(true); ctx.cada(240, () => traco && mandarTraco());
    raiz.querySelectorAll('.gf-cores button').forEach((b, i) => ctx.evento(b, 'pointerdown', () => { escolherCor(i); ctx.som('toque') }));
    ctx.evento($('.gf-bico'), 'pointerdown', () => { mudarBico(!grosso); ctx.som('toque') });
    ctx.evento($('.gf-desfaz'), 'pointerdown', () => { fecharTraco(); const i = meus.pop(); if (!i) return ctx.aviso('Nada para desfazer.'); mural.apagar(i); rede.traco(['x', i]); ctx.som('toque') });
    const soltar = () => { apertado = false; spray.classList.remove('on'); fecharTraco() };
    ctx.evento(spray, 'pointerdown', e => { som.criar(); if (!ctx.rolando() || fase !== 'pintar') return; try { spray.setPointerCapture(e.pointerId) } catch {} apertado = true; spray.classList.add('on') });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) ctx.evento(spray, t, soltar);
    ctx.evento(document, 'visibilitychange', () => { if (document.hidden) soltar(); else if (ctx.stream) video.play().catch(() => {}) });

    function chacoalhar(forca) { // cada batida da bolinha dá pressão
      agito = 1; som.bolinha(); if (!ctx.rolando() || fase !== 'pintar') return; const antes = pressao; pressao = Math.min(1, pressao + forca); ctx.vibrar(18); if (antes < 1 && pressao === 1) ctx.som('sino');
    }
    ctx.evento($('.gf-lata'), 'pointerdown', () => chacoalhar(.13));
    let gravidade = null, batida = 0;
    ctx.evento(window, 'devicemotion', e => {
      const t = agoraS(), g = e.rotationRate, c = e.accelerationIncludingGravity || e.acceleration;
      if (g && (g.alpha || g.beta || g.gamma)) { rastro.girar(t, g); if (virtual && ctx.rolando()) { const dt = limitar(e.interval > 1 ? e.interval / 1000 : e.interval || .016, .005, .05), k = Math.PI / 180 * vista.d * dt * 1.4; moverMira(-g.beta * k, -g.alpha * k) } }
      if (!c || c.x == null) return; temSensor = true; const a = [c.x, c.y, c.z]; if (!gravidade) gravidade = a; gravidade = gravidade.map((v, i) => v + (a[i] - v) * .12);
      const f = Math.hypot(...a.map((v, i) => v - gravidade[i])); if (f > 9 && t - batida > .085) { batida = t; chacoalhar(limitar(f / 160, .06, .14)) }
    });

    /* ----- parede virtual ----- */
    const moverMira = (dx, dy) => { vista.x = limitar(vista.x + dx, -1500, 1500); vista.y = limitar(vista.y + dy, -980, 980) };
    function usarVirtual(v) { virtual = v; fecharTraco(); video.hidden = v; $('.gf-zoom').hidden = !v; $('.gf-cam').hidden = !v || !ctx.stream; }
    let dedo = null, zoom = 0, mirou = false; const fundo = pintor ? pintor.c : video;
    ctx.evento(fundo, 'pointerdown', e => { som.criar(); dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { fundo.setPointerCapture(e.pointerId) } catch {} });
    ctx.evento(fundo, 'pointermove', e => { if (!dedo || e.pointerId !== dedo.id) return; if (virtual) { mirou = true; const k = vista.d / (dimensao.l * 1.55) * 1.25; moverMira((e.clientX - dedo.x) * k, (e.clientY - dedo.y) * k) } dedo.x = e.clientX; dedo.y = e.clientY });
    for (const t of ['pointerup', 'pointercancel']) ctx.evento(fundo, t, () => dedo = null);
    raiz.querySelectorAll('.gf-zoom button').forEach(b => { ctx.evento(b, 'pointerdown', () => zoom = +b.dataset.z); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) ctx.evento(b, t, () => zoom = 0) });
    ctx.evento($('.gf-cam'), 'click', () => usarVirtual(false)); usarVirtual(virtual);

    /* ----- foto: câmera + tinta, para salvar com toque longo ----- */
    const verFoto = (url, titulo) => {
      const d = document.createElement('div'); d.className = 'gf-painel'; d.innerHTML = `<h2>${titulo}</h2><p>Segure o dedo na foto para salvar</p><div class="gf-moldura"><img alt="Foto do mural"></div><button class="ouro">Continuar</button>`;
      const i = d.querySelector('img'); i.src = url; i.addEventListener('contextmenu', e => e.stopPropagation()); d.querySelector('button').onclick = () => d.remove(); raiz.append(d); return d;
    };
    ctx.evento($('.gf-foto'), 'click', () => {
      soltar(); const { l, a } = dimensao, e = Math.min(2, 1080 / l), c = novaTela(Math.round(l * e), Math.round(a * e)), g = c.getContext('2d');
      if (!virtual && video.readyState >= 2) { const [x0, y0] = rastro.naImagem(0, 0, l, a), [x1, y1] = rastro.naImagem(l, a, l, a); g.drawImage(video, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height) }
      if (pintor) { pintor.enviarTinta(mural, 99); desenhar(); g.drawImage(pintor.c, 0, 0, c.width, c.height) } // no mesmo instante em que o WebGL desenhou
      ctx.som('toque'); verFoto(c.toDataURL('image/jpeg', .9), 'Foto pronta!');
    });

    /* ----- votação e fim ----- */
    const votos = new Map(); let painel, medias = null, meuVoto = 0;
    const quadroMural = (onde, lado, prop) => { const r = enquadrar(mural, lado, prop), c = novaTela(600, Math.round(600 / prop)); desenharQuadro(c.getContext('2d'), mural, r, 0, 0, c.width, c.height); onde.append(c) };
    const abrirPainel = h => { raiz.querySelectorAll('.gf-painel').forEach(p => p.remove()); painel = document.createElement('div'); painel.className = 'gf-painel'; painel.innerHTML = h; raiz.append(painel); return painel };
    function abrirVoto() {
      fase = 'votar'; soltar(); som.jato(0); ctx.som('sino'); const rival = 1 - eu.time;
      abrirPainel(`<h2>${TIMES[rival]}: ${temas[rival]}</h2><p>Dê uma nota ao mural do outro time</p><div class="gf-moldura"></div><div class="gf-notas">${[1, 2, 3, 4, 5].map(n => `<button data-n="${n}" aria-label="Nota ${n}">${ICONE.estrela}</button>`).join('')}</div><p class="gf-quem">Toque nas estrelas</p>`);
      quadroMural(painel.querySelector('.gf-moldura'), rival, .75);
      painel.querySelectorAll('.gf-notas button').forEach(b => b.onclick = () => { meuVoto = +b.dataset.n; painel.querySelectorAll('.gf-notas button').forEach((o, i) => o.classList.toggle('on', i < meuVoto)); votos.set(eu.uid, meuVoto); ctx.enviar('voto', meuVoto); ctx.som('ponto'); conferirVotos() }); conferirVotos();
    }
    const calcular = () => { const t = [[], []]; for (const j of ctx.jogadores()) { const n = votos.get(j.uid); if (n >= 1 && n <= 5) t[1 - j.time].push(n) } return t.map(media) };
    let fechando; function conferirVotos() { // com todos os votos, o dono fecha a conta
      const on = ctx.jogadores().filter(j => j.on), n = on.filter(j => votos.has(j.uid)).length, q = painel && painel.querySelector('.gf-quem'); if (q && n) q.textContent = `${n} de ${on.length} já votaram`;
      if (ctx.dono && n === on.length && !fechando) fechando = ctx.depois(1800, fecharVoto);
    }
    function fecharVoto() { if (medias) return; const m = calcular(); ctx.enviar('fim', m); mostrarResultado(m) }
    function mostrarResultado(m) {
      if (medias || !Array.isArray(m)) return; medias = m.map(Number); fase = 'fim'; const [a, b] = medias, ganhou = a === b ? -1 : a > b ? 0 : 1;
      abrirPainel(`<h2>${ganhou < 0 ? 'Empate de artistas!' : ganhou ? 'Duendes venceram!' : 'Noel venceu!'}</h2><p>${ganhou < 0 ? (a ? 'Metade do bônus para cada time' : 'Ninguém votou') : `Bônus de ${BONUS} pontos para o time`}</p><div class="gf-dupla">${[0, 1].map(t => `<div class="${ganhou === t ? 'venceu' : ''}"><b>${temas[t]}</b><div class="gf-moldura"></div><span class="num">${nota(medias[t])}</span></div>`).join('')}</div>`);
      painel.querySelectorAll('.gf-moldura').forEach((d, t) => quadroMural(d, t, .4)); const extra = ganhou === eu.time ? BONUS : ganhou < 0 && a ? BONUS / 2 : 0; if (extra) { base += extra; pontuar(); ctx.vibrar([60, 40, 120]) } ctx.som(extra ? 'vitoria' : 'sino'); ctx.depois(5500, ctx.terminar);
    }
    function mostrarMural() { fase = 'fim'; soltar(); som.jato(0); ctx.som('sino'); abrirPainel(`<h2>Mural pronto!</h2><p>${temas[0]}</p><div class="gf-moldura"></div>`); quadroMural(painel.querySelector('.gf-moldura'), 2, .8) }
    function pontuar() { const p = base + Math.min(PONTOS_AREA, Math.floor(novas * PONTOS_CELULA)); if (p > ctx.pontos()) ctx.definirPontos(p) }

    /* ----- tinta ----- */
    const ladoErrado = x => dividido && (eu.time ? x < 0 : x > 0);
    function pintar(dt, H, w) {
      const { l, a } = dimensao, [x, y] = passar(H, l / 2, a / 2); if (Math.abs(x) > LARG / 2 || Math.abs(y) > ALT / 2) return 0;
      pressao = Math.max(0, pressao - dt * (grosso ? 1 / 8 : 1 / 13)); falha -= dt; if (falha < -.06 - Math.random() * .3) falha = .05 + Math.random() * .12; // perto do fim o jato engasga
      const fraco = pressao < .24, engasgo = fraco && falha > 0 && Math.random() < 1.2 - pressao * 3; let f = Math.round(JATO * limitar(.25 + pressao * 2.2, 0, 1)); if (pressao <= .005 || engasgo) f = 0; if (fraco && pressao > .005 && Math.random() < dt * 3) f = CUSPE;
      resto += dt; if (!traco) resto = AMOSTRA; if (resto < AMOSTRA) return f / JATO; resto = Math.min(resto - AMOSTRA, AMOSTRA);
      if (traco) { const p = traco.p, n = p.length; if (n && Math.hypot(x - p[n - 4], y - p[n - 3]) > Math.max(260, w * 3)) fecharTraco() }
      if (!traco) { if (!f) return 0; traco = { i: `${eu.n}${marca}${seq++}`, c: cor, l: dividido ? eu.time : 2, p: [] }; meus.push(traco.i); enviados = 0 }
      const ponto = lerPontos(escrever([x, y, w, f])); traco.p.push(...ponto); novas += mural.juntar(traco, traco.p.length / 4 - 1, ponto); pontuar(); return Math.min(1, f / JATO);
    }
    function desenhar() {
      const H = temPose() ? homografiaTela() : null, { l, a } = dimensao; let mmPx = 1; if (H) { const [x0, y0] = passar(H, l / 2 - 20, a / 2), [x1, y1] = passar(H, l / 2 + 20, a / 2); mmPx = Math.hypot(x1 - x0, y1 - y0) / 40 }
      if (pintor) pintor.desenhar(H, l, a, { virtual, divide: dividido, luz: virtual ? [1, 1, 1] : rastro.luz, mmPorPx: mmPx }); return { H, mmPx };
    }
    let dicaAtual = ''; function dizer(t, botao, folha) {
      const k = t + botao; if (k === dicaAtual) return; dicaAtual = k; dica.hidden = !t; dica.innerHTML = t ? `${folha ? Marcadores.svg(21).replace('<svg', '<svg class="gf-folha"') : ''}<span>${t}</span>${botao ? '<button class="ouro">Usar parede virtual</button>' : ''}` : ''; const b = dica.querySelector('button'); if (b) b.onclick = () => usarVirtual(true);
    }
    let desenhado = 0, ultimo = agoraS(), ruim = 0; relogio = ultimo;
    ctx.quadro(dt => {
      const t = agoraS(), falta = ctx.restante(); dt = Math.min(.1, t - ultimo); ultimo = t; const antes = relogio;
      if (fase === 'pintar' && ctx.rolando()) { if (dividido ? falta <= TEMPO_VOTO : falta <= TEMPO_FIM) { if (dividido) abrirVoto(); else mostrarMural() } }
      if (fase === 'votar' && !medias && falta < (ctx.dono ? 6.5 : 5)) { if (ctx.dono) fecharVoto(); else mostrarResultado(calcular()) }
      mural.animar(dt); if (fase !== 'pintar') { if (!medias) relogio = t; return }
      if (dividido !== doisTimes(ctx) && mural.vazio() && falta > 60) { dividido = !dividido; escreverTema() } // time que chegou no começo
      if (!virtual) {
        relogio = quadroVideo > relogio ? quadroVideo : video.requestVideoFrameCallback && t - relogio < .12 ? relogio : t; // a tinta anda junto com a imagem mostrada
        const { l, a } = dimensao; if (video.videoWidth) rastro.avancar(antes, relogio, FOCO * Math.max(video.videoWidth, video.videoHeight) * Math.max(l / video.videoWidth, a / video.videoHeight) / (l / 2));
        if (t >= proxima) { rastro.ler(relogio, { ...leitura, ...dimensao }); proxima = t + Math.max(.08, rastro.custo / 1000 * 2.2) }
      } else { relogio = t; if (zoom) vista.d = limitar(vista.d * Math.exp(zoom * dt * 1.3), 220, 2600) }
      if (pintor && t - desenhado > .03) { desenhado = t; pintor.enviarTinta(mural) }
      const { H, mmPx } = desenhar(), d = distancia(mmPx), w = largura(d), centro = H && passar(H, dimensao.l / 2, dimensao.a / 2), errado = centro && ladoErrado(centro[0]);
      mira.hidden = !H; if (H) { const px = limitar(w / mmPx, 14, 260); mira.style.width = mira.style.height = px + 'px'; mira.firstChild.style.background = CORES[cor][1] }
      const jato = apertado && ctx.rolando() && H && !errado ? pintar(dt, H, w) : (traco && fecharTraco(), 0); som.jato(jato * (.5 + pressao * .5));
      agito = Math.max(0, agito - dt * 3.5); const tremor = jato ? .8 : 0; corpo.setAttribute('transform', `translate(${Math.sin(t * 70) * tremor} ${Math.sin(t * 38) * agito * 9}) rotate(${Math.sin(t * 34) * agito * 13} 28 80)`);
      const h = 120 * pressao; nivel.setAttribute('y', 131 - h); nivel.setAttribute('height', h); nivel.style.fill = pressao > .5 ? '#3ecf7f' : pressao > .24 ? '#ffc94d' : '#ff5a4d';
      const ver = !H && Object.keys(rastro.mapa).length && rastro.folhas.length && !rastro.folhas.some(n => rastro.mapa[n]); ruim = H ? 0 : ruim + dt;
      const pose = !H && ruim > .25; if (pose && ver) dizer('Mostre esta folha junto com outra', true); else if (pose) dizer('Aponte para uma folha', true, !Object.keys(rastro.mapa).length); else if (!ctx.rolando()) dizer(''); else if (errado) dizer(eu.time ? 'Lado do Noel. Vá para a direita!' : 'Lado dos Duendes. Vá para a esquerda!'); else if (virtual && !mirou) dizer('Arraste o dedo para mirar'); else if (pressao < .16) dizer(temSensor ? 'Chacoalhe a lata!' : 'Toque na lata para dar pressão'); else if (H || !rastro.q) dizer('');
    });
    if (ctx.restante() < 1) dizer('');
  }

  /* ---------- telão: o mural inteiro, de frente ---------- */
  function montarTV(ctx) {
    const temas = sortearTemas(ctx), mural = criarMural(), t = ctx.tela(), pintores = new Map(), votos = new Map(); let fim = null, camada = null;
    const rede = criarRede(ctx, mural, {
      aoMapa: m => { if (rede) rede.mapa = m }, aoVoto: (u, n) => votos.set(u, n), aoFim: m => { if (!Array.isArray(m)) return; fim = m.map(Number); ctx.som('vitoria') },
      aoPintar: (j, c, p) => { if (j && p.length) pintores.set(j.uid, { j, c, x: p[p.length - 4], y: p[p.length - 3], t: performance.now(), ax: (pintores.get(j.uid) || {}).ax ?? p[0], ay: (pintores.get(j.uid) || {}).ay ?? p[1] }) }
    });
    ctx.palco.grafite = { mural };
    const L1 = '"Lilita One",Nunito,sans-serif', texto = (s, x, y, tam, cor = '#fff8ef', al = 'center', max) => { const g = t.g; g.font = `400 ${tam}px ${L1}`; g.fillStyle = cor; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s, x, y, max) };
    ctx.quadro(dt => {
      const { g, l, a } = t, dois = doisTimes(ctx), falta = ctx.restante(), agora = performance.now(); mural.animar(dt);
      g.fillStyle = '#7d0f1d'; g.fillRect(0, 0, l, a); const m = a * .025, faixa = a * .13, k = Math.min((l - m * 2) / MP_L, (a - faixa - m * 2) / MP_A), ml = MP_L * k, ma = MP_A * k, x = (l - ml) / 2, y = faixa + m;
      g.fillStyle = '#fff8ef'; g.fillRect(x - 6, y - 6, ml + 12, ma + 12); if (!camada || camada.width !== Math.round(ml)) { camada = novaTela(Math.round(ml), Math.round(ma)); camada.getContext('2d').drawImage(paredeDeTijolos(), 0, 0, camada.width, camada.height) }
      g.drawImage(camada, x, y, ml, ma); g.drawImage(mural.c, x, y, ml, ma);
      if (dois) { for (const [d, cor] of [[-3, '#d8202f'], [0, '#17a35c']]) { g.fillStyle = cor; g.fillRect(l / 2 + d, y, 3, ma) } }
      const tam = a * .058, voto = dois && falta <= TEMPO_VOTO && ctx.rolando();
      if (dois) for (const s of [0, 1]) { const cx = x + ml * (s ? .75 : .25); g.fillStyle = s ? '#12694a' : '#b3192a'; g.beginPath(); g.rect(x + (s ? ml / 2 + 4 : 0), m, ml / 2 - 4, faixa - m); g.fill(); texto(`${s ? 'Duendes' : 'Noel'}: ${temas[s]}`, cx, m + (faixa - m) * .5 + tam * .35, tam, '#fff8ef', 'center', ml / 2 - 30) }
      else texto(`Pintem juntos: ${temas[0]}`, l / 2, m + (faixa - m) * .5 + tam * .35, tam);
      const larg = (l - ml) / 2 - m * 2; if (larg > 90 && !voto && !fim) for (const s of [0, 1]) ctx.jogadores().filter(j => j.on && j.time === s).slice(0, 10).forEach((j, i) => { const cx = s ? l - m : m; texto(j.nome, cx, y + tam * .6 + i * tam * .85, tam * .48, '#fff8ef', s ? 'right' : 'left', larg) });
      if (!voto && !fim) for (const p of pintores.values()) { // quem está pintando agora
        const idade = agora - p.t; if (idade > 1600) continue; p.ax += (p.x - p.ax) * Math.min(1, dt * 7); p.ay += (p.y - p.ay) * Math.min(1, dt * 7); const px = x + (p.ax / LARG + .5) * ml, py = y + (p.ay / ALT + .5) * ma, f = Math.max(17, a * .032); g.globalAlpha = Math.min(1, (1600 - idade) / 400); g.font = `400 ${f}px ${L1}`; const w = g.measureText(p.j.nome).width + f * 2, bx = limitar(px - w / 2, x, x + ml - w), by = Math.max(y, py - f * 2.6);
        g.strokeStyle = '#fff8ef'; g.lineWidth = 3; g.beginPath(); g.arc(px, py, 9, 0, 7); g.stroke(); g.fillStyle = '#33110f'; g.beginPath(); g.rect(bx, by, w, f * 1.5); g.fill(); g.fillStyle = CORES[p.c][1]; g.strokeStyle = '#fff8ef'; g.lineWidth = 2; g.beginPath(); g.arc(bx + f * .8, by + f * .75, f * .38, 0, 7); g.fill(); g.stroke(); texto(p.j.nome, bx + f * 1.45, by + f * 1.1, f, '#fff8ef', 'left'); g.globalAlpha = 1;
      }
      if (voto || fim) {
        const on = ctx.jogadores().filter(j => j.on), v = on.filter(j => votos.has(j.uid)).length, h = a * .15; g.fillStyle = '#33110fee'; g.fillRect(x, y + ma - h, ml, h);
        if (fim) { texto(fim[0] === fim[1] ? 'Empate de artistas!' : fim[0] > fim[1] ? 'O mural do Noel venceu!' : 'O mural dos Duendes venceu!', l / 2, y + ma - h * .52, tam, '#ffc94d', 'center', ml - 30); texto(`Notas: Noel ${nota(fim[0])}  ·  Duendes ${nota(fim[1])}`, l / 2, y + ma - h * .16, tam * .6) }
        else { texto('Hora da nota! Vote no celular', l / 2, y + ma - h * .52, tam, '#ffc94d', 'center', ml - 30); texto(`${v} de ${on.length} já votaram`, l / 2, y + ma - h * .16, tam * .6) }
      }
    });
  }

  Natal.registrar({
    id: 'grafite', nome: 'Grafite de Natal', resumo: 'pinte a parede com spray',
    regras: ['Aponte o celular para a folha na parede.', 'Chacoalhe a lata, segure o botão e pinte.', 'No fim, dê nota ao outro mural.'],
    duracao: 240, camera: true, movimento: true, montar, montarTV
  });
}
