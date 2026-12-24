/* Base comum: sala (PeerJS), times, placar, contagem e som. Contrato dos jogos: ver CONTRATO.md */
const Natal = (() => {
  const jogos = [], Q = new URLSearchParams(location.search);
  const local = /^(localhost|127\.)/.test(location.hostname);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const guarda = { get(k) { try { return localStorage.getItem('natal-' + k) } catch { return null } }, set(k, v) { try { localStorage.setItem('natal-' + k, v) } catch {} } };
  const uidDaAba = local && Q.get('uid');
  let uid = uidDaAba || guarda.get('uid'); if (!uid) { uid = Math.random().toString(36).slice(2, 12); guarda.set('uid', uid) }
  let nome = guarda.get('nome') || '', peer, canal, dono = false, solo = false, tv = false, codigo = '', tentando = 0;
  const canais = new Map(); // só no dono: uid -> conexão
  const visto = new Map();  // só no dono: uid -> hora do último sinal
  let sinalDono = 0;        // nos outros: hora do último sinal do dono
  const SUMIU = 9000;
  let S = null;             // estado da sala, sempre mandado pelo dono
  let ativo = null;         // rodada em andamento neste celular
  let pronto = false, stream = null, trava = null;
  const $ = s => document.querySelector(s), tela = h => { $('#tela').innerHTML = h };
  const PRE = 'natal-familia-26-';
  const opcoes = () => local && Q.get('broker') ? { host: '127.0.0.1', secure: false, port: +Q.get('broker'), path: '/' } : {};

  function aviso(t, ms = 2600) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('on'), ms) }

  /* ---------- som e vibração ---------- */
  /* ---------- medição de uso, sem nomes (js/medir.js); nunca pode atrapalhar o jogo ---------- */
  const med = (e, p) => { try { window.Medir && Medir.ev(e, { sala: S && S.med || undefined, papel: tv ? 'telao' : solo ? 'treino' : dono ? 'dono' : 'convidado', ...p }) } catch {} };
  const ligados = () => S ? S.jogadores.filter(j => j.on).length : 0;
  const contexto = () => S ? { sala: S.med, fase: S.fase, jogo: S.jogo || undefined, jogadores: ligados(), na_partida_s: S.fase === 'jogo' && ativo ? Math.round((Date.now() - ativo.desde) / 1000) : undefined } : { fase: 'inicio' };
  if (window.Medir) Medir.contexto = contexto;
  let ac;
  function ligarSom() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume() } catch {} }
  function nota(f, t = 0, d = .15, tipo = 'triangle', v = .2, f2) {
    if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), i = ac.currentTime + t;
    o.type = tipo; o.frequency.setValueAtTime(f, i); if (f2) o.frequency.exponentialRampToValueAtTime(f2, i + d);
    g.gain.setValueAtTime(v, i); g.gain.exponentialRampToValueAtTime(.001, i + d); o.connect(g).connect(ac.destination); o.start(i); o.stop(i + d);
  }
  function ruido(d = .2, freq = 900, v = .4) {
    if (!ac) return; const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = v; s.connect(f).connect(g).connect(ac.destination); s.start();
  }
  const sons = {
    ponto: () => { nota(880); nota(1320, .08) }, erro: () => nota(180, 0, .25, 'sawtooth', .12, 90), toque: () => nota(600, 0, .06, 'sine'),
    bipe: () => nota(520, 0, .12, 'square', .1), vai: () => nota(1040, 0, .4, 'square', .12), arremesso: () => nota(700, 0, .22, 'sine', .15, 200),
    neve: () => ruido(.25, 1200), madeira: () => ruido(.07, 2500), agua: () => ruido(.4, 600), motor: () => nota(90, 0, .2, 'sawtooth', .08),
    sino: () => [0, .12, .24].forEach(t => nota(1568, t, .3, 'sine', .12)), vitoria: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, i * .13, .3))
  };
  const som = n => sons[n] && sons[n]();
  const vibrar = p => { try { navigator.vibrate && navigator.vibrate(p) } catch {} };
  async function acordado() { try { trava = await navigator.wakeLock.request('screen') } catch {} }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S) acordado() });

  /* ---------- estado e rede ---------- */
  const novo = () => ({ fase: 'sala', jogo: null, semente: 1, rodada: 0, jogadores: [], pts: {}, estrelas: {}, vitorias: [0, 0], fimEm: 0, prontos: [], feitos: [], votos: {}, democracia: false, med: Math.random().toString(36).slice(2, 12) });
  const eu = () => S && S.jogadores.find(j => j.uid === uid);
  const timeDe = n => (n + 1) % 2; // ímpar = 0 (Noel, vermelho); par = 1 (Duendes, verde)
  const jogoAtual = () => jogos.find(j => j.id === S.jogo);
  function publicar() { // dono manda o estado para todos
    const m = { t: 'S', S: { ...S, falta: S.fimEm ? S.fimEm - Date.now() : 0 } };
    S.temTV = m.S.temTV = [...canais].some(([k, c]) => c.open && k.startsWith('tv-')); canais.forEach(c => c.open && c.send(m)); aplicar();
  }
  let fila; const publicarLogo = () => { fila = fila || setTimeout(() => { fila = 0; publicar() }, 250) };
  function todosAcabaram() { const g = S.jogadores.filter(j => j.on); return g.length > 0 && g.every(j => S.feitos.includes(j.uid)) }
  function presenca(id, on) { // dono: marca quem saiu ou voltou
    const j = S && S.jogadores.find(x => x.uid === id); if (!j || j.on === on) return; j.on = on; med(on ? 'pessoa_voltou' : 'pessoa_caiu', contexto());
    if (!on && S.fase === 'jogo' && todosAcabaram()) setTimeout(encerrar, 600); publicar();
  }
  setInterval(() => { // sinal de vida: o canal não avisa quando alguém fecha a página
    const agora = Date.now();
    const oiVivo = { t: 'vivo' }; if (dono && !solo && S) canais.forEach((c, id) => { if (c.open) c.send(oiVivo); if (agora - (visto.get(id) || 0) > SUMIU) { if (id.startsWith('tv-')) { canais.delete(id); c.close(); publicar() } else presenca(id, false) } });
    else if (canal && canal.open) { canal.send({ t: 'vivo' }); if (sinalDono && agora - sinalDono > SUMIU + 3000 && !document.hidden) { sinalDono = agora; canal.close() } }
  }, 2000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { const a = Date.now(); if (sinalDono) sinalDono = a; visto.forEach((_, k) => visto.set(k, a)) } });
  addEventListener('pagehide', () => { try { if (canal && canal.open) canal.send({ t: 'tchau' }) } catch {} });
  function doJogador(id, m) { // chega no dono
    if (m.t === 'tchau') { if (id.startsWith('tv-')) { const c = canais.get(id); canais.delete(id); if (c) c.close(); publicar() } else presenca(id, false); return }
    if (m.t === 'vivo') return presenca(id, true);
    if (m.t === 'tv') { publicar(); return }
    if (m.t === 'oi') {
      let j = S.jogadores.find(x => x.uid === id);
      if (!j) { let n = 1; while (S.jogadores.some(x => x.n === n)) n++; const nm = String(m.nome || '').slice(0, 14).toLowerCase();
        if (n > 20) { // cheia: usa a vaga de quem saiu, de preferência a mesma pessoa voltando por outro navegador
          const fora = S.jogadores.filter(x => !x.on), v = fora.find(x => x.nome.toLowerCase() === nm) || fora.sort((a, b) => (S.estrelas[a.uid] || 0) - (S.estrelas[b.uid] || 0))[0]; if (!v) { const c = canais.get(id); c && c.send({ t: 'nao', motivo: 'A sala está cheia: cabem 20 celulares.' }); return }
          n = v.n; S.jogadores.splice(S.jogadores.indexOf(v), 1); if (v.nome.toLowerCase() === nm) for (const o of [S.pts, S.estrelas]) if (o[v.uid]) o[id] = o[v.uid]; for (const o of [S.pts, S.estrelas, S.votos]) delete o[v.uid];
        } j = { uid: id, n }; S.jogadores.push(j) }
      j.nome = String(m.nome || 'Convidado').slice(0, 14); const jaEra = j.on; j.on = true; if (!jaEra) med('pessoa_entrou', contexto()); publicar();
    } else if (m.t === 'pts' && m.r === S.rodada && S.fase === 'jogo') { S.pts[id] = +m.v || 0; publicarLogo() }
    else if (m.t === 'voto' && S.fase === 'sala' && jogos.some(j => j.id === m.j) && S.jogadores.some(j => j.uid === id)) { if (S.votos[id] === m.j) delete S.votos[id]; else S.votos[id] = m.j; publicarLogo() }
    else if (m.t === 'pronto' && !S.prontos.includes(id)) { S.prontos.push(id); publicarLogo() }
    else if (m.t === 'feito' && m.r === S.rodada && S.fase === 'jogo') { if (!S.feitos.includes(id)) S.feitos.push(id); if (todosAcabaram()) setTimeout(encerrar, 600); else publicarLogo() }
    else if (m.t === 'G') {
      const p = { t: 'G', k: m.k, d: m.d, de: id, r: m.r };
      if (m.para) { if (m.para === uid) receber(p); else { const c = canais.get(m.para); c && c.open && c.send(p) } }
      else { canais.forEach((c, k) => k !== id && c.open && c.send(p)); if (id !== uid) receber(p) }
    }
  }
  function mandar(m) { if (dono || solo) doJogador(uid, m); else if (canal && canal.open) canal.send(m) }
  function receber(p) { if (ativo && p.r === ativo.rodada) { const f = ativo.ouvintes[p.k]; if (f) f(p.d, S.jogadores.find(j => j.uid === p.de)) } }

  function criarSala() {
    codigo = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVXZ'[Math.random() * 21 | 0]).join('');
    tela('<div class="pag"><h2>Abrindo a sala…</h2></div>'); const cod = codigo, inicioEm = Date.now();
    const abrir = () => { if (S || codigo !== cod) return; dono = true; S = novo(); acordado(); med('sala_criada', { ms: Date.now() - inicioEm, direta: !!meu.open }); doJogador(uid, { t: 'oi', nome }); Ponte.servir(codigo, chegou, () => {}) };
    const chegou = c => { // novo canal, direto ou pela ponte
      let id;
      c.on('data', m => { if (!m || typeof m !== 'object') return; if (m.t === 'oi' || m.t === 'tv') { id = String(m.uid); if (id === uid) { c.send({ t: 'nao', motivo: 'Este celular já é o dono da sala.' }); return } const v = canais.get(id); if (v && v !== c && v.via === c.via) v.close(); canais.set(id, c) } if (id && id !== uid && canais.get(id) === c) { visto.set(id, Date.now()); doJogador(id, m) } });
      c.on('close', () => { if (id && canais.get(id) === c) { canais.delete(id); if (id.startsWith('tv-')) publicar(); else presenca(id, false) } });
    };
    const meu = peer = new Peer(PRE + codigo, opcoes()); setTimeout(abrir, 7000); // sem o servidor de ligação direta, a sala abre só pela ponte
    meu.on('open', abrir); meu.on('connection', chegou);
    meu.on('disconnected', () => setTimeout(() => { if (!meu.destroyed && meu.disconnected) meu.reconnect() }, 1500));
    meu.on('error', e => { if (e.type === 'unavailable-id' && !S) { meu.destroy(); criarSala() } });
  }
  let saiuEm = 0; document.addEventListener('visibilitychange', () => { // dono voltou de outro aplicativo: registra a sala de novo, senão ninguém mais entra
    if (document.hidden) { saiuEm = Date.now(); return } if (dono && !solo && peer && !peer.destroyed && Date.now() - saiuEm > 3000) { if (peer.disconnected) peer.reconnect(); else peer.disconnect() }
  });
  let tentativa = null, pelaPonte = false;
  function entrar(c) { // tenta a ligação direta; se demorar ou falhar, tenta também pela ponte. Vale a que responder primeiro
    codigo = c.toUpperCase().trim(); if (!S) tela('<div class="pag"><h2>Entrando na sala ' + esc(codigo) + '…</h2><p>Pode levar alguns segundos.</p></div>');
    if (peer) peer.destroy(); if (canal) { const v = canal; canal = null; v.close() }
    const t = tentativa = {}, oi = tv ? { t: 'tv', uid } : { t: 'oi', uid, nome }, canaisMeus = [], inicioEm = Date.now(), volta = !!(S || tentando); let ok = false, erro = 'tempo', ponteT, ponte;
    const fechar = () => { clearTimeout(limite); clearTimeout(ponteT); tentativa = null; canal = null; canaisMeus.forEach(x => { try { x.close() } catch {} }); meu.destroy(); if (peer === meu) peer = null };
    const sair = texto => { med('entrada_falhou', { motivo: String(texto).slice(0, 90), tipo: erro, ms: Date.now() - inicioEm, volta }); fechar(); S = null; tentando = 0; pararJogo(); if (tv) { tv = false; uid = uid.slice(3) } aviso(texto, 6000); inicio() };
    const cair = texto => { if (tentativa !== t) return; if (S || tentando) { if (++tentando < 40) { if (tentando === 1) med('conexao_caiu', contexto()); aviso('Reconectando…'); fechar(); setTimeout(() => { if (!tentativa) entrar(codigo) }, 1500); return } } sair(texto) };
    const usar = (x, via) => { canaisMeus.push(x);
      x.on('data', m => {
        if (tentativa !== t || (ok && canal !== x)) return; if (m.t === 'nao') return sair(m.motivo);
        if (!ok) { ok = true; canal = x; pelaPonte = via === 'ponte'; tentando = 0; clearTimeout(limite); clearTimeout(ponteT); acordado(); x.send(oi); canaisMeus.forEach(y => y !== x && y.close()) }
        sinalDono = Date.now(); if (m.t === 'S') { const primeira = !t.med; t.med = true; S = m.S; if (primeira) med('entrou_na_sala', { via, ms: Date.now() - inicioEm, volta, jogadores: ligados() }); S.fimEm = S.falta ? Date.now() + S.falta : 0; aplicar() } else if (m.t === 'G') receber(m) });
      x.on('close', () => { if (ok && canal === x) cair('A sala fechou.') }) };
    const irPelaPonte = () => { if (ponte || ok || tentativa !== t) return; ponte = true; usar(Ponte.entrar(codigo, uid, oi), 'ponte') };
    const meu = peer = new Peer(opcoes()), limite = setTimeout(() => cair(erro === 'peer-unavailable' ? 'Sala não encontrada. Confira o código e se o dono está com o site aberto.' : `Não consegui entrar. Confira a internet e tente de novo. (${erro})`), 24000);
    ponteT = setTimeout(irPelaPonte, pelaPonte ? 0 : 3000);
    const ligar = () => { if (ok || tentativa !== t) return; const x = meu.connect(PRE + codigo, { reliable: true }); if (!x) return; x.on('open', () => x.send(oi)); usar(x, 'direta') };
    meu.on('open', ligar); meu.on('error', e => { if (ok || tentativa !== t) return; erro = e.type || 'erro'; irPelaPonte(); if (e.type === 'peer-unavailable') setTimeout(ligar, 3000) }); // o dono pode estar voltando de outro aplicativo
  }

  /* ---------- comandos do dono ---------- */
  function escolher(id) { const antes = S.fase === 'fim' && S.jogo === id, vt = contarVotos(); med('jogo_escolhido', { jogo: id, jogadores: ligados(), de_novo: antes, democracia: S.democracia, votos: vt[id] || 0, votos_total: Object.values(vt).reduce((a, b) => a + b, 0), rodada: S.rodada + 1 }); Object.assign(S, { fase: 'preparo', jogo: id, prontos: [], feitos: [], votos: {}, pts: {}, semente: Math.random() * 1e9 | 0, rodada: S.rodada + 1, fimEm: 0 }); publicar() }
  function comecar() { comecar.em = Date.now(); med('partida_comecou', { jogo: S.jogo, jogadores: ligados(), prontos: S.prontos.length, telao: !!S.temTV, rodada: S.rodada }); S.fase = 'jogo'; S.fimEm = Date.now() + 3500 + jogoAtual().duracao * 1000; S.feitos = []; publicar(); clearTimeout(comecar.t); const r = S.rodada; comecar.t = setTimeout(() => S && S.rodada === r && encerrar(), S.fimEm - Date.now() + 700) }
  function mediaTimes() { return [0, 1].map(t => { const g = S.jogadores.filter(j => timeDe(j.n) === t && (j.on || S.pts[j.uid])); return g.length ? g.reduce((a, j) => a + (S.pts[j.uid] || 0), 0) / g.length : 0 }) }
  const ordem = o => [...S.jogadores].sort((a, b) => (o[b.uid] || 0) - (o[a.uid] || 0));
  function encerrar() {
    if (S.fase !== 'jogo') return; const total = jogoAtual().duracao, durou = Math.max(0, Math.round((Date.now() - comecar.em - 3500) / 1000)), v = Object.values(S.pts);
    med('partida_terminou', { jogo: S.jogo, jogadores: ligados(), durou_s: durou, previsto_s: total, fim: todosAcabaram() ? 'todos_acabaram' : durou >= total - 1 ? 'tempo' : 'encerrada_antes', media_pontos: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0, maior_pontos: Math.max(0, ...v), rodada: S.rodada }); clearTimeout(comecar.t); S.fase = 'fim'; S.fimEm = 0;
    ordem(S.pts).slice(0, 3).forEach((j, i) => { if (S.pts[j.uid] > 0) S.estrelas[j.uid] = (S.estrelas[j.uid] || 0) + 3 - i });
    const [a, b] = mediaTimes(); if (a !== b && !jogoAtual().cooperativo) S.vitorias[a > b ? 0 : 1]++; publicar();
  }
  const contarVotos = () => { const c = {}; S.jogadores.forEach(j => { const v = j.on && S.votos[j.uid]; if (v) c[v] = (c[v] || 0) + 1 }); return c };
  function maisVotados() { const c = contarVotos(), m = Math.max(0, ...Object.values(c)); return m ? Object.keys(c).filter(k => c[k] === m) : [] }
  function voltarSala() { if (S.fase === 'preparo') med('jogo_trocado_antes', { jogo: S.jogo, jogadores: ligados() }); S.fase = 'sala'; S.jogo = null; publicar() }

  /* ---------- telas ---------- */
  let dedo = false, pendente = false; // não redesenha a sala no meio de um toque, senão o toque se perde
  document.addEventListener('pointerdown', () => { dedo = true }, true);
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => setTimeout(() => { dedo = false; if (pendente) { pendente = false; aplicar() } }, 60), true);
  function aplicar() {
    if (!S) return;
    if (dedo && !tv && S.fase === 'sala' && $('.jogos')) { pendente = true; return }
    if (S.fase === 'jogo') { if (!ativo || ativo.rodada !== S.rodada) rodar(); else topo(); return }
    if (ativo) pararJogo();
    ({ sala: vSala, preparo: vPreparo, fim: vFim })[S.fase]();
  }
  const gente = () => '<div class="gente">' + S.jogadores.map(j => `<span class="t${timeDe(j.n)} ${j.on ? '' : 'off'}">${j.n} · ${esc(j.nome)}</span>`).join('') + '</div>';
  function manter(f) { const p = $('.pag'), y = p ? p.scrollTop : 0; f(); const n = $('.pag'); if (n) n.scrollTop = y }
  function inicio() {
    const h = location.hash.slice(1).toUpperCase(), cod = /^[A-Z]{4}$/.test(h) ? h : '';
    tela(`<div class="pag"><svg viewBox="0 0 400 210" aria-hidden="true" style="width:calc(100% + 40px);margin:-20px -20px 0;flex:none"><rect width="400" height="210" fill="#8f1322"/><circle cx="318" cy="58" r="32" fill="#ffe9b8"/><g fill="#fff8ef">${Array.from({ length: 34 }, (_, i) => `<circle cx="${i * 97 % 400}" cy="${i * 53 % 170}" r="${1.5 + i % 3}"/>`).join('')}</g><path d="M0 150Q90 95 190 148T400 128V210H0Z" fill="#e9c9c3"/><path d="M60 158l26-74 26 74zM300 150l22-62 22 62z" fill="#0d4d37"/><path d="M86 84l26 74H86zM322 88l22 62h-22z" fill="#093827"/><path d="M0 172Q120 132 240 172T400 160V210H0Z" fill="#fff8ef"/><path d="M168 162v-42l38-30 38 30v42z" fill="#6b2b1d"/><path d="M158 124l48-40 48 40-8 8-40-33-40 33z" fill="#fff8ef"/><path d="M184 128h18v16h-18z" fill="#ffc94d"/><path d="M214 128h18v36h-18z" fill="#3e150e"/></svg>
      <h1>Natal em família</h1><input id="nome" maxlength="14" placeholder="Seu nome" autocomplete="off" value="${esc(nome)}">
      ${cod ? `<button class="ouro" id="ir">Entrar na sala ${cod}</button>` : `<button class="ouro" id="criar">Criar a sala</button><div style="display:flex;gap:10px"><input id="cod" maxlength="4" placeholder="Código" autocapitalize="characters" autocomplete="off"><button id="ir">Entrar</button></div>`}
      <div style="display:flex;gap:10px"><button class="leve" id="treino">Treinar sozinho</button><button class="leve" id="tv">Usar como telão</button></div></div>`);
    $('#tv').onclick = () => { const c = (cod || ($('#cod') && $('#cod').value) || '').trim(); if (!/^[a-z]{4}$/i.test(c)) { aviso('Digite o código da sala e toque aqui de novo.'); $('#cod').focus(); return } ligarSom(); tv = true; uid = 'tv-' + uid; entrar(c) };
    const nomeOk = () => { nome = $('#nome').value.trim(); if (!nome) { aviso('Escreva seu nome primeiro.'); $('#nome').focus(); return false } guarda.set('nome', nome); ligarSom(); return true };
    if ($('#criar')) $('#criar').onclick = () => nomeOk() && criarSala();
    $('#ir').onclick = () => { const c = cod || $('#cod').value; if (!nomeOk()) return; if (!/^[a-z]{4}$/i.test(c.trim())) return aviso('O código tem 4 letras.'); entrar(c) };
    $('#treino').onclick = () => { nome = $('#nome').value.trim() || 'Você'; ligarSom(); treinar() };
  }
  function treinar(id) { solo = dono = true; S = novo(); S.jogadores = [{ uid, n: 1, nome: nome || 'Você', on: true }]; if (id) { escolher(id) } else aplicar() }
  function vSala() {
    if (tv) return vTV();
    const link = location.origin + location.pathname + '#' + codigo; let qr = '';
    if (dono && !solo) qr = qrDe(link);
    const e = Object.values(S.estrelas).some(Boolean), votos = contarVotos(), lideres = maisVotados(), total = Object.values(votos).reduce((a, b) => a + b, 0), ligados = S.jogadores.filter(j => j.on).length;
    manter(() => { tela(`<div class="pag">${solo ? '<h2>Treino</h2>' : `<div style="text-align:center"><p>Código da sala</p><div class="num cod">${esc(codigo)}</div></div>${qr}${dono ? '<p style="text-align:center">Aponte a câmera para entrar</p>' : ''}<h3>${S.jogadores.length} na sala</h3>${gente()}`}
      ${e ? `<div class="times"><div><span class="num">${S.vitorias[0]}</span>Time Noel</div><div class="t1"><span class="num">${S.vitorias[1]}</span>Time Duendes</div></div>` : ''}
      ${solo ? '<h2>Escolha o jogo</h2>' : dono ? `<button class="leve" id="demo" role="switch" aria-checked="${S.democracia}">Democracia: <b>${S.democracia ? 'ligada' : 'desligada'}</b></button><h2>${S.democracia ? 'Vote no próximo jogo' : 'Escolha o jogo'}</h2><p>${S.democracia ? 'Vale o mais votado.' : 'Você decide. Os votos são só sugestão.'}</p>${S.democracia ? `<button class="ouro" id="urna" ${total ? '' : 'disabled'}>Jogar o mais votado (${total} de ${ligados} votaram)</button>` : ''}` : `<h2>Vote no próximo jogo</h2><p>${S.democracia ? 'Democracia ligada: vale o mais votado.' : 'O dono da sala decide, mas vê seu voto.'}</p>`}
      <div class="jogos">${jogos.map(j => `<button data-j="${j.id}" class="${lideres.includes(j.id) ? 'lider' : ''} ${S.votos[uid] === j.id ? 'meu' : ''}">${votos[j.id] ? `<span class="voto num">${votos[j.id]}</span>` : ''}${esc(j.nome)}<small>${S.votos[uid] === j.id ? 'Seu voto' : esc(j.resumo)}</small></button>`).join('')}</div>
      ${e ? '<h2>Estrelas da noite</h2>' + rank(S.estrelas) : ''}${solo ? '<button class="leve" id="sair">Voltar ao início</button>' : ''}</div>`) });
    document.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { ligarSom(); if (solo || (dono && !S.democracia)) return escolher(b.dataset.j); som('toque'); med('votou', { jogo: b.dataset.j, tirou: S.votos[uid] === b.dataset.j }); mandar({ t: 'voto', j: b.dataset.j }) });
    if ($('#demo')) $('#demo').onclick = () => { S.democracia = !S.democracia; publicar() };
    if ($('#urna')) $('#urna').onclick = () => { ligarSom(); const l = maisVotados(); if (!l.length) return; if (l.length > 1) aviso('Empate! Sorteado entre ' + l.length + ' jogos.'); escolher(l[Math.random() * l.length | 0]) };
    if ($('#sair')) $('#sair').onclick = () => { S = null; solo = dono = false; inicio() };
  }
  const rank = o => '<ol class="rank">' + ordem(o).map((j, i) => `<li class="t${timeDe(j.n)} ${j.uid === uid ? 'eu' : ''}"><span class="num">${i + 1}</span>${esc(j.nome)}<b>${o[j.uid] || 0}</b></li>`).join('') + '</ol>';
  let preparoDe = -1;
  function vPreparo() {
    if (tv) return vTV();
    const g = jogoAtual(); if (preparoDe !== S.rodada) { preparoDe = S.rodada; pronto = false }
    manter(() => tela(`<div class="pag"><h1>${esc(g.nome)}</h1><ol style="margin:0;padding-left:22px;display:grid;gap:8px;font-size:19px">${g.regras.map(r => `<li>${esc(r)}</li>`).join('')}</ol>
      ${g.folha && !solo ? `<div class="times"><div class="t${timeDe(eu().n)}">Cole no peito a folha número<span class="num" style="font-size:64px">${eu().n}</span></div></div>` : ''}
      ${pronto ? '<p>Tudo certo! Esperando o pessoal…</p>' : '<button class="ouro" id="ok">Estou pronto</button>'}
      ${solo ? '' : `<p>${S.prontos.length} de ${S.jogadores.filter(j => j.on).length} prontos</p>`}
      ${dono && !solo ? `<button id="vai" ${pronto ? '' : 'disabled'}>Começar para todos</button>` : ''}${dono ? '<button class="leve" id="volta">Trocar de jogo</button>' : ''}</div>`));
    if ($('#ok')) $('#ok').onclick = async () => { ligarSom(); $('#ok').disabled = true;
      if (g.movimento) await pedirMovimento(); if (g.camera) await pedirCamera();
      pronto = true; mandar({ t: 'pronto' }); if (solo) comecar(); else if (S.fase === 'preparo') vPreparo() };
    if ($('#vai')) $('#vai').onclick = comecar; if ($('#volta')) $('#volta').onclick = voltarSala;
  }
  function qrDe(link) { const q = qrcode(0, 'M'); q.addData(link); q.make(); return `<div class="qr">${q.createSvgTag({ scalable: true, margin: 0 })}</div>` }
  function vTV() { // telão: espera, preparo e resultado
    const g = S.jogo && jogoAtual(), m = mediaTimes(), fim = S.fase === 'fim';
    if (fim && vTV.r !== S.rodada) { vTV.r = S.rodada; som('vitoria') }
    const votos = contarVotos(), urna = !g && Object.keys(votos).length ? `<h2>Votação</h2><ol class="rank">${jogos.filter(j => votos[j.id]).sort((a, b) => votos[b.id] - votos[a.id]).slice(0, 6).map(j => `<li>${esc(j.nome)}<b>${votos[j.id]}</b></li>`).join('')}</ol>` : '';
    tela(`<div class="tv"><div><h1>${g ? esc(g.nome) : 'Natal em família'}</h1>${fim ? `<h2>${g.resultado ? esc(g.resultado().titulo) + '<br><small>' + esc(g.resultado().texto) + '</small>' : g.cooperativo ? 'Vocês conseguiram!' : m[0] === m[1] ? 'Empate!' : m[0] > m[1] ? 'Time Noel venceu!' : 'Time Duendes venceu!'}</h2>` : g ? `<ol>${g.regras.map(r => `<li>${esc(r)}</li>`).join('')}</ol><p>${S.prontos.length} de ${S.jogadores.filter(j => j.on).length} prontos</p>` : '<p>Aponte a câmera do celular para entrar</p>'}${fim ? '' : qrDe(location.origin + location.pathname + '#' + codigo)}<div class="num cod">${esc(codigo)}</div></div><div>${fim ? rank(S.pts) : urna ? urna : Object.values(S.estrelas).some(Boolean) ? '<h2>Estrelas da noite</h2>' + rank(S.estrelas) : `<h2>${S.jogadores.length} na sala</h2>${gente()}`}</div></div>`);
  }
  function placarTV(ctx) { // telão padrão dos jogos sem tela própria
    const d = document.createElement('div'); d.className = 'tv'; ctx.palco.append(d);
    const p = () => { const m = mediaTimes(); d.innerHTML = `<div><h1>${esc(jogoAtual().nome)}</h1><div class="times"><div><span class="num">${Math.round(m[0])}</span>média Noel</div><div class="t1"><span class="num">${Math.round(m[1])}</span>média Duendes</div></div></div><div>${rank(S.pts)}</div>` }; p(); ctx.cada(500, p);
  }
  function vFim() {
    $('#aviso').classList.remove('on');
    if (tv) return vTV();
    const m = mediaTimes(), junto = jogoAtual().cooperativo, res = jogoAtual().resultado && jogoAtual().resultado(), v = res ? esc(res.titulo) : junto ? 'Vocês conseguiram!' : m[0] === m[1] ? 'Empate!' : m[0] > m[1] ? 'Time Noel venceu!' : 'Time Duendes venceu!';
    if (vFim.r !== S.rodada) { vFim.r = S.rodada; vFim.livre = Date.now() + 900; som('vitoria'); vibrar([80, 60, 160]) }
    manter(() => tela(`<div class="pag"><h1>${solo && !res ? 'Fim do treino' : v}</h1>${res && res.texto ? `<p>${esc(res.texto)}</p>` : ''}${solo || junto ? '' : `<div class="times"><div><span class="num">${Math.round(m[0])}</span>média Noel</div><div class="t1"><span class="num">${Math.round(m[1])}</span>média Duendes</div></div>`}${rank(S.pts)}
      ${dono ? '<button class="ouro" id="prox">Próximo jogo</button><button id="dnv">Jogar de novo</button>' : '<p>Aguarde o próximo jogo.</p>'}</div>`));
    if (dono) { $('#prox').onclick = voltarSala; $('#dnv').onclick = () => escolher(S.jogo);
      const bs = [$('#prox'), $('#dnv')], espera = vFim.livre - Date.now(); // ignora o último toque do jogo
      if (espera > 0) { bs.forEach(b => { b.disabled = true }); setTimeout(() => bs.forEach(b => { b.disabled = false }), espera) } }
  }

  /* ---------- rodada ---------- */
  async function pedirMovimento() { try { for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) if (E && E.requestPermission) await E.requestPermission() } catch {} }
  async function pedirCamera() {
    if (stream && stream.active) return stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }) }
    catch { stream = null; aviso('Sem câmera: libere a permissão nas configurações do navegador.', 5000) } return stream;
  }
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function topo() {
    if (!ativo || !$('#pts')) return; $('#pts').textContent = ativo.pts;
    const o = ordem(S.pts), l = o[0]; $('#lider').textContent = solo ? 'Treino' : S.feitos.includes(uid) ? 'Terminou! Esperando os outros' : l && S.pts[l.uid] ? 'Na frente: ' + l.nome : '';
  }
  function rodar() {
    pararJogo(); const g = jogoAtual(), rodada = S.rodada, falta = S.fimEm - Date.now(), espera = Math.max(0, falta - g.duracao * 1000);
    tela(`<div class="partida"><div class="topo"><span class="num" id="pts">0</span><span class="meio" id="lider"></span><span class="num" id="tempo"></span>${dono ? '<button class="leve" id="acaba">Encerrar</button>' : ''}</div><div id="palco"></div></div>`);
    if (dono) $('#acaba').onclick = encerrar;
    const a = ativo = { rodada, ouvintes: {}, limpar: [], pts: S.pts[uid] || 0, rolando: false, fim: null, desde: Date.now(), quadros: 0, tempoQ: 0, jogo: g.id }; const fimEm = S.fimEm;
    const vivo = () => ativo === a, meu = tv ? { uid, n: 0, nome: 'Telão', on: true } : eu();
    const ctx = {
      palco: $('#palco'), eu: { ...meu, time: timeDe(meu.n) }, solo, dono, tv, temTV: () => !!S.temTV, duracao: g.duracao, aleatorio: mulberry(S.semente), stream,
      jogadores: () => S.jogadores.map(j => ({ ...j, time: timeDe(j.n), pontos: S.pts[j.uid] || 0 })),
      pontos: () => a.pts,
      somar(v) { ctx.definirPontos(a.pts + v) },
      definirPontos(v) { if (tv || !vivo() || S.fase !== 'jogo') return; a.pts = Math.max(0, Math.round(v)); S.pts[uid] = a.pts; topo(); clearTimeout(a.tp); a.tp = setTimeout(() => mandar({ t: 'pts', v: a.pts, r: rodada }), 150) },
      terminar() { if (tv || !vivo() || a.fim) return; a.fim = true; clearTimeout(a.tp); mandar({ t: 'pts', v: a.pts, r: rodada }); mandar({ t: 'feito', r: rodada }); aviso('Você terminou!') },
      enviar: (k, d, para) => vivo() && mandar({ t: 'G', k, d, para, r: rodada }),
      ouvir: (k, f) => { a.ouvintes[k] = f },
      restante: () => Math.max(0, Math.min(g.duracao, (fimEm - Date.now()) / 1000)), rolando: () => a.rolando && vivo(),
      quadro(f) { let id, u = performance.now(); const p = t => { if (!vivo()) return; const dt = Math.min(.05, (t - u) / 1000); if (t - u < 1000) { a.quadros++; a.tempoQ += t - u } u = t; f(dt, t / 1000); id = requestAnimationFrame(p) }; id = requestAnimationFrame(p); a.limpar.push(() => cancelAnimationFrame(id)) },
      cada(ms, f) { const id = setInterval(() => vivo() && f(), ms); a.limpar.push(() => clearInterval(id)); return () => clearInterval(id) },
      depois(ms, f) { const id = setTimeout(() => vivo() && f(), ms); a.limpar.push(() => clearTimeout(id)); return () => clearTimeout(id) },
      evento(alvo, tipo, f, o) { alvo.addEventListener(tipo, f, o); a.limpar.push(() => alvo.removeEventListener(tipo, f, o)) },
      aoLimpar: f => a.limpar.push(f), som, vibrar, aviso, esc,
      tela() { // canvas em tamanho cheio e nítido: {c, g, l, a}
        const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none'; ctx.palco.append(c);
        const v = { c, g: c.getContext('2d'), l: 0, a: 0 }; const m = () => { const r = ctx.palco.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); v.l = r.width; v.a = r.height; c.width = r.width * d; c.height = r.height * d; v.g.setTransform(d, 0, 0, d, 0, 0); v.aoMudar && v.aoMudar() };
        m(); const ro = new ResizeObserver(m); ro.observe(ctx.palco); a.limpar.push(() => ro.disconnect()); return v }
    };
    try { tv ? (g.montarTV || placarTV)(ctx) : g.montar(ctx) } catch (e) { console.error(e); try { window.Medir && Medir.erro(e.message, 'montar ' + g.id) } catch {} aviso('Erro no jogo: ' + e.message, 6000) }
    const largar = () => { if (!vivo()) return; a.rolando = true; if (tv) g.largarTV && g.largarTV(ctx); else g.largar && g.largar(ctx) };
    if (espera > 300) { const c = document.createElement('div'); c.className = 'conta num'; ctx.palco.append(c); let n = Math.min(3, Math.ceil(espera / 1000)); const passo = () => { if (n) { c.textContent = n--; som('bipe'); ctx.depois(1000, passo) } else { c.remove(); som('vai'); largar() } }; ctx.depois(Math.max(0, espera - n * 1000), passo) } else largar();
    const rel = () => { const s = Math.ceil(ctx.restante()); $('#tempo').textContent = (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0') }; rel(); ctx.cada(250, rel); topo();
  }
  function pararJogo() { if (!ativo) return; const a = ativo; ativo = null; clearTimeout(a.tp); med('jogou', { jogo: a.jogo, pontos: a.pts, segundos: Math.round((Date.now() - a.desde) / 1000), quadros_por_s: a.tempoQ > 2000 ? Math.round(a.quadros / a.tempoQ * 1000) : undefined, terminou: !!S && S.fase === 'fim' }); a.limpar.forEach(f => { try { f() } catch {} }); if (stream && (!S || !S.jogo || S.fase !== 'jogo')) { stream.getTracks().forEach(t => t.stop()); stream = null } }

  return { registrar: j => jogos.push(j), esc,
    iniciar() { const t = Q.get('treino'); med('abriu_o_site', { chegou_por: t ? 'link_de_treino' : location.hash.length === 5 ? 'convite' : 'direto', papel: undefined }); if (t && jogos.some(j => j.id === t)) treinar(t); else inicio();
      addEventListener('hashchange', () => { if (!S) inicio() }); document.addEventListener('contextmenu', e => e.preventDefault());
      // iPhone: sem isto, arrastar o dedo no jogo puxa ou minimiza a página
      const rolavel = e => { for (let n = e.target; n && n.id !== 'palco'; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflow) && (n.scrollHeight > n.clientHeight || n.scrollWidth > n.clientWidth)) return true; return false };
      const noPalco = e => ativo && e.target.closest && e.target.closest('#palco');
      document.addEventListener('touchmove', e => { if (e.cancelable && noPalco(e) && !rolavel(e)) e.preventDefault() }, { passive: false });
      document.addEventListener('touchstart', e => { if (e.cancelable && noPalco(e) && e.target.tagName === 'CANVAS') e.preventDefault() }, { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault()) },
    _estado: () => S };
})();
