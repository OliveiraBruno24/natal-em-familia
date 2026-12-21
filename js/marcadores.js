/* Lê as folhas numeradas numa imagem de vídeo: 1 a 20 = pessoas (ler), 21 a 26 = parede (lerParede).
   Marcadores.ler(video, {x,y,l,a}) -> [{n, x, y, t, cantos}] em pixels do vídeo; t = lado médio.
   A região (opcional) é recortada na resolução original: menor = mais rápido e enxerga mais longe. */
const Marcadores = (() => {
  const DIC = 'ARUCO_4X4_1000', c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); let det;
  const detector = () => { if (!det) { AR.DICTIONARIES.NATAL = { ...AR.DICTIONARIES[DIC], codeList: AR.DICTIONARIES[DIC].codeList.slice(0, 27), tau: 1 }; det = new AR.Detector({ dictionaryName: 'NATAL', maxHammingDistance: 1 }) } return det };
  function achar(video, r, max, de, ate) {
      const L = video.videoWidth || video.width, A = video.videoHeight || video.height; if (!L) return [];
      r = r || { x: 0, y: 0, l: L, a: A }; const e = Math.min(1, max / Math.max(r.l, r.a)); const l = Math.round(r.l * e), a = Math.round(r.a * e);
      if (c.width !== l || c.height !== a) { c.width = l; c.height = a }
      g.drawImage(video, r.x, r.y, r.l, r.a, 0, 0, l, a);
      return detector().detect(g.getImageData(0, 0, l, a)).filter(m => m.id >= de && m.id <= ate).map(m => {
        const k = m.corners.map(p => ({ x: p.x / e + r.x, y: p.y / e + r.y })), d = (i, j) => Math.hypot(k[i].x - k[j].x, k[i].y - k[j].y);
        return { n: m.id, x: k.reduce((s, p) => s + p.x, 0) / 4, y: k.reduce((s, p) => s + p.y, 0) / 4, t: (d(0, 1) + d(1, 2) + d(2, 3) + d(3, 0)) / 4, cantos: k };
      });
  }
  return {
    ler: (video, r, max = 800) => achar(video, r, max, 1, 20),
    lerParede: (video, r, max = 800) => achar(video, r, max, 21, 26),
    svg: n => (detector(), new AR.Dictionary('NATAL').generateSVG(n))
  };
})();
