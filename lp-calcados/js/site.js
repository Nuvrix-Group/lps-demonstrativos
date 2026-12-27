/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* LP Calçados: o par anda com a rolagem, os calçados da vitrine pisam na faixa e a fita mede o pé. */
(async () => {
  'use strict';
  const D = document, raiz = D.documentElement, $ = (s, o = D) => o.querySelector(s), calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const lim = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t, faixa = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* letra grande no aparelho: o menu pode ocupar duas linhas, e o nome desce junto */
  if (globalThis.ResizeObserver) new ResizeObserver(([e]) => raiz.style.setProperty('--topo', `${e.target.offsetHeight}px`)).observe($('.topo'));

  /* ---------- vitrine: cada calçado pisa na faixa, uma vez ---------- */
  if (!calmo.matches && 'IntersectionObserver' in globalThis) {
    const pares = [...D.querySelectorAll('.produto:not([hidden])')].filter((b) => b.getBoundingClientRect().top > innerHeight * .9); pares.forEach((b) => b.classList.add('fora'));
    const ob = new IntersectionObserver((e) => { e.filter((x) => x.isIntersecting).forEach((x, i) => { const b = x.target.closest('.produto'); ob.unobserve(x.target); b.style.setProperty('--espera', `${i * 170}ms`); b.classList.add('pisou'); b.classList.remove('fora'); }); /* passou direto por ele: já fica no lugar */ pares.forEach((b) => { if (b.classList.contains('fora') && b.getBoundingClientRect().bottom < 0) { ob.unobserve(b.firstElementChild); b.classList.remove('fora'); } }); }, { threshold: .35 });
    pares.forEach((b) => ob.observe(b.firstElementChild));
  }

  /* ---------- medida do pé: a fita desenrola do calcanhar ao dedão, uma vez ---------- */
  const fita = $('.fita');
  if (fita && !calmo.matches && 'IntersectionObserver' in globalThis) {
    const tira = $('.tira', fita), rolo = $('.rolo', fita), volta = [...fita.querySelectorAll('.volta path')], guia = $('.guia.dedao'), por = (t) => { const x = 150 + 2450 * t; tira.setAttribute('width', x + 60); rolo.style.transform = `translateX(${x}px) scale(${1.34 - .34 * t})`; volta.forEach((v, i) => { const a = i * Math.PI / 3 + (1 - t) * 24; v.style.transform = `translateX(${Math.sin(a) * 88}px)`; v.style.opacity = Math.max(0, Math.cos(a)); }); guia.style.clipPath = `inset(${100 - 100 * faixa(.90, 1, t)}% -4px 0 -4px)`; }; por(0);
    const ob = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; ob.disconnect(); let t0 = 0; const passo = (t) => { t0 ||= t; const k = lim((t - t0) / 1500); por(1 - (1 - k) ** 2.6); if (k < 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo); }, { threshold: .9 }); ob.observe(fita);
  }

  /* ---------- o par em 3D ---------- */
  const cv = $('.passeio'), sec = $('.abertura'), palco = $('.palco'), nome = $('.nome'), fala = $('.fala'), etapas = [...sec.querySelectorAll('.etapa')];
  const sem3d = () => { clearTimeout(demora); raiz.classList.remove('com-3d'); raiz.classList.add('sem-3d'); palco.removeAttribute('style'); };
  /* câmera, em passos (s): az gira em volta (ap, na tela em pé), el sobe; l = centímetros de largura (tela em pé), alto = centímetros de altura (tela deitada) */
  const CAM = [{ s: 4.78, az: 33, ap: 30, el: 32, l: 45, alto: 64 }, { s: 6.9, az: 24, ap: 22, el: 32, l: 54, alto: 72 }, { s: 8.7, az: -27, ap: -20, el: 32, l: 55, alto: 72 }, { s: 10.2, az: -24, ap: -18, el: 31, l: 54, alto: 72 }, { s: 11.8, az: 31, ap: 24, el: 28, l: 56, alto: 76 }, { s: 13.2, az: 30, ap: 24, el: 28, l: 56, alto: 76 }, { s: 15, az: 40, ap: 27, el: 26, l: 57, alto: 76 }, { s: 16.78, az: 51, ap: 43, el: 22, l: 42, alto: 62 }];
  const camEm = (s) => { let i = 0; while (i < CAM.length - 2 && s > CAM[i + 1].s) i++; const a = CAM[i], b = CAM[i + 1], t = faixa(a.s, b.s, s), o = {}; for (const k in a) o[k] = mix(a[k], b[k], t); return o; };
  const ETAPAS = [[5.3, 5.65, 7.1, 7.4], [7.42, 7.74, 10.1, 10.4], [10.42, 10.74, 13.1, 13.4], [13.42, 13.74, 98, 99]];
  const avanco = () => { const r = sec.getBoundingClientRect(); return lim(-r.top / Math.max(1, r.height - palco.offsetHeight)); };

  /* internet lenta: em vez da rua vazia, entra a foto do par já parado, e o 3D assume no mesmo lugar */
  let demora = setTimeout(() => { const entra = () => raiz.classList.add('espera'), chegou = performance.getEntriesByType('resource').some((x) => x.name.includes('modelo/passo') && x.responseEnd); /* o modelo já chegou: falta pouco, espera mais um tanto */ if (chegou) demora = setTimeout(entra, 2600); else entra(); }, 1100);
  try {
    if (!globalThis.Passo3D) throw new Error('sem arquivo 3D');
    await new Promise((s) => requestAnimationFrame(() => setTimeout(s))); /* o texto aparece antes de o 3D começar */
    const c = await Passo3D(cv, globalThis.DecompressionStream ? 'modelo/passo.z' : 'modelo/passo.bin'), { INICIO, FIM } = c, NOMES = ['TÊNIS', 'CHINELO', 'BOTA', 'SCARPIN'], TIT = getComputedStyle(raiz).getPropertyValue('--titulo');
    /* os nomes no chão usam a letra dos títulos. Se ela ainda não chegou, entram na letra do aparelho e trocam depois */
    const temLetra = () => D.fonts ? D.fonts.load('900 100px Anybody', 'TÊNIS').then((f) => f.length > 0, () => false) : Promise.resolve(true), escreve = () => c.letras(Passo3D.escrever(NOMES, TIT)); let certa = await Promise.race([temLetra(), new Promise((s) => setTimeout(s, 250, false))]); escreve();
    if (!certa) D.fonts?.addEventListener('loadingdone', async () => { if (!certa && await temLetra() && !certa) { certa = true; escreve(); pedir(); } });
    /* aquece a placa de vídeo num quadro minúsculo, ainda atrás do asfalto parado: a chegada não engasga */
    c.tamanho(48, 48); for (const s of [4.78, 7.3, 10.3, 13.4, 16.78]) { c.s = s; c.camera.alvo = c.corpo(s); c.desenhar(); await new Promise((s) => setTimeout(s)); }
    const g = c.gl, fim = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); for (let i = 0; fim && i < 150 && g.clientWaitSync(fim, 0, 0) === g.TIMEOUT_EXPIRED; i++) await new Promise((s) => setTimeout(s, 16));
    clearTimeout(demora); const parado = raiz.classList.contains('espera') && $('.reserva').complete && $('.reserva').naturalWidth > 0; raiz.classList.add('pronto'); if (!calmo.matches) raiz.classList.add('com-3d');
    const deitada = matchMedia('(min-width: 560px) and (min-aspect-ratio: 11/10)'); /* a mesma condição do CSS */
    let q = 1, perto = true, rodando = false, ant = 0, n = 0, soma = 0, em = true, antes = 0, certo = false, remedir = false, fNome = .78, fEtapa = .79, fFala = .17;
    const medida = () => { const k = Math.min(devicePixelRatio || 1, 2) * q; c.tamanho(Math.max(2, Math.round(cv.clientWidth * k)), Math.max(2, Math.round(cv.clientHeight * k))); };
    const lugar = () => { em = !deitada.matches; c.nomes = em ? [34, 37, 32, 38] : [60, 64, 52, 60]; /* o escuro atrás do texto acompanha o tamanho do texto em cada tela */ const H = cv.clientHeight || 1, base = (x) => 1 - (x.offsetTop + x.offsetHeight) / H; fNome = base(nome); fEtapa = Math.min(...etapas.map(base)); fFala = 1 - (fala.offsetTop - 14) / H; remedir = true; pedir(); };
    const passoDe = (p) => mix(INICIO, FIM, p), pousa = (s) => Math.min(FIM, Math.max(INICIO, Math.round(s - .78) + .78));
    let s = passoDe(avanco()), chega = calmo.matches || parado || s > 5 ? 1 : 0, segura = .3, parou = 0, rolou = 0, dg = 0, vg = 0, preso = null, volta = false, chamou = false, aceno = parado && !calmo.matches && s < 5 ? 1.6 : 0; /* o par já estava na foto: um balanço curto mostra que agora ele gira */
    const quadro = (dt, agora) => {
      const st = calmo.matches ? INICIO : passoDe(avanco()), corre = agora - rolou < 170, alvo = corre ? st : pousa(st), era = s;
      /* enquanto rola, o par acompanha o dedo; parou de rolar, ele termina o passo e fica com os dois pés no chão */
      if (Math.abs(alvo - s) > 4) s = alvo - Math.sign(alvo - s) * 2.6; if (corre) s += (alvo - s) * (1 - Math.exp(-dt * 11)); else { const d = alvo - s, v = Math.min(Math.abs(d), Math.max(.25, Math.min(1.9, Math.abs(d) * 5)) * dt); s += Math.sign(d) * v; } if (Math.abs(alvo - s) < .0004) s = alvo;
      /* chegada: três passos, vindo de trás do nome. Rolou antes de terminar: ela se apressa, sem pular */
      if (segura > 0 && s < 4.95) segura -= dt; else chega = Math.min(1, chega + dt / (s > 4.95 ? .7 : em ? 1.7 : 2.1)); const e = chega < .8 ? chega * 1.111 : 1 - (1 - chega) ** 2 * 2.777, vem = Math.min(s, mix(em ? 2.62 : 1.9, INICIO, e)); c.s = chega < 1 ? vem + (s - INICIO) * chega : s;
      const K = camEm(s), asp = cv.width / cv.height, k = c.camera, ini = 1 - faixa(4.85, 5.7, s);
      if (!preso) { dg += vg * dt; vg *= Math.exp(-dt * 2.8); if (Math.abs(vg) < 2) vg = 0; if (Math.abs(s - era) > .002) volta = true; if (volta) { const casa = Math.round(dg / 360) * 360; dg += (casa - dg) * (1 - Math.exp(-dt * 5)); vg *= Math.exp(-dt * 9); if (Math.abs(casa - dg) < .05 && !vg) { dg = 0; volta = false; } } }
      /* no fim, um balanço curto mostra que o par gira */
      if (s > 16.7 && !chamou) { chamou = true; aceno = 1.6; } let gi = 0; if (aceno > 0) { aceno = Math.max(0, aceno - dt); const t = 1.6 - aceno; gi = Math.sin(t * 5) * Math.exp(-t * 2) * 15 * Math.min(1, aceno / .4); }
      k.alvo = c.corpo(Math.max(INICIO, s)); Object.assign(k, { az: (em ? K.ap : K.az) + dg + gi, el: K.el, x: em ? .5 : .68, y: em ? mix(.61, .58, ini) : .56, alto: em ? K.l / asp : Math.max(K.alto, 58 / asp) });
      c.veu = em ? [mix(fEtapa - .16, fNome - .17, ini), mix(fEtapa + .02, fNome + .01, ini), -1, -.5] : [mix(1.2, .76, ini), mix(1.4, .93, ini), mix(.30, .36, ini), mix(.58, .62, ini)]; c.pe = em ? [fFala, fFala + .13, ini] : [0, .1, 0];
      if (!g.isContextLost()) c.desenhar();
      if (!calmo.matches) {
        palco.style.background = `rgb(${c.cor.map((v) => Math.round(v * 255))})`; const some = faixa(4.88, 5.25, s);
        [nome, fala].forEach((x, i) => { x.style.opacity = 1 - some; x.style.transform = `translateY(${(i ? 34 : -34) * some}px)`; x.style.visibility = some === 1 ? 'hidden' : ''; });
        etapas.forEach((x, i) => { const [a, b, f, z] = ETAPAS[i], v1 = faixa(a, b, s), v2 = faixa(f, z, s), v = Math.min(v1, 1 - v2); x.style.opacity = v; x.style.visibility = v > .001 ? 'visible' : 'hidden'; x.style.transform = `translateY(${(1 - v1) * 30 - v2 * 30}px)`; });
      }
      return chega < 1 || s !== alvo || corre || !!preso || vg !== 0 || volta || aceno > 0;
    };
    const passo = (t) => { rodando = false; if (!perto || D.hidden) { ant = 0; return; } if (remedir) { remedir = false; medida(); } const real = ant ? (t - ant) / 1000 : 0, mais = quadro(real ? Math.min(.09, real) : .016, t); ant = t;
      /* aparelho lento: baixa a resolução aos poucos. Se não adiantou (celular economizando bateria), volta à resolução cheia */
      if (mais && real && real < .1 && !certo) { n++; soma += real; if (n === 36) { const m = soma / n; if (m > .026) { if (antes && m > antes * .9) { q = 1; certo = true; } else if (q > .5) { antes = m; q = Math.max(.5, q * .8); } remedir = true; } n = soma = 0; } }
      if (mais) pedir(); else ant = 0; };
    function pedir() { if (!rodando) { rodando = true; requestAnimationFrame(passo); } }
    new IntersectionObserver((e) => { const v = e.at(-1).isIntersecting; if (v && !perto && !calmo.matches) { s = pousa(passoDe(avanco())); if (s > 5) chega = 1; } perto = v; if (perto) pedir(); }).observe(sec); new ResizeObserver(lugar).observe(cv); addEventListener('scroll', () => { rolou = performance.now(); pedir(); }, { passive: true }); D.addEventListener('visibilitychange', pedir);
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); raiz.classList.add('sem-3d'); }); cv.addEventListener('webglcontextrestored', () => { try { c.remontar(); raiz.classList.remove('sem-3d'); lugar(); } catch (x) { console.warn('3D desligado:', x.message); } }); calmo.addEventListener('change', () => location.reload());
    /* girar com o dedo ou com o mouse: segue 1 para 1 e continua com o embalo */
    cv.addEventListener('pointerdown', (e) => { if (e.button) return; preso = { id: e.pointerId, x: e.clientX, t: e.timeStamp, x0: e.clientX, t0: e.timeStamp }; vg = 0; aceno = 0; volta = false; cv.classList.add('pegou'); cv.setPointerCapture(e.pointerId); pedir(); });
    cv.addEventListener('pointermove', (e) => { if (!preso || e.pointerId !== preso.id) return; const dx = e.clientX - preso.x, dt = Math.max(8, e.timeStamp - preso.t) / 1000, k = 170 / Math.min(640, innerWidth); dg += dx * k; vg = mix(vg, dx * k / dt, .4); Object.assign(preso, { x: e.clientX, t: e.timeStamp }); pedir(); });
    const solta = (e) => { if (!preso || e.pointerId !== preso.id) return; if (calmo.matches || e.timeStamp - preso.t > 90) vg = 0; vg = Math.max(-700, Math.min(700, vg)); /* só um toque, sem arrastar: gira um pouco */ if (!calmo.matches && e.type === 'pointerup' && Math.abs(e.clientX - preso.x0) < 7 && e.timeStamp - preso.t0 < 350) vg = 130; preso = null; cv.classList.remove('pegou'); pedir(); }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((x) => cv.addEventListener(x, solta));
    lugar(); globalThis.LP3D = { get estado() { return { s, passo: c.s, chega, dg, vg, q, piso: c.piso, camera: { ...c.camera } }; } };
  } catch (e) { console.warn('3D desligado:', e.message); sem3d(); }
})();
