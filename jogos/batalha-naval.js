/* Batalha naval natalina: time Noel x time Duendes, tiro decidido por votação.
   O dono da sala guarda a partida (M), resolve os tiros e manda o estado inteiro.
   Todos os celulares, inclusive o do dono, só desenham o último estado recebido (E). */
{
  const N = 8, CASAS = N * N;
  const TEMPO_VOTO = 9000, TEMPO_TIRO = 2100, TEMPO_AFUNDOU = 2900, VOO = 650;
  const SUMIU = 8000;                 // sem sinal por este tempo (tela apagada, saiu do Wi-Fi): não conta como presente
  const RESERVA_FINAL = 4;            // segundos guardados para a festa do fim
  const PONTOS = { casa: 20, peca: 40, voto: 10, vitoria: 200 }; // vitória supera qualquer soma de bônus de voto
  const FECHADA = '.', NEVE = 'o', ACERTO = 'x';

  const COR = {
    noite: '#430a14', chao: '#5d101c', escuro: '#7d0f1d', vermelho: '#b3192a', rubro: '#d63345', neve: '#fff8ef', gelo: '#f2e2d8',
    sombra: '#d3b3aa', tinta: '#33110f', verde: '#12694a', verdeClaro: '#1f8a62', verdeEscuro: '#0b4431', ouro: '#ffc94d', ouroEscuro: '#d9952a',
    pelo: '#a8623a', casco: '#5b2417'
  };
  const FONTE = '"Lilita One",Nunito,sans-serif';
  const TIMES = [
    { nome: 'Noel', de: 'do Noel', artigo: 'O Noel', cor: COR.vermelho, clara: COR.rubro, escura: COR.escuro },
    { nome: 'Duendes', de: 'dos Duendes', artigo: 'Os Duendes', cor: COR.verde, clara: COR.verdeClaro, escura: COR.verdeEscuro }
  ];

  /* ---------- peças: desenhadas deitadas, cada casa vale 100 x 100 ---------- */
  function pincel(g) {
    return {
      cheio(cor, d) { g.fillStyle = cor; g.fill(new Path2D(d)); },
      risco(cor, larg, d) { g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); },
      bola(cor, x, y, r) { g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    };
  }
  function rena(g, x) {
    const p = pincel(g); g.save(); g.translate(x, 2);
    p.risco(COR.casco, 8, 'M20 60L12 88M32 62L36 88M54 62L50 88M62 58L74 86');
    p.risco(COR.casco, 5, 'M74 18L67 3M71 11L60 9M80 16L85 1');
    p.cheio(COR.pelo, 'M8 48Q10 34 30 36H56Q66 34 70 20L82 14Q97 18 95 30Q90 38 80 37Q80 62 62 66H24Q8 64 8 48Z');
    p.cheio('#c98454', 'M12 44Q16 36 30 37H57Q68 35 72 22L82 17Q90 19 92 24Q78 26 72 38Q66 46 50 46H26Q16 46 12 44Z');
    p.risco(COR.ouro, 7, 'M64 36L79 45');
    p.bola(COR.neve, 9, 46, 6); p.bola(COR.tinta, 83, 24, 3); p.bola(COR.rubro, 95, 27, 6);
    g.restore();
  }
  const PECAS = [
    { nome: 'trenó', o: 'o trenó', n: 4, desenhar(g) {
      const p = pincel(g);
      p.risco(COR.ouroEscuro, 4, 'M152 44Q190 36 214 48H372');
      p.risco(COR.ouro, 8, 'M14 88H150Q174 88 174 68M44 72V86M122 72V86');
      p.cheio(COR.verde, 'M74 50Q62 16 92 12Q124 8 124 52Z'); p.cheio(COR.verdeClaro, 'M76 40Q70 18 92 14Q104 13 106 18Q88 20 86 46Z'); p.risco(COR.ouro, 6, 'M84 18Q94 24 108 17');
      p.cheio(COR.rubro, 'M16 30Q14 68 40 74H128Q154 72 160 40Q138 54 118 52Q80 52 66 40Q52 16 34 16Q18 16 16 30Z');
      p.cheio(COR.escuro, 'M21 56Q28 72 40 74H128Q150 72 157 52Q140 64 118 64H60Q36 64 21 56Z');
      p.risco(COR.neve, 8, 'M32 16Q52 18 66 40Q80 52 118 52Q140 53 160 38');
      rena(g, 202); rena(g, 301);
    } },
    { nome: 'trem', o: 'o trem', n: 3, desenhar(g) {
      const p = pincel(g);
      p.risco(COR.casco, 7, 'M20 74H280');
      p.cheio(COR.ouro, 'M22 24H46V46H22Z'); p.cheio(COR.verdeClaro, 'M50 16H78V46H50Z'); p.risco(COR.neve, 5, 'M34 25V45M64 17V45');
      p.cheio(COR.rubro, 'M12 42H88V74H12Z'); p.cheio(COR.escuro, 'M12 62H88V74H12Z');
      p.bola(COR.rubro, 124, 36, 13); p.bola(COR.ouro, 150, 34, 14); p.bola(COR.neve, 172, 38, 11);
      p.cheio(COR.verdeClaro, 'M106 42H186V74H106Z'); p.cheio(COR.verdeEscuro, 'M106 62H186V74H106Z');
      p.cheio(COR.rubro, 'M204 20H240V74H204Z'); p.cheio(COR.ouro, 'M211 28H232V46H211Z'); p.cheio(COR.neve, 'M198 12H246V22H198Z');
      p.cheio(COR.rubro, 'M238 42H276Q286 44 286 58V74H238Z'); p.cheio(COR.escuro, 'M204 62H286V74H204Z');
      p.cheio(COR.casco, 'M256 22H272V42H256Z'); p.cheio(COR.ouro, 'M252 16H276V25H252Z'); p.bola(COR.ouro, 285, 54, 6);
      for (const x of [30, 70, 124, 168, 220, 264]) { p.bola(COR.tinta, x, 78, 13); p.bola(COR.ouro, x, 78, 5); }
    } },
    { nome: 'árvore', o: 'a árvore', n: 3, desenhar(g) {
      const p = pincel(g);
      p.cheio(COR.casco, 'M12 37H56V63H12Z');
      const galhos = [['M168 50L48 4Q60 50 48 96Z', 'M168 50H54Q54 74 48 96Z'], ['M226 50L118 10Q130 50 118 90Z', 'M226 50H124Q124 72 118 90Z'], ['M276 50L186 16Q196 50 186 84Z', 'M276 50H191Q191 68 186 84Z']];
      for (const [claro, escuro] of galhos) { p.cheio(COR.verdeClaro, claro); p.cheio(COR.verdeEscuro, escuro); }
      p.risco(COR.ouro, 5, 'M82 24Q102 50 80 78M152 28Q168 50 150 72M210 32Q222 50 208 68');
      p.bola(COR.rubro, 70, 38, 8); p.bola(COR.ouro, 104, 62, 7); p.bola(COR.rubro, 138, 40, 8); p.bola(COR.neve, 176, 60, 7); p.bola(COR.rubro, 230, 44, 7);
      p.cheio(COR.ouro, 'M298 50L280 56L278 74L267 60L249 64L260 50L249 36L267 40L278 26L280 44Z');
    } },
    { nome: 'meia', o: 'a meia', n: 2, desenhar(g) {
      const p = pincel(g);
      p.cheio(COR.rubro, 'M156 18H52Q12 20 12 54V74Q14 94 36 94Q60 92 60 74Q60 66 70 66H156Z');
      p.cheio(COR.escuro, 'M156 56H66Q48 58 48 74Q46 88 30 93Q60 98 60 74Q60 66 70 66H156Z');
      p.cheio(COR.verdeClaro, 'M12 70Q14 94 36 94Q60 92 60 72Q36 62 12 70Z'); p.cheio(COR.ouro, 'M50 18Q14 20 12 52Q40 48 50 18Z');
      p.risco(COR.neve, 7, 'M84 20V64M108 20V64');
      p.cheio(COR.neve, 'M140 8H180Q190 8 190 18V66Q190 76 180 76H140Q130 76 130 66V18Q130 8 140 8Z'); p.cheio(COR.sombra, 'M130 60H190V66Q190 76 180 76H140Q130 76 130 66Z');
    } },
    { nome: 'presente', o: 'o presente', n: 2, desenhar(g) {
      const p = pincel(g);
      p.cheio(COR.ouro, 'M16 12H184Q192 12 192 20V80Q192 90 182 90H18Q8 90 8 80V20Q8 12 16 12Z'); p.cheio(COR.ouroEscuro, 'M8 74H192V80Q192 90 182 90H18Q8 90 8 80Z');
      p.cheio(COR.rubro, 'M88 12H112V90H88ZM8 42H192V58H8Z'); p.cheio(COR.escuro, 'M88 74H112V90H88Z');
      p.cheio(COR.vermelho, 'M100 50Q66 12 52 34Q46 58 100 50ZM100 50Q134 12 148 34Q154 58 100 50Z'); p.cheio(COR.rubro, 'M100 48Q72 20 60 32Q58 46 100 48ZM100 48Q128 20 140 32Q142 46 100 48Z'); p.bola(COR.escuro, 100, 48, 11); p.bola(COR.rubro, 98, 46, 9);
    } }
  ];
  const TOTAL = PECAS.reduce((s, p) => s + p.n, 0);

  /* ---------- regras puras ---------- */
  const vizinhas = casa => { const x = casa % N, v = []; if (x) v.push(casa - 1); if (x < N - 1) v.push(casa + 1); if (casa >= N) v.push(casa - N); if (casa < CASAS - N) v.push(casa + N); return v; };
  // Sorteia as peças sem que uma encoste no lado da outra
  function posicionar(sorte) {
    for (;;) {
      const ocupadas = new Set(), pecas = [];
      for (let tipo = 0; tipo < PECAS.length; tipo++) {
        const n = PECAS[tipo].n;
        for (let t = 0; t < 60; t++) {
          const deitada = sorte() < .5, x = sorte() * (deitada ? N - n + 1 : N) | 0, y = sorte() * (deitada ? N : N - n + 1) | 0;
          const casas = Array.from({ length: n }, (_, i) => deitada ? y * N + x + i : (y + i) * N + x);
          if (casas.some(c => ocupadas.has(c) || vizinhas(c).some(v => ocupadas.has(v)))) continue;
          casas.forEach(c => ocupadas.add(c)); pecas.push({ tipo, deitada, x, y, casas }); break;
        }
      }
      if (pecas.length === PECAS.length) return pecas;
    }
  }
  const completa = (peca, tiros) => peca.casas.every(c => tiros[c] === ACERTO);
  const acertos = tiros => tiros.split(ACERTO).length - 1;
  const marcar = (tiros, casa, v) => tiros.slice(0, casa) + v + tiros.slice(casa + 1);
  const um = lista => lista[Math.random() * lista.length | 0];
  // Mira do computador: só usa o que já está à vista no tabuleiro
  function mirar(tiros, pecas) {
    const feridas = pecas.filter(p => !completa(p, tiros)).flatMap(p => p.casas.filter(c => tiros[c] === ACERTO));
    const boas = [], emLinha = [];
    for (const c of feridas) for (const v of vizinhas(c)) if (tiros[v] === FECHADA) { boas.push(v); if (feridas.includes(2 * c - v)) emLinha.push(v); }
    if (emLinha.length) return um(emLinha);
    if (boas.length) return um(boas);
    const livres = [...tiros].flatMap((t, i) => t === FECHADA ? [i] : []);
    const xadrez = livres.filter(c => (c % N + (c / N | 0)) % 2 === 0);
    return um(xadrez.length && Math.random() < .3 ? xadrez : livres);
  }
  function maisVotada(votos) {
    const conta = {}; Object.values(votos).forEach(c => { conta[c] = (conta[c] || 0) + 1; });
    const maior = Math.max(...Object.values(conta));
    return +um(Object.keys(conta).filter(c => conta[c] === maior));
  }

  /* ---------- a partida, só no celular do dono ---------- */
  function criarMestre(ctx, pecas, publicar, primeiro) {
    const M = { fase: 'voto', turno: 0, vez: primeiro, prazo: 0, inicio: 0, votos: {}, tiros: [FECHADA.repeat(CASAS), FECHADA.repeat(CASAS)], ultimo: null, bonus: {}, vencedor: null };
    const sinais = {}, abriu = Date.now();
    const sinal = id => { sinais[id] = Date.now(); };
    const presente = j => j.on && (j.uid === ctx.eu.uid || Date.now() - (sinais[j.uid] || abriu) < SUMIU);
    const doTime = t => ctx.jogadores().filter(j => j.time === t && presente(j));

    function novoTurno(vez) {
      const sobra = (ctx.restante() - RESERVA_FINAL) * 1000;
      if (sobra < 1200) return finalizar();
      M.fase = 'voto'; M.turno++; M.vez = vez; M.votos = {}; M.inicio = Date.now(); M.prazo = M.inicio + Math.min(TEMPO_VOTO, sobra); publicar();
    }
    function votar(jogador, d) {
      if (!jogador || !d || M.fase !== 'voto' || d.turno !== M.turno || jogador.time !== M.vez) return;
      if (!Number.isInteger(d.casa) || M.tiros[1 - M.vez][d.casa] !== FECHADA || M.votos[jogador.uid] === d.casa) return;
      M.votos[jogador.uid] = d.casa; apressar(); publicar();
    }
    // Todos votaram, ou a maioria já concordou: não precisa esperar o relógio
    function apressar() {
      const gente = doTime(M.vez), agora = Date.now();
      if (!gente.length) {
        if (M.votos.cpu === undefined && agora - M.inicio > 700) { M.votos.cpu = mirar(M.tiros[1 - M.vez], pecas[1 - M.vez]); M.prazo = Math.min(M.prazo, agora + 800); publicar(); }
        return;
      }
      const conta = {}; gente.forEach(j => { const c = M.votos[j.uid]; if (c !== undefined) conta[c] = (conta[c] || 0) + 1; });
      const antes = M.prazo;
      if (gente.every(j => M.votos[j.uid] !== undefined)) M.prazo = Math.min(M.prazo, agora + (gente.length === 1 ? 350 : 1000));
      else if (Math.max(0, ...Object.values(conta)) > gente.length / 2) M.prazo = Math.min(M.prazo, agora + 2500);
      if (M.prazo !== antes) publicar();
    }
    function atirar() {
      const alvo = 1 - M.vez, casa = Object.keys(M.votos).length ? maisVotada(M.votos) : um([...M.tiros[alvo]].flatMap((t, i) => t === FECHADA ? [i] : []));
      const peca = pecas[alvo].find(p => p.casas.includes(casa));
      M.tiros[alvo] = marcar(M.tiros[alvo], casa, peca ? ACERTO : NEVE);
      const afundou = !!peca && completa(peca, M.tiros[alvo]);
      if (peca) for (const id in M.votos) if (id !== 'cpu' && M.votos[id] === casa) M.bonus[id] = (M.bonus[id] || 0) + PONTOS.voto;
      // peças nunca encostam: ao completar uma, as casas em volta abrem sozinhas
      if (afundou) peca.casas.flatMap(vizinhas).forEach(v => { if (M.tiros[alvo][v] === FECHADA) M.tiros[alvo] = marcar(M.tiros[alvo], v, NEVE); });
      M.ultimo = { n: M.turno, alvo, casa, acertou: !!peca, tipo: afundou ? peca.tipo : -1 };
      M.fase = 'tiro'; M.prazo = Date.now() + (afundou ? TEMPO_AFUNDOU : TEMPO_TIRO); publicar();
    }
    function finalizar() {
      const feitos = [0, 1].map(t => acertos(M.tiros[1 - t])), pecasFeitas = [0, 1].map(t => pecas[1 - t].filter(p => completa(p, M.tiros[1 - t])).length);
      const saldo = feitos[0] - feitos[1] || pecasFeitas[0] - pecasFeitas[1];
      M.vencedor = saldo ? (saldo > 0 ? 0 : 1) : -1; M.fase = 'fim'; M.votos = {}; M.prazo = 0; publicar();
    }
    function andar() {
      if (M.fase === 'fim' || !M.turno) return;
      if (ctx.restante() <= RESERVA_FINAL) return finalizar();
      if (M.fase === 'voto') apressar();
      if (Date.now() < M.prazo) return;
      if (M.fase === 'voto') return atirar();
      if (acertos(M.tiros[M.ultimo.alvo]) === TOTAL) return finalizar();
      novoTurno(M.ultimo.acertou ? M.vez : 1 - M.vez);
    }
    const pacote = () => ({ presentes: ctx.jogadores().filter(presente).map(j => j.uid), fase: M.fase, turno: M.turno, vez: M.vez, falta: Math.max(0, M.prazo - Date.now()), votos: { ...M.votos }, tiros: [...M.tiros], ultimo: M.ultimo, bonus: { ...M.bonus }, vencedor: M.vencedor });
    return { comecar: () => novoTurno(primeiro), sinal, votar, andar, pacote, comecou: () => M.turno > 0 };
  }

  /* ---------- desenho das partes fixas ---------- */
  function caixa(g, x, y, l, a, r, cor) { g.fillStyle = cor; g.beginPath(); g.roundRect ? g.roundRect(x, y, l, a, r) : g.rect(x, y, l, a); g.fill(); }
  const figuras = new Map(); // peças já pintadas, por tamanho
  function figura(tipo, casa, vulto) {
    const chave = tipo + '|' + casa + '|' + !!vulto; if (figuras.has(chave)) return figuras.get(chave);
    const c = document.createElement('canvas'), n = PECAS[tipo].n, d = 2; c.width = casa * n * d; c.height = casa * d;
    const g = c.getContext('2d'); g.scale(casa * d / 100, casa * d / 100); PECAS[tipo].desenhar(g);
    if (vulto) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .8; g.fillStyle = '#c99d96'; g.fillRect(0, 0, n * 100, 100); }
    figuras.set(chave, c); return c;
  }
  function pintarPeca(g, q, peca) {
    const l = q.casa * PECAS[peca.tipo].n, f = figura(peca.tipo, q.casa); g.save();
    g.translate(q.x + peca.x * q.casa, q.y + peca.y * q.casa);
    if (!peca.deitada) { g.translate(0, l); g.rotate(-Math.PI / 2); }
    g.drawImage(f, 0, 0, l, q.casa); g.restore();
  }
  function pintarQuintal(g, q, time, tiros, pecas, meu) {
    const T = TIMES[time], lado = q.casa * N, m = q.moldura, s = q.casa;
    caixa(g, q.x - m, q.y - m + 4, lado + 2 * m, lado + 2 * m, m + 6, '#2b060d');
    caixa(g, q.x - m, q.y - m, lado + 2 * m, lado + 2 * m, m + 6, T.escura);
    caixa(g, q.x - m, q.y - m, lado + 2 * m - 3, lado + 2 * m - 3, m + 6, T.clara);
    caixa(g, q.x - 1, q.y - 1, lado + 2, lado + 2, 6, T.escura);
    const prontas = pecas.filter(p => completa(p, tiros)), cobertas = new Set(prontas.flatMap(p => p.casas));
    for (let c = 0; c < CASAS; c++) {
      const x = q.x + c % N * s, y = q.y + (c / N | 0) * s, v = s > 30 ? 1.5 : .75, r = s * .18, t = tiros[c];
      if (t === NEVE) { // casa aberta: buraco no chão com a marca da bola
        caixa(g, x + v, y + v, s - 2 * v, s - 2 * v, r, '#8a5f5c'); caixa(g, x + v, y + v + s * .08, s - 2 * v, s - 2 * v - s * .08, r, '#a87d78');
        g.fillStyle = COR.gelo; g.beginPath(); g.arc(x + s / 2, y + s / 2 + s * .04, s * .13, 0, 7); g.fill(); continue;
      }
      const ouro = t === ACERTO && !meu;
      caixa(g, x + v, y + v, s - 2 * v, s - 2 * v, r, ouro ? COR.ouroEscuro : COR.sombra);
      caixa(g, x + v, y + v, s - 2 * v - s * .03, s - 2 * v - s * .08, r, ouro ? COR.ouro : COR.gelo);
      caixa(g, x + v + s * .06, y + v + s * .05, s * .62, s * .3, r * .8, ouro ? '#ffe09a' : COR.neve);
      if (ouro && !cobertas.has(c)) estrela(g, x + s / 2, y + s / 2 - s * .02, s * .34, COR.vermelho);
    }
    (meu ? pecas : prontas).forEach(p => pintarPeca(g, q, p));
    if (meu) for (let c = 0; c < CASAS; c++) if (tiros[c] === ACERTO) { // bola de neve em cima da peça atingida
      const x = q.x + (c % N + .5) * s, y = q.y + ((c / N | 0) + .5) * s;
      g.fillStyle = COR.sombra; borrao(g, x, y + s * .05, s * .4); g.fillStyle = COR.neve; borrao(g, x, y, s * .38);
      g.strokeStyle = COR.vermelho; g.lineWidth = Math.max(2.5, s * .13); g.lineCap = 'round'; const k = s * .17;
      g.beginPath(); g.moveTo(x - k, y - k); g.lineTo(x + k, y + k); g.moveTo(x + k, y - k); g.lineTo(x - k, y + k); g.stroke();
    }
    // neve acumulada na borda de cima
    g.fillStyle = COR.neve; g.beginPath(); g.moveTo(q.x - m, q.y - m + 3);
    const ondas = 9, passo = (lado + 2 * m) / ondas;
    g.quadraticCurveTo(q.x - m, q.y - m - 4, q.x - m + passo / 2, q.y - m - 4); g.lineTo(q.x + lado + m - passo / 2, q.y - m - 4); g.quadraticCurveTo(q.x + lado + m, q.y - m - 4, q.x + lado + m, q.y - m + 3);
    for (let i = ondas; i > 0; i--) { const x = q.x - m + i * passo; g.quadraticCurveTo(x - passo / 2, q.y - m + (i % 3 ? 3 : 8) * m / 7, x - passo, q.y - m + 2); }
    g.fill();
  }
  function borrao(g, x, y, r) { g.beginPath(); for (let i = 0; i < 7; i++) { const a = i * .9; g.moveTo(x, y); g.arc(x + Math.cos(a) * r * .45, y + Math.sin(a) * r * .45, r * .6, 0, 7); } g.fill(); }
  function estrela(g, x, y, r, cor) { g.fillStyle = cor; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * .48 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); }
  function texto(g, t, x, y, tam, cor, alinhar = 'left', contorno) {
    g.font = `400 ${tam}px ${FONTE}`; g.textAlign = alinhar; g.textBaseline = 'middle';
    if (contorno) { g.strokeStyle = contorno; g.lineWidth = tam * .2; g.lineJoin = 'round'; g.strokeText(t, x, y); }
    g.fillStyle = cor; g.fillText(t, x, y);
  }
  function pintarFundo(g, l, a) {
    g.fillStyle = COR.noite; g.fillRect(0, 0, l, a);
    g.fillStyle = COR.chao; g.beginPath(); g.moveTo(0, a * .16); g.quadraticCurveTo(l * .3, a * .04, l * .6, a * .14); g.quadraticCurveTo(l * .85, a * .2, l, a * .1); g.lineTo(l, a); g.lineTo(0, a); g.fill();
    const base = a - 34;
    for (const [x, h] of [[.03, 74], [.98, 82]]) { const cx = x * l; g.fillStyle = COR.verdeEscuro; for (let i = 0; i < 3; i++) { const y = base - h + i * h * .26, w = h * (.2 + i * .1); g.beginPath(); g.moveTo(cx, y - h * .1); g.lineTo(cx + w, y + h * .42); g.lineTo(cx - w, y + h * .42); g.fill(); } }
    g.fillStyle = '#8f3a44'; g.beginPath(); g.moveTo(0, a - 30); g.quadraticCurveTo(l * .3, a - 62, l * .62, a - 30); g.quadraticCurveTo(l * .8, a - 14, l, a - 36); g.lineTo(l, a); g.lineTo(0, a); g.fill();
  }

  const GORRO = [ // gorro do Noel e gorro de duende
    `<path d="M8 40Q8 10 32 8Q52 10 54 34L46 32Q42 24 38 26Q42 34 42 42Z" fill="${COR.rubro}"/><path d="M34 26Q42 34 42 42H30Z" fill="${COR.escuro}"/><circle cx="51" cy="38" r="7" fill="${COR.neve}"/><rect x="3" y="38" width="44" height="13" rx="6.5" fill="${COR.neve}"/><path d="M4 46H46Q45 51 40 51H10Q5 51 4 46Z" fill="${COR.sombra}"/>`,
    `<path d="M8 42Q14 12 50 6Q40 18 46 42Z" fill="${COR.verdeClaro}"/><path d="M50 6Q28 22 32 42H46Q40 18 50 6Z" fill="${COR.verdeEscuro}"/><circle cx="50" cy="8" r="6" fill="${COR.ouro}"/><path d="M3 38L11 44L19 38L27 44L35 38L43 44L51 38V48Q51 52 46 52H8Q3 52 3 48Z" fill="${COR.rubro}"/>`
  ];
  const CSS = `.bn-faixa{position:absolute;left:6px;right:6px;top:6px;height:58px;border-radius:14px;overflow:hidden;display:flex;align-items:center;gap:10px;padding:0 12px 6px 10px;background:${COR.neve};color:${COR.tinta};z-index:2;pointer-events:none}
.bn-faixa svg{flex:none;width:40px;height:40px}.bn-faixa b{display:block;font:400 21px/1.1 ${FONTE};white-space:nowrap}.bn-faixa small{display:block;font-size:14px;line-height:1.25;font-weight:700;white-space:nowrap}
.bn-faixa.minha{background:${COR.ouro}}.bn-faixa.t0{background:${COR.vermelho};color:${COR.neve}}.bn-faixa.t1{background:${COR.verde};color:${COR.neve}}
.bn-tempo{position:absolute;left:0;bottom:0;width:100%;height:6px;background:currentColor;transform-origin:0 50%;transform:scaleX(0)}
.bn-faixa.pula{animation:bn-pula .35s}@keyframes bn-pula{30%{transform:scale(1.04)}60%{transform:translateX(-5px)}80%{transform:translateX(4px)}}`;

  Natal.registrar({
    id: 'batalha-naval', nome: 'Batalha naval natalina', resumo: 'Votem e acertem a neve',
    regras: ['Ache os brinquedos escondidos do outro time.', 'Seu time vota: toque numa casa.', 'Acertou? Seu time joga de novo.'],
    duracao: 240,

    montar(ctx) {
      const eu = ctx.eu, meu = eu.time, rival = 1 - meu;
      const primeiro = ctx.aleatorio() < .5 ? 0 : 1, pecas = [posicionar(ctx.aleatorio), posicionar(ctx.aleatorio)];
      const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let E = null, recebidoEm = 0, prazo = 0, donoUid = null; // último estado
      let visto = [FECHADA.repeat(CASAS), FECHADA.repeat(CASAS)]; // o que já caiu na tela
      let bola = null, tiroVisto = 0, turnoVisto = 0, meuVoto = null, acabou = false, ultimoBipe = 0;
      let suja = true, tremor = 0, letreiro = null;
      const flocos = Array.from({ length: 18 }, () => ({ x: Math.random(), y: Math.random(), r: 1.2 + Math.random() * 1.8, v: 14 + Math.random() * 18 }));
      const pedacos = [], numeros = [];

      /* ----- tela ----- */
      const estilo = document.createElement('style'); estilo.textContent = CSS; ctx.palco.append(estilo);
      // a parte parada fica num canvas próprio, atrás: só é repintada quando algo muda
      const camada = document.createElement('canvas'); camada.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none'; ctx.palco.append(camada);
      const T = ctx.tela();
      const faixa = document.createElement('div'); faixa.className = 'bn-faixa'; faixa.setAttribute('role', 'status');
      faixa.innerHTML = '<svg viewBox="0 0 60 56" aria-hidden="true"></svg><div><b></b><small></small></div><i class="bn-tempo"></i>'; ctx.palco.append(faixa);
      const [fGorro, fTitulo, fSub, fTempo] = ['svg', 'b', 'small', '.bn-tempo'].map(s => faixa.querySelector(s));
      let grande, pequeno, lista;
      function arrumar() {
        const { l, a } = T, topo = 84;
        const casa = Math.max(26, Math.floor(Math.min(l - 14, a - topo - 172) / N)), lado = casa * N;
        grande = { casa, moldura: 6, x: Math.round((l - lado) / 2), y: topo };
        const yBaixo = topo + lado + 6 + 34, sobra = a - yBaixo - 12;
        const mini = Math.max(13, Math.floor(Math.min(sobra, l - 176) / N)), bloco = mini * N;
        pequeno = { casa: mini, moldura: 5, x: 14, y: yBaixo };
        lista = { x: 14 + bloco + 18, y: yBaixo, l: l - bloco - 42, passo: Math.min(42, (bloco + 4) / PECAS.length) };
        figuras.clear(); suja = true;
      }
      T.aoMudar = arrumar; arrumar();
      if (document.fonts) document.fonts.ready.then(() => { suja = true; });

      function pintarCamada() {
        suja = false; const d = T.c.width / T.l || 1; camada.width = T.c.width; camada.height = T.c.height;
        const g = camada.getContext('2d'); g.scale(d, d); pintarFundo(g, T.l, T.a);
        pintarQuintal(g, grande, rival, visto[rival], pecas[rival], false);
        pintarQuintal(g, pequeno, meu, visto[meu], pecas[meu], true);
        texto(g, 'Seu quintal', pequeno.x - 4, pequeno.y - 19, 17, COR.neve);
        texto(g, 'Falta achar', lista.x, pequeno.y - 19, 17, COR.neve);
        pecas[rival].forEach((p, i) => {
          const feita = completa(p, visto[rival]), n = PECAS[p.tipo].n, s = Math.floor(Math.min(lista.passo - 4, (lista.l - 24) / 4)), y = lista.y + i * lista.passo;
          g.drawImage(figura(p.tipo, s, !feita), lista.x, y, s * n, s);
          if (feita) { g.strokeStyle = COR.ouro; g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'; const x = lista.x + s * n + 8, m = y + s / 2; g.beginPath(); g.moveTo(x, m); g.lineTo(x + 5, m + 6); g.lineTo(x + 14, m - 6); g.stroke(); }
        });
      }

      /* ----- faixa de cima: de quem é a vez ----- */
      function falar(titulo, sub, classe, time) {
        const c = 'bn-faixa ' + classe; if (fTitulo.textContent === titulo && fSub.textContent === sub && faixa.dataset.c === c) return;
        fTitulo.textContent = titulo; fSub.textContent = sub; faixa.className = c; faixa.dataset.c = c; fGorro.innerHTML = GORRO[time];
      }
      function atualizarFaixa() {
        if (!E) return falar('Preparem as bolas!', 'Você é do time ' + TIMES[meu].nome, '', meu);
        const minha = E.vez === meu, classe = minha ? 'minha' : 't' + rival, outros = TIMES[rival];
        if (E.fase === 'fim') { const v = E.vencedor; return falar(v < 0 ? 'Empate!' : v === meu ? 'Seu time venceu!' : outros.artigo + (rival ? ' venceram' : ' venceu'), `Acertos: vocês ${acertos(E.tiros[rival])}, eles ${acertos(E.tiros[meu])}`, v === meu ? 'minha' : v < 0 ? '' : 't' + rival, v < 0 ? meu : v); }
        if (E.fase === 'tiro') {
          const u = E.ultimo, p = pecas[u.alvo].find(q => q.casas.includes(u.casa));
          if (bola) return falar('Lá vai a bola!', minha ? 'Será que tem brinquedo?' : 'Segura o quintal!', classe, E.vez);
          if (!u.acertou) return falar('Só neve…', minha ? 'Agora é a vez ' + outros.de : 'Ufa! Agora é a sua vez', classe, E.vez);
          if (minha) return falar(u.tipo >= 0 ? `Achou ${PECAS[u.tipo].o}!` : 'Acertou!', ctx.solo ? 'Jogue de novo' : 'Seu time joga de novo', classe, E.vez);
          return falar(u.tipo >= 0 ? `Acharam ${PECAS[u.tipo].o}!` : `Acertaram ${PECAS[p.tipo].o}!`, 'Eles jogam de novo', classe, E.vez);
        }
        if (!minha) return falar('Vez ' + outros.de, 'Eles miram no seu quintal', classe, E.vez);
        const gente = ctx.jogadores().filter(j => j.time === meu && E.presentes.includes(j.uid)), votos = votosAgora(), n = gente.filter(j => votos[j.uid] !== undefined).length;
        if (votos[eu.uid] === undefined) return falar('Sua vez! Toque numa casa', gente.length > 1 ? `${n} de ${gente.length} já votaram` : 'Ache os brinquedos na neve', classe, E.vez);
        falar('Voto dado!', gente.length > 1 ? `${n} de ${gente.length} votaram. Pode mudar` : 'Lá vai…', classe, E.vez);
      }

      /* ----- estado que chega do dono ----- */
      const votosAgora = () => { const v = { ...E.votos }; if (meuVoto && meuVoto.turno === E.turno && E.fase === 'voto') v[eu.uid] = meuVoto.casa; return v; };
      function aplicarPontos() {
        const alvo = E.tiros[rival], feitas = pecas[rival].filter(p => completa(p, alvo)).length;
        ctx.definirPontos(acertos(alvo) * PONTOS.casa + feitas * PONTOS.peca + (E.bonus[eu.uid] || 0) + (E.fase === 'fim' && E.vencedor === meu ? PONTOS.vitoria : 0));
      }
      function mostrarTudo() { bola = null; visto = [...E.tiros]; suja = true; aplicarPontos(); }
      function receber(novo) {
        const primeiroEstado = !E; E = novo; recebidoEm = Date.now(); prazo = recebidoEm + novo.falta;
        const n = E.ultimo ? E.ultimo.n : 0;
        if (primeiroEstado) { tiroVisto = n; mostrarTudo(); } // entrou atrasado: sem reprisar o último tiro
        else if (n > tiroVisto) { if (bola) mostrarTudo(); tiroVisto = n; if (E.fase === 'tiro') lancar(E.ultimo); else mostrarTudo(); }
        else if (E.fase !== 'tiro' && bola) cair();
        if (E.fase === 'voto' && E.turno !== turnoVisto) {
          turnoVisto = E.turno; ultimoBipe = 0;
          if (E.vez === meu) { letreiro = { t: 'Sua vez!', vida: 0 }; ctx.som('sino'); ctx.vibrar(60); }
        }
        if (E.fase === 'fim' && !acabou) festa();
        atualizarFaixa();
      }
      function lancar(u) {
        bola = { u, vida: 0, q: u.alvo === rival ? grande : pequeno }; ctx.som('arremesso');
      }
      const centro = (q, casa) => [q.x + (casa % N + .5) * q.casa, q.y + ((casa / N | 0) + .5) * q.casa];
      function cair() {
        const u = bola.u, q = u.alvo === rival ? grande : pequeno, [x, y] = centro(q, u.casa), nosso = u.alvo === rival; mostrarTudo();
        espalhar(x, y, u.acertou ? 26 : 16, u.acertou ? [COR.neve, COR.ouro, COR.rubro] : [COR.neve, COR.gelo], q.casa * 4);
        ctx.som('neve');
        if (u.acertou) { ctx.som(nosso ? 'ponto' : 'erro'); ctx.vibrar(nosso ? [40, 40, 90] : 140); if (!nosso && !calmo) tremor = 1; }
        if (nosso && u.acertou) numeros.push({ t: '+' + (PONTOS.casa + (u.tipo >= 0 ? PONTOS.peca : 0) + (E.votos[eu.uid] === u.casa ? PONTOS.voto : 0)), x, y, vida: 0 });
        if (u.tipo >= 0) {
          pecas[u.alvo].find(p => p.tipo === u.tipo).casas.forEach(c => espalhar(...centro(q, c), 9, [COR.ouro, COR.neve, COR.rubro, COR.verdeClaro], q.casa * 5));
          if (nosso) ctx.som('sino');
        }
        atualizarFaixa();
      }
      function festa() {
        acabou = true; const venci = E.vencedor === meu; aplicarPontos();
        letreiro = { t: E.vencedor < 0 ? 'Empate!' : venci ? 'Vitória!' : 'Foi quase!', vida: 0, fica: true };
        ctx.som(venci ? 'vitoria' : 'sino'); ctx.vibrar(venci ? [80, 50, 80, 50, 160] : 80);
        if (venci) [0, 350, 700, 1100].forEach(ms => ctx.depois(ms, () => espalhar(T.l * (.2 + Math.random() * .6), grande.y + Math.random() * grande.casa * 5, 24, [COR.ouro, COR.neve, COR.rubro, COR.verdeClaro], 260)));
        ctx.depois(2600, () => ctx.terminar());
      }
      function espalhar(x, y, n, cores, forca) {
        if (calmo) n = Math.min(n, 5);
        for (let i = 0; i < n && pedacos.length < 160; i++) { const a = Math.random() * 6.3, v = forca * (.3 + Math.random() * .7); pedacos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - forca * .5, r: 2 + Math.random() * 4, cor: cores[i % cores.length], vida: .5 + Math.random() * .5 }); }
      }

      /* ----- rede ----- */
      let mestre = null, envioMarcado = false;
      if (ctx.dono) {
        const publicar = () => { // aqui na hora; para os outros, no máximo 4 vezes por segundo
          if (!mestre) return; receber(mestre.pacote());
          if (envioMarcado) return; envioMarcado = true; ctx.depois(250, () => { envioMarcado = false; ctx.enviar('estado', mestre.pacote()); });
        };
        mestre = criarMestre(ctx, pecas, publicar, primeiro);
        ctx.ouvir('voto', (d, j) => { if (!j) return; mestre.sinal(j.uid); mestre.votar(ctx.jogadores().find(x => x.uid === j.uid), d); });
        ctx.ouvir('vivo', (d, j) => j && mestre.sinal(j.uid));
        ctx.ouvir('pede', (d, j) => { if (j) mestre.sinal(j.uid); mestre.comecou() && publicar(); });
        ctx.cada(100, () => mestre.andar());
        ctx.cada(2000, () => mestre.comecou() && publicar()); // batimento: conserta qualquer atraso
      } else {
        ctx.ouvir('estado', (d, j) => { if (j) donoUid = j.uid; receber(d); });
        ctx.cada(2500, () => donoUid && ctx.enviar('vivo', 1, donoUid));
        ctx.cada(1500, () => { if (ctx.rolando() && Date.now() - recebidoEm > 5000) ctx.enviar('pede', 1, donoUid || undefined); });
      }
      const mandarVoto = () => mestre ? mestre.votar(ctx.eu, meuVoto) : ctx.enviar('voto', meuVoto, donoUid || undefined);
      ctx.cada(1000, () => { if (E && E.fase === 'voto' && meuVoto && meuVoto.turno === E.turno && E.votos[eu.uid] !== meuVoto.casa) mandarVoto(); });
      this.iniciar = () => mestre ? mestre.comecar() : ctx.enviar('pede', 1);

      /* ----- toque ----- */
      ctx.evento(T.c, 'pointerdown', e => {
        if (!ctx.rolando() || !E || E.fase === 'fim') return;
        const r = T.c.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - grande.x) / grande.casa), y = Math.floor((e.clientY - r.top - grande.y) / grande.casa);
        if (x < 0 || y < 0 || x >= N || y >= N) return;
        const casa = y * N + x;
        if (E.fase !== 'voto' || E.vez !== meu) { faixa.classList.remove('pula'); void faixa.offsetWidth; faixa.classList.add('pula'); return; }
        if (visto[rival][casa] !== FECHADA) { ctx.som('erro'); return; }
        if (meuVoto && meuVoto.turno === E.turno && meuVoto.casa === casa) return;
        meuVoto = { turno: E.turno, casa }; letreiro = null; ctx.som('toque'); ctx.vibrar(20); espalhar(...centro(grande, casa), 5, [COR.neve], 90);
        mandarVoto(); atualizarFaixa();
      });

      /* ----- quadro a quadro ----- */
      function desenharVotos(g, t) {
        const q = E.vez === meu ? grande : pequeno, votos = votosAgora(), conta = {}; Object.values(votos).forEach(c => { conta[c] = (conta[c] || 0) + 1; });
        const maior = Math.max(0, ...Object.values(conta)), meuAlvo = E.vez === meu ? votos[eu.uid] : undefined, s = q.casa;
        for (const c in conta) {
          const [x, y] = centro(q, c), lider = conta[c] === maior, r = s * (lider ? .4 + Math.sin(t * 7) * .03 : .34);
          if (+c === meuAlvo) { g.strokeStyle = COR.vermelho; g.lineWidth = 4; g.strokeRect(x - s / 2 + 2, y - s / 2 + 2, s - 4, s - 4); }
          g.fillStyle = COR.tinta; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = lider ? COR.ouro : COR.neve; g.beginPath(); g.arc(x, y, r - (s > 30 ? 3 : 2), 0, 7); g.fill();
          if (s > 30) texto(g, conta[c], x, y + 1, s * .44, COR.tinta, 'center'); // no quintal pequeno o número não caberia
        }
      }
      ctx.quadro((dt, t) => {
        const g = T.g, { l, a } = T; if (!l || !a) return; if (suja) pintarCamada();
        g.clearRect(0, 0, l, a);
        if (tremor > 0) { tremor -= dt * 2.5; T.c.style.transform = camada.style.transform = tremor > 0 ? `translateX(${Math.sin(t * 60) * 5 * tremor}px)` : ''; }
        g.fillStyle = COR.neve; g.globalAlpha = .55; g.beginPath();
        for (const f of flocos) { f.y += f.v * dt / a; if (f.y > 1) { f.y = 0; f.x = Math.random(); } const x = f.x * l, y = f.y * a; g.moveTo(x + f.r, y); g.arc(x, y, f.r, 0, 7); } g.fill(); g.globalAlpha = 1;

        const minha = E && E.vez === meu, jogando = E && E.fase !== 'fim';
        if (jogando) {
          const ativo = minha ? grande : pequeno, parado = minha ? pequeno : grande, m = ativo.moldura, L = ativo.casa * N, P = parado.casa * N;
          if (!minha) { g.fillStyle = 'rgba(51,17,15,.5)'; g.fillRect(parado.x, parado.y, P, P); }
          g.strokeStyle = COR.ouro; g.lineWidth = 4 + Math.sin(t * 5) * 1.5; g.strokeRect(ativo.x - m + 2, ativo.y - m + 2, L + 2 * m - 4, L + 2 * m - 4);
          if (E.fase === 'voto') desenharVotos(g, t);
          if (!minha) { texto(g, 'Vez ' + TIMES[rival].de, l / 2, grande.y + P / 2 - 16, 34, COR.neve, 'center', COR.tinta); texto(g, 'Espere a sua vez', l / 2, grande.y + P / 2 + 18, 20, COR.ouro, 'center', COR.tinta); }
          const falta = Math.max(0, prazo - Date.now()); fTempo.style.transform = `scaleX(${E.fase === 'voto' ? Math.min(1, falta / TEMPO_VOTO) : 0})`;
          const seg = Math.ceil(falta / 1000);
          if (E.fase === 'voto' && minha && !ctx.solo && seg <= 3 && seg > 0 && seg !== ultimoBipe && !(meuVoto && meuVoto.turno === E.turno)) { ultimoBipe = seg; ctx.som('bipe'); }
        } else fTempo.style.transform = 'scaleX(0)';

        if (bola) {
          bola.vida += dt * 1000; const k = Math.min(1, bola.vida / VOO), q = bola.u.alvo === rival ? grande : pequeno, [x1, y1] = centro(q, bola.u.casa);
          const deBaixo = q === grande, x0 = deBaixo ? pequeno.x + pequeno.casa * 4 : l * .7, y0 = deBaixo ? a + 20 : grande.y;
          const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 90, r = q.casa * (.4 + Math.sin(k * Math.PI) * .45);
          g.fillStyle = 'rgba(51,17,15,.3)'; g.beginPath(); g.ellipse(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, r * .8, r * .4, 0, 0, 7); g.fill();
          g.fillStyle = COR.sombra; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = COR.neve; g.beginPath(); g.arc(x - r * .1, y - r * .12, r * .86, 0, 7); g.fill();
          if (k >= 1) cair();
        }
        for (let i = pedacos.length; i--;) { const p = pedacos[i]; p.vida -= dt; if (p.vida <= 0) { pedacos[i] = pedacos[pedacos.length - 1]; pedacos.pop(); continue; } p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.fillStyle = p.cor; g.beginPath(); g.arc(p.x, p.y, p.r * Math.min(1, p.vida * 3), 0, 7); g.fill(); }
        for (let i = numeros.length; i--;) { const n = numeros[i]; n.vida += dt; if (n.vida > 1.1) { numeros.splice(i, 1); continue; } texto(g, n.t, Math.max(40, Math.min(l - 40, n.x)), n.y - 20 - n.vida * 45, 34, COR.ouro, 'center', COR.tinta); }
        if (letreiro) {
          letreiro.vida += dt; const v = letreiro.vida, k = calmo ? 1 : v < .18 ? .5 + v / .18 * .6 : Math.max(1, 1.1 - (v - .18));
          if (letreiro.fica) { g.fillStyle = 'rgba(51,17,15,.45)'; g.fillRect(-10, 0, l + 20, a); }
          if (!letreiro.fica && v > .85) letreiro = null; else texto(g, letreiro.t, l / 2, grande.y + grande.casa * 4, 62 * k, COR.ouro, 'center', COR.tinta);
        }
      });
      atualizarFaixa();
    },

    largar() { this.iniciar(); }
  });
}
