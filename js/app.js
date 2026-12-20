// The page: the answer you type, the two universes side by side, and the atlas.
(function () {
'use strict'
const $ = id => document.getElementById(id)
const P = Q.P, ALL = P.length, byId = Object.fromEntries(P.map(q => [q.id, q])), { esc } = M
const calm = matchMedia('(prefers-reduced-motion: reduce)'), night = matchMedia('(prefers-color-scheme: dark)')
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : night.matches }
const EXAMPLE = 'v² sin θ / g', OWN = { right: 'P = σ A T⁴', mine: 'σ A T²', name: 'Heat radiated by a star' }

// mode: answer, repair or own. v: the verdict. i: which moment, -1 for your own numbers.
// near: slips you could still visit once you're right. visit: the one you're looking at.
// told: 0 nothing, 1 hint, 2 the slip. seen: kinds of universe passed through on this problem.
const now = { mode: 'answer', q: P[0], v: null, i: 0, set: {}, r: null, told: 0, src: '', example: false, gave: false, seen: [], near: [], visit: null, streak: 0, doc: null }
let field = $('answer'), pending = null, shown = false

const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36) }
const low = s => /^(`|Earth|X-ray)/.test(s) ? s : s[0].toLowerCase() + s.slice(1)
const symbol = k => M.maths([M.symText(k), M.symHtml(k)])
const lhs = q => q.ans.s === 'f′' ? '<i>f</i>′' : q.ans.s ? M.equation(q.ans.s)[1] : ''
const law = (q, ast, mark) => (q.ans.s ? `${lhs(q)}<b class="op">=</b>` : '') + (ast.as ? esc(ast.as) : M.html(ast, mark))
const lawText = (q, ast) => (q.ans.s ? (q.ans.s === 'f′' ? 'f′' : M.equation(q.ans.s)[0]) + ' = ' : '') + (ast.as || M.text(ast))
const asked = q => M.rich(q.ask).replace(/{(\w+)}/g, (_, k) => symbol(k))
const maths = (html, text, cls = '') => `<span class="m ${cls}" role="math" aria-label="${esc(text)}">${html}</span>`

// ---------- the problem on screen ----------

function open(q, { mode = 'answer', src = '', check = false, example = false, doc = null } = {}) {
  Object.assign(now, { mode, q, v: null, i: q.start, set: {}, told: 0, src: '', example: example && (mode === 'own' ? [OWN.right, OWN.mine].join('\n') : example === true ? src : example), gave: false, seen: [], near: [], visit: null, doc })
  const own = mode === 'own'
  $('one').hidden = own; $('both').hidden = !own
  $('step').hidden = mode !== 'answer' || !!q.own
  $('title').textContent = own ? 'Your own' : mode === 'repair' ? `Repair: ${low(q.title)}` : q.title
  $('ask').innerHTML = own ? 'Got one wrong in a book or a mock test? Type the right answer and what you wrote. Two formulas or two numbers both work.'
    : q.own ? `What is ${q.ans.s ? maths(lhs(q), q.ans.s) : 'the formula'}? It is made from ${M.list([...M.vars(q.rightAst)].map(k => symbol(k)))}.`
      : asked(q)
  $('gate').hidden = !q.gate; $('gate').textContent = q.gate ? `GATE PH has asked about this in ${M.list(q.gate.map(String))}.` : ''
  $('other').hidden = mode !== 'repair'
  $('lhs').innerHTML = lhs(q) || 'Answer'
  field = own ? $('own-mine') : $('answer')
  if (!own) {
    field.value = src
    const n = P.indexOf(q)
    if (n >= 0) { $('prev').href = '#' + P[(n + ALL - 1) % ALL].id; $('next').href = '#' + P[(n + 1) % ALL].id }
  }
  keys()
  if (check) return go()
  look(); render()
}

function keys() {
  const { q, mode } = now, free = mode === 'own'
  const letters = free ? ['θ', 'λ', 'μ', 'ω', 'φ'].map(k => [`<i>${k}</i>`, k, k])
    : q.own ? [...M.vars(q.rightAst)].map(k => [M.symHtml(k), M.symText(k), M.symText(k)])
      : Object.entries(q.v).map(([k, v]) => [M.symHtml(k), M.symText(k), v.d])
  // a real keyboard types the last few faster, so only touch screens show them
  const signs = [['√', '√(|)', 'square root'], ['<i>x</i>²', '²', 'squared'], ['<i>x</i><sup><i>n</i></sup>', '^', 'to a power'], ['π', 'π', 'pi'],
    ['/', '/', 'divided by', 1], ['(', '(', 'open bracket', 1], [')', ')', 'close bracket', 1], ['sin', 'sin ', 'sine', 1], ['cos', 'cos ', 'cosine', 1], ['<i>e</i><sup><i>x</i></sup>', 'e^(|)', 'e to the power', 1], ['ln', 'ln ', 'natural log', 1]]
  const key = ([h, put, name, touch]) => `<button type="button" class="m${touch ? ' touch' : ''}" data-put="${esc(put)}" aria-label="${esc(name)}" title="${esc(name)}">${h}</button>`
  $('keys').innerHTML = letters.map(key).join('') + '<span class="gap"></span>' + signs.map(key).join('')
}
$('keys').addEventListener('pointerdown', e => e.preventDefault()) // keep the caret and the phone keyboard as they are
$('keys').addEventListener('click', e => {
  const b = e.target.closest('[data-put]')
  if (!b) return
  const f = field, typing = document.activeElement === f, a = typing ? f.selectionStart : f.value.length, z = typing ? f.selectionEnd : a
  const held = f.value.slice(a, z), put = b.dataset.put, gap = put.indexOf('|')
  f.setRangeText(put.replace('|', held), a, z, 'end')
  if (typing || matchMedia('(pointer: fine)').matches) f.focus({ preventScroll: true })
  if (gap >= 0 && !held) f.setSelectionRange(a + gap, a + gap)
  f.dispatchEvent(new Event('input', { bubbles: true }))
})

const typed = () => now.mode === 'own' ? [$('own-right'), $('own-mine')].map(f => f.value).join('\n') : $('answer').value

function go() {
  const { mode } = now, src = typed(), before = wrong()
  let { q } = now, v
  try {
    if (mode === 'own') {
      for (const [f, what] of [[$('own-right'), 'In the right formula'], [$('own-mine'), 'In yours']]) {
        if (Numbers.read(f.value)) continue
        try { M.readings(f.value, null) } catch (e) { if (!(e instanceof M.ReadError)) throw e; f.focus(); throw new M.ReadError(f.value.trim() ? `${what}: ${low(e.message)}` : e.message) }
      }
      ({ q, verdict: v } = Own.make({ name: $('own-name').value.trim(), right: $('own-right').value, mine: $('own-mine').value }))
    } else if (q.own) ({ q, verdict: v } = Own.make({ name: q.title, right: q.right, mine: src }))
    else v = Q.judge(q, src)
  } catch (e) {
    if (!(e instanceof M.ReadError)) throw e
    $('under').innerHTML = `<strong>${esc(e.message)}</strong>`
    return say(e.message)
  }
  if (now.example && src !== now.example) now.example = false
  Object.assign(now, { q, v, src, set: {}, gave: false, visit: null, near: v.ok && mode === 'answer' && !q.own ? nearby(q) : [], told: mode === 'own' && !v.ok ? 2 : 0 })
  if (!v.ok) { now.i = null; now.seen.push(v.fam) }
  else if (now.i < 0) now.i = q.start
  if (mode === 'repair' && v.ok) {
    now.streak++
    const best = (store.docs.repair || {}).best || 0
    if (now.streak > best) store.put('repair', { k: 'r', best: now.streak, t: Date.now() })
  }
  if (mode !== 'repair' && !now.example) record()
  look(); render(!v.ok && !before && shown)
  say(M.plain(v.ok ? 'You’re home. Your formula is right.' : `${$('cap').textContent} ${lawText(q, v.ast)}. Here, ${low(now.r.here)} ${elsewhere(now.r)}`))
}

function record() {
  const { q, v, src } = now, t = Date.now()
  if (q.own) {
    const mine = now.mode === 'own' ? $('own-mine').value : src, old = now.doc && store.docs[now.doc]
    if (v.ok) { if (old) store.put(now.doc, { ...old, done: t, r: store.again(old.done, old.t, old.r, t) }); return }
    const id = 'o-' + hash(q.right + '|' + mine), was = store.docs[id]
    store.put(id, { k: 'o', name: q.title === 'Your own' ? '' : q.title, right: q.right.slice(0, 200), mine: mine.slice(0, 200), fam: v.fam, t, n: (was ? was.n : 0) + 1, done: 0 })
    if (!now.doc) now.doc = id
  } else if (v.ok) {
    const was = store.docs['h-' + q.id] || {}, slip = docs('u').find(d => d.q === q.id)
    store.put('h-' + q.id, { k: 'h', q: q.id, t, n: store.again(was.t, slip && slip.t, was.n, t) })
  }
  else {
    const id = `u-${q.id}-${hash(M.text(v.ast))}`, was = store.docs[id]
    store.put(id, { k: 'u', q: q.id, f: src.slice(0, 200), fam: v.fam, t, n: (was ? was.n : 0) + 1 })
  }
}

// The usual slips on a problem you've just got right, strangest first, leaving out any you've really made
function nearby(q) {
  const made = new Set(docs('u').filter(d => d.q === q.id && universe(d)).map(d => M.text(universe(d).v.ast)))
  return q.like.map(([f]) => Q.judge(q, f)).filter(v => !v.ok && !made.has(M.text(v.ast)))
    .map(v => ({ v, s: Q.best(q, v.ast).s + (v.fam === 'other' ? 0 : 5) })).sort((a, b) => b.s - a.s).map(x => x.v)
}
// It's not your mistake, so nothing is saved and your answer stays where it is
function visit() {
  Object.assign(now, { visit: now.near.shift(), told: 2, i: null, set: {} })
  look(); render(true)
  ;($('visit') || $('onward')).focus({ preventScroll: true })
  say(M.plain(`${$('cap').textContent} ${lawText(now.q, now.visit.ast)}. Here, ${low(now.r.here)} ${elsewhere(now.r)}`))
}

// Work out what both universes show
function look() {
  const { q } = now, v = beyond(), ast = v ? v.ast : q.rightAst
  if (now.i === null) {
    now.r = Q.best(q, ast); now.i = now.r.i
    if (now.i < 0) now.set = { ...now.r.p }
  } else if (now.i < 0) now.r = Q.tellAt(q, null, Q.fill(q, now.set), ast)
  else now.r = Q.tellAt(q, q.moments[now.i], Q.fill(q, q.own ? now.set : q.moments[now.i].set), ast)
  dirty = true
}

// ---------- putting it on the page ----------

const elsewhere = r => r.same ? 'Elsewhere, you’d see exactly the same.' : `Elsewhere, ${low(r.there)}`
// The wrong formula whose universe is open: yours, or one you're visiting
const beyond = () => now.visit || (now.v && !now.v.ok ? now.v : null)
const wrong = () => !!beyond()

function render(fresh) {
  const { q, mode } = now, v = beyond(), openSky = !!v, lab = $('lab'), fam = openSky ? v.fam : 'other', [sky, on] = Scenes.SKY[fam]
  document.documentElement.style.setProperty('--sky', sky); document.documentElement.style.setProperty('--on', on)
  lab.dataset.state = openSky ? 'open' : 'closed'
  lab.classList.toggle('own', !!q.own)
  document.body.classList.toggle('open', openSky)
  $('sky').hidden = $('there').hidden = !openSky
  const bare = mode === 'own' && !now.v // nothing to draw until both formulas are in
  lab.querySelector('.here').hidden = bare; $('more').hidden = bare || !!q.num
  if (openSky) {
    $('cap').textContent = now.visit ? 'One slip away, this is right:' : mode === 'repair' ? 'In this universe, that’s right:' : mode === 'own' ? 'The universe where you’re right:' : 'In this universe, you’re right:'
    $('law').innerHTML = maths(law(q, v.ast), lawText(q, v.ast))
    told()
  }
  home(); under()
  if (!bare) { statements(); chips(); dials(); table() }
  if (openSky) fit()
  for (const s of ['here', 'there']) $('hear-' + s).hidden = !q.sound
  lab.classList.remove('fresh')
  if (fresh) { void lab.offsetWidth; lab.classList.add('fresh') } // the new universe wipes in from the right
  if (fresh && innerWidth < 900) $('sky').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' })
  clock = 0; hold = null; dirty = shown = true
}

function statements() {
  const { r } = now
  $('say-here').innerHTML = M.rich('Here, ' + low(r.here))
  $('say-there').innerHTML = wrong() ? M.rich(elsewhere(r)) : ''
  $('pic-here').setAttribute('aria-label', M.plain('Here, ' + low(r.here)))
  $('pic-there').setAttribute('aria-label', wrong() ? M.plain(elsewhere(r)) : '')
  const why = wrong() && r.why
  $('why').hidden = !why; $('why').innerHTML = why ? M.rich(r.why) : ''
}

function told() {
  const { q, told: n } = now, v = beyond(), none = v.fam === 'unknown', where = n > 0 && Checks.address(q, v.ast)
  $('hint').hidden = n > 0 || none; $('slip').hidden = n > 1
  $('slip').textContent = none ? 'Show the right formula' : 'Show the slip'
  $('acts').hidden = n > 1
  $('told').innerHTML = !n ? '' : q.num ? `<p>${M.rich(v.say)}</p>${v.why.length ? `<p>${v.why.length > 1 ? 'Any of these would do it:' : 'This would do it:'}</p><ul>${v.why.map(w => `<li>${M.rich(w)}</li>`).join('')}</ul>` : ''}`
    : n === 1 ? `<p><strong>${esc(M.FAMILY[v.fam])}${v.two ? ', and there is a second slip' : ''}.</strong>${v.units ? ' ' + M.rich(v.units) : ''}${where ? ' ' + where : ''}</p>`
      : `<p>${M.rich(v.say)}${where ? ' ' + where : ''}</p>${now.visit ? '' : maths(law(q, q.rightAst, v.at), lawText(q, q.rightAst), 'big').replace('span', 'div').replace(/span>$/, 'div>') + (q.proof ? `<p>${M.rich(q.proof)}</p>` : '')}${nextTime()}${now.visit && now.near.length ? '<button type="button" id="visit">See another</button>' : ''}`
  snug($('told'))
}

// How to catch it without knowing the answer
function nextTime() {
  const { q, visit } = now, v = beyond(), c = Checks.quick(q, v)
  const go = c && (typeof c.go !== 'string' ? c.go : low(visit ? c.go.replace(/\byours\b/g, 'this one').replace('Your formula', 'This formula') : c.go))
  if (c) return `<p class="next"><strong>${visit ? 'To catch it' : 'Next time'}, ${low(Checks.KIND[c.by])}:</strong> ${M.rich(go)}</p>`
  return `<p class="next"><strong>No quick check finds this one.</strong> ${v.fam === 'number' && !visit ? 'Only a number is off, so go back to the step it came from.' : 'It passes them all, so the only way to catch it is to work it through again.'}</p>`
}

function home() {
  const { q, v, mode, gave, seen, streak } = now, box = $('home'), ok = v && v.ok
  box.hidden = !ok && !gave
  if (box.hidden) { box.innerHTML = ''; return }
  const best = (store.docs.repair || {}).best || 0, past = ok ? seen : []
  const title = gave ? 'This is how it works here.' : mode === 'repair' ? `Fixed. That’s ${streak} in a row.` : mode === 'own' ? q.num ? 'Those two agree.' : 'These are the same formula.' : 'You’re home.'
  const other = ok && mode !== 'own' && M.text(v.ast) !== M.text(q.rightAst)
  box.innerHTML = `<h2>${title}</h2><div class="m big" role="math" aria-label="${esc(lawText(q, q.rightAst))}">${law(q, q.rightAst)}</div>` +
    (other ? '<p>Yours is the same thing, written another way.</p>' : '') + (q.proof ? `<p>${M.rich(q.proof)}</p>` : '') +
    (past.length && mode === 'answer' ? `<p class="passed">You came by way of ${past.length === 1 ? 'one other universe' : `${past.length} other universes`} ${past.map(f => `<span class="dot" style="background:${Scenes.SKY[f][0]}" title="${esc(M.FAMILY[f])}"></span>`).join('')}</p>` : '') +
    (mode === 'repair' && best > streak ? `<p>Your best run is ${best}.</p>` : '') +
    (gave ? '<p><strong>Now type it yourself.</strong></p>' : `<div class="then"><button type="button" class="go" id="onward">${mode === 'repair' ? 'Repair another' : mode === 'own' ? 'Compare another' : q.own ? 'Back to the atlas' : 'Next problem'}</button>${now.near.length && !now.visit ? '<button type="button" class="link" id="visit">See a universe one slip away</button>' : ''}${ok && mode === 'answer' && !q.own ? `<button type="button" class="link" data-wall="${q.id}">Put out 47 wrong universes</button>` : ''}</div>`)
  snug(box)
}

// The line under the box: help, or what you're typing, properly set
let good = ''
function under() {
  const { q, v, mode, told: n, example, gave } = now, box = $('under'), src = typed(), settled = v && src === now.src
  box.hidden = !!(settled && v.ok) || (gave && !src)
  if (box.hidden) return
  const show = (s, names) => {
    if (!s.trim()) return ''
    try { const a = names ? Q.preview(q, s) : M.readings(s, null)[0], l = names ? '' : Own.nameIn(s); let e = ''; try { e = l && M.equation(l)[1] + '<b class="op">=</b>' } catch (x) { /* an odd label: leave it out */ } return maths(e + M.html(a), M.text(a)) } catch (e) { if (!(e instanceof M.ReadError)) throw e; return null }
  }
  if (mode === 'own') {
    const [a, b] = src.split('\n').map(s => show(s))
    box.innerHTML = settled ? example ? '<span>This is an example. <strong>Type yours over it</strong> and press Go.</span>' : 'Change either one and press Go to compare again.' : a || b ? [a && `<span>Right: ${a}</span>`, b && `<span>Yours: ${b}</span>`].filter(Boolean).join('') : 'Powers work as v^2, roots as sqrt(x), and Greek letters can be spelled out. For a label like R₁, type R_1.'
    return
  }
  if (settled) {
    box.innerHTML = example ? '<span>This is an example answer. <strong>Change it to yours</strong> and press Go.</span>' : n > 1 ? 'Now type it yourself to come home.'
      : mode === 'repair' ? 'Someone wrote this. Change it and press Go to fix it.' : 'Change it and press Go to come home.'
    return
  }
  const out = show(src, !q.own)
  if (out) good = out
  box.innerHTML = out || (src.trim() ? `<span class="stale">${good}</span>` : `<span>Powers work as v^2, roots as sqrt(x), and Greek letters can be spelled out.</span>${v ? '' : '<button type="button" id="give">Show the answer</button>'}`)
}

function chips() {
  const { q, i } = now
  $('chips').innerHTML = q.moments.map((m, k) => `<button type="button" data-i="${k}" aria-pressed="${k === i}">${M.rich(m.n)}</button>`).join('')
  const v = beyond(), same = v ? q.moments.filter((m, k) => Q.tell(q, k, v.ast).same).length : 0, n = q.moments.length
  $('match').hidden = !same
  $('match').textContent = same ? `In ${same === n ? `all ${n}` : `${same} of these ${n}`}, you couldn’t tell this universe from ours.` : ''
}

function table() {
  const { q } = now, v = beyond()
  $('fx').hidden = !v
  if (v) $('rows').innerHTML = Q.effects(q, v.ast).map(e => `<tr><th scope="row">${M.rich(e.label)}</th><td>${esc(e.here)}</td><td${e.same ? '' : ' class="off"'}>${esc(e.there)}</td></tr>`).join('')
}

const turn = v => v.log ? { to: x => 1000 * Math.log(x / v.min) / Math.log(v.max / v.min), from: s => v.min * Math.pow(v.max / v.min, s / 1000) } : { to: x => 1000 * (x - v.min) / (v.max - v.min), from: s => v.min + (v.max - v.min) * s / 1000 }
const loose = q => Object.entries(q.v).filter(([, v]) => !v.k)
function dials() {
  $('dials').innerHTML = loose(now.q).map(([k, v], n) => `<label class="dial"><span>${symbol(k)}${esc(v.d)}</span><b></b><input type="range" id="dial-${n}" data-k="${esc(k)}" ${v.int ? `min="${v.min}" max="${v.max}"` : 'min="0" max="1000"'} step="1"></label>`).join('')
  sync()
}
function sync(skip) {
  for (const row of $('dials').children) {
    const input = row.querySelector('input'), k = input.dataset.k, v = now.q.v[k], x = now.r.p[k], s = v.f(x)
    row.querySelector('b').textContent = s; input.setAttribute('aria-valuetext', s)
    const at = v.int ? x : turn(v).to(x)
    if (input !== skip || Math.abs(+input.value - at) > 2) input.value = at
  }
}
$('dials').addEventListener('input', e => {
  const { q } = now, k = e.target.dataset.k, v = q.v[k], s = +e.target.value
  now.set = { ...Object.fromEntries(loose(q).map(([n]) => [n, now.r.p[n]])), [k]: v.int ? s : turn(v).from(s) }
  if (!q.own && now.i >= 0) { now.i = -1; chips() }
  look(); statements(); sync(e.target)
  settle = performance.now() + 700
})
$('chips').addEventListener('click', e => {
  const b = e.target.closest('[data-i]')
  if (!b) return
  now.i = +b.dataset.i; now.set = {}
  look(); statements(); sync(); clock = 0; hold = null
  for (const c of $('chips').children) c.setAttribute('aria-pressed', c === b)
  say(M.plain(`Here, ${low(now.r.here)} ${wrong() ? elsewhere(now.r) : ''}`))
})

function shrink(box, most, least) {
  const m = box.firstElementChild
  if (!m || !box.clientWidth) return
  m.style.fontSize = most + 'px'
  m.style.fontSize = Math.max(least, Math.min(most, most * box.clientWidth / (m.offsetWidth + 2))) + 'px'
}
// Long right answers get smaller until they fit
function snug(box) {
  for (const m of box.querySelectorAll('.big')) {
    m.style.fontSize = ''
    const k = m.clientWidth / m.scrollWidth
    if (k < 1) m.style.fontSize = Math.max(17, parseFloat(getComputedStyle(m).fontSize) * k * .98) + 'px'
  }
}
const fit = () => shrink($('law'), innerWidth < 560 ? 38 : innerWidth < 900 ? 44 : 56, 24)

$('form').addEventListener('submit', e => {
  e.preventDefault()
  if (document.activeElement === $('own-right') && !$('own-mine').value) return $('own-mine').focus()
  if (!matchMedia('(pointer: fine)').matches) document.activeElement.blur()
  go()
})
$('form').addEventListener('input', under)
$('form').addEventListener('focusin', e => {
  if (['own-right', 'own-mine'].includes(e.target.id)) field = e.target
  if (now.example && e.target.type === 'text') setTimeout(() => e.target.select()) // an example is there to be typed over
})
$('hint').addEventListener('click', () => { now.told = 1; told() })
$('slip').addEventListener('click', () => { now.told = 2; if (now.mode === 'repair') now.streak = 0; told(); under() })
$('lab').addEventListener('click', e => {
  if (e.target.id === 'give') { now.gave = true; home(); under() }
  if (e.target.id === 'visit') visit()
  if (e.target.dataset.wall) { pending = { wall: e.target.dataset.wall }; location.hash = 'play' }
  if (e.target.id !== 'onward') return
  if (now.mode === 'repair') repair()
  else if (now.mode === 'own') { for (const f of ['own-right', 'own-mine', 'own-name']) $(f).value = ''; open(now.q, { mode: 'own' }); $('own-right').focus() }
  else location.hash = now.q.own ? 'atlas' : unsolved(now.q) || 'problems'
})

// ---------- pictures ----------

let clock = 0, last = 0, hold = null, dirty = true, settle = 0, still = calm.matches, near = true, cursor = null
const size = new Map()
function canvas(c) {
  const s = size.get(c), k = Math.min(3, devicePixelRatio || 1)
  if (!s || !s.w || !s.h) return null
  const W = Math.round(s.w * k), H = Math.round(s.h * k)
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
  const x = c.getContext('2d')
  x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, s.w, s.h)
  return [x, s.w, s.h]
}
function paint(t) {
  const { q, r, i } = now, v = beyond(), both = !!v, fam = both ? v.fam : 'other'
  const side = here => ({ ...r, q, here, cursor, T: 0, x: here ? r.t : r.u, law: here ? r.g : r.f, m: i >= 0 ? q.moments[i] : null })
  const len = Math.max(Scenes.loop(q.id, side(true)), both ? Scenes.loop(q.id, side(false)) : 0)
  for (const here of both ? [true, false] : [true]) {
    const c = canvas($(here ? 'pic-here' : 'pic-there'))
    if (!c) continue
    const o = side(here)
    o.T = t < settle || (still && hold == null) ? Scenes.still(q.id, o) : still ? hold : clock % len
    Scenes.play(q.id, Scenes.pen(...c, Scenes.palette(fam, here, dark())), o)
  }
  return len
}
function tick(t) {
  requestAnimationFrame(tick)
  const dt = Math.min(.1, (t - last) / 1000)
  last = t
  if (!$('ours').hidden) return four(dt)
  if (!$('crowd').hidden) return lone(dt)
  if (!near || $('lab').hidden || !now.r || (now.mode === 'own' && !now.v)) return
  if (t < settle) clock = 0
  else if (!still) clock += dt
  else if (!dirty && !settle) return
  if (t >= settle) settle = 0
  dirty = false
  paint(t)
}
const ICON = { pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>', play: '<path d="M7 4l13 8-13 8z"/>' }
function playing() { const b = $('play'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${still ? ICON.play : ICON.pause}</svg>`; b.setAttribute('aria-label', b.title = still ? 'Play' : 'Pause') }
$('play').addEventListener('click', () => {
  still = !still
  if (still) { const o = { ...now.r, q: now.q, here: true, x: now.r.t, law: now.r.g, m: now.i >= 0 ? now.q.moments[now.i] : null }; hold = clock % Scenes.loop(now.q.id, o) }
  playing(); dirty = true
})
const sizes = new ResizeObserver(list => { for (const e of list) size.set(e.target, { w: e.contentRect.width, h: e.contentRect.height }); dirty = true; if (wrong()) fit() })
const seen = new IntersectionObserver(list => { for (const e of list) near = e.isIntersecting || near && list.length > 1 }, { rootMargin: '80px' })
for (const c of [$('pic-here'), $('pic-there')]) {
  sizes.observe(c)
  const move = e => { if (now.q.own) { cursor = Own.reach(e.offsetX, c.clientWidth); dirty = true } }
  c.addEventListener('pointermove', move); c.addEventListener('pointerdown', move)
  c.addEventListener('pointerleave', () => { cursor = null; dirty = true })
}
seen.observe($('lab'))

// A still picture for the problem list and the atlas, drawn large and shrunk, without labels
function shot(c, q, r, i, here, fam, tall = 280) {
  const b = c.getBoundingClientRect(), k = Math.min(3, devicePixelRatio || 1), z = b.height / tall
  if (!z) return
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k)
  const x = c.getContext('2d'), W = b.width / z, pal = Scenes.palette(fam, here, dark())
  x.setTransform(k * z, 0, 0, k * z, 0, 0); x.fillStyle = pal.bg; x.fillRect(0, 0, W, tall)
  const o = { ...r, q, here, x: here ? r.t : r.u, law: here ? r.g : r.f, m: i >= 0 ? q.moments[i] : null }
  Scenes.play(q.id, Scenes.pen(x, W, tall, pal, true), { ...o, T: Scenes.still(q.id, o) })
}

// ---------- sound ----------

let audio
function tone(f, at, len, loud, kind = 'sine') {
  const o = audio.createOscillator(), g = audio.createGain()
  o.type = kind; o.frequency.value = f
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .02)
  g.gain.exponentialRampToValueAtTime(.0008, at + len)
  o.connect(g).connect(audio.destination); o.start(at); o.stop(at + len + .05)
}
function hear(f) {
  if (!(f >= 20 && f <= 15000)) return toast(f !== f || !isFinite(f) ? 'There is no note to hear.' : f < 20 ? `At ${Q.F.hz(f)} it is too low to hear.` : `At ${Q.F.hz(f)} it is too high to hear.`)
  audio = audio || new (window.AudioContext || window.webkitAudioContext)()
  audio.resume()
  const t = audio.currentTime + .05
  if (now.q.id === 'guitar-string') for (let n = 1; n < 7; n++) tone(f * n, t, 2.2 / Math.sqrt(n), .22 / n ** 1.4)
  else { tone(now.r.p.f, t, .55, .1, 'triangle'); tone(f, t + .65, 1.3, .16, 'triangle') } // the siren itself, then what reaches you
}
$('hear-here').addEventListener('click', () => hear(now.r.t))
$('hear-there').addEventListener('click', () => hear(now.r.u))

// ---------- repair ----------

const done = new Set()
function repair() {
  const all = P.flatMap(q => q.slips.map(s => [q, s])), left = all.filter(([q, s]) => !done.has(q.id + s) && q !== now.q)
  const [q, s] = (left.length ? left : all)[Math.floor(Math.random() * (left.length || all.length))]
  done.add(q.id + s)
  const pretty = M.text(Q.judge(q, s).ast)
  let src = s
  try { if (Q.judge(q, pretty).fam === Q.judge(q, s).fam) src = pretty } catch (e) { /* keep the typed form */ }
  open(q, { mode: 'repair', src, check: true })
  scrollTo(0, 0)
}

// ---------- a wall of universes ----------

const GAMES = [['play', 'Put out 47'], ['ours', 'Find one of four'], ['repair', 'Repair one']]
for (const n of document.querySelectorAll('.games')) n.innerHTML = GAMES.map(([h, s]) => `<a href="#${h}">${s}</a>`).join('')
const SKIES = ['sign', 'flip', 'power', 'number', 'trig', 'missing', 'swap', 'other'], built = new Set()
let game = null, wins = 0, aloneAt = 0
function raise(id) {
  let left = P.filter(q => !built.has(q.id))
  if (!left.length) { built.clear(); left = P }
  const q = byId[id] || left[Math.floor(Math.random() * left.length)], w = Checks.wall(q)
  built.add(q.id)
  game = { ...w, alive: w.all.map((_, k) => k), hue: w.all.map(() => SKIES[Math.floor(Math.random() * SKIES.length)]), used: 0, rest: 0, trial: null, over: '', note: '', said: '', pin: null }
  $('play-ask').innerHTML = asked(q)
  $('wall').hidden = $('peek').hidden = false; $('alone').hidden = true
  $('wall').innerHTML = w.all.map((x, k) => `<button type="button" class="cell" data-k="${k}" aria-pressed="false" aria-label="${esc(lawText(q, x.ast))}" style="background:${Scenes.SKY[game.hue[k]][0]}"><canvas aria-hidden="true"></canvas></button>`).join('')
  if (!Checks.useful(game, game.alive).length) game.trial = Checks.measure(game, game.alive)
  board(); paper()
}
// Every universe runs the same experiment
function paper() {
  const { q, all, me, alive, trial, hue, over } = game, i = trial && trial.i != null ? trial.i : -1
  for (const k of over === 'lost' ? [...alive, me] : alive) {
    const r = i >= 0 ? Q.tell(q, i, all[k].ast) : Q.tellAt(q, null, Q.fill(q, trial && trial.over || {}), all[k].ast)
    shot($('wall').children[k].firstChild, q, r, i, k === me && !!over, k === me && over ? 'other' : hue[k], 260)
  }
}
function board() {
  const { q, all, me, alive, trial, over, used, note, rest } = game, n = alive.length, box = $('board'), wrongs = all.length - 1
  $('left').textContent = over === 'lost' ? 'You put out our universe' : over ? 'Only ours is left' : n === all.length ? `One of these ${n} is ours` : `${n} universes left`
  const formula = (k, as) => `<${as} class="m big" role="math" aria-label="${esc(lawText(q, all[k].ast))}">${law(q, all[k].ast)}</${as}>`
  if (over) {
    const best = Checks.fewest(game), there = trial.picks && Q.tell(q, trial.i, all[alive[0]].ast).there
    box.innerHTML = (over === 'lost' ? `<p class="put">${there ? `Here, ${M.rich(low(Q.tell(q, trial.i, all[me].ast).here))} In the one you picked, ${M.rich(low(there))}` : `${M.rich(trial.name)}. Here, ${M.rich(low(trial.ours))} In the ${n === 1 ? 'one' : n} still lit, ${M.rich(low(game.said))}`}</p>` : '') +
      formula(me, 'div') + (q.proof ? `<p>${M.rich(q.proof)}</p>` : '') +
      (over === 'won' ? `<p>${rest ? `Reasoning put out ${wrongs - rest} of the ${wrongs}, and one measurement settled the rest.` : `Reasoning alone put out all ${wrongs}.`} ${used <= best ? `You needed ${COUNT[used] || used} ${used === 1 ? 'check' : 'checks'}, and nobody could do it in fewer.` : `You used ${COUNT[used] || used} checks, and it can be done in ${COUNT[best]}.`}${wins > 1 ? ` That’s ${COUNT[wins] || wins} in a row.` : ''}</p>` : '') +
      `<button type="button" class="go" id="again">Another ${all.length}</button><a class="link" href="#${q.id}">Open this problem</a>`
  } else if (trial && trial.picks) {
    const r = Q.tell(q, trial.i, q.rightAst), uses = new Set(trial.picks.flatMap(k => [...M.vars(all[k].ast)]))
    const given = Object.entries(q.v).filter(([k]) => uses.has(k)).map(([k, v]) => `<span class="nb">${symbol(k)} = ${esc(v.f(r.p[k]))}</span>`), value = q.ans.f(r.t)
    box.innerHTML = `<p>${note ? note + ' ' : ''}${n === 2 ? 'These two pass' : `These ${n} pass`} every check there is. Only a measurement can settle it.</p><p class="put">${M.rich(trial.name)}: ${M.rich(low(r.here))}${r.here.includes(value) ? '' : ` ${lhs(q) ? `<span class="nb m">${lhs(q)}</span> is` : 'The answer is'} ${esc(value)}.`} Which universe is that?</p><p class="given">${given.join(', ')}</p><div class="says">${trial.picks.map(k => `<button type="button" class="m" data-pick="${k}" aria-label="${esc(lawText(q, all[k].ast))}">${law(q, all[k].ast)}</button>`).join('')}</div>`
  } else if (trial) {
    box.innerHTML = `<p class="put">${M.rich(trial.name)}. ${trial.ask === 'What happens to the answer?' && lhs(q) ? `What happens to <span class="m">${lhs(q)}</span>?` : esc(trial.ask)}</p><div class="says">${Checks.choices(game, trial, alive, 5).map(s => `<button type="button" data-say="${esc(s)}">${M.rich(s)}</button>`).join('')}<button type="button" class="link" id="back">Try something else</button></div>`
  } else {
    const t = Checks.useful(game, alive).slice(0, 8)
    game.offer = game.tries.filter(x => t.includes(x))
    box.innerHTML = `<p>${note || 'Try something, and say what has to happen here. Every universe that disagrees goes out. If you’re wrong, ours goes out too.'}</p><div class="chips">${game.offer.map((x, k) => `<button type="button" data-try="${k}">${M.rich(x.name)}</button>`).join('')}</div>`
  }
  snug(box); peek()
}
// Keep the universes that agree with what was said, and put out the rest
function answer(stays, said, right) {
  const { alive, trial, me } = game, out = alive.filter(k => !stays(k))
  game.alive = alive.filter(stays); game.said = said; game.pin = null
  if (trial.picks) game.rest = alive.length - 1
  else game.used++
  out.forEach((k, n) => { const c = $('wall').children[k]; c.style.transitionDelay = calm.matches ? '' : `${Math.min(n * 14, 500)}ms`; c.classList.add('gone'); c.disabled = true })
  if (!right) {
    game.over = 'lost'; wins = 0
    const c = $('wall').children[me]; c.classList.remove('gone'); c.classList.add('mine'); c.disabled = false
    if (trial.picks) game.pin = game.alive[0]
    paper()
  } else if (game.alive.length === 1) {
    game.over = 'won'; wins++
    if (wins > ((store.docs.wall || {}).best || 0)) store.put('wall', { k: 'r', best: wins, t: Date.now() })
    const g = game; setTimeout(() => { if (game === g && !$('crowd').hidden) reveal() }, calm.matches ? 0 : 1300)
  } else {
    game.note = `Right. That put out ${out.length}.`
    game.trial = Checks.useful(game, game.alive).length ? null : Checks.measure(game, game.alive)
  }
  board(); say($('left').textContent + '. ' + $('board').textContent)
  if (!game.over) paper()
}
// Ours grows out of the wall and starts moving
function reveal() {
  const box = $('alone'), a = $('wall').children[game.me].getBoundingClientRect()
  $('wall').hidden = $('peek').hidden = true; box.hidden = false; aloneAt = 0; dirty = true
  const b = box.getBoundingClientRect(), transformOrigin = '0 0'
  if (!calm.matches) box.animate([{ transformOrigin, transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }, { transformOrigin, transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2, .8, .2, 1)' })
}
function peek(at = game.pin) {
  const { q, all } = game, x = at != null && all[at]
  for (const c of $('wall').children) c.setAttribute('aria-pressed', +c.dataset.k === game.pin)
  $('peek').innerHTML = x ? maths(law(q, x.ast), lawText(q, x.ast)) : `${matchMedia('(hover: hover)').matches ? 'Point at' : 'Tap'} a universe to see its formula.`
}
const over = e => { const c = e.target.closest('.cell'); if (c) peek(+c.dataset.k) }
$('wall').addEventListener('pointerover', e => { if (e.pointerType === 'mouse') over(e) })
$('wall').addEventListener('pointerleave', () => peek())
$('wall').addEventListener('focusin', over)
$('wall').addEventListener('focusout', () => peek())
$('crowd').addEventListener('click', e => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.id === 'again') { raise(); scrollTo(0, 0); return $('left').focus({ preventScroll: true }) }
  if (b.id === 'back') { game.trial = null; board(); return paper() }
  if (b.dataset.k) { game.pin = game.pin === +b.dataset.k ? null : +b.dataset.k; return peek() }
  if (b.dataset.try) { game.trial = game.offer[+b.dataset.try]; board(); paper(); $('board').querySelector('button').focus({ preventScroll: true }) }
  const { trial, me } = game, { say: s, pick } = b.dataset
  if (s) answer(k => trial.says[k] === s, s, s === trial.ours)
  if (pick) answer(k => k === +pick, '', +pick === me)
  if (s || pick) $('left').focus({ preventScroll: true })
})
function lone(dt) {
  if (!game || $('alone').hidden || (still && !dirty)) return
  const c = canvas($('pic-alone')), { q } = game, r = Q.tell(q, q.start, q.rightAst)
  if (!c) return
  const o = { ...r, q, here: true, cursor: null, x: r.t, law: r.g, m: q.moments[q.start], T: 0 }, len = Scenes.loop(q.id, o)
  aloneAt += still ? 0 : dt; dirty = false; o.T = still ? Scenes.still(q.id, o) : aloneAt % len
  Scenes.play(q.id, Scenes.pen(...c, Scenes.palette('other', true, dark())), o)
}
sizes.observe($('pic-alone'))

// ---------- which one is ours? ----------

const HUES = ['sign', 'power', 'number', 'trig'] // four skies, picked to say nothing about the slips
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven']
let round = null, run = 0, ran = 0
const dealt = new Set()
function deal() {
  let line = null
  while (!line) {
    let left = P.filter(q => !dealt.has(q.id))
    if (!left.length) { dealt.clear(); left = P }
    const q = left[Math.floor(Math.random() * left.length)]
    dealt.add(q.id); line = Checks.lineup(q)
  }
  round = { ...line, at: null, used: new Set(), out: new Set(), over: '' }
  const { q, set } = round
  $('ours-ask').innerHTML = asked(q)
  $('ours-try').innerHTML = q.moments.map((m, k) => `<button type="button" data-i="${k}" aria-pressed="false">${M.rich(m.n)}</button>`).join('')
  for (const c of $('four').querySelectorAll('canvas')) sizes.unobserve(c)
  $('four').innerHTML = set.map((x, k) => `<article class="uni" style="background:${Scenes.SKY[HUES[k]][0]};color:${Scenes.SKY[HUES[k]][1]}"><div class="law">${maths(law(q, x.ast), lawText(q, x.ast))}</div><div class="shot" hidden><canvas aria-hidden="true"></canvas></div><p class="claim" hidden></p><button type="button" data-out="${k}">Cross out</button></article>`).join('')
  for (const c of $('four').querySelectorAll('canvas')) sizes.observe(c)
  referee()
  for (const x of $('four').querySelectorAll('.law')) shrink(x, 30, 17)
}
function referee() {
  const { q, set, at, used, out, over, least } = round
  for (const c of $('ours-try').children) c.setAttribute('aria-pressed', +c.dataset.i === at)
  ;[...$('four').children].forEach((box, k) => {
    const x = set[k], gone = out.has(k), b = box.querySelector('button'), p = box.querySelector('.claim')
    box.classList.toggle('out', gone && !(over && x.right)); box.classList.toggle('ours', !!over && !!x.right)
    box.querySelector('.shot').hidden = at == null; p.hidden = at == null && !over
    p.innerHTML = over ? x.right ? '<strong>This is ours.</strong>' : M.rich(x.v.say) : at == null ? '' : M.rich(Checks.predicts(q, at, x.ast))
    b.hidden = !!over; b.textContent = gone ? 'Put it back' : 'Cross out'
  })
  const n = used.size, best = (store.docs.ours || {}).best || 0, names = M.list(least.map(i => q.moments[i].n))
  $('ours-say').textContent = over ? '' : at == null ? 'One of these is our universe and three are not. Pick an experiment, and cross out any formula that gets it wrong.' : 'Which of these can’t happen here?'
  $('ours-end').hidden = !over
  if (!over) return
  const how = !n ? 'You didn’t need a single experiment.' : n <= least.length ? `You used ${COUNT[n]}, and nobody could do it in fewer.` : `You used ${COUNT[n] || n}. ${least.length === 1 ? `One is enough: ${names}.` : `You can do it in ${COUNT[least.length]}: ${names}.`}`
  $('ours-end').innerHTML = `<h2>${over === 'won' ? 'You found it.' : 'You crossed out our universe.'}</h2><p>${over === 'won' ? how : `The quickest way to tell ${least.length === 1 ? 'was' : 'was with'} ${names}.`}</p>${q.proof ? `<p>${M.rich(q.proof)}</p>` : ''}${over === 'won' && run > 1 ? `<p>That’s ${COUNT[run] || run} in a row.${best > run ? ` Your best is ${best}.` : ''}</p>` : ''}<button type="button" class="go" id="deal">Next four</button>`
}
$('ours').addEventListener('click', e => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.id === 'deal') { deal(); scrollTo(0, 0); return $('ours-title').focus({ preventScroll: true }) }
  if (b.dataset.i) { round.at = +b.dataset.i; if (!round.over) round.used.add(round.at); ran = 0 }
  if (b.dataset.out) {
    const k = +b.dataset.out, { set, out } = round
    out.has(k) ? out.delete(k) : out.add(k)
    if (set[k].right && out.has(k)) { round.over = 'lost'; run = 0 }
    else if (out.size === 3) {
      round.over = 'won'; run++
      if (run > ((store.docs.ours || {}).best || 0)) store.put('ours', { k: 'r', best: run, t: Date.now() })
    }
  }
  referee(); dirty = true
  if (round.over) { say($('ours-end').textContent); if (b.dataset.out) $('ours-end').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'nearest' }) }
})
// The same experiment in four universes at once. Each is drawn as if it were the real one.
function four(dt) {
  if (!round || round.at == null || (still && !dirty)) return
  const { q, set, at } = round, sides = set.map(x => { const r = Q.tell(q, at, x.ast); return { ...r, q, quiz: true, here: true, cursor: null, t: r.u, g: r.f, x: r.u, law: r.f, m: q.moments[at], T: 0 } })
  const len = Math.max(...sides.map(o => Scenes.loop(q.id, o)))
  ran = still ? 0 : ran + dt; dirty = false
  sides.forEach((o, k) => {
    const c = canvas($('four').children[k].querySelector('canvas'))
    if (!c) return
    o.T = still ? Scenes.still(q.id, o) : ran % len
    Scenes.play(q.id, Scenes.pen(...c, Scenes.palette(HUES[k], false, dark())), o)
  })
}

// ---------- what you've been through ----------

const docs = k => Object.entries(store.docs).filter(([, d]) => d && d.k === k).map(([id, d]) => ({ ...d, id })).sort((a, b) => b.t - a.t)
function standing() {
  const s = Object.fromEntries(P.map(q => [q.id, { last: null, home: 0, n: 0 }]))
  for (const d of docs('u')) if (s[d.q]) { s[d.q].n++; if (!s[d.q].last) s[d.q].last = d }
  for (const d of docs('h')) if (s[d.q]) s[d.q].home = d.t
  for (const x of Object.values(s)) x.is = x.home && (!x.last || x.home >= x.last.t) ? 'home' : x.last ? 'away' : 'new'
  return s
}
function unsolved(q) {
  const s = standing(), n = P.indexOf(q)
  for (let k = 1; k <= ALL; k++) { const p = P[(n + k) % ALL]; if (s[p.id].is !== 'home') return p.id }
  return null
}

const read = new Map()
function universe(d) {
  if (!read.has(d.id)) {
    let u = null
    try {
      const { q, verdict: v } = d.k === 'o' ? Own.make({ name: d.name, right: d.right, mine: d.mine }) : { q: byId[d.q], verdict: byId[d.q] && Q.judge(byId[d.q], d.f) }
      if (v && !v.ok) u = { q, v, r: Q.best(q, v.ast), c: Checks.quick(q, v) }
    } catch (e) { /* an entry this version can't read */ }
    read.set(d.id, u)
  }
  return read.get(d.id)
}

const AREAS = [...new Set(P.map(q => q.area))]
let only = 'all'
function list() {
  const s = standing(), homes = P.filter(q => s[q.id].is === 'home').length, away = P.filter(q => s[q.id].is === 'away').length
  $('tally').textContent = !homes && !away ? 'Type an answer. If it’s wrong, you’ll see the universe where it’s right.'
    : `${homes === ALL ? `All ${ALL} are home` : `${homes} of ${ALL} home`}${away ? `, and you’re still elsewhere on ${away}` : ''}.`
  today()
  const picks = [['all', 'All'], ['gate', 'Asked in GATE'], ...(away ? [['away', 'Not home yet']] : []), ...AREAS.map(a => [a, a])]
  if (!picks.some(([k]) => k === only)) only = 'all'
  $('only').innerHTML = picks.map(([k, n]) => `<button type="button" data-only="${esc(k)}" aria-pressed="${k === only}">${esc(n)}</button>`).join('')
  const shown = P.filter(q => only === 'all' || (only === 'gate' ? q.gate : only === 'away' ? s[q.id].is === 'away' : q.area === only))
  $('list').innerHTML = AREAS.map(a => [a, shown.filter(q => q.area === a)]).filter(([, qs]) => qs.length)
    .map(([a, qs]) => `<h2>${esc(a)}</h2><div class="cards">${qs.map(q => `<a class="card" href="#${q.id}" data-id="${q.id}"><div class="shot"><canvas aria-hidden="true"></canvas></div><b>${esc(q.title)}</b>${s[q.id].is === 'new' ? '' : `<span>${s[q.id].is === 'home' ? 'Home' : 'Not home yet'}</span>`}</a>`).join('')}</div>`).join('')
  for (const card of $('list').querySelectorAll('.card')) {
    const q = byId[card.dataset.id], x = s[q.id], u = x.is === 'away' && universe(x.last), i = u ? u.r.i : q.start
    shot(card.querySelector('canvas'), q, u ? u.r : Q.tell(q, i, q.rightAst), i, !u, u ? u.v.fam : 'other')
  }
}
$('only').addEventListener('click', e => { const b = e.target.closest('[data-only]'); if (b) { only = b.dataset.only; list(); $('only').querySelector('[aria-pressed=true]').focus() } })

// Slips come back a day later, then after 3, 7, 21 and 60 days
const FEW = 8
function today() {
  const due = store.due().map(d => ({ ...d, u: universe(d.slip) })).filter(d => d.u), next = store.next(), box = $('today')
  box.hidden = !due.length && next == null
  box.innerHTML = due.length ? `<h2>Due today</h2><p>These caught you out before. Do them again from memory.${due.length > FEW ? ` Here are the ${FEW} that have waited longest, and ${due.length - FEW} more come after them.` : ''}</p><div class="due">${due.slice(0, FEW).map(({ u, slip }) =>
    `<button type="button" ${slip.k === 'o' ? `data-own="${esc(slip.id)}"` : `data-again="${slip.q}"`}><i class="dot" style="background:${Scenes.SKY[u.v.fam][0]}"></i>${slip.k === 'o' && !slip.name ? maths((lhs(u.q) ? lhs(u.q) + '<b class="op">=</b>' : '') + (u.q.rightAst.as ? esc(u.q.rightAst.as) : M.html(u.q.rightAst, null, true)), slip.right) : esc(u.q.title)}</button>`).join('')}</div>`
    : next != null ? `<p>Nothing to go over today. The next one comes back ${next === 1 ? 'tomorrow' : `in ${next} days`}.</p>` : ''
}

let many = 24
function atlas() {
  const all = [...docs('u'), ...docs('o')].sort((a, b) => b.t - a.t).filter(universe), s = standing(), box = $('atlas')
  const where = store.synced ? 'Everything you do here is saved to your account, so it’s the same on every device.' : 'Everything you do here is saved in this browser.'
  const homes = P.filter(q => s[q.id].is === 'home').length
  if (!all.length) {
    box.innerHTML = `<div class="empty"><h1>Atlas</h1><p>Every wrong answer opens a universe, and the ones you visit are kept here. ${homes ? `You have ${homes === 1 ? 'one problem' : `${homes} problems`} right so far, and no wrong answers to show.` : 'You haven’t been anywhere yet.'}</p><p>${where}</p><a class="go" style="display:grid;place-items:center;text-decoration:none" href="#${unsolved(P[ALL - 1]) || 'problems'}">Answer a problem</a><p>Each kind of slip has its own sky.</p><div class="skies">${Object.keys(M.FAMILY).map(f => `<div style="background:${Scenes.SKY[f][0]};color:${Scenes.SKY[f][1]}">${esc(M.FAMILY[f])}</div>`).join('')}</div></div>`
    box.querySelector('h1').style.cssText = 'font:500 clamp(36px,4vw,52px)/1.05 var(--math)'
    return
  }
  const count = {}, caught = {}
  for (const d of all) {
    const { v, c, q } = universe(d), n = d.n || 1
    count[v.fam] = (count[v.fam] || 0) + n
    if (!q.num) { const by = c ? c.by : 'work'; caught[by] = (caught[by] || 0) + n }
  }
  const order = o => Object.entries(o).sort((a, b) => b[1] - a[1]), kinds = order(count), most = kinds[0][1], saves = order(caught), top = saves.length ? saves[0][1] : 1
  const head = [...P.filter(q => s[q.id].is === 'away').map(q => s[q.id].last), ...docs('o').filter(d => !d.done && universe(d))]
  const bar = (name, n, of, colour) => `<div class="kind"><span>${esc(name)}</span><b>${n}</b><i style="width:${100 * n / of}%;background:${colour}"></i></div>`
  box.innerHTML = `<div class="atlas"><div class="side"><h1>Atlas</h1>
    <p class="lede">You’ve visited ${all.length === 1 ? 'one universe' : `${all.length} universes`}.</p>
    <h2>The universe in your head</h2>
    ${head.length ? `<p>This is still true there. Get one right and it becomes true here.</p><ul class="mind">${head.map(d => { const { q, v, r } = universe(d); return `<li><button type="button" ${d.k === 'o' ? `data-own="${esc(d.id)}"` : `data-again="${q.id}"`}><i class="dot" style="background:${Scenes.SKY[v.fam][0]}"></i><span><b>${d.k === 'o' && !d.name ? 'Your own' : esc(q.title)}.</b> ${M.rich(r.there)}</span></button></li>` }).join('')}</ul>` : '<p>Everything you’ve tried matches ours.</p>'}
    <h2>What went wrong</h2>
    <div class="kinds">${kinds.map(([f, n]) => bar(M.FAMILY[f], n, most, Scenes.SKY[f][0])).join('')}</div>
    ${saves.length ? `<h2>What would have caught it</h2><div class="kinds">${saves.map(([k, n]) => bar(k === 'work' ? 'Only working it again' : Checks.KIND[k], n, top, 'currentColor')).join('')}</div>` : ''}
    <p>${where}</p><button type="button" class="copy" id="copy">Copy it all as text</button></div>
    <div><div class="worlds" id="worlds">${all.slice(0, many).map(d => {
      const { q, v, r } = universe(d)
      return `<article class="world" style="background:${Scenes.SKY[v.fam][0]};color:${Scenes.SKY[v.fam][1]}"><div class="shot"><canvas aria-hidden="true"></canvas></div><div class="law">${maths(law(q, v.ast), lawText(q, v.ast))}</div><div><h3>${esc(d.k === 'o' && !d.name ? 'Your own' : q.title)}</h3><p>${M.rich(elsewhere(r))}</p><p>${M.rich(v.say)}</p></div><div class="acts"><button type="button" data-visit="${esc(d.id)}">Go back there</button><button type="button" data-drop="${esc(d.id)}">Remove</button></div></article>`
    }).join('')}</div>${all.length > many ? `<button type="button" class="link" id="further">Show ${Math.min(24, all.length - many)} more</button>` : ''}</div></div>`
  all.slice(0, many).forEach((d, n) => { const { q, v, r } = universe(d); shot($('worlds').children[n].querySelector('canvas'), q, r, r.i, false, v.fam, 250) })
}
const everything = () => [...docs('u'), ...docs('o')].sort((a, b) => b.t - a.t).filter(universe).map(d => {
  const { q, v, r } = universe(d)
  return { Problem: d.k === 'o' && !d.name ? 'Your own' : q.title, 'I wrote': lawText(q, v.ast), Right: lawText(q, q.rightAst), Slip: M.plain(v.say), There: M.plain(r.there), Times: String(d.n || 1), When: new Date(d.t).toLocaleDateString() }
})

function rematch(b) {
  if (b.dataset.again) location.hash = b.dataset.again
  else if (b.dataset.own) { const d = { ...store.docs[b.dataset.own], id: b.dataset.own }; pending = { q: universe(d).q, doc: d.id }; location.hash = 'rematch' }
}
$('today').addEventListener('click', e => { const b = e.target.closest('button'); if (b) rematch(b) })
$('atlas').addEventListener('click', e => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.again || b.dataset.own) return rematch(b)
  if (b.id === 'further') { many += 24; atlas() }
  if (b.id === 'copy') {
    const text = everything().map(x => `${x.Problem}\nI wrote: ${x['I wrote']}\nRight: ${x.Right}\nSlip: ${x.Slip}`).join('\n\n')
    navigator.clipboard.writeText(text).then(() => toast('Copied.'), () => toast('Copying is blocked here.'))
  }
  const d = store.docs[b.dataset.visit || b.dataset.drop]
  if (!d) return
  if (b.dataset.drop) {
    const id = b.dataset.drop
    store.drop(id); atlas()
    toast('Removed.', 'Undo', () => { store.put(id, d); atlas() })
  } else if (d.k === 'o') { pending = { own: d }; location.hash = 'your-own' }
  else { pending = { src: d.f, check: true }; location.hash = d.q }
})

// ---------- small things ----------

const say = s => { $('live').textContent = s }
let gone
function toast(s, label, act) {
  const t = $('toast')
  t.innerHTML = `<span>${esc(s)}</span>${label ? `<button type="button">${esc(label)}</button>` : ''}`
  t.hidden = false; clearTimeout(gone); gone = setTimeout(() => { t.hidden = true }, label ? 7000 : 3000)
  if (label) t.querySelector('button').onclick = () => { t.hidden = true; act() }
}

// ---------- getting around ----------

// #fast-probe=u+v opens a problem with that answer in, so a link can lead to one universe
function linked(q, s) {
  try { const src = decodeURIComponent(s); Q.judge(q, src); return src.length < 200 ? { src, check: true, example: true } : null } catch (e) { return null }
}
function route() {
  const [h, given] = location.hash.slice(1).split(/=(.*)/s), p = pending || {}, page = h === 'play' ? 'crowd' : ['problems', 'atlas', 'ours'].includes(h) ? h : 'lab'
  pending = null
  for (const id of ['lab', 'crowd', 'ours', 'problems', 'atlas']) $(id).hidden = id !== page
  shown = false // only slide a universe in over a page that was already there
  document.body.classList.remove('open')
  const tab = page === 'lab' ? (h === 'repair' ? 'play' : h === 'your-own' ? h : h === 'rematch' ? 'atlas' : 'problems') : page === 'ours' || page === 'crowd' ? 'play' : page
  for (const a of document.querySelectorAll('.games a')) a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')
  for (const a of $('nav').children) a.getAttribute('href') === '#' + tab ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')
  if (page === 'problems') list()
  else if (page === 'atlas') atlas()
  else if (page === 'crowd') { if (p.wall || !game || game.over) raise(p.wall); else paper() }
  else if (page === 'ours') { if (!round || round.over) deal(); else { dirty = true; referee() } }
  else if (h === 'repair') p.src ? open(byId[p.id], { ...p, mode: 'repair' }) : repair()
  else if (h === 'your-own') {
    const own = p.own || { right: $('own-right').value, mine: $('own-mine').value, name: $('own-name').value }, set = own.right && own.mine ? own : OWN
    for (const k of ['right', 'mine', 'name']) $('own-' + k).value = set[k] || ''
    open(Own.make({ right: 'a', mine: 'a' }).q, { mode: 'own', check: true, example: set.right === OWN.right && set.mine === OWN.mine })
  } else if (h === 'rematch' && p.q) open(p.q, { doc: p.doc })
  else if (byId[h]) open(byId[h], given && linked(byId[h], given) || p)
  else if (Object.keys(store.docs).length) open(byId[unsolved(P[ALL - 1]) || P[0].id])
  else open(P[0], { src: EXAMPLE, check: true, example: true })
  scrollTo(0, 0)
}
function redraw() {
  dirty = true; snug(document)
  if (!$('problems').hidden) list()
  if (!$('atlas').hidden) atlas()
  if (!$('crowd').hidden && game && !$('wall').hidden) paper()
}

function start(saved) {
  if (!$('lost').hidden) return // a file is missing, and the page says so
  store.read()
  store.changed = redraw
  if (saved && saved.mode) {
    now.streak = saved.streak || 0
    if (saved.mode === 'own') pending = { own: saved.own }
    else if (saved.src && byId[saved.id]) pending = { id: saved.id, src: saved.src, check: saved.judged, example: saved.example }
  }
  playing(); route()
  addEventListener('hashchange', route)
  let wide = innerWidth
  addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; redraw() } })
  night.addEventListener('change', redraw)
  calm.addEventListener('change', () => { still = calm.matches; playing(); dirty = true })
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  if (document.fonts) document.fonts.ready.then(() => { redraw(); if (wrong()) fit(); if (round) for (const x of $('four').querySelectorAll('.law')) shrink(x, 30, 17) })
  requestAnimationFrame(tick)
  store.join()
}
addEventListener('claude:export', e => { if (!$('atlas').hidden) e.detail.setRows('#worlds', everything()) })

const hot = window.claude && window.claude.hot
if (hot && hot.snapshot) hot.snapshot(() => ({ mode: now.mode, id: now.q.id, src: $('answer').value, judged: !!now.v, example: now.example, streak: now.streak, own: { right: $('own-right').value, mine: $('own-mine').value, name: $('own-name').value } }))
if (hot && hot.ready) hot.ready(start)
else start((hot && hot.data) || {})
})()
