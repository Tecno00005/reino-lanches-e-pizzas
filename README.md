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
| Cena e jogo da abertura (fases, velocidade, vidas) | `js/cena.js` |
| Portão de entrada e a animação da ponte | `js/portao.js` e `.portao` em `css/estilo.css` |
| Música, trilha e efeitos do jogo | `js/som.js` |

Depois de mudar qualquer arquivo de `css/` ou `js/`, aumente o número de `?v=` no começo do `index.html`. Sem isso, quem visitou o site há pouco pode misturar arquivo novo com antigo.

## Música

`assets/som/taverna.mp3` é uma jiga original, composta e sintetizada por `ferramentas/musica.py`, sem gravação nem melodia de terceiros. Ela começa no toque em "Entrar no castelo", porque os navegadores só liberam som depois de um toque, e segue tocando no site; ao começar o jogo, para e dá lugar à trilha de fliperama. O ícone de som no topo silencia as duas.

O script gera um WAV (`python ferramentas/musica.py taverna.wav`, precisa de numpy), que depois é convertido em MP3. O trecho que se repete começa em 0,5 s e dura 2.688.000 amostras a 44.100 Hz, valores usados em `js/som.js`.
