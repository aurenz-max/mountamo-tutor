/**
 * Draws a living animal on a canvas, many times a second. The skin made by scripts/live-animal-bake.mjs is carried by the bones
 * (rig.js), lit by the same lamp, sky and blue edge light as the drawn library (qa/drawings/kit/light.mjs), and covered in fur
 * that is grown in thin layers. WebGL 2, no library, no network.
 */
import { carry, invert, cross3, dot3, sub3, unit3 } from './rig.js';

const KEY = unit3([-0.5, 0.88, 0.62]), HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DShadow;\n';
const LIGHT = `
const vec3 KEY=vec3(${KEY.map(v => v.toFixed(5))}),RIM=vec3(.7785,.3406,-.5352);
uniform vec3 uEye;uniform mat4 uLamp;uniform sampler2DShadow uShade;uniform float uSoft;
float lit(vec3 p,vec3 n,float push){vec4 q=uLamp*vec4(p+n*push,1.);vec3 c=q.xyz*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.)return 1.;float s=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)s+=texture(uShade,vec3(c.xy+vec2(i,j)*uSoft,c.z-.0022));return s/9.;}
vec3 room(vec3 r){float h=r.y,b=h<0.?smoothstep(-.6,0.,h)*.35:.62-.3*smoothstep(0.,.9,h),l=smoothstep(.3,.46,h)*(1.-smoothstep(.72,.9,h))*smoothstep(-.9,.2,-r.x+.5*r.z)*1.9;return vec3(b*.8+l,b*.92+l,b*1.12+l*1.02);}
vec3 shade(vec3 c,vec3 p,vec3 n,float gloss,float L,float open){
 vec3 v=normalize(uEye-p);float nv=max(.02,dot(n,v)),nl=max(0.,dot(n,KEY)),up=n.y*.5+.5;vec3 h=normalize(KEY+v);
 float sh=pow(max(0.,dot(n,h)),4.+900.*pow(gloss,4.))*(.04+gloss*gloss*3.4)*nl*L,f=.04+.96*pow(1.-nv,5.)*gloss,rim=max(0.,dot(n,RIM)),rough=1.-gloss;
 vec3 sky=vec3(.46,.53,.66),env=room(reflect(-v,n))*(1.-rough*.6)+sky*rough*.35*up;
 return c*(vec3(1.72,1.6,1.42)*nl*L+(sky*up+vec3(.2,.2,.22)*(1.-up))*open)+env*f*(.35+.65*gloss)*open+sh*.55+rim*open*vec3(.12,.75,1.15)*(.1+.5*gloss)*(.2+c)*.7;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 film(vec3 c){c*=.82;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);return pow(c,vec3(1./2.2));}
`;
const SKIN_V = HEAD + `
layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNor;layout(location=2)in vec3 aLay;layout(location=3)in uvec4 aB0;layout(location=4)in uvec4 aB1;layout(location=5)in vec4 aW0;layout(location=6)in vec4 aW1;
uniform sampler2D uBones;uniform vec3 uLo,uHi;uniform vec4 uTouch[10];uniform vec4 uStroke[10];
out vec3 oPos;out vec3 oNor;out vec3 oLay;out float oComb;
void add(inout vec4 a,inout vec4 b,inout vec4 c,uint i,float w){int k=int(i);a+=w*texelFetch(uBones,ivec2(0,k),0);b+=w*texelFetch(uBones,ivec2(1,k),0);c+=w*texelFetch(uBones,ivec2(2,k),0);}
void main(){vec4 a=vec4(0),b=a,c=a;for(int i=0;i<4;i++){add(a,b,c,aB0[i],aW0[i]);add(a,b,c,aB1[i],aW1[i]);}
 vec4 p=vec4(mix(uLo,uHi,aPos),1.);vec3 q=vec3(dot(a,p),dot(b,p),dot(c,p));mat3 M=mat3(a.xyz,b.xyz,c.xyz);
 vec3 n=vec3(dot(cross(M[1],M[2]),aNor),dot(cross(M[2],M[0]),aNor),dot(cross(M[0],M[1]),aNor)),l=vec3(dot(a.xyz,aLay),dot(b.xyz,aLay),dot(c.xyz,aLay));n=normalize(n);l=normalize(l);float comb=0.;
 for(int i=0;i<10;i++){if(uTouch[i].w<=0.)continue;float d=length(q-uTouch[i].xyz),w=exp(-d*d/(uStroke[i].w*uStroke[i].w))*uTouch[i].w;l+=uStroke[i].xyz*w*2.2;comb=max(comb,w);if(i==0)q-=n*w*.022;}
 l=normalize(l-n*dot(l,n)+1e-5);oPos=q;oNor=n;oLay=l;oComb=comb;gl_Position=vec4(0);}`;
const NONE = HEAD + 'void main(){}';
const MESH = `layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNor;layout(location=2)in vec3 aLay;layout(location=3)in float aComb;layout(location=4)in vec4 aRgb;layout(location=5)in vec4 aHair;layout(location=6)in vec3 aRest;uniform mat4 uView;`;
const DEPTH_V = HEAD + 'layout(location=0)in vec3 aPos;uniform mat4 uView;uniform mat4 uAt;void main(){gl_Position=uView*(uAt*vec4(aPos,1.));}';
const FUR_V = HEAD + MESH + `
uniform float uShells,uFur,uFrom;uniform vec3 uLo,uHi;out vec3 vPos;out vec3 vNor;out vec3 vLay;out vec3 vRest;out vec4 vRgb;out vec4 vHair;out float vH;out float vComb;
void main(){float h=(float(gl_InstanceID)+uFrom)/uShells,len=aHair.x*uFur;vec3 p=aPos+aNor*len*h*(1.-.35*aComb)*(1.-.28*h)+aLay*len*(h*.45+h*h*(.95+.6*aComb))+vec3(0,-1,0)*len*h*h*.12;vPos=p;vNor=aNor;vLay=aLay;vRest=mix(uLo,uHi,aRest);vRgb=aRgb;vHair=aHair;vH=h;vComb=aComb;gl_Position=uView*vec4(p,1.);}`;
const FUR_F = HEAD + LIGHT + `
in vec3 vPos;in vec3 vNor;in vec3 vLay;in vec3 vRest;in vec4 vRgb;in vec4 vHair;in float vH;in float vComb;uniform sampler3D uHair;uniform float uFur,uGrain;uniform float uFlush;uniform int uHide;out vec4 o;
MARK
void main(){vec3 n=normalize(vNor),l=normalize(vLay),v=normalize(uEye-vPos);float len=vHair.x*uFur,thick=smoothstep(.0015,.012,len);
 vec3 c=vRgb.rgb;vec4 g=texture(uHair,vRest*uGrain),b=texture(uHair,vRest*uGrain*.11+.3),d=texture(uHair,vRest*uGrain*.031);float a=1.;
 mark(vRest,vNor,vHair,b.r,c);c=lin(c);
 if(vH>0.){if(len<.0016)discard;float t=g.r*(.8+.45*b.r);a=smoothstep(vH-.13,vH+.09,t);a*=1.-.35*vH;if(a<.06)discard;}
 float L=lit(vPos,n,.012+len*.4),open=.2+.8*pow(vRgb.a,1.25);
 if(len>.0016){float root=mix(1.,mix(.5,1.12,vH),thick);c*=root*(.8+.36*g.g)*(.9+.22*b.g)*(.92+.16*d.r);
  vec3 bent=normalize(n+l*.28*thick+(g.g-.5)*.25*thick);vec3 r=shade(c,vPos,bent,.16+.12*vHair.y,mix(L,L*L,.3),open);
  float th=dot(l,normalize(KEY+v)),sheen=pow(sqrt(max(0.,1.-th*th)),26.)*max(0.,dot(n,KEY)+.15)*L;r+=c*sheen*.55*vH+vec3(.9,.95,1.)*pow(1.-max(0.,dot(n,v)),3.)*c*.55*open*vH;o=vec4(film(r)*a,a);}
 else{float gl=vHair.y;if(uHide==0&&vHair.z>.1){float w=texture(uHair,vRest*uGrain*.55).r;n=normalize(n+(w-.45)*vHair.z*WRINKLE);}
  if(uHide==1){SKINNY}
  o=vec4(film(shade(c,vPos,n,gl,L,open)),1.);}
}`;
const PART_V = HEAD + 'layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNor;layout(location=2)in vec3 aCol;uniform mat4 uView;uniform mat4 uAt;uniform vec3 uFlip;out vec3 vPos;out vec3 vNor;out vec3 vLoc;out vec3 vCol;void main(){vec3 q=aPos*uFlip;vec4 p=uAt*vec4(q,1.);vPos=p.xyz;vNor=mat3(uAt)*(aNor*uFlip);vLoc=q;vCol=aCol;gl_Position=uView*p;}';
const EYE_F = HEAD + LIGHT + `
in vec3 vPos;in vec3 vNor;in vec3 vLoc;uniform vec3 uIris,uRing,uLidU,uLowU;uniform vec4 uPupil;uniform mat4 uAt;uniform float uWhite;out vec4 o;
void main(){vec3 n=normalize(vNor),v=normalize(uEye-vPos),x=normalize(uAt[0].xyz),y=normalize(uAt[1].xyz),z=normalize(uAt[2].xyz);vec3 lv=vec3(dot(v,x),dot(v,y),dot(v,z)),q=vLoc-lv*max(0.,(vLoc.x-.7))/max(.35,lv.x)*.55;
 float r=length(q.yz)/uPupil.w,a=atan(q.y,q.z),ry=mix(1.,.95,uPupil.y),pr=uPupil.y>.5?length(vec2(q.y/ry,q.z/uPupil.x))/uPupil.w:length(q.yz)/uPupil.w/uPupil.x;
 float ray=.75+.25*sin(a*37.+3.*sin(a*9.))*sin(a*61.+r*4.);vec3 iris=mix(lin(uIris)*1.25,lin(uIris)*.55,smoothstep(.45,.95,r))*ray+lin(uIris)*.8*(1.-smoothstep(.0,.2,abs(r-.52)));
 iris=mix(iris,lin(uRing),smoothstep(.82,.98,r));vec3 wh=lin(mix(vec3(.62,.55,.5),vec3(.85,.82,.78),uWhite));vec3 c=mix(iris,wh*.7,smoothstep(.98,1.08,r));c=mix(vec3(.004),c,smoothstep(.88,1.06,pr));if(vLoc.x<0.)c=lin(uRing);
 vec3 w=n;float top=smoothstep(0.,.42,-dot(w,uLidU)),low=smoothstep(-.05,.2,-dot(w,uLowU)),L=lit(vPos,n,.03),open=mix(.25,1.,top)*mix(.6,1.,low);
 float nl=max(0.,dot(n,KEY));vec3 r0=c*(vec3(1.9,1.8,1.6)*(nl*.7+.3)*mix(.45,1.,L)+vec3(.46,.53,.66)*.9)*open;
 vec3 R=reflect(-v,n);float f=.05+.75*pow(1.-max(0.,dot(n,v)),5.);r0+=room(R)*f*open*1.5;vec3 K=normalize(vec3(-.35,.8,.75));float s=smoothstep(.968,.985,dot(R,K)),s2=smoothstep(.93,.99,dot(R,normalize(vec3(.35,.25,.9))))*.12;r0+=vec3(1.7,1.75,1.8)*s*top+s2*open;
 o=vec4(film(r0),1.);}`;
const PLAIN_F = HEAD + LIGHT + 'in vec3 vPos;in vec3 vNor;in vec3 vLoc;in vec3 vCol;uniform vec3 uColor;uniform float uGloss,uOpen,uGlass;out vec4 o;void main(){vec3 n=normalize(vNor),v=normalize(uEye-vPos);if(dot(n,v)<0.)n=-n;vec3 c=lin(uColor*vCol);if(uGlass<0.){float e=abs(vLoc.y);c*=mix(.12,1.,smoothstep(.05,.15,e))*(1.-.3*smoothstep(.5,.62,e)*(1.-smoothstep(.62,.74,e)));}float L=lit(vPos,n,.02);if(uGlass<0.){L=max(L,.75);n=normalize(n+vec3(0.,.55,0.));}vec3 r=shade(c,vPos,n,uGloss,L,uOpen);float a=uGlass>0.?mix(uGlass,1.,pow(1.-max(0.,dot(n,v)),3.)):1.;o=vec4(film(r)*a,a);}';
const FLOOR_V = HEAD + 'layout(location=0)in vec3 aPos;uniform mat4 uView;out vec3 vPos;void main(){vPos=aPos;gl_Position=uView*vec4(aPos,1.);}';
const FLOOR_F = HEAD + LIGHT + `in vec3 vPos;uniform sampler2D uTop;uniform mat4 uDown;uniform vec2 uMid;uniform float uReach;uniform vec3 uGround;out vec4 o;
void main(){vec4 q=uLamp*vec4(vPos,1.);vec3 c=q.xyz*.5+.5;float s=0.,k=0.;float t=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283;
 for(int i=0;i<20;i++){float r=sqrt((float(i)+.5)/20.),a=float(i)*2.39996+t;vec2 d=vec2(cos(a),sin(a))*r;s+=texture(uShade,vec3(c.xy+d*.011,c.z-.001));vec2 u=(uDown*vec4(vPos,1.)).xy*.5+.5;float h=texture(uTop,u+d*.075).r;k+=(1.-r*.5)*(1.-smoothstep(.0,.42,h));}
 s=1.-s/20.;k=k/14.;float f=1.-smoothstep(.62,1.,length((vPos.xz-uMid)/uReach));float a=(1.-(1.-s*.52)*(1.-min(1.,k)*.62))*f;o=vec4(uGround*a,a);}`;
const DOT_V = HEAD + 'layout(location=0)in vec4 aP;layout(location=1)in vec4 aC;uniform mat4 uView;uniform float uPx;out vec4 vC;void main(){gl_Position=uView*vec4(aP.xyz,1.);gl_PointSize=aP.w*uPx/gl_Position.w;vC=aC;}';
const DOT_F = HEAD + 'in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=vC.a*(1.-r*r);vec3 c=vC.rgb*(.75+.35*(-q.y*.6-q.x*.4))+pow(max(0.,1.-length(q+vec2(.35,.4))*1.6),2.)*.6;o=vec4(c*a,a);}';

const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[r + k * 4] * b[k + c * 4]; o[r + c * 4] = s; } return o; };
const look = (eye, to, up = [0, 1, 0]) => { const f = unit3(sub3(to, eye)), r = unit3(cross3(f, up)), u = cross3(r, f); return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot3(r, eye), -dot3(u, eye), dot3(f, eye), 1]); };
const flat = (w, h, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
const lens = (fov, asp, n, f) => { const t = 1 / Math.tan((fov * Math.PI) / 360); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]); };

/** Round fur ends, as a block of noise that repeats: red is how long the hair there is, green its own shade. */
function hairBlock(S = 48, G = 13) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pts = Array.from({ length: G ** 3 }, () => [rnd() * 0.9, rnd() * 0.9, rnd() * 0.9, 0.42 + 0.58 * rnd(), rnd()]), out = new Uint8Array(S ** 3 * 2);
  for (let z = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = (x / S) * G, Y = (y / S) * G, Z = (z / S) * G, a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z); let best = 0, tone = 0.5;
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = pts[((a + i + G) % G) + ((b + j + G) % G) * G + ((c + k + G) % G) * G * G], d = Math.hypot(a + i + q[0] - X, b + j + q[1] - Y, c + k + q[2] - Z) / 0.72, v = d < 1 ? q[3] * (1 - d * d) : 0; if (v > best) { best = v; tone = q[4]; } }
    const o = (x + y * S + z * S * S) * 2; out[o] = best * 255; out[o + 1] = tone * 255;
  }
  return { S, out };
}
/** A ball, or a part of one: `from` and `to` are degrees round the side axis. */
function globe(from, to, rows, cols, lip) {
  const pos = [], nor = [], col = [], tri = [];
  for (let i = 0; i <= rows; i++) { const first = lip && i === 0, a = ((from + (to - from) * (lip ? Math.max(0, i - 1) / (rows - 1) : i / rows)) * Math.PI) / 180, r = first ? 0.9 : 1; for (let j = 0; j <= cols; j++) { const b = (j / cols) * Math.PI, p = [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)]; pos.push(...p.map(v => v * r)); nor.push(...(first ? [Math.sin(a), -Math.cos(a), 0] : p)); const e = lip ? Math.min(1, 0.32 + Math.max(0, i - 1) * 0.34) : 1; col.push(e, e, e); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; tri.push(a, b, a + 1, a + 1, b, b + 1); }
  return { pos, nor, col, tri };
}

export class Player {
  constructor(canvas, animal, file, { from, to, fov = 24, shells = 18, scale, ground = [0.004, 0.02, 0.05] } = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This device cannot draw living animals (no WebGL 2).');
    Object.assign(this, { canvas, animal, from, to, fov, shells, ground, scale: scale ?? Math.min(2, globalThis.devicePixelRatio || 1), props: [], dots: [], touches: [], pupil: 1 });
    const kind = animal.look;
    this.P = {
      skin: this.program(SKIN_V, NONE, ['oPos', 'oNor', 'oLay', 'oComb']), depth: this.program(DEPTH_V, NONE), eye: this.program(PART_V, EYE_F), plain: this.program(PART_V, PLAIN_F), floor: this.program(FLOOR_V, FLOOR_F), dot: this.program(DOT_V, DOT_F),
      fur: this.program(FUR_V, FUR_F.replace('MARK', kind.mark ?? 'void mark(vec3 p,vec3 n,vec4 h,float w,inout vec3 c){}').replace('SKINNY', kind.skin ?? '').replace('WRINKLE', (kind.wrinkle ?? 0.5).toFixed(2))),
    };
    this.load(file); this.textures(); this.shapes();
    const rest = animal.pose(animal.REST), b = rest.bones(); this.back = invert(b); this.now = new Float32Array(b.length); this.moved = new Float32Array(b.length); this.rows = new Float32Array(rest.n * 12); this.bones = rest.n;
    this.resize();
  }
  program(v, f, out) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    if (out) gl.transformFeedbackVaryings(p, out, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u };
  }
  load(file) {
    const gl = this.gl, dv = new DataView(file), hl = dv.getUint32(0, true), h = this.h = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, hl)).trim()), base = 4 + hl, V = { pos: Uint16Array, nor: Int8Array, lay: Int8Array, rgb: Uint8Array, hair: Uint8Array, bone: Uint8Array, wt: Uint8Array, tri: h.small ? Uint16Array : Uint32Array };
    const buf = {}; for (const k in V) { buf[k] = gl.createBuffer(); const t = k === 'tri' ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER; gl.bindBuffer(t, buf[k]); gl.bufferData(t, new V[k](file, base + h.at[k][0], h.at[k][1]), gl.STATIC_DRAW); }
    const at = (b, i, n, t, norm, stride = 0, off = 0, int) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); int ? gl.vertexAttribIPointer(i, n, t, stride, off) : gl.vertexAttribPointer(i, n, t, norm, stride, off); };
    this.skinIn = gl.createVertexArray(); gl.bindVertexArray(this.skinIn); at(buf.pos, 0, 3, gl.UNSIGNED_SHORT, true, 8); at(buf.nor, 1, 3, gl.BYTE, true, 4); at(buf.lay, 2, 3, gl.BYTE, true, 4); at(buf.bone, 3, 4, gl.UNSIGNED_BYTE, false, 8, 0, true); at(buf.bone, 4, 4, gl.UNSIGNED_BYTE, false, 8, 4, true); at(buf.wt, 5, 4, gl.UNSIGNED_BYTE, true, 8, 0); at(buf.wt, 6, 4, gl.UNSIGNED_BYTE, true, 8, 4);
    this.posed = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.posed); gl.bufferData(gl.ARRAY_BUFFER, h.n * 40, gl.DYNAMIC_COPY); this.tf = gl.createTransformFeedback();
    this.skinOut = gl.createVertexArray(); gl.bindVertexArray(this.skinOut); at(this.posed, 0, 3, gl.FLOAT, false, 40, 0); at(this.posed, 1, 3, gl.FLOAT, false, 40, 12); at(this.posed, 2, 3, gl.FLOAT, false, 40, 24); at(this.posed, 3, 1, gl.FLOAT, false, 40, 36); at(buf.rgb, 4, 4, gl.UNSIGNED_BYTE, true); at(buf.hair, 5, 4, gl.UNSIGNED_BYTE, true); at(buf.pos, 6, 3, gl.UNSIGNED_SHORT, true, 8); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.tri);
    this.skinDepth = gl.createVertexArray(); gl.bindVertexArray(this.skinDepth); at(this.posed, 0, 3, gl.FLOAT, false, 40, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.tri); gl.bindVertexArray(null); this.itype = h.small ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
  }
  textures() {
    const gl = this.gl, tex = (t, q) => { const x = gl.createTexture(); gl.bindTexture(t, x); for (const k in q) gl.texParameteri(t, gl[k], gl[q[k]]); return x; }, { S, out } = hairBlock();
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); this.hair = tex(gl.TEXTURE_3D, { TEXTURE_MIN_FILTER: 'LINEAR_MIPMAP_LINEAR', TEXTURE_MAG_FILTER: 'LINEAR', TEXTURE_WRAP_S: 'REPEAT', TEXTURE_WRAP_T: 'REPEAT', TEXTURE_WRAP_R: 'REPEAT' }); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG8, S, S, S, 0, gl.RG, gl.UNSIGNED_BYTE, out); gl.generateMipmap(gl.TEXTURE_3D);
    this.boneTex = tex(gl.TEXTURE_2D, { TEXTURE_MIN_FILTER: 'NEAREST', TEXTURE_MAG_FILTER: 'NEAREST' });
    const map = (size, cmp) => { const t = tex(gl.TEXTURE_2D, { TEXTURE_MIN_FILTER: cmp ? 'LINEAR' : 'NEAREST', TEXTURE_MAG_FILTER: cmp ? 'LINEAR' : 'NEAREST', TEXTURE_WRAP_S: 'CLAMP_TO_EDGE', TEXTURE_WRAP_T: 'CLAMP_TO_EDGE' }); if (cmp) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); } gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, size }; };
    this.lamp = map(1024, true); this.above = map(192, false);
    const { lo, hi } = this.h, mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2 * 0.9, 0], r = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) * 0.66; this.mid = mid; this.r = r;
    this.lampView = mul(flat(r, r, 0, 12), look(mid.map((v, i) => v + KEY[i] * 6), mid)); this.downView = mul(flat(r, r, 0, 2), look([mid[0], 0, 0], [mid[0], 1, 0], [0, 0, -1])); // seen from under the floor, so depth is height
  }
  mesh({ pos, nor, col, tri }) {
    const gl = this.gl, vao = gl.createVertexArray(), put = (d, i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); }; gl.bindVertexArray(vao); put(pos, 0); put(nor, 1); put(col ?? pos.map(() => 1), 2);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(tri), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: tri.length };
  }
  shapes() {
    const gl = this.gl; this.ball = this.mesh(globe(0, 360, 28, 18)); this.lidMesh = this.mesh(globe(0, 125, 9, 18, true)); this.made = { ball: this.ball };
    for (const [k, f] of Object.entries(this.animal.shapes ?? {})) this.made[k] = this.mesh(f());
    const s = 4; this.floorMesh = this.mesh({ pos: [-s, 0, -s, s, 0, -s, s, 0, s, -s, 0, s], nor: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], tri: [0, 2, 1, 0, 3, 2] });
    this.dotVao = gl.createVertexArray(); this.dotBuf = gl.createBuffer(); gl.bindVertexArray(this.dotVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.dotBuf); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); } gl.bindVertexArray(null);
  }
  resize() {
    const c = this.canvas, w = Math.max(1, Math.round(c.clientWidth * this.scale)), h = Math.max(1, Math.round(c.clientHeight * this.scale)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.aspect = w / h; const a = Math.min(1, this.aspect / 1.02), fov = (2 * Math.atan(Math.tan((this.fov * Math.PI) / 360) / a) * 180) / Math.PI; this.view = mul(lens(fov, this.aspect, 1, 40), look(this.from, this.to)); this.px = h / 2 / Math.tan((fov * Math.PI) / 360); this.t = Math.tan((fov * Math.PI) / 360);
    this.f = unit3(sub3(this.to, this.from)); this.rt = unit3(cross3(this.f, [0, 1, 0])); this.up = cross3(this.rt, this.f);
  }
  /** The line from the child's eye through a spot on the canvas; x and y run 0 to 1. */
  ray(x, y) { const a = (x * 2 - 1) * this.t * this.aspect, b = (1 - y * 2) * this.t; return unit3([0, 1, 2].map(i => this.f[i] + this.rt[i] * a + this.up[i] * b)); }
  /** The spot under the finger, on the plane that faces the child through `p`. */
  under(x, y, p) { const d = this.ray(x, y), k = dot3(sub3(p, this.from), this.f) / dot3(d, this.f); return this.from.map((v, i) => v + d[i] * k); }
  /** Where a place in space shows on the canvas, 0 to 1. */
  project(p) { const d = sub3(p, this.from), z = dot3(d, this.f); return [(dot3(d, this.rt) / z / this.t / this.aspect + 1) / 2, (1 - dot3(d, this.up) / z / this.t) / 2]; }

  draw(rig) {
    const gl = this.gl, { P, h } = this, shells = this.shells;
    rig.bones(this.now); carry(this.now, this.back, this.moved); const M = this.moved, R = this.rows; for (let k = 0; k < M.length; k += 12) for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) R[k + r * 4 + c] = M[k + c * 3 + r];
    const at = (b, e = 1) => { const m = this.now, k = b * 12; return new Float32Array([m[k] * e, m[k + 1] * e, m[k + 2] * e, 0, m[k + 3] * e, m[k + 4] * e, m[k + 5] * e, 0, m[k + 6] * e, m[k + 7] * e, m[k + 8] * e, 0, m[k + 9], m[k + 10], m[k + 11], 1]); };
    const tex = (i, t, x, u) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(t, x); if (u) gl.uniform1i(u, i); };
    // Carry the skin.
    let q = P.skin; gl.useProgram(q.p); tex(0, gl.TEXTURE_2D, this.boneTex, q.u.uBones); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 3, this.bones, 0, gl.RGBA, gl.FLOAT, R); gl.uniform3fv(q.u.uLo, h.lo); gl.uniform3fv(q.u.uHi, h.hi);
    const t4 = new Float32Array(40), s4 = new Float32Array(40); this.touches.slice(0, 10).forEach((t, i) => { t4.set([...t.at, t.w], i * 4); s4.set([...t.dir, t.r ?? 0.11], i * 4); }); gl.uniform4fv(q.u.uTouch, t4); gl.uniform4fv(q.u.uStroke, s4);
    gl.bindVertexArray(this.skinIn); gl.enable(gl.RASTERIZER_DISCARD); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.tf); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, this.posed); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, h.n); gl.endTransformFeedback(); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD);
    // Shadows: from the lamp, and from under the floor for the dark where things touch it.
    const one = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), props = this.props.filter(o => o.show !== false); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    for (const [m, v] of [[this.lamp, this.lampView], [this.above, this.downView]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, m.size, m.size); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.depth.p); gl.uniformMatrix4fv(P.depth.u.uView, false, v); gl.uniformMatrix4fv(P.depth.u.uAt, false, one); gl.bindVertexArray(this.skinDepth); gl.drawElements(gl.TRIANGLES, h.tris, this.itype, 0); for (const o of props) if (!o.glass) { gl.uniformMatrix4fv(P.depth.u.uAt, false, o.m); gl.bindVertexArray(this.made[o.shape].vao); gl.drawElements(gl.TRIANGLES, this.made[o.shape].n, gl.UNSIGNED_SHORT, 0); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const use = (q) => { gl.useProgram(q.p); gl.uniformMatrix4fv(q.u.uView, false, this.view); if (q.u.uEye) gl.uniform3fv(q.u.uEye, this.from); if (q.u.uLamp) gl.uniformMatrix4fv(q.u.uLamp, false, this.lampView); if (q.u.uShade) tex(1, gl.TEXTURE_2D, this.lamp.t, q.u.uShade); if (q.u.uSoft) gl.uniform1f(q.u.uSoft, 1.3 / 1024); return q.u; };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let u = use(P.floor); gl.depthMask(false); tex(2, gl.TEXTURE_2D, this.above.t, u.uTop); gl.uniformMatrix4fv(u.uDown, false, this.downView); gl.uniform2f(u.uMid, this.mid[0], 0); gl.uniform1f(u.uReach, this.r * 1.5); gl.uniform3fv(u.uGround, this.ground); gl.bindVertexArray(this.floorMesh.vao); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); gl.disable(gl.BLEND);
    // Bare skin first, then the eyes and lids, then the fur over them, layer by layer.
    u = use(P.fur); tex(0, gl.TEXTURE_3D, this.hair, u.uHair); gl.uniform3fv(u.uLo, h.lo); gl.uniform3fv(u.uHi, h.hi); gl.uniform1f(u.uFur, h.fur); gl.uniform1f(u.uGrain, this.animal.look.grain ?? 9); gl.uniform1i(u.uHide, this.animal.look.skin ? 1 : 0); gl.uniform1f(u.uShells, shells); gl.uniform1f(u.uFrom, 0); gl.bindVertexArray(this.skinOut); gl.drawElements(gl.TRIANGLES, h.tris, this.itype, 0);
    const parts = rig.parts, plain = (o) => { gl.uniform3fv(u.uColor, o.color ?? [1, 1, 1]); gl.uniform1f(u.uGloss, o.gloss ?? 0.4); gl.uniform1f(u.uOpen, o.open ?? 1); gl.uniform1f(u.uGlass, o.glass ?? 0); };
    u = use(P.plain); for (const p of parts) if (p.name.startsWith('lid')) { gl.uniformMatrix4fv(u.uAt, false, at(p.bone)); gl.uniform3f(u.uFlip, 1, p.name === 'lid' ? 1 : -1, 1); plain({ color: this.animal.look.lid, gloss: 0.12, open: 0.85, glass: -1 }); gl.bindVertexArray(this.lidMesh.vao); gl.drawElements(gl.TRIANGLES, this.lidMesh.n, gl.UNSIGNED_SHORT, 0); }
    gl.uniform3f(u.uFlip, 1, 1, 1); for (const o of props) if (!o.glass) { gl.uniformMatrix4fv(u.uAt, false, o.m); plain(o); gl.bindVertexArray(this.made[o.shape].vao); gl.drawElements(gl.TRIANGLES, this.made[o.shape].n, gl.UNSIGNED_SHORT, 0); }
    for (const p of parts) if (this.made[p.name] && p.name !== 'ball') { gl.uniformMatrix4fv(u.uAt, false, at(p.bone)); plain(this.animal.look[p.name] ?? {}); gl.bindVertexArray(this.made[p.name].vao); gl.drawElements(gl.TRIANGLES, this.made[p.name].n, gl.UNSIGNED_SHORT, 0); }
    u = use(P.eye); const K = this.animal.look.eye; gl.uniform3fv(u.uIris, K.iris); gl.uniform3fv(u.uRing, K.ring); gl.uniform4f(u.uPupil, K.pupil * this.pupil, K.slit, 0, K.iris_r); gl.uniform1f(u.uWhite, K.white); gl.uniform3f(u.uFlip, 1, 1, 1);
    parts.forEach((p, i) => { if (p.name !== 'eye') return; const lid = parts[i + 1].at.A.u, low = parts[i + 2].at.A.u; gl.uniform3fv(u.uLidU, lid); gl.uniform3fv(u.uLowU, low.map(v => -v)); gl.uniformMatrix4fv(u.uAt, false, at(p.bone)); gl.bindVertexArray(this.ball.vao); gl.drawElements(gl.TRIANGLES, this.ball.n, gl.UNSIGNED_SHORT, 0); });
    if (h.furry) { u = use(P.fur); tex(0, gl.TEXTURE_3D, this.hair, u.uHair); gl.uniform1f(u.uFrom, 1); gl.enable(gl.BLEND); gl.bindVertexArray(this.skinOut); gl.drawElementsInstanced(gl.TRIANGLES, h.furry, this.itype, 0, shells); }
    const glass = props.filter(o => o.glass); if (glass.length) { gl.enable(gl.BLEND); u = use(P.plain); gl.uniform3f(u.uFlip, 1, 1, 1); for (const o of glass) { gl.uniformMatrix4fv(u.uAt, false, o.m); plain(o); gl.bindVertexArray(this.made[o.shape].vao); gl.drawElements(gl.TRIANGLES, this.made[o.shape].n, gl.UNSIGNED_SHORT, 0); } }
    if (this.dots.length) { const d = new Float32Array(this.dots.length * 8); this.dots.forEach((o, i) => d.set([...o.at, o.size, ...o.color, o.a], i * 8)); gl.enable(gl.BLEND); gl.depthMask(false); u = use(P.dot); gl.uniform1f(u.uPx, this.px * 2); gl.bindVertexArray(this.dotVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.dotBuf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, this.dots.length); gl.depthMask(true); }
    gl.bindVertexArray(null);
  }
  free() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
