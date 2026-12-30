import * as THREE from 'three'
import { galaxy, portrait, bars, graph, sphere } from './shapes.js'
import { buildGraph } from './graphData.js'

const SHAPES = 5
const MAX_NODES = 64
const RIPPLES = 4
const PULSES = 6
export const DESKTOP_N = 16000
export const MOBILE_N = 7000
export const isMobileDevice = () => window.innerWidth < 760 || window.matchMedia('(hover: none), (pointer: coarse)').matches

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uShape;      // 0..4, fractional while morphing
  uniform float uIntro;      // 0 -> 1 on load
  uniform float uSize;
  uniform float uPR;
  uniform vec3  uMouse;      // world-space cursor on z=0 plane
  uniform float uMouseOn;
  uniform float uDotPx;      // portrait grid spacing in CSS px at the camera distance
  uniform vec3  uOff[${SHAPES}];
  uniform float uScale[${SHAPES}];
  uniform float uYaw[${SHAPES}];
  uniform float uPitch[${SHAPES}];
  // effects
  uniform vec4  uRip[${RIPPLES}];   // click shockwaves: xy world, start time, strength
  uniform float uWarp;              // -1..1 scroll speed
  uniform vec4  uPulse[${PULSES}];  // typing pulses: start time, start angle, direction, strength
  uniform float uBurst;             // start time of the send burst
  uniform float uFocus;             // 0..1 graph focus strength
  uniform float uFocusId;           // focused node id
  uniform float uNb[${MAX_NODES}];  // 1 for the focused node and its neighbours

  attribute vec3 p0; attribute vec3 p1; attribute vec3 p2; attribute vec3 p3; attribute vec3 p4;
  attribute vec4 aToneA; attribute float aTone4;
  attribute float aRand;
  attribute vec2 aNode;              // graph node ids (same twice for node particles, endpoints for edges)

  varying vec3 vColor;
  varying float vAlpha;
  varying float vCrisp;
  varying float vStretch;

  vec3 shapePos(int k){
    if(k==0) return p0; if(k==1) return p1; if(k==2) return p2; if(k==3) return p3; return p4;
  }
  float shapeTone(int k){
    if(k==0) return aToneA.x; if(k==1) return aToneA.y; if(k==2) return aToneA.z; if(k==3) return aToneA.w; return aTone4;
  }
  vec3 place(int k){
    vec3 p = shapePos(k);
    float cy = cos(uYaw[k]), sy = sin(uYaw[k]);
    p = vec3(p.x*cy + p.z*sy, p.y, -p.x*sy + p.z*cy);
    float cx = cos(uPitch[k]), sx = sin(uPitch[k]);
    p = vec3(p.x, p.y*cx - p.z*sx, p.y*sx + p.z*cx);
    return p * uScale[k] + uOff[k];
  }

  const vec3 ICE   = vec3(0.56, 0.83, 1.0);
  const vec3 AMBER = vec3(1.0, 0.71, 0.29);
  const vec3 DEEP  = vec3(0.20, 0.27, 0.62);

  vec3 shapeColor(int k, float t){
    if(k==1) return mix(DEEP, vec3(1.0, 0.88, 0.72), smoothstep(0.02, 0.9, t));
    return mix(ICE, AMBER, t);
  }
  float shapeAlpha(int k, float t){
    if(k==1) return 0.1 + 0.8 * t;
    if(k==2) return 0.3 + 0.9 * t;
    if(k==0) return 0.6 + 0.6 * t;
    return 0.55 + 0.45 * t;
  }

  void main(){
    float s = clamp(uShape, 0.0, ${SHAPES - 1}.0);
    int a = int(floor(s));
    int b = min(a + 1, ${SHAPES - 1});
    float f = s - float(a);
    // staggered per-particle morph
    float fs = smoothstep(0.0, 1.0, clamp((f - aRand * 0.35) / 0.65, 0.0, 1.0));

    float pw = (a == 1 ? 1.0 - fs : 0.0) + (b == 1 ? fs : 0.0);
    vec3 pa = place(a), pb = place(b);
    vec3 pos = mix(pa, pb, fs);

    // swirl in-flight particles: strongest mid-morph
    float flight = sin(fs * 3.14159);
    float ph = aRand * 6.2831 + uTime * 0.6;
    pos += vec3(sin(ph + pos.y * 1.3), cos(ph * 1.1 + pos.x * 1.2), sin(ph * 0.9 + pos.z)) * flight * 0.38;

    // idle breathing
    pos += vec3(sin(uTime * 0.7 + aRand * 40.0), cos(uTime * 0.6 + aRand * 31.0), sin(uTime * 0.5 + aRand * 17.0)) * 0.018 * (1.0 - pw * 0.92);

    // intro burst from the centre
    float intro = clamp(uIntro * 1.5 - aRand * 0.5, 0.0, 1.0);
    intro = 1.0 - pow(1.0 - intro, 3.0);
    pos = mix(vec3(0.0, 0.0, 0.0) + (vec3(aRand, fract(aRand * 7.3), fract(aRand * 13.1)) - 0.5) * 0.2, pos, intro);

    // cursor repulsion (world space)
    vec2 d = pos.xy - uMouse.xy;
    float dist = length(d);
    float push = exp(-dist * dist / 0.16) * uMouseOn;
    pos.xy += normalize(d + 1e-4) * push * 0.42;
    pos.z  += push * 0.25;

    // click shockwaves: an expanding ring that shoves particles outward
    float rip = 0.0;
    for (int i = 0; i < ${RIPPLES}; i++) {
      vec4 R = uRip[i];
      float age = uTime - R.z;
      if (R.w <= 0.0 || age < 0.0 || age > 3.0) continue;
      vec2 dd = pos.xy - R.xy;
      float dl = length(dd);
      float ring = exp(-pow((dl - age * 5.5) / 0.45, 2.0)) * exp(-age * 1.3) * R.w;
      pos.xy += normalize(dd + 1e-4) * ring * 0.5;
      pos.z += ring * 0.6;
      rip += ring;
    }

    // contact sphere: typing pulses run around the ring, sending bursts the whole sphere out
    float sw = (a == 4 ? 1.0 - fs : 0.0) + (b == 4 ? fs : 0.0);
    float pul = 0.0;
    if (sw > 0.01) {
      float ringness = smoothstep(2.55, 2.8, length(p4));
      float ang = atan(p4.z, p4.x);
      for (int i = 0; i < ${PULSES}; i++) {
        vec4 P = uPulse[i];
        float age = uTime - P.x;
        if (P.w <= 0.0 || age < 0.0 || age > 2.6) continue;
        float head = P.y + P.z * age * 3.4;
        float dA = abs(mod(ang - head + 3.14159, 6.28318) - 3.14159);
        pul += exp(-dA * dA / 0.05) * exp(-age * 1.0) * P.w * ringness;
      }
      vec3 dir = normalize(pos - uOff[4] + 1e-4);
      pos += dir * pul * 0.22 * sw;
      float bage = uTime - uBurst;
      if (uBurst > 0.0 && bage > 0.0 && bage < 4.0) {
        float amp = (1.0 - exp(-bage * 7.0)) * exp(-bage * 1.5) * (1.6 + aRand * 1.4);
        pos += dir * amp * sw;
        pul += amp * 0.25;
      }
    }

    // knowledge graph focus: light a node, its edges and neighbours; dim the rest
    float gw = (a == 3 ? 1.0 - fs : 0.0) + (b == 3 ? fs : 0.0);
    int na = int(aNode.x + 0.5), nb = int(aNode.y + 0.5);
    float lit = na == nb ? uNb[na] : ((abs(aNode.x - uFocusId) < 0.5 || abs(aNode.y - uFocusId) < 0.5) ? 1.0 : 0.0);
    float hl = lit * uFocus * gw;
    float dim = (1.0 - lit) * uFocus * gw;

    // fast scroll: stream particles into light streaks
    float wv = uWarp;
    pos.y += wv * (0.25 + aRand) * 0.8;
    pos.z += abs(wv) * aRand * 1.4;
    vStretch = 1.0 + abs(wv) * (2.0 + aRand * 5.0);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float ta = shapeTone(a), tb = shapeTone(b);
    vColor = mix(shapeColor(a, ta), shapeColor(b, tb), fs);
    vColor = mix(vColor, vec3(1.0), push * 0.6 * (1.0 - pw * 0.6));
    vColor = mix(vColor, vec3(1.0, 0.93, 0.8), clamp(rip * 0.8 + pul * 0.9, 0.0, 1.0));
    vColor = mix(vColor, vec3(1.0, 0.78, 0.42), hl * 0.85);
    vAlpha = mix(shapeAlpha(a, ta), shapeAlpha(b, tb), fs) * intro;
    vAlpha *= (1.0 - dim * 0.78) * (1.0 + hl * 0.9) * (1.0 + rip * 0.8 + pul) / (1.0 + abs(wv) * 0.6);

    // the portrait reads like a halftone: even dots, sized by the photo's brightness
    float tp = a == 1 ? ta : tb;
    float jitter = mix(0.55 + aRand * 0.9, 0.92 + aRand * 0.16, pw);
    float size = uSize * jitter * (1.0 + push * 0.8) * (1.0 + flight * 0.5) * (6.0 / -mv.z);
    // halftone dot: diameter tracks brightness, from a speck to just touching its neighbours
    float dot = uDotPx * (11.0 / -mv.z) * (0.28 + 1.05 * tp) * (1.0 + push * 0.25);
    float fx = (1.0 + rip * 0.9 + pul * 1.2) * (1.0 + hl * 0.7);
    gl_PointSize = mix(size, dot, pw * (1.0 - flight)) * uPR * fx * vStretch;
    vCrisp = pw * (1.0 - flight);
  }
`

const fragment = /* glsl */ `
  uniform float uFade;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vCrisp;
  varying float vStretch;
  void main(){
    vec2 c = gl_PointCoord - 0.5;
    c.x *= vStretch;   // tall, thin streak while warping
    float d = length(c);
    if(d > 0.5) discard;
    float soft = pow(smoothstep(0.5, 0.0, d), 1.6);
    float crisp = smoothstep(0.5, 0.36, d);
    float a = mix(soft, crisp, vCrisp);
    gl_FragColor = vec4(vColor, a * vAlpha * uFade);
  }
`

export default class ParticleScene {
  constructor(canvas, { portraitData, mobile, reducedMotion }) {
    this.canvas = canvas
    this.mobile = mobile
    this.reduced = reducedMotion
    this.N = mobile ? MOBILE_N : DESKTOP_N
    this.target = 0
    this.shape = 0
    this.fadeTarget = 1
    this.mouse = new THREE.Vector2(9, 9)
    this.mouseWorld = new THREE.Vector3(99, 99, 0)
    this.mouseOn = 0
    this.pointer = new THREE.Vector2()
    this.clock = new THREE.Timer()
    this.running = true

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 1.75))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer = renderer

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
    this.camera.position.set(0, 0, 11)

    const geo = new THREE.BufferGeometry()
    this.graphData = buildGraph()
    const g3 = graph(this.N, this.graphData)
    this.nodePos = g3.nodePos
    const gens = [galaxy(this.N), portrait(this.N, portraitData), bars(this.N), g3, sphere(this.N)]
    gens.forEach((g, k) => geo.setAttribute('p' + k, new THREE.BufferAttribute(g.pos, 3)))
    geo.setAttribute('position', new THREE.BufferAttribute(gens[0].pos, 3))
    const toneA = new Float32Array(this.N * 4)
    for (let i = 0; i < this.N; i++) for (let k = 0; k < 4; k++) toneA[i * 4 + k] = gens[k].tone[i]
    geo.setAttribute('aToneA', new THREE.BufferAttribute(toneA, 4))
    geo.setAttribute('aTone4', new THREE.BufferAttribute(gens[4].tone, 1))
    const rand = new Float32Array(this.N)
    for (let i = 0; i < this.N; i++) rand[i] = Math.random()
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1))
    geo.setAttribute('aNode', new THREE.BufferAttribute(g3.nodeAB, 2))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50)

    this.uniforms = {
      uTime: { value: 0 },
      uShape: { value: 0 },
      uIntro: { value: reducedMotion ? 1 : 0 },
      uSize: { value: mobile ? 4.4 : 3.6 },
      uPR: { value: renderer.getPixelRatio() },
      uMouse: { value: this.mouseWorld },
      uMouseOn: { value: 0 },
      uDotPx: { value: 4 },
      uFade: { value: 1 },
      uOff: { value: Array.from({ length: SHAPES }, () => new THREE.Vector3()) },
      uScale: { value: new Array(SHAPES).fill(1) },
      uYaw: { value: new Array(SHAPES).fill(0) },
      uPitch: { value: new Array(SHAPES).fill(0) },
      uRip: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0)) },
      uWarp: { value: 0 },
      uPulse: { value: Array.from({ length: PULSES }, () => new THREE.Vector4(-99, 0, 1, 0)) },
      uBurst: { value: 0 },
      uFocus: { value: 0 },
      uFocusId: { value: -1 },
      uNb: { value: new Array(MAX_NODES).fill(0) },
    }
    this.ripI = 0; this.pulseI = 0; this.velocity = 0; this.warp = 0
    this.focusName = null; this.hoverNode = -1; this.overStage = false
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.points = new THREE.Points(geo, mat)
    this.points.frustumCulled = false
    this.scene.add(this.points)

    this.raycastPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
    this.ray = new THREE.Raycaster()

    this.onResize = this.onResize.bind(this)
    this.onMove = this.onMove.bind(this)
    this.onLeave = () => { this.mouseOn = 0 }
    this.tick = this.tick.bind(this)
    window.addEventListener('resize', this.onResize)
    window.addEventListener('pointermove', this.onMove, { passive: true })
    // touch: particles part around a finger while it moves
    this.onTouch = (e) => {
      const t = e.touches[0]
      if (!t) return
      this.touchOn = true
      this.onMove({ clientX: t.clientX, clientY: t.clientY, pointerType: 'touch' })
    }
    this.onTouchEnd = () => { this.touchOn = false; this.mouseOn = 0 }
    window.addEventListener('touchstart', this.onTouch, { passive: true })
    window.addEventListener('touchmove', this.onTouch, { passive: true })
    window.addEventListener('touchend', this.onTouchEnd, { passive: true })
    document.addEventListener('pointerleave', this.onLeave)

    // click / tap anywhere: shockwave from that point
    this.onDown = (e) => {
      if (this.reduced || e.target.closest?.('input, textarea, select')) return
      const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
      this.ray.setFromCamera(ndc, this.camera)
      const hit = new THREE.Vector3()
      if (!this.ray.ray.intersectPlane(this.raycastPlane, hit)) return
      this.uniforms.uRip.value[this.ripI].set(hit.x, hit.y, this.clock.getElapsed(), 1)
      this.ripI = (this.ripI + 1) % RIPPLES
    }
    window.addEventListener('pointerdown', this.onDown, { passive: true })

    // page-level events from the UI
    this.onFocusEv = (e) => { this.focusName = e.detail || null }
    this.onPulseEv = () => {
      const t = this.clock.getElapsed()
      this.uniforms.uPulse.value[this.pulseI].set(t, Math.random() * Math.PI * 2, Math.random() < 0.5 ? 1 : -1, 1)
      this.pulseI = (this.pulseI + 1) % PULSES
    }
    this.onBurstEv = () => { if (!this.reduced) this.uniforms.uBurst.value = this.clock.getElapsed() }
    window.addEventListener('graph:focus', this.onFocusEv)
    window.addEventListener('sphere:pulse', this.onPulseEv)
    window.addEventListener('sphere:burst', this.onBurstEv)

    // labels for graph nodes
    this.labels = document.createElement('div')
    this.labels.className = 'graph-labels'
    this.labels.setAttribute('aria-hidden', 'true')
    document.body.appendChild(this.labels)
    this.labelEls = []

    this.onResize()
    renderer.setAnimationLoop(this.tick)
  }

  // where each shape sits on screen, so it never fights the text column
  layout() {
    const w = window.innerWidth
    const halfW = this.viewHalfWidth
    const narrow = w < 900
    const u = this.uniforms
    const fit = Math.min(1, (halfW * 2) / 12)
    if (narrow) {
      const s = Math.min(1, halfW / 3.3)
      u.uOff.value[0].set(0.3, 1.7, -2)
      u.uOff.value[1].set(0, 0.6, -0.6)
      u.uOff.value[2].set(0, 0.4, -1.4)
      u.uOff.value[3].set(0, 0, -1.6)
      u.uOff.value[4].set(0, 0.3, -1.2)
      u.uScale.value = [s * 1.05, s * 1.05, s * 0.85, s * 0.9, s * 0.95]
    } else {
      u.uOff.value[0].set(halfW * 0.55, 0.3, -0.8)
      u.uOff.value[1].set(-halfW * 0.5, -0.15, 0)
      u.uOff.value[2].set(halfW * 0.45, 0.1, 0)
      u.uOff.value[3].set(halfW * 0.5, 0, 0)
      u.uOff.value[4].set(halfW * 0.56, 0, -0.6)
      u.uScale.value = [1.0 * fit, 1.02 * fit, 0.68 * fit, 0.92 * fit, 1.0 * fit]
    }
  }

  // node position on screen (CSS px), mirroring place() for shape 3
  nodeScreen(i, out) {
    const u = this.uniforms, p = this.nodePos[i]
    const cy = Math.cos(u.uYaw.value[3]), sy = Math.sin(u.uYaw.value[3])
    let x = p[0] * cy + p[2] * sy, y = p[1], z = -p[0] * sy + p[2] * cy
    const cx = Math.cos(u.uPitch.value[3]), sx = Math.sin(u.uPitch.value[3])
    const y2 = y * cx - z * sx, z2 = y * sx + z * cx
    const sc = u.uScale.value[3], o = u.uOff.value[3]
    out.set(x * sc + o.x, y2 * sc + o.y, z2 * sc + o.z).project(this.camera)
    return [(out.x + 1) / 2 * window.innerWidth, (1 - out.y) / 2 * window.innerHeight]
  }

  updateGraph(dt) {
    const u = this.uniforms, nodes = this.graphData.nodes
    const s = this.shape, gw = Math.max(0, 1 - Math.abs(s - 3))
    const v3 = this.v3 || (this.v3 = new THREE.Vector3())
    let focus = -1
    if (gw > 0.85) {
      if (this.focusName && this.graphData.index.has(this.focusName)) focus = this.graphData.index.get(this.focusName)
      else if (this.overStage && this.pointerPx && !this.mobile) {
        let best = 30, bi = -1
        for (let i = 0; i < nodes.length; i++) {
          const [x, y] = this.nodeScreen(i, v3)
          const d = Math.hypot(x - this.pointerPx[0], y - this.pointerPx[1])
          if (d < best) { best = d; bi = i }
        }
        focus = bi
      }
    }
    if (focus !== this.hoverNode) {
      this.hoverNode = focus
      if (focus >= 0) {
        u.uFocusId.value = focus
        const nb = this.graphData.neighbours[focus]
        for (let i = 0; i < 64; i++) u.uNb.value[i] = i === focus || nb.has(i) ? 1 : 0
      }
      document.documentElement.classList.toggle('graph-hover', focus >= 0 && this.overStage)
    }
    u.uFocus.value += ((focus >= 0 ? 1 : 0) - u.uFocus.value) * Math.min(1, dt * 8)
    this.renderLabels(focus, gw, v3)
  }

  renderLabels(focus, gw, v3) {
    const show = focus >= 0 && gw > 0.85
    const nodes = this.graphData.nodes
    const ids = show ? [focus, ...this.graphData.neighbours[focus]] : []
    while (this.labelEls.length < ids.length) {
      const el = document.createElement('div')
      el.className = 'graph-label'
      el.innerHTML = '<b></b><span></span>'
      this.labels.appendChild(el)
      this.labelEls.push(el)
    }
    this.labelEls.forEach((el, k) => {
      const i = ids[k]
      if (i === undefined) { el.classList.remove('is-on'); return }
      const [x, y] = this.nodeScreen(i, v3)
      const flip = x > window.innerWidth - 300 // keep labels on screen
      el.style.transform = flip
        ? `translate(${(x - 10).toFixed(1)}px, ${y.toFixed(1)}px) translateX(-100%)`
        : `translate(${(x + 10).toFixed(1)}px, ${y.toFixed(1)}px)`
      el.classList.toggle('is-flip', flip)
      el.classList.add('is-on')
      el.classList.toggle('is-main', k === 0)
      el.firstChild.textContent = nodes[i].name
      el.lastChild.textContent = k === 0 ? nodes[i].detail : ''
    })
  }

  // node position on screen (CSS px), mirroring place() for shape 3
  nodeScreen(i, out) {
    const u = this.uniforms, p = this.nodePos[i]
    const cy = Math.cos(u.uYaw.value[3]), sy = Math.sin(u.uYaw.value[3])
    let x = p[0] * cy + p[2] * sy, y = p[1], z = -p[0] * sy + p[2] * cy
    const cx = Math.cos(u.uPitch.value[3]), sx = Math.sin(u.uPitch.value[3])
    const y2 = y * cx - z * sx, z2 = y * sx + z * cx
    const sc = u.uScale.value[3], o = u.uOff.value[3]
    out.set(x * sc + o.x, y2 * sc + o.y, z2 * sc + o.z).project(this.camera)
    return [(out.x + 1) / 2 * window.innerWidth, (1 - out.y) / 2 * window.innerHeight]
  }

  updateGraph(dt) {
    const u = this.uniforms, nodes = this.graphData.nodes
    const s = this.shape, gw = Math.max(0, 1 - Math.abs(s - 3))
    const v3 = this.v3 || (this.v3 = new THREE.Vector3())
    let focus = -1
    if (gw > 0.85) {
      if (this.focusName && this.graphData.index.has(this.focusName)) focus = this.graphData.index.get(this.focusName)
      else if (this.overStage && this.pointerPx && !this.mobile) {
        let best = 30, bi = -1
        for (let i = 0; i < nodes.length; i++) {
          const [x, y] = this.nodeScreen(i, v3)
          const d = Math.hypot(x - this.pointerPx[0], y - this.pointerPx[1])
          if (d < best) { best = d; bi = i }
        }
        focus = bi
      }
    }
    if (focus !== this.hoverNode) {
      this.hoverNode = focus
      if (focus >= 0) {
        u.uFocusId.value = focus
        const nb = this.graphData.neighbours[focus]
        for (let i = 0; i < 64; i++) u.uNb.value[i] = i === focus || nb.has(i) ? 1 : 0
      }
      document.documentElement.classList.toggle('graph-hover', focus >= 0 && this.overStage)
    }
    u.uFocus.value += ((focus >= 0 ? 1 : 0) - u.uFocus.value) * Math.min(1, dt * 8)
    this.renderLabels(focus, gw, v3)
  }

  renderLabels(focus, gw, v3) {
    const show = focus >= 0 && gw > 0.85
    const nodes = this.graphData.nodes
    const ids = show ? [focus, ...this.graphData.neighbours[focus]] : []
    while (this.labelEls.length < ids.length) {
      const el = document.createElement('div')
      el.className = 'graph-label'
      el.innerHTML = '<b></b><span></span>'
      this.labels.appendChild(el)
      this.labelEls.push(el)
    }
    this.labelEls.forEach((el, k) => {
      const i = ids[k]
      if (i === undefined) { el.classList.remove('is-on'); return }
      const [x, y] = this.nodeScreen(i, v3)
      const flip = x > window.innerWidth - 300 // keep labels on screen
      el.style.transform = flip
        ? `translate(${(x - 10).toFixed(1)}px, ${y.toFixed(1)}px) translateX(-100%)`
        : `translate(${(x + 10).toFixed(1)}px, ${y.toFixed(1)}px)`
      el.classList.toggle('is-flip', flip)
      el.classList.add('is-on')
      el.classList.toggle('is-main', k === 0)
      el.firstChild.textContent = nodes[i].name
      el.lastChild.textContent = k === 0 ? nodes[i].detail : ''
    })
  }

  // portrait grid spacing (0.03 world units at 16k points) converted to on-screen px
  updateDot() {
    const pxPerUnit = window.innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.position.z)
    this.uniforms.uDotPx.value = 0.03 * Math.sqrt(16000 / this.N) * this.uniforms.uScale.value[1] * pxPerUnit
  }

  onResize() {
    const w = window.innerWidth, h = window.innerHeight
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.position.z
    this.viewHalfWidth = halfH * this.camera.aspect
    this.layout()
    this.updateDot()
  }

  onMove(e) {
    if (e.pointerType === 'touch' && !this.touchOn) return
    this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
    this.pointerPx = [e.clientX, e.clientY]
    this.overStage = !!e.target?.closest?.('.graph-stage')
    // over the graph, keep particles still so nodes can be picked
    this.mouseOn = this.reduced || this.overStage ? 0 : 1
  }

  setTarget(v) { this.target = v }
  setVelocity(v) { this.velocity = v }
  setFade(v) { this.fadeTarget = v }
  playIntro(duration = 2.2) {
    if (this.reduced) return
    this.introStart = this.clock.getElapsed()
    this.introDur = duration
  }

  tick() {
    if (!this.running) return
    this.clock.update()
    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.getElapsed()
    const u = this.uniforms
    u.uTime.value = t

    if (this.introStart !== undefined) {
      u.uIntro.value = Math.min(1, (t - this.introStart) / this.introDur)
    }

    const k = this.reduced ? 1 : 1 - Math.pow(0.02, dt)
    this.shape += (this.target - this.shape) * Math.min(1, k * 1.6)
    if (Math.abs(this.target - this.shape) < 0.0005) this.shape = this.target
    u.uShape.value = this.shape
    u.uFade.value += (this.fadeTarget - u.uFade.value) * Math.min(1, dt * 4)
    u.uMouseOn.value += (this.mouseOn - u.uMouseOn.value) * Math.min(1, dt * 5)

    // per-shape motion
    const px = this.pointer.x, py = this.pointer.y
    const drift = this.reduced ? 0 : 1
    u.uYaw.value[0] = t * 0.04 * drift + px * 0.15
    u.uPitch.value[0] = py * 0.08
    u.uYaw.value[1] = px * 0.45 * drift
    u.uPitch.value[1] = -py * 0.18 * drift
    u.uYaw.value[2] = Math.sin(t * 0.25) * 0.12 * drift + px * 0.3
    u.uPitch.value[2] = -py * 0.1
    // the graph turns slowly, and holds still while a node is focused
    this.graphYaw = (this.graphYaw || 0) + dt * 0.06 * drift * (1 - u.uFocus.value)
    u.uYaw.value[3] = this.graphYaw + px * 0.35 * (1 - u.uFocus.value * 0.8)
    u.uPitch.value[3] = -py * 0.15
    u.uYaw.value[4] = t * 0.12 * drift
    u.uPitch.value[4] = -py * 0.2

    // camera parallax
    const cam = this.camera
    cam.position.x += (px * 0.35 * drift - cam.position.x) * Math.min(1, dt * 2)
    cam.position.y += (py * 0.2 * drift - cam.position.y) * Math.min(1, dt * 2)
    cam.lookAt(0, 0, 0)

    // cursor in world space
    this.ray.setFromCamera(this.pointer, cam)
    const hit = new THREE.Vector3()
    if (this.ray.ray.intersectPlane(this.raycastPlane, hit)) this.mouseWorld.lerp(hit, Math.min(1, dt * 10))

    // warp: only fast scrolling counts, eased in and out
    const v = this.reduced ? 0 : this.velocity
    const wTarget = Math.sign(v) * Math.min(1, Math.max(0, Math.abs(v) - 14) / 60)
    this.warp += (wTarget - this.warp) * Math.min(1, dt * (Math.abs(wTarget) > Math.abs(this.warp) ? 6 : 3))
    u.uWarp.value = this.warp
    this.velocity *= Math.pow(0.001, dt) // decays if scroll events stop

    this.updateGraph(dt)
    this.renderer.render(this.scene, cam)

    // fps sample for the HUD
    this.frames = (this.frames || 0) + 1
    if (t - (this.fpsT || 0) > 0.5) { this.fps = Math.round(this.frames / (t - (this.fpsT || 0))); this.frames = 0; this.fpsT = t }
  }

  dispose() {
    this.running = false
    this.renderer.setAnimationLoop(null)
    window.removeEventListener('resize', this.onResize)
    window.removeEventListener('pointermove', this.onMove)
    document.removeEventListener('pointerleave', this.onLeave)
    window.removeEventListener('touchstart', this.onTouch)
    window.removeEventListener('touchmove', this.onTouch)
    window.removeEventListener('touchend', this.onTouchEnd)
    window.removeEventListener('pointerdown', this.onDown)
    window.removeEventListener('graph:focus', this.onFocusEv)
    window.removeEventListener('sphere:pulse', this.onPulseEv)
    window.removeEventListener('sphere:burst', this.onBurstEv)
    this.labels.remove()
    document.documentElement.classList.remove('graph-hover')
    this.points.geometry.dispose()
    this.points.material.dispose()
    this.renderer.dispose()
  }
}
