/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* A casa em 3D da abertura (WebGL2 puro). As peças são nossas e ficam em modelo/obra.bin.
   Tudo depende de um número só: obra, de 0 (terreno vazio) a 1 (casa pronta, de noite).
   Casa3D(canvas, arquivo) devolve { obra, camera, cores, tamanho, desenhar, remontar }. */
globalThis.Casa3D = async function (cv, arquivo) {
  'use strict';
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('sem WebGL2');
  const r = await fetch(arquivo, globalThis.AbortSignal?.timeout ? { signal: AbortSignal.timeout(25000) } : {}); if (!r.ok) throw new Error('modelo ' + r.status);
  const bin = await r.arrayBuffer(), NOMES = ['bloco', 'ponta', 'telha', 'cimento', 'madeira', 'caixa', 'cobogo', 'saco', 'areia', 'terreno', 'tambor', 'betoneira', 'carrinho', 'rolo', 'lata', 'porta', 'janela', 'branco', 'capim', 'carnauba', 'brita'];
  const PI = Math.PI, lim = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t, faixa = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------- onde vai cada peça e quando ela chega ---------- */
  const C = .44, A = .29, E = .20, CHAO = .12, FIADAS = 9, TOPO = CHAO + FIADAS * A, CINTA = TOPO + .14;   /* bloco, altura da fiada, espessura, piso, topo da parede */
  const X0 = -3.1, X1 = 1.3, X2 = 3.06, ZF = 2.2, ZA = 1.76, CUME = 1.2, INC = Math.atan(CUME / ZF);
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const eixo = (i, g) => { const a = g * PI / 360, q = [0, 0, 0, Math.cos(a)]; q[i] = Math.sin(a); return q; }, gx = (g) => eixo(0, g), gy = (g) => eixo(1, g), gz = (g) => eixo(2, g);
  let semente = 5; const sorte = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
  const lotes = Object.fromEntries(NOMES.map((n) => [n, []]));
  /* t: quando começa a cair; d: quanto dura a queda; de: de onde vem; fim: quando sai da obra */
  const por = (n, p, { q = [0, 0, 0, 1], s = 1, t = 0, d = .03, de = [0, 2.4, 0], fim = 9, gira = .5 } = {}) => lotes[n].push([...p, t, ...q, ...(s.length ? s : [s, s, s]), sorte(), ...de, d, fim, gira * (sorte() - .5) * 2]);
  const inicioDaFiada = (f) => (f < 3 ? .062 + f * .026 : .165 + (f - 3) * .030);
  /* vãos: porta, janelas e cobogó (medidas em blocos e fiadas) */
  const PORTA = { a: -.22, b: .66, f0: 0, f1: 7 }, JANELA = { a: -2.66, b: -1.34, f0: 3, f1: 7 }, LADO = { a: -.66, b: .66, f0: 3, f1: 7 }, COBOGO = { a: 1.52, b: 2.84, f0: 1, f1: 7 };
  const PAREDES = [ /* eixo, posição, de, até, vãos, começo da ordem na volta da casa, cresce ou diminui, canto que passa na fiada par */
    { e: 'z', em: X0 + E / 2, a: -ZF, b: ZF, v: [LADO], o: 4.4, vai: -1, par: 0 }, { e: 'x', em: ZF - E / 2, a: X0, b: X1, v: [PORTA, JANELA], o: 4.4, vai: 1, par: 1 }, { e: 'z', em: X1 - E / 2, a: -ZF, b: ZF, v: [], o: 8.8, vai: 1, par: 0 },
    { e: 'x', em: ZA - E / 2, a: X1, b: X2, v: [COBOGO], o: 9.2, vai: 1, par: 1, so: 1 }, { e: 'z', em: X2 - E / 2, a: -ZA, b: ZA, v: [], o: 14.5, vai: -1, par: 0 }, { e: 'x', em: -ZA + E / 2, a: X1, b: X2, v: [], o: 16, vai: -1, par: 1, so: 1 }, { e: 'x', em: -ZF + E / 2, a: X0, b: X1, v: [], o: 20, vai: -1, par: 1 }];
  const fiada = (w, y, f, a, b, t0, dura, vaos) => {
    let trechos = [[a, b]]; vaos.forEach((v) => { trechos = trechos.flatMap(([p, q]) => (v.b <= p || v.a >= q ? [[p, q]] : [[p, v.a], [v.b, q]].filter(([x, z]) => z - x > .02))); });
    trechos.forEach(([p, q]) => { const c = [p]; for (let g = w.a + (f % 2 ? C / 2 : 0); g < q; g += C) if (g > p + .11 && g < q - .11) c.push(g); c.push(q);
      for (let i = 0; i + 1 < c.length; i++) { const m = (c[i] + c[i + 1]) / 2, l = c[i + 1] - c[i], ponta = i === 0 || i + 2 === c.length, k = w.vai > 0 ? w.o + m - w.a : w.o - (m - w.a), ordem = lim((((k % 21) + 21) % 21) / 21);
        por(ponta ? 'ponta' : 'bloco', w.e === 'x' ? [m, y, w.em] : [w.em, y, m], { q: w.e === 'x' ? undefined : gy(90), s: [l / C, 1, 1], t: t0 + ordem * dura, d: .026, de: [(sorte() - .5) * .5, 2.1 + sorte() * .9, (sorte() - .5) * .5], gira: .7 }); } });
  };
  for (let f = 0; f < FIADAS; f++) PAREDES.forEach((w) => { const longa = (f % 2 === 0) === !!w.par, r = longa ? 0 : E; const a = w.a + (w.so ? 0 : r), b = w.b - (w.so === 1 && !longa ? E : w.so ? 0 : r);
    const vaos = [...w.v.filter((v) => f >= v.f0 && f < v.f1), ...w.v.filter((v) => f === v.f1).map((v) => ({ a: v.a - C / 2, b: v.b + C / 2 }))]; fiada(w, CHAO + (f + .5) * A, f, a, b, inicioDaFiada(f), .030, vaos); });
  /* vergas de concreto em cima dos vãos, cinta e oitões */
  PAREDES.forEach((w) => w.v.forEach((v) => { const m = (v.a + v.b) / 2, l = v.b - v.a + C - .02, y = CHAO + (v.f1 + .5) * A; por('cimento', w.e === 'x' ? [m, y, w.em] : [w.em, y, m], { s: w.e === 'x' ? [l, A - .02, E + .004] : [E + .004, A - .02, l], t: inicioDaFiada(v.f1) - .006, d: .03, gira: .1 }); }));
  const cinta = (x, z, lx, lz, t) => por('cimento', [x, TOPO + .07, z], { s: [lx, .14, lz], t, d: .03, gira: .05 });
  cinta((X0 + X1) / 2, ZF - E / 2, X1 - X0 + .006, E + .006, .345); cinta((X0 + X1) / 2, -ZF + E / 2, X1 - X0 + .006, E + .006, .349); cinta(X0 + E / 2, 0, E + .006, 2 * ZF - .39, .347); cinta(X1 - E / 2, 0, E + .006, 2 * ZF - .39, .351);
  for (let f = 0; f < 4; f++) [X0 + E / 2, X1 - E / 2].forEach((x, i) => { const y = CINTA + (f + .5) * A, m = (CUME - (f + 1) * A) / CUME * ZF + .13; if (m > .15) fiada({ e: 'z', em: x, a: -ZF, vai: 1, o: 0 }, y, f, -m, m, .362 + f * .012 + i * .004, .02, []); });
  /* contrapiso, cobogó, porta e janelas */
  por('terreno', [0, 0, 0], { t: -.06, d: .03, de: [0, -.7, 0], gira: 0 });
  por('cimento', [(X0 + X1) / 2, CHAO / 2, 0], { s: [X1 - X0 + .5, CHAO, 2 * ZF + .5], t: .022, d: .035, de: [0, 1.6, 0], gira: 0 }); por('cimento', [(X1 + X2) / 2 + .17, CHAO / 2 - .002, 0], { s: [X2 - X1 + .16, CHAO, 2 * ZA + .5], t: .032, d: .035, de: [0, 1.6, 0], gira: 0 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) por('cobogo', [COBOGO.a + (i + .5) * .33, CHAO + A + (j + .5) * .348, ZA - E / 2], { s: [.33 / .36, .348 / .36, 1.1], t: .262 + (j * 4 + i) * .0046, d: .028, de: [0, 1.7, .5], gira: .3 });
  por('porta', [.22, CHAO + 1.015, ZF - .09], { s: [.88 / .86, 2.03 / 2, 1], t: .742, d: .03, de: [0, 0, 2.2], gira: 0 }); por('janela', [-2, CHAO + 5 * A, ZF - .09], { s: [1.32 / 1.15, 1.16, 1], t: .728, d: .03, de: [0, 0, 2.2], gira: 0 }); por('janela', [X0 + .09, CHAO + 5 * A, 0], { q: gy(-90), s: [1.32 / 1.15, 1.16, 1], t: .720, d: .03, de: [-2.2, 0, 0], gira: 0 });
  por('branco', [-2, CHAO + 3 * A - .02, ZF + .03], { s: [1.46, .05, .16], t: .742, d: .02, de: [0, 0, 1], gira: 0 }); por('branco', [X0 - .03, CHAO + 3 * A - .02, 0], { s: [.16, .05, 1.46], t: .736, d: .02, de: [-1, 0, 0], gira: 0 }); por('cimento', [.22, CHAO / 2 + .01, ZF + .43], { s: [1.3, CHAO, .46], t: .05, d: .03, gira: 0 });
  /* madeiramento e telhas */
  const BEIRA = .46, RAMPA = (ZF + BEIRA) / Math.cos(INC), ESQ = X0 - .36, DIR = X1 + .16, naRampa = (l, x, d, alto) => { const z = d * Math.cos(INC), y = CINTA + CUME - d * Math.sin(INC); return [x, y + alto * Math.cos(INC) + .02, l * (z + alto * Math.sin(INC))]; };
  [1, -1].forEach((l) => { for (let i = 0; i < 9; i++) por('madeira', naRampa(l, mix(ESQ + .06, DIR - .06, i / 8), RAMPA / 2 - .02, .05), { q: gx(l * INC * 180 / PI), s: [.065, .10, RAMPA - .04], t: .405 + i * .0045, d: .035, de: [0, 2, l * .8], gira: .12 });
    for (let j = 0; j < 7; j++) por('madeira', naRampa(l, (ESQ + DIR) / 2, .10 + j * (RAMPA - .22) / 6, .12), { q: gx(l * INC * 180 / PI), s: [DIR - ESQ, .035, .06], t: .452 + (6 - j) * .0035, d: .03, de: [l * 2.2, .6, 0], gira: 0 }); });
  por('madeira', [(ESQ + DIR) / 2, CINTA + CUME - .03, 0], { s: [DIR - ESQ, .14, .08], t: .400, d: .03, gira: 0 });
  const COL = 18, PASSO = (DIR - ESQ - .10) / COL, FILAS = 6, VAO = (RAMPA + .04 - .66) / (FILAS - 1);
  [1, -1].forEach((l) => { const base = l > 0 ? [0, 0, 0, 1] : gy(180); for (let j = 0; j < FILAS; j++) for (let i = 0; i <= COL; i++) { const x = ESQ + .05 + i * PASSO, d = RAMPA + .04 - j * VAO, t = .487 + j * .021 + (l > 0 ? i / COL : 1 - i / COL) * .026, q = mul(gx(l * (INC * 180 / PI - 2.2)), base), de = [0, 1.9 + sorte() * .5, l * .5];
    const pc = naRampa(l, x, d - .66, .235); por('telha', pc, { q: mul(q, mul(gy(180), gz(180))), t, d: .028, de, gira: .5 });
    if (i < COL) por('telha', naRampa(l, x + PASSO / 2, d, .165), { q, t: t + .008, d: .028, de, gira: .5 }); } });
  for (let i = 0; i < 9; i++) por('telha', [ESQ - .04 + i * (DIR - ESQ - .46) / 8, CINTA + CUME + .20, 0], { q: mul(gy(-90), gx(2)), s: [1.28, 1.15, 1], t: .632 + i * .003, d: .028, gira: .4 });
  /* laje e caixa d'água */
  por('cimento', [(X1 + X2) / 2 + .06, TOPO + .08, 0], { s: [X2 - X1 + .24, .16, 2 * ZA + .24], t: .655, d: .035, de: [0, 2.6, 0], gira: 0 });
  por('caixa', [2.32, TOPO + .16 + .62, -.35], { s: .96, t: .690, d: .052, de: [0, 5.2, 0], gira: .4 }); [-.35 - .36, -.35 + .36].forEach((z) => por('cimento', [2.32, TOPO + .16 + .31, z], { s: [1.0, .62, .16], t: .672, d: .025, gira: 0 }));
  /* canteiro: entra na chegada e sai quando a pintura termina */
  for (let i = 0; i < 9; i++) { const n = Math.floor(i / 3); por('saco', [-4.02 + (n % 2 ? .04 : 0), n * .13, 1.55 + (i % 3) * .50 + (n % 2) * .06], { q: gy(90 + (sorte() - .5) * 9), s: 1.02, t: .075 + i * .006, d: .028, fim: .752 + (8 - i) * .0008, gira: .3 }); }
  for (let f = 0; f < 3; f++) for (let i = 0; i < 2; i++) for (let k = 0; k < 5; k++) por('ponta', [-4.25 + i * .46, .11 + (f + .5) * .28, -1.05 + k * .215], { t: .045 + (f * 10 + i * 5 + k) * .0016, d: .026, fim: .26 + (29 - (f * 10 + i * 5 + k)) * .0035, gira: .3 });
  [0, .5, 1].forEach((k) => por('madeira', [-4.02, .055, -1.05 + k * .86], { s: [1.0, .10, .10], t: .036, d: .026, fim: .752, gira: 0 }));
  por('areia', [4.02, 0, -.15], { s: [.86, .95, .95], t: .050, d: .04, de: [0, -.9, 0], fim: .756, gira: 0 }); por('brita', [3.98, 0, -1.95], { s: [.95, 1, .95], t: .058, d: .04, de: [0, -.8, 0], fim: .760, gira: 0 });
  por('betoneira', [2.95, 0, 2.72], { q: gy(-62), s: .92, t: .080, d: .04, de: [0, 3, 0], fim: .764, gira: 0 }); por('carrinho', [-1.35, 0, 3.12], { q: gy(24), s: .98, t: .100, d: .035, fim: .760, gira: .1 });
  const ESC = [-.72, 2.92, 2.6]; [-.19, .19].forEach((x) => por('madeira', [ESC[0] + x, 1.42, 2.62], { q: gx(-13), s: [.05, 2.95, .07], t: .116, d: .03, fim: .925, gira: .05 })); for (let i = 0; i < 8; i++) { const h = .22 + i * .34; por('madeira', [ESC[0], h, 2.62 + (1.42 - h) * Math.tan(13 * PI / 180)], { s: [.40, .035, .05], t: .124 + i * .001, d: .03, fim: .925, gira: .05 }); }
  por('lata', [-.05, 0, 3.12], { s: 2.0, t: .768, d: .03, fim: .925 }); por('lata', [.42, 0, 3.28], { q: gy(70), s: 2.0, t: .775, d: .03, fim: .925 });
  /* casa pronta: capim e uma carnaúba */
  por('carnauba', [-4.0, 0, -1.7], { s: 1.36, t: .925, d: .045, de: [0, -1.2, 0], gira: .3 });
  for (let i = 0; i < 120; i++) { const a = sorte() * 2 * PI, x = Math.cos(a) * mix(3.7, 4.5, sorte()), z = Math.sin(a) * mix(2.75, 3.5, sorte()); if (Math.abs(x) < 3.5 && Math.abs(z) < 2.75) continue; if (z > 2.4 && Math.abs(x - .22) < .8) continue; por('capim', [x, -.005, z], { q: gy(sorte() * 360), s: mix(.9, 1.7, sorte()), t: .905 + sorte() * .04, d: .03, de: [0, 0, 0], gira: 0 }); }
  /* soltos: mudam de lugar a cada quadro */
  por('tambor', [2.95, .87, 2.72], { t: .080, fim: .764, s: .92, de: [0, 3, 0], d: .04, gira: 0 }); por('rolo', [0, 0, 0], { t: .772, fim: .922, d: .028, de: [0, .8, 0], s: 2.9, gira: 0 });

  /* ---------- reboco: casca fina por fora dos blocos, com os vãos recortados ---------- */
  const casca = { p: [], i: [] }, EP = .016, ponto = (p, n, m, u) => { casca.p.push(...p, ...n, m, 1, ...u); return casca.p.length / 10 - 1; }, quadro = (a, b, c, d, n, m, ua, ub, uc, ud) => { const i = ponto(a, n, m, ua); ponto(b, n, m, ub); ponto(c, n, m, uc); ponto(d, n, m, ud); casca.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const FACES = [ /* de quem vê a face de fora, da esquerda para a direita */
    { o: [X0, 0, -ZF], d: [0, 0, 1], n: [-1, 0, 0], l: 2 * ZF, s: 0, v: [{ a: ZF - .66, b: ZF + .66, f0: 3, f1: 7 }], bico: 1 }, { o: [X0, 0, ZF], d: [1, 0, 0], n: [0, 0, 1], l: X1 - X0, s: 4.4, v: [PORTA, JANELA].map((v) => ({ ...v, a: v.a - X0, b: v.b - X0 })) }, { o: [X1, 0, ZF], d: [0, 0, -1], n: [1, 0, 0], l: ZF - ZA, s: 8.8, v: [] },
    { o: [X1, 0, ZA], d: [1, 0, 0], n: [0, 0, 1], l: X2 - X1, s: 9.24, v: [{ ...COBOGO, a: COBOGO.a - X1, b: COBOGO.b - X1 }], baixo: 1 }, { o: [X2, 0, ZA], d: [0, 0, -1], n: [1, 0, 0], l: 2 * ZA, s: 11, v: [], baixo: 1 }, { o: [X2, 0, -ZA], d: [-1, 0, 0], n: [0, 0, -1], l: X2 - X1, s: 14.5, v: [], baixo: 1 }, { o: [X1, 0, -ZA], d: [0, 0, -1], n: [1, 0, 0], l: ZF - ZA, s: 16.3, v: [] }, { o: [X1, 0, -ZF], d: [-1, 0, 0], n: [0, 0, -1], l: X1 - X0, s: 16.7, v: [] }];
  const VOLTA = 21.1, MEIO = 14.52, daVolta = (base, s) => (base < 14.4 ? MEIO - s : MEIO + VOLTA - s);
  FACES.forEach((F) => { const topo = F.baixo ? TOPO : CINTA, P = (s, y, k = EP) => [0, 1, 2].map((i) => F.o[i] + F.d[i] * s + F.n[i] * k + (i === 1 ? y : 0)), U = (s, y) => [daVolta(F.s, F.s + s), y], xs = [-EP, F.l + EP], ys = [CHAO, topo]; F.v.forEach((v) => { xs.push(v.a, v.b); ys.push(CHAO + v.f0 * A, CHAO + v.f1 * A); }); const ord = (l) => [...new Set(l.map((x) => +x.toFixed(4)))].sort((a, b) => a - b), X = ord(xs), Y = ord(ys);
    for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Y.length; j++) { const mx = (X[i] + X[i + 1]) / 2, my = (Y[j] + Y[j + 1]) / 2; if (F.v.some((v) => mx > v.a && mx < v.b && my > CHAO + v.f0 * A && my < CHAO + v.f1 * A)) continue; const q = [[X[i], Y[j]], [X[i + 1], Y[j]], [X[i + 1], Y[j + 1]], [X[i], Y[j + 1]]]; quadro(...q.map(([s, y]) => P(s, y)), F.n, 19, ...q.map(([s, y]) => U(s, y))); }
    F.v.forEach((v) => { const y0 = CHAO + v.f0 * A, y1 = CHAO + v.f1 * A, f = -.1, D = F.d, nd = D.map((x) => -x); quadro(P(v.a, y0, f), P(v.a, y0), P(v.a, y1), P(v.a, y1, f), D, 19, U(v.a, y0), U(v.a, y0), U(v.a, y1), U(v.a, y1)); quadro(P(v.b, y0), P(v.b, y0, f), P(v.b, y1, f), P(v.b, y1), nd, 19, U(v.b, y0), U(v.b, y0), U(v.b, y1), U(v.b, y1)); quadro(P(v.a, y1), P(v.b, y1), P(v.b, y1, f), P(v.a, y1, f), [0, -1, 0], 19, U(v.a, y1), U(v.b, y1), U(v.b, y1), U(v.a, y1)); quadro(P(v.a, y0, f), P(v.b, y0, f), P(v.b, y0), P(v.a, y0), [0, 1, 0], 19, U(v.a, y0), U(v.b, y0), U(v.b, y0), U(v.a, y0)); }); });
  const bico = (x, n, k, m, s0) => { const q = [[-ZF, CINTA], [ZF, CINTA], [0, CINTA + CUME]].map(([z, y]) => ({ p: [x + n * k, y, z], u: [daVolta(s0, s0 + (n < 0 ? z + ZF : ZF - z)), y] })); if (n > 0) q.reverse(); const i = ponto(q[0].p, [n, 0, 0], m, q[0].u); ponto(q[1].p, [n, 0, 0], m, q[1].u); ponto(q[2].p, [n, 0, 0], m, q[2].u); casca.i.push(i, i + 1, i + 2); };
  bico(X0, -1, EP, 19, 0); bico(X1, 1, EP, 19, 8.8); const nCasca = casca.i.length; [[X0, -1, -.014], [X0 + E, 1, -.014], [X1, 1, -.014], [X1 - E, -1, -.014]].forEach(([x, n, k]) => bico(x, n, k, 17, 0)); const nMassa = casca.i.length - nCasca;
  quadro([-13, -.57, 13], [13, -.57, 13], [13, -.57, -13], [-13, -.57, -13], [0, 1, 0], 20, [0, 0], [0, 0], [0, 0], [0, 0]);

  /* ---------- contas da placa de vídeo ---------- */
  const PECA = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec2 aM;
layout(location=4) in vec4 iA; layout(location=5) in vec4 iQ; layout(location=6) in vec4 iS; layout(location=7) in vec4 iF; layout(location=8) in vec2 iG;
uniform float uObra, uEsc; uniform vec3 uCubo; uniform int uSolto;
vec3 vira(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
/* queda: acelera como peça solta, encosta, dá um pulo curto e para */
vec3 lugar(vec3 p, out vec4 giro){
  float k = clamp((uObra - iA.w) / iF.w, 0., 1.), c = min(k / .80, 1.), falta = 1. - c * c, pulo = k > .80 ? sin((k - .80) / .20 * 3.14159) * .022 : 0., ang = iG.y * falta * 1.3;
  float sai = smoothstep(iG.x, iG.x + .022, uObra), s = smoothstep(0., .16, k) * (1. - smoothstep(.65, 1., sai)); vec4 g = normalize(vec4(sin(ang * .5) * vec3(.62, .33, .71), cos(ang * .5)));
  giro = vec4(g.w * iQ.xyz + iQ.w * g.xyz + cross(g.xyz, iQ.xyz), g.w * iQ.w - dot(g.xyz, iQ.xyz));
  return vira(giro, p * uEsc * uCubo * iS.xyz * s) + iA.xyz + iF.xyz * (falta + pulo + sai * sai); }`;
  const VS = PECA + `
uniform mat4 uVP, uSol; uniform int uTijolo; out vec3 vP, vN, vO; out vec2 vU; out float vA, vT; flat out int vM; out vec3 vS;
void main(){ vec4 g = iQ; vec3 p = uSolto == 1 ? aP : lugar(aP, g); vP = p; vO = uSolto == 1 ? aP : aP * uEsc * uCubo * iS.xyz; vN = uSolto == 1 ? aN.xyz : vira(g, aN.xyz / max(iS.xyz, vec3(.02))); vU = uTijolo > 0 ? (abs(aN.x) > .5 ? vO.zy : vO.xy) : aU; vA = uTijolo > 0 ? uCubo.x * iS.x * .5 : aM.y; vT = uSolto == 1 ? .5 : iS.w; vM = uTijolo > 0 ? (abs(aN.z) > .5 ? 21 : uTijolo == 2 && abs(aN.x) > .5 ? 22 : 17) : int((uSolto == 1 ? aM.x : aM.x * 255.) + .5); vec4 s = uSol * vec4(p + normalize(vN) * .028, 1.); vS = s.xyz * .5 + .5; gl_Position = uVP * vec4(p, 1.); }`;
  const VS_LUZ = PECA + `
uniform mat4 uVP; out float vH; void main(){ vec4 g; vec3 p = uSolto == 1 ? aP : lugar(aP, g); vH = (p.y + .6) / 6.; gl_Position = uVP * vec4(p, 1.); }`;
  const FS_SOL = `#version 300 es
void main(){}`, FS_CEU = `#version 300 es
precision highp float; in float vH; out vec4 s; void main(){ s = vec4(vH, vH * vH, 0., 1.); }`;
  const TELA = `#version 300 es
out vec2 u; void main(){ u = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(u * 2. - 1., 0., 1.); }`, BORRA = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 u; out vec4 s; uniform sampler2D t; uniform vec2 p;
void main(){ vec2 c = texture(t, u).rg * .1329; for (int i = 1; i < 7; i++) { float f = float(i), w = .1329 * exp(-f * f / 14.); c += (texture(t, u + p * f).rg + texture(t, u - p * f).rg) * w; } s = vec4(c / .8713, 0., 1.); }`;
  const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
in vec3 vP, vN, vO, vS; in vec2 vU; in float vA, vT; flat in int vM; out vec4 sai;
uniform sampler2DShadow uSombra; uniform sampler2D uCeu, uRuido; uniform vec3 uOlho, uSolDir, uSolCor, uCeuCor, uChaoCor, uCor[20], uTinta, uBarrado; uniform vec2 uMat[20]; uniform int uTijolo; uniform float uObra, uReboco, uPinta, uNoite, uSombraF;
float ruido(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float sol(vec3 n){ if (vS.z > 1. || dot(n, uSolDir) <= 0.) return dot(n, uSolDir) <= 0. ? 0. : 1.; float s = 0., a = ruido(gl_FragCoord.xy) * 6.2832; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); const vec2 D[6] = vec2[6](vec2(-.72, .28), vec2(.62, .52), vec2(.30, -.68), vec2(.0, .32), vec2(-.42, -.62), vec2(.95, -.12)); for (int i = 0; i < 6; i++) { s += texture(uSombra, vec3(vS.xy + m * D[i] * uSombraF, vS.z - .0012)); if (i == 2 && (s < .01 || s > 2.99)) return s / 3.; } return s / 6.; }
/* quanto de céu chega: mapa de altura visto de cima, borrado */
float ceu(vec3 p, vec3 n){ vec3 q = p + n * vec3(.30, .06, .30); vec2 m = texture(uCeu, q.xz / 13. + .5).rg; float h = (q.y + .6) / 6., v = max(m.y - m.x * m.x, .0006), d = m.x - h; float c = d <= 0. ? 1. : v / (v + d * d); return clamp((c - .08) / .92, 0., 1.); }
/* luz de dentro da casa saindo pelos vãos: projeta a janela e as pétalas do cobogó no chão */
float vao(vec2 h, vec2 c, vec2 m, float b){ vec2 d = abs(h - c) - m; return (1. - smoothstep(-b, b, d.x)) * (1. - smoothstep(-b, b, d.y)); }
float petalas(vec2 h, float b){ vec2 g = (h - vec2(1.52, .41)) / vec2(.33, .348), q = abs(fract(g) * 2. - 1.); float f = max(length(q - vec2(0., 1.)), length(q - vec2(1., 0.))); return 1. - smoothstep(.93 - b, .93 + b, f); }
vec3 lampadas(vec3 p, vec3 n){
  if (uNoite <= 0.) return vec3(0.);
  vec3 L1 = vec3(-1.9, 2.6, 1.1), L2 = vec3(2.18, 2.3, .45), t = vec3(0.); float k; bool d1 = p.x > -3.05 && p.x < 1.25 && abs(p.z) < 2.13 && p.y > .1 && p.y < 4., d2 = p.x > 1.2 && p.x < 3. && abs(p.z) < 1.72 && p.y > .1 && p.y < 2.75;
  vec3 a = L1 - p, b = L2 - p; float ra = dot(a, a), rb = dot(b, b), na = max(dot(n, a / sqrt(ra)), 0.), nb = max(dot(n, b / sqrt(rb)), 0.);
  if (d1) t += vec3(na * .9 + .16) / (1. + ra * .35); else if (d2) t += vec3(nb * 5.4 + 2.6) / (.6 + rb * .45);
  else {
    if (p.z > 2.16) { k = (2.2 - p.z) / (L1.z - p.z); vec3 h = p + a * k; float s = .012 + .05 * sqrt(ra) * k; t += vao(h.xy, vec2(-2.33, 1.57), vec2(.27, .48), s) * na * 5.5 / (1. + ra * .42); t += vao(h.xy, vec2(-1.67, 1.57), vec2(.27, .48), s) * na * 5.5 / (1. + ra * .42); }
    if (p.x < -3.05) { k = (-3.1 - p.x) / (L1.x - p.x); vec3 h = p + a * k; float s = .012 + .05 * sqrt(ra) * k; t += (vao(h.zy, vec2(-.33, 1.57), vec2(.27, .48), s) + vao(h.zy, vec2(.33, 1.57), vec2(.27, .48), s)) * na * 5.5 / (1. + ra * .42); }
    if (p.z > 1.72 && (p.x > 1.33 || p.y < .14)) { k = (1.7 - p.z) / (L2.z - p.z); vec3 h = p + b * k; float s = .02 + .06 * sqrt(rb) * k; t += petalas(h.xy, .05 + .16 * k) * vao(h.xy, vec2(2.18, 1.28), vec2(.66, .87), .02) * nb * 7.5 / (1. + rb * .34); }
  }
  return t * vec3(1., .63, .27) * 1.5 * uNoite; }
vec3 filme(vec3 k){ k *= .80; return clamp((k * (2.51 * k + .03)) / (k * (2.43 * k + .59) + .14), 0., 1.); }
void main(){
  vec3 N = normalize(vN), V = normalize(uOlho - vP);
  if (vM == 20) { float f = 1. - smoothstep(6., 13., length(vP.xz)); if (f <= 0.) discard; float c = ceu(vP + vec3(0., .02, 0.), vec3(0., 1., 0.)), s = texture(uSombra, vec3(vS.xy, vS.z - .001)); if (vS.z > 1. || any(lessThan(vS.xy, vec2(0.))) || any(greaterThan(vS.xy, vec2(1.)))) s = 1.; else { s = sol(vec3(0., 1., 0.)); } float a = f * (1. - mix(.60, 1., c) * mix(1. - .34 * (1. - uNoite), 1., s)); sai = vec4(vec3(.10, .035, .02) * a, a); return; }
  if (!gl_FrontFacing) N = -N;
  vec3 ab = abs(normalize(vN)); vec3 Q = vM == 12 || vM == 19 ? vP : vO + vT * 7.; vec2 g = ab.y > .6 ? Q.xz : ab.x > ab.z ? Q.zy : Q.xy; vec3 r1 = texture(uRuido, g * .55).rgb, r2 = texture(uRuido, g * 2.9).rgb;
  int m = vM; float ao = uTijolo > 0 ? .95 : vA, massa = 0.;
  if (m == 22) { /* boca do bloco: três por três furos */ m = 0; vec2 f = fwidth(vU) * .75 + 1e-5, h = (vU + vec2(.0907, .1267)) / vec2(.0605, .0845), c = fract(h), k = f / vec2(.0605, .0845), b = smoothstep(vec2(0.) - k, k, c) * (1. - smoothstep(vec2(.692, .78) - k, vec2(.692, .78) + k, c)); massa = 1. - smoothstep(.0075 - f.y, .0075 + f.y, .145 - abs(vU.y)); if (h.x > 0. && h.x < 3. && h.y > 0. && h.y < 3.) ao *= mix(1., mix(.42, .10, smoothstep(0., .5, c.y)), b.x * b.y * (1. - massa)); }
  if (m == 21) { m = 0; vec2 d = vec2(vA, .145) - abs(vU), f = fwidth(vU) * .75 + 1e-5; massa = max(uTijolo == 2 ? 0. : 1. - smoothstep(.006 - f.x, .006 + f.x, d.x), 1. - smoothstep(.0075 - f.y, .0075 + f.y, d.y)); float t = (vU.y + .1088) / .0544, k = f.y / .0544;
    if (t > 0. && t < 4.) { t = fract(t); N.y += (smoothstep(.14 - k, .18 + k, t) * (1. - smoothstep(.24 - k, .28 + k, t)) - smoothstep(.72 - k, .76 + k, t) * (1. - smoothstep(.82 - k, .86 + k, t))) * .72 * (1. - massa); ao *= 1. - .14 * smoothstep(.18 - k, .28 + k, t) * (1. - smoothstep(.72 - k, .82 + k, t)); } }
  vec3 cor = uCor[min(m, 19)]; vec2 mt = uMat[min(m, 19)]; float asp = mt.x, f0 = mt.y, rel = .10; vec3 brilho = vec3(0.);
  if (m == 0) { cor *= mix(.74, 1.20, vT) * mix(.80, 1.16, r1.r) * mix(.90, 1.08, r2.g); cor = mix(cor, cor * vec3(.80, .66, .62), smoothstep(.62, .95, fract(vT * 7.3)) * .5 * r1.b); cor = mix(cor, uCor[17] * mix(.82, 1.12, r1.r), massa); rel = .22; }
  else if (m == 1 || m == 17 || m == 13) { cor *= mix(.82, 1.12, r1.r) * mix(.93, 1.06, r2.g); rel = .16; }
  else if (m == 12) { float t = smoothstep(.0, -.12, vP.y); cor = mix(cor * mix(.78, 1.18, r1.r), uCor[12] * vec3(.62, .52, .50) * mix(.7, 1.2, texture(uRuido, vec2(vP.x + vP.z, vP.y * 3.) * .5).g), t); cor *= mix(.92, 1.06, r2.r); rel = .24; }
  else if (m == 3) { cor *= mix(.86, 1.12, r2.r); rel = .4; } else if (m == 4) { cor *= mix(.72, 1.14, texture(uRuido, vec2(dot(vO, vec3(.4)), vO.y + vO.x * 6. + vO.z * .3) * vec2(.5, 1.6) + vT).r); }
  else if (m == 2) { cor *= mix(.92, 1.05, r1.r); if (vO.y > .0 && abs(vO.x) < .11) cor = mix(cor, vec3(.40, .055, .025), .85 * smoothstep(.11, .10, abs(vO.x))); }
  else if (m == 16) { cor *= mix(.7, 1.3, vT) * mix(.55, 1.1, smoothstep(0., .22, vO.y + (vA < 1. ? 1. : 0.))); }
  else if (m == 18) { vec3 R = reflect(-V, N); cor = mix(vec3(.012, .02, .028), uCeuCor * .35, smoothstep(-.2, .9, R.y)); brilho = vec3(1., .60, .24) * uNoite * mix(1.5, .75, smoothstep(.0, .5, abs(vO.y))) ; }
  else if (m == 19) { /* reboco e tinta: faixas de cima para baixo, na largura do rolo */
    float w = .70, i = floor((vU.x > 14.54 ? vU.x - 14.54 : vU.x) / w), n = 20.74, y = 1. - (vU.y - .12) / 4., on = (r1.g - .5) * .10, a = uReboco * (n + 3.) - i, b = uPinta * (n + 1.) - i, yt = mod(i, 2.) < .5 ? y : 1. - y;
    if (a * .5 < y + on) discard; float t = step(yt + on * .35, b * 1.04 - .02); vec3 reb = uCor[19] * mix(.84, 1.10, r1.r) * mix(.92, 1.05, r2.g); float mol = t * (1. - smoothstep(0., 2.2, b - 1.)); vec3 tin = vU.y < .98 ? uBarrado : uTinta; tin *= mix(.965, 1.02, r1.r); cor = mix(reb, tin, t); asp = mix(.92, mix(.62, .22, mol), t); f0 = .035; rel = mix(.18, .05, t); float fr = fwidth(vU.y) + .002; cor = mix(cor, vec3(.86, .84, .78), step(.5, t) * (1. - smoothstep(.022, .022 + fr, abs(vU.y - .98)))); }
  N = normalize(N + (vec3(r2.r, r2.g, r2.b) - .5) * rel);
  float nl = max(dot(N, uSolDir), 0.), sb = nl > 0. ? sol(normalize(vN) * (gl_FrontFacing ? 1. : -1.)) : 0., oc = ceu(vP, N) * ao, furo = uTijolo == 2 ? smoothstep(.1, .85, ao) : 1., up = N.y * .5 + .5;
  vec3 dif = uSolCor * nl * sb * furo + mix(uChaoCor * mix(.5, 1., oc), uCeuCor, up) * mix(.20, 1., oc) + uSolCor * .10 * max(dot(N, vec3(-uSolDir.x, .15, -uSolDir.z)), 0.) * oc;
  vec3 H = normalize(V + uSolDir); float a2 = asp * asp, nh = max(dot(N, H), 0.), dd = nh * nh * (a2 * a2 - 1.) + 1., fr = f0 + (1. - f0) * pow(clamp(1. - dot(N, V), 0., 1.), 5.) * (1. - asp * .8), esp = a2 * a2 / (3.1416 * dd * dd) * .25; vec3 R = reflect(-V, N), refl = mix(uChaoCor * .5, uCeuCor * 1.25, smoothstep(-.25, .5, R.y));
  bool metal = m == 6 || m == 11; vec3 k = cor * dif * (metal ? .35 : 1.) + (uSolCor * nl * sb * min(esp, 6.) * (metal ? cor : vec3(f0 * 6.)) + refl * (metal ? cor * .8 : vec3(fr)) * (1. - asp * .6) * mix(.3, 1., oc));
  k += cor * lampadas(vP, N) + brilho; k = pow(filme(k), vec3(1. / 2.2)); sai = vec4(k + (ruido(gl_FragCoord.xy + 3.) - .5) / 255., 1.); }`;

  /* ---------- montagem ---------- */
  const lin = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const CORES = ['#B4542E', '#B9B4AA', '#BC9463', '#DDBE86', '#B98350', '#1A66C8', '#4A4E55', '#E8AE1E', '#1D1D1F', '#F1EEE6', '#3FA796', '#C9CCD0', '#A5643C', '#DAD4C7', '#D8D5CC', '#7A4526', '#5E8A3A', '#B5AFA3', '#223', '#B4AFA6'].map((h) => lin(h.length === 4 ? '#222233' : h));
  const MAT = [[.86, .03], [.9, .03], [.7, .035], [.95, .02], [.7, .035], [.34, .045], [.35, .5], [.36, .045], [.7, .03], [.4, .045], [.3, .045], [.3, .6], [.95, .02], [.88, .03], [.4, .045], [.45, .045], [.6, .035], [.95, .02], [.06, .06], [.92, .03]];
  let progs, vaos, sombra, ceuA, ceuB, tx, ordem, vista;
  const pontos = (b, ini) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); [[4, 4, 0], [5, 4, 16], [6, 4, 32], [7, 4, 48], [8, 2, 64]].forEach(([i, q, o]) => gl.vertexAttribPointer(i, q, gl.FLOAT, false, 72, o + ini * 72)); };
  const compila = (v, f) => { const q = gl.createProgram(), o = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([k, s]) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(q, x); return x; }); gl.linkProgram(q); const g = {}; return { q, o, u: (n) => (n in g ? g[n] : (g[n] = gl.getUniformLocation(q, n))) }; };
  const preparar = () => { progs = { casa: compila(VS, FS), sol: compila(VS_LUZ, FS_SOL), ceu: compila(VS_LUZ, FS_CEU), borra: compila(TELA, BORRA) }; gl.flush(); };
  const textura = (l, dentro, fora, tipo, filtro) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, dentro, l, l); [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, filtro], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; };
  const cab = new Uint32Array(bin, 0, 1 + NOMES.length * 3), LS = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)), LC = 256;
  function montar() {
    Object.entries(progs).forEach(([n, p]) => { if (!gl.getProgramParameter(p.q, gl.LINK_STATUS)) throw new Error(n + ': ' + (gl.getProgramInfoLog(p.q) || '') + p.o.map((x) => gl.getShaderInfoLog(x) || '').join(' ')); });
    gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); let d = cab.length * 4; vaos = {};
    const inst = (b) => { pontos(b, 0); [4, 5, 6, 7, 8].forEach((i) => { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }); };
    const malhas = {}; NOMES.forEach((n, i) => { const [nv, ni, e] = cab.subarray(1 + i * 3, 4 + i * 3), v = gl.createBuffer(), x = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, d, nv * 16), gl.STATIC_DRAW); d += nv * 16; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, x); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bin, d, ni * 2), gl.STATIC_DRAW); d += ni * 2 + (ni * 2 % 4 ? 2 : 0); malhas[n] = { v, x, ni, e: e / 1e6 }; });
    const vao = (n, b) => { const o = gl.createVertexArray(), m = malhas[n]; gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, m.v); [[0, 3, gl.SHORT, 0], [3, 2, gl.UNSIGNED_BYTE, 6], [1, 4, gl.BYTE, 8], [2, 2, gl.SHORT, 12]].forEach(([i, q, t, k]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q, t, true, 16, k); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.x); inst(b); return { o, ni: m.ni, e: m.e }; };
    ordem = NOMES.filter((n) => lotes[n].length); vista = ['telha', ...ordem.filter((n) => n !== 'telha' && n !== 'terreno'), 'terreno']; ordem.forEach((n) => { const L = lotes[n].sort((a, b) => a[3] - b[3]), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); const dados = new Float32Array(L.flat()); gl.bufferData(gl.ARRAY_BUFFER, dados, n === 'tambor' || n === 'rolo' ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); vaos[n] = { ...vao(n, b), b, dados, t: L.map((x) => x[3]), leve: n === 'bloco' || n === 'ponta' ? vao('cimento', b) : null, ini: 0 }; });
    const o = gl.createVertexArray(); gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(casca.p), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [3, 2, 24], [2, 2, 32]].forEach(([i, q, k]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q, gl.FLOAT, false, 40, k); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(casca.i), gl.STATIC_DRAW); vaos.casca = { o }; gl.bindVertexArray(null);
    /* mapas: sombra do sol e altura vista de cima */
    const alvo = (t, p) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, p, gl.TEXTURE_2D, t, 0); return f; };
    const ts = textura(LS, gl.DEPTH_COMPONENT24, 0, 0, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); sombra = { t: ts, f: alvo(ts, gl.DEPTH_ATTACHMENT) }; gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    [ceuA, ceuB] = [0, 1].map(() => { const t = textura(LC, gl.RG16F, 0, 0, gl.LINEAR), f = alvo(t, gl.COLOR_ATTACHMENT0); return { t, f }; }); gl.bindFramebuffer(gl.FRAMEBUFFER, ceuA.f); const z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, LC, LC); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    /* manchas do barro, do cimento e da terra: ruído que se repete sem emenda */
    const N = 256, px = new Uint8Array(N * N * 4); for (let c = 0; c < 4; c++) { const s = new Float32Array(N * N); [[4, .34], [8, .26], [16, .18], [32, .12], [64, .10]].forEach(([k, f]) => { const g = Array.from({ length: k * k }, sorte); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * k, v = y / N * k, i = u | 0, j = v | 0, a = u - i, b = v - j, A = a * a * (3 - 2 * a), B = b * b * (3 - 2 * b), q = (I, J) => g[(J % k) * k + I % k]; s[y * N + x] += f * mix(mix(q(i, j), q(i + 1, j), A), mix(q(i, j + 1), q(i + 1, j + 1), A), B); } }); for (let i = 0; i < N * N; i++) px[i * 4 + c] = 255 * lim((s[i] - .5) * 1.9 + .5); }
    tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.useProgram(progs.casa.q); const u = progs.casa.u; gl.uniform3fv(u('uCor'), CORES.flat()); gl.uniform2fv(u('uMat'), MAT.flat()); gl.uniform1i(u('uSombra'), 0); gl.uniform1i(u('uCeu'), 1); gl.uniform1i(u('uRuido'), 2); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); eu.mapaDe = -1;
  }
  /* matrizes */
  const vezes = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[i + 4] * b[j * 4 + 1] + a[i + 8] * b[j * 4 + 2] + a[i + 12] * b[j * 4 + 3]; return o; };
  const un = (v) => { const h = Math.hypot(...v) || 1; return v.map((x) => x / h); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const olhar = (de, para, cima) => { const z = un(de.map((v, i) => v - para[i])), x = un(cr(cima, z)), y = cr(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -esc(x, de), -esc(y, de), -esc(z, de), 1]; };
  const reta = (l, a, n, f) => [1 / l, 0, 0, 0, 0, 1 / a, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
  const CEU = vezes([1 / 6.5, 0, 0, 0, 0, 0, 1 / 6.5 * 0 + 0, 0, 0, 1 / 6.5, 0, 0, 0, 0, 0, 1], [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); CEU.set([1 / 6.5, 0, 0, 0, 0, 0, -1 / 6, 0, 0, 1 / 6.5, 0, 0, 0, 0, .6, 1]);

  /* hora do dia: do meio da manhã à noite, conforme a obra anda */
  const HORAS = [ /* obra, altura e lado do sol, cor do sol, céu, rebatida do chão */
    [0, 47, -34, [3.3, 3.02, 2.55], [.62, .72, .86], [.46, .34, .22]], [.42, 52, -8, [3.35, 3.05, 2.55], [.62, .72, .86], [.46, .34, .22]], [.68, 40, 26, [3.35, 2.85, 2.1], [.60, .66, .78], [.46, .33, .21]], [.86, 24, 46, [3.3, 2.15, 1.15], [.56, .52, .62], [.42, .26, .18]], [.940, 11, 56, [1.25, .55, .22], [.22, .24, .42], [.13, .10, .11]], [.958, 8, 58, [.06, .05, .07], [.15, .18, .34], [.08, .07, .09]], [.962, 46, -52, [.05, .06, .10], [.14, .175, .34], [.075, .07, .09]], [1, 46, -52, [.24, .31, .58], [.13, .175, .35], [.055, .06, .09]]];
  const hora = (o) => { let i = 0; while (i < HORAS.length - 2 && o > HORAS[i + 1][0]) i++; const a = HORAS[i], b = HORAS[i + 1], t = lim((o - a[0]) / (b[0] - a[0])); return a.map((v, k) => (v.length ? v.map((x, j) => mix(x, b[k][j], t)) : mix(v, b[k], t))); };
  const ate = (t, o) => { let a = 0, b = t.length; while (a < b) { const m = (a + b) >> 1; t[m] < o ? a = m + 1 : b = m; } return a; };

  const eu = {
    gl, obra: 0, hora: null, giro: 0, mapaDe: -1, /* hora: fixa a luz do dia, sem depender da obra */ cores: { tinta: '#56B6A4', barrado: '#1F7F73' },
    /* az, el: por onde se olha (graus); alvo: ponto da casa no centro; alto: metros que cabem na altura da tela; x, y: onde o alvo cai na tela (0 a 1) */
    camera: { az: -32, el: 20, alvo: [0, 1.6, 0], alto: 12, x: .5, y: .5 },
    tamanho(l, a) { if (cv.width !== l || cv.height !== a) { cv.width = l; cv.height = a; } },
    remontar() { preparar(); montar(); },
    desenhar() {
      const o = eu.obra, h = eu.hora ?? o, [, alt, lado, sc, cc, gc] = hora(h), a = alt * PI / 180, b = lado * PI / 180, S = [Math.sin(b) * Math.cos(a), Math.sin(a), Math.cos(b) * Math.cos(a)], noite = faixa(.925, .985, h), W = cv.width, H = cv.height;
      /* peças que se mexem sozinhas: o tambor da betoneira e o rolo de tinta */
      const muda = (n, p, q) => { const v = vaos[n]; v.dados.set(p, 0); v.dados.set(q, 4); gl.bindBuffer(gl.ARRAY_BUFFER, v.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, v.dados); };
      muda('tambor', [2.95 - .06, .84, 2.72 - .05], mul(gy(-62), mul(gz(-40), gy(eu.giro))));
      const pinta = lim((o - .80) / .118), k = pinta * (MEIO / .70 + 1), fx = Math.min(20, Math.floor(k)), dentro = lim(k - fx), s = MEIO - Math.min(14.2, (fx + .5 + faixa(.88, 1, dentro)) * .70), F = FACES.findLast((f) => f.s <= s) || FACES[0], y = Math.max(.4, .12 + 4 * (fx % 2 ? dentro : 1 - dentro)), teto = F.bico ? CINTA - .22 + CUME * (1 - Math.abs(s - F.s - ZF) / ZF) : F.baixo ? 2.6 : 2.72, P = [0, 1, 2].map((i) => F.o[i] + F.d[i] * (s - F.s) + F.n[i] * .10); P[1] = Math.min(y, teto); muda('rolo', P, mul(gy(Math.atan2(F.n[0], F.n[2]) * 180 / PI), gx(-24)));
      const quantos = (n) => ate(vaos[n].t, o), pecas = (p, leve) => { gl.uniform1f(p.u('uObra'), o); gl.uniform1i(p.u('uSolto'), 0); const vai = (l, q, caixa) => { gl.uniform1f(p.u('uEsc'), l.e); gl.uniform3f(p.u('uCubo'), ...(caixa ? [C, A, E] : [1, 1, 1])); if (!leve) gl.uniform1i(p.u('uTijolo'), caixa || 0); gl.bindVertexArray(l.o); gl.drawElementsInstanced(gl.TRIANGLES, l.ni, gl.UNSIGNED_SHORT, 0, q); };
        (leve ? ordem : vista).forEach((n) => { const v = vaos[n], q = quantos(n); if (!q) return; if (!v.leve) return vai(v, q); const parados = leve ? q : ate(v.t, o - .0265); if (parados) vai(v.leve, parados, n === 'ponta' ? 2 : 1); if (q > parados) { if (v.ini !== parados) { v.ini = parados; gl.bindVertexArray(v.o); pontos(v.b, parados); } vai(v, q - parados); } }); if (!leve) gl.uniform1i(p.u('uTijolo'), 0); };
      const solto = (p, ini, n) => { gl.uniform1i(p.u('uSolto'), 1); gl.bindVertexArray(vaos.casca.o); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, ini * 2); };
      const R = 7.2, c = [0, .9, 0], SOL = vezes(reta(R, R, 1, 26), olhar(c.map((v, i) => v + S[i] * 13), c, [0, 1, 0])), massa = o > .405;
      gl.disable(gl.BLEND); gl.depthMask(true);
      const chave = `${o}|${h}|${o < .79 ? eu.giro : 0}`; if (eu.mapaDe !== chave) { eu.mapaDe = chave; /* só refaz as sombras quando algo mudou de lugar */
        gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, sombra.f); gl.viewport(0, 0, LS, LS); gl.clear(gl.DEPTH_BUFFER_BIT); let p = progs.sol; gl.useProgram(p.q); gl.uniformMatrix4fv(p.u('uVP'), false, SOL); gl.disable(gl.CULL_FACE); pecas(p, 1); if (massa) solto(p, nCasca, nMassa); gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.bindFramebuffer(gl.FRAMEBUFFER, ceuA.f); gl.viewport(0, 0, LC, LC); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); p = progs.ceu; gl.useProgram(p.q); gl.uniformMatrix4fv(p.u('uVP'), false, CEU); pecas(p, 1); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null); p = progs.borra; gl.useProgram(p.q); gl.uniform1i(p.u('t'), 0); gl.activeTexture(gl.TEXTURE0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, ceuB.f); gl.bindTexture(gl.TEXTURE_2D, ceuA.t); gl.uniform2f(p.u('p'), 1.5 / LC, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, ceuA.f); gl.bindTexture(gl.TEXTURE_2D, ceuB.t); gl.uniform2f(p.u('p'), 0, 1.5 / LC); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); }
      /* câmera de longe, com pouca distorção, como foto de maquete */
      const K = eu.camera, fov = 17 * PI / 180, tv = Math.tan(fov / 2), D = K.alto / 2 / tv, az = K.az * PI / 180, el = K.el * PI / 180, olho = [K.alvo[0] + Math.sin(az) * Math.cos(el) * D, K.alvo[1] + Math.sin(el) * D, K.alvo[2] + Math.cos(az) * Math.cos(el) * D], asp = W / H, n = Math.max(1, D - 16), f = D + 40;
      const PR = [1 / (tv * asp), 0, 0, 0, 0, 1 / tv, 0, 0, 1 - 2 * K.x, 2 * K.y - 1, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0], VP = vezes(PR, olhar(olho, K.alvo, [0, 1, 0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const p = progs.casa, u = p.u; gl.useProgram(p.q); gl.uniformMatrix4fv(u('uVP'), false, VP); gl.uniformMatrix4fv(u('uSol'), false, SOL); gl.uniform3fv(u('uOlho'), olho); gl.uniform3fv(u('uSolDir'), S); gl.uniform3fv(u('uSolCor'), sc); gl.uniform3fv(u('uCeuCor'), cc); gl.uniform3fv(u('uChaoCor'), gc); gl.uniform1f(u('uNoite'), noite); gl.uniform1f(u('uSombraF'), 2.6 / LS);
      gl.uniform1f(u('uReboco'), lim((o - .755) / .115)); gl.uniform1f(u('uPinta'), pinta); gl.uniform3fv(u('uTinta'), lin(eu.cores.tinta)); gl.uniform3fv(u('uBarrado'), lin(eu.cores.barrado)); gl.uniform3f(u('uCubo'), 1, 1, 1);
      [[sombra.t, 0], [ceuA.t, 1], [tx, 2]].forEach(([t, i]) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.uniform1i(u('uTijolo'), 0); if (o > .755) solto(p, 0, nCasca); pecas(p); if (massa) solto(p, nCasca, nMassa); /* sombra no chão por último: só onde a casa não cobre */ gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (olho[1] > 0) solto(p, casca.i.length - 6, 6); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    },
  };
  preparar(); const junto = gl.getExtension('KHR_parallel_shader_compile');
  for (let i = 0; junto && i < 400 && !Object.values(progs).every((p) => gl.getProgramParameter(p.q, junto.COMPLETION_STATUS_KHR)); i++) await new Promise((s) => setTimeout(s, 12));
  montar(); return eu;
};
