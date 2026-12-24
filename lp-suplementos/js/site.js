/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* LP Suplementos: filtro da prateleira por tipo. A página funciona sem este arquivo.
   Usa data-fora para não brigar com o hidden, que é da gerência. */
(() => {
  const vitrine = document.querySelector('[data-vitrine]'), vazio = document.querySelector('[data-vazio]');
  const filtros = [...document.querySelectorAll('[data-filtro]')], parado = matchMedia('(prefers-reduced-motion: reduce)');
  filtros.forEach((b) => b.addEventListener('click', () => {
    filtros.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    const tipo = b.dataset.filtro;
    let sobrou = 0;
    vitrine.querySelectorAll('[data-produto]').forEach((p) => {
      const fora = !!tipo && p.dataset.tipo !== tipo;
      p.toggleAttribute('data-fora', fora);
      if (!fora && !p.hidden) sobrou++;
    });
    vazio.hidden = sobrou > 0;
    const faixa = b.parentElement;
    faixa.scrollTo({ left: b.offsetLeft - faixa.clientWidth / 2 + b.offsetWidth / 2, behavior: parado.matches ? 'auto' : 'smooth' });
  }));
})();
