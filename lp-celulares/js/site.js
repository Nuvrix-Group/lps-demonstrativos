/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* LP Celulares: o celular chega girando, segue a rolagem e gira com o dedo; no conserto, ele abre em camadas. */
(async () => {
  'use strict';
  const D = document, raiz = D.documentElement, $ = (s, o = D) => o.querySelector(s), calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const lim = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t, macio = (t) => t * t * t * (t * (t * 6 - 15) + 10), faixa = (a, b, v) => macio(lim((v - a) / (b - a)));
  if (calmo.matches) raiz.classList.add('calmo');

  /* ---------- menu do alto: escuro sobre preto, claro sobre o resto ---------- */
  const topo = $('.topo'), escuros = [...D.querySelectorAll('section.escuro')];
  const pintarTopo = () => { const y = topo.getBoundingClientRect().bottom - 4, e = escuros.some((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }); topo.dataset.fundo = e ? 'escuro' : 'claro'; };
  addEventListener('scroll', pintarTopo, { passive: true }); addEventListener('resize', pintarTopo); pintarTopo();

  /* ---------- setas da galeria (só com mouse) ---------- */
  const gal = $('.galeria'), setas = [...D.querySelectorAll('[data-seta]')];
  const verSetas = () => { const fim = gal.scrollWidth - gal.clientWidth; setas[0].disabled = gal.scrollLeft < 8; setas[1].disabled = gal.scrollLeft > fim - 8; };
  setas.forEach((b) => b.addEventListener('click', () => { const c = gal.querySelector('.cartao:not([hidden])'), passo = c.offsetWidth + parseFloat(getComputedStyle(gal).columnGap); gal.scrollBy({ left: +b.dataset.seta * passo * Math.max(1, Math.floor(gal.clientWidth / passo) - 1), behavior: calmo.matches ? 'auto' : 'smooth' }); }));
  gal.addEventListener('scroll', verSetas, { passive: true }); addEventListener('resize', verSetas); verSetas();

  /* onde termina o texto da abertura: o celular começa logo abaixo, em qualquer altura de tela */
  let fim = 0; const medirNome = () => { const n = $('.nome'), t = $('.abertura .palco'); fim = (n.offsetTop + n.offsetHeight) / t.offsetHeight; t.style.setProperty('--fim', n.offsetTop + n.offsetHeight + 'px'); }; new ResizeObserver(medirNome).observe($('.nome')); addEventListener('resize', medirNome); medirNome();

  /* ---------- 3D ---------- */
  const sem3d = () => { raiz.classList.remove('com-3d'); raiz.classList.add('sem-3d'); };
  const AZUL = { cor: '#27467A', moldura: '#8FA6CC' };
  const letra = Promise.race([Promise.all([D.fonts.load('600 40px Inter', '0123456789:'), D.fonts.load('500 40px Inter', 'Sábado')]).catch(() => 0), new Promise((r) => setTimeout(r, 1200))]);

  /* a tela é desenhada uma vez por minuto e serve aos dois celulares */
  let guardada, quando = ''; const papel = new Image(); papel.src = 'img/tela.webp'; const tela = (de = '') => { const k = de + new Date().getMinutes(); if (k !== quando) { quando = k; guardada = telaDoCelular({ papel }); } return guardada; };

  /* moldura comum: tamanho, qualidade, desenhar só quando muda e só na tela */
  function cena(cv, c, quadro) {
    let ant = 0, rodando = false, q = 1, n = 0, soma = 0, perto = false;
    const medida = () => { const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2) * q; c.tamanho(Math.max(2, Math.round(r.width * k)), Math.max(2, Math.round(r.height * k))); };
    const passo = (t) => { rodando = false; if (!perto || D.hidden) { ant = 0; return; } const dt = ant ? Math.min(.09, (t - ant) / 1000) : .016; const real = ant ? (t - ant) / 1000 : 0; ant = t; const mais = quadro(dt);
      /* aparelho mais lento: baixa a resolução aos poucos */
      if (mais && real && real < .25) { n++; soma += real; if (n === 40) { if (soma / n > .026 && q > .5) { q = Math.max(.5, q * .8); medida(); } n = soma = 0; } }
      if (mais) pedir(); else ant = 0; };
    const pedir = () => { if (!rodando) { rodando = true; requestAnimationFrame(passo); } };
    new IntersectionObserver((e) => { perto = e.at(-1).isIntersecting; if (perto) pedir(); }).observe(cv);
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sem3d(); }); cv.addEventListener('webglcontextrestored', () => { c.remontar(); raiz.classList.replace('sem-3d', 'com-3d'); medida(); pedir(); });
    new ResizeObserver(() => { medida(); pedir(); }).observe(cv); addEventListener('scroll', pedir, { passive: true }); D.addEventListener('visibilitychange', pedir); medida();
    return pedir;
  }
  const avanco = (sec) => { const r = sec.getBoundingClientRect(); return lim(-r.top / Math.max(1, r.height - innerHeight)); };
  /* entre um momento e outro a pose muda macio; nos trechos iguais ela descansa */
  const pose = (K, p) => { let i = 0; while (i < K.length - 2 && p > K[i + 1].p) i++; const a = K[i], b = K[i + 1], t = macio(lim((p - a.p) / (b.p - a.p))), o = {}; for (const k in a) if (k !== 'p') o[k] = mix(a[k], b[k], t); return o; };

  async function abertura() {
    const cv = $('[data-cena="abertura"]'), sec = $('.abertura'), nome = $('.nome'), falas = [...sec.querySelectorAll('.fala')];
    await papel.decode().catch(() => 0);
    await new Promise((s) => requestAnimationFrame(() => setTimeout(s))); /* o texto aparece antes de o 3D começar */
    const c = await Celular3D(cv, { modelos: ['modelo/celular.bin'], tela: tela() }); raiz.classList.add('com-3d'); Object.assign(c.pose, AZUL);
    const EM_PE = [{ p: 0, g: -20, i: 0, r: 0, x: .5, y: .885, alto: .92 }, { p: .05, g: -20, i: 0, r: 0, x: .5, y: .885, alto: .92 }, { p: .29, g: -104, i: 5, r: 7, x: .5, y: .585, alto: .70 }, { p: .38, g: -112, i: 5, r: 7, x: .5, y: .585, alto: .70 }, { p: .60, g: -204, i: 9, r: -17, x: .40, y: 1.06, alto: 1.42 }, { p: .70, g: -212, i: 9, r: -17, x: .41, y: 1.06, alto: 1.42 }, { p: .92, g: -378, i: 3, r: 0, x: .5, y: .57, alto: .70 }, { p: 1, g: -378, i: 3, r: 0, x: .5, y: .57, alto: .70 }];
    const DEITADA = [{ p: 0, g: -24, i: 0, r: 0, x: .5, y: 1.04, alto: 1.22 }, { p: .05, g: -24, i: 0, r: 0, x: .5, y: 1.04, alto: 1.22 }, { p: .29, g: -106, i: 5, r: 9, x: .68, y: .53, alto: .84 }, { p: .38, g: -114, i: 5, r: 9, x: .68, y: .53, alto: .84 }, { p: .60, g: -206, i: 8, r: -16, x: .70, y: 1.16, alto: 1.86 }, { p: .70, g: -214, i: 8, r: -16, x: .70, y: 1.16, alto: 1.86 }, { p: .92, g: -380, i: 3, r: 0, x: .68, y: .53, alto: .80 }, { p: 1, g: -380, i: 3, r: 0, x: .68, y: .53, alto: .80 }];
    /* de onde ele vem: de baixo, de lado, apagado e com uma volta e meia para dar */
    const VEM = { g: 560, i: 34, r: -26, y: .62, alto: -.42 };
    let p = avanco(sec), chega = calmo.matches || p > .04 ? 1 : 0, dg = 0, di = 0, vg = 0, preso = null, chamou = false, volta = false, chamada = 0, minuto = new Date().getMinutes();
    const pedir = cena(cv, c, (dt) => {
      const alvo = calmo.matches ? 0 : avanco(sec), antes = p; p += (alvo - p) * (1 - Math.exp(-dt * 11)); if (Math.abs(alvo - p) < .0003) p = alvo;
      /* sobe primeiro e gira por mais tempo, já à vista */
      chega = Math.min(1, chega + dt / 3.4); const falta = Math.pow(1 - Math.min(1, chega * 1.55), 3), gira = Math.pow(1 - chega, 2.5), em = innerWidth < innerHeight, K = em ? EM_PE : DEITADA; K[0].y = K[1].y = Math.max(em ? .885 : 1.04, fim + .04 + K[0].alto / 2); const P = pose(K, p), q = c.pose;
      if (!preso) { dg += vg * dt; vg *= Math.exp(-dt * 2.6); if (Math.abs(vg) < 2) vg = 0; if (Math.abs(p - antes) > .0002) volta = true; /* rolou a página: ele volta para a pose da vez */ if (volta) { const casa = Math.round(dg / 360) * 360; dg += (casa - dg) * (1 - Math.exp(-dt * 5)); vg *= Math.exp(-dt * 9); if (Math.abs(casa - dg) < .05 && !vg) { dg = 0; volta = false; } } di *= Math.exp(-dt * 4); if (Math.abs(di) < .02) di = 0; }
      /* ao chegar no último momento, um balanço curto mostra que ele gira */
      if (p > .93 && !chamou && !calmo.matches) { chamou = true; chamada = 1.5; } let aceno = 0; if (chamada > 0) { chamada = Math.max(0, chamada - dt); const t = 1.5 - chamada; aceno = Math.sin(t * 5.4) * Math.exp(-t * 2.1) * 26; }
      Object.assign(q, P); q.g += VEM.g * gira + dg + aceno; q.i += VEM.i * gira + di; q.r += VEM.r * gira; q.y += VEM.y * falta; q.alto += VEM.alto * falta; q.luz = lim(chega * 5); q.tela = faixa(.48, .74, chega); c.desenhar();
      const some = faixa(.03, .13, p); nome.style.opacity = 1 - some; nome.style.transform = `translateY(${-some * 46}px)`; nome.style.visibility = some === 1 ? 'hidden' : '';
      [[.24, .29, .39, .45], [.52, .58, .70, .76], [.88, .93, 9, 10]].forEach(([a, b, s, f], i) => { const v = Math.min(faixa(a, b, p), 1 - faixa(s, f, p)); falas[i].style.opacity = v; falas[i].style.visibility = v > .001 ? 'visible' : 'hidden'; falas[i].style.transform = `translateY(${(1 - faixa(a, b, p)) * 26 - faixa(s, f, p) * 26}px)`; });
      return chega < 1 || p !== alvo || !!preso || vg !== 0 || di !== 0 || volta || chamada > 0; });
    letra.then(() => { c.trocarTela(tela('letra')); pedir(); }); /* a letra pode chegar depois do modelo */
    /* girar com o dedo ou com o mouse: segue 1 para 1 e continua com o embalo */
    cv.addEventListener('pointerdown', (e) => { if (e.button) return; preso = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; vg = 0; chamada = 0; volta = false; cv.classList.add('pegou'); cv.setPointerCapture(e.pointerId); pedir(); });
    cv.addEventListener('pointermove', (e) => { if (!preso || e.pointerId !== preso.id) return; const dx = e.clientX - preso.x, dy = e.clientY - preso.y, dt = Math.max(8, e.timeStamp - preso.t) / 1000, k = 200 / Math.min(560, innerWidth); dg += dx * k; if (e.pointerType === 'mouse') di = Math.max(-28, Math.min(28, di + dy * .12)); vg = mix(vg, dx * k / dt, .4); Object.assign(preso, { x: e.clientX, y: e.clientY, t: e.timeStamp }); pedir(); });
    const solta = (e) => { if (!preso || e.pointerId !== preso.id) return; if (e.timeStamp - preso.t > 90) vg = 0; vg = Math.max(-900, Math.min(900, vg)); preso = null; cv.classList.remove('pegou'); pedir(); }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => cv.addEventListener(n, solta));
    setInterval(() => { const m = new Date().getMinutes(); if (m !== minuto && !D.hidden) { minuto = m; c.trocarTela(tela('letra')); pedir(); } }, 5000);
    globalThis.LP3D = { get estado() { return { p, chega, dg, vg, pose: { ...c.pose } }; } };
  }

  async function conserto() {
    const cv = $('[data-cena="conserto"]'), sec = $('.abre'), rot = [...sec.querySelectorAll('.aponta')]; await letra;
    const c = await Celular3D(cv, { modelos: ['modelo/aberto.bin'], tela: tela('letra') }); Object.assign(c.pose, AZUL); let p = -1;
    cena(cv, c, (dt) => {
      const alvo = calmo.matches ? 1 : avanco(sec); p = p < 0 ? alvo : p + (alvo - p) * (1 - Math.exp(-dt * 11)); if (Math.abs(alvo - p) < .0003) p = alvo;
      const em = innerWidth < innerHeight, vira = faixa(0, .46, p), abre = faixa(.20, .68, p), q = c.pose;
      Object.assign(q, { g: 0, i: mix(-6, -57, vira), n: mix(0, 38, vira), r: 0, x: mix(.5, em ? .455 : .47, abre), y: mix(.60, em ? .57 : .63, vira), alto: mix(em ? .62 : .66, em ? .455 : .57, vira), luz: 1, tela: mix(1, .82, abre) });
      const z = [em ? 7.4 : 5.4, 0, em ? -5.6 : -4.2].map((v) => v * abre); c.desenhar([{ parte: 2, z: z[2] }, { parte: 1, z: z[1] }, { parte: 0, z: z[0] }]);
      [[3.3, 3.4, z[0] + .45], em ? [-2.9, -.3, z[1] + .1] : [1.2, -4.2, z[1] + .1]].forEach((k, i) => { const [x, y] = c.ponto(k), v = faixa(.60 + i * .07, .72 + i * .07, p); rot[i].style.transform = `translate(${x * cv.clientWidth}px, ${y * cv.clientHeight}px)`; rot[i].style.opacity = v; });
      return p !== alvo; });
  }

  try { if (!globalThis.Celular3D) throw new Error('sem arquivo 3D'); await abertura(); } catch (e) { console.warn('3D desligado:', e.message); return sem3d(); }
  /* o segundo modelo só é baixado quando a pessoa chega perto */
  const ob = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; ob.disconnect(); conserto().catch((x) => { console.warn('3D do conserto desligado:', x.message); raiz.classList.add('sem-aberto'); }); }, { rootMargin: '300% 0px' }); ob.observe($('.abre'));
})();
