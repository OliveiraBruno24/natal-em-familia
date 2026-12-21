/* Desenhe no parente: realidade aumentada. Congele a imagem de alguém, desenhe
   um chapéu ou uma barba e o item acompanha o rosto em todos os celulares.

   Coordenadas do rosto (usadas em tudo que é guardado ou enviado):
   origem entre os olhos; 1 unidade = distância entre os cantos externos dos olhos;
   x para a direita da imagem, y para baixo, já girado com a cabeça.
   Pose = {x, y, u, r, yaw}: posição, tamanho da unidade em px, inclinação e giro lateral. */
{
  const DESFILE = 40;          // segundos finais para votar
  const RESULTADO = 8;         // segundos finais para mostrar o vencedor
  const MAX_TRACOS = 60;       // por pessoa enfeitada
  const MAX_MEUS = 30;         // meus, em cada pessoa
  const ESCALA = 100;          // quantização: centésimos de unidade
  const CORES = [['#d3202f', 'vermelho'], ['#17805a', 'verde'], ['#ffc94d', 'dourado'], ['#fff8ef', 'branco'], ['#33110f', 'preto'], ['#8a4b2a', 'marrom']];
  const GROSSURAS = [.045, .1, .2];
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- rosto virado para o lado: a cabeça vira um cilindro simples ---------- */
  function giro(yaw) {
    const cos = Math.cos(limitar(yaw, -.9, .9)), sen = limitar(Math.sin(yaw), -.5 * cos, .5 * cos);
    const fundo = x => .17 - .68 * Math.min(1, (x / .83) ** 2); // quanto o ponto fica à frente dos olhos
    return { cos, sen, X: (x, f = fundo(x)) => x * cos + f * sen };
  }
  function tirarGiro(xTela, yaw) { // inverso de X, por bisseção (X é sempre crescente)
    const { X } = giro(yaw); let a = -12, b = 12;
    for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (X(m) < xTela) a = m; else b = m }
    return (a + b) / 2;
  }
  function telaParaRosto(px, py, p) {
    const dx = (px - p.x) / p.u, dy = (py - p.y) / p.u, c = Math.cos(p.r), s = Math.sin(p.r);
    return { x: tirarGiro(dx * c + dy * s, p.yaw), y: dy * c - dx * s };
  }

  /* ---------- simplificação dos traços ---------- */
  function simplificar(pts, tol) { // Ramer-Douglas-Peucker
    if (pts.length < 3) return pts;
    const a = pts[0], b = pts[pts.length - 1], cx = b.x - a.x, cy = b.y - a.y, c = Math.hypot(cx, cy); let pior = 0, onde = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const dx = pts[i].x - a.x, dy = pts[i].y - a.y, d = c < 1e-6 ? Math.hypot(dx, dy) : Math.abs(dx * cy - dy * cx) / c;
      if (d > pior) { pior = d; onde = i }
    }
    return pior <= tol ? [a, b] : [...simplificar(pts.slice(0, onde + 1), tol).slice(0, -1), ...simplificar(pts.slice(onde), tol)];
  }
  function compactar(pts) { // vira [x0,y0,x1,y1...] inteiros, no máximo 60 pontos
    let tol = .012, s = simplificar(pts, tol); while (s.length > 60) s = simplificar(pts, tol *= 1.6);
    return s.flatMap(p => [Math.round(limitar(p.x, -8, 8) * ESCALA), Math.round(limitar(p.y, -8, 8) * ESCALA)]);
  }

  /* ---------- carimbos: desenhados em volta do próprio centro ---------- */
  const forma = (g, cor, f, borda) => { g.beginPath(); f(); g.fillStyle = cor; g.fill(); if (borda) { g.strokeStyle = borda; g.stroke() } };
  const CARIMBOS = {
    gorro: { nome: 'Gorro', y: -1.2, fundo: -.3, l: 1.15, a: .95, pinta(g) {
      forma(g, '#d3202f', () => { g.moveTo(-.92, .4); g.bezierCurveTo(-.85, -.5, -.35, -.95, .2, -.88); g.bezierCurveTo(.75, -.8, 1.05, -.35, 1.05, -.05); g.bezierCurveTo(.85, -.3, .75, -.3, .68, -.25); g.quadraticCurveTo(.88, .05, .92, .4) }, '#7d0f1d');
      g.beginPath(); g.moveTo(.68, -.25); g.quadraticCurveTo(.5, -.5, .25, -.55); g.stroke();
      forma(g, '#fff8ef', () => g.roundRect(-1.08, .28, 2.16, .42, .21), '#cdb9ab');
      forma(g, '#fff8ef', () => g.arc(1.05, .02, .2, 0, 7), '#cdb9ab');
    } },
    barba: { nome: 'Barba do Noel', y: .95, fundo: .05, l: .95, a: 1.1, pinta(g) {
      forma(g, '#fff8ef', () => {
        g.moveTo(-.86, -.8); g.quadraticCurveTo(-.7, -.3, -.4, -.36); g.quadraticCurveTo(0, -.5, .4, -.36); g.quadraticCurveTo(.7, -.3, .86, -.8);
        g.quadraticCurveTo(1.05, -.4, .9, 0); g.quadraticCurveTo(.98, .35, .7, .5); g.quadraticCurveTo(.66, .85, .34, .85); g.quadraticCurveTo(.15, 1.12, 0, 1.12);
        g.quadraticCurveTo(-.15, 1.12, -.34, .85); g.quadraticCurveTo(-.66, .85, -.7, .5); g.quadraticCurveTo(-.98, .35, -.9, 0); g.quadraticCurveTo(-1.05, -.4, -.86, -.8);
      }, '#cdb9ab');
      forma(g, '#8f1322', () => g.ellipse(0, -.1, .24, .1, 0, 0, 7));
      for (const l of [-1, 1]) forma(g, '#fffdf9', () => { g.moveTo(0, -.36); g.quadraticCurveTo(l * .3, -.48, l * .62, -.14); g.quadraticCurveTo(l * .25, 0, 0, -.2) }, '#cdb9ab');
      g.beginPath(); for (const x of [-.42, -.14, .14, .42]) { g.moveTo(x, .25); g.quadraticCurveTo(x + .06, .42, x, .6) } g.stroke();
    } },
    oculos: { nome: 'Óculos', y: .02, fundo: .15, l: .85, a: .38, pinta(g) {
      for (const l of [-1, 1]) {
        forma(g, '#ffffff38', () => g.arc(l * .36, 0, .27, 0, 7));
        g.strokeStyle = '#33110f'; g.lineWidth = .1; g.beginPath(); g.arc(l * .36, 0, .28, 0, 7); g.moveTo(l * .64, -.03); g.lineTo(l * .84, -.1); g.stroke();
        g.strokeStyle = '#ffc94d'; g.lineWidth = .055; g.stroke();
      }
      g.lineWidth = .1; g.strokeStyle = '#33110f'; const ponte = () => { g.beginPath(); g.moveTo(-.09, -.04); g.quadraticCurveTo(0, -.12, .09, -.04); g.stroke() };
      ponte(); g.lineWidth = .055; g.strokeStyle = '#ffc94d'; ponte();
    } },
    bigode: { nome: 'Bigode', y: .6, fundo: .25, l: .75, a: .3, pinta(g) {
      forma(g, '#4a2415', () => { for (const l of [-1, 1]) { g.moveTo(0, -.1); g.bezierCurveTo(l * .2, -.26, l * .42, -.08, l * .5, .02); g.bezierCurveTo(l * .58, .08, l * .68, 0, l * .66, -.12); g.bezierCurveTo(l * .82, .1, l * .6, .26, l * .4, .22); g.bezierCurveTo(l * .22, .2, l * .08, .12, 0, .06) } }, '#2a120a');
    } },
    rena: { nome: 'Rena', y: -.6, fundo: 0, l: .95, a: 1.3, pinta(g, desvio) {
      const base = desvio(-.4), nariz = desvio(.45); g.lineCap = g.lineJoin = 'round';
      for (const [cor, larg] of [['#4a2415', .19], ['#a8663a', .13]]) {
        g.strokeStyle = cor; g.lineWidth = larg; g.beginPath();
        for (const l of [-1, 1]) { g.moveTo(base + l * .4, -.3); g.quadraticCurveTo(base + l * .46, -.8, base + l * .74, -1.2); g.moveTo(base + l * .47, -.72); g.lineTo(base + l * .25, -1.02); g.moveTo(base + l * .56, -.92); g.lineTo(base + l * .88, -.88) } g.stroke();
      }
      g.lineWidth = .03; forma(g, '#e0202f', () => g.arc(nariz, 1, .2, 0, 7), '#7d0f1d'); forma(g, '#ffffffb0', () => g.ellipse(nariz - .07, .92, .055, .04, -.6, 0, 7));
    } }
  };

  /* ---------- desenhar os itens de uma pessoa ---------- */
  function caminho(item, passo) { // Path2D em unidades do rosto, guardado por ângulo de giro
    if (item.cache && item.cache.passo === passo) return item.cache.p;
    const { X } = giro(passo * .06), p = new Path2D(), q = item.p, n = q.length / 2, x = i => X(q[i * 2] / ESCALA), y = i => q[i * 2 + 1] / ESCALA;
    p.moveTo(x(0), y(0)); if (n === 1) p.lineTo(x(0) + .001, y(0));
    for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(x(i), y(i), (x(i) + x(i + 1)) / 2, (y(i) + y(i + 1)) / 2);
    if (n > 1) p.lineTo(x(n - 1), y(n - 1));
    item.cache = { passo, p }; return p;
  }
  function pintarItens(g, itens, pose) {
    if (!itens.length) return;
    const passo = Math.round(pose.yaw / .06), gi = giro(passo * .06);
    g.save(); g.translate(pose.x, pose.y); g.rotate(pose.r); g.scale(pose.u, pose.u); g.lineCap = g.lineJoin = 'round';
    for (const it of itens) {
      if (it.t === 'r') { g.strokeStyle = CORES[it.c][0]; g.lineWidth = GROSSURAS[it.e]; g.stroke(caminho(it, passo)); continue }
      const k = CARIMBOS[it.k]; g.save(); g.translate(gi.X(it.x / ESCALA, k.fundo), it.y / ESCALA); g.scale(it.s / ESCALA * gi.cos, it.s / ESCALA);
      g.lineWidth = .035; k.pinta(g, f => (f - k.fundo) * gi.sen / gi.cos); g.restore();
    }
    g.restore();
  }
  function pintarBoneco(g, pose, corpo) { // biscoito de gengibre com as mesmas medidas de um rosto
    const { X } = giro(pose.yaw); g.save(); g.translate(pose.x, pose.y); g.rotate(pose.r * .3); g.scale(pose.u, pose.u);
    if (corpo) {
      forma(g, '#a8663a', () => { g.moveTo(-1.9, 7); g.bezierCurveTo(-2.1, 2.6, -1.4, 1.75, 0, 1.75); g.bezierCurveTo(1.4, 1.75, 2.1, 2.6, 1.9, 7) });
      for (const y of [2.9, 3.8, 4.7]) forma(g, y === 3.8 ? '#ffc94d' : '#d3202f', () => g.arc(0, y, .17, 0, 7));
    }
    g.rotate(pose.r * .7); g.lineWidth = .06;
    forma(g, '#bf7a48', () => g.ellipse(0, .15, 1, 1.25, 0, 0, 7), '#8a4b2a');
    g.strokeStyle = '#fff8ef'; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 8; i++) { const x = -.64 + i * .16; g[i ? 'lineTo' : 'moveTo'](X(x), -.62 + (i % 2) * .12) } g.stroke();
    for (const l of [-1, 1]) {
      forma(g, '#d3202f55', () => g.ellipse(X(l * .55), .48, .17, .12, 0, 0, 7));
      forma(g, '#fff8ef', () => g.arc(X(l * .34), 0, .15, 0, 7)); forma(g, '#33110f', () => g.arc(X(l * .34) + pose.yaw * .06, .01, .085, 0, 7));
    }
    forma(g, '#a8663a', () => g.arc(X(0, .4), .38, .09, 0, 7));
    g.strokeStyle = '#33110f'; g.beginPath(); g.moveTo(X(-.28), .72); g.quadraticCurveTo(X(0), .98, X(.28), .72); g.stroke(); g.restore();
  }
  function pintarSala(g, l, a, t) { // fundo do modo sem câmera
    g.fillStyle = '#12694a'; g.fillRect(0, 0, l, a); g.fillStyle = '#0d573d'; for (let x = 0; x < l; x += 56) g.fillRect(x, 0, 28, a);
    g.strokeStyle = '#093827'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 74); for (let i = 0; i < 4; i++) g.quadraticCurveTo(l * (i + .5) / 4, 104, l * (i + 1) / 4, 74); g.stroke();
    for (let i = 0; i < 12; i++) { const f = (i % 3 + .5) / 3, x = l * (Math.floor(i / 3) + f) / 4, y = 74 + 60 * f * (1 - f); g.globalAlpha = Math.floor(t * 2 + i) % 3 ? 1 : .55; forma(g, CORES[[0, 2, 3][i % 3]][0], () => g.arc(x, y + 6, 6, 0, 7)) } g.globalAlpha = 1;
  }

  /* ---------- rastreio de rosto: baixa uma vez e vale para todas as rodadas ---------- */
  const Rosto = {
    det: null, erro: '', carga: null, baixado: 0, total: 13793926 + 3758596, naCPU: false,
    async baixar(nome) {
      const r = await fetch(new URL('./lib/rosto/' + nome, document.baseURI)); if (!r.ok) throw new Error(nome + ' ' + r.status);
      if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); this.baixado += b.length; return [b] }
      const leitor = r.body.getReader(), partes = []; for (;;) { const { done, value } = await leitor.read(); if (done) return partes; partes.push(value); this.baixado += value.length }
    },
    carregar() {
      if (this.carga) return this.carga; this.erro = ''; this.baixado = 0;
      return this.carga = (async () => {
        const [lib, wasm, modelo] = await Promise.all([import(new URL('./lib/rosto/vision_bundle.mjs', document.baseURI).href), this.baixar('vision_wasm_internal.wasm'), this.baixar('face_landmarker.task')]);
        this.lib = lib; this.modelo = new Uint8Array(await new Blob(modelo).arrayBuffer());
        this.arquivos = { wasmLoaderPath: new URL('./lib/rosto/vision_wasm_internal.js', document.baseURI).href, wasmBinaryPath: URL.createObjectURL(new Blob(wasm, { type: 'application/wasm' })) };
        try { await this.criar('GPU') } catch { await this.criar('CPU') }
      })().catch(e => { this.carga = null; this.erro = String(e && e.message || e) });
    },
    async criar(onde) {
      const det = await this.lib.FaceLandmarker.createFromOptions(this.arquivos, { baseOptions: { modelAssetBuffer: this.modelo.slice(), delegate: onde }, numFaces: 4, runningMode: 'VIDEO' });
      const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').fillRect(0, 0, 256, 256); det.detectForVideo(c, performance.now()); // aquece
      this.naCPU = onde === 'CPU'; this.det = det;
    },
    ler(canvas) { // poses em pixels do canvas, da maior para a menor
      if (!this.det) return []; let r;
      try { r = this.det.detectForVideo(canvas, performance.now()) }
      catch (e) { this.det = null; if (this.naCPU) this.erro = String(e); else this.criar('CPU').catch(x => { this.erro = String(x) }); return [] }
      const poses = r.faceLandmarks.map(m => this.pose(m, canvas.width, canvas.height)).filter(p => p.u > 6).sort((a, b) => b.u - a.u);
      return poses.filter((p, i) => !poses.slice(0, i).some(q => Math.hypot(p.x - q.x, p.y - q.y) < q.u)); // o mesmo rosto às vezes vem duas vezes
    },
    pose(m, L, A) {
      const a = m[33], b = m[263], dx = (b.x - a.x) * L, dy = (b.y - a.y) * A, dz = (b.z - a.z) * L, plano = Math.hypot(dx, dy);
      return { x: (a.x + b.x) / 2 * L, y: (a.y + b.y) / 2 * A, u: Math.hypot(plano, dz), r: Math.atan2(dy, dx), yaw: Math.atan2(dz, plano) };
    }
  };

  const CSS = `
  .dp-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#33110f}
  .dp button{width:auto;min-height:48px;padding:6px 14px;font-size:16px;line-height:1.15}
  .dp [hidden]{display:none!important}
  .dp-dica{position:absolute;top:12px;left:12px;right:12px;z-index:4;text-align:center;pointer-events:none}
  .dp-dica span{display:inline-block;max-width:100%;background:#33110fd9;color:#fff8ef;border-radius:14px;padding:8px 14px;font-size:16px}
  .dp-barra{height:8px;border-radius:9px;background:#fff8ef40;margin:7px 0 3px;overflow:hidden}.dp-barra i{display:block;height:100%;width:0;background:#ffc94d}
  .dp-base{position:absolute;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:4;display:flex;flex-wrap:wrap;gap:10px}
  .dp-base .ouro{flex:1;min-height:60px;font-size:19px}.dp-base .dp-larga{flex:1 0 100%}
  .dp-ed{position:absolute;inset:0;z-index:6;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between}
  .dp-ed>div{pointer-events:auto;background:#7d0f1d;padding:8px 12px}
  .dp-cab{display:flex;gap:10px;justify-content:space-between}.dp-cab #dp-nome{flex:1;min-width:0;background:#0003;color:#fff8ef;box-shadow:none;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dp-cab small{font-size:13px;font-weight:600;margin-left:6px}
  .dp-pe{display:grid;gap:8px;padding-bottom:calc(10px + env(safe-area-inset-bottom))!important}
  .dp-fila{display:flex;gap:6px;justify-content:space-between}.dp-fila button{flex:1;padding:4px;min-height:46px;min-width:44px;font-size:15px}
  .dp-fila .dp-cor{border:3px solid #fff8ef55;box-shadow:none}.dp-fila .dp-gros{background:#0003;box-shadow:none;display:grid;place-items:center}.dp-gros i{display:block;border-radius:99px;background:#fff8ef}
  .dp-fila [aria-pressed=true]{outline:3px solid #ffc94d;outline-offset:1px}.dp-fila .dp-acao{flex:1.9}
  .dp-car{background:#e9c9c3;display:grid;place-items:center;min-height:56px!important}.dp-car canvas{width:52px;height:48px;display:block}
  .dp-modal{position:absolute;inset:0;z-index:20;background:#33110fe0;display:flex;flex-direction:column;justify-content:center;gap:12px;padding:18px}
  .dp-modal h2{font-size:28px;text-align:center}
  .dp-rola{overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain}
  .dp-nomes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-height:62%}.dp-nomes button{overflow:hidden;text-overflow:ellipsis;color:#fff;background:#d3202f;min-height:54px}.dp-nomes .t1{background:#12694a}
  .dp-foto img{max-width:100%;max-height:calc(100% - 130px);object-fit:contain;align-self:center;border:6px solid #fff8ef;border-radius:6px;min-height:0;-webkit-touch-callout:default!important;-webkit-user-select:auto;user-select:auto;pointer-events:auto}
  .dp-foto p{margin:0;text-align:center}
  .dp-desfile{position:absolute;left:0;right:0;bottom:0;height:62%;z-index:5;background:#b3192a;border-radius:20px 20px 0 0;padding:14px 12px calc(10px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;text-align:center}
  .dp-desfile h2{font-size:26px}.dp-desfile p{margin:0;font-size:16px;line-height:1.3}
  .dp-cartas{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:4px;align-content:start;flex:1;min-height:0}
  .dp-cartas button{background:#fff8ef;color:#33110f;padding:4px 4px 8px;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:14px}.dp-cartas canvas{width:92px;height:100px}
  .dp-cartas span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dp-cartas [aria-pressed=true]{background:#ffc94d;outline:3px solid #fff8ef}.dp-cartas button:disabled{opacity:1;background:#f0d5c6}
  .dp-venceu{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y;display:flex;flex-direction:column;align-items:center;gap:8px}.dp-venceu div{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}.dp-venceu canvas{width:138px;height:150px;background:#fff8ef;border-radius:18px}
  .dp-lado{position:absolute;z-index:6;right:12px;top:calc(38% - 60px)}`;

  Natal.registrar({
    id: 'desenhe-no-parente', nome: 'Desenhe no parente', resumo: 'enfeite a família na câmera',
    regras: ['Aponte a câmera para alguém e congele', 'Desenhe chapéu, barba, bigode, óculos', 'No fim, vote no mais bem produzido'],
    duracao: 240, camera: true, folha: true,

    montar(ctx) {
      const raiz = document.createElement('div'), $ = s => raiz.querySelector(s); raiz.className = 'dp'; raiz.innerHTML = `<style>${CSS}</style>`;
      const video = document.createElement('video'); video.className = 'dp-video'; video.muted = true; video.autoplay = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
      ctx.palco.append(video, raiz); const T = ctx.tela(); raiz.insertAdjacentHTML('beforeend', `
        <div class="dp-dica"><span id="dp-dica"></span></div>
        <div class="dp-base"><button class="dp-larga" id="dp-tentar" hidden>Tentar carregar de novo</button><button class="ouro" id="dp-congela">Congelar e desenhar</button><button id="dp-tirar">Foto</button></div>
        <button class="dp-lado" id="dp-tirar2" hidden>Foto</button>
        <div class="dp-ed" hidden><div class="dp-cab"><button id="dp-nome"></button><button class="ouro" id="dp-pronto">Pronto</button></div>
          <div class="dp-pe"><div class="dp-fila" id="dp-cores">${CORES.map(([c, n], i) => `<button class="dp-cor" data-cor="${i}" style="background:${c}" aria-label="Cor ${n}"></button>`).join('')}</div>
            <div class="dp-fila" id="dp-tracos">${GROSSURAS.map((_, i) => `<button class="dp-gros" data-gros="${i}" aria-label="Traço ${['fino', 'médio', 'grosso'][i]}"><i style="width:${[6, 14, 26][i]}px;height:${[6, 14, 26][i]}px"></i></button>`).join('')}<button class="dp-acao" id="dp-desfaz">Desfazer</button><button class="dp-acao" id="dp-limpa">Limpar</button></div>
            <div class="dp-fila" id="dp-ajuste" hidden><button id="dp-menor">Menor</button><button id="dp-maior">Maior</button><button id="dp-apaga">Apagar</button><button class="ouro" id="dp-fixa">Fixar</button></div>
            <div class="dp-fila">${Object.entries(CARIMBOS).map(([k, c]) => `<button class="dp-car" data-car="${k}" aria-label="${c.nome}"><canvas width="104" height="96"></canvas></button>`).join('')}</div></div></div>
        <div class="dp-desfile" hidden></div>`);

      const itens = new Map();        // número da pessoa -> Map(id -> item)
      const votos = new Map();        // número de quem votou -> número votado
      let rastros = [], modo = ctx.stream ? 'camera' : 'boneco', alvoBoneco = 0, edicao = null, modal = null, desfile = false, fechado = false, visor = 'nada';
      let cor = 0, gros = 1, sel = null, agora = 0, ordem = 0, serie = 0;
      let gente = new Map(); const lerGente = () => { gente = new Map(ctx.jogadores().map(j => [j.n, j])) }; lerGente(); ctx.cada(500, lerGente);
      const nomeDe = n => (gente.get(n) || { nome: 'Alguém' }).nome;
      const escolhiveis = () => { const o = [...gente.values()].filter(j => j.n !== ctx.eu.n && (j.on || itens.has(j.n))); return o.length ? o : [ctx.eu] };

      /* ---------- itens ---------- */
      const mudou = new Set(), listas = new Map();
      function listaDe(n) { let l = listas.get(n); if (!l) { l = itens.has(n) ? [...itens.get(n).values()].sort((a, b) => a.o - b.o || a.a - b.a) : []; listas.set(n, l) } return l }
      const invalidar = n => { listas.delete(n); mudou.add(n) };
      function guardar(n, it) { if (!itens.has(n)) itens.set(n, new Map()); itens.get(n).set(it.i, it); ordem = Math.max(ordem, it.o); invalidar(n); pontuar() }
      function retirar(n, id) { const m = itens.get(n); if (m && m.delete(id)) { if (!m.size) itens.delete(n); invalidar(n) } }
      const inteiro = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
      function valido(it) {
        if (!it || typeof it.i !== 'string' || !inteiro(it.o, 0, 1e9)) return false;
        if (it.t === 'r') return inteiro(it.c, 0, 5) && inteiro(it.e, 0, 2) && Array.isArray(it.p) && it.p.length >= 2 && it.p.length <= 124 && it.p.length % 2 === 0 && it.p.every(v => inteiro(v, -900, 900));
        return it.t === 'c' && Object.hasOwn(CARIMBOS, it.k) && inteiro(it.x, -900, 900) && inteiro(it.y, -900, 900) && inteiro(it.s, 20, 400);
      }

      /* ---------- rede: fila única, no máximo 4 ou 5 mensagens por segundo ---------- */
      const pendentes = new Map(), respostas = []; let votoPendente = 0, sincronizado = ctx.dono || ctx.solo;
      const semCache = ({ cache, ...it }) => it;
      const agendar = (n, id) => pendentes.set(n + '|' + id, [n, id]);
      ctx.cada(230, () => {
        if (ctx.solo) return pendentes.clear();
        if (votoPendente) { ctx.enviar('v', { n: votoPendente }); votoPendente = 0; return }
        if (pendentes.size) {
          const l = []; let peso = 0;
          for (const [chave, [n, id]] of pendentes) {
            const it = itens.get(n) && itens.get(n).get(id); peso += it && it.p ? it.p.length : 8; if (l.length && peso > 300) break;
            l.push([n, it ? semCache(it) : { i: id, x1: 1 }]); pendentes.delete(chave);
          }
          return ctx.enviar('d', { l });
        }
        if (respostas.length) { const [uid, m] = respostas.shift(); ctx.enviar('d', m, uid) }
      });
      ctx.ouvir('d', (d, j) => {
        if (!d || !Array.isArray(d.l)) return; const doDono = !!d.tudo;
        for (const [n, it] of d.l) {
          if (!inteiro(n, 1, 20)) continue;
          if (it && it.x1) { const v = j && itens.get(n) && itens.get(n).get(it.i); if (v && v.a === j.n) retirar(n, it.i); continue }
          if (!valido(it) || pendentes.has(n + '|' + it.i)) continue;
          if (doDono && itens.has(n) && itens.get(n).has(it.i)) continue; // já tenho versão mais nova
          guardar(n, { ...it, a: doDono ? it.a : j ? j.n : 0 });
        }
        if (d.fim) { for (const [a, b] of d.votos || []) if (!votos.has(a)) votos.set(a, b); sincronizado = true; pontuar(); if (desfile) pintarDesfile() }
      });
      ctx.ouvir('v', (d, j) => { if (j && d && inteiro(d.n, 1, 20) && d.n !== j.n) { votos.set(j.n, d.n); conferirVotos() } });
      ctx.ouvir('pede', (_, j) => { // quem entrou atrasado pede tudo ao dono
        if (!ctx.dono || !j) return; let l = [], peso = 0;
        for (let i = respostas.length; i--;) if (respostas[i][0] === j.uid) respostas.splice(i, 1);
        for (const [n, m] of itens) for (const it of m.values()) { l.push([n, semCache(it)]); peso += it.p ? it.p.length : 8; if (peso > 500) { respostas.push([j.uid, { l, tudo: 1 }]); l = []; peso = 0 } }
        respostas.push([j.uid, { l, tudo: 1, fim: 1, votos: [...votos] }]);
      });
      if (!sincronizado) { const pedir = () => sincronizado || ctx.enviar('pede', 1); ctx.depois(200 + ctx.eu.n * 60, pedir); ctx.depois(6000, pedir); ctx.depois(14000, () => { sincronizado = true }) }

      /* ---------- pontos: 10 por item (até 8 por pessoa, 400 no total), 100 por voto, 200 por enfeitar o vencedor ---------- */
      let melhorItens = 0, adiantado = false;
      const contagem = () => { const c = new Map(); for (const [a, n] of votos) if (gente.has(a) && gente.has(n)) c.set(n, (c.get(n) || 0) + 1); return c };
      const vencedores = () => { const c = contagem(), m = Math.max(0, ...c.values()); return m ? [...c].filter(([, v]) => v === m).map(([n]) => n) : [] };
      const enfeitei = n => listaDe(n).some(i => i.a === ctx.eu.n);
      function pontuar() {
        let p = 0; for (const n of itens.keys()) if (n !== ctx.eu.n || ctx.solo) p += Math.min(8, listaDe(n).filter(i => i.a === ctx.eu.n).length) * 10;
        melhorItens = Math.max(melhorItens, Math.min(400, p)); let total = melhorItens; // desfazer não tira ponto
        if (fechado) total += (contagem().get(ctx.eu.n) || 0) * 100 + (vencedores().some(n => n !== ctx.eu.n && enfeitei(n)) ? 200 : 0);
        if (!sincronizado) total = Math.max(total, ctx.pontos()); if (total !== ctx.pontos()) ctx.definirPontos(total);
      }

      /* ---------- câmera: o vídeo cobre a tela, como object-fit: cover ---------- */
      const alturaCena = () => desfile ? Math.round(T.a * .4) : T.a;
      function encaixe() { const L = video.videoWidth, A = video.videoHeight, l = T.l, a = alturaCena(), k = Math.max(l / L, a / A), alto = desfile ? .15 : .5; return { k, x: (l - L * k) / 2, y: (a - A * k) * alto, vis: { x: (L - l / k) / 2, y: (A - a / k) * alto, l: l / k, a: a / k } } }
      const paraTela = (p, e) => ({ ...p, x: p.x * e.k + e.x, y: p.y * e.k + e.y, u: p.u * e.k });
      const temVideo = () => modo === 'camera' && video.readyState >= 2 && video.videoWidth > 0;
      if (ctx.stream) {
        video.srcObject = ctx.stream; const tocar = () => video.play().catch(() => {}); tocar(); ctx.evento(document, 'visibilitychange', tocar); ctx.evento(raiz, 'pointerdown', () => video.paused && tocar());
        ctx.stream.getVideoTracks().forEach(t => ctx.evento(t, 'ended', () => { modo = 'boneco'; video.style.display = 'none'; ctx.aviso('A câmera parou. Use o boneco.') }));
        Rosto.carregar();
      } else video.style.display = 'none';
      ctx.aoLimpar(() => { video.srcObject = null });

      const quadroDet = document.createElement('canvas'), gDet = quadroDet.getContext('2d'); let proxDet = 0, proxFolha = 0, vazio = 0, perto = false, memoria = null;
      // celular lento: em vez do vídeo solto (que correria na frente do desenho), mostra o próprio quadro analisado
      const quadroVisto = document.createElement('canvas'), gVisto = quadroVisto.getContext('2d'); let lento = false, temVisto = false;
      let ultimaDet = 0, ritmo = 70; const folga = () => Math.min(1500, Math.max(400, ritmo * 2.5)); // em celular lento, espera mais antes de achar que o rosto sumiu
      function copiar(c, g, r, max) { const e = Math.min(1, max / Math.max(r.l, r.a)), l = Math.max(2, Math.round(r.l * e)), a = Math.max(2, Math.round(r.a * e)); if (c.width !== l || c.height !== a) { c.width = l; c.height = a } g.drawImage(video, r.x, r.y, r.l, r.a, 0, 0, l, a); return e }
      const lerRostos = (c, r, e) => Rosto.ler(c).map(p => ({ ...p, x: r.x + p.x / e, y: r.y + p.y / e, u: p.u / e })); // em pixels do vídeo
      function detectar() {
        const v = encaixe().vis, r = perto ? { x: v.x + v.l / 4, y: v.y + v.a / 4, l: v.l / 2, a: v.a / 2 } : v, inicio = performance.now(), e = copiar(quadroDet, gDet, r, 960); if (lento) { copiar(quadroVisto, gVisto, v, 960); temVisto = true }
        const poses = lerRostos(quadroDet, r, e);
        if (inicio - ultimaDet < 3000) ritmo += (inicio - ultimaDet - ritmo) * .3; ultimaDet = inicio; lento = ritmo > (lento ? 95 : 140); if (!lento) temVisto = false;
        proxDet = performance.now() + Math.max(8, Math.min(200, Math.max(62, (performance.now() - inicio) * 2) - (performance.now() - inicio)));
        // longe demais: procura no meio da imagem com o dobro da resolução
        if (!poses.length) { if (++vazio >= 8) { perto = !perto; vazio = 0 } } else { vazio = 0; if (perto && poses[0].u > r.l * .25) perto = false }
        seguir(poses);
      }
      function seguir(poses) { // liga cada rosto novo ao rastro mais próximo
        const t = performance.now(), pares = [], usados = new Set(), feitos = new Set(); if (ctx.solo) poses = poses.slice(0, 1);
        rastros.forEach(s => poses.forEach((p, i) => { const d = Math.hypot(p.x - s.alvo.x, p.y - s.alvo.y) / s.alvo.u, z = Math.abs(Math.log(p.u / s.alvo.u)); if (d < 1.6 + Math.min(1.5, (t - s.t) / 500) && z < .8) pares.push([d + z, s, i]) }));
        pares.sort((a, b) => a[0] - b[0]).forEach(([, s, i]) => {
          if (usados.has(i) || feitos.has(s)) return; usados.add(i); feitos.add(s); const p = poses[i], dt = Math.max(.03, (t - s.t) / 1000), parado = Math.hypot(p.x - s.alvo.x, p.y - s.alvo.y) / dt < p.u * .35 || dt > .4;
          s.vx = parado ? 0 : (p.x - s.alvo.x) / dt; s.vy = parado ? 0 : (p.y - s.alvo.y) / dt; if (dt > .4) s.p = { ...p }; s.alvo = p; s.t = t;
        });
        poses.forEach((p, i) => { if (!usados.has(i)) rastros.push({ alvo: p, p: { ...p }, vx: 0, vy: 0, t, n: 0, cand: 0 }) });
        rastros = rastros.filter(s => t - s.t < (s.n ? 1800 : folga() + 100));
        const vivos = rastros.filter(s => t - s.t < 100);
        if (ctx.solo) vivos.forEach(s => ligar(s, 1));
        else if (memoria && t < memoria.ate && vivos.length === 1 && !vivos[0].n && !rastros.some(s => s.n === memoria.n)) ligar(vivos[0], memoria.n); // acabou de desenhar e voltou a apontar
      }
      function ligar(s, n) { rastros.forEach(o => { if (o !== s && o.n === n) o.n = 0 }); s.n = n; s.cand = 0 }
      function lerFolhas() { // recorta só a região do peito dos rostos vistos agora
        const t = performance.now(), v = rastros.filter(s => t - s.t < folga()); if (!v.length) return; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
        for (const { alvo: p } of v) { const cx = p.x - Math.sin(p.r) * 3.6 * p.u; x0 = Math.min(x0, cx - 2.8 * p.u); x1 = Math.max(x1, cx + 2.8 * p.u); y0 = Math.min(y0, p.y + p.u); y1 = Math.max(y1, p.y + 7.5 * p.u) }
        x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(video.videoWidth, x1); y1 = Math.min(video.videoHeight, y1); if (x1 - x0 < 24 || y1 - y0 < 24) return;
        const pares = [], sF = new Set(), sR = new Set();
        for (const m of Marcadores.ler(video, { x: x0, y: y0, l: x1 - x0, a: y1 - y0 })) if (gente.has(m.n)) for (const s of v) {
          const p = s.alvo, dx = (m.x - p.x) / p.u, dy = (m.y - p.y) / p.u, c = Math.cos(p.r), q = Math.sin(p.r), lado = Math.abs(dx * c + dy * q) < Math.abs(dx) ? dx * c + dy * q : dx; // o corpo inclina menos que a cabeça
          if (Math.abs(lado) < 2.2 && dy > 1 && dy < 7.5) pares.push([Math.abs(lado) * 2 + Math.abs(dy - 3.4) * .5, m.n, s]);
        }
        pares.sort((a, b) => a[0] - b[0]).forEach(([, n, s]) => {
          if (sF.has(n) || sR.has(s)) return; sF.add(n); sR.add(s); if (s.n === n) { s.cand = 0; return }
          if (!s.n && !rastros.some(o => o.n === n && t - o.t < folga()) || s.cand === n) ligar(s, n); else s.cand = n; // trocar uma ligação pede duas leituras iguais
        });
      }

      /* ---------- congelar, escolher a pessoa e editar ---------- */
      const cBoneco = t => ({ x: T.l / 2 + Math.sin(t * .9) * T.l * .16, y: alturaCena() * (desfile ? .5 : .4) + Math.sin(t * 1.7) * 10, u: Math.min(T.l * .26, alturaCena() * .17), r: Math.sin(t * 1.1) * .22, yaw: Math.sin(t * .7) * .55 });
      const donoBoneco = () => { if (!gente.has(alvoBoneco)) alvoBoneco = escolhiveis()[0].n; return alvoBoneco };
      function tirarQuadro() { // imagem parada + poses exatas nela
        const e = encaixe(), c = document.createElement('canvas'), k = copiar(c, c.getContext('2d'), e.vis, 1440), poses = lerRostos(c, e.vis, k); if (poses.length) seguir(poses);
        const t = performance.now(), quem = rastros.filter(s => t - s.t < 350).map(s => ({ s, pose: { ...s.alvo, x: (s.alvo.x - e.vis.x) * k, y: (s.alvo.y - e.vis.y) * k, u: s.alvo.u * k } }));
        return { c, k: k / e.k, quem };
      }
      function congelar(toque) {
        if (!ctx.rolando() || edicao || modal || desfile) return;
        if (modo === 'boneco') return abrirEdicao(donoBoneco(), null);
        if (!Rosto.det) return perguntar('Enfeitar quem?', n => abrirEdicao(n, null)); // enquanto carrega, desenha no boneco
        if (!temVideo()) return ctx.aviso('A câmera ainda está abrindo.');
        const q = tirarQuadro(), px = (toque ? toque.x : T.l / 2) * q.k, py = (toque ? toque.y : T.a / 2) * q.k, d = f => Math.hypot(f.pose.x - px, f.pose.y + f.pose.u * .3 - py);
        const f = q.quem.sort((a, b) => d(a) - d(b))[0]; if (!f || toque && d(f) > f.pose.u * 2.2) return toque ? 0 : ctx.aviso('Nenhum rosto aqui. Chegue mais perto.');
        if (!f.s.n && !ctx.solo) lerFolhas(); ctx.som('sino'); ctx.vibrar(30);
        const abrir = n => { ligar(f.s, n); abrirEdicao(n, { c: q.c, pose: f.pose, s: f.s }) }; if (f.s.n) abrir(f.s.n); else perguntar('Quem é?', abrir);
      }
      function perguntar(titulo, f) {
        fecharModal(); modal = document.createElement('div'); modal.className = 'dp-modal';
        modal.innerHTML = `<h2>${titulo}</h2><div class="dp-nomes dp-rola">${escolhiveis().map(j => `<button data-n="${j.n}" class="t${j.time}">${ctx.esc(j.nome)}</button>`).join('')}</div><button data-n="0">Voltar</button>`;
        modal.onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; ctx.som('toque'); fecharModal(); if (+b.dataset.n) f(+b.dataset.n) }; raiz.append(modal);
      }
      const fecharModal = () => { if (modal) modal.remove(); modal = null };
      function abrirEdicao(n, foto) { edicao = { n, foto }; sel = null; $('.dp-ed').hidden = false; atualizarEdicao() }
      function fecharEdicao() { if (!edicao) return; soltar(); const f = edicao.foto; if (f) memoria = { n: edicao.n, ate: performance.now() + 5000 }; else alvoBoneco = edicao.n; edicao = null; sel = null; $('.dp-ed').hidden = true; atualizarVisor() }
      function atualizarEdicao() {
        $('#dp-nome').innerHTML = ctx.esc(ctx.solo ? 'Capriche no enfeite!' : nomeDe(edicao.n)) + (ctx.solo ? '' : '<small>trocar</small>');
        raiz.querySelectorAll('[data-cor]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.cor === cor)); raiz.querySelectorAll('[data-gros]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.gros === gros)); raiz.querySelectorAll('[data-car]').forEach(b => b.setAttribute('aria-pressed', sel === 'c-' + b.dataset.car));
        $('#dp-tracos').hidden = !!sel; $('#dp-ajuste').hidden = !sel; atualizarVisor();
      }
      function poseEdicao() { // rosto grande e centrado entre as duas barras
        const cima = $('.dp-cab').offsetHeight, alto = T.a - cima - $('.dp-pe').offsetHeight, u = Math.min(T.l * .3, alto / 4.4), f = edicao.foto && edicao.foto.pose;
        return { x: T.l / 2, y: cima + alto * .52, u, r: f ? f.r : 0, yaw: f ? f.yaw : 0 };
      }

      /* ---------- desenhar com o dedo ---------- */
      const dedos = new Map(); let traco = null, arrasto = null;
      const carimboSel = () => sel && edicao && itens.get(edicao.n) && itens.get(edicao.n).get(sel);
      const posicao = e => { const r = T.c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } };
      function mudarCarimbo(m) { const it = carimboSel(); if (it) guardar(edicao.n, { ...it, a: ctx.eu.n, x: Math.round(limitar(m.x ?? it.x, -300, 300)), y: Math.round(limitar(m.y ?? it.y, -300, 300)), s: Math.round(limitar(m.s ?? it.s, 35, 260)) }) }
      function soltar() {
        if (traco && edicao) {
          const minhas = listaDe(edicao.n).filter(i => i.t === 'r');
          if (minhas.length >= MAX_TRACOS) ctx.aviso('Já tem desenho demais aqui!'); else if (minhas.filter(i => i.a === ctx.eu.n).length >= MAX_MEUS) ctx.aviso('Limite de traços. Desfaça algum.');
          else { const id = ctx.eu.n + '-' + Date.now().toString(36) + (serie++).toString(36); guardar(edicao.n, { i: id, a: ctx.eu.n, o: ordem + 1, t: 'r', c: cor, e: gros, p: compactar(traco) }); agendar(edicao.n, id) }
        }
        if (arrasto && edicao && arrasto.mexeu) agendar(edicao.n, sel); traco = arrasto = null; dedos.clear();
      }
      ctx.evento(T.c, 'pointerdown', e => {
        if (!ctx.rolando() || modal) return; const q = posicao(e); if (!edicao) return congelar(q); if (dedos.size >= 2) return;
        try { T.c.setPointerCapture(e.pointerId) } catch {} dedos.set(e.pointerId, q); const p = poseEdicao(), m = telaParaRosto(q.x, q.y, p), it = carimboSel();
        if (it) {
          if (dedos.size === 2) { const [a, b] = [...dedos.values()]; arrasto = { pinca: Math.hypot(a.x - b.x, a.y - b.y), s: it.s, mexeu: true }; return }
          const k = CARIMBOS[it.k], f = it.s / ESCALA; if (Math.abs(m.x - it.x / ESCALA) < k.l * f + .15 && Math.abs(m.y - it.y / ESCALA) < k.a * f + .15) arrasto = { dx: it.x / ESCALA - m.x, dy: it.y / ESCALA - m.y }; else { sel = null; atualizarEdicao() }
        } else if (dedos.size === 1) { traco = [m]; traco.ultimo = q }
      });
      ctx.evento(T.c, 'pointermove', e => {
        if (!edicao || !dedos.has(e.pointerId)) return; const q = posicao(e); dedos.set(e.pointerId, q);
        if (arrasto && arrasto.pinca) { if (dedos.size === 2) { const [a, b] = [...dedos.values()]; mudarCarimbo({ s: arrasto.s * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(20, arrasto.pinca) }) } return }
        const m = telaParaRosto(q.x, q.y, poseEdicao());
        if (arrasto) { arrasto.mexeu = true; mudarCarimbo({ x: (m.x + arrasto.dx) * ESCALA, y: (m.y + arrasto.dy) * ESCALA }) }
        else if (traco && Math.hypot(q.x - traco.ultimo.x, q.y - traco.ultimo.y) > 2.5) { traco.push(m); traco.ultimo = q; if (traco.length > 500) { soltar(); dedos.set(e.pointerId, q); traco = [m]; traco.ultimo = q } }
      });
      for (const tipo of ['pointerup', 'pointercancel']) ctx.evento(T.c, tipo, e => { if (dedos.has(e.pointerId)) soltar() });

      /* ---------- botões ---------- */
      const clique = (s, f) => ctx.evento($(s), 'click', () => { if (!ctx.rolando()) return; ctx.som('toque'); f() });
      clique('#dp-congela', () => congelar()); clique('#dp-tirar', tirarFoto); clique('#dp-tirar2', tirarFoto); clique('#dp-tentar', () => { Rosto.carregar(); atualizarVisor() });
      clique('#dp-pronto', () => { const n = edicao.n; fecharEdicao(); if (enfeitei(n)) { ctx.som('ponto'); ctx.vibrar(40) } });
      clique('#dp-nome', () => { if (!ctx.solo) perguntar(edicao.foto ? 'Quem é?' : 'Enfeitar quem?', n => { if (edicao.foto && rastros.includes(edicao.foto.s)) ligar(edicao.foto.s, n); edicao.n = n; sel = null; atualizarEdicao() }) });
      raiz.querySelectorAll('[data-cor]').forEach(b => ctx.evento(b, 'click', () => { cor = +b.dataset.cor; sel = null; ctx.som('toque'); atualizarEdicao() }));
      raiz.querySelectorAll('[data-gros]').forEach(b => ctx.evento(b, 'click', () => { gros = +b.dataset.gros; ctx.som('toque'); atualizarEdicao() }));
      raiz.querySelectorAll('[data-car]').forEach(b => {
        const k = b.dataset.car, c = CARIMBOS[k], g = b.firstElementChild.getContext('2d'), e = Math.min(48 / c.l, 44 / c.a); g.translate(52, 48); g.scale(e, e); g.lineWidth = .035; g.lineJoin = 'round'; c.pinta(g, () => 0);
        ctx.evento(b, 'click', () => { if (!edicao) return; const id = 'c-' + k; ctx.som('ponto'); if (!(itens.get(edicao.n) && itens.get(edicao.n).has(id))) { guardar(edicao.n, { i: id, a: ctx.eu.n, o: ordem + 1, t: 'c', k, x: 0, y: Math.round(c.y * ESCALA), s: ESCALA }); agendar(edicao.n, id) } sel = id; atualizarEdicao() });
      });
      const tamanho = f => { const it = carimboSel(); if (it) { mudarCarimbo({ s: it.s * f }); agendar(edicao.n, sel) } };
      clique('#dp-menor', () => tamanho(.88)); clique('#dp-maior', () => tamanho(1.14)); clique('#dp-fixa', () => { sel = null; atualizarEdicao() });
      clique('#dp-apaga', () => { const it = carimboSel(); if (it && it.a !== ctx.eu.n) return ctx.aviso('Só quem colocou pode apagar.'); if (it) { retirar(edicao.n, sel); agendar(edicao.n, sel) } sel = null; atualizarEdicao() });
      const meusAqui = () => listaDe(edicao.n).filter(i => i.a === ctx.eu.n);
      clique('#dp-desfaz', () => { const it = meusAqui().pop(); if (it) { retirar(edicao.n, it.i); agendar(edicao.n, it.i) } });
      let confirma = 0; const limpa = $('#dp-limpa');
      clique('#dp-limpa', () => { if (performance.now() > confirma) { if (!meusAqui().length) return; confirma = performance.now() + 2500; limpa.textContent = 'Tudo mesmo?'; ctx.depois(2500, () => { limpa.textContent = 'Limpar' }); return } confirma = 0; limpa.textContent = 'Limpar'; meusAqui().forEach(i => { retirar(edicao.n, i.i); agendar(edicao.n, i.i) }) });

      /* ---------- foto: fica só neste celular ---------- */
      function tirarFoto() {
        if (edicao || modal) return; let c, g;
        if (modo === 'camera') {
          if (!temVideo()) return ctx.aviso('A câmera ainda está abrindo.'); const q = tirarQuadro(); c = q.c; g = c.getContext('2d'); q.quem.forEach(f => f.s.n && pintarItens(g, listaDe(f.s.n), f.pose));
        } else { c = document.createElement('canvas'); c.width = T.l * 2; c.height = alturaCena() * 2; g = c.getContext('2d'); g.scale(2, 2); pintarSala(g, T.l, alturaCena(), agora); const p = cBoneco(agora); pintarBoneco(g, p, true); pintarItens(g, listaDe(donoBoneco()), p); g.setTransform(1, 0, 0, 1, 0, 0) }
        const h = Math.round(c.width * .05); g.font = `${h}px "Lilita One", sans-serif`; g.textAlign = 'center'; g.lineWidth = h * .22; g.lineJoin = 'round'; g.strokeStyle = '#7d0f1d'; g.fillStyle = '#fff8ef'; g.strokeText('Natal em família', c.width / 2, c.height - h * .7); g.fillText('Natal em família', c.width / 2, c.height - h * .7);
        ctx.som('sino'); ctx.vibrar(40); modal = document.createElement('div'); modal.className = 'dp-modal dp-foto'; const img = new Image(); img.alt = 'Foto com os enfeites'; img.src = c.toDataURL('image/jpeg', .9); img.draggable = false;
        img.addEventListener('contextmenu', e => e.stopPropagation()); // a base cancela esse evento no document; aqui ele precisa valer
        const p = document.createElement('p'), b = document.createElement('button'); p.textContent = 'Segure o dedo na foto para salvar'; b.textContent = 'Fechar'; b.className = 'ouro'; b.onclick = fecharModal; modal.append(img, p, b); raiz.append(modal);
      }

      /* ---------- desfile e votação ---------- */
      function avatar(c, n) { const g = c.getContext('2d'), l = c.width, a = c.height; g.clearRect(0, 0, l, a); const p = { x: l / 2, y: a * .52, u: l * .25, r: 0, yaw: 0 }; pintarBoneco(g, p); pintarItens(g, listaDe(n), p) }
      function pintarDesfile() {
        const d = $('.dp-desfile'), outros = [...gente.values()].filter(j => j.n !== ctx.eu.n && (j.on || itens.has(j.n))).sort((a, b) => listaDe(b.n).length - listaDe(a.n).length); const rola = $('.dp-cartas'), y = rola ? rola.scrollTop : 0;
        if (fechado) {
          const v = vencedores(), c = contagem(), quem = [...new Set(v.flatMap(n => listaDe(n).filter(i => i.a !== n).map(i => i.a)))].map(nomeDe).map(ctx.esc);
          d.innerHTML = v.length ? `<h2>${v.length > 1 ? 'Os mais produzidos' : 'O mais produzido'}</h2><div class="dp-venceu"><div>${v.slice(0, 2).map(n => `<canvas width="276" height="300" data-av="${n}"></canvas>`).join('')}</div><h2>${v.map(n => ctx.esc(nomeDe(n))).join(' e ')}</h2><p>${c.get(v[0])} ${c.get(v[0]) > 1 ? 'votos' : 'voto'}${v.length > 1 ? ' cada' : ''}</p>${quem.length ? `<p>Arte de ${quem.join(', ')}: +200 pontos</p>` : ''}</div>`
            : `<h2>${ctx.solo ? 'Que elegância!' : 'Ninguém votou'}</h2><div class="dp-venceu"><canvas width="276" height="300" data-av="${ctx.eu.n}"></canvas><p>${ctx.solo ? 'Na festa, a família vota no melhor.' : 'Todos ficaram lindos!'}</p></div>`;
        } else if (!outros.length) d.innerHTML = `<h2>Desfile!</h2><div class="dp-venceu"><canvas width="276" height="300" data-av="${ctx.eu.n}"></canvas><p>Faça pose e tire uma foto. Na festa, todos votam aqui.</p></div>`;
        else d.innerHTML = `<h2>Desfile!</h2><p>${votos.has(ctx.eu.n) ? 'Voto em ' + ctx.esc(nomeDe(votos.get(ctx.eu.n))) + '. Dá para trocar.' : 'Toque no mais bem produzido'}</p><div class="dp-cartas dp-rola">${outros.map(j => `<button data-voto="${j.n}" aria-pressed="${votos.get(ctx.eu.n) === j.n}"><canvas width="184" height="200" data-av="${j.n}"></canvas><span>${ctx.esc(j.nome)}</span></button>`).join('')}<button disabled><canvas width="184" height="200" data-av="${ctx.eu.n}"></canvas><span>Você</span></button></div>`;
        d.querySelectorAll('[data-av]').forEach(c => avatar(c, +c.dataset.av)); const r = $('.dp-cartas'); if (r) r.scrollTop = y;
      }
      ctx.evento($('.dp-desfile'), 'click', e => { const b = e.target.closest('[data-voto]'); if (!b || fechado) return; votos.set(ctx.eu.n, +b.dataset.voto); votoPendente = +b.dataset.voto; ctx.som('ponto'); ctx.vibrar(30); pintarDesfile(); conferirVotos() });
      const quemEsta = () => [...gente.values()].map(j => j.n + j.nome + j.on).join();
      function abrirDesfile() { desfile = true; assinatura = quemEsta(); if (modal && !modal.matches('.dp-foto')) fecharModal(); fecharEdicao(); video.style.height = '40%'; video.style.objectPosition = '50% 15%'; temVisto = false; // corta mais embaixo, para não perder os chapéus
        $('.dp-desfile').hidden = false; $('.dp-base').hidden = true; $('#dp-tirar2').hidden = false; ctx.som('vitoria'); atualizarVisor(); pintarDesfile() }
      function conferirVotos() { // todos votaram: adianta o resultado
        if (fechado) { pontuar(); pintarDesfile(); return } if (adiantado) return;
        const on = [...gente.values()].filter(j => j.on); if (desfile && on.length > 1 && on.every(j => votos.has(j.n))) adiantado = true, ctx.depois(2500, () => { if (!fechado) { fecharVotos(); ctx.depois(RESULTADO * 1000, ctx.terminar) } });
      }
      function fecharVotos() { fechado = true; ctx.som('sino'); pontuar(); pintarDesfile() }
      let assinatura = ''; ctx.cada(4000, () => { if (desfile && !fechado && votos.has(ctx.eu.n)) votoPendente = votos.get(ctx.eu.n) }); // repete o voto, caso a rede tenha perdido
      ctx.cada(300, () => {
        if (!desfile && ctx.rolando() && ctx.restante() <= DESFILE) abrirDesfile(); if (desfile && !fechado && ctx.restante() <= RESULTADO) fecharVotos();
        if (desfile && !fechado) { const s = quemEsta(); if (s !== assinatura) { assinatura = s; pintarDesfile() } conferirVotos() }
        if (desfile) mudou.forEach(n => raiz.querySelectorAll(`[data-av="${n}"]`).forEach(c => avatar(c, n))); mudou.clear(); atualizarVisor();
      });

      /* ---------- textos da tela ao vivo ---------- */
      function atualizarVisor() {
        const carregando = modo === 'camera' && !Rosto.det && !Rosto.erro, falhou = modo === 'camera' && !!Rosto.erro, t = performance.now(), vistos = rastros.filter(s => t - s.t < folga());
        const novo = edicao ? 'edita' + !!sel : carregando ? 'carga' : falhou ? 'falhou' : modo === 'boneco' ? 'boneco' : !vistos.length ? 'procura' : vistos.some(s => s.n) ? 'pronto' : 'quem';
        const sub = Math.min(99, Math.round(Rosto.baixado / Rosto.total * 100)); $('.dp-dica').style.top = edicao ? $('.dp-cab').offsetHeight + 8 + 'px' : '12px'; $('.dp-dica').hidden = desfile || novo === 'editafalse' && !!meusAqui().length;
        if (novo !== visor) {
          visor = novo; const vazioAinda = 'Use o dedo ou um carimbo';
          $('#dp-dica').innerHTML = { editafalse: vazioAinda, editatrue: 'Arraste para encaixar', carga: 'Preparando a câmera mágica: <b></b><div class="dp-barra"><i></i></div>', falhou: 'O rastreio não carregou. Desenhe no boneco.', boneco: 'Sem câmera: enfeite o boneco', procura: 'Aponte para o rosto de alguém', pronto: 'Toque no rosto para enfeitar', quem: 'Toque no rosto e diga quem é' }[novo];
          $('#dp-tentar').hidden = novo !== 'falhou'; $('#dp-congela').textContent = novo === 'carga' || novo === 'falhou' || novo === 'boneco' ? 'Desenhar no boneco' : 'Congelar e desenhar';
        }
        if (novo === 'carga') { $('#dp-dica b').textContent = sub + '%'; $('.dp-barra i').style.width = sub + '%' }
      }
      atualizarVisor();

      /* ---------- laço de desenho ---------- */
      function etiqueta(g, texto, x, y, cor) { g.font = '700 15px Nunito, system-ui, sans-serif'; const l = Math.min(170, g.measureText(texto).width) + 20; x = limitar(x, l / 2 + 6, T.l - l / 2 - 6); g.fillStyle = cor; g.beginPath(); g.roundRect(x - l / 2, y - 14, l, 28, 14); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, x, y + 1, 170) }
      function suavizar(s, dt, t) { // o rosto é lido ~15 vezes por segundo; aqui ele anda a 60
        const q = Math.min(.12, (t - s.t) / 1000), a = 1 - Math.exp(-dt * 24), b = 1 - Math.exp(-dt * 13), p = s.p, r = Math.atan2(Math.sin(s.alvo.r - p.r), Math.cos(s.alvo.r - p.r));
        p.x += (s.alvo.x + s.vx * q - p.x) * a; p.y += (s.alvo.y + s.vy * q - p.y) * a; p.u += (s.alvo.u - p.u) * b; p.r += r * b; p.yaw += (s.alvo.yaw - p.yaw) * b;
      }
      function pintarEdicao(g) {
        const p = poseEdicao(), f = edicao.foto; g.fillStyle = '#33110f'; g.fillRect(0, 0, T.l, T.a);
        if (f) { const k = p.u / f.pose.u; g.drawImage(f.c, p.x - f.pose.x * k, p.y - f.pose.y * k, f.c.width * k, f.c.height * k) } else { pintarSala(g, T.l, T.a, 0); pintarBoneco(g, p, true) }
        pintarItens(g, listaDe(edicao.n), p);
        if (traco) pintarItens(g, [{ t: 'r', c: cor, e: gros, p: traco.flatMap(m => [m.x * ESCALA, m.y * ESCALA]) }], p);
        const it = carimboSel(); if (sel && !it) { sel = null; atualizarEdicao() }
        if (it) { const c = CARIMBOS[it.k], e = it.s / ESCALA; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(p.u, p.u); g.translate(giro(p.yaw).X(it.x / ESCALA, c.fundo), it.y / ESCALA); g.lineWidth = 2.5 / p.u; g.setLineDash([.1, .08]); g.strokeStyle = '#ffc94d'; g.beginPath(); g.roundRect(-c.l * e - .06, -c.a * e - .06, c.l * e * 2 + .12, c.a * e * 2 + .12, .12); g.stroke(); g.restore() }
      }
      ctx.quadro((dt, seg) => {
        const g = T.g, t = performance.now(); agora = seg; g.clearRect(0, 0, T.l, T.a); if (edicao) return pintarEdicao(g); if (modal) return;
        if (modo === 'boneco') { const a = alturaCena(), p = cBoneco(seg), n = donoBoneco(); pintarSala(g, T.l, a, seg); g.save(); g.beginPath(); g.rect(0, 0, T.l, a); g.clip(); pintarBoneco(g, p, true); pintarItens(g, listaDe(n), p); g.restore(); if (!ctx.solo && !desfile) etiqueta(g, nomeDe(n), p.x, p.y + p.u * 2.6, '#33110fd9'); return }
        if (!temVideo()) return;
        // folha e rosto em quadros diferentes; a folha passa na frente quando vence, senão um celular lento nunca a leria
        if (!ctx.solo && t >= proxFolha && rastros.length) { lerFolhas(); proxFolha = performance.now() + 330 } else if (Rosto.det && t >= proxDet) detectar();
        const e = encaixe(), depois = performance.now(); if (temVisto) g.drawImage(quadroVisto, 0, 0, T.l, alturaCena()); rastros.forEach(s => {
          if (temVisto) s.p = { ...s.alvo }; else suavizar(s, dt, depois); const idade = depois - s.t; if (idade > folga()) return; g.globalAlpha = limitar((folga() - idade) / 150, 0, 1); const p = paraTela(s.p, e);
          if (s.n) pintarItens(g, listaDe(s.n), p); if (!desfile && !ctx.solo) { const j = gente.get(s.n); etiqueta(g, j ? j.nome : 'Quem é?', p.x, p.y + p.u * 1.75, j ? (j.time ? '#12694ae6' : '#b3192ae6') : '#33110fd9') }
        }); g.globalAlpha = 1;
      });

      ctx.palco._dp = { rastros: () => rastros, itens, votos, Rosto, listaDe, encaixe }; // só para os testes
    }
  });
}
