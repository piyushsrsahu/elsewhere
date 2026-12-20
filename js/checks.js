// Catching a slip without knowing the answer, finding which universe it came from,
// and lining up four universes to see whether you can tell which one is ours.
(function (root) {
'use strict'
const node = typeof module !== 'undefined'
const M = node ? require('./math.js') : root.M
const Q = node ? require('./problems.js') : root.Q
const { sig } = Q

const KIND = {
  units: 'Check the units', edge: 'Push it to an extreme', equal: 'Make two things equal',
  bound: 'Look for the impossible', known: 'Try a case you know', trend: 'Change one thing'
}
const ABSURD = 75 // from here up, a result looks wrong even to someone who doesn't know the answer
const far = (u, t) => !isFinite(u) || u * t <= 0 || Math.abs(Math.log(u / t)) > .22

// ---------- the quickest check ----------

// The moments that expose a formula to someone who only has common sense and a few known numbers
function tests(q, ast) {
  return q.moments.map((m, i) => ({ i, m, ...Q.tell(q, i, ast) }))
    .filter(x => !x.same && (x.m.sees ? x.m.sees(x.u, x.t, x.p, x.f, x.g) : x.m.num ? far(x.u, x.t) : x.s >= ABSURD))
    .sort((a, b) => cheap(b) - cheap(a))
}
const cheap = x => x.s - (x.m.by === 'known' && /\d/.test(x.m.go) ? 25 : 0) // reasoning beats a number you’d have to remember
function quick(q, v) {
  if (v.units) return { by: 'units', go: v.units }
  if (q.num) return null
  const t = !q.own && tests(q, v.ast)[0]
  if (t) return { by: t.m.by, go: t.m.go + '.', i: t.i }
  const x = probe(q, v.ast)
  return x && (q.own || x.s >= 6) ? x : null
}

// For a pair of typed formulas nobody has written tests for: go looking
const FAR = [1e-6, 1e-9, 1e-12]
function towards(law, k, x, big) { // where does it head as k shrinks to nothing, or grows without end?
  const y0 = law(), ys = FAR.map(e => law({ [k]: big ? x / e : x * e }))
  const [a, b, c] = ys.map(Math.abs), step = (c / b) / (b / a) // a steady power keeps the same pace, however slow
  if (ys.some(y => y !== y)) return { to: 'none' }
  if (!isFinite(c) || (c > b * 10 && c > Math.abs(y0) * 1e3)) return { to: 'inf', sign: Math.sign(ys[2]) }
  if (c === 0 || (c < b / 10 && c < Math.abs(y0) / 1e3)) return { to: 'zero' }
  if (M.close(b, c, 1e-3)) return { to: 'some', y: ys[2] }
  if (b !== a && Math.abs(Math.log(step)) < .2 * Math.abs(Math.log(c / b))) return c < b ? { to: 'zero' } : { to: 'inf', sign: Math.sign(ys[2]) }
  return { to: 'none' }
}
const exact = (y, usual = 1) => y !== y ? { to: 'none' } : !isFinite(y) ? { to: 'inf', sign: Math.sign(y) } : Math.abs(y) < 1e-9 * Math.abs(usual) ? { to: 'zero' } : { to: 'some', y }
const alike = (a, b) => a.to === b.to && (a.to !== 'some' || M.close(a.y, b.y, 1e-3)) && (a.to !== 'inf' || a.sign === b.sign)
const goes = a => ({ inf: a.sign < 0 ? 'runs off to minus infinity' : 'grows without end', zero: 'goes to zero', none: 'has no answer' })[a.to] || `settles at ${sig(a.y)}`
const is = a => ({ inf: 'is infinite', zero: 'is zero', none: 'has no answer' })[a.to] || `is ${sig(a.y)}`
const stem = k => M.symText(k).replace(/[₀-₉]+$|_.*$/, '')
const sym = k => '`' + M.symText(k) + '`'
const pairs = ks => ks.flatMap((a, i) => ks.slice(i + 1).filter(b => stem(a) === stem(b) && a !== b).map(b => [a, b]))
const change = r => M.close(r, 1, 1e-6) ? 'stays the same' : r < 0 ? 'changes sign' : r > 1 ? `goes up ${sig(r)} times` : `goes down ${sig(1 / r)} times`

function probe(q, ast) {
  const p = q.def, g = over => M.ev(q.rightAst, { ...p, ...over }), f = over => M.ev(ast, { ...p, ...over })
  const R = M.vars(q.rightAst), keys = Object.keys(q.v).filter(k => !q.v[k].k && !q.v[k].int && (q.own || k !== 'c')), out = []
  const add = (s, by, how, a, b, word) => { if (!alike(a, b)) out.push({ s, by, go: `${how}. The right answer ${word(a)}, and yours ${word(b)}.` }) }
  const worth = (a, b) => a.to === 'none' ? 0 : a.to !== b.to ? 3 : 1
  for (const k of keys) {
    if (!R.has(k)) {
      if (!M.close(f({ [k]: 2 * p[k] }), f(), 1e-9)) out.push({ s: 8, by: 'trend', go: `change ${sym(k)}. The right answer doesn’t care, and yours does.` })
      continue
    }
    if (q.v[k].angle) {
      for (const [x, name] of [[0, '0'], [Math.PI / 2, '90°']]) { const a = exact(g({ [k]: x }), g()), b = exact(f({ [k]: x }), f()); add(4 + worth(a, b), 'edge', `put ${sym(k)} at ${name}`, a, b, is) }
    } else for (const big of [false, true]) {
      if (q.ok && !q.ok({ ...p, [k]: p[k] * (big ? 1e6 : 1e-6) })) continue // the formula was never meant for that
      const a = towards(g, k, p[k], big), b = towards(f, k, p[k], big)
      if (a.to !== 'some' || b.to !== 'some') add((big ? 3 : 3.5) + worth(a, b), 'edge', big ? `let ${sym(k)} get enormous` : `let ${sym(k)} shrink to nothing`, a, b, goes)
    }
  }
  for (const [a, b] of pairs(keys.filter(k => R.has(k)))) {
    const x = exact(g({ [b]: p[a] }), g()), y = exact(f({ [b]: p[a] }), f())
    if (x.to !== 'some' || y.to !== 'some') add(5 + worth(x, y), 'equal', `make ${sym(a)} and ${sym(b)} equal`, x, y, is)
    const swap = { [a]: p[b], [b]: p[a] }, u = g(swap) / g(), w = f(swap) / f()
    if ((M.close(u, 1, 1e-9) || M.close(u, -1, 1e-9)) && !M.close(u, w, 1e-6)) out.push({ s: 5.5, by: 'equal', go: `swap ${sym(a)} and ${sym(b)}. The right answer ${u > 0 ? 'stays the same' : 'only changes sign'}, and yours doesn’t.` })
  }
  for (const k of keys.filter(k => R.has(k) && !q.v[k].angle)) {
    const a = g({ [k]: 2 * p[k] }) / g(), b = f({ [k]: 2 * p[k] }) / f()
    if (!isFinite(a) || !isFinite(b) || M.close(a, b, 1e-6)) continue
    const against = (a - 1) * (b - 1) < 0 || M.close(a, 1, 1e-6) !== M.close(b, 1, 1e-6)
    out.push({ s: against ? 4.5 : 2, by: 'trend', go: `double ${sym(k)}. The right answer ${change(a)}, and yours ${change(b)}.` })
  }
  return out.filter(x => x.s > 0).sort((a, b) => b.s - a.s)[0] || null
}

// ---------- the same law with another constant ----------

const CONST = [[/^grav/, 'gravity', 'strong', 'stronger', 'weaker'], [/speed of light/, 'light', 'fast', 'faster', 'slower'], [/Coulomb/, 'the electric force', 'strong', 'stronger', 'weaker'],
  [/Planck|2π$/, 'Planck’s constant', 'big', 'bigger', 'smaller'], [/Boltzmann/, 'Boltzmann’s constant', 'big', 'bigger', 'smaller'], [/Rydberg/, 'the Rydberg constant', 'big', 'bigger', 'smaller']]
function ratioOf(q, ast) {
  const r = q.S.map(p => M.ev(ast, p) / M.ev(q.rightAst, p)).filter(x => isFinite(x) && x !== 0)
  return r.length >= 5 && r.length >= q.S.length * .8 && r.every(x => M.close(x, r[0], 1e-6)) ? r[0] : null
}
// A slip that is only a number off lands in a universe with our laws and one constant changed
function address(q, ast) {
  if (q.own || q.num) return ''
  const c = ratioOf(q, ast)
  if (c == null || c <= 0 || M.close(c, 1, 1e-6)) return ''
  for (const [is, what, plain, more, less] of CONST) {
    const k = Object.keys(q.v).find(n => is.test(q.v[n].d) && (q.v[n].k || n === 'g'))
    if (!k) continue
    const e = q.S.map(p => Math.log2(M.ev(q.rightAst, { ...p, [k]: 2 * p[k] }) / M.ev(q.rightAst, p)))
    if (!isFinite(e[0]) || Math.abs(e[0]) < 1e-6 || !e.every(x => Math.abs(x - e[0]) < 1e-6)) continue
    const f = Math.pow(c, 1 / e[0])
    const by = M.close(f, 2, 1e-6) ? `twice as ${plain}` : M.close(f, .5, 1e-6) ? `half as ${plain}` : f > 1 ? `${sig(f)} times ${more}` : `${sig(1 / f)} times ${less}`
    return `It’s our own universe, except that ${what} is ${by}.`
  }
  return ''
}

// ---------- which one is ours? ----------

// What a formula predicts, worded the same way whether or not it is the right one
function predicts(q, i, ast) {
  const m = q.moments[i], x = Q.tell(q, i, ast), f = over => q.ans.f(x.f(over)), ok = y => y === y && isFinite(y)
  const claim = m.claim || (m.by !== 'trend' && q.claim)
  if (claim) return clean(claim(x.u, x.p, x.f), x)
  if (m.pair) return ok(x.f(m.pair)) && ok(x.u) ? `First ${f()}, then ${f(m.pair)}.` : broken(x)
  if (m.by === 'trend') {
    const before = M.ev(ast, Q.fill(q, m.was || m.from || {}))
    return ok(before) && ok(x.u) ? `It goes from ${q.ans.f(before)} to ${f()}.` : broken(x)
  }
  return clean(q.main[1](x.u, x.t, x.p, x.f, x.g), x)
}
const broken = x => x.u !== x.u ? 'There is no answer at all.' : 'The answer is infinite.'
const clean = (s, x) => x.u !== x.u || !isFinite(x.u) || s.includes('\u0000') ? broken(x) : s
// The right formula and three wrong ones that a bit of sense can rule out
function lineup(q, rnd = Math.random) {
  const shuffle = a => a.map(x => [rnd(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1])
  const all = shuffle(q.slips).map(s => ({ v: Q.judge(q, s) })).filter(x => !x.v.ok).map(x => ({ ...x, ast: x.v.ast, by: tests(q, x.v.ast).filter(t => t.s >= ABSURD).map(t => t.i) }))
  const fair = all.filter(x => x.by.length), pick = []
  for (const x of fair) if (pick.length < 3 && !pick.some(y => y.v.fam === x.v.fam)) pick.push(x)
  for (const x of fair) if (pick.length < 3 && !pick.includes(x)) pick.push(x)
  if (pick.length < 3) return null
  const set = shuffle([...pick, { ast: q.rightAst, right: true, by: [] }])
  return { q, set, least: least(q, pick) }
}
// The fewest experiments that rule out all the wrong ones
function least(q, wrong) {
  const n = q.moments.length
  let best = null
  for (let mask = 1; mask < 1 << n; mask++) {
    const use = [...Array(n).keys()].filter(i => mask >> i & 1)
    if ((!best || use.length < best.length) && wrong.every(w => w.by.some(i => use.includes(i)))) best = use
  }
  return best
}

// ---------- a wall of universes ----------

// Things nobody would write: 1x, x2, √√x, (x²)², sin θ², sin 2 with no angle in it
const isNum = a => a.t === 'num' || a.t === 'pi', bare = a => !M.vars(a).size
const holds = (a, f) => f(a) || [a.a, a.b].some(x => x && x.t && holds(x, f))
function odd(a, inner) {
  const root = x => x.t === 'fn' && x.f === 'sqrt', one = x => x.t === 'num' && x.v === 1, { t } = a
  if (t === '/' && inner === '^' && isNum(a.a) && isNum(a.b) && a.b.v === 3 && a.a.v % 3) return a.a.v > 4 // cube roots and their powers are fine
  if (t === 'num') return a.v < 0 || a.v % 1 !== 0
  if (t === 'neg') return !!inner && inner !== 'fn' || odd(a.a, 'neg')
  if (t === '*' && ([a.a, a.b].some(one) || (a.a.t === 'num' && a.b.t === '*' && a.b.a.t === 'num') || (a.b.t === 'num' && a.a.t !== 'num') || [a.a, a.b].some(x => x.t === '/' && isNum(x.b) && !isNum(x.a)))) return true
  if (t === '/' && M.text(a.b) === M.text(a.a.t === '*' ? a.a.b : a.a)) return true // g (m1-m2)/(m1-m2)
  if (t === '/' && (one(a.b) || a.a.t === '/' || a.b.t === '/' || (isNum(a.a) && isNum(a.b) && !(a.b.v === 2 && a.a.v === 1)))) return true
  if (t === '^' && (a.a.t === '^' || root(a.a) || one(a.a) || one(a.b))) return true
  if (root(a) && (a.a.t === '^' || holds(a.a, root))) return true
  if (t === 'fn' && (bare(a.a) || (/^(sin|cos|tan)$/.test(a.f) && holds(a.a, x => x.t === '^' || x.t === 'fn' || (x.t === '/' && !bare(x.b)))))) return true
  return [a.a, a.b].some(x => x && x.t && odd(x, t))
}
// The same formula, twice or half as big, written the natural way
function scaled(a, r) {
  const num = v => ({ t: 'num', v }), by = (x, n) => x.t === '*' ? { ...x, a: by(x.a, n) } : x.t === 'num' ? num(x.v * n) : { t: '*', a: num(n), b: x }
  const tidy = x => x.t !== '*' ? x : x.a.t === 'num' && x.a.v === 1 ? x.b : { ...x, a: tidy(x.a) }
  const first = x => x.t === '*' ? first(x.a) : x
  if (a.t === '/') { const n = first(a.b); return r > 1 ? n.t === 'num' && n.v % 2 === 0 ? { ...a, b: tidy(by(a.b, .5)) } : { ...a, a: by(a.a, 2) } : { ...a, b: by(a.b, 2) } }
  const n = first(a)
  return r > 1 ? by(a, 2) : n.t === 'num' && n.v % 2 === 0 ? tidy(by(a, .5)) : { t: '/', a, b: num(2) }
}
const unit = (q, ast) => {
  try { const u = M.dim(ast, q.D); return !u || u.every(e => Math.abs(e) < 1e-9) ? q.ans.f === Q.F.deg ? 'It’s an angle.' : 'It’s a plain number.' : `It’s in ${M.unitText(u)}.` }
  catch (e) { if (!e.parts) throw e; return 'The units don’t work out at all.' }
}
// Ours, hidden among the ones you get by slipping once or twice
function crowd(q, rnd = Math.random, size = 48) {
  const shuffle = a => a.map(x => [rnd(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1])
  const mark = ast => q.S.slice(0, 12).map(p => { const y = M.ev(ast, p); return y !== y ? 'none' : !isFinite(y) ? String(y) : y.toPrecision(7) }).join()
  const right = q.rightAst, ours = unit(q, right), seen = new Set([mark(right)]), fit = [], off = []
  const add = ast => {
    if (odd(ast) || !M.vars(ast).size || q.S.every(p => !isFinite(M.ev(ast, p)))) return
    const k = mark(ast)
    if (seen.has(k)) return
    seen.add(k); (unit(q, ast) === ours ? fit : off).push(ast)
  }
  const once = a => shuffle([...M.mutations(a)].map(m => m.ast)), slips = q.slips.map(s => Q.judge(q, s)).filter(v => !v.ok).map(v => v.ast)
  ;[...slips, scaled(right, 2), scaled(right, .5), ...once(right)].forEach(add)
  for (const a of shuffle([...slips, ...once(right).filter(a => !odd(a) && unit(q, a) === ours)])) if (fit.length < size) once(a).forEach(add)
  // Units put out whole crowds at once, so keep most of the wall for the other checks
  const n = Math.min(off.length, Math.max(Math.round(size * .35), size - 1 - fit.length))
  return shuffle([right, ...off.slice(0, n), ...fit.slice(0, size - 1 - n)]).map(ast => ({ ast, right: ast === right }))
}

// The order people write letters in
const ORDER = [...'nJσμGkqIMmghħcfωuvVBλTτtRrLdw'], rank = k => { const i = ORDER.indexOf(stem(k)); return i < 0 ? 99 : i }
// A number the way you'd write it: [over, under], or null if it's nothing special
function exactly(c) {
  for (const [x, up, down] of [[1], [Math.PI, 'π'], [1 / Math.PI, '', 'π'], [Math.PI ** 2, 'π^2'], [1 / Math.PI ** 2, '', 'π^2'], [Math.SQRT2, '√2'], [Math.sqrt(3), '√3']]) for (let d = 1; d <= 16; d++) {
    const n = Math.round(c / x * d)
    if (n > 0 && n <= 32 && M.close(n * x / d, c, 2e-4)) return [[n > 1 && n, up], [d > 1 && d, down]].map(l => l.filter(Boolean))
  }
  return null
}
// What a formula turns into at a limit, if it's simple: a number, powers of the letters, at most one sine or cosine
function shape(q, at, ks) {
  const ys = q.S.map(at), plain = ks.filter(k => !q.v[k].angle).sort((a, b) => rank(a) - rank(b)), angle = ks.find(k => q.v[k].angle)
  for (const f of angle ? ['', 'sin', 'cos', 'tan'] : ['']) {
    const m = M.monomial(ys.map((y, i) => f ? y / Math[f](q.S[i][angle]) : y), q.S, plain)
    if (!m || Object.values(m.pw).some(e => (2 * e) % 1)) continue
    const c = Math.abs(m.c), half = Object.values(m.pw).some(e => e % 1), up = [], down = [], root = [[], []]
    const own = exactly(c), inside = half && !(own && !/√/.test(own)) && exactly(c * c), n = inside || own || [[sig(c)].filter(s => s !== '1'), []]
    ;(inside ? root[0] : up).push(...n[0]); (inside ? root[1] : down).push(...n[1])
    for (const k of plain) {
      const e = m.pw[k] || 0, whole = Math.trunc(e), s = M.symText(k)
      if (whole) (whole > 0 ? up : down).push(s + (Math.abs(whole) > 1 ? `^${Math.abs(whole)}` : ''))
      if (e % 1) root[e > 0 ? 0 : 1].push(s)
    }
    const over = (a, b) => (a.join(' ') || '1') + (b.length ? `/${b.length > 1 ? `(${b.join(' ')})` : b[0]}` : '')
    if (half) up.push(`√(${over(...root)})`)
    if (f) up.push(`${f} ${M.symText(angle)}`)
    return { text: (m.c < 0 ? '−' : '') + over(up, down), bare: !f && !Object.keys(m.pw).length, y: m.c }
  }
  return null
}

const ROOTS = [[Math.SQRT2, '√2'], [2 * Math.SQRT2, '2√2'], [Math.sqrt(3), '√3'], [Math.PI, 'π']]
const times = r => (ROOTS.find(([x]) => M.close(r, x, 1e-6)) || [0, sig(r)])[1]
const factor = r => M.close(r, 1, 1e-6) ? 'It stays the same.' : M.close(r, 2, 1e-6) ? 'It doubles.' : M.close(r, .5, 1e-6) ? 'It halves.' : r > 1 ? `It goes up ${times(r)} times.` : r > 0 ? `It goes down ${times(1 / r)} times.` : 'It changes sign.'
// Everything you could try on a wall: what to do, and what each formula says will happen
function trials(q) {
  const p = q.def, R = M.vars(q.rightAst), all = Object.keys(q.v), keys = all.filter(k => !q.v[k].k), out = [], S = q.S.slice(0, 14)
  const none = 'There is no answer.', plain = q.ans.u.every(e => !e), light = q.v.c && q.v.c.k, fast = k => light && k !== 'c' && M.unitText(q.v[k].u) === 'm/s'
  // The value a formula reaches when some letters are set or sent away
  const limit = (id, name, by, over, reach, show, gone) => {
    const ks = all.filter(k => !gone.includes(k)), says = simple => ast => {
      const a = reach ? towards(o => M.ev(ast, { ...p, ...o }), gone[0], p[gone[0]], reach > 0) : exact(M.ev(ast, { ...p, ...over(p) }), M.ev(ast, p))
      if (a.to === 'zero') return reach ? 'It goes to zero.' : 'It’s zero.'
      if (a.to === 'inf') return a.sign < 0 ? 'It runs off to minus infinity.' : reach ? 'It grows without end.' : 'It’s infinite.'
      if (a.to === 'none') return none
      const x = shape(q, s => M.ev(ast, { ...s, ...over(s) }), ks)
      if (!simple) return x && x.bare && !plain ? 'It’s just a number.' : reach ? 'It settles at some value.' : 'It isn’t zero.'
      return !x ? 'It’s something more complicated.' : `${reach ? 'It heads for' : 'It’s exactly'} ${x.bare && plain && q.ans.f(x.y).length < 8 ? q.ans.f(x.y) : '`' + x.text + '`'}.`
    }
    const named = !/more complicated/.test(says(true)(q.rightAst))
    out.push({ id, by, name, over: show, says: says(named) })
  }
  const at = (id, name, by, k, x) => limit(id, name, by, () => ({ [k]: x }), 0, { [k]: x }, [k])
  for (const k of keys) {
    const { angle, int, min, u } = q.v[k], s = sym(k), one = u.every(e => !e)
    if (angle) { at('a' + k, `Put ${s} at 0`, 'edge', k, 0); at('z' + k, `Put ${s} at 90°`, 'edge', k, Math.PI / 2); continue }
    if (int && min === 0) at('a' + k, `Put ${s} at 0`, 'edge', k, 0)
    out.push({ id: 'x' + k, by: 'trend', name: `Double ${s}`, over: { [k]: 2 * p[k] }, says: ast => {
      const r = S.map(x => M.ev(ast, { ...x, [k]: 2 * x[k] }) / M.ev(ast, x)).filter(isFinite)
      if (!r.length) return none
      if (r.length > 2 && r.every(x => M.close(x, r[0], 1e-6))) return factor(r[0])
      return r.every(x => x > 1) ? 'It goes up, but not by a fixed factor.' : r.every(x => x < 1 && x > 0) ? 'It goes down, but not by a fixed factor.' : 'It depends on the rest.'
    } })
    if (!R.has(k)) continue // doubling it says everything there is to say
    if (fast(k)) limit('c' + k, `Make ${s} the speed of light`, 'edge', x => ({ [k]: x.c }), 0, { [k]: p.c }, [k])
    for (const big of [false, true]) {
      const to = big ? p[k] * 1e3 : p[k] / 1e3, y = o => M.ev(q.rightAst, { ...p, ...o })
      if ((big && (fast(k) || (one && !int))) || (q.ok && !q.ok({ ...p, [k]: to })) || y({ [k]: to }) * y({}) < 0 || (int && !big)) continue
      limit((big ? 'b' : 's') + k, big ? `Make ${s} enormous` : `Make ${s} tiny`, 'edge', x => ({ [k]: x[k] * (big ? 1e11 : 1e-11) }), big ? 1 : -1, { [k]: big ? p[k] * 50 : p[k] / 50 }, [k])
    }
  }
  for (const [a, b] of pairs(keys.filter(k => R.has(k)))) {
    if (q.ok && !q.ok({ ...p, [b]: p[a] })) continue
    limit('e' + a + b, `Make ${sym(a)} and ${sym(b)} equal`, 'equal', x => ({ [b]: x[a] }), 0, { [b]: p[a] }, [b])
    out.push({ id: 'w' + a + b, by: 'equal', name: `Swap ${sym(a)} and ${sym(b)}`, over: { [a]: p[b], [b]: p[a] }, says: ast => {
      const r = S.map(x => M.ev(ast, { ...x, [a]: x[b], [b]: x[a] }) / M.ev(ast, x)).filter(isFinite)
      return !r.length ? none : r.every(x => M.close(x, 1, 1e-6)) ? 'It stays the same.' : r.every(x => M.close(x, -1, 1e-6)) ? 'It only changes sign.' : 'It changes.'
    } })
  }
  out.push({ id: 'sign', by: 'bound', name: 'Look at the sign', ask: 'With ordinary numbers, what comes out?', says: ast => { const y = M.ev(ast, p); return y !== y ? none : y > 0 ? 'Something positive.' : y < 0 ? 'Something negative.' : 'Zero.' } })
  out.push({ id: 'units', by: 'units', name: 'Check the units', ask: 'What should it be measured in?', says: ast => unit(q, ast) })
  return out.map(t => ({ ask: 'What happens to the answer?', ...t })).filter(t => { const y = t.says(q.rightAst); return y && !/no answer|the rest/.test(y) })
}
// When no argument can tell them apart, go and measure: the moment that splits the most of what's left
function measure(w, alive) {
  const { q, all, me } = w, rest = alive.filter(k => k !== me)
  const best = q.moments.map((m, i) => {
    const u = k => Q.tell(q, i, all[k].ast).u, t = u(me), split = rest.filter(k => !M.close(u(k), t, .02)).length
    return { i, s: (m.pair || !isFinite(t) || t === 0 ? 0 : split) * 10 + (m.by === 'known' ? 5 : 0), split }
  }).sort((a, b) => b.s - a.s)[0]
  return { id: 'last', by: 'known', i: best.i, name: q.moments[best.i].n, picks: [me, ...rest.slice(0, 4)].sort((a, b) => a - b) }
}
// A wall, with every trial's answer worked out for every universe on it
function wall(q, rnd, size) {
  const all = crowd(q, rnd, size), me = all.findIndex(x => x.right)
  const tries = trials(q).map(t => { const says = all.map(x => t.says(x.ast)); return { ...t, says, ours: says[me] } })
  return { q, all, me, tries }
}
// The trials that still split what's left, most telling first
const useful = (w, alive) => w.tries.filter(t => alive.some(i => t.says[i] !== t.ours)).map(t => ({ t, out: alive.filter(i => t.says[i] !== t.ours).length })).sort((a, b) => b.out - a.out).map(x => x.t)
// What you can answer: ours, and what most of the others say
function choices(w, t, alive, most = 5) {
  const n = new Map()
  for (const i of alive) n.set(t.says[i], (n.get(t.says[i]) || 0) + 1)
  const rest = [...n].filter(([s]) => s !== t.ours).sort((a, b) => b[1] - a[1]).slice(0, most - 1).map(([s]) => s)
  return [t.ours, ...rest].sort()
}
// The fewest trials that put out everything that can be put out
function fewest(w) {
  const can = w.tries.map(t => new Set(w.all.map((_, i) => i).filter(i => t.says[i] !== t.ours))), target = new Set(can.flatMap(s => [...s]))
  const go = (from, left, n) => { if (!left.length) return true; if (!n) return false; for (let i = from; i < can.length; i++) if (left.some(x => can[i].has(x)) && go(i + 1, left.filter(x => !can[i].has(x)), n - 1)) return true; return false }
  for (let n = 0; n < 5; n++) if (go(0, [...target], n)) return n
  return 5
}

const api = { KIND, ABSURD, tests, quick, probe, address, predicts, lineup, least, crowd, wall, measure, useful, choices, fewest }
if (node) module.exports = api
else root.Checks = api
})(typeof self !== 'undefined' ? self : this)
