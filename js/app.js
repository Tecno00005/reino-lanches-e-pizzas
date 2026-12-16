import { D, carregar, atualizar, ouvir, foto, reais, situacao, semana, unitario, faltas, detalhes, sacola, validos, quantos, subtotal, guardar, mudarQtd, esvaziar, perfil, salvarPerfil, pedidos, registrarPedido, apagarTudo, recorde, lgpd, taxa, COMO, mensagem, zapLink } from './loja.js';
import { url, brasao, pizza, tijolos } from './sprites.js';
import { criarCena } from './cena.js';
import { tocar, alternarSom, somLigado, modoSom, faseSom, prepararSom } from './som.js';
import { criarPortao } from './portao.js';
import { ORIGEM, semAcento } from './transformar.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const px = n => `<i class="px" style="background-image:url(${url(n)})"></i>`;
const pintarIcones = e => $$('[data-px]', e).forEach(i => { i.style.backgroundImage = `url(${url(i.dataset.px)})`; });

// Cada categoria é uma sala do castelo. "pers" = os produtos são personagens e ganham brasão.
const SALAS = {
  44197: { px: 'pizza', apelido: 'O grande salão', sala: '#21130f', tom: '#ff9f3d' },
  44212: { px: 'doce', apelido: 'A torre dos doces', sala: '#21101d', tom: '#ff94b8' },
  44194: { px: 'shawarma', apelido: 'A rota das especiarias', sala: '#20180d', tom: '#eebc57' },
  44188: { px: 'artesanal', apelido: 'O Olimpo', sala: '#101a2b', tom: '#94ccff', pers: 1 },
  44189: { px: 'burger', apelido: 'A cavalaria', sala: '#161b20', tom: '#d3dde6', tipo: 'heroi', pers: 1 },
  44190: { px: 'frango', apelido: 'O quartel', sala: '#1a1d10', tom: '#dcd158', tipo: 'heroi', pers: 1 },
  44191: { px: 'alcatra', apelido: 'A corte real', sala: '#240e15', tom: '#ff7d74', tipo: 'heroi', pers: 1 },
  44192: { px: 'mega', apelido: 'Os chefões', sala: '#1d0a0a', tom: '#ff5a48', tipo: 'chefe', pers: 1 },
  44193: { px: 'hotdog', apelido: 'O vilarejo', sala: '#0f1d15', tom: '#8bdc79', tipo: 'heroi', pers: 1 },
  44195: { px: 'porcoes', apelido: 'O banquete', sala: '#1f150c', tom: '#ffc158' },
  44196: { px: 'bebidas', apelido: 'As poções', sala: '#0d1d20', tom: '#66e5cc', tipo: 'pocao' },
};
const sala = id => SALAS[id] || { px: 'bauAberto', apelido: 'Novidade no Reino', sala: '#1b1422', tom: '#ffd42a' };

// ---------- imagens ----------
const desenho = p => (p.tam ? pizza([`${p.desc} ${p.nome}`]) : brasao(p.nome, sala(p.cat).px));
function imagem(p, { n = 0, alt = '', extra = '' } = {}) {
  const i = p.imgs[n], quando = sala(p.cat).tipo === 'pocao' ? 'loading="eager" fetchpriority="low"' : 'loading="lazy"';
  return i ? `<img src="${esc(foto(i))}" data-reserva="${esc(ORIGEM)}/images/empresa/${esc(i)}" data-p="${p.id}" alt="${esc(alt)}" ${quando} decoding="async" ${extra}>`
    : `<img class="pixel" src="${desenho(p)}" alt="${esc(alt)}" ${extra}>`;
}
// se a foto local falhar, tenta a da loja; se falhar também, usa o desenho
document.addEventListener('error', ({ target: t }) => {
  if (t.tagName !== 'IMG' || !t.dataset.p) return;
  if (t.dataset.reserva && !t.src.startsWith(ORIGEM)) { t.src = t.dataset.reserva; return; }
  const p = D.porId.get(+t.dataset.p); delete t.dataset.p; if (p) { t.classList.add('pixel'); t.src = desenho(p); }
}, true);

const semPreco = p => p.menor !== p.preco || p.tam;
const preco = p => `<span class="preco">${px('moeda1')}${p.antigo > p.preco && p.preco ? `<s>${reais(p.antigo)}</s>` : ''}${semPreco(p) ? '<small>a partir de</small>' : ''}${reais(p.menor)}</span>`;

// ---------- cardápio ----------
function carta(p) {
  const s = sala(p.cat);
  return `<article class="carta${p.fora ? ' esgotado' : ''}"><div class="carta-in">
    <div class="foto">${imagem(p)}${s.pers && p.imgs.length ? `<img class="selo" src="${brasao(p.nome, s.px)}" alt="">` : ''}</div>
    <div class="carta-txt"><h3><button type="button" data-produto="${p.id}">${esc(p.nome)}</button></h3>
    ${s.tipo === 'chefe' ? '<div class="vida" aria-hidden="true">Chefão<i></i></div>' : ''}
    ${p.desc ? `<p>${esc(p.desc)}</p>` : ''}${p.fora ? '<p>Esgotado hoje</p>' : ''}${preco(p)}</div></div></article>`;
}

let vigia;
function desenharCardapio() {
  const cats = D.categorias.map(c => ({ ...c, itens: D.produtos.filter(p => p.cat === c.id) })).filter(c => c.itens.length);
  $('#mapa').innerHTML = cats.map(c => `<a href="#sala-${c.id}" style="--tom:${sala(c.id).tom}">${px(sala(c.id).px)}${esc(c.nome)}</a>`).join('');
  $('#salas').innerHTML = cats.map(c => {
    const s = sala(c.id);
    return `<section class="sala" id="sala-${c.id}" data-cat="${c.id}" style="--sala:${s.sala};--tom:${s.tom}" aria-labelledby="t-${c.id}">
      <div class="sala-cab"><span class="tocha" aria-hidden="true"></span><div><h2 id="t-${c.id}">${esc(c.nome)}</h2><p>${s.apelido}</p></div><span class="tocha" aria-hidden="true"></span></div>
      <div class="grade ${s.tipo || ''}">${c.itens.map(carta).join('')}</div></section>`;
  }).join('');
  vigia?.disconnect();
  vigia = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) marcar(e.target.dataset.cat); }), { rootMargin: '-35% 0px -64% 0px' });
  $$('.sala').forEach(s => vigia.observe(s));
}
function marcar(id) {
  const t = $('#mapa');
  $$('a', t).forEach(a => {
    const eu = a.hash === `#sala-${id}`;
    if (!eu) return a.removeAttribute('aria-current');
    a.setAttribute('aria-current', 'true');
    t.scrollTo({ left: a.offsetLeft - t.offsetLeft - (t.clientWidth - a.offsetWidth) / 2, behavior: calmo() ? 'auto' : 'smooth' });
  });
}

const fone = z => `(${z.slice(0, 2)}) ${z.slice(2, -4)}-${z.slice(-4)}`;
function desenharLoja() {
  const L = D.loja, e = L.entrega, vs = e.bairros.map(b => b.valor), st = situacao();
  const el = $('#estado'); el.textContent = st.texto; el.classList.toggle('aberta', st.aberta);
  $('#info').innerHTML = `
    <div class="dado"><strong>Entrega em ${e.min} a ${e.max} min</strong><span>Taxa de ${reais(Math.min(...vs))} a ${reais(Math.max(...vs))}, conforme o bairro</span></div>
    <a class="dado" href="#visita"><strong>${L.retirada.local ? 'Retire ou coma aqui' : 'Retire no balcão'}</strong><span>${esc(L.rua)}</span></a>
    <a class="dado" href="${zapLink()}" target="_blank" rel="noopener"><strong>${fone(L.zap)}</strong><span>Fale com a loja no WhatsApp</span></a>
    <button type="button" class="sorte" data-abrir="bobo">${px('bobo')}<span><strong>Não sabe o que pedir?</strong><span>Deixe o Bobo da Corte escolher por você</span></span></button>`;
  const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${L.nome}, ${L.rua}, ${L.cidade}`)}`;
  $('#visita').innerHTML = `<div class="capa" role="img" aria-label="Lanche artesanal e pizza de frango com catupiry sobre mesa de madeira"></div>
    <div class="visita-in"><h2 id="visita-t">Visite o castelo</h2><div class="pergaminhos">
      <div class="perg"><h3>Horários</h3><table>${semana().map(d => `<tr class="${d.hoje ? 'hoje' : ''}"><td>${d.nome}${d.hoje ? ' (hoje)' : ''}</td><td>${d.texto}</td></tr>`).join('')}</table></div>
      <div class="perg"><h3>Onde fica</h3><p>${esc(L.rua)}<br>${esc(L.cidade)}</p><p><a href="${mapa}" target="_blank" rel="noopener">Abrir no mapa</a></p>
        <p><a href="${zapLink()}" target="_blank" rel="noopener">WhatsApp ${fone(L.zap)}</a><br>${L.insta ? `<a href="https://instagram.com/${esc(L.insta)}" target="_blank" rel="noopener">Instagram @${esc(L.insta)}</a>` : ''}</p>
        <h3 style="margin-top:20px">Pagamento</h3><p>${L.pagamentos.map(p => esc(p.nome)).join(', ')}</p></div>
      <div class="perg"><h3>Taxa de entrega por bairro</h3><div class="rolagem" tabindex="0" role="region" aria-label="Lista de bairros"><table>${e.bairros.map(b => `<tr><td>${esc(b.nome)}</td><td>${reais(b.valor)}</td></tr>`).join('')}</table></div></div>
    </div></div>`;
  $('#rodape-txt').textContent = `${L.rua}, ${L.cidade}`;
}

// ---------- janelas (o botão voltar do celular fecha a janela) ----------
let aberta = null;
const ENDERECO = location.pathname;
let pausarJogo = () => {};
function abrir(d, q = '') {
  pausarJogo();
  if (aberta && aberta !== d) aberta.close();
  if (!d.open) d.showModal();
  aberta = d;
  history[history.state?.j ? 'replaceState' : 'pushState']({ j: 1 }, '', ENDERECO + q);
}
function fechar() { if (history.state?.j) history.back(); else soltar(); }
function soltar() { aberta?.close(); aberta = null; }
addEventListener('popstate', () => { if (!history.state?.j) soltar(); });
$$('dialog').forEach(d => {
  d.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  d.addEventListener('mousedown', e => {
    if (e.target !== d) return; const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fechar();
  });
});

function recado(t) {
  const r = document.createElement('div'); r.className = 'recado'; r.textContent = t;
  const cx = $('#recados'); cx.append(r); if (cx.showPopover) { if (cx.matches(':popover-open')) cx.hidePopover(); cx.showPopover(); } // popover = sempre por cima das janelas
  setTimeout(() => r.remove(), 2600);
}

// ---------- ficha do produto ----------
let F = null;
const FICHA = $('#ficha');
function abrirFicha(id, item) {
  const p = D.porId.get(+id); if (!p || p.fora) return;
  F = { p, n: 0, item: item ? structuredClone(item) : { id: p.id, qtd: 1, esc: {} } };
  const s = sala(p.cat), it = F.item;
  const marca = v => (v ? ' checked' : '');
  let g = '';
  if (p.tam) {
    g += grupo('tam', 'Escolha o tamanho', p.tam.map(t => `<label class="op"><input type="radio" name="tam" value="${t.id}"${marca(it.tam === t.id)}><span>${esc(t.nome)}<small>${t.pedacos} pedaços, ${t.sabores > 1 ? `até ${t.sabores} sabores` : '1 sabor'}</small></span><b>${reais(t.preco)}</b></label>`).join(''));
    g += grupo('dois', 'Quantos sabores?', `<label class="op"><input type="radio" name="dois" value="0"${marca(!it.dois)}><span>1 sabor<small>Inteira de ${esc(p.nome)}</small></span></label><label class="op"><input type="radio" name="dois" value="1"${marca(it.dois)}><span>2 sabores<small>Metade ${esc(p.nome)}, metade à sua escolha</small></span></label>`);
    g += grupo('sabor2', 'Escolha o segundo sabor', '<div class="sabores"></div>', 'Vale o preço do sabor de maior valor.');
  }
  for (const gid of p.grupos) {
    const G = D.grupos[gid], base = !p.preco && !p.tam && G.min > 0;
    g += grupo('g' + gid, G.nome, G.ops.map(o => {
      const q = it.esc[gid]?.[o.id] || 0, v = o.valor ? `<b>${base ? '' : '+ '}${reais(o.valor)}</b>` : '';
      if (G.repete) return `<div class="op"><span>${esc(o.nome)}</span>${v}<span class="qtd"><button type="button" data-op="${gid}:${o.id}:-1" aria-label="Tirar ${esc(o.nome)}">-</button><output>${q}</output><button type="button" data-op="${gid}:${o.id}:1" aria-label="Pôr ${esc(o.nome)}">+</button></span></div>`;
      return `<label class="op"><input type="${G.max === 1 && G.min ? 'radio' : 'checkbox'}" name="g${gid}" value="${o.id}"${marca(q)}><span>${esc(o.nome)}</span>${v}</label>`;
    }).join(''));
  }
  FICHA.style.setProperty('--sala', s.sala);
  FICHA.innerHTML = `<button type="button" class="fecha" data-fechar aria-label="Fechar">x</button><div class="ficha-rola">
    <div class="ficha-img"><div class="ficha-foto${s.tipo === 'pocao' ? ' bebida' : ''}"></div>${p.imgs.length > 1 ? `<div class="miudas">${p.imgs.map((i, n) => `<button type="button" data-foto="${n}" aria-label="Foto ${n + 1}"><img src="${esc(foto(i))}" alt=""></button>`).join('')}</div>` : ''}
      ${p.tam ? '<div class="suapizza"><div class="mesa"><img alt="Desenho da sua pizza"></div><div><strong>Sua pizza</strong><p></p></div></div>' : ''}</div>
    <div class="ficha-corpo"><h2 id="ficha-nome">${esc(p.nome)}</h2>${p.desc ? `<p class="ficha-desc">${esc(p.desc)}</p>` : ''}<p class="ficha-preco">${semPreco(p) ? 'A partir de ' : ''}${reais(p.menor)}</p>
      ${g}<label class="campo">Alguma observação?<textarea id="obs" maxlength="240" placeholder="Ex.: sem cebola">${esc(it.obs)}</textarea></label></div></div>
    <div class="ficha-pe"><div class="qtd"><button type="button" data-q="-1" aria-label="Diminuir quantidade">-</button><output id="f-q"></output><button type="button" data-q="1" aria-label="Aumentar quantidade">+</button></div><button type="button" class="bt bt-ouro" id="adicionar"></button></div>`;
  listarSabores(); pintarFicha(); pintarFoto();
  abrir(FICHA, `?c=${p.id}`);
  $('.ficha-corpo', FICHA).scrollTop = 0; $('.ficha-rola', FICHA).scrollTop = 0;
}
const grupo = (id, t, corpo, nota = '') => `<div class="grupo" id="grupo-${id}" role="group" aria-labelledby="gt-${id}"><div class="grupo-t" id="gt-${id}">${esc(t)}<span></span></div>${nota ? `<p>${nota}</p>` : ''}${corpo}</div>`;

function pintarFoto() {
  const { p, n } = F, s = sala(p.cat);
  $('.ficha-foto', FICHA).innerHTML = imagem(p, { n, alt: p.nome }).replace('loading="lazy"', '') + (s.pers && p.imgs.length ? `<img class="selo" src="${brasao(p.nome, s.px)}" alt="">` : '');
  $$('.miudas button', FICHA).forEach((b, i) => b.setAttribute('aria-pressed', i === n));
}
function listarSabores() {
  const cx = $('.sabores', FICHA); if (!cx) return;
  const { p, item } = F, t = item.tam;
  cx.innerHTML = D.categorias.map(c => {
    const l = D.produtos.filter(q => q.cat === c.id && q.tam && q.id !== p.id && !q.fora && (!t || q.tam.some(z => z.id === t)));
    return l.length ? `<h4>${esc(c.nome)}</h4>` + l.map(q => `<label class="op"><input type="radio" name="sabor2" value="${q.id}"${item.sabor2 === q.id ? ' checked' : ''}><img class="pixel" src="${desenho(q)}" alt="" loading="lazy"><span>${esc(q.nome)}<small>${esc(q.desc)}</small></span><b>${reais((q.tam.find(z => z.id === t) || q.tam[0]).preco)}</b></label>`).join('') : '';
  }).join('');
}
function pintarFicha() {
  const { p, item } = F, tam = p.tam?.find(t => t.id === item.tam), falta = new Set(faltas(item).map(f => f.alvo));
  if (p.tam) {
    const pode = tam?.sabores > 1; $('#grupo-dois').hidden = !pode; $('#grupo-sabor2').hidden = !(pode && item.dois);
    const b = p.grupos.map(g => Object.keys(item.esc[g] || {}).map(o => D.grupos[g].ops.find(z => z.id === +o)?.nome)).flat().join(' ');
    const q = item.sabor2 && D.porId.get(item.sabor2), im = $('.suapizza img', FICHA), maior = p.tam.length - 1, k = tam ? p.tam.indexOf(tam) : maior;
    im.src = pizza(q ? [`${p.desc} ${p.nome}`, `${q.desc} ${q.nome}`] : [`${p.desc} ${p.nome}`], b, tam?.pedacos || 0);
    im.style.width = `${100 - (maior - k) * 13}%`;
    $('.suapizza p', FICHA).textContent = tam ? [`${tam.nome}, ${tam.pedacos} pedaços`, q ? `Meio ${p.nome}, meio ${q.nome}` : p.nome, b].filter(Boolean).join('. ') : 'Escolha o tamanho para montar.';
    estado('tam', !falta.has('tam')); estado('dois', true, ''); estado('sabor2', !falta.has('sabor2'));
  }
  for (const gid of p.grupos) {
    const G = D.grupos[gid], n = Object.values(item.esc[gid] || {}).reduce((a, b) => a + b, 0), cheio = n >= G.max;
    if (!G.repete && G.max > 1) $$(`[name=g${gid}]`, FICHA).forEach(i => { i.disabled = cheio && !i.checked; });
    estado('g' + gid, !falta.has('g' + gid), G.min ? (G.max > 1 ? `${n} de ${G.max}, mínimo ${G.min}` : null) : G.max > 1 ? `${n} de até ${G.max}` : 'Opcional');
  }
  $('#f-q').textContent = item.qtd;
  const v = unitario(item); $('#adicionar').textContent = `${item.uid ? 'Salvar' : 'Adicionar'}${v ? `  ${reais(v * item.qtd)}` : ''}`;
}
function estado(id, ok, txt = null) {
  const g = $('#grupo-' + id), s = $('.grupo-t span', g);
  s.textContent = txt ?? (ok ? 'Pronto' : 'Obrigatório'); g.classList.toggle('ok', ok && txt == null); if (ok) g.classList.remove('falta');
}

FICHA.addEventListener('change', e => {
  const { name: n, value: v, checked } = e.target, it = F.item;
  if (n === 'tam') { it.tam = +v; if ((F.p.tam.find(t => t.id === it.tam).sabores) < 2) { it.dois = false; delete it.sabor2; const z = $('[name=dois][value="0"]', FICHA); if (z) z.checked = true; } listarSabores(); }
  else if (n === 'dois') { it.dois = v === '1'; if (!it.dois) { delete it.sabor2; listarSabores(); } }
  else if (n === 'sabor2') it.sabor2 = +v;
  else if (/^g\d/.test(n)) {
    const g = n.slice(1), G = D.grupos[g];
    if (G.max === 1) { if (checked) $$(`[name=${n}]`, FICHA).forEach(i => { if (i !== e.target) i.checked = false; }); it.esc[g] = checked ? { [v]: 1 } : {}; }
    else { it.esc[g] ??= {}; if (checked) it.esc[g][v] = 1; else delete it.esc[g][v]; }
    if (!Object.keys(it.esc[g]).length) delete it.esc[g];
  } else return;
  pintarFicha();
});
FICHA.addEventListener('input', e => { if (e.target.id === 'obs') { const v = e.target.value.trim(); if (v) F.item.obs = v; else delete F.item.obs; } });
FICHA.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.q) { F.item.qtd = Math.max(1, Math.min(50, F.item.qtd + +b.dataset.q)); pintarFicha(); }
  if (b.dataset.foto) { F.n = +b.dataset.foto; pintarFoto(); }
  if (b.dataset.op) {
    const [g, o, d] = b.dataset.op.split(':'), G = D.grupos[g], m = (F.item.esc[g] ??= {}), tot = Object.values(m).reduce((a, c) => a + c, 0);
    if (+d > 0 && tot >= G.max) return; m[o] = Math.max(0, (m[o] || 0) + +d); b.parentNode.querySelector('output').textContent = m[o]; if (!m[o]) delete m[o]; if (!Object.keys(m).length) delete F.item.esc[g]; pintarFicha();
  }
  if (b.id === 'adicionar') {
    const f = faltas(F.item);
    if (f.length) {
      f.forEach(q => { const g = $('#grupo-' + q.alvo); g.classList.add('falta'); $('.grupo-t span', g).textContent = 'Falta escolher'; });
      const g = $('#grupo-' + f[0].alvo); g.scrollIntoView({ block: 'center', behavior: calmo() ? 'auto' : 'smooth' }); g.classList.remove('treme'); void g.offsetWidth; g.classList.add('treme');
      $('input, button', g)?.focus({ preventScroll: true }); recado(`Falta escolher ${f[0].texto}`); return;
    }
    const de = b.getBoundingClientRect(), novo = !F.item.uid; guardar(F.item); fechar();
    recado(novo ? `${F.p.nome} foi para a sacola` : 'Item atualizado'); moedasVoando(de);
  }
});

function moedasVoando(de) {
  const b = $('#bolsa'), a = b.getBoundingClientRect(); b.classList.remove('pula'); void b.offsetWidth; b.classList.add('pula');
  if (calmo()) return;
  for (let i = 0; i < 7; i++) {
    const m = new Image(); m.src = url('moeda1'); m.className = 'moeda-voa'; m.alt = ''; document.body.append(m);
    const x0 = de.left + de.width / 2 + (Math.random() - 0.5) * 120, y0 = de.top, x1 = a.left + 14, y1 = a.top + 12;
    m.animate([{ transform: `translate(${x0}px,${y0}px) scale(.6)` }, { transform: `translate(${(x0 + x1) / 2 + (Math.random() - 0.5) * 120}px,${Math.min(y0, y1) + Math.abs(y0 - y1) * 0.3}px) scale(1.4)`, offset: 0.5 }, { transform: `translate(${x1}px,${y1}px) scale(.8)` }], { duration: 620, delay: i * 55, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' }).finished.then(() => m.remove());
  }
}

// ---------- painel lateral ----------
const LAT = $('#lateral');
let tela = '', C = {};
const cab = (t, volta) => `<div class="lat-cab">${volta ? `<button type="button" class="bt bt-pedra bt-mini" data-abrir="${volta}">Voltar</button>` : ''}<h2 id="lateral-t">${t}</h2><button type="button" class="fecha" data-fechar aria-label="Fechar">x</button></div>`;
const vazio = (i, t, s, b = '') => `<div class="vazio">${px(i)}<strong>${t}</strong><p>${s}</p>${b}</div>`;
const verCardapio = '<button type="button" class="bt bt-ouro" data-ir="cardapio">Ver o cardápio</button>';

const TELAS = {
  sacola() {
    if (!sacola.length) return cab('Sacola') + `<div class="lat-corpo">${vazio('bau', 'Sua sacola está vazia', 'Escolha um lanche e ele aparece aqui.', verCardapio)}</div>`;
    const ok = new Set(validos().map(i => i.uid)), st = situacao();
    return cab('Sacola') + `<div class="lat-corpo">${sacola.map(i => {
      const p = D.porId.get(i.id);
      if (!p || !ok.has(i.uid)) return `<div class="linha"><span></span><div><h3>${esc(p?.nome || 'Item indisponível')}</h3><p class="aviso-item">Este item mudou ou saiu do cardápio e não entra no total.</p></div><div class="linha-pe"><button type="button" class="link" data-tirar="${i.uid}">Remover</button></div></div>`;
      return `<div class="linha">${p.tam ? `<img class="pixel" src="${pizza([p, i.sabor2 && D.porId.get(i.sabor2)].filter(Boolean).map(q => `${q.desc} ${q.nome}`), detalhes(i).join(' '), p.tam.find(t => t.id === i.tam).pedacos)}" alt="">` : imagem(p)}<div><h3>${esc(p.nome)}</h3><ul>${detalhes(i).map(d => `<li>${esc(d)}</li>`).join('')}</ul></div>
        <div class="linha-pe"><div class="qtd"><button type="button" data-menos="${i.uid}" aria-label="${i.qtd > 1 ? 'Diminuir' : 'Remover'} ${esc(p.nome)}">-</button><output>${i.qtd}</output><button type="button" data-mais="${i.uid}" aria-label="Aumentar ${esc(p.nome)}">+</button></div><button type="button" class="link" data-editar="${i.uid}">Editar</button><b>${reais(unitario(i) * i.qtd)}</b></div></div>`;
    }).join('')}<p><button type="button" class="link" data-esvaziar>Esvaziar sacola</button></p></div>
      <div class="lat-pe">${st.aberta ? '' : `<p class="nota">A loja não está recebendo pedidos agora. ${esc(st.detalhe)} Sua sacola fica guardada.</p>`}<dl class="conta"><dt class="tot">Subtotal</dt><dd class="tot">${reais(subtotal())}</dd></dl><button type="button" class="bt bt-ouro" data-abrir="finalizar"${validos().length ? '' : ' disabled'}>Continuar</button></div>`;
  },

  finalizar() {
    if (!validos().length) return TELAS.sacola();
    const L = D.loja; if (!C.como) C = { como: L.entrega.ativa ? 'entrega' : 'retirar', ...perfil(), ...C };
    const formas = [L.entrega.ativa && ['entrega', `Taxa conforme o bairro, ${L.entrega.min} a ${L.entrega.max} min`], L.retirada.ativa && ['retirar', esc(L.rua)], L.retirada.local && ['local', esc(L.rua)]].filter(Boolean);
    return cab('Finalizar', 'sacola') + `<div class="lat-corpo"><form class="form" id="form-final" novalidate>
      <fieldset class="escolha"><legend>Como você quer receber?</legend>${formas.map(([k, s]) => `<label class="op"><input type="radio" name="como" value="${k}"${C.como === k ? ' checked' : ''}><span>${COMO[k]}<small>${s}</small></span></label>`).join('')}</fieldset>
      <h3>Seus dados</h3>${campo('nome', 'Nome', 'autocomplete="name"')}${campo('fone', 'Telefone (opcional)', 'type="tel" inputmode="tel" autocomplete="tel"')}
      <div class="form" id="end"${C.como === 'entrega' ? '' : ' hidden'}><h3>Endereço</h3>${camposEndereco(C)}</div>
      <fieldset class="escolha" id="pagamentos"><legend>Como você vai pagar?</legend>${L.pagamentos.map(p => `<label class="op"><input type="radio" name="pag" value="${esc(p.id)}"${C.pag === p.id ? ' checked' : ''}><span>${esc(p.nome)}</span></label>`).join('')}</fieldset>
      <div id="troco"${C.pag === 'dinheiro' ? '' : ' hidden'}>${campo('troco', 'Troco para quanto? (opcional)', 'inputmode="decimal" placeholder="Ex.: 100"')}</div>
      ${D.cupons?.length ? campo('cupom', 'Cupom (a loja confere no WhatsApp)') : ''}</form></div>
      <div class="lat-pe" id="resumo">${resumo()}</div>`;
  },

  enviado() {
    return cab('Quase lá') + `<div class="lat-corpo">${vazio('pergaminho', 'Falta enviar a mensagem', 'Abrimos o WhatsApp com seu pedido escrito. Toque em enviar por lá para a loja receber.', `<a class="bt bt-zap" href="${esc(C.link)}" target="_blank" rel="noopener">Abrir o WhatsApp de novo</a><button type="button" class="bt bt-pedra" data-enviei>Já enviei, limpar sacola</button>`)}</div>`;
  },

  pedidos() {
    const l = pedidos();
    return cab('Pedidos') + `<div class="lat-corpo">${l.length ? l.map((p, n) => `<article class="pedido"><h3>${new Date(p.data).toLocaleString('pt-BR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' })}</h3><p>${p.linhas.map(esc).join('<br>')}<br><strong>${COMO[p.como]}, total ${reais(p.total)}</strong></p><button type="button" class="bt bt-ouro bt-mini" data-repetir="${n}">Pedir de novo</button></article>`).join('') + '<p class="fino">Pedidos montados neste aparelho. Para saber o andamento, fale com a loja no WhatsApp.</p>' : vazio('pergaminho', 'Nenhum pedido ainda', 'Os pedidos que você enviar por aqui ficam nesta lista.', verCardapio)}</div>`;
  },

  perfil() {
    const p = perfil();
    return cab('Perfil') + `<div class="lat-corpo"><form class="form" id="form-perfil" novalidate><p>Preencha uma vez e os próximos pedidos já vêm com seus dados. Eles ficam só neste aparelho.</p>
      ${campo('nome', 'Nome', 'autocomplete="name"', p)}${campo('fone', 'Telefone', 'type="tel" inputmode="tel" autocomplete="tel"', p)}<h3>Endereço</h3>${camposEndereco(p)}
      <button class="bt bt-ouro">Salvar perfil</button><button type="button" class="link" data-apagar>Apagar meus dados deste aparelho</button></form></div>`;
  },

  promocoes() {
    const l = D.produtos.filter(p => p.antigo > p.preco && p.preco), b = (D.banners || []).map(q => q.linkImagem || q.imagem).filter(q => typeof q === 'string'), c = D.cupons || [];
    return cab('Promoções') + `<div class="lat-corpo">${b.map(i => `<img src="${esc(/^https:/.test(i) ? i : `${ORIGEM}/images/empresa/${i}`)}" alt="Promoção da loja" style="margin-bottom:16px">`).join('')}${c.map(q => `<div class="pedido"><h3>Cupom ${esc(q.codigo || q.nome)}</h3><p>${esc(q.codigo ? q.nome || q.descricao || '' : '')}</p></div>`).join('')}${l.map(achado).join('')}
      ${b.length + c.length + l.length ? '' : vazio('promo', 'Nenhuma promoção hoje', 'Quando a loja lançar uma, ela aparece aqui.', D.loja.insta ? `<a class="bt bt-pedra" href="https://instagram.com/${esc(D.loja.insta)}" target="_blank" rel="noopener">Seguir no Instagram</a>` : '')}</div>`;
  },

  busca() {
    return cab('Busca') + '<div class="busca-cx"><label class="campo">O que você quer comer?<input type="search" id="q" placeholder="Nome ou ingrediente" autocomplete="off" enterkeyhint="search"></label></div><div class="lat-corpo" id="achados" aria-live="polite"></div>';
  },
};

const campo = (n, t, a = '', v = C) => `<label class="campo" data-c="${n}">${t}<input name="${n}" value="${esc(v[n])}" ${a}></label>`;
const camposEndereco = v => `<label class="campo" data-c="bairro">Bairro<select name="bairro"><option value="">Escolha o bairro</option>${D.loja.entrega.bairros.map(b => `<option value="${b.id}"${+v.bairro === b.id ? ' selected' : ''}>${esc(b.nome)} (${reais(b.valor)})</option>`).join('')}</select></label>
  <div class="dupla">${campo('rua', 'Rua', 'autocomplete="address-line1"', v)}${campo('numero', 'Número', 'inputmode="numeric"', v)}</div>${campo('compl', 'Complemento (opcional)', '', v)}${campo('ref', 'Ponto de referência (opcional)', '', v)}`;
function resumo() {
  const st = situacao(), t = taxa(C), m = D.loja.entrega.pedidoMinimo, abaixo = C.como === 'entrega' && m && subtotal() < m;
  return `${st.aberta ? '' : `<p class="nota">A loja não está recebendo pedidos agora. ${esc(st.detalhe)} Sua sacola fica guardada.</p>`}${abaixo ? `<p class="nota">O pedido mínimo para entrega é ${reais(m)}.</p>` : ''}
    <dl class="conta"><dt>Subtotal</dt><dd>${reais(subtotal())}</dd>${C.como === 'entrega' ? `<dt>Entrega</dt><dd>${t == null ? 'escolha o bairro' : t ? reais(t) : 'grátis'}</dd>` : ''}<dt class="tot">Total</dt><dd class="tot">${reais(subtotal() + (t || 0))}</dd></dl>
    <button type="button" class="bt bt-zap" id="enviar"${st.aberta && !abaixo ? '' : ' disabled'}>Enviar pedido no WhatsApp</button>`;
}

function achado(p) {
  return `<button type="button" class="achado" data-produto="${p.id}">${imagem(p)}<span><strong>${esc(p.nome)}</strong><span>${esc(p.desc || D.categorias.find(c => c.id === p.cat)?.nome)}</span></span><b>${reais(p.menor)}</b></button>`;
}
function buscar(q) {
  const t = semAcento(q).split(/\s+/).filter(Boolean), cx = $('#achados');
  if (!t.length) { cx.innerHTML = vazio('busca', 'Procure no cardápio', 'Tente "bacon", "alcatra" ou "morango".'); return; }
  const l = D.produtos.map(p => { const n = semAcento(p.nome), d = semAcento(`${p.desc} ${D.categorias.find(c => c.id === p.cat)?.nome}`); return { p, v: t.every(k => n.includes(k)) ? 2 : t.every(k => n.includes(k) || d.includes(k)) ? 1 : 0 }; }).filter(r => r.v && !r.p.fora).sort((a, b) => b.v - a.v);
  cx.innerHTML = l.length ? l.map(r => achado(r.p)).join('') : vazio('busca', 'Nada encontrado', `Não achamos "${esc(q)}". Tente outro ingrediente.`);
}

function mostrar(t) {
  if (t === 'bobo') return bobo();
  tela = t; LAT.innerHTML = TELAS[t](); abrir(LAT);
  if (t === 'busca') { buscar(''); $('#q').focus(); }
 
}
/** Redesenha mantendo rolagem e foco (usado quando a sacola muda com o painel aberto). */
function redesenhar() {
  if (!LAT.open || !['sacola', 'pedidos'].includes(tela)) return;
  const y = $('.lat-corpo', LAT)?.scrollTop, f = document.activeElement, k = f && ['mais', 'menos'].find(a => f.dataset?.[a]), v = k && f.dataset[k];
  LAT.innerHTML = TELAS[tela](); const c = $('.lat-corpo', LAT); if (c) c.scrollTop = y || 0;
  if (v) ($(`[data-${k}="${v}"]`, LAT) || $('.fecha', LAT)).focus({ preventScroll: true });
}

const dados = f => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, v.trim()]));
LAT.addEventListener('input', e => {
  if (e.target.id === 'q') return buscar(e.target.value);
  const f = e.target.closest('#form-final'); if (!f) return;
  C = { ...C, ...dados(f) }; $('#end').hidden = C.como !== 'entrega'; $('#troco').hidden = C.pag !== 'dinheiro'; $('#resumo').innerHTML = resumo();
  const cp = e.target.closest('.campo.erro'); if (cp) { cp.classList.remove('erro'); $('.msg', cp)?.remove(); }
  if (e.target.name === 'pag') $('#pagamentos .nota')?.remove();
});
LAT.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'form-perfil') { salvarPerfil(dados(e.target)); C = {}; recado('Perfil salvo neste aparelho'); fechar(); }
});
async function enviar() {
  const f = $('#form-final'); C = { ...C, ...dados(f) };
  $$('.msg, #pagamentos .nota', f).forEach(m => m.remove()); $$('.erro', f).forEach(m => m.classList.remove('erro'));
  const erros = [['nome', 'Diga seu nome.']]; if (C.como === 'entrega') erros.push(['bairro', 'Escolha o bairro para calcular a taxa.'], ['rua', 'Informe a rua.'], ['numero', 'Informe o número.']);
  const ruins = erros.filter(([k]) => !C[k]);
  for (const [k, m] of ruins) { const c = $(`[data-c=${k}]`, f); c.classList.add('erro'); c.insertAdjacentHTML('beforeend', `<span class="msg">${m}</span>`); }
  if (!C.pag) $('#pagamentos').insertAdjacentHTML('beforeend', '<p class="nota" style="margin:4px 0 0">Escolha a forma de pagamento.</p>');
  if (ruins.length || !C.pag) { const a = ruins.length ? $('input, select', $(`[data-c=${ruins[0][0]}]`, f)) : $('#pagamentos input'); a.focus(); a.scrollIntoView({ block: 'center' }); return; }
  if (!situacao().aberta) return mostrar('finalizar');
  const itens = structuredClone(validos()); C.link = zapLink(mensagem(C));
  window.open(C.link, '_blank', 'noopener');
  registrarPedido({ data: new Date().toISOString(), como: C.como, total: subtotal() + (taxa(C) || 0), itens, linhas: itens.map(i => `${i.qtd}x ${D.porId.get(i.id).nome}`) });
  const { nome, fone, bairro, rua, numero, compl, ref } = C; salvarPerfil({ ...perfil(), nome, fone, ...(C.como === 'entrega' ? { bairro, rua, numero, compl, ref } : {}) });
  mostrar('enviado');
}

// ---------- o bobo da corte escolhe ----------
function bobo() {
  const j = $('#janela'), l = D.produtos.filter(p => !p.fora && sala(p.cat).tipo !== 'pocao'), um = () => l[Math.floor(Math.random() * l.length)];
  j.innerHTML = '<button type="button" class="fecha" data-fechar aria-label="Fechar">x</button><h2 id="janela-t">O Bobo escolhe</h2><div class="rolo" aria-hidden="true"><div class="rolo-fita"></div></div><div class="sorteado" aria-live="polite"></div><div class="botoes"><button type="button" class="bt bt-ouro" id="quero">Quero esse</button><button type="button" class="bt bt-pedra" id="girar">Girar de novo</button></div>';
  let p; const fita = $('.rolo-fita', j), s = $('.sorteado', j);
  const girar = async () => {
    const r = Array.from({ length: 16 }, um); p = r[15]; fita.innerHTML = r.map(q => imagem(q).replace('loading="lazy"', '')).join(''); s.textContent = 'Girando...'; $('#quero').disabled = $('#girar').disabled = true;
    await fita.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${216 * 15}px)` }], { duration: calmo() ? 1 : 2300, easing: 'cubic-bezier(.12,.7,.1,1)', fill: 'forwards' }).finished.catch(() => {});
    if (!j.open) return; s.innerHTML = `<strong>${esc(p.nome)}</strong>${esc(D.categorias.find(c => c.id === p.cat).nome)}, ${semPreco(p) ? 'a partir de ' : ''}${reais(p.menor)}`; $('#quero').disabled = $('#girar').disabled = false;
  };
  $('#girar').onclick = girar; $('#quero').onclick = () => abrirFicha(p.id);
  tela = ''; abrir(j); girar();
}

// ---------- cliques gerais ----------
document.addEventListener('click', e => {
  const b = e.target.closest('button, a'); if (!b) return; const d = b.dataset;
  if (d.produto) abrirFicha(d.produto);
  else if (d.abrir) mostrar(d.abrir);
  else if ('fechar' in d) fechar();
  else if (d.ir) { fechar(); setTimeout(() => document.getElementById(d.ir).scrollIntoView(), 60); }
  else if (d.mais) { mudarQtd(d.mais, 1); }
  else if (d.menos) { mudarQtd(d.menos, -1); }
  else if (d.tirar) mudarQtd(d.tirar, -999);
  else if (d.editar) { const i = sacola.find(q => q.uid === d.editar); if (i) abrirFicha(i.id, i); }
  else if ('esvaziar' in d) { if (d.certeza) esvaziar(); else { d.certeza = 1; b.textContent = 'Toque de novo para esvaziar'; } }
  else if (b.id === 'enviar') enviar();
  else if ('enviei' in d) { esvaziar(); C = {}; fechar(); recado('Bom apetite!'); }
  else if (d.repetir) { const p = pedidos()[d.repetir]; let n = 0; for (const { uid, ...i } of p.itens) if (D.porId.has(i.id) && !D.porId.get(i.id).fora) { guardar(i); n++; } if (n) { mostrar('sacola'); recado('Pedido de volta na sacola'); } else recado('Esses itens saíram do cardápio'); }
  else if ('apagar' in d) { if (d.certeza) { apagarTudo(); C = {}; mostrar('perfil'); recado('Dados apagados deste aparelho'); } else { d.certeza = 1; b.textContent = 'Toque de novo para apagar tudo'; } }
});

function pintarBolsa() {
  const n = quantos(), b = $('#bolsa'); b.classList.toggle('cheia', n > 0);
  $('#bolsa-n').hidden = !n; $('#bolsa-n').textContent = n; $('#bolsa-total').textContent = n ? reais(subtotal()) : 'Sacola';
  $('.px', b).style.backgroundImage = `url(${url(n ? 'bauAberto' : 'bau')})`; b.setAttribute('aria-label', n ? `Abrir sacola, ${n} ${n > 1 ? 'itens' : 'item'}, ${reais(subtotal())}` : 'Abrir sacola vazia');
}

// ---------- jogo da abertura ----------
function jogo() {
  const raiz = $('#inicio'), ver = (id, sim) => { $(id).hidden = !sim; };
  let pulos = 0, fim;
  const anunciar = (titulo, texto) => { const a = $('#anuncio'); a.innerHTML = `<strong>${esc(titulo)}</strong><span>${esc(texto)}</span>`; a.hidden = false; a.classList.remove('entra'); void a.offsetWidth; a.classList.add('entra'); };
  const AO = {
    pontos: ({ pts, moedas }) => { $('#pontos').textContent = pts; $('#moedas').textContent = moedas; },
    vidas: n => { const v = $('#vidas'); v.innerHTML = [0, 1, 2].map(i => px(i < n ? 'coracao' : 'coracaoVazio')).join(''); v.setAttribute('aria-label', `${n} ${n === 1 ? 'vida' : 'vidas'}`); v.classList.remove('bate'); void v.offsetWidth; v.classList.add('bate'); },
    fase: ({ fase, nome }) => { faseSom(fase); $('#fase-n').textContent = `Fase ${fase}`; anunciar(`Fase ${fase}`, nome); },
    entrega: ({ valor, fase, nome }) => { tocar('entrega'); ver('#dica', false); faseSom(fase); $('#fase-n').textContent = `Fase ${fase}`; anunciar('Pizza entregue!', `+${valor} pontos. Fase ${fase}: ${nome}`); },
    trajeto: v => { const n = Math.round(v * 100); if (n !== AO.antes) { AO.antes = n; $('#trajeto').style.setProperty('--v', `${n}%`); } },
    poder: p => { const e = $('#poder'); e.hidden = !p; if (p) e.innerHTML = px(p) + (p === 'ima' ? 'Ímã' : 'Escudo'); },
    pulo: () => { tocar('pulo'); if (++pulos === 3) ver('#dica', false); },
    pausa: () => { modoSom('quieto'); ver('#pausa', true); ver('#dica', false); ver('#anuncio', false); $('#continuar').focus({ preventScroll: true }); },
    fim: ({ pts, moedas, entregas }) => {
      const antes = recorde(), r = recorde(pts), novo = pts > antes; fim = { pts, entregas }; tocar('fim'); modoSom('quieto'); ver('#dica', false); ver('#pausar', false); ver('#poder', false);
      setTimeout(() => {
        if (cena.modo !== 'fim') return; const qt = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
        $('#fim-pts').innerHTML = `<b>${pts}</b> pontos<br>${qt(entregas, 'pizza entregue', 'pizzas entregues')} e ${qt(moedas, 'moeda', 'moedas')}`; $('#fim-rec').textContent = novo ? 'Novo recorde!' : `Seu recorde é ${r}`; $('#fim-rec').classList.toggle('novo', novo);
        if (novo) tocar('recorde'); $('#recorde').textContent = r; ver('#fim', true); $('#de-novo').focus({ preventScroll: true });
      }, 1100);
    },
  };
  const cena = criarCena($('#cena'), (o, dados) => (AO[o] ? AO[o](dados) : tocar(o)));
  const comecar = () => {
    raiz.classList.add('jogando'); ver('#placar', true); ver('#pausar', true); ver('#dica', true); ver('#fim', false); ver('#pausa', false); pulos = 0; $('#recorde').textContent = recorde();
    scrollTo({ top: 0, behavior: calmo() ? 'auto' : 'smooth' }); modoSom('jogo'); cena.jogar(); document.activeElement?.blur();
  };
  const parar = () => { if (!raiz.classList.contains('jogando')) return; raiz.classList.remove('jogando'); for (const id of ['#placar', '#dica', '#fim', '#pausa', '#anuncio', '#poder']) ver(id, false); cena.parar(); modoSom('site'); };
  const seguir = () => { ver('#pausa', false); modoSom('jogo'); cena.continuar(); document.activeElement?.blur(); };
  pausarJogo = () => cena.pausar();
  $('#jogar').onclick = comecar; $('#de-novo').onclick = comecar; $('#sair-jogo').onclick = parar; $('#pausar').onclick = () => cena.pausar(); $('#continuar').onclick = seguir; $('#sair-pausa').onclick = parar; $('#fim-cardapio').addEventListener('click', parar);
  $('#desafiar').onclick = async () => {
    const link = location.origin + location.pathname, texto = `Fiz ${fim.pts} pontos entregando pizza no castelo do Reino. Duvido você passar!`;
    if (navigator.share) { try { await navigator.share({ text: texto, url: link }); } catch { /* a pessoa desistiu de enviar */ } } else open(`https://wa.me/?text=${encodeURIComponent(`${texto} ${link}`)}`, '_blank', 'noopener');
  };
  raiz.addEventListener('pointerdown', e => { if (!e.target.closest('button, a, .fim')) cena.pular(); });
  for (const s of ['pointerup', 'pointercancel']) addEventListener(s, () => cena.soltar());
  $('#cena').addEventListener('contextmenu', e => e.preventDefault()); // segurar o dedo não abre menu
  addEventListener('keydown', e => {
    if (aberta || !raiz.classList.contains('jogando')) return;
    const pulo = ['Space', 'ArrowUp', 'KeyW'].includes(e.code);
    if (cena.modo === 'jogo') { if (pulo) { e.preventDefault(); if (!e.repeat) cena.pular(); } else if (e.code === 'KeyP' || e.code === 'Escape') cena.pausar(); }
    else if (cena.modo === 'pausa') { if (e.code === 'Escape') parar(); else if (e.code === 'KeyP' || (pulo && e.target.tagName !== 'BUTTON')) { e.preventDefault(); seguir(); } }
    else if (e.code === 'Escape') parar();
  });
  addEventListener('keyup', e => { if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) cena.soltar(); });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) parar(); }).observe(raiz);
}

// ---------- início ----------
const raizCss = document.documentElement.style;
raizCss.setProperty('--tijolos', `url(${tijolos()})`); [1, 2, 3].forEach(i => raizCss.setProperty(`--chama${i}`, `url(${url('chama' + i)})`));
pintarIcones(document);
const som = $('#som'), pintarSom = () => { som.setAttribute('aria-pressed', somLigado()); $('.px', som).style.backgroundImage = `url(${url(somLigado() ? 'som' : 'mudo')})`; };
som.onclick = () => { recado(alternarSom() ? 'Som ligado' : 'Som desligado'); pintarSom(); }; pintarSom();
prepararSom(criarPortao(pintarSom)); // com o portão fechado, o som espera a pessoa entrar
if (!lgpd()) $('#lgpd').hidden = false; $('#lgpd-ok').onclick = () => { lgpd(1); $('#lgpd').hidden = true; };
jogo();

await carregar();
desenharLoja(); desenharCardapio(); pintarBolsa();
ouvir(q => {
  if (q === 'cardapio') desenharCardapio();
  if (q === 'cardapio' || q === 'loja') desenharLoja();
  pintarBolsa(); redesenhar();
  if (tela === 'finalizar' && LAT.open && $('#resumo')) $('#resumo').innerHTML = resumo();
});
const alvo = new URLSearchParams(location.search).get('c'), ancora = location.hash;
if (alvo) { history.replaceState(null, '', ENDERECO); abrirFicha(alvo); } else if (ancora.length > 1) document.getElementById(ancora.slice(1))?.scrollIntoView();
atualizar();
setInterval(() => { if (!document.hidden) atualizar(); }, 3 * 60e3);
setInterval(() => { const st = situacao(), el = $('#estado'); if (el.textContent !== st.texto) desenharLoja(); }, 20e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - D.aoVivo > 60e3) atualizar(); });
