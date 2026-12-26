# LP Celulares

**[Abrir o site](https://nuvrix-group.github.io/lps-demonstrativos/lp-celulares/)** · [Área da loja](https://nuvrix-group.github.io/lps-demonstrativos/lp-celulares/gerencia.html)

Site de uma loja de celular, no estilo das páginas da Apple. O celular da abertura é 3D: chega girando, acompanha a rolagem e a pessoa gira com o dedo. Na parte de conserto ele abre em camadas.

Os celulares são desenho nosso, sem marca de ninguém. Os scripts que fazem os modelos ficam fora deste repositório, na pasta `_modelos-3d-celular`.

**Trocar a cor do celular da abertura.** Está em `AZUL`, no começo do 3D em `js/site.js`: `cor` é a tampa de trás, `moldura` é o metal em volta.

**Fotos da vitrine.** Saíram do mesmo modelo 3D. Na loja de verdade, entram as fotos dos aparelhos que ela vende.

**Celular fraco ou antigo.** Se o aparelho não abre 3D, aparece uma imagem parada no lugar. Quem pediu menos movimento no sistema também vê a página parada.

**WhatsApp.** Os links ainda não têm número: troque `https://wa.me/?text=` por `https://wa.me/55DDDNÚMERO?text=`, ou ponha o número na aba Loja.

**Letra.** No iPhone e no Mac usa a letra do próprio aparelho; no resto, Inter (Google Fonts).

## Área da loja

Fica em `gerencia.html`, pelo link no rodapé. O gerente muda preço, foto, produto e o número do WhatsApp; o funcionário responde clientes e cuida dos produtos, sem mexer no preço.

O que se muda fica guardado só naquele aparelho. Para uma loja de verdade faltam o banco de dados e a senha.
