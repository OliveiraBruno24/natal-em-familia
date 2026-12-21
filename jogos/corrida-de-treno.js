/* Corrida de trenó: alterne os lados no ritmo e pule os obstáculos. Contrato: ver CONTRATO.md */
{
  const META = 1000;            // metros até a chegada
  const PX_POR_METRO = 9;
  const V_MIN = 6, V_MAX = 24;  // metros por segundo
  const PONTOS_PISTA = 600;     // pontos por percorrer a pista toda
  const AR = 0.8;               // segundos no ar em cada pulo
  const TITULO = '"Lilita One",Nunito,sans-serif', TEXTO = 'Nunito,system-ui,sans-serif';
  const COR = {
    neve: '#fff8ef', sombraNeve: '#ecd2cb', tinta: '#33110f', escuro: '#7d0f1d', ouro: '#ffc94d', ouroEscuro: '#c98a1c',
    pele: '#f6c9a0', pelo: '#9a5a33', peloClaro: '#bd7a49', peloEscuro: '#6b3a22',
    time: [{ cor: '#c81f33', claro: '#ea4a57', escuro: '#8a1021' }, { cor: '#12794f', claro: '#33a673', escuro: '#0a4c33' }]
  };
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- desenhos: a luz vem sempre do alto, à esquerda ---------- */
  function traco(g, cor, grossura, pontos) {
    g.strokeStyle = cor; g.lineWidth = grossura; g.beginPath();
    pontos.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
  }
  function oval(g, cor, x, y, rx, ry = rx, giro = 0) { g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, rx, ry, giro, 0, 7); g.fill() }
  const caminhos = new Map(); // guarda os desenhos fixos já interpretados
  const fixo = d => caminhos.get(d) || caminhos.set(d, new Path2D(d)).get(d);
  function forma(g, cor, caminho) { g.fillStyle = cor; g.fill(caminho) }
  function caixa(g, cor, x, y, l, a, r) { g.fillStyle = cor; g.beginPath(); g.roundRect ? g.roundRect(x, y, l, a, r) : g.rect(x, y, l, a); g.fill() }

  function rena(g, x, y, passada, longe, cachecol) {
    const pelo = longe ? COR.peloEscuro : COR.pelo, luz = longe ? COR.pelo : COR.peloClaro;
    g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round';
    [[-11, 0], [11, Math.PI], [-8, Math.PI], [8, 0]].forEach(([quadril, f], i) => {
      const s = Math.sin(passada + f), dobra = Math.max(0, Math.cos(passada + f)) * 5;
      const cor = i < 2 ? COR.peloEscuro : pelo;
      traco(g, cor, 4, [[quadril, -20], [quadril + s * 5 + 2, -11], [quadril + s * 11, -2 - dobra]]);
      traco(g, COR.tinta, 4, [[quadril + s * 11, -2 - dobra], [quadril + s * 11 + 1.5, -1.5 - dobra]]);
    });
    oval(g, COR.neve, -16, -28, 4, 3, -.6);
    oval(g, pelo, 0, -24, 16.5, 9); oval(g, luz, -2, -27.5, 12, 4.5);
    forma(g, pelo, fixo('M6-28L15-45L24-39L15-20Z'));
    traco(g, '#e8c48b', 2.6, [[17, -46], [12, -55], [5, -58]]); traco(g, '#e8c48b', 2.6, [[12, -55], [13, -62]]);
    traco(g, '#e8c48b', 2.6, [[20, -46], [21, -55], [17, -61]]); traco(g, '#e8c48b', 2.6, [[21, -55], [27, -60]]);
    oval(g, pelo, 14, -45, 4.5, 2.2, .5);
    oval(g, pelo, 22, -42, 8.5, 5.6, .3); oval(g, luz, 21, -44, 5.5, 2.6, .3);
    oval(g, COR.tinta, 22, -44, 1.4); oval(g, '#ff4a4a', 30, -39.5, 3); oval(g, '#ffd0c8', 29, -40.6, 1);
    traco(g, cachecol, 4.5, [[10, -34], [18, -30]]);
    g.restore();
  }
  // Ocupa de -62 a 77 na largura e 72 de altura; (0,0) é o chão no meio.
  function treno(g, time, passada) {
    const c = COR.time[time]; g.lineCap = g.lineJoin = 'round';
    rena(g, 46, -9, passada + 1.6, true, c.escuro);
    traco(g, COR.ouroEscuro, 3.5, [[-46, -12], [-46, -3]]); traco(g, COR.ouroEscuro, 3.5, [[-24, -12], [-24, -3]]);
    oval(g, COR.ouroEscuro, -49, -38, 13, 14); oval(g, COR.ouro, -51, -40, 9, 10); traco(g, c.escuro, 2.5, [[-52, -53], [-44, -51]]);
    forma(g, c.escuro, fixo('M-40-20Q-41-44-29-45Q-18-44-17-20Z'));
    traco(g, c.claro, 6, [[-27, -37], [-15, -31]]); oval(g, COR.neve, -13, -30.5, 3.2);
    oval(g, COR.pele, -27, -50, 7.5);
    if (time) forma(g, COR.pele, fixo('M-31-52L-41-56L-32-47Z')); else forma(g, COR.neve, fixo('M-31-50Q-31-36-22-37Q-17-42-20-48Z'));
    oval(g, COR.tinta, -23, -51.5, 1.3);
    forma(g, c.cor, fixo('M-35-54Q-33-69-46-66Q-31-76-20-55Z')); traco(g, COR.neve, 4.5, [[-34, -55], [-20, -55]]); oval(g, COR.neve, -46, -65, 3.8);
    forma(g, c.cor, fixo('M-61-36Q-54-38-52-28Q-40-21-22-25Q-12-27-8-34Q-3-30-8-20Q-13-9-24-9H-48Q-60-10-61-36Z'));
    forma(g, c.escuro, fixo('M-59-20Q-40-12-8-20Q-13-9-24-9H-48Q-57-10-59-20Z'));
    traco(g, COR.neve, 3, [[-60, -36], [-55, -34], [-51, -27], [-38, -23.5], [-22, -25], [-12, -28], [-8, -33]]);
    oval(g, COR.ouro, -36, -16, 3);
    g.strokeStyle = COR.ouro; g.lineWidth = 3.5; g.stroke(fixo('M-60-2H-16Q-4-2-5-15'));
    traco(g, COR.tinta, 1.6, [[-13, -30], [24, -31]]);
    rena(g, 28, 0, passada, false, c.claro);
  }
  function casco(g, x, y, t, cor) { // pegada de rena
    g.save(); g.translate(x, y); g.scale(t, t);
    forma(g, cor, fixo('M-2-16Q-16-6-13 10Q-9 17-2 11ZM2-16Q16-6 13 10Q9 17 2 11Z')); g.restore();
  }
  function pinheiro(g, x, y, h) {
    const m = h * .34;
    caixa(g, '#4a1d14', x - h * .05, y - h * .1, h * .1, h * .12, 1);
    [[0, 1], [.27, .78], [.52, .54]].forEach(([sobe, larg]) => {
      const b = y - h * (.08 + sobe), topo = b - h * .42, w = m * larg;
      forma(g, '#12694a', new Path2D(`M${x} ${topo}L${x - w} ${b}H${x}Z`)); forma(g, '#093827', new Path2D(`M${x} ${topo}L${x + w} ${b}H${x}Z`));
      forma(g, COR.neve, new Path2D(`M${x} ${topo}L${x - w * .5} ${topo + h * .21}L${x - w * .2} ${topo + h * .17}L${x} ${topo + h * .22}Z`));
    });
  }
  function folha(l, a, d, f) { // canvas pré-pintado, para não redesenhar a cada quadro
    const c = document.createElement('canvas'); c.width = Math.ceil(l * d); c.height = Math.ceil(a * d);
    const g = c.getContext('2d'); g.scale(d, d); f(g); return c;
  }

  Natal.registrar({
    id: 'corrida-de-treno', nome: 'Corrida de trenó', resumo: 'Ritmo, pulo e chegada',
    regras: ['Toque esquerda, direita, esquerda, direita.', 'Ritmo constante corre mais que pressa.', 'Obstáculo? Deslize o dedo para cima.'],
    duracao: 60,

    montar(ctx) {
      const t = ctx.tela(), g = t.g, meuTime = ctx.eu.time;
      const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
      const agora = () => performance.now() / 1000;

      /* Obstáculos iguais em todos os celulares */
      const obstaculos = [];
      for (let x = 110; x < META - 45; x += 85 + ctx.aleatorio() * 45) obstaculos.push({ x, tipo: ctx.aleatorio() < .5 ? 'tronco' : 'buraco', passou: false });

      /* Eu. Quem recarrega a página volta de onde os pontos dizem que parou. */
      const jaChegou = ctx.pontos() >= PONTOS_PISTA;
      const eu = {
        pos: jaChegou ? META + 4 : ctx.pontos() / PONTOS_PISTA * META, v: 0, ritmo: 0, lado: null, ultimo: 0, media: .32,
        pulo: -1, perigo: 0, tombo: 0, tombos: 0, passada: 0, chegou: jaChegou, fim: 0
      };
      obstaculos.forEach(o => { if (o.x <= eu.pos) o.passou = true });

      const outros = new Map(); // uid -> corredor
      const corredor = (nome, time, n) => ({ nome, time, n, on: true, pos: 0, alvo: 0, v: 0, quando: 0, fim: 0, tombos: 0, tombo: 0, passada: Math.random() * 6 });
      let lista = [], L = {}, camadas = {}, sprites = [], particulas = [],
        dica = { texto: 'Alterne os lados', ate: 0, ruim: false }, grito = { texto: '', t: 0 };
      let aperto = [0, 0], tremor = 0, colocacao = 1, avisando = false, ultimoQuadro = agora(), envios = 0;

      function atualizarLista() {
        if (!ctx.solo) ctx.jogadores().forEach(j => {
          if (j.uid === ctx.eu.uid) return;
          if (!outros.has(j.uid)) outros.set(j.uid, corredor(j.nome, j.time, j.n));
          Object.assign(outros.get(j.uid), { nome: j.nome, on: j.on });
        });
        const total = lista.length; lista = [...outros.values()].sort((a, b) => a.n - b.n);
        if (lista.length !== total) organizar();
      }

      /* ---------- rede ---------- */
      ctx.ouvir('p', (d, j) => {
        if (!Array.isArray(d) || !j) return;
        const [pos, v, tombos, fim] = d.map(x => Number(x) || 0);
        if (!outros.has(j.uid)) atualizarLista();
        const r = outros.get(j.uid); if (!r) return;
        r.alvo = limitar(pos, 0, META + 4); r.v = limitar(v, 0, V_MAX + 4); r.quando = agora();
        if (tombos > r.tombos) r.tombo = .7; r.tombos = tombos;
        if (fim > 0 && !r.fim) { r.fim = fim; pontuar() }
      });
      ctx.cada(280, () => {
        if (!ctx.rolando() || ctx.solo) return;
        if (eu.chegou && envios++ % 4) return; // depois da chegada, 1 por segundo basta
        ctx.enviar('p', [+eu.pos.toFixed(1), +eu.v.toFixed(1), eu.tombos, +eu.fim.toFixed(2)]);
      });
      ctx.cada(1000, atualizarLista);
      ctx.cada(400, () => { if (ctx.rolando() && !eu.chegou) pontuar() });

      /* ---------- pontos e colocação ---------- */
      const tempoDe = r => r.fim || (r.alvo >= META ? 999 : 0);
      function minhaColocacao() {
        return 1 + lista.filter(r => eu.chegou
          ? r.fim && eu.fim && (r.fim < eu.fim || r.fim === eu.fim && r.n < ctx.eu.n)
          : tempoDe(r) || r.pos > eu.pos).length;
      }
      function pontuar() {
        colocacao = minhaColocacao();
        if (!eu.chegou) return ctx.definirPontos(Math.min(PONTOS_PISTA - 1, eu.pos / META * PONTOS_PISTA));
        if (!eu.fim) return; // já tinha chegado antes de recarregar: os pontos estão guardados
        ctx.definirPontos(PONTOS_PISTA + Math.max(20, 180 - colocacao * 20) + (ctx.duracao - eu.fim) * 10);
      }
      function chegar() {
        eu.chegou = true; eu.fim = Math.max(.1, ctx.duracao - ctx.restante()); eu.pulo = -1; pontuar();
        ctx.som('sino'); ctx.som('vitoria'); ctx.vibrar([60, 50, 60, 50, 200]);
        for (let i = 0; i < 70; i++) soltar(L.eux + Math.random() * 60 - 30, L.chao - 60, 260, [COR.ouro, COR.neve, '#ea4a57', '#33a673'][i % 4], 1.6, 3.5);
        envios = 0; // o próximo envio, em até 0,28 s, já leva o tempo de chegada
        // Deixa a imagem da chegada aparecer antes de encerrar
        ctx.depois(ctx.solo ? 1500 : 300, ctx.terminar);
      }
      if (jaChegou) ctx.terminar();

      /* ---------- comandos ---------- */
      const dizer = (texto, ruim, dura = 1) => { dica = { texto, ruim, ate: agora() + dura } };
      const gritar = texto => { grito = { texto, t: .9 } };

      function pisar(lado) {
        const n = agora(), intervalo = n - eu.ultimo;
        aperto[lado] = 1; eu.lado = lado; eu.ultimo = n;
        ctx.som('toque'); ctx.vibrar(10); poeira(3);
        if (intervalo > .85) { eu.ritmo = Math.min(1, eu.ritmo + .12); dizer('Isso! Mantenha', false); return }
        const desvio = Math.abs(intervalo - eu.media) / eu.media;
        eu.media = eu.media * .6 + intervalo * .4;
        const teto = eu.media <= .45 ? 1 : 1 - (eu.media - .45) * 1.2; // devagar demais limita a velocidade
        if (eu.media < .165) { eu.ritmo = Math.max(.35, eu.ritmo - .07); dizer('Rápido demais! Calma', true) }
        else if (desvio < .25) { eu.ritmo = Math.min(teto, eu.ritmo + .1); dizer(teto < .85 ? 'Um pouco mais rápido' : eu.ritmo > .9 ? 'Ritmo perfeito!' : 'Bom ritmo', false) }
        else if (desvio < .5) { eu.ritmo = Math.min(teto, eu.ritmo + .05); dizer('Bom ritmo', false) }
        else { eu.ritmo = Math.max(.2, eu.ritmo - .03); dizer('Mantenha o ritmo', true) }
      }
      function repetir(lado) {
        aperto[lado] = 1; eu.ritmo *= .7; eu.v = Math.max(eu.v * .8, 4); dizer('Troque de lado!', true, 1.3); ctx.som('erro'); ctx.vibrar(45);
      }
      function pular() {
        if (!ctx.rolando() || eu.chegou || eu.pulo >= 0) return;
        eu.pulo = 0; eu.perigo = 0; eu.lado = null; ctx.som('arremesso'); ctx.vibrar(20); poeira(10);
      }
      function tropecar(o) {
        eu.tombo = .8; eu.tombos++; eu.v *= .2; eu.ritmo *= .3; tremor = calmo ? 0 : 1; gritar('Ai!');
        ctx.som(o.tipo === 'tronco' ? 'madeira' : 'agua'); ctx.som('erro'); ctx.vibrar([70, 40, 90]);
        for (let i = 0; i < 24; i++) soltar(L.eux + 20, L.chao - 10, 190, i % 3 ? COR.neve : o.tipo === 'tronco' ? '#8a4b2c' : '#7fc4bd', .7, 4);
      }
      function tocar(lado) { // devolve true se foi repetição (a bronca espera para ver se é um pulo)
        if (!ctx.rolando() || eu.chegou || eu.pulo >= 0) return false;
        if (lado === eu.lado) return true;
        pisar(lado); return false;
      }

      const dedos = new Map();
      ctx.evento(t.c, 'pointerdown', e => {
        e.preventDefault(); const lado = e.offsetX < t.l / 2 ? 0 : 1, dedo = { y: e.clientY, lado, pulou: false, repetiu: false };
        dedo.repetiu = tocar(lado); dedos.set(e.pointerId, dedo);
        if (dedo.repetiu) ctx.depois(130, () => cobrar(dedo));
      });
      const cobrar = d => { if (d.repetiu && !d.pulou && !eu.chegou && eu.pulo < 0) repetir(d.lado); d.repetiu = false };
      ctx.evento(window, 'pointermove', e => {
        const d = dedos.get(e.pointerId);
        if (d && !d.pulou && d.y - e.clientY > 26) { d.pulou = true; pular() }
      });
      const soltou = e => { const d = dedos.get(e.pointerId); if (d) { cobrar(d); dedos.delete(e.pointerId) } };
      ctx.evento(window, 'pointerup', soltou); ctx.evento(window, 'pointercancel', soltou);
      ctx.evento(window, 'keydown', e => {
        if (e.repeat) return;
        if (e.key === 'ArrowUp') pular();
        const lado = ['ArrowLeft', 'ArrowRight'].indexOf(e.key); if (lado >= 0 && tocar(lado)) repetir(lado);
      });

      /* ---------- computador (treino) ---------- */
      if (ctx.solo) ['Rodolfo', 'Cometa', 'Trovão'].forEach((nome, i) =>
        outros.set(nome, Object.assign(corredor(nome, (i + 1) % 2, i + 2), { base: 15.5 + i * 2.2, fase: Math.random() * 6, proximo: 0 })));
      function moverComputador(r, dt, n) {
        if (r.fim || !ctx.rolando()) { if (r.fim) r.alvo = r.pos = Math.min(META + 4, r.pos + 5 * dt); r.v = 0; return }
        const alvo = r.base + Math.sin(n * .7 + r.fase) * 2;
        r.v += (alvo - r.v) * (1 - Math.exp(-1.2 * dt)); r.pos = r.alvo = r.pos + r.v * dt;
        const o = obstaculos[r.proximo];
        if (o && r.pos >= o.x) { r.proximo++; if (Math.random() < .2) { r.v *= .35; r.tombo = .7 } }
        if (r.pos >= META) { r.fim = Math.max(.1, ctx.duracao - ctx.restante()); pontuar() }
      }

      /* ---------- partículas ---------- */
      function soltar(x, y, forca, cor, vida, raio) {
        if (particulas.length > 110) particulas.shift();
        const a = -Math.random() * Math.PI, f = forca * (.35 + Math.random() * .65);
        particulas.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, cor, vida, total: vida, raio: raio * (.6 + Math.random() * .7) });
      }
      const poeira = n => { for (let i = 0; i < n; i++) soltar(L.eux - 45 + Math.random() * 80, L.chao, 80, i % 2 ? COR.neve : COR.sombraNeve, .45, 4) };

      /* ---------- layout e camadas pré-pintadas ---------- */
      function organizar() {
        const { l, a } = t; if (!l || !a) return;
        const d = Math.min(2, devicePixelRatio || 1), n = Math.max(1, lista.length);
        const botoes = limitar(a * .25, 138, 190), base = a - botoes, chao = base - 24, baixo = chao - 72;
        const vao = limitar((baixo - 118) / n, 15, 56), topo = baixo - vao * n - 6;
        L = { l, a, d, base, chao, vao, topo, eux: Math.max(78, l * .27), escala: limitar(vao / 46, .46, .82) };
        L.raia = i => topo + vao * (i + 1);
        L.x = (pos, y) => L.eux + (pos - eu.pos) * PX_POR_METRO + (chao - y) * .14; // a pista é vista um pouco de lado

        camadas.fundo = folha(l, a, d, f => {
          const ceu = f.createLinearGradient(0, 0, 0, topo); ceu.addColorStop(0, '#6d0c1b'); ceu.addColorStop(1, '#d1495a');
          f.fillStyle = ceu; f.fillRect(0, 0, l, topo + 2);
          const lx = l * .17, ly = 62 + (topo - 62) * .34; oval(f, '#ffffff14', lx, ly, 46); oval(f, '#ffe9b8', lx, ly, 25); oval(f, '#f6d592', lx + 7, ly + 5, 5); oval(f, '#f6d592', lx - 7, ly + 9, 3);
          const neve = f.createLinearGradient(0, topo, 0, base); neve.addColorStop(0, '#f3ddd6'); neve.addColorStop(.35, COR.neve); neve.addColorStop(1, COR.neve);
          f.fillStyle = neve; f.fillRect(0, topo, l, base - topo + 20);
          f.fillStyle = '#f5e2db'; for (let i = 0; i < n; i += 2) f.fillRect(0, L.raia(i) - vao + 4, l, vao);
          f.fillStyle = COR.sombraNeve; f.fillRect(0, baixo + 5, l, 2);
          // canteiro dos botões, com borda de neve
          f.fillStyle = COR.escuro; f.fillRect(0, base + 4, l, a);
          f.fillStyle = '#e2bdb6'; f.beginPath(); f.moveTo(0, base + 9); for (let x = 0; x <= l; x += l / 6) f.quadraticCurveTo(x + l / 12, base + 21, x + l / 6, base + 9); f.lineTo(l, base - 2); f.lineTo(0, base - 2); f.fill();
          f.fillStyle = COR.neve; f.beginPath(); f.moveTo(0, base + 4); for (let x = 0; x <= l; x += l / 6) f.quadraticCurveTo(x + l / 12, base + 16, x + l / 6, base + 4); f.lineTo(l, base - 3); f.lineTo(0, base - 3); f.fill();
        });
        const w = L.larguraCamada = Math.ceil(l * 1.5), h = L.alturaCamada = Math.max(40, topo - 46);
        camadas.montes = folha(w, h, d, f => {
          for (let i = -1; i < 4; i++) { // o desenho se repete a cada w/3, por isso emenda
            const x = (i + .5) * w / 3, p = h * .22, m = w / 4.6;
            forma(f, '#a32a3c', new Path2D(`M${x} ${p}L${x - m} ${h}H${x + m}Z`)); forma(f, '#7f1a2b', new Path2D(`M${x} ${p}L${x + m} ${h}H${x + m * .15}Z`));
            forma(f, '#f0c9c4', new Path2D(`M${x} ${p}L${x - m * .3} ${p + (h - p) * .3}L${x - m * .1} ${p + (h - p) * .24}L${x + m * .06} ${p + (h - p) * .34}Z`));
          }
        });
        camadas.pinheiros = folha(w, h, d, f => {
          f.fillStyle = COR.sombraNeve; f.beginPath(); f.moveTo(0, h); f.lineTo(0, h - 10);
          for (let i = 0; i < 4; i++) f.quadraticCurveTo((i + .5) * w / 4, h - 26, (i + 1) * w / 4, h - 10); f.lineTo(w, h); f.fill();
          const passo = w / 9; for (let i = 0; i < 9; i++) pinheiro(f, (i + .5) * passo + (i % 3 - 1) * 6, h - 5, Math.min(h * .9, [58, 84, 46, 72, 96][i % 5]));
        });
        // Trenós pequenos: 2 times x 6 quadros de galope
        const e = L.escala; L.sl = 146 * e; L.sa = 80 * e;
        sprites = [0, 1].map(time => Array.from({ length: 6 }, (_, q) => folha(L.sl, L.sa, d, f => { f.scale(e, e); f.translate(66, 76); treno(f, time, q / 6 * Math.PI * 2) })));
      }
      t.aoMudar = organizar; atualizarLista(); if (!lista.length) organizar();
      // As letras podem carregar depois: refaz os nomes
      if (document.fonts) document.fonts.ready.then(() => etiquetas.clear());

      /* ---------- simulação ---------- */
      function simular(dt, n) {
        for (const r of lista) {
          if (ctx.solo) moverComputador(r, dt, n);
          else {
            const previsto = r.alvo >= META ? r.alvo : Math.min(META, r.alvo + r.v * Math.min(.6, n - r.quando));
            r.pos = Math.max(r.pos, r.pos + (previsto - r.pos) * (1 - Math.exp(-7 * dt)));
          }
          r.passada += Math.min(20, r.v * .9) * dt; r.tombo = Math.max(0, r.tombo - dt);
        }
        aperto = aperto.map(v => Math.max(0, v - dt * 6)); tremor = Math.max(0, tremor - dt * 3.5);
        grito.t = Math.max(0, grito.t - dt); eu.tombo = Math.max(0, eu.tombo - dt);
        for (const p of particulas) { p.vida -= dt; p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt }
        particulas = particulas.filter(p => p.vida > 0);
        if (!ctx.rolando()) return;

        if (eu.chegou) { eu.pos = Math.min(META + 4, eu.pos + 6 * dt); eu.v = 0; return }
        if (eu.pulo < 0 && n - eu.ultimo > .55) eu.ritmo = Math.max(0, eu.ritmo - .55 * dt);
        const alvo = eu.ritmo > .02 ? V_MIN + (V_MAX - V_MIN) * eu.ritmo : 0;
        if (eu.pulo < 0) eu.v += (alvo - eu.v) * (1 - Math.exp(-1.7 * dt));
        eu.pos += eu.v * dt; eu.passada += Math.min(20, eu.v * .9) * dt;
        if (eu.pulo >= 0) { eu.pulo += dt; if (eu.pulo >= AR) { eu.pulo = -1; eu.ultimo = 0; ctx.som('neve'); poeira(12) } }
        if (eu.perigo > 0 && (eu.perigo -= dt) <= 0) tropecar(eu.bateu); // tolerância: um pulo um pouquinho atrasado ainda vale

        let perto = false;
        for (const o of obstaculos) {
          if (o.passou) continue;
          const falta = o.x - eu.pos;
          if (falta <= 0) {
            o.passou = true;
            if (eu.pulo >= 0) { eu.ritmo = Math.min(1, eu.ritmo + .12); gritar('Boa!'); ctx.som('ponto'); for (let i = 0; i < 14; i++) soltar(L.eux, L.chao - 50, 170, COR.ouro, .7, 3) }
            else { eu.perigo = .13; eu.bateu = o }
          } else if (falta < Math.max(12, eu.v * 1.35)) { perto = true; t.c.dataset.pular = falta < Math.max(3, eu.v * .4) ? 'agora' : 'logo' }
          break;
        }
        if (perto && !avisando) ctx.som('bipe');
        if (!perto && avisando) t.c.dataset.pular = '';
        avisando = perto;
        if (eu.pos >= META) chegar();
      }

      /* ---------- pintura ---------- */
      const alturaPulo = pos => { // os outros pulam quando passam por um obstáculo
        for (const o of obstaculos) { const d = (pos - o.x) / 7; if (d > -1 && d < 1) return 1 - d * d }
        return 0;
      };
      function letra(texto, x, y, tam, cor, alinhar = 'left', fonte = TEXTO, peso = 800) {
        g.font = `${peso} ${tam}px ${fonte}`; g.textAlign = alinhar; g.textBaseline = 'middle'; g.fillStyle = cor; g.fillText(texto, x, y);
      }
      const medir = texto => { g.font = `800 13px ${TEXTO}`; return g.measureText(texto).width };
      function camada(img, velocidade) {
        const w = L.larguraCamada, x = -((eu.pos * PX_POR_METRO * velocidade) % w);
        for (let i = 0; i < 3; i++) if (x + i * w < L.l) g.drawImage(img, x + i * w, L.topo - L.alturaCamada, w, L.alturaCamada);
      }
      function pintarObstaculo(o) {
        const y1 = L.topo + 6, y2 = L.chao + 5, x1 = L.x(o.x, y1), x2 = L.x(o.x, y2);
        if (x1 < -60 || x2 > L.l + 60) return;
        if (o.tipo === 'tronco') {
          g.fillStyle = '#e5c6bf'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + 14, y1); g.lineTo(x2 + 24, y2 + 3); g.lineTo(x2, y2 + 3); g.fill();
          g.fillStyle = '#6b3520'; g.beginPath(); g.moveTo(x1 - 5, y1 - 5); g.lineTo(x1 + 5, y1 - 5); g.lineTo(x2 + 11, y2 - 9); g.lineTo(x2 - 11, y2 - 9); g.fill();
          g.fillStyle = '#9a5a33'; g.beginPath(); g.moveTo(x1 - 5, y1 - 5); g.lineTo(x1, y1 - 5); g.lineTo(x2, y2 - 9); g.lineTo(x2 - 11, y2 - 9); g.fill();
          oval(g, '#6b3520', x2, y2 - 8, 12, 11); oval(g, '#e8b77f', x2 - 1, y2 - 9, 9.5, 8.5); g.strokeStyle = '#b9794a'; g.lineWidth = 1.5; g.beginPath(); g.arc(x2 - 1, y2 - 9, 5, 0, 7); g.stroke();
        } else {
          const borda = (e, cor) => {
            g.fillStyle = cor; g.beginPath(); const p = 7;
            for (let i = 0; i <= p; i++) { const k = i / p; g.lineTo(x1 + (x2 - x1) * k - (6 + 11 * k) * (i % 2 ? 1 : .6) - e, y1 + (y2 - y1) * k) }
            for (let i = p; i >= 0; i--) { const k = i / p; g.lineTo(x1 + (x2 - x1) * k + (6 + 11 * k) * (i % 2 ? .65 : 1) + e, y1 + (y2 - y1) * k) } g.fill();
          };
          borda(4, '#a9d8d2'); borda(0, '#1c6a6b'); traco(g, '#6db9b3', 2, [[x1 - 1, y1 + 12], [x2 - 4, y2 - 12]]);
        }
      }
      function pintarChegada() {
        const y1 = L.topo + 4, y2 = L.chao + 8, x1 = L.x(META, y1), x2 = L.x(META, y2);
        if (x2 > L.l + 90 || x1 < -90) return;
        const n = 14; for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) {
          const k = i / n, k2 = (i + 1) / n, xa = x1 + (x2 - x1) * k + c * 11, xb = x1 + (x2 - x1) * k2 + c * 11;
          g.fillStyle = (i + c) % 2 ? COR.tinta : '#fff'; g.beginPath(); g.moveTo(xa, y1 + (y2 - y1) * k); g.lineTo(xa + 11, y1 + (y2 - y1) * k); g.lineTo(xb + 11, y1 + (y2 - y1) * k2); g.lineTo(xb, y1 + (y2 - y1) * k2); g.fill();
        }
        traco(g, COR.ouroEscuro, 5, [[x1 + 11, y1], [x1 + 11, y1 - 46]]); caixa(g, COR.escuro, x1 - 41, y1 - 50, 104, 28, 6); caixa(g, '#c81f33', x1 - 41, y1 - 52, 104, 27, 6); letra('CHEGADA', x1 + 11, y1 - 38, 17, COR.neve, 'center', TITULO, 400);
      }
      const etiquetas = new Map(); // nomes viram imagem uma vez só
      function etiqueta(r, y, xSled, paraTras) { // xSled: onde o trenó começa; o nome fica logo atrás dele
        const chave = r.nome + r.time + paraTras; let e = etiquetas.get(chave);
        if (!e) {
          const largura = medir(r.nome) + (paraTras ? 21 : 12);
          e = { largura, img: folha(largura, 17, Math.max(2, L.d), f => {
            caixa(f, COR.time[r.time].cor, 0, 0, largura, 17, 6); f.fillStyle = COR.neve;
            if (paraTras) { f.beginPath(); f.moveTo(5, 8.5); f.lineTo(11, 3.5); f.lineTo(11, 13.5); f.fill() }
            f.font = `800 13px ${TEXTO}`; f.textBaseline = 'middle'; f.fillText(r.nome, paraTras ? 15 : 6, 9.5);
          }) };
          etiquetas.set(chave, e);
        }
        g.drawImage(e.img, Math.max(4, xSled - e.largura - 1), y - 8.5, e.img.width / Math.max(2, L.d), 17);
      }
      // Quem dispara na frente continua na tela: depois de 8 m a distância é comprimida. O mini mapa mostra a real.
      function posicaoVista(r, y, meio) {
        const d = r.pos - eu.pos, cabe = Math.max(12, (L.l - 6 - meio - L.x(eu.pos, y)) / PX_POR_METRO);
        const vista = d <= 8 ? r.pos : eu.pos + 8 + (cabe - 8) * (1 - Math.exp(-(d - 8) / 45));
        return r.pos >= META ? Math.max(vista, Math.min(r.pos, eu.pos + cabe)) : vista;
      }
      function pintarOutro(r, i) {
        const y = L.raia(i), meio = L.sl / 2, vista = posicaoVista(r, y, meio), x = L.x(vista, y);
        const yNome = y - Math.min(L.vao / 2, 11);
        g.globalAlpha = r.on ? 1 : .4;
        if (x < -meio * .5) etiqueta(r, yNome, 0, true);
        else {
          const alto = alturaPulo(vista) * 30 * L.escala, q = Math.floor(r.passada / (Math.PI * 2) * 6) % 6, balanco = r.tombo ? Math.sin(r.tombo * 26) * .14 : 0;
          oval(g, '#33110f1f', x, y, meio * .85, 3.5 * L.escala + 1);
          g.save(); g.translate(x, y - alto); g.rotate(balanco); g.drawImage(sprites[r.time][q], -meio, -L.sa * .95, L.sl, L.sa); g.restore();
          etiqueta(r, yNome, x - meio, false);
        }
        g.globalAlpha = 1;
      }
      function pintarEu(n) {
        const u = eu.pulo >= 0 ? eu.pulo / AR : 0, alto = 4 * u * (1 - u) * 62;
        oval(g, '#33110f26', L.eux, L.chao + 1, 60 - alto * .3, 6);
        g.save(); g.translate(L.eux, L.chao - alto); g.rotate(eu.pulo >= 0 ? (u - .5) * .4 : eu.tombo ? Math.sin(eu.tombo * 24) * .16 : 0); g.scale(1.08, 1.08); treno(g, meuTime, eu.pulo >= 0 ? 1.2 : eu.passada); g.restore();
        etiqueta(ctx.eu, L.chao + 13, 0, false);
        if (eu.v > 17 && !calmo) for (let i = 0; i < 4; i++) { const x = L.eux - 78 - (n * 260 + i * 37) % 50; traco(g, '#d9b3ab', 2.5, [[x, L.chao - 10 - i * 13], [x - 24, L.chao - 10 - i * 13]]) }
        if (grito.t) letra(grito.texto, L.eux + 14, L.chao - 92 - alto * .5 - (.9 - grito.t) * 26, 30, eu.tombo ? '#a5142a' : '#a86400', 'center', TITULO, 400);
      }
      function pintarMapa() {
        const x0 = 82, x1 = L.l - 28, y = 25; caixa(g, '#3a060fd9', 8, 6, L.l - 16, 38, 19);
        letra(colocacao + 'º', 24, y, 26, COR.ouro, 'left', TITULO, 400);
        caixa(g, '#ffffff38', x0 - 6, y - 3, x1 - x0 + 12, 6, 3);
        const ponto = pos => x0 + (x1 - x0) * limitar(pos / META, 0, 1);
        g.fillStyle = COR.neve; g.fillRect(x1 + 6, y - 13, 2, 26); g.fillStyle = COR.ouro; g.beginPath(); g.moveTo(x1 + 8, y - 13); g.lineTo(x1 + 18, y - 8); g.lineTo(x1 + 8, y - 3); g.fill();
        lista.forEach((r, i) => { const yy = y + (i % 3 - 1) * 7; oval(g, COR.neve, ponto(r.pos), yy, 5.5); oval(g, COR.time[r.time].claro, ponto(r.pos), yy, 4.2) });
        oval(g, COR.ouro, ponto(eu.pos), y, 10); oval(g, COR.time[meuTime].cor, ponto(eu.pos), y, 6.5);
      }
      function pintarBotoes(n) {
        const topo = L.base + 20, margem = 10, w = (L.l - margem * 3) / 2, y = topo + 34, h = L.a - y - 16;
        if (eu.chegou) {
          const meio = topo + (L.a - topo) / 2 - 4;
          letra(eu.fim ? `Você chegou em ${colocacao}º!` : 'Você já chegou!', L.l / 2, meio - 16, 32, COR.ouro, 'center', TITULO, 400);
          letra(eu.fim ? eu.fim.toFixed(1).replace('.', ',') + ' segundos' : 'Torça pelos outros', L.l / 2, meio + 20, 18, COR.neve, 'center'); return;
        }
        // medidor de ritmo
        const falando = n < dica.ate; caixa(g, '#00000040', margem, topo + 4, L.l - margem * 2, 24, 12);
        caixa(g, falando && dica.ruim ? '#e0596a' : eu.ritmo > .85 ? COR.ouro : '#33a673', margem, topo + 4, Math.max(24, (L.l - margem * 2) * eu.ritmo), 24, 12);
        const texto = falando ? dica.texto : eu.v < 2 ? 'Alterne os lados' : 'Continue tocando';
        g.font = `800 15px ${TEXTO}`; const lt = g.measureText(texto).width + 20;
        caixa(g, COR.neve, (L.l - lt) / 2, topo + 5.5, lt, 21, 10.5); letra(texto, L.l / 2, topo + 17, 15, falando && dica.ruim ? '#a5142a' : COR.tinta, 'center');

        if (avisando && eu.pulo < 0) { // o obstáculo toma o lugar dos botões
          const pulsa = calmo ? 0 : Math.abs(Math.sin(n * 9)) * 8;
          caixa(g, COR.ouroEscuro, margem, y + 6, L.l - margem * 2, h, 20); caixa(g, COR.ouro, margem, y, L.l - margem * 2, h, 20);
          const cx = L.l / 2 - 92, cy = y + h / 2 + 4 - pulsa;
          forma(g, '#a5142a', new Path2D(`M${cx} ${cy - 27}L${cx + 25} ${cy}H${cx + 10}V${cy + 22}H${cx - 10}V${cy}H${cx - 25}Z`));
          letra('PULE!', L.l / 2 + 34, y + h / 2 - 9, 40, '#a5142a', 'center', TITULO, 400); letra('Deslize para cima', L.l / 2 + 34, y + h / 2 + 22, 16, COR.tinta, 'center'); return;
        }
        [0, 1].forEach(lado => {
          const x = margem + lado * (w + margem), vez = eu.lado === null ? true : eu.lado !== lado, desce = aperto[lado] * 6;
          caixa(g, vez ? COR.ouroEscuro : '#560813', x, y + 6, w, h, 20); caixa(g, vez ? COR.ouro : '#a32435', x, y + desce, w, h, 20);
          const cor = vez ? '#a5142a' : '#e9a3a9'; casco(g, x + w / 2, y + h / 2 - 11 + desce, 1.35, cor);
          letra(lado ? 'Direita' : 'Esquerda', x + w / 2, y + h - 17 + desce, 16, vez ? COR.tinta : '#ffe3df', 'center');
        });
      }
      function pintar(n) {
        const { l, a } = L; g.save();
        if (tremor) g.translate(Math.sin(n * 70) * tremor * 6, Math.cos(n * 57) * tremor * 4);
        g.drawImage(camadas.fundo, 0, 0, l, a);
        camada(camadas.montes, .06); camada(camadas.pinheiros, .3);
        // bengalas doces na beirada e marcas na neve: dão a sensação de velocidade
        for (let m = Math.floor((eu.pos - 16) / 7) * 7, x; (x = L.x(m, L.topo)) < l + 10; m += 7) { traco(g, COR.neve, 5, [[x, L.topo + 5], [x, L.topo - 11]]); traco(g, '#c81f33', 5, [[x, L.topo - 1], [x, L.topo - 5]]) }
        g.strokeStyle = '#e3c3bb'; g.lineWidth = 3; g.beginPath();
        for (let i = 0; i < 12; i++) { const y = L.topo + 16 + (L.chao - L.topo - 6) * i / 12, x = l + 40 - (eu.pos * PX_POR_METRO + i * 173) % (l + 80); g.moveTo(x, y); g.lineTo(x - 20 - i, y) } g.stroke();
        pintarChegada(); obstaculos.forEach(pintarObstaculo);
        lista.forEach(pintarOutro); pintarEu(n);
        for (const p of particulas) { g.globalAlpha = Math.min(1, p.vida / p.total * 1.6); oval(g, p.cor, p.x, p.y, p.raio) } g.globalAlpha = 1;
        g.restore(); pintarMapa(); pintarBotoes(n);
      }

      ctx.quadro(() => { const n = agora(), dt = Math.min(.25, n - ultimoQuadro); ultimoQuadro = n; if (!L.l) return; simular(dt, n); pintar(n) });
    }
  });
}
