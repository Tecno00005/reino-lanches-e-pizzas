// Sons do site. Navegando, toca a música da taverna. No jogo ela para e entram a trilha de fliperama e os efeitos.
// Começa ligado. Como os navegadores só liberam áudio depois de um toque, quem dá a largada é o botão do portão (portao.js).

const CHAVE = 'reino.musica', ARQUIVO = 'assets/som/taverna.mp3';
const INICIO = 0.5, VOLTA = 2688000 / 44100; // trecho exato que se repete (o arquivo tem sobra dos dois lados)
const VOLUME = 0.42, AMOSTRA = 170e3; // com este tanto de bytes (uns 12 s) já dá para começar, enquanto o resto chega
const ABAFADO = 900, ABERTO = 20000; // filtro da música: do lado de fora do castelo e do lado de dentro

const guardado = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
let ligado = guardado() !== '0', modo = 'site'; // site | jogo | quieto (pausa e fim de jogo: só efeitos)
let ctx, mestre, porta, baixando, taverna, parcial, toca, posicao = 0, dormir, fora = false;

function abrir() {
  if (!ctx) {
    const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // iPhone: não corta a música que a pessoa já ouve
    ctx = new Audio(); mestre = ctx.createGain(); mestre.gain.value = 0; mestre.connect(ctx.destination);
    porta = ctx.createBiquadFilter(); porta.type = 'lowpass'; porta.Q.value = 0.4; porta.frequency.value = fora ? ABAFADO : ABERTO; porta.connect(mestre);
  }
  acertar();
}

function baixar() {
  baixando ??= (async () => {
    const r = await fetch(ARQUIVO); if (!r.ok) throw new Error(r.status);
    const leitor = r.body.getReader(), partes = []; let tam = 0, provou = false;
    for (;;) {
      const { done, value } = await leitor.read(); if (done) break; partes.push(value); tam += value.length;
      if (!provou && tam >= AMOSTRA) { provou = true; decodificar(partes).then(b => { if (!taverna) { taverna = b; parcial = true; acertar(); } }, () => {}); }
    }
    const b = await decodificar(partes); taverna = b; if (parcial) { parcial = false; emendar(); } acertar();
  })().catch(() => { baixando = undefined; }); // sem rede: tenta de novo no próximo toque
}
const decodificar = async partes => ctx.decodeAudioData(await new Blob(partes).arrayBuffer());

// toca a partir de um ponto da música, com entrada rápida só para não estalar
function fonteEm(t, ponto, g) {
  const fonte = ctx.createBufferSource(), x = ctx.createGain(); fonte.buffer = taverna;
  if (!parcial) { fonte.loop = true; fonte.loopStart = INICIO; fonte.loopEnd = INICIO + VOLTA; }
  x.gain.setValueAtTime(0, t); x.gain.linearRampToValueAtTime(1, t + 0.04); fonte.connect(x).connect(g); fonte.start(t, INICIO + ponto); return { fonte, x };
}
function entrarTaverna() {
  if (toca) return; if (!taverna) return baixar();
  if (parcial && INICIO + posicao > taverna.duration - 1) return; // o pedaço que chegou já passou: espera a música inteira
  const g = ctx.createGain(), t = ctx.currentTime;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(VOLUME, t + (fora ? 0.35 : 1.1)); g.connect(porta);
  toca = { ...fonteEm(t, posicao, g), g, desde: t - posicao };
}
// a música inteira chegou: troca o pedaço por ela no mesmo ponto, sem dar para perceber
function emendar() {
  if (!toca) return; const t = ctx.currentTime + 0.06, velha = toca;
  Object.assign(toca = { ...velha }, fonteEm(t, (t - velha.desde) % VOLTA, velha.g));
  velha.x.gain.setValueAtTime(1, t); velha.x.gain.linearRampToValueAtTime(0, t + 0.04); velha.fonte.stop(t + 0.1);
}
function sairTaverna() {
  if (!toca) return; const t = ctx.currentTime;
  posicao = (t - toca.desde) % VOLTA; // volta de onde parou
  toca.g.gain.cancelScheduledValues(t); toca.g.gain.setTargetAtTime(0, t, 0.09); toca.fonte.stop(t + 0.6); toca = null;
}

// põe tudo no estado certo para: som ligado ou não, aba visível ou não, site ou jogo
function acertar() {
  if (!ctx) return; clearTimeout(dormir);
  const t = ctx.currentTime;
  if (!ligado || document.hidden) {
    pararTrilha(); mestre.gain.cancelScheduledValues(t); mestre.gain.setTargetAtTime(0, t, 0.05);
    if (document.hidden) ctx.suspend(); else dormir = setTimeout(() => { if (!ligado || document.hidden) ctx.suspend(); }, 350);
    return;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  mestre.gain.cancelScheduledValues(t); mestre.gain.setTargetAtTime(1, t, 0.04);
  if (modo === 'site') { pararTrilha(); entrarTaverna(); } else { sairTaverna(); if (modo === 'jogo') tocarTrilha(); else pararTrilha(); }
}

// ---------- efeitos do jogo ----------
const nota = (f, ini, dur, tipo = 'square', vol = 0.05, ate) => {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + ini;
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(mestre); o.start(t); o.stop(t + dur);
};
const escala = (notas, passo, dur, tipo, vol) => notas.forEach((f, i) => nota(f, i * passo, dur, tipo, vol));
const EFEITOS = {
  moeda: () => { nota(988, 0, 0.07); nota(1319, 0.07, 0.24); },
  arco: () => escala([1047, 1319, 1568, 2093], 0.06, 0.14, 'square', 0.04),
  pulo: () => nota(260, 0, 0.16, 'square', 0.04, 620),
  dano: () => { nota(320, 0, 0.3, 'sawtooth', 0.09, 70); chiado(ctx.currentTime, 0.16, 0.12, 900); },
  escudo: () => escala([392, 523, 784], 0.07, 0.2, 'triangle', 0.12),
  quebra: () => { chiado(ctx.currentTime, 0.2, 0.14, 2600); nota(700, 0, 0.22, 'triangle', 0.1, 180); },
  ima: () => { nota(330, 0, 0.12, 'triangle', 0.11, 660); nota(440, 0.12, 0.2, 'triangle', 0.11, 880); },
  vida: () => escala([659, 784, 1319, 1047, 1175, 1568], 0.08, 0.14, 'square', 0.045),
  entrega: () => [523, 523, 523, 698, 880].forEach((f, i) => nota(f, [0, 0.1, 0.2, 0.32, 0.5][i], i === 4 ? 0.5 : 0.12, 'square', 0.06)),
  fim: () => escala([392, 330, 262, 196], 0.14, 0.2, 'triangle', 0.14),
  recorde: () => escala([523, 659, 784, 1047, 784, 1047, 1319], 0.1, 0.2, 'square', 0.05),
};
export function tocar(n) { if (ligado && modo !== 'site' && ctx?.state === 'running') EFEITOS[n]?.(); }

let ruido;
function chiado(t, dur, vol, freq) {
  if (!ruido) { ruido = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = ruido; f.type = 'highpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(mestre); s.start(t, 0, dur);
}

// ---------- trilha do jogo: a mesma jiga da taverna, em 8 bits ----------
const JIGA = ['d2 A d e f', 'e2 c c2 e', 'd2 A F2 A', 'G2 E C2 E', 'D2 F A2 d', 'c2 e g2 e', 'f e d c2 e', 'd3 d2 A', 'd2 A d e f', 'e2 c c2 e', 'd2 A F2 A', 'G2 E C2 E', 'D2 F A2 d', 'c2 e g2 e', 'f e d c B c', 'd3 d2 e',
  'a2 f f g a', 'g2 e e f g', 'f2 d d e f', 'e2 c A2 c', 'B2 d g2 d', 'c2 e g2 e', 'f e d c B c', 'd2 A d2 e', 'a2 f f g a', 'g2 e e f g', 'f2 d d e f', 'e2 c A2 c', 'B2 d g2 d', 'c2 e g2 e', 'f g f e d c', 'd3 d3'];
const BAIXO = 'D C D C D C A D D C D C D C A D F C D A G C A D F C D A G C A D'.split(' ');
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, GRAVE = { C: 48, D: 50, F: 41, G: 43, A: 45 };
const PARTITURA = JIGA.map(c => { const col = Array(6).fill(null); let p = 0; for (const n of c.split(' ')) { const d = +n.slice(1) || 1, l = n[0]; col[p] = [(l === l.toLowerCase() ? 72 : 60) + SEMI[l.toUpperCase()], d]; p += d; } return col; });
const hz = m => 440 * 2 ** ((m - 69) / 12);
let relogio, colcheia, proxima, fase = 1, bus, pulso;

function agendar() {
  const d = 20 / Math.min(168, 128 + fase * 6), tom = Math.min(5, fase - 1); // a cada fase, um pouco mais rápida e mais aguda
  while (proxima < ctx.currentTime + 0.2) {
    const c = Math.floor(colcheia / 6) % 32, p = colcheia % 6, n = PARTITURA[c][p], t = proxima;
    const voz = (m, dur, vol, onda) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); if (onda) o.type = onda; else o.setPeriodicWave(pulso);
      o.frequency.value = hz(m + tom); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
    };
    if (n) { voz(n[0], n[1] * d * 0.9, 0.05); if (c >= 16) voz(n[0] - 12, n[1] * d * 0.9, 0.018); }
    if (p === 0 || p === 3) voz(GRAVE[BAIXO[c]] + (p ? 12 : 0), d * 1.7, 0.1, 'triangle');
    if (p === 2 || p === 5) voz(GRAVE[BAIXO[c]] + 19, d * 0.5, 0.02);
    if (p === 0) nota(140, t - ctx.currentTime, 0.1, 'triangle', 0.14, 48); else chiado(t, p === 3 ? 0.07 : 0.025, p === 3 ? 0.035 : 0.014, p === 3 ? 1800 : 6000);
    colcheia++; proxima += d;
  }
}
function tocarTrilha() {
  if (relogio) return;
  if (!pulso) { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * 0.25); pulso = ctx.createPeriodicWave(re, im); }
  bus = ctx.createGain(); bus.gain.value = 0.8; bus.connect(mestre); colcheia = 0; proxima = ctx.currentTime + 0.35; relogio = setInterval(agendar, 50);
}
function pararTrilha() { if (!relogio) return; clearInterval(relogio); relogio = 0; const b = bus; b.gain.setTargetAtTime(0, ctx.currentTime, 0.03); setTimeout(() => b.disconnect(), 400); }

// ---------- para o site usar ----------
export const somLigado = () => ligado;
export const faseSom = f => { fase = f; };
export function modoSom(m) { modo = m; if (ligado && m !== 'site') abrir(); else acertar(); }
export function alternarSom() {
  const calado = ctx?.state !== 'running'; // ligado, mas o navegador ainda não deixou tocar: o primeiro toque no ícone começa a música
  if (!(ligado && calado)) ligado = !ligado;
  try { localStorage.setItem(CHAVE, ligado ? '1' : '0'); } catch { /* navegação privada */ }
  if (ligado) abrir(); else acertar();
  return ligado;
}

// ---------- portão do castelo ----------
// Chamada dentro do toque: libera o som, começa a música abafada e faz os barulhos da ponte (baque em 1,05 s) e da grade (até 1,7 s).
export function entrarNoCastelo(quer, animado) {
  if (quer !== ligado) { ligado = quer; try { localStorage.setItem(CHAVE, ligado ? '1' : '0'); } catch { /* navegação privada */ } }
  if (!ligado) { fora = false; if (porta) porta.frequency.value = ABERTO; return acertar(); }
  abrir(); if (!ctx) return;
  const t = ctx.currentTime, f = porta.frequency; f.cancelScheduledValues(t);
  if (!animado) { fora = false; f.setValueAtTime(ABERTO, t); return; }
  f.setValueAtTime(ABAFADO, t); f.setValueAtTime(ABAFADO, t + 0.95); f.exponentialRampToValueAtTime(3200, t + 1.7); f.exponentialRampToValueAtTime(ABERTO, t + 2.6);
  for (let i = 0; i < 11; i++) elo(0.12 + 0.86 * (i / 11) ** 0.62, 0.03 + i * 0.002); // correntes cada vez mais rápidas
  nota(96, 1.05, 0.42, 'triangle', 0.36, 34); nota(150, 1.05, 0.16, 'sine', 0.2, 50); chiado(t + 1.05, 0.22, 0.1, 500); // a ponte bate no chão
  for (let i = 0; i < 9; i++) elo(1.16 + i * 0.062, 0.026, 1.25); // a grade sobe
}
function elo(ini, vol, tom = 1) { nota((1500 + Math.random() * 500) * tom, ini, 0.05, 'square', vol * 0.35); nota(2730 * tom, ini, 0.07, 'triangle', vol); chiado(ctx.currentTime + ini, 0.035, vol, 3000); }
// já dentro do castelo: a música fica limpa de vez, mesmo que a pessoa tenha pulado a animação
export function abrirSom() { fora = false; if (porta) { const t = ctx.currentTime; porta.frequency.cancelScheduledValues(t); porta.frequency.setTargetAtTime(ABERTO, t, 0.12); } }

export function prepararSom(noPortao) {
  fora = !!noPortao;
  const liberar = e => { if (!fora && ligado && ctx?.state !== 'running' && !e.target.closest?.('#som')) abrir(); };
  for (const g of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(g, liberar, { passive: true, capture: true });
  document.addEventListener('visibilitychange', acertar);
  if (!ligado || navigator.connection?.saveData) return; // com economia de dados, a música só baixa no primeiro toque
  const cedo = () => { if (ligado) abrir(); }; // deixa a música pronta e já toca se o navegador permitir
  if (fora) cedo(); else if (document.readyState === 'complete') setTimeout(cedo, 800); else addEventListener('load', () => setTimeout(cedo, 800));
}
