// 20 celulares + telão, com e sem ligação direta. PEER_DIR = pasta com node_modules/{peer,aedes,ws}. MODO: misto | so-ponte | volta | cheia
const { servir } = require('./ferramentas'), assert = require('assert'), modo = process.argv[2] || 'misto', ler = require('module').createRequire(process.env.PEER_DIR + '/x.js');
(async () => {
  const base = 9200 + ['misto', 'so-ponte', 'volta', 'cheia'].indexOf(modo) * 3, t0 = Date.now(), seg = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
  if (modo !== 'so-ponte') ler('peer').PeerServer({ port: base, host: '127.0.0.1', path: '/' });
  const { Aedes } = ler('aedes'), aedes = await Aedes.createBroker(), http = require('http').createServer(), { WebSocketServer, createWebSocketStream } = ler('ws'); let recados = 0, legivel = 0; aedes.on('publish', p => { if (!p.topic.startsWith('$')) { recados++; if (/"t"|nome/.test(p.payload.toString())) legivel++ } });
  new WebSocketServer({ server: http, handleProtocols: () => 'mqtt' }).on('connection', w => aedes.handle(createWebSocketStream(w))); await new Promise(r => http.listen(base + 1, '127.0.0.1', r));
  const { chromium } = require('playwright'), s = await servir(), b = await chromium.launch(), erros = [];
  const abre = async (uid, h = '', semDireta) => { const c = await b.newContext({ viewport: uid === 'tela' ? { width: 1280, height: 720 } : { width: 360, height: 640 }, hasTouch: true, isMobile: uid !== 'tela' }); await c.route(/fonts\./, r => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(30000); p.on('pageerror', e => erros.push(uid + ' ' + e.message)); await p.goto(s.url + `?broker=${semDireta ? 9 : base}&ponte=${base + 1}&uid=${uid}${h}`); if (uid !== 'tela') await p.fill('#nome', uid); return p };
  const entra = async (uid, cod, sd) => { const p = await abre(uid, '#' + cod, sd); await p.click('#ir'); await p.waitForSelector('.jogos'); return p };
  const dono = await abre('p1', '', modo === 'so-ponte'); await dono.click('#criar'); const cod = (await dono.textContent('.cod')).trim(); const N = n => dono.waitForFunction(n => Natal._estado().jogadores.filter(j => j.on).length === n, n);
  if (modo === 'volta') { // dono sai para outro aplicativo: o servidor esquece a sala; quem chega precisa entrar mesmo assim
    await entra('p2', cod); await dono.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => window.fora, configurable: true }); fora = true; document.dispatchEvent(new Event('visibilitychange')) }); await dono.waitForTimeout(3300); await dono.evaluate(() => { fora = false; document.dispatchEvent(new Event('visibilitychange')) });
    await Promise.all([entra('p3', cod), entra('p4', cod, true)]); await N(4); console.log('entraram depois da volta do dono', seg());
  } else {
    const gente = [dono, ...await Promise.all(Array.from({ length: 19 }, (_, i) => entra('p' + (i + 2), cod, modo === 'so-ponte' || i % 3 === 0)))]; await N(20); console.log(modo, '20 na sala', seg());
    if (modo === 'cheia') { const x = await abre('p21', '#' + cod); await x.click('#ir'); await x.waitForSelector('#aviso.on:text("cheia")'); await gente[7].goto('about:blank'); await N(19); const y = await abre('novo', '#' + cod); await y.fill('#nome', 'P8'); await y.click('#ir'); await y.waitForSelector('.jogos'); assert.equal(await y.evaluate(() => Natal._estado().jogadores.find(j => j.uid === 'novo').n), await dono.evaluate(() => Natal._estado().jogadores.find(j => j.nome === 'P8').n)); await N(20) }
    else {
      const tv = await abre('tela', '', modo === 'so-ponte'); await tv.fill('#cod', cod); await tv.click('#tv'); await dono.waitForFunction(() => Natal._estado().temTV); const todos = [...gente, tv];
      for (const id of ['arqueiros', 'defesa-dos-macacos']) {
        await dono.evaluate(id => document.querySelector(`[data-j="${id}"]`).click(), id); await Promise.all(gente.map(p => p.waitForSelector('#ok').then(() => p.evaluate(() => document.querySelector('#ok').click())))); await dono.waitForFunction(() => Natal._estado().prontos.length === 20); await dono.evaluate(() => document.querySelector('#vai').click());
        await Promise.all(todos.map(p => p.waitForFunction(() => Natal._estado().fase === 'jogo' && document.querySelector('#palco') && !document.querySelector('.conta')))); const r0 = recados, q0 = Date.now(); await dono.waitForTimeout(6000);
        if (id === 'arqueiros') { const e = await Promise.all(todos.map(p => p.evaluate(() => document.querySelector('#palco').mesaArqueiros.D.size))); assert.deepEqual([...new Set(e)], [10], 'duelos ' + e) }
        assert.equal(await dono.evaluate(() => Natal._estado().jogadores.filter(j => j.on).length), 20); console.log(id, 'com 20 ok', seg(), 'recados na ponte por segundo:', ((recados - r0) / (Date.now() - q0) * 1000).toFixed(0));
        await dono.evaluate(() => document.querySelector('#acaba').click()); await Promise.all(gente.slice(1).map(p => p.waitForFunction(() => Natal._estado().fase === 'fim'))); await dono.waitForSelector('#prox:not([disabled])'); await dono.evaluate(() => document.querySelector('#prox').click()); await dono.waitForSelector('.jogos');
      }
    }
  }
  assert(recados > 0); assert.equal(legivel, 0, 'recado sem cifra'); assert.deepEqual(erros, []); console.log(modo, 'OK', seg()); process.exit(0);
})().catch(e => { console.error(e); process.exit(1) });
