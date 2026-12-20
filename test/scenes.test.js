const test = require('node:test')
const assert = require('node:assert/strict')
const M = require('../js/math.js')
const Q = require('../js/gate.js')
const { S, play, loop, still, pen } = require('../js/gate-scenes.js')

// A canvas that draws nothing but complains about any coordinate that isn't a number
function fakeCanvas() {
  let calls = 0
  const said = []
  const check = name => (...a) => {
    calls++
    for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${name}(${a.join(', ')})`)
    if (name === 'fillText') said.push(a[0]), assert.ok(!/undefined|NaN|Infinity|\u0000|\[object/.test(a[0]), `drew “${a[0]}”`)
    if (name === 'arc') assert.ok(a[2] >= 0, 'negative radius')
    return name === 'measureText' ? { width: String(a[0]).length * 8 } : undefined
  }
  const c = new Proxy({ globalAlpha: 1 }, {
    get: (o, k) => k in o ? o[k] : k === 'calls' ? calls : k === 'said' ? said : check(k),
    set: (o, k, v) => { if (typeof v === 'number') assert.ok(Number.isFinite(v), `${String(k)} = ${v}`); o[k] = v; return true }
  })
  return c
}
const pal = { bg: '#fff', ink: '#000', fill: '#f00', onFill: '#fff', soft: '#eee', fillSoft: '#f00', sans: 'sans-serif', serif: 'serif' }

function frame(q, i, ast, here, T, W, H) {
  const r = Q.tell(q, i, ast), c = fakeCanvas()
  const o = { ...r, T, here, x: here ? r.t : r.u, law: here ? r.g : r.f, m: q.moments[i] }
  if (T === 'still') o.T = still(q.id, o)
  const len = loop(q.id, o)
  assert.ok(Number.isFinite(len) && len > .5 && len < 20, `${q.id} loops every ${len}`)
  play(q.id, pen(c, W, H, pal), o)
  return c
}

test('every problem has a scene', () => {
  assert.deepEqual(Object.keys(S).sort(), Q.P.map(q => q.id).sort())
})

test('an endless answer is put in words, not as the huge number that stands in for it', () => {
  const alone = /^((ball|hoop): |probe, |λ has )?no limit$/
  for (const q of Q.P) for (const ast of [M.parse('1/0', null), M.bin('/', M.num(1), q.rightAst), ...q.slips.map(s => Q.judge(q, s).ast)]) q.moments.forEach((m, i) => {
    if (Math.abs(Q.tell(q, i, ast).u) !== Infinity) return
    for (const s of frame(q, i, ast, false, 'still', 360, 220).said) {
      assert.ok(!/10[⁰¹²³⁴⁵⁶⁷⁸⁹]{2}/.test(s), `${q.id}: “${s}”`)
      assert.ok(!s.includes('no limit') || alone.test(s), `${q.id}: “${s}”`)
    }
  })
})

// PART=1/4 runs a quarter of them, so four can go at once
const [part, of] = (process.env.PART || '1/1').split('/').map(Number)
for (const q of Q.P.filter((_, i) => i % of === part - 1)) {
  test(`${q.title}: draws every mistake at every size without a bad number`, () => {
    const all = [q.rightAst, ...[...q.slips, ...q.like.map(l => l[0])].map(s => Q.judge(q, s).ast)]
    // answers that are missing, endless, zero, backwards or absurd
    const odd = ['0', '1/0', '0/0', '-1', '10^30', '10^-30'].map(s => M.parse(s, null)).concat([M.neg(q.rightAst), M.bin('/', M.num(1), q.rightAst)])
    for (const ast of [...all, ...odd]) for (let i = -1; i < q.moments.length; i++) for (const here of [true, false]) {
      for (const [W, H] of [[330, 250], [680, 360]]) for (const T of [0, .7, 2.3, 4.1, 'still']) {
        try { assert.ok(frame(q, i, ast, here, T, W, H).calls > 4, 'nothing was drawn') } catch (e) {
          e.message = `${M.text(ast)} moment ${i} ${here ? 'here' : 'there'} T=${T} ${W}x${H}: ${e.message}`
          throw e
        }
      }
    }
  })

  test(`${q.title}: draws the extremes of every slider`, () => {
    const wrong = Q.judge(q, q.slips[0]).ast
    for (const [k, v] of Object.entries(q.v)) if (!v.k) for (const val of [v.min, v.max]) {
      const p = Q.fill(q, { [k]: val }), r = Q.tellAt(q, null, p, wrong)
      for (const here of [true, false]) {
        const o = { ...r, T: 1.3, here, x: here ? r.t : r.u, law: here ? r.g : r.f, m: null }
        const len = loop(q.id, o)
        assert.ok(Number.isFinite(len) && len > .5 && len < 20, `${k}=${val} loops every ${len}`)
        assert.ok(Number.isFinite(r.t), `${k}=${val} has no answer here`)
        play(q.id, pen(fakeCanvas(), 400, 280, pal), o)
      }
    }
  })
}
