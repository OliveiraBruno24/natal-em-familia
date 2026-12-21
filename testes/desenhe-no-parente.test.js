// Desenhe no parente. Uso: OUT=pasta PEER_DIR=pasta-com-node_modules/peer node testes/desenhe-no-parente.test.js
// Câmera falsa com um rosto sintético (nenhuma foto de pessoa) e a folha 2 no peito, em movimento.
const { servir } = require('./ferramentas'), { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), { execFileSync } = require('child_process');
const OUT = process.env.OUT || require('os').tmpdir(), DUR = +process.env.DUR || 240, VIDEO = OUT + '/cena.mjpeg', raiz = __dirname + '/..';
const espera = ms => new Promise(r => setTimeout(r, ms));
function instalarRosto() {
// Desenha um rosto sintético sombreado. u = distância entre cantos externos dos olhos
window.rosto=(g,x,y,u,r,yaw,op={})=>{const pele=op.pele||['#e9b896','#c98d68','#8f5a3e'];g.save();g.translate(x,y);g.rotate(r);g.scale(u,u);
 const s=Math.sin(yaw),c=Math.cos(yaw),X=(v,d=0)=>v*c+d*s;
 // tronco e pescoço
 g.fillStyle=op.roupa||'#3d5a80';g.beginPath();g.moveTo(-2,6.5);g.quadraticCurveTo(-2.1,2.4,-.5,2.05);g.lineTo(.5,2.05);g.quadraticCurveTo(2.1,2.4,2,6.5);g.fill();
 g.fillStyle=pele[2];g.fillRect(-.45,1,.9,1.2);
 // cabelo
 g.fillStyle='#2b1a12';g.beginPath();g.ellipse(X(0,-.2),-.15,.98,1.12,0,0,7);g.fill();
 // face
 const f=g.createRadialGradient(X(-.15,.4),.0,.1,X(0,.1),.2,1.25);f.addColorStop(0,pele[0]);f.addColorStop(.6,pele[1]);f.addColorStop(1,pele[2]);
 g.fillStyle=f;g.beginPath();g.moveTo(X(-.8,-.3),-.2);g.bezierCurveTo(X(-.8,-.1),-1.05,X(.8,-.1),-1.05,X(.8,-.3),-.2);g.bezierCurveTo(X(.8,-.3),.75,X(.45,.1),1.3,X(0,.25),1.32);g.bezierCurveTo(X(-.45,.1),1.3,X(-.8,-.3),.75,X(-.8,-.3),-.2);g.fill();
 for(const l of[-1,1]){ const ex=X(l*.34,.05);
  let q=g.createRadialGradient(ex,-.02,.05,ex,-.02,.34);q.addColorStop(0,'#5a301ccc');q.addColorStop(1,'#5a301c00');g.fillStyle=q;g.beginPath();g.arc(ex,-.02,.34,0,7);g.fill();
  g.fillStyle='#f6f1ec';g.beginPath();g.ellipse(ex,0,.165*c,.075,0,0,7);g.fill();g.fillStyle='#3a2415';g.beginPath();g.arc(ex+.02*s,0,.074,0,7);g.fill();g.fillStyle='#000';g.beginPath();g.arc(ex+.02*s,0,.035,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(ex+.02,-.025,.014,0,7);g.fill();
  g.strokeStyle='#2a140c';g.lineWidth=.035;g.beginPath();g.ellipse(ex,.01,.17*c,.09,0,Math.PI,2*Math.PI);g.stroke();
  g.lineWidth=.075;g.strokeStyle='#2b1a12';g.beginPath();g.moveTo(X(l*.14,.12),-.22);g.quadraticCurveTo(X(l*.36,.1),-.33,X(l*.55,-.02),-.2);g.stroke()}
 // nariz
 let q=g.createLinearGradient(X(-.15,.2),0,X(.15,.2),0);q.addColorStop(0,'#8a553a00');q.addColorStop(.3,'#8a553a55');q.addColorStop(.5,'#ffe0c888');q.addColorStop(.75,'#8a553a66');q.addColorStop(1,'#8a553a00');g.fillStyle=q;g.beginPath();g.moveTo(X(-.07,.15),-.05);g.lineTo(X(.07,.15),-.05);g.lineTo(X(.17,.3),.42);g.lineTo(X(-.17,.3),.42);g.fill();
 g.fillStyle='#5e2f1d';for(const l of[-1,1]){g.beginPath();g.ellipse(X(l*.075,.32),.45,.04,.022,0,0,7);g.fill()} g.strokeStyle='#8a553a';g.lineWidth=.03;g.beginPath();g.arc(X(0,.36),.4,.12,.3,2.84);g.stroke();
 // boca
 g.fillStyle='#a8483f';g.beginPath();g.moveTo(X(-.27,.1),.76);g.quadraticCurveTo(X(-.08,.2),.67,X(0,.22),.7);g.quadraticCurveTo(X(.08,.2),.67,X(.27,.1),.76);g.quadraticCurveTo(X(0,.22),.92,X(-.27,.1),.76);g.fill();g.strokeStyle='#5c1f1c';g.lineWidth=.022;g.beginPath();g.moveTo(X(-.27,.1),.76);g.quadraticCurveTo(X(0,.22),.8,X(.27,.1),.76);g.stroke();
 if(op.folha){g.fillStyle='#fff';g.fillRect(-1.1,2.7,2.2,2.6);g.drawImage(op.folha,-.85,2.85,1.7,1.7)}
 g.restore()};
}
async function gerarVideo(s) { // 10 s a 15 qps, em pé, como um celular
  const b = await chromium.launch(), p = await b.newPage(); await p.route(/fonts\./, r => r.abort()); await p.goto(s.url); await p.evaluate(instalarRosto);
  await p.evaluate(async () => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(Marcadores.svg(2)); await i.decode(); window.F = document.createElement('canvas'); F.width = F.height = 340; const f = F.getContext('2d'); f.fillStyle = '#fff'; f.fillRect(0, 0, 340, 340); f.drawImage(i, 0, 0, 340, 340); window.K = document.createElement('canvas'); K.width = 720; K.height = 1280 });
  fs.mkdirSync(OUT + '/q', { recursive: true });
  for (let i = 0; i < 150; i++) {
    const d = await p.evaluate(i => { const g = K.getContext('2d'), a = i / 150 * 2 * Math.PI; g.fillStyle = '#b9c4c9'; g.fillRect(0, 0, 720, 1280); g.fillStyle = '#8d9aa0'; g.fillRect(0, 1000, 720, 280);
      rosto(g, 360 + 130 * Math.sin(a), 430 + 40 * Math.sin(2 * a), 125 + 25 * Math.cos(a), .2 * Math.sin(a + 1), .35 * Math.sin(2 * a), { folha: i > 100 && i < 125 ? null : F }); return K.toDataURL('image/jpeg', .92) }, i);
    fs.writeFileSync(`${OUT}/q/${String(i).padStart(3, '0')}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close(); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '15', '-i', OUT + '/q/%03d.jpg', '-c:v', 'mjpeg', '-q:v', '3', VIDEO]); fs.rmSync(OUT + '/q', { recursive: true });
}
const erros = [];
async function celular(b, s, quem, consulta, op = {}) {
  const c = await b.newContext({ viewport: op.viewport || { width: 390, height: 780 }, hasTouch: true, isMobile: true, permissions: op.semCamera ? [] : ['camera'] });
  await c.route(/fonts\./, r => r.abort()); await c.route(/\.mjs$/, r => r.fulfill({ contentType: 'text/javascript', path: raiz + '/lib/rosto/vision_bundle.mjs' }));
  await c.route(/desenhe-no-parente\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(raiz + '/jogos/desenhe-no-parente.js', 'utf8').replace('duracao: 240', 'duracao: ' + (op.dur || DUR)) }));
  if (op.semCamera) await c.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('negada', 'NotAllowedError')) });
  const p = await c.newPage(); p.quem = quem; p.on('pageerror', e => erros.push(quem + ' ' + e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load|INFO:|^[IW]\d{4}|GL Driver/.test(m.text()) && erros.push(quem + ' ' + m.text()));
  await p.goto(s.url + consulta); return p;
}
const dp = p => p.evaluate(() => { const d = document.querySelector('#palco')._dp, t = performance.now(); return { r: d.rastros().map(s => ({ n: s.n, x: s.p.x, y: s.p.y, u: s.p.u, idade: t - s.t })), itens: [...d.itens].map(([n, m]) => [n, [...m.values()].map(i => i.t === 'r' ? 'traco' + i.p.length : i.k)]), votos: [...d.votos] } });
async function riscar(p, pts) { const t = await p.context().newCDPSession(p), q = ([x, y]) => [{ x, y }]; await t.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: q(pts[0]) }); for (const a of pts.slice(1)) await t.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: q(a) }); await t.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) }
const foto = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
const curva = (cx, cy, l, h) => Array.from({ length: 21 }, (_, i) => [cx + l * (i / 10 - 1), cy - h * Math.sin(i / 20 * Math.PI)]);
const alvosPequenos = p => p.evaluate(() => [...document.querySelectorAll('#palco button')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return [b.textContent.trim() || b.ariaLabel, r.width, r.height, r.left, r.right] }).filter(([, l, a, e, d]) => l < 43.5 || a < 43.5 || e < 0 || d > innerWidth));

async function treinoSemCamera(b, s) {
  for (const [w, h] of [[390, 780], [360, 640]]) {
    const p = await celular(b, s, 'boneco', '?treino=desenhe-no-parente', { semCamera: true, dur: 52, viewport: { width: w, height: h } }); await p.click('#ok'); await espera(4200); await foto(p, `boneco-${w}`);
    await p.click('#dp-congela'); await foto(p, `boneco-ed-${w}`); assert.deepEqual(await alvosPequenos(p), []);
    await riscar(p, curva(w / 2, 250, 60, 30)); await p.click('[data-car=rena]'); await foto(p, `boneco-ajuste-${w}`); assert.deepEqual(await alvosPequenos(p), []);
    await p.click('#dp-maior'); await p.click('#dp-fixa'); await p.click('[data-car=oculos]'); await p.click('#dp-apaga'); await p.click('[data-car=bigode]'); await p.click('#dp-fixa');
    assert.deepEqual((await dp(p)).itens.map(i => i[1].length), [3]); await p.click('#dp-desfaz'); assert.equal((await dp(p)).itens[0][1].length, 2); await p.click('[data-car=barba]'); await p.click('#dp-fixa'); await p.click('#dp-pronto');
    await espera(300); await foto(p, `boneco-vivo-${w}`); await p.click('#dp-tirar'); await espera(200); await foto(p, `boneco-foto-${w}`); await p.click('.dp-foto button');
    await p.waitForSelector('.dp-desfile:not([hidden])', { timeout: 20000 }); await foto(p, `boneco-desfile-${w}`); await p.waitForSelector('text=Fim do treino', { timeout: 50000 }); await foto(p, `boneco-fim-${w}`); await p.context().close();
  }
  console.log('sem câmera OK');
}
async function sala(b, s) {
  const entra = async (uid, h = '', op) => { const p = await celular(b, s, uid, '?broker=9151&uid=' + uid + h, op); await p.fill('#nome', uid); return p };
  const ana = await entra('Ana'); await ana.click('#criar'); await ana.waitForSelector('.cod'); const cod = '#' + (await ana.textContent('.cod')).trim();
  const bia = await entra('Bia', cod, { semCamera: true, viewport: { width: 360, height: 640 } }); await bia.click('#ir'); await ana.waitForFunction(() => Natal._estado().jogadores.length === 2);
  const caio = await entra('Caio', cod); await caio.click('#ir'); await ana.waitForFunction(() => Natal._estado().jogadores.length === 3);
  await ana.click('[data-j=desenhe-no-parente]'); for (const p of [ana, bia, caio]) await p.click('#ok'); await ana.waitForFunction(() => Natal._estado().prontos.length === 3); await ana.click('#vai'); await espera(1500); await foto(ana, 'carregando');
  // a folha 2 no peito liga o rosto à Bia, sem ninguém escolher
  for (const p of [ana, caio]) await p.waitForFunction(() => document.querySelector('#palco')._dp.rastros().some(s => s.n === 2), null, { timeout: 120000 }).catch(async e => { await foto(p, 'erro'); console.log(p.quem, await dp(p), await p.evaluate(() => { const { det, erro, baixado } = document.querySelector('#palco')._dp.Rosto, v = document.querySelector('.dp-video'); return [!!det, erro, baixado, v.readyState, v.videoWidth, Marcadores.ler(v).map(m => m.n)] })); throw e }); await espera(500); await foto(ana, 'viva');
  const caixa = await ana.locator('#palco').boundingBox();
  await ana.click('#dp-congela'); await ana.waitForSelector('.dp-ed:not([hidden])'); assert.match(await ana.textContent('#dp-nome'), /Bia/); await foto(ana, 'congelada'); assert.deepEqual(await alvosPequenos(ana), []);
  await riscar(ana, curva(195, caixa.y + 170, 80, 70)); await riscar(ana, curva(195, caixa.y + 165, 110, 5)); await ana.click('[data-car=barba]'); await foto(ana, 'ajuste'); await ana.click('#dp-fixa'); await ana.click('[data-car=oculos]'); await ana.click('#dp-fixa'); await riscar(ana, [[195, caixa.y + 300], [215, caixa.y + 297], [198, caixa.y + 297]]); await foto(ana, 'desenhada'); await ana.click('#dp-pronto');
  await caio.waitForFunction(() => { const m = document.querySelector('#palco')._dp.itens.get(2); return m && m.size === 5 }, null, { timeout: 8000 });
  // o item acompanha: no mesmo quadro, a folha (lida à parte) tem de estar onde a pose do rosto prevê; e o desenho tem de alcançar o rosto lido
  const medir = caio.evaluate(() => new Promise(fim => { const d = document.querySelector('#palco')._dp, ler = d.Rosto.ler, erros = [], xs = [], atraso = [], ate = performance.now() + 11000; let quadros = 0;
    d.Rosto.ler = function (c) { const r = ler.call(this, c), p = r[0], m = Marcadores.ler(c).find(m => m.n === 2); if (p) xs.push(p.x / c.width); if (p && m) erros.push(Math.hypot(p.x - Math.sin(p.r) * 3.7 * p.u - m.x, p.y + Math.cos(p.r) * 3.7 * p.u - m.y) / p.u); return r };
    const passo = () => { quadros++; const s = d.rastros().find(s => s.n === 2); if (s) atraso.push(Math.hypot(s.p.x - s.alvo.x, s.p.y - s.alvo.y) / s.alvo.u); if (performance.now() < ate) return requestAnimationFrame(passo); d.Rosto.ler = ler; const meio = l => l.sort((a, b) => a - b)[l.length >> 1]; fim({ leiturasPorSeg: xs.length / 11, quadrosPorSeg: quadros / 11, andou: Math.max(...xs) - Math.min(...xs), erroFolha: meio(erros), piorFolha: erros.at(-1), amostras: erros.length, atraso: meio(atraso), cpu: d.Rosto.naCPU }) }; passo() }));
  for (let i = 0; i < 4; i++) { await espera(1500); await foto(caio, 'segue' + i) } const medida = await medir; console.log(medida); assert(medida.andou > .2 && medida.erroFolha < .45 && medida.amostras >= 3 && medida.atraso < .4);
  // a folha some por ~1,6 s a cada volta e a ligação continua
  let semNome = 0, vistos = 0; for (let i = 0; i < 40; i++) { const r = (await dp(caio)).r.filter(r => r.idade < 300); if (r.length) { vistos++; if (!r.some(x => x.n === 2)) semNome++ } await espera(250) } console.log('vistos', vistos, 'sem nome', semNome); assert(vistos > 20 && semNome === 0);
  // Bia está sem câmera: enfeita o Caio no boneco
  await bia.click('#dp-congela').catch(() => {}); if (await bia.locator('.dp-ed').isHidden()) await foto(bia, 'bia-erro'); await bia.click('#dp-nome'); await foto(bia, 'lista'); await bia.click('.dp-nomes button:has-text("Caio")'); await bia.click('[data-car=gorro]'); await bia.click('#dp-fixa'); await foto(bia, 'boneco-sala'); await bia.click('#dp-pronto');
  await ana.waitForFunction(() => document.querySelector('#palco')._dp.itens.has(3), null, { timeout: 5000 });
  // Caio cai e volta: recebe tudo do dono
  await caio.reload(); await caio.click('#ir'); await caio.waitForFunction(() => { const d = document.querySelector('#palco') && document.querySelector('#palco')._dp; return d && d.itens.size === 2 && d.itens.get(2).size === 5 }, null, { timeout: 15000 }); console.log('reconexão OK');
  // foto
  await ana.click('#dp-tirar'); await ana.waitForSelector('.dp-foto img'); await espera(300); await foto(ana, 'foto');
  assert.deepEqual(await ana.evaluate(() => { const t = e => { const v = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); e.dispatchEvent(v); return v.defaultPrevented }; const i = document.querySelector('.dp-foto img'); return [t(i), t(document.querySelector('.dp-foto p')), i.naturalWidth > 500] }), [false, true, true]); await ana.click('.dp-foto button');
  // desfile
  for (const p of [ana, bia, caio]) await p.waitForSelector('.dp-desfile:not([hidden])', { timeout: DUR * 1000 }); await espera(800); await foto(ana, 'desfile'); await foto(bia, 'desfile-360'); assert.deepEqual(await alvosPequenos(ana), []);
  assert.equal(await ana.locator('[data-voto="1"]').count(), 0); await ana.click('[data-voto="3"]'); await ana.click('[data-voto="2"]'); await espera(500); await caio.click('[data-voto="2"]'); await bia.click('[data-voto="3"]'); await foto(ana, 'votou');
  await ana.waitForSelector('text=O mais produzido', { timeout: 14000 }).catch(async e => { console.log(await Promise.all([ana, bia, caio].map(dp)).then(l => l.map(d => d.votos)), await ana.evaluate(() => Natal._estado().jogadores)); throw e }); await espera(700); await foto(ana, 'resultado'); await foto(bia, 'resultado-360');
  await ana.waitForSelector('text=venceu', { timeout: 20000 }); await foto(ana, 'fim'); const pts = await ana.evaluate(() => Natal._estado().pts); console.log(pts); assert.deepEqual(pts, { Ana: 250, Bia: 210, Caio: 100 });
  console.log('sala OK');
}
async function duasPessoas(b, s) { // rostos e folhas simulados: cruzar, folha sumir, folha trocar, ninguém com folha
  const entra = async (uid, h, op) => { const p = await celular(b, s, uid, '?broker=9151&uid=' + uid + h, op); await p.fill('#nome', uid); return p };
  const ana = await entra('Ana', ''); await ana.click('#criar'); await ana.waitForSelector('.cod'); const cod = '#' + (await ana.textContent('.cod')).trim(), bia = await entra('Bia', cod, { semCamera: true }), caio = await entra('Caio', cod, { semCamera: true });
  await bia.click('#ir'); await ana.waitForFunction(() => Natal._estado().jogadores.length === 2); await caio.click('#ir'); await ana.waitForFunction(() => Natal._estado().jogadores.length === 3);
  await ana.click('[data-j=desenhe-no-parente]'); for (const p of [ana, bia, caio]) await p.click('#ok'); await ana.waitForFunction(() => Natal._estado().prontos.length === 3); await ana.click('#vai'); await ana.waitForSelector('.conta', { state: 'detached' });
  await ana.evaluate(() => { const d = document.querySelector('#palco')._dp; window.CENA = []; d.Rosto.ler = c => CENA.map(f => ({ x: f.x * c.width, y: .3 * c.height, u: .12 * c.width, r: 0, yaw: 0 })); d.Rosto.det = d.Rosto.det || {};
    Marcadores.ler = () => { const v = d.encaixe().vis; return CENA.filter(f => f.folha).map(f => ({ n: f.folha, x: v.x + f.x * v.l, y: v.y + .3 * v.a + 3.6 * .12 * v.l, t: 40 })) } });
  const cena = async (c, ms = 1500) => { await ana.evaluate(c => { CENA = c }, c); await espera(ms) }, nomes = () => ana.evaluate(() => { const d = document.querySelector('#palco')._dp, v = d.encaixe().vis; return d.rastros().filter(s => performance.now() - s.t < 600).sort((a, b) => a.alvo.x - b.alvo.x).map(s => s.n) });
  await cena([], 200); await ana.evaluate(() => { document.querySelector('#palco')._dp.rastros().length = 0 }); await cena([{ x: .25 }, { x: .75 }]); assert.deepEqual(await nomes(), [0, 0]); await foto(ana, 'sem-folha');
  const cx = await ana.locator('#palco').boundingBox(); await ana.touchscreen.tap(cx.width * .75, cx.y + cx.height * .3); await ana.click('.dp-nomes button:has-text("Caio")'); assert.match(await ana.textContent('#dp-nome'), /Caio/); await ana.click('[data-car=bigode]'); await ana.click('#dp-fixa'); await ana.click('#dp-pronto'); await espera(1200); assert.deepEqual(await nomes(), [0, 3]); // escolhido na lista
  await cena([{ x: .25, folha: 2 }, { x: .75 }]); assert.deepEqual(await nomes(), [2, 3]);
  await cena([{ x: .25 }, { x: .75 }], 2500); assert.deepEqual(await nomes(), [2, 3]); // folha some e o nome fica
  await cena([{ x: .25, folha: 3 }, { x: .75, folha: 2 }], 3500); assert.deepEqual(await nomes(), [3, 2]); await foto(ana, 'duas'); // a folha corrige
  for (const p of [ana, bia, caio]) await p.context().close(); console.log('duas pessoas OK');
}
(async () => {
  if (process.env.SO !== 'boneco') { const { PeerServer } = require(process.env.PEER_DIR + '/node_modules/peer'); PeerServer({ port: 9151, host: '127.0.0.1', path: '/' }) }
  const s = await servir(); if (!fs.existsSync(VIDEO)) await gerarVideo(s);
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + VIDEO] });
  if (!process.env.SO || process.env.SO === 'boneco') await treinoSemCamera(b, s); if (!process.env.SO || process.env.SO === 'duas') await duasPessoas(b, s); if (!process.env.SO || process.env.SO === 'sala') await sala(b, s);
  assert.deepEqual(erros, []); console.log('DESENHE OK'); process.exit(0);
})().catch(e => { console.error(e, erros); process.exit(1) });
