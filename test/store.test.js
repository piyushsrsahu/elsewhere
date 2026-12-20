const test = require('node:test'), assert = require('node:assert')
const store = require('../js/store.js')
const DAY = 864e5, noon = new Date(2026, 0, 5, 12).getTime(), on = (d, h = 0) => noon + d * DAY + h * 36e5
const with_ = docs => { store.docs = docs }

test('a slip comes back the next day, then after longer and longer gaps', () => {
  with_({ 'u-pendulum-a': { k: 'u', q: 'pendulum', t: on(0) } })
  assert.equal(store.due(on(0, 5)).length, 0); assert.equal(store.next(on(0, 5)), 1); assert.equal(store.due(on(1, -11)).length, 1)
  let n = store.again(undefined, on(0), undefined, on(1)), last = on(1)
  assert.equal(n, 1)
  for (const [gap, want] of [[1, 2], [3, 3], [7, 4], [21, 5], [60, 6]]) {
    store.docs['h-pendulum'] = { k: 'h', q: 'pendulum', t: last, n }
    assert.equal(store.next(last), gap); assert.equal(store.due(last + (gap - 1) * DAY).length, 0); assert.equal(store.due(last + gap * DAY).length, 1)
    n = store.again(last, on(0), n, last + gap * DAY); last += gap * DAY
    assert.equal(n, want)
  }
})
test('getting it right twice in a day counts once, and a new slip starts again', () => {
  assert.equal(store.again(on(0), on(-1), 2, on(0, 3)), 2)
  assert.equal(store.again(on(0), on(1), 4, on(2)), 1)
})
test('only the latest slip on a problem is asked again, and your own come back too', () => {
  with_({ 'u-pendulum-a': { k: 'u', q: 'pendulum', t: on(0) }, 'u-pendulum-b': { k: 'u', q: 'pendulum', t: on(2) }, 'o-1': { k: 'o', t: on(0) }, 'o-2': { k: 'o', t: on(0), done: on(1), r: 2 }, repair: { k: 'r', best: 3, t: on(0) } })
  assert.deepEqual(store.due(on(3)).map(x => x.slip.id).sort(), ['o-1', 'u-pendulum-b'])
  assert.deepEqual(store.due(on(4)).map(x => x.slip.id).sort(), ['o-1', 'o-2', 'u-pendulum-b'])
})

// A pretend account database, shared by every device that joins it
function account() {
  const docs = new Map(), watch = new Set(), db = { docs, down: null, writes: 0 }
  const tell = () => { for (const f of watch) f({ metadata: { fromCache: false }, docs: [...docs].map(([id, d]) => ({ id, data: () => d })) }) }
  const write = async f => { db.writes++; await null; if (db.down) throw { code: db.down }; f(); tell() }
  db.use = async name => name === 'user' ? { id: async () => 'me' } : { collection: path => { assert.equal(path, 'data/users/me'); return {
    onSnapshot: f => { watch.add(f); tell() }, doc: id => ({ set: d => write(() => docs.set(id, structuredClone(d))), delete: () => write(() => docs.delete(id)) }) } } }
  return db
}
// A fresh copy of the store, as another phone or laptop would have
function device(db, kept = {}) {
  const box = { kept: JSON.stringify(kept) }, mod = { exports: {} }
  const src = require('node:fs').readFileSync(require.resolve('../js/store.js'), 'utf8')
  new Function('module', 'self', 'localStorage', 'setTimeout', src)(mod, { claude: db && { use: db.use } }, { getItem: () => box.kept, setItem: (k, v) => { box.kept = v } }, f => { box.later = f })
  mod.exports.read(); mod.exports.box = box
  return mod.exports
}
const settle = () => new Promise(r => setTimeout(r, 5))
const slip = (q, t = noon) => ({ k: 'u', q, f: 'x', fam: 'sign', t, n: 1 })

test('what one device writes shows up on the other, and removing it removes it everywhere', async () => {
  const db = account(), a = device(db), b = device(db)
  await a.join(); await b.join(); await settle()
  a.put('u-1', slip('pendulum')); await settle()
  assert.deepEqual(b.docs['u-1'], slip('pendulum')); assert.ok(a.synced && b.synced)
  b.drop('u-1'); await settle()
  assert.deepEqual([Object.keys(a.docs), Object.keys(b.docs), db.docs.size], [[], [], 0])
})
test('mistakes made before signing in, or while offline, reach the account later', async () => {
  const db = account(), a = device(db, { docs: { 'u-1': slip('pendulum') }, dirty: ['u-1'], gone: [] })
  db.docs.set('u-2', slip('two-slits')); await a.join(); await settle()
  assert.deepEqual([...db.docs.keys()].sort(), ['u-1', 'u-2']); assert.deepEqual(Object.keys(a.docs).sort(), ['u-1', 'u-2'])
  db.down = 'unavailable'; a.put('u-3', slip('half-life')); await settle()
  assert.ok(a.dirty.has('u-3') && !db.docs.has('u-3')); assert.ok(JSON.parse(a.box.kept).dirty.includes('u-3'))
  db.down = null; a.box.later(); await settle()
  assert.ok(db.docs.has('u-3') && !a.dirty.size)
})
test('if the account refuses, everything stays in the browser and nothing loops', async () => {
  const db = account(), a = device(db); await a.join(); await settle()
  db.down = 'permission-denied'; a.put('u-1', slip('pendulum')); await settle()
  assert.ok(a.docs['u-1'] && !a.synced); assert.equal(db.writes, 1); assert.ok(JSON.parse(a.box.kept).docs['u-1'])
})
test('quick changes to one entry end with the last one', async () => {
  const db = account(), a = device(db); await a.join(); await settle()
  for (let n = 1; n <= 5; n++) a.put('u-1', { ...slip('pendulum'), n })
  await settle(); assert.equal(db.docs.get('u-1').n, 5); assert.ok(db.writes <= 3)
})
test('without an account it still works, from this browser alone', async () => {
  const a = device(null); await a.join(); a.put('u-1', slip('pendulum'))
  assert.equal(a.synced, false); assert.ok(JSON.parse(a.box.kept).docs['u-1'])
})
