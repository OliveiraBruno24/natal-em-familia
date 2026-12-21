// Guerra de neve: treino, câmera negada e duelo real entre três navegadores com câmera falsa.
// PEER_DIR = pasta com node_modules/peer; OUT = pasta temporária para vídeos e telas
const { servir, abrir } = require('./ferramentas'), assert = require('assert'), path = require('path');
const { execFileSync } = require('child_process'), { chromium } = require('playwright');
const OUT = process.env.OUT, ID = 'guerra-de-neve', PORTA = 9141;
const argsCamera = n => ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${OUT}/folha${n}.mjpeg`];
const dado = (p, k) => p.evaluate(k => document.querySelector('.gn-raiz').dataset[k], k);
const espera = (p, k, v) => p.waitForFunction(([k, v]) => document.querySelector('.gn-raiz').dataset[k] === v, [k, v], { timeout: 12000 });
const pontos = async p => +await p.textContent('#pts');
const jogar = p => p.dispatchEvent('.gn-jogar', 'pointerdown', { pointerId: 1 });
const foto = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });

async function gerarVideos(url) {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1360, height: 800 } });
  await p.goto(url);
  for (const n of [1, 2]) {
    await p.evaluate(n => { document.body.innerHTML = `<div style="position:fixed;inset:0;background:linear-gradient(#b98f6a,#8a6547 65%,#5b4030 65%)"><div style="position:absolute;left:600px;top:130px;width:160px;height:190px;border-radius:50%;background:#c98d66"></div><div style="position:absolute;left:500px;top:310px;width:360px;height:600px;border-radius:90px 90px 0 0;background:#3c4d74"></div><div style="position:absolute;left:600px;top:345px;width:160px;height:226px;background:#fff;text-align:center;font:700 44px/54px Arial;color:#900">${n}<div style="width:145px;margin:auto">${Marcadores.svg(n)}</div></div></div>` }, n);
    await p.screenshot({ path: `${OUT}/cena${n}.png` });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', `${OUT}/cena${n}.png`, '-vf', "crop=1280:720:40+20*sin(t*2):40+12*cos(t*2),format=yuvj420p", '-t', '6.28', '-r', '20', '-q:v', '4', `${OUT}/folha${n}.mjpeg`]);
  }
  await b.close();
}

async function treino() {
  for (const [l, a] of [[390, 780], [360, 640]]) { // sem câmera (negada): cenário e bonecos
    const { p, erros, fechar } = await abrir(ID, { viewport: { width: l, height: a } });
    assert.equal(await dado(p, 'camera'), '0'); await foto(p, `treino-${l}`);
    await jogar(p); await p.waitForTimeout(450); await foto(p, `acerto-${l}`);
    assert.equal(await dado(p, 'bolas'), '2'); assert.ok(await pontos(p) > 0, 'boneco da frente foi acertado');
    await jogar(p); await p.waitForTimeout(450); await jogar(p); await p.waitForTimeout(450);
    await espera(p, 'bolas', '0'); await foto(p, `vazio-${l}`);
    await jogar(p); await p.waitForTimeout(200); await p.dispatchEvent('.gn-jogar', 'pointerup', { pointerId: 1 }); await p.waitForTimeout(700);
    assert.equal(await dado(p, 'bolas'), '0', 'toque curto não recarrega');
    await jogar(p); await espera(p, 'bolas', '3'); await p.dispatchEvent('.gn-jogar', 'pointerup', { pointerId: 1 });
    await jogar(p); await espera(p, 'bolas', '2');
    await p.evaluate(async () => { for (const x of [16, 1, 17, 1]) { dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x, y: 0, z: 0 } })); await new Promise(r => setTimeout(r, 60)) } });
    assert.equal(await dado(p, 'bolas'), '3', 'chacoalhar recarrega');
    await p.mouse.move(200, 250); await p.mouse.down(); await p.mouse.move(60, 260, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(500); await foto(p, `arrasto-${l}`);
    // giroscópio: em pé (beta 90) e depois 30 graus para a esquerda
    for (const alpha of [0, 10, 20, 30]) { await p.evaluate(alpha => { for (let i = 0; i < 8; i++) dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha, beta: 84, gamma: 0 })) }, alpha); await p.waitForTimeout(80) }
    await foto(p, `giro-${l}`);
    if (l === 390) { // parado, os bonecos revidam até congelar o jogador
      await p.evaluate(() => { Math.random = () => .6 }); // todas as bolas acertam
      for (let i = 0; i < 90 && await dado(p, 'gelado') !== '1'; i++) { await p.waitForTimeout(700); if (await dado(p, 'vidas') === '2') await foto(p, 'atingido') }
      assert.equal(await dado(p, 'gelado'), '1'); await foto(p, 'gelo-390');
    }
    assert.deepEqual(erros, []); await fechar();
  }
  const { p, erros, fechar } = await abrir(ID, { args: argsCamera(2) }); // treino com câmera e uma folha
  await espera(p, 'camera', '1'); await espera(p, 'alvo', 'Folha 2'); await foto(p, 'treino-camera');
  await jogar(p); await p.waitForTimeout(500); assert.equal(await pontos(p), 20);
  assert.deepEqual(erros, []); await fechar(); console.log('TREINO OK');
}

async function duelo() {
  const { PeerServer } = require(process.env.PEER_DIR + '/node_modules/peer'); PeerServer({ port: PORTA, host: '127.0.0.1', path: '/' });
  const s = await servir(), erros = [], abertos = [];
  const abre = async (uid, folha, [l, a], h = '') => {
    const b = await chromium.launch({ args: argsCamera(folha) }); abertos.push(b);
    const c = await b.newContext({ viewport: { width: l, height: a }, hasTouch: true, isMobile: true }); await c.route(/fonts\./, r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => erros.push(uid + ' ' + e.message));
    await p.goto(`${s.url}?broker=${PORTA}&uid=${uid}${h}`); await p.fill('#nome', uid); return p;
  };
  const ana = await abre('Ana', 2, [390, 780]); await ana.click('#criar'); await ana.waitForSelector('.cod');
  const cod = '#' + (await ana.textContent('.cod')).trim(), na = n => ana.waitForFunction(n => Natal._estado().jogadores.length === n, n);
  const beto = await abre('Beto', 1, [360, 640], cod); await beto.click('#ir'); await na(2);
  const caio = await abre('Caio', 1, [390, 780], cod); await caio.click('#ir'); await na(3); // nº 3: aliado da Ana, e vê a folha dela
  const todos = [ana, beto, caio];
  await ana.click(`[data-j=${ID}]`); for (const p of todos) await p.click('#ok');
  await ana.waitForFunction(() => Natal._estado().prontos.length === 3); await ana.click('#vai');
  for (const p of todos) { await p.waitForSelector('.gn-raiz'); await p.waitForSelector('.conta', { state: 'detached' }) }
  await espera(ana, 'alvo', 'Beto'); await espera(beto, 'alvo', 'Ana'); await espera(caio, 'alvo', 'Ana');
  await foto(ana, 'mira-inimigo'); await foto(caio, 'mira-aliado');

  await jogar(caio); await caio.waitForTimeout(800); await foto(caio, 'fogo-amigo');
  assert.equal(await dado(ana, 'vidas'), '3', 'fogo amigo ignorado'); assert.equal(await pontos(caio), 0);
  await jogar(ana); await espera(beto, 'vidas', '2'); await foto(beto, 'levou-360');
  await ana.waitForFunction(() => document.querySelector('#pts').textContent === '20');
  await jogar(beto); await espera(ana, 'vidas', '2');
  await jogar(ana); await espera(beto, 'vidas', '1'); await ana.waitForTimeout(420); await jogar(ana); await espera(beto, 'gelado', '1');
  await ana.waitForFunction(() => document.querySelector('#pts').textContent === '100'); await foto(ana, 'congelou'); await foto(beto, 'gelo-360');
  await caio.waitForSelector('text=Ana congelou Beto', { timeout: 3000 }); await foto(caio, 'feed');
  const antes = await pontos(beto); await jogar(beto); await beto.waitForTimeout(700); assert.equal(await pontos(beto), antes, 'congelado não joga');
  await ana.evaluate(() => document.querySelector('.gn-recarregar').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 }))); await espera(ana, 'bolas', '3');
  await jogar(ana); await ana.waitForTimeout(700); assert.equal(await pontos(ana), 100, 'congelado não leva dano');
  await espera(beto, 'gelado', '0'); await foto(beto, 'escudo'); await jogar(ana); await ana.waitForTimeout(700); assert.equal(await dado(beto, 'vidas'), '3', 'escudo');
  // Caio recarrega a página no meio: volta sem câmera, joga com bonecos e pode ligar a câmera
  await caio.reload(); await caio.click('#ir'); await caio.waitForSelector('.gn-camera:visible'); await caio.waitForTimeout(1500); await foto(caio, 'atrasado');
  await caio.click('.gn-camera'); await espera(caio, 'alvo', 'Ana');
  await ana.click('#acaba'); for (const p of todos) await p.waitForSelector('text=venceu');
  await foto(beto, 'fim'); assert.deepEqual(erros, []); for (const b of abertos) await b.close(); console.log('DUELO OK');
}

(async () => {
  const s = await servir(); await gerarVideos(s.url); s.fechar();
  await treino(); await duelo(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1) });
