import * as THREE from 'three'
import { poses, ropeY, SLOT_Y } from './motion.js'

const VIEW_H = 10                       // world units across the stage height at z = 0
const FOV = 28
const POOL = 40

export const FORMATS = {
  mini:   { w: 3.9,  h: 6.22, ww: 3.33, wh: 4.49, top: 0.51,  r: 0.14 },
  square: { w: 5.49, h: 6.57, ww: 4.72, wh: 4.86, top: 0.375, r: 0.13 },
  wide:   { w: 7.0,  h: 5.4,  ww: 6.1,  wh: 3.95, top: 0.45,  r: 0.14 },
}
/* h, maxW: largest card. ref: stage width below which the scene shrinks. s: scale. y: centre. */
const FIT = {
  deck:     { h: 6.57, maxW: 5.9, ref: 7.7, s: 0.9,  y: -0.45 },
  wheel:    { h: 6.22, maxW: 4.8, ref: 6.4, s: 0.94 },
  video:    { h: 7.78, maxW: 5.6, ref: 8.2, s: 0.84, y: -0.55 },
  karusel:  { h: 5.4,  maxW: 4.6, ref: 7.6, s: 1,    y: -0.75 },
  sampul:   { h: 6,    maxW: 5,   ref: 7.6, s: 1,    y: -0.4 },
  pita:     { h: 5.6,  maxW: 5,   ref: 6.4, s: 1,    y: -0.35 },
  tebar:    { h: 4.3,  maxW: 4,   ref: 6.8, s: 1,    y: -0.95 },
  jemur:    { h: 5.8,  maxW: 5,   ref: 6.4, s: 1,    y: -0.2 },
  lorong:   { h: 5.9,  maxW: 5.2, ref: 6.8, s: 1,    y: -0.4 },
  balik:    { h: 7,    maxW: 6.1, ref: 7.6, s: 1,    y: -0.45 },
  spiral:   { h: 4.3,  maxW: 3.7, ref: 7,   s: 1,    y: -0.6 },
  dinding:  { h: 3.7,  maxW: 3.7, ref: 6,   s: 1,    y: -0.3 },
  rolodeks: { h: 5.6,  maxW: 6.4, ref: 7.6, s: 1,    y: -0.9 },
  kocok:    { h: 6.2,  maxW: 5.2, ref: 7.4, s: 1,    y: -0.7 },
  buku:     { h: 5.6,  maxW: 3.8, ref: 8.3, s: 1,    y: -0.4 },
  hujan:    { h: 5.8,  maxW: 5,   ref: 6.8, s: 1,    y: -0.4 },
  slot:     { h: 3.7,  maxW: 2.4, ref: 7.8, s: 1,    y: -0.4 },
  globe:    { h: 2.3,  maxW: 2.1, ref: 7.8, s: 1,    y: -0.5 },
  kubus:    { h: 5.8,  maxW: 5,   ref: 8,   s: 1,    y: -0.5 },
  orbit:    { h: 5,    maxW: 4.2, ref: 7.4, s: 1,    y: -0.4 },
  ledak:    { h: 6,    maxW: 5.2, ref: 7,   s: 1,    y: -0.4 },
  angin:    { h: 5.8,  maxW: 5,   ref: 6.8, s: 1,    y: -0.4 },
  zoom:     { h: 6.8,  maxW: 6,   ref: 7.4, s: 1,    y: -0.5 },
  cetak:    { h: 5.2,  maxW: 4.6, ref: 7,   s: 1,    y: -0.1 },
  mozaik:   { h: 4.5,  maxW: 4,   ref: 6,   s: 1,    y: -0.6 },
}

export const FILTERS = {
  asli:    { label: 'Asli',      sat: 1,    con: 1,    fade: 0,    tint: [1, 1, 1],          grain: 0 },
  hangat:  { label: 'Hangat',    sat: 1.06, con: 1.03, fade: 0.03, tint: [1.07, 1, 0.86],    grain: 0.03 },
  pudar:   { label: 'Pudar',     sat: 0.78, con: 0.86, fade: 0.11, tint: [1.03, 1, 0.95],    grain: 0.05 },
  dingin:  { label: 'Dingin',    sat: 0.9,  con: 1.04, fade: 0.04, tint: [0.9, 1, 1.08],     grain: 0.03 },
  pesta:   { label: 'Pesta',     sat: 1.28, con: 1.18, fade: 0,    tint: [1.05, 0.98, 1.0],  grain: 0.05 },
  senja:   { label: 'Senja',     sat: 1.1,  con: 0.98, fade: 0.05, tint: [1.12, 0.94, 0.9],  grain: 0.04 },
  sepia:   { label: 'Sepia',     sat: 0.12, con: 0.98, fade: 0.06, tint: [1.12, 0.99, 0.8],  grain: 0.06 },
  hitamp:  { label: 'Hitam putih', sat: 0,  con: 1.16, fade: 0.02, tint: [1, 1, 1],          grain: 0.08 },
}

const COLOR = /* glsl */`
vec3 toLin(vec3 c){ return pow(max(c, 0.0), vec3(2.2)); }
vec3 toGam(vec3 c){ return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
float hash12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r; }
`

const CARD_VERT = /* glsl */`
uniform vec2 uSize; uniform float uMargin, uBend, uBack;
varying vec2 vP; varying vec3 vN;
void main(){
  vec2 p = position.xy * (uSize + 2.0 * uMargin);
  vP = p;
  vec2 dir = normalize(vec2(0.85, -0.52));
  float s = dot(p, dir);
  float z = uBend * s * s - uBack;
  vec2 g = 2.0 * uBend * s * dir;
  vN = mat3(modelMatrix) * normalize(vec3(-g, 1.0));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, z, 1.0);
}`

const CARD_FRAG = /* glsl */`
precision highp float;
uniform vec2 uSize, uWin, uTex, uPan; uniform float uWinY, uRadius, uSoft, uAlpha, uExposure, uGlare, uGlarePos, uEdge;
uniform float uDevelop, uClip, uPaperK, uCapY, uSeed, uSat, uCon, uFade, uGrain, uGloss;
uniform vec3 uPaper, uTint, uInk;
uniform sampler2D map, paper, caption;
varying vec2 vP; varying vec3 vN;
${COLOR}
void main(){
  if (vP.y < uClip) discard;
  float d = sdBox(vP, uSize * 0.5, uRadius);
  float aa = max(fwidth(d) * 0.75, 1e-4) + uSoft;
  float a = 1.0 - smoothstep(-aa, aa, d);
  if (a <= 0.001) discard;

  bool back = !gl_FrontFacing;
  vec3 n = normalize(vN) * (back ? -1.0 : 1.0);
  float lit = mix(0.2, 1.0, smoothstep(-0.32, 0.6, dot(n, normalize(vec3(-0.5, 0.42, 0.78)))));

  vec4 pt = texture2D(paper, vP * 0.17 + uSeed);
  vec3 col = toLin(uPaper) * mix(1.0, pt.r * 1.12, uPaperK);
  // light catches the cut edge of the card
  col *= 1.0 + 0.10 * smoothstep(-0.05, 0.0, d) - 0.06 * smoothstep(-0.22, -0.02, d) * step(vP.y, 0.0);

  if (uEdge > 0.5) {
    col *= 0.62;
  } else if (!back) {
    vec2 wp = vP - vec2(0.0, uWinY);
    float dw = sdBox(wp, uWin * 0.5, 0.07);
    float wa = 1.0 - smoothstep(-aa, aa, dw);

    vec2 uv = wp / uWin;
    float ta = uTex.x / uTex.y, wr = uWin.x / uWin.y;
    vec2 crop = ta > wr ? vec2(wr / ta, 1.0) : vec2(1.0, ta / wr);
    uv = uv * crop + 0.5 + (1.0 - crop) * 0.5 * uPan;
    vec2 tx = uv * uTex;
    float baseLod = 0.5 * log2(max(dot(dFdx(tx), dFdx(tx)), 1e-6));
    float softLod = log2(max(uSoft * 1.3 * uTex.x * crop.x / uWin.x, 1e-3));
    float bias = clamp(softLod - max(baseLod, 0.0), 0.0, 7.0);
    vec3 ph = texture2D(map, uv, bias).rgb;

    float l = dot(ph, vec3(0.299, 0.587, 0.114));
    ph = mix(vec3(l), ph, uSat) * uTint;
    ph = (ph - 0.5) * uCon + 0.5;
    ph = ph * (1.0 - uFade) + uFade * vec3(1.0, 0.97, 0.92) * 0.9;
    ph += (hash12(floor(uv * 900.0) + uSeed) - 0.5) * uGrain;
    // an instant print starts as a dull grey-green and gains its colours
    ph = mix(vec3(0.30, 0.33, 0.31) + 0.08 * l * uDevelop, ph, uDevelop);
    ph = toLin(ph);

    // recessed window: shadow from the frame on the upper left, thin light lip below
    float rim = smoothstep(0.0, 0.10, -sdBox(wp - vec2(0.02, -0.03), uWin * 0.5, 0.07));
    ph *= mix(0.55, 1.0, rim);
    float g = dot(vP / uSize, normalize(vec2(0.62, -0.78))) - uGlarePos * 0.8;
    float band = exp(-g * g * 42.0) + 0.5 * exp(-pow(g + 0.23, 2.0) * 260.0);
    ph += band * uGlare * uGloss * vec3(0.62, 0.66, 0.7);
    ph += uGloss * 0.05 * (1.0 - n.z);

    col *= 1.0 - 0.20 * (1.0 - smoothstep(0.0, 0.05, dw));
    vec2 cu = (vP - vec2(0.0, uCapY)) / vec2(uWin.x, uWin.x * 0.21) + 0.5;
    if (cu.x > 0.0 && cu.x < 1.0 && cu.y > 0.0 && cu.y < 1.0) {
      float ink = texture2D(caption, cu, clamp(softLod, 0.0, 5.0)).a;
      col = mix(col, toLin(uInk), ink * 0.9);
    }
    col = mix(col, ph, wa);
  }
  col *= lit * uExposure;
  float A = a * uAlpha;
  gl_FragColor = vec4(col * A, A);
}`

const SHADOW_FRAG = /* glsl */`
precision highp float;
uniform vec2 uSize; uniform float uRadius, uSoft, uAlpha, uClip;
varying vec2 vP; varying vec3 vN;
${COLOR}
void main(){
  if (vP.y < uClip) discard;
  float d = sdBox(vP, uSize * 0.5, uRadius + uSoft * 0.5);
  float a = 1.0 - smoothstep(-uSoft, uSoft, d);
  gl_FragColor = vec4(0.0, 0.0, 0.0, a * a * uAlpha);
}`

/* A line for the hanging style, and the wooden peg that holds each print on it. */
const PLAIN_VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const ROPE_FRAG = /* glsl */`
precision highp float; varying vec2 vUv; ${COLOR}
void main(){
  float a = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
  float twist = 0.72 + 0.28 * sin(vUv.x * 1600.0 + vUv.y * 5.0);
  gl_FragColor = vec4(toLin(vec3(0.62, 0.50, 0.36)) * twist * (0.55 + 0.6 * vUv.y) * a, a);
}`
const PEG_FRAG = /* glsl */`
precision highp float; varying vec2 vUv; ${COLOR}
void main(){
  vec2 p = (vUv - 0.5) * vec2(0.26, 0.86);
  float d = sdBox(p, vec2(0.12, 0.42), 0.045), aa = max(fwidth(d), 1e-4);
  float a = 1.0 - smoothstep(-aa, aa, d);
  vec3 c = toLin(vec3(0.84, 0.66, 0.44)) * (0.8 + 0.3 * (1.0 - smoothstep(-0.12, 0.12, p.x)));
  c *= 1.0 - 0.6 * (1.0 - smoothstep(0.004, 0.012, abs(p.x))) * step(p.y, 0.28);
  c = mix(c, vec3(0.32), 1.0 - smoothstep(0.024, 0.034, abs(p.y - 0.05)));
  gl_FragColor = vec4(c * a, a);
}`

/* The instant camera of the printing style, drawn flat with a little shading. */
const CAMERA_FRAG = /* glsl */`
precision highp float; varying vec2 vUv; ${COLOR}
float disc(vec2 p, float r){ return 1.0 - smoothstep(-0.012, 0.012, length(p) - r); }
float box(vec2 p, vec2 b, float r){ return 1.0 - smoothstep(-0.012, 0.012, sdBox(p, b, r)); }
void main(){
  vec2 p = (vUv - 0.5) * vec2(7.0, 4.0);
  float body = box(p, vec2(3.1, 1.6), 0.34);
  float shade = (1.0 - smoothstep(-0.45, 0.45, sdBox(p + vec2(-0.08, 0.2), vec2(3.0, 1.5), 0.4))) * 0.45;
  vec3 c = vec3(0.95, 0.93, 0.88) * (0.88 + 0.08 * p.y);
  c = mix(c, vec3(0.13, 0.12, 0.13), step(1.28, p.y));
  c = mix(c, vec3(0.03), box(p - vec2(0.0, 1.47), vec2(2.75, 0.06), 0.05));
  float sx = p.x + 2.1;
  if (abs(sx) < 0.4 && p.y < 1.28) {
    float k = floor((sx + 0.4) / 0.16);
    c = k < 1.0 ? vec3(0.22, 0.55, 0.80) : k < 2.0 ? vec3(0.30, 0.66, 0.38) : k < 3.0 ? vec3(0.96, 0.78, 0.22) : k < 4.0 ? vec3(0.94, 0.50, 0.18) : vec3(0.82, 0.18, 0.22);
  }
  vec2 q = p - vec2(0.0, -0.15);
  c = mix(c, c * 0.7, disc(q + vec2(-0.03, 0.09), 1.2));
  c = mix(c, vec3(0.16, 0.15, 0.16), disc(q, 1.1));
  c = mix(c, vec3(0.28), disc(q, 0.92)); c = mix(c, vec3(0.08), disc(q, 0.84));
  c = mix(c, vec3(0.10, 0.16, 0.30) + 0.18 * max(0.0, q.y + 0.2), disc(q, 0.56));
  c = mix(c, vec3(0.75, 0.85, 1.0), 0.75 * disc(q - vec2(-0.2, 0.22), 0.12));
  c = mix(c, vec3(0.14), box(p - vec2(2.1, 0.62), vec2(0.52, 0.34), 0.1));
  c = mix(c, vec3(0.93, 0.95, 0.90), box(p - vec2(2.1, 0.62), vec2(0.43, 0.25), 0.05));
  c = mix(c, vec3(0.80, 0.15, 0.20), disc(p - vec2(2.1, -0.6), 0.27));
  float a = body + shade * (1.0 - body);
  gl_FragColor = vec4(toLin(c) * body, a);
}`

const QUAD_VERT = /* glsl */`
uniform vec4 uRect; varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(uRect.xy + position.xy * uRect.zw, 0.0, 1.0); }`

const premult = {
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
}

function quad(frag, uniforms, extra = {}) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT, fragmentShader: frag,
      uniforms: { uRect: { value: new THREE.Vector4(0, 0, 2, 2) }, ...uniforms },
      depthTest: false, depthWrite: false, ...extra,
    }))
  m.frustumCulled = false
  return m
}

export function makeTexture(source, { mip = true, repeat = false } = {}) {
  const t = new THREE.Texture(source)
  t.colorSpace = THREE.NoColorSpace
  t.generateMipmaps = mip
  t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter
  t.magFilter = THREE.LinearFilter
  t.anisotropy = 8
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.needsUpdate = true
  return t
}

export class Engine {
  constructor(canvas, paperCanvas) {
    this.canvas = canvas
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(1)
    this.renderer.autoClear = false
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 100)
    this.camera.position.z = VIEW_H / 2 / Math.tan((FOV / 2) * Math.PI / 180)
    this.liveSamples = 14

    const opts = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
    this.rtSample = new THREE.WebGLRenderTarget(4, 4, opts)
    this.rtAccum = new THREE.WebGLRenderTarget(4, 4, opts)

    this.paper = makeTexture(paperCanvas, { repeat: true })
    const blank = document.createElement('canvas'); blank.width = blank.height = 2
    this.blank = makeTexture(blank)

    this.scene = new THREE.Scene()
    this.bg = quad(/* glsl */`
      precision highp float; uniform sampler2D map; uniform vec2 uCrop; varying vec2 vUv; ${COLOR}
      void main(){ gl_FragColor = vec4(toLin(texture2D(map, (vUv - .5) * uCrop + .5).rgb), 1.0); }`,
      { map: { value: this.blank }, uCrop: { value: new THREE.Vector2(1, 1) } })
    this.bg.renderOrder = 0
    this.behind = quad(/* glsl */`
      precision highp float; uniform sampler2D map; varying vec2 vUv; ${COLOR}
      void main(){ vec4 c = texture2D(map, vUv); gl_FragColor = vec4(toLin(c.rgb / max(c.a, 1e-4)) * c.a, c.a); }`,
      { map: { value: this.blank } }, premult)
    this.behind.renderOrder = 1
    this.group = new THREE.Group()
    this.scene.add(this.bg, this.behind, this.group)

    const geo = new THREE.PlaneGeometry(1, 1, 14, 14)
    const line = new THREE.PlaneGeometry(40, 0.09, 120, 1), at = line.attributes.position
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + ropeY(at.getX(i)))
    const plain = (frag) => new THREE.ShaderMaterial({ vertexShader: PLAIN_VERT, fragmentShader: frag, side: THREE.DoubleSide, ...premult })
    this.rope = new THREE.Mesh(line, plain(ROPE_FRAG))
    this.rope.frustumCulled = false; this.rope.renderOrder = 5
    this.group.add(this.rope)
    this.printer = new THREE.Mesh(new THREE.PlaneGeometry(7, 4), plain(CAMERA_FRAG))
    this.printer.position.y = SLOT_Y - 1.47; this.printer.renderOrder = 3900
    this.group.add(this.printer)
    this.pegGeo = new THREE.PlaneGeometry(0.26, 0.86); this.pegMat = plain(PEG_FRAG)
    this.pool = Array.from({ length: POOL }, () => this.#makeCard(geo))

    this.addQuad = quad(/* glsl */`
      precision highp float; uniform sampler2D map; uniform float uW; varying vec2 vUv;
      void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb * uW, 1.0); }`,
      { map: { value: this.rtSample.texture }, uW: { value: 1 } },
      { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })
    this.addScene = new THREE.Scene().add(this.addQuad)

    this.finalQuad = quad(/* glsl */`
      precision highp float; uniform sampler2D map; uniform float uSeed, uVig; varying vec2 vUv; ${COLOR}
      void main(){
        vec3 c = texture2D(map, vUv).rgb;
        c = mix(c, 1.0 - exp(-(c - 0.8) * 5.0) * 0.2, step(0.8, c));
        c *= 1.0 - uVig * dot(vUv - .5, vUv - .5);
        c = toGam(c);
        c += (hash12(gl_FragCoord.xy + uSeed) - 0.5) * 0.014;
        gl_FragColor = vec4(c, 1.0);
      }`, { map: { value: this.rtAccum.texture }, uSeed: { value: 0 }, uVig: { value: 0.32 } })
    this.finalScene = new THREE.Scene().add(this.finalQuad)
    const overlay = `precision highp float; uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv); }`
    this.front = quad(overlay, { map: { value: this.blank } }, premult); this.front.renderOrder = 2
    this.dial = quad(overlay, { map: { value: this.blank } }, premult); this.dial.renderOrder = 1
    this.finalScene.add(this.dial, this.front)
  }

  #makeCard(geo) {
    const v2 = () => ({ value: new THREE.Vector2(1, 1) }), f = (v = 0) => ({ value: v })
    const shared = { uSize: v2(), uRadius: f(0.1), uBend: f(), uClip: f(-1e3) }
    const face = {
      ...shared, uWin: v2(), uTex: v2(), uPan: v2(), uWinY: f(), uSoft: f(), uMargin: f(0.05), uBack: f(),
      uAlpha: f(1), uExposure: f(1), uGlare: f(), uGlarePos: f(), uEdge: f(), uPaperK: f(1), uCapY: f(), uSeed: f(),
      uSat: f(1), uCon: f(1), uFade: f(), uGrain: f(), uGloss: f(1), uDevelop: f(1),
      uPaper: { value: new THREE.Vector3(1, 1, 1) }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uInk: { value: new THREE.Vector3() },
      map: { value: this.blank }, paper: { value: this.paper }, caption: { value: this.blank },
    }
    const shadow = { ...shared, uSoft: f(0.2), uMargin: f(0.2), uBack: f(0.02), uAlpha: f(0.4) }
    const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: CARD_VERT, fragmentShader: frag, uniforms, side: THREE.DoubleSide, ...premult })
    const node = new THREE.Group()
    node.rotation.order = 'ZYX'
    const s = new THREE.Mesh(geo, mat(SHADOW_FRAG, shadow))
    const edges = [0.075, 0.04].map((b) => new THREE.Mesh(geo, mat(CARD_FRAG, { ...face, uEdge: f(1), uBack: f(b) })))
    const m = new THREE.Mesh(geo, mat(CARD_FRAG, face))
    const peg = new THREE.Mesh(this.pegGeo, this.pegMat)
    node.add(s, ...edges, m, peg)
    node.children.forEach((c) => { c.frustumCulled = false })
    this.group.add(node)
    return { node, s, edges, m, peg, face, shadow }
  }

  setSize(w, h) {
    if (this.w === w && this.h === h) return
    this.w = w; this.h = h
    this.renderer.setSize(w, h, false)
    this.rtSample.setSize(w, h); this.rtAccum.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  setBackdrop(tex) { this.bg.material.uniforms.map.value = tex }
  setLayer(which, tex) { this[which].material.uniforms.map.value = tex }
  setDialRect(x, y, w, h) { this.dial.material.uniforms.uRect.value.set(x, y, w, h) }

  #layout(mode, fmt, zoom) {
    const vw = VIEW_H * this.w / this.h
    const g = this.group
    const f = FIT[mode], s = Math.min(1, vw / f.ref) * f.s
    g.scale.setScalar(s * zoom)
    g.position.set(mode === 'deck' ? 0.3 * s : 0, f.y ?? -5 + 5 * s, 0)
    this.rope.visible = mode === 'jemur'; this.printer.visible = mode === 'cetak'
    return { k: Math.min(f.h / fmt.h, f.maxW / fmt.w), half: vw / 2 / (s * zoom) }
  }

  /* cfg: { mode, count, format, zoom, depth, shutter, filter, paper, paperK, ink, gloss, getPhoto(pose) } */
  render(P, t, cfg, { samples } = {}) {
    const { renderer: R, camera } = this
    const fmt = FORMATS[cfg.format]
    const { k, half } = this.#layout(cfg.mode, fmt, cfg.zoom)
    const o = { depth: cfg.depth, w: fmt.w * k, h: fmt.h * k, wy: (fmt.h / 2 - fmt.top - fmt.wh / 2) * k, half }
    const sh = cfg.shutter

    const at = (tt) => poses(cfg.mode, P, tt, cfg.count, o)
    const travel = new Map()
    let maxTravel = 0
    if (sh > 0) {
      const a = new Map(at(t - sh / 2).map((c) => [c.key, c]))
      for (const c of at(t + sh / 2)) {
        const b = a.get(c.key)
        if (!b) continue
        const m = Math.hypot(c.x - b.x, c.y - b.y, (c.z - b.z) * 0.3) + (Math.abs(c.rz - b.rz) + Math.abs(c.ry - b.ry) + Math.abs(c.size - b.size)) * 2.2
        travel.set(c.key, m)
        maxTravel = Math.max(maxTravel, m)
      }
    }
    const px = maxTravel * this.h / VIEW_H
    const N = Math.max(1, Math.min(samples || this.liveSamples, Math.ceil(px / 2.5)))

    const img = this.bg.material.uniforms.map.value.image
    if (img && img.width) {
      const ia = img.width / img.height, sa = this.w / this.h
      this.bg.material.uniforms.uCrop.value.set(ia > sa ? sa / ia : 1, ia > sa ? 1 : ia / sa)
    }

    R.setRenderTarget(this.rtAccum); R.setClearColor(0, 0); R.clear()
    this.addQuad.material.uniforms.uW.value = 1 / N
    for (let i = 0; i < N; i++) {
      const tt = N === 1 ? t : t + sh * ((i + 0.5) / N - 0.5)
      this.#place(at(tt), cfg, fmt, k, travel, N)
      R.setRenderTarget(this.rtSample); R.clear(); R.render(this.scene, camera)
      R.setRenderTarget(this.rtAccum); R.render(this.addScene, camera)
    }
    R.setRenderTarget(null)
    this.finalQuad.material.uniforms.uSeed.value = (t * 61.7) % 97
    R.render(this.finalScene, camera)
    return N
  }

  #place(list, cfg, fmt, k, travel, N) {
    const f = cfg.filter
    this.pool.forEach((card, i) => {
      const c = list[i]
      card.node.visible = !!c && c.alpha > 0.002
      if (!card.node.visible) return
      const { node, face, shadow, s, m, edges, peg } = card
      node.position.set(c.x, c.y, c.z)
      node.rotation.set(c.rx, c.ry, c.rz)
      node.scale.setScalar(k * c.size)
      const photo = cfg.getPhoto(c)
      // each sub-sample is softened by about the gap to the next one, which hides stepping
      const soft = (0.55 * (travel.get(c.key) || 0) / N + c.defocus * cfg.depth) / (k * c.size)
      face.uClip.value = c.clip / k; face.uDevelop.value = c.develop
      face.uSize.value.set(fmt.w, fmt.h)
      face.uWin.value.set(fmt.ww, fmt.wh)
      face.uWinY.value = fmt.h / 2 - fmt.top - fmt.wh / 2
      face.uCapY.value = -fmt.h / 2 + (fmt.h - fmt.top - fmt.wh) * 0.53
      face.uRadius.value = fmt.r
      face.uBend.value = c.bend
      face.uSoft.value = soft
      face.uMargin.value = 0.06 + soft * 1.1
      face.uAlpha.value = c.alpha
      face.uExposure.value = c.exposure
      face.uGlare.value = c.glare
      face.uGlarePos.value = c.glarePos
      face.uGloss.value = cfg.gloss
      face.uPaperK.value = cfg.paperK
      face.uPaper.value.fromArray(cfg.paper)
      face.uInk.value.fromArray(cfg.ink)
      face.uSeed.value = photo.seed
      face.uSat.value = f.sat; face.uCon.value = f.con; face.uFade.value = f.fade; face.uGrain.value = f.grain
      face.uTint.value.fromArray(f.tint)
      face.map.value = photo.tex
      face.uTex.value.set(photo.w, photo.h)
      face.uPan.value.set(photo.pan, -photo.pan)
      face.caption.value = photo.caption || this.blank
      shadow.uSoft.value = 0.14 + c.lift * 0.4 + soft
      shadow.uMargin.value = shadow.uSoft.value * 1.1
      shadow.uAlpha.value = 0.5 * c.shadow * c.alpha
      s.position.set(0.05 + c.lift * 0.16, -0.08 - c.lift * 0.26, 0)
      const turned = Math.abs(c.ry) > 0.06
      edges[0].visible = edges[1].visible = turned
      const ro = 10 + Math.round(c.order * 40)
      s.renderOrder = ro; edges[0].renderOrder = ro + 1; edges[1].renderOrder = ro + 2; m.renderOrder = ro + 3
      peg.visible = c.peg; peg.renderOrder = ro + 4; peg.position.set(0, fmt.h / 2 - 0.12 / k, 0.02)
    })
  }
}
