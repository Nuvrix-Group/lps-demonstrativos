# LP Beleza

**[Abrir o site](https://nuvrix-group.github.io/lps-demonstrativos/lp-beleza/)** · [Área da loja](https://nuvrix-group.github.io/lps-demonstrativos/lp-beleza/gerencia.html)

Página de demonstração de uma loja de beleza. HTML, CSS e JS puros, sem dependência e sem build: abra `index.html` por um servidor local.

**Ideia.** Blocos de cor cheia, encostados. Cada bloco da vitrine tem a cor do fundo da própria foto, e a borda da foto some nela.
Na abertura, o nome da loja passa por trás do batom, que sobe do tubo uma vez quando a foto abre.

**Cores.** Vermelho `#FF403E` (medido na foto), vinho `#2A0808` no texto, rosa claro `#F8D5D1` de respiro. As outras vêm das fotos.

**Fontes.** Fahkwang 700 na marca e nos títulos, Figtree 400 e 600 no resto (Google Fonts).

**Vitrine.** Cada `article` traz `--fundo` (cor do bloco) e `--tinta` (cor do texto e do botão). As classes `l3` a `l8` dão a largura no
computador; `inteiro` e `meio`, no celular. Cada linha cresce até fechar, então dá para esconder ou acrescentar produto sem abrir buraco.

**Fotos.** Unsplash, listadas em `fotos.json`. No site de cada loja, usar as fotos da própria loja.

**WhatsApp.** Os links ainda não têm número: troque `https://wa.me/?text=` por `https://wa.me/55DDDNÚMERO?text=`.

## Área da loja

- `gerencia.html`, pelo link "Área da loja" no rodapé. Gerente vê tudo; funcionário responde clientes e cuida dos produtos, sem mudar preço.
- Os produtos vêm da própria `index.html`. O que a gerência muda fica guardado no aparelho (localStorage) e o `js/loja.js` aplica na página do cliente. O número do WhatsApp da loja também se põe ali, na aba Loja.
- Para uma loja de verdade faltam banco de dados (a mudança valer em todos os aparelhos) e senha para entrar.
- `js/loja.js`, `js/gerencia.js` e `css/gerencia.css` são iguais em todos os sites de loja. O que é desta loja está em `js/gerencia-dados.js` e `css/gerencia-tema.css`.
- "Voltar tudo ao início", na aba Loja, apaga as mudanças do aparelho.
