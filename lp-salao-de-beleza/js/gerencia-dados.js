/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* O que muda de uma loja para outra na área da loja */
globalThis.GERENCIA = {
  "nome": "LP Salão de Beleza"
};
/* O código da área da loja é o mesmo em todos os sites e fala em produtos. No salão são serviços: aqui a palavra troca na tela. */
(() => {
  'use strict';
  const TROCAS = [['O produto sai', 'O serviço sai'], ['Tirar um produto', 'Tirar um serviço'], ['Produto que acabou', 'Serviço parado'], ['com o produto escrito', 'com o serviço escrito'], ['foto do produto', 'foto do serviço'], ['os produtos', 'os serviços'], ['dos produtos', 'dos serviços'], ['Produtos', 'Serviços'], ['produtos', 'serviços'], ['Produto', 'Serviço'], ['produto', 'serviço']];
  const troca = (t) => TROCAS.reduce((x, [de, para]) => x.replaceAll(de, para), t), tem = /produto/i;
  const passa = (raiz) => {
    if (raiz.nodeType === 3) { if (tem.test(raiz.data)) raiz.data = troca(raiz.data); return; }
    if (raiz.nodeType !== 1) return;
    const w = document.createTreeWalker(raiz, 4); let n; while ((n = w.nextNode())) if (tem.test(n.data)) n.data = troca(n.data);
    for (const el of [raiz, ...raiz.querySelectorAll('[aria-label], [placeholder], [title]')]) for (const a of ['aria-label', 'placeholder', 'title']) { const v = el.getAttribute(a); if (v && tem.test(v)) el.setAttribute(a, troca(v)); }
  };
  passa(document.body); new MutationObserver((l) => l.forEach((m) => m.type === 'childList' ? m.addedNodes.forEach(passa) : passa(m.target))).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
