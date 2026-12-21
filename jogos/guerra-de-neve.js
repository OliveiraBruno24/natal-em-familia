/* Guerra de neve: mata-mata em realidade aumentada.
   A câmera lê a folha numerada no peito de cada pessoa. Quem atira avisa só o alvo;
   o alvo confere e confirma. Cada acerto congela por 3 s; o terceiro, por 8 s.
   As bolas vêm dos montinhos: folhas A a F no chão ou, sem elas, montinhos virtuais.
   Nenhuma imagem sai do celular. */
{
  const BOLAS = 5, ACERTOS = 3;
  const VOO = 350;            // ms da bola até o centro
  const ESPERA = 400;         // ms entre arremessos
  const MEMORIA = 400;        // ms em que uma folha vista ainda vale na mira
  const RECARGA = 450;        // ms segurando o botão para juntar cada bola
  const GELO_CURTO = 3000, GELO = 8000, ESCUDO = 2000;
  const PERTO = 2500;         // ms em que o montinho ainda vale depois de sair da imagem
  const TAMANHO_PERTO = .09;  // lado da folha / menor lado do vídeo: perto de 1,5 m
  const MONTES = [-.55, 1.5, 3.5], DIST_MONTE = 1.5, CHAO = -1.4; // montinhos virtuais: direção, distância e altura
  const PONTOS = { acerto: 20, gelo: 40, boneco: 10, derrubar: 10, defesa: 5 };
  const COR = { time: ['#e8364a', '#1fa06f'], ouro: '#ffc94d', neve: '#fff8ef', tinta: '#33110f', gelo: '#9fdcf5' };
  const TITULO = '"Lilita One",Nunito,system-ui,sans-serif';
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  const ICONE = {
    bola: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#b3d6e8"/><circle cx="29" cy="28.5" r="23.5" fill="#fff"/><circle cx="22" cy="20" r="4" fill="#dcedf5"/><circle cx="37" cy="30" r="3" fill="#dcedf5"/><circle cx="19" cy="36" r="2.6" fill="#dcedf5"/></svg>`,
    floco: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4v24M5.6 10l20.8 12M26.4 10 5.6 22M12.5 5.5 16 9l3.5-3.5M12.5 26.5 16 23l3.5 3.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>`,
    recarga: `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M26 16a10 10 0 1 1-3-7.2"/><path d="M24 3v7h-7"/></svg>`,
    camera: `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path d="M3 10h6l3-4h8l3 4h6v16H3Z"/><circle cx="16" cy="17" r="5"/></svg>`
  };

  /* Cristais de gelo saindo dos cantos, para a tela de congelado. */
  function geada() {
    let d = '';
    const ramo = (x, y, ang, tam, nivel) => {
      const fx = x + Math.cos(ang) * tam, fy = y + Math.sin(ang) * tam;
      d += `M${x.toFixed(1)} ${y.toFixed(1)}L${fx.toFixed(1)} ${fy.toFixed(1)}`;
      if (nivel) for (const p of [.35, .6, .82]) for (const lado of [-1, 1])
        ramo(x + (fx - x) * p, y + (fy - y) * p, ang + lado * 1.05, tam * (.52 - p * .28), nivel - 1);
    };
    [[0, 0, .3, 62], [0, 0, 1.2, 66], [100, 0, 2.85, 58], [100, 0, 1.95, 70], [0, 200, -.4, 64], [0, 200, -1.25, 62], [100, 200, -2.8, 62], [100, 200, -1.85, 66], [0, 96, .1, 26], [100, 108, 3.1, 26]]
      .forEach(r => ramo(...r, 2));
    return `<svg class="gn-geada" viewBox="0 0 100 200" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  }

  /* Bola de neve estourada na tela inteira. */
  function estouro() {
    let d = '';
    for (let i = 0; i < 64; i++) {
      const a = i * 2.4, longe = Math.sqrt(i / 64) * 118, r = i < 26 ? 24 - i * .4 : 5 + i * 7 % 9;
      d += `<circle cx="${(50 + Math.cos(a) * longe * .62).toFixed(1)}" cy="${(100 + Math.sin(a) * longe).toFixed(1)}" r="${r.toFixed(1)}" fill="${i % 4 ? '#fff' : '#dff0f8'}"/>`;
    }
    return `<svg class="gn-estouro" viewBox="0 0 100 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${d}</svg>`;
  }

  const ESTILO = `<style>
    .gn-raiz{position:absolute;inset:0;overflow:hidden;background:#17324d}
    .gn-raiz video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .gn-raiz video[hidden],.gn-raiz [hidden]{display:none!important}
    .gn-raiz canvas{touch-action:none}
    .gn-hud{position:absolute;inset:0;pointer-events:none;z-index:2}
    .gn-frio{position:absolute;left:12px;top:12px;display:flex;gap:4px;padding:6px;border-radius:99px;background:#33110fc7}
    .gn-frio span{width:32px;height:32px;padding:4px;border-radius:50%;color:#ffffff70;box-shadow:inset 0 0 0 2px #ffffff40}
    .gn-frio .levou{background:#e3f6ff;color:#0b6fa8;box-shadow:0 0 10px #9fdcf5}
    .gn-frio svg{width:100%;height:100%;display:block}
    .gn-camera{position:absolute;right:12px;top:12px;width:auto!important;min-height:44px!important;padding:6px 14px!important;display:flex;align-items:center;gap:8px;font-size:15px!important;pointer-events:auto}
    .gn-camera svg{width:22px;height:22px}
    .gn-avisos{position:absolute;left:12px;right:12px;top:62px;display:flex;flex-direction:column;align-items:center;gap:6px}
    .gn-avisos p{margin:0;max-width:100%;padding:5px 14px;border-radius:99px;background:#33110fd9;color:#fff8ef;font-size:15px;line-height:1.35;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;animation:gn-entra .2s ease-out}
    .gn-avisos p.forte{background:#ffc94d;color:#33110f;font-weight:800}
    @keyframes gn-entra{from{transform:translateY(-12px);opacity:0}}
    .gn-baixo{position:absolute;left:0;right:0;bottom:0;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;justify-items:center;padding:0 8px calc(16px + env(safe-area-inset-bottom))}
    .gn-raiz .gn-jogar{position:relative;width:128px;height:128px;border-radius:50%;padding:0;display:grid;place-items:center;pointer-events:auto;touch-action:none;box-shadow:0 5px 0 #0005,0 0 0 3px #33110f55;background:conic-gradient(#fff8ef calc(var(--p,0)*1%),#b3192a 0)}
    .gn-jogar:before{content:"";position:absolute;inset:8px;border-radius:50%;background:#d63345}
    .gn-jogar svg{position:relative;width:62px;height:62px;margin-top:-22px}
    .gn-jogar b{position:absolute;left:0;right:0;bottom:21px;text-align:center;font-size:18px;line-height:1.1;color:#fff}
    .gn-vazio .gn-jogar:before{background:#7d0f1d}.gn-vazio .gn-jogar svg{display:none}
    .gn-vazio .gn-jogar b{bottom:auto;top:50%;transform:translateY(-50%);font-size:16px}
    .gn-vazio.gn-perto .gn-jogar:before{background:#12694a}
    .gn-procure{position:absolute;left:12px;right:12px;bottom:calc(156px + env(safe-area-inset-bottom));display:flex;justify-content:center}
    .gn-procure span{padding:6px 16px;border-radius:99px;background:#fff8ef;color:#b3192a;font-weight:800;font-size:16px;line-height:1.3;box-shadow:0 2px 10px #0006}
    .gn-lado{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:14px;line-height:1.2;color:#fff8ef;text-shadow:0 1px 3px #000,0 0 6px #000}
    .gn-raiz .gn-recarregar{width:66px;height:66px;min-height:0;border-radius:50%;padding:0;display:grid;place-items:center;pointer-events:auto;touch-action:none;color:#33110f;position:relative;background:conic-gradient(#12694a calc(var(--p,0)*1%),#ffc94d 0)}
    .gn-recarregar:before{content:"";position:absolute;inset:6px;border-radius:50%;background:#ffc94d}
    .gn-recarregar svg{position:relative;width:32px;height:32px}
    .gn-raiz:not(.gn-perto) .gn-recarregar{opacity:.5}
    .gn-perto:not(.gn-cheio) .gn-recarregar{animation:gn-pulsa .7s ease-in-out infinite alternate}
    @keyframes gn-pulsa{to{transform:scale(1.13);box-shadow:0 0 22px #ffc94d}}
    .gn-bolas{height:66px;display:flex;align-items:center;gap:7px;padding:0 13px;border-radius:99px;background:#33110fc7}
    .gn-bolas svg{width:30px;height:30px;display:block}
    .gn-bolas .num{font-size:32px;min-width:19px;text-align:center}
    .gn-gelo{position:absolute;inset:0;z-index:5;overflow:hidden;display:grid;place-content:center;justify-items:center;gap:6px;text-align:center;padding:20px;color:#0c3a55;background:radial-gradient(ellipse at center,#d8f2fcd9 20%,#8fcfeaf2 100%);box-shadow:inset 0 0 0 14px #e9f9ff,inset 0 0 90px 30px #fff;animation:gn-fecha .55s ease-out}
    @keyframes gn-fecha{from{box-shadow:inset 0 0 0 0 #e9f9ff,inset 0 0 0 0 #fff}}
    .gn-gelo svg.gn-geada,.gn-gelo svg.gn-estouro{position:absolute;inset:0;width:100%;height:100%}
    .gn-geada{animation:gn-geia .6s ease-out}
    @keyframes gn-geia{from{transform:scale(1.7);opacity:0}}
    .gn-gelo .gn-estouro{overflow:visible}.gn-estouro{opacity:0;z-index:2;pointer-events:none;animation:gn-estoura 1s ease-out}
    @keyframes gn-estoura{0%{transform:scale(.15);opacity:1}18%{transform:scale(1.15);opacity:1}45%{transform:scale(1.2) translateY(2%);opacity:1}100%{transform:scale(1.25) translateY(14%);opacity:0}}
    .gn-gelo>*:not(svg){position:relative}
    .gn-gelo h2{font-size:50px;color:#0b4f76}.gn-gelo .num{font-size:120px;color:#0b4f76}
    .gn-gelo p{margin:0;font-size:24px;line-height:1.25;font-weight:800;overflow-wrap:anywhere}.gn-gelo small{font-size:18px;font-weight:800}
    .gn-gelo .gn-frio{left:auto;top:auto;gap:8px}.gn-gelo .gn-frio span{width:46px;height:46px}
    @media(max-height:560px){.gn-raiz .gn-jogar{width:104px;height:104px}.gn-jogar b{bottom:15px;font-size:16px}.gn-jogar svg{width:48px;height:48px}.gn-gelo .num{font-size:84px}.gn-procure{bottom:calc(130px + env(safe-area-inset-bottom))}}
  </style>`;

  function montar(ctx) {
    const agora = () => performance.now();
    const { eu, solo } = ctx;
    const raiz = document.createElement('div');
    raiz.className = 'gn-raiz';
    raiz.innerHTML = ESTILO + '<video playsinline muted autoplay hidden></video>';
    ctx.palco.append(raiz);
    const video = raiz.querySelector('video');
    video.muted = true; // o atributo sozinho não basta em todos os navegadores
    const tela = ctx.tela(), g = tela.g;
    raiz.append(tela.c);
    const FLOCOS = `<div class="gn-frio" role="img">${`<span>${ICONE.floco}</span>`.repeat(ACERTOS)}</div>`;
    raiz.insertAdjacentHTML('beforeend', `
      <div class="gn-hud">
        ${FLOCOS}
        <button class="gn-camera" hidden>${ICONE.camera}Ligar câmera</button>
        <div class="gn-avisos" aria-live="polite"></div>
        <div class="gn-procure" hidden><span></span></div>
        <div class="gn-baixo">
          <div class="gn-lado"><button class="gn-recarregar" aria-label="Segure para juntar neve">${ICONE.recarga}</button>Juntar neve</div>
          <button class="gn-jogar">${ICONE.bola}<b>Jogar</b></button>
          <div class="gn-lado"><div class="gn-bolas">${ICONE.bola}<span class="num"></span></div>Bolas</div>
        </div>
      </div>
      <div class="gn-gelo" hidden>${geada()}<h2>Congelado!</h2><p></p><div class="num"></div>${FLOCOS}<small></small>${estouro()}</div>`);
    const $ = s => raiz.querySelector(s);
    const botao = $('.gn-jogar'), rotulo = $('.gn-jogar b'), recarregar = $('.gn-recarregar'), painelGelo = $('.gn-gelo');

    /* ---------- estado ---------- */
    let acertos = 0, bolas = BOLAS, ultimoTiro = 0, contagemTiros = 0;
    let geladoAte = 0, escudoAte = 0, seguro = null;
    let camera = null, minhaCamera = null;
    const vistos = new Map();     // número -> última leitura da folha no peito
    const montes = new Map();     // número -> última leitura da folha de montinho
    let montesReais = false, pertoAte = 0;
    const gelados = new Map();    // uid -> até quando está congelado
    const treinoFolhas = new Map(); // no treino, folhas soltas também servem de alvo
    const pendentes = new Map();  // tiro enviado, esperando a confirmação do alvo
    const voando = [], flocos = [], textos = [];
    let bonecos = [], contra = [], tremor = 0, brilho = 0;
    let porNumero = new Map(), porUid = new Map(), haInimigo = false;

    const congelado = () => agora() < geladoAte, perto = () => agora() < pertoAte;
    // Sem câmera não dá para ler as folhas do chão: esse jogador fica com os virtuais.
    const montesVirtuais = () => !montesReais || !camera;
    const comBonecos = () => solo || !camera || !haInimigo;

    function atualizarGente() {
      const lista = ctx.jogadores();
      porNumero = new Map(lista.map(j => [j.n, j]));
      porUid = new Map(lista.map(j => [j.uid, j]));
      haInimigo = lista.some(j => j.on && j.time !== eu.time);
    }
    atualizarGente();
    ctx.cada(500, atualizarGente);
    const nomeDe = uid => uid === eu.uid ? eu.nome : (porUid.get(uid) || treinoFolhas.get(uid) || { nome: 'Alguém' }).nome;

    function avisar(texto, forte) {
      const p = document.createElement('p'), caixa = $('.gn-avisos');
      p.textContent = texto; if (forte) p.className = 'forte';
      caixa.append(p);
      while (caixa.children.length > 2) caixa.firstChild.remove();
      ctx.depois(forte ? 2800 : 3400, () => p.remove());
    }

    function atualizarHud() {
      const p = perto();
      raiz.classList.toggle('gn-vazio', bolas === 0); raiz.classList.toggle('gn-perto', p); raiz.classList.toggle('gn-cheio', bolas === BOLAS);
      rotulo.innerHTML = bolas ? 'Jogar' : p ? 'Segure ou<br>chacoalhe' : 'Sem neve!';
      $('.gn-bolas .num').textContent = bolas;
      for (const caixa of raiz.querySelectorAll('.gn-frio')) {
        caixa.setAttribute('aria-label', `Levou ${acertos} de ${ACERTOS}`);
        [...caixa.children].forEach((e, i) => e.classList.toggle('levou', i < acertos));
      }
      Object.assign(raiz.dataset, { bolas, acertos, gelado: congelado() ? 1 : 0, camera: camera ? 1 : 0, perto: p ? 1 : 0, montes: montesVirtuais() ? 'virtuais' : 'reais' });
    }

    /* ---------- câmera ---------- */
    function semCamera() { camera = null; video.hidden = true; $('.gn-camera').hidden = !navigator.mediaDevices; vistos.clear(); montes.clear(); atualizarHud() }
    function usarCamera(stream) {
      camera = stream; video.srcObject = stream; video.hidden = false; $('.gn-camera').hidden = true;
      const tocar = video.play(); if (tocar) tocar.catch(() => {});
      stream.getVideoTracks().forEach(t => ctx.evento(t, 'ended', () => camera === stream && semCamera()));
      atualizarHud();
    }
    // Quem entrou atrasado não passou pela tela que pede a câmera: pode ligar por aqui.
    ctx.evento($('.gn-camera'), 'click', async () => {
      const b = $('.gn-camera'); b.disabled = true;
      try { for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) if (E && E.requestPermission) await E.requestPermission() } catch {}
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        if (!raiz.isConnected) { s.getTracks().forEach(t => t.stop()); return }
        minhaCamera = s; usarCamera(s);
      } catch { if (raiz.isConnected) avisar('Câmera bloqueada no navegador') }
      b.disabled = false;
    });
    ctx.aoLimpar(() => { video.srcObject = null; if (minhaCamera) minhaCamera.getTracks().forEach(t => t.stop()) });
    ctx.evento(document, 'visibilitychange', () => { if (!document.hidden && camera) { const p = video.play(); if (p) p.catch(() => {}) } });
    if (ctx.stream && ctx.stream.active) usarCamera(ctx.stream); else semCamera();

    /* ---------- leitura das folhas ---------- */
    let lado = 640, proximaLeitura = 0, custo = 0, leituras = 0, leiturasChao = 0, vez = 0, intervalo = 100;
    const paraTela = p => { // coordenadas do vídeo -> tela, com object-fit: cover
      const e = Math.max(tela.l / video.videoWidth, tela.a / video.videoHeight);
      return { x: (p.x - video.videoWidth / 2) * e + tela.l / 2, y: (p.y - video.videoHeight / 2) * e + tela.a / 2 };
    };
    function lerFolhas() { // síncrona: nunca há duas leituras ao mesmo tempo
      const ini = agora();
      if (!camera || ini < proximaLeitura || document.hidden || congelado() || video.readyState < 2 || !video.videoWidth) return;
      const L = video.videoWidth, A = video.videoHeight, menor = Math.min(L, A);
      // Uma leitura do chão a cada três; duas a cada três quando a pessoa procura neve.
      const procura = bolas === 0 || (temGiro && olhar.frente[2] < -.45), resto = ++vez % 3;
      const chao = procura ? resto !== 0 : resto === 0;
      let achados = [];
      try {
        if (chao) { // alterna a imagem inteira (montinho perto, em qualquer canto) e o centro ampliado (longe)
          const tudo = ++leiturasChao % 3 !== 0, q = Math.min(lado, menor);
          achados = Marcadores.lerParede(video, tudo ? { x: 0, y: 0, l: L, a: A } : { x: Math.round((L - q) / 2), y: Math.round((A - q) / 2), l: q, a: q }, tudo && lado < 640 ? 640 : 800);
        } else { // uma em cada quatro vê a imagem mais aberta (reduzida), para quem está bem perto
          const aberta = ++leituras % 4 === 0 && menor > lado * 1.2, r = aberta ? menor : Math.min(lado, menor);
          achados = Marcadores.ler(video, { x: Math.round((L - r) / 2), y: Math.round((A - r) / 2), l: r, a: r }, aberta ? 480 : 800);
        }
      } catch (e) { console.warn(e) }
      const t = agora();
      for (const m of achados) if (chao) registrarMonte(m, t, menor); else if (m.n !== eu.n) registrarVista(m, t);
      custo = custo ? custo * .8 + (t - ini) * .2 : t - ini;
      if (custo > 40 && lado > 480) { lado = 480; custo = 0 } // celular mais lento: recorte menor
      intervalo = Math.max(100, custo * 2.2);
      proximaLeitura = ini + intervalo - 10;
    }
    function registrarVista(m, t) {
      const cantos = m.cantos.map(paraTela), c = paraTela(m);
      const tam = Math.hypot(cantos[0].x - cantos[1].x, cantos[0].y - cantos[1].y);
      const dist = Math.hypot(c.x - tela.l / 2, c.y - tela.a / 2);
      const v = vistos.get(m.n) || { n: m.n, naMira: -1e9, desenho: null };
      Object.assign(v, { cantos, x: c.x, y: c.y, tam, dist, t });
      if (dist < Math.max(56, tam * 1.5)) v.naMira = t; // a folha é menor que a pessoa: folga
      vistos.set(m.n, v);
    }
    function registrarMonte(m, t, menor) {
      const maior = q => Math.max(...q.map((p, i) => Math.hypot(p.x - q[(i + 1) % 4].x, p.y - q[(i + 1) % 4].y))); // deitada, um lado encolhe
      const rel = maior(m.cantos) / menor, c = paraTela(m), cantos = m.cantos.map(paraTela), l = maior(cantos);
      const area = Math.abs(cantos.reduce((s, p, i) => { const q = cantos[(i + 1) % 4]; return s + p.x * q.y - q.x * p.y }, 0)) / 2;
      const antes = montes.get(m.n), certo = !!antes && (antes.certo || t - antes.t < 1500);
      montes.set(m.n, { x: c.x, y: c.y, l, achatado: limitar(area / (l * l), .25, 1), t, certo, desenho: antes && t - antes.t < 900 ? antes.desenho : null });
      if (!certo) return; // uma leitura solta pode ser engano: espera a segunda
      if (!montesReais) { montesReais = true; ctx.enviar('montes', {}); atualizarHud() }
      if (rel >= TAMANHO_PERTO) pertoAte = t + PERTO;
    }
    ctx.cada(33, lerFolhas);

    const janela = () => Math.max(MEMORIA, intervalo * 2.6);
    function donoDaFolha(n) {
      if (!solo) return porNumero.get(n);
      const uid = 'folha-' + n;
      if (!treinoFolhas.has(uid)) treinoFolhas.set(uid, { uid, n, nome: 'Folha ' + n, time: (n + 1) % 2, on: true, acertos: 0 });
      return treinoFolhas.get(uid);
    }
    function naMira() { // inimigo mais perto do centro; se não houver, um aliado
      let melhor = null;
      for (const v of vistos.values()) {
        if (agora() - v.naMira > janela()) continue;
        const j = donoDaFolha(v.n); if (!j || !j.on) continue;
        const nota = v.dist + (j.time === eu.time ? 1e4 : 0);
        if (!melhor || nota < melhor.nota) melhor = { nota, v, j };
      }
      return melhor;
    }

    /* ---------- giroscópio: direção da câmera no ambiente ---------- */
    // Três vetores no mundo (z para cima): direita e topo da tela, e para onde a câmera olha.
    const olhar = { dir: [1, 0, 0], topo: [0, 1, 0], frente: [0, 0, 0] };
    let temGiro = false, norte = 0, arraste = 0, inclina = -.1, foco = 600;
    function olharSemGiro() {
      const s = Math.sin(inclina), c = Math.cos(inclina);
      olhar.dir = [1, 0, 0]; olhar.topo = [0, -s, c]; olhar.frente = [0, c, s];
    }
    olharSemGiro();
    ctx.evento(window, 'deviceorientation', e => {
      if (e.alpha == null || e.beta == null || e.gamma == null) return;
      const G = Math.PI / 180, [a, b, c] = [e.alpha * G, e.beta * G, e.gamma * G];
      const sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), sc = Math.sin(c), cc = Math.cos(c);
      const x = [ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, -cb * sc], y = [-sa * cb, ca * cb, sb];
      const z = [ca * sc + sa * sb * cc, sa * sc - ca * sb * cc, cb * cc];
      const o = ((screen.orientation && screen.orientation.angle) || 0) * G, so = Math.sin(o), co = Math.cos(o);
      const novo = { dir: x.map((v, i) => v * co - y[i] * so), topo: x.map((v, i) => v * so + y[i] * co), frente: z.map(v => -v) };
      if (!temGiro) { temGiro = true; Object.assign(olhar, novo); norte = rumo() }
      else for (const k in novo) olhar[k] = olhar[k].map((v, i) => v + (novo[k][i] - v) * .5); // tira o tremido
    });
    // Para que lado a câmera aponta na horizontal; continua firme com o celular virado para o chão.
    function rumo() {
      const { frente: f, topo: u } = olhar, c = Math.hypot(f[0], f[1]);
      return Math.atan2(f[0] * c - u[0] * f[2], f[1] * c - u[1] * f[2]);
    }
    const angulo = ang => ang + norte + arraste;
    function projetar(ang, dist, alt) { // alt em metros em relação aos olhos
      const h = angulo(ang), p = [Math.sin(h) * dist, Math.cos(h) * dist, alt];
      const em = v => v[0] * p[0] + v[1] * p[1] + v[2] * p[2], prof = em(olhar.frente);
      if (prof < .3) return null;
      return { x: tela.l / 2 + em(olhar.dir) / prof * foco, y: tela.a / 2 - em(olhar.topo) / prof * foco, e: foco / prof };
    }
    const desvio = ang => { // ângulo entre a câmera e um boneco: negativo = à esquerda
      const d = angulo(ang) - rumo();
      return Math.atan2(Math.sin(d), Math.cos(d));
    };
    let dedo = null;
    ctx.evento(tela.c, 'pointerdown', e => { dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { tela.c.setPointerCapture(e.pointerId) } catch {} });
    ctx.evento(tela.c, 'pointermove', e => {
      if (!dedo || dedo.id !== e.pointerId) return;
      arraste += (e.clientX - dedo.x) / foco * 1.3;
      if (!temGiro) { inclina = limitar(inclina + (e.clientY - dedo.y) / foco * 1.3, -1, .35); olharSemGiro() }
      dedo.x = e.clientX; dedo.y = e.clientY;
    });
    for (const t of ['pointerup', 'pointercancel']) ctx.evento(tela.c, t, e => { if (dedo && dedo.id === e.pointerId) dedo = null });

    /* ---------- arremesso e recarga ---------- */
    function jogar() {
      const t = agora();
      if (!ctx.rolando() || congelado() || !bolas || t - ultimoTiro < ESPERA) return;
      ultimoTiro = t; bolas--; atualizarHud();
      voando.push({ ini: t, lado: Math.random() < .5 ? -1 : 1 });
      ctx.som('arremesso'); ctx.vibrar(15);
      if (!bolas) ctx.depois(VOO, () => { if (!bolas) ctx.som('toque') });
    }
    let ultimaBola = 0, ultimaBronca = 0;
    function juntar() { // uma bola por vez, só perto de um montinho
      const t = agora();
      if (bolas === BOLAS || congelado() || !ctx.rolando() || t - ultimaBola < 280) return;
      if (!perto()) { semMontinho(); return }
      ultimaBola = t; bolas++; atualizarHud(); ctx.som('madeira'); ctx.vibrar(25);
      respingar(tela.l / 2, tela.a * .72, 10, .9);
      if (bolas === BOLAS) { flutuar('Mãos cheias!', tela.l / 2, tela.a / 2 - 60, COR.ouro); ctx.som('ponto') }
    }
    function semMontinho() {
      if (agora() - ultimaBronca < 3500) return;
      ultimaBronca = agora(); avisar('Chegue perto de um montinho de neve');
    }
    function segurar(el, e) {
      if (!ctx.rolando() || congelado() || bolas === BOLAS) return;
      if (!perto()) { semMontinho(); return }
      seguro = { el, id: e.pointerId, ini: agora() };
      try { el.setPointerCapture(e.pointerId) } catch {}
    }
    ctx.evento(botao, 'pointerdown', e => { if (bolas) jogar(); else segurar(botao, e) });
    ctx.evento(botao, 'click', e => { if (e.detail === 0) bolas ? jogar() : juntar() }); // teclado
    ctx.evento(recarregar, 'pointerdown', e => segurar(recarregar, e));
    ctx.evento(recarregar, 'click', e => { if (e.detail === 0) juntar() });
    for (const el of [botao, recarregar]) for (const t of ['pointerup', 'pointercancel']) ctx.evento(el, t, e => { if (seguro && seguro.id === e.pointerId) seguro = null });

    const picos = []; let acimaDoPico = false;
    ctx.evento(window, 'devicemotion', e => {
      const a = e.acceleration, b = e.accelerationIncludingGravity;
      const forca = a && a.x != null ? Math.hypot(a.x, a.y, a.z) : b && b.x != null ? Math.abs(Math.hypot(b.x, b.y, b.z) - 9.8) : 0;
      if (forca < 6) acimaDoPico = false;
      if (forca < 11 || acimaDoPico) return;
      acimaDoPico = true; // dois trancos em menos de 0,8 s dão uma bola; andar fica abaixo disso
      const t = agora(); picos.push(t);
      while (t - picos[0] > 800) picos.shift();
      if (picos.length >= 2) { picos.length = 0; if (perto()) juntar() }
    });

    /* ---------- impacto ---------- */
    function impacto() {
      const x = tela.l / 2, y = tela.a / 2;
      ctx.som('neve');
      const bola = contra.find(c => c.x != null && !c.fim && Math.hypot(c.x - x, c.y - y) < c.r + 30);
      if (bola) { bola.fim = true; respingar(x, y, 18, 1.2); ctx.somar(PONTOS.defesa); flutuar('Defendeu! +' + PONTOS.defesa, x, y - 40, COR.ouro); return }
      const alvo = naMira();
      if (alvo) {
        const { v, j } = alvo;
        respingar(v.x, v.y, 22, 1.3);
        if (j.time === eu.time) { flutuar('É do seu time!', x, y - 60, COR.neve); ctx.som('erro'); return }
        if ((gelados.get(j.uid) || 0) > agora()) { flutuar('Já congelou', x, y - 60, COR.gelo); return }
        if (solo) { acertarFolhaDeTreino(j, v); return }
        const id = ++contagemTiros;
        pendentes.set(id, { uid: j.uid, x: v.x, y: v.y });
        ctx.depois(4000, () => pendentes.delete(id));
        ctx.enviar('tiro', { id }, j.uid);
        return;
      }
      const b = comBonecos() && bonecoNaMira();
      if (b) acertarBoneco(b, x, y); else respingar(x, y, 9, .8);
    }
    function pontuar(x, y, pontos, texto) {
      ctx.somar(pontos); brilho = agora(); flutuar(texto || '+' + pontos, x, y - 46, COR.ouro); ctx.som('ponto'); ctx.vibrar(35);
    }
    function acertarFolhaDeTreino(j, v) {
      const ultimo = ++j.acertos >= ACERTOS;
      gelados.set(j.uid, agora() + (ultimo ? GELO : GELO_CURTO));
      if (!ultimo) return pontuar(v.x, v.y, PONTOS.acerto);
      j.acertos = 0;
      pontuar(v.x, v.y, PONTOS.acerto + PONTOS.gelo, 'Congelou! +' + (PONTOS.acerto + PONTOS.gelo)); ctx.som('sino');
      avisar('Você congelou ' + j.nome, true);
    }

    /* ---------- rede: quem decide o acerto é o alvo ---------- */
    ctx.ouvir('tiro', (d, j) => {
      if (!j || !d || !ctx.rolando() || j.time === eu.time) return;
      if (congelado() || agora() < escudoAte) { ctx.enviar('nada', { id: d.id, gelo: congelado() }, j.uid); return }
      const gelou = levar(j.nome);
      ctx.enviar('valeu', { id: d.id, gelou }, j.uid);
      ctx.enviar('gelou', { por: j.uid, ultimo: gelou });
    });
    ctx.ouvir('valeu', (d, j) => {
      const p = d && pendentes.get(d.id); if (!p || !j || j.uid !== p.uid) return;
      pendentes.delete(d.id);
      if (!d.gelou) return pontuar(p.x, p.y, PONTOS.acerto);
      pontuar(p.x, p.y, PONTOS.acerto + PONTOS.gelo, 'Congelou! +' + (PONTOS.acerto + PONTOS.gelo)); ctx.som('sino'); ctx.vibrar([40, 40, 90]);
    });
    ctx.ouvir('nada', (d, j) => {
      const p = d && pendentes.get(d.id); if (!p || !j || j.uid !== p.uid) return;
      pendentes.delete(d.id); flutuar(d.gelo ? 'Já congelou' : 'Protegido', p.x, p.y - 46, COR.gelo);
    });
    ctx.ouvir('gelou', (d, j) => { // vem de quem congelou, para todos
      if (!d || !j) return;
      gelados.set(j.uid, agora() + (d.ultimo ? GELO : GELO_CURTO));
      if (d.ultimo) avisar(d.por === eu.uid ? 'Você congelou ' + j.nome : nomeDe(d.por) + ' congelou ' + j.nome, d.por === eu.uid);
    });

    // Assim que alguém lê uma folha de montinho, os virtuais somem para todos.
    ctx.ouvir('montes', () => { if (!montesReais) { montesReais = true; pertoAte = 0; atualizarHud(); if (camera) avisar('Montinhos de neve: folhas no chão', true) } });
    ctx.ouvir('montes?', (d, j) => { if (montesReais && j) ctx.enviar('montes', {}, j.uid) }); // quem entrou atrasado pergunta
    const perguntar = () => { if (!solo && !montesReais) ctx.enviar('montes?', {}) };
    ctx.depois(300, perguntar); ctx.cada(12000, perguntar);

    function levar(quem) { // devolve true se foi o terceiro acerto, o do gelo longo
      acertos++; tremor = agora();
      const ultimo = acertos >= ACERTOS;
      geladoAte = agora() + (ultimo ? GELO : GELO_CURTO); seguro = null; contra = []; ultimoSegundo = 0;
      for (const b of bonecos) b.braco = 0;
      $('.gn-gelo p').textContent = quem + ' te acertou';
      $('.gn-gelo small').textContent = ultimo ? 'Terceiro acerto! Volte para trás!' : acertos + 'º acerto. No 3º, gelo de 8 segundos';
      painelGelo.hidden = false; contarGelo(); atualizarHud();
      ctx.som('neve'); ctx.som('erro'); ctx.som('agua'); ctx.vibrar(ultimo ? [200, 60, 200, 60, 400] : [180, 60, 180]);
      ctx.depois(130, () => { ctx.som('neve'); ctx.som('sino') });
      return ultimo;
    }
    let ultimoSegundo = 0;
    function contarGelo() { const s = Math.ceil((geladoAte - agora()) / 1000); if (s !== ultimoSegundo && s > 0) { if (ultimoSegundo) ctx.som('bipe'); ultimoSegundo = s; $('.gn-gelo .num').textContent = s } }
    function descongelar() {
      painelGelo.hidden = true; geladoAte = 0; escudoAte = agora() + ESCUDO; if (acertos >= ACERTOS) acertos = 0;
      proximoAtaque = Math.max(proximoAtaque, agora() + ESCUDO + 2500);
      atualizarHud(); ctx.som('vai'); ctx.vibrar(60); avisar('De volta! Protegido por 2 segundos', true);
    }

    /* ---------- bonecos de neve virtuais ---------- */
    const VAGAS = [.07, -.36, .5, -.8, .95, -1.25, 1.4];
    let proximoBoneco = 0, proximoAtaque = 0;
    function nascer(t) {
      const livres = VAGAS.filter(v => !bonecos.some(b => Math.abs(b.vaga - v) < .3));
      if (!livres.length) return;
      const vaga = livres[0] === VAGAS[0] ? livres[0] : livres[ctx.aleatorio() * Math.min(4, livres.length) | 0];
      bonecos.push({ vaga, ang: vaga + (ctx.aleatorio() - .5) * .1, dist: 3 + ctx.aleatorio() * 2.2, vida: 2, nasce: t, estilo: ctx.aleatorio() * 3 | 0, fase: ctx.aleatorio() * 6, dor: 0 });
      proximoBoneco = t + 900;
    }
    function bonecoNaMira() {
      let melhor = null;
      for (const b of bonecos) {
        const p = projetar(b.ang, b.dist, -.65); if (!p) continue;
        const dx = Math.abs(p.x - tela.l / 2) / (p.e * .4 + 16), dy = Math.abs(p.y - tela.a / 2) / (p.e * .8 + 18);
        if (dx < 1 && dy < 1 && (!melhor || b.dist < melhor.dist)) melhor = b;
      }
      return melhor;
    }
    function acertarBoneco(b, x, y) {
      respingar(x, y, 20, 1.2); b.dor = agora(); if (b.braco) { b.braco = 0; proximoAtaque = agora() + 3500 }
      if (--b.vida > 0) return pontuar(x, y, PONTOS.boneco);
      bonecos = bonecos.filter(o => o !== b);
      const p = projetar(b.ang, b.dist, -.65); if (p) respingar(p.x, p.y, 40, 2);
      pontuar(x, y, PONTOS.boneco + PONTOS.derrubar, 'Derrubou! +' + (PONTOS.boneco + PONTOS.derrubar));
      proximoBoneco = agora() + 700;
    }
    function moverBonecos(t) {
      if (!comBonecos()) { bonecos = []; contra = []; return }
      if (bonecos.length < 4 && t > proximoBoneco) nascer(t);
      if (!ctx.rolando() || congelado()) return;
      if (!proximoAtaque) proximoAtaque = t + 6000;
      const atacante = bonecos.find(b => b.braco);
      if (atacante) { // levanta o braço antes: dá tempo de acertar o boneco, a bola, ou virar
        if (t - atacante.braco > atacante.preparo) {
          const fora = naTela(atacante) ? 0 : Math.sign(desvio(atacante.ang)) || 1;
          contra.push({ b: atacante, fora, rumo: rumo() - arraste, ini: t, dur: 1150, erra: Math.random() < .35 ? (Math.random() < .5 ? -1 : 1) : 0 });
          atacante.braco = 0; proximoAtaque = t + 5500 + Math.random() * 3000; ctx.som('arremesso');
        }
      } else if (t > proximoAtaque && !contra.length && t - bonecos.reduce((m, b) => Math.max(m, b.nasce), 0) > 600) {
        const vista = bonecos.filter(naTela), b = vista.length && Math.random() < .7 ? vista[0] : bonecos[Math.random() * bonecos.length | 0];
        if (b) { b.braco = t; b.preparo = naTela(b) ? 1200 : 2000; ctx.som('bipe'); ctx.vibrar(40) }
      }
      raiz.dataset.ataque = bonecos.some(b => b.braco) ? 1 : 0;
      for (const c of contra) {
        const virou = rumo() - arraste - c.rumo, d = Math.atan2(Math.sin(virou), Math.cos(virou));
        if (!c.erra && Math.abs(d) > .42) { c.erra = -Math.sign(d); c.desviou = true } // virou o corpo: escapou
        if (c.fim || t - c.ini < c.dur) continue;
        c.fim = true;
        if (c.desviou) flutuar('Desviou!', tela.l / 2, tela.a / 2 - 60, COR.neve);
        else if (!c.erra && t > escudoAte) { levar('Boneco de neve'); return }
      }
      contra = contra.filter(c => !c.fim);
    }
    function naTela(b) { const p = projetar(b.ang, b.dist, -.65); return !!p && p.x > 10 && p.x < tela.l - 10 && p.y > 0 && p.y < tela.a }

    /* ---------- desenho ---------- */
    function respingar(x, y, n, forca) {
      for (let i = 0; i < n && flocos.length < 140; i++) {
        const a = Math.random() * 6.283, v = (50 + Math.random() * 190) * forca;
        flocos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 2 + Math.random() * 6 * forca, vida: 1 });
      }
    }
    function flutuar(txt, x, y, cor) { textos.push({ txt, x: limitar(x, 110, Math.max(110, tela.l - 110)), y: limitar(y, 170, tela.a / 2 - 58), cor, ini: agora() }); if (textos.length > 4) textos.shift() }
    const circulo = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill() };
    function escrever(txt, x, y, tam, cor, alinhar = 'center') {
      g.font = `${tam}px ${TITULO}`; g.textAlign = alinhar; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.lineWidth = Math.max(4, tam * .22); g.strokeStyle = '#33110fe6'; g.strokeText(txt, x, y); g.fillStyle = cor; g.fillText(txt, x, y);
    }
    function bolaDeNeve(x, y, r) {
      g.fillStyle = '#b9dbeb'; circulo(x, y, r); g.fillStyle = '#fff'; circulo(x - r * .12, y - r * .14, r * .84);
      g.fillStyle = '#dcedf5'; circulo(x + r * .2, y + r * .12, r * .13); circulo(x - r * .34, y - r * .1, r * .1);
    }

    // Cenário para quem está sem câmera: noite de inverno em volta do jogador.
    const pinheiros = Array.from({ length: 30 }, (_, i) => ({ ang: i / 30 * 6.283 + Math.sin(i * 7) * .07, dist: 9 + (i * 5 % 8), alt: 2.8 + (i * 3 % 5) * .5 })).sort((a, b) => b.dist - a.dist);
    const estrelas = Array.from({ length: 90 }, (_, i) => ({ ang: i * 2.399, alt: 6 + (i * 37 % 60), r: 1 + i % 3 * .5 }));
    function pinheiro(p, e, alt) {
      const h = alt * e, l = h * .3;
      g.fillStyle = '#4a2317'; g.fillRect(p.x - h * .03, p.y - h * .14, h * .06, h * .16);
      for (let i = 0; i < 3; i++) {
        const base = p.y - h * (.1 + i * .25), topo = base - h * .4, w = l * (1 - i * .24);
        g.fillStyle = '#0e4a37'; g.beginPath(); g.moveTo(p.x, topo); g.lineTo(p.x + w, base); g.lineTo(p.x - w, base); g.fill();
        g.fillStyle = '#e8f2f6'; g.beginPath(); g.moveTo(p.x, topo); g.lineTo(p.x + w * .52, topo + h * .208); g.lineTo(p.x + w * .15, topo + h * .16); g.lineTo(p.x - w * .1, topo + h * .22); g.lineTo(p.x - w * .45, topo + h * .18); g.fill();
      }
    }
    function cenario() {
      const l = tela.l, a = tela.a, R = Math.hypot(l, a);
      const giro = Math.atan2(olhar.dir[2], olhar.topo[2]), pitch = Math.asin(limitar(olhar.frente[2], -.99, .99));
      const h = limitar(Math.tan(pitch) * foco, -R, R);
      g.save(); g.translate(l / 2, a / 2); g.rotate(giro); g.translate(0, h);
      const ceu = g.createLinearGradient(0, -a * .75, 0, 0); ceu.addColorStop(0, '#13294b'); ceu.addColorStop(.7, '#35527f'); ceu.addColorStop(1, '#d08f8f');
      g.fillStyle = ceu; g.fillRect(-R, -R * 2, R * 2, R * 2);
      const lado = rumo() - norte - arraste;
      for (const [cor, alt, fr, base] of [['#8ca3c4', 34, 3, 26], ['#b9cbe0', 20, 5, 10]]) {
        g.fillStyle = cor; g.beginPath(); g.moveTo(-R, 4);
        for (let x = -R; x <= R; x += 14) { const an = lado + Math.atan(x / foco); g.lineTo(x, -base - alt * (.6 + .4 * Math.sin(an * fr) + .3 * Math.sin(an * (fr * 2 + 1) + 1))) }
        g.lineTo(R, 4); g.fill();
      }
      const chao = g.createLinearGradient(0, 0, 0, a * .7); chao.addColorStop(0, '#d5e4ee'); chao.addColorStop(1, '#fff8ef');
      g.fillStyle = chao; g.fillRect(-R, -1, R * 2, R * 2); g.restore();
      g.fillStyle = '#fff'; for (const s of estrelas) { const p = projetar(s.ang, 40, s.alt); if (p && p.x > 0 && p.x < l) circulo(p.x, p.y, s.r) }
      const lua = projetar(.32, 40, 17); if (lua) { g.fillStyle = '#ffe9b833'; circulo(lua.x, lua.y, 46); g.fillStyle = '#ffe9b8'; circulo(lua.x, lua.y, 30) }
      for (const v of pinheiros) { const p = projetar(v.ang, v.dist, -1.4); if (p && p.x > -90 && p.x < l + 90) pinheiro(p, p.e, v.alt) }
    }

    function desenharBoneco(b, t) {
      const p = projetar(b.ang, b.dist, -1.4); if (!p || p.x < -150 || p.x > tela.l + 150) return;
      const cresce = limitar((t - b.nasce) / 450, 0, 1), salto = cresce < 1 ? Math.sin(cresce * 2.2) / Math.sin(2.2) : 1;
      const e = p.e * 1.5, dor = limitar(1 - (t - b.dor) / 350, 0, 1);
      g.save(); g.translate(p.x + Math.sin(t / 22) * dor * 7, p.y);
      g.fillStyle = '#0d203855'; g.beginPath(); g.ellipse(0, 0, e * .34, e * .07, 0, 0, 6.2832); g.fill();
      g.scale(e, e * Math.max(.01, salto)); g.rotate(Math.sin(t / 700 + b.fase) * .035);
      const esfera = (y, r) => { g.fillStyle = '#a9cfe2'; circulo(0, y, r); g.fillStyle = '#e4f1f7'; circulo(-r * .06, y - r * .07, r * .91); g.fillStyle = '#fff'; circulo(-r * .16, y - r * .18, r * .72) };
      const mao = b.braco ? limitar((t - b.braco) / 450, 0, 1) : 0;
      g.strokeStyle = '#5b3221'; g.lineCap = 'round'; g.lineWidth = .026;
      const braco = (s, sobe) => { const x = s * (.42 - sobe * .06), y = -.62 - sobe * .4; g.beginPath(); g.moveTo(s * .16, -.52); g.lineTo(x, y); g.moveTo(s * .33, -.59 - sobe * .24); g.lineTo(s * .4, -.52 - sobe * .24); g.stroke(); return { x, y } };
      braco(-1, 0); const m = braco(1, mao); if (b.braco) bolaDeNeve(m.x, m.y - .05, .075);
      esfera(-.2, .24); esfera(-.52, .185); esfera(-.79, .145);
      g.fillStyle = '#33110f'; [-.6, -.52, -.44].forEach(y => circulo(-.01, y, .015));
      g.fillStyle = ['#b3192a', '#12694a', '#b3192a'][b.estilo]; // cachecol
      g.beginPath(); g.ellipse(0, -.67, .135, .04, 0, 0, 6.2832); g.fill(); g.beginPath(); g.moveTo(.05, -.67); g.lineTo(.13, -.66); g.lineTo(.12, -.47); g.lineTo(.05, -.48); g.fill();
      g.fillStyle = '#33110f'; circulo(-.052, -.82, .018); circulo(.052, -.82, .018);
      g.strokeStyle = '#33110f'; g.lineWidth = .013; g.beginPath(); if (dor) g.arc(0, -.71, .035, 3.5, 5.9); else g.arc(0, -.775, .062, .5, 2.64); g.stroke();
      g.fillStyle = '#f08226'; g.beginPath(); g.moveTo(-.02, -.8); g.lineTo(.13, -.765); g.lineTo(-.01, -.755); g.fill();
      if (b.estilo === 1) { // cartola
        g.fillStyle = '#33110f'; g.beginPath(); g.ellipse(0, -.905, .16, .03, 0, 0, 6.2832); g.fill(); g.fillRect(-.1, -1.1, .2, .19); g.fillStyle = '#ffc94d'; g.fillRect(-.1, -.96, .2, .035);
      } else { // gorro
        g.fillStyle = b.estilo ? '#12694a' : '#b3192a'; g.beginPath(); g.moveTo(-.13, -.9); g.quadraticCurveTo(-.06, -1.14, .1, -1.13); g.quadraticCurveTo(.2, -1.1, .2, -.98); g.quadraticCurveTo(.13, -1.05, .13, -.9); g.fill();
        g.fillStyle = '#fff8ef'; g.beginPath(); g.ellipse(0, -.9, .15, .036, 0, 0, 6.2832); g.fill(); circulo(.2, -.96, .042);
      }
      g.restore();
      if (b.braco) escrever('Cuidado!', limitar(p.x, 70, tela.l - 70), Math.max(130, p.y - e * 1.27), 24 + Math.sin(t / 70) * 3, COR.ouro);
    }
    function desenharContra(t) {
      for (const c of contra) {
        const k = limitar((t - c.ini) / c.dur, 0, 1), de = c.fora ? { x: c.fora > 0 ? tela.l + 40 : -40, y: tela.a * .4 } : projetar(c.b.ang, c.b.dist, .15) || { x: tela.l / 2, y: 0 };
        const q = k * k;
        c.x = de.x + (tela.l / 2 + c.erra * tela.l * .85 - de.x) * q; c.y = de.y + (tela.a / 2 - de.y) * q - Math.sin(k * Math.PI) * 60; c.r = 7 + q * 80;
        bolaDeNeve(c.x, c.y, c.r);
      }
    }
    function desenharFolhas(t, alvo) {
      for (const [n, v] of vistos) {
        const idade = t - v.t;
        if (idade > Math.max(600, janela())) { vistos.delete(n); continue }
        const j = donoDaFolha(n); if (!j) continue;
        // O contorno persegue a última leitura: fica suave entre uma leitura e outra.
        v.desenho = v.desenho ? v.desenho.map((p, i) => ({ x: p.x + (v.cantos[i].x - p.x) * .4, y: p.y + (v.cantos[i].y - p.y) * .4 })) : v.cantos;
        const cx = v.desenho.reduce((s, p) => s + p.x, 0) / 4, cy = v.desenho.reduce((s, p) => s + p.y, 0) / 4;
        const folga = 1.35 + 14 / Math.max(12, v.tam), pontos = v.desenho.map(p => ({ x: cx + (p.x - cx) * folga, y: cy + (p.y - cy) * folga }));
        const aliado = j.time === eu.time, frio = (gelados.get(j.uid) || 0) > t, ativo = alvo && alvo.v === v;
        g.globalAlpha = limitar(1.6 - idade / 400, 0, 1);
        g.beginPath(); pontos.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); g.lineJoin = 'round';
        g.setLineDash(aliado ? [9, 8] : []);
        g.lineWidth = ativo ? 10 : 8; g.strokeStyle = '#fff8efe0'; g.stroke();
        g.lineWidth = ativo ? 6 : 4; g.strokeStyle = !j.on ? '#77706c' : frio ? '#3aa7d6' : COR.time[j.time]; g.stroke(); g.setLineDash([]);
        const txt = !j.on ? j.nome + ' saiu' : frio ? j.nome + ' congelou' : aliado ? j.nome + ' (aliado)' : j.nome;
        g.font = `${ativo ? 20 : 16}px ${TITULO}`; const larg = g.measureText(txt).width + 24, alt = ativo ? 34 : 28;
        const x = limitar(cx, larg / 2 + 6, Math.max(larg / 2 + 6, tela.l - larg / 2 - 6)), cima = Math.min(...pontos.map(p => p.y)) - alt / 2 - 10, baixo = Math.max(...pontos.map(p => p.y)) + alt / 2 + 10;
        const meio = tela.a / 2, y = cima < 130 || (Math.abs(cima - meio) < 60 && baixo < tela.a - 190) ? Math.min(baixo, tela.a - 190) : cima; // longe da mira e dos botões
        g.fillStyle = !j.on ? '#5a5250' : frio ? '#14607f' : ['#b3192a', '#12694a'][j.time]; g.beginPath(); g.moveTo(x - larg / 2 + alt / 2, y - alt / 2);
        g.arcTo(x + larg / 2, y - alt / 2, x + larg / 2, y, alt / 2); g.arcTo(x + larg / 2, y + alt / 2, x, y + alt / 2, alt / 2); g.arcTo(x - larg / 2, y + alt / 2, x - larg / 2, y, alt / 2); g.arcTo(x - larg / 2, y - alt / 2, x, y - alt / 2, alt / 2); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + 1); g.globalAlpha = 1;
      }
    }
    function desenharMira(t, alvo) {
      const x = tela.l / 2, y = tela.a / 2, travou = alvo ? alvo.j.time !== eu.time : comBonecos() && !!bonecoNaMira();
      raiz.dataset.alvo = alvo ? alvo.j.nome : '';
      const r = travou ? 25 + Math.sin(t / 90) * 2 : 32, festa = limitar(1 - (t - brilho) / 250, 0, 1);
      for (const [cor, esp] of [['#33110fb0', 8], [travou ? COR.ouro : '#fff', 4]]) {
        g.strokeStyle = cor; g.lineWidth = esp; g.lineCap = 'round'; g.beginPath();
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.moveTo(x + Math.cos(a - .5) * r, y + Math.sin(a - .5) * r); g.arc(x, y, r, a - .5, a + .5) }
        g.stroke(); g.fillStyle = cor; circulo(x, y, esp * .8);
      }
      if (festa) { g.globalAlpha = festa; g.strokeStyle = COR.ouro; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 34 + (1 - festa) * 46, 0, 6.2832); g.stroke(); g.globalAlpha = 1 }
    }
    /* Montinho de neve: camadas empilhadas na direção "para cima" do mundo.
       achatado = quanto o círculo do chão aparece deitado (1 = visto de cima). */
    const cristais = Array.from({ length: 9 }, (_, i) => ({ a: i * 2.4, d: .25 + i * 37 % 60 / 80, f: i * 1.7 }));
    function monte(x, y, R, achatado, t, aqui) {
      const pronto = aqui && bolas < BOLAS;
      const n = Math.hypot(olhar.dir[2], olhar.topo[2]), giro = temGiro && n > .15 ? Math.atan2(olhar.dir[2], olhar.topo[2]) : 0;
      const alto = R * .95 * Math.sqrt(Math.max(0, 1 - achatado * achatado)), pulso = .5 + Math.sin(t / 260) * .5;
      g.save(); g.translate(x, y); g.rotate(giro);
      const luz = Math.max(R * 2.1, 62), brilhoChao = g.createRadialGradient(0, 0, luz * .2, 0, 0, luz); // o brilho nunca fica menor que isto: vê-se de longe
      brilhoChao.addColorStop(0, pronto ? '#ffe08aee' : '#bfeaffee'); brilhoChao.addColorStop(1, pronto ? '#ffc94d00' : '#8fd6ff00');
      g.save(); g.scale(1 + pulso * .08, Math.max(.45, achatado) * (1 + pulso * .08)); g.fillStyle = brilhoChao; circulo(0, 0, luz); g.restore();
      const facho = Math.max(150, R * 2) * (alto / R + .15), larg = Math.max(16, R * .5), raio = g.createLinearGradient(0, 0, 0, -facho);
      raio.addColorStop(0, '#ffffffa0'); raio.addColorStop(1, '#ffffff00'); g.fillStyle = raio;
      g.beginPath(); g.moveTo(-larg, 0); g.lineTo(-larg * .5, -facho); g.lineTo(larg * .5, -facho); g.lineTo(larg, 0); g.fill();
      const camada = (k, raioK, cor, dx = 0) => { g.fillStyle = cor; g.beginPath(); g.ellipse(dx * R, -alto * k, R * raioK, R * raioK * achatado, 0, 0, 6.2832); g.fill() };
      g.fillStyle = '#0d203866'; g.beginPath(); g.ellipse(R * .08, R * .1 * achatado, R * 1.12, R * 1.12 * achatado, 0, 0, 6.2832); g.fill();
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.fillStyle = '#c4dfec'; g.beginPath(); g.ellipse(Math.cos(a) * R * .88, Math.sin(a) * R * .88 * achatado, R * .2, R * .2 * Math.max(.5, achatado), 0, 0, 6.2832); g.fill() }
      const CAMADAS = 14, tom = k => `rgb(${184 + 71 * k | 0},${214 + 41 * k | 0},${232 + 23 * k | 0})`;
      for (let i = 0; i <= CAMADAS; i++) { const k = i / CAMADAS; camada(k, Math.pow(Math.cos(k * Math.PI / 2), .8) * (1 + Math.sin(i * 2.1) * .015) + .02, tom(k)) }
      for (let i = 1; i <= CAMADAS; i++) { const k = i / CAMADAS; camada(k, Math.pow(Math.cos(k * Math.PI / 2), .8) * .72, tom(Math.min(1, k * .6 + .5)), -.13 * (1 - k)) }
      if (R > 26) for (const [dx, dy, r] of [[-.95, .3, .2], [-.62, .62, .23], [.86, .46, .21]]) bolaDeNeve(dx * R, dy * R * achatado - r * R * .5, r * R);
      for (const c of cristais) {
        const f = Math.max(0, Math.sin(t / 330 + c.f)), r = Math.max(4, R * .1) * f, cx = Math.cos(c.a) * c.d * R, cy = Math.sin(c.a) * c.d * R * achatado - alto * (1 - c.d) * .8;
        g.fillStyle = pronto ? '#ffc94d' : '#5fc3f2'; g.beginPath(); g.moveTo(cx, cy - r); g.quadraticCurveTo(cx, cy, cx + r, cy); g.quadraticCurveTo(cx, cy, cx, cy + r); g.quadraticCurveTo(cx, cy, cx - r, cy); g.quadraticCurveTo(cx, cy, cx, cy - r); g.fill();
      }
      g.restore();
      const topo = y - alto - Math.max(28, R * .22);
      if (bolas === BOLAS || x < 0 || x > tela.l || topo > tela.a - 160) return;
      const txt = pronto ? 'Chacoalhe ou segure!' : montesVirtuais() ? 'Mire aqui' : 'Chegue perto';
      escrever(txt, limitar(x, 105, tela.l - 105), limitar(topo, 130, tela.a - 215), pronto ? 24 : 18, pronto ? COR.ouro : COR.neve);
    }
    const ondeMonte = ang => projetar(ang, DIST_MONTE, CHAO);
    function desenharMontes(t) {
      if (montesVirtuais()) {
        const deitado = limitar(-olhar.frente[2], .25, 1);
        for (const ang of MONTES) {
          const p = ondeMonte(ang); if (!p || p.x < -200 || p.x > tela.l + 200 || p.y > tela.a + 200) continue;
          const d = Math.hypot(p.x - tela.l / 2, p.y - tela.a / 2), naMao = d < p.e * .4 + 30;
          if (naMao) pertoAte = t + PERTO;
          monte(p.x, p.y, p.e * .3, deitado, t, naMao);
        }
      } else for (const [n, m] of montes) {
        const idade = t - m.t; if (idade > PERTO) { montes.delete(n); continue }
        if (idade > 900 || !m.certo) continue;
        const v = m.desenho = m.desenho ? Object.fromEntries(['x', 'y', 'l', 'achatado'].map(k => [k, m.desenho[k] + (m[k] - m.desenho[k]) * .4])) : { x: m.x, y: m.y, l: m.l, achatado: m.achatado };
        g.globalAlpha = 1; monte(v.x, v.y, v.l * 1.45, v.achatado, t, perto());
      }
    }

    /* Setas nas bordas: de onde vem o ataque, onde há neve, onde estão os bonecos. */
    function seta(x, y, ang, cor, txt, cresce = 1) {
      g.save(); g.translate(x, y); g.rotate(ang); g.scale(cresce, cresce); g.lineCap = g.lineJoin = 'round';
      for (const [c, esp] of [['#33110f', 16], [cor, 9]]) { g.strokeStyle = c; g.lineWidth = esp; g.beginPath(); g.moveTo(-9, -20); g.lineTo(9, 0); g.lineTo(-9, 20); g.stroke() }
      g.restore(); if (!txt) return;
      const s = Math.abs(ang) < 1 ? 1 : Math.abs(ang) > 2 ? -1 : 0;
      escrever(txt, s > 0 ? tela.l - 14 : s < 0 ? 14 : x, y + 24 + 22 * cresce, 18, COR.neve, s > 0 ? 'right' : s < 0 ? 'left' : 'center');
    }
    const naBorda = (s, y, cor, txt, cresce) => seta(s > 0 ? tela.l - 32 : 32, y, s > 0 ? 0 : Math.PI, cor, txt, cresce);
    const maisPerto = angs => angs.map(desvio).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
    let recado = null;
    function guiar(t) {
      const meia = Math.atan(tela.l / 2 / foco), meio = tela.a / 2;
      const perigo = bonecos.find(b => b.braco && !naTela(b));
      if (perigo) {
        const d = desvio(perigo.ang), s = Math.sign(d) || 1, onda = .5 + Math.sin(t / 80) * .5;
        if (Math.abs(d) < meia) seta(tela.l / 2, 150, -Math.PI / 2, '#ff5266', 'Cuidado! Levante', 1.3 + onda * .2);
        else {
          const luz = g.createLinearGradient(s > 0 ? tela.l : 0, 0, s > 0 ? tela.l - 90 : 90, 0); luz.addColorStop(0, '#ff2a44d0'); luz.addColorStop(1, '#ff2a4400');
          g.globalAlpha = .4 + onda * .6; g.fillStyle = luz; g.fillRect(s > 0 ? tela.l - 90 : 0, 0, 90, tela.a); g.globalAlpha = 1;
          naBorda(s, meio, '#ff5266', 'Cuidado!', 1.5 + onda * .3);
        }
      }
      let texto = '';
      if (!bolas && !perto()) {
        texto = 'Sem neve! Procure um montinho';
        if (montesVirtuais() && !perigo) {
          const d = maisPerto(MONTES);
          if (Math.abs(d) > meia * .8) naBorda(Math.sign(d), meio, COR.gelo, 'Neve');
          else { const p = ondeMonte(MONTES.find(m => desvio(m) === d)); if (!p || p.y > tela.a - 150) { texto = 'Aponte para baixo'; seta(tela.l / 2, tela.a - 216, Math.PI / 2, COR.gelo) } }
        }
      } else if (bolas && !perigo && comBonecos() && bonecos.length && !bonecos.some(naTela) && !(perto() && bolas < BOLAS)) {
        const d = maisPerto(bonecos.map(b => b.ang));
        if (Math.abs(d) > meia) naBorda(Math.sign(d), meio, COR.ouro, 'Vire'); else seta(tela.l / 2, 150, -Math.PI / 2, COR.ouro, 'Levante');
      }
      if (!ctx.rolando()) texto = '';
      if (texto !== recado) { recado = texto; $('.gn-procure').hidden = !texto; $('.gn-procure span').textContent = texto }
    }
    const nevando = Array.from({ length: 22 }, () => ({ x: Math.random(), y: Math.random(), r: 1.5 + Math.random() * 2.5, v: .05 + Math.random() * .08 }));

    let instruido = false;
    ctx.quadro((dt, s) => {
      const t = agora(), l = tela.l, a = tela.a;
      if (!instruido && ctx.rolando()) {
        instruido = true;
        avisar(comBonecos() ? 'Mire no boneco e toque em Jogar' : eu.time ? 'Mire nas folhas vermelhas (Noel)' : 'Mire nas folhas verdes (Duendes)', true);
      }
      foco = a * .85;
      if (geladoAte) { if (t >= geladoAte) descongelar(); else contarGelo() }
      if (seguro && (!perto() || bolas === BOLAS)) seguro = null;
      if (seguro && t - seguro.ini >= RECARGA) { seguro.ini = t; juntar() }
      if (perto() !== (raiz.dataset.perto === '1')) atualizarHud();
      for (const el of [botao, recarregar]) el.style.setProperty('--p', seguro && seguro.el === el ? limitar((t - seguro.ini) / RECARGA * 100, 0, 100).toFixed(0) : 0);
      moverBonecos(t);
      const alvo = camera ? naMira() : null;

      g.clearRect(0, 0, l, a); g.save();
      const sacode = limitar(1 - (t - tremor) / 300, 0, 1); if (tremor && sacode) g.translate(Math.sin(t / 14) * 9 * sacode, Math.cos(t / 11) * 7 * sacode);
      if (!camera) cenario();
      g.fillStyle = '#ffffffc8'; for (const f of nevando) { f.y += f.v * dt; if (f.y > 1.02) { f.y = -.02; f.x = Math.random() } circulo((f.x + Math.sin(s + f.r * 9) * .015) * l, f.y * a, f.r) }
      if (!congelado()) desenharMontes(t);
      if (comBonecos()) { [...bonecos].sort((p, q) => q.dist - p.dist).forEach(b => desenharBoneco(b, t)); desenharContra(t) }
      if (camera) desenharFolhas(t, alvo);
      if (!congelado()) { desenharMira(t, alvo); guiar(t) }

      for (let i = voando.length - 1; i >= 0; i--) {
        const b = voando[i], k = (t - b.ini) / VOO; if (k >= 1) { voando.splice(i, 1); impacto(); continue }
        for (let r = 4; r >= 0; r--) { // rastro e bola
          const q = k - r * .045; if (q < 0) continue;
          const x = l / 2 + Math.sin(q * Math.PI) * 34 * b.lado, y = (a - 90) + (a / 2 - a + 90) * q - Math.sin(q * Math.PI) * a * .16, raio = 40 - 27 * q;
          if (r) { g.globalAlpha = .3 - r * .06; g.fillStyle = '#fff'; circulo(x, y, raio * (1 - r * .13)); g.globalAlpha = 1 } else bolaDeNeve(x, y, raio);
        }
      }
      g.lineWidth = 1;
      for (let i = flocos.length - 1; i >= 0; i--) {
        const f = flocos[i]; f.vida -= dt * 1.9; if (f.vida <= 0) { flocos.splice(i, 1); continue }
        f.vy += 420 * dt; f.x += f.vx * dt; f.y += f.vy * dt; g.globalAlpha = Math.min(1, f.vida * 2); g.fillStyle = '#fff'; circulo(f.x, f.y, f.r * (.4 + f.vida * .6));
      }
      g.globalAlpha = 1; g.restore();
      if (t < escudoAte) { g.strokeStyle = '#9fdcf5'; g.lineWidth = 10; g.globalAlpha = .6 + Math.sin(t / 120) * .3; g.strokeRect(5, 5, l - 10, a - 10); g.globalAlpha = 1 }
      for (let i = textos.length - 1; i >= 0; i--) { const x = textos[i], k = (t - x.ini) / 1000; if (k > 1) { textos.splice(i, 1); continue } g.globalAlpha = limitar((1 - k) * 3, 0, 1); escrever(x.txt, x.x, x.y - k * 40, 28, x.cor); g.globalAlpha = 1 }
    });

    atualizarHud();
    raiz.dataset.pronto = 1;
  }

  Natal.registrar({
    id: 'guerra-de-neve', nome: 'Guerra de neve', resumo: 'Mata-mata com a câmera',
    regras: ['Mire na folha do inimigo e jogue a bola.', 'Sem bolas? Chacoalhe o celular perto de um montinho.', 'Levou neve, congelou! Ande, não corra.'],
    duracao: 150, camera: true, movimento: true, folha: true, montar
  });
}
