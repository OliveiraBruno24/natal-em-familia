// Servidor estático + ajuda de teste. Uso: const {abrir}=require('./ferramentas')
const http = require('http'), fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '..');
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
exports.servir = () => new Promise(r => { const s = http.createServer((q, a) => { const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(raiz) || !fs.existsSync(f)) { a.writeHead(404); return a.end() } a.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a) }).listen(0, '127.0.0.1', () => r({ url: 'http://localhost:' + s.address().port + '/', fechar: () => s.close() })) });
// abre um jogo em treino num celular simulado, já depois da contagem
exports.abrir = async (id, op = {}) => {
  const { chromium } = require('playwright'), s = await exports.servir(), b = await chromium.launch({ args: op.args || [] });
  const c = await b.newContext({ viewport: op.viewport || { width: 390, height: 780 }, hasTouch: true, isMobile: true, permissions: op.permissions || [] });
  await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text()) && erros.push(m.text()));
  await p.goto(s.url + '?treino=' + id); await p.click('#ok'); await p.waitForTimeout(op.espera ?? 3800);
  return { p, erros, fechar: async () => { await b.close(); s.fechar() } };
};
