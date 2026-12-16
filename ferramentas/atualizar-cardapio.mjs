// Atualiza a cópia local do cardápio (data/cardapio.json), usada como reserva quando a internet da loja oscila.
// Uso: node ferramentas/atualizar-cardapio.mjs
import { readdirSync, writeFileSync } from 'node:fs';
import { ORIGEM, transformar } from '../js/transformar.js';

const raiz = new URL('../', import.meta.url);
const json = async c => { const r = await fetch(ORIGEM + c); if (!r.ok) throw new Error(`${c}: ${r.status}`); return r.json(); };
const [empresa, produtos] = [await json('/api/empresa/'), await json('/api/produtos/venda/DELIVERY')];
const dados = transformar(empresa, produtos);
dados.fotosLocais = readdirSync(new URL('assets/produtos/', raiz)).map(f => f.replace(/\.webp$/, ''));
writeFileSync(new URL('data/cardapio.json', raiz), JSON.stringify(dados));
console.log(`${dados.produtos.length} produtos, ${dados.categorias.length} categorias, ${Object.keys(dados.grupos).length} grupos de opções`);
