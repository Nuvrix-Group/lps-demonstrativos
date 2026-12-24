# LP Farmácia

**[Abrir o site](https://nuvrix-group.github.io/lps-demonstrativos/lp-farmacia/)** · [Área da loja](https://nuvrix-group.github.io/lps-demonstrativos/lp-farmacia/gerencia.html)

Página de demonstração de uma farmácia. HTML, CSS e JS puros, sem dependência e sem build: abra `index.html` por um servidor local.

**Ideia.** A cruz da fachada. Na abertura ela é montada com cinco fotos, e cada braço leva ao produto. Na vitrine, foto e ficha se alternam como um tabuleiro, com uma cruz verde em cada encontro.

**Cores.** Menta `#E4F4EB` no fundo, verde `#12BC6C` nas cruzes e na parte da receita, verde-escuro `#053B2B` no texto e nos botões.

**Fonte.** Gabarito 400, 600 e 800 (Google Fonts).

**Fotos.** Unsplash, listadas em `fotos.json`. No site de cada loja, usar as fotos da própria loja.

**WhatsApp.** Os links ainda não têm número: troque `https://wa.me/?text=` por `https://wa.me/55DDDNÚMERO?text=`, ou ponha o número na aba Loja.

## Para uma farmácia de verdade

A vitrine não mostra remédio de propósito. A RDC 44/2009 da Anvisa, artigos 52 a 59, trata de pedido pela internet:

- Só farmácia aberta ao público, com farmacêutico presente no horário de funcionamento.
- O pedido é feito pelo site da própria farmácia, em endereço `.com.br`.
- A página principal mostra razão social, nome fantasia, CNPJ, endereço, horário, telefone, nome e CRF do farmacêutico, licença sanitária e a autorização da Anvisa (AFE).
- Remédio com receita não pode ter foto nem propaganda no site. Preço, só em lista sem imagem.
- Pedido de remédio com receita: o farmacêutico avalia a receita antes da venda.
- Remédio controlado tem regra própria.

Antes de publicar para uma farmácia, confirme a lista com o farmacêutico responsável e a vigilância sanitária.

## Área da loja

- `gerencia.html`, pelo link "Área da loja" no rodapé. Gerente vê tudo; funcionário responde clientes e cuida dos produtos, sem mudar preço.
- Os produtos vêm da própria `index.html`. O que a gerência muda fica guardado no aparelho (localStorage) e o `js/loja.js` aplica na página do cliente. O número do WhatsApp da loja também se põe ali, na aba Loja.
- Para uma loja de verdade faltam banco de dados (a mudança valer em todos os aparelhos) e senha para entrar.
- `js/loja.js`, `js/gerencia.js` e `css/gerencia.css` são iguais em todos os sites de loja. O que é desta loja está em `js/gerencia-dados.js` e `css/gerencia-tema.css`.
- "Voltar tudo ao início", na aba Loja, apaga as mudanças do aparelho.
