/* Ponte: segundo caminho para entrar na sala, quando a ligação direta entre celulares (PeerJS) não funciona.
   Passa por servidores públicos de mensagens (MQTT). O conteúdo vai cifrado com uma chave feita do código da sala. */
const Ponte = (() => {
  const Q = new URLSearchParams(location.search), local = /^(localhost|127\.)/.test(location.hostname);
  const SERVIDORES = local ? (Q.get('ponte') ? ['ws://127.0.0.1:' + Q.get('ponte')] : []) : ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
  let lib; const carregar = () => lib = lib || new Promise((ok, nao) => { const s = document.createElement('script'); s.src = 'lib/mqtt.min.js'; s.onload = ok; s.onerror = () => { lib = null; nao(Error('mqtt')) }; document.head.append(s) });
  const chaves = new Map();
  function chaveDe(codigo) {
    if (!chaves.has(codigo)) chaves.set(codigo, (async () => {
      const e = new TextEncoder(), base = await crypto.subtle.importKey('raw', e.encode('natal-em-familia-26-' + codigo), 'PBKDF2', false, ['deriveBits']);
      const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('ponte'), iterations: 60000 }, base, 384));
      return { sala: 'nf26/' + [...b.slice(32)].map(x => x.toString(16).padStart(2, '0')).join(''), k: await crypto.subtle.importKey('raw', b.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']) };
    })()); return chaves.get(codigo);
  }
  async function linha(url, codigo, topicos, aoReceber, aoLigar) { // uma conexão com um servidor
    const [{ sala, k }] = await Promise.all([chaveDe(codigo), carregar()]);
    const c = mqtt.connect(url, { clientId: 'n' + Math.random().toString(36).slice(2, 14), keepalive: 20, reconnectPeriod: 2000, connectTimeout: 7000, clean: true });
    let saida = Promise.resolve(), entrada = Promise.resolve(), fim = false; // filas: cifrar é assíncrono e a ordem importa
    c.on('connect', () => c.subscribe(topicos.map(t => sala + '/' + t), { qos: 0 }, e => { if (!e && !fim) aoLigar && aoLigar() })); c.on('error', () => {});
    c.on('message', (_, p) => { entrada = entrada.then(async () => { if (fim) return; const b = new Uint8Array(p), t = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)); aoReceber(JSON.parse(new TextDecoder().decode(t))) }).catch(() => {}) });
    return { enviar(topico, o) { const txt = JSON.stringify(o); saida = saida.then(async () => { if (fim || !c.connected) return; const iv = crypto.getRandomValues(new Uint8Array(12)), x = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(txt))), b = new Uint8Array(12 + x.length); b.set(iv); b.set(x, 12); c.publish(sala + '/' + topico, b, { qos: 0 }) }).catch(() => {}) }, fechar() { fim = true; c.end(true) } };
  }
  function canalNovo(send, close) { const f = {}; const c = { via: 'ponte', open: true, send, on(e, g) { f[e] = g }, emitir(e, x) { f[e] && f[e](x) }, close() { if (!c.open) return; c.open = false; close(); c.emitir('close') } }; return c }

  return {
    // dono: aoConectar recebe canais iguais aos do PeerJS (send, on, close, open)
    servir(codigo, aoConectar, aoLigar) {
      SERVIDORES.forEach(url => {
        const gente = new Map(), fila = new Map(); let l, marcado = false;
        const despachar = () => { marcado = false; for (const [m, ids] of fila) ids.length === 1 ? l.enviar('g/' + ids[0], { m }) : l.enviar('todos', { p: ids, m }); fila.clear() }; // o mesmo recado para muitos sai uma vez só
        linha(url, codigo, ['dono'], ({ de, m }) => {
          let c = gente.get(de); if (!c) { if (!m || (m.t !== 'oi' && m.t !== 'tv')) return; c = canalNovo(x => { if (!l || !c.open) return; const v = fila.get(x); if (v) v.push(de); else fila.set(x, [de]); if (!marcado) { marcado = true; queueMicrotask(despachar) } }, () => gente.get(de) === c && gente.delete(de)); gente.set(de, c); aoConectar(c) } c.emitir('data', m);
        }, aoLigar).then(x => { l = x }, () => {});
      });
    },
    // convidado: tenta cada servidor até o dono responder
    entrar(codigo, uid, oi) {
      let l, i = -1, chegou = false, bate, troca; const parar = () => { clearInterval(bate); clearTimeout(troca); l && l.fechar(); l = null };
      const c = canalNovo(m => l && l.enviar('dono', { de: uid, m }), parar);
      const proximo = () => { if (!c.open || chegou) return; parar(); if (!SERVIDORES.length) return; i = (i + 1) % SERVIDORES.length; const meu = i;
        linha(SERVIDORES[i], codigo, ['todos', 'g/' + uid], ({ p, m }) => { if (p && !p.includes(uid)) return; if (!chegou) { chegou = true; clearInterval(bate); clearTimeout(troca) } c.emitir('data', m) }, () => { if (chegou) return; c.send(oi); clearInterval(bate); bate = setInterval(() => c.send(oi), 1500) })
          .then(x => { if (!c.open || i !== meu || l) x.fechar(); else l = x }, () => {}); troca = setTimeout(proximo, 8000) };
      proximo(); return c;
    }
  };
})();
