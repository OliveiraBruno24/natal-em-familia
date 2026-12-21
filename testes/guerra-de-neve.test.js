// Guerra de neve: treino sem câmera, folhas de montinho e duelo real entre três navegadores com câmera falsa.
// PEER_DIR = pasta com node_modules/peer; OUT = pasta temporária para vídeos e telas
// Uso: node guerra-de-neve.test.js [treino390|treino360|ataque|folhas|duelo] (sem parte: todas em paralelo)
const { servir, abrir } = require('./ferramentas'), assert = require('assert');
const { execFileSync, spawn } = require('child_process'), { chromium } = require('playwright');
const OUT = process.env.OUT, ID = 'guerra-de-neve', PORTA = 9141, PARTE = process.argv[2];
const argsCamera = n => ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${OUT}/${PARTE}-${n}.mjpeg`];
const dado = (p, k) => p.evaluate(k => document.querySelector('.gn-raiz').dataset[k], k);
const espera = (p, k, v, timeout = 12000) => p.waitForFunction(([k, v]) => document.querySelector('.gn-raiz').dataset[k] === v, [k, v], { timeout });
const pontos = async p => +await p.textContent('#pts');
const jogar = p => p.dispatchEvent('.gn-jogar', 'pointerdown', { pointerId: 1 });
const soltar = p => p.dispatchEvent('.gn-jogar', 'pointerup', { pointerId: 1 });
const foto = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
const chacoalhar = (p, vezes) => p.evaluate(async v => { for (let i = 0; i < v; i++) for (const x of [16, 1, 17, 1]) { dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x, y: 0, z: 0 } })); await new Promise(r => setTimeout(r, 85)) } }, vezes);
// alpha gira para a esquerda; beta 90 = em pé, 0 = câmera para o chão
const virar = async (p, alpha, beta) => { await p.evaluate(([alpha, beta]) => { for (let i = 0; i < 14; i++) dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha, beta, gamma: 0 })) }, [alpha, beta]); await p.waitForTimeout(150) };

/* pessoa: número da folha no peito; chao: lado do montinho em px (0 = sem), deitado em perspectiva */
async function gerarVideo(url, nome, pessoa, chao) {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1360, height: 800 } }); await p.goto(url);
  await p.evaluate(([n, chao]) => {
    const corpo = n ? `<div style="position:absolute;left:600px;top:130px;width:160px;height:190px;border-radius:50%;background:#c98d66"></div><div style="position:absolute;left:500px;top:310px;width:360px;height:600px;border-radius:90px 90px 0 0;background:#3c4d74"></div><div style="position:absolute;left:600px;top:345px;width:160px;height:160px;padding:8px;background:#fff">${Marcadores.svg(n)}</div>` : '';
    const folha = chao ? `<div style="position:absolute;left:${680 - chao / 2}px;top:${n ? 560 : 330}px;width:${chao}px;padding:${chao * .06}px;background:#fff;transform:perspective(900px) rotateX(42deg)">${Marcadores.svg(21)}</div>` : '';
    document.body.innerHTML = `<div style="position:fixed;inset:0;background:linear-gradient(#b98f6a,#8a6547 ${n ? 65 : 5}%,#6b4a37 ${n ? 65 : 5}%)">${corpo}${folha}</div>`;
  }, [pessoa, chao]);
  const png = `${OUT}/${PARTE}-${nome}.png`; await p.screenshot({ path: png }); await b.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', png, '-vf', "crop=1280:720:40+12*sin(t*2):40+8*cos(t*2),format=yuvj420p", '-t', '6.28', '-r', '15', '-q:v', '4', `${OUT}/${PARTE}-${nome}.mjpeg`]);
}
const semAtaque = p => p.evaluate(() => { Math.random = () => .1 }); // as bolas dos bonecos passam longe

async function treino(l, a) { // câmera negada: cenário, bonecos e montinhos virtuais
  const { p, erros, fechar } = await abrir(ID, { viewport: { width: l, height: a } }); await semAtaque(p);
  assert.equal(await dado(p, 'camera'), '0'); assert.equal(await dado(p, 'montes'), 'virtuais'); assert.equal(await dado(p, 'bolas'), '5');
  await jogar(p); await p.waitForTimeout(450); assert.equal(await dado(p, 'bolas'), '4'); assert.ok(await pontos(p) > 0, 'boneco da frente foi acertado');
  await chacoalhar(p, 2); assert.equal(await dado(p, 'bolas'), '4', 'longe do montinho não recarrega');
  while (+await dado(p, 'bolas')) { if (await dado(p, 'gelado') === '1') await espera(p, 'gelado', '0'); await jogar(p); await p.waitForTimeout(430) }
  await p.waitForSelector('text=Sem neve! Procure um montinho'); await foto(p, `vazio-${l}`);
  await jogar(p); await p.waitForTimeout(700); await soltar(p); assert.equal(await dado(p, 'bolas'), '0', 'segurar longe não recarrega');
  if (l === 390) { // giroscópio: vira para o montinho e aponta para baixo
    await virar(p, 0, 88); await virar(p, 31, 88); await p.waitForSelector('text=Aponte para baixo'); await foto(p, 'baixar-390');
    await virar(p, 31, 47); await espera(p, 'perto', '1'); await foto(p, 'monte-390');
    await espera(p, 'gelado', '0'); await chacoalhar(p, 1); await p.waitForTimeout(50); const um = +await dado(p, 'bolas'); assert.ok(um >= 1 && um <= 2, 'uma por vez');
    await virar(p, 31, 88); await chacoalhar(p, 5); assert.ok(+await dado(p, 'bolas') >= 3, 'vale mais um pouco fora da imagem'); await p.waitForTimeout(2600); assert.equal(await dado(p, 'perto'), '0');
  } else { // só com o dedo
    const cx = l / 2; for (let i = 0; i < 3 && await dado(p, 'perto') !== '1'; i++) {
      await p.mouse.move(cx - 60, 400); await p.mouse.down(); await p.mouse.move(cx + (i ? -60 : 150), 200, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(120) }
    await espera(p, 'perto', '1', 3000); await foto(p, 'monte-360'); await espera(p, 'gelado', '0');
    await jogar(p); await espera(p, 'bolas', '5', 9000); await soltar(p); await foto(p, 'cheio-360');
  }
  assert.deepEqual(erros, []); await fechar();
}

async function ataque() { // os bonecos avisam, acertam, congelam; também dá para desviar
  const { p, erros, fechar } = await abrir(ID);
  await p.evaluate(() => { Math.random = () => .6 }); await virar(p, 0, 86);
  await espera(p, 'ataque', '1', 9000); await p.waitForTimeout(500); await foto(p, 'aviso-390');
  await espera(p, 'acertos', '1', 6000); await p.waitForTimeout(150); await foto(p, 'estouro-390'); assert.equal(await dado(p, 'gelado'), '1');
  await p.waitForTimeout(1000); await foto(p, 'gelo1-390'); const b = await dado(p, 'bolas'); await jogar(p); assert.equal(await dado(p, 'bolas'), b, 'congelado não joga');
  const ini = Date.now(); await espera(p, 'gelado', '0'); assert.ok(Date.now() - ini < 2600); assert.equal(await dado(p, 'acertos'), '1'); await foto(p, 'escudo-390');
  // vira o corpo com a bola no ar: escapa
  await virar(p, 180, 86); await espera(p, 'ataque', '1', 14000); await p.waitForTimeout(700); await foto(p, 'aviso-fora-390');
  await espera(p, 'ataque', '0', 5000); await p.waitForTimeout(200); await virar(p, 140, 86); await p.waitForTimeout(1300);
  assert.equal(await dado(p, 'acertos'), '1', 'desviou'); assert.deepEqual(erros, []); await fechar();
}

async function folhas() { // treino com câmera: montinho de verdade, perto e longe
  const s = await servir(); await Promise.all([gerarVideo(s.url, 'perto', 0, 190), gerarVideo(s.url, 'longe', 0, 62), gerarVideo(s.url, 'pessoa', 2, 0)]); s.fechar();
  await Promise.all([
    (async () => { const { p, erros, fechar } = await abrir(ID, { args: argsCamera('perto') }); await semAtaque(p); await espera(p, 'montes', 'reais'); await espera(p, 'perto', '1');
      await jogar(p); await p.waitForTimeout(500); await jogar(p); await p.waitForTimeout(900); await foto(p, 'folha-perto'); const n = +await dado(p, 'bolas'); await chacoalhar(p, 3); assert.ok(+await dado(p, 'bolas') > n); assert.deepEqual(erros, []); await fechar() })(),
    (async () => { const { p, erros, fechar } = await abrir(ID, { args: argsCamera('longe'), viewport: { width: 360, height: 640 } }); await semAtaque(p); await espera(p, 'montes', 'reais'); await p.waitForTimeout(400); await foto(p, 'folha-longe'); assert.equal(await dado(p, 'perto'), '0', 'longe não recarrega'); assert.deepEqual(erros, []); await fechar() })(),
    (async () => { const { p, erros, fechar } = await abrir(ID, { args: argsCamera('pessoa') }); await semAtaque(p); await espera(p, 'alvo', 'Folha 2'); assert.equal(await dado(p, 'montes'), 'virtuais'); await jogar(p); await p.waitForTimeout(600); assert.equal(await pontos(p), 20); assert.deepEqual(erros, []); await fechar() })()
  ]);
}

async function duelo() {
  const { PeerServer } = require(process.env.PEER_DIR + '/node_modules/peer'); PeerServer({ port: PORTA, host: '127.0.0.1', path: '/' });
  const s = await servir(), erros = [], abertos = [];
  await Promise.all([gerarVideo(s.url, 'beto', 2, 170), gerarVideo(s.url, 'ana', 1, 0)]); // só a Ana vê um montinho
  const abre = async (uid, video, [l, a], h = '') => {
    const b = await chromium.launch({ args: argsCamera(video) }); abertos.push(b);
    const c = await b.newContext({ viewport: { width: l, height: a }, hasTouch: true, isMobile: true }); await c.route(/fonts\./, r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => erros.push(uid + ' ' + e.message));
    await p.goto(`${s.url}?broker=${PORTA}&uid=${uid}${h}`); await p.fill('#nome', uid); return p;
  };
  const ana = await abre('Ana', 'beto', [390, 780]); await ana.click('#criar'); await ana.waitForSelector('.cod');
  const cod = '#' + (await ana.textContent('.cod')).trim(), na = n => ana.waitForFunction(n => Natal._estado().jogadores.length === n, n);
  const beto = await abre('Beto', 'ana', [360, 640], cod); await beto.click('#ir'); await na(2);
  const caio = await abre('Caio', 'ana', [390, 780], cod); await caio.click('#ir'); await na(3); // nº 3: aliado da Ana, e vê a folha dela
  const todos = [ana, beto, caio];
  await ana.click(`[data-j=${ID}]`); for (const p of todos) await p.click('#ok');
  await ana.waitForFunction(() => Natal._estado().prontos.length === 3); await ana.click('#vai');
  for (const p of todos) { await p.waitForSelector('.gn-raiz'); await p.waitForSelector('.conta', { state: 'detached' }) }
  await espera(ana, 'alvo', 'Beto'); await espera(beto, 'alvo', 'Ana'); await espera(caio, 'alvo', 'Ana');
  for (const p of todos) await espera(p, 'montes', 'reais', 14000); // um viu, todos sabem
  await espera(ana, 'perto', '1'); await foto(ana, 'mira-e-monte');

  await jogar(caio); await caio.waitForTimeout(800); assert.equal(await dado(ana, 'acertos'), '0', 'fogo amigo ignorado'); assert.equal(await pontos(caio), 0);
  await jogar(ana); await espera(beto, 'acertos', '1'); assert.equal(await dado(beto, 'gelado'), '1'); await beto.waitForTimeout(1100); await foto(beto, 'gelo1-360');
  await jogar(ana); await ana.waitForTimeout(700); assert.equal(await dado(beto, 'acertos'), '1', 'congelado não leva outro'); assert.equal(await pontos(ana), 20);
  await espera(beto, 'gelado', '0'); await jogar(ana); await ana.waitForTimeout(600); assert.equal(await dado(beto, 'acertos'), '1', 'protegido');
  await jogar(beto); await espera(ana, 'acertos', '1'); await espera(ana, 'gelado', '0');
  for (const n of ['2', '3']) { await espera(beto, 'gelado', '0'); await beto.waitForTimeout(2100); await espera(ana, 'alvo', 'Beto'); await jogar(ana); await espera(beto, 'acertos', n) }
  await ana.waitForFunction(() => document.querySelector('#pts').textContent === '100'); await caio.waitForSelector('text=Ana congelou Beto', { timeout: 3000 });
  await beto.waitForTimeout(1200); await foto(beto, 'gelo3-360'); await foto(ana, 'congelou');
  await beto.waitForTimeout(3000); assert.equal(await dado(beto, 'gelado'), '1', 'o terceiro dura mais'); await espera(beto, 'gelado', '0'); assert.equal(await dado(beto, 'acertos'), '0');
  while (+await dado(beto, 'bolas')) { await jogar(beto); await beto.waitForTimeout(430) } await beto.waitForSelector('text=Sem neve!'); await foto(beto, 'sem-neve-360');
  // Caio recarrega a página: sem câmera fica com os virtuais; ao ligar, já sabe das folhas
  await caio.reload(); await caio.click('#ir'); await caio.waitForSelector('.gn-camera:visible'); await caio.waitForTimeout(1500); assert.equal(await dado(caio, 'montes'), 'virtuais');
  await caio.click('.gn-camera'); await espera(caio, 'montes', 'reais', 5000);
  await ana.click('#acaba'); for (const p of todos) await p.waitForSelector('text=venceu');
  assert.deepEqual(erros, []); for (const b of abertos) await b.close();
}

const PARTES = { treino390: () => treino(390, 780), treino360: () => treino(360, 640), ataque, folhas, duelo };
if (PARTE) PARTES[PARTE]().then(() => { console.log(PARTE + ' OK'); process.exit(0) }, e => { console.error(PARTE, e); process.exit(1) });
else Promise.all(Object.keys(PARTES).map(k => new Promise(r => spawn(process.execPath, [__filename, k], { stdio: 'inherit' }).on('close', r)))).then(c => process.exit(c.some(Boolean) ? 1 : 0));
