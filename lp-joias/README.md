# LP Joias

**[Abrir o site](https://nuvrix-group.github.io/lps-demonstrativos/lp-joias/)** · [Área da loja](https://nuvrix-group.github.io/lps-demonstrativos/lp-joias/gerencia.html)

Site de demonstração de uma joalheria, em uma página. HTML, CSS e JavaScript puros: sirva a pasta (a área da loja não abre com dois cliques no arquivo).

- **Ideia**: o dourado das peças é o único dourado da página. Quem faz a peça brilhar é o azul de safira ao lado. Os cantos cortados dos botões repetem a pedra retangular da marca.
- **Cores**: gelo `#EDF0F4`, gelo escuro `#DCE2ED`, safira `#14235E`, tinta `#0B1430`.
- **Fontes**: Belleza (marca e títulos) e Albert Sans (texto), pelo Google Fonts.
- **Fotos**: Unsplash, lista em `fotos.json`. No site da loja entram as fotos da própria loja.
- **Vitrine**: `js/site.js` escolhe o lugar de cada peça para qualquer quantidade e refaz a grade quando uma peça entra ou sai.
- **WhatsApp**: links sem número (`https://wa.me/?text=...`). Para usar o da loja, troque por `https://wa.me/55DDDNÚMERO?text=...`.

## Área da loja

- `gerencia.html`, pelo link "Área da loja" no rodapé. Gerente vê tudo; funcionário responde clientes e cuida dos produtos, sem mudar preço.
- Os produtos vêm da própria `index.html`. O que a gerência muda fica guardado no aparelho (localStorage) e o `js/loja.js` aplica na página do cliente. O número do WhatsApp da loja também se põe ali, na aba Loja.
- Para uma loja de verdade faltam banco de dados (a mudança valer em todos os aparelhos) e senha para entrar.
- `js/loja.js`, `js/gerencia.js` e `css/gerencia.css` são iguais em todos os sites de loja. O que é desta loja está em `js/gerencia-dados.js` e `css/gerencia-tema.css`.
- "Voltar tudo ao início", na aba Loja, apaga as mudanças do aparelho.
