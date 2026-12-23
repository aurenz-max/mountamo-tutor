/**
 * Draws a living scene: the picture library's drawings as 3D meshes, under one sun or moon that moves, with shadows, weather and
 * a camera a child can move. Plain WebGL 2, no library. The way a surface takes the light is the same as in the still drawings
 * (qa/drawings/kit/light.mjs), so a cow here is the cow in the lessons.
 */

// ── Shaders ──────────────────────────────────────────────────────────────────

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
`;
const SHARED = `
uniform vec3 uEye, uKey, uKeyC, uSkyC, uGroundC, uZen, uHor, uSun; uniform vec4 uW; // uW: wind time, wind strength, wet, snow
uniform vec4 uN; // night 0..1, cloud cover, rain, time in seconds
uniform sampler2D uNoise, uMap; uniform float uHalf;
uniform vec4 uBarn; // half width, half length, eave height, 1 if there is one
vec4 noise(vec2 p){ return texture(uNoise, p); }
float inBarn(vec3 p){ vec2 d = uBarn.xy - abs(p.xz); return uBarn.w * smoothstep(.02,.08,d.x) * smoothstep(-.3,2.4,d.y) * step(p.y, uBarn.z + 4.); }
float cloudAt(vec2 xz){ vec4 n = texture(uNoise, xz * .0042 + uW.x * .004); return smoothstep(1.02 - uN.y * .62, 1.42 - uN.y * .5, n.r + n.g * .5); }
`;
const LIGHT = `
uniform sampler2DShadow uShA, uShB; uniform mat4 uMA, uMB; uniform vec4 uL[4]; uniform vec3 uLC[4]; uniform float uFog;
float tap(sampler2DShadow s, vec3 q, float t){ float a = 0.; a += texture(s, q + vec3(-t,-t*.4,0)); a += texture(s, q + vec3(t*.4,-t,0)); a += texture(s, q + vec3(t,t*.4,0)); a += texture(s, q + vec3(-t*.4,t,0)); return a * .25; }
float shadowAt(vec3 p, vec3 n){
  vec4 a = uMA * vec4(p + n * .035, 1.); vec3 q = a.xyz * .5 + .5; vec2 e = abs(a.xy);
  float edge = max(e.x, e.y), far = 1.;
  if (edge > .8) { vec4 b = uMB * vec4(p + n * .22, 1.); vec3 r = b.xyz * .5 + .5; far = max(abs(b.x), abs(b.y)) < .98 && r.z < 1. ? tap(uShB, r, .0009) : 1.; }
  if (edge < .98 && q.z < 1.) return mix(tap(uShA, q, .0007), far, smoothstep(.8, .97, edge));
  return far;
}
vec3 room(vec3 r){
  float h = r.y, base = h < 0. ? smoothstep(-.6, 0., h) * .35 : .62 - .3 * smoothstep(0., .9, h);
  float lamp = smoothstep(.3, .46, h) * (1. - smoothstep(.72, .9, h)) * smoothstep(-.9, .2, -r.x + .5 * r.z) * 1.1 * (1. - uN.y * .7);
  return (vec3(.8, .92, 1.12) * base + lamp) * uSkyC * 1.9;
}
vec3 film(vec3 c){ c *= .82; return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); }
vec3 show(vec3 c){ c = film(c); return mix(1.055 * pow(c, vec3(1. / 2.4)) - .055, c * 12.92, step(c, vec3(.0031308))); }
vec3 haze(vec3 c, vec3 p){
  vec3 d = p - uEye; float l = length(d), k = 1. - exp(-pow(l * uFog, 1.35)); d /= l;
  vec3 air = mix(uHor, uHor * 1.25 + uKeyC * .12, pow(max(0., dot(d, uKey)), 6.) * .6);
  return mix(c, air, k);
}
vec3 lit(vec3 base, float metal, float gloss, float glow, vec3 n, vec3 p, float open, float snowy){
  vec2 wall = uBarn.xy - abs(p.xz); float up = n.y * .5 + .5, barn = max(inBarn(p), uBarn.w * smoothstep(.02, .08, min(wall.x, wall.y)) * step(p.y, uBarn.z + 4.) * smoothstep(.7, .2, abs(n.y))), wet = uW.z * (1. - barn);
  float sn = uW.w * snowy * (1. - barn) * smoothstep(.35, .72, n.y + (noise(p.xz * .21).b - .5) * .5) * smoothstep(.25, .7, open);
  base = mix(base * (1. - .38 * wet * up), vec3(.86, .9, .96), sn); gloss = mix(mix(gloss, max(gloss, .62), wet * up * up), .2, sn); metal *= 1. - sn;
  open = mix(open, max(open, .3) * .62, barn);
  vec3 v = normalize(uEye - p); float nv = max(.02, dot(n, v)), nl = max(0., dot(n, uKey));
  float sh = nl > 0. ? shadowAt(p, n) * (1. - .72 * cloudAt(p.xz) * (1. - uN.x)) : 0.;
  vec3 r = reflect(-v, n), h = normalize(uKey + v); float power = 4. + 900. * pow(gloss, 4.), shine = pow(max(0., dot(n, h)), power) * (.04 + gloss * gloss * 3.4) * nl * sh, rough = 1. - gloss;
  vec3 f0 = .04 * (1. - metal) + base * metal, f = f0 + (1. - f0) * pow(1. - nv, 5.) * gloss, env = room(r) * (1. - rough * .6) + uSkyC * rough * .35 * up;
  vec3 c = base * (1. - metal) * (uKeyC * nl * sh + (uSkyC * up + uGroundC * (1. - up)) * open) + env * f * (.35 + .65 * gloss + metal * .4) * open + shine * uKeyC * .62 * mix(vec3(.55), base * 1.4, metal);
  c += pow(1. - nv, 3.) * open * uKeyC * (.05 + .2 * base) * max(0., dot(-v, uKey) * .5 + .5) * sh; // light along the edges when it comes from behind
  for (int i = 0; i < 4; i++) { vec3 d = uL[i].xyz - p; float q = dot(d, d), k = max(0., 1. - q / (uL[i].w * uL[i].w)); if (k <= 0.) continue; if (i == 0) k *= mix(smoothstep(uBarn.x + 2., 0., abs(p.x)) * .35, 1., barn); d *= inversesqrt(q); c += base * uLC[i] * k * k / (1. + q * .16) * max(0., dot(n, d) * .75 + .25); }
  c += base * barn * (uSkyC * .8 + uKeyC * .1) * (.35 + .65 * max(open, up * .6)); // light that has bounced about indoors
  return c + base * glow;
}`;

const MESH_V = HEAD + SHARED + `
layout(location=0) in vec4 aCol; layout(location=1) in vec4 aMat; layout(location=2) in vec3 aA; layout(location=3) in vec2 aAn; layout(location=4) in vec3 aB; layout(location=5) in vec2 aBn;
layout(location=6) in vec3 aC; layout(location=7) in vec2 aCn; layout(location=8) in vec3 aD; layout(location=9) in vec2 aDn; layout(location=10) in vec4 iPos; layout(location=11) in vec3 iRot;
uniform mat4 uVP; uniform float uScale; uniform vec3 uMix; uniform mat4 uNode[3]; uniform vec3 uQuilt; // a blanket: from and to along the back, how thick
out vec3 vP, vN, vL; out vec4 vC; flat out vec4 vM; out float vG; flat out int vF; flat out float vS;
vec3 open3(vec2 e){ vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.); n.xy += mix(vec2(t), vec2(-t), step(0., n.xy)); return normalize(n); }
void main(){
  vec3 p = mix(mix(aA, aB, uMix.x), mix(aC, aD, uMix.y), uMix.z) * uScale;
  vec3 n = normalize(mix(mix(open3(aAn), open3(aBn), uMix.x), mix(open3(aCn), open3(aDn), uMix.y), uMix.z));
  int flags = int(aMat.w * 255. + .5), node = flags & 15; if (node > 0) { p = (uNode[node] * vec4(p, 1.)).xyz; n = mat3(uNode[node]) * n; }
  vL = p; if (uQuilt.z > 0.) p += n * uQuilt.z;
  float c = cos(iRot.x), s = sin(iRot.x); mat3 R = mat3(c, 0, -s, 0, 1, 0, s, 0, c); float g = iRot.y, cg = cos(g), sg = sin(g); mat3 T = mat3(cg, sg, 0, -sg, cg, 0, 0, 0, 1);
  float tall = p.y; p = R * (T * (p * iPos.w)) + iPos.xyz; n = R * (T * n);
  if ((flags & 64) > 0) { float q = uW.x * 1.7 + iRot.z * 6.; float gust = noise(p.xz * .013 - uW.x * .03).g; vec3 sway = vec3(sin(q + p.x * .6 + p.y * .4), sin(q * 1.7 + p.z * 1.9) * .35, cos(q * .8 + p.z * .5)); p += sway * uW.y * (.02 + .085 * gust) * min(1.4, tall * .4) + vec3(.16, 0, .05) * uW.y * gust * min(1.6, tall * .22); }
  vP = p; vN = n; vC = vec4(aCol.rgb * aCol.rgb, aCol.a); vM = aMat; vG = aMat.x; vF = flags; vS = iRot.z; gl_Position = uVP * vec4(p, 1.);
}`;
const MESH_F = HEAD + SHARED + LIGHT + `
in vec3 vP, vN, vL; in vec4 vC; flat in vec4 vM; in float vG; flat in int vF; flat in float vS; uniform vec3 uQuilt; uniform vec4 uHow; // window light, highlight, fade, flame
out vec4 o;
void main(){
  vec3 n = normalize(vN), v = normalize(uEye - vP); if ((vF & 16) > 0 && dot(n, v) < 0.) n = -n;
  vec3 b = vC.rgb; float glow = vM.z * 2., gloss = vG;
  if ((vF & 64) > 0) { b *= .86 + .3 * fract(vS * 7.3); b.r *= .92 + .22 * fract(vS * 3.1); }
  if (uQuilt.z > 0.) { // patchwork, with a pale hem
    float hem = min(vL.x - uQuilt.x, uQuilt.y - vL.x) + .02 * sin(vL.z * 14. + vL.y * 9.); if (hem < 0.) discard; vec2 q = vec2(vL.x, abs(vL.z) + max(0., 1. - vL.y)) * 4.6, i = floor(q), f = abs(fract(q) - .5); float k = mod(i.x + 2. * i.y, 4.);
    b = k < 1. ? vec3(.62, .1, .1) : k < 2. ? vec3(.85, .55, .1) : k < 3. ? vec3(.1, .25, .55) : vec3(.75, .72, .62); b *= 1. - .35 * smoothstep(.42, .5, max(f.x, f.y)); if (hem < .07) b = vec3(.8, .78, .7); gloss = .1; glow = .1;
  }
  vec3 c = lit(b, vM.y, gloss, (vF & 128) > 0 ? .3 : glow, n, vP, vC.a, (vF & 64) > 0 ? .8 : 1.);
  if ((vF & 64) > 0) c += b * uKeyC * pow(max(0., dot(-v, uKey)), 3.) * .5 * vC.a * (1. - uN.y * .7); // sun through leaves
  if ((vF & 32) > 0) c += ((vF & 128) > 0 ? vec3(2.6, 1.5, .55) * uHow.w : vec3(1.5, .82, .32) * uHow.x * (.75 + .5 * noise(vP.xy * .3).r) + inBarn(vP) * (uSkyC * .8 + uKeyC * .15));
  c += vec3(.25, .75, 1.) * uHow.y * pow(1. - max(0., dot(n, v)), 2.);
  o = vec4(show(haze(c, vP)), 1.);
}`;
const DEPTH_F = HEAD + `void main(){}`;

/** The colour of the ground. The grass uses it too, so its roots melt into the field. */
const LAND = `
uniform sampler2D uMap2;
vec3 landAt(vec2 xz, out float soil, out vec4 m, out vec4 m2){
  vec2 q = xz / uHalf * .5 + .5; m = texture(uMap, q); m2 = texture(uMap2, q); if (max(abs(q.x - .5), abs(q.y - .5)) > .498) { m = vec4(0, 0, 0, .5); m2 = vec4(1, 0, 0, 0); }
  vec4 a = noise(xz * .017), b = noise(xz * .11), c = noise(xz * .73);
  vec3 g = mix(vec3(.066, .135, .022), vec3(.15, .205, .04), a.r * .8 + b.g * .35); g = mix(g, vec3(.225, .215, .07), smoothstep(.55, .95, a.g + b.r * .3) * .55);
  g *= .66 + .5 * c.r;
  float rows = .5 + .5 * sin(xz.x * 5.2 + b.r * .5); vec3 crop = mix(vec3(.12, .073, .036), vec3(.185, .12, .065), c.g) * (.65 + .5 * rows);
  vec3 dirt = mix(vec3(.2, .142, .085), vec3(.315, .235, .15), b.r * .6 + c.g * .5);
  float edge = (b.g - .5) * .5 + (c.r - .5) * .35; float path = smoothstep(.35, .62, m.r + edge), crops = smoothstep(.4, .6, m.g + edge * .4), mud = smoothstep(.4, .65, m.b + edge);
  soil = max(max(path, crops), mud); g = mix(g, crop, crops); g = mix(g, dirt, path); return mix(g, vec3(.105, .075, .045) * (.8 + .4 * c.g), mud);
}`;
const LAND_V = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uVP; out vec3 vP, vN; void main(){ vP = aP; vN = aN; gl_Position = uVP * vec4(aP, 1.); }`;
const LAND_F = HEAD + SHARED + LIGHT + LAND + `
in vec3 vP, vN; out vec4 o;
void main(){
  float soil; vec4 m, m2; vec3 b = landAt(vP.xz, soil, m, m2), n = normalize(vN); float near = exp(-length(vP - uEye) * .05);
  vec4 q = noise(vP.xz * .9), r = noise(vP.xz * .9 + .004); n = normalize(n + vec3(q.r - r.r, 0, q.g - r.g) * (2.5 + 5. * soil) * near);
  b *= mix(1., .62 + .75 * noise(vP.xz * 3.3).r, near * (1. - soil * .6)); float barn = inBarn(vP); if (barn > .01) { float straw = noise(vP.xz * vec2(.31, .11)).g * .6 + noise(vP.zx * vec2(.9, .23) + .3).r * .4; b = mix(b, mix(vec3(.16, .105, .05), vec3(.42, .31, .13), smoothstep(.35, .75, straw)), barn); }
  float puddle = uW.z * smoothstep(.62, .7, noise(vP.xz * .045).b + soil * .16 - uW.w) * (1. - barn) * step(.3, soil);
  vec3 c = lit(b, 0., .12, 0., n, vP, m2.r, 1.);
  if (puddle > 0.) { vec3 v = normalize(uEye - vP), w = vec3((q.r - r.r) * uN.z * 2., 1, (q.g - r.g) * uN.z * 2.); w = normalize(w); float f = .06 + .94 * pow(1. - max(0., dot(w, v)), 4.); c = mix(c, mix(b * .15 * uSkyC, mix(uHor, uZen, reflect(-v, w).y), f), puddle * .7); }
  o = vec4(show(haze(c, vP)), 1.);
}`;

const GRASS_V = HEAD + SHARED + LAND + `
layout(location=0) in vec3 aP; layout(location=1) in vec4 iG; uniform mat4 uVP; uniform float uTile; uniform sampler2D uHeight; uniform vec3 uAhead;
out vec3 vP, vN, vB; out float vT, vO; flat out float vK;
float hAt(vec2 xz){ vec2 q = (xz / uHalf * .5 + .5) * 256. - .5; ivec2 i = ivec2(floor(q)); vec2 f = fract(q); ivec2 e = ivec2(255); return mix(mix(texelFetch(uHeight, clamp(i, ivec2(0), e), 0).r, texelFetch(uHeight, clamp(i + ivec2(1, 0), ivec2(0), e), 0).r, f.x), mix(texelFetch(uHeight, clamp(i + ivec2(0, 1), ivec2(0), e), 0).r, texelFetch(uHeight, clamp(i + ivec2(1), ivec2(0), e), 0).r, f.x), f.y); }
void main(){
  vec2 c = uAhead.xz, q = c + (fract(iG.xy - c / uTile + .5) - .5) * uTile; float soil; vec4 m, m2; vec3 b = landAt(q, soil, m, m2);
  float d = distance(q, uEye.xz), keep = (1. - smoothstep(.12, .4, soil)) * step(m2.b, .3) * (1. - smoothstep(uTile * .36, uTile * .5, distance(q, c))) * (1. - inBarn(vec3(q.x, 0., q.y)));
  float tall = mix(.16, .52, m.a) * (.6 + .8 * iG.w) * keep * mix(1., .55, uW.w), a = iG.z * 6.283, s = sin(a), k = cos(a); if (tall < .02) { gl_Position = vec4(2, 2, 2, 1); return; }
  bool flower = aP.z > .5; vK = 0.; float bloom = step(.3, fract(iG.w * 17.3)) * step(.35, m.a) * step(uW.w, .5);
  vec3 p = vec3(aP.x * k, aP.y, aP.x * s); if (flower) { if (bloom < .5) { gl_Position = vec4(2, 2, 2, 1); return; } vK = 1. + floor(fract(iG.w * 91.7) * 4.); if (aP.z > 1.5) vK = vK < 2.5 && vK > 1.5 ? 6. : 5.; p = vec3(aP.x, 1.06 + (aP.y) * .14, 0.); }
  float gust = noise(q * .013 - uW.x * .03).g; float bend = (sin(uW.x * 2.6 + q.x * .7 + q.y * .5 + iG.w * 3.) * .13 + gust * .55) * uW.y + (fract(iG.w * 5.7) - .5) * .5;
  float y = p.y * tall; vec3 w = flower ? vec3(p.x * .055 * (1. - uN.x * .5), y, 0.) : vec3(p.x, 0., p.z) * .019 * (1. + d * .075) + vec3(0, y, 0);
  if (flower) { vec3 r = normalize(cross(vec3(0, 1, 0), uEye - vec3(q.x, uEye.y, q.y))); w = r * aP.x * (.034 + .014 * iG.w) + vec3(0, tall * 1.04 + aP.y * (.034 + .014 * iG.w), 0); }
  float t2 = min(1.1, aP.y > 0. || flower ? (flower ? 1. : p.y) : 0.); w.xz += vec2(k * .3 + .85, s * .3 + .3) * bend * tall * t2 * t2;
  vP = vec3(q.x, hAt(q) - .02, q.y) + w; vN = normalize(vec3(k * .35, 1., s * .35)); vT = flower ? 1. : p.y; vB = b * (.85 + .4 * fract(iG.w * 31.)); vO = m2.r; gl_Position = uVP * vec4(vP, 1.);
}`;
const GRASS_F = HEAD + SHARED + LIGHT + `
in vec3 vP, vN, vB; in float vT, vO; flat in float vK; out vec4 o;
void main(){
  vec3 b = vB * mix(.74, 1.5, vT); b = mix(b, vec3(.8, .85, .92), uW.w * vT * .75); if (vK > .5) b = vK < 1.5 ? vec3(.86, .84, .78) : vK < 2.5 ? vec3(.8, .55, .04) : vK < 3.5 ? vec3(.62, .09, .07) : vK < 4.5 ? vec3(.33, .25, .66) : vK < 5.5 ? vec3(.75, .48, .05) : vec3(.28, .13, .03);
  vec3 v = normalize(uEye - vP); float sh = shadowAt(vP, vec3(0, 1, 0)) * (1. - .72 * cloudAt(vP.xz) * (1. - uN.x)), nl = max(0., dot(normalize(vN), uKey)) * .75 + .2;
  vec3 c = b * (uKeyC * sh * (nl + pow(max(0., dot(-v, uKey)), 4.) * 1.1 * vT) + uSkyC * (.45 + .5 * vT) * vO);
  for (int i = 1; i < 4; i++) { vec3 d = uL[i].xyz - vP; float q = dot(d, d), k = max(0., 1. - q / (uL[i].w * uL[i].w)); c += b * uLC[i] * k * k / (1. + q * .16) * .7; }
  o = vec4(show(haze(c, vP)), 1.);
}`;

const SKY_F = `
uniform vec3 uMoon; uniform float uBow;
vec3 skyAt(vec3 d, bool full){
  float h = max(d.y, 0.); vec3 c = mix(uHor, uZen, pow(smoothstep(0., .72, h), .62)); float s = max(0., dot(d, uSun)), low = 1. - smoothstep(-.12, .5, uSun.y), day = 1. - uN.x, clear = 1. - uN.y * .85;
  c += (vec3(1.5, .55, .16) * pow(s, 5.) * low * .55 + vec3(1.3, 1.05, .7) * (pow(s, 60.) * .35 + pow(s, 9.) * .1)) * clear * smoothstep(-.22, .02, uSun.y);
  c += vec3(6., 5.2, 3.8) * smoothstep(.99935, .99965, s) * clear * step(-.05, uSun.y);
  float mo = dot(d, uMoon); if (uMoon.y > -.1) { vec3 a = normalize(cross(uMoon, vec3(0, 1, 0))), b = cross(a, uMoon); vec2 q = vec2(dot(d, a), dot(d, b)) / .034; float r = length(q); if (mo > 0. && r < 1.) { float z = sqrt(1. - r * r), ph = smoothstep(-.12, .25, dot(vec3(q, z), normalize(vec3(-.65, .25, .7)))); vec4 n = noise(q * .11 + .3); c = mix(c, vec3(1.25, 1.2, 1.05) * (.62 + .5 * smoothstep(.3, .7, n.g)) * (.08 + ph) , smoothstep(1., .94, r) * uN.x * (1. - uN.y * .8)); } c += vec3(.16, .2, .3) * pow(max(0., mo), 90.) * uN.x * clear; }
  if (!full) return c;
  if (uN.x > .02) { vec3 q = d * 95.; vec3 i = floor(q), f = fract(q) - .5; float r = fract(sin(dot(i, vec3(12.99, 78.2, 37.7))) * 43758.5), t = .6 + .4 * sin(uN.w * 2. + r * 90.); c += vec3(.85, .92, 1.) * step(.972, r) * smoothstep(.3, 0., length(f - (fract(r * vec3(71., 113., 57.)) - .5) * .5)) * t * (.5 + 2. * fract(r * 517.)) * uN.x * clear * smoothstep(.02, .25, d.y); }
  if (uBow > .01) { float a = acos(clamp(dot(d, -uSun), -1., 1.)) * 57.3, k = (a - 39.) / 5.; if (k > 0. && k < 1.) c += clamp(vec3(smoothstep(.45, .85, k), 1. - abs(k - .52) * 3.2, smoothstep(.55, .15, k)) , 0., 1.) * vec3(1., .85, 1.) * uBow * .42 * sin(k * 3.1416) * smoothstep(-.02, .12, d.y); }
  if (d.y > .015) { vec2 q = d.xz / (d.y + .13); vec2 u = q * .062 + uW.x * vec2(.0022, .0009); vec4 a = noise(u), b = noise(u * 3.1 + .37); float n = a.r + b.g * .42 + noise(u * 9.).r * .13, cut = 1.06 - uN.y * .56, k = smoothstep(cut, cut + .3, n) * smoothstep(.015, .16, d.y);
    float m = noise(u + normalize(uSun.xz + .001) * .018).r + noise((u + normalize(uSun.xz + .001) * .018) * 3.1 + .37).g * .42, shade = clamp(.62 + (n - m) * 1.9, 0., 1.3);
    vec3 lightC = mix(vec3(.05, .065, .11), mix(vec3(1.35, .66, .42), vec3(1.28, 1.24, 1.2), smoothstep(0., .4, uSun.y)), day), darkC = mix(vec3(.025, .035, .07), mix(vec3(.4, .33, .45), vec3(.52, .6, .72), smoothstep(0., .4, uSun.y)), day);
    lightC = mix(lightC, vec3(.55, .6, .66) * (.1 + .9 * day), uN.z * .8); darkC = mix(darkC, vec3(.27, .31, .37) * (.12 + .88 * day), uN.z * .8);
    c = mix(c, mix(darkC, lightC, shade) + vec3(1.2, .8, .5) * pow(s, 14.) * .5 * (1. - k * .6) * clear, k * .94); }
  return mix(uHor, c, smoothstep(-.02, .1, d.y));
}`;
const FULL_V = HEAD + `out vec2 vQ; void main(){ vQ = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(vQ, .99999, 1.); }`;
const DOME_F = HEAD + SHARED + LIGHT + SKY_F + `in vec2 vQ; uniform mat4 uInv; out vec4 o; void main(){ vec4 a = uInv * vec4(vQ, 1., 1.); vec3 c = skyAt(normalize(a.xyz / a.w - uEye), true); o = vec4(show(c) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255., 1.); }`;

const WATER_F = HEAD + SHARED + LIGHT + SKY_F + `
in vec3 vP, vN; out vec4 o; uniform vec4 uRing[6]; // ducks: x, z, how strong, heading
float rings(vec2 p, float cell, float t){ vec2 q = p / cell, i = floor(q); float h = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), k = fract(t + h); vec2 c = .3 + .4 * fract(h * vec2(17.3, 91.7)); float d = distance(fract(q), c); return sin(clamp((d - k * .3) * 60., -3.14, 3.14)) * (1. - k) * smoothstep(.32, .2, d); }
void main(){
  vec2 p = vP.xz; float t = uN.w, r = 0.; vec2 g = vec2(0); float w = .35 + uW.y * .9;
  for (int i = 0; i < 2; i++) { float f = i == 0 ? .055 : .19; vec2 u = p * f + (i == 0 ? vec2(t * .008, t * .005) : vec2(-t * .013, t * .017)); vec4 a = noise(u), b = noise(u + vec2(.006, 0)), c = noise(u + vec2(0, .006)); g += vec2(a.r - b.r, a.r - c.r) * w * (i == 0 ? .5 : .3); }
  for (int i = 0; i < 6; i++) { vec2 d = p - uRing[i].xy; float l = length(d); g += d / (l + .01) * sin(l * 13. - t * 7.) * exp(-l * 1.5) * uRing[i].z * .12; }
  if (uN.z > .02) { float e = .02; float a = rings(p, .6, t * 1.3) + rings(p + 3.7, .43, t * 1.7), b = rings(p + vec2(e, 0), .6, t * 1.3) + rings(p + 3.7 + vec2(e, 0), .43, t * 1.7), c = rings(p + vec2(0, e), .6, t * 1.3) + rings(p + 3.7 + vec2(0, e), .43, t * 1.7); g += vec2(a - b, a - c) * uN.z * .9; }
  vec3 n = normalize(vec3(g.x, 1., g.y)), v = normalize(uEye - vP), d = reflect(-v, n); d.y = abs(d.y); float f = .03 + .97 * pow(1. - max(0., dot(n, v)), 5.);
  vec3 s = skyAt(d, false); float bank = .1 + .09 * noise(vec2(atan(d.x, d.z) * .8, .3)).r; s = mix(vec3(.035, .06, .02) * (uSkyC * 1.2 + uKeyC * .35), s, smoothstep(bank - .03, bank + .05, d.y));
  float sh = shadowAt(vP, vec3(0, 1, 0)), depth = smoothstep(0., .8, vN.x); vec3 deep = mix(vec3(.12, .11, .055), vec3(.018, .05, .05), depth) * (uSkyC + uKeyC * .5 * max(0., uKey.y) * sh);
  vec3 c = mix(deep, s, clamp(f * 1.15 + .06, 0., 1.)); c += uKeyC * pow(max(0., dot(n, normalize(uKey + v))), 420.) * 7. * sh * (1. - uN.y * .8);
  for (int i = 1; i < 4; i++) { vec3 L = normalize(uL[i].xyz - vP); c += uLC[i] * pow(max(0., dot(n, normalize(L + v))), 160.) * .8; }
  c = mix(c, vec3(.75, .82, .9) * (uSkyC * .9 + uKeyC * .5 * sh), uW.w * .55 * smoothstep(.35, .7, noise(p * .06).r + uW.w * .3)); // thin ice in snow
  o = vec4(show(haze(c, vP)), 1.);
}`;

const DROP_V = HEAD + SHARED + `
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iD; uniform mat4 uVP; uniform float uSnowing; out vec2 vQ; out float vA;
void main(){
  vec3 box = vec3(22., 13., 22.); float t = uN.w; vec3 wind = vec3(1.6 + 3.5 * uW.y, 0., .6); vec3 q;
  if (uSnowing > .5) { q = iD.xyz + vec3(wind.x * .35 * t + sin(t * .9 + iD.w * 40.) * .5, -t * (.9 + iD.w * .6), wind.z * .3 * t + cos(t * .7 + iD.w * 30.) * .5) / box; } else q = iD.xyz + vec3(wind.x * t, -t * (11. + 3. * iD.w), wind.z * t) / box;
  vec3 p = uEye + (fract(q - uEye / box + .5) - .5) * box; if (inBarn(p) > .02 || p.y < -.6) { gl_Position = vec4(2, 2, 2, 1); return; }
  vec3 v = normalize(uEye - p), a = uSnowing > .5 ? vec3(0, 1, 0) : normalize(vec3(wind.x * .09, -1., wind.z * .09)), r = normalize(cross(a, v)), u = uSnowing > .5 ? cross(v, r) : a; vec2 s = uSnowing > .5 ? vec2(.017 + .014 * iD.w) : vec2(.005, .26);
  vQ = aQ; vA = smoothstep(.4, 1.6, distance(p, uEye)); gl_Position = uVP * vec4(p + r * aQ.x * s.x + u * aQ.y * s.y, 1.);
}`;
const DROP_F = HEAD + SHARED + LIGHT + `in vec2 vQ; in float vA; uniform float uSnowing, uMuch; out vec4 o; void main(){ float a = uSnowing > .5 ? smoothstep(1., .2, length(vQ)) * .9 : (1. - abs(vQ.x)) * (1. - vQ.y * vQ.y) * .34; o = vec4(show(uSnowing > .5 ? uSkyC * 1.5 + uKeyC * .3 : uSkyC * 1.5 + .05), a * vA * uMuch); }`;
const FLY_V = HEAD + SHARED + `layout(location=0) in vec2 aQ; layout(location=1) in vec4 iD; uniform mat4 uVP; uniform vec3 uRight, uUp; out vec2 vQ; out float vA; void main(){ float t = uN.w; vec3 p = iD.xyz + vec3(sin(t * .5 + iD.w * 60.), .5 * sin(t * .8 + iD.w * 90.), cos(t * .43 + iD.w * 30.)) * 1.1; vA = pow(max(0., sin(t * (1. + iD.w) + iD.w * 100.)), 3.); vQ = aQ; gl_Position = uVP * vec4(p + (uRight * aQ.x + uUp * aQ.y) * .13, 1.); }`;
const FLY_F = HEAD + `in vec2 vQ; in float vA; uniform float uMuch; out vec4 o; void main(){ float r = length(vQ); float a = (smoothstep(.22, .05, r) + pow(max(0., 1. - r), 3.) * .5) * vA * uMuch; o = vec4(vec3(1., .92, .38) * a, a * .2); }`;

// ── Small mathematics ────────────────────────────────────────────────────────

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), unit = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
const look = (e, t, up = [0, 1, 0]) => { const f = unit(sub(t, e)), r = unit(cross(f, up)), u = cross(r, f); return { m: new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, e), -dot(u, e), dot(f, e), 1]), f, r, u }; };
const lens = (fov, asp, n, f) => { const k = 1 / Math.tan(fov / 2); return new Float32Array([k / asp, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]); };
const flat = (w, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / w, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
function inverse(m) {
  const o = new Float32Array(16), [a, b, c, d, e, f, g, h, i, j, k, l, p, q, r, s] = m, A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g, G = i * q - j * p, H = i * r - k * p, I = i * s - l * p, J = j * r - k * q, K = j * s - l * q, L = k * s - l * r, T = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
  o.set([(f * L - g * K + h * J) * T, (c * K - b * L - d * J) * T, (q * F - r * E + s * D) * T, (k * E - j * F - l * D) * T, (g * I - e * L - h * H) * T, (a * L - c * I + d * H) * T, (r * C - p * F - s * B) * T, (i * F - k * C + l * B) * T, (e * K - f * I + h * G) * T, (b * I - a * K - d * G) * T, (p * E - q * C + s * A) * T, (j * C - i * E - l * A) * T, (f * H - e * J - g * G) * T, (a * J - b * H + c * G) * T, (q * B - p * D - r * A) * T, (i * D - j * B + k * A) * T]); return o;
}
export const turn = (axis, a, [x, y, z] = [0, 0, 0]) => { // turns about an axis (0 x, 1 y, 2 z) through a point
  const c = Math.cos(a), s = Math.sin(a), R = axis === 0 ? [1, 0, 0, 0, c, s, 0, -s, c] : axis === 1 ? [c, 0, -s, 0, 1, 0, s, 0, c] : [c, s, 0, -s, c, 0, 0, 0, 1];
  return new Float32Array([R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, x - (R[0] * x + R[3] * y + R[6] * z), y - (R[1] * x + R[4] * y + R[7] * z), z - (R[2] * x + R[5] * y + R[8] * z), 1]);
};
export const dice = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const STILL = turn(1, 0);

/** Clouds, soil, gusts: smooth noise that repeats, four kinds at once. */
function noiseTexture(size = 256) {
  const out = new Uint8Array(size * size * 4), r = dice(77);
  for (let ch = 0; ch < 4; ch++) {
    const sum = new Float32Array(size * size); let amp = 1, all = 0;
    for (let f = ch === 3 ? 32 : ch === 2 ? 8 : 4; f <= 128; f *= 2) { const g = Float32Array.from({ length: f * f }, r), k = f / size; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const u = x * k, v = y * k, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), I = (i + 1) % f, J = (j + 1) % f; sum[y * size + x] += amp * ((g[j * f + i] * (1 - s) + g[j * f + I] * s) * (1 - t) + (g[J * f + i] * (1 - s) + g[J * f + I] * s) * t); } all += amp; amp *= 0.5; }
    let lo = 9, hi = -9; for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < sum.length; i++) out[i * 4 + ch] = ((sum[i] - lo) / (hi - lo)) * 255;
  }
  return out;
}

/** Fetches a scene's zipped meshes. `on(share)` hears how much has come. */
export async function loadMeshes(url, on) {
  const r = await fetch(url); if (!r.ok) throw new Error(`The scene did not load (${r.status}).`);
  const all = +r.headers.get('content-length') || 3.8e6, parts = []; let n = 0;
  for (const from = r.body.getReader(); ;) { const { done, value } = await from.read(); if (done) break; parts.push(value); n += value.length; on?.(Math.min(1, n / all)); }
  return unzip(await new Blob(parts).arrayBuffer());
}
/** Unzips a scene file, unless the server already has. */
export const unzip = async (buf) => { const b = new Uint8Array(buf, 0, 2); return b[0] === 0x1f && b[1] === 0x8b ? new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : buf; };

/** Reads a file made by scripts/living-scene.mjs. */
export function readMeshes(buf) {
  const n = new DataView(buf).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), s = 4 + n;
  for (const m of Object.values(list)) {
    const F = Math.max(...Object.values(m.clips).map(c => c.at + c.frames)), N = m.nv; m.base = new Uint8Array(buf, s + m.base, N * 8); const out = new Int16Array(N * 4 * F), b8 = new Int8Array(out.buffer);
    // Stored as steps from the moment before, coordinate by coordinate, which zips far smaller.
    let o = 0; const wide = new Int16Array(buf.slice(s + m.first, s + m.first + N * 6)), last = Int32Array.from(wide), ln = new Int32Array(N * 2);
    const step = new Int16Array(buf.slice(s + m.steps, s + m.steps + N * 3 * (F - 1) * 2));
    const nn = new Int8Array(buf, s + m.poses, N * 2 * F);
    for (let f = 0; f < F; f++) { for (let c = 0; c < 3; c++) for (let i = 0; i < N; i++) { const k = c * N + i; if (f) last[k] += step[o++]; out[(f * N + i) * 4 + c] = last[k] * m.fine; } for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) { const k = c * N + i; ln[k] = (ln[k] + nn[f * N * 2 + k]) << 24 >> 24; b8[(f * N + i) * 8 + 6 + c] = ln[k]; } }
    m.poses = out; m.lods = m.lods.map(l => new (m.wide ? Uint32Array : Uint16Array)(buf, s + l.at, l.n));
  }
  return list;
}

// ── The engine ───────────────────────────────────────────────────────────────

export class Stage {
  constructor(canvas, { half = 64 } = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This device cannot draw the scene (it has no WebGL 2).');
    this.canvas = canvas; this.half = half; this.sets = []; this.agents = []; this.quality = 1; this.stats = { draws: 0, tris: 0 };
    const build = (v, f) => { const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([k, s]) => { const q = gl.createShader(k); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); return [q, s]; }); return { p, parts, u: null }; };
    this.P = { mesh: build(MESH_V, MESH_F), depth: build(MESH_V, DEPTH_F), land: build(LAND_V, LAND_F), grass: build(GRASS_V, GRASS_F), dome: build(FULL_V, DOME_F), water: build(LAND_V, WATER_F), drop: build(DROP_V, DROP_F), fly: build(FLY_V, FLY_F) };
    for (const q of Object.values(this.P)) gl.linkProgram(q.p);
    for (const [name, q] of Object.entries(this.P)) {
      if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(q.p)} ${q.parts.map(([s]) => gl.getShaderInfoLog(s)).join(' ')}`);
      q.u = {}; for (let i = 0; i < gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(q.p, i).name.replace('[0]', ''); q.u[n] = gl.getUniformLocation(q.p, n); }
    }
    this.noise = this.texture(noiseTexture(), 256, 256, { mips: true });
    this.shadows = [2048, 1024].map(size => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); return { t, f, size, m: STILL, age: 99 }; });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.inst = gl.createBuffer(); this.quad = this.buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    this.empty = gl.createVertexArray(); this.vao = gl.createVertexArray();
  }
  buffer(data, kind = this.gl.ARRAY_BUFFER) { const { gl } = this, b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; }
  texture(data, w, h, { mips = false, float = false } = {}) { const { gl } = this, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, w, h, 0, gl.RED, gl.FLOAT, data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); if (mips) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, float ? gl.NEAREST : mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, float ? gl.NEAREST : gl.LINEAR); if (!mips) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } return t; }
  meshes(list) { this.M = {}; for (const [k, m] of Object.entries(list)) { let r = 0; for (let i = 0; i < m.nv * 4; i += 4) r = Math.max(r, Math.hypot(m.poses[i], m.poses[i + 1], m.poses[i + 2])); this.M[k] = { ...m, r: (r / 32767) * m.scale, base: this.buffer(m.base), poses: this.buffer(m.poses), lods: m.lods.map(l => ({ n: l.length, b: this.buffer(l, this.gl.ELEMENT_ARRAY_BUFFER) })) }; } }
  /** The ground. `height(x, z)` and `map(x, z)` → eight shares: path, crops, mud, tall grass; open sky, -, no grass, -. */
  land(height, map, far = 230, n = 150) {
    const { half } = this, line = Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return far * Math.sign(u) * Math.abs(u) ** 1.7; }), v = new Float32Array((n + 1) ** 2 * 6), idx = new Uint32Array(n * n * 6);
    line.forEach((z, j) => line.forEach((x, i) => { const e = 0.3, h = height(x, z), q = unit([height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)]); v.set([x, h, z, ...q], (j * (n + 1) + i) * 6); }));
    let o = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.set([a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2], o); o += 6; }
    this.ground = { v: this.buffer(v), i: this.buffer(idx, this.gl.ELEMENT_ARRAY_BUFFER), n: idx.length };
    const S = 512, a = new Uint8Array(S * S * 4), b = new Uint8Array(S * S * 4), H = new Float32Array(256 * 256);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const m = map(((i + 0.5) / S * 2 - 1) * half, ((j + 0.5) / S * 2 - 1) * half), k = (j * S + i) * 4; for (let c = 0; c < 4; c++) { a[k + c] = clamp(m[c]) * 255; b[k + c] = clamp(m[4 + c]) * 255; } }
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) H[j * 256 + i] = height(((i + 0.5) / 256 * 2 - 1) * half, ((j + 0.5) / 256 * 2 - 1) * half);
    this.map = this.texture(a, S, S); this.map2 = this.texture(b, S, S); this.heights = this.texture(H, 256, 256, { float: true });
    // A tuft is four blades. Flowers stand among them.
    const t = [], r = dice(5); for (let k = 0; k < 4; k++) { const x = (r() - 0.5) * 9, l = (r() - 0.5) * 3, h = 0.6 + 0.4 * r(); t.push(x - 0.5, 0, 0, x + 0.5, 0, 0, x + l * 0.4 - 0.36, h * 0.6, 0, x + 0.5, 0, 0, x + l * 0.4 + 0.36, h * 0.6, 0, x + l * 0.4 - 0.36, h * 0.6, 0, x + l * 0.4 - 0.36, h * 0.6, 0, x + l * 0.4 + 0.36, h * 0.6, 0, x + l, h, 0); }
    const blades = t.length / 3; for (let k = 0; k < 7; k++) { const P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r, 1], A = (k / 7) * 6.283; t.push(0, 0, 1, ...P(A - 0.36, 0.72), ...P(A, 1), 0, 0, 1, ...P(A, 1), ...P(A + 0.36, 0.72)); } for (let k = 0; k < 5; k++) { const P = (a) => [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 2], A = (k / 5) * 6.283; t.push(0, 0, 2, ...P(A), ...P(A + 1.257)); } // petals, then the middle
    this.tuft = { b: this.buffer(new Float32Array(t)), n: blades, all: t.length / 3, max: 16000 }; this.tufts = this.buffer(Float32Array.from({ length: this.tuft.max * 4 }, r)); this.drops = this.buffer(Float32Array.from({ length: 5000 * 4 }, r));
  }
  /** Still water with its edge at `ring(angle)` metres from [x, y, z]. */
  water([x, y, z], ring) { const v = [], N = 64, R = 10; for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) for (const [p, q] of [[j, i], [j + 1, i], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j, i + 1]]) { const a = (q / N) * 2 * Math.PI, k = p / R, r = ring(a) * k; v.push(x + r * Math.cos(a), y, z + r * Math.sin(a), (1 - k) * 2.2, 0, 0); } this.pool = { b: this.buffer(new Float32Array(v)), n: v.length / 6 }; }
  /** Many of one mesh, each [x, y, z, scale, turn, lean, seed]. `near`: how close the fuller one is used. */
  scatter(mesh, places, { near = 24, cast = true, far = 1e9, window = 0, flame = false, nodes } = {}) { const s = { mesh, places, near, cast, far, window, flame, nodes: nodes ?? [STILL, STILL, STILL] }; this.sets.push(s); return s; }
  flies(places) { this.fly = { b: this.buffer(new Float32Array(places.flat())), n: places.length }; }

  use(name) { const { gl } = this, q = this.P[name]; gl.useProgram(q.p); this.stats.draws++; return q.u; }
  attr(i, n, type, norm, stride, at, each = 0) { const { gl } = this; gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, stride, at); gl.vertexAttribDivisor(i, each); }
  common(u, w) {
    const { gl } = this; gl.uniform3fv(u.uEye, w.eye); gl.uniform3fv(u.uKey, w.key); gl.uniform3fv(u.uKeyC, w.keyC); gl.uniform3fv(u.uSkyC, w.skyC); gl.uniform3fv(u.uGroundC, w.groundC); gl.uniform3fv(u.uZen, w.zen); gl.uniform3fv(u.uHor, w.hor); gl.uniform3fv(u.uSun, w.sun); gl.uniform4f(u.uW, w.windTime, w.wind, w.wet, w.snow); gl.uniform4f(u.uN, w.night, w.cloud, w.rain, w.t); gl.uniform1f(u.uHalf, this.half); gl.uniform4fv(u.uBarn, w.barn);
    if (u.uFog !== undefined) gl.uniform1f(u.uFog, w.fog); if (u.uL) { gl.uniform4fv(u.uL, w.lamps); gl.uniform3fv(u.uLC, w.lampC); gl.uniformMatrix4fv(u.uMA, false, this.shadows[0].m); gl.uniformMatrix4fv(u.uMB, false, this.shadows[1].m); }
    for (const [i, [n, t]] of [['uNoise', this.noise], ['uMap', this.map], ['uMap2', this.map2], ['uHeight', this.heights], ['uShA', this.shadows[0].t], ['uShB', this.shadows[1].t]].entries()) if (u[n]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], i); }
    if (u.uMoon) { gl.uniform3fv(u.uMoon, w.moon); gl.uniform1f(u.uBow, w.bow); }
  }
  /** Draws `count` of a mesh. `pose`: { a: [clip, phase], b: [clip, phase], k }. */
  put(u, m, lod, count, pose, nodes) {
    const { gl } = this, L = m.lods[Math.min(lod, m.lods.length - 1)], S = m.nv * 8; if (!L.n) return;
    const at = ([clip, ph]) => { const c = m.clips[clip] ?? m.clips.move ?? m.clips.still, x = (((ph % 1) + 1) % 1) * c.frames, i = Math.floor(x) % c.frames; return [(c.at + i) * S, (c.at + (i + 1) % c.frames) * S, x - Math.floor(x)]; };
    const A = at(pose.a), B = pose.k > 0 ? at(pose.b) : A;
    gl.bindBuffer(gl.ARRAY_BUFFER, m.base); this.attr(0, 4, gl.UNSIGNED_BYTE, true, 8, 0); this.attr(1, 4, gl.UNSIGNED_BYTE, true, 8, 4); gl.bindBuffer(gl.ARRAY_BUFFER, m.poses);
    [A[0], A[1], B[0], B[1]].forEach((o, i) => { this.attr(2 + i * 2, 3, gl.SHORT, true, 8, o); this.attr(3 + i * 2, 2, gl.BYTE, true, 8, o + 6); });
    gl.uniform3f(u.uMix, A[2], B[2], pose.k); gl.uniform1f(u.uScale, m.scale); gl.uniformMatrix4fv(u.uNode, false, nodes ?? this.none);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, L.b); gl.drawElementsInstanced(gl.TRIANGLES, L.n, m.wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0, count); this.stats.draws++; this.stats.tris += (L.n / 3) * count;
  }
  none = new Float32Array([...STILL, ...STILL, ...STILL]);
  all(u, seen, { lod, shadow, small = true }, w) {
    const { gl } = this, data = [], jobs = [];
    for (const s of this.sets) {
      if (shadow && !s.cast || !small && !s.big) continue; const m = this.M[s.mesh], groups = [[], []];
      for (const p of s.places) { const r = m.r * p[3], d = Math.hypot(p[0] - w.eye[0], p[2] - w.eye[2]); if (d - r > s.far * (shadow ? 0.7 : 1) || !seen([p[0], p[1] + r * 0.4, p[2]], r * 1.1)) continue; groups[lod ?? (d - r * 0.5 < s.near * this.quality ? 0 : 1)].push(p); }
      groups.forEach((g, l) => { if (g.length) { jobs.push({ m, l, n: g.length, at: data.length, s, pose: { a: ['still', 0], k: 0 } }); for (const p of g) data.push(p[0], p[1], p[2], p[3], p[4] ?? 0, p[5] ?? 0, p[6] ?? 0.5); } });
    }
    if (small) for (const g of this.agents) { const m = this.M[g.mesh], r = m.r * g.scale, d = Math.hypot(g.x - w.eye[0], g.z - w.eye[2]); if (g.hidden || d > g.far || !seen([g.x, g.y + r * 0.5, g.z], r * 1.15)) continue; jobs.push({ m, l: lod ?? (d < (g.near ?? 9) * this.quality ? 0 : 1), n: 1, at: data.length, s: g, pose: g.pose }); data.push(g.x, g.y, g.z, g.scale, g.yaw, g.lean ?? 0, g.seed ?? 0.5); }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STREAM_DRAW);
    for (const j of jobs) { gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); this.attr(10, 4, gl.FLOAT, false, 28, j.at * 4, 1); this.attr(11, 3, gl.FLOAT, false, 28, j.at * 4 + 16, 1); if (u.uHow) gl.uniform4f(u.uHow, (j.s.window ?? 0) * w.lamp, j.s.glow ?? 0, 0, 0.25 + w.lamp * (0.92 + 0.08 * Math.sin(w.t * 9))); const nodes = j.s.nodes && (j.s.flatNodes ??= new Float32Array(48), j.s.nodes.forEach((q, i) => j.s.flatNodes.set(q, (i) * 16)), j.s.flatNodes); this.put(u, j.m, j.l, j.n, j.pose, nodes);
      if (j.s.quilt && u.uHow) { gl.uniform3fv(u.uQuilt, j.s.quilt); this.put(u, j.m, j.l, j.n, j.pose, nodes); gl.uniform3f(u.uQuilt, 0, 0, 0); } }
    for (let i = 0; i < 12; i++) gl.vertexAttribDivisor(i, 0);
  }
  cast(i, w, center, wide) {
    const { gl } = this, S = this.shadows[i], up = Math.abs(w.key[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0], E = look([0, 0, 0], w.key.map(v => -v), up), t = (2 * wide) / S.size, a = Math.round(dot(center, E.r) / t) * t, b = Math.round(dot(center, E.u) / t) * t, d = dot(center, E.f), c = [0, 1, 2].map(k => E.r[k] * a + E.u[k] * b + E.f[k] * d);
    const V = look(c.map((v, k) => v - E.f[k] * 90), c, up); S.m = mul(flat(wide, 1, 190), V.m);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.viewport(0, 0, S.size, S.size); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 2.5); const u = this.use('depth'); this.common(u, w); gl.uniformMatrix4fv(u.uVP, false, S.m);
    const seen = (p, r) => { const x = Math.abs(S.m[0] * p[0] + S.m[4] * p[1] + S.m[8] * p[2] + S.m[12]), y = Math.abs(S.m[1] * p[0] + S.m[5] * p[1] + S.m[9] * p[2] + S.m[13]), k = 1 + r / wide; return x < k && y < k; };
    this.all(u, seen, { lod: i ? 1 : undefined, shadow: true, small: !i }, w); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  frame(w, cam) {
    const { gl, canvas } = this; this.stats = { draws: 0, tris: 0 }; const asp = canvas.width / canvas.height, V = look(cam.eye, cam.to), VP = this.vp = mul(lens(cam.fov, asp, 0.12, 520), V.m); w.eye = cam.eye; this.view = V;
    gl.bindVertexArray(this.vao); for (let i = 0; i < 12; i++) gl.enableVertexAttribArray(i); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    const ahead = cam.eye.map((v, i) => v + V.f[i] * (i === 1 ? 0 : 13)); ahead[1] = 0; this.cast(0, w, ahead, 19);
    const far = this.shadows[1]; if (++far.age > 12 || !far.key || dot(far.key, w.key) < 0.99995) { far.age = 0; far.key = [...w.key]; this.cast(1, w, [0, 0, 0], 78); }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const planes = [[3, 1], [3, -1], [7, 1], [7, -1]].map(([, s], k) => { const r = k < 2 ? 0 : 1, p = [0, 1, 2, 3].map(c => VP[c * 4 + 3] + s * VP[c * 4 + r]), l = Math.hypot(p[0], p[1], p[2]); return p.map(v => v / l); }), seen = (p, r) => planes.every(q => q[0] * p[0] + q[1] * p[1] + q[2] * p[2] + q[3] > -r) && dot(sub(p, cam.eye), V.f) > -r;
    let u = this.use('mesh'); this.common(u, w); gl.uniformMatrix4fv(u.uVP, false, VP); this.all(u, seen, {}, w);
    for (let i = 2; i < 12; i++) gl.disableVertexAttribArray(i);
    u = this.use('land'); this.common(u, w); gl.uniformMatrix4fv(u.uVP, false, VP); gl.bindBuffer(gl.ARRAY_BUFFER, this.ground.v); this.attr(0, 3, gl.FLOAT, false, 24, 0); this.attr(1, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ground.i); gl.drawElements(gl.TRIANGLES, this.ground.n, gl.UNSIGNED_INT, 0); this.stats.tris += this.ground.n / 3;
    if (this.pool) { u = this.use('water'); this.common(u, w); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform4fv(u.uRing, w.rings); gl.bindBuffer(gl.ARRAY_BUFFER, this.pool.b); this.attr(0, 3, gl.FLOAT, false, 24, 0); this.attr(1, 3, gl.FLOAT, false, 24, 12); gl.drawArrays(gl.TRIANGLES, 0, this.pool.n); }
    u = this.use('grass'); this.common(u, w); gl.uniformMatrix4fv(u.uVP, false, VP); const tile = 34, n = Math.round(this.tuft.max * clamp(this.quality, 0.25, 1)); gl.uniform1f(u.uTile, tile); gl.uniform3f(u.uAhead, cam.eye[0] + V.f[0] * tile * 0.36, 0, cam.eye[2] + V.f[2] * tile * 0.36); gl.bindBuffer(gl.ARRAY_BUFFER, this.tuft.b); this.attr(0, 3, gl.FLOAT, false, 12, 0); gl.bindBuffer(gl.ARRAY_BUFFER, this.tufts); this.attr(1, 4, gl.FLOAT, false, 16, 0, 1); gl.drawArraysInstanced(gl.TRIANGLES, 0, this.tuft.n, n); this.attr(1, 4, gl.FLOAT, false, 16, 0, 1); gl.drawArraysInstanced(gl.TRIANGLES, this.tuft.n, this.tuft.all - this.tuft.n, 2600); this.stats.tris += (this.tuft.n / 3) * n + 2600 * 19; gl.vertexAttribDivisor(1, 0);
    gl.depthFunc(gl.LEQUAL); u = this.use('dome'); this.common(u, w); gl.uniformMatrix4fv(u.uInv, false, inverse(VP)); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(this.vao);
    gl.enable(gl.BLEND); gl.depthMask(false);
    const quads = (b, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); this.attr(0, 2, gl.FLOAT, false, 8, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); this.attr(1, 4, gl.FLOAT, false, 16, 0, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.vertexAttribDivisor(1, 0); };
    if (this.fly && w.flies > 0.01) { gl.blendFunc(gl.ONE, gl.ONE); u = this.use('fly'); this.common(u, w); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uRight, V.r); gl.uniform3fv(u.uUp, V.u); gl.uniform1f(u.uMuch, w.flies); quads(this.fly.b, this.fly.n); }
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const [k, much] of [[0, w.rain], [1, w.flakes]]) if (much > 0.01) { u = this.use('drop'); this.common(u, w); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1f(u.uSnowing, k); gl.uniform1f(u.uMuch, much); quads(this.drops, Math.round((k ? 4600 : 3200) * clamp(this.quality, 0.4, 1))); }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  /** Where a spot in the scene is on the screen, 0 to 1, and how far away. */
  onScreen(p) { const m = this.vp, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return w > 0 ? [x / w * 0.5 + 0.5, 0.5 - y / w * 0.5, w] : null; }
}
