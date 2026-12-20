const test = require('node:test')
const assert = require('node:assert/strict')
const M = require('../js/math.js')

const at = (src, p, names = null) => M.ev(M.parse(src, names), p)
const near = (a, b) => assert.ok(M.close(a, b, 1e-9), `${a} should be ${b}`)

test('reads the ways people type', () => {
  const p = { v: 20, θ: .6, g: 9.8, L: 2, T: 3, μ: 4, R: 5, C: 6, t: 7 }
  const range = 400 * Math.sin(1.2) / 9.8
  for (const s of ['v^2 sin(2θ)/g', 'v²sin2θ/g', '2v^2 sinθcosθ/g', 'v^2*sin(2*theta)/g', String.raw`\frac{v^2 \sin(2\theta)}{g}`, 'R = v² sin 2θ / g', 'v**2 * sin(2θ) ÷ g']) {
    near(at(s, p), range)
  }
  near(at('2π√(L/g)', p), 2 * Math.PI * Math.sqrt(2 / 9.8))
  near(at('2pi sqrt(L/g)', p), 2 * Math.PI * Math.sqrt(2 / 9.8))
  near(at('e^(-t/(RC))', p), Math.exp(-7 / 30))
  near(at('exp(-t/RC)', p), Math.exp(-7 / 30))
  near(at('sin²θ', p), Math.sin(.6) ** 2)
  near(at('½ v', p), 10)
  near(at('-v^2', p), -400)
  near(at('2^-1 v', p), 10)
})

test('one reading of an ambiguous formula is always the generous one', () => {
  const want = { '1/2L√(T/μ)': p => Math.sqrt(p.T / p.μ) / (2 * p.L), 'e^-t/RC': p => Math.exp(-p.t / (p.R * p.C)), '√T/μ': p => Math.sqrt(p.T / p.μ) }
  const p = { T: 3, μ: 4, L: 2, t: 7, R: 5, C: 6 }
  for (const [s, f] of Object.entries(want)) {
    assert.ok(M.readings(s, null).some(a => M.close(M.ev(a, p), f(p))), s)
  }
})

test('says what is wrong with something it can’t read', () => {
  for (const s of ['', '   ', 'v^2 sin(', '(v', 'v)', 'v +', '* v', 'sin', 'v ? g', 'v == g']) {
    assert.throws(() => M.parse(s, null), e => e instanceof M.ReadError && e.message.length > 8, JSON.stringify(s))
  }
  assert.throws(() => M.parse('x + v', { v: 'v' }), /don’t know “x”/)
})

test('e is Euler’s number even when E is a letter in the problem', () => {
  const names = { E: 'E', k: 'k', T: 'T' }
  near(at('e^(-E/(kT))', { E: 2, k: 1, T: 1 }, names), Math.exp(-2))
})

test('text can be read back in', () => {
  for (const s of ['v^2 sin(2θ)/g', '2π√(L/g)', '-(a/b) c', '(n+1/2) ħ ω', 'a - (b - c)', 'a/(b/c)', '(a/b)/c', 'e^(-t/(RC))', '(1/2)^(t/T)', 'sin(θ)^2/(2g)', 'ln(a/b)', '(a+b)(a-b)', 'a^(1/2)', '-(a+b)']) {
    const a = M.parse(s, null), b = M.parse(M.text(a), null)
    const S = M.samples(Object.fromEntries([...M.vars(a)].map(n => [n, { min: .3, max: 3 }])))
    assert.ok(M.same(a, b, S), `${s} became ${M.text(a)}`)
  }
})

test('html is balanced and never shows a raw name', () => {
  const a = M.parse('-(Rf/Rin) Vin + √(L/g) sin(θ)^2 e^(-t)', null)
  const h = M.html(a)
  for (const tag of ['span', 'i', 'sub', 'sup', 'b', 'svg']) {
    assert.equal((h.match(new RegExp(`<${tag}[ >]`, 'g')) || []).length, (h.match(new RegExp(`</${tag}>`, 'g')) || []).length, tag)
  }
})

test('units', () => {
  const D = { v: [0, 1, -1, 0, 0], g: [0, 1, -2, 0, 0], L: [0, 1, 0, 0, 0], m: [1, 0, 0, 0, 0] }
  const trouble = (s, want) => { const t = M.unitTrouble(M.parse(s, null), D, want); return t && M.plain(t) }
  assert.equal(trouble('v^2/g', [0, 1, 0, 0, 0]), null)
  assert.equal(trouble('√(L/g)', [0, 0, 1, 0, 0]), null)
  assert.equal(trouble('v^2 g', [0, 1, 0, 0, 0]), 'Your formula comes out in m³/s⁴, but the answer should be in m.')
  assert.match(trouble('v + g', [0, 1, 0, 0, 0]), /can’t be combined/)
  assert.match(trouble('sin(v)', [0, 0, 0, 0, 0]), /plain number or an angle/)
  assert.match(trouble('e^(v)', [0, 0, 0, 0, 0]), /power v has to be a plain number/)
})

test('a tiny constant can’t hide a slip', () => {
  const names = { h: 'h', f: 'f', φ: 'phi' }
  const spec = { h: { min: 6e-34, max: 7e-34 }, f: { min: 1e14, max: 1e15 }, phi: { min: 1e-19, max: 9e-19 } }
  const S = M.samples(spec), G = M.samples(Object.fromEntries(Object.keys(spec).map(k => [k, { min: .4, max: 2.5 }])))
  const a = M.parse('h/f - φ', names), b = M.parse('h - φ', names)
  assert.ok(M.same(a, b, S), 'the two look equal in SI units')
  assert.ok(!M.equal(a, b, S, G))
})

test('infinity is never close to a number', () => {
  assert.equal(M.close(Infinity, 0), false)
  assert.equal(M.close(NaN, 0), false)
  assert.equal(M.close(0, 0), true)
})

test('names a slip in any formula, not only the built-in ones', () => {
  const decode = (user, right) => {
    const a = M.parse(user, null), b = M.parse(right, null)
    const spec = Object.fromEntries([...new Set([...M.vars(a), ...M.vars(b)])].map(n => [n, { min: .4, max: 2.5 }]))
    const d = M.decode(a, { right: b, S: M.samples(spec), spec })
    return [d.fam, M.plain(d.say)]
  }
  assert.deepEqual(decode('a + b', 'a - b'), ['sign', 'It should be a minus b, not plus.'])
  assert.deepEqual(decode('b/a', 'a/b'), ['flip', 'The fraction is upside down. It should be a/b.'])
  assert.deepEqual(decode('a c/b', 'a/b'), ['missing', "c shouldn’t be in the answer at all."])
  assert.deepEqual(decode('2a/b', 'a/b'), ['number', 'The shape is right, but your answer is 2 times too big.'])
  assert.deepEqual(decode('a(b+c)/(b-c)', 'a(b-c)/(b+c)'), ['flip', 'The fraction is upside down. It should be (b − c)/(b + c).'])
  assert.equal(decode('sin(a) + b', 'cos(a) + b')[0], 'trig')
  assert.equal(decode('a^2 + b', 'a + b')[0], 'power')
  assert.equal(decode('b^3 + 7 c', 'a/(b + c)')[0], 'unknown')
})
