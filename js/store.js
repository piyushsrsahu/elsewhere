// What you've visited, kept in this browser. As a Claude artifact the page also keeps
// it in your account, so a phone and a laptop share one atlas.
(function (root) {
'use strict'
const KEY = 'elsewhere', WAIT = [1, 3, 7, 21, 60]
const day = t => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / 864e5) // which calendar day it is here
const store = {
  docs: {}, dirty: new Set(), gone: new Set(), busy: new Set(), sent: new Set(), far: new Set(),
  col: null, synced: false, changed: () => {},

  read() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || '{}')
      store.docs = s.docs || {}; store.dirty = new Set(s.dirty); store.gone = new Set(s.gone)
    } catch (e) { /* private mode: start empty */ }
  },
  save() {
    try { localStorage.setItem(KEY, JSON.stringify({ docs: store.docs, dirty: [...store.dirty], gone: [...store.gone] })) } catch (e) { /* same */ }
  },
  put(id, doc) {
    store.docs[id] = doc; store.dirty.add(id); store.gone.delete(id)
    store.save(); store.send(id)
  },
  drop(id) {
    const doc = store.docs[id]
    delete store.docs[id]; store.dirty.delete(id); store.gone.add(id)
    store.save(); store.send(id)
    return doc
  },

  // How many times in a row something has been right on a fresh day since the last slip
  again(last, slip, n = 1, t = Date.now()) {
    if (!last || (slip && slip > last)) return 1
    return day(t) - day(last) >= WAIT[Math.min(n, 5) - 1] ? n + 1 : n
  },
  // Every slip you've made, with the day it should come back
  plan() {
    const last = {}, out = []
    for (const [id, d] of Object.entries(store.docs)) {
      if (!d) continue
      if (d.k === 'u' && !(last[d.q] && last[d.q].t >= d.t)) last[d.q] = { ...d, id }
      if (d.k === 'o') out.push({ slip: { ...d, id }, on: d.done ? day(d.done) + WAIT[Math.min(d.r || 1, 5) - 1] : day(d.t) + 1 })
    }
    for (const slip of Object.values(last)) {
      const h = store.docs['h-' + slip.q]
      out.push({ slip, on: h && h.t >= slip.t ? day(h.t) + WAIT[Math.min(h.n || 1, 5) - 1] : day(slip.t) + 1 })
    }
    return out.sort((a, b) => a.on - b.on)
  },
  due: (t = Date.now()) => store.plan().filter(x => x.on <= day(t)),
  next(t = Date.now()) { const x = store.plan().find(x => x.on > day(t)); return x ? x.on - day(t) : null },

  async join() {
    if (!root.claude || !root.claude.use) return
    const [db, user] = await Promise.all([root.claude.use('db'), root.claude.use('user')])
    const me = db && user && await user.id()
    if (!me) return
    const col = db.collection('data/users/' + me)
    col.onSnapshot(s => {
      if (s.metadata.fromCache) return
      store.col = col
      store.merge(s.docs)
    }, () => { store.col = null; store.synced = false; store.changed() })
  },
  // The account wins, except for changes made here that it hasn't heard about
  merge(list) {
    const far = new Map(list.map(d => [d.id, d.data()]))
    store.far = new Set(far.keys())
    for (const id of far.keys()) store.sent.delete(id) // it has arrived, so if it goes missing now, it was removed
    for (const id of Object.keys(store.docs)) if (!far.has(id) && !store.dirty.has(id) && !store.sent.has(id)) delete store.docs[id]
    for (const [id, d] of far) if (!store.dirty.has(id) && !store.gone.has(id)) store.docs[id] = { ...d }
    store.synced = true
    store.save(); store.changed()
    for (const id of [...store.dirty, ...store.gone]) store.send(id)
  },
  // One write at a time for each document
  async send(id, again) {
    if (!store.col || store.busy.has(id)) return
    store.busy.add(id)
    const doc = store.docs[id], ref = store.col.doc(id)
    let failed
    try {
      await (doc ? ref.set(doc) : ref.delete())
      if (store.docs[id] === doc) { store.dirty.delete(id); store.gone.delete(id) }
      if (doc && !store.far.has(id)) store.sent.add(id)
      if (!doc) store.sent.delete(id)
    } catch (e) { failed = e || {} }
    store.busy.delete(id); store.save()
    if (failed) {
      if (failed.code === 'unavailable' && !again) setTimeout(() => store.send(id, true), 1500 + Math.random() * 1500)
      else { store.synced = false; store.changed() }
    } else if (store.dirty.has(id) || store.gone.has(id)) store.send(id)
  }
}
if (typeof module !== 'undefined') module.exports = store
else root.store = store
})(typeof self !== 'undefined' ? self : this)
