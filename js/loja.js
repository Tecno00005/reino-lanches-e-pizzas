// Dados da loja, horário, sacola, pedidos e perfil. Nada aqui mexe na tela.
import { ORIGEM, transformar } from './transformar.js';

export const D = { loja: null, categorias: [], produtos: [], grupos: {}, porId: new Map(), locais: new Set(), aoVivo: 0 };
const ouvintes = new Set();
export const ouvir = f => ouvintes.add(f);
const avisar = oque => ouvintes.forEach(f => f(oque));

const ler = (k, p) => { try { return JSON.parse(localStorage.getItem('reino.' + k)) ?? p; } catch { return p; } };
const gravar = (k, v) => { try { localStorage.setItem('reino.' + k, JSON.stringify(v)); } catch { /* navegação privada */ } };

function aplicar(d) {
  D.loja = d.loja; D.categorias = d.categorias; D.produtos = d.produtos; D.grupos = d.grupos;
  D.porId = new Map(d.produtos.map(p => [p.id, p]));
}

export async function carregar() {
  const d = await (await fetch('data/cardapio.json')).json();
  D.locais = new Set(d.fotosLocais);
  aplicar(d);
}

let assinatura = '';
/** Busca preços, produtos e horários direto do painel da loja. Se falhar, o site segue com a cópia local. */
export async function atualizar() {
  try {
    const pega = async c => { const r = await fetch(ORIGEM + c, { credentials: 'omit', signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status); return r.json(); };
    const [e, p, b, c] = await Promise.all([pega('/api/empresa/'), pega('/api/produtos/venda/DELIVERY'), pega('/api/banners').catch(() => null), pega('/cupons/selecionaveis').catch(() => null)]);
    const novo = transformar(e, p);
    if (!novo.produtos.length || !novo.categorias.length) return;
    D.recebendo = !!e.data.empresa.estaRecebendoPedidos; D.aoVivo = Date.now();
    D.banners = b?.data || []; D.cupons = (c?.data || []).filter(q => q.codigo || q.nome);
    const s = JSON.stringify([novo.categorias, novo.produtos, novo.grupos]), mudou = s !== (assinatura || JSON.stringify([D.categorias, D.produtos, D.grupos]));
    assinatura = s; aplicar(novo); avisar(mudou ? 'cardapio' : 'loja');
  } catch { /* segue com a cópia local */ }
}

export const foto = img => { const id = img.replace(/\.\w+$/, ''); return D.locais.has(id) ? `assets/produtos/${id}.webp` : `${ORIGEM}/images/empresa/${img}`; };
export const reais = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// ---------- horário (Brasília, UTC-3) ----------
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const min = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const agora = () => {
  const teste = location.hostname === 'localhost' && sessionStorage.getItem('reino.agora');
  return new Date((teste ? Date.parse(teste) : Date.now()) - 3 * 3600e3);
};

export function situacao() {
  const n = agora(), dia = n.getUTCDay(), m = n.getUTCHours() * 60 + n.getUTCMinutes(), real = n.getTime() + 3 * 3600e3;
  const teste = location.hostname === 'localhost' && sessionStorage.getItem('reino.agora');
  const hoje = D.loja.horarios.find(h => h.dia === dia && m >= min(h.abre) && m < min(h.fecha));
  const pausa = D.loja.pausas.some(p => real >= Date.parse(p.de) && real <= Date.parse(p.ate));
  const vivo = !teste && Date.now() - D.aoVivo < 5 * 60e3;
  if (vivo ? D.recebendo : hoje && !pausa) return { aberta: true, texto: hoje ? `Aberto até ${hoje.fecha}` : 'Aberto agora' };
  if (hoje) return { aberta: false, texto: 'Pedidos pausados agora', detalhe: D.loja.avisoFechada || 'A loja pausou os pedidos por um momento.' };
  for (let i = 0; i < 8; i++) {
    const d = (dia + i) % 7, h = D.loja.horarios.find(q => q.dia === d && (i > 0 || m < min(q.abre)));
    if (h) { const q = i === 0 ? 'hoje' : i === 1 ? 'amanhã' : DIAS[d]; return { aberta: false, texto: `Fechado, abre ${q} às ${h.abre}`, detalhe: `Abrimos ${q} às ${h.abre}.` }; }
  }
  return { aberta: false, texto: 'Fechado no momento', detalhe: '' };
}

export function semana() {
  const hoje = agora().getUTCDay();
  return [1, 2, 3, 4, 5, 6, 0].map(d => { const h = D.loja.horarios.filter(q => q.dia === d); return { nome: DIAS[d], hoje: d === hoje, texto: h.length ? h.map(q => `${q.abre} às ${q.fecha}`).join(', ') : 'Fechado' }; });
}

// ---------- preço ----------
/** item: { id, qtd, tam, sabor2, esc: { [grupo]: { [opcao]: quantidade } }, obs } */
export function unitario(item) {
  const p = D.porId.get(item.id); if (!p) return 0;
  let v = p.preco;
  if (p.tam) {
    const t = q => q?.tam?.find(z => z.id === item.tam)?.preco || 0;
    v = Math.max(t(p), item.sabor2 ? t(D.porId.get(item.sabor2)) : 0);
  }
  for (const g of p.grupos) for (const [o, q] of Object.entries(item.esc?.[g] || {})) v += (D.grupos[g].ops.find(z => z.id === +o)?.valor || 0) * q;
  return v;
}

/** Lista o que falta escolher para o item ser válido. */
export function faltas(item) {
  const p = D.porId.get(item.id), f = [];
  if (p.tam && !p.tam.some(t => t.id === item.tam)) f.push({ alvo: 'tam', texto: 'o tamanho' });
  if (item.dois && !item.sabor2) f.push({ alvo: 'sabor2', texto: 'o segundo sabor' });
  for (const g of p.grupos) {
    const G = D.grupos[g], n = Object.values(item.esc?.[g] || {}).reduce((a, b) => a + b, 0);
    if (n < G.min) f.push({ alvo: 'g' + g, texto: G.min > 1 ? `${G.min} itens em "${G.nome}"` : G.nome.toLowerCase().replace(/^escolha (o |seu |a )?/, '') });
  }
  return f;
}

export function detalhes(item) {
  const p = D.porId.get(item.id), L = []; if (!p) return L;
  const t = p.tam?.find(z => z.id === item.tam); if (t) L.push(`${t.nome}, ${t.pedacos} pedaços`);
  if (item.sabor2) L.push(`Meio ${p.nome}, meio ${D.porId.get(item.sabor2)?.nome ?? '?'}`);
  for (const g of p.grupos) {
    const ops = Object.entries(item.esc?.[g] || {}).map(([o, q]) => { const z = D.grupos[g].ops.find(k => k.id === +o); return z && (q > 1 ? `${q}x ${z.nome}` : z.nome); }).filter(Boolean);
    if (ops.length) L.push(/^borda/i.test(D.grupos[g].nome) ? ops.join(', ') : `${D.grupos[g].nome.replace(/^escolha (o |seu |a )?/i, '').replace(/^./, c => c.toUpperCase())}: ${ops.join(', ')}`);
  }
  if (item.obs) L.push(`Obs.: ${item.obs}`);
  return L;
}

// ---------- sacola ----------
export let sacola = ler('sacola', []);
const salvarSacola = () => { gravar('sacola', sacola); avisar('sacola'); };
export const validos = () => sacola.filter(i => D.porId.has(i.id) && !D.porId.get(i.id).fora && !faltas(i).length && (!i.sabor2 || D.porId.has(i.sabor2)));
export const quantos = () => sacola.reduce((a, i) => a + i.qtd, 0);
export const subtotal = () => validos().reduce((a, i) => a + unitario(i) * i.qtd, 0);
export function guardar(item) {
  const k = i => JSON.stringify([i.id, i.tam, i.sabor2, i.esc, i.obs || '']);
  if (item.uid) { const n = sacola.findIndex(i => i.uid === item.uid); if (n >= 0) { sacola[n] = item; return salvarSacola(); } }
  const igual = sacola.find(i => k(i) === k(item));
  if (igual) igual.qtd += item.qtd; else sacola.push({ ...item, uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
  salvarSacola();
}
export function mudarQtd(uid, d) { const i = sacola.find(q => q.uid === uid); if (!i) return; i.qtd += d; if (i.qtd < 1) sacola = sacola.filter(q => q !== i); salvarSacola(); }
export function esvaziar() { sacola = []; salvarSacola(); }

// ---------- perfil e pedidos (ficam só neste aparelho) ----------
export const perfil = () => ler('perfil', {});
export const salvarPerfil = p => { gravar('perfil', p); avisar('perfil'); };
export const pedidos = () => ler('pedidos', []);
export function registrarPedido(p) { gravar('pedidos', [p, ...pedidos()].slice(0, 30)); avisar('pedidos'); }
export function apagarTudo() { ['perfil', 'pedidos', 'sacola', 'recorde', 'lgpd'].forEach(k => localStorage.removeItem('reino.' + k)); sacola = []; avisar('sacola'); avisar('perfil'); }
export const recorde = v => { if (v != null && v > ler('recorde', 0)) gravar('recorde', v); return ler('recorde', 0); };
export const lgpd = v => { if (v) gravar('lgpd', 1); return ler('lgpd', 0); };

// ---------- finalização ----------
export const taxa = c => { if (c.como !== 'entrega') return 0; const b = D.loja.entrega.bairros.find(z => z.id === +c.bairro); if (!b) return null; const fg = D.loja.entrega.freteGratis; return fg && subtotal() >= fg ? 0 : b.valor; };
export const COMO = { entrega: 'Receber em casa', retirar: 'Retirar no balcão', local: 'Comer no local' };

export function mensagem(c) {
  const L = ['*Novo pedido pelo site*', ''], tx = taxa(c) || 0;
  for (const i of validos()) { L.push(`*${i.qtd}x ${D.porId.get(i.id).nome}* (${reais(unitario(i) * i.qtd)})`); for (const d of detalhes(i)) L.push(`   ${d}`); }
  L.push('', `Subtotal: ${reais(subtotal())}`);
  if (c.como === 'entrega') L.push(`Entrega: ${reais(tx)}`);
  L.push(`*Total: ${reais(subtotal() + tx)}*`, '', `*${COMO[c.como]}*`, `Nome: ${c.nome}`);
  if (c.fone) L.push(`Telefone: ${c.fone}`);
  if (c.como === 'entrega') {
    L.push(`Endereço: ${c.rua}, ${c.numero}${c.compl ? `, ${c.compl}` : ''}`, `Bairro: ${D.loja.entrega.bairros.find(z => z.id === +c.bairro).nome}`);
    if (c.ref) L.push(`Referência: ${c.ref}`);
  }
  L.push(`Pagamento: ${D.loja.pagamentos.find(p => p.id === c.pag)?.nome ?? c.pag}${c.pag === 'dinheiro' && c.troco ? ` (troco para R$ ${c.troco})` : ''}`);
  if (c.cupom) L.push(`Cupom: ${c.cupom}`);
  return L.join('\n').replace(/ /g, ' ');
}
export const zapLink = t => `https://wa.me/55${D.loja.zap}${t ? `?text=${encodeURIComponent(t)}` : ''}`;
