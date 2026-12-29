# LP Materiais de Construção

**[Abrir o site](https://nuvrix-group.github.io/lps-demonstrativos/lp-materiais-de-construcao/)** · [Área da loja](https://nuvrix-group.github.io/lps-demonstrativos/lp-materiais-de-construcao/gerencia.html)

Página de demonstração de uma loja de material de construção. HTML, CSS e JS puros, sem dependência e sem build: abra `index.html` por um servidor local.

Na abertura, uma casa se constrói conforme a pessoa rola a página, do bloco até a pintura, e no fim anoitece. Dá para girar a casa com o dedo ou com o mouse. A vitrine é uma parede: cada produto é um bloco assentado na massa. A lista da obra é escrita a lápis num pedaço de papel de saco de cimento.

O fundo é amarelo `#FFC93C` na abertura e na localização, cor de massa `#BDB6A9` na vitrine e verde-água `#4DB3A2` na lista. Os blocos variam entre amarelo, verde-água, azul `#17559F`, barro `#AD4123` e cal `#F4EDE0`. O texto e os botões são quase pretos, `#1D1712`.

Os títulos usam Hepta Slab 900, a lista usa Covered By Your Grace e o resto, Barlow 500, 600 e 700 (Google Fonts).

A casa em 3D está em `js/casa3d.js`, com as peças em `modelo/obra.bin`. Para pintar de outra cor, mude `cores` nesse arquivo: `tinta` é a parede e `barrado` é a faixa de baixo. Quem pede menos movimento no aparelho vê a casa pronta e parada. Se o navegador não tem WebGL2, entra uma imagem no lugar.

As fotos foram desenhadas por nós no Blender, sem marca de ninguém. No site de cada loja, entram as fotos da própria loja. Os scripts ficam fora deste repositório, na pasta `_modelos-3d-construcao`.

Os links do WhatsApp ainda não têm número: troque `https://wa.me/?text=` por `https://wa.me/55DDDNÚMERO?text=`, ou ponha o número na aba Loja.

## Área da loja

- `gerencia.html`, pelo link "Área da loja" no rodapé. Gerente vê tudo; funcionário responde clientes e cuida dos produtos, sem mudar preço.
- Os produtos vêm da própria `index.html`. O que a gerência muda fica guardado no aparelho (localStorage) e o `js/loja.js` aplica na página do cliente. O número do WhatsApp da loja também se põe ali, na aba Loja.
- Para uma loja de verdade faltam banco de dados (a mudança valer em todos os aparelhos) e senha para entrar.
- `js/loja.js`, `js/gerencia.js` e `css/gerencia.css` são iguais em todos os sites de loja. O que é desta loja está em `js/gerencia-dados.js` e `css/gerencia-tema.css`.
- "Voltar tudo ao início", na aba Loja, apaga as mudanças do aparelho.
