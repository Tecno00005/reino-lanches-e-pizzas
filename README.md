# Reino Lanches e Pizzas

Site de cardápio e pedidos do Reino Lanches e Pizzas, de Imbituva, PR. É um site estático (HTML, CSS e JavaScript), sem etapa de compilação, publicado no GitHub Pages.

## Como funciona

- Produtos, preços, horários, bairros e taxas vêm do cadastro da loja no Meu Cardápio. O site abre com a cópia em `data/cardapio.json` e busca a versão atual logo em seguida.
- O pedido é montado no site e enviado como mensagem para o WhatsApp da loja. Ele não entra no painel do Meu Cardápio.
- Sacola, perfil e histórico ficam só no aparelho do cliente.

## Rodar no computador

```
python -m http.server 8765
```

Depois abra http://localhost:8765.

## Atualizar a cópia do cardápio

Só é necessário de vez em quando, para o site abrir já com os dados recentes mesmo se o Meu Cardápio estiver fora do ar.

```
node ferramentas/atualizar-cardapio.mjs
```

## Onde mexer

| O quê | Arquivo |
| --- | --- |
| Textos da abertura e dos horários | `index.html` |
| Cores, letras e tamanhos | `css/estilo.css` |
| Nome e cor de cada sala do cardápio | `SALAS`, em `js/app.js` |
| Regras de preço, horário e mensagem do WhatsApp | `js/loja.js` |
| Desenhos em pixel | `js/sprites.js` |
| Cena e jogo da abertura | `js/cena.js` |
