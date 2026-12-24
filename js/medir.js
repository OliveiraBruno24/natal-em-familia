/* Medição de uso (PostHog), sem nomes: só jogo, tempo, quantidade de pessoas, conexão e erros.
   CHAVE é a chave pública do projeto (phc_...). Vazia = nada é enviado. Desligar num celular: abrir o site com ?medir=0 */
window.Medir = (() => {
  const CHAVE = '', DESTINO = 'https://us.i.posthog.com';
  const Q = new URLSearchParams(location.search), local = /^(localhost|127\.)/.test(location.hostname), teste = local && Q.get('medir') > 1 ? 'http://127.0.0.1:' + Q.get('medir') : '';
  const ler = k => { try { return localStorage.getItem(k) } catch { return null } }, por = (k, v) => { try { localStorage.setItem(k, v) } catch {} };
  if (Q.get('medir') === '0') por('natal-medir', '0'); if (Q.get('medir') === '1') por('natal-medir', '1');
  const ligado = !!(teste || (CHAVE && !local)) && ler('natal-medir') !== '0', url = (teste || DESTINO) + '/batch/';
  const novoId = () => Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 8)).join(''); // sorteado: não é o nome nem o número usado na sala
  let id = ler('natal-medir-id'); if (!id) { id = novoId(); if (ligado) por('natal-medir-id', id) }
  const visita = novoId(), a = navigator.userAgent, comum = { visita, aparelho: /iPhone|iPad/.test(a) ? 'iphone' : /Android/.test(a) ? 'android' : 'outro', tela: innerWidth + 'x' + innerHeight, $process_person_profile: false, $geoip_disable: true, $ip: '0.0.0.0' };
  let fila = [], relogio, falhas = 0, total = 0, erros = 0;
  function enviar(saindo) {
    clearTimeout(relogio); relogio = 0; if (!fila.length) return; const lote = fila.splice(0, 50), corpo = JSON.stringify({ api_key: CHAVE || 'teste', batch: lote });
    try { fetch(url, { method: 'POST', body: corpo, headers: { 'Content-Type': 'application/json' }, keepalive: !!saindo, credentials: 'omit', referrerPolicy: 'no-referrer' }).then(r => { if (!r.ok) throw 0; falhas = 0; if (fila.length) marcar() }).catch(() => { if (++falhas < 5) { fila = lote.concat(fila).slice(-150); marcar(5000 * falhas) } }) } catch {}
  }
  const marcar = (ms = 4000) => { relogio = relogio || setTimeout(enviar, ms) };
  function ev(event, p) { try { if (!ligado || total++ > 600 || falhas >= 5) return; fila.push({ event, distinct_id: id, timestamp: new Date().toISOString(), properties: { ...comum, ...p } }); marcar() } catch {} }
  const limpo = t => String(t || '').replace(/https?:\/\/[^\s)]+/g, u => u.split('/').pop().split(/[?#]/)[0]).slice(0, 200); // sem endereço, código da sala nem parâmetros
  const erro = (mensagem, onde) => { if (erros++ < 12) ev('erro', { mensagem: limpo(mensagem), onde: limpo(onde), ...Medir.contexto() }) };
  addEventListener('error', e => { if (e.message) erro(e.message, (e.filename || '') + '') }); addEventListener('unhandledrejection', e => erro(e.reason && e.reason.message || e.reason, 'promessa'));
  addEventListener('pagehide', () => { ev('saiu_do_site', Medir.contexto()); enviar(true) }); document.addEventListener('visibilitychange', () => { if (document.hidden) enviar(true) });
  return { ev, erro, ligado, contexto: () => ({}) };
})();
