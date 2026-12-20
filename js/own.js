// "Your own": any two formulas become a pair of universes, drawn as curves.
(function (root) {
'use strict'
const node = typeof module !== 'undefined'
const M = node ? require('./math.js') : root.M
const Q = node ? require('./problems.js') : root.Q
const Scenes = node ? require('./scenes.js') : root.Scenes
const Numbers = node ? require('./numbers.js') : root.Numbers
const { sig } = Q
const ANGLES = ['θ', 'φ', 'α', 'β', 'ψ']

// "T = 2π√(L/g)" has a name for its answer
const nameIn = src => { const m = /^\s*([^=]{1,12}?)\s*=/.exec(src); return m ? m[1] : '' }

const turned = (a, n, inside) => a.t === 'var' ? inside && a.n === n : [a.a, a.b].some(k => k && turned(k, n, inside || ['sin', 'cos', 'tan'].includes(a.f)))

function grows(r, s) {
  if (r !== r) return `gives no answer for ${s}`
  if (!isFinite(r)) return `sends ${s} off to infinity`
  if (M.close(r, 1, 1e-6)) return `leaves ${s} as it was`
  if (Math.abs(r) < 1e-9) return `brings ${s} to zero`
  if (r < 0) return `turns ${s} the other way`
  if (M.close(r, 2, 1e-6)) return `doubles ${s}`
  if (M.close(r, .5, 1e-6)) return `halves ${s}`
  return r > 1 ? `multiplies ${s} by ${sig(r)}` : `divides ${s} by ${sig(1 / r)}`
}

// Two typed formulas in, something that behaves like a built-in problem out
function make({ name = '', right, mine }) {
  const two = Numbers.make({ name, right, mine })
  if (two) return two
  const rightAst = M.readings(right, null)[0], ways = M.readings(mine, null)
  if (!M.vars(rightAst).size) throw new M.ReadError('One of these is a number and the other is a formula. Type two of the same kind.')
  const keys = [...new Set([...M.vars(rightAst), ...M.vars(ways[0])])]
  const spec = (lo, hi) => Object.fromEntries(keys.map(k => {
    const angle = ANGLES.includes(k) && (turned(rightAst, k) || turned(ways[0], k))
    return [k, { d: '', min: angle ? .1 : lo, max: angle ? 1.4 : hi, u: M.ZERO, f: x => sig(x), log: !angle, angle }]
  }))
  const ok = p => isFinite(M.ev(rightAst, p))
  let v, S
  for (const [lo, hi] of [[.4, 2.5], [.1, 10], [1, 60]]) {
    v = spec(lo, hi); S = M.samples(v, { ok })
    if (S.length >= 12) break
  }
  if (S.length < 12) throw new M.ReadError('The right formula has no answer for ordinary numbers, so there is nothing to compare.')
  const G = M.samples(v, { ok, n: 40, seed: 11 })

  let label = ''
  try { const s = nameIn(right); if (s) { M.equation(s); label = '`' + s + '`' } } catch (e) { if (!(e instanceof M.ReadError)) throw e }
  const it = label || 'the answer', It = label || 'The answer'

  const good = ways.find(a => M.equal(a, rightAst, S, G)), ast = good || ways[0]
  // start from numbers where the two disagree, but not wildly
  const taste = p => { const r = Math.abs(Math.log(Math.abs(M.ev(ast, p) / M.ev(rightAst, p)))); return isFinite(r) ? Math.abs(r - .7) : 99 }
  const start = good ? S[0] : S.reduce((a, b) => taste(b) < taste(a) ? b : a)
  for (const k of keys) {
    const x = +start[k].toPrecision(2)
    v[k].def = v[k].angle ? Math.min(x, .7) : x
    if (!v[k].angle) { v[k].min = .1; v[k].max = 10 }
    v[k].two = 'Double `' + k + '`'
  }
  const twice = (law, p, k) => law({ [k]: 2 * p[k] }) / law()
  const q = {
    id: 'own', title: name || 'Your own', own: true, v, spec: v, right, rightAst, S, G, name: label, keys,
    ans: { s: label.replace(/`/g, ''), u: M.ZERO, f: x => sig(x) },
    main: [t => `${It} comes out as ${sig(t)}.`, u => `${It} comes out as ${sig(u)}.`],
    moments: [
      ...keys.map(k => ({
        n: 'Double `' + k + '`', set: {}, vary: k, why: '',
        here: (t, p, g) => `Doubling \`${k}\` ${grows(twice(g, p, k), it)}.`,
        there: (u, t, p, f) => `Doubling \`${k}\` ${grows(twice(f, p, k), it)}.`,
        agree: (u, t, f, g, p) => { const a = twice(f, p, k), b = twice(g, p, k); return (a !== a && b !== b) || M.close(a, b, 1e-6) },
        s: (u, t, p, f, g) => { const d = Math.abs(Math.log2(Math.abs(twice(f, p, k) / twice(g, p, k)))); return 50 + 10 * Math.min(3, d === d ? d : 3) }
      })),
      { n: 'These numbers', set: {}, vary: keys[0], why: '', s: () => 30 }
    ]
  }
  q.def = Q.fill(q, {}); q.start = keys.length
  if (good) return { q, verdict: { ok: true, ast: good } }
  const d = M.decode(ast, { right: rightAst, S, G, spec: v, like: [] })
  return { q, verdict: { ok: false, ast, ...d, units: null } }
}

// The curve of one law, with the other universe's curve as a ghost
const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k) }
const step = span => { const p = Math.pow(10, Math.floor(Math.log10(span))), m = span / p; return (m < 1.5 ? .5 : m < 3.5 ? 1 : m < 7.5 ? 2 : 5) * p }
const box = (W, H) => ({ L: 52, R: W - 20, T: 26, B: H - 36 })
function symbol(d, k, x, y, o = {}) {
  const [a, b = ''] = M.symText(k).split('_'), w = d.width(a, o.size || 16)
  d.text(a, x, y, { serif: true, it: true, size: 18, ...o })
  if (b) d.text(b, x + w * .6, y + 5, { serif: true, size: 13, align: 'left' })
}
Scenes.S.own = {
  len: () => 5.5,
  still: () => 4,
  draw(d, o) {
    const { W, H, pal } = d, { p, law, f, g, T, here, q } = o, k = (o.m && o.m.vary) || q.keys[0], x1 = 2.5 * p[k]
    const { L, R, T: top, B } = box(W, H), ok = Number.isFinite, N = 160
    const ys = (fn, from) => Array.from({ length: 40 }, (_, i) => fn({ [k]: from + (x1 - from) * i / 39 })).filter(v => ok(v) && Math.abs(v) < 1e50)
    const near = ys(g, .4 * p[k]), far = ys(f, .4 * p[k]), tall = Math.max(...near.map(Math.abs), 1e-300)
    const all = [0, ...near, ...far.map(v => Math.max(-2.2 * tall, Math.min(2.2 * tall, v)))]
    let hi = Math.max(...all), lo = Math.min(...all)
    if (hi === lo) hi = lo + 1
    hi += (hi - lo) * .08
    const X = x => L + (R - L) * x / x1, Y = y => B - (B - top) * (y - lo) / (hi - lo), s = step(hi - lo)
    for (let y = Math.ceil(lo / s) * s; y <= hi; y += s) {
      d.line(L, Y(y), R, Y(y), { w: 1, a: .22, cap: 'butt' })
      d.text(sig(Math.abs(y) < s / 1e6 ? 0 : y), L - 8, Y(y), { size: 14, align: 'right', a: .8 })
    }
    d.line(L, Y(0), R, Y(0), { w: 1.5, cap: 'butt' })
    const curve = (fn, style) => {
      const lim = (hi - lo) * 3
      let run = []
      for (let i = 0; i <= N; i++) {
        const x = x1 * i / N, y = fn({ [k]: x }), gone = !ok(y) || Math.abs(y) > 1e50
        if (!gone) run.push([X(x), Y(Math.max(lo - lim, Math.min(hi + lim, y)))])
        if (gone || i === N) { d.path(run, style); run = [] }
      }
    }
    d.clip(L, top - 8, R - L, B - top + 16, () => {
      if (!here) curve(g, { w: 2, dash: [2, 6], a: .8 })
      curve(law, { w: 3.5 })
    })
    const at = o.cursor == null ? p[k] * (1 + ease((T - .8) / 2.2)) : x1 * o.cursor
    const mark = (x, first) => {
      const y = law({ [k]: x }), seen = ok(y) && Math.abs(y) < 1e50
      d.line(X(x), seen ? Math.max(top, Math.min(B, Y(y))) : top, X(x), Y(lo), { w: 1, a: .6, cap: 'butt' })
      if (!seen) return d.text('no answer', Math.max(L + 40, Math.min(R - 40, X(x))), top + 10, { size: 15, bold: true, halo: true })
      const py = Y(y), in_ = py >= top - 8 && py <= B + 8
      if (in_) d.disc(X(x), py, first ? 5 : 8, first ? { fill: pal.bg, w: 2.5 } : {})
      else d.arrow(X(x), py < top ? top + 18 : B - 18, X(x), py < top ? top - 10 : B + 10, { w: 3.5, head: 12 })
      if (first) return
      const t = sig(y), w = d.width(t, 16, true) / 2, flip = py - 22 < top
      d.text(t, Math.max(L + w, Math.min(R - w, X(x) - (flip ? 0 : 6))), in_ ? py + (flip ? 24 : -20) : py < top ? top + 34 : B - 34, { size: 16, bold: true, halo: true })
    }
    if (o.cursor == null) mark(p[k], true)
    mark(at)
    for (const x of o.cursor == null ? [p[k], 2 * p[k]] : [at]) d.text(sig(x), X(x), B + 18, { size: 14, a: .9 })
    symbol(d, k, R - 4, B + 18)
    if (!here) { // name the ghost where the two curves are furthest apart
      let far = 0, spot = null
      for (let i = 30; i <= N - 8; i++) {
        const x = x1 * i / N, a = g({ [k]: x }), b = law({ [k]: x })
        if (!ok(a) || Y(a) < top + 14 || Y(a) > B - 14) continue
        const gap = ok(b) ? Math.min(90, Math.abs(Y(a) - Y(b))) : 90
        if (gap > far + .5) { far = gap; spot = [X(x), Y(a) + (ok(b) && Y(b) > Y(a) ? -14 : 14)] }
      }
      if (spot && far > 26) d.text('here', Math.min(spot[0], R - 24), spot[1], { size: 14, halo: true })
    }
  }
}
// Two numbers on a ruler where every step multiplies
Scenes.S.numbers = {
  len: () => 5,
  still: () => 4,
  draw(d, o) {
    const { W, H, pal } = d, { t, u, T, here, q } = o, y = H * .58, show = q.ans.f
    const plain = t > 0 && u > 0, a = plain ? Math.log10(t) : 0, gap = plain ? Math.log10(u) - a : Math.sign(u - t)
    const span = Math.max(.9, Math.abs(gap) * 1.9), mid = a + gap / 2, X = v => W / 2 + (v - mid) / span * (W - 110)
    d.line(24, y, W - 24, y, { w: 2 })
    if (plain) { // ticks at 1, 2, 5, 10, 20, ... thinned out when there are too many
      const lo = mid - span * .62, hi = mid + span * .62, wide = hi - lo > 3, every = Math.ceil((hi - lo) / 8)
      for (let n = Math.floor(lo); n <= hi; n++) for (const k of wide ? [1] : [1, 2, 5]) {
        const x = X(n + Math.log10(k))
        if (x < 34 || x > W - 34 || (wide && n % every)) continue
        d.line(x, y - 5, x, y + 5, { w: 1.5 })
        d.text(sig(k * Math.pow(10, n)), x, y + 22, { size: 14, a: .75 })
      }
    }
    const from = X(a), to = X(a + gap), at = from + (to - from) * ease((T - .6) / 1.6)
    const name = (s, x, dy, big) => { const w = d.width(s, big ? 24 : 16, true) / 2; d.text(s, Math.max(w + 10, Math.min(W - w - 10, x)), y + dy, { size: big ? 24 : 16, bold: true }) }
    if (here) { d.disc(from, y, 11); return name(show(t), from, -36, true) }
    d.disc(from, y, 9, { fill: pal.bg, w: 2.5 })
    name('ours', from, -24)
    if (Math.abs(at - from) > 30) d.arrow(from + 14 * Math.sign(gap), y, at - 12 * Math.sign(gap), y, { w: 4, head: 12 })
    d.disc(at, y, 11)
    name(show(u), at, -60, true)
  }
}
// Where along the curve is the pointer?
const reach = (x, W) => { const { L, R } = box(W, 0); return Math.max(0, Math.min(1, (x - L) / (R - L))) }

const api = { make, reach, nameIn }
if (node) module.exports = api
else root.Own = api
})(typeof self !== 'undefined' ? self : this)
