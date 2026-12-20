const test = require('node:test'), assert = require('node:assert')
const M = require('../js/math.js'), Q = require('../js/gate.js'), Own = require('../js/own.js'), Checks = require('../js/checks.js'), Numbers = require('../js/numbers.js')
const q = id => Q.P.find(x => x.id === id), slip = (id, f) => { const p = q(id), v = Q.judge(p, f); return [p, v] }
const clean = s => { assert.doesNotMatch(s, /undefined|NaN|\u0000|Infinity|\[object/, s); return s }

test('every moment says what kind of check it is and what to do', () => {
  for (const p of Q.P) for (const m of p.moments) { assert.ok(Checks.KIND[m.by], `${p.id}: ${m.n}`); assert.ok(m.go); clean(M.plain(m.go)); M.rich(m.go) }
})
test('the quickest check really exposes the slip', () => {
  for (const p of Q.P) for (const s of p.slips) {
    const v = Q.judge(p, s), c = Checks.quick(p, v)
    if (!c) continue
    clean(M.plain(c.go))
    if (c.i != null) assert.ok(!Q.tell(p, c.i, v.ast).same, `${p.id}: ${s}`)
  }
})
test('units come first, and nothing is claimed for a slip that passes every check', () => {
  assert.strictEqual(Checks.quick(...slip('pendulum', '2π sqrt(g/L)')).by, 'units')
  assert.strictEqual(Checks.quick(...slip('thrown-ball', 'v^2 sin θ / g')).by, 'edge')
  assert.strictEqual(Checks.quick(...slip('perfect-engine', '1 - Tc^2/Th^2')), null)
  assert.notStrictEqual(M.plain(Checks.quick(...slip('passing-siren', 'f(c+v)/c')).go), M.plain(q('passing-siren').moments[0].go + '.'))
})
test('a number off is our universe with another constant', () => {
  const at = (id, f) => Checks.address(q(id), Q.judge(q(id), f).ast)
  assert.match(at('pendulum', 'sqrt(L/g)'), /gravity is 39\.5 times stronger/)
  assert.match(at('escape-speed', 'sqrt(GM/R)'), /gravity is half as strong/)
  assert.match(at('matter-waves', 'ħ/(m v)'), /Planck’s constant is 6\.28 times smaller/)
  assert.strictEqual(at('pendulum', '2π sqrt(g/L)'), '')
  assert.strictEqual(at('two-slits', 'λ L/(2d)'), '')
})
test('checks are found for formulas nobody has seen before', () => {
  const c = (right, mine) => { const { q, verdict: v } = Own.make({ right, mine }), x = Checks.quick(q, v); return x && clean(M.plain(x.go)) }
  assert.match(c('F = m g sin θ', 'm g cos θ'), /θ at 0.*zero.*yours is/)
  assert.match(c('R = R1 R2/(R1+R2)', 'R1 + R2'), /shrink to nothing.*goes to zero/)
  assert.match(c('T = 2π√(L/g)', '2π√(m L/g)'), /change m.*doesn’t care/)
  assert.match(c('E = n^2 h^2/(8 m L^2)', 'n h^2/(8 m L^2)'), /double n.*4 times.*2 times/)
  assert.strictEqual(c('v = sqrt(2 g h)', 'sqrt(g h)'), null)
})
test('a line-up has one right formula, three wrong ones, and a way to tell', () => {
  let seed = 3
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (const p of Q.P) for (let k = 0; k < 4; k++) {
    const l = Checks.lineup(p, rnd)
    if (!l) continue
    assert.strictEqual(l.set.length, 4); assert.strictEqual(l.set.filter(x => x.right).length, 1)
    assert.ok(l.least.length >= 1 && l.least.length <= 3)
    for (const x of l.set) p.moments.forEach((m, i) => { const s = Checks.predicts(p, i, x.ast); clean(s); assert.doesNotMatch(s, /same as here/, `${p.id} ${m.n}`) })
  }
  const none = Q.P.filter(p => !Checks.lineup(p, rnd)).map(p => p.id)
  assert.ok(none.length <= 3, none.join())
})

const dice = seed => () => (seed = seed * 48271 % 2147483647) / 2147483647
test('a wall of universes can always be narrowed down to ours', () => {
  for (const p of Q.P) for (const seed of [5, 77, 4242]) {
    const w = Checks.wall(p, dice(seed)), id = `${p.id} ${seed}`
    assert.ok(w.all.length >= 40, `${id}: only ${w.all.length}`)
    assert.strictEqual(w.all.filter(x => x.right).length, 1); assert.ok(w.all[w.me].right)
    for (const x of w.all) assert.strictEqual(p.S.every(s => M.close(M.ev(x.ast, s), M.ev(p.rightAst, s), 1e-7)), x.right, `${id}: ${M.text(x.ast)}`)
    for (const t of w.tries) for (const s of [t.name, t.ask, ...t.says]) { clean(M.plain(s)); M.rich(s); assert.doesNotMatch(s, /`.*(th|lam|hb|om|tau)[`\d]/, s) }
    let alive = w.all.map((_, i) => i), n = 0
    for (let u; (u = Checks.useful(w, alive)).length; n++) {
      assert.ok(Checks.choices(w, u[0], alive).includes(u[0].ours)); assert.ok(Checks.choices(w, u[0], alive).length > 1)
      alive = alive.filter(i => u[0].says[i] === u[0].ours)
    }
    assert.ok(alive.includes(w.me)); assert.ok(n >= 1 && Checks.fewest(w) <= n && Checks.fewest(w) >= 1, id)
    if (alive.length > 1) { const m = Checks.measure(w, alive); assert.ok(m.picks.includes(w.me) && m.picks.length > 1 && m.picks.length < 6); clean(M.plain(Q.tell(p, m.i, p.rightAst).here)) }
  }
})
test('a limit is named by the formula it turns into', () => {
  const says = (id, name) => { const w = Checks.wall(q(id), dice(9)), t = w.tries.find(t => M.plain(t.name) === name); assert.ok(t, `${id}: ${name} / ${w.tries.map(t => M.plain(t.name))}`); return M.plain(t.ours) }
  assert.strictEqual(says('sliding-block', 'Put θ at 90°'), 'It’s exactly g.')
  assert.strictEqual(says('sliding-block', 'Put θ at 0'), 'It’s exactly −μg.')
  assert.strictEqual(says('fast-probe', 'Make v the speed of light'), 'It’s exactly c.')
  assert.strictEqual(says('two-choices', 'Make T enormous'), 'It heads for ε/2.')
  assert.strictEqual(says('quantum-spring', 'Put n at 0'), 'It’s exactly ħω/2.')
  assert.strictEqual(says('moving-clock', 'Make v the speed of light'), 'It’s infinite.')
  assert.strictEqual(says('perfect-engine', 'Make T_c tiny'), 'It heads for 100%.')
  assert.strictEqual(says('light-into-water', 'Make n₁ and n₂ equal'), 'It’s exactly sin θ₁.')
  assert.strictEqual(says('pendulum', 'Double m'), 'It stays the same.')
})

test('numbers are read with their powers of ten and units', () => {
  const r = s => { const n = Numbers.read(s); return n && [+n.x.toPrecision(6), n.unit] }
  assert.deepStrictEqual(r('3.97'), [3.97, '']); assert.deepStrictEqual(r('-2.5e-19 J'), [-2.5e-19, 'J'])
  assert.deepStrictEqual(r('3.2 × 10⁻¹⁹ J'), [3.2e-19, 'J']); assert.deepStrictEqual(r('6.02 x 10^23'), [6.02e23, ''])
  assert.deepStrictEqual(r('1,024 nm'), [1024, 'nm']); assert.deepStrictEqual(r('T = 300 K'), [300, 'K']); assert.deepStrictEqual(r('12 m/s²'), [12, 'm/s²'])
  assert.strictEqual(r('2 m v'), null); assert.strictEqual(r('m v²'), null); assert.ok(Math.abs(Numbers.read('√2/2').x - Math.SQRT1_2) < 1e-9)
})
test('common number slips are recognised', () => {
  const d = (right, mine) => { const { verdict: v } = Own.make({ right, mine }); return v.ok ? 'ok' : clean(M.plain([v.say, ...v.why].join(' | '))) }
  assert.match(d('3.97', '0.632'), /6\.28 times too small.*2π.*h where ħ/)
  assert.match(d('2.1 eV', '3.36e-19 eV'), /electronvolts where joules/)
  assert.strictEqual(d('2.1 eV', '3.36e-19 J'), 'ok')
  assert.match(d('300', '27'), /Celsius/); assert.match(d('0.25', '0.75'), /other part/); assert.match(d('40', '50'), /other line/)
  assert.match(d('8.5', '17'), /½/); assert.match(d('1.5', '1500'), /grams/); assert.match(d('12', '-12'), /sign/); assert.match(d('0.4', '2.5'), /turned over/)
  assert.match(d('10', '17.3'), /sine where cosine/); assert.match(d('7.1', '26.4'), /No common slip/); assert.strictEqual(d('9.81', '9.810'), 'ok')
  assert.throws(() => Own.make({ right: '3 V', mine: '4 m' }), M.ReadError); assert.throws(() => Own.make({ right: '3', mine: 'm v' }), M.ReadError)
})
