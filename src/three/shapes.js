// Each generator fills `pos` (N*3) and `tone` (N) for one morph target.
// All shapes are authored centred at the origin, roughly 5 world units tall.

function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const gauss = (r) => {
  const u = 1 - r(), v = r()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function rotate(pos, rx, ry) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry)
  for (let i = 0; i < pos.length; i += 3) {
    let x = pos[i], y = pos[i + 1], z = pos[i + 2]
    const y1 = y * cx - z * sx, z1 = y * sx + z * cx
    pos[i] = x * cy + z1 * sy
    pos[i + 1] = y1
    pos[i + 2] = -x * sy + z1 * cy
  }
}

// 0 — spiral galaxy: "raw data before it has a shape"
export function galaxy(N) {
  const r = mulberry(11), pos = new Float32Array(N * 3), tone = new Float32Array(N)
  const arms = 3
  for (let i = 0; i < N; i++) {
    const core = r() < 0.24
    let rad, ang, y
    if (core) {
      rad = Math.abs(gauss(r)) * 0.45
      ang = r() * Math.PI * 2
      y = gauss(r) * 0.22
    } else {
      rad = 0.3 + Math.pow(r(), 0.9) * 3.9
      ang = (Math.floor(r() * arms) / arms) * Math.PI * 2 + rad * 1.25 + gauss(r) * (0.1 + 0.06 / rad)
      y = gauss(r) * 0.08 * (1.2 - rad / 5)
    }
    pos[i * 3] = Math.cos(ang) * rad + gauss(r) * 0.06
    pos[i * 3 + 1] = y
    pos[i * 3 + 2] = Math.sin(ang) * rad + gauss(r) * 0.06
    tone[i] = core ? 1 : Math.max(0, 1 - rad / 3.2) * 0.9 + r() * 0.1
  }
  rotate(pos, 0.9, 0.3)
  return { pos, tone }
}

// 1 — portrait from pre-sampled photo points (x, y, z, luminance)
export function portrait(N, data) {
  const pos = new Float32Array(N * 3), tone = new Float32Array(N)
  const P = data.length / 4
  const r = mulberry(5)
  for (let i = 0; i < N; i++) {
    const j = i % P
    pos[i * 3] = data[j * 4]
    pos[i * 3 + 1] = data[j * 4 + 1]
    pos[i * 3 + 2] = data[j * 4 + 2] + (i >= P ? gauss(r) * 0.05 : 0)
    tone[i] = data[j * 4 + 3]
  }
  return { pos, tone }
}

// 2 — isometric 3D bar chart with a trend line: the day job
export function bars(N) {
  const r = mulberry(23), pos = new Float32Array(N * 3), tone = new Float32Array(N)
  const cols = 8, rows = 2, w = 0.42, gx = 0.3, gz = 0.5
  const series = [
    [0.9, 1.3, 1.1, 1.8, 2.2, 2.0, 2.9, 3.4],
    [0.6, 0.9, 1.0, 1.2, 1.6, 1.5, 2.1, 2.5],
  ]
  const span = cols * (w + gx) - gx, depth = rows * (w + gz) - gz
  const maxH = 3.4
  const bar = (ci, rj) => [ci * (w + gx) - span / 2, rj * (w + gz) - depth / 2, series[rj][ci]]
  const trendShare = 0.1, floorShare = 0.12
  for (let i = 0; i < N; i++) {
    const q = r()
    let x, y, z, t
    if (q < floorShare) {
      // floor grid lines
      const alongX = r() < 0.5
      const pad = 0.6
      if (alongX) { x = -span / 2 - pad + r() * (span + pad * 2); z = -depth / 2 - pad + Math.round(r() * 6) / 6 * (depth + pad * 2) }
      else { z = -depth / 2 - pad + r() * (depth + pad * 2); x = -span / 2 - pad + Math.round(r() * 12) / 12 * (span + pad * 2) }
      y = 0; t = 0.0
    } else if (q < floorShare + trendShare) {
      // trend line floating over the front row tops
      const u = r() * (cols - 1), c0 = Math.floor(u), f = u - c0
      const A = bar(c0, 0), B = bar(Math.min(cols - 1, c0 + 1), 0)
      x = A[0] + w / 2 + (B[0] - A[0]) * f
      z = A[1] - 0.12
      y = A[2] + (B[2] - A[2]) * f + 0.45
      x += gauss(r) * 0.01; y += gauss(r) * 0.01
      t = 1
    } else {
      const b = Math.floor(r() * cols * rows)
      const ci = b % cols, rj = Math.floor(b / cols)
      const [x0, z0, h] = bar(ci, rj)
      const e = r()
      if (e < 0.62) {
        // 12 wireframe edges
        const k = Math.floor(r() * 12), u = r()
        const ex = [0, w], ez = [0, w]
        if (k < 4) { x = ex[k & 1]; z = ez[k >> 1]; y = u * h }
        else if (k < 8) { const m = k - 4; y = (m >> 1) * h; z = ez[m & 1]; x = u * w }
        else { const m = k - 8; y = (m >> 1) * h; x = ex[m & 1]; z = u * w }
      } else if (e < 0.82) {
        x = r() * w; y = h; z = r() * w // lit top face
      } else {
        const face = Math.floor(r() * 2)
        if (face) { x = r() * w; y = r() * h; z = 0 } else { x = w; y = r() * h; z = r() * w }
      }
      x += x0; z += z0
      t = rj === 0 ? 0.25 + 0.75 * (h / maxH) * (0.35 + 0.65 * y / h) : 0.08 + 0.3 * (y / h)
    }
    pos[i * 3] = x; pos[i * 3 + 1] = y - maxH * 0.45; pos[i * 3 + 2] = z
    tone[i] = t
  }
  rotate(pos, 0.38, -0.5)
  return { pos, tone }
}

// 3 — knowledge graph built from real data (see graphData.js).
// Returns node ids per particle so the shader can light up a node and its edges.
export function graph(N, data) {
  const r = mulberry(41), pos = new Float32Array(N * 3), tone = new Float32Array(N)
  const nodeAB = new Float32Array(N * 2)
  const { nodes, edges } = data
  const M = nodes.length
  // deterministic 3D force layout
  const P = nodes.map((_, i) => {
    const y = 1 - (i / (M - 1)) * 2, rad = Math.sqrt(1 - y * y), th = i * 2.39996
    return [Math.cos(th) * rad * 2, y * 2, Math.sin(th) * rad * 2]
  })
  P[0] = [0, 0, 0]
  for (let it = 0; it < 500; it++) {
    const F = P.map(() => [0, 0, 0])
    for (let i = 0; i < M; i++)
      for (let j = i + 1; j < M; j++) {
        const d = [P[j][0] - P[i][0], P[j][1] - P[i][1], P[j][2] - P[i][2]]
        const l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + 0.01
        const f = 1.8 / l2
        for (let k = 0; k < 3; k++) { F[i][k] -= d[k] * f; F[j][k] += d[k] * f }
      }
    for (const [i, j] of edges) {
      const d = [P[j][0] - P[i][0], P[j][1] - P[i][1], P[j][2] - P[i][2]]
      const l = Math.hypot(...d) || 1e-3
      const rest = i === 0 || j === 0 ? 1.7 : 1.45
      const f = (l - rest) * 0.12 / l
      for (let k = 0; k < 3; k++) { F[i][k] += d[k] * f; F[j][k] -= d[k] * f }
    }
    const step = 0.35 * (1 - it / 500) + 0.02
    for (let i = 1; i < M; i++) for (let k = 0; k < 3; k++) P[i][k] += Math.max(-0.3, Math.min(0.3, F[i][k] * step)) - P[i][k] * 0.004
  }
  // fit to an ellipsoid
  const ext = [0, 1, 2].map((k) => Math.max(...P.map((p) => Math.abs(p[k]))) || 1)
  const R = [3.0, 2.3, 1.5]
  const nodePos = P.map((p) => [p[0] / ext[0] * R[0], p[1] / ext[1] * R[1], p[2] / ext[2] * R[2]])

  const radius = nodes.map((n) => (n.type === 'me' ? 0.2 : n.type === 'work' ? 0.13 : 0.05 + 0.012 * n.degree))
  const weight = nodes.map((n) => (n.type === 'me' ? 7 : n.type === 'work' ? 3 + n.degree * 0.2 : 0.9 + n.degree * 0.35))
  const wsum = weight.reduce((a, b) => a + b, 0)
  const cum = []; weight.reduce((acc, w, i) => (cum[i] = acc + w / wsum), 0)
  const pickNode = () => { const u = r(); let i = 0; while (i < M - 1 && cum[i] < u) i++; return i }

  for (let i = 0; i < N; i++) {
    if (r() < 0.45) {
      const n = pickNode(), c = nodePos[n], s = radius[n]
      pos[i * 3] = c[0] + gauss(r) * s
      pos[i * 3 + 1] = c[1] + gauss(r) * s
      pos[i * 3 + 2] = c[2] + gauss(r) * s
      tone[i] = nodes[n].type === 'skill' ? 0.45 : 1
      nodeAB[i * 2] = n; nodeAB[i * 2 + 1] = n
    } else {
      const [a, b] = edges[Math.floor(r() * edges.length)]
      const t = r(), A = nodePos[a], B = nodePos[b]
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = A[k] + (B[k] - A[k]) * t + gauss(r) * 0.01
      tone[i] = 0.1
      nodeAB[i * 2] = a; nodeAB[i * 2 + 1] = b
    }
  }
  return { pos, tone, nodeAB, nodePos }
}

// 4 — signal sphere with an orbit ring: "send a message"
export function sphere(N) {
  const r = mulberry(77), pos = new Float32Array(N * 3), tone = new Float32Array(N)
  const ga = Math.PI * (3 - Math.sqrt(5))
  const S = Math.floor(N * 0.72)
  for (let i = 0; i < N; i++) {
    if (i < S) {
      const y = 1 - (i / (S - 1)) * 2
      const rad = Math.sqrt(1 - y * y), th = ga * i
      const R = 1.9 + Math.sin(y * 9) * 0.05
      pos[i * 3] = Math.cos(th) * rad * R
      pos[i * 3 + 1] = y * R
      pos[i * 3 + 2] = Math.sin(th) * rad * R
      tone[i] = 0.25 + 0.55 * (0.5 + 0.5 * y)
    } else {
      const a = r() * Math.PI * 2, R = 3.0 + gauss(r) * 0.08
      pos[i * 3] = Math.cos(a) * R
      pos[i * 3 + 1] = gauss(r) * 0.03
      pos[i * 3 + 2] = Math.sin(a) * R
      tone[i] = 1
    }
  }
  // tilt ring + sphere together
  rotate(pos, 0.28, 0)
  return { pos, tone }
}
