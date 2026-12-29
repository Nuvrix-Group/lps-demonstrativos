/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* Celular em 3D ao vivo (WebGL2 puro). Os modelos são nossos e ficam na pasta modelo.
   A pose vem de fora: Celular3D(canvas, { modelos, tela }) devolve { pose, desenhar, tamanho }. */
globalThis.Celular3D = async function (cv, op) {
  'use strict';
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('sem WebGL2');
  const modelos = await Promise.all(op.modelos.map(async (u) => { const r = await fetch(u); if (!r.ok) throw new Error('modelo ' + r.status); const bin = await r.arrayBuffer(), [nv, ni, q] = new Uint32Array(bin, 0, 3), c = new Uint32Array(bin, 12, q * 2); return { bin, nv, ni, ini: 12 + q * 8, partes: Array.from({ length: q }, (_, i) => [c[i * 2], c[i * 2 + 1]]) }; }));
  const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec2 aM;
uniform mat4 uProj; uniform mat3 uRot; uniform vec3 uPos, uDesl; uniform float uEsc;
out vec3 vP, vN, vO; out vec2 vU; out float vA; flat out int vM;
void main(){ vec3 o = aP * (32767. / 3500.); vO = o; vU = aU * (32767. / 3500.); vN = uRot * aN.xyz; vP = uRot * (o + uDesl) * uEsc + uPos; vA = aM.y; vM = int(aM.x * 255. + .5); gl_Position = uProj * vec4(vP, 1.); }`;
  const FS = `#version 300 es
precision highp float; precision highp int;
in vec3 vP, vN, vO; in vec2 vU; in float vA; flat in int vM; out vec4 sai;
uniform mat3 uRot; uniform vec3 uCor, uMoldura; uniform float uLuz, uTelaLuz, uClaro, uAlfa; uniform sampler2D uTela; uniform vec3 uVarre;
uniform int uQ; uniform vec3 uPc[7], uPu[7], uPv[7], uPn[7], uPl[7], uFc[7], uFl[7]; uniform vec2 uPm[7], uFr[7]; uniform float uPa[7], uEsc, uGrao;
/* o estúdio cresce junto com o celular: de perto, ele não atravessa os painéis */
vec3 noEstudio(vec3 p){ return (p - uVarre) / max(1., uEsc / 1.9); }
uniform vec4 uPlato; uniform float uPlatoH; uniform vec3 uLente[3]; uniform int uQl;
/* o que está em relevo atrás (base das câmeras e lentes) faz sombra e aparece no reflexo da tampa. l: direção, no eixo do aparelho; b: quanto a sombra amolece */
float pilula(vec2 p, vec4 r){ float c = min(r.z, r.w); vec2 q = abs(p - r.xy) - (r.zw - c); return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - c; }
float livre(vec3 l, float b){
  float alt = -vO.z - .41, hp = uPlatoH - alt, hl = uPlatoH + .108 - alt; vec2 o = l.xy / max(.16, -l.z); float s = 1.;
  s = hp > .02 ? smoothstep(-b - hp * .5, b + hp * .5, pilula(vO.xy + o * hp, uPlato)) : 1.; /* em cima da própria base não há sombra dela */
  for (int i = 0; i < uQl; i++) s *= smoothstep(-b - hl * .5, b + hl * .5, length(vO.xy + o * hl - uLente[i].xy) - uLente[i].z);
  return l.z > -.02 ? 1. : s; }
/* estúdio: sete painéis de luz retangulares, mais fortes no meio; a borda amolece com a aspereza do material */
vec3 estudio(vec3 p, vec3 d, float a){
  vec3 q = noEstudio(p), l = uClaro * mix(vec3(.30, .305, .315), vec3(.95, .96, .98), smoothstep(-.9, .6, d.y + .25 * d.z)) + mix(vec3(.010, .011, .014), vec3(.070, .075, .085), smoothstep(-.7, .9, d.y)) * (1. + a);
  for (int i = 0; i < uQ; i++) { float dn = dot(d, uPn[i]), t = dot(uPc[i] - q, uPn[i]) / (abs(dn) < 1e-4 ? 1e-4 : dn); vec3 z = q + d * t - uPc[i]; vec2 m = vec2(dot(z, uPu[i]), dot(z, uPv[i])), s = abs(m) - uPm[i], v = m / uPm[i]; float b = .35 + (a + uPa[i]) * max(t, 0.) * .9; vec2 e = 1. - smoothstep(-b, b, s);
    l += uPl[i] * e.x * e.y * step(0., t) * smoothstep(.02, .30, abs(dn)) * (.26 + .84 * exp(-1.6 * dot(v, v))); }
  return l; }
/* luz difusa com posição: clareia de um lado e cai do outro, como num estúdio */
vec3 difusa(vec3 n, float sombra){
  vec3 l = vec3(.030, .033, .040) + .035 * max(0., n.y + .3) + uClaro * (vec3(.40, .405, .415) + .16 * n.y);
  for (int i = 0; i < uQ; i++) { vec3 d = uFc[i] - noEstudio(vP); float r2 = dot(d, d), raio = uFr[i].x; d /= sqrt(r2); l += (i == 0 ? sombra : 1.) * uFl[i] * max(0., (dot(n, d) + uFr[i].y) / (1. + uFr[i].y)) * raio * raio / (r2 + raio * raio * .35); }
  return l; }
/* grão fino do vidro fosco e do metal jateado; some de longe, para não cintilar */
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 grao(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 a = vec4(h2(i), h2(i + vec2(1., 0.)), h2(i + vec2(0., 1.)), h2(i + 1.)), b = fract(a * 57.31); return vec2(mix(mix(a.x, a.y, f.x), mix(a.z, a.w, f.x), f.y), mix(mix(b.x, b.y, f.x), mix(b.z, b.w, f.x), f.y)) - .5; }
float fres(float c, float f0){ return f0 + (1. - f0) * pow(1. - c, 5.); }
float ruido(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main(){
  vec3 N = normalize(vN), V = normalize(-vP); if (dot(N, V) < 0.) N = normalize(N - 1.02 * dot(N, V) * V);
  float curva = min(.5, length(fwidth(N)) * .7); /* quina fina: espalha o reflexo, para o brilho não ficar pontilhado */
  vec3 no = N * uRot, ab = abs(no); vec2 pg = (ab.z > .6 ? vO.xy : ab.x > ab.y ? vO.yz : vO.xz) * uGrao, wg = fwidth(pg); float some = 1. - smoothstep(.45, 1.3, max(wg.x, wg.y));
  if (vM <= 2 || vM == 11) { vec2 g = grao(pg) * some * (vM == 0 ? .030 : vM == 2 ? .010 : .020); N = normalize(N + uRot * (ab.z > .6 ? vec3(g, 0.) : ab.x > ab.y ? vec3(0., g) : vec3(g.x, 0., g.y))); }
  vec3 R = reflect(-V, N); float c = max(dot(N, V), 0.);
  /* cada material só escolhe números; a conta pesada da luz é feita uma vez no fim (assim a placa de vídeo prepara tudo depressa):
     e = luz própria, d = luz difusa, s1 e s2 = reflexos com aspereza a1 e a2 */
  vec3 e = vec3(0.), d = vec3(0.), s1 = vec3(0.), s2 = vec3(0.), R1 = R; float a1 = .2, a2 = .5;
  if (vM == 0 || vM == 9) {                                     /* moldura de metal acetinado */
    vec3 m = (vM == 9 ? mix(uMoldura, vec3(dot(uMoldura, vec3(.33))), .3) * .62 : uMoldura) * mix(.35, 1., vA); float f = pow(1. - c, 5.) * .75; s1 = mix(m, vec3(1.), f) * .60; a1 = .085; s2 = m * .30; a2 = .40; d = m * .06;
  } else if (vM == 1 || vM == 2) {                              /* vidro fosco das costas e base das câmeras, mais lisa */
    vec3 puro = uCor / max(max(uCor.r, uCor.g), max(uCor.b, .001));
    if (vM == 1) { vec3 m = mix(vec3(1.), puro, .62) * fres(c, .055); d = uCor * mix(.60, 1., uClaro); s1 = m * 1.15; a1 = .24; s2 = m * .55; a2 = .70; }
    else { d = uCor * mix(.45, 1., vA) * mix(.62, 1., uClaro); s1 = mix(vec3(1.), puro, .5) * fres(c, .07) * 1.15 * vA; a1 = .10; }
  } else if (vM == 3) { e = vec3(.0025); s1 = vec3(fres(c, .04)); a1 = .015;
  } else if (vM == 4) {
    vec2 uv = vec2(vU.x / 6.63 + .5, .5 - vU.y / 14.43); e = texture(uTela, uv).rgb * uTelaLuz * mix(.55, 1., smoothstep(0., .5, c)); s1 = vec3(fres(c, .04) * mix(.20, .08, uClaro)); a1 = .055;
  } else if (vM == 5) { vec3 m = mix(vec3(.62, .63, .65), uMoldura, .55) * mix(.3, 1., vA); s1 = mix(m, vec3(1.), pow(1. - c, 5.) * .7) * .72; a1 = .035; d = m * .06;   /* anel polido */
  } else if (vM == 6) {                                         /* lente: camadas em profundidade, com paralaxe */
    vec3 v = transpose(uRot) * V; v = vec3(-v.x, v.y, -v.z); vec2 par = v.xy / max(.32, v.z), uv = vU;
    e = vec3(.004) + vec3(.030) * smoothstep(.05, 0., abs(length(uv + par * .10) - .86));
    vec2 b = uv + par * .20; float rb = length(b); e = mix(e, vec3(.0016), smoothstep(.80, .78, rb)); e += vec3(.045, .047, .055) * smoothstep(.018, 0., abs(rb - .74)) * (.5 + .5 * b.y);
    vec2 h = uv + par * .34; float re = length(h); e = mix(e, vec3(.009, .009, .012), smoothstep(.62, .60, re)); e += vec3(.05, .05, .06) * smoothstep(.014, 0., abs(re - .58)) * (.45 - .55 * h.y);
    vec2 g = (uv + par * .44) / .46; float rg = length(g);
    if (rg < 1.) { vec3 nl = normalize(vec3(g * .78, 1.)); R1 = reflect(-V, uRot * vec3(-nl.x, nl.y, -nl.z)); a1 = .05; vec3 film = mix(mix(vec3(.10, .22, 1.), vec3(.62, .16, .95), smoothstep(-.5, .7, g.y + rg * .4)), vec3(.10, .75, .62), smoothstep(.55, 1., rg) * .5); float some = smoothstep(1., .93, rg);
      e = (vec3(.0015) + film * .016 * (1. - rg * rg)) * some + vec3(.75, .82, 1.) * smoothstep(.16, .03, length(g - vec2(-.28, .34))) * .28 * uLuz + vec3(.35, .3, .9) * smoothstep(.12, .02, length(g - vec2(.24, -.36))) * .12; s1 = film * .115 * some; }
    s2 = vec3(.75, .85, 1.) * fres(c, .010); a2 = .010;
  } else if (vM == 7) { e = vec3(.002);
  } else if (vM == 8) { float r = length(vU); vec3 m = mix(vec3(1., .93, .76), vec3(.93, .85, .66), smoothstep(.2, .9, r)) * (.86 + .14 * sin(r * 26.)); d = m * .9; e = m * .06; s1 = vec3(.06); a1 = .05;
  } else if (vM == 10) { e = vec3(.010); s1 = vec3(.012); a1 = .3;
  } else if (vM == 11) { d = uCor * mix(.4, 1., vA); s1 = vec3(fres(c, .045)); a1 = .16;        /* plástico liso */
  } else if (vM == 12) { d = vec3(.016, .017, .019) * mix(.3, 1., vA) * 1.6; s1 = vec3(fres(c, .035)); a1 = .32;
  } else if (vM == 13) { d = vec3(.012, .045, .062) * mix(.35, 1., vA) * 1.7; s1 = vec3(.5, .8, 1.) * fres(c, .045); a1 = .26;
  } else if (vM == 14) { d = vec3(.030, .031, .035) * mix(.35, 1., vA) * 1.7; s1 = vec3(fres(c, .05)); a1 = .38;
  } else if (vM == 15) { vec3 m = vec3(.95, .50, .26) * mix(.4, 1., vA); s1 = m * .75; a1 = .22; d = m * .35;
  } else if (vM == 16) { vec3 m = vec3(.54, .55, .58) * mix(.3, 1., vA); s1 = m * .66; a1 = .16; s2 = m * .3; a2 = .5; d = m * .14;
  } else if (vM == 17) { e = vec3(.02, .03, .035); s1 = vec3(fres(c, .06)); a1 = .02;                        /* vidro da película */
  } else { d = vec3(.50, .51, .53) * mix(.4, 1., vA); }
  vec2 lv = vec2(1.); if (vM == 1 || vM == 2) { vec3 dl = normalize(uFc[0] - noEstudio(vP)); for (int i = 0; i < uQl - 1; i++) lv[i] = livre((i == 0 ? dl : R) * uRot, i == 0 ? .06 : .08); s1 *= mix(.17, 1., lv.y); if (vM == 1) d *= mix(.74, 1., lv.y); }
  vec3 k = e + d * difusa(N, lv.x); for (int j = 0; j < uQl - 1; j++) k += (j == 0 ? s1 : s2) * estudio(vP, j == 0 ? R1 : R, j == 0 ? a1 + curva : a2);
  k *= vM == 4 ? 1. : uLuz;
  k = k * (2.51 * k + .03) / (k * (2.43 * k + .59) + .14);        /* curva de filme */
  k = pow(clamp(k, 0., 1.), vec3(1. / 2.2)) + (ruido(gl_FragCoord.xy) - .5) / 255.;
  float al = uAlfa * (vM == 17 ? clamp(.10 + max(k.r, max(k.g, k.b)) * .8, 0., 1.) : 1.); sai = vec4(vM == 17 ? k * al + k * .12 : k * al, al); }`;
  /* revelação da "foto": suaviza as bordas, deixa a luz forte vazar um pouco em volta e tira as faixas do degradê */
  const TELA_CHEIA = `#version 300 es
out vec2 u; void main(){ u = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(u * 2. - 1., 0., 1.); }`, CLAREIA = `#version 300 es
precision highp float; in vec2 u; out vec4 s; uniform sampler2D t; uniform vec2 p;
vec3 q(vec2 o){ vec4 c = texture(t, u + o * p); float l = max(c.r, max(c.g, c.b)); return c.rgb * smoothstep(.52, 1., l); }
void main(){ s = vec4((q(vec2(-1.)) + q(vec2(1., -1.)) + q(vec2(-1., 1.)) + q(vec2(1.))) * .25, 1.); }`, ESPALHA = `#version 300 es
precision highp float; in vec2 u; out vec4 s; uniform sampler2D t; uniform vec2 p;
void main(){ vec3 c = texture(t, u).rgb * .1964; c += (texture(t, u + p * 1.4118).rgb + texture(t, u - p * 1.4118).rgb) * .2969; c += (texture(t, u + p * 3.2941).rgb + texture(t, u - p * 3.2941).rgb) * .0945; c += (texture(t, u + p * 5.1765).rgb + texture(t, u - p * 5.1765).rgb) * .0104; s = vec4(c, 1.); }`, REVELA = `#version 300 es
precision highp float; in vec2 u; out vec4 s; uniform sampler2D t, b, b2; uniform float f;
float r(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main(){ vec4 c = texture(t, u); vec3 g = (texture(b, u).rgb * .55 + texture(b2, u).rgb * .75) * f; c.rgb += g * (1. - c.rgb * .6); s = vec4(c.rgb + (f > 0. ? (r(gl_FragCoord.xy + 7.) - .5) / 255. : 0.), c.a); }`;
  let pos, alvo, lw = 0, la = 0;
  const programa = (f) => { const q = gl.createProgram(); [[gl.VERTEX_SHADER, TELA_CHEIA], [gl.FRAGMENT_SHADER, f]].forEach(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(q, o); }); gl.linkProgram(q); const g = {}; return { q, u: (n) => (n in g ? g[n] : (g[n] = gl.getUniformLocation(q, n))) }; };
  const folha = (l, a) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, l, a); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return { x, f, l, a }; };
  function papel(l, a) {
    if (alvo && l === lw && a === la) return; if (alvo) { gl.deleteFramebuffer(alvo.f); gl.deleteRenderbuffer(alvo.c); gl.deleteRenderbuffer(alvo.z); alvo.folhas.forEach((o) => { gl.deleteTexture(o.x); gl.deleteFramebuffer(o.f); }); }
    lw = l; la = a; const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), f = gl.createFramebuffer(), c = gl.createRenderbuffer(), z = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, l, a); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, l, a); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    const m = (v, k) => Math.max(2, Math.round(v / k)); alvo = { f, c, z, folhas: [folha(l, a), folha(m(l, 4), m(a, 4)), folha(m(l, 4), m(a, 4)), folha(m(l, 16), m(a, 16)), folha(m(l, 16), m(a, 16))] };
  }
  const passa = (o, de, para, px) => { gl.useProgram(o.q); gl.bindFramebuffer(gl.FRAMEBUFFER, para ? para.f : null); gl.viewport(0, 0, para ? para.l : lw, para ? para.a : la); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, de.x); gl.uniform1i(o.u('t'), 0); if (px) gl.uniform2f(o.u('p'), px[0], px[1]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  function revelar(forca) {
    const [T, A, B, C, E] = alvo.folhas; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, alvo.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.f); gl.blitFramebuffer(0, 0, lw, la, 0, 0, lw, la, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    if (forca > 0) { passa(pos.clareia, T, A, [1 / lw, 1 / la]); passa(pos.espalha, A, B, [1 / A.l, 0]); passa(pos.espalha, B, A, [0, 1 / A.a]); passa(pos.espalha, A, E, [2 / A.l, 0]); passa(pos.espalha, E, C, [0, 1 / C.a]); passa(pos.espalha, C, E, [1 / C.l, 0]); passa(pos.espalha, E, C, [0, 1 / C.a]); }
    const o = pos.revela; gl.useProgram(o.q); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.x); gl.uniform1i(o.u('b'), 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, C.x); gl.uniform1i(o.u('b2'), 2); gl.uniform1f(o.u('f'), forca); passa(o, T, null);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  }
  let P, U, tex, sa, sb, fonte = op.tela;
  function compilar() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    P = gl.createProgram(); sa = sh(gl.VERTEX_SHADER, VS); sb = sh(gl.FRAGMENT_SHADER, FS); gl.attachShader(P, sa); gl.attachShader(P, sb); gl.linkProgram(P);
  }
  function montar() {
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P) || gl.getShaderInfoLog(sb) || gl.getShaderInfoLog(sa) || 'shader');
    alvo = null; pos = { clareia: programa(CLAREIA), espalha: programa(ESPALHA), revela: programa(REVELA) };
    const guarda = {}; U = (n) => (n in guarda ? guarda[n] : (guarda[n] = gl.getUniformLocation(P, n)));
    /* luzes do estúdio: centro, dois lados, meia medida, cor e força, amolecimento a mais */
    const un = (v) => { const h = Math.hypot(...v); return v.map((k) => k / h); }, PAINEIS = [[[-17, 13, 15], [.72, 0, .69], [.34, .87, -.355], [7, 9], [3.1, 3.0535, 2.976], 0], [[21, 2, 3], [0, 0, 1], [0, 1, 0], [3.2, 17], [3.24, 3.42, 3.6], 0], [[-22, 0, -5], [0, 0, 1], [0, 1, 0], [2.6, 17], [2.4, 2.328, 2.232], 0], [[0, 25, -2], [1, 0, 0], [0, 0, 1], [13, 6], [1.9, 1.9, 1.9], 0], [[7, -4, 34], [1, 0, 0], [0, 1, 0], [3.5, 20], [.5225, .5335, .55], .12], [[17, 5, -17], [.74, 0, .67], [0, 1, 0], [5, 8], [.62, .72, .95], .30], [[-13, -6, -20], [-.70, 0, .71], [0, 1, 0], [4.5, 9], [.42, .43, .47], .30]].map(([c, u, v, m, l, a]) => { u = un(u); v = un(v); return { c, u, v, m, l, a, n: un([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]) }; });
    const FOCOS = [[[-13, 13, 11], [13, .12], [1.55, 1.52675, 1.488]], [[-9, 15, 20], [16, .05], [.95, .93575, .912]], [[17, -1, 5], [11, .05], [.968, 1.034, 1.1]], [[-19, 2, -5], [11, 0], [.7, .679, .651]], [[0, 21, -1], [11, 0], [.8, .8, .8]], [[15, 4, -15], [9, .1], [.30, .34, .42]], [[-12, -4, -18], [9, .1], [.20, .20, .22]]], j = (k) => PAINEIS.flatMap((q) => q[k]);
    gl.useProgram(P); gl.uniform1i(U('uQ'), 7); [['uPc', 'c'], ['uPu', 'u'], ['uPv', 'v'], ['uPn', 'n'], ['uPl', 'l']].forEach(([n, k]) => gl.uniform3fv(U(n), j(k))); gl.uniform2fv(U('uPm'), j('m')); gl.uniform1fv(U('uPa'), j('a')); gl.uniform3fv(U('uFc'), FOCOS.flatMap((q) => q[0])); gl.uniform2fv(U('uFr'), FOCOS.flatMap((q) => q[1])); gl.uniform3fv(U('uFl'), FOCOS.flatMap((q) => q[2]));
    modelos.forEach((o) => { o.vao = gl.createVertexArray(); gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(o.bin, o.ini, o.nv * 16), gl.STATIC_DRAW);
      [[0, 3, gl.SHORT, 0], [3, 2, gl.UNSIGNED_BYTE, 6], [1, 4, gl.BYTE, 8], [2, 2, gl.SHORT, 12]].forEach(([i, q, tp, d]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q, tp, true, 16, d); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(o.bin, o.ini + o.nv * 16, o.ni * 2), gl.STATIC_DRAW); });
    tex = gl.createTexture(); trocarTela(fonte); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  }
  function trocarTela(img) {
    fonte = img;
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  compilar(); gl.flush();
  /* a placa de vídeo prepara as contas em segundo plano, sem travar a página */
  const junto = gl.getExtension('KHR_parallel_shader_compile');
  for (let i = 0; junto && i < 300 && !gl.getProgramParameter(P, junto.COMPLETION_STATUS_KHR); i++) await new Promise((s) => setTimeout(s, 16));
  montar();
  const lin = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  /* onde ficam a base das câmeras (centro e meia medida) e as três lentes (centro e raio) em cada modelo */
  const RELEVO = { a: { plato: [0, 5.55, 3.125, 1.15], alto: .17, lentes: [2.02, 5.55, .79, .2, 5.55, .79, -1.62, 5.55, .79] }, b: { plato: [1.98, 4.95, 1.06, 2.025], alto: .13, lentes: [1.98, 5.89, .76, 1.98, 4.01, .76, 99, 99, .1] }, c: { plato: [99, 99, .1, .1], alto: 0, lentes: [2.18, 6, .72, 2.18, 4.1, .72, 2.18, 2.2, .72] }, nada: { plato: [99, 99, .1, .1], alto: 0, lentes: [99, 99, .1, 99, 99, .1, 99, 99, .1] } };
  let est;
  const eu = {
    gl, trocarTela, remontar() { compilar(); montar(); }, perto: 1,
    /* giro (graus): n gira no próprio plano, g dá a volta, i inclina, r tomba. x, y: centro na tela (0 a 1). alto: altura do celular em relação à da tela */
    pose: { n: 0, g: 0, i: 0, r: 0, x: .5, y: .5, alto: .7, luz: 1, tela: 1, claro: 0, brilho: .30, grao: 95, cam: 'a', vx: 0, vy: 0, cor: '#C9CBCF', moldura: '#D6D8DC' },
    tamanho(l, a) { if (cv.width !== l || cv.height !== a) { cv.width = l; cv.height = a; } },
    /* onde um ponto do aparelho (cm) cai na tela, de 0 a 1 */
    ponto([x, y, z]) { const { m, esc, D, tv, asp } = est, q = m.map((l) => (l[0] * x + l[1] * y + l[2] * z) * esc), d = D - q[2]; return [.5 + (q[0] + est.x) / (d * tv * asp) / 2, .5 - (q[1] + est.y) / (d * tv) / 2]; },
    /* itens: [{ modelo, parte, z, cor, moldura, alfa }]; z afasta a peça do centro do aparelho */
    desenhar(itens = [{}]) {
      const p = eu.pose, w = cv.width, h = cv.height, asp = w / h, D = 62, tv = Math.tan(13 * Math.PI / 180), alt = 2 * D * tv, esc = p.alto * alt / 15;
      const [a, b, c] = [p.g, p.i, p.r].map((v) => v * Math.PI / 180), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
      const k = [[cc * ca - sc * sb * sa, -sc * cb, cc * sa + sc * sb * ca], [sc * ca + cc * sb * sa, cc * cb, sc * sa - cc * sb * ca], [-cb * sa, sb, cb * ca]], cn = Math.cos(p.n * Math.PI / 180), sn = Math.sin(p.n * Math.PI / 180), m = k.map(([u, v, z]) => [u * cn + v * sn, v * cn - u * sn, z]); est = { m, esc, alt, asp, D, tv, x: (p.x - .5) * alt * asp, y: (.5 - p.y) * alt };
      papel(w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, alvo.f); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(P);
      const n = 4, z = 160; gl.uniformMatrix4fv(U('uProj'), false, [1 / (tv * asp), 0, 0, 0, 0, 1 / tv, 0, 0, 0, 0, -(z + n) / (z - n), -1, 0, 0, -2 * z * n / (z - n), 0]);
      gl.uniformMatrix3fv(U('uRot'), false, [m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]]);
      gl.uniform3f(U('uPos'), (p.x - .5) * alt * asp, (.5 - p.y) * alt, -D); gl.uniform1f(U('uEsc'), esc); gl.uniform3f(U('uVarre'), p.vx + (p.x - .5) * alt * asp, p.vy + (.5 - p.y) * alt, -D);
      gl.uniform1f(U('uLuz'), p.luz); gl.uniform1f(U('uTelaLuz'), p.tela); gl.uniform1f(U('uClaro'), p.claro); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U('uTela'), 0); gl.uniform1f(U('uGrao'), p.grao);
      itens.forEach((q) => { const o = modelos[q.modelo || 0], k = RELEVO[q.cam || p.cam]; gl.uniform4fv(U('uPlato'), k.plato); gl.uniform1f(U('uPlatoH'), k.alto); gl.uniform3fv(U('uLente'), k.lentes); gl.uniform1i(U('uQl'), 3); const [ini, n] = o.partes[q.parte || 0], al = q.alfa ?? 1; gl.bindVertexArray(o.vao); al < 1 || q.vidro ? gl.enable(gl.BLEND) : gl.disable(gl.BLEND); gl.uniform1f(U('uAlfa'), al); gl.uniform3f(U('uDesl'), 0, q.y || 0, q.z || 0); gl.uniform3fv(U('uCor'), lin(q.cor || p.cor)); gl.uniform3fv(U('uMoldura'), lin(q.moldura || p.moldura)); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, ini * 2); });
      revelar(p.brilho * (1 - p.claro) * p.luz);
    },
  };
  return eu;
};

/* Tela do celular: papel de parede com a data e a hora de agora */
globalThis.telaDoCelular = function ({ papel, hora, data } = {}) {
  const L = 663, A = 1443, c = document.createElement('canvas'); c.width = L; c.height = A; const x = c.getContext('2d'); x.fillStyle = '#04091F'; x.fillRect(0, 0, L, A); if (papel) x.drawImage(papel, 0, 0, L, A);
  const d = new Date(), h = hora || d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), s = data ?? d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }), letra = '-apple-system, "SF Pro Display", Inter, system-ui, sans-serif', junta = (v) => { if ('letterSpacing' in x) x.letterSpacing = v; };
  x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.95)'; x.font = `500 38px ${letra}`; x.fillText(s.charAt(0).toUpperCase() + s.slice(1), L / 2, 222); x.font = `600 176px ${letra}`; junta('-6px'); x.fillText(h, L / 2, 394); junta('0px');
  /* sinal e bateria no alto; furo da câmera; barra de baixo */
  x.font = `600 30px ${letra}`; x.fillStyle = '#fff'; [0, 1, 2, 3].forEach((i) => { x.beginPath(); x.roundRect(L - 158 + i * 11, 58 - i * 5, 7, 10 + i * 5, 2); x.fill(); }); x.lineWidth = 2.5; x.strokeStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.roundRect(L - 104, 46, 46, 23, 7); x.stroke(); x.beginPath(); x.roundRect(L - 100, 50, 34, 15, 4); x.fill(); x.beginPath(); x.roundRect(L - 55, 53, 4, 9, 2); x.fill();
  x.fillStyle = '#000'; x.beginPath(); x.arc(L / 2, 58, 21, 0, 7); x.fill(); const o = x.createRadialGradient(L / 2 - 4, 54, 1, L / 2, 58, 10); o.addColorStop(0, '#3a4a86'); o.addColorStop(1, '#05060c'); x.fillStyle = o; x.beginPath(); x.arc(L / 2, 58, 9, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.roundRect(L / 2 - 110, A - 30, 220, 9, 5); x.fill();
  return c;
};
