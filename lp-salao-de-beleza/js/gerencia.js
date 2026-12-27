/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* Área da loja: gerente e funcionário. Os produtos vêm da própria página do cliente, então a vitrine é uma só. */
(function (g) {
  const { ler, gravar, inicio, mensagem } = g.Loja, C = g.GERENCIA, D = document, $ = (s, o = D) => o.querySelector(s);
  const app = $('#app'), PAPEL = `${Loja.CHAVE}.papel`;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* ícones Lucide (licença ISC) */
  const IC = {
    resumo: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M8 17v-3"/><path d="M13 17V5"/><path d="M18 17V9"/>',
    atender: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/>',
    produtos: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="M3.29 7 12 12l8.71-5"/>',
    loja: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><g><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2 2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0 2.7 2.7 0 0 1-3.18 0 .7.7 0 0 0-.82 0 2.7 2.7 0 0 1-3.18 0 .7.7 0 0 0-.82 0 2.7 2.7 0 0 1-3.18 0 .7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></g>',
    vantagens: '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>',
    sair: '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
    mais: '<path d="M5 12h14"/><path d="M12 5v14"/>', fechar: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  };
  const ic = (n) => `<svg class="ic ic-${n}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
  const TELAS = { resumo: 'Resumo', atender: 'Atender', produtos: 'Produtos', loja: 'Loja', vantagens: 'Vantagens' };
  const VE = { gerente: ['resumo', 'atender', 'produtos', 'loja', 'vantagens'], funcionario: ['atender', 'produtos'] };
  let papel = sessionStorage.getItem(PAPEL), daPagina = [], tela = '';

  /* ---------- dados ---------- */
  const PRECO0 = 'R$ 00,00';
  const reais = (t) => { const s = String(t).replace(/[^\d,.]/g, ''), n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); return !n || n < 0 ? PRECO0 : `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; };
  const produtos = () => { const d = ler(); return [...daPagina.map((p) => ({ ...p, ...d.produtos[p.id] })), ...d.novos.map((p) => ({ ...p, novo: true }))]; };
  const grupos = () => [...new Set(produtos().map((p) => p.grupo))];
  const mini = (u) => (/images\.unsplash\.com/.test(u) ? u.replace(/([?&])w=\d+/, '$1w=176').replace(/([?&])h=\d+/, '$1h=176') : u);
  async function carregar() {
    const r = await fetch('index.html', { cache: 'no-cache' }); if (!r.ok) throw new Error('página');
    const pag = new DOMParser().parseFromString(await r.text(), 'text/html'), t = (el, s) => (el.querySelector(s)?.textContent || '').replace(/\s+/g, ' ').trim();
    daPagina = [...pag.querySelectorAll('[data-produto]')].map((el) => ({ id: el.dataset.produto, tipo: el.dataset.tipo, grupo: el.closest('[data-vitrine]').dataset.vitrine, nome: t(el, '[data-nome]'), detalhe: t(el, '[data-detalhe]'), preco: t(el, '[data-preco]'), foto: el.querySelector('[data-foto]').getAttribute('src'), msg: el.querySelector('[data-zap]')?.dataset.msg }));
  }
  const dia = (t) => { const x = new Date(t); return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
  /* começo com números de 1 a 10: hoje são 10 chamadas (4, 3, 2 e 1 dos quatro primeiros produtos) */
  const chamadas = () => {
    const d = ler(), hoje = dia(Date.now()), lista = [];
    if (d.base) { const p = daPagina.slice(0, 4), ordem = [0, 1, 0, 2, 1, 0, 3, 1, 2, 0]; ordem.forEach((k, i) => { const x = p[k]; if (x) lista.push({ id: `b${hoje}-${i}`, o: x.id, m: mensagem(x.msg, x), min: (10 - i) * 5, base: true, ok: i < 7 }); }); }
    d.chamadas.filter((c) => dia(c.t) === hoje).forEach((c) => lista.push({ ...c, min: Math.round((Date.now() - c.t) / 60000) }));
    return lista.map((c) => ({ ...c, ok: c.ok || d.feitas.includes(c.id) })).sort((a, b) => a.min - b.min || (b.t || 0) - (a.t || 0));
  };
  const porDia = () => { const d = ler(), hoje = dia(Date.now()); return Array.from({ length: 10 }, (_, i) => { const x = new Date(hoje); x.setDate(x.getDate() - 9 + i); const t = x.getTime(); return { t, n: (d.base ? i + 1 : 0) + d.chamadas.filter((c) => dia(c.t) === t).length }; }); };
  const nomeDe = (o) => produtos().find((p) => p.id === o)?.nome || o;
  const quando = (m) => (m < 1 ? 'agora' : m < 60 ? `há ${m} min` : `há ${Math.floor(m / 60)} h`);

  /* ---------- telas ---------- */
  const ver = {
    resumo() {
      const dias = porDia(), max = Math.max(...dias.map((x) => x.n), 1), lista = chamadas(), pend = lista.filter((c) => !c.ok).length;
      const cont = Object.entries(lista.reduce((a, c) => ({ ...a, [c.o]: (a[c.o] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 5), topo = cont[0]?.[1] || 1;
      const dd = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      return `<section class="bloco cheio"><p class="numero"><b>${lista.length}</b> ${lista.length === 1 ? 'chamada' : 'chamadas'} no WhatsApp hoje</p>
        <button class="b claro" type="button" data-ir="atender">${pend ? `${pend} para responder` : 'Ver chamadas'}</button></section>
        <div class="dupla"><section class="bloco"><h2>Chamadas nos últimos 10 dias</h2><ol class="colunas">${dias.map((x, i) => `<li${i === 9 ? ' class="hoje"' : ''} tabindex="0" aria-label="${dd(x.t)}: ${x.n}"><span class="v">${x.n}</span><i style="--a:${(x.n / max).toFixed(3)}"></i><small>${i === 9 ? 'hoje' : i % 3 === 0 ? dd(x.t) : ''}</small></li>`).join('')}</ol></section>
        <section class="bloco"><h2>O que mais pediram hoje</h2>${cont.length ? `<ul class="ranque">${cont.map(([o, n]) => `<li><span>${esc(nomeDe(o))}</span><b>${n}</b><i style="--a:${(n / topo).toFixed(3)}"></i></li>`).join('')}</ul>` : '<p class="vazio">Nenhuma chamada hoje. Toque num botão do WhatsApp no site e volte aqui.</p>'}</section></div>`;
    },
    atender() {
      const l = chamadas(), pend = l.filter((c) => !c.ok), ok = l.length - pend.length;
      return `<section>${pend.length ? `<ul class="fila">${pend.map((c) => `<li><div><h2>${esc(nomeDe(c.o))}</h2><p>${esc(c.m)}</p><small>${quando(c.min)}</small></div><button class="b" type="button" data-feita="${esc(c.id)}" aria-label="Marcar ${esc(nomeDe(c.o))} como respondido">Respondido</button></li>`).join('')}</ul>` : '<p class="vazio">Tudo respondido.</p>'}
        <p class="nota">${ok === 1 ? '1 chamada respondida' : `${ok} chamadas respondidas`} hoje.</p></section>`;
    },
    produtos() {
      const l = produtos();
      return `<div class="barra"><button class="b forte" type="button" data-novo>${ic('mais')}Adicionar produto</button></div>${grupos().map((gr) => `<section class="grupo">${grupos().length > 1 ? `<h2>${esc(gr)}</h2>` : ''}<ul class="lista">${l.filter((p) => p.grupo === gr).map((p) => `<li class="${p.fora ? 'fora' : ''}"><button type="button" class="item" data-editar="${esc(p.id)}" aria-label="Editar ${esc(p.nome)}"><img src="${esc(mini(p.foto))}" alt="" width="64" height="64" loading="lazy"><span><b>${esc(p.nome)}</b><span class="det">${esc(p.detalhe.charAt(0).toUpperCase() + p.detalhe.slice(1))}</span><span class="pr">${esc(p.preco)}</span></span></button><button type="button" role="switch" class="chave" aria-checked="${!p.fora}" data-chave="${esc(p.id)}" aria-label="Mostrar ${esc(p.nome)} no site"><i></i><span>${p.fora ? 'Fora do site' : 'No site'}</span></button></li>`).join('')}</ul></section>`).join('')}`;
    },
    loja() {
      const d = ler(), w = d.whats.replace(/^55/, '');
      return `<form class="bloco" data-form="aviso"><h2>Aviso no topo do site</h2><label class="campo">Texto do aviso<input name="texto" maxlength="80" value="${esc(d.aviso.texto)}" placeholder="Hoje fechamos ao meio-dia"></label><label class="marca"><input type="checkbox" name="ligado"${d.aviso.ligado ? ' checked' : ''}> Mostrar o aviso no site</label><button class="b forte">Salvar aviso</button></form>
        <form class="bloco" data-form="whats"><h2>WhatsApp que recebe os pedidos</h2><label class="campo">Número com DDD<input name="n" inputmode="tel" autocomplete="off" value="${esc(w)}" aria-describedby="aj-w"></label><p class="nota" id="aj-w">Sem número, o WhatsApp pergunta para quem enviar.</p><p class="erro" hidden role="alert">Digite o DDD e o número: 10 ou 11 dígitos.</p><button class="b forte">Salvar número</button></form>
        <section class="bloco"><h2>Dados</h2><div class="barra solta"><button class="b" type="button" data-zerar>Zerar chamadas</button><button class="b perigo" type="button" data-inicio>Voltar tudo ao início</button></div></section>`;
    },
    vantagens() {
      const p = produtos().filter((x) => !x.fora)[1] || produtos()[0], linhas = [
        ['Mudar um preço', 'A loja pede para quem fez o site mudar.', 'O gerente muda pelo celular e a vitrine atualiza na hora.', 'Mudar um preço', 'data-ir="produtos"'],
        ['Produto que acabou', 'Continua na página até alguém mexer.', 'Um toque tira da vitrine, outro toque devolve.', 'Tirar um produto', 'data-ir="produtos"'],
        ['Mensagem do cliente', 'Chega um “oi” e a loja pergunta o que ele quer.', 'Chega com o produto escrito, pronta para responder.', 'Fazer um pedido', 'href="index.html"'],
        ['Saber o que o cliente procura', 'A loja não vê.', 'O resumo mostra os produtos que mais chamaram no dia.', 'Ver o resumo', 'data-ir="resumo"'],
        ['Quem mexe no site', 'Uma pessoa de fora.', 'O funcionário responde e cuida dos produtos. Preço, só o gerente.', 'Ver as chamadas', 'data-ir="atender"'],
      ];
      return `<section class="compara"><div class="cab" aria-hidden="true"><span></span><span>Site só de apresentação</span><span>Este site</span></div>${linhas.map(([t, a, b, bt, at]) => `<article><h2>${esc(t)}</h2><p class="sem"><span class="rot">Site só de apresentação</span>${esc(a)}</p><div class="com"><p><span class="rot">Este site</span>${esc(b)}</p>${at.startsWith('href') ? `<a class="b" ${at}>${esc(bt)}</a>` : `<button class="b" type="button" ${at}>${esc(bt)}</button>`}</div></article>`).join('')}</section>
        ${p ? `<section class="bloco conversa"><h2>Como o pedido chega no WhatsApp</h2><p class="balao">${esc(mensagem(p.msg || daPagina[0].msg, p))}</p></section>` : ''}`;
    },
  };

  /* ---------- moldura ---------- */
  const mexer = (el) => { const s = el.querySelector('.ic'); if (!s || s.classList.contains('anda')) return; s.classList.add('anda'); Promise.allSettled(s.getAnimations({ subtree: true }).map((x) => x.finished)).then(() => s.classList.remove('anda')); };
  const entrada = () => {
    D.title = `Área da loja · ${C.nome}`; tela = '';
    app.innerHTML = `<main class="entrar"><p class="logo">${esc(C.nome)}</p><h1>Quem está entrando?</h1><div class="papeis"><button type="button" data-papel="gerente"><b>Gerente</b><span>Preços, produtos, chamadas e resumo do dia</span></button><button type="button" data-papel="funcionario"><b>Funcionário</b><span>Responder clientes e cuidar dos produtos</span></button></div><a class="volta" href="index.html">Voltar ao site</a></main>`;
  };
  const casca = () => { app.innerHTML = `<a class="pular" href="#conteudo">Pular para o conteúdo</a><header class="topo"><p class="logo">${esc(C.nome)}</p><p class="quem">${papel === 'gerente' ? 'Gerente' : 'Funcionário'}</p><a class="liga" href="index.html">Ver o site</a><button class="so-ic" type="button" data-sair aria-label="Sair">${ic('sair')}</button></header>
    <nav class="abas" aria-label="Partes da área da loja" style="--n:${VE[papel].length}">${VE[papel].map((t) => `<a class="aba" href="#${t}" data-aba="${t}">${ic(t)}<span>${TELAS[t]}</span></a>`).join('')}</nav><main id="conteudo" tabindex="-1"><h1></h1><div id="corpo"></div></main>`; };
  const TITULO = { ...TELAS, vantagens: 'Por que este site', atender: 'Clientes para responder' };
  function mostrar(ficar) {
    if (!papel) return entrada();
    const pedida = location.hash.slice(1), t = VE[papel].includes(pedida) ? pedida : VE[papel].includes(tela) ? tela : VE[papel][0], y = scrollY;
    if (!$('.abas')) casca();
    D.querySelectorAll('.aba').forEach((a) => { const eu = a.dataset.aba === t; if (eu && !a.hasAttribute('aria-current')) mexer(a); eu ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    $('#conteudo h1').textContent = TITULO[t]; D.title = `${TITULO[t]} · ${C.nome}`; $('#corpo').dataset.tela = t; $('#corpo').innerHTML = ver[t](); tela = t; scrollTo(0, ficar ? y : 0);
  }

  /* ---------- recado curto ---------- */
  let calar; const dizer = (texto, link) => { let r = $('.recado'); if (!r) { r = D.createElement('p'); r.className = 'recado'; r.setAttribute('role', 'status'); D.body.append(r); } r.innerHTML = `<span>${esc(texto)}</span>${link ? `<a href="${esc(link)}">Ver no site</a>` : ''}`; r.classList.add('aberto'); clearTimeout(calar); calar = setTimeout(() => r.classList.remove('aberto'), 5000); };
  const salvar = (d) => { if (gravar(d)) return true; dizer('Não coube neste aparelho. Use uma foto menor.'); return false; };

  /* ---------- janela de produto ---------- */
  const encolher = (arq) => new Promise((ok, ruim) => { const i = new Image(), u = URL.createObjectURL(arq); i.onload = () => { const k = Math.min(1, 900 / Math.max(i.width, i.height)), c = D.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .8)); }; i.onerror = () => { URL.revokeObjectURL(u); ruim(); }; i.src = u; });
  const proximo = (tipo) => { const l = produtos().filter((p) => p.tipo === tipo), n = Math.max(0, ...l.map((p) => +(p.nome.match(/(\d+)\s*$/)?.[1] || 0))) + 1, base = (l[0]?.nome || tipo).replace(/\s*\d+\s*$/, ''); return `${base} ${String(n).padStart(2, '0')}`; };
  function janela(p) {
    const novo = !p, tipos = [...new Map(produtos().map((x) => [x.tipo, x.grupo]))]; p = p || { tipo: tipos[0][0], grupo: tipos[0][1], nome: proximo(tipos[0][0]), detalhe: '', preco: PRECO0, foto: '' };
    let foto = null; const dono = papel === 'gerente', j = D.createElement('dialog'); j.className = 'janela'; j.setAttribute('aria-labelledby', 'j-t');
    j.innerHTML = `<form method="dialog"><header><h2 id="j-t">${novo ? 'Adicionar produto' : esc(p.nome)}</h2><button class="so-ic" type="button" data-fechar aria-label="Fechar">${ic('fechar')}</button></header>
      <div class="corpo"><label class="foto">${p.foto ? `<img src="${esc(p.foto)}" alt="">` : '<img alt="" hidden>'}<span class="b">${ic('camera')}${p.foto ? 'Trocar foto' : 'Escolher foto'}</span><input type="file" accept="image/*" class="oculto"></label>
      ${novo ? `<label class="campo">Tipo<select name="tipo">${tipos.map(([t]) => `<option>${esc(t)}</option>`).join('')}</select></label>` : ''}
      <label class="campo">Nome<input name="nome" required maxlength="40" value="${esc(p.nome)}"></label><label class="campo">Descrição<input name="detalhe" maxlength="90" value="${esc(p.detalhe)}"></label>
      <label class="campo">Preço<input name="preco" inputmode="decimal" autocomplete="off" value="${esc(p.preco)}"${dono ? '' : ' disabled aria-describedby="so-g"'}></label>${dono ? '' : '<p class="nota" id="so-g">Só o gerente muda o preço.</p>'}<p class="erro" hidden role="alert"></p></div>
      <footer>${p.novo && dono ? '<button class="b perigo" type="button" data-excluir>Excluir</button>' : ''}<button class="b forte" value="ok">Salvar</button></footer></form>`;
    D.body.append(j); const f = $('form', j), erro = $('.erro', j), falar = (t) => { erro.textContent = t; erro.hidden = false; };
    j.addEventListener('close', () => j.remove());
    j.addEventListener('click', (e) => { if (e.target === j || e.target.closest('[data-fechar]')) j.close(); if (e.target.closest('[data-excluir]')) perguntar(`Excluir ${p.nome}?`, 'O produto sai do site e da lista.', 'Excluir', () => { const d = ler(); d.novos = d.novos.filter((x) => x.id !== p.id); salvar(d); j.close(); mostrar(true); dizer(`${p.nome} excluído.`); }); });
    if (novo) f.tipo.addEventListener('change', () => { const antes = p.nome; p.tipo = f.tipo.value; p.grupo = tipos.find((t) => t[0] === p.tipo)[1]; p.nome = proximo(p.tipo); if (f.nome.value === antes || !f.nome.value) f.nome.value = p.nome; });
    $('input[type=file]', j).addEventListener('change', async (e) => { const a = e.target.files[0]; if (!a) return; try { foto = await encolher(a); const i = $('.foto img', j); i.src = foto; i.hidden = false; erro.hidden = true; } catch { falar('Não consegui abrir essa foto. Tente outra.'); } });
    f.addEventListener('submit', (e) => {
      e.preventDefault(); if (novo && !foto) return falar('Escolha a foto do produto.');
      const d = ler(), x = { nome: f.nome.value.trim() || p.nome, detalhe: f.detalhe.value.trim() }; if (dono) x.preco = reais(f.preco.value); if (foto) x.foto = foto;
      let id = p.id;
      if (novo) { id = `n${Date.now()}`; d.novos.push({ id, tipo: p.tipo, grupo: p.grupo, msg: produtos().find((y) => y.tipo === p.tipo)?.msg, preco: PRECO0, ...x }); }
      else if (p.novo) Object.assign(d.novos.find((y) => y.id === id), x);
      else { const o = daPagina.find((y) => y.id === id), n = { ...d.produtos[id], ...x }; ['nome', 'detalhe', 'preco'].forEach((k) => { if (n[k] === o[k]) delete n[k]; }); d.produtos[id] = n; }
      if (!salvar(d)) return falar('Não coube neste aparelho. Use uma foto menor.');
      j.close(); mostrar(true); dizer(novo ? `${x.nome} entrou no site.` : `${x.nome} salvo.`, `index.html#${id}`);
    });
    j.showModal(); const t = $('h2', j); t.tabIndex = -1; t.focus();
  }
  function perguntar(t, texto, bt, sim) { const j = D.createElement('dialog'); j.className = 'janela curta'; j.innerHTML = `<form method="dialog"><header><h2>${esc(t)}</h2></header><div class="corpo"><p>${esc(texto)}</p></div><footer><button class="b" value="">Cancelar</button><button class="b perigo-f" value="sim">${esc(bt)}</button></footer></form>`; D.body.append(j); j.addEventListener('close', () => { const v = j.returnValue; j.remove(); if (v === 'sim') sim(); }); j.showModal(); }

  /* ---------- toques ---------- */
  D.addEventListener('click', (e) => {
    const a = (s) => e.target.closest(s); let el;
    if ((el = a('[data-papel]'))) { papel = el.dataset.papel; sessionStorage.setItem(PAPEL, papel); history.replaceState(null, '', location.pathname); app.innerHTML = ''; mostrar(); $('#conteudo').focus({ preventScroll: true }); }
    else if (a('[data-sair]')) { papel = null; sessionStorage.removeItem(PAPEL); history.replaceState(null, '', location.pathname); entrada(); }
    else if ((el = a('[data-ir]'))) location.hash = el.dataset.ir;
    else if ((el = a('[data-feita]'))) { const d = ler(), hoje = dia(Date.now()); d.feitas = [...d.feitas.filter((x) => x.startsWith('c') || x.startsWith(`b${hoje}`)), el.dataset.feita].slice(-400); salvar(d); mostrar(true); }
    else if ((el = a('[data-chave]'))) { const d = ler(), id = el.dataset.chave, n = d.novos.find((x) => x.id === id), p = n || (d.produtos[id] = d.produtos[id] || {}); p.fora = !p.fora; salvar(d); mostrar(true); $(`[data-chave="${CSS.escape(id)}"]`).focus({ preventScroll: true }); dizer(p.fora ? `${nomeDe(id)} saiu do site.` : `${nomeDe(id)} voltou para o site.`, p.fora ? 'index.html' : `index.html#${id}`); }
    else if ((el = a('[data-editar]'))) janela(produtos().find((p) => p.id === el.dataset.editar));
    else if (a('[data-novo]')) janela();
    else if (a('[data-zerar]')) perguntar('Zerar as chamadas?', 'O resumo e a lista de clientes ficam em zero.', 'Zerar', () => { const d = ler(); Object.assign(d, { chamadas: [], feitas: [], base: false }); salvar(d); mostrar(true); dizer('Chamadas zeradas.'); });
    else if (a('[data-inicio]')) perguntar('Voltar tudo ao início?', 'Preços, fotos, produtos, aviso e número voltam a ser os do começo.', 'Voltar ao início', () => { localStorage.removeItem(Loja.CHAVE); mostrar(); dizer('Tudo voltou ao início.'); });
  });
  D.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); const d = ler();
    if (f.dataset.form === 'aviso') { d.aviso = { texto: f.texto.value.trim(), ligado: f.ligado.checked && !!f.texto.value.trim() }; if (salvar(d)) { mostrar(true); dizer(d.aviso.ligado ? 'O aviso está no site.' : 'O site está sem aviso.', 'index.html'); } }
    else { const n = f.n.value.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''), ruim = n && !/^\d{10,11}$/.test(n); $('.erro', f).hidden = !ruim; if (ruim) return f.n.focus(); d.whats = n ? `55${n}` : ''; if (salvar(d)) dizer(n ? 'Os pedidos vão para esse número.' : 'Número apagado.'); }
  });
  D.addEventListener('pointerover', (e) => { const el = e.pointerType === 'mouse' && e.target.closest('.aba, [data-sair]'); if (el && !el.contains(e.relatedTarget)) mexer(el); });
  g.addEventListener('hashchange', () => { if (location.hash === '#conteudo') return $('#conteudo').focus(); mostrar(); });
  g.addEventListener('storage', (e) => { if (e.key === Loja.CHAVE && papel && !$('dialog[open]') && !/^(INPUT|SELECT)$/.test(D.activeElement.tagName)) mostrar(true); });
  g.addEventListener('pageshow', (e) => { if (e.persisted && papel) mostrar(true); });
  if (!VE[papel]) papel = null;
  carregar().then(() => mostrar(), () => { app.innerHTML = '<main class="entrar"><h1>Não foi possível abrir</h1><p>Confira a internet e recarregue a página.</p></main>'; });
})(globalThis);
