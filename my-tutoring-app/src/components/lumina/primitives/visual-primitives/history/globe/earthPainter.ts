/**
 * Earth from space, painted with one WebGL2 fragment shader under the globe's vector map: NASA's Blue Marble
 * (`public/globe/earth.jpg`, public domain), sunlight, a thin atmosphere and stars. It uses the same orthographic
 * view as d3's `geoOrthographic`, so borders drawn above it line up. Without WebGL the vector map stands alone.
 */
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uCentre; uniform float uR; uniform vec2 uAt; uniform sampler2D uEarth; uniform float uReady; uniform float uPx;
out vec4 colour;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 p = (gl_FragCoord.xy - uCentre) / uR;
  float d = length(p);
  vec3 night = mix(vec3(.047,.075,.15), vec3(.02,.03,.07), smoothstep(.6, 2.2, d));
  vec2 cell = floor(gl_FragCoord.xy / (7. * uPx));
  vec2 spot = vec2(hash(cell + 3.), hash(cell + 9.)) - .5;
  float star = step(.988, hash(cell)) * smoothstep(1.1 * uPx, 0., length(gl_FragCoord.xy - (cell + .5 + spot * .7) * 7. * uPx));
  vec3 outside = night + star * vec3(.75,.82,1.) * (.35 + .65 * hash(cell + 5.)) + vec3(.22,.48,1.) * exp(-max(d - 1., 0.) * 16.) * .62;
  float z = sqrt(max(0., 1. - d * d));
  float sl = sin(uAt.y), cl = cos(uAt.y);
  float lat = asin(clamp(z * sl + p.y * cl, -1., 1.));
  float lon = uAt.x + atan(p.x, z * cl - p.y * sl);
  float u = lon / 6.2831853 + .5;
  float a = fract(u), b = fract(u + .5) - .5;
  float across = fwidth(a) < fwidth(b) + .001 ? a : b;
  vec3 land = texture(uEarth, vec2(across, .5 - lat / 3.14159265)).rgb;
  // Lift the photo's near-black sea to a blue a child reads as water; land keeps its own colour.
  float sea = smoothstep(-.012, .03, land.b - max(land.r, land.g * .94)) * (1. - smoothstep(.45, .7, land.r));
  vec3 ground = mix(pow(land, vec3(.82)) * 1.12, vec3(.06,.215,.43) + land * .26, sea);
  ground = mix(vec3(.07,.22,.44), ground, uReady);
  vec3 n = vec3(p, z);
  float sun = clamp(dot(n, normalize(vec3(-.42, .5, .78))), 0., 1.);
  vec3 lit = ground * (.36 + .86 * sun) + vec3(1.,.96,.85) * pow(sun, 24.) * .07 * sea;
  lit += vec3(.25,.52,1.) * pow(1. - z, 3.) * .75;
  colour = vec4(mix(lit, outside, smoothstep(1. - 1.6 / uR, 1. + 1.6 / uR, d)), 1.);
}`;
const VERTEX = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

export interface EarthPainter {
  /** Centre and radius in device pixels from the top left; the point facing the viewer in degrees. */
  paint: (v: { x: number; y: number; r: number; lon: number; lat: number; px: number }) => void;
  dispose: () => void;
}

export function earthPainter(canvas: HTMLCanvasElement, onReady: () => void): EarthPainter | null {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('[WorldGlobe] shader:', gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(program, s);
  }
  gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(program, n);
  const uCentre = u('uCentre'), uR = u('uR'), uAt = u('uAt'), uReady = u('uReady'), uPx = u('uPx');
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([18, 56, 112, 255]));
  let ready = 0, gone = false;
  const image = new Image();
  image.onload = () => {
    if (gone) return;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    ready = 1; onReady();
  };
  image.src = '/globe/earth.jpg';
  return {
    paint: v => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uCentre, v.x, canvas.height - v.y); gl.uniform1f(uR, v.r);
      gl.uniform2f(uAt, v.lon * Math.PI / 180, v.lat * Math.PI / 180);
      gl.uniform1f(uReady, ready); gl.uniform1f(uPx, v.px);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    // The context stays usable: a remount on the same canvas gets this same one back.
    dispose: () => { gone = true; gl.deleteTexture(texture); gl.deleteProgram(program); },
  };
}
