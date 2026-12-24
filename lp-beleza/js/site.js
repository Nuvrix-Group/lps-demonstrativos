/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* LP Beleza: na abertura, o batom sobe do tubo quando a foto termina de abrir (ou em 2,5 s, se ela demorar). */
(() => {
  const abertura = document.querySelector('.abertura'), base = document.querySelector('.base');
  const sobe = () => requestAnimationFrame(() => requestAnimationFrame(() => abertura.classList.add('pronta')));
  if (base.complete) sobe(); else { base.addEventListener('load', sobe); setTimeout(sobe, 2500); }
})();
