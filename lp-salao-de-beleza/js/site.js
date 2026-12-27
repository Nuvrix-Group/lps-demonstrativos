/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* LP Salão de Beleza: o cabelo da abertura passa pelos serviços conforme a rolagem e balança com o dedo ou o mouse. */
(async () => {
  'use strict';
  const D = document, raiz = D.documentElement, $ = (s, o = D) => o.querySelector(s), calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const lim = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t, faixa = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* letra grande no aparelho: o menu pode ocupar duas linhas, e a abertura acompanha */
  if (globalThis.ResizeObserver) new ResizeObserver(([e]) => raiz.style.setProperty('--topo', `${e.target.offsetHeight}px`)).observe($('.topo'));
  /* aviso ligado na área da loja: o botão da chegada sobe a altura dele e continua na tela */
  const aviso = $('.aviso-loja'); if (aviso && globalThis.ResizeObserver) new ResizeObserver(() => raiz.style.setProperty('--aviso', `${aviso.offsetHeight}px`)).observe(aviso);

  /* serviço tirado do site pela loja: o botão da etapa leva para a lista */
  D.querySelectorAll('.etapa a').forEach((a) => { if ($(a.getAttribute('href'))?.hidden) { a.href = '#servicos'; a.textContent = 'Ver serviços'; } });

  /* o nome lido em voz alta continua certo quando a loja muda um serviço na área da loja */
  D.querySelectorAll('[data-produto] a[data-zap]').forEach((a) => a.setAttribute('aria-label', `Marcar ${$('[data-nome]', a.closest('[data-produto]')).textContent.trim()} pelo WhatsApp`));

  /* ---------- serviços: cada ferramenta desliza para o lugar, uma vez ---------- */
  if (!calmo.matches && 'IntersectionObserver' in globalThis) {
    const l = [...D.querySelectorAll('.servico:not([hidden])')].filter((b) => b.getBoundingClientRect().top > innerHeight * .9); l.forEach((b) => b.classList.add('fora'));
    const ob = new IntersectionObserver((e) => { e.filter((x) => x.isIntersecting).forEach((x, i) => { const b = x.target; ob.unobserve(b); b.style.setProperty('--espera', `${i * 90}ms`); b.classList.add('posto'); b.classList.remove('fora'); }); /* passou direto: já fica no lugar */ l.forEach((b) => { if (b.classList.contains('fora') && b.getBoundingClientRect().bottom < 0) { ob.unobserve(b); b.classList.remove('fora'); } }); }, { threshold: .3 });
    l.forEach((b) => ob.observe(b));
  }

  /* ---------- o cabelo em 3D ---------- */
  const cv = $('.cabelo'), sec = $('.abertura'), palco = $('.palco'), vao = $('.vao'), chegada = $('.chegada'), etapas = [...sec.querySelectorAll('.etapa')];
  const sem3d = () => { clearTimeout(demora); raiz.classList.remove('com-3d'); raiz.classList.add('sem-3d'); };
  /* em cada s: altura (cm) da borda de cima da tela, quantos centímetros cabem no vão e a largura que precisa aparecer */
  const CAM = [{ s: 0, topo: -1.5, vao: 63, larg: 37 }, { s: 1.15, topo: -1.5, vao: 64, larg: 37 }, { s: 1.85, topo: -1.5, vao: 58, larg: 36 }, { s: 3, topo: -1.5, vao: 57, larg: 36 }, { s: 3.8, topo: -6.5, vao: 47, larg: 17 }, { s: 4, topo: -6.5, vao: 47, larg: 17 }];
  const camEm = (s) => { let i = 0; while (i < CAM.length - 2 && s > CAM[i + 1].s) i++; const a = CAM[i], b = CAM[i + 1], t = faixa(a.s, b.s, s), o = {}; for (const k in a) o[k] = mix(a[k], b[k], t); return o; };
  const FALAS = [[.09, .16, 1, 1.05], [1.05, 1.11, 2, 2.05], [2.05, 2.11, 3, 3.05], [3.05, 3.11, 98, 99]];
  const avanco = () => { const r = sec.getBoundingClientRect(), b = parseFloat(getComputedStyle(palco).top) || 0; return lim((b - r.top) / Math.max(1, r.height - palco.offsetHeight)); };

  /* internet ou aparelho lento: entra a foto do mesmo cabelo, e o 3D assume no mesmo lugar */
  let demora = setTimeout(() => raiz.classList.add('espera'), 1500);
  try {
    if (!globalThis.Cabelo3D) throw new Error('sem arquivo 3D');
    await new Promise((s) => requestAnimationFrame(() => setTimeout(s))); /* o texto aparece antes de o 3D começar */
    const c = await Cabelo3D(cv), g = c.gl; let pecas = false;
    const ferramentas = c.carregar(globalThis.DecompressionStream ? 'modelo/salao.z' : 'modelo/salao.bin').then(() => true, (e) => { console.warn('sem as ferramentas:', e.message); return false; });
    /* aquece a placa de vídeo num quadro minúsculo: a chegada não engasga */
    c.tamanho(48, 48); for (const s of [0, .5, 1.5, 3.6]) { c.s = s; c.desenhar(); await new Promise((s) => setTimeout(s)); }
    const fim = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); for (let i = 0; fim && i < 150 && g.clientWaitSync(fim, 0, 0) === g.TIMEOUT_EXPIRED; i++) await new Promise((s) => setTimeout(s, 16));
    clearTimeout(demora); const parado = raiz.classList.contains('espera') && $('.reserva').complete && $('.reserva').naturalWidth > 0;
    let q = 1, perto = true, rodando = false, ant = 0, n = 0, soma = 0, antes = 0, certo = false, novas = 0, remedir = false, W = 1, H = 1, V = { x: .5, h: 1, h2: 1, w: 1 }, ppc = 8, s = 4 * avanco(), preso = null, chamou = false, visto = 0;
    const medida = () => { const k = Math.min(devicePixelRatio || 1, 2) * q; c.tamanho(Math.max(2, Math.round(W * k)), Math.max(2, Math.round(H * k))); };
    const lugar = () => { W = cv.clientWidth || 1; H = cv.clientHeight || 1; const a = cv.getBoundingClientRect(), b = vao.getBoundingClientRect(); const e = Math.min(...etapas.map((x) => x.offsetTop)) + vao.parentElement.querySelector('.dizer').offsetTop, lado = b.top + b.height > a.top + H - 4; V = { x: (b.left + b.width / 2 - a.left) / W, h: b.height, h2: lado || !e ? b.height : e, w: b.width }; /* h2: nas etapas o texto é menor, e o cabelo cresce */ remedir = true; pedir(); };
    const camera = () => { const K = camEm(s); ppc = Math.min((mix(V.h, V.h2, faixa(.05, .5, s)) - 6) / K.vao, V.w / K.larg); Object.assign(c.camera, { x: V.x, topo: K.topo, alto: H / ppc, cx: 0 }); };
    const paraCm = (x, y) => { const a = cv.getBoundingClientRect(); return [(x - a.left - V.x * W) / ppc, c.camera.topo - (y - a.top) / ppc]; };
    /* chegada: o cabelo é jogado da direita e assenta */
    if (!calmo.matches && s < .3) { if (parado) setTimeout(() => { c.empurrar(0, -52, 3, 0, 0, 18); pedir(); }, 500); /* o cabelo já estava na foto: um balanço curto mostra que agora ele mexe */ else { c.lancar(62, .012); c.acordar(); } }
    const quadro = (dt) => {
      const alvo = calmo.matches ? 0 : 4 * avanco(); if (Math.abs(alvo - s) > 1.6) s = alvo - Math.sign(alvo - s) * .8; s += (alvo - s) * (1 - Math.exp(-dt * 10)); if (Math.abs(alvo - s) < .0006) s = alvo;
      /* a trança ficou pronta: um balanço curto mostra que ela responde ao toque */
      if (s > 3.97 && !chamou && !calmo.matches) { chamou = true; c.empurrar(0, -46, 3.2, 0, 0, 16); }
      c.s = s; camera(); const balanca = c.fisica(dt); if (!g.isContextLost()) c.desenhar();
      if (!calmo.matches) {
        const some = faixa(.02, .10, s); chegada.style.opacity = 1 - some; chegada.style.transform = `translateY(${-26 * some}px)`; chegada.style.visibility = some === 1 ? 'hidden' : '';
        etapas.forEach((x, i) => { const [a, b, f, z] = FALAS[i], v1 = faixa(a, b, s), v2 = faixa(f, z, s), v = Math.min(v1, 1 - v2); x.style.opacity = v; x.style.visibility = v > .001 ? 'visible' : 'hidden'; x.style.transform = `translateY(${(1 - v1) * 26 - v2 * 26}px)`; });
      }
      return balanca || s !== alvo;
    };
    const passo = (t) => { rodando = false; if (!perto || D.hidden) { ant = 0; return; } if (remedir) { remedir = false; medida(); } const real = ant ? (t - ant) / 1000 : 0, mais = quadro(real ? Math.min(.05, real) : .016); ant = t;
      if (!visto) { visto = 1; raiz.classList.add('pronto'); if (!calmo.matches) raiz.classList.add('com-3d'); }
      /* aparelho lento: baixa a resolução aos poucos. Se não adiantou (celular economizando bateria), volta à de antes, e tenta de novo no máximo duas vezes */
      if (mais && real && real < .1) { n++; soma += real; if (n === 30) { const m = soma / n; if (certo && m > .042 && novas < 2) { novas++; certo = false; antes = 0; } if (!certo && m > .024) { if (antes && m > antes * .9) { q = Math.min(1, q / .8); certo = true; } else if (q > .55) { antes = m; q = Math.max(.5, q * .8); } remedir = true; } n = soma = 0; } }
      if (mais) pedir(); else ant = 0; };
    function pedir() { if (!rodando) { rodando = true; requestAnimationFrame(passo); } }
    new IntersectionObserver((e) => { perto = e.at(-1).isIntersecting; if (perto) pedir(); }).observe(sec); const ro = new ResizeObserver(lugar); ro.observe(cv); ro.observe(vao); addEventListener('scroll', pedir, { passive: true }); D.addEventListener('visibilitychange', pedir);
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); raiz.classList.add('sem-3d'); }); cv.addEventListener('webglcontextrestored', () => { c.remontar().then(() => { raiz.classList.remove('sem-3d'); lugar(); }, (x) => console.warn('3D desligado:', x.message)); }); calmo.addEventListener('change', () => location.reload());
    /* o dedo ou o mouse empurra o cabelo; ele balança e volta */
    const mexe = (e) => { if (calmo.matches && !preso) return; const k = { x: e.clientX, y: e.clientY, t: e.timeStamp }, a = mexe.a; mexe.a = k; if (!a || k.t - a.t > 120) return; const [x, y] = paraCm(k.x, k.y), v = (d) => Math.max(-4, Math.min(4, d / ppc)); c.empurrar(x, y, v(k.x - a.x) * .55, v(a.y - k.y) * .4, 0, 9); pedir(); };
    cv.addEventListener('pointerdown', (e) => { if (e.button) return; preso = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; mexe.a = null; cv.classList.add('pegou'); cv.setPointerCapture(e.pointerId); mexe(e); });
    cv.addEventListener('pointermove', (e) => { if (preso ? e.pointerId === preso.id : e.pointerType === 'mouse') mexe(e); });
    const solta = (e) => { if (!preso || e.pointerId !== preso.id) return; /* só um toque: um empurrão para o lado de onde ele veio */ if (e.type === 'pointerup' && Math.hypot(e.clientX - preso.x, e.clientY - preso.y) < 7 && e.timeStamp - preso.t < 350) { const [x, y] = paraCm(e.clientX, e.clientY); c.empurrar(x, y, x > 0 ? -1.7 : 1.7, 0, 0, 13); pedir(); } preso = null; mexe.a = null; cv.classList.remove('pegou'); }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((x) => cv.addEventListener(x, solta));
    lugar(); ferramentas.then((v) => { pecas = v; pedir(); }); globalThis.LP3D = { get estado() { return { s, q, quieto: c.quieto, pecas, ppc, camera: { ...c.camera }, desvio: c.desvio }; }, c };
  } catch (e) { console.warn('3D desligado:', e.message); sem3d(); }
})();
