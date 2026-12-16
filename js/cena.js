// Abertura jogável: o cavaleiro atravessa o reino levando a pizza. Tudo é desenhado em baixa resolução e ampliado.
import { tela } from './sprites.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const CEU = ['#0e0a16', '#170f24', '#241436', '#3b1a44', '#5e2446', '#8c3440', '#bd5034', '#e27c34', '#f5ad4a'];
const sorteio = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const novaTela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

function pintarCeu(W, H) {
  const [c, x] = novaTela(W, H), n = CEU.length - 1, alto = H * 0.86;
  const cores = CEU.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const im = x.createImageData(W, H);
  for (let j = 0; j < H; j++) {
    const t = Math.min(0.9999, Math.pow(j / alto, 1.35)) * n, b = Math.floor(t), f = t - b;
    for (let i = 0; i < W; i++) {
      const k = cores[Math.min(n, b + (f * 16 > BAYER[(j % 4) * 4 + (i % 4)] + 0.5 ? 1 : 0))], p = (j * W + i) * 4;
      im.data[p] = k[0]; im.data[p + 1] = k[1]; im.data[p + 2] = k[2]; im.data[p + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  return c;
}

function pintarLua(r) {
  const [c, x] = novaTela(r * 2 + 1, r * 2 + 1);
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.hypot(i, j); if (d > r + 0.2) continue;
    const sombra = Math.hypot(i + r * 0.35, j + r * 0.3) > r * 1.05;
    x.fillStyle = sombra ? '#e0b765' : '#ffeab0'; x.fillRect(i + r, j + r, 1, 1);
  }
  x.fillStyle = '#eccb80';
  for (const [a, b, s] of [[-0.3, -0.2, 0.2], [0.25, 0.3, 0.26], [0.1, -0.5, 0.13], [-0.45, 0.4, 0.15]])
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i - a * r, j - b * r) < s * r) x.fillRect(i + r, j + r, 1, 1);
  return c;
}

function pintarMontanhas(W, H, cor, cor2, seed, alt) {
  const [c, x] = novaTela(W, H), r = sorteio(seed);
  const fases = [1, 2, 3, 5, 8].map(k => [k, r() * 6.28, r() * 0.6 + 0.4]);
  for (let i = 0; i < W; i++) {
    let y = 0; for (const [k, f, a] of fases) y += Math.abs(Math.sin((i / W) * Math.PI * k + f)) * a / Math.sqrt(k);
    const h = Math.round(H * alt * (0.35 + y / 3.2));
    x.fillStyle = cor; x.fillRect(i, H - h, 1, h);
    x.fillStyle = cor2; x.fillRect(i, H - h, 1, 2 + ((i * 7) % 3));
  }
  return c;
}

function pintarCastelo(W, H, seed) {
  const [c, x] = novaTela(W, H), r = sorteio(seed), janelas = [];
  const P = '#24152c', L = '#3a2340', T = '#4c1d33', J = '#ffc24a';
  const ret = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
  const ameias = (a, b, w) => { for (let i = 0; i < w; i += 6) ret(a + i, b - 4, 3, 4, P); };
  const torre = (a, w, h, telhado) => {
    const y = H - h; ret(a, y, w, h, P); ret(a, y, 2, h, L); ret(a - 2, y, w + 4, 4, P); ret(a - 2, y, w + 4, 1, L);
    if (telhado) {
      const n = Math.ceil(w / 2) + 3;
      for (let i = 0; i < n * 2; i++) { const m = Math.ceil((n * 2 - i) / 2); ret(a + w / 2 - m, y - i - 1, m * 2, 1, T); ret(a + w / 2 - m, y - i - 1, 2, 1, '#7a2c43'); }
      ret(a + w / 2 - 0.5, y - n * 2 - 9, 1, 10, '#d8a640'); janelas.push({ b: 1, x: a + w / 2 + 0.5, y: y - n * 2 - 9 });
    } else ameias(a - 2, y, w + 4);
    for (let k = y + 9; k < H - 14; k += 13) if (r() > 0.3) { const jx = a + w / 2 - 1; ret(jx, k, 3, 5, J); ret(jx + 1, k - 1, 1, 1, J); janelas.push({ x: jx, y: k }); }
  };
  const muro = (a, w, h) => { ret(a, H - h, w, h, P); ret(a, H - h, w, 1, L); ameias(a, H - h, w); };
  const C = W * 0.62;
  muro(C - 78, 156, 34); muro(C - 40, 80, 56);
  torre(C - 84, 16, 58, 1); torre(C + 68, 16, 58, 1); torre(C - 46, 18, 84, 1); torre(C + 28, 18, 84, 1); torre(C - 14, 28, 104, 1); torre(C - 62, 10, 44, 0); torre(C + 52, 10, 44, 0);
  ret(C - 9, H - 22, 18, 22, '#140b18'); ret(C - 7, H - 25, 14, 3, '#140b18'); for (let i = -7; i < 8; i += 4) ret(C + i, H - 24, 1, 24, '#4a3040');
  torre(W * 0.12, 14, 46, 1); muro(W * 0.12 + 14, 40, 24); torre(W * 0.12 + 50, 12, 38, 0);
  torre(W * 0.3, 10, 34, 1);
  return [c, janelas];
}

function pintarMata(W, H, seed, cor, borda, min, max) {
  const [c, x] = novaTela(W, H), r = sorteio(seed);
  for (let i = -6; i < W; i += 6 + r() * 12) {
    const h = min + r() * (max - min), w = h * 0.42;
    for (const off of [0, W, -W]) for (let j = 0; j < h; j++) {
      const m = Math.max(1, Math.round((((j % (h / 3)) / (h / 3)) * 0.55 + (j / h) * 0.6) * w / 1.15));
      const X = Math.round(i + off), Y = Math.round(H - h + j);
      x.fillStyle = cor; x.fillRect(X - m, Y, m * 2, 1); x.fillStyle = borda; x.fillRect(X - m, Y, 1, 1);
    }
  }
  x.fillStyle = cor; x.fillRect(0, H - 5, W, 5);
  return c;
}

function pintarChao(H) {
  const W = 96, [c, x] = novaTela(W, H), r = sorteio(9);
  x.fillStyle = '#1b1119'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < W; i += 12) { x.fillStyle = '#6b4a46'; x.fillRect(i, 0, 11, 5); x.fillStyle = '#94695a'; x.fillRect(i, 0, 11, 1); x.fillStyle = '#4c3236'; x.fillRect(i, 4, 11, 1); }
  for (let j = 0; j * 8 + 7 < H; j++) for (let i = -1; i < 5; i++) {
    const X = i * 24 + (j % 2) * 12, Y = 7 + j * 8, k = ['#33212c', '#38252f', '#2d1c27', '#3d2933'][Math.floor(r() * 4)];
    x.fillStyle = k; x.fillRect(X, Y, 23, 7); x.fillStyle = 'rgba(255,220,180,.07)'; x.fillRect(X, Y, 23, 1);
  }
  return c;
}

const FLAMULA = ['rrrrrrrrr', 'rrrrrrrrr', 'ryryryryr', 'ryyyyyyyr', 'ryyyyyyyr', 'rrrrrrrrr', 'rrrrrrrrr', 'rrrrrrrrr', 'rrr.r.rrr', 'rr.....rr', 'r.......r'];

export function criarCena(canvas, { aoPontuar, aoTerminar, aoPular, aoMoeda } = {}) {
  const x = canvas.getContext('2d');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, H = 0, chaoY = 0, esc = 3, cam = {}, t = 0, dist = 0, modo = 'demo', vis = true, rodando = false, ultimo = 0, treme = 0;
  let cav, obst = [], moedas = [], fagulhas = [], brilhos = [], prox = 60, pts = 0, nMoedas = 0;
  const estrelas = [];

  function medir() {
    const b = canvas.getBoundingClientRect(); if (!b.width || !b.height) return;
    esc = Math.max(2, Math.min(6, Math.round(b.height / 185)));
    const w = Math.ceil(b.width / esc), h = Math.ceil(b.height / esc);
    if (w === W && h === H) return;
    W = w; H = h; canvas.width = W; canvas.height = H; x.imageSmoothingEnabled = false;
    chaoY = H - 24;
    const larg = Math.max(W + 40, 420), base = chaoY;
    cam.ceu = pintarCeu(W, H); cam.lua = pintarLua(Math.round(Math.min(W, H) * 0.12));
    cam.mont = pintarMontanhas(larg, Math.round(base * 0.55), '#45203f', '#5c2a48', 4, 0.62);
    cam.mont2 = pintarMontanhas(larg, Math.round(base * 0.4), '#331a36', '#46223f', 11, 0.6);
    [cam.cast, cam.jan] = pintarCastelo(larg, Math.min(base, 150), 7);
    cam.mata = pintarMata(larg, 60, 21, '#1b1226', '#30203a', 18, 40);
    cam.mata2 = pintarMata(larg, 40, 5, '#120c1a', '#241829', 10, 24);
    cam.chao = pintarChao(H - chaoY + 2);
    estrelas.length = 0; const r = sorteio(3);
    for (let i = 0; i < (W * H) / 900; i++) estrelas.push([Math.floor(r() * W), Math.floor(Math.pow(r(), 1.6) * H * 0.5), r() * 6, r() > 0.85]);
    if (!cav) reiniciar();
    cav.x = Math.round(Math.min(W * 0.2, 90)); if (cav.noChao) cav.y = chaoY;
    desenhar();
  }

  function reiniciar() { cav = { x: Math.round(Math.min(W * 0.2, 90)), y: chaoY, v: 0, noChao: true, passo: 0 }; obst = []; moedas = []; brilhos = []; prox = 70; pts = 0; nMoedas = 0; }
  const veloc = () => (modo === 'jogo' ? Math.min(165, 88 + dist * 0.014) : 46);

  function pular() {
    if (modo === 'fim') return;
    if (cav.noChao) { cav.v = -212; cav.noChao = false; if (modo === 'jogo') aoPular?.(); }
  }

  function semear() {
    const tipo = ['barril', 'gosma', 'espinho'][Math.floor(Math.random() * 3)];
    obst.push({ x: W + 12, tipo, w: 14, h: tipo === 'barril' ? 13 : tipo === 'gosma' ? 11 : 8 });
    if (Math.random() > 0.35) for (let i = 0; i < 5; i++) moedas.push({ x: W - 14 + i * 13, y: chaoY - 30 - Math.sin((i / 4) * Math.PI) * 22 });
    else for (let i = 0; i < 3; i++) moedas.push({ x: W + 60 + i * 13, y: chaoY - 12 });
    prox = (modo === 'jogo' ? 95 : 130) + Math.random() * 90;
  }

  function passo(dt) {
    t += dt; treme = Math.max(0, treme - dt * 3);
    if (modo !== 'fim') {
      const d = veloc() * dt; cam.d = (cam.d || 0) + d; cav.passo += d;
      if (modo === 'jogo') { dist += d; const n = Math.floor(dist / 12) + nMoedas * 10; if (n !== pts) { pts = n; aoPontuar?.(pts, nMoedas); } }
      prox -= d; if (prox <= 0) semear();
      for (const o of obst) o.x -= d + (o.tipo === 'gosma' ? 10 * dt : 0);
      for (const m of moedas) m.x -= d;
      if (modo === 'demo' && cav.noChao && obst.some(o => o.x > cav.x && o.x - cav.x < 34)) pular();
      for (const m of moedas) if (!m.ok && Math.abs(m.x + 5 - (cav.x + 8)) < 12 && Math.abs(m.y + 5 - (cav.y - 11)) < 15) {
        m.ok = true; nMoedas++; for (let i = 0; i < 6; i++) brilhos.push({ x: m.x + 5, y: m.y + 5, vx: (Math.random() - 0.5) * 60, vy: -Math.random() * 60, t: 0.5 });
        if (modo === 'jogo') aoMoeda?.();
      }
      obst = obst.filter(o => o.x > -20); moedas = moedas.filter(m => m.x > -14 && !m.ok);
      if (modo === 'jogo' && obst.some(o => o.x + 3 < cav.x + 14 && o.x + o.w - 3 > cav.x + 4 && cav.y > chaoY - o.h + 3)) {
        modo = 'fim'; treme = 1; cav.v = -120; cav.noChao = false; aoTerminar?.(pts, nMoedas);
      }
    }
    if (!cav.noChao) { cav.v += 620 * dt; cav.y += cav.v * dt; if (cav.y >= chaoY) { cav.y = chaoY; cav.noChao = true; cav.v = 0; } }
    if (fagulhas.length < 26 && Math.random() < 0.3) fagulhas.push({ x: Math.random() * W, y: chaoY + 4, v: 8 + Math.random() * 16, f: Math.random() * 6, t: 3 + Math.random() * 4 });
    for (const f of fagulhas) { f.y -= f.v * dt; f.x += Math.sin(t * 2 + f.f) * 6 * dt - (modo === 'fim' ? 0 : veloc() * 0.25 * dt); f.t -= dt; }
    fagulhas = fagulhas.filter(f => f.t > 0 && f.x > -2);
    for (const b of brilhos) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 160 * dt; b.t -= dt; } brilhos = brilhos.filter(b => b.t > 0);
  }

  const faixa = (im, y, fator) => { const o = -Math.floor(((cam.d || 0) * fator) % im.width); for (let i = o; i < W; i += im.width) x.drawImage(im, i, y); return o; };

  function desenhar() {
    if (!W) return;
    x.setTransform(1, 0, 0, 1, treme ? Math.round((Math.random() - 0.5) * 5 * treme) : 0, 0);
    x.drawImage(cam.ceu, 0, 0);
    for (const [a, b, f, g] of estrelas) { const v = Math.sin(t * 1.6 + f); if (v > -0.5) { x.fillStyle = v > 0.6 ? '#fff6d8' : '#a58fb8'; x.fillRect(a, b, 1, 1); if (g && v > 0.7) { x.fillRect(a - 1, b, 3, 1); x.fillRect(a, b - 1, 1, 3); } } }
    const lx = Math.round(W * (W > 240 ? 0.56 : 0.8)), ly = Math.round(H * (W > 240 ? 0.16 : 0.09)), lr = cam.lua.width / 2;
    x.globalAlpha = 0.1; x.fillStyle = '#ffdf9a'; for (const k of [1.5, 2.1]) { x.beginPath(); x.arc(lx + lr, ly + lr, lr * k, 0, 7); x.fill(); } x.globalAlpha = 1;
    x.drawImage(cam.lua, lx, ly);
    faixa(cam.mont, chaoY - cam.mont.height, 0.04); faixa(cam.mont2, chaoY - cam.mont2.height, 0.08);
    const cy = chaoY - cam.cast.height, o = faixa(cam.cast, cy, 0.16);
    for (let i = o; i < W; i += cam.cast.width) for (const j of cam.jan) {
      if (j.b) { const k = Math.floor(t * 4 + j.x) % 2; x.fillStyle = '#d63a2f'; x.fillRect(Math.round(i + j.x), Math.round(cy + j.y), 6, 2); x.fillRect(Math.round(i + j.x), Math.round(cy + j.y) + 2, 5 - k, 1 + k); }
      else if (Math.sin(t * 3 + j.x * 9 + j.y) > 0.86) { x.fillStyle = '#e28a2c'; x.fillRect(Math.round(i + j.x), Math.round(cy + j.y), 3, 5); }
    }
    faixa(cam.mata, chaoY - cam.mata.height, 0.34); faixa(cam.mata2, chaoY - cam.mata2.height + 2, 0.6);
    const tc = 104, of = -Math.floor((cam.d || 0) % (tc * 2));
    for (let i = of, n = 0; i < W + tc; i += tc, n++) {
      x.fillStyle = '#1a1018'; x.fillRect(i + 3, chaoY - 34, 4, 34); x.fillStyle = '#6b4529'; x.fillRect(i + 4, chaoY - 33, 2, 33);
      if (n % 2) {
        x.fillStyle = '#6b4529'; x.fillRect(i - 1, chaoY - 34, 12, 2);
        FLAMULA.forEach((l, j) => [...l].forEach((c, k) => { if (c !== '.') { x.fillStyle = c === 'y' ? '#ffd23f' : (k < 2 ? '#c9363a' : '#9a222c'); x.fillRect(i + k, chaoY - 32 + j, 1, 1); } }));
      } else {
        x.globalCompositeOperation = 'lighter'; const br = 1 + Math.sin(t * 11 + i) * 0.08;
        for (const [rr, a] of [[26, 0.05], [17, 0.08], [9, 0.14]]) { x.fillStyle = `rgba(255,140,40,${a})`; x.beginPath(); x.arc(i + 5, chaoY - 39, rr * br, 0, 7); x.fill(); }
        x.globalCompositeOperation = 'source-over';
        x.fillStyle = '#75828f'; x.fillRect(i + 2, chaoY - 36, 6, 3); x.drawImage(tela('chama' + (1 + (Math.floor(t * 9 + n) % 3))), i + 1, chaoY - 45);
      }
    }
    faixa(cam.chao, chaoY, 1);
    for (const m of moedas) x.drawImage(tela(['moeda1', 'moeda2', 'moeda3', 'moeda2'][Math.floor(t * 8 + m.x * 0.02) % 4]), Math.round(m.x), Math.round(m.y));
    for (const ob of obst) { const s = tela(ob.tipo === 'gosma' ? 'gosma' + (1 + (Math.floor(t * 4) % 2)) : ob.tipo); x.drawImage(s, Math.round(ob.x), chaoY - s.height + 1); }
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(cav.x + 2, chaoY + 1, 13, 2);
    const fr = cav.noChao ? 'perna' + (1 + (Math.floor(cav.passo / 7) % 4)) : 'pernaPulo', sobe = cav.noChao && Math.floor(cav.passo / 7) % 2 ? 1 : 0, Y = Math.round(cav.y) - 21;
    if (modo === 'fim') { x.save(); x.translate(cav.x + 10, Math.round(cav.y) - 9); x.rotate(cav.noChao ? -1.45 : -0.7); x.drawImage(tela('corpo'), -10, -12); x.drawImage(tela('pernaPulo'), -10, 5); x.restore(); }
    else { x.drawImage(tela(fr), cav.x, Y + 17); x.drawImage(tela('corpo'), cav.x, Y + sobe); }
    for (const b of brilhos) { x.fillStyle = b.t > 0.25 ? '#fff6d8' : '#ffd23f'; x.fillRect(Math.round(b.x), Math.round(b.y), 1, 1); }
    for (const f of fagulhas) { x.fillStyle = f.t > 2 ? '#ffb347' : '#e2572b'; x.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); }
  }

  function quadro(agora) {
    if (!rodando) return;
    const dt = Math.min(0.04, (agora - ultimo) / 1000 || 0.016); ultimo = agora;
    passo(dt); desenhar(); requestAnimationFrame(quadro);
  }
  function avaliar() {
    const deve = vis && !document.hidden && (!calmo.matches || modo !== 'demo');
    if (deve && !rodando) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); }
    if (!deve) { rodando = false; desenhar(); }
  }

  new ResizeObserver(medir).observe(canvas);
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; avaliar(); }).observe(canvas);
  document.addEventListener('visibilitychange', avaliar); calmo.addEventListener('change', avaliar);
  medir(); for (let i = 0; i < 260 && W; i++) passo(0.03); avaliar(); desenhar();

  return {
    pular,
    jogar() { reiniciar(); dist = 0; modo = 'jogo'; aoPontuar?.(0, 0); avaliar(); },
    parar() { reiniciar(); modo = 'demo'; avaliar(); },
    get modo() { return modo; },
  };
}
