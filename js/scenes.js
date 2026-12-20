// One small animated picture per problem. The same code draws both universes:
// `x` is whatever this universe's law says the answer is.
(function (root) {
'use strict'
const Q = typeof module !== 'undefined' ? require('./problems.js') : root.Q
const { sig, C, EV, RE, EARTH, RAD } = Q
const TAU = Math.PI * 2, PLANCK = Q.H
const ok = Number.isFinite
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k) }
// An endless answer is drawn as a merely enormous one, so the sums still work, but it is never printed
let endless = false
const big = v => Math.abs(v) === Infinity ? (endless = true, Math.sign(v) * 1e60) : v
const label = (f, x, none = 'no limit') => Math.abs(x) > (endless ? 1e30 : 1e300) ? none : f(x)
const F = new Proxy(Q.F, { get: (f, k) => x => label(f[k], x) })
const nice = x => { const p = Math.pow(10, Math.floor(Math.log10(x))), m = x / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p }
const NIGHT = '#0c0d11'

// ---------- a pen ----------

// quiet: shapes only, for small pictures
function pen(c, W, H, pal, quiet) {
  const put = (o, shape) => {
    c.save()
    c.globalAlpha *= o.a == null ? 1 : o.a
    c.beginPath()
    shape()
    if (o.fill) { c.fillStyle = o.fill; c.fill() }
    if (o.w !== 0) {
      c.lineWidth = o.w || 2.5; c.strokeStyle = o.col || pal.ink
      c.lineJoin = 'round'; c.lineCap = o.cap || 'round'
      c.setLineDash(o.dash || []); c.lineDashOffset = o.shift || 0
      c.stroke()
    }
    c.restore()
  }
  // Never send the canvas a point miles away: dashes along the way would take forever
  const FAR = 4000
  const trim = pts => {
    const i = pts.findIndex(([x, y]) => Math.abs(x) > FAR || Math.abs(y) > FAR)
    if (i < 1) return i ? pts : []
    const [a, b] = pts[i - 1], dx = pts[i][0] - a, dy = pts[i][1] - b, s = FAR / Math.max(Math.abs(dx), Math.abs(dy))
    return [...pts.slice(0, i), [a + dx * s, b + dy * s]]
  }
  const d = {
    c, W, H, pal, quiet,
    path: (all, o = {}) => { const pts = trim(all); if (pts.length > 1) put(o, () => { pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (o.shut) c.closePath() }) },
    line: (x1, y1, x2, y2, o) => d.path([[x1, y1], [x2, y2]], o),
    disc: (x, y, r, o = {}) => put({ fill: pal.fill, ...o }, () => c.arc(x, y, Math.max(0, r), 0, TAU)),
    arc: (x, y, r, a, b, o = {}) => put(o, () => c.arc(x, y, Math.max(0, r), a, b)),
    box: (x, y, w, h, o = {}) => put({ fill: pal.fill, ...o }, () => o.r ? c.roundRect(x, y, w, h, o.r) : c.rect(x, y, w, h)),
    text: (s, x, y, o = {}) => {
      if (quiet) return
      c.save()
      c.globalAlpha *= o.a == null ? 1 : o.a
      c.font = `${o.it ? 'italic ' : ''}${o.bold ? 600 : 500} ${o.size || 15}px ${o.serif ? pal.serif : pal.sans}`
      c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle'
      if (o.halo) { c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = o.halo === true ? pal.bg : o.halo; c.strokeText(s, x, y) }
      c.fillStyle = o.col || pal.ink
      c.fillText(s, x, y)
      c.restore()
    },
    width: (s, size = 15, bold) => { c.save(); c.font = `${bold ? 600 : 500} ${size}px ${pal.sans}`; const w = c.measureText(s).width; c.restore(); return w },
    arrow: (x1, y1, x2, y2, o = {}) => {
      const L = Math.hypot(x2 - x1, y2 - y1)
      if (L < 1) return
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L, h = Math.min(o.head || 10, L)
      d.line(x1, y1, x2 - ux * h * .6, y2 - uy * h * .6, o)
      d.path([[x2, y2], [x2 - ux * h - uy * h * .55, y2 - uy * h + ux * h * .55], [x2 - ux * h + uy * h * .55, y2 - uy * h - ux * h * .55]], { ...o, dash: null, fill: o.col || pal.ink, shut: true, w: 1 })
    },
    at: (x, y, turn, fn) => { c.save(); c.translate(x, y); if (turn) c.rotate(turn); fn(); c.restore() },
    clip: (x, y, w, h, fn, r = 0) => { c.save(); c.beginPath(); r ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.clip(); fn(); c.restore() }
  }
  return d
}

// ---------- props used by more than one scene ----------

// Visible light as a screen colour, or null
function tint(l) {
  const n = l * 1e9
  if (!(n >= 380 && n <= 750)) return null
  let r = 0, g = 0, b = 0
  if (n < 440) { r = (440 - n) / 60; b = 1 } else if (n < 490) { g = (n - 440) / 50; b = 1 }
  else if (n < 510) { g = 1; b = (510 - n) / 20 } else if (n < 580) { r = (n - 510) / 70; g = 1 }
  else if (n < 645) { r = 1; g = (645 - n) / 65 } else r = 1
  const f = n < 420 ? .45 + .55 * (n - 380) / 40 : n > 700 ? .45 + .55 * (750 - n) / 50 : 1
  const to = v => Math.round(255 * Math.pow(v * f, .8))
  return [to(r), to(g), to(b)]
}
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

function person(d, x, y, { s = 1, arm = .5, col } = {}) {
  const o = { col: col || d.pal.ink, w: 3 * s }
  d.disc(x, y - 37 * s, 6 * s, { ...o, fill: o.col, w: 0 })
  d.path([[x, y - 29 * s], [x, y - 14 * s]], o)
  d.path([[x - 6 * s, y], [x, y - 14 * s], [x + 6 * s, y]], o)
  d.line(x, y - 26 * s, x + 13 * s * Math.cos(arm), y - 26 * s - 13 * s * Math.sin(arm), o)
}
function rocket(d, x, y, s, turn = 0) {
  d.at(x, y, turn, () => {
    const { c } = d
    d.path([[-.95 * s, -.3 * s], [-1.3 * s, -.62 * s], [-1.12 * s, 0], [-1.3 * s, .62 * s], [-.95 * s, .3 * s]], { fill: d.pal.ink, shut: true })
    c.save(); c.beginPath()
    c.moveTo(-s, -.36 * s); c.lineTo(.3 * s, -.36 * s); c.quadraticCurveTo(.95 * s, -.3 * s, 1.2 * s, 0); c.quadraticCurveTo(.95 * s, .3 * s, .3 * s, .36 * s); c.lineTo(-s, .36 * s); c.closePath()
    c.fillStyle = d.pal.fill; c.strokeStyle = d.pal.ink; c.lineWidth = 2.5; c.lineJoin = 'round'; c.fill(); c.stroke(); c.restore()
  })
}
function ground(d, y, x1 = 0, x2 = d.W) {
  d.line(x1, y, x2, y, { w: 3, cap: 'butt' })
}
// When there is no answer, the thing itself can't decide where to be
function lost(d, x, y, r, T) {
  for (let i = 0; i < 3; i++) {
    const a = T * (1.1 + i * .6) + i * 2.1
    d.disc(x + Math.cos(a) * r * .5, y + Math.sin(a * 1.3) * r * .4, r, { fill: null, dash: [4, 6], w: 2, a: .7 })
  }
  d.text('?', x, y, { size: Math.max(18, r * 1.1), bold: true })
}
// Bold words that stay inside the picture. plate: hide what's behind them
function tag(d, s, x, y, o = {}) {
  const w = d.width(s, o.size || 15, true), left = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2
  x = clamp(left, 8, Math.max(8, d.W - w - 8)); y = clamp(y, 12, d.H - 11)
  if (o.plate && !d.quiet) d.box(x - 5, y - 11, w + 10, 21, { fill: d.pal.bg, w: 0 })
  d.text(s, x, y, { bold: true, halo: true, ...o, align: 'left' })
}
// Does the line from one point to the next enter this box?
const crosses = ([a, b], [c, e], x0, y0, x1, y1) => {
  let from = 0, to = 1
  for (const [p, q] of [[a - c, a - x0], [c - a, x1 - a], [b - e, b - y0], [e - b, y1 - b]]) if (p < 0) from = Math.max(from, q / p); else if (p > 0) to = Math.min(to, q / p); else if (q < 0) return false
  return from <= to
}
// The first of these places where a box touches no line and nothing taken, or else the one that touches least
function place(d, w, h, places, lines, taken = []) {
  let best = null, least = Infinity
  for (const [px, py] of places) {
    const x = clamp(px, w + 4, d.W - w - 4), y = clamp(py, 12, d.H - 11)
    const n = lines.filter(l => l.some((q, i) => i && crosses(l[i - 1], q, x - w, y - h, x + w, y + h))).length + 3 * taken.filter(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < q[3] + h).length
    if (n < least) { least = n; best = [x, y, w, h, n] }
    if (!n) break
  }
  if (best) taken.push(best)
  return best
}
const spot = (d, s, places, lines, taken, size = 15) => place(d, d.width(s, size, true) / 2 + 3, size / 2 + 1.5, places, lines, taken)
const cross = (x, y, r) => [[x - r, y], [x + r, y], [x, y - r], [x, y + r]]
const burst = (d, x, y, r, n = 9) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + .3; d.line(x + Math.cos(a) * r * .45, y + Math.sin(a) * r * .45, x + Math.cos(a) * r, y + Math.sin(a) * r, { w: 3 }) } }
const wavy = (x0, x1, y, amp, len, shift, step = 2) => { const p = []; for (let x = x0; x <= x1; x += step) p.push([x, y + amp * Math.sin((x - shift) / len * TAU)]); return p }

// A pitch on a log ruler: low on the left, high on the right
function pitchRuler(d, y, x, was, lo, hi, ticks) {
  const L = 26, R = d.W - 26, at = f => L + (R - L) * Math.log(f / lo) / Math.log(hi / lo)
  d.line(L, y, R, y, { w: 2, a: .5 })
  for (const [f, s] of ticks) { d.line(at(f), y - 6, at(f), y + 6, { w: 2, a: .5 }); d.text(s, at(f), y + 20, { size: 14, a: .8 }) }
  if (was > 0 && ok(was)) d.disc(clamp(at(was), L, R), y, 7, { fill: d.pal.bg, w: 2.5 })
  if (!(x > 0) || !ok(x)) return
  const px = at(x), in_ = px >= L && px <= R
  if (was > 0 && ok(was) && Math.abs(clamp(at(was), L, R) - clamp(px, L, R)) > 24) {
    const a = clamp(at(was), L, R), b = clamp(px, L, R), s = Math.sign(b - a)
    d.arrow(a + s * 10, y, b - s * 12, y, { w: 3 })
  }
  if (in_) d.disc(px, y, 9)
  else d.arrow(px < L ? L + 22 : R - 22, y, px < L ? L - 8 : R + 8, y, { w: 4, head: 13 })
}

// ---------- paths worked out once and kept ----------

const kept = new Map()
function keep(key, make) {
  if (!kept.has(key)) { if (kept.size > 60) kept.clear(); kept.set(key, make()) }
  return kept.get(key)
}
// Let go at (0, -1) moving right at k times the circular speed. Units: r = 1, GM = 1.
function orbitPath(k, Rp) {
  return keep(`o${k.toPrecision(6)}|${Rp.toPrecision(6)}`, () => {
    let x = 0, y = -1, vx = k, vy = 0, t = 0
    const pts = [[0, x, y]], dt = .002
    const acc = (x, y) => { const r3 = Math.pow(x * x + y * y, -1.5); return [-x * r3, -y * r3] }
    let [ax, ay] = acc(x, y), hit = false
    for (let i = 1; i < 9000; i++) {
      vx += ax * dt / 2; vy += ay * dt / 2; x += vx * dt; y += vy * dt
      ;[ax, ay] = acc(x, y)
      vx += ax * dt / 2; vy += ay * dt / 2; t += dt
      const r = Math.hypot(x, y)
      if (i % 8 === 0 || r <= Rp) pts.push([t, x, y])
      if (r <= Rp) { hit = true; break }
      if (r > 9) break
    }
    return { pts, hit, end: t }
  })
}
// Straight up at k times escape speed. Units: R = 1, GM = 1.
function tossPath(k) {
  return keep(`t${k.toPrecision(6)}`, () => {
    let r = 1, v = k * Math.SQRT2, t = 0
    const pts = [[0, 1]], dt = .002
    let top = 1
    for (let i = 1; i < 9000; i++) {
      v -= dt / (r * r); r += v * dt; t += dt
      if (r > top) top = r
      if (i % 5 === 0) pts.push([t, Math.max(1, r)])
      if (r <= 1 || r > 12) break
    }
    return { pts, end: t, top }
  })
}
const along = (pts, t) => { // last point at or before t
  let a = 0, b = pts.length - 1
  while (a < b) { const m = (a + b + 1) >> 1; if (pts[m][0] <= t) a = m; else b = m - 1 }
  return a
}
// Fixed shuffles, so dots vanish in the same order in both universes
const order = keep('order', () => { let s = 9; const r = () => (s = s * 48271 % 2147483647) / 2147483647, a = [...Array(700).keys()]; for (let i = 199; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a })
const noise = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }

// ---------- the scenes ----------

// o: { T, p, x, t, u, f, g, law, here, m }   x: this universe's answer, t: ours, u: theirs
const S = {}

S['thrown-ball'] = {
  len: o => clamp(airtime(o), .6, 3.4) + 1.5,
  still: o => S['thrown-ball'].len(o) - .2,
  draw(d, o) {
    const { W, H } = d, { p, m } = o
    const throws = [p.th, ...(m && m.pair ? [m.pair.th] : [])]
    const high = th => (p.v * Math.sin(th)) ** 2 / (2 * p.g)
    const R = th => th === p.th ? o.x : o.law({ th })
    const tops = Math.max(...throws.map(high))
    const all = throws.flatMap(th => [o.g({ th }), o.f({ th })]).filter(ok)
    const far = 3.2 * Math.max(Math.abs(o.t), tops, 4)
    const lo = Math.min(0, ...all.map(r => clamp(r, -far, far))), hi = Math.max(0, ...all.map(r => clamp(r, -far, far)))
    const Y = H - 44, k = Math.min((W - 104) / Math.max(hi - lo, 1), (Y - 34) / Math.max(tops, 1))
    const X0 = 52 + (W - 104 - (hi - lo) * k) / 2 - lo * k
    ground(d, Y)
    const step = nice((W - 40) / k / 6)
    for (let i = Math.ceil(-X0 / k / step); X0 + i * step * k < W - 10; i++) {
      const x = X0 + i * step * k
      if (x < 12) continue
      d.line(x, Y, x, Y + 7, { w: 2 })
      if (i % 2 === 0 && x > 18 && x < W - 26) d.text(i ? `${sig(Math.abs(i * step))} m` : '0', x, Y + 21, { size: 14, a: .85 })
    }
    const flight = clamp(airtime(o), .6, 3.4), said = [], lines = [[[0, Y], [W, Y]], [[X0 - 27, Y], [X0 - 17, Y - 58], [X0 - 7, Y], [X0 - 27, Y - 30], [X0 - 7, Y - 30]]]
    const say = (s, places) => { const [x, y] = spot(d, s, places, lines, said); tag(d, s, x, y) }
    person(d, X0 - 17, Y, { arm: p.th })
    const runs = throws.map(th => {
      const Tf = 2 * p.v * Math.sin(th) / p.g, raw = R(th), r = Math.abs(raw) < 1e-9 ? 0 : raw, vx = p.v * Math.cos(th), vy = p.v * Math.sin(th)
      const end = clamp(r, -1e7, 1e7), a = Tf > 0 ? 2 * (end - vx * Tf) / (Tf * Tf) : 0
      const at = q => [X0 + (vx * q + a * q * q / 2) * k, Y - 5 - (vy * q - p.g * q * q / 2) * k]
      const path = []; for (let n = 0; n <= 60; n++) path.push(at(Tf * n / 60))
      if (r === r) lines.push(path)
      return { th, Tf, r, vx, end, a, at, path }
    })
    if (runs.length > 1) { // name the angles, if there's room for both
      const names = runs.filter(q => q.r === q.r).map(({ th, path }) => {
        const seen = [30, 24, 36, 18, 42, 12, 8, 5].map(n => path[n]).filter(([x, y]) => x > 30 && x < W - 30 && y > 20)
        return [F.deg(th), spot(d, F.deg(th), [...seen.map(([x, y]) => [x, y - 16]), ...seen.map(([x, y]) => [x, y + 18]).filter(q => q[1] < Y - 12)], lines, said)]
      })
      if (names.some(([, at]) => !at || at[4])) said.length = 0; else for (const [s, [x, y]] of names) tag(d, s, x, y)
    }
    runs.forEach(({ Tf, r, vx, end, a, at, path }, i) => {
      const s = Math.min(1, o.T / (flight * (Tf / Math.max(...throws.map(a => 2 * p.v * Math.sin(a) / p.g), 1e-9) || 1))) * Tf
      if (r !== r) { lost(d, X0 + 70, Y - 60, 18, o.T); return }
      d.path(path, { w: 2, dash: [1, 7], a: .55 })
      const done = path.filter((_, n) => n / 60 * Tf <= s); done.push(at(s))
      d.path(done, { w: 3.5 })
      const [bx, by] = at(s), push = a / p.g
      if (!o.here && s > 0 && s < Tf && Math.abs(push) > .04) { const n = Math.sign(push) * clamp(Math.abs(push) * 60, 22, 64); d.arrow(bx + Math.sign(n) * 12, by, bx + Math.sign(n) * 12 + n, by, { w: 3.5, head: 12 }) }
      d.disc(bx, by, 9)
      if (s >= Tf) {
        const ex = X0 + end * k, off = ex < 14 || ex > W - 14
        if (i && near(end, R(throws[0]))) return // both came down in one place
        if (off) {
          const q = ex < 14 ? 1 : -1, side = v => W / 2 - q * (W / 2 - v), [, y] = place(d, 25, 9, [34, 64, 94, 124, 154].map(v => [side(37), Y - v]), lines, said)
          d.arrow(side(60), y, side(14), y, { w: 4, head: 13 }); say(F.len(Math.abs(r)), [[side(60), y - 22], [side(60), y + 21], [side(110), y], [side(60), y - 42]])
        } else { // ahead of the ball if it can be
          const q = vx + a * Tf < -.001 * p.v ? -1 : 1; lines.push(cross(ex, Y - 5, 9))
          say(F.len(Math.abs(end)), [[26, 28], [26, 46], [52, 15], [26, 80]].flatMap(([u, v]) => [[ex + q * u, Y - v], [ex - q * u, Y - v]]))
        }
      }
    })
  }
}
function airtime(o) { const th = o.m && o.m.pair ? Math.max(o.p.th, o.m.pair.th) : o.p.th; return 2 * o.p.v * Math.sin(th) / o.p.g }
const near = (a, b) => Math.abs(a - b) <= .01 * Math.max(Math.abs(a), Math.abs(b), 1e-300)

S.pendulum = {
  len: () => 12,
  still: o => o.t / 2,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o
    const px = W / 2, py = 24, L = (H - 106) * (.5 + .5 * Math.sqrt(p.L / 4)), A = .44, r = clamp(15 * Math.cbrt(p.m), 9, 30)
    d.line(px - 70, py, px + 70, py, { w: 4 })
    const bob = (a, o2 = {}) => { const bx = px + Math.sin(a) * L, by = py + Math.cos(a) * L; d.line(px, py, bx, by, { w: 2.5, ...o2 }); d.disc(bx, by, r, o2) }
    d.arc(px, py, L, Math.PI / 2 - A, Math.PI / 2 + A, { w: 2, dash: [1, 7], a: .5 })
    if (x !== x || x <= 0) { d.line(px, py, px, py + L, { dash: [4, 6], a: .6 }); lost(d, px, py + L, r, T) }
    else if (x < .12) { for (let i = -6; i <= 6; i++) bob(i / 6 * A, { a: .28 }) }
    else bob(A * Math.cos(TAU * T / x))
    const n = ok(x) && x > 0 ? T / x : 0
    d.text(`${T.toFixed(1)} s`, px, H - 30, { size: 17, bold: true })
    d.text(x === x && x > 0 ? `${n >= 1e4 ? sig(n) : n >= 100 ? Math.floor(n).toLocaleString('en-US') : n.toFixed(1)} swings` : 'no swings', px, H - 11, { size: 14, a: .85 })
  }
}

S['sliding-block'] = {
  len: o => { const a = [o.t, o.u].filter(v => ok(v) && v > .3); return (a.length ? clamp(Math.sqrt(24 / Math.min(...a)), 1.4, 4.6) : 3) + .9 },
  still: o => S['sliding-block'].len(o) * .5,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, s = Math.sin(p.th), k = Math.cos(p.th)
    const L = Math.min((W - 84) / Math.max(k, .05), (H - 92) / Math.max(s, .02)), by = H - 34
    const bx = W / 2 + L * k / 2, ax = bx - L * k, ay = by - L * s
    ground(d, by)
    if (s > .02) d.path([[ax, ay], [bx, by], [ax, by]], { fill: d.pal.soft, shut: true, w: 3 })
    const gap = clamp(11 / Math.max(p.mu, .02), 13, 400)
    for (let q = gap / 2; q < L; q += gap) d.line(ax + q * k, ay + q * s + 2, ax + q * k - 5 * k - 4 * s, ay + q * s + 2 - 5 * s + 8 * k, { w: 2, a: .75 })
    const size = clamp(Math.min(44, H * .14) * Math.cbrt(p.m), 24, 76), go = x > 0 ? Math.min(.5 * x * T * T / 14, 1) : 0
    const from = size * .7, q = from + (L - from - size * .6) * go
    const cx = ax + q * k + size / 2 * s, cy = ay + q * s - size / 2 * k
    if (x !== x) { lost(d, cx, cy, size / 2, T); return }
    if (go > .01 && go < 1) for (let i = 1; i <= 3; i++) { const b = size * .62 + i * 9, h = (i - 2) * size * .28; d.line(cx - b * k + h * -s, cy - b * s + h * k, cx - (b + 10 + go * 22) * k + h * -s, cy - (b + 10 + go * 22) * s + h * k, { w: 2.5, a: .7 }) }
    d.at(cx, cy, p.th, () => d.box(-size / 2, -size / 2 - 1, size, size))
    if (p.th > .08 && p.th < 1.5) { d.arc(bx, by, 36, Math.PI, Math.PI + p.th, { w: 2 }); const h = Math.PI + p.th / 2; d.text(F.deg(p.th), bx + Math.cos(h) * 58, by + Math.sin(h) * 52 - 3, { size: 14, bold: true, halo: s > .02 ? null : true }) }
    if (x > 0) tag(d, label(F.speed, Math.min(x * T, x * Math.sqrt(28 / x))), clamp(cx + size, 60, W - 60), cy - size * .95)
  }
}

S['two-weights'] = {
  len: o => { const a = [o.t, o.u].filter(v => ok(v) && Math.abs(v) > .4).map(Math.abs); return (a.length ? clamp(Math.sqrt(8 / Math.min(...a)), 1.2, 4) : 2.6) + 1 },
  still: o => S['two-weights'].len(o) * .55,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, cx = W / 2, r = 30, cy = 48
    const w = m => clamp(30 + 17 * Math.cbrt(m), 34, 76), h = m => w(m) * .82
    const reach = (H - cy - r - 92) / 2, mid = cy + r + 26 + reach
    const s = x === x ? clamp(Math.sign(x) * Math.min(.5 * Math.abs(x) * T * T / 4, 1), -1, 1) : 0
    d.line(cx, 0, cx, cy, { w: 4 })
    ;[[-1, p.m1, s, 'm₁'], [1, p.m2, -s, 'm₂']].forEach(([side, m, q]) => {
      const X = cx + side * r, y = mid + q * reach
      d.line(X, cy, X, y, { w: 2.5 })
      const ww = w(m), hh = h(m), bx = X + side * (ww / 2 - 12)
      d.path([[bx - ww * .36, y], [bx + ww * .36, y], [bx + ww / 2, y + hh], [bx - ww / 2, y + hh]], { fill: d.pal.fill, shut: true })
      const fits = d.width(F.kg(m), 14, true) < ww * .8
      d.text(F.kg(m), bx, fits ? y + hh / 2 + 1 : y + hh + 14, { size: 14, bold: true, col: fits ? d.pal.onFill : d.pal.ink })
      if (Math.abs(q) > .02 && Math.abs(q) < 1) d.arrow(bx + side * (ww / 2 + 16), y + hh / 2 - Math.sign(q) * 14, bx + side * (ww / 2 + 16), y + hh / 2 + Math.sign(q) * 16, { w: 3.5, head: 12 })
    })
    d.disc(cx, cy, r, { fill: d.pal.bg, w: 4 })
    d.at(cx, cy, -s * 5, () => { for (let i = 0; i < 3; i++) d.line(Math.cos(i * TAU / 6) * r * .8, Math.sin(i * TAU / 6) * r * .8, -Math.cos(i * TAU / 6) * r * .8, -Math.sin(i * TAU / 6) * r * .8, { w: 2.5 }) })
    if (x !== x) lost(d, cx, mid + 30, 18, T)
  }
}

S['bouncing-trolleys'] = {
  len: () => 4.4,
  still: () => 2.6,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, Y = H - 30, tc = 1.5
    const size = m => [clamp(40 * Math.cbrt(m), 38, W * .26), clamp(27 * Math.cbrt(m), 26, H * .4)]
    const [w1, h1] = size(p.m1), [w2, h2] = size(p.m2)
    const hit = clamp(W * .5, w1 + 30, W - w2 - 30), v = W * .3 / tc / p.u
    const w = Q.partner(x, p), t = T - tc
    const x1 = t < 0 ? hit - w1 + t * p.u * v : hit - w1 + (ok(x) ? clamp(x, -1e6, 1e6) : 0) * v * t
    const x2 = t < 0 ? hit : hit + (ok(w) ? clamp(w, -1e6, 1e6) : 0) * v * t
    const apart = Math.abs(x1 + w1 / 2 - x2 - w2 / 2), lift = Math.abs(h1 - h2) < 44 ? 44 * ease((92 - apart) / 24) : 0
    ground(d, Y)
    const cart = (X, ww, hh, m, speed, { inside, up = 0, from = 46, to = W - 46 } = {}) => { // inside: it's passing through a bigger one
      const gone = X > W - 4 ? 1 : X + ww < 4 ? -1 : 0
      if (gone) { // already out of the picture
        const yy = Y - hh / 2 - 9, e = gone > 0 ? W - 10 : 10, lane = m === p.m1 && gone === (w > 0 && x2 > W - 4 ? 1 : 0) ? 44 : 0
        d.arrow(e - gone * 44, yy - lane, e, yy - lane, { w: 4, head: 14 })
        tag(d, label(F.speed, Math.abs(speed)), e - gone * 44, yy - lane - 20, { size: 14 })
        return
      }
      const edge = inside ? { col: d.pal.onFill } : {}
      d.box(X, Y - hh - 9, ww, hh, { r: 3, ...edge })
      for (const q of [.22, .78]) d.disc(X + ww * q, Y - 7, 7, { fill: d.pal.bg, ...edge })
      d.text(F.kg(m), X + ww / 2, hh > 76 ? Y - hh + 10 : Y - 9 - hh / 2, { size: 14, bold: true, col: d.pal.onFill })
      if (ok(speed)) {
        const q = Math.sign(speed) * (Math.abs(speed) < 1e-9 ? 0 : clamp(Math.abs(speed) / p.u * 34, 12, 64)), yy = Y - hh - (inside ? 20 : 24) - up, mx = clamp(clamp(X + ww / 2, from, Math.max(from, to)), 46, W - 46)
        if (q) d.arrow(mx - q / 2, yy, mx + q / 2, yy, { w: 3.5, head: 12, ...edge })
        d.text(F.speed(Math.abs(speed)), mx, yy - (inside ? 13 : 18), { size: 14, bold: true, halo: inside ? d.pal.fill : true, ...edge })
      }
    }
    const through = x1 + w1 > x2 + 4 && x1 < x2 + w2 - 4, half = v => d.width(F.speed(Math.abs(v)), 14, true) / 2 + 8
    cart(x2, w2, h2, p.m2, t < 0 ? 0 : w, { up: lift, ...(h1 > h2 + 30 && x2 >= x1 + w1 - 4 && ok(w) && { from: x1 + w1 + half(w) }) })
    if (t >= 0 && x !== x) lost(d, hit - w1 / 2, Y - h1, 18, T)
    else { const v = t < 0 ? p.u : x; cart(x1, w1, h1, p.m1, v, { inside: h2 > 76 && through, ...(h2 > h1 + 30 && x1 < x2 && !through && ok(v) && { from: 0, to: x2 - half(v) }) }) }
    if (t > 0 && t < .25) burst(d, hit, Y - Math.min(h1, h2) * .6 - 9, 26)
    const E = v1 => (p.m1 * v1 * v1 + p.m2 * Q.partner(v1, p) ** 2) / 2, in_ = p.m1 * p.u * p.u / 2
    const full = Math.max(in_, ...[o.t, o.u].filter(ok).map(E).map(e => Math.min(e, in_ * 3.2))), B = W - 204
    const bar = (y, s, e) => { d.text(s, 14, y, { size: 14, align: 'left' }); const l = Math.min(e / full, 1) * B; if (l > 1) d.box(112, y - 7, l, 14, { w: 2 }); d.text(label(v => `${sig(v)} J`, e), 112 + l + 8, y + 1, { size: 14, bold: true, align: 'left', halo: true }) }
    if (H > 250) { bar(18, 'Energy before', in_); if (t > 0 && ok(x)) bar(42, 'Energy after', E(x)) }
  }
}

S.satellite = {
  len: () => 7.4,
  still: o => { const k = Math.abs(o.u / o.t); return ok(k) && k < .98 ? 3 : 4.4 },
  draw(d, o) {
    const { W, H } = d, { p, x, t, T } = o
    const Rp = Q.planetR(p.M) / p.r, k = x / t, name = Math.abs(p.M / EARTH - 1) < .01 ? 'Earth' : Math.abs(p.M / 1.898e27 - 1) < .01 ? 'Jupiter' : 'planet'
    const ku = Math.abs(o.u / t), wide = ok(ku) && ku > 1.01 && ku < 1.36 ? Math.min(ku * ku / (2 - ku * ku), 2.1) : 1
    const s = Math.min(W * .46, H * .44) / Math.max(1.06, (1 + wide) / 2 + .06), cx = W / 2, cy = H / 2 + (wide > 1.05 ? -s * (wide - 1) * .42 : 0)
    d.disc(cx, cy, Math.max(Rp * s, 5), { fill: d.pal.soft, w: 3 })
    d.arc(cx, cy, s, 0, TAU, { w: 2, dash: [1, 7], a: .5 })
    const way = orbitPath(clamp(k || 0, -60, 60), Math.min(Rp, .999)), time = T * 1.06, track = way.pts.filter((_, i) => i % 8 === 0).map(([, a, b]) => [cx + a * s, cy + b * s])
    if (Rp * s > 34) d.text(name, cx, cy, { size: 16, bold: true })
    else {
      const R = Math.max(Rp * s, 5), w = d.width(name, 14) / 2, [, a, b] = way.pts[way.pts.length - 1]
      const [nx, ny] = spot(d, name, [[cx, cy + R + 16], [cx, cy - R - 16], [cx + R + w + 12, cy], [cx - R - w - 12, cy], [cx, cy + R + 36]], k !== k ? [] : way.hit ? [track, cross(cx + a * s, cy + b * s, 23)] : [track], [], 14)
      d.text(name, nx, ny, { size: 14, halo: true })
    }
    if (k !== k) return lost(d, cx, cy - s, 12, T)
    const i = along(way.pts, Math.min(time, way.end)), [, X, Y] = way.pts[i]
    d.path(way.pts.slice(Math.max(0, i - 900), i + 1).map(([, a, b]) => [cx + a * s, cy + b * s]), { w: 3 })
    const sx = cx + X * s, sy = cy + Y * s
    if (way.hit && time >= way.end) { burst(d, sx, sy, 22); return }
    const prev = way.pts[Math.max(0, i - 1)], next = way.pts[Math.min(way.pts.length - 1, i + 1)]
    const inView = ([, a, b]) => { const X = cx + a * s, Y = cy + b * s; return X > 10 && X < W - 10 && Y > 10 && Y < H - 10 }
    if (!inView(way.pts[i])) {
      let j = way.pts.findIndex(q => !inView(q)); if (j < 1) j = 1
      const [, a, b] = way.pts[j - 1], [, a2, b2] = way.pts[j], l = Math.hypot(a2 - a, b2 - b), ux = (a2 - a) / l, uy = (b2 - b) / l
      const ex = clamp(cx + a2 * s, 10, W - 10), ey = clamp(cy + b2 * s, 10, H - 10)
      d.arrow(ex - ux * 46, ey - uy * 46, ex, ey, { w: 4, head: 15 })
      const mx = ex - ux * 36, my = ey - uy * 36, [gx, gy] = spot(d, 'gone', [26, 34, 44].flatMap(v => [[mx - uy * v, my + ux * v], [mx + uy * v, my - ux * v]]), [track, [[ex - ux * 46, ey - uy * 46], [ex, ey]]])
      tag(d, 'gone', gx, gy)
      return
    }
    d.at(sx, sy, Math.atan2(next[2] - prev[2], next[1] - prev[1]), () => {
      d.line(0, -17, 0, 17, { w: 2.5 })
      d.box(-5, -20, 10, 10, { w: 2, fill: d.pal.bg }); d.box(-5, 10, 10, 10, { w: 2, fill: d.pal.bg })
      d.box(-8, -7, 16, 14, { w: 2.5 })
    })
  }
}

S['escape-speed'] = {
  len: o => { const e = [o.t, o.u].filter(ok).map(v => tossPath(clamp(Math.max(v, 0) / o.t, 0, 400)).end); return clamp(Math.max(...e) * .8, 1.5, 5) + 1.2 },
  still: o => { const k = o.u / o.t; return ok(k) && k > 0 && k < 1 ? clamp(tossPath(k).end * .4, .2, 4) : 1.2 },
  draw(d, o) {
    const { W, H } = d, { p, x, t, T } = o, s = (H - 66) / 2.5, gy = H - 34, cx = W / 2
    d.disc(cx, gy + s * 1.15, s * 1.15, { fill: d.pal.soft, w: 3 })
    const name = Math.abs(p.M / EARTH - 1) < .01 ? 'Earth' : Math.abs(p.M / 7.346e22 - 1) < .01 ? 'the Moon' : p.M < 1e15 ? 'asteroid' : 'planet'
    d.text(name, cx, H - 12, { size: 15, bold: true })
    const k = x / t
    if (k !== k) { lost(d, cx, gy - 40, 16, T); return }
    if (k <= 0) { d.disc(cx, gy - 10, 9); return }
    const way = tossPath(Math.min(k, 400)), time = T / .8, i = along(way.pts, time), gone = way.top > 11
    const y = r => gy - 10 - (r - 1) * s, r = time >= way.end && !gone ? 1 : way.pts[i][1], top = Math.max(...way.pts.slice(0, i + 1).map(q => q[1]))
    d.line(cx, gy - 10, cx, Math.max(-20, y(top)), { w: 3, dash: [2, 7] })
    if (y(r) > -30) d.disc(cx, y(r), 9)
    if (gone) { if (y(r) < 10) { d.arrow(cx, 46, cx, 10, { w: 4, head: 14 }); d.text('gone', cx + 20, 28, { size: 16, bold: true, align: 'left' }) } }
    else if (way.pts[i][0] >= way.end * .48) {
      const ty = y(way.top)
      if (ty > 12) { d.line(cx - 26, ty, cx + 26, ty, { w: 3 }); d.text(F.len(Q.climb(x, t, p.R)), cx + 36, ty, { size: 16, bold: true, align: 'left', halo: true }) }
      else { d.arrow(cx + 24, 44, cx + 24, 12, { w: 3 }); d.text(F.len(Q.climb(x, t, p.R)), cx + 38, 28, { size: 16, bold: true, align: 'left' }) }
    }
  }
}

S['moving-clock'] = {
  len: () => 6,
  still: () => 5,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, beta = clamp(p.v / C, 0, 1)
    if (p.tau < 1e-3) { // a muon falling through the air
      const top = 44, gy = H - 34, km = (gy - top) / 10000, fall = ok(x) ? Math.max(0, x * p.v) : 0, now = Math.min(T / 3, 1) * Math.min(fall, 10000), cx = W * .5
      ground(d, gy)
      d.text('detector', cx, H - 13, { size: 14 })
      d.box(cx - 30, gy - 10, 60, 10)
      d.text('made 10 km up', cx + 20, top - 16, { size: 14, align: 'left' })
      d.line(cx, top - 24, cx, top, { w: 2, dash: [2, 6] })
      d.line(cx, top, cx, top + now * km, { w: 3, dash: [2, 7] })
      for (const h of [0, 5]) d.text(`${h} km`, W - 16, gy - h * 1000 * km - 9, { size: 14, align: 'right', a: .8 }), d.line(W - 54, gy - h * 1000 * km, W - 14, gy - h * 1000 * km, { w: 2, a: .4 })
      const y = top + now * km
      if (x !== x) lost(d, cx, top + 26, 10, T)
      else if (T > 3) { burst(d, cx, Math.min(y, gy - 10), 20); if (fall < 10000) tag(d, `gone after ${F.len(fall)}`, cx + 92, y + 6); else tag(d, 'click', cx + 54, gy - 28) } else d.disc(cx, y, 8)
      return
    }
    const r = Math.min(W * .115, H * .19, 66), y = H * .42, L = W * .25, R = W * .76
    const u = ok(o.u) ? Math.abs(o.u) : 0, turn = Math.max(p.tau, o.t, Math.min(u, o.t * 4)) / 3, go = Math.min(T / 4.6, 1)
    for (let i = 0; i < 16; i++) { // stars stream past the ship
      const yy = 12 + noise(i) * (y + r * 1.24), span = W * .52, xx = ((noise(i + 40) * span - T * beta * 190) % span + span) % span
      if (xx < span - 14) d.line(xx, yy, xx + 2 + beta * 22, yy, { w: 2, a: .4 })
    }
    d.c.save(); d.c.beginPath()
    const bx = L - r * 1.3, bh = r * 1.24
    d.c.moveTo(bx, y - bh); d.c.lineTo(L + r * .5, y - bh); d.c.quadraticCurveTo(L + r * 1.7, y - bh * .9, L + r * 2.05, y); d.c.quadraticCurveTo(L + r * 1.7, y + bh * .9, L + r * .5, y + bh); d.c.lineTo(bx, y + bh); d.c.closePath()
    d.c.fillStyle = d.pal.fill; d.c.strokeStyle = d.pal.ink; d.c.lineWidth = 3; d.c.lineJoin = 'round'; d.c.fill(); d.c.stroke(); d.c.restore()
    for (const q of [-1, 1]) d.path([[bx, y + q * bh * .5], [bx - r * .45, y + q * bh * 1.25], [bx + r * .5, y + q * bh]], { fill: d.pal.ink, shut: true, w: 2 })
    const dial = (cx, value, total) => {
      d.disc(cx, y, r, { fill: d.pal.bg, w: 3 })
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; d.line(cx + Math.cos(a) * r * .8, y + Math.sin(a) * r * .8, cx + Math.cos(a) * r * .9, y + Math.sin(a) * r * .9, { w: 2 }) }
      if (!ok(total)) { d.text('?', cx, y, { size: r, bold: true }); return }
      const a = value / turn * TAU - Math.PI / 2
      d.line(cx, y, cx + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7, { w: 5 })
      d.disc(cx, y, 5, { fill: d.pal.ink, w: 0 })
    }
    dial(L, p.tau * go, p.tau)
    dial(R, x * go, x)
    const low = y + r * 1.24 + 30
    d.text('Ship', L, low, { size: 15 }); d.text('Earth', R, low, { size: 15 })
    d.text(F.time(p.tau * go), L, low + 22, { size: 18, bold: true })
    d.text(ok(x) ? F.time(x * go) : 'no answer', R, low + 22, { size: 18, bold: true })
  }
}

S['fast-probe'] = {
  len: () => 4,
  still: () => 2.1,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o
    const slow = Math.max(p.u, p.v) < .01 * C, back = [o.t, o.u].some(v => ok(v) && v < 0)
    const x0 = back ? W * .36 : 32, top = slow ? Math.max(o.t, p.u, p.v) * 1.1 : C, k = (W - x0 - 50) / 2.7 / top, now = Math.min(T, 3.4)
    const lanes = [['ship', p.v], ['probe', x], ...(slow ? [] : [['light', C]])]
    const gap = (H - 40) / lanes.length
    d.line(x0, 26, x0, H - 12, { w: 2, dash: [3, 6], a: .6 }); d.text('you', x0, 13, { size: 14, bold: true })
    lanes.forEach(([name, v], i) => {
      const y = 34 + gap * (i + .5)
      d.text(`${name}, ${ok(v) ? F.c(v) : 'no answer'}`, x0 + 12, y - gap * .34, { size: 15, bold: true, align: 'left', halo: true })
      d.line(10, y + 16, W - 10, y + 16, { w: 1.5, a: .3 })
      if (v !== v) { lost(d, x0, y, 12, T); return }
      const X = x0 + clamp(v * k * now, -W * 2, W * 2)
      d.line(x0, y, X, y, { w: 3, dash: [2, 7], a: .8 })
      if (X < -10) { d.arrow(40, y, 8, y, { w: 4, head: 13 }); return }
      if (X > W - 8) { d.arrow(W - 40, y, W - 8, y, { w: 4, head: 13 }); return }
      if (name === 'ship') rocket(d, X, y, 20)
      else if (name === 'probe') d.at(X, y, v < 0 ? Math.PI : 0, () => d.path([[-12, -8], [4, -8], [15, 0], [4, 8], [-12, 8]], { fill: d.pal.fill, shut: true }))
      else { d.path(wavy(X - 44, X, y, 7, 15, X), { w: 3.5 }); d.disc(X, y, 4, { fill: d.pal.ink, w: 0 }) }
    })
  }
}

S['electron-in-a-box'] = {
  len: () => 5,
  still: () => 3.4,
  draw(d, o) {
    const { W, H } = d, { p, law, T, m } = o, N = Math.max(3, p.n), Y = H - 30
    const glow = m && m.glow, cx = glow ? W * .38 : W / 2, w = clamp(W * .5 * Math.pow(p.L / 1e-9, .6), W * .24, W * .62)
    const k = (H - 84) / o.g({ n: N }), L = cx - w / 2, R = cx + w / 2
    d.line(L, 14, L, Y, { w: 5, cap: 'butt' }); d.line(R, 14, R, Y, { w: 5, cap: 'butt' }); d.line(L, Y, R, Y, { w: 3 })
    let above = 0
    const bands = [], yOf = n => Y - law({ n }) * k
    for (let n = 1; n <= N; n++) {
      const y = yOf(n), on = n === p.n && !glow
      if (!ok(y)) continue
      if (y < 20) { above++; continue }
      d.line(L, y, R, y, { w: on ? 3 : 1.5, a: on ? 1 : .6 })
      const amp = clamp((n > 1 ? yOf(n - 1) - y : Y - y) * .36, 2, 15), wave = []
      for (const q of [-amp, 0, amp]) bands.push([[L, y + q], [R, y + q]])
      for (let i = 0; i <= 60; i++) wave.push([L + w * i / 60, y - amp * Math.sin(n * Math.PI * i / 60) * Math.cos(T * (1.6 + n))])
      d.path(wave, { w: on || glow ? 3.5 : 2, a: on || glow ? 1 : .6 })
      if (n === 1 || y < yOf(n - 1) - 13) d.text(String(n), L - 14, Math.min(y, H - 9), { size: 15, bold: on })
    }
    if (above) { d.arrow(cx, 50, cx, 16, { w: 4, head: 13 }); const [, y] = place(d, 46, 18, [76, 92, 108, 124, 140].map(y => [cx, y]), bands); tag(d, above === N ? 'every level is' : 'the rest are', cx, y - 10); tag(d, 'far up there', cx, y + 9) }
    if (glow) {
      const a = yOf(2), b = yOf(1), dE = law({ n: 2 }) - law({ n: 1 }), l = PLANCK * C / dE, c = tint(l)
      const q = ease((T - 1.2) / .5), ey = clamp(a + (b - a) * q, 22, Y), gx = W * .83
      if (ok(a) && ok(b)) d.disc(cx, ey, 8)
      d.disc(gx, H * .42, Math.min(W * .12, 46), { fill: NIGHT, w: 3 })
      if (T > 1.7 && dE > 0) {
        d.path(wavy(R + 10, gx - Math.min(W * .12, 46) - 4, H * .42, 6, 16, T * 60), { w: 3 })
        if (c) d.disc(gx, H * .42, Math.min(W * .12, 46) - 6, { fill: rgb(c), w: 0 })
      }
      tag(d, dE > 0 ? (l < 1e-6 ? `${sig(l * 1e9)} nm` : F.len(l)) : 'no light', gx, H * .42 + 64)
      if (dE > 0) d.text(Q.colour(l), gx, H * .42 + 84, { size: 14 })
    }
  }
}

S['quantum-spring'] = {
  len: () => 6,
  still: () => .2,
  draw(d, o) {
    const { W, H } = d, { p, law, T } = o, N = Math.max(3, p.n), Y = H - 46, cx = W / 2
    const k = (H - 92) / o.g({ n: N }), half = Math.min(W * .42, 210), bend = (Y - 14) / (half * half)
    const bowl = []; for (let i = -40; i <= 40; i++) { const X = half * i / 40; bowl.push([cx + X, Y - bend * X * X]) }
    d.path(bowl, { w: 3.5 })
    let last = 1e9
    for (let n = 0; n <= N; n++) {
      const e = law({ n }) * k, y = Y - e
      if (!ok(e) || y < 10 || e < 0) continue
      const a = Math.sqrt(e / bend)
      if (n !== p.n && a > 18) { d.line(cx - a, y, cx + a, y, { w: 1.5, a: .6 }); if (last - y > 13) { d.text(String(n), cx + a + 14, y, { size: 14, a: .9 }); last = y } }
    }
    const e = law({ n: p.n }) * k, y = Math.min(Y - e, H - 13)
    if (!ok(e)) { lost(d, cx, Y - 40, 16, T); return }
    if (y < 10) { d.arrow(cx, 50, cx, 14, { w: 4, head: 13 }); const s = `level ${p.n} is far up there`; tag(d, s, ...spot(d, s, [68, 86, 104].map(y => [cx, y]), [...Array(N + 1)].map((_, n) => Y - law({ n }) * k).map(y => [[0, y], [W, y]])).slice(0, 2)); return }
    const a = Math.sqrt(Math.max(0, e) / bend)
    if (a > 2) { d.line(cx - a, y, cx + a, y, { w: 3 }); for (let i = 1; i < 9; i++) { const q = cx + a * Math.cos(i * Math.PI / 9); d.disc(q, y, 10, { a: .16, w: 0 }) } }
    d.disc(cx + a * Math.cos(T * 4.2), y + (e < 0 ? 0 : -1), 11)
    if (a < 18 && e > -2) d.text(String(p.n), cx, y - 24, { size: 16, bold: true, halo: true })
    else d.text(String(p.n), cx + Math.max(a, 18) + 16, y, { size: 16, bold: true, halo: true })
    if (e < -2) d.text('below the bottom', cx - 24, y, { size: 15, bold: true, align: 'right' })
    else d.text(e === 0 ? 'perfectly still' : a < 2 ? 'all but still' : F.ev(law({ n: p.n })), cx, Y + 30, { size: 15, bold: true })
  }
}

S['matter-waves'] = {
  len: () => 4,
  still: () => 1.7,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, big = p.m > 1e-12, world = big ? 1 : 6e-9, l = Math.abs(x) / world * W, y = H * .46
    const bar = big ? .1 : 1e-9
    d.line(18, H - 22, 18 + bar / world * W, H - 22, { w: 3 }); d.text(big ? '10 cm' : '1 nm', 18 + bar / world * W + 10, H - 22, { size: 14, align: 'left' })
    const go = T / 2.6, X = 40 + (W - 80) * Math.min(go, 1)
    if (big) {
      const r = clamp(W * .036, 13, 24), hx = W - 34
      d.arc(hx - 4, y, 26, -1.3, 1.3, { w: 5 })
      if (!ok(x) || l > 20) { // smeared out over everything
        for (let i = 0; i < 9; i++) { const q = ((i + T * .9) % 9) / 9; d.arc(40, y, 20 + q * W * 1.1, -1.2, 1.2, { w: 3, a: .9 * (1 - q) }) }
        if (T > 2.4) d.text('?', hx - 18, y, { size: 24, bold: true })
        return
      }
      d.line(40, y, Math.min(X, hx - 22), y, { w: 3, dash: [2, 7] })
      const bx = Math.min(X, hx - 24); d.disc(bx, y, r); d.arc(bx, y, r * .72, -1 + T * 5, .6 + T * 5, { w: 2 })
      return
    }
    const cx = W * .66, step = .25e-9 / world * W, rows = Math.floor((H - 90) / step / 2)
    for (let i = 0; i < 3; i++) for (let j = -rows; j <= rows; j++) d.disc(cx + i * step, y + j * step, Math.max(3.2, step * .2), { fill: d.pal.ink, w: 0 })
    if (x !== x) { lost(d, W * .3, y, 18, T); return }
    if (l < 4) { d.line(20, y + step / 2, Math.min(X, W), y + step / 2, { w: 2.5, dash: [2, 7] }); d.disc(X, y + step / 2, 6); tag(d, F.len(x), W * .3, y - 44); return }
    const front = 20 + T * W * .34, amp = 26
    const wave = []; for (let q = 14; q < Math.min(front, cx - 10); q += 2) { const e = Math.min(1, (front - q) / 40, (q - 8) / 40); wave.push([q, y + amp * e * Math.sin((q - T * 70) / l * TAU)]) }
    d.path(wave, { w: 3.5 })
    if (l < W * .42) {
      const a = W * .16, b = a + l, Y = y - amp - 18
      d.line(a, Y - 6, a, Y + 6, { w: 2 }); d.line(b, Y - 6, b, Y + 6, { w: 2 }); d.line(a, Y, b, Y, { w: 2 }); tag(d, F.len(x), (a + b) / 2, Y - 18)
    } else tag(d, F.len(x), W * .3, y - amp - 30)
    const fit = Math.abs(x) / .25e-9 // beams leave a crystal only when the wave is about as long as its spacing
    if (front > cx + 20) {
      const reach = Math.min(front - cx, W - cx - 12)
      const angles = fit > .08 && fit < 8 ? [-.62, -.31, 0, .31, .62] : [0]
      for (const a of angles) d.arrow(cx + step * 2 + 12, y + Math.sin(a) * 20, cx + step * 2 + 12 + Math.cos(a) * (reach - step * 2 - 12), y + Math.sin(a) * reach * 1.05, { w: 3, head: 11, a: reach > step * 2 + 30 ? 1 : 0 })
    }
  }
}

S['hydrogen-light'] = {
  len: () => 5,
  still: () => 3,
  draw(d, o) {
    const { W, H } = d, { p, law, T, x } = o, l = 1 / x, c = tint(l), top = H - 112, pad = 14
    d.box(pad, 10, W - pad * 2, top, { fill: NIGHT, r: 6, w: 0 })
    d.clip(pad, 10, W - pad * 2, top, () => {
      for (let i = 0; i < 34; i++) d.disc(pad + noise(i) * (W - pad * 2), 10 + noise(i + 90) * top, .8 + noise(i + 30) * 1.1, { fill: '#fff', w: 0, a: .4 + .5 * Math.abs(Math.sin(T + i)) })
      if (c) for (let i = 0; i < 15; i++) {
        const a = i * 2.4, q = Math.sqrt(i / 15)
        d.disc(W / 2 + Math.cos(a) * q * W * .25 + Math.sin(T * .4 + i) * 5, 10 + top / 2 + Math.sin(a) * q * top * .27, Math.min(W * .13, top * .27) * (1.1 - q * .45), { fill: rgb(c, .17), w: 0 })
      }
      if (!c) d.text(!ok(x) ? 'no answer' : x < 0 ? 'the light goes in, not out' : x === 0 ? 'no light' : `${Q.lightName(l)} only`, W / 2, 10 + top / 2, { size: 17, bold: true, col: '#fff', halo: NIGHT })
    }, 6)
    const sy = H - 84, sh = 40, at = q => pad + (q - 380e-9) / 370e-9 * (W - pad * 2)
    d.box(pad, sy, W - pad * 2, sh, { fill: NIGHT, r: 6, w: 0 })
    let seen = 0
    for (let n = p.n1 + 1; n <= p.n1 + 4; n++) { const q = 1 / law({ n2: n }), k = tint(q); if (k) { seen++; d.box(at(q) - (n === p.n2 ? 2.5 : 1.5), sy, n === p.n2 ? 5 : 3, sh, { fill: rgb(k), w: 0 }) } }
    for (const q of [400, 500, 600, 700]) { d.line(at(q * 1e-9), sy + sh + 3, at(q * 1e-9), sy + sh + 9, { w: 2 }); d.text(q === 700 ? '700 nm' : String(q), at(q * 1e-9), sy + sh + 23, { size: 14 }) }
    if (!seen) d.text('no visible lines', W / 2, sy + sh / 2 + 1, { size: 14, col: '#fff' })
  }
}

S['light-on-metal'] = {
  len: () => 4.8,
  still: () => 2.3,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, Y = H - 62, cx = W * .44, c = tint(C / p.f), step = .8
    d.box(-4, Y, W + 8, H - Y + 6, { w: 3 })
    for (let i = 0; i < W / 30; i++) d.disc(16 + i * 30, Y + 32, 4.5, { fill: d.pal.onFill, w: 0, a: .9 })
    const ang = -2.25, L = Math.min((Y - 44) / .778, W * .5), len = clamp(26 * (6e14 / p.f), 9, 40)
    for (let i = -1; i <= 1; i++) d.at(cx + i * 34, Y, ang, () => {
      const pts = wavy(0, L, 0, 7, len, -T * 60)
      d.path(pts, { w: c ? 6.5 : 3 }); if (c) d.path(pts, { w: 3.5, col: rgb(c) })
    })
    d.text(`${Q.lightName(C / p.f)}, ${F.ev(PLANCK * p.f)}`, 14, 18, { size: 15, bold: true, align: 'left', halo: true })
    if (x !== x) { lost(d, cx + 60, Y - 50, 16, T); return }
    for (let i = 0; i < 6; i++) {
      const s = T - .5 - i * step
      if (s < 0) continue
      const sx = cx + ((i * 37) % 70) - 35
      if (!(x > 0)) { if (s < .45) d.arc(sx, Y, 6 + s * 34, Math.PI, TAU, { w: 2.5, a: 1 - s / .45 }); continue }
      const v = clamp(95 * Math.sqrt(x / EV), 16, 420), a = -.55 - noise(i + 3) * .75, X = sx + Math.cos(a) * v * s, yy = Y - 8 + Math.sin(a) * v * s
      if (X < W + 20 && yy > -20) { d.line(X - Math.cos(a) * Math.min(v * .22, v * s, 60), yy - Math.sin(a) * Math.min(v * .22, v * s, 60), X, yy, { w: 2.5, a: .6 }); d.disc(X, yy, 8) }
    }
    if (x > 0) tag(d, label(v => `up to ${F.ev(v)}`, x), W - 80, Y - 18)
  }
}

S['perfect-engine'] = {
  len: () => 6,
  still: () => 2,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, w0 = clamp(H * .19, 40, 62), y = H * .34, cx = W * .47, cold = H - 40
    d.box(-4, y - w0 / 2 - 22, 66, w0 + 44, { w: 3 }); d.text('hot', 31, y - 11, { size: 15, bold: true, col: d.pal.onFill }); d.text(F.kelvin(p.Th), 31, y + 11, { size: 15, col: d.pal.onFill })
    d.box(cx - 70, cold, 140, 48, { w: 3, fill: d.pal.soft }); d.text(`cold, ${F.kelvin(p.Tc)}`, cx, cold + 19, { size: 15, bold: true })
    const r = w0 * .5 + 18
    const still = !ok(x) || Math.abs(x) < 1e-9
    const pipe = (pts, w, dir, s) => { // a flow drawn as a thick band with moving marks
      const W2 = clamp(Math.abs(w), 0, w0 * 2.3)
      if (W2 < .6 || still) { d.path(pts, { w: 2, dash: [4, 7], a: .5 }); return }
      d.path(pts, { w: W2 + 5, cap: 'butt' }); d.path(pts, { w: W2, col: d.pal.fill, cap: 'butt' })
      const n = 4, seg = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
      const [a, b] = pts, L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L * dir, uy = (b[1] - a[1]) / L * dir, h = Math.min(W2 * .3, 11)
      for (let i = 0; i < n; i++) { let k = (i + T * .9) % n / n; if (dir < 0) k = 1 - k; const [X, Y] = seg(a, b, k); if (k * L > h + 4 && (1 - k) * L > h + 4) d.path([[X - ux * h - uy * h, Y - uy * h + ux * h], [X, Y], [X - ux * h + uy * h, Y - uy * h - ux * h]], { w: 2.5, col: d.pal.onFill }) }
    }
    const work = x, waste = 1 - x
    pipe([[62, y], [cx, y]], w0, 1)
    pipe([[cx, y], [W - 34, y]], w0 * work, work >= 0 ? 1 : -1)
    pipe([[cx, y], [cx, cold]], w0 * waste, waste >= 0 ? 1 : -1)
    if (!still && work > 0) d.path([[W - 38, y - 18 - Math.min(w0 * work, w0 * 2.3) / 2], [W - 8, y], [W - 38, y + 18 + Math.min(w0 * work, w0 * 2.3) / 2]], { fill: d.pal.fill, shut: true })
    d.disc(cx, y, r, { fill: d.pal.bg, w: 3 })
    d.at(cx, y, still ? 0 : T * clamp(x, -2, 2) * 5, () => { for (let i = 0; i < 4; i++) d.line(0, 0, Math.cos(i * TAU / 4) * r * .72, Math.sin(i * TAU / 4) * r * .72, { w: 4 }) })
    if (x !== x || !ok(x)) { d.text('?', cx, y, { size: 30, bold: true, halo: true }); return }
    if (still) { d.text('stopped', cx + r + 12, y - 22, { size: 16, bold: true, align: 'left' }); return }
    const mid = (62 + cx - r) / 2, right = (cx + r + W - 38) / 2
    d.text('100 J in', mid + 4, y - w0 / 2 - 16, { size: 15, bold: true })
    const joules = (v, what, none) => label(v => `${sig(v)} J ${what}`, Math.abs(100 * v), none), from = cx + Math.max(Math.min(Math.abs(w0 * waste), w0 * 2.3) / 2, 6) + 12, at = (y + r + cold) / 2 + 2
    d.text(joules(work, work < 0 ? 'pushed in' : 'of work'), right, y - Math.max(Math.min(Math.abs(w0 * work), w0 * 2.3) / 2, 6) - 16, { size: 15, bold: true, halo: true })
    const rest = waste < 0 ? joules(waste, 'from nowhere', 'from nowhere') : joules(waste, 'wasted'), one = from + d.width(rest, 15, true) < W - 6
    ;(one ? [rest] : rest.split(/ (?=from)/)).forEach((s, i) => d.text(s, from, at + (one ? 0 : i * 20 - 10), { size: 15, bold: true, align: 'left' }))
  }
}

S['hot-and-cold-atoms'] = {
  len: () => 7,
  still: () => .3,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, N = 100, bad = x !== x || x < 0
    const up = bad ? 0 : x === Infinity ? N : Math.round(N * x / (1 + x)), lo = H - 24, hi = H * .46
    const glow = p.E > 1.5 * EV
    d.line(16, lo + 10, W - 16, lo + 10, { w: 3.5 }); d.line(16, hi + 10, W - 16, hi + 10, { w: 3.5 })
    let gap = 21, cols; while (Math.ceil(N / (cols = Math.floor((W - 56) / gap))) * gap * .9 > hi - 24 && gap > 10) gap -= .5
    const spot = (i, base) => [W / 2 + (i % cols - (cols - 1) / 2) * gap, base + 10 - gap * (.48 + Math.floor(i / cols) * .9)]
    const hot = clamp(p.T / 300, .15, 3), shake = i => [Math.sin(T * 7 * Math.sqrt(hot) + i * 1.7) * 1.1 * Math.sqrt(hot), Math.cos(T * 6 * Math.sqrt(hot) + i * 2.3) * .8 * Math.sqrt(hot)]
    const k = Math.floor(T / .9), q = ease((T / .9 - k) / .6), hop = up > 0 && up < N
    const a = k * 7 % Math.max(1, N - up), b = k * 5 % Math.max(1, up)
    const ball = (X, y, i, lit) => { const [sx, sy] = shake(i); if (lit) d.disc(X + sx, y + sy, gap * .7, { fill: 'rgba(255,40,20,.45)', w: 0 }); d.disc(X + sx, y + sy, gap * .38, { w: gap > 18 ? 2 : 1.75 }) }
    for (let i = 0; i < N - up; i++) if (!(hop && i === a)) ball(...spot(i, lo), i)
    for (let i = 0; i < up; i++) if (!(hop && i === b)) ball(...spot(i, hi), i + 200, glow && noise(i + k) > .45)
    if (hop) { const A = spot(a, lo), B = spot(b, hi), y = (f, t, s) => f + (t - f) * s; ball(y(A[0], B[0], q), y(A[1], B[1], q), 1); ball(y(B[0], A[0], q), y(B[1], A[1], q), 2, glow) }
    if (bad) lost(d, W / 2, hi - 26, 16, T)
    d.text(`upper level, ${F.ev(p.E)} up`, 18, 16, { size: 14, align: 'left', halo: true })
    d.text(`${up} of 100 atoms`, W - 18, 16, { size: 15, bold: true, align: 'right', halo: true })
  }
}

S['particle-in-a-magnet'] = {
  len: () => 7.2,
  still: () => 1.5,
  draw(d, o) {
    const { W, H } = d, { p, x, T, t } = o, gap = clamp(44 / Math.sqrt(p.B / .5), 20, 80)
    const round = label(v => `radius ${F.len(v)}`, Math.abs(o.x), 'a straight line')
    for (let X = W / 2 % gap; X < W; X += gap) for (let Y = H / 2 % gap; Y < H; Y += gap) { d.line(X - 4, Y - 4, X + 4, Y + 4, { w: 1.5, a: .42 }); d.line(X - 4, Y + 4, X + 4, Y - 4, { w: 1.5, a: .42 }) }
    const k = H * .27 / t * (ok(o.u) && o.u / t > 1.05 && o.u / t < 2 ? t / o.u * 1.35 : 1), speed = TAU * t * k / 2.4, r = Math.abs(x) * k
    if (x !== x) { lost(d, W / 2, H / 2, 20, T); return }
    if (r > W * 5) { // hardly bends at all
      const X = (T * speed * 1.2) % (W + 40) - 20
      d.line(0, H / 2, X, H / 2, { w: 3 }); d.disc(X, H / 2, 9); tag(d, round, W / 2, H / 2 - 30, { plate: true }); return
    }
    const a = r < .5 ? T * 40 : T * speed / r, big = r > H * .46, cx = big ? W * .2 + r : W / 2, cy = H / 2 + (big ? H * .3 : 0), dir = x < 0 ? -1 : 1
    const at = q => [cx - r * Math.cos(q), cy - dir * r * Math.sin(q)]
    d.arc(cx, cy, r, 0, TAU, { w: 2, dash: [1, 7], a: .6 })
    const trail = []; for (let i = 0; i <= 50; i++) trail.push(at(Math.max(0, a - Math.min(a, 5.2)) + Math.min(a, 5.2) * i / 50))
    if (r > 4) d.path(trail, { w: 3.5 })
    const [X, Y] = at(a)
    if (!big && r > 26) { d.line(cx, cy, X, Y, { w: 2 }); d.disc(cx, cy, 3.5, { fill: d.pal.ink, w: 0 }) }
    d.disc(X, Y, 9)
    tag(d, round, big ? W * .64 : r > 60 ? 0 : W / 2, big ? cy - 8 : r > 60 ? 18 : cy + Math.max(r, 10) + 30, { plate: true })
  }
}

S['charging-capacitor'] = {
  len: () => 5.4,
  still: () => 4.6,
  draw(d, o) {
    const { W, H } = d, { p, law, T } = o, go = Math.min(T / 4, 1), now = p.t * go, V = law({ t: now })
    const span = Math.max(p.t * 1.05, 3), under = [o.f, o.g].some(f => f({ t: span }) < -.02 * p.V0), ty = H - (under ? 66 : 44), full = (ty - 38) / 1.22, tx = 18, tw = clamp(W * .17, 46, 90), gx = tx + tw + 34, gw = W - gx - 16
    const y = v => ty - clamp(v / p.V0, -.12, 1.3) * full
    d.box(tx, ty - full * 1.22, tw, full * 1.22, { fill: null, w: 0 })
    if (ok(V) && V > 0) d.box(tx, y(V), tw, ty - y(V), { w: 0 })
    d.path([[tx, ty - full * 1.2], [tx, ty], [tx + tw, ty], [tx + tw, ty - full * 1.2]], { w: 3.5 })
    d.line(tx - 8, y(p.V0), W - 12, y(p.V0), { w: 2, dash: [5, 6], a: .8 }); const over = [...Array(21)].some((_, i) => law({ t: span * i / 20 }) > 1.05 * p.V0); d.text(`battery ${F.volt(p.V0)}`, over ? W - 14 : gx + 8, y(p.V0) + (over ? 15 : -12), { size: 14, align: over ? 'right' : 'left', halo: true })
    d.line(gx, ty, gx + gw, ty, { w: 2.5 }); d.line(gx, ty, gx, ty - full * 1.2, { w: 2.5 })
    const step = nice(span / 4)
    for (let s = 0; s <= span; s += step) { d.line(gx + s / span * gw, ty, gx + s / span * gw, ty + 6, { w: 2 }); d.text(s ? `${sig(s)} s` : '0', gx + s / span * gw, ty + (under ? 44 : 20), { size: 14 }) }
    const curve = to => { const a = []; for (let i = 0; i <= 80; i++) { const s = to * i / 80, v = law({ t: s }); if (ok(v)) a.push([gx + s / span * gw, y(v)]) } return a }
    d.path(curve(span), { w: 2, dash: [1, 6], a: .6 }); if (now > 0) d.path(curve(now), { w: 4 })
    if (ok(V)) {
      const X = gx + now / span * gw, Y = y(V); d.disc(X, Y, 8)
      const off = V / p.V0 > 1.3 || V / p.V0 < -.12
      const s = F.volt(V), w = d.width(s, 15, true) / 2, side = X > W - 90 ? -1 : 1
      if (off) d.arrow(X + side * 18, V > 0 ? Y + 34 : Y - 34, X + side * 18, V > 0 ? Y + 4 : Y - 4, { w: 3.5, head: 12 })
      tag(d, s, X + side * (off ? w + 30 : Math.max(w + 12, 36)), V < 0 ? ty - 18 : V / p.V0 > .88 ? Y + (over && V / p.V0 < 1.2 ? -20 : 24) : V / p.V0 < .14 ? Y - 22 : Y + (off ? -14 : 18))
    } else lost(d, gx + now / span * gw + 20, ty - full * .5, 16, T)
    d.text('capacitor', tx + tw / 2, ty + 20, { size: 14 })
  }
}

S['op-amp'] = {
  len: () => 6,
  still: () => 2.2,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, sh = clamp(H * .56, 130, 220), y = sh * .62, top = 22
    const X0 = 20, X1 = W * .4, X2 = W * .78, out = W - 16, iin = p.Vin / p.Rin, ifb = -x / p.Rf
    const wire = pts => d.path(pts, { w: 2.5 })
    wire([[X0, y], [X1 + 22, y]]); wire([[X1, y], [X1, top], [X2, top], [X2, y + 16], [X2 - 6, y + 16]]); wire([[X2, y + 16], [out, y + 16]]); wire([[X1 + 22, y + 32], [X1 + 4, y + 32], [X1 + 4, y + 46]])
    for (let i = 0; i < 3; i++) d.line(X1 + 4 - 9 + i * 3, y + 46 + i * 5, X1 + 4 + 9 - i * 3, y + 46 + i * 5, { w: 2.5 })
    d.path([[X1 + 22, y - 18], [X1 + 22, y + 50], [X2 - 4, y + 16]], { fill: d.pal.soft, shut: true, w: 3 })
    d.text('−', X1 + 34, y, { size: 19, bold: true }); d.text('+', X1 + 34, y + 32, { size: 17, bold: true })
    const res = (cx, cy, s) => { d.box(cx - 24, cy - 9, 48, 18, { w: 2.5, fill: d.pal.bg }); d.text(s, cx, cy + 22, { size: 14, halo: true }) }
    const pts1 = [[X0, y], [X1, y]], pts2 = [[X1, y], [X1, top], [X2, top], [X2, y + 16]]
    const run = (pts, i, s = 0) => {
      let L = 0; const seg = pts.slice(1).map((b, k) => { const l = Math.hypot(b[0] - pts[k][0], b[1] - pts[k][1]); L += l; return l })
      const n = Math.floor(L / 22), v = ok(i) ? clamp(i / iin, -4, 4) * 40 : 0
      if (Math.abs(v) < .4) return
      for (let k = 0; k < n; k++) {
        let q = ((k * 22 + T * v) % (n * 22) + n * 22) % (n * 22), j = 0
        while (q > seg[j] && j < seg.length - 1) { q -= seg[j]; j++ }
        const a = pts[j], b = pts[j + 1]; d.disc(a[0] + (b[0] - a[0]) * q / seg[j], a[1] + (b[1] - a[1]) * q / seg[j], 4, { w: 1.5 })
      }
    }
    run(pts1, iin); run(pts2, ifb)
    res((X0 + X1) / 2 + 4, y, F.ohm(p.Rin)); res((X1 + X2) / 2, top, F.ohm(p.Rf))
    if (!o.quiz && ok(x) && Math.abs(iin - ifb) > iin * .02) { const q = 9 + 5 * Math.abs(Math.sin(T * 4)); d.disc(X1, y, q, { w: 3 }); d.text('!', X1, y + 1, { size: 15, bold: true, col: d.pal.onFill }) } else d.disc(X1, y, 5, { fill: d.pal.ink, w: 0 })
    const gy = sh + (H - sh) / 2 + 6, amp = (H - sh) / 2 - 12, full = Math.max(Math.abs(o.t), p.Vin, ok(o.u) ? Math.min(Math.abs(o.u), Math.abs(o.t) * 2.5) : 0)
    d.line(14, gy, W - 14, gy, { w: 1.5, a: .5 })
    const trace = fn => { const a = []; for (let q = 14; q <= W - 14; q += 3) { const v = fn(Math.sin((q / W * 2.5 - T * .35) * TAU)); a.push([q, gy - clamp(ok(v) ? v / full : 0, -1.12, 1.12) * amp]) } return a }
    d.path(trace(s => p.Vin * s), { w: 2.5, dash: [4, 6] }); d.path(trace(s => o.law({ Vin: p.Vin * s })), { w: 4.5 })
  }
}

const stuff = n => Math.abs(n - 1) < .005 ? 'air' : Math.abs(n - 1.33) < .005 ? 'water' : Math.abs(n - 1.5) < .005 ? 'glass' : Math.abs(n - 2.4) < .02 ? 'diamond' : `index ${sig(n)}`
S['light-into-water'] = {
  len: () => 6,
  still: () => 2,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, flip = p.n1 > p.n2 + .001, v = flip ? -1 : 1, cx = W * .46, cy = H / 2, L = Math.min(H * .62, W * .6)
    const shade = n => (n - 1) / 1.4 * .9 + (n > 1.001 ? .12 : 0), top = flip ? p.n2 : p.n1, low = flip ? p.n1 : p.n2
    if (top > 1.001) d.box(0, 0, W, cy, { fill: d.pal.fillSoft, w: 0, a: shade(top) })
    if (low > 1.001) d.box(0, cy, W, H - cy, { fill: d.pal.fillSoft, w: 0, a: shade(low) })
    d.line(0, cy, W, cy, { w: 3, cap: 'butt' })
    d.line(cx, cy - H * .4, cx, cy + H * .4, { w: 2, dash: [5, 6], a: .6 })
    const bounced = Math.abs(x) > 1, rays = [[-1, !flip, p.th1], [1, bounced ? !flip : flip, bounced ? p.th1 : Math.asin(x) || 0]]
    for (const up of [true, false]) { // in a corner with no ray in it, or else beside the dashed line
      const s = stuff(up ? top : low), w = d.width(s, 16, true), y = up ? 20 : H - 18, h = Math.abs(cy - y)
      const hit = (a, b) => rays.some(([way, at, th]) => { const q = way * h * Math.tan(th), r = 10 * Math.tan(th) + 14; return at === up && q - r < b && q + r > a })
      const at = [W - 16 - w, 16, cx + 12].find(q => !hit(q - cx, q - cx + w))
      d.text(s, at == null ? W - 16 - w : at, y, { size: 16, bold: true, align: 'left', halo: at == null })
    }
    const s1 = Math.sin(p.th1), c1 = Math.cos(p.th1), far = 1.5
    const beam = (x1, y1, x2, y2, n) => {
      d.line(x1, y1, x2, y2, { w: 4 })
      const l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l, gap = 34 / n
      for (let q = (T * 60 / n) % gap; q < l; q += gap) { const X = x1 + ux * q, Y = y1 + uy * q; d.line(X - uy * 9, Y + ux * 9, X + uy * 9, Y - ux * 9, { w: 2.5 }) }
    }
    beam(cx - s1 * L * far, cy - v * c1 * L * far, cx, cy, p.n1)
    const mark = (a, up, side, s) => { const r = 46; if (Math.abs(a) < .03) return; const from = up ? -Math.PI / 2 : Math.PI / 2, to = from + (up ? side : -side) * a; d.arc(cx, cy, r, Math.min(from, to), Math.max(from, to), { w: 2 }); const slim = Math.abs(a) < .85, h = slim ? to + Math.sign(to - from) * .5 : (from + to) / 2; d.text(s, cx + Math.cos(h) * (r + (slim ? 18 : 24)), cy + Math.sin(h) * (r + (slim ? 10 : 16)), { size: 15, bold: true }) }
    mark(p.th1, !flip, -1, F.deg(p.th1))
    if (x !== x) { lost(d, cx, cy + v * 54, 18, T); return }
    if (Math.abs(x) > 1) { beam(cx, cy, cx + s1 * L * far, cy - v * c1 * L * far, p.n1); return }
    const a = Math.asin(x)
    beam(cx, cy, cx + Math.sin(a) * L * far, cy + v * Math.cos(a) * L * far, p.n2)
    mark(a, flip, 1, F.deg(a))
  }
}

S['two-slits'] = {
  len: () => 6,
  still: () => 2,
  draw(d, o) {
    const { W, H } = d, { p, law, T, m } = o, by = H / 2 - 8, bx = W * .2, sx = W * .6, top = 12, bot = H - 30, half = clamp(16 * Math.pow(p.d / 2e-4, .5), 6, 60)
    const main = tint(p.lam) || [120, 120, 120]
    d.clip(0, 0, sx - 6, H, () => {
      const l = 15 * p.lam / 600e-9
      for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const r = ((i + T * 1.6) % 40) * l; if (r > 4) d.arc(bx, by + s * half, r, -1.35, 1.35, { w: 2, a: .75 * Math.max(0, 1 - r / (W * .62)) }) }
    })
    d.line(8, by, bx - 8, by, { w: 8 }); d.line(8, by, bx - 8, by, { w: 4.5, col: rgb(main) })
    d.line(bx, top, bx, by - half - 5, { w: 6, cap: 'butt' }); d.line(bx, by - half + 5, bx, by + half - 5, { w: 6, cap: 'butt' }); d.line(bx, by + half + 5, bx, bot, { w: 6, cap: 'butt' })
    const pics = m && m.pair ? [p.lam, m.pair.lam] : [p.lam], pw = W - sx - 54, mm = (bot - top) / .04
    pics.forEach((lam, i) => {
      const c = tint(lam) || [200, 200, 200], gap = Math.abs(law({ lam })), w = pw / pics.length - (pics.length > 1 ? 4 : 0), X = sx + i * (w + 8)
      d.box(X, top, w, bot - top, { fill: NIGHT, w: 0 })
      if (!(law({ lam }) >= 0)) { d.text('?', X + w / 2, by, { size: 26, col: '#fff', bold: true }); return }
      const px = gap * mm
      d.c.save()
      for (let y = top; y < bot; y += 2) { const I = px < 5 ? .5 : Math.cos(Math.PI * (y - by) / px) ** 2, env = Math.exp(-(((y - by) / (H * .62)) ** 2)); d.c.fillStyle = rgb(c, I * env); d.c.fillRect(X, y, w, 2) }
      d.c.restore()
    })
    const rx = W - 26
    d.line(rx, by - .01 * mm, rx, by, { w: 2.5 }); d.line(rx - 5, by - .01 * mm, rx + 5, by - .01 * mm, { w: 2.5 }); d.line(rx - 5, by, rx + 5, by, { w: 2.5 }); d.text('1 cm', W - 6, by + 17, { size: 14, align: 'right' })
    d.text('slits', bx, H - 13, { size: 14 }); d.text('screen', sx + pw / 2, H - 13, { size: 14 })
  }
}

S['passing-siren'] = {
  len: () => 4.6,
  still: () => 1.6,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, Y = H - 92, me = W - 34
    const speed = clamp(p.v / 343, 0, 1.2) * W * .36, X = Math.min(56 + T * speed * .55, me - 120)
    ground(d, Y)
    const l = ok(x) && x > 0 ? 34 * p.f / x : 0, from = X + 42
    if (l > 0) {
      if (l < 4) d.box(from, Y - 62, Math.max(0, me - from - 22), 44, { w: 0, a: .35, fill: d.pal.ink })
      else d.clip(from - 4, 0, Math.max(0, me - from - 10), Y, () => { for (let q = -(T * 150 % l); q < me - from + l; q += l) d.arc(me - 30 - q - 26, Y - 36, 40, -.75, .75, { w: 3 }) })
    }
    d.box(X - 38, Y - 44, 48, 34, { r: 3 }); d.path([[X + 10, Y - 34], [X + 24, Y - 34], [X + 34, Y - 22], [X + 34, Y - 10], [X + 10, Y - 10]], { fill: d.pal.fill, shut: true })
    d.line(X - 22, Y - 27, X - 6, Y - 27, { w: 4, col: d.pal.onFill }); d.line(X - 14, Y - 35, X - 14, Y - 19, { w: 4, col: d.pal.onFill })
    d.box(X - 6, Y - 52, 12, 7, { w: 2, fill: Math.floor(T * 5) % 2 ? d.pal.ink : d.pal.bg })
    for (const q of [-24, 20]) d.disc(X + q, Y - 8, 7.5, { fill: d.pal.bg })
    person(d, me, Y, { arm: 2.2 }); d.text('you', me, Y - 56, { size: 14 })
    const ry = H - 44
    pitchRuler(d, ry, x, p.f, p.f / 2.2, p.f * 2.2, [[p.f, `siren ${F.hz(p.f)}`]])
    if (ok(x) && x > 0) { const L = 26, R = W - 26, px = clamp(L + (R - L) * Math.log(x / (p.f / 2.2)) / Math.log(4.84), L, R); tag(d, label(F.hz, x), px, ry - 22) } else d.text('no sound', W / 2, ry - 22, { size: 15, bold: true })
  }
}

S['guitar-string'] = {
  len: () => 8,
  still: () => .1,
  draw(d, o) {
    const { W, H } = d, { p, x, T, law, m } = o, whole = Math.max(.65, p.L), L = 34, k = (W - 68) / whole, e = L + p.L * k, y = H * .24, amp = clamp(H * .11, 18, 34)
    const fat = clamp(2.5 * Math.sqrt(p.mu / 1e-3), 1.8, 8)
    for (const X of [L, L + whole * k]) d.line(X, y - 22, X, y + 22, { w: 5 })
    if (p.L < whole - .001) { d.line(e, y, L + whole * k, y, { w: fat, a: .45 }); d.disc(e, y - 4, 10) }
    const shape = a => { const s = []; for (let i = 0; i <= 50; i++) s.push([L + (e - L) * i / 50, y + a * Math.sin(Math.PI * i / 50)]); return s }
    const f = ok(x) ? Math.max(x, 0) / 90 : 0
    if (x !== x) { d.path(shape(0), { w: fat }); lost(d, (L + e) / 2, y, 18, T) }
    else if (f > 11) { d.path([...shape(amp), ...shape(-amp).reverse()], { fill: d.pal.ink, w: 0, a: .3 }); d.path(shape(amp), { w: 2, a: .6 }); d.path(shape(-amp), { w: 2, a: .6 }) }
    else { d.path(shape(amp), { w: 1.5, dash: [1, 7], a: .5 }); d.path(shape(-amp), { w: 1.5, dash: [1, 7], a: .5 }); d.path(shape(f ? amp * Math.cos(TAU * f * T) : 0), { w: fat }) }
    const gy = H * .56, n = Math.max(x, 0) * .02, ga = H * .085, wave = []
    d.line(14, gy, W - 14, gy, { w: 1.5, a: .4 })
    if (ok(x)) { if (n > W / 7) d.box(14, gy - ga, W - 28, ga * 2, { fill: d.pal.ink, w: 0, a: .3 }); else { for (let q = 14; q <= W - 14; q += Math.min(2, W / Math.max(n, 1) / 12)) wave.push([q, gy - ga * Math.sin(((q - 14) / (W - 28) * n - T * .5 * Math.min(1, n)) * TAU)]); d.path(wave, { w: 3 }) } }
    const ry = H - 44, was = m && m.from ? law(m.from) : null
    pitchRuler(d, ry, x, was, 60, 1300, [[98, 'G2'], [196, 'G3'], [392, 'G4'], [784, 'G5']])
    if (ok(x) && x > 0) { const A = 26, R = W - 26, px = clamp(A + (R - A) * Math.log(x / 60) / Math.log(1300 / 60), A, R); tag(d, label(F.hz, x), px, ry - 22) }
  }
}

S['half-life'] = {
  len: o => o.p.t > 0 ? 5.4 : 4,
  still: o => o.p.t > 0 ? 5 : 1,
  draw(d, o) {
    const { W, H } = d, { p, law, T } = o, go = p.t > 0 ? Math.min(T / 4, 1) : 1, now = p.t * go, N = law({ t: now }), n = ok(N) && Math.abs(N) >= .5 ? N / p.N0 * 200 : 0
    const floor = H - 58, gap = clamp(Math.sqrt((W - 36) * (floor - 30) / 330), 12, 22), cols = Math.floor((W - 30) / gap), x0 = (W - (cols - 1) * gap) / 2, r = gap * .33
    const room = cols * Math.floor((floor - 22) / gap), spot = i => [x0 + i % cols * gap, floor - 8 - Math.floor(i / cols) * gap]
    const before = p.t > 0 ? law({ t: Math.max(0, p.t * (T - .25) / 4) }) / p.N0 * 200 : n
    for (let i = 0; i < Math.min(room, 700); i++) {
      const rank = i < 200 ? order[i] : i, [X, Y] = spot(i)
      if (n < 0 ? rank < -n && i < 200 : false) { d.disc(X, Y, r, { fill: null, w: 1.5, dash: [2, 3] }); continue }
      if (rank < n) d.disc(X, Y, r, { w: 1.75 })
      else if (i < 200) { if (ok(before) && rank < before && go < 1) burst(d, X, Y, r * 1.9, 6); else d.disc(X, Y, 1.6, { fill: d.pal.ink, w: 0, a: .5 }) }
    }
    d.line(x0 - r - 4, floor + 2, W - x0 + r + 4, floor + 2, { w: 3 })
    const L = 20, R = W - 20, y = H - 22
    d.text(ok(N) ? label(Q.atoms, N) : 'no answer', L, H - 38, { size: 16, bold: true, align: 'left' })
    d.text(F.time(now), R, H - 38, { size: 15, align: 'right' })
    d.line(L, y + 8, R, y + 8, { w: 2, a: .5 }); for (let s = 0; p.t > 0 && s <= p.t * 1.0001; s += p.T) d.line(L + s / p.t * (R - L), y + 3, L + s / p.t * (R - L), y + 13, { w: 2, a: .7 })
    d.disc(L + (p.t > 0 ? go : 0) * (R - L), y + 8, 6)
  }
}

function play(id, d, o) {
  endless = false
  const law = over => big(o.law(over)), f = over => big(o.f(over))
  S[id].draw(d, { ...o, x: big(o.x), u: big(o.u), law, f })
}
const loop = (id, o) => S[id].len({ ...o, u: big(o.u) })
const still = (id, o) => S[id].still({ ...o, u: big(o.u) })

// ---------- colours ----------

// Every kind of slip has its own sky
const SKY = {
  sign: ['#d7263d', '#fff'], flip: ['#00707a', '#fff'], power: ['#1f3fd6', '#fff'], number: ['#ff8b3d', '#15161a'], trig: ['#8e1f5c', '#fff'],
  missing: ['#e8b400', '#15161a'], swap: ['#ff9fb2', '#15161a'], other: ['#bfb3ff', '#15161a'], units: ['#54606b', '#fff'], unknown: ['#2a2b31', '#fff']
}
const FONTS = { sans: '"Hanken Grotesk", "Helvetica Neue", Arial, sans-serif', serif: '"STIX Two Text", "Times New Roman", serif' }
function palette(fam, here, dark) {
  const [sky, on] = SKY[fam] || SKY.unknown
  if (here) {
    const ink = dark ? '#f3f3f0' : '#15161a'
    return { ...FONTS, bg: dark ? '#131418' : '#fff', ink, fill: sky, onFill: on, fillSoft: sky, soft: dark ? 'rgba(243,243,240,.12)' : 'rgba(21,22,26,.08)' }
  }
  const light = on !== '#fff'
  return { ...FONTS, bg: sky, ink: on, fill: '#fff', onFill: light ? on : sky, fillSoft: '#fff', soft: light ? 'rgba(21,22,26,.12)' : 'rgba(255,255,255,.2)' }
}

const kit = { F, place, spot, cross, person, rocket, ground, lost, tag, burst, wavy, keep, noise, along, clamp, ease, label, nice, ok, TAU }
const api = { S, kit, play, loop, still, pen, tint, rgb, NIGHT, SKY, palette }
if (typeof module !== 'undefined') module.exports = api
else root.Scenes = api
})(typeof self !== 'undefined' ? self : this)
