/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* LP Joias: grade e filtro da vitrine. Sem este arquivo a página continua inteira. */
(() => {
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Vitrine ----------
     lugares(n) desenha a grade para n peças: linhas de 3 e de 2 no computador (d); peça de largura cheia
     misturada com pares no celular (m). Nenhuma linha fica pela metade. */
  function lugares(n) {
    const linhas = [];
    for (let resta = n; resta > 0;) {
      const ultima = linhas.length - 1;
      if (resta === 1 && ultima >= 0) { // sobrou uma: ela entra na linha de cima
        if (linhas[ultima] === 2) linhas[ultima] = 3; else linhas.splice(ultima, 1, 2, 2);
        break;
      }
      const quantas = Math.min(resta, linhas.length % 2 ? 2 : 3);
      linhas.push(quantas);
      resta -= quantas;
    }
    const vez = { 2: 0, 3: 0 }; // linhas do mesmo tipo alternam o lado da peça maior
    const d = linhas.flatMap((q) => {
      if (q === 1) return ['larga'];
      const direita = vez[q]++ % 2;
      if (q === 3) return direita ? ['alta', 'baixa', 'grande-dir'] : ['grande', 'alta', 'baixa'];
      return direita ? ['media-esq', 'larga-dir'] : ['larga', 'media'];
    });

    const m = n === 2 ? ['cheia', 'cheia'] : [];
    for (let i = 0; m.length < n; i++) {
      const resta = n - m.length;
      if (resta === 1) m.push('cheia');
      else if (resta === 2 || i % 3 === 2) m.push('par', 'par');
      else m.push('cheia', 'par', 'par');
    }
    return d.map((lugar, i) => ({ d: lugar, m: m[i] }));
  }

  const LARGURA_D = { grande: '48vw', larga: '56vw', alta: '31vw', baixa: '31vw', media: '39vw' };
  const LARGURA_M = { cheia: '100vw', par: '57vw' };

  const grade = document.getElementById('grade');
  const filtro = document.querySelector('.filtro');
  const conta = document.getElementById('conta');
  const pecas = () => [...grade.querySelectorAll('[data-produto]')];
  let tipo = 'Todas', ultima;

  function arrumar() {
    const naLoja = pecas().filter((p) => !p.hidden); // hidden é da gerência; data-fora é do filtro
    filtro.querySelectorAll('button').forEach((b) => {
      const t = b.dataset.filtro;
      b.hidden = t !== 'Todas' && !naLoja.some((p) => p.dataset.tipo === t);
      if (b.hidden && t === tipo) tipo = 'Todas';
    });
    filtro.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtro === tipo)));

    const visiveis = naLoja.filter((p) => {
      const mostra = tipo === 'Todas' || p.dataset.tipo === tipo;
      p.toggleAttribute('data-fora', !mostra);
      return mostra;
    });
    const lugar = lugares(visiveis.length);
    visiveis.forEach((p, i) => {
      const { d, m } = lugar[i];
      p.dataset.d = d;
      p.dataset.m = m;
      const foto = p.querySelector('[data-foto]');
      if (foto?.srcset) foto.sizes = `(min-width: 900px) ${LARGURA_D[d.split('-')[0]]}, ${LARGURA_M[m]}`;
    });
    return visiveis.length;
  }

  if (grade && filtro) {
    filtro.hidden = false;
    filtro.addEventListener('click', (e) => {
      const botao = e.target.closest('button');
      if (!botao || botao.dataset.filtro === tipo) return;
      const trocar = () => {
        tipo = botao.dataset.filtro;
        const n = arrumar();
        conta.textContent = `${tipo}: ${n} ${n === 1 ? 'peça' : 'peças'}`;
      };
      if (!document.startViewTransition || semMovimento.matches) return trocar();
      const todas = pecas();
      todas.forEach((p, i) => { p.style.viewTransitionName = `peca-${i}`; });
      const troca = ultima = document.startViewTransition(trocar);
      troca.ready.catch(() => {}); // outro toque no meio da troca pula esta animação
      troca.finished.finally(() => { if (troca === ultima) todas.forEach((p) => { p.style.viewTransitionName = ''; }); });
    });
    arrumar();
    // a gerência esconde, mostra ou acrescenta peça: a grade se refaz antes de aparecer na tela
    new MutationObserver(arrumar).observe(grade, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }
})();
