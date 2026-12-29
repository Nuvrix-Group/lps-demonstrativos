/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* LP Materiais de Construção: a casa sobe com a rolagem, os blocos da vitrine assentam e a lista da obra é escrita a lápis. */
(async () => {
  'use strict';
  const D = document, raiz = D.documentElement, $ = (s, o = D) => o.querySelector(s), calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const lim = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t, macio = (t) => t * t * t * (t * (t * 6 - 15) + 10), faixa = (a, b, v) => macio(lim((v - a) / (b - a)));

  /* letra grande no aparelho: o menu pode ocupar duas linhas, e o nome desce junto */
  if (globalThis.ResizeObserver) new ResizeObserver(([e]) => raiz.style.setProperty('--topo', `${e.target.offsetHeight}px`)).observe($('.topo'));

  /* ---------- vitrine: cada bloco desce um pouco e assenta, uma vez ---------- */
  if (!calmo.matches && 'IntersectionObserver' in globalThis) {
    const blocos = [...D.querySelectorAll('.produto:not([hidden])')].filter((b) => b.getBoundingClientRect().top > innerHeight * .9);
    blocos.forEach((b) => b.classList.add('no-ar'));
    const ob = new IntersectionObserver((e) => { e.filter((x) => x.isIntersecting).forEach((x, i) => { ob.unobserve(x.target); x.target.style.setProperty('--espera', `${i * 90}ms`); x.target.classList.add('assentou'); x.target.classList.remove('no-ar'); }); /* passou direto por ele: já fica no lugar */ blocos.forEach((b) => { if (b.classList.contains('no-ar') && b.getBoundingClientRect().bottom < 0) { ob.unobserve(b); b.classList.remove('no-ar'); } }); }, { rootMargin: '0px 0px -7% 0px' });
    blocos.forEach((b) => ob.observe(b));
  }

  /* ---------- lista da obra: o lápis escreve linha por linha, uma vez ---------- */
  const lista = $('.lista'), lapis = $('.lapis');
  if (lista && !calmo.matches && lista.animate) {
    const linhas = [...lista.children].map((l) => l.firstElementChild), papel = lista.parentElement; lista.classList.add('em-branco');
    const escrever = async () => {
      const POUSO = getComputedStyle(lapis).transform; await D.fonts.load('400 30px "Covered By Your Grace"', 'água').catch(() => 0);
      for (const l of linhas) {
        const larg = l.offsetWidth, x = lista.offsetLeft + l.offsetLeft, y = lista.offsetTop + l.offsetTop + l.offsetHeight * .70, dura = 120 + l.textContent.length * 19, sobe = l.offsetHeight * .17, n = Math.max(6, Math.round(l.textContent.length * 1.1));
        await lapis.animate([{ transform: getComputedStyle(lapis).transform }, { transform: `translate(${x}px, ${y}px) rotate(44deg)` }], { duration: 150, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' }).finished;
        l.animate([{ clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% -3% -20% 0)' }], { duration: dura, fill: 'forwards' });
        await lapis.animate(Array.from({ length: n + 1 }, (_, i) => ({ transform: `translate(${x + larg * i / n}px, ${y + (i % 2 ? -sobe : sobe * .5)}px) rotate(${44 + (i % 2 ? 2 : -2)}deg)` })), { duration: dura, fill: 'forwards' }).finished;
      }
      /* terminou: o lápis deita no pé do papel */ await lapis.animate([{ transform: getComputedStyle(lapis).transform }, { transform: POUSO }], { duration: 420, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'forwards' }).finished; linhas.forEach((l) => l.getAnimations().forEach((a) => a.cancel())); lista.classList.remove('em-branco'); lapis.getAnimations().forEach((a) => a.cancel());
    };
    const ob = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; ob.disconnect(); escrever().catch(() => lista.classList.remove('em-branco')); }, { threshold: .45 }); ob.observe(lista);
  }

  /* ---------- a casa em 3D ---------- */
  const cv = $('.casa'), sec = $('.abertura'), palco = $('.palco'), nome = $('.nome'), fala = $('.fala'), etapas = [...sec.querySelectorAll('.etapa')];
  const sem3d = () => { raiz.classList.remove('com-3d'); raiz.classList.add('sem-3d'); palco.removeAttribute('style'); };
  /* cor do céu conforme a obra anda: alto e baixo da tela */
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), CEU = [[0, '#FFC93C', '#FFC93C'], [.62, '#FFC93C', '#FFC93C'], [.80, '#FFB649', '#FFA94F'], [.90, '#F28A55', '#FF9A5C'], [.94, '#7A4C93', '#E9747A'], [.968, '#2C2C68', '#6A4688'], [1, '#121A3E', '#22306A']].map(([o, a, b]) => [o, rgb(a), rgb(b)]);
  const ceu = (o) => { let i = 0; while (i < CEU.length - 2 && o > CEU[i + 1][0]) i++; const [a, b] = [CEU[i], CEU[i + 1]], t = lim((o - a[0]) / (b[0] - a[0])); return [1, 2].map((k) => `rgb(${a[k].map((v, j) => Math.round(mix(v, b[k][j], t)))})`); };
  /* quanto da obra em cada ponto da rolagem */
  const OBRA = [[0, .24], [.03, .24], [.25, .402], [.46, .684], [.56, .742], [.60, .752], [.80, .925], [.93, 1], [1, 1]];
  const obraEm = (p) => { let i = 0; while (i < OBRA.length - 2 && p > OBRA[i + 1][0]) i++; const [a, b] = [OBRA[i], OBRA[i + 1]]; return mix(a[1], b[1], lim((p - a[0]) / (b[0] - a[0]))); };
  /* câmera: az gira em volta, el sobe; l = metros de largura (tela em pé), alto = metros de altura (tela deitada) */
  const CAM = [{ p: 0, az: -34, el: 21, l: 10.2, alto: 10.9, ay: 1.2 }, { p: .04, az: -34, el: 21, l: 10.2, alto: 10.9, ay: 1.2 }, { p: .17, az: -30, el: 19, l: 9.4, alto: 8.8, ay: 1.5 }, { p: .25, az: -24, el: 21, l: 9.6, alto: 9, ay: 1.7 }, { p: .38, az: -14, el: 27, l: 8.8, alto: 9.3, ay: 2 }, { p: .46, az: 4, el: 25, l: 9, alto: 9, ay: 2 }, { p: .54, az: 27, el: 15, l: 9, alto: 9, ay: 2.1 }, { p: .62, az: 30, el: 13, l: 9, alto: 8.8, ay: 1.9 }, { p: .79, az: -26, el: 12, l: 9.2, alto: 9, ay: 1.8 }, { p: .83, az: -26, el: 13, l: 9.6, alto: 9.4, ay: 1.8 }, { p: .95, az: 15, el: 13, l: 9.2, alto: 9.4, ay: 1.8 }, { p: 1, az: 15, el: 13, l: 9.2, alto: 9.4, ay: 1.8 }];
  const camEm = (p) => { let i = 0; while (i < CAM.length - 2 && p > CAM[i + 1].p) i++; const a = CAM[i], b = CAM[i + 1], t = lim((p - a.p) / (b.p - a.p)), s = t * t * (3 - 2 * t), o = {}; for (const k in a) o[k] = mix(a[k], b[k], s); return o; };
  const ETAPAS = [[.045, .085, .215, .25], [.265, .305, .425, .46], [.475, .505, .59, .615], [.625, .665, .745, .78], [.885, .925, 9, 10]];
  const avanco = () => { const r = sec.getBoundingClientRect(); return lim(-r.top / Math.max(1, r.height - palco.offsetHeight)); };

  /* em pé, a casa fica entre o nome e a frase */
  const entre = () => { const m = lim((nome.offsetTop + nome.offsetHeight + fala.offsetTop) / 2 / palco.clientHeight + .035); palco.style.setProperty('--meio', `${(m * 100).toFixed(2)}%`); return m; };

  try {
    if (matchMedia('(max-aspect-ratio: 11/10), (max-width: 559px)').matches) entre();
    if (!globalThis.Casa3D) throw new Error('sem arquivo 3D');
    await new Promise((s) => requestAnimationFrame(() => setTimeout(s))); /* o texto aparece antes de o 3D começar */
    const c = await Casa3D(cv, 'modelo/obra.bin');
    /* aquece a placa de vídeo num quadro minúsculo, ainda atrás do terreno parado: a chegada não engasga */
    c.tamanho(48, 48); for (const o of [.01, .05, .3, .72, .86, 1]) { c.obra = o; c.desenhar(); await new Promise((s) => setTimeout(s)); }
    const g = c.gl, fim = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); for (let i = 0; fim && i < 150 && g.clientWaitSync(fim, 0, 0) === g.TIMEOUT_EXPIRED; i++) await new Promise((s) => setTimeout(s, 16));
    raiz.classList.add('pronto'); if (!calmo.matches) raiz.classList.add('com-3d');
    const deitada = matchMedia('(min-width: 560px) and (min-aspect-ratio: 11/10)'); /* a mesma condição do CSS */
    let q = 1, perto = true, rodando = false, ant = 0, n = 0, soma = 0, meioY = .56, em = true, antes = 0, certo = false, remedir = false;
    const medida = () => { const k = Math.min(devicePixelRatio || 1, 2) * q; c.tamanho(Math.max(2, Math.round(cv.clientWidth * k)), Math.max(2, Math.round(cv.clientHeight * k))); };
    /* em pé, a casa fica entre o nome e a frase; deitada, ao lado do texto */
    const lugar = () => { em = !deitada.matches; meioY = em ? entre() : .53; if (!em) palco.style.removeProperty('--meio'); remedir = true; pedir(); };
    let p = avanco(), chega = calmo.matches || p > .03 ? 1 : 0, segura = .3, dg = 0, vg = 0, preso = null, volta = false, chamou = false, aceno = 0;
    const quadro = (dt) => {
      const alvo = calmo.matches ? 0 : avanco(), antes = p; p += (alvo - p) * (1 - Math.exp(-dt * 10)); if (Math.abs(alvo - p) < .00025) p = alvo;
      /* rolou antes de a chegada terminar: ela se apressa, sem pular. Nos primeiros 0,3 s só o terreno, igual à imagem parada: se o aparelho engasgar, não se vê */ if (segura > 0 && p <= .03) segura -= dt; else chega = Math.min(1, chega + dt / (p > .03 ? 1 : 3.1)); const K = camEm(p), asp = cv.width / cv.height, k = c.camera, ini = 1 - faixa(.02, .12, p);
      c.obra = calmo.matches ? 1 : obraEm(p) * (1 - (1 - chega) ** 1.5); c.hora = calmo.matches ? .80 : null;
      if (!preso) { dg += vg * dt; vg *= Math.exp(-dt * 2.8); if (Math.abs(vg) < 2) vg = 0; if (Math.abs(p - antes) > .0002) volta = true; if (volta) { const casa = Math.round(dg / 360) * 360; dg += (casa - dg) * (1 - Math.exp(-dt * 5)); vg *= Math.exp(-dt * 9); if (Math.abs(casa - dg) < .05 && !vg) { dg = 0; volta = false; } } }
      /* no fim, um balanço curto mostra que a casa gira */
      if (p > .95 && !chamou) { chamou = true; aceno = 1.6; } let g = 0; if (aceno > 0) { aceno = Math.max(0, aceno - dt); const t = 1.6 - aceno; g = Math.sin(t * 5) * Math.exp(-t * 2) * 15 * Math.min(1, aceno / .4); }
      c.giro = p * 2600 + chega * 200; Object.assign(k, { az: K.az + dg + g + (1 - faixa(0, 1, chega)) * -26, el: K.el, x: em ? .5 : mix(.665, .685, ini), y: em ? mix(.575, meioY, ini) + .03 * faixa(.86, .95, p) : .53, alto: em ? K.l / asp : Math.max(K.alto * 1.09, 7.6 / asp * 2.2) }); k.alvo[1] = K.ay;
      if (calmo.matches) Object.assign(k, { az: 18 + dg, el: 15 }); if (!c.gl.isContextLost()) c.desenhar();
      if (!calmo.matches) {
        const [a, b] = ceu(c.obra); palco.style.background = `linear-gradient(${a} 12%, ${b} 92%)`; const some = faixa(.012, .05, p);
        [nome, fala].forEach((x, i) => { x.style.opacity = 1 - some; x.style.transform = `translateY(${(i ? 34 : -34) * some}px)`; x.style.visibility = some === 1 ? 'hidden' : ''; });
        etapas.forEach((x, i) => { const [a, b, s, f] = ETAPAS[i], e = faixa(a, b, p), u = faixa(s, f, p), v = Math.min(e, 1 - u); x.style.opacity = v; x.style.visibility = v > .001 ? 'visible' : 'hidden'; x.style.transform = `translateY(${(1 - e) * -44 + u * 26}px)`; });
      }
      return chega < 1 || p !== alvo || !!preso || vg !== 0 || volta || aceno > 0;
    };
    const passo = (t) => { rodando = false; if (!perto || D.hidden) { ant = 0; return; } if (remedir) { remedir = false; medida(); } const real = ant ? (t - ant) / 1000 : 0, mais = quadro(real ? Math.min(.09, real) : .016); ant = t;
      /* aparelho lento: baixa a resolução aos poucos. Se não adiantou (celular economizando bateria), volta à resolução cheia */
      if (mais && real && real < .25 && !certo) { n++; soma += real; if (n === 36) { const m = soma / n; if (m > .026) { if (antes && m > antes * .9) { q = 1; certo = true; } else if (q > .5) { antes = m; q = Math.max(.5, q * .8); } remedir = true; } n = soma = 0; } }
      if (mais) pedir(); else ant = 0; };
    function pedir() { if (!rodando) { rodando = true; requestAnimationFrame(passo); } }
    new IntersectionObserver((e) => { const v = e.at(-1).isIntersecting; if (v && !perto && !calmo.matches) { p = avanco(); if (p > .03) chega = 1; } perto = v; if (perto) pedir(); }).observe(sec); new ResizeObserver(lugar).observe(cv); new ResizeObserver(lugar).observe(nome); addEventListener('scroll', pedir, { passive: true }); D.addEventListener('visibilitychange', pedir);
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); raiz.classList.add('sem-3d'); }); cv.addEventListener('webglcontextrestored', () => { try { c.remontar(); raiz.classList.remove('sem-3d'); lugar(); } catch (x) { console.warn('3D desligado:', x.message); } }); calmo.addEventListener('change', () => location.reload());
    /* girar com o dedo ou com o mouse: segue 1 para 1 e continua com o embalo */
    cv.addEventListener('pointerdown', (e) => { if (e.button) return; preso = { id: e.pointerId, x: e.clientX, t: e.timeStamp, x0: e.clientX, t0: e.timeStamp }; vg = 0; aceno = 0; volta = false; cv.classList.add('pegou'); cv.setPointerCapture(e.pointerId); pedir(); });
    cv.addEventListener('pointermove', (e) => { if (!preso || e.pointerId !== preso.id) return; const dx = e.clientX - preso.x, dt = Math.max(8, e.timeStamp - preso.t) / 1000, k = -170 / Math.min(640, innerWidth); dg += dx * k; vg = mix(vg, dx * k / dt, .4); Object.assign(preso, { x: e.clientX, t: e.timeStamp }); pedir(); });
    const solta = (e) => { if (!preso || e.pointerId !== preso.id) return; if (calmo.matches || e.timeStamp - preso.t > 90) vg = 0; vg = Math.max(-700, Math.min(700, vg)); /* só um toque, sem arrastar: gira um pouco */ if (!calmo.matches && e.type === 'pointerup' && Math.abs(e.clientX - preso.x0) < 7 && e.timeStamp - preso.t0 < 350) vg = 130; preso = null; cv.classList.remove('pegou'); pedir(); }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((x) => cv.addEventListener(x, solta));
    lugar(); globalThis.LP3D = { get estado() { return { p, chega, dg, vg, q, obra: c.obra, camera: { ...c.camera } }; } };
  } catch (e) { console.warn('3D desligado:', e.message); sem3d(); }
})();
