/* Boliche de Natal: duelos Noel x Duendes, com gesto do braço ou dedo. Funciona no celular ou com telão.
   Partes: física (igual em toda tela), arte, gesto, juiz (só no dono) e as telas. */
{
  const COR = { vinho: '#7d0f1d', vermelho: '#b3192a', claro: '#d63345', neve: '#fff8ef', tinta: '#33110f', verde: '#12694a', mata: '#0d4d37', ouro: '#ffc94d' };
  const TIMES = [{ nome: 'Noel', cor: '#c4202f', luz: '#f0606a', escuro: '#7d0f1d' }, { nome: 'Duendes', cor: '#15805a', luz: '#4fc08f', escuro: '#0a3f2d' }];
  const LETRA = '"Lilita One",Nunito,system-ui,sans-serif';
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = t => { t = limitar(t, 0, 1); return t * t * (3 - 2 * t) };
  const mistura = (a, b, t) => a + (b - a) * t;

  /* ================= FÍSICA =================
     Vista de cima: x lateral, z ao longo da pista. Só usa + - * / e raiz quadrada, que dão o mesmo
     resultado em qualquer navegador; por isso toda tela vê a mesma jogada a partir de {d, f, e}. */
  const MEIA = .55, CANALETA = .2, R_PINO = .062, R_BOLA = .13, Z_PINOS = 5.2, Z_FUNDO = 6.5, TODOS = 1023, ALCANCE = .62;
  const LUGAR = [];
  for (let fila = 0; fila < 4; fila++) for (let i = 0; i <= fila; i++) LUGAR.push({ x: (i - fila / 2) * .3, z: Z_PINOS + fila * .26 });
  const contar = m => { let n = 0; for (; m; m &= m - 1) n++; return n };
  const POR_QUADRO = 3 + 10 * 4;

  // emPe: máscara dos pinos antes da bola. d: mira, f: força, e: efeito (inteiros, em milésimos).
  function simular(emPe, d, f, e) {
    const h = 1 / 120, vz0 = 2.7 + 4.6 * f / 1000, tempo = Z_PINOS / vz0, alvo = d / 1000 * ALCANCE;
    const curva = e / 1000 * .62; // desvio lateral desfeito no caminho: a bola chega no alvo, mas em ângulo
    const bola = { x: 0, z: 0, y: 0, vx: (alvo - curva) / tempo, vz: vz0, vy: 0, canaleta: 0 };
    const acel = 2 * curva / (tempo * tempo), batidas = [], quadros = [];
    const pinos = LUGAR.map((l, i) => ({ x: l.x, z: l.z, y: 0, vx: 0, vz: 0, vy: 0, giro: 0, ux: 0, uz: 1, vivo: !!(emPe >> i & 1), caiu: false }));
    const derrubar = p => {
      const v = Math.sqrt(p.vx * p.vx + p.vz * p.vz);
      if (p.caiu || v < .16) return;
      p.caiu = true; p.ux = p.vx / v; p.uz = p.vz / v; p.vy = Math.min(1.5, v * .34);
    };
    const chocar = (a, b, ra, rb, ma, mb, volta) => {
      const dx = b.x - a.x, dz = b.z - a.z, r = ra + rb, q = dx * dx + dz * dz;
      if (q >= r * r || q === 0) return 0;
      const dist = Math.sqrt(q), nx = dx / dist, nz = dz / dist, sobra = r - dist, soma = ma + mb;
      a.x -= nx * sobra * mb / soma; a.z -= nz * sobra * mb / soma; b.x += nx * sobra * ma / soma; b.z += nz * sobra * ma / soma;
      const v = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (v >= 0) return 0;
      const j = -(1 + volta) * v / (1 / ma + 1 / mb);
      a.vx -= j * nx / ma; a.vz -= j * nz / ma; b.vx += j * nx / mb; b.vz += j * nz / mb;
      return -v;
    };
    let n = 0, parado = 0;
    for (; n < 620; n++) {
      if (n % 2 === 0) {
        const q = new Float32Array(POR_QUADRO); q[0] = bola.x; q[1] = bola.z; q[2] = bola.y;
        pinos.forEach((p, i) => { q[3 + i * 4] = p.x; q[4 + i * 4] = p.z; q[5 + i * 4] = p.y; q[6 + i * 4] = p.giro });
        quadros.push(q);
      }
      if (!bola.canaleta && bola.z < Z_PINOS - .1) bola.vx += acel * h;
      bola.x += bola.vx * h; bola.z += bola.vz * h;
      if (!bola.canaleta && (bola.x > MEIA || bola.x < -MEIA) && bola.z < Z_FUNDO) {
        bola.canaleta = bola.x > 0 ? 1 : -1; bola.vx = 0; bola.vz *= .85; batidas.push({ t: n * h, x: bola.x, z: bola.z, v: 1, tipo: 'canaleta' });
      }
      if (bola.canaleta) { bola.x += (bola.canaleta * (MEIA + CANALETA / 2 + .03) - bola.x) * .15; bola.y += (-.07 - bola.y) * .15 }
      if (bola.z > Z_FUNDO) { bola.vy -= 9 * h; bola.y += bola.vy * h }
      let mexendo = false;
      for (let i = 0; i < 10; i++) {
        const p = pinos[i]; if (!p.vivo) continue;
        if (!bola.canaleta && bola.z < Z_FUNDO) {
          const v = chocar(bola, p, R_BOLA, R_PINO, 4.2, 1, .45);
          if (v > .1) { derrubar(p); batidas.push({ t: n * h, x: p.x, z: p.z, v, tipo: 'bola' }) }
        }
        for (let k = i + 1; k < 10; k++) {
          const o = pinos[k]; if (!o.vivo) continue;
          // um pino tombando varre mais espaço que um pino em pé
          const v = chocar(p, o, p.caiu ? R_PINO + .03 * p.giro : R_PINO, o.caiu ? R_PINO + .03 * o.giro : R_PINO, 1, 1, .55);
          if (v > .1) { derrubar(p); derrubar(o); if (v > .5) batidas.push({ t: n * h, x: o.x, z: o.z, v, tipo: 'pino' }) }
        }
      }
      for (const p of pinos) {
        if (!p.vivo) continue;
        p.x += p.vx * h; p.z += p.vz * h;
        const freio = p.caiu ? 1 - 1.5 * h : 1 - 9 * h; p.vx *= freio; p.vz *= freio;
        if (p.x > .82 || p.x < -.82) { p.x = p.x > 0 ? .82 : -.82; p.vx *= -.55 }
        if (p.z > Z_FUNDO + .25) { p.z = Z_FUNDO + .25; p.vz *= -.25 }
        if (p.caiu) {
          p.giro = Math.min(1, p.giro + 3.4 * h); p.vy -= 7 * h; p.y += p.vy * h;
          if (p.y < 0) { p.y = 0; p.vy *= -.3 }
          if (p.giro < 1 || p.vx * p.vx + p.vz * p.vz > .05) mexendo = true;
        }
      }
      parado = bola.z > Z_FUNDO + .5 && !mexendo ? parado + 1 : 0;
      if (parado > 24) break;
    }
    let caidos = 0; pinos.forEach((p, i) => { if (p.caiu) caidos |= 1 << i });
    return { quadros, batidas, caidos, dur: n * h, queda: pinos.map(p => [p.ux, p.uz]) };
  }

  const restam = jogadas => jogadas.reduce((m, j) => m & ~j.m, TODOS);
  const acabou = jogadas => jogadas.length >= 2 || restam(jogadas) === 0;
  const notaDe = jogadas => contar(TODOS & ~restam(jogadas)) * 10 + (jogadas.length && restam(jogadas) === 0 ? (jogadas.length === 1 ? 50 : 30) : 0);

  /* ================= ARTE ================= Luz sempre do alto, à direita (a lua). */
  function folha(l, a, f) { const c = document.createElement('canvas'); c.width = l; c.height = a; f(c.getContext('2d')); return c }
  const bolinha = (g, x, y, r, cor) => { g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() };
  function esfera(g, x, y, r, escuro, claro, brilho) {
    g.save(); bolinha(g, x, y, r, escuro); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    bolinha(g, x + r * .22, y - r * .2, r * .95, claro); if (brilho) bolinha(g, x + r * .36, y - r * .38, r * .42, brilho); g.restore();
  }
  function caixa(g, x, y, l, a, r, cor) { r = Math.min(r, l / 2, a / 2); g.fillStyle = cor; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + l, y, x + l, y + a, r); g.arcTo(x + l, y + a, x, y + a, r); g.arcTo(x, y + a, x, y, r); g.arcTo(x, y, x + l, y, r); g.fill() }
  function forma(g, cor, pontos) { g.fillStyle = cor; g.beginPath(); pontos.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill() }
  function texto(g, t, x, y, tam, cor = COR.neve, alinha = 'center', larg = 0) {
    g.font = `${tam}px ${LETRA}`; g.textAlign = alinha; g.textBaseline = 'middle'; g.fillStyle = cor;
    if (larg) { while (g.measureText(t).width > larg && tam > 13) { tam--; g.font = `${tam}px ${LETRA}` } if (g.measureText(t).width > larg) { while (t.length > 2 && g.measureText(t + '…').width > larg) t = t.slice(0, -1); t += '…' } }
    g.fillText(t, x, y);
  }

  let arte;
  function criarArte() {
    if (arte) return arte;
    const rosto = (g, y) => {
      bolinha(g, 84, y - 6, 6.5, COR.tinta); bolinha(g, 118, y - 6, 6.5, COR.tinta); bolinha(g, 86, y - 8, 2, '#fff'); bolinha(g, 120, y - 8, 2, '#fff');
      g.globalAlpha = .45; bolinha(g, 72, y + 11, 8, '#f0606a'); bolinha(g, 129, y + 11, 8, '#f0606a'); g.globalAlpha = 1;
      g.strokeStyle = COR.tinta; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(101, y + 8, 14, .4, 2.7); g.stroke();
    };
    const boneco = folha(200, 320, g => {
      esfera(g, 100, 240, 76, '#c3cfdc', '#f3f1ee', '#fffdf9');
      g.fillStyle = '#d8dfe6'; g.beginPath(); g.ellipse(100, 311, 58, 9, 0, 0, 7); g.fill();
      [214, 246, 276].forEach(y => bolinha(g, 106, y, 7, COR.tinta));
      esfera(g, 100, 132, 55, '#c3cfdc', '#f6f3ef', '#fffdf9'); rosto(g, 132);
      forma(g, '#d9641c', [[98, 126], [100, 144], [58, 144]]); forma(g, '#f58b36', [[98, 126], [100, 136], [58, 144]]);
      caixa(g, 48, 170, 104, 24, 12, '#8f1322'); caixa(g, 60, 170, 92, 15, 8, '#d63345'); forma(g, '#8f1322', [[58, 182], [84, 186], [76, 238], [50, 232]]);
      forma(g, '#8f1322', [[50, 98], [150, 98], [112, 18]]); forma(g, '#d63345', [[82, 98], [150, 98], [112, 18]]);
      caixa(g, 42, 84, 116, 26, 13, '#dcd6d2'); caixa(g, 60, 84, 98, 19, 10, COR.neve); esfera(g, 113, 18, 15, '#dcd6d2', COR.neve);
    });
    const duende = folha(200, 320, g => {
      g.fillStyle = '#5a2417'; g.beginPath(); g.ellipse(72, 306, 32, 12, 0, 0, 7); g.ellipse(130, 306, 32, 12, 0, 0, 7); g.fill();
      g.fillStyle = '#0a4a34'; g.beginPath(); g.moveTo(66, 168); g.quadraticCurveTo(20, 270, 30, 296); g.quadraticCurveTo(100, 316, 170, 296); g.quadraticCurveTo(180, 270, 134, 168); g.fill();
      g.fillStyle = '#1a8a62'; g.beginPath(); g.moveTo(92, 168); g.quadraticCurveTo(64, 270, 76, 303); g.quadraticCurveTo(130, 308, 170, 296); g.quadraticCurveTo(180, 270, 134, 168); g.fill();
      forma(g, '#5a2417', [[36, 236], [166, 236], [171, 262], [30, 262]]); caixa(g, 84, 232, 36, 34, 6, '#d99a24'); caixa(g, 93, 241, 18, 16, 3, '#5a2417');
      forma(g, '#c98562', [[54, 122], [16, 104], [50, 152]]); forma(g, '#f3bb94', [[146, 122], [184, 104], [150, 152]]);
      esfera(g, 100, 134, 53, '#d39270', '#f6c39d', '#fbd3b3'); rosto(g, 134); bolinha(g, 101, 140, 9, '#e58b6c');
      forma(g, COR.ouro, [[52, 172], [76, 196], [100, 178], [124, 196], [148, 172], [100, 164]]);
      g.fillStyle = '#0a4a34'; g.beginPath(); g.moveTo(46, 100); g.quadraticCurveTo(60, 30, 128, 14); g.quadraticCurveTo(142, 60, 154, 100); g.fill();
      g.fillStyle = '#1a8a62'; g.beginPath(); g.moveTo(84, 100); g.quadraticCurveTo(92, 40, 128, 14); g.quadraticCurveTo(142, 60, 154, 100); g.fill();
      caixa(g, 42, 86, 116, 24, 12, '#d99a24'); caixa(g, 60, 86, 98, 17, 9, COR.ouro); esfera(g, 130, 15, 14, '#8f1322', '#d63345');
    });
    const pinheiro = folha(200, 300, g => {
      caixa(g, 86, 250, 28, 46, 4, '#4a1d12');
      [[250, 92, 104], [186, 74, 90], [126, 54, 84]].forEach(([y, m, a]) => {
        forma(g, '#093827', [[100 - m, y], [100 + m, y], [100, y - a]]); forma(g, '#12694a', [[100 - m * .1, y], [100 + m, y], [100, y - a]]);
        forma(g, '#fff8ef', [[100, y - a], [100 + m * .52, y - a * .48], [100 + m * .24, y - a * .55], [100 + m * .04, y - a * .4], [100 - m * .16, y - a * .56], [100 - m * .34, y - a * .52]]);
      });
    });
    const bolas = TIMES.map(t => folha(240, 240, g => {
      const e = g.createRadialGradient(150, 82, 10, 120, 120, 118); e.addColorStop(0, t.luz); e.addColorStop(.5, t.cor); e.addColorStop(1, t.escuro);
      g.fillStyle = e; g.beginPath(); g.arc(120, 120, 116, 0, 7); g.fill();
    }));
    return arte = { pinos: [boneco, duende], pinheiro, bolas };
  }

  function desenharBola(g, x, y, r, time, giro) {
    const a = criarArte(); g.save(); g.translate(x, y); g.drawImage(a.bolas[time], -r, -r, r * 2, r * 2);
    g.beginPath(); g.arc(0, 0, r * .97, 0, 7); g.clip(); g.lineWidth = r * .15; g.strokeStyle = COR.ouro;
    for (let i = 0; i < 3; i++) { // faixas douradas girando
      const f = giro + i * 2.0944, c = Math.cos(f), s = Math.sin(f); if (c < -.1) continue;
      const w = r * Math.sqrt(Math.max(.02, 1 - s * s)); g.globalAlpha = limitar(c * 2.5, 0, 1);
      g.beginPath(); g.ellipse(0, s * r, w, w * .24, 0, 0, Math.PI); g.stroke();
      for (let k = -1; k <= 1; k++) bolinha(g, k * w * .58, s * r + w * .24 * Math.sqrt(1 - k * k * .33) - r * .22, r * .065, COR.neve);
    }
    g.globalAlpha = .75; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(r * .4, -r * .46, r * .2, r * .1, .7, 0, 7); g.fill(); g.restore();
  }

  function fundo(l, a, H) { // céu, lua, morros e chão: desenhado uma vez por tamanho
    return folha(Math.ceil(l * 1.5), Math.ceil(a * 1.5), g => {
      g.scale(1.5, 1.5); const c = g.createLinearGradient(0, 0, 0, H); c.addColorStop(0, '#5c0a18'); c.addColorStop(1, '#c8343a'); g.fillStyle = c; g.fillRect(0, 0, l, H + 2);
      const r = Math.min(l, a) * .085; g.globalAlpha = .16; bolinha(g, l * .84, H * .56, r * 1.7, '#ffe9b8'); g.globalAlpha = 1; bolinha(g, l * .84, H * .56, r, '#ffe9b8');
      for (let i = 0; i < 40; i++) { g.globalAlpha = .35 + i % 3 * .2; bolinha(g, i * 97.3 % l, i * 53.7 % H, 1 + i % 3 * .5, COR.neve) } g.globalAlpha = 1;
      const morro = (cor, base, alto, f) => { g.fillStyle = cor; g.beginPath(); g.moveTo(0, a); for (let x = 0; x <= l + 8; x += 8) g.lineTo(x, base - alto * (.5 + .5 * Math.sin(x / l * 5 + f))); g.lineTo(l + 8, a); g.fill() };
      morro('#9c2233', H + 4, H * .34, 1); morro('#dba9a6', H + 8, H * .18, 3.4);
      const n = g.createLinearGradient(0, H, 0, a); n.addColorStop(0, '#ecd3cd'); n.addColorStop(.35, '#fff3e8'); n.addColorStop(1, '#fffaf3'); g.fillStyle = n; g.fillRect(0, H + 4, l, a);
    });
  }

  /* ================= PISTA (uma vista em perspectiva dentro de um retângulo) ================= */
  // tipo 'lancador': vê a pista inteira e se aproxima com a bola. 'plateia': já fica perto dos pinos.
  function criarVista(time) {
    let img, chave = '', aprox = 0; const graos = [], festa = []; let tremor = 0, letreiro = null;
    const v = { ultimo: null };
    v.letreiro = (t, sub, cor) => { letreiro = { t, sub, cor, i: 0 } };
    v.confete = (l, a, n) => { for (let i = 0; i < n; i++) festa.push({ x: Math.random() * l, y: -Math.random() * a * .4, vx: (Math.random() - .5) * 60, vy: 130 + Math.random() * 200, r: Math.random() * 6, w: 4 + Math.random() * 6, v: 2.8, cor: [COR.ouro, COR.claro, COR.neve, '#4fc08f'][i % 4] }) };
    v.limpar = () => { letreiro = null };
    const neve = (x, y, z, n, forca) => { for (let i = 0; i < n && graos.length < 110; i++) graos.push({ x, y, z, vx: (Math.random() - .5) * forca, vy: Math.random() * forca * .8, vz: (Math.random() - .3) * forca * .5, v: .5 + Math.random() * .4, r: .012 + Math.random() * .022 }) };

    v.desenhar = (g, r, tipo, pista, agora, dt, som) => {
      const A = criarArte(), { x: X, y: Y, l, a } = r, H = a * (tipo === 'plateia' ? .26 : .25);
      if (chave !== l + 'x' + a + tipo) { chave = l + 'x' + a + tipo; img = fundo(l, a, H); aprox = 0 }
      const j = pista.jogadas[pista.jogadas.length - 1], t = j ? agora - j.ini : 1e9, rolando = j && t < j.sim.dur, varrendo = j && !rolando && t < j.sim.dur + .8;
      let quadro = null, bz = 0;
      if (rolando) { const q = Math.min(j.sim.quadros.length - 1, Math.max(0, Math.floor(t * 60))); quadro = j.sim.quadros[q]; bz = quadro[1] }
      const querer = rolando ? suave(bz / 4.6) : varrendo ? 1 : 0; aprox += (querer - aprox) * Math.min(1, dt * (rolando ? 9 : 4));
      const cam = tipo === 'plateia' ? { z: 1.3, f: Math.min(l * .5 / .82 * 3.9, a * 1.25), h: 1.2 } : { z: mistura(-2.6, 1.5, aprox), f: Math.min(l * 2, a * 1.3), h: 0 };
      if (!cam.h) cam.h = mistura(a * .58 * 2.6 / cam.f, 1.15, aprox);
      tremor = Math.max(0, tremor - dt * 3); const cx = l / 2 + Math.sin(agora * 70) * tremor * 5;
      const P = (x, y, z) => { const s = cam.f / Math.max(.25, z - cam.z); return [cx + x * s, H + (cam.h - y) * s, s] };
      const perto = cam.z + cam.f * cam.h / (a - H) * .92; // z que cai na borda de baixo
      const faixa = (x1, x2, z1, z2, cor, y = 0) => { z1 = Math.max(z1, perto); if (z2 <= z1) return; const p = P(x1, y, z1), q = P(x2, y, z1), u = P(x2, y, z2), w = P(x1, y, z2); g.fillStyle = cor; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.lineTo(u[0], u[1]); g.lineTo(w[0], w[1]); g.fill() };

      g.save(); g.beginPath(); g.rect(X, Y, l, a); g.clip(); g.translate(X, Y); g.drawImage(img, 0, 0, l, a);
      for (const [x, z, tam] of [[-2.3, 8.6, 2], [2.5, 8.2, 2.2], [-1.5, 7.6, 1.6], [1.55, 7.4, 1.5], [-2, 6, 1.5], [2.05, 5.6, 1.6], [-1.75, 4, 1.3], [1.8, 3.4, 1.35]]) {
        if (z < perto + .3) continue; const p = P(x, 0, z), al = tam * p[2]; g.fillStyle = '#d9b9b8'; g.beginPath(); g.ellipse(p[0] - al * .12, p[1], al * .3, al * .05, 0, 0, 7); g.fill(); g.drawImage(A.pinheiro, p[0] - al / 3, p[1] - al, al * 2 / 3, al);
      }
      chale(g, P, time, agora, pista.brilho || 0);

      /* gelo, canaletas e trilhos de bengala doce */
      const topo = P(0, 0, Z_FUNDO)[1], gelo = g.createLinearGradient(0, topo, 0, a); gelo.addColorStop(0, '#a9d6de'); gelo.addColorStop(.4, '#d9f0f1'); gelo.addColorStop(1, '#f4fbf8');
      const borda = MEIA + CANALETA;
      faixa(-borda - .17, borda + .06, perto, Z_FUNDO, '#d5b3b3'); faixa(-borda, borda, perto, Z_FUNDO, '#1d5563');
      faixa(-borda + .03, -MEIA - .05, perto, Z_FUNDO, '#37808f'); faixa(MEIA + .05, borda - .03, perto, Z_FUNDO, '#37808f'); faixa(-MEIA, MEIA, perto, Z_FUNDO, gelo);
      for (let i = -2; i <= 2; i++) faixa(i * .183 - .004, i * .183 + .004, perto, Z_FUNDO, '#9accd6');
      faixa(-.46, -.3, perto, Z_FUNDO, '#ffffff55'); faixa(.1, .16, perto, Z_FUNDO, '#ffffff66');
      if (tipo === 'lancador') for (let i = -2; i <= 2; i++) { const z = 2.7 - Math.abs(i) * .22; if (z < perto) continue; const p = P(i * .183, 0, z + .3), q = P(i * .183 - .045, 0, z), u = P(i * .183 + .045, 0, z); forma(g, '#e0a12c', [p, q, u]) }
      for (let k = 0; k < 24; k++) { const z = -1.8 + k * .35; if (z > Z_FUNDO) break; for (const s of [-1, 1]) { faixa(s * borda - .035, s * borda + .035, z, Math.min(Z_FUNDO, z + .355), k % 2 ? COR.neve : COR.claro, .05) } }

      /* pinos e bola, do fundo para a frente */
      const antes = j && (rolando || varrendo) ? j.antes : restam(pista.jogadas), coisas = [], fim = j && j.sim.quadros[j.sim.quadros.length - 1];
      for (let i = 0; i < 10; i++) {
        if (!(antes >> i & 1)) continue; const q = quadro || (varrendo && fim), caiu = j && j.m >> i & 1;
        if (!q || (varrendo && !caiu)) { coisas.push({ z: LUGAR[i].z, x: LUGAR[i].x, y: 0, giro: 0, u: [0, 1], op: 1 }); continue }
        const op = varrendo ? 1 - suave((t - j.sim.dur) / .5) : 1; if (op > .02) coisas.push({ z: q[4 + i * 4], x: q[3 + i * 4], y: q[5 + i * 4], giro: q[6 + i * 4], u: j.sim.queda[i], op });
      }
      if (quadro && quadro[2] > -.8) coisas.push({ bola: 1, x: quadro[0], z: quadro[1], y: quadro[2] });
      coisas.sort((p, q) => q.z - p.z);
      for (const c of coisas) if (!c.bola && c.giro < .4 && c.y < .02) { const p = P(c.x, 0, c.z), al = .5 * p[2]; g.globalAlpha = .16 * c.op; g.save(); g.translate(p[0], p[1]); g.scale(1, -.45); g.drawImage(A.pinos[time], -al * .31, -al, al * .62, al); g.restore(); g.globalAlpha = 1 }
      for (const c of coisas) {
        const p = P(c.x, 0, c.z);
        if (c.bola) {
          let bx = p[0], by = P(c.x, c.y + R_BOLA, c.z)[1], br = R_BOLA * 1.08 * p[2];
          if (tipo === 'lancador' && pista.mao && t < .3) { const k = suave(t / .3); bx = mistura(pista.mao.x - X, bx, k); by = mistura(pista.mao.y - Y, by, k); br = mistura(pista.mao.r, br, k) }
          if (c.z > Z_FUNDO) { g.globalAlpha = limitar(1 - (c.z - Z_FUNDO) * 2.2, 0, 1) }
          g.fillStyle = '#0d3a4633'; g.beginPath(); g.ellipse(bx - br * .35, by + br * .92, br * 1.1, br * .3, 0, 0, 7); g.fill();
          desenharBola(g, bx, by, br, time, c.z * 3.2); g.globalAlpha = 1; continue;
        }
        const ang = c.giro * Math.PI / 2, base = P(c.x, c.y, c.z), alt = .5, s = Math.sin(ang), ponta = P(c.x + alt * s * c.u[0], c.y + alt * Math.cos(ang) + s * .06, c.z + alt * s * c.u[1]);
        const dx = ponta[0] - base[0], dy = ponta[1] - base[1], comp = Math.max(alt * base[2] * .5, Math.sqrt(dx * dx + dy * dy)), larg = .31 * base[2];
        g.globalAlpha = c.op * .22; g.fillStyle = '#0d3a46'; g.beginPath(); g.ellipse(p[0] - larg * .25, p[1], larg * .5, larg * .14, 0, 0, 7); g.fill();
        g.globalAlpha = c.op; g.save(); g.translate(base[0], base[1]); g.rotate(c.giro > .01 ? Math.atan2(dx, -dy) : 0); g.drawImage(A.pinos[time], -larg / 2, -comp, larg, comp); g.restore(); g.globalAlpha = 1;
      }

      /* batidas: som, neve e tremor no instante certo */
      if (rolando) {
        if (v.ultimo !== j) { v.ultimo = j; j.lidas = 0; while (j.sim.batidas[j.lidas] && j.sim.batidas[j.lidas].t < t - .25) j.lidas++ }
        let b; while ((b = j.sim.batidas[j.lidas]) && b.t <= t) { j.lidas++; neve(b.x, b.tipo === 'canaleta' ? 0 : .2, b.z, b.tipo === 'bola' ? 9 : 4, 1 + b.v * .35); if (b.tipo === 'bola') tremor = Math.min(1, tremor + .4); som && som(b) }
        if (bz < Z_PINOS && quadro[2] >= -.1 && Math.random() < dt * 45) neve(quadro[0], .02, bz - .1, 1, .7);
      }
      g.fillStyle = COR.neve;
      for (let i = graos.length - 1; i >= 0; i--) { const p = graos[i]; p.v -= dt; if (p.v <= 0) { graos[i] = graos[graos.length - 1]; graos.pop(); continue } p.vy -= 3.4 * dt; p.x += p.vx * dt; p.y = Math.max(0, p.y + p.vy * dt); p.z += p.vz * dt; if (p.z < perto) continue; const q = P(p.x, p.y, p.z); g.globalAlpha = limitar(p.v * 3, 0, 1); g.beginPath(); g.arc(q[0], q[1], p.r * q[2], 0, 7); g.fill() } g.globalAlpha = 1;

      if (pista.mira) { // seta que mostra para onde vai
        const alvo = pista.mira.d * ALCANCE, c = pista.mira.e * .62; for (let k = 1; k <= 7; k++) { const u = k / 7.5, z = Z_PINOS * u; if (z < perto) continue; const x = (alvo - c) * u + c * u * u, p = P(x, .02, z), s = p[2] * .07; g.globalAlpha = .9 - u * .5; forma(g, '#d6452f', [[p[0], p[1] - s * .7], [p[0] + s, p[1] + s * .5], [p[0], p[1] + s * .1], [p[0] - s, p[1] + s * .5]]) } g.globalAlpha = 1;
      }
      for (let i = festa.length - 1; i >= 0; i--) { const p = festa[i]; p.v -= dt; if (p.v <= 0 || p.y > a) { festa[i] = festa[festa.length - 1]; festa.pop(); continue } p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 7; g.fillStyle = p.cor; g.fillRect(p.x - p.w / 2, p.y, p.w, p.w * 1.5 * Math.abs(Math.sin(p.r)) + 1) }
      if (letreiro) {
        letreiro.i += dt; const L = letreiro, e = L.i < .2 ? mistura(.3, 1.12, L.i / .2) : L.i < .32 ? mistura(1.12, 1, (L.i - .2) / .12) : 1, tam = Math.min(l * .2, a * .15), y = a * .61;
        g.globalAlpha = limitar((2.3 - L.i) * 4, 0, 1); g.save(); g.translate(l / 2, y); g.scale(e, e); g.rotate(-.05); caixa(g, -l * .46, -tam * .72, l * .92, tam * (L.sub ? 1.95 : 1.45), tam * .3, COR.tinta); caixa(g, -l * .46, -tam * .78, l * .92, tam * (L.sub ? 1.9 : 1.4), tam * .3, L.cor || TIMES[time].cor);
        texto(g, L.t, 0, 0, tam, COR.ouro, 'center', l * .84); if (L.sub) texto(g, L.sub, 0, tam * .72, Math.max(14, tam * .36), COR.neve, 'center', l * .84); g.restore(); g.globalAlpha = 1; if (L.i > 2.3) letreiro = null;
      }
      g.restore();
    };
    return v;
  }

  function chale(g, P, time, agora, brilho) { // casinha atrás dos pinos
    const T = TIMES[time], z = Z_FUNDO + .15, q = (x, y) => P(x, y, z), quad = (cor, x1, y1, x2, y2) => forma(g, cor, [q(x1, y1), q(x2, y1), q(x2, y2), q(x1, y2)]), s = q(0, 0)[2];
    quad('#5a2417', -1.12, 0, 1.12, 1.02); quad('#7c3622', -.95, 0, 1.12, 1.02);
    for (let i = 1; i < 6; i++) quad('#5a2417', -1.12, i * .17, 1.12, i * .17 + .012);
    forma(g, '#6b2b1d', [q(-1.2, 1), q(1.2, 1), q(0, 1.78)]); forma(g, '#7c3622', [q(-.2, 1), q(1.2, 1), q(0, 1.78)]);
    quad('#2c0a0c', -.8, 0, .8, .86); quad('#451216', -.72, 0, .8, .8);
    const b = q(0, .4), luz = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], s * .8); luz.addColorStop(0, brilho ? '#ffc94dcc' : '#ffb34a88'); luz.addColorStop(1, '#ffb34a00'); g.fillStyle = luz; g.fillRect(q(-.8, 0)[0], q(0, .86)[1], s * 1.6, s * .86);
    // telhado de neve
    forma(g, '#d8c3c4', [q(-1.36, .93), q(-1.2, .86), q(0, 1.62), q(1.2, .86), q(1.36, .93), q(0, 1.9)]); forma(g, COR.neve, [q(-1.36, .97), q(-1.24, .93), q(0, 1.7), q(1.24, .89), q(1.36, .95), q(0, 1.96)]);
    g.fillStyle = COR.neve; for (const [x, y, r] of [[-1.24, .93, .08], [-1, 1.09, .06], [1.24, .92, .09], [.98, 1.08, .065]]) { const p = q(x, y); g.beginPath(); g.arc(p[0], p[1], r * s, 0, 7); g.fill() }
    const p = q(0, 1.24); caixa(g, p[0] - s * .42, p[1] - s * .15, s * .84, s * .3, s * .07, T.escuro); caixa(g, p[0] - s * .4, p[1] - s * .14, s * .8, s * .26, s * .06, T.cor); if (s * .17 >= 9) texto(g, T.nome, p[0], p[1], s * .18, COR.neve);
    for (let i = 0; i <= 10; i++) { const u = i / 10, c = q(-1.05 + 2.1 * u, .98 - .1 * Math.sin(u * Math.PI * 5) ** 2), acesa = (Math.floor(agora * 2.5) + i) % 3 !== 0; bolinha(g, c[0], c[1], s * .035, acesa ? [COR.ouro, '#ff6b6b', '#7fe0b4'][i % 3] : '#8a5a3a') }
  }

  function placa(g, x, y, l, a, time, nome, pista, agora) { // nome, pontos do duelo e as duas bolas
    const T = TIMES[time], feitas = pista.jogadas.filter(j => agora - j.ini >= j.sim.dur); caixa(g, x, y + 3, l, a, a * .28, '#33110f88'); caixa(g, x, y, l, a, a * .28, T.escuro); caixa(g, x, y, l, a * .92, a * .28, T.cor);
    const k = a * .56, lx = x + l - k * 2 - a * .4;
    texto(g, nome, x + a * .28, y + a * .47, a * .48, COR.neve, 'left', lx - x - a * .4);
    for (let i = 0; i < 2; i++) {
      caixa(g, lx + i * (k + a * .12), y + a * .18, k, k, k * .25, i < feitas.length ? COR.neve : '#0003'); const j = feitas[i]; if (!j) continue; const n = contar(j.m), limpou = (j.antes & ~j.m) === 0;
      texto(g, limpou ? (i ? '/' : 'X') : n ? String(n) : '–', lx + i * (k + a * .12) + k / 2, y + a * .18 + k * .53, k * .74, T.escuro);
    }
  }
  function mapaPinos(g, x, y, d, emPe, time) { for (let i = 0; i < 10; i++) { const p = LUGAR[i], px = x + p.x / .3 * d, py = y - (p.z - Z_PINOS) / .26 * d * .88; bolinha(g, px, py, d * .38, emPe >> i & 1 ? COR.neve : '#0003'); if (emPe >> i & 1) bolinha(g, px, py, d * .2, TIMES[time].luz) } }

  const ICONE = { // desenhos da torcida, em caixa 48x48
    palma: g => { g.save(); for (const s of [-1, 1]) { g.save(); g.translate(24 + s * 8, 26); g.rotate(s * .32); caixa(g, -8, -13, 16, 24, 8, s < 0 ? '#8f1322' : '#d63345'); caixa(g, s < 0 ? 4 : -10, -4, 6, 13, 3, s < 0 ? '#8f1322' : '#d63345'); caixa(g, -9, 9, 18, 7, 3, COR.neve); g.restore() } g.strokeStyle = COR.ouro; g.lineWidth = 3; g.lineCap = 'round'; for (const [a, b, c, d] of [[24, 8, 24, 2], [13, 9, 9, 4], [35, 9, 39, 4]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke() } g.restore() },
    sino: g => { bolinha(g, 24, 39, 5, '#8a5a10'); g.fillStyle = '#d99a24'; g.beginPath(); g.moveTo(8, 36); g.quadraticCurveTo(14, 30, 14, 20); g.quadraticCurveTo(15, 8, 24, 8); g.quadraticCurveTo(33, 8, 34, 20); g.quadraticCurveTo(34, 30, 40, 36); g.fill(); g.fillStyle = COR.ouro; g.beginPath(); g.moveTo(20, 36); g.quadraticCurveTo(21, 12, 26, 8); g.quadraticCurveTo(33, 10, 34, 20); g.quadraticCurveTo(34, 30, 40, 36); g.fill(); caixa(g, 16, 5, 16, 7, 3, '#d63345') },
    estrela: g => { const p = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 9 : 20, a = i * Math.PI / 5 - Math.PI / 2; return [24 + r * Math.cos(a), 25 + r * Math.sin(a)] }); forma(g, '#d99a24', p); forma(g, COR.ouro, [p[0], p[1], p[2], p[3], p[4], [24, 25]]) }
  };
  const TORCIDA = [['palma', 'Palmas'], ['sino', 'Ho ho ho'], ['estrela', 'Arrasa!']];

  /* ================= GESTO =================
     Android e iPhone discordam no sinal de acceleration, então a força usa só o tamanho do vetor.
     Direção e efeito vêm de deviceorientation (graus nos dois); rotationRate é a reserva. */
  function criarGesto(ctx, podeSegurar, podeLancar, lancar, area) {
    const iphone = typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
    const G = { sensor: false, segurando: false, forca: 0, mira: { d: 0, e: 0 }, dica: 0 };
    let R = null, R0 = null, grav = null, ultimaOri = 0, ultimaMov = 0, giros = [], guinada = 0, pico = 0, picoEm = 0, suaveA = 0, pontos = [], dedo = null;
    const matriz = (al, be, ga) => {
      const k = Math.PI / 180, a = Math.sin(al * k), A = Math.cos(al * k), b = Math.sin(be * k), B = Math.cos(be * k), c = Math.sin(ga * k), C = Math.cos(ga * k);
      return [[A * C - a * b * c, -B * a, A * c + C * a * b], [C * a + A * b * c, A * B, a * c - A * C * b], [-B * c, b, B * C]];
    };
    // rumo do lançamento: o topo do celular visto de cima ou, se ele está quase em pé, as costas (sem depender da torção)
    const rumo = m => { const x = m[0][1], y = m[1][1]; return (x * x + y * y > .18 ? Math.atan2(x, y) : Math.atan2(-m[0][2], -m[1][2])) * 180 / Math.PI };
    ctx.evento(window, 'deviceorientation', e => {
      if (e.beta == null || e.gamma == null) return; const N = matriz(e.alpha || 0, e.beta, e.gamma), agora = performance.now(); ultimaOri = agora;
      if (R && G.segurando) {
        let z = 0, y = 0; for (let k = 0; k < 3; k++) { z += N[1][k] * R[0][k] - N[0][k] * R[1][k]; y += R[k][0] * N[k][2] - R[k][2] * N[k][0] }
        guinada -= z / 2 * 57.3; giros.push([agora, y / 2 * 57.3]);
      }
      R = N; if (G.segurando && !R0) R0 = N;
    });
    ctx.evento(window, 'devicemotion', e => {
      const a = e.acceleration, i = e.accelerationIncludingGravity, agora = performance.now(), dt = Math.min(.1, (agora - ultimaMov) / 1000); let m = null;
      if (i && i.x != null) { const f = grav ? Math.min(1, dt * (G.segurando ? .8 : 4)) : 1; grav = grav || { x: 0, y: 0, z: 0 }; for (const k of 'xyz') grav[k] += (i[k] - grav[k]) * f }
      if (a && a.x != null) m = Math.hypot(a.x, a.y, a.z); else if (i && i.x != null) m = Math.hypot(i.x - grav.x, i.y - grav.y, i.z - grav.z);
      if (m == null || !isFinite(m)) return; ultimaMov = agora; G.sensor = true; if (!G.segurando) return;
      const w = e.rotationRate;
      if (w && w.alpha != null && grav && agora - ultimaOri > 400) { // sem orientação: soma o giro em torno da vertical
        const n = Math.hypot(grav.x, grav.y, grav.z) || 1, s = iphone ? -1 : 1; guinada -= s * (w.alpha * grav.x + w.beta * grav.y + w.gamma * grav.z) / n * dt; giros.push([agora, w.beta * dt]);
      }
      suaveA += (m - suaveA) * .6; if (suaveA > pico) { pico = suaveA; picoEm = agora }
      G.forca = forcaDe(pico); G.mira = miraDoBraco();
      if (pico > 9 && agora - picoEm > 1200 && suaveA < 3) soltar(); // esqueceu de soltar
    });
    const forcaDe = p => limitar(Math.sqrt(limitar((p - 2.5) / 20, 0, 1)), .15, 1);
    function miraDoBraco() {
      let g = guinada; if (R && R0 && performance.now() - ultimaOri < 400) g = ((rumo(R) - rumo(R0) + 450) % 180) - 90; // o braço pode passar da vertical: só vale a diferença menor que 90 graus
      const agora = performance.now(), t = giros.filter(x => agora - x[0] < 600).reduce((s, x) => s + x[1], 0);
      const folga = (v, livre, max) => Math.sign(v) * limitar((Math.abs(v) - livre) / max, 0, 1); return { d: folga(g, 3, 34), e: folga(t, 10, 60) };
    }
    function miraDoDedo() {
      const p = pontos[0], q = pontos[pontos.length - 1], dx = q.x - p.x, dy = p.y - q.y, comp = Math.hypot(dx, dy) || 1; let barriga = 0;
      for (const o of pontos) { const s = ((o.x - p.x) * dy + (o.y - p.y) * dx) / comp; if (Math.abs(s) > Math.abs(barriga)) barriga = s }
      const ang = Math.atan2(dx, Math.max(1, dy)) * 57.3, curva = barriga / comp, rec = pontos.filter(o => q.t - o.t < 140)[0] || p, vel = Math.hypot(q.x - rec.x, q.y - rec.y) / Math.max(16, q.t - rec.t);
      return { sobe: dy, d: Math.sign(ang) * limitar((Math.abs(ang) - 1) / 27, 0, 1), e: Math.abs(curva) < .035 ? 0 : limitar(-curva * 4, -1, 1), f: limitar(.22 + vel * .38, .2, 1) };
    }
    function soltar() {
      if (!G.segurando) return; G.segurando = false; dedo = null; const t = miraDoDedo(), braco = miraDoBraco(), f = forcaDe(pico); G.forca = 0; if (!podeLancar()) return;
      if (G.sensor && pico >= 7) lancar(braco.d, f, braco.e); else if (t.sobe > 45) lancar(t.d, t.f, t.e); else if (G.sensor && pico >= 3.2) lancar(braco.d, f, braco.e);
      else { G.dica = performance.now(); ctx.som('erro') }
    }
    ctx.evento(area, 'pointerdown', e => {
      if (e.target.closest('button') || dedo !== null || !podeSegurar()) return; dedo = e.pointerId; try { area.setPointerCapture(dedo) } catch {}
      Object.assign(G, { segurando: true, forca: 0, dica: 0, mira: { d: 0, e: 0 } }); R0 = performance.now() - ultimaOri < 400 ? R : null; guinada = pico = suaveA = 0; giros = []; pontos = [{ x: e.clientX, y: e.clientY, t: performance.now() }]; ctx.som('toque'); ctx.vibrar(20);
    });
    ctx.evento(area, 'pointermove', e => { if (e.pointerId !== dedo) return; pontos.push({ x: e.clientX, y: e.clientY, t: performance.now() }); const t = miraDoDedo(); if (t.sobe > 45 && pico < 7) { G.mira = t; G.forca = t.f } });
    ctx.evento(area, 'pointerup', e => e.pointerId === dedo && soltar()); ctx.evento(area, 'pointercancel', e => e.pointerId === dedo && soltar());
    return G;
  }

  /* ================= JUIZ (só no dono): fila, tempo e resultado oficial ================= */
  const LIMITE = 20;
  function criarJuiz(ctx, T, publicar) {
    const solo = ctx.solo, E = { v: 0, dono: ctx.eu.uid, fila: [], i: -1, rodadas: 1, fase: 'prepara', fim: 0, j: [[], []], fecha: [false, false], pts: {} }, visto = {}, faltas = {}; let ausente = [false, false], inicio = 0;
    // todo celular manda sinal de vida; quem some por 7 s (caiu, tela apagada) é pulado até voltar
    const vivo = p => !!p && p.on && (p.uid === ctx.eu.uid || T() - (visto[p.uid] ?? -99) < 7);
    const pessoas = t => ctx.jogadores().filter(p => p.on && p.time === t).map(p => p.uid), ligado = u => vivo(ctx.jogadores().find(x => x.uid === u));
    const embaralhar = v => { for (let i = v.length - 1; i > 0; i--) { const k = Math.floor(ctx.aleatorio() * (i + 1)); [v[i], v[k]] = [v[k], v[i]] } return v };
    function montarFila() {
      if (solo) { E.rodadas = 5; for (let r = 0; r < 5; r++) E.fila.push({ u: ctx.eu.time ? [null, ctx.eu.uid] : [ctx.eu.uid, null], r }); return }
      const g = [embaralhar(pessoas(0)), embaralhar(pessoas(1))], n = Math.max(g[0].length, g[1].length); E.rodadas = limitar(Math.floor((ctx.restante() - 5) / (n * 27)), 1, 3);
      // time menor: cada um joga no máximo duas vezes por rodada (vale a melhor); depois disso a pista fica vazia
      for (let r = 0; r < E.rodadas; r++) for (let i = 0; i < n; i++) E.fila.push({ u: g.map(v => i < v.length * 2 ? v[i % v.length] : null), r });
    }
    function encaixar() { // quem chegou tarde, ou caiu e voltou sem jogar, entra na rodada atual
      if (solo) return; const atual = E.fila[Math.max(0, E.i)], r = atual ? atual.r : 0;
      for (const p of ctx.jogadores()) {
        if (!vivo(p) || faltas[p.uid] > 1 || (E.pts[p.uid] && E.pts[p.uid][r] != null) || E.fila.some((d, i) => i >= E.i && d.r === r && d.u[p.time] === p.uid)) continue;
        const vaga = E.fila.find((d, i) => i > E.i && d.r === r && (!d.u[p.time] || !ligado(d.u[p.time])));
        if (vaga) vaga.u[p.time] = p.uid; else { let k = E.fila.length; while (k > E.i + 1 && E.fila[k - 1].r > r) k--; const u = [null, null]; u[p.time] = p.uid; E.fila.splice(k, 0, { u, r }) }
      }
    }
    function proximo() {
      encaixar(); E.i++; while (E.fila[E.i] && !E.fila[E.i].u.some(u => u && ligado(u))) E.i++;
      E.j = [[], []]; const d = E.fila[E.i]; if (!d || ctx.restante() < 13) { E.fase = 'fim'; E.fim = T(); return publicar(E) }
      d.u = d.u.map(u => u && ligado(u) ? u : null); E.fecha = d.u.map(u => !u); ausente = [false, false]; inicio = T(); E.fase = 'prepara'; E.fim = T() + (solo ? 1 : 3.5); publicar(E);
    }
    const feito = k => { const j = E.j[k], u = j[j.length - 1]; return (E.fecha[k] || acabou(j)) && (!u || T() >= u.t + u.dur + 1.4) }; // dá tempo de ver o letreiro
    return {
      E, presente(uid) { visto[uid] = T() }, comecar() { ctx.jogadores().forEach(p => { if (p.on) visto[p.uid] = T() }); montarFila(); proximo() },
      lancar(uid, m) {
        const d = E.fila[E.i]; if (!d || E.fase !== 'joga' || m.i !== E.i) return; const k = d.u.indexOf(uid), J = E.j[k];
        if (k < 0 || E.fecha[k] || acabou(J) || m.b !== J.length || T() > E.fim + 1.5) return; const u = J[J.length - 1]; if (u && T() < u.t + u.dur - .4) return;
        const n = v => limitar(Math.round(+v) || 0, -1000, 1000), p = { d: n(m.d), f: Math.max(0, n(m.f)), e: n(m.e) }, s = simular(restam(J), p.d, p.f, p.e);
        J.push({ ...p, m: s.caidos, t: T(), dur: s.dur }); const P = E.pts[uid] = E.pts[uid] || []; P[d.r] = Math.max(P[d.r] || 0, notaDe(J)); publicar(E);
      },
      passo() {
        if (E.i < 0 || E.fase === 'fim') return; const t = T(), d = E.fila[E.i];
        if (E.fase === 'prepara') { if (t >= E.fim) { E.fase = 'joga'; E.fim = t + (solo ? 40 : Math.min(LIMITE, ctx.restante() - 9)); publicar(E) } return }
        if (E.fase === 'joga') {
          // caiu no meio do duelo: a pista fecha e a pessoa volta para a fila uma vez
          if (!solo) d.u.forEach((u, k) => { if (u && !E.fecha[k] && u !== ctx.eu.uid && t > inicio + 2 && !ligado(u)) { E.fecha[k] = ausente[k] = true; faltas[u] = (faltas[u] || 0) + 1; publicar(E) } });
          if (t > E.fim + 1.5 && !E.fecha.every(Boolean)) { E.fecha = [true, true]; publicar(E) }
          if (feito(0) && feito(1)) {
            d.u.forEach((u, k) => { if (u && !ausente[k]) { const P = E.pts[u] = E.pts[u] || []; P[d.r] = P[d.r] || 0 } }); // quem deixou o tempo passar já teve a vez
            E.fase = 'resultado'; E.fim = t + (solo ? .6 : 2.4); publicar(E);
          }
        } else if (t >= E.fim) proximo();
      }
    };
  }

  /* ================= PARTIDA: o que cada tela sabe, sincronizado com o juiz ================= */
  function criarPartida(ctx) {
    const T = () => ctx.duracao - ctx.restante(), agora = () => performance.now() / 1000, nova = () => ({ jogadas: [], brilho: 0 });
    const M = { E: null, pistas: [nova(), nova()], T, agora, vistas: [criarVista(0), criarVista(1)], gritos: [], aoMudar: null, juiz: null };
    let enviado = 0, espera = false, sinal = 0;
    M.pessoa = u => ctx.jogadores().find(p => p.uid === u); M.nome = u => { const p = u && M.pessoa(u); return p ? p.nome : '' };
    M.duelo = () => M.E && M.E.fila[M.E.i]; M.minhaPista = () => { const d = M.duelo(); return d && M.E.fase !== 'fim' ? d.u.indexOf(ctx.eu.uid) : -1 };
    M.ocupada = k => { const j = M.pistas[k].jogadas, u = j[j.length - 1]; return !!u && agora() - u.ini < u.sim.dur + .6 };
    M.total = u => ((M.E && M.E.pts[u]) || []).reduce((a, b) => a + (b || 0), 0);

    function por(k, p, ini, oficial) {
      const J = M.pistas[k].jogadas, antes = restam(J), sim = simular(antes, p.d, p.f, p.e);
      J.push({ d: p.d, f: p.f, e: p.e, antes, sim, m: oficial == null ? sim.caidos : oficial, ini, nasceu: agora(), certo: oficial != null, festejou: agora() - ini > sim.dur }); M.vistas[k].limpar(); if (agora() - ini < .5) ctx.som('arremesso');
    }
    function receber(E) {
      const mudou = !M.E || M.E.i !== E.i, fase = !M.E || mudou || M.E.fase !== E.fase; if (M.E && E.v < M.E.v) return; M.E = E;
      if (mudou) { M.pistas = [nova(), nova()]; M.vistas.forEach(v => v.limpar()) }
      E.j.forEach((lista, k) => {
        const J = M.pistas[k].jogadas; lista.forEach((p, n) => { if (!J[n]) por(k, p, agora() - Math.max(0, T() - p.t), p.m); else { J[n].m = p.m; J[n].certo = true } });
        if (E.fase !== 'joga' && J.length > lista.length) J.length = lista.length;
      });
      if (fase && M.aoMudar) M.aoMudar(mudou);
    }
    function publicar(E) { // no máximo ~4 envios por segundo
      E.v++; receber(JSON.parse(JSON.stringify(E))); if (ctx.solo || espera) return; const ja = () => { espera = false; enviado = Date.now(); ctx.enviar('E', E) }, falta = 250 - (Date.now() - enviado); if (falta <= 0) ja(); else { espera = true; ctx.depois(falta, ja) }
    }
    M.lancar = (k, d, f, e) => { const p = { i: M.E.i, b: M.pistas[k].jogadas.length, d: Math.round(d * 1000), f: Math.round(f * 1000), e: Math.round(e * 1000) }; por(k, p, agora()); if (M.juiz) M.juiz.lancar(ctx.eu.uid, p); else ctx.enviar('L', p) };
    M.gritar = (k, nome, time) => { if (M.gritos.length < 14) M.gritos.push({ k, nome, time, x: Math.random(), i: 0 }) };

    ctx.ouvir('E', E => { if (!ctx.dono && E && Array.isArray(E.fila)) receber(E) });
    ctx.ouvir('L', (p, quem) => { if (!quem || !M.E || p.i !== M.E.i) return; const k = M.duelo() ? M.duelo().u.indexOf(quem.uid) : -1; if (k < 0) return; if (M.pistas[k].jogadas.length === p.b && !acabou(M.pistas[k].jogadas)) por(k, p, agora()); if (M.juiz) M.juiz.lancar(quem.uid, p) });
    ctx.ouvir('torce', (d, quem) => { const p = quem && M.pessoa(quem.uid); if (p && Object.hasOwn(ICONE, d)) M.gritar(d, p.nome, p.time) });
    ctx.ouvir('pede', () => { if (M.juiz && M.juiz.E.i >= 0) publicar(M.juiz.E) });

    ctx.ouvir('aqui', (d, quem) => { if (quem && M.juiz) M.juiz.presente(quem.uid) });
    // o telão bate ponto; se a TV for desligada de repente, os celulares voltam a mostrar a pista em poucos segundos
    let sinalTV = null; ctx.ouvir('tela', () => { sinalTV = agora() });
    M.temTela = () => { if (ctx.solo || !ctx.temTV()) { sinalTV = null; return false } if (sinalTV == null) sinalTV = agora(); return agora() - sinalTV < 6 };

    M.largar = () => {
      if (ctx.tv) { ctx.enviar('tela', 1); ctx.cada(1500, () => ctx.enviar('tela', 1)) }
      if (ctx.dono) { M.juiz = criarJuiz(ctx, T, publicar); M.juiz.comecar(); ctx.cada(120, M.juiz.passo); if (!ctx.solo) ctx.cada(2000, () => publicar(M.juiz.E)) }
      else { ctx.enviar('pede', 1); ctx.cada(2000, () => M.E || ctx.enviar('pede', 1)) }
      ctx.cada(900, () => { // sinal de vida; e jogada minha que o juiz não recebeu (queda rápida da rede): manda de novo
        const k = M.minhaPista(); if (ctx.dono || ctx.tv || !M.E) return; if (k >= 0 || agora() - sinal > 2.4) { sinal = agora(); ctx.enviar('aqui', 1, M.E.dono) } if (k < 0 || M.E.fase !== 'joga') return; const J = M.pistas[k].jogadas, n = J.findIndex(j => !j.certo && agora() - j.nasceu > 1.5); if (n >= 0) ctx.enviar('L', { i: M.E.i, b: n, d: J[n].d, f: J[n].f, e: J[n].e });
      });
    };
    let batidaEm = 0; M.somBatida = b => { const t = agora(); if (b.tipo === 'canaleta') ctx.som('neve'); else if (t - batidaEm > .045) { batidaEm = t; ctx.som('madeira') } };
    // chamada a cada quadro: festa quando a jogada termina
    M.festejar = (l, a, minha) => M.pistas.forEach((p, k) => {
      p.brilho = 0; for (const [n, j] of p.jogadas.entries()) {
        if (j.festejou || agora() - j.ini < j.sim.dur - .15) continue; j.festejou = true; const c = contar(j.m), limpou = (j.antes & ~j.m) === 0, v = M.vistas[k];
        if (limpou) { v.letreiro(n ? 'SPARE!' : 'STRIKE!', n ? '+30 de bônus' : '+50 de bônus', TIMES[k].cor); v.confete(l, a, n ? 45 : 80); ctx.som('vitoria'); if (minha === k) ctx.vibrar([80, 50, 80, 50, 200]) }
        else if (c) { v.letreiro(c + (c === 1 ? ' pino' : ' pinos'), n ? '' : 'Falta mais uma bola', TIMES[k].escuro); ctx.som('ponto'); if (minha === k) ctx.vibrar(60) }
        else { v.letreiro('Quase!', j.sim.batidas.some(b => b.tipo === 'canaleta') ? 'Foi para a canaleta' : 'Passou raspando', COR.tinta); ctx.som('erro') }
      }
    });
    M.desenharGritos = (g, x, y, l, a, tam, dt) => { for (let i = M.gritos.length - 1; i >= 0; i--) { const q = M.gritos[i]; q.i += dt; if (q.i > 2.4) { M.gritos.splice(i, 1); continue } const px = x + l * (.06 + .88 * q.x) + Math.sin(q.i * 4 + q.x * 9) * tam * .3, py = y + a - q.i / 2.4 * a, s = tam / 48 * (q.i < .15 ? .5 + q.i * 3.4 : 1); g.globalAlpha = limitar((2.4 - q.i) * 2, 0, 1); g.save(); g.translate(px, py); g.scale(s, s); bolinha(g, 0, 0, 29, COR.neve); g.translate(-24, -24); ICONE[q.k](g); g.restore(); const f = Math.max(13, tam * .36); g.font = `${f}px ${LETRA}`; const w = g.measureText(q.nome).width + f; caixa(g, px - w / 2, py + tam * .62, w, f * 1.5, f * .7, TIMES[q.time].escuro); texto(g, q.nome, px, py + tam * .62 + f * .78, f); g.globalAlpha = 1 } };
    M.vencedor = () => { const d = M.duelo(), n = M.pistas.map(p => notaDe(p.jogadas)); if (!d.u[0] || !d.u[1]) return { t: M.nome(d.u[0] || d.u[1]) + ' fez ' + Math.max(...n), n }; return { t: n[0] === n[1] ? 'Empate no duelo!' : M.nome(d.u[n[0] > n[1] ? 0 : 1]) + ' venceu o duelo!', n } };
    return M;
  }

  function faixaCentral(g, l, y, tam, linhas) { linhas = linhas.filter(Boolean); const a = tam * (linhas.length > 1 ? 2.5 : 1.6); g.fillStyle = '#33110fe6'; g.fillRect(0, y - a / 2, l, a); g.fillStyle = COR.ouro; g.fillRect(0, y - a / 2, l, 4); g.fillRect(0, y + a / 2 - 4, l, 4); texto(g, linhas[0], l / 2, linhas.length > 1 ? y - tam * .42 : y, tam, COR.ouro, 'center', l * .92); if (linhas[1]) texto(g, linhas[1], l / 2, y + tam * .62, tam * .68, COR.neve, 'center', l * .92) }

  /* ================= CELULAR ================= */
  const ESTILO = `
    .bol-dica{position:absolute;left:16px;right:16px;text-align:center;pointer-events:none;display:grid;gap:6px;justify-items:center;transform:translateY(-100%)}
    .bol-dica b{text-wrap:balance;font:400 23px/1.1 ${LETRA};background:#33110fe6;color:var(--neve);padding:10px 16px;border-radius:16px}
    .bol-dica span{font-size:15px;font-weight:800;line-height:1.2;background:var(--neve);color:var(--tinta);padding:5px 12px;border-radius:99px}
    .bol-dica .bol-firme{background:var(--ouro)}
    .bol-painel{position:absolute;left:0;right:0;bottom:0;background:var(--escuro);padding:10px 14px calc(12px + env(safe-area-inset-bottom));display:grid;gap:8px}
    .bol-painel.bol-cheio{top:0;align-content:start;grid-template-rows:auto minmax(0,1fr) auto}
    .bol-meio{overflow-y:auto;touch-action:pan-y;display:grid;gap:8px;align-content:start}
    .bol-vez{font:400 20px/1.15 ${LETRA};text-align:center;color:var(--ouro)} .bol-vez small{display:block;font:700 14px/1.3 Nunito,system-ui,sans-serif;color:var(--neve)}
    .bol-torce{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px} .bol-torce button{min-height:62px;padding:4px;font-size:14px;line-height:1.1;display:grid;justify-items:center;align-content:center;color:var(--tinta)} .bol-torce canvas{width:34px;height:34px}
    .bol-cheio .bol-torce button{min-height:92px;font-size:15px} .bol-cheio .bol-torce canvas{width:52px;height:52px}
    .bol-duelo{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center;text-align:center;font:400 20px/1.1 ${LETRA}} .bol-duelo div{background:#d63345;border-radius:14px;padding:12px 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .bol-duelo div:last-child{background:var(--verde)} .bol-duelo small{display:block;font-size:26px;color:var(--ouro)}
    .bol-cheio .rank li{background:#0003;padding:7px 12px} .bol-cheio .rank li.t1{background:var(--verde)}`;

  function montar(ctx) {
    ctx.palco.insertAdjacentHTML('beforeend', `<style>${ESTILO}</style>`); const tela = ctx.tela(), g = tela.g, M = criarPartida(ctx); ctx.palco.bol = M; M.gestoPronto = false;
    const dica = document.createElement('div'); dica.className = 'bol-dica'; const painel = document.createElement('div'); painel.className = 'bol-painel'; painel.hidden = dica.hidden = true; painel.style.display = dica.style.display = 'none'; ctx.palco.append(dica, painel);
    let modo = '', terminando = false, avisado = -1, torceu = 0, assinatura = '', chamou = -1;

    const pode = () => { const k = M.minhaPista(); return ctx.rolando() && k >= 0 && M.E.fase === 'joga' && M.T() < M.E.fim + .8 && !M.E.fecha[k] && !acabou(M.pistas[k].jogadas) && !M.ocupada(k) };
    const segura = () => pode() || (ctx.rolando() && M.minhaPista() >= 0 && M.E.fase === 'prepara');
    const gesto = criarGesto(ctx, segura, pode, (d, f, e) => { const k = M.minhaPista(); ctx.vibrar(90); M.pistas[k].mao = modo === 'jogo' ? mao() : null; M.lancar(k, d, f, e) }, ctx.palco);
    const mao = () => modo === 'controle' ? { x: tela.l / 2, y: tela.a * .68, r: Math.min(tela.l * .27, tela.a * .19) } : { x: tela.l / 2, y: tela.a - Math.min(54, tela.a * .085) - 26, r: Math.min(54, tela.a * .085) };
    const minhaProxima = () => { const u = ctx.eu.uid; for (let i = M.E.i + (M.E.fase === 'resultado' ? 1 : 0); i < M.E.fila.length; i++) if (i > M.E.i && M.E.fila[i].u.includes(u)) return i - M.E.i; return 0 };
    const mostrar = (el, sim, como) => { const d = sim ? como : 'none'; if (el.style.display !== d) { el.style.display = d; el.hidden = !sim } };

    M.aoMudar = mudou => {
      const E = M.E; if (E.fase === 'fim') { if (!terminando) { terminando = true; ctx.som('sino'); ctx.depois(ctx.solo ? 700 : 2200, () => { ctx.definirPontos(M.total(ctx.eu.uid)); ctx.terminar() });
        // se alguém caiu sem a sala perceber, a base esperaria por essa pessoa até o fim do tempo: o dono encerra
        if (ctx.dono && !ctx.solo) ctx.depois(8000, () => { const b = document.querySelector('#acaba'); if (b) b.click() }) } return }
      if (ctx.solo) return;
      if (M.minhaPista() >= 0) { if (chamou !== E.i && E.fase !== 'resultado') { chamou = E.i; ctx.som('vai'); ctx.vibrar([250, 100, 250]) } }
      else if (mudou && minhaProxima() === 1 && avisado !== E.i) { avisado = E.i; ctx.som('sino'); ctx.vibrar([200, 100, 200]); ctx.aviso('Prepare-se, você é o próximo!', 3500) }
      if (E.fase === 'resultado') ctx.som('sino');
    };

    const botoes = () => `<div class="bol-torce">${TORCIDA.map(([k, n]) => `<button data-t="${k}"><canvas width="104" height="104"></canvas>${n}</button>`).join('')}</div>`;
    function ligarBotoes() { painel.querySelectorAll('[data-t]').forEach(b => { const c = b.querySelector('canvas').getContext('2d'); c.scale(104 / 48, 104 / 48); ICONE[b.dataset.t](c); b.onclick = () => { const t = Date.now(); ctx.vibrar(15); if (t - torceu < 600) return; torceu = t; ctx.som(b.dataset.t === 'sino' ? 'sino' : 'toque'); ctx.enviar('torce', b.dataset.t); M.gritar(b.dataset.t, ctx.eu.nome, ctx.eu.time) } }) }
    function textoVez() {
      const n = minhaProxima(), d = M.E.fila[M.E.i + 1], prox = d ? d.u.filter(Boolean).map(M.nome).join(' x ') : '';
      if (M.E.fase === 'fim') return ['Fim dos duelos!', 'Já vem o resultado']; if (n === 1) return ['Prepare-se, você é o próximo!', 'Fique com o celular na mão']; return [n ? `Sua vez: daqui a ${n} duelos` : 'Você já jogou. Agora torça!', prox ? 'A seguir: ' + prox : 'Último duelo'];
    }
    function atualizarPainel() {
      const cheio = modo === 'placar', d = M.duelo(), [a, b] = textoVez(), dados = [modo, a, b, M.E.i]; let miolo = '';
      if (cheio) {
        const placar = ctx.jogadores().filter(p => p.on || p.pontos).sort((p, q) => q.pontos - p.pontos); dados.push(placar.map(p => p.uid + p.pontos).join());
        const nota = k => notaDe(M.pistas[k].jogadas.filter(j => M.agora() - j.ini > j.sim.dur)); dados.push(nota(0), nota(1));
        miolo = (d ? `<div class="bol-duelo">${[0, 1].map(k => `<div>${ctx.esc(M.nome(d.u[k]) || 'Vazio')}<small>${nota(k)}</small></div>`).join('x')}</div>` : '') + `<ol class="rank">${placar.map((p, i) => `<li class="t${p.time} ${p.uid === ctx.eu.uid ? 'eu' : ''}"><span class="num">${i + 1}</span>${ctx.esc(p.nome)}<b>${p.pontos}</b></li>`).join('')}</ol>`;
      }
      const s = dados.join('|'); if (s === assinatura) return;
      if (!assinatura) { // os botões só são refeitos quando o modo muda, para não perder toques
        painel.className = 'bol-painel' + (cheio ? ' bol-cheio' : ''); painel.innerHTML = `<div class="bol-vez"></div>${cheio ? '<div class="bol-meio"></div>' : ''}${botoes()}`; ligarBotoes();
      }
      assinatura = s; painel.querySelector('.bol-vez').innerHTML = `${ctx.esc(a)}<small>${ctx.esc(b)}</small>`;
      if (cheio) { const m = painel.querySelector('.bol-meio'), y = m.scrollTop; m.innerHTML = miolo; m.scrollTop = y }
    }
    let dicaAtual = '';
    function atualizarDica(k) {
      const p = M.pistas[k], ja = pode(), errou = performance.now() - gesto.dica < 1800; let h = '';
      if (M.E.fase === 'prepara') h = `<b>É a sua vez!</b>${gesto.sensor ? '<span class="bol-firme">Segure firme o celular!</span>' : ''}`;
      else if (ja && gesto.segurando) h = gesto.sensor ? '<b>Balance o braço e solte!</b><span class="bol-firme">Segure firme o celular!</span>' : '<b>Deslize para cima e solte!</b>';
      else if (ja) h = gesto.sensor ? `<b>${errou ? 'Balance mais e solte!' : 'Segure, balance e solte!'}</b><span>Ou deslize o dedo para cima</span><span class="bol-firme">Segure firme o celular!</span>` : `<b>${errou ? 'Deslize mais para cima!' : 'Deslize a bola para cima'}</b><span>Curve o traço para dar efeito</span>`;
      else if (modo === 'controle') h = M.ocupada(k) ? '<b>Olhe para o telão!</b>' : acabou(p.jogadas) ? '<b>Mandou bem!</b><span>Espere o outro terminar</span>' : '';
      if (h !== dicaAtual) { dicaAtual = h; dica.innerHTML = h } mostrar(dica, !!h, 'grid'); const m = mao(); dica.style.top = Math.round(m.y - m.r - 26) + 'px';
    }

    ctx.cada(200, () => { if (!M.E) return; if (!painel.hidden) atualizarPainel(); const k = M.minhaPista(); if ((k < 0 || !M.ocupada(k)) && ctx.pontos() !== M.total(ctx.eu.uid)) ctx.definirPontos(M.total(ctx.eu.uid)) });

    ctx.quadro((dt, t) => {
      const { l, a } = tela, agora = M.agora(), k = M.minhaPista(), tv = M.temTela(), E = M.E;
      const novo = !E ? 'jogo' : ctx.solo || k >= 0 ? (tv ? 'controle' : 'jogo') : tv ? 'placar' : 'plateia'; if (novo !== modo) { modo = novo; assinatura = '' }
      const meu = k >= 0 ? k : ctx.eu.time; mostrar(painel, modo === 'placar' || modo === 'plateia', 'grid'); if (!painel.hidden && !assinatura) atualizarPainel();
      if (E && k >= 0) atualizarDica(k); else mostrar(dica, false);
      const d = M.duelo(), livre = pode(), m = mao(), rest = E && E.fase === 'joga' ? Math.max(0, Math.ceil(E.fim - M.T())) : null;

      if (modo === 'placar') { g.fillStyle = COR.vinho; g.fillRect(0, 0, l, a); M.gritos.length = 0; M.festejar(l, a, -1); return }
      if (modo === 'plateia') {
        const alto = a - painel.offsetHeight, w = Math.floor(l / 2) - 3; M.festejar(w, alto, -1);
        g.fillStyle = COR.ouro; g.fillRect(0, 0, l, a); for (let i = 0; i < 2; i++) M.vistas[i].desenhar(g, { x: i * (w + 6), y: 0, l: w, a: alto }, 'plateia', M.pistas[i], agora, dt, M.somBatida);
        for (let i = 0; i < 2; i++) placa(g, i * (w + 6) + 6, 6, w - 12, 40, i, d && M.nome(d.u[i]) || 'Vazio', M.pistas[i], agora);
        if (rest != null) { bolinha(g, l / 2, 66, 20, COR.tinta); texto(g, rest, l / 2, 67, 20, rest < 6 ? COR.ouro : COR.neve) }
        if (E.fase === 'prepara') faixaCentral(g, l, alto * .6, 28, [d.u.filter(Boolean).map(M.nome).join(' x '), `Duelo ${E.i + 1} de ${E.fila.length}`]);
        if (E.fase === 'resultado') { const v = M.vencedor(); faixaCentral(g, l, alto * .84, 24, [v.t, d.u[0] && d.u[1] ? v.n.join(' x ') : '']) } if (E.fase === 'fim') faixaCentral(g, l, alto * .6, 30, ['Fim dos duelos!']);
        M.desenharGritos(g, 0, alto * .3, l, alto * .62, 34, dt); return;
      }
      const p = M.pistas[meu]; p.mira = livre && gesto.segurando && (gesto.forca > 0) ? gesto.mira : null;
      if (modo === 'controle') {
        const T = TIMES[meu]; g.fillStyle = T.escuro; g.fillRect(0, 0, l, a); g.globalAlpha = .5; for (let i = 4; i > 0; i--) { g.globalAlpha = .16; bolinha(g, l / 2, m.y, m.r + i * m.r * .55, T.cor) } g.globalAlpha = 1; M.festejar(l, a, meu);
        placa(g, 14, 12, l - 28 - (rest != null ? 62 : 0), 50, meu, ctx.eu.nome, p, agora); mapaPinos(g, l / 2, a * .225, Math.min(26, a * .036), M.ocupada(meu) ? p.jogadas[p.jogadas.length - 1].antes : restam(p.jogadas), meu); M.gritos.length = 0;
      } else { M.festejar(l, a, meu); p.mao = p.mao || null; M.vistas[meu].desenhar(g, { x: 0, y: 0, l, a }, 'lancador', p, agora, dt, M.somBatida); placa(g, 10, 10, l - 20 - (rest != null ? 60 : 0), 46, meu, ctx.eu.nome, p, agora); if (!ctx.solo && d && d.u[1 - meu]) placa(g, 10, 64, Math.min(200, l * .5), 34, 1 - meu, M.nome(d.u[1 - meu]), M.pistas[1 - meu], agora) }
      if (rest != null) { bolinha(g, l - 38, 35, 25, rest < 6 ? COR.ouro : COR.tinta); texto(g, rest, l - 38, 36, 26, rest < 6 ? COR.tinta : COR.neve) }
      if (ctx.solo && E && E.fase !== 'fim') { caixa(g, 10, 64, 136, 28, 14, '#33110fcc'); texto(g, `Rodada ${E.i + 1} de ${E.fila.length}`, 78, 78.5, 16) }

      const rola = M.ocupada(meu); // bola na mão
      if (E && !rola && !acabou(p.jogadas) && (E.fase === 'joga' || E.fase === 'prepara')) {
        const pulso = livre && !gesto.segurando ? 1 + Math.sin(t * 5) * .05 : 1; g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#33110f55'; g.beginPath(); g.arc(m.x, m.y, m.r + 13, 0, 7); g.stroke();
        g.strokeStyle = COR.ouro; g.beginPath(); if (gesto.segurando) g.arc(m.x, m.y, m.r + 13, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(.02, gesto.forca)); else if (livre) g.arc(m.x, m.y, (m.r + 13) * pulso, 0, 7); g.stroke();
        desenharBola(g, m.x + (gesto.segurando ? gesto.mira.d * 14 : 0), m.y, m.r * (gesto.segurando ? .94 : 1), meu, .35);
        if (modo === 'controle' && livre) texto(g, gesto.segurando ? 'Força' : 'Segure aqui', m.x, m.y + m.r + 44, 22, COR.neve);
      } else if (modo === 'controle' && rola && agora - p.jogadas[p.jogadas.length - 1].ini < .5) { const u = (agora - p.jogadas[p.jogadas.length - 1].ini) / .5; desenharBola(g, m.x, m.y - u * u * a, m.r * (1 - u * .5), meu, u * 9) }
      if (modo === 'controle' && !rola && p.jogadas.length) { const j = p.jogadas[p.jogadas.length - 1], n = contar(j.m), limpou = (j.antes & ~j.m) === 0; if (acabou(p.jogadas)) texto(g, limpou ? (p.jogadas.length === 1 ? 'STRIKE!' : 'SPARE!') : `${notaDe(p.jogadas)} pontos`, l / 2, m.y, Math.min(64, l * .15), COR.ouro); else if (E.fase === 'joga') texto(g, `${n} ${n === 1 ? 'pino' : 'pinos'}. Falta uma bola!`, l / 2, 86, 18, COR.neve, 'center', l - 30) }
      if (E && E.fase === 'prepara' && !ctx.solo && modo === 'jogo') texto(g, `Duelo ${E.i + 1} de ${E.fila.length}`, l / 2, a * .5, 22, COR.tinta);
      if (E && E.fase === 'resultado' && !ctx.solo) { const v = M.vencedor(); faixaCentral(g, l, a * .88, 26, [v.t, d.u[0] && d.u[1] ? v.n.join(' x ') : '']) }
      if (E && E.fase === 'fim') faixaCentral(g, l, a * .55, 32, [ctx.solo ? 'Fim do treino!' : 'Fim dos duelos!']);
      if (modo === 'jogo') M.desenharGritos(g, 0, a * .2, l, a * .4, 30, dt);
    });
    ctx.palco.bolLargar = M.largar;
  }

  /* ================= TELÃO ================= */
  function montarTV(ctx) {
    const tela = ctx.tela(), g = tela.g, M = criarPartida(ctx); ctx.palco.bol = M; ctx.palco.bolLargar = M.largar; let ultimoGrito = 0;
    M.aoMudar = mudou => { if (M.E.fase === 'fim') ctx.som('vitoria'); else if (mudou) ctx.som('sino') };
    const media = t => { const v = ctx.jogadores().filter(p => p.time === t && (p.on || p.pontos)); return v.length ? Math.round(v.reduce((s, p) => s + p.pontos, 0) / v.length) : 0 };
    ctx.quadro(dt => {
      const { l, a } = tela, agora = M.agora(), E = M.E, d = M.duelo(), meio = Math.round(l * .13), w = Math.floor((l - meio) / 2), rodape = Math.round(a * .13), alto = a - rodape, u = Math.min(a, l * .56) / 100;
      M.festejar(w, alto, -1);
      if (M.gritos.length > ultimoGrito) ctx.som('toque'); ultimoGrito = M.gritos.length;
      for (let i = 0; i < 2; i++) { const x = i ? l - w : 0; M.vistas[i].desenhar(g, { x, y: 0, l: w, a: alto }, 'lancador', M.pistas[i], agora, dt, M.somBatida); placa(g, x + u * 2, u * 2, w - u * 4, u * 11, i, d && M.nome(d.u[i]) || (d ? 'Pista vazia' : 'Time ' + TIMES[i].nome), M.pistas[i], agora) }
      g.fillStyle = COR.vinho; g.fillRect(w, 0, l - 2 * w, alto); g.fillStyle = COR.ouro; g.fillRect(w, 0, 4, alto); g.fillRect(l - w - 4, 0, 4, alto); const c = l / 2, mw = meio * .84;
      if (E && E.fase !== 'fim') { texto(g, 'Duelo', c, u * 6, u * 4.4); texto(g, `${E.i + 1} de ${E.fila.length}`, c, u * 11.5, u * 5, COR.ouro, 'center', mw) }
      if (E && E.fase === 'joga') { const r = Math.max(0, Math.ceil(E.fim - M.T())); bolinha(g, c, u * 28, u * 9, r < 6 ? COR.ouro : COR.tinta); texto(g, r, c, u * 28.5, u * 10, r < 6 ? COR.tinta : COR.neve) }
      [0, 1].forEach(i => { const y = alto - u * (i ? 20 : 39); caixa(g, c - mw / 2, y, mw, u * 17, u * 2, TIMES[i].cor); texto(g, 'Média', c, y + u * 3.4, u * 3.2, COR.neve, 'center', mw * .9); texto(g, media(i), c, y + u * 8.8, u * 7, COR.ouro, 'center', mw * .9); texto(g, TIMES[i].nome, c, y + u * 14.2, u * 3.6, COR.neve, 'center', mw * .9) });
      g.fillStyle = COR.tinta; g.fillRect(0, alto, l, rodape); g.fillStyle = COR.ouro; g.fillRect(0, alto, l, 4); const n = E && E.fila[E.i + 1], nomes = n ? n.u.filter(Boolean).map(M.nome).join(' x ') : '';
      texto(g, !E ? 'Segure a bola, balance o braço e solte!' : E.fase === 'fim' ? 'Já vem o resultado!' : nomes ? 'A seguir: ' + nomes : 'Último duelo!', u * 3, alto + rodape / 2 + 2, u * 5.6, COR.neve, 'left', l * .56);
      const melhor = ctx.jogadores().filter(p => p.pontos).sort((p, q) => q.pontos - p.pontos)[0]; if (melhor) texto(g, `Na frente: ${melhor.nome} ${melhor.pontos}`, l - u * 3, alto + rodape / 2 + 2, u * 5, COR.ouro, 'right', l * .36);
      if (E && d && E.fase === 'prepara') faixaCentral(g, l, alto * .56, u * 13, [d.u.filter(Boolean).map(M.nome).join(' x '), 'Preparem-se!']); if (E && d && E.fase === 'resultado') { const v = M.vencedor(); faixaCentral(g, l, alto * .82, u * 9, [v.t, d.u[0] && d.u[1] ? v.n.join(' x ') : '']) } if (E && E.fase === 'fim') faixaCentral(g, l, alto * .56, u * 13, ['Fim dos duelos!']);
      M.desenharGritos(g, 0, alto * .25, l, alto * .7, u * 9, dt);
    });
  }

  Natal.registrar({
    id: 'boliche', nome: 'Boliche de Natal', resumo: 'Derrube tudo com o braço',
    regras: ['Na sua vez, segure a bola na tela.', 'Balance o braço e solte para lançar.', 'Duas bolas cada. Segure firme o celular!'],
    duracao: 300, movimento: true, montar, montarTV, largar: ctx => ctx.palco.bolLargar(), largarTV: ctx => ctx.palco.bolLargar(), _simular: simular
  });
}
