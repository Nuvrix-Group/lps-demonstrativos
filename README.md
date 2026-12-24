# LPs demonstrativas

> **Uso reservado.** Este código é da Nuvrix Group. Só a Nuvrix Group e as pessoas que fazem parte dela podem usar. Copiar, modificar, publicar ou vender, inteiro ou em parte, exige autorização por escrito. Veja a [LICENSE](LICENSE).

Quatro sites de demonstração para mostrar a lojas. Cada pasta é um site completo.

| Pasta | Site |
|---|---|
| [`lp-acai`](lp-acai) | LP Açaí |
| [`lp-joias`](lp-joias) | LP Joias |
| [`lp-suplementos`](lp-suplementos) | LP Suplementos |
| [`lp-beleza`](lp-beleza) | LP Beleza |

Cada site tem duas partes:

- **Cliente** (`index.html`): abertura, produtos, localização e pedido pelo WhatsApp.
- **Área da loja** (`gerencia.html`, link no rodapé): o gerente muda preço, produto, foto e aviso, vê o resumo do dia e as vantagens do site. O funcionário responde clientes e cuida dos produtos, sem mudar preço.

## Abrir no computador
HTML, CSS e JavaScript puros, sem instalação. A área da loja precisa de um servidor local. Com o Node instalado, rode na pasta do repositório:

```
npx serve
```

## Para uma loja de verdade
- Trocar "LP Joias" pelo nome da loja e as fotos pelas da própria loja.
- Pôr o número do WhatsApp da loja nos links.
- Banco de dados e senha. Hoje as mudanças da área da loja ficam só no aparelho de quem mexeu.

## Direitos
© 2026 Nuvrix Group. Todos os direitos reservados. Os ícones Lucide, as fontes Archivo e Big Shoulders Display e as fotos do Unsplash são de outros autores e seguem as licenças deles ([`terceiros`](terceiros)).
