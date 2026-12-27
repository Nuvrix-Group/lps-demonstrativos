/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* O par que anda na abertura (WebGL2 puro). Os modelos são nossos e ficam em modelo/passo.bin.
   Tudo depende de um número só: s, em passos. s = 4,78 é o par parado no começo; 16,78, o par parado no fim.
   Cada divisa de piso é um plano: o pedaço do pé que passou dela já é do calçado seguinte.
   Medidas em centímetros: x para a frente, y para cima, z para o lado do pé direito.
   Passo3D(canvas, arquivo) devolve { s, camera, veu, letras, tamanho, desenhar, remontar }. */
globalThis.Passo3D = async function (cv, arquivo) {
  'use strict';
  const gl = cv.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('sem WebGL2');
  const r = await fetch(arquivo, globalThis.AbortSignal?.timeout ? { signal: AbortSignal.timeout(25000) } : {}); if (!r.ok) throw new Error('modelo ' + r.status);
  let bin = await r.arrayBuffer(); /* arquivo compactado (começa com 1F 8B): abre aqui */ if (new DataView(bin).getUint16(0) === 0x1f8b) bin = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const PI = Math.PI, RAD = PI / 180, lim = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t, faixa = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------- a caminhada ---------- */
  /* onde cai o calcanhar de cada passo: os pares são do pé direito, os ímpares do esquerdo. As divisas ficam entre dois passos, nunca debaixo de um pé */
  const PASSOS = [-130, -88, -46, -1, 0, 41, 83, 125, 167, 209, 251, 293, 335, 378, 420, 462, 463], ULT = PASSOS.length - 1, DIVISA = [118, 244, 371], PLANTA = 19.4, INICIO = 4.78, FIM = ULT + .78;
  /* peça, escala, onde a sola dobra, quanto dobra */
  const PAR = [{ n: 0, e: .985, b: 19.6, d: 1 }, { n: 1, e: 1, b: 18.9, d: .95 }, { n: 2, e: .96, b: 20.6, d: .66 }, { n: 3, e: 1.07, b: 15.7, d: .55 }];
  const curva = (P, v) => { let i = 0; while (i < P.length - 2 && v > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], t = lim((v - a[0]) / (b[0] - a[0])), h = b[0] - a[0], m = (j) => { const x = P[j - 1], y = P[j + 1]; return x && y ? (y[1] - x[1]) / (y[0] - x[0]) : 0; }, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * m(i + 1); };
  const GIRO = [[0, 0], [.17, 27], [.42, 11], [.64, -9], [.86, -20], [1, -17]];
  function pe(lado, s) {
    let k = lado; while (k + 2 <= ULT && s - k >= .76) k += 2; const u = s - k, de = PASSOS[Math.max(lado, k - 2)], para = PASSOS[k], z = lado ? -6.6 : 6.6, vira = lado ? -5 : 5;
    if (k === lado || u >= .76) return { x: para, y: 0, z, vira, giro: 0, dobra: 0, chao: k };
    if (u < -.30) return { x: de, y: 0, z, vira, giro: 0, dobra: 0, chao: k - 2 };
    if (u < 0) return { x: de, y: 0, z, vira, giro: 0, dobra: 33 * faixa(-.30, .02, u), chao: k - 2 };
    if (u < .68) { const v = u / .68, g = curva(GIRO, v), a = g * RAD, e = v * v * (3 - 2 * v), sobe = Math.sin(PI * v) ** 2 * 3.6; return { x: mix(de, para, e) - (1 - Math.cos(a)) * (g < 0 ? PLANTA : 0) * v, y: sobe + (g > 0 ? Math.sin(a) * 8.2 : -Math.sin(a) * PLANTA), z: z * (1 - .16 * Math.sin(PI * v)), vira: vira * (1 + .5 * Math.sin(PI * v)), giro: g, dobra: 33 * faixa(-.30, .02, u) * (1 - faixa(0, .40, v)), chao: -1 }; }
    const g = -17 * (1 - ((u - .68) / .08) ** 2); return { x: para - (1 - Math.cos(g * RAD)) * PLANTA, y: -Math.sin(g * RAD) * PLANTA, z, vira, giro: g, dobra: 0, chao: k };
  }
  /* o corpo invisível: fica no meio dos dois pés e anda sem trancos */
  const MEIO = PASSOS.map((x, i) => (x + PASSOS[Math.max(0, i - 1)]) / 2 + 14), corpo = (s) => { const t = Math.min(ULT, Math.max(0, s - .78)), i = Math.min(ULT - 1, Math.floor(t)), f = t - i, q = (j) => MEIO[Math.min(ULT, Math.max(0, j))], a = q(i), b = q(i + 1), m = (q(i + 1) - q(i - 1)) / 2, n = (q(i + 2) - q(i)) / 2, f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * a + (f3 - 2 * f2 + f) * m + (3 * f2 - 2 * f3) * b + (f3 - f2) * n; };

  /* ---------- sombreadores ---------- */
  const V_PE = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec2 aM;
uniform mat4 uVP, uSol; uniform vec4 uPe, uPose; uniform vec3 uTam; uniform float uLado, uEspelho; /* uPe: x, y, z, vira; uPose: giro, dobra; uTam: escala, onde dobra */
out vec3 vP, vN, vO, vS; out vec2 vU; out float vA; flat out int vM;
void roda(inout vec2 p, float a){ float c = cos(a), s = sin(a); p = vec2(p.x * c + p.y * s, -p.x * s + p.y * c); }
vec3 anda(vec3 p, inout vec3 n){ float a = uPose.y * smoothstep(-2.4, 4.8, uTam.y - p.x); vec2 q = p.xy - vec2(uTam.y, .5); roda(q, a); roda(n.xy, a); q += vec2(0., .5); roda(q, uPose.x); roda(n.xy, uPose.x); vec3 k = vec3(q, p.z * uLado); n.z *= uLado; float c = cos(uPe.w), s = sin(uPe.w); k.xz = vec2(k.x * c - k.z * s, k.x * s + k.z * c); n.xz = vec2(n.x * c - n.z * s, n.x * s + n.z * c); return k + vec3(uPe.x, uPe.y, uPe.z); }`;
  const VS = V_PE + `
void main(){ vec3 n = aN.xyz; vO = aP * uTam.x; vec3 p = anda(vO, n); vP = p; vN = n; vU = aU * 64.; vA = aM.y; vM = int(aM.x * 255. + .5); vS = (uSol * vec4(p + normalize(n) * .22, 1.)).xyz * .5 + .5; p.y *= uEspelho; gl_Position = uVP * vec4(p, 1.); }`;
  const VS_LUZ = V_PE + `
void main(){ vec3 n = aN.xyz; vP = anda(aP * uTam.x, n); gl_Position = uVP * vec4(vP, 1.); }`;
  const CORTE = `uniform vec2 uCorte; `, FS_SOL = `#version 300 es
precision highp float; in vec3 vP; ${CORTE} void main(){ if (vP.x < uCorte.x || vP.x > uCorte.y) discard; }`, FS_OCL = `#version 300 es
precision highp float; in vec3 vP; ${CORTE} out vec4 s; void main(){ if (vP.x < uCorte.x || vP.x > uCorte.y) discard; float h = max(vP.y, 0.); s = vec4(exp(-h / 2.2), exp(-h / 7.), 0., 1.); }`;
  const TELA = `#version 300 es
out vec2 u; void main(){ u = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(u * 2. - 1., 0., 1.); }`, BORRA = `#version 300 es
precision highp float; in vec2 u; out vec4 s; uniform sampler2D t; uniform vec2 p;
void main(){ vec2 c = texture(t, u).rg * .16; float w = .16; for (int i = 1; i < 6; i++) { float f = float(i), k = .16 * exp(-f * f / 9.); w += 2. * k; c += vec2(texture(t, u + p * f).r + texture(t, u - p * f).r, texture(t, u + p * f * 2.4).g + texture(t, u - p * f * 2.4).g) * k; } s = vec4(c / w, 0., 1.); }`;
  const COMUM = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform sampler2DShadow uSombra; uniform sampler2D uRuido; uniform vec3 uOlho, uSolDir, uSolCor, uCeuCor, uChaoCor, uNevoa; uniform vec4 uVeu; uniform vec3 uVeuPe; uniform vec2 uTela; uniform float uSombraF; out vec4 sai;
float grao(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float sol(vec3 q, float raio){
  if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return 1.; float a = grao(gl_FragCoord.xy) * 6.2832, k = uSombraF * raio, z = q.z - .0016; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)) * k;
#define T(x, y) textureLod(uSombra, vec3(q.xy + m * vec2(x, y), z), 0.)
  float s = T(-.72, .28) + T(.62, .52) + T(.30, -.68) + T(.0, .32); if (s > .01 && s < 3.99) s = (s + T(-.42, -.62) + T(.95, -.12) + T(-.25, .86) + T(-.95, -.25)) * .5; return s * .25; }
/* o que o brilho reflete: céu claro em cima, chão embaixo e uma janela grande do lado do sol */
vec3 amb(vec3 R, float asp){ vec3 c = mix(uChaoCor * .55, uCeuCor * 1.15, smoothstep(-.35 - asp * .5, .45 + asp * .4, R.y)); vec3 J = normalize(uSolDir + vec3(0., .35, 0.)), a = normalize(cross(J, vec3(0., 1., 0.))), b = cross(a, J); float e = .035 + asp * .5; vec2 q = vec2(dot(R, a), dot(R, b)); float j = dot(R, J) > 0. ? (1. - smoothstep(.34 - e, .34 + e, abs(q.x))) * (1. - smoothstep(.27 - e, .27 + e, abs(q.y))) : 0.; return c + uSolCor * j * mix(1.05, .22, smoothstep(0., .7, asp)); }
float veu(){ vec2 q = gl_FragCoord.xy / uTela; return max(max(smoothstep(uVeu.x, uVeu.y, q.y), 1. - smoothstep(uVeu.z, uVeu.w, q.x)), (1. - smoothstep(uVeuPe.x, uVeuPe.y, q.y)) * uVeuPe.z); }
vec3 filme(vec3 k){ k *= .60; return clamp((k * (2.51 * k + .03)) / (k * (2.43 * k + .59) + .14), 0., 1.); }
vec4 fecha(vec3 k, float a){ k = pow(filme(k), vec3(1. / 2.2)); return vec4(mix(k, uNevoa, veu()) + (grao(gl_FragCoord.xy + 3.) - .5) / 255., a); }
vec3 ressalto(vec3 N, vec3 P, float h){ vec3 dx = dFdx(P), dy = dFdy(P), a = cross(dy, N), b = cross(N, dx); float d = dot(dx, a); return normalize(abs(d) * N - sign(d) * (dFdx(h) * a + dFdy(h) * b)); }
float ggx(float nh, float a){ float a2 = a * a, d = nh * nh * (a2 * a2 - 1.) + 1.; return a2 * a2 / (3.1416 * d * d); }`;
  const FS = COMUM + `
in vec3 vP, vN, vO, vS; in vec2 vU; in float vA; flat in int vM; ${CORTE} uniform vec3 uCor[20]; uniform vec4 uMat[20]; uniform float uLado, uEspelho;
void main(){
  if (vP.x < uCorte.x || vP.x > uCorte.y) discard;
  vec3 N = normalize(vN), G = normalize(cross(dFdx(vP), dFdy(vP))), V = normalize(uOlho * vec3(1., uEspelho, 1.) - vP); if (dot(G, V) < 0.) G = -G; if (dot(N, G) < 0.) N = -N;
  int m = min(vM, 19); vec3 cor = uCor[m]; vec4 mt = uMat[m]; float asp = mt.x, f0 = mt.y, verniz = mt.z, h = 0., px = length(fwidth(vO)); vec3 ab = abs(N); vec2 g = ab.y > .62 ? vO.xz : ab.x > ab.z ? vO.zy : vO.xy; vec4 r1 = texture(uRuido, g * .021), r2 = texture(uRuido, g * .11);
  if (m == 0 || m == 6) { /* lona: fios para os dois lados */ float k = m == 0 ? 4.6 : 7.; vec2 q = vU * k; float some = 1. - smoothstep(.10, .32, px * k * .5), f = sin(q.x * 6.2832) * sin(q.y * 6.2832); h = f * .012 * some; cor *= 1. + f * .13 * some; cor *= mix(.90, 1.07, r1.r) * mix(.95, 1.05, r2.g); }
  else if (m == 4 || m == 5) cor *= mix(.92, 1.05, r2.r);
  else if (m == 13 || m == 14) { cor *= mix(.78, 1.16, r1.r) * mix(.93, 1.06, r2.g); h = r2.a * .035; asp *= mix(.88, 1.1, r1.g); }
  else if (m == 15) { float k = 1.55, some = 1. - smoothstep(.12, .4, px * k); h = sin(vU.x * k * 6.2832) * .05 * some; cor *= 1. + .3 * sin(vU.x * k * 6.2832) * some; }
  else if (m == 10) { vec2 q = fract(vO.xz * 2.3 + vec2(0., .5 * step(.5, fract(vO.x * 1.15)))) - .5; h = -.05 * smoothstep(.34, .14, length(q)) * (1. - smoothstep(.12, .35, px * 2.3)); cor *= mix(.96, 1.04, r1.r); }
  else if (m == 1 || m == 9 || m == 11 || m == 16) { cor *= mix(.94, 1.04, r1.r); h = r2.r * .012; }
  else if (m == 12) h = r2.r * .006;
  vec3 n = h != 0. ? ressalto(N, vO * vec3(1., 1., uLado), h) : N; if (dot(n, V) < 0.) n = N;
  float ao = vA, perto = smoothstep(-1., 6., vP.y + n.y * 4.); float nl = max(dot(n, uSolDir), 0.), luz = nl > 0. ? sol(vS, 1.) : 0., up = n.y * .5 + .5;
  vec3 dif = uSolCor * (mix(nl, nl * .75 + .25 * smoothstep(-.4, 1., dot(n, uSolDir)), mt.w)) * mix(luz, 1., mt.w * .12) + mix(uChaoCor * mix(.35, 1., perto), uCeuCor, up) * mix(.10, 1., ao) + uSolCor * .08 * max(dot(n, vec3(-uSolDir.x, .1, -uSolDir.z)), 0.) * ao;
  vec3 H = normalize(V + uSolDir), R = reflect(-V, n); float nv = clamp(dot(n, V), 0., 1.), fr = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - asp * .85), oc = mix(.12, 1., ao * ao) * mix(.35, 1., perto);
  bool metal = m == 7; vec3 k = cor * dif * (metal ? .3 : 1.) + (uSolCor * nl * luz * min(ggx(max(dot(n, H), 0.), asp) * .25, 5.) * (metal ? cor : vec3(fr)) + amb(R, asp) * (metal ? cor : vec3(fr)) * oc);
  if (verniz > 0.) { vec3 R2 = reflect(-V, N); float f = .045 + .955 * pow(1. - clamp(dot(N, V), 0., 1.), 5.); k = k * (1. - f) + (amb(R2, .04) * 1.25 + uSolCor * luz * nl * min(ggx(max(dot(N, H), 0.), .13) * .25, 9.) * .12) * f * oc * verniz * 1.5; }
  if (uEspelho < 0.) { float f = pow(1. - clamp(dot(V, vec3(0., -1., 0.)) * -1., 0., 1.), 3.); sai = fecha(k, (.10 + .30 * f) * exp(-max(vP.y, 0.) / 9.) * (1. - veu())); sai.rgb *= sai.a; return; }
  sai = fecha(k, 1.); }`;
  const VS_CHAO = `#version 300 es
precision highp float; uniform mat4 uVP, uSol; uniform float uMeio; out vec3 vP, vS; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vP = vec3(uMeio - 90. + q.x * 330., 0., q.y * 330.); vS = (uSol * vec4(vP, 1.)).xyz * .5 + .5; gl_Position = uVP * vec4(vP, 1.); }`;
  const FS_CHAO = COMUM + `
in vec3 vP, vS; uniform sampler2D uOcl, uLetra, uRastro, uDecl; uniform vec4 uOclDe, uPisada[7]; uniform vec3 uDivisa; uniform vec4 uNome; uniform vec2 uPassa; /* uPisada: x, z, vira, qual (sinal = pé); uNome: largura do escrito */
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float letra(float linha, float x0, float alto, float larg, vec2 p){ vec2 q = vec2(-p.y / larg + .5, (p.x - x0) / alto); if (any(lessThan(q, vec2(.004))) || any(greaterThan(q, vec2(.996)))) return 0.; return textureLod(uLetra, vec2(q.x, (linha + q.y) * .25), 1.).r; }
/* valor e inclinação (para os lados x e z) */
vec3 letra3(float linha, float x0, float alto, float larg, vec2 p){ if (p.x < x0 - 1. || p.x > x0 + alto + 1. || abs(p.y) > larg * .5 + 1.) return vec3(0.); float a = letra(linha, x0, alto, larg, p); return vec3(a, letra(linha, x0, alto, larg, p + vec2(.5, 0.)) - a, letra(linha, x0, alto, larg, p + vec2(0., .5)) - a) * vec3(1., 2., 2.); }
/* uma pegada de cada vez: a que está mais perto deste ponto */
vec3 marca(vec2 p){
  vec4 k = uPisada[0]; float perto = 1e9; for (int i = 0; i < 7; i++) { vec2 e = p - uPisada[i].xy + vec2(5.4, 0.); float d = uPisada[i].w == 0. ? 1e9 : dot(e, e); if (d < perto) { perto = d; k = uPisada[i]; } }
  float quem = abs(k.w), c = cos(k.z), s = sin(k.z), l = -sign(k.w); vec2 d = p - k.xy; d = vec2(d.x * c + d.y * s, -d.x * s + d.y * c); d.x += ${PLANTA.toFixed(1)}; d.y *= l; d = mix(d, vec2((d.x - 14.) / .90 + 14.6, d.y / .90), step(1.5, quem));
  vec2 q = (d + vec2(1., 5.5)) / vec2(30., 11.), u = vec2(q.x, (q.y + quem - 1.) * .5); float a = textureLod(uRastro, u, 0.).r, x = (textureLod(uRastro, u + vec2(.0067, 0.), 0.).r - a) * 5., y = (textureLod(uRastro, u + vec2(0., .0091), 0.).r - a) * 5. * l;
  return vec3(a, x * c - y * s, x * s + y * c) * step(perto, 900.) * step(.01, q.x) * step(q.x, .99) * step(.02, q.y) * step(q.y, .98); }
float junta(float d, float l){ float f = fwidth(d) + 1e-4; return 1. - smoothstep(l - f, l + f, abs(d)); }
float dentro(float d){ float f = fwidth(d) + 1e-4; return smoothstep(-f, f, d); }
/* ladrilho de 20 cm: flor no centro, arcos nos cantos e miolo */
vec3 ladrilho(vec2 q){ const vec3 CR = vec3(.70, .61, .455), AZ = vec3(.006, .075, .080), MO = vec3(.60, .27, .020), TI = vec3(.40, .058, .022); float r = length(q), a = atan(q.y, q.x), rc = length(abs(q) - 1.); vec3 c = CR; c = mix(c, AZ, dentro(.50 - abs(rc - .02) + .0) * 1.); c = mix(c, CR, dentro(.40 - rc)); c = mix(c, MO, dentro(.30 - rc)); c = mix(c, AZ, dentro(.13 - rc)); float f = .46 + .20 * cos(4. * a); c = mix(c, TI, dentro(f - r)); c = mix(c, CR, dentro(f - .085 - r)); float g = .30 + .10 * cos(4. * a + 3.1416); c = mix(c, AZ, dentro(g - r)); c = mix(c, MO, dentro(.13 - r)); return c; }
void main(){
  vec2 p = vP.xz; vec4 n1 = texture(uRuido, p * .0043), n2 = texture(uRuido, p * .019 + .3), n3 = texture(uRuido, p * .071), n4 = texture(uRuido, p * .23); vec2 g2 = (texture(uDecl, p * .019 + .3).ba - .5) * 4.05, g3 = (texture(uDecl, p * .071).ba - .5) * 15.1, g4 = (texture(uDecl, p * .23).rg - .5) * 49.; /* inclinação por cm */
  float x = p.x, asp = .9, f0 = .03, brilha = 0.; vec2 g = vec2(0.); vec3 c = vec3(0.);
  float a1 = x - uDivisa.x + (n2.r - .5) * 15. + (n1.g - .5) * 10., areia = smoothstep(-7., 5., a1 + (n4.a - .5) * 9.), a2 = x - uDivisa.y + (n2.g - .5) * 13. + (n1.r - .5) * 12., terra = smoothstep(-5., 5., a2 + (n4.a - .5) * 8.), piso = dentro(x - uDivisa.z);
  if (areia < 1.) { /* asfalto e faixa de pedestre */
    float pedra = smoothstep(.44, .72, n4.a), t = mod(x + 8., 84.) - 42., fx = dentro(21. - abs(t - 21.)) * step(x, 80.), gasto = smoothstep(.17, .33, n3.r * .42 + n2.b * .34 + n4.a * .24 - .5 + .42), nm = letra(0., 82., 32., uNome.x, p); fx = max(fx, smoothstep(.35, .65, nm)) * mix(.16, 1., gasto) * mix(.86, 1., smoothstep(.12, .42, n4.a));
    vec3 asf = mix(vec3(.030, .031, .034), vec3(.150, .148, .145), pedra * .8) * mix(.72, 1.25, n2.r) * mix(.85, 1.12, n1.r); c = mix(asf, vec3(.80, .79, .75) * mix(.84, 1.03, n3.g) * mix(.95, 1.03, n4.r), fx); g = g4 * mix(.050, .022, fx) + g3 * mix(.10, .05, fx); asp = mix(.80, .62, fx); f0 = .035; }
  bool naTerra = x > uDivisa.y; vec3 l = letra3(naTerra ? 2. : 1., naTerra ? 283. : 157., 36., naTerra ? uNome.z : uNome.y, p), m = marca(p);
  if (areia > 0. && terra < 1.) { /* areia de praia, com o nome escrito a dedo */
    float fi = dot(p, vec2(.36, .13)) + n1.r * 9. + n2.r * 2.2, o = sin(fi); vec2 a = vec2(.36, .13) * cos(fi) * .62 * mix(.4, 1., n1.b) + g2 * 1.3 + g3 * .22 + g4 * .020 - l.yz * 1.25 - m.yz * .85; float dl = smoothstep(.25, .8, l.x), beira = l.x * (1. - l.x) * 4.;
    vec3 s = mix(lin(vec3(.815, .665, .505)), lin(vec3(.885, .765, .62)), n1.g * .45 + n3.g * .35 + o * .10 + .10); s *= mix(.74, 1.14, n4.a) * mix(.94, 1.06, n4.b); s *= (1. - .26 * dl) * (1. + .10 * beira * (1. - dl)) * (1. - .16 * smoothstep(.05, .5, m.x)); c = mix(c, s, areia); g = mix(g, a, areia); asp = mix(asp, .95, areia); }
  if (terra > 0. && piso < 1.) { /* terra batida */
    float q = abs(n2.r - .5) * 2., racha = (1. - smoothstep(.0, .05, q)) * smoothstep(.50, .66, n1.b), ped = smoothstep(.78, .90, n3.a); vec2 a = g2 * 1.7 + g3 * .38 + g4 * .034 - l.yz * 1.1 - m.yz * .80; float dl = smoothstep(.25, .8, l.x);
    vec3 s = mix(lin(vec3(.50, .268, .178)), lin(vec3(.64, .375, .262)), n1.r * .45 + n3.g * .55) * mix(.74, 1.14, n4.a); s = mix(s, lin(vec3(.62, .46, .36)), ped * .5); s *= (1. - .5 * racha) * (1. - .30 * dl) * (1. - .18 * smoothstep(.05, .5, m.x)); c = mix(c, s, terra); g = mix(g, a, terra); asp = mix(asp, .93, terra); }
  if (piso > 0.) { /* ladrilho hidráulico encerado e o nome em pastilhas */
    float y = x - uDivisa.z, rej; vec3 s; vec3 id;
    if (y > 128. && y < 152.) { vec2 q = vec2(y - 128., p.y), i = floor(q), f = fract(q); float l = letra(3., 1., 22., uNome.w, vec2(i.x + .5, i.y - 27.5)); id = fract(sin(vec3(dot(i, vec2(12.98, 78.23)), dot(i, vec2(39.3, 11.1)), dot(i, vec2(73.1, 52.2)))) * 43758.5); bool beira = i.x < 1. || i.x > 22.; s = beira ? vec3(.40, .070, .030) : mix(vec3(.68, .60, .45), vec3(.006, .080, .085), step(.42, l)); s *= mix(.74, 1.16, id.x); vec2 b = min(f, 1. - f); rej = 1. - smoothstep(.045, .045 + fwidth(q.x) + .03, min(b.x, b.y)); }
    else { float z = y > 152. ? y - 152. : y; vec2 q = vec2(z, p.y + 10.) / 20., i = floor(q), f = fract(q); id = fract(sin(vec3(dot(i, vec2(12.98, 78.23)), dot(i, vec2(39.3, 11.1)), dot(i, vec2(73.1, 52.2)))) * 43758.5); s = ladrilho(f * 2. - 1.) * mix(.90, 1.07, id.x); vec2 b = min(f, 1. - f) * 20., w = fwidth(q) * 20.; rej = max(1. - smoothstep(.07, .07 + w.x, b.x), 1. - smoothstep(.07, .07 + w.y, b.y)); }
    s *= mix(.86, 1.08, n3.r) * mix(.93, 1.05, n2.g); s = mix(s, vec3(.30, .26, .21), rej * .75); float lim_ = junta(y - .7, .7); s = mix(s, vec3(.30, .27, .23), lim_); c = mix(c, s, piso); g = mix(g, (id.yz - .5) * .012 + g3 * .010, piso); asp = mix(asp, .24 + .16 * n2.b + rej * .5, piso); f0 = mix(f0, .045, piso); brilha = piso; }
  vec3 V = normalize(uOlho - vP), N = normalize(vec3(-g.x, 1., -g.y)); float nl = max(dot(N, uSolDir), 0.), s = sol(vS, 1.7); vec2 o = texture(uOcl, (p - uOclDe.xy) / uOclDe.z + .5).rg; float oc = (1. - .80 * o.x) * (1. - .55 * o.y);
  vec3 dif = uSolCor * nl * s + uCeuCor * mix(.55, 1., N.y) * oc; vec3 H = normalize(V + uSolDir), R = reflect(-V, N); float fr = f0 + (1. - f0) * pow(1. - clamp(dot(N, V), 0., 1.), 5.) * (1. - asp * .9);
  vec3 k = c * dif + uSolCor * nl * s * min(ggx(max(dot(N, H), 0.), asp) * .25, 4.) * fr + amb(R, asp) * fr * oc * mix(.35, 1., brilha) * mix(1., .55 + .45 * s, brilha); sai = fecha(k, 1.); }`;

  /* ---------- montagem ---------- */
  const lin = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  /* lona, borracha, friso, linha, forro, palmilha, cadarço, ilhós, solado, eva, eva_pisada, eva_baixo, tira, couro, forro_couro, elástico, borracha_preta, verniz, forro_claro, sola_fina */
  const CORES = ['#D3221F', '#F3EFE4', '#C9201E', '#F4EFE2', '#E4DAC6', '#D9CDB6', '#F5F2EA', '#C9CDD2', '#C9A77C', '#0F948B', '#119C92', '#0C6A6C', '#0B5F63', '#A0602F', '#C9A277', '#221B17', '#1D1C1B', '#E0195F', '#E9D3BC', '#201B1C'].map(lin);
  const MAT = [[.88, .03, 0, .35], [.50, .045, 0, .30], [.45, .045, 0, .2], [.75, .035, 0, .2], [.95, .03, 0, .3], [.95, .03, 0, .3], [.85, .03, 0, .35], [.28, .6, 0, 0], [.8, .035, 0, 0], [.58, .042, 0, .10], [.66, .04, 0, .08], [.6, .042, 0, .1], [.32, .05, 0, .15], [.52, .045, 0, .1], [.7, .035, 0, .2], [.9, .03, 0, .1], [.60, .04, 0, 0], [.30, .05, 1, .12], [.6, .04, 0, .3], [.4, .05, 0, 0]];
  let progs, malhas, vazio, sombra, oclA, oclB, tx, txDecl, txLetra, txRastro, desenho = null;
  const compila = (v, f) => { const q = gl.createProgram(), o = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([k, s]) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(q, x); return x; }); gl.linkProgram(q); const g = {}; return { q, o, u: (n) => (n in g ? g[n] : (g[n] = gl.getUniformLocation(q, n))) }; };
  const preparar = () => { progs = { pe: compila(VS, FS), chao: compila(VS_CHAO, FS_CHAO), sol: compila(VS_LUZ, FS_SOL), ocl: compila(VS_LUZ, FS_OCL), borra: compila(TELA, BORRA) }; gl.flush(); };
  const cab = new Uint32Array(bin, 0, 1 + 4 * 3), LS = 1024, LO = 256; let sem = 7; const sorte = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const textura = (fmt, l, a, filtro, borda) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (fmt) gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, l, a); [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, borda], [gl.TEXTURE_WRAP_T, borda]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; };
  function montar() {
    Object.entries(progs).forEach(([n, p]) => { if (!gl.getProgramParameter(p.q, gl.LINK_STATUS)) throw new Error(n + ': ' + (gl.getProgramInfoLog(p.q) || '') + p.o.map((x) => gl.getShaderInfoLog(x) || '').join(' ')); });
    let d = cab.length * 4; malhas = [0, 1, 2, 3].map((i) => { const [nv, ni, e] = cab.subarray(1 + i * 3, 4 + i * 3), o = gl.createVertexArray(); gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, d, nv * 16), gl.STATIC_DRAW); d += nv * 16; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bin, d, ni * 2), gl.STATIC_DRAW); d += ni * 2 + (ni * 2 % 4 ? 2 : 0); [[0, 3, gl.SHORT, 0], [3, 2, gl.UNSIGNED_BYTE, 6], [1, 4, gl.BYTE, 8], [2, 2, gl.SHORT, 12]].forEach(([k, q, t, x]) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, q, t, true, 16, x); }); return { o, ni, e: e / 1e6 }; }); vazio = gl.createVertexArray(); gl.bindVertexArray(null);
    const alvo = (t, p) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, p, gl.TEXTURE_2D, t, 0); return f; };
    const ts = textura(gl.DEPTH_COMPONENT24, LS, LS, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); sombra = { t: ts, f: alvo(ts, gl.DEPTH_ATTACHMENT) }; gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    [oclA, oclB] = [0, 1].map(() => { const t = textura(gl.RGBA8, LO, LO, gl.LINEAR, gl.CLAMP_TO_EDGE), f = alvo(t, gl.COLOR_ATTACHMENT0); return { t, f }; }); gl.bindFramebuffer(gl.FRAMEBUFFER, oclA.f); const z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, LO, LO); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    /* ruído que se repete sem emenda; o quarto canal é o grão fino (pedrinha, areia) */
    const N = 256, px = new Uint8Array(N * N * 4), de = new Uint8Array(N * N * 4); sem = 7; for (let c = 0; c < 4; c++) { const s = new Float32Array(N * N); (c < 3 ? [[4, .34], [8, .26], [16, .18], [32, .12], [64, .10]] : [[32, .16], [64, .36], [128, .48]]).forEach(([k, f]) => { const g = Array.from({ length: k * k }, sorte); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * k, v = y / N * k, i = u | 0, j = v | 0, a = u - i, b = v - j, A = a * a * (3 - 2 * a), B = b * b * (3 - 2 * b), q = (I, J) => g[(J % k) * k + I % k]; s[y * N + x] += f * mix(mix(q(i, j), q(i + 1, j), A), mix(q(i, j + 1), q(i + 1, j + 1), A), B); } }); for (let i = 0; i < N * N; i++) px[i * 4 + c] = 255 * lim((s[i] - .5) * 1.9 + .5); if (c === 0 || c === 3) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4 + (c ? 0 : 2), q = (X, Y) => s[(Y & 255) * N + (X & 255)]; de[o] = 255 * lim((q(x + 1, y) - q(x - 1, y)) * 1.14 + .5); de[o + 1] = 255 * lim((q(x, y + 1) - q(x, y - 1)) * 1.14 + .5); } }
    const noFundo = (v) => { const t = textura(0, 0, 0, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, v); gl.generateMipmap(gl.TEXTURE_2D); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; }, an = gl.getExtension('EXT_texture_filter_anisotropic'); tx = noFundo(px); txDecl = noFundo(de);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); txRastro = textura(0, 0, 0, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 300, 220, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(bin, d, 300 * 220)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    txLetra = textura(0, 0, 0, gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); if (desenho) porLetras();
    gl.useProgram(progs.pe.q); gl.uniform3fv(progs.pe.u('uCor'), CORES.flat()); gl.uniform4fv(progs.pe.u('uMat'), MAT.flat()); ['pe', 'chao'].forEach((n) => { const p = progs[n]; gl.useProgram(p.q); gl.uniform1i(p.u('uSombra'), 0); gl.uniform1i(p.u('uRuido'), 1); }); gl.uniform1i(progs.chao.u('uOcl'), 2); gl.uniform1i(progs.chao.u('uLetra'), 3); gl.uniform1i(progs.chao.u('uRastro'), 4); gl.uniform1i(progs.chao.u('uDecl'), 5); gl.clearColor(0, 0, 0, 0);
  }
  const porLetras = () => { gl.bindTexture(gl.TEXTURE_2D, txLetra); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, desenho); gl.generateMipmap(gl.TEXTURE_2D); };
  /* matrizes */
  const vezes = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[i + 4] * b[j * 4 + 1] + a[i + 8] * b[j * 4 + 2] + a[i + 12] * b[j * 4 + 3]; return o; };
  const un = (v) => { const h = Math.hypot(...v) || 1; return v.map((x) => x / h); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const olhar = (de, para, cima) => { const z = un(de.map((v, i) => v - para[i])), x = un(cr(cima, z)), y = cr(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -esc(x, de), -esc(y, de), -esc(z, de), 1]; };
  const reta = (l, a, n, f) => [1 / l, 0, 0, 0, 0, 1 / a, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
  /* luz de cada piso: altura e lado do sol, cor do sol, céu, rebatida do chão, cor lisa atrás do texto */
  const LUZ = [[50, 62, [3.5, 3.25, 2.85], [.66, .76, .92], [.20, .20, .21], '#24262B'], [47, 58, [3.75, 3.35, 2.7], [.74, .83, .98], [.62, .51, .36], '#E9CDA0'], [40, 66, [3.75, 2.95, 1.95], [.70, .70, .76], [.46, .24, .13], '#A4502E'], [52, 48, [3.0, 2.85, 2.6], [.80, .82, .84], [.52, .46, .36], '#F3E7CD']].map(([a, b, c, d, e, f]) => ({ v: [a, b, ...c, ...d, ...e], n: [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16) / 255) }));
  /* em que piso se está, de 0 a 3, com a passagem suave em volta de cada divisa */
  const pisoEm = (x) => DIVISA.reduce((t, d) => t + faixa(d - 16, d + 20, x), 0);

  /* a cor lisa atrás do texto troca um pouco antes: quem para na divisa já lê o nome do par novo */
  const TROCA = [7.28, 10.28, 13.28].map((k) => [corpo(k), corpo(k + .4)]);

  const eu = {
    gl, s: INICIO, INICIO, FIM, corpo, pisoEm, passos: PASSOS, divisas: DIVISA,
    /* az: por onde se olha (0 = de frente para quem anda); alto: centímetros que cabem na altura da tela; x, y: onde o par cai na tela (0 a 1) */
    camera: { az: 30, el: 31, alvo: 0, alto: 96, x: .5, y: .5 }, veu: [.62, .84, -1, -.5], pe: [0, .1, 0], nomes: [56, 62, 50, 58],
    get piso() { return pisoEm(eu.camera.alvo); }, get cor() { const x = eu.camera.alvo, t = TROCA.reduce((v, [a, b]) => v + faixa(a, b, x), 0), i = Math.min(2, Math.floor(t)), f = t - i; return LUZ[i].n.map((v, k) => mix(v, LUZ[i + 1].n[k], f)); },
    letras(c) { desenho = c; porLetras(); }, tamanho(l, a) { if (cv.width !== l || cv.height !== a) { cv.width = l; cv.height = a; } }, remontar() { preparar(); montar(); },
    desenhar() {
      const s = eu.s, K = eu.camera, W = cv.width, H = cv.height, t = eu.piso, i0 = Math.min(2, Math.floor(t)), f0 = t - i0, L = LUZ[i0].v.map((v, k) => mix(v, LUZ[i0 + 1].v[k], f0)), a = L[0] * RAD, b = L[1] * RAD, S = [Math.cos(b) * Math.cos(a), Math.sin(a), Math.sin(b) * Math.cos(a)], sc = L.slice(2, 5), cc = L.slice(5, 8), gc = L.slice(8, 11);
      const pes = [pe(0, s), pe(1, s)], cx = (pes[0].x + pes[1].x) / 2 + 14, veem = pes.map((p) => { const de = p.x - 4, ate = p.x + 34, l = [-1e4, ...DIVISA, 1e4]; return [0, 1, 2, 3].filter((k) => ate > l[k] && de < l[k + 1]).map((k) => ({ k, corte: [l[k], l[k + 1]] })); });
      const calca = (p, espelho) => { gl.uniform1f(p.u('uEspelho'), espelho); pes.forEach((q, lado) => { gl.uniform1f(p.u('uLado'), lado ? -1 : 1); gl.uniform4f(p.u('uPe'), q.x + PLANTA, q.y, q.z, q.vira * RAD); veem[lado].forEach(({ k, corte }) => { if (espelho < 0 && k !== 3) return; const c = PAR[k], m = malhas[c.n]; gl.uniform4f(p.u('uPose'), q.giro * RAD, q.dobra * RAD * c.d, 0, 0); gl.uniform3f(p.u('uTam'), m.e * c.e, c.b * c.e, 0); gl.uniform2f(p.u('uCorte'), corte[0], corte[1]); gl.bindVertexArray(m.o); gl.drawElements(gl.TRIANGLES, m.ni, gl.UNSIGNED_SHORT, 0); }); }); };
      const R = Math.max(34, Math.abs(pes[0].x - pes[1].x) / 2 + 26), centro = [cx, 4, 0], SOL = vezes(reta(R, R, 1, 320), olhar(centro.map((v, i) => v + S[i] * 160), centro, [0, 1, 0]));
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sombra.f); gl.viewport(0, 0, LS, LS); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.4, 2); let p = progs.sol; gl.useProgram(p.q); gl.uniformMatrix4fv(p.u('uVP'), false, SOL); calca(p, 1); gl.disable(gl.POLYGON_OFFSET_FILL);
      /* a sola vista de baixo: quanto mais perto do chão, mais escura a sombra de contato */
      const T = 124; gl.bindFramebuffer(gl.FRAMEBUFFER, oclA.f); gl.viewport(0, 0, LO, LO); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); p = progs.ocl; gl.useProgram(p.q); gl.uniformMatrix4fv(p.u('uVP'), false, [2 / T, 0, 0, 0, 0, 0, 1 / 30, 0, 0, 2 / T, 0, 0, -cx * 2 / T, 0, -.8, 1]); calca(p, 1);
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(vazio); p = progs.borra; gl.useProgram(p.q); gl.uniform1i(p.u('t'), 0); gl.activeTexture(gl.TEXTURE0); [[oclB, oclA, 1, 0], [oclA, oclB, 0, 1]].forEach(([para, de, u, v]) => { gl.bindFramebuffer(gl.FRAMEBUFFER, para.f); gl.bindTexture(gl.TEXTURE_2D, de.t); gl.uniform2f(p.u('p'), u / LO, v / LO); gl.drawArrays(gl.TRIANGLES, 0, 3); });
      /* câmera */
      const fov = 19 * RAD, tv = Math.tan(fov / 2), D = K.alto / 2 / tv, az = K.az * RAD, el = K.el * RAD, alvo = [K.alvo, 4, 0], olho = [alvo[0] + Math.cos(az) * Math.cos(el) * D, alvo[1] + Math.sin(el) * D, Math.sin(az) * Math.cos(el) * D], asp = W / H, n = D * .3, f = D * 5;
      const VP = vezes([1 / (tv * asp), 0, 0, 0, 0, 1 / tv, 0, 0, 1 - 2 * K.x, 2 * K.y - 1, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0], olhar(olho, alvo, [0, 1, 0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); [[sombra.t, 0], [tx, 1], [oclA.t, 2], [txLetra, 3], [txRastro, 4], [txDecl, 5]].forEach(([t, i]) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      const luz = (p) => { const u = p.u; gl.useProgram(p.q); gl.uniformMatrix4fv(u('uVP'), false, VP); gl.uniformMatrix4fv(u('uSol'), false, SOL); gl.uniform3fv(u('uOlho'), olho); gl.uniform3fv(u('uSolDir'), S); gl.uniform3fv(u('uSolCor'), sc); gl.uniform3fv(u('uCeuCor'), cc); gl.uniform3fv(u('uChaoCor'), gc); gl.uniform3fv(u('uNevoa'), eu.cor); gl.uniform4fv(u('uVeu'), eu.veu); gl.uniform3fv(u('uVeuPe'), eu.pe); gl.uniform2f(u('uTela'), W, H); gl.uniform1f(u('uSombraF'), 1.15 / (2 * R)); };
      p = progs.chao; luz(p); gl.uniform1f(p.u('uMeio'), K.alvo); gl.uniform4f(p.u('uOclDe'), cx, 0, T, 0); gl.uniform3fv(p.u('uDivisa'), DIVISA); gl.uniform4fv(p.u('uNome'), eu.nomes);
      /* pegadas que já ficaram para trás ou debaixo do pé: areia (1) e terra (2) */
      const M = new Float32Array(28); let q = 0; PASSOS.forEach((x, k) => { const onde = x > DIVISA[0] && x < DIVISA[1] ? 1 : x > DIVISA[1] && x < DIVISA[2] ? 2 : 0; if (!onde || s < k + .74 || q > 6) return; const e = k % 2; M.set([x + PLANTA, e ? -6.6 : 6.6, (e ? -5 : 5) * RAD, onde * (e ? -1 : 1)], q++ * 4); }); gl.uniform4fv(p.u('uPisada'), M); gl.bindVertexArray(vazio); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST); p = progs.pe; luz(p);
      if (veem.some((v) => v.some((x) => x.k === 3))) { /* o ladrilho encerado reflete o par */ gl.colorMask(false, false, false, false); calca(p, -1); gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); calca(p, -1); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); }
      calca(p, 1); gl.bindVertexArray(null);
    },
  };
  preparar(); const junto = gl.getExtension('KHR_parallel_shader_compile');
  for (let i = 0; junto && i < 400 && !Object.values(progs).every((p) => gl.getProgramParameter(p.q, junto.COMPLETION_STATUS_KHR)); i++) await new Promise((s) => setTimeout(s, 12));
  montar(); return eu;
};
/* os quatro nomes que vão escritos no chão: tinta no asfalto, dedo na areia e na terra, pastilha no ladrilho */
Passo3D.escrever = (nomes, fonte) => {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 1024; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  nomes.forEach((n, i) => { g.save(); g.beginPath(); g.rect(0, i * 256, 1024, 256); g.clip(); g.font = `900 200px ${fonte}`; const m = g.measureText(n), alto = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, larg = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; g.translate(512, i * 256 + 128); g.scale(980 / larg, 222 / alto); g.fillText(n, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, alto / 2 - m.actualBoundingBoxDescent); g.restore(); });
  /* areia e terra: borda macia, para o sulco ter rampa */
  const p = document.createElement('canvas'); p.width = 176; p.height = 88; const h = p.getContext('2d'); h.imageSmoothingQuality = 'high'; h.fillStyle = '#000'; h.fillRect(0, 0, 176, 88); h.drawImage(c, 0, 256, 1024, 512, 0, 0, 176, 88); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 256, 1024, 512); return c;
};
