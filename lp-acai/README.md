# LP Açaí

**[Abrir o site](https://nuvrix-group.github.io/lps-demonstrativos/lp-acai/)** · [Área da loja](https://nuvrix-group.github.io/lps-demonstrativos/lp-acai/gerencia.html)

Página única em HTML, CSS e JS puros. Abra `index.html` ou sirva a pasta em qualquer servidor estático.

**Ideia.** Amarelo cheio com o roxo do açaí por cima. O amarelo da página é o mesmo da foto da abertura,
então a foto entra sem emenda e a casquinha passa na frente do nome.

**Cores.** Amarelo `#FEE037`, açaí `#2B0A33`, polpa `#6E1C73`, leite `#FFFDF5`. As cores dos blocos de sorvete e picolé vêm
de cada foto e ficam no próprio produto (`style="--fundo; --tinta"`).

**Fontes.** Shrikhand (marca e títulos) e Onest 400 e 600 (o resto), pelo Google Fonts.

**Fotos.** Pelo endereço do Unsplash; a lista com autor e uso está em `fotos.json`.

**Vitrine.** Cada produto é um `article[data-produto]` dentro de um `data-vitrine`. O desenho segue a ordem dos produtos
à vista: dá para esconder um (`hidden`) ou acrescentar outro no fim sem mexer no CSS.

## Área da loja

- `gerencia.html`, pelo link "Área da loja" no rodapé. Gerente vê tudo; funcionário responde clientes e cuida dos produtos, sem mudar preço.
- Os produtos vêm da própria `index.html`. O que a gerência muda fica guardado no aparelho (localStorage) e o `js/loja.js` aplica na página do cliente. O número do WhatsApp da loja também se põe ali, na aba Loja.
- Para uma loja de verdade faltam banco de dados (a mudança valer em todos os aparelhos) e senha para entrar.
- `js/loja.js`, `js/gerencia.js` e `css/gerencia.css` são iguais em todos os sites de loja. O que é desta loja está em `js/gerencia-dados.js` e `css/gerencia-tema.css`.
- "Voltar tudo ao início", na aba Loja, apaga as mudanças do aparelho.
