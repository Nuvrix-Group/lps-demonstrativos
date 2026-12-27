# LP Salão de Beleza

**[Abrir o site](https://nuvrix-group.github.io/lps-demonstrativos/lp-salao-de-beleza/)** · [Área da loja](https://nuvrix-group.github.io/lps-demonstrativos/lp-salao-de-beleza/gerencia.html)

Página de demonstração de um salão de beleza. HTML, CSS e JS puros, sem dependência e sem build: abra `index.html` por um servidor local.

A abertura é um cabelo comprido que balança com o dedo ou com o mouse. Conforme a pessoa rola a página, ele passa pelos serviços: a escova alisa, a tesoura tira as pontas, o pincel muda a cor de castanho para acobreado e, no fim, ele vira uma trança. Embaixo vem a tabela de serviços, cada um com a sua ferramenta e um botão para marcar horário no WhatsApp. Depois, o convite para mandar duas fotos: a do cabelo hoje e a do cabelo que a pessoa quer.

A parede é verde-abacate `#C5CF74`, a tabela é clara `#F1F4E0`, o acobreado é `#A63C12` e o texto é verde-escuro `#1C2914`. Os títulos usam Elsie Swash Caps 900 e o resto, Instrument Sans 500 e 700 (Google Fonts).

O cabelo está em `js/cabelo3d.js`: são 2.300 mechas finas desenhadas direto na placa de vídeo. As ferramentas ficam em `modelo/salao.z` (`salao.bin` é o mesmo arquivo sem compactar, para navegador antigo). As cores do castanho e do acobreado são as listas `CAST` e `COBRE` nesse arquivo; o enquadramento de cada momento é a lista `CAM`, em `js/site.js`. Quem pede menos movimento no aparelho vê o cabelo parado. Sem WebGL2, ou em aparelho lento, entra a foto do mesmo cabelo.

As imagens foram desenhadas por nós, sem marca de ninguém. No site de cada salão entram as fotos do próprio salão. Os scripts ficam fora deste repositório, na pasta `_modelos-3d-salao`.

Os links do WhatsApp ainda não têm número: troque `https://wa.me/?text=` por `https://wa.me/55DDDNÚMERO?text=`, ou ponha o número na aba Loja.

## Área da loja

- `gerencia.html`, pelo link "Área da loja" no rodapé. Gerente vê tudo; funcionário responde clientes e cuida dos serviços, sem mudar preço.
- Os serviços vêm da própria `index.html`. O que a gerência muda fica guardado no aparelho (localStorage) e o `js/loja.js` aplica na página do cliente.
- Para um salão de verdade faltam banco de dados (a mudança valer em todos os aparelhos) e senha para entrar.
- `js/loja.js`, `js/gerencia.js` e `css/gerencia.css` são iguais em todos os sites de loja. O que é do salão está em `js/gerencia-dados.js`, que também troca a palavra "produtos" por "serviços" na tela, e em `css/gerencia-tema.css`.
- "Voltar tudo ao início", na aba Loja, apaga as mudanças do aparelho.
