// Reads a typed formula, evaluates it, checks its units, and works out how it
// differs from the right one. No libraries, no network.
(function (root) {
'use strict'

const snap = x => Math.abs(x) < 1e-14 ? 0 : x // cos 90° comes out of the machine as 6e-17
const FN = {
  sin: x => Math.abs(x) < 1e-8 ? Math.sin(x) : snap(Math.sin(x)), cos: x => snap(Math.cos(x)),
  tan: x => snap(Math.cos(x)) ? FN.sin(x) / Math.cos(x) : Infinity,
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sqrt: Math.sqrt, exp: Math.exp, ln: Math.log, log: Math.log10, abs: Math.abs
}
const FN_ALIAS = { arcsin: 'asin', arccos: 'acos', arctan: 'atan', root: 'sqrt', cbrt: 'cbrt' }
const GREEK = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', eta: 'η', theta: 'θ',
  kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', rho: 'ρ', sigma: 'σ', tau: 'τ',
  phi: 'φ', psi: 'ψ', omega: 'ω', hbar: 'ħ', eps: 'ε'
}
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const SUB = '₀₁₂₃₄₅₆₇₈₉'

class ReadError extends Error { constructor(say) { super(curl(say)) } }

const num = v => ({ t: 'num', v })
const vr = n => ({ t: 'var', n })
const bin = (t, a, b) => ({ t, a, b })
const fn = (f, a) => ({ t: 'fn', f, a })
const neg = a => ({ t: 'neg', a })

// ---------- reading ----------

function tidy(s) {
  s = s.replace(/\\left|\\right|\\,|\\;/g, '').replace(/\\(cdot|times)/g, '*')
  for (let i = 0; i < 4; i++) {
    s = s.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '(($1)/($2))')
      .replace(/\\sqrt\s*\[3\]\s*\{([^{}]*)\}/g, 'cbrt($1)').replace(/\\sqrt\s*\{([^{}]*)\}/g, 'sqrt($1)')
  }
  return s.replace(/\\/g, '')
    .replace(/[−–—]/g, '-').replace(/[×·⋅∙∗]/g, '*').replace(/[÷∕⁄]/g, '/')
    .replace(/\*\*/g, '^').replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt')
    .replace(/½/g, '(1/2)').replace(/¼/g, '(1/4)').replace(/¾/g, '(3/4)')
    .replace(/ϕ/g, 'φ').replace(/µ/g, 'μ').replace(/ℏ/g, 'ħ')
    .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^(' + [...m].map(c => c === '⁻' ? '-' : SUP.indexOf(c)).join('') + ')')
    .replace(/[₀-₉]/g, c => SUB.indexOf(c))
    .replace(/_\{([^{}]*)\}/g, '_$1')
    .replace(/[[{]/g, '(').replace(/[\]}]/g, ')')
    .replace(/\^\s?1\/(\d+)(?![\d.])/g, '^(1/$1)') // nobody means A/3 by A^1/3
}

// names: { typed: canonical } for a built-in problem, or null to accept any letter.
// fold: the typist ignored capitals, so let m stand for M
function tokens(src, names, fold) {
  const s = tidy(src)
  const out = []
  let i = 0, sp = false
  const push = t => { t.sp = sp; sp = false; out.push(t) }
  const keys = names && Object.keys(names).sort((a, b) => b.length - a.length)
  while (i < s.length) {
    const c = s[i]
    if (/\s/.test(c)) { sp = true; i++; continue }
    const rest = s.slice(i)
    let m = /^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(rest)
    if (m) {
      if (!isFinite(+m[0])) throw new ReadError('That number is too big to read.')
      const before = out[out.length - 1], stuck = names && !sp && before && before.t === 'var' && /^\d$/.test(m[0])
      if (stuck && +m[0] < 2) { i++; continue } // V0 and L1 are just V and L
      if (stuck) push({ t: '^' }) // v2 means v²
      const part = names && (/^0?\.3{2,}$/.test(m[0]) ? 1 : /^0?\.(6{2,}7?|67)$/.test(m[0]) ? 2 : 0) // 0.333 is a third
      if (part) for (const t of [{ t: '(' }, { t: 'num', v: part }, { t: '/' }, { t: 'num', v: 3 }, { t: ')' }]) push(t)
      else push({ t: 'num', v: +m[0] })
      i += m[0].length; continue
    }
    if ('+-*/^()'.includes(c)) { push({ t: c }); i++; continue }
    if (/[A-Za-zΑ-ωħ]/.test(c)) {
      const word = /^[A-Za-zΑ-ωħ]+/.exec(rest)[0].toLowerCase()
      // Sin and SIN are sine, but Ln is L times n
      const f = [...Object.keys(FN), ...Object.keys(FN_ALIAS)].sort((a, b) => b.length - a.length)
        .find(k => word.startsWith(k) && (k.length > 2 || rest.startsWith(k)))
      const flat = rest.replace(/^([A-Za-zΑ-ωħ]+)_([A-Za-z0-9]+)/, '$1$2')
      const cut = flat !== rest ? 1 : 0
      const like = k => flat.slice(0, k.length).toLowerCase() === k.toLowerCase()
      const name = keys && ((fold && keys.find(k => /[A-Z]/.test(k) && like(k))) ||
        keys.find(k => flat.startsWith(k)) || (c !== 'e' && keys.find(like)))
      if (f && !(name && name.length > f.length)) { push({ t: 'fn', f: FN_ALIAS[f] || f }); i += f.length; continue }
      const pi = /^(pi|π)/i.exec(rest)
      if (pi && !(name && name.length > pi[0].length)) { push({ t: 'pi' }); i += pi[0].length; continue }
      if (name === 'e' && /^e\s*\^\s*(?!\(\d+\)|\d)\S/.test(rest)) { push({ t: 'e' }); i++; continue } // e^(…) is never a charge, but e^2 can be
      if (name) {
        push({ t: 'var', n: names[name] })
        // "T_c" was flattened to "Tc": count the underscore only if the name reached past it
        i += name.length + (cut && name.length > /^[A-Za-zΑ-ωħ]+/.exec(rest)[0].length ? 1 : 0)
        continue
      }
      const g = !names && Object.keys(GREEK).sort((a, b) => b.length - a.length).find(k => word.startsWith(k))
      if (c === 'e' && !g) { push({ t: 'e' }); i++; continue }
      if (!names) {
        const base = g || c
        const tail = /^(_[A-Za-z0-9]+|\d+)/.exec(rest.slice(base.length))
        push({ t: 'var', n: (g ? GREEK[g] : c) + (tail ? tail[0].replace('_', '') : '') })
        i += base.length + (tail ? tail[0].length : 0)
        continue
      }
      const bad = /^[A-Za-zΑ-ωħ](_?[A-Za-z0-9]+)?/.exec(rest)[0]
      throw new ReadError(`I don't know “${bad}” here.`)
    }
    if (c === '=') throw new ReadError('Type only what comes after the equals sign.')
    throw new ReadError(`I can't read “${c}”.`)
  }
  return out
}

// Written maths is ambiguous: 1/2L, sin θ², e^-t/RC. Each option set is one way to read it.
//   tight: how strongly side-by-side symbols stick: 'near' (no space), 'all', 'none',
//          'short' (letters and numbers only, so 1/2L√x is √x over 2L)
//   exp:   e^-t/RC takes the whole product into the exponent
//   fnpow: sin θ^2 means (sin θ)^2
//   root:  √L/g covers the whole fraction
function parse(src, names, opt = {}) {
  const { tight = 'near', exp = false, fnpow = false, root = false, fold = false } = opt
  const tk = tokens(src.replace(/^\s*[A-Za-zΑ-ωħ₀-₉0-9_'′()/ ]{1,12}=/, ''), names, fold)
  if (!tk.length) throw new ReadError('Type a formula first.')
  let i = 0
  const at = t => tk[i] && tk[i].t === t
  const starts = () => tk[i] && ['num', 'var', 'pi', 'e', 'fn', '('].includes(tk[i].t)

  function sum() {
    let a
    if (at('-')) { i++; a = neg(product()) } else { if (at('+')) i++; a = product() }
    while (at('+') || at('-')) { const t = tk[i++].t; a = bin(t, a, product()) }
    return a
  }
  function product() {
    let a = chunk()
    for (;;) {
      if (at('*') || at('/')) { const t = tk[i++].t; a = bin(t, a, chunk()) }
      else if (starts()) a = bin('*', a, chunk())
      else return a
    }
  }
  function chunk() {
    if (at('-')) { i++; return neg(chunk()) }
    let a = factor()
    if (tight === 'none') return a
    while (starts() && (tight === 'all' || !tk[i].sp) && !(tight === 'short' && (at('fn') || at('(')))) a = bin('*', a, factor())
    return a
  }
  function power(base) {
    if (!at('^')) return base
    i++
    let sign = false
    while (at('-') || at('+')) sign = tk[i++].t === '-' ? !sign : sign
    let p
    if (exp && base.t === 'e') p = product()
    else p = power(atom())
    return pow(base, sign ? neg(p) : p)
  }
  const pow = (b, p) => b.t === 'e' ? fn('exp', p) : bin('^', b, p)
  const factor = () => { const a = power(atom()); return a.t === 'e' ? num(Math.E) : a }

  function atom() {
    const k = tk[i++]
    if (!k) throw new ReadError('The formula stops too early.')
    if (k.t === 'num') return num(k.v)
    if (k.t === 'var') return vr(k.n)
    if (k.t === 'pi') return { t: 'pi' }
    if (k.t === 'e') return { t: 'e' }
    if (k.t === '(') {
      const a = sum()
      if (!at(')')) throw new ReadError('A bracket is missing its partner.')
      i++
      return a
    }
    if (k.t === 'fn') return call(k.f)
    if (k.t === ')') throw new ReadError('There is an extra bracket.')
    throw new ReadError(`Something is missing before “${k.t}”.`)
  }
  function call(f) {
    let p = null
    if (at('^')) {
      i++
      let m = 1
      if (at('-')) { i++; m = -1 }
      let q
      if (at('(')) { const b = atom(); q = b.t === 'neg' && b.a.t === 'num' ? -b.a.v : b.t === 'num' ? b.v : NaN }
      else if (at('num')) q = tk[i++].v
      if (!(q === q)) throw new ReadError(`I can't read the power on ${f}.`)
      p = m * q
      if (p === -1 && FN['a' + f]) { f = 'a' + f; p = null }
    }
    let a
    if (at('(')) a = atom()
    else if (root && /rt$/.test(f)) a = product()
    else {
      if (!starts()) throw new ReadError(`${/rt$/.test(f) ? 'The root' : f} needs something after it.`)
      a = null
      while (starts() && tk[i].t !== 'fn' && (!a || !tk[i].sp || pure(a))) {
        const b = fnpow && f !== 'sqrt' ? atom() : power(atom())
        a = a ? bin('*', a, b) : b
        if (fnpow && at('^')) break
      }
      if (!a) a = power(atom())
    }
    if (f === 'cbrt') a = bin('^', a, bin('/', num(1), num(3)))
    const out = f === 'cbrt' ? a : fn(f, a.t === 'e' ? num(Math.E) : a)
    return p == null ? out : bin('^', out, num(p))
  }
  const pure = a => a.t === 'num' || a.t === 'pi' || (a.t === '*' && pure(a.a) && pure(a.b))

  const out = sum()
  if (i < tk.length) throw new ReadError(tk[i].t === ')' ? 'There is an extra bracket.' : 'I lost track near the end of that.')
  return out
}

function readings(src, names) {
  const first = parse(src, names), power = src.replace(/\^\s?(\d+)\/(\d+)(?![\d.])/g, '^($1/$2)') // n^2/3 may mean n^(2/3)
  const out = [first], seen = new Set([text(first)])
  const folds = names && !/[A-Z]/.test(src) ? [false, true] : [false]
  for (const fold of folds) for (const tight of ['near', 'all', 'none', 'short']) for (const exp of [false, true]) {
    for (const fnpow of [false, true]) for (const root of [false, true]) for (const s of new Set([src, power])) {
      try {
        const a = parse(s, names, { tight, exp, fnpow, root, fold })
        const k = text(a)
        if (!seen.has(k)) { seen.add(k); out.push(a) }
      } catch (e) { if (!(e instanceof ReadError)) throw e }
    }
  }
  return out
}

// ---------- evaluating ----------

function ev(a, p) {
  switch (a.t) {
    case 'num': return a.v
    case 'pi': return Math.PI
    case 'e': return Math.E
    case 'var': return p[a.n]
    case 'neg': return -ev(a.a, p)
    case '+': return ev(a.a, p) + ev(a.b, p)
    case '-': return ev(a.a, p) - ev(a.b, p)
    case '*': return ev(a.a, p) * ev(a.b, p)
    case '/': return ev(a.a, p) / ev(a.b, p)
    case '^': return Math.pow(ev(a.a, p), ev(a.b, p))
    case 'fn': return FN[a.f](ev(a.a, p))
  }
}

// The size of a formula before anything in it cancels. A difference far below this is rounding.
function bulk(a, p) {
  switch (a.t) {
    case '+': case '-': return bulk(a.a, p) + bulk(a.b, p)
    case 'neg': return bulk(a.a, p)
    case '*': return bulk(a.a, p) * bulk(a.b, p)
    case '/': return bulk(a.a, p) / Math.abs(ev(a.b, p))
  }
  return Math.abs(ev(a, p))
}

// Why a formula has no answer, or an infinite one: look for the first step that breaks
function breaks(a, p) {
  for (const k of kids(a)) { const r = breaks(k, p); if (r) return r }
  if (isFinite(ev(a, p))) return null
  const x = a.a && ev(a.a, p)
  if (a.t === '/') return x === 0 ? 'divides zero by zero' : 'divides by zero'
  if (a.t === 'fn' && a.f === 'sqrt') return 'asks for the square root of a negative number'
  if (a.t === 'fn' && (a.f === 'asin' || a.f === 'acos')) return 'asks for an angle that no triangle has'
  if (a.t === 'fn' && (a.f === 'ln' || a.f === 'log')) return 'asks for the log of zero or less'
  if (a.t === '^') return x === 0 ? 'divides by zero' : x < 0 ? 'asks for a root of a negative number' : 'runs off past every number'
  return 'runs off past every number'
}

const kids = a => a.b ? [a.a, a.b] : a.a ? [a.a] : []
function vars(a, set = new Set()) {
  if (a.t === 'var') set.add(a.n)
  kids(a).forEach(k => vars(k, set))
  return set
}

// ---------- writing it back out ----------

const PREC = { '+': 1, '-': 1, neg: 2, '*': 3, '/': 3, '^': 5 }
const prec = a => PREC[a.t] || 9
const round = v => +(+v).toPrecision(4)
const isSimple = a => ['num', 'var', 'pi', 'e'].includes(a.t)

const SHOWN = { th: 'θ', mu: 'μ', lam: 'λ', hb: 'ħ', om: 'ω', tau: 'τ', phi: 'φ', th1: 'θ1', be: 'β', ga: 'γ', ep: 'ε', e0: 'ε0', kap: 'κ', lam1: 'λ1', lam2: 'λ2' }
function symbol(n) {
  const g = SHOWN[n] || n
  const m = /^(.)(.+)$/u.exec(g)
  return m ? [m[1], m[2]] : [g, '']
}
const subText = s => /^\d+$/.test(s) ? [...s].map(d => SUB[d]).join('') : s && '_' + s
const symText = n => { const [b, s] = symbol(n); return b + subText(s) }

function supText(a) {
  const s = text(a)
  return /^-?\d+$/.test(s) ? [...s].map(c => c === '-' ? '⁻' : SUP[c]).join('') : `^${isSimple(a) ? s : `(${s})`}`
}

// sin θ with no bracket round the θ: whatever follows needs a space
const bare = a => a.t === '*' ? bare(a.b) : a.t === '^' ? bare(a.a) : a.t === 'fn' && !['sqrt', 'exp', 'abs'].includes(a.f) && easy(a.a)

function text(a) {
  const wrap = (x, p) => prec(x) < p ? `(${text(x)})` : text(x)
  switch (a.t) {
    case 'num': return String(round(a.v))
    case 'pi': return 'π'
    case 'e': return 'e'
    case 'var': return symText(a.n)
    case 'neg': return '−' + wrap(a.a, 3)
    case '+': return `${text(a.a)} + ${wrap(a.b, 2)}`
    case '-': return `${text(a.a)} − ${wrap(a.b, 2)}`
    case '*': {
      const l = vulgar(a.a) || (a.a.t === '/' ? `(${text(a.a)})` : wrap(a.a, 3)), r = a.b.t === '/' ? `(${text(a.b)})` : wrap(a.b, 3)
      if (/\d$/.test(l) && /^[\d.]/.test(r)) return `${l} × ${r}`
      const apart = bare(a.a) || /^((arc)?(sin|cos|tan)|ln|log)/.test(r) || /_[a-z]+$/i.test(l) || /^.?_[a-z]/i.test(r)
      return apart ? `${l} ${r}` : l + r
    }
    case '/': {
      if (vulgar(a)) return vulgar(a)
      const r = isSimple(a.b) || a.b.t === '^' || a.b.t === 'fn' ? text(a.b) : `(${text(a.b)})`
      return wrap(a.a, 3) + (bare(a.a) ? ' / ' : '/') + r
    }
    case '^': {
      if (a.a.t === 'fn' && a.a.f !== 'sqrt' && a.a.f !== 'exp' && a.b.t === 'num') return `${named(a.a.f)}${supText(a.b)} ${fnArg(a.a.a)}`
      return (isSimple(a.a) ? text(a.a) : `(${text(a.a)})`) + supText(a.b)
    }
    case 'fn':
      if (a.f === 'exp') return 'e' + supText(a.a)
      if (a.f === 'sqrt') return '√' + (isSimple(a.a) ? text(a.a) : `(${text(a.a)})`)
      if (a.f === 'abs') return `|${text(a.a)}|`
      return `${named(a.f)} ${fnArg(a.a)}`
  }
}
const easy = a => isSimple(a) || (a.t === '*' && easy(a.a) && isSimple(a.b))
const fnArg = a => easy(a) ? text(a) : `(${text(a)})`

// Sentences that contain formulas: a list of strings and formula trees
const say = (s, ...v) => s.flatMap((x, i) => i < v.length ? [x, v[i]] : [x])
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const maths = x => `<span class="m" role="math" aria-label="${esc(x[0])}">${x[1]}</span>`
// "λ = 2L/n" as [text, html]
function equation(src, flat) {
  const bits = src.split(/\s*(=)\s*/).map((x, i) => i % 2 ? [' = ', '<b class="op">=</b>'] : (t => [text(t), html(t, null, flat)])(parse(x, null)))
  return [0, 1].map(k => bits.map(b => b[k]).join(''))
}
// In a plain string, `…` is a formula
const pieces = s => typeof s === 'string'
  ? s.split('`').map((x, i) => i % 2 ? equation(x, true) : x)
  : s.map(x => typeof x === 'string' ? x : [text(x), html(x, null, true)])
const curl = s => s.replace(/(\w)'(?=\w)/g, '$1’')
const plain = s => pieces(s).map(x => typeof x === 'string' ? curl(x) : x[0]).join('')
const tie = s => s.replace(/(\d) (?=[A-Za-zµΩ°])/g, '$1\u00a0') // keep 9 V on one line
const rich = s => pieces(s).map(x => typeof x === 'string' ? esc(tie(curl(x))) : maths(x)).join('')

const PAR = side => `<svg class="pr" viewBox="0 0 6 20" preserveAspectRatio="none" aria-hidden="true"><path d="${side ? 'M1 1Q5 10 1 19' : 'M5 1Q1 10 5 19'}"/></svg>`
const RAD = '<svg class="rs" viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M.5 12.5L2.6 11 5.4 19 9.8 1"/></svg>'

function symHtml(n) {
  const [b, s] = symbol(n)
  return `<i>${b}</i>${s ? `<sub>${s}</sub>` : ''}`
}

// mark: a node of the tree to pick out, e.g. the piece that was missing
// flat: on one line, for use inside a sentence
const LONG = { asin: 'arcsin', acos: 'arccos', atan: 'arctan' }, named = f => LONG[f] || f
const VULGAR = { '1/2': '½', '1/4': '¼', '3/4': '¾' }, vulgar = a => a.t === '/' && a.a.t === 'num' && a.b.t === 'num' && VULGAR[`${a.a.v}/${a.b.v}`]
function html(a, mark, flat) {
  const h = x => html(x, mark, flat)
  const box = s => flat || !/class="(fr|rt)"/.test(s) ? `(${s})` : `<span class="par">${PAR(0)}<span>${s}</span>${PAR(1)}</span>`
  const wrap = (x, p) => prec(x) < p ? box(h(x)) : h(x)
  const arg = x => easy(x) || (x.t === '/' && !flat) ? h(x) : box(h(x))
  const part = (x, p) => flat && vulgar(x) ? h(x) : flat && x.t === '/' ? box(h(x)) : wrap(x, p)
  const sup = x => `<sup>${h(x)}</sup>`
  let s
  switch (a.t) {
    case 'num': {
      const v = round(a.v), m = /^(.+)e([-+]\d+)$/.exec(String(v))
      s = m ? `${m[1]} × 10<sup>${m[2].replace('-', '−').replace('+', '')}</sup>` : String(v)
      break
    }
    case 'pi': s = 'π'; break
    case 'e': s = '<i>e</i>'; break
    case 'var': s = symHtml(a.n); break
    case 'neg': s = '−' + wrap(a.a, 3); break
    case '+': case '-': s = `${h(a.a)}<b class="op">${a.t === '+' ? '+' : '−'}</b>${wrap(a.b, 2)}`; break
    case '*': {
      const digits = endsNum(a.a) && startsNum(a.b)
      s = `${part(a.a, 3)}${digits ? '<b class="op">×</b>' : '<span class="th"></span>'}${part(a.b, 3)}`
      break
    }
    case '/':
      if (flat) s = vulgar(a) || `${wrap(a.a, 3)}<b class="sl">/</b>${isSimple(a.b) || a.b.t === '^' || a.b.t === 'fn' ? h(a.b) : box(h(a.b))}`
      else s = `<span class="fr"><span>${h(a.a)}</span><span>${h(a.b)}</span></span>`; break
    case '^':
      if (a.a.t === 'fn' && a.a.f !== 'sqrt' && a.a.f !== 'exp' && a.b.t === 'num') s = `${named(a.a.f)}${sup(a.b)}<span class="th"></span>${arg(a.a.a)}`
      else s = (isSimple(a.a) ? h(a.a) : box(h(a.a))) + sup(a.b)
      break
    case 'fn':
      if (a.f === 'exp') s = `<i>e</i>${sup(a.a)}`
      else if (a.f === 'sqrt') s = `<span class="rt">${RAD}<span>${h(a.a)}</span></span>`
      else if (a.f === 'abs') s = `|${h(a.a)}|`
      else s = `${named(a.f)}<span class="th"></span>${arg(a.a)}`
  }
  return a === mark ? `<mark>${s}</mark>` : s
}
const endsNum = a => a.t === 'num' || (a.t === '*' && endsNum(a.b))
const startsNum = a => a.t === 'num' || (['*', '^'].includes(a.t) && startsNum(a.a))

// ---------- units: powers of [kg, m, s, A, K] ----------

const ZERO = [0, 0, 0, 0, 0]
const near = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-6)
const UNIT = [
  ['N', [1, 1, -2, 0, 0]], ['J', [1, 2, -2, 0, 0]], ['W', [1, 2, -3, 0, 0]],
  ['V', [1, 2, -3, -1, 0]], ['Ω', [1, 2, -3, -2, 0]], ['C', [0, 0, 1, 1, 0]], ['T', [1, 0, -2, -1, 0]]
]
function unitText(d) {
  if (near(d, ZERO)) return 'a plain number'
  const known = UNIT.find(u => near(u[1], d))
  if (known) return known[0]
  if (d.some(p => !near([p], [Math.round(p)])) && d.every(p => near([2 * p], [Math.round(2 * p)]))) { const u = unitText(d.map(p => 2 * p)); return `√${/[·/]/.test(u) ? `(${u})` : u}` }
  const part = sign => ['kg', 'm', 's', 'A', 'K'].flatMap((u, i) => {
    const p = round(d[i] * sign)
    if (!(p > 1e-6)) return []
    const s = String(p)
    return [p === 1 ? u : /^\d+$/.test(s) ? u + [...s].map(c => SUP[c]).join('') : `${u}^${s}`]
  }).join('·')
  const n = part(1), m = part(-1)
  return m ? `${n || '1'}/${m.includes('·') ? `(${m})` : m}` : n
}

class UnitError extends Error { constructor(parts) { super(plain(parts)); this.parts = parts } }

function dim(a, D) {
  switch (a.t) {
    case 'num': case 'pi': case 'e': return ZERO
    case 'var': return D[a.n] || ZERO
    case 'neg': return dim(a.a, D)
    case '+': case '-': {
      const x = dim(a.a, D), y = dim(a.b, D)
      if (!near(x, y)) {
        throw new UnitError([`it ${a.t === '+' ? 'adds' : 'subtracts'} things that can't be combined. `, a.a, ` is ${amount(x)}, but `, a.b, ` is ${amount(y)}`])
      }
      return x
    }
    case '*': { const x = dim(a.a, D), y = dim(a.b, D); return x.map((v, i) => v + y[i]) }
    case '/': { const x = dim(a.a, D), y = dim(a.b, D); return x.map((v, i) => v - y[i]) }
    case '^': {
      const x = dim(a.a, D), y = dim(a.b, D)
      if (!near(y, ZERO)) throw new UnitError(['the power ', a.b, ` has to be a plain number, but it is ${amount(y)}`])
      if (near(x, ZERO)) return ZERO
      if (vars(a.b).size) throw new UnitError([a.a, " has units, so it can't be raised to a power that changes"])
      const n = ev(a.b, {})
      return x.map(v => v * n)
    }
    case 'fn': {
      const x = dim(a.a, D)
      if (a.f === 'sqrt') return x.map(v => v / 2)
      if (a.f === 'abs') return x
      if (!near(x, ZERO)) {
        throw new UnitError(a.f === 'exp'
          ? ['the power ', a.a, ` has to be a plain number, but it is ${amount(x)}`]
          : [`${a.f} needs a plain number or an angle, but `, a.a, ` is ${amount(x)}`])
      }
      return ZERO
    }
  }
}
const amount = d => near(d, ZERO) ? 'a plain number' : `in ${unitText(d)}`

// Returns null when the units are fine, or a sentence that says what is off.
function unitTrouble(a, D, want) {
  try {
    const d = dim(a, D)
    if (near(d, want)) return null
    return near(d, ZERO)
      ? `Your formula comes out as a plain number, but the answer should be in ${unitText(want)}.`
      : `Your formula comes out in ${unitText(d)}, but the answer should be ${near(want, ZERO) ? 'a plain number' : `in ${unitText(want)}`}.`
  } catch (e) {
    if (!(e instanceof UnitError)) throw e
    return ["The units don't work: ", ...e.parts, '.']
  }
}

// ---------- comparing ----------

function rng(seed = 7) {
  let s = seed
  return () => (s = (s * 48271) % 2147483647) / 2147483647
}

// spec: { name: { min, max, int, log } }, derive adds dependent values, ok rejects bad corners
function samples(spec, { n = 24, derive, ok, hold = {}, seed } = {}) {
  const r = rng(seed), out = []
  for (let k = 0; k < n * 40 && out.length < n; k++) {
    const p = {}
    for (const [name, v] of Object.entries(spec)) {
      let x = v.log ? v.min * Math.pow(v.max / v.min, r()) : v.min + (v.max - v.min) * r()
      if (v.int) x = Math.round(x)
      p[name] = name in hold ? hold[name] : x
    }
    if (derive) Object.assign(p, derive(p))
    if (!ok || ok(p)) out.push(p)
  }
  return out
}

const close = (a, b, eps = 1e-7) => a === b || (isFinite(a) && isFinite(b) && Math.abs(a - b) <= eps * Math.max(Math.abs(a), Math.abs(b)))

// -1 if they ever differ, otherwise how many samples could tell
function agree(a, b, S) {
  let hits = 0
  const B = S.map(p => ev(b, p))
  const typical = B.filter(isFinite).map(Math.abs).sort((x, y) => x - y)[B.length >> 1] || 0
  for (let i = 0; i < S.length; i++) {
    const x = ev(a, S[i]), y = B[i]
    if (!isFinite(x) && !isFinite(y)) continue
    if (!isFinite(x) || !isFinite(y)) return -1
    if (!close(x, y) && Math.abs(x - y) > 1e-11 * typical) return -1
    hits++
  }
  return hits
}
const same = (a, b, S) => agree(a, b, S) >= 5

// Equal on real-world numbers, and on plain ones near 1 where no term is too small to matter
function equal(a, b, S, G = []) {
  const x = agree(a, b, S), y = x < 0 ? -1 : agree(a, b, G)
  return y >= 0 && x + y >= 5
}

const NAMED = [
  [2, '2'], [3, '3'], [4, '4'], [8, '8'], [Math.SQRT2, '√2'], [Math.PI, 'π'], [2 * Math.PI, '2π'], [4 * Math.PI, '4π'],
  [Math.PI ** 2, 'π²'], [4 * Math.PI ** 2, '4π²'], [1.5, '3/2'], [Math.sqrt(3), '√3'], [Math.LN2, 'ln 2'], [1.22, '1.22'],
  [4 / 3, '4/3'], [Math.sqrt(1.5), '√(3/2)'], [2 * Math.SQRT2, '2√2'], [16, '16'], [5, '5'], [6, '6'], [10, '10']
]
function nameOf(c) {
  const m = Math.abs(c)
  for (const [v, s] of NAMED) if (close(m, v, 1e-6)) return s
  return null
}

function solve(M, y) {
  const n = y.length
  const A = M.map((r, i) => [...r, y[i]])
  for (let c = 0; c < n; c++) {
    let b = c
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[b][c])) b = r
    if (Math.abs(A[b][c]) < 1e-9) return null
    ;[A[c], A[b]] = [A[b], A[c]]
    for (let r = 0; r < n; r++) if (r !== c) {
      const f = A[r][c] / A[c][c]
      for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]
    }
  }
  return A.map((r, i) => r[n] / r[i])
}

// If y is C·x₁^a₁·x₂^a₂…, find C and the powers; otherwise null.
function monomial(ys, S, names) {
  const rows = S.map((p, i) => [p, ys[i]]).filter(([, y]) => isFinite(y) && y !== 0)
  if (rows.length < names.length + 4) return null
  const sign = Math.sign(rows[0][1])
  if (rows.some(([, y]) => Math.sign(y) !== sign)) return null
  const X = rows.map(([p]) => [1, ...names.map(n => Math.log(p[n]))])
  if (X.some(r => r.some(v => !isFinite(v)))) return null
  const Y = rows.map(([, y]) => Math.log(Math.abs(y)))
  const n = names.length + 1
  const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0)))
  const c = solve(A, Array.from({ length: n }, (_, i) => X.reduce((s, r, k) => s + r[i] * Y[k], 0)))
  if (!c) return null
  if (X.some((r, k) => Math.abs(r.reduce((s, v, i) => s + v * c[i], 0) - Y[k]) > 1e-5)) return null
  const pw = {}
  for (let i = 1; i < n; i++) {
    const q = Math.round(c[i] * 12) / 12
    if (Math.abs(q - c[i]) > 1e-4) return null
    if (q) pw[names[i - 1]] = q
  }
  return { c: sign * Math.exp(c[0]), pw }
}

// ---------- every formula one slip away ----------

const FAMILY = {
  sign: 'A sign is flipped',
  flip: 'A fraction is upside down',
  power: 'A power is off',
  number: 'A number is off',
  trig: 'Sine and cosine are mixed up',
  missing: 'Something is missing or extra',
  swap: 'Two labels are swapped',
  other: 'Right formula, wrong question',
  units: 'The units don’t add up',
  unknown: 'Uncharted'
}

const plainNum = a => !vars(a).size
const TWO_PI = bin('*', num(2), { t: 'pi' })

function* mutations(a) {
  // Rebuild the tree with one node changed
  const put = (path, node) => {
    const go = (x, k) => k === path.length ? node : { ...x, [path[k]]: go(x[path[k]], k + 1) }
    return go(a, 0)
  }
  function* walk(x, path) {
    const out = (node, fam, say) => ({ ast: put(path, node), fam, say, at: x })
    switch (x.t) {
      case '+':
        yield out(bin('-', x.a, x.b), 'sign', say`It should be ${x.a} plus ${x.b}, not minus.`)
        yield out(x.a, 'missing', say`The + ${x.b} is missing.`)
        yield out(x.b, 'missing', say`The ${x.a} + is missing.`)
        break
      case '-':
        yield out(bin('+', x.a, x.b), 'sign', say`It should be ${x.a} minus ${x.b}, not plus.`)
        yield out(bin('-', x.b, x.a), 'sign', say`The subtraction is the wrong way round. It should be ${x}.`)
        yield out(x.a, 'missing', say`The − ${x.b} is missing.`)
        yield out(x.b, 'missing', say`The ${x.a} − is missing.`)
        break
      case 'neg':
        yield out(x.a, 'sign', say`The minus sign in front of ${x.a} is missing.`)
        break
      case 'fn':
        if (x.f === 'sin') yield out(fn('cos', x.a), 'trig', say`It should be ${x}, not cosine.`)
        if (x.f === 'cos') yield out(fn('sin', x.a), 'trig', say`It should be ${x}, not sine.`)
        if (x.f === 'sin' || x.f === 'cos') {
          yield out(fn('tan', x.a), 'trig', say`It should be ${x}, not tangent.`)
          yield out(x.a, 'missing', say`It should be ${x}, not just ${x.a}.`)
          yield out(bin('^', x, num(2)), 'power', say`${x} shouldn't be squared.`)
        }
        if (x.f === 'sqrt') yield out(x.a, 'power', say`You need the square root of ${x.a}.`)
        else {
          const what = x.f === 'exp' ? 'power' : 'angle'
          yield out(fn(x.f, bin('/', x.a, num(2))), 'number', say`It should be ${x}. Yours has only half the ${what}.`)
          yield out(fn(x.f, bin('*', num(2), x.a)), 'number', say`It should be ${x}. Yours has twice the ${what}.`)
        }
        break
      case '^':
        yield out(x.a, 'power', x.b.t === 'num' && x.b.v === 2 ? say`${x.a} should be squared.` : say`${x.a} should be raised to the power ${x.b}.`)
        if (x.b.t === 'num') yield out(bin('^', x.a, num(x.b.v + 1)), 'power', say`${x.a} should have the power ${x.b}, not ${num(x.b.v + 1)}.`)
        break
      case 'var':
        yield out(bin('^', x, num(2)), 'power', say`${x} shouldn't be squared.`)
        yield out(fn('sqrt', x), 'power', say`${x} shouldn't be under a square root.`)
        if (x.n === 'h') yield out(bin('/', x, TWO_PI), 'number', say`It should be ${x}, not ${vr('hb')}.`)
        if (x.n === 'hb') yield out(bin('*', TWO_PI, x), 'number', say`It should be ${x}, not ${vr('h')}.`)
        break
      case 'num':
        if (x.v !== 1) yield out(num(1), 'number', say`The ${x} is missing.`)
        yield out(num(x.v * 2), 'number', say`The ${num(x.v * 2)} should be ${x}.`)
        yield out(num(x.v / 2), 'number', say`The ${num(x.v / 2)} should be ${x}.`)
        yield out(neg(x), 'sign', say`The ${x} shouldn't have a minus sign.`)
        break
      case '/':
        yield out(bin('/', x.b, x.a), 'flip', say`The fraction is upside down. It should be ${x}.`)
        // g(a − b)/(a + b) with only the brackets the wrong way up
        if (x.a.t === '*') for (const [keep, turn] of [[x.a.a, x.a.b], [x.a.b, x.a.a]]) {
          yield out(bin('*', keep, bin('/', x.b, turn)), 'flip', say`The fraction is upside down. It should be ${bin('/', turn, x.b)}.`)
        }
        if (plainNum(x)) yield out(x.a, 'number', say`The ${x.a} should be ${x}.`)
        else yield out(x.a, plainNum(x.b) ? 'number' : 'missing', say`You still need to divide by ${x.b}.`)
        yield out(bin('*', x.a, x.b), 'flip', say`Divide by ${x.b}, don't multiply by it.`)
        break
      case '*':
        yield out(x.a, plainNum(x.b) ? 'number' : 'missing', say`The ${x.b} is missing.`)
        yield out(x.b, plainNum(x.a) ? 'number' : 'missing', say`The ${x.a} is missing.`)
        yield out(bin('/', x.a, x.b), 'flip', say`Multiply by ${x.b}, don't divide by it.`)
        yield out(bin('/', x.b, x.a), 'flip', say`Multiply by ${x.a}, don't divide by it.`)
        break
    }
    if (x.a) yield* walk(x.a, [...path, 'a'])
    if (x.b) yield* walk(x.b, [...path, 'b'])
  }
  yield* walk(a, [])
  function* parts(x, path) {
    if ('+-*/'.includes(x.t) && !plainNum(x)) {
      yield { ast: put(path, bin('^', x, num(2))), fam: 'power', say: say`${x} shouldn't be squared.`, at: x }
      yield { ast: put(path, fn('sqrt', x)), fam: 'power', say: say`${x} shouldn't be under a square root.`, at: x }
    }
    if (x.a) yield* parts(x.a, [...path, 'a'])
    if (x.b) yield* parts(x.b, [...path, 'b'])
  }
  yield* parts(a, [])
  // swap every use of two symbols: m₁ and m₂, hot and cold
  const V = [...vars(a)]
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
    const sw = x => x.t === 'var' ? (x.n === V[i] ? vr(V[j]) : x.n === V[j] ? vr(V[i]) : x)
      : { ...x, ...(x.a && { a: sw(x.a) }), ...(x.b && { b: sw(x.b) }) }
    yield { ast: sw(a), fam: 'swap', say: say`${vr(V[i])} and ${vr(V[j])} have traded places.`, at: null }
  }
}

const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]
const POWER = { 1: 'the first power', 2: 'squared', 3: 'cubed', 0.5: 'under a square root', [-1]: 'on the bottom', [-2]: 'squared on the bottom', [-0.5]: 'under a root on the bottom' }
const rooted = a => (a.t === 'fn' && a.f === 'sqrt') || [a.a, a.b].some(x => x && x.t && rooted(x))
const part = e => { const d = [1, 2, 3, 4, 5, 6].find(d => Math.abs(e * d - Math.round(e * d)) < 1e-6), n = Math.round(e * d); return (d > 1 ? `${n}/${d}` : String(d ? n : round(e))).replace('-', '−') }
const asPower = (n, e) => e === 1 ? ['plain ', vr(n)] : [vr(n), POWER[e] ? ` ${POWER[e]}` : ` to the power ${part(e)}`]

// How does the user's formula differ from the right one? Cheap and certain tests first.
// q: { right, S, G, spec, D, want, like: [{ast, say, fam}] }
function decode(user, q) {
  const { right, S, G, spec } = q
  const is = ast => equal(user, ast, S, G)
  for (const l of q.like || []) if (is(l.ast)) return { fam: l.fam || 'other', say: l.say, sure: true }

  const one = [...mutations(right)]
  const ratio = S.map(p => ev(user, p) / ev(right, p))
  const fin = ratio.filter(r => isFinite(r) && r !== 0)
  const c = fin.length >= 5 && fin.length >= ratio.length * .8 && fin.every(r => close(r, fin[0], 1e-6)) ? fin[0] : null
  if (c != null && close(c, -1, 1e-6)) {
    // a whole-formula sign flip usually has a clearer local reason
    const m = one.find(m => m.fam === 'sign' && is(m.ast))
    return m ? pick(m) : { fam: 'sign', say: 'The size is right, but the sign is the wrong way round.', sure: true }
  }
  if (c != null) {
    const m = one.find(m => (m.fam === 'number' || m.fam === 'missing') && is(m.ast))
    if (m) return pick(m)
    const over = Math.abs(c) > 1, n = nameOf(over ? c : 1 / c)
    return {
      fam: 'number', sure: true,
      say: n ? `The shape is right, but your answer is ${n} times too ${over ? 'big' : 'small'}.` : `The shape is right, but a number is off: your answer is ${round(Math.abs(c))} times the right one.`
    }
  }

  const names = Object.keys(spec).filter(n => !spec[n].angle)
  const m = monomial(ratio, S, names)
  if (m && Object.keys(m.pw).length) {
    const why = explainPowers(m, q, names, vars(user))
    if (why) return { ...why, sure: true }
  }

  const hits = one.filter(m => is(m.ast)), hit = hits.find(m => m.fam === 'sign') || hits[0]
  if (hit) return pick(hit)

  if (m && Object.keys(m.pw).length) {
    const side = k => Object.entries(m.pw).filter(([, e]) => e * k > 0).map(([n, e]) => e * k === 1 ? vr(n) : bin('^', vr(n), num(round(e * k)))).reduce((a, b) => a ? bin('*', a, b) : b, null)
    const top = side(1), bottom = side(-1)
    return { fam: 'power', say: say`Your answer is ${bottom ? bin('/', top || num(1), bottom) : top} times the right one.`, sure: true }
  }

  const T = S.slice(0, 8)
  for (const x of one) {
    for (const y of mutations(x.ast)) {
      if (agree(user, y.ast, T) >= 0 && is(y.ast)) return { fam: x.fam, say: ['Two slips. ', ...x.say, ' ', ...y.say], at: x.at, sure: true, two: true }
    }
  }
  const trouble = q.D && unitTrouble(user, q.D, q.want)
  if (trouble) return { fam: 'units', say: trouble, sure: false }
  return { fam: 'unknown', say: "This isn't one small slip away from the right formula, so it's worth building it again from the start.", sure: false }
}
const pick = m => ({ fam: m.fam, say: m.say, at: m.at, sure: true })

// The user's answer is the right one times a product of powers. Put that in words.
function explainPowers(m, q, names, has) {
  const whole = monomial(q.S.map(p => ev(q.right, p)), q.S, names)
  const off = Object.entries(m.pw)
  if (whole) {
    const used = Object.entries(whole.pw)
    const raised = k => used.length > 0 && used.every(([n, e]) => Math.abs((m.pw[n] || 0) - (k - 1) * e) < 1e-6) && off.every(([n]) => n in whole.pw)
    if (raised(-1)) {
      return { fam: 'flip', say: used.length > 1 ? say`The fraction is upside down. It should be ${q.right}.` : say`${vr(used[0][0])} is on the wrong side of the fraction.` }
    }
    if (raised(2)) return { fam: 'power', say: rooted(q.right) ? 'You stopped one step early: take the square root at the end.' : 'That’s the square of the right answer.' }
    if (raised(.5)) return { fam: 'power', say: rooted(user) ? "There's a square root that shouldn't be there." : 'That’s only the square root of the right answer. It should be squared.' }
    const pw = Math.abs(used[0] ? used[0][1] : 1), k = used.length ? 1 + (m.pw[used[0][0]] || 0) / used[0][1] : 0
    if (used.length > 1 && pw !== 1 && k && used.every(([, e]) => near([Math.abs(e)], [pw])) && raised(k) && close(Math.abs(m.c), 1, 1e-5)) {
      const join = s => used.filter(([, e]) => e * s > 0).map(([n]) => vr(n)).reduce((a, b) => a ? bin('*', a, b) : b, null)
      const it = join(-1) ? bin('/', join(1) || num(1), join(-1)) : join(1), mine = Math.abs(k) * pw
      return { fam: k < 0 ? 'flip' : 'power', say: [it, k < 0 ? ` is upside down, and it should be to the power ${part(pw)}${near([mine], [1]) ? '' : `, not ${part(mine)}`}.` : ` should be to the power ${part(pw)}${near([mine], [1]) ? '. You have no power on it' : `, not ${part(mine)}`}.`] }
    }
    if (off.length === 2) {
      const [[a, x], [b, y]] = off
      const ra = whole.pw[a], rb = whole.pw[b]
      if (ra && rb && ra + x === rb && rb + y === ra) return { fam: 'swap', say: say`${vr(a)} and ${vr(b)} have traded places. It should be ${q.right}.` }
    }
    const bits = off.map(([n, d]) => {
      const r = whole.pw[n] || 0, u = r + d, s = vr(n)
      if (!r) return { fam: 'missing', say: say`${s} shouldn't be in the answer at all.` }
      if (Math.abs(u) < 1e-6) return { fam: 'missing', say: say`${s} is missing.` }
      if (Math.abs(u + r) < 1e-6) return { fam: 'flip', say: r < 0 ? say`${s} belongs on the bottom of the fraction.` : say`${s} belongs on the top of the fraction.` }
      return { fam: 'power', say: ['You have ', ...asPower(n, u), '. It should be ', ...asPower(n, r), '.'] }
    })
    const lead = bits.find(b => b.fam !== 'missing') || bits[0]
    const over = nameOf(m.c), under = nameOf(1 / m.c)
    const extra = over ? [` You're also ${over} times too big.`] : under ? [` You're also ${under} times too small.`] : []
    return { fam: lead.fam, say: [...bits.flatMap((b, i) => i ? [' ', ...b.say] : b.say), ...extra] }
  }
  if (!close(Math.abs(m.c), 1, 1e-5)) return null
  if (off.length === 1) {
    const [n, e] = off[0], s = vr(n)
    if (!vars(q.right).has(n)) return { fam: 'missing', say: say`${s} shouldn't be in the answer at all.` }
    if (e === -1) return { fam: 'missing', say: has.has(n) ? say`You're missing a factor of ${s}, or dividing by it once too often.` : say`You still need to multiply by ${s}.` }
    if (e === 1) return { fam: 'missing', say: has.has(n) ? say`There's one ${s} too many.` : say`You still need to divide by ${s}.` }
  }
  return null
}

// ---------- what each symbol does ----------

// Change one thing and compare: { before, after, ratio }
function effect(ast, p, n, to, derive) {
  const q = { ...p, [n]: to }
  if (derive) Object.assign(q, derive(q))
  const a = ev(ast, p), b = ev(ast, q)
  return { before: a, after: b, ratio: b / a }
}

const api = {
  ReadError, parse, readings, ev, bulk, breaks, vars, text, html, symText, symHtml, dim, unitText, unitTrouble, samples, same, equal,
  monomial, mutations, decode, effect, FAMILY, close, nameOf, round, num, vr, bin, fn, neg, list, near, ZERO,
  say, esc, plain, rich, equation, maths
}
if (typeof module !== 'undefined') module.exports = api
else root.M = api
})(typeof self !== 'undefined' ? self : this)
