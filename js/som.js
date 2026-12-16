// Efeitos sonoros de fliperama gerados na hora. Começam desligados; o visitante liga no botão do topo.
let ctx, ligado = localStorage.getItem('reino.som') === '1';
const nota = (f, ini, dur, tipo = 'square', vol = 0.05, ate) => {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + ini;
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
};
const EFEITOS = {
  clique: () => nota(520, 0, 0.05),
  moeda: () => { nota(988, 0, 0.07); nota(1319, 0.07, 0.28); },
  pulo: () => nota(260, 0, 0.16, 'square', 0.04, 620),
  fim: () => [392, 330, 262, 196].forEach((f, i) => nota(f, i * 0.13, 0.16, 'triangle', 0.09)),
  fanfarra: () => [523, 523, 523, 698, 880].forEach((f, i) => nota(f, [0, 0.1, 0.2, 0.32, 0.5][i], i === 4 ? 0.5 : 0.12, 'square', 0.05)),
  giro: () => nota(300 + Math.random() * 200, 0, 0.03, 'square', 0.025),
};
export function tocar(n) { if (!ligado) return; try { ctx ??= new AudioContext(); ctx.resume(); EFEITOS[n]?.(); } catch { /* sem áudio neste aparelho */ } }
export const somLigado = () => ligado;
export function alternarSom() { ligado = !ligado; localStorage.setItem('reino.som', ligado ? '1' : '0'); tocar('moeda'); return ligado; }
