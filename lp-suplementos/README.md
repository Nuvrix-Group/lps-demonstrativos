# LP Suplementos

**[Abrir o site](https://nuvrix-group.github.io/lps-demonstrativos/lp-suplementos/)** · [Área da loja](https://nuvrix-group.github.io/lps-demonstrativos/lp-suplementos/gerencia.html)

Página de demonstração de uma loja de suplementos. HTML, CSS e JS puros, sem instalação: abra `index.html` em um servidor local.

- **Ideia**: o mundo das anilhas. Concreto claro, borracha preta e uma cor de anilha por tipo de produto, na tampa do pote, no fio da prateleira e no filtro.
- **Cores**: concreto `#DFE1DF`, tampo `#C6CAC7`, borracha `#151515`. Tipos: whey `#D0241C`, creatina `#1D4DB3`, pré-treino `#F2B705`, vitamina `#1C8248`, coqueteleira branca.
- **Fontes** (locais, em `fonts/`): Big Shoulders Display 800/900 nos títulos e números, Archivo no resto. Licença OFL.
- **Imagens**: potes modelados e renderizados para este projeto, sem marca de ninguém. Lista em `fotos.json`.
- **Encaixe da gerência**: `data-vitrine`, `data-produto`, `data-tipo`, `data-nome`, `data-detalhe`, `data-preco`, `data-foto`, `data-zap`, `data-msg`. O filtro usa `data-fora`; `hidden` fica livre. Foto cujo `src` não começa com `img/` recebe o formato de foto comum (4:5, em pé na prateleira); ao trocar o `src`, tire também o `srcset`.

## Área da loja

- `gerencia.html`, pelo link "Área da loja" no rodapé. Gerente vê tudo; funcionário responde clientes e cuida dos produtos, sem mudar preço.
- Os produtos vêm da própria `index.html`. O que a gerência muda fica guardado no aparelho (localStorage) e o `js/loja.js` aplica na página do cliente. O número do WhatsApp da loja também se põe ali, na aba Loja.
- Para uma loja de verdade faltam banco de dados (a mudança valer em todos os aparelhos) e senha para entrar.
- `js/loja.js`, `js/gerencia.js` e `css/gerencia.css` são iguais em todos os sites de loja. O que é desta loja está em `js/gerencia-dados.js` e `css/gerencia-tema.css`.
- "Voltar tudo ao início", na aba Loja, apaga as mudanças do aparelho.
