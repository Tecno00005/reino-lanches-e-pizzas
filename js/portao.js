// Entrada do castelo: no toque a ponte desce, a grade sobe e a pessoa atravessa o portão até o site.
// O toque é também o que faz o navegador liberar o som, por isso a música começa aqui.
import { tela } from './sprites.js';
import { pintarCeu, pintarLua, sorteio, novaTela } from './cena.js';
import { somLigado, entrarNoCastelo, abrirSom } from './som.js';

const CEU = ['#070512', '#0e0a1c', '#170f2a', '#26163c', '#3d1f4c', '#5e2c50', '#87404e', '#b45c49'];
const PEDRA = ['#3b2c44', '#41314b', '#36283e', '#473652', '#3e2f47'], JUNTA = '#241a2b', LUZ = '#5d4968';
const CHAO = 0.74; // altura do pé do muro; os mesmos números estão em .portao, no css
const T = { ponte: [120, 1050], grade: [980, 1680], zoom: [1480, 2760], luz: [1750, 2560], some: [2480, 2800], fim: 2820 };

const entre = (v, [a, b]) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const suave = t => t * t * (3 - 2 * t);
const NOTA = ['..##.', '..#.#', '..#..', '###..', '###..'];

export function criarPortao(aoEntrar = () => {}) {
  const raiz = document.documentElement, caixa = document.getElementById('portao');
  if (!caixa || !raiz.classList.contains('na-porta')) return false;
  const mundo = caixa.querySelector('.portao-mundo'), canvas = caixa.querySelector('canvas'), luz = caixa.querySelector('.portao-luz');
  const bt = caixa.querySelector('#entrar'), outro = caixa.querySelector('#entrar-outro'), x = canvas.getContext('2d');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, resto = [...document.body.children].filter(e => e !== caixa && e.tagName !== 'SCRIPT');
  const comSom = somLigado();
  let W, H, P, g, fachada, janelas, quadro = 0, ultimo = -1e9, inicio = 0, baque = false, po = [], acabou = false;

  resto.forEach(e => { e.inert = true; });
  outro.textContent = comSom ? 'Entrar sem som' : 'Entrar com música';

  // ---------- cenário parado ----------
  function montar() {
    const w = caixa.clientWidth, h = caixa.clientHeight, dpr = window.devicePixelRatio || 1;
    P = Math.max(1, Math.floor((h / 230) * dpr)) / dpr; W = Math.ceil(w / P); H = Math.ceil(h / P);
    canvas.width = W; canvas.height = H; canvas.style.width = `${W * P}px`; canvas.style.height = `${H * P}px`; x.imageSmoothingEnabled = false;
    const larg = 2 * Math.round(Math.min(w * 0.5, h * 0.27) / P / 2), alt = Math.round(larg * 1.25), cx = Math.round(w / P / 2), pe = Math.round((h * CHAO) / P);
    g = { cx, pe, larg, alt, reto: alt - larg / 2, muro: Math.round(H * 0.115), lado: larg / 2 + 34 };
    mundo.style.transformOrigin = `${cx * P}px ${(pe - alt * 0.45) * P}px`;
    luz.style.setProperty('--ly', `${(pe - alt * 0.45) * P}px`); luz.style.setProperty('--lr', `${alt * P}px`);
    pintarFachada(); ultimo = -1e9;
  }
  // meia largura do vão a uma altura t do chão
  const meia = (t, folga = 0) => {
    const r = g.larg / 2 + folga; if (t < 0 || t > g.reto + r) return 0;
    return t <= g.reto ? r : Math.sqrt(Math.max(0, r * r - (t - g.reto) ** 2));
  };

  function pintarFachada() {
    const { cx, pe, larg, alt, muro, lado } = g, r = sorteio(77); let f; janelas = [];
    [fachada, f] = novaTela(W, H);
    const ret = (a, b, w, h, k) => { f.fillStyle = k; f.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
    f.drawImage(pintarCeu(W, H, CEU), 0, 0);
    for (let i = 0; i < W * 0.35; i++) ret(r() * W, r() * H * 0.5, 1, 1, r() > 0.7 ? '#fff1cf' : '#8f7fa8');
    const raioLua = Math.round(Math.min(W * 0.1, H * 0.085)); f.drawImage(pintarLua(raioLua), Math.round(W * 0.14 - raioLua), Math.round(H * 0.17 - raioLua));
    for (let i = 0; i < W; i++) { const h = 24 + Math.sin(i / 23) * 9 + Math.sin(i / 9 + 2) * 4; ret(i, pe - 62 - h, 1, h + 62, '#1b1026'); }

    const pedras = (a, b, w, h, claro = 0) => {
      f.save(); f.beginPath(); f.rect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); f.clip(); ret(a, b, w, h, JUNTA);
      for (let j = 0; j * 7 < h; j++) for (let i = -1; i * 13 < w + 13; i++) {
        const X = a + i * 13 + (j % 2) * 6, Y = b + j * 7;
        ret(X, Y, 12, 6, PEDRA[Math.floor(r() * PEDRA.length)]); ret(X, Y, 12, 1, r() > 0.45 ? LUZ : '#4d3b58'); if (claro && r() > 0.8) ret(X + 2, Y + 3, 4, 1, '#31243a');
      }
      f.restore();
    };
    const ameias = (a, b, w) => { for (let i = 0; i < w - 2; i += 12) { pedras(a + i, b - 7, 7, 8); ret(a + i, b - 7, 7, 1, '#7a6488'); } ret(a, b, w, 1, '#7a6488'); };
    const janela = (a, b) => { a = Math.round(a); b = Math.round(b); ret(a - 1, b - 1, 7, 12, '#1a1120'); ret(a + 1, b - 2, 3, 1, '#1a1120'); ret(a, b, 5, 10, '#ffb03a'); ret(a + 1, b - 1, 3, 1, '#ffb03a'); ret(a + 1, b + 1, 3, 7, '#ffd67a'); ret(a + 2, b - 1, 1, 11, '#5a331c'); ret(a, b + 4, 5, 1, '#5a331c'); janelas.push([a + 2, b]); };
    const estandarte = (a, b) => {
      a = Math.round(a); b = Math.round(b); ret(a - 2, b - 2, 18, 2, '#d8a640');
      for (let j = 0; j < 34; j++) { const c = j > 27 ? j - 27 : 0; ret(a, b + j, 7 - c, 1, '#a3242b'); ret(a + 7 + c, b + j, 7 - c, 1, '#8b1d25'); }
      ret(a, b, 1, 27, '#d8a640'); ret(a + 13, b, 1, 27, '#d8a640');
      ret(a + 3, b + 14, 8, 3, '#ffd23f'); for (const i of [3, 6, 7, 10]) ret(a + i, b + (i === 6 || i === 7 ? 9 : 10), 1, 5, '#ffd23f'); ret(a + 3, b + 18, 8, 1, '#ffd23f');
    };

    // muralhas dos lados, corpo do portão e as duas torres
    const baixo = Math.round(pe - (pe - muro) * 0.58);
    pedras(0, baixo, W, pe - baixo); ameias(0, baixo, W);
    for (let d = lado + 62; d < cx + 10; d += 52) { janela(cx - d, baixo + 22); janela(cx + d - 5, baixo + 22); }
    pedras(cx - lado, muro, lado * 2, pe - muro, 1); ameias(cx - lado, muro, lado * 2);
    for (const s of [-1, 1]) {
      const a = cx + s * (lado + 15) - 17, topo = Math.round(muro - H * 0.035);
      pedras(a, topo, 34, pe - topo, 1); ret(a, topo, 2, pe - topo, '#6a5577'); ret(a + 32, topo, 2, pe - topo, '#1d1424');
      pedras(a - 3, topo - 1, 40, 9); ameias(a - 3, topo, 40); ret(a - 3, topo + 8, 40, 2, '#1d1424');
      janela(a + 15, topo + 22); estandarte(a + 10, topo + 44); if (pe - topo > 150) janela(a + 15, topo + 100);
    }

    // moldura de pedra do arco e o vão, que fica transparente: por ele se vê o site
    for (let t = 0; t <= alt + 7; t++) for (let i = -larg / 2 - 7; i < larg / 2 + 7; i++) {
      const m = Math.abs(i + 0.5); if (m > meia(t, 7)) continue;
      const bloco = t <= g.reto ? Math.floor(t / 8) : 20 + Math.floor(Math.atan2(t - g.reto, i + 0.5) / 0.26), borda = m > meia(t, 6) || m < meia(t, 1);
      ret(cx + i, pe - t, 1, 1, borda ? '#1d1424' : bloco % 2 ? '#6b5676' : '#5b4866');
    }
    for (let t = 0; t <= alt; t++) { const m = Math.round(meia(t)); if (m) f.clearRect(cx - m, pe - t, m * 2, 1); }

    // beirada, fosso e a margem de cá
    const agua = pe + 5, margem = Math.round(pe + (H - pe) * 0.62);
    ret(0, pe + 1, W, 4, '#57445f'); ret(0, pe + 1, W, 1, '#857092'); ret(0, pe + 4, W, 1, '#1d1424');
    for (let j = agua; j < margem; j++) ret(0, j, W, 1, ['#0c1426', '#0e182d', '#101d36', '#13233f'][Math.min(3, Math.floor((j - agua) / 7))]);
    for (let j = margem; j < H; j += 6) for (let i = -1; i * 18 < W; i++) { const X = i * 18 + ((j - margem) / 6 % 2) * 9; ret(X, j, 18, 6, '#120c16'); ret(X, j, 17, 5, ['#2b1e2c', '#30222f', '#261a28'][Math.floor(r() * 3)]); ret(X, j, 17, 1, '#3d2c3b'); }
    for (let i = 0; i < W; i += 2 + Math.floor(r() * 3)) { const h = 1 + Math.floor(r() * 4); ret(i, margem - h, 1, h, r() > 0.5 ? '#2f7a35' : '#215427'); }
    g.agua = agua; g.margem = margem;
  }

  // ---------- partes que se mexem ----------
  const ret = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };

  function grade(subida) {
    const { cx, pe, larg, alt } = g, y = Math.round(pe - subida * (alt + 8)), m = larg / 2;
    for (let j = 8; j < alt + 4; j += 11) { ret(cx - m, y - j, larg, 3, '#2a2230'); ret(cx - m, y - j, larg, 1, '#6d6377'); }
    for (let i = 4; i < larg - 1; i += 9) { ret(cx - m + i, y - alt, 3, alt - 2, '#332a3a'); ret(cx - m + i, y - alt, 1, alt - 2, '#7d7289'); ret(cx - m + i + 1, y - 2, 1, 3, '#7d7289'); }
  }

  // a ponte gira na base e vem na direção de quem olha, em perspectiva
  function ponte(angulo) {
    const { cx, pe, larg, alt } = g, L = alt + 3, D = L * 1.9, olho = H * 0.2, sen = Math.sin(angulo), cos = Math.cos(angulo), n = 7;
    const ponto = s => { const k = D / (D - s * cos); return [pe - olho + (olho - s * sen) * k, (larg / 2 + 2) * k]; };
    const [yf, mf] = ponto(L);
    for (const s of [-1, 1]) corrente(cx + s * (larg / 2 + 4), pe - alt * 0.86, cx + s * (mf - 3), yf);
    let antes = null;
    for (let s = 0; s <= L; s += 0.25) {
      const [y, m] = ponto(s), Y = Math.round(y); if (Y === antes) continue;
      const passo = antes === null ? 1 : Math.abs(Y - antes), topo = antes === null ? Y : Math.min(Y, antes + Math.sign(Y - antes)); antes = Y;
      const ferro = (s % (L / 3.02)) > L / 3.02 - 6 || s > L - 3, claro = 1 - sen * 0.25;
      for (let i = 0; i < n; i++) {
        const a = Math.round(cx - m + (2 * m * i) / n), b = Math.round(cx - m + (2 * m * (i + 1)) / n);
        ret(a, topo, b - a, passo, ferro ? '#4b4454' : claro > 0.85 ? ['#8a5a2c', '#7d5026', '#946233'][i % 3] : ['#6e4522', '#643e1e', '#774c27'][i % 3]);
        ret(a, topo, 1, passo, ferro ? '#37313f' : '#3a2312');
      }
      ret(cx - m, topo, 2, passo, '#2b170f'); ret(cx + m - 2, topo, 2, passo, '#2b170f');
    }
    for (let f = 1; f <= 3; f++) { const [y, m] = ponto((L / 3.02) * f - 3); for (let i = 0; i < n; i++) ret(cx - m + (2 * m * (i + 0.5)) / n - 1, y - 1, 2, 2, '#a49bb0'); }
    return [yf, mf];
  }
  function corrente(x0, y0, x1, y1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const t = i / n; ret(x0 + (x1 - x0) * t - 1, y0 + (y1 - y0) * t, 2, 1, i % 4 < 2 ? '#9aa4b0' : '#4b535d'); } }

  function tocha(a, b, t, forca) {
    const q = 1 + (Math.floor(t / 130 + a) % 3), s = tela(`chama${q}`), w = s.width, h = s.height;
    x.globalCompositeOperation = 'lighter';
    const raio = (40 + (q - 2) * 2) * forca, luz = x.createRadialGradient(a, b - 6, 2, a, b - 6, raio); luz.addColorStop(0, '#ff9a3a5c'); luz.addColorStop(0.4, '#ff7a1c26'); luz.addColorStop(1, '#ff7a1c00');
    x.fillStyle = luz; x.fillRect(a - raio, b - 6 - raio, raio * 2, raio * 2);
    x.globalCompositeOperation = 'source-over';
    ret(a - 4, b, 8, 2, '#75828f'); ret(a - 1.5, b + 2, 3, 9, '#6b4529'); x.drawImage(s, Math.round(a - w / 2), Math.round(b - h + 1));
  }
  function guarda(a, b, espelho, t, salto) {
    const y = Math.round(b - 21 - salto), dy = Math.floor(t / 620) % 2 && !salto ? 1 : 0;
    x.save(); if (espelho) { x.translate(Math.round(a) * 2, 0); x.scale(-1, 1); }
    const X = Math.round(a - 9); x.drawImage(tela(salto > 0 ? 'pernaPulo' : 'perna2'), X, y + 17); x.drawImage(tela('corpo'), X, y + dy); x.restore();
  }

  function desenhar(t, a) {
    const { cx, pe, larg, alt, agua, margem } = g, anda = a >= 0, queda = entre(a, T.ponte), tremor = anda && a > T.ponte[1] && a < T.ponte[1] + 260 ? (Math.floor(a / 32) % 2 ? 2 : -2) * (1 - (a - T.ponte[1]) / 260) : 0;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.translate(0, Math.round(tremor));
    grade(suave(entre(a, T.grade))); x.drawImage(fachada, 0, 0);
    for (let i = 0; i < W / 7; i++) { const j = agua + 3 + ((i * 37) % Math.max(4, margem - agua - 8)), d = (i * 53 + t / (60 + (i % 5) * 14)) % (W + 14) - 12; ret(d, j, 4 + (i % 4) * 2, 1, i % 6 === 0 ? '#b8743a' : '#2a4470'); }

    const ang = queda < 1 ? (Math.PI / 2) * (1 - queda ** 2.3) : Math.abs(Math.sin((a - T.ponte[1]) / 62)) * 0.075 * Math.max(0, 1 - (a - T.ponte[1]) / 380);
    const lado = Math.min(larg / 2 + 18, (cx + larg / 2 + 7) / 2 + 4), forca = anda ? 1.35 : 1;
    for (const s of [-1, 1]) { tocha(cx + s * lado, pe - alt * 0.62, t + s * 70, forca); const p = entre(a, [T.ponte[1] - 10, T.ponte[1] + 330]); guarda(cx + s * lado, pe + 3, s > 0, t + s * 200, Math.round(Math.sin(p * Math.PI) * 11)); }

    // a festa lá dentro: notinhas saindo das janelas
    if (!calmo) janelas.slice(0, 10).forEach(([jx, jy], i) => {
      const v = ((t / 2600 + i * 0.37) % 1.6); if (v > 1) return; x.globalAlpha = v < 0.15 ? v / 0.15 : 1 - v; x.fillStyle = i % 2 ? '#ffd42a' : '#ff9f8a';
      NOTA.forEach((l, j) => [...l].forEach((c, k) => { if (c === '#') x.fillRect(Math.round(jx - 2 + k + Math.sin(v * 9 + i) * 3), Math.round(jy - 6 - v * 24 + j), 1, 1); })); x.globalAlpha = 1;
    });

    const [yf, mf] = ponte(ang);
    if (anda && a >= T.ponte[1] && !baque) { baque = true; const r = sorteio(5); po = Array.from({ length: 46 }, () => ({ x: cx + (r() * 2 - 1) * mf, y: yf + r() * 3, vx: (r() * 2 - 1) * 46, vy: -18 - r() * 46, r: 2 + r() * 4, c: ['#b39a86', '#8d7668', '#d3bda4'][Math.floor(r() * 3)] })); }
    if (baque) { const s = (a - T.ponte[1]) / 1000; for (const p of po) { const v = 1 - s / 0.95; if (v <= 0) continue; x.globalAlpha = v * 0.8; const k = p.r * (1 + s); ret(p.x + p.vx * s, p.y + p.vy * s + 34 * s * s, k, k, p.c); } x.globalAlpha = 1; }
  }

  // ---------- relógio ----------
  function rodar(t) {
    quadro = 0; if (acabou) return;
    const a = inicio ? t - inicio : -1;
    if (a < 0) { if (t - ultimo > 80) { ultimo = t; desenhar(t, -1); } } // parado: 12 quadros por segundo bastam
    else {
      if (a < T.some[1]) desenhar(t, a);
      const z = suave(entre(a, T.zoom)) ** 1.15, meiaL = (g.larg * P) / 2, w = caixa.clientWidth, h = caixa.clientHeight, oy = (g.pe - g.alt * 0.45) * P;
      const maximo = 1.35 * Math.max(w / 2 / meiaL, oy / (g.alt * 0.55 * P), (h - oy) / (g.alt * 0.45 * P));
      mundo.style.transform = `scale(${Math.exp(Math.log(maximo) * z).toFixed(4)})`; mundo.style.opacity = 1 - entre(a, T.some); luz.style.opacity = 1 - suave(entre(a, T.luz));
      if (a >= T.fim) return terminar();
    }
    quadro = requestAnimationFrame(rodar);
  }

  function entrar(querSom) {
    if (inicio || acabou) return;
    entrarNoCastelo(querSom, !calmo); aoEntrar(); caixa.classList.add('entrando');
    if (calmo) { caixa.classList.add('some'); setTimeout(terminar, 60); return; }
    inicio = performance.now();
  }
  function terminar() {
    if (acabou) return; acabou = true; cancelAnimationFrame(quadro); abrirSom(); removeEventListener('resize', montar); removeEventListener('keydown', tecla);
    raiz.classList.remove('na-porta'); resto.forEach(e => { e.inert = false; }); caixa.remove();
  }
  const tecla = e => { if (inicio) { if (['Escape', 'Enter', 'Space'].includes(e.code) && !e.repeat) { e.preventDefault(); terminar(); } } else if ((e.code === 'Enter' || e.code === 'Space') && !e.target.closest?.('button')) { e.preventDefault(); entrar(comSom); } };

  // um segundo toque durante a animação pula direto para o site
  caixa.addEventListener('click', e => { if (inicio) { if (performance.now() - inicio > 350) terminar(); } else entrar(e.target.closest('#entrar-outro') ? !comSom : comSom); });
  addEventListener('keydown', tecla); addEventListener('resize', montar);
  montar(); caixa.classList.add('pronto'); quadro = requestAnimationFrame(rodar);
  if (bt.dataset.cedo) entrar(comSom); // tocou antes de a página terminar de carregar
  return true;
}
