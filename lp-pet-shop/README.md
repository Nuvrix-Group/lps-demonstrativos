# LP Pet Shop

**[Abrir o site](https://nuvrix-group.github.io/lps-demonstrativos/lp-pet-shop/)** · [Área da loja](https://nuvrix-group.github.io/lps-demonstrativos/lp-pet-shop/gerencia.html)

Página de demonstração de um pet shop com banho e tosa. HTML, CSS e JS puros, sem dependência e sem build: abra `index.html` por um servidor local.

**Ideia.** Na abertura, o filhote ocupa a tela de orelha a orelha e as orelhas passam na frente do nome. Na vitrine, cada produto mora em uma casinha de cachorro.

**Cores.** Laranja `#DF692D` (medido no fundo da foto), azul-escuro `#0A173C` no texto e nos botões, azul-céu `#BFE5F5` na vitrine. Os telhados variam entre laranja, azul, rosa e amarelo.

**Fontes.** Bagel Fat One na marca e nos títulos, Rubik 400, 600 e 700 no resto (Google Fonts).

**Abertura.** A foto entra duas vezes: uma inteira atrás do nome e outra recortada no contorno das orelhas, na frente. Trocar a foto pede um recorte novo (`clip-path` em `.frente`).

**Banho e tosa.** Os três serviços também aparecem na área da loja, então preço e foto mudam por lá. O botão manda "Quero marcar horário" pelo WhatsApp.

**Fotos.** Unsplash, listadas em `fotos.json`. No site de cada loja, usar as fotos da própria loja.

**WhatsApp.** Os links ainda não têm número: troque `https://wa.me/?text=` por `https://wa.me/55DDDNÚMERO?text=`, ou ponha o número na aba Loja.

## Área da loja

- `gerencia.html`, pelo link "Área da loja" no rodapé. Gerente vê tudo; funcionário responde clientes e cuida dos produtos, sem mudar preço.
- Os produtos vêm da própria `index.html`. O que a gerência muda fica guardado no aparelho (localStorage) e o `js/loja.js` aplica na página do cliente. O número do WhatsApp da loja também se põe ali, na aba Loja.
- Para uma loja de verdade faltam banco de dados (a mudança valer em todos os aparelhos) e senha para entrar.
- `js/loja.js`, `js/gerencia.js` e `css/gerencia.css` são iguais em todos os sites de loja. O que é desta loja está em `js/gerencia-dados.js` e `css/gerencia-tema.css`.
- "Voltar tudo ao início", na aba Loja, apaga as mudanças do aparelho.
