"""Compõe e grava a música de taverna do site (um WAV, depois convertido em assets/som/taverna.mp3).

Melodia e arranjo originais, feitos para o Reino Lanches e Pizzas. Tudo é sintetizado aqui:
não há gravação, amostra nem melodia de terceiros.
Uso: python ferramentas/musica.py saida.wav   (precisa de numpy)
"""
import sys, wave
import numpy as np

SR = 44100
BPM = 126                     # pulsos por minuto; cada compasso de 6/8 tem dois pulsos
PULSO = 60 / BPM
COMPASSO = 2 * PULSO
rng = np.random.default_rng(1427)

# ---------- partitura: nota + duração em colcheias; minúscula = oitava de cima; z = pausa ----------
A = ["d2 A d e f", "e2 c c2 e", "d2 A F2 A", "G2 E C2 E", "D2 F A2 d", "c2 e g2 e", "f e d c2 e", "d3 d2 A"]
A2 = A[:6] + ["f e d c B c", "d3 d2 e"]
B = ["a2 f f g a", "g2 e e f g", "f2 d d e f", "e2 c A2 c", "B2 d g2 d", "c2 e g2 e", "f e d c B c", "d2 A d2 e"]
B2 = B[:6] + ["f g f e d c", "d3 d3"]
C = ["A3 d3", "f2 e d3", "G3 c3", "e2 d c3", "F3 A3", "B2 c d2 B", "A2 B c2 A", "d3 z3"]
C2 = C[:7] + ["d2 e f g a"]
AC_A = ["Dm", "C", "Dm", "C", "Dm", "C", "Am", "Dm"]
AC_B = ["F", "C", "Dm", "Am", "G", "C", "Am", "Dm"]
AC_C = ["Dm", "Dm", "C", "C", "F", "G", "Am", "Dm"]
FORMA = [  # (melodia, acordes, quem toca)
    (A, AC_A, {"alaude", "base", "tambor"}),
    (A2, AC_A, {"alaude", "flauta", "base", "tambor", "guizo"}),
    (B, AC_B, {"flauta", "alaude", "base", "tambor", "guizo", "palmas"}),
    (B2, AC_B, {"flauta", "viela", "base", "tambor", "guizo", "palmas"}),
    (C, AC_C, {"alaude", "base", "bordao"}),
    (C2, AC_C, {"alaude", "flauta2", "base", "bordao", "tambor"}),
    (A2, AC_A, {"flauta", "alaude", "viela", "terca", "base", "tambor", "guizo", "palmas"}),
    (B2, AC_B, {"flauta", "alaude", "viela", "terca", "base", "tambor", "guizo", "palmas", "bordao"}),
]
N = int(round(sum(len(m) for m, _, _ in FORMA) * COMPASSO * SR))   # tamanho exato da volta

SEMI = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def midi(n):
    return (72 if n.islower() else 60) + SEMI[n.upper()]


def freq(m):
    return 440 * 2 ** ((m - 69) / 12)


def segunda_voz(m, acorde):
    """Nota do acorde logo abaixo da melodia, pelo menos uma terça menor distante."""
    classes = {a % 12 for a in acorde}
    return next(k for k in range(m - 3, m - 12, -1) if k % 12 in classes)


def ler(compasso):
    """Devolve [(colcheia inicial, duração, nota)]."""
    sai, pos = [], 0
    for t in compasso.split():
        d = int(t[1:] or 1)
        if t[0] != "z":
            sai.append((pos, d, t[0]))
        pos += d
    assert pos == 6, compasso
    return sai


def tempo(comp, col):
    """Colcheia -> segundos, com o balanço típico da jiga (primeira longa, segunda curta)."""
    p, r = divmod(col, 3)
    return comp * COMPASSO + (p + [0, .365, .672][r]) * PULSO


class Pista:
    def __init__(self):
        self.m = np.zeros(N)

    def por(self, som, t, vol=1.0):
        """Soma em anel: o que passa do fim volta no começo, e por isso a volta não tem emenda."""
        i = int(round((t + rng.normal(0, .0035)) * SR)) % N
        idx = (i + np.arange(len(som))) % N
        np.add.at(self.m, idx, som * vol)


def filtro(x, baixo=None, alto=None, ordem=2):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    if baixo:
        X *= 1 / np.sqrt(1 + (f / baixo) ** (2 * ordem))
    if alto:
        X *= 1 / np.sqrt(1 + (alto / np.maximum(f, 1e-3)) ** (2 * ordem))
    return np.fft.irfft(X, len(x))


_cordas = {}


def corda(m, dur, brilho=.5, fechado=False):
    """Corda dedilhada (Karplus-Strong) com par de cordas levemente desafinadas, como no alaúde."""
    ch = (m, round(dur, 2), brilho, fechado)
    if ch not in _cordas:
        f = freq(m)
        n = int((dur + .9) * SR)
        som = np.zeros(n)
        for cents, g in ((-1.8, .6), (2.2, .5)):
            alvo = f * 2 ** (cents / 1200)
            P = int(SR / alvo)
            real = SR / (P + .5)
            m2 = int(n * alvo / real) + P + 4
            exc = rng.uniform(-1, 1, P)
            k = max(1, int((1 - brilho) * 7))
            exc = np.convolve(np.r_[exc, exc], np.ones(k) / k, "same")[:P]
            exc -= exc.mean()
            q = max(1, int(P * .17))                       # ponto em que o dedo belisca
            exc = exc - .85 * np.roll(exc, q)
            y = np.zeros(m2 + P)
            y[:P] = exc
            perda = 10 ** (-3 / (max(.5, 2.6 - (m - 50) * .035) * alvo)) if not fechado else 10 ** (-3 / (.22 * alvo))
            for a in range(P, m2, P):
                b = min(a + P, m2)
                ant = y[a - P:b - P]
                ant1 = np.r_[y[a - P - 1] if a > P else 0, ant[:-1]]
                y[a:b] = perda * .5 * (ant + ant1)
            som += g * np.interp(np.arange(n) * alvo / real, np.arange(m2), y[:m2])
        at = int(.0015 * SR)
        som[:at] *= np.linspace(0, 1, at)
        fim = int(dur * SR)
        cauda = np.ones(n)
        cauda[fim:] = np.exp(-np.arange(n - fim) / (.13 * SR))
        som *= cauda
        som /= np.sqrt(np.mean(som[:int(.12 * SR)] ** 2)) + 1e-9
        _cordas[ch] = som * .12
    return _cordas[ch]


def flauta(m, dur, enfeite=None):
    """Flauta doce: poucos harmônicos, sopro no ataque e vibrato que entra devagar."""
    n = int((dur + .09) * SR)
    t = np.arange(n) / SR
    alvo = np.full(n, freq(m))
    if enfeite:
        alvo[: int(.05 * SR)] = freq(enfeite)
        alvo = np.convolve(np.r_[np.full(400, alvo[0]), alvo, np.full(400, alvo[-1])], np.ones(400) / 400, "same")[400:-400]
    vib = np.clip((t - .16) / .25, 0, 1)
    alvo = alvo * (1 + .0045 * vib * np.sin(2 * np.pi * 5.3 * t + rng.uniform(0, 6)) - .012 * np.exp(-t / .018))
    fase = 2 * np.pi * np.cumsum(alvo) / SR
    ar = 1 - np.exp(-t / .016)
    som = np.sin(fase) + .16 * ar * np.sin(2 * fase + .4) + .10 * ar * np.sin(3 * fase + 1) + .025 * np.sin(5 * fase)
    env = np.minimum(1, t / .022) * np.clip((dur + .06 - t) / .055, 0, 1) * (1 - .12 * np.clip(t / dur, 0, 1)) * (1 + .05 * vib * np.sin(2 * np.pi * 5.3 * t))
    sopro = filtro(rng.normal(0, 1, n), baixo=5200, alto=1300) * (.045 + .30 * np.exp(-t / .02))
    return (som + sopro) * env * .11


def viela(m, dur):
    """Viela de arco: serra com caixa de madeira, uma oitava abaixo da flauta."""
    n = int((dur + .12) * SR)
    t = np.arange(n) / SR
    vib = np.clip((t - .12) / .2, 0, 1)
    f = freq(m) * (1 + .005 * vib * np.sin(2 * np.pi * 5.8 * t + rng.uniform(0, 6)))
    fase = 2 * np.pi * np.cumsum(f) / SR
    som = np.zeros(n)
    for h in range(1, 22):
        fh = freq(m) * h
        if fh > 9000:
            break
        caixa = sum(g * np.exp(-((fh - c) / l) ** 2) for c, l, g in ((290, 120, .9), (460, 140, .8), (900, 320, .55), (2300, 900, .42)))
        som += (caixa + .10) / h ** .85 * np.sin(h * fase + h * .7)
    env = np.minimum(1, t / .045) ** .8 * np.clip((dur + .07 - t) / .07, 0, 1) * (.88 + .12 * np.exp(-t / .1))
    return som * env * .075


def tambor(forte):
    n = int(.42 * SR)
    t = np.arange(n) / SR
    f = 66 + 62 * np.exp(-t / .028)
    corpo = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .13)
    pele = .32 * np.sin(2 * np.pi * 182 * t) * np.exp(-t / .05)
    tapa = filtro(rng.normal(0, 1, n), baixo=1500, alto=220) * np.exp(-t / .011) * .9
    return (corpo + pele + tapa) * .5 * forte


def borda(forte):
    n = int(.11 * SR)
    t = np.arange(n) / SR
    som = np.sin(2 * np.pi * 410 * t) * np.exp(-t / .018) * .5 + filtro(rng.normal(0, 1, n), baixo=3800, alto=700) * np.exp(-t / .013)
    return som * .22 * forte


def guizo(forte, longo=False):
    n = int((.16 if longo else .075) * SR)
    t = np.arange(n) / SR
    som = filtro(rng.normal(0, 1, n), alto=6200, baixo=13500) * np.exp(-t / (.05 if longo else .02))
    for f in (6870, 8130, 9410, 10350):
        som += .16 * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t / .035)
    return som * np.minimum(1, t / .002) * .07 * forte


def palma():
    n = int(.14 * SR)
    som = np.zeros(n)
    for _ in range(6):                                     # várias mãos, nunca juntas de verdade
        a = int(abs(rng.normal(0, .009)) * SR)
        t = np.arange(n - a) / SR
        som[a:] += filtro(rng.normal(0, 1, n - a), baixo=2600, alto=820) * np.exp(-t / .012) * rng.uniform(.5, 1)
    return som * .10


def caneco(f0):
    n = int(.5 * SR)
    t = np.arange(n) / SR
    som = sum(g * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t / d) for r, g, d in ((1, 1, .09), (2.32, .7, .06), (4.25, .5, .035), (6.63, .3, .02)))
    return som * .05


NOTAS = {"Dm": (50, [57, 62, 65]), "C": (48, [55, 60, 64]), "Am": (45, [57, 60, 64]), "F": (53, [57, 60, 65]), "G": (43, [55, 59, 62])}
pistas = {k: Pista() for k in ("alaude", "flauta", "viela", "base", "baixo", "tambor", "borda", "guizo", "palmas", "bordao", "salao")}

comp = 0
for melodia, acordes, quem in FORMA:
    for i, (cm, ac) in enumerate(zip(melodia, acordes)):
        for pos, dur, n in ler(cm):
            t = tempo(comp, pos)
            seg = tempo(comp, pos + dur) - t if pos + dur < 6 else (comp + 1) * COMPASSO - t
            acento = 1.12 if pos == 0 else 1.04 if pos == 3 else .9
            m = midi(n)
            if "alaude" in quem:
                pistas["alaude"].por(corda(m, seg * 1.1, .62), t, acento * rng.uniform(.9, 1.06))
            if "flauta" in quem or "flauta2" in quem:
                enf = m + 2 if dur >= 2 and pos in (0, 3) and rng.random() < .38 else None
                pistas["flauta"].por(flauta(m + (0 if "flauta" in quem else 12), seg * (.93 if dur > 1 else .8), enf), t - .006, acento * (.95 if "flauta" in quem else .45))
            if "viela" in quem:
                pistas["viela"].por(viela(m - 12, seg * .95), t - .012, acento * .8)
            if "terca" in quem and dur >= 2:
                pistas["viela"].por(viela(segunda_voz(m, NOTAS[ac][1]), seg * .95), t - .010, acento * .42)
        baixo, notas = NOTAS[ac]
        calmo = "tambor" not in quem
        for pos, m, v in ((0, baixo, 1), (3, baixo + (7 if ac != "F" else 4), .8)):
            pistas["baixo"].por(corda(m, PULSO * (1.5 if calmo else .85), .32), tempo(comp, pos), v)
        for pos, v in (((2, .75), (5, .85)) if not calmo else ((1, .5), (2, .55), (4, .5), (5, .6))):
            for k, m in enumerate(notas if not calmo else [notas[(pos + i) % 3]]):
                pistas["base"].por(corda(m, PULSO * .3 if not calmo else PULSO * .9, .5, fechado=not calmo), tempo(comp, pos) + k * .009, v * rng.uniform(.88, 1.05))
        if "tambor" in quem:
            cheio = i % 4 == 3
            for pos, v in ((0, 1), (3, .74), *(((4, .4), (5, .55)) if cheio else ())):
                pistas["tambor"].por(tambor(v), tempo(comp, pos), rng.uniform(.92, 1.05))
            for pos, v in ((2, .75), (5, .9), *(((1, .4), (4, .45)) if i % 2 else ())):
                pistas["borda"].por(borda(v), tempo(comp, pos), rng.uniform(.8, 1.05))
        if "guizo" in quem:
            for pos, v in ((0, .55), (1, .3), (2, .6), (3, .9), (4, .3), (5, .65)):
                pistas["guizo"].por(guizo(v, pos == 3), tempo(comp, pos), rng.uniform(.8, 1.1))
        if "palmas" in quem:
            pistas["palmas"].por(palma(), tempo(comp, 3), rng.uniform(.85, 1.05))
        if "bordao" in quem:
            for m, v in ((38, .5), (45, .42), (50, .22)):
                pistas["bordao"].por(viela(m, COMPASSO * 1.02), comp * COMPASSO, v)
        comp += 1

# salão: conversa distante (ruído com formantes e ritmo de fala) e canecos que se batem de vez em quando
conversa = np.zeros(N)
f = np.fft.rfftfreq(N, 1 / SR)
for _ in range(14):
    R = np.fft.rfft(rng.normal(0, 1, N))
    f1, f2 = rng.uniform(280, 620), rng.uniform(900, 1900)
    voz = np.fft.irfft(R * (np.exp(-((f - f1) / 110) ** 2) + .5 * np.exp(-((f - f2) / 190) ** 2)), N)
    L = np.fft.rfft(rng.normal(0, 1, N))
    fala = np.fft.irfft(L * np.exp(-((f - 3.6) / 2.2) ** 2), N)
    frase = np.fft.irfft(np.fft.rfft(rng.normal(0, 1, N)) * np.exp(-(f / .35) ** 2), N)
    env = np.clip(fala / fala.std(), 0, None) * np.clip(frase / frase.std() + .2, 0, None)
    conversa += voz / voz.std() * env
pistas["salao"].m += conversa / conversa.std() * .010
for c in (15, 31, 39, 47, 62):
    for k in range(2):
        pistas["salao"].por(caneco(rng.uniform(1750, 2300)), c * COMPASSO + PULSO + k * .045, .5)

# ---------- mesa de som ----------
MESA = {  # volume, posição (-1 esquerda, 1 direita), quanto vai para a sala
    "alaude": (1.0, -.22, .22), "flauta": (.95, .20, .30), "viela": (.62, .42, .30), "base": (.62, .34, .16), "baixo": (.74, -.08, .10),
    "tambor": (.56, 0, .12), "borda": (1.1, .12, .16), "guizo": (1.35, -.38, .14), "palmas": (2.4, -.1, .35), "bordao": (.42, -.3, .25), "salao": (1.0, 0, .55),
}
n_ir = int(.9 * SR)
t = np.arange(n_ir) / SR
seco, sala = np.zeros((2, N)), np.zeros((2, N))
corpo = np.zeros(int(.12 * SR))                             # caixa de madeira dos instrumentos de corda
tc = np.arange(len(corpo)) / SR
for fc, d, g in ((112, .030, 1), (205, .024, .9), (318, .016, .6), (455, .012, .5), (690, .008, .35)):
    corpo += g * np.sin(2 * np.pi * fc * tc) * np.exp(-tc / d)
corpo /= np.sqrt(np.sum(corpo ** 2))
for nome, (vol, pan, env) in MESA.items():
    s = pistas[nome].m
    if nome in ("alaude", "base", "baixo"):
        s = s + .5 * np.fft.irfft(np.fft.rfft(s) * np.fft.rfft(corpo, N), N)
    if nome == "palmas":
        s = filtro(s, alto=500)
    s = filtro(s, alto=35) * vol
    e, d = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    seco += np.array([s * e, s * d])
    sala += np.array([s * e, s * d]) * env
for k in range(2):
    ir = rng.normal(0, 1, n_ir) * np.exp(-t * 6.9 / .75)
    ir = filtro(ir, baixo=4200, alto=180)
    ir[: int(.011 * SR)] = 0
    for atraso, g in ((.013, 9), (.019, -7), (.027, 6), (.036, 4)):
        ir[int((atraso + k * .0017) * SR)] += g
    ir /= np.sqrt(np.sum(ir ** 2))
    cruz = .75 * sala[k] + .25 * sala[1 - k]
    seco[k] += np.fft.irfft(np.fft.rfft(cruz) * np.fft.rfft(ir, N), N) * 1.15

mix = seco
pico = np.percentile(np.abs(mix), 99.7)
mix = np.tanh(mix / pico * .78)                             # segura os picos como uma fita
mix *= .84 / np.abs(mix).max()

# 0,5 s antes e 0,7 s depois, em anel: o site gira em cima de um trecho exato, sem estalo
pre, pos = int(.5 * SR), int(.7 * SR)
volta = np.concatenate([mix[:, -pre:], mix, mix[:, :pos]], axis=1)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((volta.T * 32767).astype("<i2").tobytes())
for k, v in pistas.items():
    print(f"{k:8s} rms {np.sqrt(np.mean((v.m * MESA[k][0]) ** 2)):.4f}")
print("volta:", N, "amostras =", round(N / SR, 5), "s | rms", round(float(np.sqrt(np.mean(mix ** 2))), 3), "| pico", round(float(np.abs(mix).max()), 3))
