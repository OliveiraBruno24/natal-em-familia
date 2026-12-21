/* Oficina do trenó: sequência de consertos rápidos. Contrato em CONTRATO.md.
   Tudo é desenhado num mundo de 390 de largura (a altura A varia, mínimo 600) e escalado para a tela. */
'use strict';
{
  const COR = {
    vermelho: '#b3192a', vivo: '#d63345', escuro: '#7d0f1d', neve: '#fff8ef', tinta: '#33110f',
    verde: '#12694a', folha: '#1f8f64', mata: '#0b3f2d', ouro: '#ffc94d', mel: '#c98514',
    gelo: '#cfe6ee', noite: '#17304a', aco: '#9fb0b5', chumbo: '#4a575c',
    madeira: '#a35f35', madeiraClara: '#c98a55', madeiraEscura: '#6b3a20', ferrugem: '#8a4a22'
  };
  const LARG = 390, ALT_MIN = 600, TOPO = 150, VOLTA = Math.PI * 2;
  const TEMPO = [10, 8, 6.5, 5.5];                 // segundos por conserto em cada volta
  const DUR = { treno: 1.35, resultado: 1, partida: 3 };
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const mistura = (a, b, k) => a + (b - a) * k;
  const suave = k => k * k * (3 - 2 * k);
  const salto = k => k >= 1 ? 1 : 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

  function sorteador(semente) {
    let s = Math.floor(semente * 2147483646) + 1;
    return () => (s = s * 48271 % 2147483647) / 2147483647;
  }
  function embaralhar(lista, rnd) {
    const r = [...lista];
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
    return r;
  }

  /* ---------- pincéis ---------- */
  function caixa(g, x, y, l, a, r) {
    r = Math.min(r, l / 2, a / 2);
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + l, y, x + l, y + a, r); g.arcTo(x + l, y + a, x, y + a, r);
    g.arcTo(x, y + a, x, y, r); g.arcTo(x, y, x + l, y, r); g.closePath();
  }
  function bola(g, x, y, r, cor) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, VOLTA); if (cor) { g.fillStyle = cor; g.fill() } }
  function linha(g, pontos, cor, larg) {
    g.beginPath(); pontos.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = g.lineJoin = 'round'; g.stroke();
  }
  // a luz vem sempre de cima, à esquerda
  function luz(g, x, y, t, claro, meio, fundo) {
    const d = g.createLinearGradient(x - t, y - t, x + t, y + t);
    d.addColorStop(0, claro); d.addColorStop(.45, meio); d.addColorStop(1, fundo); return d;
  }
  function escrever(g, t, x, y, tam, op = {}) {
    g.save(); g.textAlign = op.lado || 'center'; g.textBaseline = 'middle';
    const fonte = n => (op.leve ? '800 ' + n + 'px Nunito,system-ui,sans-serif' : n + 'px "Lilita One",Nunito,sans-serif');
    g.font = fonte(tam); const larg = g.measureText(t).width, max = op.max || 360;
    if (larg > max) { tam = Math.max(16, tam * max / larg); g.font = fonte(tam) }
    if (op.borda) { g.strokeStyle = op.borda; g.lineWidth = op.grossura || tam * .2; g.lineJoin = 'round'; g.strokeText(t, x, y) }
    g.fillStyle = op.cor || COR.neve; g.fillText(t, x, y); g.restore();
  }
  function estrela(g, x, y, r, cor, giro = 0, pontas = 5, dentro = .46) {
    g.beginPath();
    for (let i = 0; i < pontas * 2; i++) {
      const a = giro - Math.PI / 2 + i * Math.PI / pontas, q = i % 2 ? r * dentro : r;
      g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    g.closePath(); if (cor) { g.fillStyle = cor; g.fill() }
  }
  function parafuso(g, x, y, r, giro = .6) {
    bola(g, x + r * .15, y + r * .25, r, 'rgba(40,12,8,.35)'); bola(g, x, y, r, luz(g, x, y, r, '#fff', COR.aco, COR.chumbo));
    linha(g, [[x - Math.cos(giro) * r * .55, y - Math.sin(giro) * r * .55], [x + Math.cos(giro) * r * .55, y + Math.sin(giro) * r * .55]], COR.chumbo, r * .28);
  }
  function certo(g, x, y, t, cor) { linha(g, [[x - t * .5, y], [x - t * .12, y + t * .38], [x + t * .55, y - t * .42]], cor, t * .28) }
  function fita(g, x, y, t) { // remendo de quem não conseguiu consertar
    for (const a of [-.65, .65]) {
      g.save(); g.translate(x, y); g.rotate(a); caixa(g, -t, -t * .27, t * 2, t * .54, 4);
      g.fillStyle = a < 0 ? '#d9c6a0' : '#f3e3bf'; g.fill(); g.strokeStyle = '#a58a5c'; g.lineWidth = 1.5; g.stroke();
      linha(g, [[-t * .75, 0], [-t * .4, 0]], '#c2a873', 2); linha(g, [[t * .4, 0], [t * .75, 0]], '#c2a873', 2); g.restore();
    }
  }
  function simbolo(g, tipo, x, y, r, cor) {
    if (tipo === 'estrela') estrela(g, x, y, r, cor);
    else if (tipo === 'pinheiro') {
      g.fillStyle = cor; g.beginPath();
      [[0, -1], [.62, -.2], [.32, -.2], [.85, .55], [.18, .55], [.18, 1], [-.18, 1], [-.18, .55], [-.85, .55], [-.32, -.2], [-.62, -.2]].forEach(p => g.lineTo(x + p[0] * r, y + p[1] * r)); g.closePath(); g.fill();
    } else if (tipo === 'bola') {
      g.lineWidth = r * .32; g.strokeStyle = cor; g.beginPath(); g.arc(x, y + r * .12, r * .72, 0, VOLTA); g.stroke();
      g.fillStyle = cor; g.fillRect(x - r * .25, y - r * 1.02, r * .5, r * .35);
    } else for (let i = 0; i < 3; i++) {
      const a = i * Math.PI / 3 + Math.PI / 6, c = Math.cos(a), s = Math.sin(a);
      linha(g, [[x - c * r, y - s * r], [x + c * r, y + s * r]], cor, r * .2);
      for (const l of [-1, 1]) for (const v of [-.6, .6]) linha(g, [[x + c * r * .5 * l, y + s * r * .5 * l], [x + Math.cos(a + v) * r * .85 * l, y + Math.sin(a + v) * r * .85 * l]], cor, r * .15);
    }
  }
  function engrenagem(g, x, y, raio, dentes, giro, tom, fantasma) {
    const fora = raio + 6, base = raio - 6, passo = VOLTA / dentes;
    g.save(); g.translate(x, y);
    const forma = () => {
      g.beginPath();
      for (let i = 0; i < dentes; i++) {
        const a = giro + i * passo;
        for (const [d, r] of [[-.30, base], [-.15, fora], [.15, fora], [.30, base]]) g.lineTo(Math.cos(a + d * passo) * r, Math.sin(a + d * passo) * r);
      }
      g.closePath();
    };
    if (fantasma) { forma(); g.fillStyle = 'rgba(20,8,6,.42)'; g.fill(); g.setLineDash([7, 6]); g.strokeStyle = COR.neve; g.lineWidth = 2.5; g.stroke(); g.restore(); return }
    g.translate(3, 6); forma(); g.fillStyle = 'rgba(30,10,6,.4)'; g.fill(); g.translate(-3, -6);
    forma(); g.fillStyle = luz(g, 0, 0, raio, tom[0], tom[1], tom[2]); g.fill(); g.strokeStyle = tom[3]; g.lineWidth = 2; g.stroke();
    bola(g, 0, 0, raio * .72, tom[2]); bola(g, 1.5, 2, raio * .68, tom[1]);
    const furos = raio > 50 ? 6 : raio > 36 ? 4 : 3;
    for (let i = 0; i < furos; i++) { const a = giro + i * VOLTA / furos; bola(g, Math.cos(a) * raio * .44, Math.sin(a) * raio * .44, raio * (raio > 50 ? .14 : .17), tom[3]) }
    bola(g, 0, 0, raio * .2, COR.chumbo); bola(g, -1, -1, raio * .12, '#e8eef0'); g.restore();
  }
  const TOM = { ouro: ['#fff0bd', '#f0b63c', '#b97612', '#6f430b'], prata: ['#fff', '#b4c3c7', '#728388', '#3a474b'], cobre: ['#ffd9bd', '#cf7c4b', '#8f4524', '#532210'] };
  function dedo(g, x, y, apertado) { // mãozinha que mostra o gesto
    g.save(); g.translate(x, y); g.rotate(-.35);
    if (apertado) { bola(g, 0, 0, 24); g.strokeStyle = 'rgba(255,248,239,.85)'; g.lineWidth = 4; g.stroke() }
    g.fillStyle = COR.neve; g.strokeStyle = COR.tinta; g.lineWidth = 3; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-8, 2); g.quadraticCurveTo(0, -12, 8, 2); g.lineTo(8, 30); g.quadraticCurveTo(38, 30, 36, 50); g.lineTo(30, 74); g.lineTo(-6, 74); g.lineTo(-24, 48); g.quadraticCurveTo(-24, 38, -8, 46); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = COR.vivo; caixa(g, -10, 72, 44, 15, 5); g.fill(); g.stroke(); g.restore();
  }
  function icone(g, id, x, y, t, cor) {
    g.save(); g.translate(x, y); g.scale(t / 20, t / 20);
    if (id === 'aperte') { linha(g, [[-9, 9], [5, -5]], cor, 6); g.beginPath(); g.arc(8, -8, 7, -.1, Math.PI * 1.5 + .1); g.strokeStyle = cor; g.lineWidth = 5; g.stroke() }
    if (id === 'encha') { bola(g, 0, 0, 11); g.strokeStyle = cor; g.lineWidth = 7; g.stroke(); bola(g, 0, 0, 3, cor) }
    if (id === 'ligue') { g.beginPath(); g.moveTo(3, -14); g.lineTo(-9, 3); g.lineTo(-1, 3); g.lineTo(-4, 14); g.lineTo(9, -4); g.lineTo(1, -4); g.closePath(); g.fillStyle = cor; g.fill() }
    if (id === 'martele') { linha(g, [[-10, 11], [3, -3]], cor, 5); g.rotate(.785); caixa(g, -11, -13, 22, 11, 3); g.fillStyle = cor; g.fill() }
    if (id === 'engraxe') { g.beginPath(); g.moveTo(0, -14); g.bezierCurveTo(5, -5, 11, 0, 10, 6); g.arc(0, 5, 10, 0, Math.PI); g.bezierCurveTo(-11, 0, -5, -5, 0, -14); g.fillStyle = cor; g.fill() }
    if (id === 'encaixe') {
      g.beginPath(); for (let i = 0; i < 32; i++) { const a = i * VOLTA / 32, r = i % 4 < 2 ? 13 : 9; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.closePath();
      g.moveTo(4, 0); g.arc(0, 0, 4, 0, VOLTA); g.fillStyle = cor; g.fill('evenodd');
    }
    g.restore();
  }

  /* ---------- consertos ----------
     Cada um: criar(o) devolve {atualizar(dt), desenhar(g,t), baixar(p), mover(p), soltar(p), feito, falhou, dicas(g,t)}
     o = {volta, rnd, cy(), ctx, soltar partículas, tremer} */
  const CONSERTOS = {
    aperte: {
      verbo: 'Aperte!', dica: 'Gire a chave até a bandeira', bom: 'Bem apertado!', ruim: 'Ficou bambo!', fundo: 'verde',
      criar(o) {
        const alvo = VOLTA * (o.volta ? 2 : 1.5), inicio = o.rnd() * VOLTA; let total = 0, ultimo = null, clique = 0;
        const angulo = p => Math.atan2(p.y - o.cy(), p.x - LARG / 2);
        return {
          atualizar() {},
          baixar(p) { if (Math.hypot(p.x - LARG / 2, p.y - o.cy()) < 205) ultimo = angulo(p) },
          mover(p) {
            if (ultimo === null || this.feito || Math.hypot(p.x - LARG / 2, p.y - o.cy()) < 18) return;
            const a = angulo(p); let d = a - ultimo; if (d > Math.PI) d -= VOLTA; if (d < -Math.PI) d += VOLTA;
            ultimo = a; this.tocou = true; total = preso(total + d, 0, alvo);
            const c = Math.floor(total / .55); if (c > clique) { o.ctx.som('madeira'); o.ctx.vibrar(10) } clique = c;
            if (total >= alvo) { this.feito = true; o.faiscas(LARG / 2, o.cy(), 16) }
          },
          soltar() { ultimo = null },
          desenhar(g) {
            const x = LARG / 2, y = o.cy(), k = total / alvo, giro = inicio + total;
            // chapa de aço com parafusos nos cantos
            caixa(g, 24, y - 186, 342, 380, 30); g.fillStyle = '#062a1e'; g.fill();
            caixa(g, 24, y - 194, 342, 380, 30); g.fillStyle = luz(g, x, y, 190, '#dfe8ea', '#a9b9bd', '#75868b'); g.fill();
            for (const [a, b] of [[50, -168], [340, -168], [50, 160], [340, 160]]) parafuso(g, a, y + b, 11, a + b);
            // trilho com a bandeira de chegada
            bola(g, x, y, 156); g.strokeStyle = COR.chumbo; g.lineWidth = 22; g.stroke();
            g.beginPath(); g.arc(x, y, 156, -Math.PI / 2, -Math.PI / 2 + Math.max(.02, k) * VOLTA); g.strokeStyle = COR.ouro; g.lineWidth = 14; g.lineCap = 'round'; g.stroke();
            linha(g, [[x, y - 142], [x, y - 192]], COR.tinta, 6); g.beginPath(); g.moveTo(x + 2, y - 192); g.lineTo(x + 36, y - 180); g.lineTo(x + 2, y - 168); g.closePath(); g.fillStyle = COR.vivo; g.fill(); g.strokeStyle = COR.tinta; g.lineWidth = 2.5; g.stroke();
            // setas do sentido
            if (k < .98) for (let i = 0; i < 3; i++) {
              const a = i * VOLTA / 3 + .5; g.beginPath(); g.arc(x, y, 118, a, a + .8); g.strokeStyle = 'rgba(51,17,15,.38)'; g.lineWidth = 9; g.lineCap = 'butt'; g.stroke();
              g.save(); g.translate(x + Math.cos(a + .8) * 118, y + Math.sin(a + .8) * 118); g.rotate(a + .8); g.beginPath(); g.moveTo(-15, 0); g.lineTo(15, 0); g.lineTo(0, 20); g.closePath(); g.fillStyle = 'rgba(51,17,15,.38)'; g.fill(); g.restore();
            }
            // porca: desce (encolhe) conforme aperta
            const fora = 1 - k, r = 36 + fora * 8; bola(g, x + 4 + fora * 10, y + 6 + fora * 14, r + 8, 'rgba(25,12,10,.4)');
            bola(g, x, y, r + 14, luz(g, x, y, r + 14, '#fff', '#8fa1a6', '#4a575c')); bola(g, x, y, r + 7, '#6c7c81');
            g.save(); g.translate(x, y); g.rotate(giro);
            g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i * VOLTA / 6) * r, Math.sin(i * VOLTA / 6) * r); g.closePath();
            g.fillStyle = COR.ouro; g.fill(); g.strokeStyle = '#7a4c0c'; g.lineWidth = 4; g.stroke();
            // chave: boca, haste e cabo vermelho
            g.save(); g.translate(3, 8); linha(g, [[50, 0], [152, 0]], 'rgba(25,12,10,.35)', 28); g.restore();
            caixa(g, 40, -12, 80, 24, 6); g.fillStyle = '#b9c7ca'; g.fill(); g.strokeStyle = COR.chumbo; g.lineWidth = 3; g.stroke(); caixa(g, 58, -6, 44, 5, 2); g.fillStyle = '#eef4f5'; g.fill();
            g.beginPath(); g.moveTo(-22, -r - 12); g.quadraticCurveTo(30, -r - 22, 66, -12); g.lineTo(66, 12); g.quadraticCurveTo(30, r + 22, -22, r + 12); g.lineTo(-16, r * .84); g.lineTo(r * .55, r * .84); g.lineTo(r, 0); g.lineTo(r * .55, -r * .84); g.lineTo(-16, -r * .84); g.closePath();
            g.fillStyle = '#d5dfe1'; g.fill(); g.strokeStyle = COR.chumbo; g.lineWidth = 3; g.stroke();
            caixa(g, 96, -18, 82, 36, 18); g.fillStyle = COR.vermelho; g.fill(); g.strokeStyle = COR.escuro; g.stroke();
            caixa(g, 108, -11, 56, 8, 4); g.fillStyle = '#f0707c'; g.fill(); g.restore();
            bola(g, x, y, 14, '#e0a02e'); bola(g, x - 4, y - 4, 6, '#fff0bd');
          },
          dicas(g, t) { const a = inicio + (t * 1.6) % 1.8; dedo(g, LARG / 2 + Math.cos(a) * 125, o.cy() + Math.sin(a) * 125, true) },
          teste: () => ({ x: LARG / 2, y: o.cy(), inicio })
        };
      }
    },

    encha: {
      verbo: 'Encha!', dica: 'Toque na bomba e pare no verde', bom: 'Pressão perfeita!', ruim: 'Murchou!', fundo: 'vermelho',
      criar(o) {
        const larg = o.volta > 1 ? .15 : .18, ini = .5 + o.rnd() * .17, fim = ini + larg; let p = .12, mostra = .12, haste = 0, firme = 0;
        const centro = () => ({ x: LARG / 2, y: o.cy() - 98 });
        return {
          atualizar(dt) {
            mostra = mistura(mostra, p, Math.min(1, dt * 14)); haste = Math.max(0, haste - dt * 6);
            if (this.feito || this.falhou) return;
            p = Math.max(.08, p - dt * (p > fim ? .1 : .012));
            if (p >= ini && p <= fim) { firme += dt; if (firme > .75) { this.feito = true; o.faiscas(110, o.cy() + 120, 16) } } else firme = 0;
          },
          baixar() {
            if (this.feito || this.falhou) return; this.tocou = true; haste = 1; firme = 0; p += .085; o.ctx.som('arremesso'); o.ctx.vibrar(15);
            if (p > 1) { this.falhou = true; this.estouro = true; this.motivo = 'Bum! Encheu demais'; o.ctx.som('neve'); o.fumaca(110, o.cy() + 120, 14); o.tremer(1) }
          },
          mover() {}, soltar() {},
          desenhar(g, t) {
            const c = centro(), R = 96, A = v => Math.PI + preso(v, 0, 1.03) * Math.PI;
            // manômetro
            caixa(g, c.x - 138, c.y - 108, 276, 162, 34); g.fillStyle = '#4e0812'; g.fill();
            caixa(g, c.x - 138, c.y - 114, 276, 162, 34); g.fillStyle = luz(g, c.x, c.y - 30, 130, '#ffe7a8', '#e9ab35', '#a9690f'); g.fill();
            caixa(g, c.x - 126, c.y - 103, 252, 140, 26); g.fillStyle = COR.neve; g.fill();
            const arco = (a, b, cor, l) => { g.beginPath(); g.arc(c.x, c.y + 8, R - 14, A(a), A(b)); g.strokeStyle = cor; g.lineWidth = l; g.lineCap = 'butt'; g.stroke() };
            arco(0, ini, '#e2d3c2', 26); arco(fim, 1, COR.vivo, 26); arco(ini, fim, COR.folha, 38);
            for (let v = fim + .025; v < .99; v += .05) { const a = A(v); linha(g, [[c.x + Math.cos(a) * 71, c.y + 8 + Math.sin(a) * 71], [c.x + Math.cos(a + .06) * 93, c.y + 8 + Math.sin(a + .06) * 93]], COR.escuro, 4) }
            const m = A((ini + fim) / 2); certo(g, c.x + Math.cos(m) * 82, c.y + 8 + Math.sin(m) * 82, 19, '#fff');
            const n = A(mostra) + (this.feito || calmo ? 0 : Math.sin(t * 40) * .008);
            linha(g, [[c.x, c.y + 8], [c.x + Math.cos(n) * 74, c.y + 8 + Math.sin(n) * 74]], COR.tinta, 8); bola(g, c.x, c.y + 8, 14, COR.vermelho); bola(g, c.x - 3, c.y + 4, 5, '#ff9aa2');
            if (firme > 0 && !this.feito) { caixa(g, c.x - 60, c.y + 24, 120 * Math.min(1, firme / .75), 8, 4); g.fillStyle = COR.folha; g.fill() }
            // mangueira, pneu e bomba
            const y = o.cy() + 122, r = 46 + mostra * 34, chato = preso(1 - mostra * 1.7, 0, .55);
            g.beginPath(); g.moveTo(150, y + 34); g.bezierCurveTo(190, y + 110, 210, y - 20, 262, y + 62); g.strokeStyle = COR.tinta; g.lineWidth = 13; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#7b5550'; g.lineWidth = 4; g.stroke();
            g.fillStyle = 'rgba(30,5,8,.4)'; g.beginPath(); g.ellipse(112, y + 84, r + 12, 11, 0, 0, VOLTA); g.fill();
            if (this.estouro) {
              g.save(); g.translate(112, y + 58); estrela(g, 0, 0, 74, COR.tinta, .2, 9, .55); bola(g, 0, 0, 26, COR.aco); g.restore();
            } else {
              g.save(); g.translate(112, y + 82 - r * (1 - chato)); g.scale(1 + chato * .28, 1 - chato);
              bola(g, 0, 0, r, luz(g, 0, 0, r, '#6b5a5c', '#3a2a2c', '#1d1113'));
              for (let i = 0; i < 14; i++) { const a = i * VOLTA / 14; linha(g, [[Math.cos(a) * r * .88, Math.sin(a) * r * .88], [Math.cos(a) * r * .99, Math.sin(a) * r * .99]], '#150b0c', 5) }
              bola(g, 0, 0, r * .68, COR.neve);
              for (let i = 0; i < 6; i++) { const a = i * VOLTA / 6; g.beginPath(); g.arc(0, 0, r * .68, a, a + VOLTA / 12); g.arc(0, 0, r * .4, a + .5 + VOLTA / 12, a + .5, true); g.closePath(); g.fillStyle = COR.vivo; g.fill() }
              bola(g, 0, 0, r * .4, luz(g, 0, 0, r * .4, '#fff', COR.aco, COR.chumbo)); estrela(g, 0, 0, r * .24, COR.ouro); g.restore();
            }
            const bx = 286, desce = suave(haste) * 54, topo = y - 82 + desce;
            caixa(g, bx - 54, y + 68, 108, 18, 8); g.fillStyle = COR.chumbo; g.fill(); caixa(g, bx - 54, y + 66, 108, 10, 5); g.fillStyle = COR.aco; g.fill();
            linha(g, [[bx, topo], [bx, y]], '#dbe5e7', 13); linha(g, [[bx + 3, topo], [bx + 3, y]], '#7f9095', 4);
            const cil = g.createLinearGradient(bx - 27, 0, bx + 27, 0); cil.addColorStop(0, '#38b083'); cil.addColorStop(.35, COR.folha); cil.addColorStop(1, COR.mata);
            caixa(g, bx - 27, y - 16, 54, 88, 10); g.fillStyle = cil; g.fill(); caixa(g, bx - 31, y - 22, 62, 15, 7); g.fillStyle = COR.ouro; g.fill();
            simbolo(g, 'floco', bx, y + 30, 17, COR.neve);
            caixa(g, bx - 56, topo - 15, 112, 30, 15); g.fillStyle = COR.madeiraEscura; g.fill(); caixa(g, bx - 56, topo - 17, 112, 26, 13); g.fillStyle = COR.madeiraClara; g.fill(); caixa(g, bx - 44, topo - 13, 78, 6, 3); g.fillStyle = '#ecc08f'; g.fill();
          },
          dicas(g, t) { const k = Math.abs(Math.sin(t * 5)); dedo(g, 300, o.cy() + 48 + k * 26, k > .7) },
          teste: () => ({ x: 286, y: o.cy() + 60, p, ini, fim })
        };
      }
    },

    ligue: {
      verbo: 'Ligue os fios!', dica: 'Arraste até o símbolo igual', bom: 'Acendeu!', ruim: 'Curto-circuito!', fundo: 'madeira',
      criar(o) {
        const TIPOS = [{ s: 'estrela', c: COR.vivo, i: COR.neve }, { s: 'pinheiro', c: COR.folha, i: COR.neve }, { s: 'bola', c: COR.ouro, i: COR.tinta }, { s: 'floco', c: COR.gelo, i: COR.noite }];
        const n = o.volta ? 4 : 3, tipos = embaralhar(TIPOS, o.rnd).slice(0, n); let direita = embaralhar(tipos, o.rnd);
        if (direita.every((d, i) => d === tipos[i])) direita = [...direita.slice(1), direita[0]];
        const ligados = new Set(); let puxa = null, choque = null;
        const lugar = (lado, i) => ({ x: lado ? 306 : 84, y: o.cy() + 28 + (i - (n - 1) / 2) * (n > 3 ? 82 : 100) });
        const terminais = () => [0, 1].flatMap(lado => (lado ? direita : tipos).map((tipo, i) => ({ lado, tipo, ...lugar(lado, i) })));
        const perto = (p, filtro, raio) => terminais().filter(q => filtro(q) && dist(p, q) < raio).sort((a, b) => dist(p, a) - dist(p, b))[0];
        const fio = (g, a, b, cor) => {
          const m = (a.x + b.x) / 2, cai = 18; g.beginPath(); g.moveTo(a.x, a.y); g.bezierCurveTo(m, a.y + cai, m, b.y + cai, b.x, b.y); g.lineCap = 'round';
          g.strokeStyle = COR.tinta; g.lineWidth = 19; g.stroke(); g.strokeStyle = cor; g.lineWidth = 13; g.stroke(); g.save(); g.translate(-1, -3); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.stroke(); g.restore();
        };
        return {
          atualizar(dt) { if (choque && (choque.t -= dt) <= 0) choque = null },
          baixar(p) { if (this.feito) return; const q = perto(p, x => !ligados.has(x.tipo), 58); if (q) { puxa = { de: q, p }; this.tocou = true; o.ctx.som('toque') } },
          mover(p) { if (puxa) puxa.p = p },
          soltar(p) {
            if (!puxa) return; const { de } = puxa; puxa = null; const q = perto(p, x => x.lado !== de.lado, 60); if (!q || this.feito) return;
            if (q.tipo === de.tipo) { ligados.add(q.tipo); o.ctx.som('ponto'); o.ctx.vibrar(25); o.faiscas(q.x, q.y, 8); if (ligados.size === n) this.feito = true }
            else { choque = { x: q.x, y: q.y, t: .35 }; o.ctx.som('erro'); o.ctx.vibrar([30, 30, 30]); o.tremer(.4) }
          },
          desenhar(g, t) {
            const cy = o.cy();
            caixa(g, 22, cy - 194, 346, 402, 26); g.fillStyle = '#3c1c0e'; g.fill();
            caixa(g, 22, cy - 202, 346, 402, 26); g.fillStyle = luz(g, 195, cy, 200, '#2f8d68', '#14593f', '#0a3a29'); g.fill();
            caixa(g, 36, cy - 134, 318, 320, 18); g.fillStyle = '#082a1e'; g.fill();
            // luzinhas que acendem a cada par
            g.beginPath(); g.moveTo(40, cy - 178); g.quadraticCurveTo(195, cy - 146, 350, cy - 178); g.strokeStyle = COR.tinta; g.lineWidth = 4; g.stroke();
            for (let i = 0; i < 7; i++) {
              const x = 60 + i * 45, y = cy - 158 - Math.pow((i - 3) / 3, 2) * 12, aceso = i < ligados.size / n * 7 && ligados.size;
              if (aceso) bola(g, x, y, 17, 'rgba(255,220,120,.28)');
              g.fillStyle = COR.tinta; g.fillRect(x - 4, y - 13, 8, 7); bola(g, x, y, 9, aceso ? [COR.ouro, '#ff6b78', '#7be0b4'][i % 3] : '#587067'); bola(g, x - 3, y - 3, 3, aceso ? '#fff' : '#8ba197');
            }
            const ts = terminais();
            for (const q of ts) if (!q.lado) { const par = ts.find(z => z.lado && z.tipo === q.tipo); if (ligados.has(q.tipo)) fio(g, q, par, q.tipo.c) }
            for (const q of ts) {
              const ativo = puxa && puxa.de.tipo === q.tipo && puxa.de.lado === q.lado;
              // toco do fio saindo do painel
              linha(g, [[q.lado ? 352 : 38, q.y], [q.x, q.y]], COR.tinta, 19); linha(g, [[q.lado ? 352 : 38, q.y], [q.x, q.y]], q.tipo.c, 13);
              caixa(g, q.x - 33, q.y - 29, 66, 66, 16); g.fillStyle = '#041710'; g.fill();
              caixa(g, q.x - 33, q.y - 33, 66, 66, 16); g.fillStyle = q.tipo.c; g.fill(); g.strokeStyle = ativo ? COR.ouro : ligados.has(q.tipo) ? COR.neve : 'rgba(255,255,255,.35)'; g.lineWidth = ativo ? 6 : 4; g.stroke();
              simbolo(g, q.tipo.s, q.x, q.y, 21, q.tipo.i);
            }
            if (puxa) { fio(g, puxa.de, puxa.p, puxa.de.tipo.c); bola(g, puxa.p.x, puxa.p.y, 15, '#e08a4b'); bola(g, puxa.p.x - 4, puxa.p.y - 4, 5, '#ffd9bd') }
            if (choque) { estrela(g, choque.x, choque.y, 52, COR.ouro, t * 9, 8, .5); estrela(g, choque.x, choque.y, 32, COR.neve, -t * 9, 8, .5) }
          },
          dicas(g, t) { const a = lugar(0, 0), b = lugar(1, direita.indexOf(tipos[0])), k = suave(preso((t * .8 % 1.3), 0, 1)); dedo(g, mistura(a.x, b.x, k), mistura(a.y, b.y, k), true) },
          teste: () => tipos.map((tipo, i) => ({ de: lugar(0, i), para: lugar(1, direita.indexOf(tipo)) }))
        };
      }
    },

    martele: {
      verbo: 'Martele!', dica: 'Toque com a seta no centro', bom: 'Na cabeça!', ruim: 'Prego torto!', fundo: 'verde',
      criar(o) {
        const golpes = o.volta ? 3 : 2, zona = o.volta > 1 ? 58 : 72, ritmo = [3.1, 3.9, 4.6, 5.2][Math.min(3, o.volta)]; let fase = o.rnd() * VOLTA, dados = 0, fundo = 0, batida = 0, torto = 0, freio = 0;
        const pos = () => Math.sin(fase);
        return {
          atualizar(dt) {
            if (!this.feito) fase += dt * ritmo * (freio > 0 ? 0 : 1); freio -= dt; batida = Math.max(0, batida - dt * 4.5); torto = mistura(torto, 0, Math.min(1, dt * 5));
            fundo = mistura(fundo, dados / golpes, Math.min(1, dt * 26));
          },
          baixar() {
            if (this.feito || freio > 0) return; this.tocou = true; batida = 1; freio = .3; const y = o.cy() + 38 + 76 * dados / golpes;
            if (Math.abs(pos()) * 146 <= zona / 2 + 4) { dados++; o.ctx.som('madeira'); o.ctx.som('sino'); o.ctx.vibrar(40); o.faiscas(150, y, 10); o.tremer(.35); if (dados >= golpes) this.feito = true }
            else { torto = pos() > 0 ? .4 : -.4; o.ctx.som('erro'); o.ctx.vibrar(20) }
          },
          mover() {}, soltar() {},
          desenhar(g) {
            const cy = o.cy(), m = cy - 158, x = 150;
            // medidor
            caixa(g, 30, m - 30, 330, 72, 26); g.fillStyle = '#062a1e'; g.fill(); caixa(g, 30, m - 36, 330, 72, 26); g.fillStyle = luz(g, 195, m, 150, '#ffe7a8', '#e9ab35', '#a9690f'); g.fill();
            caixa(g, 42, m - 25, 306, 50, 16); g.fillStyle = COR.escuro; g.fill();
            for (let i = 0; i < 9; i++) linha(g, [[60 + i * 34, m + 8], [60 + i * 34, m + 17]], '#d98a92', 3);
            caixa(g, 195 - zona / 2, m - 25, zona, 50, 8); g.fillStyle = COR.folha; g.fill(); bola(g, 195, m, 18, COR.neve); bola(g, 195, m, 12, COR.vivo); bola(g, 195, m, 5, COR.neve);
            const s = 195 + pos() * 146; g.beginPath(); g.moveTo(s, m + 12); g.lineTo(s - 19, m + 48); g.lineTo(s + 19, m + 48); g.closePath(); g.fillStyle = COR.neve; g.fill(); g.strokeStyle = COR.tinta; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); linha(g, [[s, m - 24], [s, m + 16]], COR.neve, 5);
            // prego, atrás da tábua
            const topo = cy + 38 + 76 * fundo, tab = cy + 126;
            g.save(); g.translate(x, tab); g.rotate(torto); g.translate(-x, -tab);
            g.fillStyle = '#7f9095'; g.fillRect(x - 9, topo, 18, tab + 20 - topo); g.fillStyle = '#e8eef0'; g.fillRect(x - 6, topo, 5, tab + 20 - topo);
            caixa(g, x - 27, topo - 6, 54, 15, 6); g.fillStyle = luz(g, x, topo, 26, '#fff', '#b4c3c7', '#6b7b80'); g.fill(); g.strokeStyle = COR.chumbo; g.lineWidth = 2.5; g.stroke(); g.restore();
            // tábua
            caixa(g, 18, tab, 354, 84, 12); g.fillStyle = COR.madeiraEscura; g.fill(); caixa(g, 18, tab, 354, 66, 12); g.fillStyle = COR.madeira; g.fill(); caixa(g, 18, tab, 354, 16, 8); g.fillStyle = COR.madeiraClara; g.fill();
            for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(34, tab + 28 + i * 13); g.bezierCurveTo(120, tab + 18 + i * 15, 220, tab + 42 + i * 9, 358, tab + 27 + i * 13); g.strokeStyle = 'rgba(82,40,20,.5)'; g.lineWidth = 2.5; g.stroke() }
            bola(g, 296, tab + 42, 10, '#7c4424'); bola(g, 296, tab + 42, 5, '#5a2e17');
            for (let i = 0; i < golpes; i++) { bola(g, 318 + (i - golpes + 1) * 34, tab - 26, 13, i < dados ? COR.folha : '#062a1e'); g.strokeStyle = COR.neve; g.lineWidth = 3; g.stroke(); if (i < dados) certo(g, 318 + (i - golpes + 1) * 34, tab - 26, 12, '#fff') }
            // martelo: gira pela ponta do cabo e encosta na cabeça do prego
            const k = batida > .75 ? (1 - batida) / .25 : batida / .75, ang = batida > .75 ? .34 * (1 - k) * .3 : .34 * suave(1 - k);
            g.save(); g.translate(x + 200, topo - 34); g.rotate(ang);
            caixa(g, -192, -11, 200, 24, 12); g.fillStyle = COR.madeiraEscura; g.fill(); caixa(g, -192, -13, 200, 20, 10); g.fillStyle = COR.madeiraClara; g.fill(); caixa(g, -66, -14, 76, 27, 12); g.fillStyle = COR.vermelho; g.fill(); caixa(g, -56, -10, 56, 6, 3); g.fillStyle = '#f0707c'; g.fill();
            caixa(g, -230, -38, 60, 66, 12); g.fillStyle = luz(g, -200, 0, 40, '#fff', '#9fb0b5', '#4a575c'); g.fill(); g.strokeStyle = COR.chumbo; g.lineWidth = 3; g.stroke(); caixa(g, -236, 14, 72, 16, 6); g.fillStyle = '#c7d3d6'; g.fill(); g.stroke(); g.restore();
          },
          dicas(g) { const c = Math.abs(pos()) < .22; dedo(g, 285, o.cy() + 130 - (c ? 0 : 14), c) },
          teste: () => ({ x: 195, y: o.cy(), pos: pos() * 146, zona, livre: freio <= 0 })
        };
      }
    },

    engraxe: {
      verbo: 'Engraxe!', dica: 'Esfregue até brilhar', bom: 'Ficou um brinco!', ruim: 'Continua rangendo!', fundo: 'vermelho',
      criar(o) {
        const R = 146, PINCEL = o.volta > 1 ? 36 : 42, sujo = document.createElement('canvas'); sujo.width = sujo.height = (R + 6) * 2;
        const s = sujo.getContext('2d'), M = R + 6, celulas = []; let pano = null, ultimo = null, andou = 0, some = 1, giro = 0;
        bola(s, M, M, R, COR.ferrugem); s.save(); s.clip();
        for (let i = 0; i < 70; i++) { const a = o.rnd() * VOLTA, d = Math.sqrt(o.rnd()) * R, r = 8 + o.rnd() * 26; bola(s, M + Math.cos(a) * d, M + Math.sin(a) * d, r, ['#6e3818', '#a45b2a', '#54301c', '#7d5a34'][i % 4]) }
        for (let i = 0; i < 50; i++) bola(s, M + (o.rnd() * 2 - 1) * R, M + (o.rnd() * 2 - 1) * R, 2 + o.rnd() * 4, i % 2 ? '#3d2010' : '#c58a4c');
        s.restore();
        for (let x = -R; x <= R; x += 14) for (let y = -R; y <= R; y += 14) if (Math.hypot(x, y) < R - 6) celulas.push({ x, y, suja: true });
        const esfregar = (x, y) => {
          s.globalCompositeOperation = 'destination-out'; bola(s, x + M, y + M, PINCEL, '#000');
          for (const c of celulas) if (c.suja && Math.hypot(c.x - x, c.y - y) < PINCEL) c.suja = false;
        };
        const limpo = () => celulas.filter(c => !c.suja).length / celulas.length;
        return {
          atualizar(dt) { giro += dt; if (this.feito) some = Math.max(0, some - dt * 5) },
          baixar(p) { ultimo = p; this.mover(p) },
          mover(p) {
            if (!ultimo || this.feito) return; const cy = o.cy() + 6, d = dist(p, ultimo), passos = Math.ceil(d / 14) || 1; this.tocou = true; pano = p;
            for (let i = 1; i <= passos; i++) esfregar(mistura(ultimo.x, p.x, i / passos) - 195, mistura(ultimo.y, p.y, i / passos) - cy);
            andou += d; ultimo = p; if (andou > 130) { andou = 0; o.ctx.som('neve'); o.ctx.vibrar(8); o.faiscas(p.x, p.y, 2) }
            if (limpo() >= .9) { this.feito = true; for (let i = 0; i < 5; i++) o.faiscas(195 + Math.cos(i * 1.26) * 95, cy + Math.sin(i * 1.26) * 95, 5) }
          },
          soltar() { ultimo = null },
          desenhar(g, t) {
            const x = 195, y = o.cy() + 6;
            bola(g, x + 7, y + 15, R + 26, 'rgba(40,2,8,.45)'); bola(g, x, y, R + 26, luz(g, x, y, R + 20, '#fff', '#9fb0b5', '#4a575c')); bola(g, x, y, R + 12, '#59686d');
            for (let i = 0; i < 8; i++) { const a = i * VOLTA / 8 + .39; parafuso(g, x + Math.cos(a) * (R + 18), y + Math.sin(a) * (R + 18), 7, a) }
            bola(g, x, y, R, luz(g, x, y, R, '#fff3c4', '#f0b63c', '#b06e10')); bola(g, x, y, R - 22); g.strokeStyle = '#c4861c'; g.lineWidth = 6; g.stroke(); bola(g, x - 1, y - 2, R - 23); g.strokeStyle = '#ffe49a'; g.lineWidth = 2.5; g.stroke();
            estrela(g, x + 4, y + 8, 92, '#a5660f'); estrela(g, x, y, 92, luz(g, x, y, 80, '#fff8dc', '#ffd263', '#d2901f')); estrela(g, x, y, 52, '#f7bf47'); 
            g.beginPath(); g.arc(x, y, R - 11, Math.PI * 1.02, Math.PI * 1.42); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 9; g.lineCap = 'round'; g.stroke();
            if (some > 0) { g.globalAlpha = some; g.drawImage(sujo, x - M, y - M); g.globalAlpha = 1 }
            if (this.feito) for (const [a, b, r] of [[-78, -82, 30], [86, -34, 22], [40, 92, 26]]) estrela(g, x + a, y + b, r * (.75 + .25 * Math.sin(t * 9 + a)), '#fff', 0, 4, .22);
            if (pano && !this.feito) {
              g.save(); g.translate(pano.x, pano.y); g.rotate(Math.sin(giro * 9) * .12);
              g.beginPath(); for (let i = 0; i <= 10; i++) { const a = i * VOLTA / 10, a0 = (i - .5) * VOLTA / 10, r = 40 + (i % 2) * 5; i ? g.quadraticCurveTo(Math.cos(a0) * 54, Math.sin(a0) * 54, Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r) } g.closePath();
              g.fillStyle = COR.folha; g.fill(); g.strokeStyle = COR.mata; g.lineWidth = 3; g.stroke(); linha(g, [[-26, -8], [-4, -18], [18, -10]], '#6fd0a8', 5); linha(g, [[-18, 14], [6, 8], [26, 16]], COR.mata, 4); g.restore();
            }
          },
          dicas(g, t) { dedo(g, 195 + Math.sin(t * 6) * 80, o.cy() - 10 + Math.sin(t * 1.5) * 50, true) },
          teste: () => ({ x: 195, y: o.cy() + 6, limpo: limpo() })
        };
      }
    },

    encaixe: {
      verbo: 'Encaixe!', dica: 'Arraste cada peça ao seu tamanho', bom: 'Tudo girando!', ruim: 'Emperrou!', fundo: 'madeira',
      criar(o) {
        const PECAS = [{ r: 60, z: 20, tom: TOM.ouro }, { r: 42, z: 14, tom: TOM.prata }, { r: 30, z: 10, tom: TOM.cobre }];
        const ordem = embaralhar(PECAS, o.rnd), sinal = o.rnd() < .5 ? 1 : -1, inclina = .5 + o.rnd() * .25;
        // corrente de eixos que se tocam, começando na engrenagem do motor
        const eixos = [{ x: 0, y: 0, r: 30, z: 10, tom: TOM.prata }];
        ordem.forEach((p, i) => { const a = eixos[i], ang = inclina * sinal * (i % 2 ? -1 : 1), d = a.r + p.r; eixos.push({ ...p, ang, x: a.x + Math.cos(ang) * d, y: a.y + Math.sin(ang) * d }) });
        const lim = (k, f) => f(...eixos.map(e => e[k] + (f === Math.min ? -e.r : e.r)));
        const mx = (lim('x', Math.min) + lim('x', Math.max)) / 2, my = (lim('y', Math.min) + lim('y', Math.max)) / 2; eixos.forEach(e => { e.x += 195 - mx; e.y -= my });
        let cursor = 36; const soltas = embaralhar(PECAS, o.rnd).map(p => { const x = cursor + p.r; cursor += p.r * 2 + 27; return { ...p, casaX: x, x, y: 0, dy: 0, posta: false } });
        const casaY = () => o.cy() + 138, centroY = () => o.cy() - 76; soltas.forEach(p => { p.y = casaY() });
        let pega = null, giro = 0, bronca = 0;
        return {
          atualizar(dt) {
            bronca = Math.max(0, bronca - dt); giro += dt * (this.feito ? 5 : 1.5);
            for (const p of soltas) if (!p.posta && p !== pega?.peca) { const k = Math.min(1, dt * 14); p.x = mistura(p.x, p.casaX, k); p.y = mistura(p.y, casaY(), k) }
          },
          baixar(p) {
            if (this.feito) return; const peca = soltas.filter(s => !s.posta && dist(s, p) < s.r + 18).sort((a, b) => dist(a, p) - dist(b, p))[0];
            if (peca) { pega = { peca, dx: peca.x - p.x, dy: peca.y - p.y }; this.tocou = true; o.ctx.som('toque') }
          },
          mover(p) { if (pega) { pega.peca.x = p.x + pega.dx; pega.peca.y = p.y + pega.dy } },
          soltar() {
            if (!pega) return; const peca = pega.peca; pega = null; if (this.feito) return;
            const alvo = eixos.slice(1).filter(e => !e.posta).map(e => ({ e, d: Math.hypot(e.x - peca.x, e.y + centroY() - peca.y) })).sort((a, b) => a.d - b.d)[0];
            if (!alvo || alvo.d > 56) return;
            if (alvo.e.r === peca.r) { alvo.e.posta = peca.posta = true; o.ctx.som('madeira'); o.ctx.som('ponto'); o.ctx.vibrar(30); o.faiscas(alvo.e.x, alvo.e.y + centroY(), 8); if (soltas.every(s => s.posta)) this.feito = true }
            else { bronca = .4; o.ctx.som('erro'); o.ctx.vibrar(20); o.tremer(.3) }
          },
          desenhar(g) {
            const cy = o.cy(), oy = centroY();
            caixa(g, 18, cy - 198, 354, 257, 26); g.fillStyle = '#3c1c0e'; g.fill(); caixa(g, 18, cy - 206, 354, 257, 26); g.fillStyle = luz(g, 195, oy, 180, '#d03848', COR.vermelho, COR.escuro); g.fill();
            caixa(g, 28, cy - 196, 334, 237, 18); g.strokeStyle = 'rgba(255,201,77,.7)'; g.lineWidth = 3; g.stroke();
            for (const [a, b] of [[44, -178], [346, -178], [44, 25], [346, 25]]) parafuso(g, a, cy + b, 8, a);
            caixa(g, 14, cy + 64, 362, 150, 24); g.fillStyle = COR.madeiraEscura; g.fill(); caixa(g, 22, cy + 70, 346, 138, 18); g.fillStyle = '#4c2612'; g.fill(); caixa(g, 34, cy + 64, 322, 4, 2); g.fillStyle = COR.madeiraClara; g.fill();
            eixos.forEach((e, i) => { if (i && !e.posta) { engrenagem(g, e.x, e.y + oy, e.r, e.z, 0, e.tom, true); bola(g, e.x, e.y + oy, 9, COR.aco); bola(g, e.x - 2, e.y + oy - 2, 4, '#fff') } });
            let fi = giro, gira = true;
            eixos.forEach((e, i) => {
              if (i) { const a = eixos[i - 1]; gira = gira && e.posta; fi = e.ang + Math.PI + Math.PI / e.z - (fi - e.ang) * a.z / e.z; if (!e.posta) return }
              engrenagem(g, e.x, e.y + oy, e.r, e.z, gira ? fi : 0, e.tom);
              if (!i) icone(g, 'ligue', e.x, e.y + oy, 12, COR.neve);
            });
            for (const s of soltas) if (!s.posta && s !== pega?.peca) engrenagem(g, s.x + (bronca ? Math.sin(bronca * 60) * 3 : 0), s.y, s.r, s.z, .1, s.tom);
            if (pega) engrenagem(g, pega.peca.x, pega.peca.y, pega.peca.r, pega.peca.z, .1, pega.peca.tom);
          },
          dicas(g, t) { const s = soltas[0], e = eixos.find(x => x.ang !== undefined && x.r === s.r), k = suave(preso(t * .8 % 1.3, 0, 1)); dedo(g, mistura(s.casaX, e.x, k), mistura(casaY(), e.y + centroY(), k), true) },
          teste: () => soltas.map(s => { const e = eixos.find((x, i) => i && x.r === s.r); return { de: { x: s.casaX, y: casaY() }, para: { x: e.x, y: e.y + centroY() } } })
        };
      }
    }
  };
  const IDS = Object.keys(CONSERTOS);
  // onde cada conserto aparece no trenó
  const LUGAR = { aperte: [-22, 14], encha: [-92, 84], ligue: [128, -74], martele: [84, 14], engraxe: [70, 92], encaixe: [-152, 4] };

  /* ---------- trenó ---------- */
  function noel(g, animo, t) {
    const y = calmo ? 0 : Math.sin(t * 3) * 1.5; g.save(); g.translate(12, y);
    g.fillStyle = COR.vermelho; g.beginPath(); g.moveTo(-46, 10); g.bezierCurveTo(-52, -46, -30, -62, 0, -62); g.bezierCurveTo(32, -62, 50, -44, 46, 10); g.closePath(); g.fill();
    g.fillStyle = COR.escuro; g.beginPath(); g.moveTo(16, 10); g.bezierCurveTo(40, -10, 36, -46, 22, -58); g.bezierCurveTo(48, -44, 50, -20, 46, 10); g.closePath(); g.fill();
    bola(g, 0, -88, 31, '#f0b48e'); bola(g, -29, -86, 7, '#e09f78');
    // barba em cachos
    g.fillStyle = '#e6d8cc'; for (const [x, b, r] of [[-22, -66, 15], [22, -66, 15], [0, -46, 19]]) bola(g, x + 2, b + 3, r, '#dccabd');
    for (const [x, b, r] of [[-24, -72, 13], [24, -72, 13], [-14, -56, 16], [14, -56, 16], [0, -48, 17], [0, -64, 18]]) bola(g, x, b, r, COR.neve);
    const feliz = animo > .5;
    if (feliz) { g.beginPath(); g.arc(1, -68, 9, 0, Math.PI); g.closePath(); g.fillStyle = COR.escuro; g.fill() } else { g.beginPath(); g.ellipse(1, -63, 5, 6, 0, 0, VOLTA); g.fillStyle = COR.escuro; g.fill() }
    bola(g, -9, -76, 9, '#fff'); bola(g, 10, -76, 9, '#fff'); bola(g, 1, -82, 7, '#e27f68'); bola(g, -1, -84, 2.5, '#ffc4b0');
    bola(g, -11, -93, 3.6, COR.tinta); bola(g, 13, -93, 3.6, COR.tinta);
    const s = feliz ? -2 : 5; linha(g, [[-19, -101 + s * .8], [-7, -101 - s * .8]], COR.neve, 5); linha(g, [[8, -101 - s * .8], [20, -101 + s * .8]], COR.neve, 5);
    // gorro
    g.fillStyle = COR.vermelho; g.beginPath(); g.moveTo(-31, -108); g.bezierCurveTo(-26, -150, 22, -158, 42, -128); g.quadraticCurveTo(50, -114, 46, -104); g.quadraticCurveTo(38, -122, 28, -120); g.lineTo(31, -108); g.closePath(); g.fill();
    linha(g, [[-19, -122], [-8, -136]], '#e5606c', 5); caixa(g, -36, -117, 72, 17, 8.5); g.fillStyle = COR.neve; g.fill(); bola(g, 46, -100, 10, COR.neve);
    g.restore();
  }
  // partes: estado de cada conserto ('quebrado' | 'bom' | 'remendo'); ligado: motor funcionando
  function treno(g, partes, t, ligado, novo) {
    const ok = id => partes[id] !== 'quebrado', bons = IDS.filter(ok).length, brilho = ok('engraxe');
    g.save(); if (!ok('encha')) { g.translate(0, 5); g.rotate(-.05) }
    // motor traseiro
    const treme = ligado && !calmo ? Math.sin(t * 70) * 1.6 : 0; g.save(); g.translate(treme, 0);
    linha(g, [[-164, -26], [-164, -58], [-178, -66]], COR.chumbo, 14); linha(g, [[-167, -28], [-167, -56], [-179, -63]], COR.aco, 5);
    caixa(g, -184, -30, 70, 66, 12); g.fillStyle = luz(g, -150, 4, 44, '#3fb286', COR.verde, COR.mata); g.fill(); caixa(g, -178, -24, 58, 54, 8); g.fillStyle = '#082a1e'; g.fill();
    if (ok('encaixe')) { const v = ligado ? t * 7 : t; engrenagem(g, -160, -3, 17, 9, v, TOM.ouro); engrenagem(g, -136, 14, 10, 7, -v * 9 / 7, TOM.prata) }
    else { engrenagem(g, -158, 6, 17, 9, .5, TOM.ouro, true); g.save(); g.translate(-168, 100); engrenagem(g, 0, 0, 11, 7, .4, TOM.prata); g.restore(); linha(g, [[-140, -20], [-132, -10], [-140, -4], [-130, 6]], COR.ouro, 3) }
    g.restore();
    // patim
    const cor = brilho ? ['#a9690f', '#f0b63c', '#fff0bd'] : ['#4a2511', '#85481f', '#a8683a'];
    for (const x of [-44, 62]) { linha(g, [[x, 40], [x - 6, 94]], cor[0], 12); linha(g, [[x - 2, 40], [x - 8, 92]], cor[1], 6) }
    const patim = (c, l, d) => { g.beginPath(); g.moveTo(-132, 96 + d); g.lineTo(104, 96 + d); g.bezierCurveTo(158, 96 + d, 172, 60 + d, 154, 42 + d); g.bezierCurveTo(144, 34 + d, 132, 42 + d, 138, 54 + d); g.strokeStyle = c; g.lineWidth = l; g.lineCap = 'round'; g.stroke() };
    patim(cor[0], 14, 2); patim(cor[1], 9, 0); patim(cor[2], 2.5, -3);
    if (!brilho) for (const x of [-116, -70, -20, 30, 88]) bola(g, x, 96, 5, '#5b2d13');
    // roda de pouso
    g.save(); g.translate(-92, ok('encha') ? 82 : 94); if (!ok('encha')) g.scale(1.22, .55);
    bola(g, 0, 0, 27, '#2a191b'); bola(g, -2, -2, 23, '#4a383a'); bola(g, 0, 0, 17, COR.neve); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 17, i * Math.PI / 2 + (ligado ? t * 8 : 0), i * Math.PI / 2 + .78 + (ligado ? t * 8 : 0)); g.fillStyle = COR.vivo; g.fill() } bola(g, 0, 0, 7, COR.aco); g.restore();
    // saco de presentes e Papai Noel atrás do casco
    g.fillStyle = '#8a5a34'; g.beginPath(); g.moveTo(-88, 0); g.bezierCurveTo(-108, -60, -86, -92, -58, -92); g.bezierCurveTo(-26, -92, -14, -50, -22, 0); g.closePath(); g.fill(); g.fillStyle = '#b07c4c'; g.beginPath(); g.ellipse(-66, -58, 14, 26, .3, 0, VOLTA); g.fill(); linha(g, [[-74, -88], [-44, -88]], COR.ouro, 7);
    noel(g, bons / 6, t);
    // casco
    const casco = () => { g.beginPath(); g.moveTo(-132, -92); g.quadraticCurveTo(-120, -22, -106, 18); g.quadraticCurveTo(-96, 48, -60, 48); g.lineTo(72, 48); g.quadraticCurveTo(122, 48, 138, -8); g.quadraticCurveTo(146, -46, 122, -60); g.quadraticCurveTo(102, -66, 100, -46); g.quadraticCurveTo(98, -16, 62, -14); g.lineTo(-24, -14); g.quadraticCurveTo(-56, -16, -66, -54); g.quadraticCurveTo(-76, -100, -104, -104); g.quadraticCurveTo(-126, -106, -132, -92); g.closePath() };
    casco(); g.fillStyle = luz(g, -10, -10, 110, '#ea5464', COR.vivo, '#8d1220'); g.fill();
    g.save(); casco(); g.clip(); g.fillStyle = 'rgba(90,6,18,.4)'; g.beginPath(); g.moveTo(-120, 48); g.quadraticCurveTo(20, 20, 150, -20); g.lineTo(150, 60); g.lineTo(-120, 60); g.closePath(); g.fill(); g.restore();
    g.beginPath(); g.moveTo(-132, -92); g.quadraticCurveTo(-126, -106, -104, -104); g.quadraticCurveTo(-76, -100, -66, -54); g.quadraticCurveTo(-56, -16, -24, -14); g.lineTo(62, -14); g.quadraticCurveTo(98, -16, 100, -46); g.quadraticCurveTo(102, -66, 122, -60); g.strokeStyle = '#a9690f'; g.lineWidth = 11; g.stroke(); g.strokeStyle = COR.ouro; g.lineWidth = 6; g.stroke();
    // tábua da proa
    if (ok('martele')) { g.save(); g.translate(84, 14); g.rotate(-.12); caixa(g, -30, -15, 60, 32, 5); g.fillStyle = COR.madeiraEscura; g.fill(); caixa(g, -30, -17, 60, 29, 5); g.fillStyle = COR.madeiraClara; g.fill(); linha(g, [[-18, -3], [18, -5]], COR.madeira, 2.5); for (const x of [-22, 22]) { bola(g, x, -9, 3.5, '#e8eef0'); bola(g, x, 5, 3.5, '#e8eef0') } g.restore() }
    else { g.beginPath(); [[56, 2], [68, -4], [78, 4], [92, -6], [98, 6], [112, 8], [104, 20], [110, 30], [92, 28], [82, 36], [72, 26], [58, 30], [64, 16]].forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = '#2b0a0c'; g.fill(); g.strokeStyle = '#e8a06c'; g.lineWidth = 3; g.stroke() }
    // portinhola lateral
    g.save(); g.translate(-22, 14); if (!ok('aperte')) { g.translate(-28, -20); g.rotate(.42); g.translate(28, 20) }
    caixa(g, -34, -22, 68, 46, 9); g.fillStyle = '#7a0f1c'; g.fill(); caixa(g, -34, -25, 68, 46, 9); g.fillStyle = COR.neve; g.fill(); g.strokeStyle = COR.ouro; g.lineWidth = 3; g.stroke(); estrela(g, 0, -1, 15, COR.verde); for (const [x, y] of ok('aperte') ? [[-27, -18], [27, -18], [-27, 14], [27, 14]] : [[-27, -18]]) bola(g, x, y, 4, '#7f9095'); g.restore();
    // farol e luzinhas
    const aceso = ok('ligue');
    if (aceso) { g.fillStyle = 'rgba(255,224,140,.32)'; g.beginPath(); g.moveTo(134, -82); g.lineTo(206, -112); g.lineTo(206, -34); g.lineTo(134, -66); g.closePath(); g.fill() }
    bola(g, 124, -74, 15, '#a9690f'); bola(g, 125, -75, 11, aceso ? '#fff6cf' : '#6b5f5a'); if (!aceso) linha(g, [[118, -82], [126, -74], [122, -68]], '#2b1a18', 2);
    const luzes = [[-114, -44], [-98, -2], [-74, 34], [-36, 41], [4, 41], [44, 41]]; if (aceso) linha(g, luzes, COR.mata, 3); else { linha(g, luzes.slice(0, 3), COR.mata, 3); linha(g, [luzes[3], [-30, 66], [-22, 84]], COR.mata, 3) }
    luzes.forEach(([x, y], i) => { const pisca = aceso && (!ligado || Math.floor(t * 8 + i) % 2); if (pisca) bola(g, x, y, 11, 'rgba(255,230,150,.35)'); bola(g, x, y, 6, aceso ? [COR.ouro, '#7be0b4', '#fff'][i % 3] : '#5c4644') });
    for (const id of IDS) if (partes[id] === 'remendo') fita(g, LUGAR[id][0], LUGAR[id][1], id === 'ligue' ? 17 : 23);
    if (novo && novo.k < 1) { const [x, y] = LUGAR[novo.id]; bola(g, x, y, 20 + novo.k * 46); g.globalAlpha = 1 - novo.k; g.strokeStyle = COR.neve; g.lineWidth = 9 * (1 - novo.k) + 1; g.stroke(); g.globalAlpha = 1 }
    g.restore();
  }

  /* ---------- partida ---------- */
  Natal.registrar({
    id: 'oficina-do-treno', nome: 'Oficina do trenó', resumo: 'Consertos malucos contra o relógio',
    regras: ['O trenó quebrou! Conserte uma peça por vez.', 'Faça o que a palavra grande mandar.', 'Seja rápido e acerte em sequência.'],
    duracao: 90,
    montar(ctx) {
      const tela = ctx.tela(), g = tela.g;
      let esc = 1, margemX = 0, A = 700, cenarios = {};
      // roteiro sorteado de uma vez: igual em todos os celulares, seja qual for o ritmo de cada um
      const roteiro = Array.from({ length: 12 }, () => ({ ordem: embaralhar(IDS, ctx.aleatorio), sementes: IDS.map(() => ctx.aleatorio()) }));
      const inteiro = estado => Object.fromEntries(IDS.map(id => [id, estado]));
      const J = { fase: 'espera', tf: 0, volta: 0, passo: 0, partes: inteiro('quebrado'), seq: 0, acertos: 0, micro: null, def: null, resta: 0, total: 0, veredito: null, novo: null, relogio: 0, tremor: 0, bipe: 0 };
      let particulas = [];

      const medir = () => { esc = Math.min(tela.l / LARG, tela.a / ALT_MIN) || 1; margemX = (tela.l - LARG * esc) / 2; A = tela.a / esc; cenarios = {} };
      tela.aoMudar = medir; medir();
      const ponto = e => { const r = tela.c.getBoundingClientRect(); return { x: (e.clientX - r.left - margemX) / esc, y: (e.clientY - r.top) / esc } };
      const centro = () => (TOPO + A - 12) / 2;

      /* partículas */
      const por = p => { if (particulas.length < 140) particulas.push({ vida: 0, ...p }) };
      function faiscas(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * VOLTA, v = 90 + Math.random() * 230; por({ tipo: 'estrela', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, r: 5 + Math.random() * 8, dura: .5 + Math.random() * .5, cor: [COR.ouro, COR.neve, '#ff8b95', '#7be0b4'][i % 4] }) } }
      function fumaca(x, y, n) { for (let i = 0; i < n; i++) por({ tipo: 'fumaca', x: x + (Math.random() - .5) * 70, y: y + (Math.random() - .5) * 40, vx: (Math.random() - .5) * 90, vy: -40 - Math.random() * 90, r: 14 + Math.random() * 20, dura: .8 + Math.random() * .7, cor: ['#8d8583', '#aaa19e', '#6f6765'][i % 3] }) }
      function moverParticulas(dt) { particulas = particulas.filter(p => { p.vida += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.tipo === 'estrela') p.vy += 420 * dt; return p.vida < p.dura }) }
      function desenharParticulas() {
        for (const p of particulas) { const k = p.vida / p.dura; if (p.tipo === 'estrela') estrela(g, p.x, p.y, p.r * (1 - k * k), p.cor, p.vida * 6); else { g.globalAlpha = .8 * (1 - k); bola(g, p.x, p.y, p.r * (1 + k), p.cor); g.globalAlpha = 1 } }
      }

      /* cenários fixos, desenhados uma vez por tamanho de tela */
      function cenario(nome) {
        if (cenarios[nome]) return cenarios[nome];
        const c = document.createElement('canvas'), d = tela.c.width / tela.l || 1; c.width = tela.c.width; c.height = tela.c.height; const f = c.getContext('2d'); f.setTransform(d * esc, 0, 0, d * esc, margemX * d, 0);
        const x0 = -margemX / esc, L = tela.l / esc, passo = 78;
        const [base, sulco, claro] = { verde: ['#12694a', '#0b4a34', '#1b7c59'], vermelho: ['#8f1322', '#6b0c18', '#a51d2e'], madeira: ['#8a4c2a', '#633219', '#9d5a34'], oficina: ['#0f5a40', '#0a4230', '#166b4d'] }[nome];
        f.fillStyle = base; f.fillRect(x0, 0, L, A);
        for (let x = x0 - (x0 % passo) - passo; x < x0 + L + passo; x += passo) {
          f.fillStyle = claro; f.fillRect(x + 3, 0, 5, A); f.fillStyle = sulco; f.fillRect(x, 0, 3, A);
          for (let i = 0; i < 4; i++) { const y = (Math.abs(x * 7.3) + i * 211) % A; f.beginPath(); f.ellipse(x + 40, y, 5, 13, 0, 0, VOLTA); f.strokeStyle = sulco; f.lineWidth = 2; f.stroke() }
        }
        if (nome === 'oficina') pintarOficina(f, x0, L);
        const v = f.createRadialGradient(130, A * .36, 120, 195, A * .5, Math.max(A, L) * .72); v.addColorStop(0, 'rgba(255,214,130,.2)'); v.addColorStop(.5, 'rgba(255,200,120,0)'); v.addColorStop(1, 'rgba(20,4,6,.5)'); f.fillStyle = v; f.fillRect(x0, 0, L, A);
        return cenarios[nome] = c;
      }
      function pintarOficina(f, x0, L) {
        const chao = A * .5 + 118;
        // janela com noite de neve
        const jy = 118, ja = Math.max(76, A * .5 - 190 - jy + 74); caixa(f, 24, jy - 8, 122, ja + 16, 10); f.fillStyle = COR.madeiraEscura; f.fill(); caixa(f, 32, jy, 106, ja, 5); f.fillStyle = COR.noite; f.fill();
        f.save(); f.clip(); bola(f, 112, jy + 24, 13, '#ffe9b8'); f.fillStyle = '#e9f1f3'; f.beginPath(); f.moveTo(30, jy + ja); f.lineTo(30, jy + ja - 20); f.quadraticCurveTo(80, jy + ja - 42, 140, jy + ja - 16); f.lineTo(140, jy + ja); f.fill(); simbolo(f, 'pinheiro', 62, jy + ja - 34, 20, '#0e4a36'); for (let i = 0; i < 16; i++) bola(f, 36 + i * 41 % 100, jy + 6 + i * 29 % (ja - 20), 1.4 + i % 2, '#fff'); f.restore();
        f.fillStyle = COR.madeiraClara; f.fillRect(82, jy, 6, ja); caixa(f, 18, jy + ja + 2, 134, 12, 5); f.fill(); caixa(f, 22, jy + ja - 5, 126, 9, 4); f.fillStyle = COR.neve; f.fill();
        // painel de ferramentas
        caixa(f, 236, jy - 2, 132, 62, 8); f.fillStyle = COR.madeiraEscura; f.fill(); caixa(f, 236, jy - 6, 132, 62, 8); f.fillStyle = COR.madeira; f.fill();
        icone(f, 'aperte', 264, jy + 26, 26, '#d5dfe1'); icone(f, 'martele', 304, jy + 26, 26, COR.ouro); icone(f, 'encaixe', 342, jy + 26, 24, '#d5dfe1');
        // chão de tábuas
        f.fillStyle = COR.madeira; f.fillRect(x0, chao - 22, L, A); f.fillStyle = COR.madeiraClara; f.fillRect(x0, chao - 22, L, 5);
        for (let i = 1; i < 6; i++) { f.fillStyle = '#7d4524'; f.fillRect(x0, chao - 22 + i * i * 12 + i * 8, L, 3) }
        f.fillStyle = 'rgba(50,18,10,.4)'; f.beginPath(); f.ellipse(198, chao - 2, 186, 15, 0, 0, VOLTA); f.fill();
      }

      /* fluxo */
      const irPara = fase => { J.fase = fase; J.tf = 0 };
      const atual = () => roteiro[J.volta % roteiro.length].ordem[J.passo];
      function abrirConserto() {
        J.id = atual(); J.def = CONSERTOS[J.id]; J.total = J.resta = TEMPO[Math.min(J.volta, TEMPO.length - 1)]; J.bipe = Math.ceil(J.resta); particulas = [];
        J.micro = J.def.criar({ volta: J.volta, rnd: sorteador(roteiro[J.volta % roteiro.length].sementes[J.passo]), cy: centro, ctx, faiscas, fumaca, tremer: v => { J.tremor = calmo ? 0 : v } });
        irPara('conserto'); ctx.som('vai');
      }
      function julgar(acertou) {
        J.partes[J.id] = acertou ? 'bom' : 'remendo';
        if (acertou) {
          J.seq++; J.acertos++; const pontos = 30 + Math.round(20 * J.resta / J.total) + Math.min(15, (J.seq - 1) * 3);
          ctx.somar(pontos); J.veredito = { acertou, pontos, frase: J.def.bom }; ctx.som('sino'); ctx.vibrar(60);
        } else { J.seq = 0; J.veredito = { acertou, frase: J.micro.motivo || J.def.ruim }; ctx.som('erro'); ctx.vibrar([60, 40, 60]); fumaca(195, centro() + 60, 16) }
        irPara('resultado');
      }
      function depoisDoResultado() {
        J.novo = { id: J.id, t: 0 }; J.micro = null; particulas = []; const [x, y] = LUGAR[J.id];
        J.passo++; if (J.veredito.acertou) faiscas(212 + x, A * .5 + y, 14); else fumaca(212 + x, A * .5 + y, 8);
        if (J.passo < IDS.length) return irPara('treno');
        J.passo = 0; J.limpo = IDS.every(id => J.partes[id] === 'bom'); J.pegou = false; J.ronco = 0; irPara('partida');
      }
      function atualizar(dt) {
        J.relogio += dt; J.tf += dt; J.tremor = Math.max(0, J.tremor - dt * 3); if (J.novo) J.novo.t += dt; moverParticulas(dt);
        if (J.fase === 'espera' || J.fase === 'fim') return;
        if (ctx.restante() <= 0) { irPara('fim'); ctx.terminar(); return }
        if (J.fase === 'treno' && J.tf > DUR.treno) abrirConserto();
        else if (J.fase === 'conserto') {
          J.resta -= dt; J.micro.atualizar(dt);
          if (J.resta < 3 && Math.ceil(J.resta) < J.bipe) { J.bipe = Math.ceil(J.resta); if (J.bipe > 0) ctx.som('bipe') }
          if (J.micro.feito) julgar(true); else if (J.micro.falhou || J.resta <= 0) julgar(false);
        } else if (J.fase === 'resultado') { J.micro.atualizar(dt); if (J.tf > DUR.resultado) depoisDoResultado() }
        else if (J.fase === 'partida') partida(dt);
      }
      function partida(dt) {
        J.ronco -= dt; if (J.tf > .35 && J.tf < 2.1 && J.ronco <= 0) { ctx.som('motor'); ctx.vibrar(18); J.ronco = J.pegou ? .09 : .24; if (!J.pegou) fumaca(34, A * .5 - 66, 2) }
        if (!J.pegou && J.tf > .95) { J.pegou = true; const bonus = J.limpo ? 60 : 6 * IDS.filter(id => J.partes[id] === 'bom').length; ctx.somar(bonus); J.bonus = bonus; ctx.som('vitoria'); ctx.vibrar([80, 40, 120]); faiscas(195, A * .5 - 40, 34) }
        if (J.pegou && J.tf < 2.2 && Math.random() < dt * 26) faiscas(40 + voo(), A * .5 + 20, 1);
        if (J.tf > DUR.partida) { J.volta++; J.partes = inteiro('quebrado'); J.novo = null; irPara('treno'); ctx.som('neve'); fumaca(100, A * .5, 12); J.tremor = calmo ? 0 : .8 }
      }
      const voo = () => J.fase === 'partida' ? Math.pow(preso((J.tf - 1.5) / .85, 0, 1), 2) * 560 : 0;

      /* desenho */
      function cartaz(texto, y, tam, cor, k = 1) { const s = salto(preso(k, 0, 1)); g.save(); g.translate(195, y); g.scale(s, s); escrever(g, texto, 0, 0, tam, { cor, borda: COR.tinta, max: 350 }); g.restore() }
      function cenaTreno(t) {
        pintarFundo('oficina'); const v = voo(), volta = J.fase === 'treno' && J.passo === 0 && J.volta ? (1 - suave(preso(J.tf / .45, 0, 1))) * -420 : 0;
        g.save(); g.translate(200 + v + volta, A * .5 - v * .42); if (v) g.rotate(-.22 * preso(v / 160, 0, 1)); treno(g, J.partes, t, J.fase === 'partida' && J.pegou, J.novo && { id: J.novo.id, k: J.novo.t / .6 }); 
        if (J.fase === 'treno') { const [x, y] = LUGAR[atual()], p = calmo ? 0 : Math.sin(t * 9) * 4; bola(g, x, y, 34 + p); g.setLineDash([12, 8]); g.lineDashOffset = -t * 30; g.strokeStyle = COR.tinta; g.lineWidth = 9; g.stroke(); g.strokeStyle = COR.ouro; g.lineWidth = 5; g.stroke(); g.setLineDash([]) }
        g.restore();
        if (J.fase === 'partida') {
          if (J.pegou) { cartaz(J.limpo ? 'O motor pegou!' : 'Pegou no tranco!', 58, 48, COR.ouro, (J.tf - .95) / .3); if (J.bonus) cartaz('+' + J.bonus, 104, 30, COR.neve, (J.tf - 1.1) / .3); if (J.tf > 1.9) cartaz('Volta ' + (J.volta + 2) + ': mais rápido!', A * .5 + 10, 38, COR.neve, (J.tf - 1.9) / .3) }
          else cartaz('Dando a partida…', 58, 42, COR.neve, J.tf / .25);
        } else if (J.fase === 'fim') { cartaz('Fim do expediente!', 96, 44, COR.ouro, J.tf / .3); cartaz(J.acertos + (J.acertos === 1 ? ' conserto feito' : ' consertos feitos'), 142, 28, COR.neve, J.tf / .3) }
        else if (J.fase === 'treno' && J.passo === 0 && J.volta) { cartaz('Quebrou de novo!', 52, 46, COR.neve, J.tf / .25); cartaz('Volta ' + (J.volta + 1), 96, 26, COR.ouro, J.tf / .25) }
        else { cartaz(J.fase === 'espera' ? 'O trenó quebrou!' : 'Conserto ' + (J.passo + 1) + ' de 6', 52, 44, COR.neve); cartaz('Volta ' + (J.volta + 1), 94, 26, COR.ouro) }
        fichas(t);
      }
      function fichas(t) { // fila dos seis consertos
        const y = Math.min(A - 52, A * .5 + 210); caixa(g, 10, y - 40, 370, 80, 26); g.fillStyle = 'rgba(40,12,10,.82)'; g.fill();
        roteiro[J.volta % roteiro.length].ordem.forEach((id, i) => {
          const x = 45 + i * 60, e = J.partes[id], vez = J.fase === 'treno' && i === J.passo, r = vez && !calmo ? 26 + Math.sin(t * 9) * 1.5 : 25;
          bola(g, x, y, r, e === 'bom' ? COR.folha : e === 'remendo' ? COR.madeira : vez ? COR.ouro : '#6d4a42'); g.strokeStyle = vez ? COR.neve : 'rgba(255,248,239,.4)'; g.lineWidth = vez ? 4 : 2; g.stroke();
          icone(g, id, x, y, 17, vez ? COR.tinta : COR.neve);
          if (e === 'bom') { bola(g, x + 18, y - 18, 11, COR.neve); certo(g, x + 18, y - 18, 11, COR.verde) } if (e === 'remendo') fita(g, x + 17, y - 17, 11);
        });
      }
      function pintarFundo(nome) { g.drawImage(cenario(nome), -margemX / esc, 0, tela.l / esc, A) }
      function cenaConserto(t) {
        pintarFundo(J.def.fundo); const treme = J.tremor * 9; g.save(); if (treme) g.translate(Math.sin(t * 83) * treme, Math.cos(t * 71) * treme);
        J.micro.desenhar(g, t); if (J.fase === 'conserto' && !J.micro.tocou && J.volta === 0 && J.tf > .5) J.micro.dicas(g, t); g.restore();
        cartaz(J.def.verbo, 42, 56, COR.ouro, J.tf / .22 + (J.fase === 'resultado' ? 1 : 0)); escrever(g, J.def.dica, 195, 87, 20, { leve: true, borda: 'rgba(40,10,8,.75)', grossura: 5 });
        // tempo: bengala doce que vai encurtando
        const k = preso(J.resta / J.total, 0, 1), aperto = J.resta < 3 && J.fase === 'conserto' && !calmo ? Math.sin(t * 22) * 1.5 : 0; caixa(g, 26, 108, 338, 22, 11); g.fillStyle = COR.tinta; g.fill();
        if (k > .01) { g.save(); caixa(g, 30, 112 - aperto, Math.max(14, 330 * k), 14 + aperto * 2, 7); g.fillStyle = COR.neve; g.fill(); g.clip(); g.fillStyle = J.resta < 3 ? COR.ouro : COR.vivo; for (let x = 20; x < 370; x += 28) { g.beginPath(); g.moveTo(x, 132); g.lineTo(x + 14, 106); g.lineTo(x + 28, 106); g.lineTo(x + 14, 132); g.closePath(); g.fill() } g.restore() }
      }
      function cenaVeredito(t) {
        const v = J.veredito, y = centro(), k = salto(preso(J.tf / .25, 0, 1));
        if (!v.acertou) { // nuvem de fumaça tonta
          const s = k * 1.1, x = 195 + (calmo ? 0 : Math.sin(t * 5) * 8), cy = y - 34; for (const [a, b, r] of [[-64, 18, 38], [64, 20, 38], [-38, -28, 42], [38, -30, 42], [0, 26, 52], [0, -10, 56]]) bola(g, x + a * s, cy + b * s, (r + 5) * s, '#5d5553'); for (const [a, b, r] of [[-64, 18, 38], [64, 20, 38], [-38, -28, 42], [38, -30, 42], [0, 26, 52], [0, -10, 56]]) bola(g, x + a * s, cy + b * s, r * s, '#bdb4b0');
          for (const l of [-1, 1]) { bola(g, x + l * 26, cy - 14, 17, '#fff'); g.beginPath(); for (let a = 0; a < 13; a += .4) g.lineTo(x + l * 26 + Math.cos(a + t * 6) * a, cy - 14 + Math.sin(a + t * 6) * a); g.strokeStyle = COR.tinta; g.lineWidth = 2.5; g.stroke() }
          g.beginPath(); g.ellipse(x, cy + 24, 13, 9 + (calmo ? 0 : Math.sin(t * 18) * 5), 0, 0, VOLTA); g.fillStyle = COR.escuro; g.fill();
        }
        const fy = v.acertou ? y : y + 86; g.save(); g.translate(195, fy); g.scale(k, k); if (!calmo) g.rotate(-.04);
        caixa(g, -172, -50, 344, 106, 26); g.fillStyle = 'rgba(40,10,8,.55)'; g.fill(); caixa(g, -172, -56, 344, 106, 26); g.fillStyle = v.acertou ? COR.verde : COR.escuro; g.fill(); g.strokeStyle = v.acertou ? COR.ouro : COR.neve; g.lineWidth = 5; g.stroke();
        if (v.acertou) certo(g, -134, -20, 28, COR.ouro);
        escrever(g, v.frase, v.acertou ? 22 : 0, -20, 34, { max: v.acertou ? 270 : 316 });
        escrever(g, v.acertou ? '+' + v.pontos + (J.seq > 1 ? '  ·  ' + J.seq + ' seguidos' : ' pontos') : 'Vai com fita mesmo!', 0, 21, 25, { cor: COR.ouro, max: 316 }); g.restore();
      }
      function desenhar() {
        const t = J.relogio; g.save(); g.translate(margemX, 0); g.scale(esc, esc);
        const abre = J.fase === 'conserto' ? preso(J.tf / .28, 0, 1) : 1;
        if (J.fase === 'conserto' || J.fase === 'resultado') {
          if (abre < 1) { pintarFundo('oficina'); const [x, y] = LUGAR[J.id]; g.save(); g.translate(200, A * .5); treno(g, J.partes, t, false, null); g.restore(); g.beginPath(); g.arc(mistura(200 + x, 195, abre), mistura(A * .5 + y, A / 2, abre), 30 + suave(abre) * Math.max(A, tela.l / esc) * .72, 0, VOLTA); g.clip() }
          cenaConserto(t); desenharParticulas(); if (J.fase === 'resultado') cenaVeredito(t);
        } else { cenaTreno(t); desenharParticulas() }
        g.restore();
      }

      /* toque: um dedo por vez; tocar com outro só vale quando o primeiro sai */
      let dedoAtivo = null; const jogando = () => ctx.rolando() && J.fase === 'conserto';
      ctx.evento(tela.c, 'pointerdown', e => { if (dedoAtivo !== null && e.isPrimary === false && J.id !== 'encha') return; dedoAtivo = e.pointerId; try { tela.c.setPointerCapture(e.pointerId) } catch {} if (jogando()) J.micro.baixar(ponto(e)) });
      ctx.evento(tela.c, 'pointermove', e => { if (e.pointerId === dedoAtivo && jogando()) J.micro.mover(ponto(e)) });
      const soltar = e => { if (e.pointerId !== dedoAtivo) return; dedoAtivo = null; if (J.micro) J.micro.soltar(ponto(e)) };
      ctx.evento(tela.c, 'pointerup', soltar); ctx.evento(tela.c, 'pointercancel', soltar);

      this.iniciar = () => { if (J.fase === 'espera') irPara('treno') };
      ctx.quadro(dt => { atualizar(dt); desenhar() });
      // só leitura, para o teste automático saber onde tocar
      ctx.palco.oficina = { J, alvo: () => J.micro && J.micro.teste(), naTela: p => { const r = tela.c.getBoundingClientRect(); return { x: r.left + margemX + p.x * esc, y: r.top + p.y * esc } } };
    },
    largar() { this.iniciar() }
  });
}
