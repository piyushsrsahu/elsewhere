const test = require('node:test'), assert = require('node:assert')
const M = require('../js/math.js'), Q = require('../js/problems.js'), Own = require('../js/own.js')

const pairs = [
  ['T = 2π√(L/g)', '2π√(g/L)', 'flip'], ['K = 1/2 m v^2', 'm v^2', 'number'], ['F = k q1 q2/r^2', 'k q1 q2/r', 'power'],
  ['P = V^2/R', 'V^2 R', 'flip'], ['v = u + a t', 'u - a t', 'sign'], ['C = ε0 A/d', 'epsilon_0 d/A', 'swap'],
  ['B = μ0 I/(2πr)', 'μ0 I/(4πr)', 'number'], ['N = N0 e^(-λt)', 'N0 e^(λt)', 'sign'], ['I = I0 cos^2 θ', 'I0 cos θ', 'power'],
  ['E = γ m c^2', 'm c^2', 'missing'], ['x = A sin(ω t)', 'A cos(ω t)', 'trig']
]
for (const [right, mine, fam] of pairs) test(`your own: ${right} against ${mine}`, () => {
  const { q, verdict: v } = Own.make({ right, mine })
  assert.equal(v.ok, false); assert.equal(v.fam, fam, M.plain(v.say))
  const b = Q.best(q, v.ast)
  assert.ok(b.i >= 0 && !b.same && b.here !== b.there, `${b.here} / ${b.there}`)
  for (const s of [b.here, b.there]) assert.ok(!/NaN|undefined|Infinity|`/.test(M.plain(s)), M.plain(s))
  const fx = Q.effects(q, v.ast)
  assert.equal(fx.length, q.keys.length)
})
test('your own: the same formula written differently is home', () => {
  for (const [a, b] of [['mgh', 'h g m'], ['1/2 m v^2', '0.5mv²'], ['2π√(L/g)', '2π√L/√g'], ['E/(kT)', 'E/kT'], ['sin(2θ)', '2 sin θ cos θ']]) assert.ok(Own.make({ right: a, mine: b }).verdict.ok, b)
})
test('your own: unreadable input is explained', () => {
  for (const [a, b] of [['', 'x'], ['x', ''], ['3', 'x'], ['ln(-x^2)', 'x'], ['(a', 'a']]) assert.throws(() => Own.make({ right: a, mine: b }), M.ReadError)
})
