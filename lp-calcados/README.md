# LP Calçados

**[Abrir o site](https://nuvrix-group.github.io/lps-demonstrativos/lp-calcados/)** · [Área da loja](https://nuvrix-group.github.io/lps-demonstrativos/lp-calcados/gerencia.html)

Página de demonstração de uma loja de calçados. HTML, CSS e JS puros, sem dependência e sem build: abra `index.html` por um servidor local.

Na abertura, um par de tênis vem andando e, conforme a pessoa rola a página, segue a caminhada. Cada piso troca o calçado: tênis no asfalto, chinelo na areia, bota na terra e scarpin no ladrilho. Dá para girar o par com o dedo ou com o mouse. A vitrine é uma faixa de pedestre, e cada par pisa numa listra branca. Embaixo, uma fita métrica mede uma pegada na areia.

O fundo é cor de asfalto `#24262B`, a listra é branca `#F4F2EC`, a areia é `#D9BA84` e a localização é vermelha `#C9261D`. Os títulos usam Anybody 900 e o resto, Hanken Grotesk 500 e 700 (Google Fonts).

A caminhada está em `js/passo3d.js`, com os quatro pares em `modelo/passo.z` (`passo.bin` é o mesmo arquivo sem compactar, para navegador antigo). Para mudar a cor de um calçado, mude a lista `CORES` nesse arquivo. O caminho da câmera é a lista `CAM`, em `js/site.js`. Quem pede menos movimento no aparelho vê o par parado. Sem WebGL2, ou com internet lenta, entra a foto do par no mesmo lugar.

As fotos foram desenhadas por nós no Blender, sem marca de ninguém. No site de cada loja, entram as fotos da própria loja, de preferência com o bico para a direita e o fundo transparente. Os scripts ficam fora deste repositório, na pasta `_modelos-3d-calcados`.

Os links do WhatsApp ainda não têm número: troque `https://wa.me/?text=` por `https://wa.me/55DDDNÚMERO?text=`, ou ponha o número na aba Loja.

## Área da loja

- `gerencia.html`, pelo link "Área da loja" no rodapé. Gerente vê tudo; funcionário responde clientes e cuida dos produtos, sem mudar preço.
- Os produtos vêm da própria `index.html`. O que a gerência muda fica guardado no aparelho (localStorage) e o `js/loja.js` aplica na página do cliente. O número do WhatsApp da loja também se põe ali, na aba Loja.
- Para uma loja de verdade faltam banco de dados (a mudança valer em todos os aparelhos) e senha para entrar.
- `js/loja.js`, `js/gerencia.js` e `css/gerencia.css` são iguais em todos os sites de loja. O que é desta loja está em `js/gerencia-dados.js` e `css/gerencia-tema.css`.
- "Voltar tudo ao início", na aba Loja, apaga as mudanças do aparelho.
