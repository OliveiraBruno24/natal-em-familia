// Macacos x balões. Treino: node defesa-dos-macacos.test.js treino | Carga: ... carga | Rede: PEER_DIR=... node defesa-dos-macacos.test.js rede (OUT = pasta das fotos)
const { abrir, servir } = require('./ferramentas'), assert = require('assert'), OUT = process.env.OUT || require('os').tmpdir();
const J = "document.querySelector('#palco').partidaMacacos";
const lugar = (p, i) => p.evaluate(`(()=>{const J=${J},r=J.v.c.getBoundingClientRect(),ls=J.LUGARES.map((_,i)=>i).filter(J.lugarLivre),q=J.LUGARES[ls[${i}%ls.length]];return{x:r.left+J.area.x+q.x*J.area.e,y:r.top+J.area.y+q.y*J.area.e}})()`);
// balão mais adiantado ao alcance, já em coordenadas da tela
const mira = p => p.evaluate(`(()=>{const e=document.querySelector('#palco');if(!e)return{fim:1};const J=e.partidaMacacos,t=J.T(),m=J.macacos.get(J.minhaN);if(!m)return{};const r=J.v.c.getBoundingClientRect(),M=J.MACACOS[m.k];
  const o=J.vivos(t).map(b=>({p:J.lugarDo(b,t,b.corr),d:J.andou(b,t)})).filter(o=>Math.hypot(o.p.x-m.x,o.p.y-m.y)<M.alcance-6&&o.p.x>2).sort((a,b)=>b.d-a.d)[0];return{cheio:!!document.querySelector('.dm-esp.cheio'),espera:J.recarregaEm-t,a:o&&{x:r.left+J.area.x+o.p.x*J.area.e,y:r.top+J.area.y+o.p.y*J.area.e}}})()`);
async function jogar(p, ate, errar = .25) { // dedo de gente: erra um pouco e não é instantâneo
  let especiais = 0; while (Date.now() < ate) { const m = await mira(p).catch(() => ({ fim: 1 })); if (m.fim) break; if (m.cheio && m.a) { await p.tap('.dm-esp').catch(() => {}); especiais++ } else if (m.a && m.espera < .05) { const e = Math.random() < errar ? 45 : 9; await p.touchscreen.tap(m.a.x + (Math.random() - .5) * e, m.a.y + (Math.random() - .5) * e) } await p.waitForTimeout(170 + Math.random() * 200) } return especiais;
}
async function treino(k) {
  const { p, erros, fechar } = await abrir('defesa-dos-macacos', { viewport: k % 2 ? { width: 360, height: 640 } : { width: 390, height: 780 } });
  await p.tap(`[data-k="${k}"]`); await p.waitForTimeout(150); const l = await lugar(p, 8 + k); await p.touchscreen.tap(l.x, l.y); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(`${J}.macacos.get(1).k`), k);
  const log = []; const olho = setInterval(async () => { const x = await p.evaluate(`(()=>{const e=document.querySelector('#palco');if(!e)return;const J=e.partidaMacacos;return [J.onda&&J.onda.num+J.onda.tipo[0]+'@'+J.onda.t0.toFixed(0),J.vidas,Math.round(J.pts.get(1)||0),Math.round(J.pts.get(91)||0)]})()`).catch(() => 0); if (x && (!log.length || log[log.length - 1][0] !== x[0])) log.push(x); if (x) log.fim = x }, 1000);
  setTimeout(() => p.screenshot({ path: `${OUT}/treino${k}.png` }).catch(() => {}), 60000 + k * 17000);
  const esp = await jogar(p, Date.now() + 245000); clearInterval(olho); await p.waitForSelector('text=Fim do treino', { timeout: 20000 });
  const pts = await p.evaluate(() => Object.values(Natal._estado().pts)[0]); console.log('macaco', k, 'pontos', pts, 'especiais', esp, JSON.stringify(log), 'fim', JSON.stringify(log.fim)); assert.deepEqual(erros, []); assert(pts > 100 && esp > 0); await fechar();
}
async function rede() {
  const PORTA = 9181, { PeerServer } = require(process.env.PEER_DIR + '/node_modules/peer'); PeerServer({ port: PORTA, host: '127.0.0.1', path: '/' });
  const { chromium } = require('playwright'), s = await servir(), b = await chromium.launch(), erros = [];
  const abre = async (uid, h = '', vp = { width: 390, height: 780 }) => { const c = await b.newContext({ viewport: vp, hasTouch: vp.width < 500, isMobile: vp.width < 500 }); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); const p = await c.newPage(); p.on('pageerror', e => erros.push(uid + ' ' + e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load|ERR_/.test(m.text()) && erros.push(uid + ' ' + m.text())); 
    await p.addInitScript(() => { window.ENVIOS = []; const o = RTCDataChannel.prototype.send; RTCDataChannel.prototype.send = function (d) { ENVIOS.push([performance.now(), d.byteLength || d.size || d.length]); return o.call(this, d) } });
    await p.goto(s.url + '?broker=' + PORTA + '&uid=' + uid + h); return p };
  const nomes = ['ana', 'bia', 'caio', 'duda'], a = await abre('ana'); await a.fill('#nome', 'Ana'); await a.click('#criar'); await a.waitForSelector('.cod'); const cod = (await a.textContent('.cod')).trim(), ps = [a];
  for (const n of nomes.slice(1)) { const p = await abre(n, '#' + cod, n === 'duda' ? { width: 360, height: 640 } : undefined); await p.fill('#nome', n === 'caio' ? 'Caio Henrique' : n); await p.click('#ir'); ps.push(p) }
  await a.waitForFunction(() => Natal._estado().jogadores.length === 4);
  const tv = await abre('tela', '', { width: 1280, height: 720 }); await tv.fill('#cod', cod); await tv.click('#tv'); await a.waitForFunction(() => Natal._estado().temTV);
  await a.click('[data-j=defesa-dos-macacos]'); for (const p of ps) await p.click('#ok'); await a.waitForFunction(() => Natal._estado().prontos.length === 4); await a.click('#vai');
  for (const p of ps) await p.waitForSelector('.dm-escolha:not([hidden])'); await a.waitForTimeout(3800); await tv.screenshot({ path: OUT + '/tv-escolha.png' });
  // dois disputam o mesmo lugar ao mesmo tempo: só um fica
  const ks = [0, 1, 4, 3]; for (const i of [0, 1, 2]) await ps[i].tap(`[data-k="${ks[i]}"]`); await a.waitForTimeout(200); const q = await lugar(ps[1], 11); await Promise.all([ps[1].touchscreen.tap(q.x, q.y), ps[2].touchscreen.tap(q.x, q.y)]); const qa = await lugar(a, 9); await a.touchscreen.tap(qa.x, qa.y); await a.waitForTimeout(900);
  assert.equal(await a.evaluate(`${J}.macacos.size`), 2, 'lugar disputado'); 
  for (const p of [ps[1], ps[2]]) if (await p.evaluate(`${J}.posicionando`)) { const l = await lugar(p, 14); await p.touchscreen.tap(l.x, l.y) }
  await a.waitForTimeout(800); const mapa = p => p.evaluate(`JSON.stringify([...${J}.macacos.values()].map(m=>[m.n,m.k,m.l]).sort())`); assert.equal(await mapa(a), await mapa(tv)); assert.equal(await a.evaluate(`${J}.macacos.size`), 3);
  // ninguém toca: os balões passam e a árvore perde vidas em todas as telas; Duda ainda não escolheu
  await a.waitForFunction(`${J}.vidas < 20`, null, { timeout: 60000 }); await a.waitForTimeout(900); const vidas = await Promise.all([...ps, tv].map(p => p.evaluate(`${J}.vidas`))); console.log('ninguém tocou, vidas', vidas); assert(Math.max(...vidas) < 20 && Math.max(...vidas) - Math.min(...vidas) <= 1);
  const comparar = async () => { // mesma hora de parede (relógio do mesmo computador), posição de cada balão
    const f = await Promise.all([...ps, tv].map(p => p.evaluate(`new Promise(r=>{const J=${J};setTimeout(()=>{const t=J.T(),o={};for(const b of J.vivos(t)){const q=J.lugarDo(b,t,b.corr);o[b.id]=[q.x,q.y,b.vida]}r({o,t})},${Date.now() + 700}-Date.now())})`)));
    let pior = 0, soma = 0, n = 0, falta = 0; for (const x of f.slice(1)) for (const id in f[0].o) { if (!x.o[id]) { falta++; continue } const d = Math.hypot(x.o[id][0] - f[0].o[id][0], x.o[id][1] - f[0].o[id][1]); pior = Math.max(pior, d); soma += d; n++ } return { baloes: Object.keys(f[0].o).length, media: +(soma / n).toFixed(2), pior: +pior.toFixed(2), falta, relogio: f.map(x => +(x.t - f[0].t).toFixed(3)) } };
  await a.waitForFunction(`${J}.vivos(${J}.T()).length>2`, null, { timeout: 30000 }); console.log('posição, sem ataques (unidades; mapa=300):', JSON.stringify(await comparar()));
  // Duda chega depois, no meio da onda
  await ps[3].tap('[data-k="3"]'); await ps[3].waitForTimeout(200); const ld = await lugar(ps[3], 12); await ps[3].touchscreen.tap(ld.x, ld.y);
  // dois acertam o mesmo balão no mesmo instante: conta uma vez só
  await a.waitForTimeout(700); const dobro = await a.evaluate(`(()=>{const J=${J},t=J.T(),b=J.vivos(t).find(b=>b.tipo!=='peru'),p=J.lugarDo(b,t),antes=[1,2,3].map(n=>J.pts.get(n)||0).reduce((x,y)=>x+y),v=b.vida;J.macacos.get(1).x=p.x;J.macacos.get(1).y=p.y;for(let i=0;i<4;i++)J.julgar(1,[0,0,p.x,p.y,[b.id,b.id]]);const l=J.LUGARES[J.macacos.get(1).l];J.macacos.get(1).x=l.x;J.macacos.get(1).y=l.y;return[v,b.vida,([1,2,3].map(n=>J.pts.get(n)||0).reduce((x,y)=>x+y)-antes)/6]})()`); console.log('vida, depois, camadas pagas', dobro); assert.equal(dobro[1], 0); assert.equal(dobro[2], dobro[0]);
  const ate = Date.now() + 60000, marca = await Promise.all([...ps, tv].map(p => p.evaluate(() => ENVIOS.length && performance.now()))); const jogando = ps.map(p => jogar(p, ate)); await a.waitForTimeout(22000);
  for (let i = 0; i < 4; i++) { console.log('posição, com ataques:', JSON.stringify(await comparar())); await a.waitForTimeout(2500) }
  await tv.screenshot({ path: OUT + '/tv-jogo.png' }); await ps[3].screenshot({ path: OUT + '/duda.png' }); await a.screenshot({ path: OUT + '/ana.png' });
  // Bia cai: dorme na tela dos outros; volta com o mesmo macaco e pontos
  await ps[1].goto('about:blank'); await a.waitForFunction(`${J}.gente.get(2).on===false`, null, { timeout: 40000 }).catch(() => console.log('AVISO: queda não percebida em 40 s')); await a.waitForTimeout(600); await tv.screenshot({ path: OUT + '/tv-dorme.png' });
  await Promise.all(jogando); const antes = await a.evaluate(`[${J}.macacos.get(2).k,${J}.macacos.get(2).l,Math.round(${J}.pts.get(2))]`); await ps[1].goto(s.url + '?broker=' + PORTA + '&uid=bia#' + cod); await ps[1].fill('#nome', 'bia'); await ps[1].click('#ir'); await ps[1].waitForFunction(`document.querySelector('#palco')&&${J}.macacos.get(2)`); await ps[1].waitForTimeout(1500);
  const volta = await ps[1].evaluate(`[${J}.macacos.get(2).k,${J}.macacos.get(2).l,Math.round(${J}.pts.get(2)),document.querySelector('.dm-escolha').hidden,Natal._estado().pts.bia]`); console.log('voltou', antes, volta); assert.deepEqual(volta.slice(0, 2), antes.slice(0, 2)); assert(volta[2] >= antes[2] && volta[3]);
  const taxa = await Promise.all(ps.slice(2).map(p => p.evaluate(() => { let pior = 0; for (const [t] of ENVIOS) pior = Math.max(pior, ENVIOS.filter(x => x[0] >= t && x[0] < t + 1000).length); return pior }))); console.log('convidados: máximo de envios em 1 s', taxa); console.log('dono: envios/s por conexão, pior segundo', await a.evaluate(() => { let p = 0; for (const [t] of ENVIOS.slice(-4000)) p = Math.max(p, ENVIOS.filter(x => x[0] >= t && x[0] < t + 1000).length); return p / 4 }));
  await Promise.all(ps.map(p => jogar(p, Date.now() + 200000))); await ps[3].waitForSelector('text=venceu', { timeout: 30000 }).catch(() => {}); const pts = await Promise.all([...ps, tv].map(p => p.evaluate(() => JSON.stringify([Natal._estado().fase, Natal._estado().pts])))); console.log(pts[0]); assert.equal(new Set(pts).size, 1); assert.match(pts[0], /fim/); await tv.screenshot({ path: OUT + '/tv-fim.png' }); assert.deepEqual(erros, []); console.log('REDE OK');
}
// 20 macacos e 60 balões: tempo de desenho; depois a árvore fica sem vidas e a onda recua
async function carga() {
  const { p, erros, fechar } = await abrir('defesa-dos-macacos'); await p.tap('[data-k="1"]'); const l = await lugar(p, 9); await p.touchscreen.tap(l.x, l.y); await p.waitForTimeout(3500);
  console.log(await p.evaluate(`(()=>{const J=${J};for(let n=2;n<=20;n++){let i=n;while(!J.lugarLivre(i))i++;J.porMacaco(n,n%8,i);J.gente.set(n,{n,nome:'Pessoa '+n,time:n%2,on:true})}J.porOnda({num:5,tipo:'normal',gente:20,t0:J.T()-20});return 'balões à vista: '+J.vivos(J.T()).length})()`)); await p.screenshot({ path: OUT + '/carga.png' });
  console.log(await p.evaluate(`(()=>{const J=${J},ms=[],so=[];for(let i=0;i<300;i++){if(i%20===0){const b=J.vivos(J.T())[0];if(b)J.julgar(1,[0,0,...(q=>[q.x,q.y])(J.lugarDo(b,J.T())),[b.id]])}const a=performance.now();J.quadro(.016);so.push(performance.now()-a);J.v.g.getImageData(0,0,1,1);ms.push(performance.now()-a)}ms.sort((a,b)=>a-b);so.sort((a,b)=>a-b);return 'quadro com 20 macacos: mediana '+ms[150].toFixed(1)+' ms, p95 '+ms[285].toFixed(1)+' ms (por software); só o código: '+so[150].toFixed(1)+' ms'})()`));
  const antes = await p.evaluate(`(()=>{const J=${J};J.pts.set(1,300);J.vidas=1;return J.vivos(J.T()).map(b=>[b.id,J.andou(b,J.T())])})()`); await p.waitForFunction(`${J}.vidas>1`, null, { timeout: 30000 }); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/recuo.png' });
  const r = await p.evaluate(`(()=>{const J=${J};return{vidas:J.vidas,pts:Math.round(J.pts.get(1)),longe:Math.max(...J.vivos(J.T()).map(b=>J.andou(b,J.T())))/J.FIM}})()`); console.log('recuo', antes.length, r); assert(r.vidas <= 10 && r.vidas > 0 && r.longe < .7); assert.deepEqual(erros, []); await fechar();
}
(async () => { const m = process.argv[2] || 'treino'; if (m === 'rede') await rede(); else if (m === 'carga') await carga(); else await Promise.all((process.argv[3] || '0,1,2,3,4,5,6,7').split(',').map(k => treino(+k))); process.exit(0) })().catch(e => { console.error(e); process.exit(1) });
