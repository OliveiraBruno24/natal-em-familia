// Batalha naval: treino, sala com 4 celulares, reconexão, fim por tempo e por afundar tudo.
// PEER_DIR = pasta com node_modules/peer; OUT = pasta dos screenshots
const { servir } = require('./ferramentas'), assert = require('assert'), fs = require('fs'), path = require('path');
const OUT = process.env.OUT, codigoDoJogo = fs.readFileSync(path.join(__dirname, '../jogos/batalha-naval.js'), 'utf8');
// Espia o contexto e o estado sem mexer no jogo; duracao opcional encurta a partida
const espiao = duracao => `{const r=Natal.registrar;Natal.registrar=j=>{if(j.id==='batalha-naval'){const m=j.montar;${duracao ? `j.duracao=${duracao};` : ''}j.montar=function(c){window.C=c;window.H=[];const e=c.enviar,o=c.ouvir;
c.enviar=(k,d,p)=>{if(k==='estado'){window.E=d;H.push(d)}e(k,d,p)};c.ouvir=(k,f)=>o(k,(d,q)=>{if(k==='estado'){window.E=d;H.push(d)}f(d,q)});m.call(this,c)}}r(j)}}\n` + codigoDoJogo;
const FRASE = p => p.evaluate(() => document.querySelector('.bn-faixa b').textContent);
// toca numa casa pelo tamanho real do tabuleiro
async function tocar(p, casa) {
  const q = await p.evaluate(() => { const r = document.querySelector('#palco').getBoundingClientRect(), c = Math.max(26, Math.floor(Math.min(r.width - 14, r.height - 84 - 172) / 8)); return { c, x: r.left + Math.round((r.width - c * 8) / 2), y: r.top + 84 }; });
  await p.mouse.click(q.x + (casa % 8 + .5) * q.c, q.y + ((casa / 8 | 0) + .5) * q.c);
}
const livre = (E, i = 0) => [...E.tiros[1 - E.vez]].flatMap((t, c) => t === '.' ? [c] : [])[i];

(async () => {
  const { chromium } = require('playwright'), { PeerServer } = require(process.env.PEER_DIR + '/node_modules/peer');
  PeerServer({ port: 9131, host: '127.0.0.1', path: '/' });
  const s = await servir(), b = await chromium.launch(), erros = [];
  async function pagina(url, nome, duracao, viewport = { width: 390, height: 780 }) {
    const c = await b.newContext({ viewport, hasTouch: true, isMobile: true }); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await c.route(/batalha-naval\.js/, r => r.fulfill({ contentType: 'text/javascript', body: espiao(duracao) }));
    const p = await c.newPage(); p.on('pageerror', e => erros.push(nome + ': ' + e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text()) && erros.push(nome + ': ' + m.text())); await p.goto(url); return p;
  }

  /* treino completo: joga varrendo o tabuleiro até alguém achar tudo ou o tempo acabar */
  async function treino(viewport, rotulo) {
    const p = await pagina(s.url + '?treino=batalha-naval', 'treino', 0, viewport); await p.click('#ok'); await p.waitForFunction(() => window.E, null, { timeout: 8000 });
    const t0 = Date.now(); let foto = 0, turno = 0;
    while (Date.now() - t0 < 250000 && await p.$('.partida')) {
      const E = await p.evaluate(() => window.E); if (E.fase === 'fim') break;
      if (E.fase === 'voto' && E.vez === 0 && E.turno !== turno) {
        turno = E.turno; const feridas = [...E.tiros[1]].flatMap((t, c) => t === 'x' ? [c] : []);
        const perto = feridas.flatMap(c => [c % 8 ? c - 1 : -1, c % 8 < 7 ? c + 1 : -1, c - 8, c + 8]).filter(c => E.tiros[1][c] === '.');
        const xad = [...E.tiros[1]].flatMap((t, c) => t === '.' && (c % 8 + (c / 8 | 0)) % 2 === 0 ? [c] : []);
        if (foto < 1) { await p.waitForTimeout(1000); await p.screenshot({ path: `${OUT}/${rotulo}-vez.png` }); foto = 1; }
        await tocar(p, perto[0] ?? xad[Math.random() * xad.length | 0] ?? livre(E));
      }
      if (foto === 1 && E.vez === 1 && turno > 12 && E.fase === 'voto') { await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${rotulo}-espera.png` }); foto = 2; }
      await p.waitForTimeout(120);
    }
    await p.waitForTimeout(700); await p.screenshot({ path: `${OUT}/${rotulo}-fim.png` });
    const E = await p.evaluate(() => window.E); assert.equal(E.fase, 'fim'); await p.waitForSelector('text=Fim do treino', { timeout: 8000 });
    console.log(rotulo, 'fim em', Math.round((Date.now() - t0) / 1000), 's, turnos', E.turno, 'vencedor', E.vencedor, 'acertos', E.tiros.map(t => t.split('x').length - 1), 'pontos', await p.evaluate(() => Object.values(Natal._estado().pts)));
    await p.context().close();
  }

  /* sala: ana(1,Noel) bia(2,Duendes) caio(3,Noel) duda(4,Duendes) */
  async function sala() {
    const D = 110, url = s.url + '?broker=9131&uid=', nomes = ['ana', 'bia', 'caio', 'duda'], ps = {};
    const abre = async (n, h = '') => { ps[n] = await pagina(url + n + h, n, D, n === 'duda' ? { width: 360, height: 640 } : undefined); await ps[n].fill('#nome', n); return ps[n]; };
    const a = await abre('ana'); await a.click('#criar'); await a.waitForSelector('.cod'); const cod = (await a.textContent('.cod')).trim();
    for (const [i, n] of nomes.slice(1).entries()) { const p = await abre(n, '#' + cod); await p.click('#ir'); await a.waitForFunction(k => Natal._estado().jogadores.length === k, i + 2); }
    await a.click('[data-j=batalha-naval]'); for (const n of nomes) await ps[n].click('#ok'); await a.waitForFunction(() => Natal._estado().prontos.length === 4); await a.click('#vai');
    for (const n of nomes) await ps[n].waitForFunction(() => window.E && E.turno, null, { timeout: 9000 });
    const times = [['ana', 'caio'], ['bia', 'duda']], voto = () => a.waitForFunction(() => E.fase === 'voto' && E.falta > 5000 && !Object.keys(E.votos).length).then(() => a.evaluate(() => E));

    // 1. voto dividido, visto ao vivo pelo colega e pelo rival; a vez está clara
    let E = await voto(); const [x, y] = times[E.vez], [r] = times[1 - E.vez], c1 = livre(E, 9), c2 = livre(E, 20);
    assert.match(await FRASE(ps[x]), /Sua vez/); assert.match(await FRASE(ps[r]), /^Vez d/);
    await tocar(ps[r], c1); await tocar(ps[x], c1);
    for (const n of nomes) await ps[n].waitForFunction(([u, c]) => E.votos[u] === c && Object.keys(E.votos).length === 1, [x, c1], { timeout: 1500 });
    await ps[y].waitForTimeout(700); await ps[y].screenshot({ path: OUT + '/sala-voto.png' }); await ps[r].screenshot({ path: OUT + '/sala-rival.png' });
    await tocar(ps[y], c2); await tocar(ps[y], c1); // muda de ideia
    await a.waitForFunction(t => E.ultimo && E.ultimo.n === t, E.turno, { timeout: 4000 });
    let F = await a.evaluate(() => E); assert.equal(F.ultimo.casa, c1); assert.equal(F.ultimo.alvo, 1 - E.vez);
    await a.waitForFunction(t => E.turno > t, E.turno); F = await a.evaluate(() => E); assert.equal(F.vez, F.ultimo.acertou ? E.vez : 1 - E.vez, 'troca de turno');

    // 2. bia recarrega no meio e volta com o estado e os pontos
    await ps.bia.reload(); await ps.bia.click('#ir'); await ps.bia.waitForFunction(() => window.E, null, { timeout: 9000 }); await ps.bia.waitForTimeout(500);
    assert.deepEqual(await ps.bia.evaluate(() => E.tiros), await a.evaluate(() => E.tiros)); await ps.bia.screenshot({ path: OUT + '/sala-volta.png' });

    // 3. o time dos Duendes inteiro sai: o computador joga por ele; o Noel segue votando
    await ps.bia.close(); await ps.duda.close(); const saiu = Date.now(); await a.waitForFunction(() => E.presentes.length === 2, null, { timeout: 14000 });
    let cpu = false, feito = 0; const votar = async () => { const e = await a.evaluate(() => E); if (e.votos.cpu !== undefined && e.vez === 1) cpu = true; if (e.fase === 'voto' && e.vez === 0 && e.turno !== feito) { feito = e.turno; await tocar(ps.ana, livre(e, 5)); await tocar(ps.caio, livre(e, 5)); } return e.fase === 'fim'; };
    console.log('ausentes notados em', Date.now() - saiu, 'ms; a base ainda marca on:', await a.evaluate(() => Natal._estado().jogadores.filter(j => j.on).length));
    while (!await votar()) await a.waitForTimeout(150);
    assert(cpu, 'computador jogou pelo time vazio');
    await ps.caio.waitForSelector('.rank', { timeout: 12000 }); await ps.caio.screenshot({ path: OUT + '/sala-fim.png' });
    const pts = await a.evaluate(() => Natal._estado().pts), fim = await a.evaluate(() => E), maxEnvios = await a.evaluate(() => H.length);
    const base = u => pts[u] - (fim.bonus[u] || 0); assert.equal(base('ana'), base('caio'), 'pontos do time iguais'); 
    for (const n of ['ana', 'caio']) assert.deepEqual(await ps[n].evaluate(() => E.tiros), fim.tiros);
    console.log('sala OK', JSON.stringify(pts), 'bonus', JSON.stringify(fim.bonus), 'vencedor', fim.vencedor, 'envios do dono', maxEnvios, 'em', D, 's');
  }
  const qual = process.argv[2];
  if (!qual || qual === 'sala') await sala();
  if (!qual || qual === 'treino') await Promise.all([treino({ width: 390, height: 780 }, 'g'), treino({ width: 360, height: 640 }, 'p')]);
  assert.deepEqual(erros, []); console.log('BATALHA NAVAL OK'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
