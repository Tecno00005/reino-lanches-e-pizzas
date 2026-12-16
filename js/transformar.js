// Converte os dados públicos do cardápio da loja no formato enxuto que o site usa.
// Roda em dois lugares: no navegador (atualização ao vivo) e no Node (ferramentas/atualizar-cardapio.mjs).

export const ORIGEM = 'https://reinolanchespizzas.meucardapio.ai';

const MINUSCULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'com', 'em', 'para', 'c/', 's/', 'a', 'o']);

// Só repõe acentos que faltam no cadastro. Nomes próprios da casa (Posseidon, Odim...) ficam como a loja escreveu.
const ACENTOS = {
  oregano: 'orégano', sirio: 'sírio', hamburguer: 'hambúrguer', campones: 'camponês', principe: 'príncipe', barbaro: 'bárbaro',
  mercenario: 'mercenário', aneis: 'anéis', prestigio: 'prestígio', moida: 'moída', maracuja: 'maracujá', pessego: 'pêssego',
  gas: 'gás', catupiri: 'catupiry', agua: 'água', jardin: 'jardim', paraiso: 'paraíso', brasilia: 'brasília', proximo: 'próximo',
  saida: 'saída', sprit: 'sprite',
};
const acentuar = s => s.replace(/\p{L}+/gu, m => {
  const c = ACENTOS[m.toLowerCase()];
  if (!c) return m;
  return m[0] === m[0].toLowerCase() ? c : c[0].toLocaleUpperCase('pt-BR') + c.slice(1);
});

export function semAcento(s) {
  return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// "SHAWARMA MISTO frango" -> "Shawarma Misto Frango"; mantém a grafia da loja, só padroniza caixa e espaços.
export function nomeBonito(s) {
  return acentuar(String(s ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')).split(' ').map((p, i) => {
    if (i > 0 && MINUSCULAS.has(p)) return p;
    if (/^\d/.test(p)) return p;
    if (/^[bcdfghj-np-tv-xz]{3,4}$/.test(p)) return p.toUpperCase();
    return p.replace(/^(\(?)(\p{L})/u, (_, a, b) => a + b.toLocaleUpperCase('pt-BR'));
  }).join(' ').replace(/\(p\)/g, '(P)');
}

export function textoBonito(s) {
  let t = String(s ?? '').trim().replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1').replace(/,(?=\S)/g, ', ');
  t = acentuar(t.replace(/\p{Lu}{2,}/gu, m => m.toLocaleLowerCase('pt-BR')).replace(/ E /g, ' e ').replace(/feita n chapa/, 'feita na chapa')).replace(/[.,\s]+$/, '');
  return t ? t[0].toLocaleUpperCase('pt-BR') + t.slice(1) : '';
}

const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
const hora = h => String(h ?? '').slice(0, 5);

function grupo(g) {
  return {
    nome: textoBonito(g.nome),
    multi: g.tipo === 'multipla-escolha',
    repete: !!g.podeRepetirItem,
    min: num(g.qtdMinima) || (g.obrigatorio ? 1 : 0),
    max: num(g.qtdMaxima) || (g.tipo === 'multipla-escolha' ? 99 : 1),
    ops: (g.opcoesDisponiveis || [])
      .filter(o => o.disponivel !== false && o.disponivelParaDelivery !== false)
      .map(o => ({ id: o.id, nome: nomeBonito(o.nome), valor: num(o.valor) })),
  };
}

export function transformar(respEmpresa, respProdutos) {
  const e = respEmpresa.data.empresa;
  const { categorias, produtos } = respProdutos.data;
  const formas = e.formasDeEntrega || [];
  const entrega = formas.find(f => f.formaDeEntrega?.id === 2) || {};
  const retirar = formas.find(f => f.formaDeEntrega?.id === 1) || {};
  const zap = String(e.numeroWhatsapp?.whatsapp || e.whatsapp || '').replace(/\D/g, '');
  const grupos = {};

  const lista = produtos.filter(p => !p.removido && p.disponivelParaDelivery !== false).map(p => {
    const ids = [...(p.camposAdicionais || [])]
      .sort((a, b) => num(a.adicionalNoProduto?.ordem ?? a.ordem) - num(b.adicionalNoProduto?.ordem ?? b.ordem))
      .map(g => { grupos[g.id] ??= grupo(g); return g.id; });
    const nome = nomeBonito(p.nome);
    let desc = textoBonito(p.descricao);
    if (desc.length < 8 || semAcento(desc) === semAcento(nome)) desc = '';
    const tam = (p.tamanhos || []).filter(t => t.disponivel !== false).map(t => ({
      id: t.template?.id ?? t.id, nome: nomeBonito(t.descricao), pedacos: num(t.qtdePedacos), sabores: num(t.qtdeSabores) || 1, preco: num(t.preco),
    }));
    return {
      id: p.id, cat: p.categoria.id, nome, desc,
      preco: num(p.preco), menor: num(p.menorPreco ?? p.valorMinimo ?? p.preco), antigo: num(p.precoAntigo),
      fora: p.temEstoque === false,
      imgs: [...(p.imagens || [])].sort((a, b) => num(a.ordem) - num(b.ordem)).map(i => i.linkImagem),
      ...(tam.length ? { tam } : {}),
      grupos: ids,
    };
  });

  return {
    loja: {
      nome: e.nome,
      rua: [e.enderecoCompleto?.logradouro, e.enderecoCompleto?.bairro].filter(Boolean).join(', ') || e.endereco,
      cidade: e.enderecoCompleto?.cidade ? `${e.enderecoCompleto.cidade.nome}, ${e.enderecoCompleto.cidade.estado.sigla}` : '',
      cep: e.enderecoCompleto?.cep || '',
      zap, insta: e.instagram || '',
      horarios: (e.horariosFuncionamento || []).filter(h => h.funciona)
        .map(h => ({ dia: h.diaDaSemana, abre: hora(h.horarioAbertura), fecha: hora(h.horarioFechamento) })).sort((a, b) => a.dia - b.dia),
      pausas: (e.pausasProgramadas || []).map(p => ({ de: p.dataInicio, ate: p.dataFim })),
      avisoFechada: e.mensagemPausaProgramada || '',
      entrega: {
        ativa: !!entrega.ativa, min: num(entrega.tempoMinimo), max: num(entrega.tempoMaximo), pedidoMinimo: num(entrega.valorMinimoPedido), freteGratis: num(entrega.valorMinimoFreteGratis),
        bairros: (entrega.zonasDeEntrega || []).map(z => ({ id: z.id, nome: nomeBonito(z.nome), valor: num(z.valor) })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
      },
      retirada: { ativa: !!retirar.ativa, local: !!retirar.permiteComerNoLocal },
      pagamentos: (e.formasDePagamento || []).filter(f => f.exibirCardapio && !f.removida).map(f => ({ id: f.nome, nome: f.descricao })),
    },
    categorias: [...categorias].filter(c => c.disponivel !== false).sort((a, b) => a.posicao - b.posicao).map(c => ({ id: c.id, nome: nomeBonito(c.nome) })),
    produtos: lista,
    grupos,
  };
}
