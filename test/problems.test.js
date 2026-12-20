const test = require('node:test')
const assert = require('node:assert/strict')
const M = require('../js/math.js')
const Q = require('../js/gate.js')
const { P } = Q
const by = id => P.find(q => q.id === id)
const near = (a, b, eps = .005) => assert.ok(M.close(a, b, eps), `${a} should be about ${b}`)

// The same right answer, the way different people would type it
const RIGHT = {
  'thrown-ball': ['v² sin 2θ / g', '2v^2 sin θ cos θ / g', 'u^2 sin(2θ)/g', 'v*v*2*sin(theta)*cos(theta)/9.8', 'v^2 sin(2θ)/10', 'R = (v^2/g) sin(2θ)', 'v cosθ * 2 v sinθ / g'],
  'pendulum': ['2pi sqrt(L/g)', '2π√L/g', '2π(L/g)^(1/2)', '2π/√(g/L)', 'T=2*pi*sqrt(l/9.81)', '2π√L/√g'],
  'sliding-block': ['g sinθ - μ g cosθ', 'g(sinθ-μcosθ)', '(mg sinθ - μ m g cosθ)/m', 'g cosθ (tanθ - μ)', '9.8(sin theta - mu cos theta)'],
  'two-weights': ['(m1-m2)g/(m1+m2)', '(m1 g - m2 g)/(m1 + m2)', 'g(m1-m2)/(m2+m1)', '(m_1-m_2)/(m_1+m_2) g'],
  'bouncing-trolleys': ['(m1-m2)/(m1+m2) u', '(m1-m2)u/(m1+m2)', '(m1 u - m2 u)/(m1 + m2)', '2 m1 u/(m1+m2) - u', '(m1-m2)u1/(m1+m2)'],
  'satellite': ['sqrt(GM/r)', '(GM/r)^0.5', '√(G M m/(m r))', 'sqrt(gm/r)', '√GM/r'],
  'escape-speed': ['√(2GM/R)', 'sqrt(2gR)', '√2 √(GM/R)', '(2GM/R)^(1/2)', 'sqrt(2gm/r)'],
  'moving-clock': ['τ/√(1-v²/c²)', 'γτ', 'tau/sqrt(1-(v/c)^2)', 'τ c/√(c²-v²)', 'τ(1-v^2/c^2)^(-1/2)', 't0/√(1-β²)', 'τ/√(1-v²/(3e8)²)', 'τ/√(1-v²/(3×10^8)²)'],
  'fast-probe': ['(u+v)/(1+uv/c²)', '(u+v)/(1+u*v/c^2)', 'c²(u+v)/(c²+uv)'],
  'electron-in-a-box': ['n²h²/8mL²', 'n²π²ħ²/(2mL²)', '(nh/L)²/(8m)', 'n^2 pi^2 hbar^2/(2 m a^2)', '(n h/(2L))^2/(2m)'],
  'quantum-spring': ['(n+1/2)ħω', 'ħω(n+½)', '(2n+1)ħω/2', '(n+0.5) hbar w', '(n+1/2) h f', 'nħω + ħω/2', '(n+1/2)hω/2π'],
  'matter-waves': ['h/mv', 'h/(m v)', 'h/p', '2πħ/(mv)', '6.63e-34/(mv)'],
  'hydrogen-light': ['R(1/n1²-1/n2²)', 'R/n1^2 - R/n2^2', 'R(n2²-n1²)/(n1² n2²)', 'R_H(1/n_1^2 - 1/n_2^2)', '1.097e7(1/n1²-1/n2²)'],
  'light-on-metal': ['hf - φ', 'hf-phi', 'hν - φ', 'h f - W', '2πħf - φ'],
  'perfect-engine': ['1 - Tc/Th', '(Th-Tc)/Th', '1-T_c/T_h', '1 - T2/T1', '1-tc/th'],
  'hot-and-cold-atoms': ['e^(-E/kT)', 'exp(-E/(kT))', 'e^-E/kT', '1/e^(E/kT)', 'e^(-E/k_B T)', 'e^(-βE)'],
  'particle-in-a-magnet': ['mv/qB', 'mv/(qB)', 'm v/(B q)', 'mv/eB', 'mv²/(qvB)'],
  'charging-capacitor': ['V0(1-e^(-t/RC))', 'V0 - V0 e^(-t/(RC))', 'V_0(1 - exp(-t/(R C)))', 'V0(1-e^-t/RC)', 'V(1-e^{-t/RC})'],
  'op-amp': ['-Rf Vin/Rin', '-(Rf/Rin)Vin', '-R_f/R_in V_in', '-Vin*Rf/Rin', '-V_in R_f/R_in'],
  'light-into-water': ['n1 sinθ1/n2', '(n1/n2) sin θ1', 'n1 sin(θ)/n2', 'n_1 sin θ_1 / n_2', 'n₁ sin θ₁ / n₂'],
  'two-slits': ['λL/d', 'lambda L/d', 'λD/d', 'λ*L/d', 'L λ / d'],
  'passing-siren': ['fc/(c-v)', 'f/(1-v/c)', 'c f/(c - v)', 'f(c/(c-v))'],
  'guitar-string': ['√(T/μ)/(2L)', '(1/2L)√(T/μ)', '1/(2L) sqrt(T/mu)', '√(T/μ)/2L', '1/2L √(T/μ)', '√(T/m)/(2L)', '√(T/(4μL²))'],
  'rolling-race': ['√(2gh/(1+k))', '(2gh/(1+k))^0.5', 'sqrt(2 m g h/(m + k m))', 'v = √(2gH/(1+k))'],
  'two-blocks-on-a-spring': ['√(k/m1 + k/m2)', 'sqrt(k(1/m1+1/m2))', 'sqrt(k/(m1 m2/(m1+m2)))', '√(k(m1+m2)/m1m2)', '√(k/μ)'],
  'spinning-hoop': ['R(1 - g/(ω²R))', 'R - g/w^2', '(ω²R - g)/ω²', 'r - g/ω²'],
  'tunnel-through-earth': ['gr/R', 'g(r/R)', 'g*r/R'],
  'recoil': ['(M²-m²)c²/(2M)', 'Mc²/2 (1 - m²/M²)', '(M^2 - m^2)c^2/2M', '(M-m)(M+m)c²/(2M)', '(Mc² - m²c²/M)/2', '(M2-m2)c2/(2M)'],
  'mirror-charge': ['kq²/4d²', 'k q^2/(2d)^2', 'k(q/(2d))²', 'q²/(16π ε0 d²)', 'q^2/(4π ε₀ (2d)^2)', 'kQ²/(4d²)', 'q²/16πε0d²'],
  'falling-rod': ['mgR/(BL)²', 'mgR/(B²L²)', 'm g R/(B L)^2', 'mgR/(B^2 l^2)'],
  'hall-voltage': ['IB/(nqt)', 'IB/(net)', 'IB/nqt', 'BI/(n e d)'],
  'blue-sky': ['(λ2/λ1)^4', 'λ2^4/λ1^4', '1/(λ1/λ2)^4', '(λ1/λ2)^-4', '(lambda2/lambda1)^4'],
  'no-glare': ['atan(n2/n1)', 'tan^-1(n2/n1)', 'tan⁻¹(n2/n1)', 'arccos(n1/√(n1²+n2²))'],
  'through-the-wall': ['e^(-2L√(2m(V-E))/ħ)', 'exp(-2L sqrt(2m(V-E))/hbar)', 'e^(-4πL√(2m(V-E))/h)', 'e^(-2L√(2m(V0-E))/ħ)', 'e^(-2κL)', 'e^(-2a√(2m(V-E))/ħ)'],
  'bicycle-pump': ['T1(V1/V2)^(γ-1)', 'T1 (V2/V1)^(1-γ)', 'T1 V1^(γ-1)/V2^(γ-1)', 'T_1 (V_1/V_2)^(gamma-1)'],
  'two-choices': ['ε/(e^(ε/kT)+1)', 'ε/(1+e^(ε/kT))', 'ε e^(-ε/kT)/(1+e^(-ε/kT))', 'ε/(exp(ε/(kB T))+1)', 'E/(e^(E/kT)+1)', 'ε/(1+e^(βε))'],
  'warm-planet': ['Ts√(Rs/(2d))', 'Ts (Rs/2d)^(1/2)', 'Ts (Rs²/(4d²))^(1/4)', 'T_s sqrt(R_s/2d)', 'Ts √(Rs/2D)'],
  'spinning-molecule': ['(J+1)ħ²/I', 'ħ²(J+1)/I', '2(J+1)ħ²/(2I)', 'ħ²/(2I) ((J+1)(J+2) - J(J+1))', '(J+1) h²/(4π² I)', '(l+1)ħ²/I'],
  'crystal-mirror': ['2d sinθ/n', '(2d/n) sinθ', '2 d sin(θ) / n', '2d sinθ/m'],
  'chain-of-atoms': ['2√(C/m) sin(ka/2)', '√(4C/m) sin(ka/2)', '√(2C(1-cos(ka))/m)', 'sqrt(2C/m (1 - cos ka))', '2√(K/M) sin(qa/2)', '2 (C/m)^(1/2) sin(1/2 k a)'],
  'warm-silicon': ['N e^(-Eg/2kT)', 'N exp(-Eg/(2 k_B T))', 'N/e^(Eg/(2kT))', '√(N² e^(-Eg/kT))', 'N e^(-E_g/(2kBT))'],
  'floating-magnet': ['B0(1-(T/Tc)²)', 'B0 (Tc²-T²)/Tc²', 'B0 - B0 T^2/Tc^2', 'B_0[1-(T/T_c)^2]', 'H0(1-(T/Tc)^2)'],
  'one-way-street': ['Is(e^(qV/kT)-1)', 'I_s (exp(qV/(kT)) - 1)', 'Is e^(qV/kT) - Is', 'I0(e^(eV/kT)-1)', 'Is(e^(V/Vt)-1)', 'Is(exp(eV/kBT)-1)'],
  'muffled-music': ['1/√(1+(ωRC)²)', '1/√(1+ω²R²C²)', '(1+(ωRC)^2)^(-1/2)', '1/(ωC)/√(R²+1/(ωC)²)', '1/√(1+(2πfRC)²)', '1/sqrt(1+w^2 R^2 C^2)', '1/√(1+(ωτ)²)'],
  'closest-approach': ['2kZq²/E', '2Z k q^2/E', '(2q)(Zq)k/E', '2Zq²/(4πε0E)', 'Ze²/(2πε₀E)', '2kZe²/E', '2Ze^2/(4π ε0 K)'],
  'packed-nucleus': ['r0 A^(1/3)', 'r0 cbrt(A)', 'R0A^(1/3)', 'r0 ∛A', '(r0³A)^(1/3)', 'r0 A^1/3', 'r0 A^0.333', 'r0 A^.33', 'r_0 \\sqrt[3]{A}'],
  'bounced-x-ray': ['h/(mc) (1-cosθ)', 'h(1-cosθ)/mc', '2h sin²(θ/2)/(mc)', 'h/(me c)(1 - cos φ)', '2πħ(1-cosθ)/(mc)'],
  'fast-electron': ['mc²(1/√(1-v²/c²)-1)', '(γ-1)mc²', 'γmc²-mc²', 'mc²/√(1-v²/c²) - mc²', 'mc²(1/√(1-β²)-1)', 'm0c²(γ-1)'],
  'crowded-metal': ['ħ²(3π²n)^(2/3)/(2m)', 'ħ²/2m (3π²n)^(2/3)', 'ħ²/(2m) (3π²n)^2/3', 'ħ²/2m (3π²n)^0.667', 'ħ²(3π²n)^0.67/(2m)', 'h²/(8m) (3n/π)^(2/3)', '(ħ²/2m)(3π²N)^(2/3)', 'h²(3π²n)^(2/3)/(8π²m)', 'ħ² kF²/(2m)'],
  'half-life': ['N0 (1/2)^(t/T)', 'N0 2^(-t/T)', 'N0/2^(t/T)', 'N0 e^(-ln(2)t/T)', 'N0*0.5^(t/T)', 'N0 e^(-λt)', 'N_0 exp(-t ln2/T)']
}

test('every problem is covered here', () => {
  assert.equal(P.length, Object.keys(RIGHT).length)
  assert.deepEqual(Object.keys(RIGHT).sort(), P.map(q => q.id).sort())
  assert.equal(new Set(P.map(q => q.title)).size, P.length)
})

for (const q of P) {
  test(`${q.title}: right answers are never marked wrong`, () => {
    for (const s of [q.right, ...RIGHT[q.id]]) assert.ok(Q.judge(q, s).ok, s)
  })

  test(`${q.title}: the right answer has the right units`, () => {
    const t = M.unitTrouble(q.rightAst, q.D, q.ans.u)
    assert.equal(t && M.plain(t), null)
  })

  test(`${q.title}: wrong answers are wrong, and say why`, () => {
    for (const s of [...q.slips, ...q.like.map(l => l[0])]) {
      const j = Q.judge(q, s)
      assert.equal(j.ok, false, s)
      assert.ok(j.fam in M.FAMILY && j.fam !== 'unknown', `${s}: ${j.fam}`)
      const say = M.plain(j.say)
      assert.ok(/[.]$/.test(say) && !/undefined|NaN|\[object/.test(say), `${s}: ${say}`)
      const b = Q.best(q, j.ast)
      assert.ok(b.s > 0, `${s}: nothing to show`)
    }
  })

  test(`${q.title}: every moment says something sensible`, () => {
    const all = [...q.slips, ...q.like.map(l => l[0])].map(s => Q.judge(q, s).ast)
    for (const ast of [q.rightAst, ...all]) for (let i = -1; i < q.moments.length; i++) {
      const r = Q.tell(q, i, ast)
      for (const line of [r.here, r.there]) {
        assert.ok(line.length > 8 && /[.]$/.test(line), `${M.text(ast)} / ${i}: ${line}`)
        assert.ok(!/undefined|NaN|Infinity|null|\[object|--/.test(line), `${M.text(ast)} / ${i}: ${line}`)
      }
      assert.ok(isFinite(r.t) || (r.t > 0 && q.moments[i].by === 'edge'), 'our universe always has an answer, unless something is switched off')
      if (ast === q.rightAst) assert.equal(r.same, true, `moment ${i} disagrees with itself`)
      else if (!r.same) assert.ok(r.s > 0 && r.there !== r.here, `${M.text(ast)} / ${i}: ${r.there}`)
    }
  })

  test(`${q.title}: the effect table is never blank`, () => {
    for (const s of q.slips) for (const e of Q.effects(q, Q.judge(q, s).ast)) {
      assert.ok(e.label && e.here && e.there, JSON.stringify(e))
      assert.ok(!/undefined|NaN/.test(e.here + e.there), JSON.stringify(e))
    }
    for (const e of Q.effects(q, q.rightAst)) assert.equal(e.same, true, e.label)
  })
}

test('known values', () => {
  const val = (id, set = {}) => { const q = by(id); return M.ev(q.rightAst, Q.fill(q, set)) }
  near(val('escape-speed'), 11186)
  near(val('escape-speed', { M: 7.346e22, R: 1.737e6 }), 2376)
  near(val('satellite', { r: 6.78e6 }), 7668)
  near(val('satellite', { M: 1.898e27, r: 4.217e8 }), 17330)
  near(1 / val('hydrogen-light'), 656.1e-9)
  near(1 / val('hydrogen-light', { n2: 4 }), 486e-9)
  near(val('moving-clock', { v: .98 * Q.C, tau: 10 * Q.YEAR }) / Q.YEAR, 50.25)
  near(val('fast-probe', { u: .8 * Q.C, v: .8 * Q.C }) / Q.C, .9756)
  near(val('electron-in-a-box') / Q.EV, .376)
  near(val('matter-waves'), .7274e-9)
  near(val('matter-waves', { m: .16, v: 40 }), 1.035e-34)
  near(val('particle-in-a-magnet'), .04176)
  near(val('perfect-engine'), .625)
  near(val('charging-capacitor', { t: 1 }) / 9, 1 - 1 / Math.E)
  near(Math.asin(val('light-into-water')) / Q.RAD, 40.63)
  near(val('two-slits'), .006)
  near(val('passing-siren'), 767.1)
  near(val('guitar-string'), 196.1)
  near(val('half-life', { t: 3350 * Q.YEAR }), 666.8)
  near(val('hot-and-cold-atoms'), .1446)
  near(val('light-on-metal', { f: 1.2e15 }) / Q.EV, 2.683)
})

test('satellites go where gravity takes them', () => {
  const GM = 6.6743e-11 * Q.EARTH, r = 6.78e6, v = Math.sqrt(GM / r)
  assert.equal(Q.orbitFate(v, r, GM, Q.RE).kind, 'circle')
  assert.equal(Q.orbitFate(v * Math.SQRT2, r, GM, Q.RE).kind, 'away')
  assert.equal(Q.orbitFate(v * 1.2, r, GM, Q.RE).kind, 'out')
  assert.equal(Q.orbitFate(v * .5, r, GM, Q.RE).kind, 'crash')
  // let go from rest, it should take as long as a fall from 409 km: step it to check
  let y = r, w = 0, t = 0
  while (y > Q.RE) { w += GM / (y * y) * .01; y -= w * .01; t += .01 }
  near(Q.orbitFate(0, r, GM, Q.RE).when, t, .01)
})

test('typing numbers for constants still counts', () => {
  assert.ok(Q.judge(by('electron-in-a-box'), 'n^2 (6.626e-34)^2/(8 m L^2)').ok)
  assert.throws(() => Q.judge(by('thrown-ball'), '40.8'), /only a number/)
})

test('every formula inside a sentence can be typeset', () => {
  for (const q of P) {
    const lines = [q.proof, ...q.like.map(l => l[1]), ...q.moments.map(m => m.why)]
    for (const s of lines) {
      assert.equal(s.split('`').length % 2, 1, `unpaired backtick: ${s}`)
      assert.ok(M.plain(s).length > 10 && !/`|undefined/.test(M.plain(s) + M.rich(s)), s)
    }
    assert.ok(M.equation(q.ans.s === 'f′' ? 'f' : q.ans.s)[1].length > 3)
    for (const k of Object.keys(q.v)) assert.ok(q.ask.includes(`{${k}}`), `${q.title} never mentions ${k}`)
    for (const [, k] of q.ask.matchAll(/{(\w+)}/g)) assert.ok(k in q.v, `${q.title} mentions ${k}`)
  }
})

test('a moment far smaller or larger than the usual numbers is still compared', () => {
  const there = (id, s, name) => { const q = Q.P.find(q => q.id === id), v = Q.judge(q, s); return Q.tell(q, q.moments.findIndex(m => m.n === name), v.ast) }
  assert.match(there('moving-clock', 'τ√(1 − v²/c²)', 'Muons from the sky').there, /die after 41\.6 m/)
  assert.equal(there('moving-clock', 'τ√(1 − v²/c²)', 'A parked ship').same, true)
  assert.match(there('matter-waves', 'mv/h', 'A cricket ball').there, /light years/)
  assert.equal(there('thrown-ball', 'v² cos(2θ)/g', 'On the Moon').u, 0)
  assert.match(there('thrown-ball', 'v² cos(2θ)/g', 'On the Moon').there, /at your feet/)
})
test('every problem has slips to visit, worded so they could be anybody’s', () => {
  for (const q of Q.P) {
    assert.ok(q.like && q.like.length, q.id)
    for (const [f] of q.like) {
      const v = Q.judge(q, f)
      assert.ok(!v.ok, `${q.id}: ${f} is right`); assert.doesNotMatch(v.say, /^You |\byours\b|\byour (answer|formula)\b/i, `${q.id}: ${f}`)
    }
  }
})
test('an answer below zero says what that would mean', () => {
  const tell = (q, i) => Q.tell(q, i, M.neg(q.rightAst)), at = (id, name) => { const q = by(id); return tell(q, q.moments.findIndex(m => m.n === name)) }
  for (const q of P) for (let i = -1; i < q.moments.length; i++) {
    const r = tell(q, i)
    assert.ok(/[.]$/.test(r.there) && !/undefined|NaN|Infinity|null|\[object|--/.test(r.there), `${q.id} / ${i}: ${r.there}`)
    if (q.below && r.u < 0 && r.t > 0 && !r.same) assert.ok(r.s > 85 && r.why === q.below[1], `${q.id} / ${i}: ${r.there}`)
  }
  assert.equal(at('pendulum', 'On the Moon').there, 'One swing takes −4.94 s, so it ends before it starts.')
  assert.equal(at('bicycle-pump', 'Start a diesel').there, 'The air is colder than absolute zero.')
  assert.equal(at('satellite', 'Low Earth orbit').there, 'It goes round the other way, at 7.67 km/s.')
  assert.equal(at('charging-capacitor', 'Leave it for a while').there, 'It charges backwards, to −9 V.')
})
