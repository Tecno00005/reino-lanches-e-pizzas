// Abertura jogável: o cavaleiro atravessa o reino entregando pizza de casa em casa. Tudo é desenhado em baixa resolução e ampliado.
import { tela } from './sprites.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const CEU = ['#0e0a16', '#170f24', '#241436', '#3b1a44', '#5e2446', '#8c3440', '#bd5034', '#e27c34', '#f5ad4a'];
export const sorteio = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const novaTela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

export function pintarCeu(W, H, paleta) {
  const [c, x] = novaTela(W, H), n = paleta.length - 1, alto = H * 0.86;
  const cores = paleta.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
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

export function pintarLua(r) {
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

// Cada fase termina em uma entrega: muda o céu, o clima e o que aparece no caminho.
const FASES = [
  { nome: 'Estrada do castelo', ceu: CEU, clima: 'brasa', perigos: ['barril', 'gosma', 'espinho'] },
  { nome: 'Bosque dos morcegos', ceu: ['#070a18', '#0b1026', '#111a3a', '#182a54', '#20406e', '#2c5a86', '#3f7a9c', '#5f9db0', '#8cc0bd'], clima: 'vagalume', perigos: ['barril', 'gosma', 'espinho', 'morcego', 'morcego'] },
  { nome: 'Pátio dos barris', ceu: ['#0c0718', '#160b2b', '#241043', '#3a165c', '#571f74', '#7a2c84', '#a34489', '#cf6a8c', '#f0a39a'], clima: 'brasa', perigos: ['barril', 'pilha', 'pilha', 'espinho', 'gosma', 'morcego'] },
  { nome: 'Noite de neve', ceu: ['#0a0f16', '#101a24', '#182834', '#223a47', '#315260', '#476e7a', '#678f96', '#90b2b1', '#bfd6cc'], clima: 'neve', perigos: ['barril', 'pilha', 'espinhos', 'gosma', 'morcego'] },
  { nome: 'Amanhecer do Reino', ceu: ['#1a0f22', '#331a36', '#5a2743', '#8a3848', '#b8533f', '#dd7b35', '#f2a63f', '#fbcf66', '#ffeaa0'], clima: 'brasa', perigos: ['pilha', 'espinhos', 'gosma', 'morcego', 'barril'] },
];
const TAMANHO = { barril: [14, 13], gosma: [14, 11], espinho: [14, 8], pilha: [14, 24], espinhos: [27, 8], morcego: [16, 9] };
const GLIFO = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 1, 1], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '+': [0, 2, 7, 2, 0] };

const PASSO = 1 / 120;            // a física anda sempre no mesmo passo: igual em telas de 60, 90 ou 120 Hz
const AR = 0.71;                  // duração do pulo inteiro, em segundos
const VIDAS = 3;

function pintarCasa() {
  const [c, x] = novaTela(64, 58), r = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a, b, w, h); };
  r(46, 6, 7, 18, '#4b3440'); r(45, 5, 9, 3, '#6a4a58');
  for (let i = 0; i < 22; i++) { const m = 8 + i; r(32 - m, 8 + i, m * 2, 1, i % 4 === 3 ? '#6d2430' : '#8c3038'); r(32 - m, 8 + i, 2, 1, '#b5474a'); }
  r(7, 30, 50, 28, '#9c7556'); r(7, 30, 50, 2, '#3a2118'); for (const a of [7, 24, 40, 54]) r(a, 30, 3, 28, '#4a2c1e');
  r(7, 43, 18, 2, '#4a2c1e'); r(11, 34, 11, 8, '#ffc24a'); r(16, 34, 1, 8, '#4a2c1e'); r(11, 38, 11, 1, '#4a2c1e'); r(44, 34, 9, 8, '#ffc24a'); r(48, 34, 1, 8, '#4a2c1e');
  r(27, 37, 13, 21, '#2a1710'); r(28, 38, 11, 20, '#ffb03a'); r(29, 40, 9, 18, '#ffd67a');
  return c;
}

export function criarCena(canvas, ao = () => {}) {
  const x = canvas.getContext('2d'), calmo = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, H = 0, chaoY = 0, esc = 3, cam = {}, ceus = {}, t = 0, modo = 'demo', vis = true, quadroId = 0, ultimo = 0, sobra = 0;
  let cav, grupos = {}, obst, moedas, poderes, casa, textos, po, brilhos, voando, clima = [], estrelas = [];
  let dist, vel, meta, inicioFase, prox, proxPoder, pts, bonus, nMoedas, vidas, entregas, fase, grupo, congela, treme = 0, ceuAntes = 0, mistura = 1;

  function medir() {
    const b = canvas.getBoundingClientRect(); if (!b.width || !b.height) return;
    esc = Math.max(2, Math.min(6, Math.round(Math.min(b.height / 185, b.width / 130)))); // no celular, afasta a câmera para dar tempo de reagir
    const w = Math.ceil(b.width / esc), h = Math.ceil(b.height / esc);
    if (w === W && h === H) return;
    W = w; H = h; canvas.width = W; canvas.height = H; x.imageSmoothingEnabled = false;
    const desce = H - 24 - chaoY; chaoY = H - 24; for (const q of [moedas, poderes, voando].flat()) if (q) q.y += desce; // girou o celular no meio do jogo
    const larg = Math.max(W + 40, 420), base = chaoY;
    ceus = {}; cam.lua = pintarLua(Math.round(Math.min(W, H) * 0.12));
    cam.mont = pintarMontanhas(larg, Math.round(base * 0.55), '#45203f', '#5c2a48', 4, 0.62);
    cam.mont2 = pintarMontanhas(larg, Math.round(base * 0.4), '#331a36', '#46223f', 11, 0.6);
    [cam.cast, cam.jan] = pintarCastelo(larg, Math.min(base, 150), 7);
    cam.mata = pintarMata(larg, 60, 21, '#1b1226', '#30203a', 18, 40);
    cam.mata2 = pintarMata(larg, 40, 5, '#120c1a', '#241829', 10, 24);
    cam.chao = pintarChao(H - chaoY + 2); cam.casa ??= pintarCasa();
    estrelas = []; const r = sorteio(3);
    for (let i = 0; i < (W * H) / 900; i++) estrelas.push([Math.floor(r() * W), Math.floor(Math.pow(r(), 1.6) * H * 0.5), r() * 6, r() > 0.85]);
    if (!cav) reiniciar();
    cav.x = lugar(); if (cav.noChao) cav.y = chaoY;
    desenhar();
  }
  const lugar = () => Math.round(W < 220 ? W * 0.12 : Math.min(W * 0.2, 90));
  const ceu = n => (ceus[n] ??= pintarCeu(W, H, FASES[n].ceu));
  const daVez = () => FASES[(fase - 1) % FASES.length];

  function reiniciar() {
    cav = { x: lugar(), y: chaoY, v: 0, noChao: true, passo: 0, segura: false, pedido: 0, invulneravel: 0, escudo: false, ima: 0 };
    obst = []; moedas = []; poderes = []; textos = []; po = []; brilhos = []; voando = []; casa = null;
    dist = bonus = nMoedas = pts = entregas = grupo = congela = inicioFase = 0; vidas = VIDAS; fase = 1; prox = modo === 'demo' ? 70 : 150; proxPoder = 9;
    vel = modo === 'demo' ? 46 : alvo(); meta = alvo() * 15; ceuAntes = 0; mistura = 1;
  }

  // Velocidade: sobe um degrau por fase e nunca passa do que dá para enxergar a tempo nesta tela.
  function alvo() { const veja = W - lugar() - 16; return Math.min(82 + (fase - 1) * 9, 142, Math.max(74, veja / (fase < 4 ? 0.95 : 0.86))); }

  function pular() { if (modo === 'demo' || modo === 'jogo') { cav.pedido = 0.13; cav.segura = true; } }
  function soltar() { cav.segura = false; }
  function saltar() {
    cav.v = -215; cav.noChao = false; cav.pedido = 0; poeira(4);
    if (modo === 'jogo') ao('pulo');
  }
  const poeira = n => { for (let i = 0; i < n; i++) po.push({ x: cav.x + 4 + Math.random() * 8, y: chaoY - 1, vx: -10 - Math.random() * 30, vy: -Math.random() * 22, t: 0.35 }); };
  const brilhar = (a, b, n, cor = '#ffd23f') => { for (let i = 0; i < n; i++) brilhos.push({ x: a, y: b, vx: (Math.random() - 0.5) * 80, vy: -Math.random() * 75, t: 0.3 + Math.random() * 0.4, cor }); };
  const dizer = (n, a, b, cor = '#fff6d8') => textos.push({ s: `+${n}`, x: a, y: b, t: 0.9, cor });

  function semear() {
    const lista = modo === 'demo' ? FASES[0].perigos : daVez().perigos; let tipo = lista[Math.floor(Math.random() * lista.length)];
    const [w, h] = TAMANHO[tipo], o = { x: W + 12, tipo, w, h, alto: tipo === 'morcego' ? 30 : 0, f: Math.random() * 6 };
    obst.push(o); grupo++; grupos = { [grupo - 1]: grupos[grupo - 1], [grupo - 2]: grupos[grupo - 2] };
    if (tipo === 'morcego') for (let i = 0; i < 4; i++) moedas.push({ x: o.x - 18 + i * 14, y: chaoY - 13, g: grupo });      // passa por baixo
    else if (Math.random() < 0.72) for (let i = 0; i < 5; i++) {                                                                  // arco no caminho do pulo
      const k = (i - 2) / 2; moedas.push({ x: o.x + w / 2 - 5 + k * Math.max(24, vel * 0.25), y: chaoY - 46 + k * k * 18, g: grupo });
    }
    grupos[grupo] = tipo === 'morcego' ? 4 : 5;
    // distância mínima = pulo inteiro + tempo para pensar; encurta aos poucos com as fases
    const pensar = modo === 'demo' ? 1.4 : Math.max(0.34, 0.62 - fase * 0.05);
    prox = w + vel * (AR + pensar + Math.random() * Math.max(0.5, 1.05 - fase * 0.08));
    if (modo === 'jogo' && proxPoder <= 0 && !poderes.length) {
      const ops = [...(cav.escudo ? [] : ['escudo']), ...(cav.ima > 0 ? [] : ['ima']), ...(vidas < VIDAS ? ['coracao', 'coracao'] : [])];
      if (ops.length) { poderes.push({ tipo: ops[Math.floor(Math.random() * ops.length)], x: o.x + w + prox * 0.5, y: chaoY - 34 }); proxPoder = 11 + Math.random() * 6; }
    }
  }

  function bater(o) {
    o.fora = true; voando.push({ tipo: o.tipo, x: o.x, y: chaoY - o.alto - o.h, vx: 70, vy: -150, g: 0, t: 1.2 }); congela = calmo.matches ? 0 : 0.07; treme = 1;
    if (cav.escudo) { cav.escudo = false; cav.invulneravel = 1.1; brilhar(cav.x + 8, cav.y - 10, 14, '#8fc4ff'); ao('quebra'); ao('poder', null); return; }
    vidas--; ao('vidas', vidas); brilhar(cav.x + 8, cav.y - 10, 10, '#ff7a66'); navigator.vibrate?.(60);
    if (vidas > 0) { cav.invulneravel = 1.7; ao('dano'); return; }
    modo = 'fim'; cav.v = -130; cav.noChao = false; voando.push({ tipo: 'pizza', x: cav.x + 12, y: cav.y - 22, vx: 34, vy: -190, g: 0, t: 3 });
    ao('fim', { pts, moedas: nMoedas, entregas, fase });
  }

  function entregar() {
    casa.feito = true; entregas++; const valor = 50 * Math.min(fase, 10); bonus += valor; dizer(valor, casa.x + 6, chaoY - 34, '#ffd23f'); brilhar(casa.x + 12, chaoY - 14, 22); brilhar(casa.x + 12, chaoY - 14, 10, '#ff94b8');
    ceuAntes = (fase - 1) % FASES.length; fase++; mistura = 0; inicioFase = dist; meta = dist + alvo() * Math.min(22, 14 + fase); prox = vel * 1.5;
    ao('entrega', { entregas, valor, fase, nome: daVez().nome });
  }

  function passo(dt) {
    t += dt; treme = Math.max(0, treme - dt * 3); mistura = Math.min(1, mistura + dt / 2.5);
    if (congela > 0) { congela -= dt; return; }
    const anda = modo === 'demo' || modo === 'jogo';
    if (anda) {
      if (modo === 'jogo') vel += (alvo() - vel) * Math.min(1, dt * 1.2); // muda de velocidade suavemente, e só na troca de fase
      const d = vel * dt; cam.d = (cam.d || 0) + d; cav.passo += d;
      cav.pedido -= dt; cav.invulneravel -= dt; if (cav.ima > 0) { cav.ima -= dt; if (cav.ima <= 0) ao('poder', null); }
      if (modo === 'jogo') {
        dist += d; proxPoder -= dt;
        if (!casa && dist >= meta) { casa = { x: W + 24, feito: false }; prox = Infinity; }
        const pos = Math.min(1, (dist - inicioFase) / (meta - inicioFase)); ao('trajeto', casa && !casa.feito ? 1 : pos);
      }
      prox -= d; if (prox <= 0) semear();
      for (const o of obst) { o.x -= d + (o.tipo === 'gosma' ? 9 : o.tipo === 'morcego' ? 14 : 0) * dt; if (o.tipo === 'morcego') o.alto = 30 + Math.sin(t * 5 + o.f) * 3; }
      for (const m of moedas) m.x -= d; for (const p of poderes) p.x -= d;
      if (casa) { casa.x -= d; if (!casa.feito && casa.x < cav.x + 10) entregar(); if (casa.x < -70) casa = null; }
      if (modo === 'demo' && cav.noChao && obst.some(o => o.x > cav.x && o.x - cav.x < 11 + vel * 0.22)) pular();

      const meioX = cav.x + 9, meioY = cav.y - 11;
      for (const m of moedas) {
        if (cav.ima > 0 && Math.hypot(m.x + 5 - meioX, m.y + 5 - meioY) < 62) { m.x += (meioX - 5 - m.x) * dt * 11; m.y += (meioY - 5 - m.y) * dt * 11; }
        if (Math.abs(m.x + 5 - meioX) < 12 && Math.abs(m.y + 5 - meioY) < 15) {
          m.ok = true; nMoedas++; bonus += 10; brilhar(m.x + 5, m.y + 5, 5);
          if (modo === 'jogo') { if (--grupos[m.g] === 0) { bonus += 25; dizer(25, meioX, meioY - 18, '#ffd23f'); ao('arco'); } else ao('moeda'); }
        }
      }
      for (const p of poderes) if (Math.abs(p.x + 6 - meioX) < 14 && Math.abs(p.y + 6 - meioY) < 17) {
        p.ok = true; brilhar(p.x + 6, p.y + 6, 12, p.tipo === 'coracao' ? '#ff7a66' : '#8fc4ff');
        if (p.tipo === 'coracao') { vidas = Math.min(VIDAS, vidas + 1); ao('vidas', vidas); ao('vida'); } else { if (p.tipo === 'escudo') cav.escudo = true; else cav.ima = 8; ao(p.tipo); ao('poder', p.tipo); }
      }
      if (modo === 'jogo' && cav.invulneravel <= 0) {
        const o = obst.find(q => !q.fora && q.x + 3 < cav.x + 14 && q.x + q.w - 3 > cav.x + 4 && cav.y > chaoY - q.alto - q.h + 3 && cav.y - 17 < chaoY - q.alto - 2); if (o) bater(o);
      }
      obst = obst.filter(o => !o.fora && o.x > -30); moedas = moedas.filter(m => !m.ok && m.x > -14); poderes = poderes.filter(p => !p.ok && p.x > -16);
      if (modo === 'jogo') { const n = Math.floor(dist / 12) + bonus; if (n !== pts) { pts = n; ao('pontos', { pts, moedas: nMoedas }); } }
    }
    if (anda && cav.noChao && cav.pedido > 0) saltar();
    if (!cav.noChao) { // segurar o toque pula mais alto; soltar corta o pulo
      const sobe = cav.v < 0; cav.v += (modo === 'fim' ? 620 : sobe ? (cav.segura || modo === 'demo' ? 560 : 1500) : 760) * dt; cav.y += cav.v * dt;
      if (cav.y >= chaoY) { cav.y = chaoY; cav.noChao = true; cav.v = 0; poeira(modo === 'fim' ? 8 : 3); }
    }
    for (const v of voando) { v.vy += 520 * dt; v.x += v.vx * dt; v.y += v.vy * dt; v.g += dt * 9; v.t -= dt; if (v.tipo === 'pizza' && v.y > chaoY - 10) { v.y = chaoY - 10; v.vy *= -0.35; v.vx *= 0.6; v.g = 0; } } voando = voando.filter(v => v.t > 0 && v.y < H + 20);
    for (const b of brilhos) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 160 * dt; b.t -= dt; } brilhos = brilhos.filter(b => b.t > 0);
    for (const p of po) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.t -= dt; } po = po.filter(p => p.t > 0);
    for (const s of textos) { s.y -= 22 * dt; s.t -= dt; } textos = textos.filter(s => s.t > 0);
    tempo(dt, anda ? vel : 0);
  }

  function tempo(dt, v) { // brasas, vaga-lumes ou neve
    const tipo = daVez().clima, max = tipo === 'neve' ? 46 : 26;
    if (clima.length < max && Math.random() < dt * (tipo === 'neve' ? 26 : 18)) clima.push(tipo === 'neve' ? { tipo, x: Math.random() * W * 1.3, y: -2, v: -(14 + Math.random() * 20), f: Math.random() * 6, t: 14 }
      : tipo === 'vagalume' ? { tipo, x: Math.random() * W * 1.2, y: chaoY - 6 - Math.random() * 46, v: (Math.random() - 0.5) * 6, f: Math.random() * 6, t: 3 + Math.random() * 4 } : { tipo, x: Math.random() * W, y: chaoY + 4, v: 8 + Math.random() * 16, f: Math.random() * 6, t: 3 + Math.random() * 4 });
    for (const f of clima) { f.y -= f.v * dt; f.x += Math.sin(t * 2 + f.f) * 6 * dt - v * 0.25 * dt; f.t -= dt; }
    clima = clima.filter(f => f.t > 0 && f.x > -2 && f.y < chaoY + 5);
  }

  const faixa = (im, y, fator) => { const o = -Math.floor(((cam.d || 0) * fator) % im.width); for (let i = o; i < W; i += im.width) x.drawImage(im, i, y); return o; };
  const numero = (s, a, b, cor) => { x.fillStyle = '#1a1018'; for (const [dx, dy] of [[1, 1], [0, 0]]) { if (!dx) x.fillStyle = cor; [...s].forEach((c, i) => GLIFO[c].forEach((l, j) => { for (let k = 0; k < 3; k++) if (l & (4 >> k)) x.fillRect(Math.round(a) + i * 4 + k + dx, Math.round(b) + j + dy, 1, 1); })); } };
  const figura = (tipo, a, b) => {
    if (tipo === 'pilha') { const s = tela('barril'); x.drawImage(s, a, b + 12); x.drawImage(s, a + 1, b - 1); }
    else if (tipo === 'espinhos') { const s = tela('espinho'); x.drawImage(s, a, b); x.drawImage(s, a + 13, b); }
    else x.drawImage(tela(tipo === 'gosma' ? 'gosma' + (1 + (Math.floor(t * 4) % 2)) : tipo === 'morcego' ? 'morcego' + (1 + (Math.floor(t * 9) % 2)) : tipo), a, b);
  };

  function desenhar() {
    if (!W) return;
    x.setTransform(1, 0, 0, 1, treme && !calmo.matches ? Math.round((Math.random() - 0.5) * 5 * treme) : 0, 0);
    const agora = (fase - 1) % FASES.length;
    if (mistura < 1) { x.drawImage(ceu(ceuAntes), 0, 0); x.globalAlpha = mistura; x.drawImage(ceu(agora), 0, 0); x.globalAlpha = 1; } else x.drawImage(ceu(agora), 0, 0);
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
    if (casa) {
      const a = Math.round(casa.x); x.drawImage(cam.casa, a, chaoY - 57); const pulo = casa.feito ? Math.abs(Math.round(Math.sin(t * 9) * 4)) : 0, fx = a + 10, fy = chaoY - 15 - pulo;
      if (casa.feito) { x.fillStyle = '#f6dfa4'; x.fillRect(fx + 1, fy, 1, 7); x.fillRect(fx + 10, fy, 1, 7); x.drawImage(tela('pizza'), fx, fy - 13, 12, 12); }
      x.drawImage(tela('fregues'), fx, fy);
    }
    faixa(cam.chao, chaoY, 1);
    for (const m of moedas) x.drawImage(tela(['moeda1', 'moeda2', 'moeda3', 'moeda2'][Math.floor(t * 8 + m.x * 0.02) % 4]), Math.round(m.x), Math.round(m.y));
    for (const p of poderes) {
      const py = Math.round(p.y + Math.sin(t * 4) * 2), pxx = Math.round(p.x); x.globalAlpha = 0.16 + Math.sin(t * 6) * 0.06; x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(pxx + 6, py + 6, 12, 0, 7); x.fill(); x.globalAlpha = 1;
      x.drawImage(tela(p.tipo), pxx, py);
    }
    for (const ob of obst) figura(ob.tipo, Math.round(ob.x), chaoY - Math.round(ob.alto) - (ob.tipo === 'pilha' ? 25 : ob.tipo === 'morcego' ? 9 : tela(ob.tipo === 'gosma' ? 'gosma1' : ob.tipo === 'espinhos' ? 'espinho' : ob.tipo).height - 1));
    for (const p of po) { x.fillStyle = p.t > 0.2 ? '#94695a' : '#6b4a46'; x.fillRect(Math.round(p.x), Math.round(p.y), 2, 1); }
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(cav.x + 2, chaoY + 1, 13, 2);
    const fr = cav.noChao ? 'perna' + (1 + (Math.floor(cav.passo / 7) % 4)) : 'pernaPulo', sobe = cav.noChao && Math.floor(cav.passo / 7) % 2 ? 1 : 0, Y = Math.round(cav.y) - 21;
    if (modo === 'fim') { x.save(); x.translate(cav.x + 10, Math.round(cav.y) - 9); x.rotate(cav.noChao ? -1.45 : -0.7); x.drawImage(tela('corpo'), -10, -12); x.drawImage(tela('pernaPulo'), -10, 5); x.restore(); }
    else if (cav.invulneravel <= 0 || Math.floor(t * 14) % 2) { x.drawImage(tela(fr), cav.x, Y + 17); x.drawImage(tela('corpo'), cav.x, Y + sobe); }
    if (cav.escudo) { x.strokeStyle = '#8fc4ff'; x.globalAlpha = 0.55 + Math.sin(t * 7) * 0.25; x.beginPath(); x.arc(cav.x + 10, Y + 11, 17, 0, 7); x.stroke(); x.globalAlpha = 0.12; x.fillStyle = '#8fc4ff'; x.fill(); x.globalAlpha = 1; }
    if (cav.ima > 0 && (cav.ima > 2 || Math.floor(t * 8) % 2)) x.drawImage(tela('ima'), cav.x + 4, Y - 15);
    for (const v of voando) { x.save(); x.translate(Math.round(v.x + 7), Math.round(v.y + 7)); x.rotate(v.g); figura(v.tipo, -7, -7); x.restore(); }
    for (const b of brilhos) { x.fillStyle = b.t > 0.35 ? '#fff6d8' : b.cor; x.fillRect(Math.round(b.x), Math.round(b.y), 1, 1); }
    for (const f of clima) {
      if (f.tipo === 'vagalume') { if (Math.sin(t * 5 + f.f) > -0.2) { x.fillStyle = '#c8f27a'; x.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); } }
      else { x.fillStyle = f.tipo === 'neve' ? '#eef6f4' : f.t > 2 ? '#ffb347' : '#e2572b'; x.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); }
    }
    for (const s of textos) numero(s.s, s.x - s.s.length * 2, s.y, s.cor);
  }

  // Um motor só: o pedido de quadro é guardado e cancelado, então trocar de aba nunca liga dois ao mesmo tempo.
  function quadro(agora) {
    quadroId = requestAnimationFrame(quadro);
    sobra += Math.min(0.1, ultimo ? (agora - ultimo) / 1000 : 0); ultimo = agora;
    for (; sobra >= PASSO; sobra -= PASSO) passo(PASSO);
    desenhar();
  }
  function avaliar() {
    if (document.hidden && modo === 'jogo') pausar();
    const deve = vis && !document.hidden && modo !== 'pausa' && (!calmo.matches || modo !== 'demo');
    if (deve && !quadroId) { ultimo = sobra = 0; quadroId = requestAnimationFrame(quadro); }
    if (!deve && quadroId) { cancelAnimationFrame(quadroId); quadroId = 0; }
    if (!deve) desenhar();
  }
  function pausar() { if (modo !== 'jogo') return; modo = 'pausa'; cav.segura = false; ao('pausa'); avaliar(); }

  new ResizeObserver(medir).observe(canvas);
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; avaliar(); }).observe(canvas);
  document.addEventListener('visibilitychange', avaliar); calmo.addEventListener('change', avaliar);
  medir(); for (let i = 0; i < 960 && W; i++) passo(PASSO); avaliar(); desenhar();

  return {
    pular, soltar, pausar,
    continuar() { if (modo !== 'pausa') return; modo = 'jogo'; cav.invulneravel = 1.2; avaliar(); },
    jogar() { modo = 'jogo'; reiniciar(); ao('pontos', { pts: 0, moedas: 0 }); ao('vidas', vidas); ao('poder', null); ao('fase', { fase, nome: daVez().nome }); avaliar(); },
    parar() { modo = 'demo'; reiniciar(); avaliar(); },
    get modo() { return modo; },
  };
}
