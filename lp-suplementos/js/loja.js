/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* Dados da loja guardados neste aparelho. Na página do cliente, aplica o que a gerência mudou e anota cada toque no WhatsApp. */
(function (g) {
  const D = document, CHAVE = `${D.documentElement.dataset.loja}.loja.v1`;
  const inicio = () => ({ produtos: {}, novos: [], chamadas: [], feitas: [], aviso: { ligado: false, texto: '' }, whats: '', base: true });
  const ler = () => { try { return Object.assign(inicio(), JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch { return inicio(); } };
  const gravar = (d) => { try { localStorage.setItem(CHAVE, JSON.stringify(d)); return true; } catch { return false; } };
  const mensagem = (modelo, p) => (modelo || 'Olá! Quero o {nome}: {detalhe}.').replaceAll('{nome}', p.nome).replaceAll('{detalhe}', p.detalhe).replace(/:\s*\./, '.');
  const link = (texto, numero) => `https://wa.me/${numero || ''}?text=${encodeURIComponent(texto)}`;
  const Loja = g.Loja = { CHAVE, inicio, ler, gravar, mensagem, link };

  const vitrines = [...D.querySelectorAll('[data-vitrine]')];
  if (!vitrines.length) return;
  const d = ler();

  /* cor do bloco tirada da borda da foto (só nos sites em que o bloco é da cor da foto) */
  const corDaFoto = (img, bloco) => {
    const pintar = () => {
      const c = D.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 24, 24);
      const p = x.getImageData(0, 0, 24, 24).data; const s = [0, 0, 0]; let n = 0;
      for (let i = 0; i < 576; i++) { const l = i % 24, a = (i / 24) | 0; if (l > 1 && l < 22 && a < 22) continue; n++; for (let k = 0; k < 3; k++) s[k] += p[i * 4 + k]; }
      const m = s.map((v) => Math.round(v / n)), lum = m.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
      bloco.style.setProperty('--fundo', `rgb(${m})`); bloco.style.setProperty('--tinta', .2126 * lum[0] + .7152 * lum[1] + .0722 * lum[2] > .179 ? '#000' : '#fff');
    };
    img.complete && img.naturalWidth ? pintar() : img.addEventListener('load', pintar, { once: true });
  };

  const vestir = (el, p) => {
    const q = (s) => el.querySelector(s);
    if (p.nome != null) q('[data-nome]').textContent = p.nome;
    if (p.detalhe != null) q('[data-detalhe]').textContent = p.detalhe;
    if (p.preco != null) q('[data-preco]').textContent = p.preco;
    el.hidden = !!p.fora;
    const limpo = (x) => q(x).textContent.replace(/\s+/g, ' ').trim(), nome = limpo('[data-nome]'), detalhe = limpo('[data-detalhe]'), foto = q('[data-foto]');
    if (p.foto) {
      ['srcset', 'sizes'].forEach((a) => foto.removeAttribute(a)); foto.loading = 'eager'; foto.src = p.foto; foto.classList.add('foto-da-loja');
      if (el.hasAttribute('data-cor-da-foto')) corDaFoto(foto, el);
    }
    if (p.foto || p.nome != null || p.detalhe != null) foto.alt = detalhe ? `${nome}: ${detalhe}` : nome;
    const zap = q('a[data-zap]'); if (!zap) return;
    zap.href = link(mensagem(zap.dataset.msg, { nome, detalhe }));
    if (zap.hasAttribute('aria-label')) zap.setAttribute('aria-label', `Pedir ${nome} pelo WhatsApp`);
  };

  D.querySelectorAll('[data-produto]').forEach((el) => { const p = d.produtos[el.dataset.produto]; if (p) vestir(el, p); });
  d.novos.forEach((p) => {
    const v = vitrines.find((x) => x.dataset.vitrine === p.grupo) || vitrines[0];
    const doTipo = [...v.querySelectorAll('[data-produto]')], molde = doTipo.filter((x) => x.dataset.tipo === p.tipo).pop() || doTipo.pop();
    if (!molde) return;
    const el = molde.cloneNode(true); el.dataset.produto = p.id; el.dataset.tipo = p.tipo; el.id = p.id; el.removeAttribute('data-fora');
    el.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    vestir(el, p); (doTipo.length ? doTipo.pop() : molde).after(el);
  });

  if (d.aviso.ligado && d.aviso.texto.trim()) { const a = D.createElement('p'); a.className = 'aviso-loja'; a.setAttribute('role', 'note'); a.textContent = d.aviso.texto.trim(); D.body.prepend(a);
    /* o menu preso no topo desce a altura do aviso, para um não cobrir o outro */
    const menu = D.querySelector('header'); if (menu && getComputedStyle(menu).position === 'absolute') { const descer = () => { menu.style.marginTop = `${a.offsetHeight}px`; }; descer(); new ResizeObserver(descer).observe(a); }
  }

  /* cada toque no WhatsApp vira uma chamada na área da loja, com a mensagem que o cliente mandou */
  D.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="wa.me"]'); if (!a) return;
    const u = new URL(a.href), texto = u.searchParams.get('text') || '', n = ler(), prod = a.closest('[data-produto]');
    if (n.whats) a.href = link(texto, n.whats);
    n.chamadas.push({ id: `c${Date.now()}`, o: prod ? prod.dataset.produto : a.dataset.zap || 'Conversa', m: texto, t: Date.now() });
    n.chamadas = n.chamadas.slice(-300); gravar(n);
  }, true);

  /* a gerência mudou algo em outra aba, ou o cliente voltou para a página: mostra a versão atual */
  g.addEventListener('storage', (e) => { if (e.key !== CHAVE) return; const a = JSON.parse(e.newValue || '{}'), b = JSON.parse(e.oldValue || '{}'); delete a.chamadas; delete b.chamadas; delete a.feitas; delete b.feitas; if (JSON.stringify(a) !== JSON.stringify(b)) location.reload(); });
  g.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
  if (location.hash) { const alvo = D.getElementById(decodeURIComponent(location.hash.slice(1))) || D.querySelector(`[data-produto="${CSS.escape(decodeURIComponent(location.hash.slice(1)))}"]`); if (alvo) requestAnimationFrame(() => alvo.scrollIntoView({ block: 'center' })); }
})(globalThis);
