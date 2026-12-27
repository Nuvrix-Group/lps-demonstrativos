/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* O cabelo da abertura (WebGL2 puro, sem modelo pronto de ninguém).
   Tudo depende de um número só: s. De 0 a 1 a escova desce; de 1 a 2 a tesoura corta as pontas;
   de 2 a 3 o pincel passa a tinta; de 3 a 4 o cabelo vira trança. O balanço vem de uma física simples (c.fisica).
   Medidas em centímetros: x para a direita, y para cima (0 é a raiz), z para perto de quem olha.
   Cabelo3D(canvas) devolve { s, camera, desenhar, fisica, empurrar, tamanho, remontar }. */
globalThis.Cabelo3D = async function (cv, opc) {
  'use strict'; opc = opc || {};
  const gl = cv.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('sem WebGL2');
  const PI = Math.PI, lim = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t, faixa = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const FIOS = opc.fios || 2300, SEG = opc.seg || 46, COMP = 66, LARG = 34, FUNDO = 5.2, MAPA = 1024;

  /* ---------- sombreadores ---------- */
  const VS = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec4 aI; /* onde nasce (largura, fundo), dois números ao acaso */
layout(location=1) in vec4 aJ; /* centro da mecha (largura, fundo), fase, acaso */
uniform mat4 uVP, uSol; uniform vec3 uOlho; uniform sampler2D uGuia, uMapa; uniform float uModo, uSeg, uGira, uFios;
uniform vec4 uCorpo; /* largura, fundo, comprimento, 0 */
uniform vec4 uEsc;   /* altura da escova, força do volume, centro, meia largura */
uniform vec4 uCorte; /* x da tesoura, altura do corte, queda, 0 */
uniform vec4 uTinta; /* até onde a tinta desceu em cada terço, 0 */
uniform vec4 uTra;   /* até onde a trança desceu, onde ela começa, passo, onde fica o elástico */
out vec4 vA, vC; out vec3 vT, vN, vP;
const float PI = 3.14159265;
vec3 guia(float u, float s){ return textureLod(uGuia, vec2((u * 23. + .5) / 24., (s / 66. * 47. + .5) / 48.), 0.).xyz; }
float acaso(float n){ return fract(sin(n) * 43758.5453); }
/* o cabelo solto: um corpo oval feito de mechas, com onda e arrepio que a escova alisa */
vec3 solto(float s, out vec3 n){
  float v = s / uCorpo.z, b = smoothstep(uEsc.x - 3.5, uEsc.x + 3., s), q = 2. * aI.x - 1., ql = 2. * aJ.x - 1.;
  float oval = sqrt(max(.03, 1. - q * q * .97)), ovall = sqrt(max(.03, 1. - ql * ql * .97));
  float estreita = mix(1.16, mix(.80, .90, b), smoothstep(0., .85, v)), junta = mix(.42, .70, b) * smoothstep(.04, .9, v);
  vec2 p = vec2(q * uCorpo.x * .5, (2. * aI.y - 1.) * oval * uCorpo.y), m = vec2(ql * uCorpo.x * .5, (2. * aJ.y - 1.) * ovall * uCorpo.y);
  n = normalize(vec3(q * 1.15, 0., (2. * aI.y - 1.) * 1.2 + .25));
  vec2 dm = p - m; n = normalize(n + vec3(dm.x, 0., dm.y + .4) * .34);
  p = mix(p, m + dm * .22, junta); p.x *= estreita;
  float onda = mix(.22, 1.55, b) * smoothstep(.03, .6, v), f = aJ.z * 6.283;
  p.x += onda * (sin(s * .24 + f) + .30 * sin(s * .47 + f * 2.3 + aI.z)); p.y += onda * .75 * cos(s * .24 + f);
  float solta = step(.955, aJ.w), arr = (mix(.03, .13, b) + solta * mix(.10, .75, b)) * smoothstep(.02, .5, v);
  p.x += arr * (sin(s * .36 + aI.z * 40.) + .5 * sin(s * .83 + aI.w * 60.)); p.y += arr * (cos(s * .33 + aI.w * 50.) + solta * 1.6);
  /* a escova vem por fora e a frente do cabelo cede um pouco */
  float dentro = smoothstep(uEsc.w + 3., uEsc.w - 2., abs(p.x - uEsc.z)), g = uEsc.y * dentro * exp(-pow((s - uEsc.x) / 3.4, 2.));
  p.y -= g * 1.7 * smoothstep(.35, .9, aI.y);
  /* pontas viradas para dentro depois da escova */
  float vira = (1. - b) * smoothstep(.80, 1., v) * 1.; p.y -= vira * vira * 2.6;
  p.y += 3.4 * sin(v * 3.4 - .5) - .6;
  return vec3(p.x, 0., p.y);
}
/* a trança: três mechas que se cruzam, cada uma um cordão oval */
vec3 trancado(float s, out vec3 n, out float fresta){
  float k = min(2., floor(aI.x * 3.)), a = (fract(aI.x * 3. * .99999) - .5) * 2., d = 2. * aI.y - 1.;
  float t = 6.28318 * (s - uTra.y) / uTra.z + k * 2.0943951, fim = 1. - .34 * smoothstep(uTra.y, uCorpo.z, s);
  float raio = mix(.55, 1., sqrt(aI.z)), ang = mix(3.5, -.36, clamp((atan(a, d) + 1.57) / 3.14, 0., 1.)); vec2 c = vec2(cos(ang), sin(ang)) * raio;
  vec3 e = vec3(2.7 * sin(t), 0., -1.45 * sin(2. * t)), T = normalize(vec3(2.7 * cos(t), -uTra.z / 8.04, -2.9 * cos(2. * t)));
  vec3 X = normalize(cross(vec3(0., 0., 1.), T)), Z = cross(T, X);
  float solta = step(.965, aJ.w); float q = sin(t); vec2 r = vec2(2.35 - .95 * q * q, 1.5 + .3 * q * q) /* na volta a mecha se estreita, senão ela dobra em cima dela mesma */ * (1. + solta * .32);
  n = normalize(X * c.x / 1.3 + Z * c.y); fresta = raio;
  vec3 p = (e + X * c.x * r.x + Z * c.y * r.y) * fim * 1.28;
  p += solta * .18 * vec3(sin(s * .8 + aI.w * 40.), 0., cos(s * .9 + aI.z * 40.));
  return p;
}
vec3 fio(float s, out vec3 n, out float ao, out float w){
  vec3 n1, n2; vec3 a = solto(s, n1); ao = 1.; w = 0.; float u = aI.x, x0 = a.x; vec3 p = a;
  if (uTra.x > uTra.y - 8.) {
    float fr; vec3 b = trancado(s, n2, fr); w = smoothstep(uTra.x + 5., uTra.x - 3., s) * smoothstep(uTra.y - 9., uTra.y + 2.5, s);
    float abre = smoothstep(uTra.w, uTra.w + 1.5, s), aperta = exp(-pow((s - uTra.w) / 1.5, 2.)); /* o elástico aperta, a ponta abre */
    vec3 rabo = vec3((aI.x - .5) * 2. * mix(1.2, 3.1, smoothstep(uTra.w, uCorpo.z, s)) , 0., (2. * aI.y - 1.) * mix(1.1, 1.9, smoothstep(uTra.w, uCorpo.z, s))); rabo.xz += .35 * vec2(sin(s * .5 + aJ.z * 6.), cos(s * .45 + aJ.z * 9.));
    b = mix(b, rabo, abre); n2 = normalize(mix(n2, normalize(vec3(aI.x - .5, 0., aI.y - .42)), abre)); b *= mix(1., .62, aperta * step(uTra.w - 4., uTra.x));
    /* ainda solto, mas já puxado para o meio */
    float puxa = smoothstep(uTra.y - 26., uTra.y + 4., uTra.x); a.x *= mix(1., mix(1., .42, smoothstep(0., uTra.y + 6., s)), puxa); 
    p = mix(a, b, w); n1 = normalize(mix(n1, n2, w)); u = mix(u, .5, w); x0 = mix(a.x, 0., w); ao = mix(1., mix(.45, 1., smoothstep(.55, .98, fr)), w * (1. - abre));
  }
  if (uGira != 0.) { float c = cos(uGira), k = sin(uGira); p.xz = vec2(p.x * c + p.z * k, -p.x * k + p.z * c); n1.xz = vec2(n1.x * c + n1.z * k, -n1.x * k + n1.z * c); x0 = x0 * c; }
  vec3 g = guia(u, s), g2 = guia(u, min(66., s + 3.)), D = normalize(g2 - g + vec3(0., -3., 0.)); vec2 lado = normalize(vec2(-D.y, D.x));
  n = n1; n.xy = lado * n.x + vec2(-lado.y, lado.x) * n.y;
  return vec3(x0 + g.x + lado.x * (p.x - x0), -s + g.y + lado.y * (p.x - x0), p.z + g.z);
}
void main(){
  float fila = float(gl_VertexID / 2) / uSeg, ladoF = float(gl_VertexID % 2) * 2. - 1., fundo = step(aJ.w, .10);
  float L = uCorpo.z * (1. - .13 * aI.z * aI.z - .05 * aI.w), corte = uCorte.y + .35 * (aI.w - .5) + .25 * sin(aI.x * 40.), xr = (2. * aI.x - 1.) * uCorpo.x * .4;
  bool cortado = xr > uCorte.x; float ini = 0., cai = 0.;
  if (uModo == 2.) { /* as pontas que caem */ ini = corte; cai = max(0., uCorte.z - (uCorpo.x * .5 - xr) / uCorpo.x * .55) * (.72 + .56 * fract(aJ.z * 7.3)); if (!cortado || L < corte) { gl_Position = vec4(2.); return; } }
  else if (cortado) L = min(L, corte);
  float s = mix(ini, L, fila), h = .5, fimv0 = fila * 1.6; vec3 n, n0; float ao, w, ig;
  vec3 p = fio(s, n, ao, w), p2 = fio(s + h, n0, ig, ig), T = normalize(p2 - p);
  if (uModo == 2.) { float q = cai * cai * 95.; vec2 m = p.xy - vec2(xr, -corte - 4.); float an = cai * ((aJ.z - .5) * 4.6 + (aI.w - .11) * 5.), c = cos(an), k = sin(an); m = vec2(m.x * c - m.y * k, m.x * k + m.y * c); T.xy = vec2(T.x * c - T.y * k, T.x * k + T.y * c); p.xy = m + vec2(xr + cai * (fract(aJ.z * 13.7) - .5 + (aI.z - .5) * .45) * 30. + cai * sin(fimv0 * 2.4 + aJ.z * 9.) * 1.6, -corte - 4. - q * (.8 + .5 * aJ.w)); p.z += cai * (aJ.y - .2) * 9.; }
  float v = s / uCorpo.z, larg = mix(.52, 1.5, fundo) * mix(1., .72, w) * (.7 + .6 * aI.w);
  float fimv = (s - ini) / max(.01, L - ini), reto = cortado ? 1. : 0.; larg *= mix(mix(1., .30, smoothstep(.55, 1., fimv)), 1., reto);
  if (uModo == 2.) larg *= mix(1., step(aI.w, .16) * (1. - fundo) * .7, smoothstep(0., .13, cai)) * mix(1., .35, fila) * (1. - smoothstep(.12, .27, cai)); /* quase tudo se desmancha; sobram fios finos, que somem antes de chegar ao texto */ if (uModo == 1.) larg *= 1.35; if (uModo == 3.) larg *= 1.7; larg *= smoothstep(0., 260., uFios - float(gl_InstanceID));
  vec3 V = uModo == 1. ? uOlho : normalize(uOlho - p), B = normalize(cross(T, V)); B = normalize(B + V * (aI.z - .5) * mix(1.5, .9, w));
  vec3 P = p + B * ladoF * larg * .5; if (uModo == 3.) P += V * .22;
  vP = P; vT = T; vN = n; vA = vec4(ladoF, (aI.z * 17. + aI.w * 5.) + ladoF * .5 * larg / 4.2, s, fimv);
  float t3 = clamp(aI.x * 3. + (aI.w - .5) * .3, 0., 2.99), tf = uTinta[int(min(2., t3))] + (aI.z - .5) * 5. + 2. * sin(aI.w * 30.); vC.x = smoothstep(tf + 1.6, tf - 1.6, s);
  vC.y = fundo; vC.w = aI.w; vC.z = 1.;
  if (uModo != 1.) { /* quanto cabelo há entre este ponto e a luz */
    vec3 k = (uSol * vec4(p, 1.)).xyz * .5 + .5; float o = 0.; vec2 e = vec2(1.6 / 1024.);
    for (int i = 0; i < 4; i++) { vec2 r = vec2(i < 2 ? -1. : 1., i % 2 == 0 ? -1. : 1.) * (1. + aI.z); o += exp(-max(0., (k.z - textureLod(uMapa, k.xy + r * e, 0.).r) * 160. - .35) * .62); }
    vC.z = ao * mix(.10, 1., o * .25); if (uModo == 2.) vC.z = max(vC.z, .75);
  }
  gl_Position = uVP * vec4(P, 1.);
}`;
  const FS = `#version 300 es
precision highp float; in vec4 vA, vC; in vec3 vT, vN, vP; uniform sampler2D uFio; uniform vec3 uOlho, uLuz; uniform float uModo; uniform vec4 uEsc; out vec4 cor;
uniform vec3 uCast[3], uCobre[3]; uniform float uReto;
float brilho(vec3 T, vec3 H, float e){ float d = dot(T, H), s = sqrt(max(0., 1. - d * d)); return smoothstep(-1., 0., d) * pow(s, e); }
vec3 filme(vec3 c){ c *= 1.02; return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); }
void main(){
  vec4 f = texture(uFio, vec2(vA.y, vA.z / 46. + vC.w * 7.));
  float borda = 1. - smoothstep(.72, 1., abs(vA.x)), ponta = 1. - smoothstep(.0, .16, vA.w - (.86 + .13 * f.b)) * (1. - uReto);
  float a = uModo < 3. ? 1. : max(vC.y, smoothstep(.10, .45, f.g * (.35 + .65 * borda) * ponta));
  vec3 T = normalize(vT), V = normalize(uOlho - vP), L = normalize(uLuz - vP), N = normalize(vN); N = normalize(N - T * dot(N, T));
  float m = f.r, des = (f.b - .5), liso = 1. - smoothstep(uEsc.x - 3., uEsc.x + 3., vA.z);
  vec3 H = normalize(L + V), T1 = normalize(T + N * (-.10 + des * .22)), T2 = normalize(T + N * (.10 + des * .34));
  vec3 base = mix(uCast[0], uCobre[0], vC.x), sp1 = mix(uCast[1], uCobre[1], vC.x), sp2 = mix(uCast[2], uCobre[2], vC.x);
  float nl = dot(N, L), dif = mix(.16, 1., clamp(nl * .75 + .25, 0., 1.)), kk = sqrt(max(0., 1. - pow(dot(T, L), 2.)));
  float luz = vC.z, tom = mix(.45, 1.45, m), g1 = mix(110., 420., liso), forca = mix(.15, .46, liso);
  vec3 c = base * tom * (dif * kk * 1.25 * luz + .13);
  c += sp1 * brilho(T1, H, g1) * forca * luz * smoothstep(-.15, .5, nl) * (.35 + .9 * m);
  c += sp2 * brilho(T2, H, 46.) * mix(.42, .62, liso) * luz * smoothstep(-.3, .6, nl) * (.25 + 1.2 * m);
  /* luz de trás, na beirada */
  vec3 R = normalize(vec3(46., -8., -40.) - vP); float beira = pow(1. - abs(dot(N, V)), 2.5) * clamp(dot(N, R) * .7 + .5, 0., 1.); c += sp2 * beira * .55 * (.4 + m) * kk;
  c *= mix(.42, 1., 1. - vC.y) * mix(.36, 1., smoothstep(-1., 13., vA.z));
  cor = vec4(pow(filme(c), vec3(1. / 2.2)), a);
}`;
  const FS_SOL = `#version 300 es
precision highp float; in vec4 vA, vC; in vec3 vT, vN, vP; void main(){ if (abs(vA.x) > .9) discard; }`;
  const FS_SOL_PECA = `#version 300 es
precision highp float; void main(){}`;
  const VS_TELA = `#version 300 es
out vec2 u; void main(){ u = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(u * 2. - 1., .99999, 1.); }`;
  const FS_PAREDE = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 u; uniform mat4 uInv, uSol; uniform sampler2D uMapa; uniform vec3 uCor, uCorS; out vec4 cor;
void main(){ vec4 a = uInv * vec4(u * 2. - 1., -1., 1.), b = uInv * vec4(u * 2. - 1., 1., 1.); a.xyz /= a.w; b.xyz /= b.w; vec3 d = b.xyz - a.xyz, p = a.xyz + d * ((-13. - a.z) / d.z);
  vec3 k = (uSol * vec4(p, 1.)).xyz * .5 + .5; float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); cor = vec4(mix(uCor, uCorS, texture(uMapa, k.xy).r * .85) + (g - .5) / 255., 1.); }`;
  const FS_BORRA = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 u; uniform sampler2D uMapa; out vec4 cor; void main(){ float o = 0.; for (int i = 0; i < 40; i++) { float r = sqrt((float(i) + .5) / 40.) * .045, t = float(i) * 2.39996; o += step(texture(uMapa, u + r * vec2(cos(t), sin(t))).r, .9995); } cor = vec4(o / 40.); }`;
  /* ferramentas: escova, tesoura, pincel e elástico (modelo/salao.z) */
  const VS_PECA = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; uniform mat4 uVP, uSol, uM; uniform float uE; out vec3 vP, vN, vS; flat out int vM;
void main(){ vec4 p = uM * vec4(aP * uE, 1.); vP = p.xyz; vN = mat3(uM) * aN.xyz; vM = int(aN.w * 127. + .5); vS = (uSol * vec4(p.xyz + normalize(vN) * .25, 1.)).xyz * .5 + .5; gl_Position = uVP * p; }`;
  const FS_PECA = `#version 300 es
precision highp float; precision highp sampler2D; in vec3 vP, vN, vS; flat in int vM; uniform vec3 uOlho, uLuz, uParede; uniform sampler2D uMapa; out vec4 cor;
vec3 ceu(vec3 d, float r){ float j = smoothstep(.55 - r * .5, .80 + r * .2, dot(d, normalize(vec3(-.45, .55, .70)))), f = smoothstep(.86 - r * .5, .95 + r * .2, dot(d, normalize(vec3(.85, .05, .5)))); vec3 c = mix(uParede * .30, vec3(.62), smoothstep(-.6, .8, d.y)); c = mix(c, uParede * .75, smoothstep(.1, -.7, d.z)); return c + j * vec3(3.4, 3.2, 2.9) * (1. - r * .7) + f * vec3(1.3) * (1. - r * .75); }
vec3 filme(vec3 c){ c *= 1.02; return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); }
void main(){
  vec3 b = vec3(.5), N = normalize(vN), V = normalize(uOlho - vP), L = normalize(uLuz - vP); if (dot(N, V) < 0.) N = -N; float r = .4, m = 0.;
  if (vM == 0) { b = vec3(.86, .40, .20); r = .24; m = 1.; } else if (vM == 1) { b = vec3(.020, .040, .016); r = .5; } else if (vM == 2) { b = vec3(.80, .74, .56); r = .5; } else if (vM == 3) { b = vec3(.56, .58, .60); r = .20; m = 1.; } else if (vM == 4) { b = vec3(.55, .10, .012); r = .16; } else { b = vec3(.022, .052, .020); r = .9; }
  float o = 0.; for (int i = 0; i < 6; i++) { float t = float(i) * 2.4; vec2 k = vec2(cos(t), sin(t)) * (.8 + float(i) * .5) / 1024.; o += exp(-max(0., (vS.z - textureLod(uMapa, vS.xy + k, 0.).r) * 160. - .5) * 1.1); } o /= 6.;
  float nl = max(0., dot(N, L)), nv = max(.03, dot(N, V)); vec3 H = normalize(L + V), F0 = mix(vec3(.045), b, m); float a = r * r, nh = max(0., dot(N, H)), q = nh * nh * (a * a - 1.) + 1., D = a * a / (3.1416 * q * q), k = (r + 1.) * (r + 1.) / 8., G = 1. / ((nl * (1. - k) + k) * (nv * (1. - k) + k) * 4.); vec3 F = F0 + (1. - F0) * pow(1. - max(0., dot(H, V)), 5.), Fa = F0 + (max(vec3(1. - r), F0) - F0) * pow(1. - nv, 5.);
  vec3 c = b * (1. - m) * (nl * 1.9 * o + (.42 + .22 * N.y) * mix(.45, 1., o)) + F * min(D * G, 14.) * nl * (vM == 1 || vM == 3 ? 1.1 : 2.2) * o + ceu(reflect(-V, N), r) * Fa * mix(.35, 1., o) * (vM == 1 ? .22 : vM == 5 ? .12 : vM == 3 ? .46 : 1.);
  if (vM == 2) c += b * .10; if (vM == 5) c += vec3(.05, .11, .04) * pow(1. - nv, 2.) * (.4 + .6 * o);
  cor = vec4(pow(filme(c), vec3(1. / 2.2)), 1.); }`;
  const compila = (v, f) => { const p = gl.createProgram(); for (const [t, x] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, x); gl.compileShader(s); gl.attachShader(p, s); p['e' + t] = s; } gl.linkProgram(p); return p; };
  const pronto = (p) => { if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('sombreador: ' + (gl.getProgramInfoLog(p) || '') + [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((t) => gl.getShaderInfoLog(p['e' + t])).join('\n')); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(p, k); } return { p, u }; };

  /* ---------- fios: onde nasce cada um ---------- */
  let semente = 7; const ale = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
  const MECHAS = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 17; i++) MECHAS.push([(i + .5 + (ale() - .5) * .8) / 17, (j + .5 + (ale() - .5) * .7) / 4, ale()]);
  const sementes = new Float32Array(FIOS * 8);
  for (let i = 0; i < FIOS; i++) { const u = (i * .61803398875) % 1, d = 1 - (i + ale()) / FIOS; let m = MECHAS[0], b = 9; for (const x of MECHAS) { const k = Math.hypot((x[0] - u) * 1.9, (x[1] - d) * .55); if (k < b) { b = k; m = x; } } sementes.set([u, d, ale(), ale(), m[0], m[1], m[2], ale()], i * 8); }
  /* textura de fios finos: r tom, g cobertura, b desvio do brilho */
  const LT = 256, AT = 128, fibras = new Uint8Array(LT * AT * 4);
  { const N = 52, F = Array.from({ length: N }, () => ({ x: ale() * LT, l: 1.5 + ale() * 2.2, t: ale(), d: ale(), f: ale() * 6.28, a: ale(), k: 1 + Math.floor(ale() * 2) }));
    for (let y = 0; y < AT; y++) for (let x = 0; x < LT; x++) { let c = 0, t = .35, d = .5; for (const f of F) { const w = f.x + 1.6 * Math.sin(y / AT * 6.28318 * f.k + f.f); let e = Math.abs(x - w); e = Math.min(e, LT - e); const p = Math.max(0, 1 - e / f.l) * (.72 + .28 * Math.sin(y / AT * 6.28318 * (f.k + 1) + f.f * 3)); if (p > c) { c = p; t = f.t * .8 + .2 * p; d = f.d; } } fibras.set([t * 255, Math.min(1, c * 1.35 + .22) * 255, d * 255, 255], (y * LT + x) * 4); } }

  /* ---------- física: 24 guias penduradas, 16 nós cada ---------- */
  const NG = 24, NM = 16, PASSO = COMP / (NM - 1), pos = new Float32Array(NG * NM * 3), ant = new Float32Array(NG * NM * 3), tex = new Float32Array(NG * 48 * 4);
  const raiz = { x: 0, z: 0 };
  const repouso = () => { for (let g = 0; g < NG; g++) for (let i = 0; i < NM; i++) { const k = (g * NM + i) * 3; pos[k] = ant[k] = raiz.x; pos[k + 1] = ant[k + 1] = -i * PASSO; pos[k + 2] = ant[k + 2] = raiz.z; } };
  repouso();
  /* lança o cabelo para um lado: ang em graus a partir da vertical */
  const lancar = (ang, vel = 0) => { for (let g = 0; g < NG; g++) for (let i = 0; i < NM; i++) { const k = (g * NM + i) * 3, a = (ang * (1 - .15 * Math.abs(g / (NG - 1) - .5))) * PI / 180 * (.65 + .35 * i / NM), r = i * PASSO; pos[k] = raiz.x + Math.sin(a) * r; pos[k + 1] = -Math.cos(a) * r; pos[k + 2] = raiz.z; ant[k] = pos[k] - Math.cos(a) * r * vel; ant[k + 1] = pos[k + 1] - Math.sin(a) * r * vel; ant[k + 2] = pos[k + 2]; } };
  let energia = 0;
  const passoF = (h, freio) => {
    const g = -981 * h * h; let e = 0;
    for (let c = 0; c < NG; c++) { const o = c * NM * 3; pos[o] = raiz.x; pos[o + 1] = 0; pos[o + 2] = raiz.z;
      for (let i = 1; i < NM; i++) { const k = o + i * 3, vx = (pos[k] - ant[k]) * freio, vy = (pos[k + 1] - ant[k + 1]) * freio, vz = (pos[k + 2] - ant[k + 2]) * freio; ant[k] = pos[k]; ant[k + 1] = pos[k + 1]; ant[k + 2] = pos[k + 2]; pos[k] += vx; pos[k + 1] += vy + g; pos[k + 2] += vz; }
      for (let n = 0; n < 9; n++) for (let i = 1; i < NM; i++) { const k = o + i * 3, j = k - 3, dx = pos[k] - pos[j], dy = pos[k + 1] - pos[j + 1], dz = pos[k + 2] - pos[j + 2], d = Math.hypot(dx, dy, dz) || 1, f = (d - PASSO) / d; if (i === 1) { pos[k] -= dx * f; pos[k + 1] -= dy * f; pos[k + 2] -= dz * f; } else { const m = f * .5; pos[k] -= dx * m; pos[k + 1] -= dy * m; pos[k + 2] -= dz * m; pos[j] += dx * m; pos[j + 1] += dy * m; pos[j + 2] += dz * m; } }
    }
    /* mechas vizinhas se seguram */
    for (let i = 1; i < NM; i++) for (let v = 0; v < 2; v++) for (let c = v ? NG - 1 : 0; v ? c >= 0 : c < NG; c += v ? -1 : 1) { const k = (c * NM + i) * 3, a = (Math.max(0, c - 1) * NM + i) * 3, b = (Math.min(NG - 1, c + 1) * NM + i) * 3; for (let q = 0; q < 3; q++) pos[k + q] += ((pos[a + q] + pos[b + q]) * .5 - pos[k + q]) * .10; }
    for (let k = 0; k < pos.length; k++) e = Math.max(e, Math.abs(pos[k] - ant[k]) / h); return e;
  };
  /* anda dt segundos; devolve true enquanto ainda balança. Quase parado, assenta de vez, sem tremer */
  let quieto = 1, resto = 0;
  const fisica = (dt) => { if (quieto >= 1) return false; resto = Math.min(.06, resto + dt); const h = 1 / 120; while (resto >= h) { resto -= h; energia = passoF(h, .9845); }
    let fora = 0; for (let k = 0; k < pos.length; k += 3) fora = Math.max(fora, Math.abs(pos[k] - raiz.x), Math.abs(pos[k + 2] - raiz.z));
    if (energia < 9 && fora < 1.6) { quieto = Math.min(1, quieto + dt * 1.6); const m = 1 - Math.exp(-dt * 7 * quieto); for (let c = 0; c < NG; c++) for (let i = 0; i < NM; i++) { const k = (c * NM + i) * 3; for (const [q, r] of [[0, raiz.x], [1, -i * PASSO], [2, raiz.z]]) { const d = (r - pos[k + q]) * m; pos[k + q] += d; ant[k + q] += d; } } if (quieto >= 1) repouso(); } else quieto = 0; return true; };
  const acordar = () => { quieto = Math.min(quieto, 0); };
  /* dedo ou mouse: empurra os nós perto de (x, y) por (dx, dy) */
  const empurrar = (x, y, dx, dy, dz = 0, raio = 9) => { acordar(); for (let c = 0; c < NG; c++) { const xr = (c / (NG - 1) - .5) * LARG * .86 * abertura; for (let i = 2; i < NM; i++) { const k = (c * NM + i) * 3, a = pos[k] + xr - x, b = pos[k + 1] - y, f = Math.exp(-(a * a + b * b) / (raio * raio)) * (i / NM) ** .5; pos[k] += dx * f; pos[k + 1] += dy * f * .4; pos[k + 2] += dz * f; } } };
  let abertura = 1;
  const subirGuias = () => { /* 16 nós viram 48 linhas (curva suave), guardando só o desvio do repouso */
    for (let c = 0; c < NG; c++) for (let l = 0; l < 48; l++) { const t = l / 47 * (NM - 1), i = Math.min(NM - 2, Math.floor(t)), f = t - i, o = c * NM, I = (j) => (o + Math.max(0, Math.min(NM - 1, j))) * 3, w = [-.5 * f + f * f - .5 * f ** 3, 1 - 2.5 * f * f + 1.5 * f ** 3, .5 * f + 2 * f * f - 1.5 * f ** 3, -.5 * f * f + .5 * f ** 3], k = (l * NG + c) * 4; for (let q = 0; q < 3; q++) { let v = 0; for (let j = 0; j < 4; j++) { const n = i - 1 + j; let r = pos[I(n) + q] + (q === 1 ? Math.max(0, Math.min(NM - 1, n)) * PASSO : 0); v += r * w[j]; } tex[k + q] = v; } }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.guia); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NG, 48, gl.RGBA, gl.FLOAT, tex);
  };

  /* ---------- montagem na placa de vídeo ---------- */
  let R = {};
  const montar = async (esperar) => {
    R = {}; const ps = [compila(VS, FS), compila(VS, FS_SOL), compila(VS_TELA, FS_PAREDE), compila(VS_TELA, FS_BORRA), compila(VS_PECA, FS_PECA), compila(VS_PECA, FS_SOL_PECA)], ext = gl.getExtension('KHR_parallel_shader_compile'); gl.flush();
    if (esperar && ext) for (let i = 0; i < 400 && !ps.every((p) => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)); i++) await new Promise((r) => setTimeout(r, 12));
    [R.fio, R.sol, R.parede, R.borra, R.peca, R.pecaSol] = ps.map(pronto);
    R.vao = gl.createVertexArray(); gl.bindVertexArray(R.vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, sementes, gl.STATIC_DRAW);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); R.vazio = gl.createVertexArray();
    const textura = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); f(); return t; }, par = (...p) => { for (const [k, v] of p) gl.texParameteri(gl.TEXTURE_2D, k, v); }, G = gl;
    R.guia = textura(() => { gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, NG, 48); par([G.TEXTURE_MIN_FILTER, G.LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]); });
    R.fibras = textura(() => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, LT, AT, 0, gl.RGBA, gl.UNSIGNED_BYTE, fibras); gl.generateMipmap(gl.TEXTURE_2D); par([G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR]); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); });
    R.mapa = textura(() => { gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAPA, MAPA); par([G.TEXTURE_MIN_FILTER, G.NEAREST], [G.TEXTURE_MAG_FILTER, G.NEAREST], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]); });
    R.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, R.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, R.mapa, 0); gl.drawBuffers([gl.NONE]);
    R.mancha = textura(() => { gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, 128, 128); par([G.TEXTURE_MIN_FILTER, G.LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]); }); R.fbo2 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, R.fbo2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, R.mancha, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (modelo) lerPecas();
  };
  let modelo = null;
  const lerPecas = () => { const d = new DataView(modelo), n = d.getUint32(4, true); let o = 8 + n * 12; R.pecas = []; for (let i = 0; i < n; i++) { const nv = d.getUint32(8 + i * 12, true), ni = d.getUint32(12 + i * 12, true), e = d.getFloat32(16 + i * 12, true), vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(modelo, o, nv * 12), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 12, 8); o += nv * 12; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(modelo, o, ni * 2), gl.STATIC_DRAW); o += ni * 2 + (ni * 2 % 4 ? 2 : 0); gl.bindVertexArray(null); R.pecas.push({ vao, ni, e }); } };

  /* ---------- contas de câmera ---------- */
  const vezes = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) { let v = 0; for (let k = 0; k < 4; k++) v += a[k * 4 + l] * b[c * 4 + k]; o[c * 4 + l] = v; } return o; };
  const inversa = (m) => { const a = Array.from({ length: 4 }, (_, l) => [...[0, 1, 2, 3].map((c) => m[c * 4 + l]), ...[0, 1, 2, 3].map((c) => +(c === l))]); for (let i = 0; i < 4; i++) { let p = i; for (let l = i + 1; l < 4; l++) if (Math.abs(a[l][i]) > Math.abs(a[p][i])) p = l; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; a[i] = a[i].map((v) => v / d); for (let l = 0; l < 4; l++) if (l !== i) { const f = a[l][i]; a[l] = a[l].map((v, k) => v - f * a[i][k]); } } const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) o[c * 4 + l] = a[l][c + 4]; return o; };
  const norm = (v) => { const d = Math.hypot(...v); return v.map((x) => x / d); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const olhar = (e, c, cima) => { const z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cruz(cima, z)), y = cruz(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -ponto(x, e), -ponto(y, e), -ponto(z, e), 1]); };
  const LUZ = [-46, 14, 78], SOLD = norm([-.36, .30, .88]);

  const [parede, paredeS] = (opc.parede || ['C5CF74', '9DA850']).map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
  const cam = { x: .5, topo: 0, alto: 86, cx: 0 }; /* x: em que fração da largura fica o cabelo; topo: altura (cm) na borda de cima; alto: centímetros na altura da tela */
  const c = { gl, camera: cam, s: 0, gira: 0, raiz, fisica, empurrar, lancar, repouso, acordar, get quieto() { return quieto >= 1; }, get desvio() { return pos[(12 * NM + NM - 1) * 3] - raiz.x; }, comprimento: COMP };

  /* o que acontece em cada momento de s */
  c.cena = (s) => { const e = {};
    const a = lim(s), b = lim(s - 1), t = lim(s - 2), k = lim(s - 3);
    e.escova = mix(-8, 74, a); e.volume = faixa(.10, .20, a) * (1 - faixa(.80, .92, a));
    e.tesoura = mix(24, -24, faixa(.18, .80, b)); e.corteY = 50; e.queda = Math.max(0, (b - .22) * 1.5) + (s > 2 ? 3 : 0);
    e.tinta = [0, 1, 2].map((i) => mix(-6, 72, faixa(.10 + i * .27, .36 + i * .27, t)));
    e.tranca = mix(-2, 60, faixa(.04, .92, k)); return e; };
  const girar = (x, y, z) => { const r = (a) => a * PI / 180, [cx, sx, cy, sy, cz, sz] = [Math.cos(r(x)), Math.sin(r(x)), Math.cos(r(y)), Math.sin(r(y)), Math.cos(r(z)), Math.sin(r(z))]; return vezes(new Float32Array([cz, sz, 0, 0, -sz, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), vezes(new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]), new Float32Array([1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1]))); };
  const em = (m, x, y, z) => { m[12] = x; m[13] = y; m[14] = z; return m; };
  const frente = (y) => 5.2 + 3.4 * Math.sin(lim(y / 62) * 3.4 - .5) - .6; /* até onde o cabelo vem para a frente nesta altura */
  const ferramentas = (s, e) => { const l = []; if (!R.pecas) return l; const a = lim(s), b = lim(s - 1), t = lim(s - 2), k = lim(s - 3);
    if (a > 0 && a < 1) { const sai = faixa(.86, 1, a), x = 46 * (1 - faixa(0, .15, a)) + 60 * sai; const y = Math.min(e.escova, 60); l.push([0, vezes(em(girar(0, 0, 6 - 16 * sai), x - 1, -y - 3 * sai, frente(y) + 1.6 + 5 * sai), girar(e.escova * 26, 0, 0)), 1.34]); }
    if (b > 0 && b < 1) { const p = lim((b - .18) / .62), x = e.tesoura + 8 + 44 * (1 - faixa(0, .18, b)) - 62 * faixa(.80, 1, b), ab = 2 + 13 * Math.abs(Math.cos(p * PI * 5)), M = em(girar(-7, 0, -4), x, -e.corteY + .1, frente(50) + 2.4); l.push([1, vezes(M, girar(0, 0, -ab)), 1.6], [2, vezes(M, girar(0, 0, ab)), 1.6], [3, M, 1.6]); }
    if (t > .02 && t < 1) { let i = Math.min(2, Math.max(0, Math.floor((t - .10) / .27))), u = (t - .10 - i * .27) / .27, troca = faixa(.90, 1, u) * (i < 2 ? 1 : 0), x = mix([-9.4, 0, 9.4][i], [-9.4, 0, 9.4][Math.min(2, i + 1)], troca), y = -mix(Math.min(e.tinta[i], 48), -6, troca), entra = 1 - faixa(.02, .10, t), sai = faixa(.93, 1, t); x += 40 * entra + 44 * sai; const M = girar(0, -24, 52), z = frente(-y) + .6 + 5 * Math.sin(PI * troca), r = 4.0 * 1.5; l.push([4, em(M, x + M[0] * r, y + M[1] * r, z + M[2] * r), 1.5]); }
    if (k > .66) { /* o elástico vem da direita, logo abaixo da ponta, e sobe até o fim da trança: não passa por cima do texto */ const g = faixa(.80, .95, k), q = noCabelo(mix(52.5, 40, g)); l.push([5, vezes(em(girar(0, c.gira, q.ang), q.x + 34 * (1 - faixa(.66, .80, k)), q.y, q.z), girar(4, 0, 0)), mix(1.7, 1.32, faixa(.6, 1, g))]); }
    return l; };
  /* onde a física pôs o ponto s do meio do cabelo */
  const noCabelo = (s) => { const t = Math.min(NM - 1.001, s / PASSO), i = Math.floor(t), f = t - i, a = (12 * NM + i) * 3, b = a + 3; return { x: mix(pos[a], pos[b], f), y: mix(pos[a + 1], pos[b + 1], f) - Math.max(0, s - COMP), z: mix(pos[a + 2], pos[b + 2], f) - .4, ang: Math.atan2(pos[b] - pos[a], pos[a + 1] - pos[b + 1]) * 180 / PI }; };
  c.carregar = async (arq) => { const r = await fetch(arq, globalThis.AbortSignal?.timeout ? { signal: AbortSignal.timeout(25000) } : {}); if (!r.ok) throw new Error('modelo ' + r.status); let b = await r.arrayBuffer(); /* compactado (começa com 1F 8B): abre aqui */ if (new DataView(b).getUint16(0) === 0x1f8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); modelo = b; if (!gl.isContextLost()) lerPecas(); };
  c.tamanho = (l, a) => { if (cv.width !== l || cv.height !== a) { cv.width = l; cv.height = a; } };
  const lin = (h) => [0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
  const CAST = [lin('553220'), [1, .74, .52], [.50, .21, .08]], COBRE = [lin('B8481A'), [1, .74, .48], [.95, .30, .07]];
  c.desenhar = () => {
    const e = c.cena(c.s), seg = c.s > 3 ? SEG * 2 : SEG, fios = Math.round(FIOS * mix(1, .56, faixa(3.1, 3.6, c.s)) + (c.s > 3.1 ? 0 : 400)); subirGuias();
    const asp = cv.width / cv.height, D = 170, f = 2 * D / cam.alto, n = 40, z = 400, olho = [cam.cx, cam.topo - cam.alto / 2, D];
    const proj = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 2 * cam.x - 1, 0, -(z + n) / (z - n), -1, 0, 0, -2 * z * n / (z - n), 0]); proj[8] = -(2 * cam.x - 1);
    const VP = vezes(proj, olhar(olho, [olho[0], olho[1], 0], [0, 1, 0]));
    const M = 44, sl = olhar([SOLD[0] * 90, -30 + SOLD[1] * 90, SOLD[2] * 90], [0, -30, 0], [0, 1, 0]), SOL = vezes(new Float32Array([1 / M, 0, 0, 0, 0, 1 / M, 0, 0, 0, 0, -2 / 160, 0, 0, 0, -1.02, 1]), sl);
    const uni = (P, modo) => { const u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uSol, false, SOL); gl.uniform1f(u.uModo, modo); gl.uniform1f(u.uSeg, seg); gl.uniform1f(u.uFios, fios); gl.uniform1f(u.uGira, c.gira * PI / 180); gl.uniform4f(u.uCorpo, LARG, FUNDO, 62, 0); gl.uniform4f(u.uEsc, e.escova, e.volume, 0, 11); gl.uniform4f(u.uCorte, e.tesoura, e.corteY, e.queda, 0); gl.uniform4f(u.uTinta, ...e.tinta, 0); gl.uniform4f(u.uTra, e.tranca, 10, 16, 40); gl.uniform1i(u.uGuia, 0); };
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE);
    /* 1: o cabelo visto da luz */
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.fbo); gl.viewport(0, 0, MAPA, MAPA); gl.clear(gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); uni(R.sol, 1); gl.uniformMatrix4fv(R.sol.u.uVP, false, SOL); gl.uniform3f(R.sol.u.uOlho, ...SOLD); gl.uniform1i(R.sol.u.uMapa, 1); gl.bindVertexArray(R.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (seg + 1) * 2, Math.round(Math.min(FIOS, fios) * .6));
    const fer = ferramentas(c.s, e); if (fer.length) { const u = R.pecaSol.u; gl.useProgram(R.pecaSol.p); gl.uniformMatrix4fv(u.uVP, false, SOL); for (const [n, M, k = 1] of fer) { const p = R.pecas[n]; gl.uniformMatrix4fv(u.uM, false, M); gl.uniform1f(u.uE, p.e * k); gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.ni, gl.UNSIGNED_SHORT, 0); } }
    /* 2: parede com a sombra */
    gl.bindTexture(gl.TEXTURE_2D, R.mapa); gl.bindFramebuffer(gl.FRAMEBUFFER, R.fbo2); gl.viewport(0, 0, 128, 128); gl.disable(gl.DEPTH_TEST); gl.useProgram(R.borra.p); gl.uniform1i(R.borra.u.uMapa, 1); gl.bindVertexArray(R.vazio); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(...parede, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, R.mancha);
    { const u = R.parede.u; gl.useProgram(R.parede.p); gl.depthMask(false); gl.uniformMatrix4fv(u.uInv, false, inversa(VP)); gl.uniformMatrix4fv(u.uSol, false, SOL); gl.uniform1i(u.uMapa, 1); gl.uniform3f(u.uCor, ...parede); gl.uniform3f(u.uCorS, ...paredeS); gl.bindVertexArray(R.vazio); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.bindTexture(gl.TEXTURE_2D, R.mapa); }
    if (fer.length) { const u = R.peca.u; gl.useProgram(R.peca.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uSol, false, SOL); gl.uniform3f(u.uOlho, ...olho); gl.uniform3f(u.uLuz, ...LUZ); gl.uniform3f(u.uParede, ...parede.map((v) => v ** 2.2)); gl.uniform1i(u.uMapa, 1); for (const [n, M, k = 1] of fer) { const p = R.pecas[n]; gl.uniformMatrix4fv(u.uM, false, M); gl.uniform1f(u.uE, p.e * k); gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.ni, gl.UNSIGNED_SHORT, 0); } }
    /* 3: os fios */
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, R.fibras); gl.bindVertexArray(R.vao);
    uni(R.fio, 0); const u = R.fio.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3f(u.uOlho, ...olho); gl.uniform3f(u.uLuz, ...LUZ); gl.uniform1i(u.uMapa, 1); gl.uniform1i(u.uFio, 2); gl.uniform3fv(u.uCast, CAST.flat()); gl.uniform3fv(u.uCobre, COBRE.flat()); gl.uniform1f(u.uReto, c.s > 1.8 ? 1 : 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (seg + 1) * 2, Math.min(FIOS, fios));
    if (c.s > 1.1 && c.s < 2) { gl.uniform1f(u.uModo, 2); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, FIOS); }
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.uniform1f(u.uModo, 3); gl.uniform1f(u.uFios, 1e4); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (seg + 1) * 2, Math.round(FIOS * .13)); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(null);
  };
  c.remontar = () => montar(false);
  await montar(true);
  return c;
};
