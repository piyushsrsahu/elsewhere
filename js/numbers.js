// Two plain numbers: the right answer and yours. Which slip turns one into the other?
(function (root) {
'use strict'
const node = typeof module !== 'undefined'
const M = node ? require('./math.js') : root.M
const Q = node ? require('./problems.js') : root.Q
const { sig } = Q

const E = 1.602176634e-19, PI = Math.PI
const UNIT = {}
const units = (kind, o) => { for (const [k, f] of Object.entries(o)) UNIT[k] = { kind, f } }
units('energy', { J: 1, mJ: 1e-3, kJ: 1e3, MJ: 1e6, eV: E, meV: E * 1e-3, keV: E * 1e3, MeV: E * 1e6, GeV: E * 1e9, cal: 4.184, kcal: 4184 })
units('length', { m: 1, cm: .01, mm: 1e-3, µm: 1e-6, nm: 1e-9, pm: 1e-12, fm: 1e-15, Å: 1e-10, km: 1e3 })
units('time', { s: 1, ms: 1e-3, µs: 1e-6, ns: 1e-9, ps: 1e-12, min: 60, h: 3600, day: 86400, days: 86400, year: 3.156e7, years: 3.156e7 })
units('mass', { kg: 1, g: 1e-3, mg: 1e-6, u: 1.66054e-27 })
units('frequency', { Hz: 1, kHz: 1e3, MHz: 1e6, GHz: 1e9, THz: 1e12 })
units('field', { T: 1, mT: 1e-3, G: 1e-4, gauss: 1e-4 })
units('voltage', { V: 1, mV: 1e-3, µV: 1e-6, kV: 1e3 })
units('current', { A: 1, mA: 1e-3, µA: 1e-6, nA: 1e-9 })
units('resistance', { Ω: 1, ohm: 1, kΩ: 1e3, MΩ: 1e6 })
units('pressure', { Pa: 1, kPa: 1e3, MPa: 1e6, bar: 1e5, atm: 101325 })
units('force', { N: 1, mN: 1e-3, kN: 1e3 })
units('power', { W: 1, mW: 1e-3, kW: 1e3, MW: 1e6 })
units('speed', { 'm/s': 1, 'km/h': 1 / 3.6, 'km/s': 1e3 })
units('angle', { rad: 1, '°': PI / 180, deg: PI / 180, degrees: PI / 180 })
units('temperature', { K: 1 })

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
// "3.2 × 10⁻¹⁹ J" → { x, digits, unit }, or null when it isn't a plain number
function read(src) {
  const s = src.trim().replace(/^[^=]{1,12}=\s*/, '').replace(/[−–]/g, '-').replace(/10([⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, p) => '10^' + [...p].map(c => c === '⁻' ? '-' : c === '⁺' ? '' : SUP.indexOf(c)).join(''))
    .replace(/μ/g, 'µ').replace(/(\d),(?=\d{3}(\D|$))/g, '$1')
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+))(?:\s*(?:e(?=[+-]?\d)|[x×*·.]\s*10\s*\^?\s*)\(?([+-]?\d+)\)?)?\s*(.*)$/i.exec(s)
  if (m && (!m[3] || m[3] in UNIT || /^[A-Za-zµΩÅ°%][A-Za-zµΩÅ°%·/^\d⁻¹²³⁴ -]*$/.test(m[3]))) {
    const x = +m[1] * Math.pow(10, +(m[2] || 0)), digits = m[1].replace(/^[+-]?[0.]*|\./g, '').length || 1
    // "2 m v" is a formula, "2 m" is two metres
    if (!m[3] || m[3] in UNIT || /[/%°·]/.test(m[3])) return { x, digits, unit: m[3] }
    return null
  }
  try { const a = M.readings(s, null)[0]; return M.vars(a).size ? null : { x: M.ev(a, {}), digits: 6, unit: '' } } catch (e) { if (e instanceof M.ReadError) return null; throw e }
}

// [how many times out, what that number is called, what would do it, kind of slip]
const OUT = [
  [2, '', ['a ½ that went missing, as in `½ m v^2`', 'a diameter where a radius belongs, or the other way round', 'only one of a pair counted, such as two spins or two ends']],
  [2 * PI, '`2π`', ['`h` where `ħ` belongs, or frequency where angular frequency belongs']],
  [4, '', ['a diameter where a radius belongs, then squared', 'a 2 that should have been squared']],
  [PI, '`π`', ['a missing `π`']],
  [Math.SQRT2, '`√2`', ['a peak value where an rms value belongs', 'a 2 lost from under a square root']],
  [4 * PI * PI, '`4π^2`', ['`h^2` where `ħ^2` belongs, or `f^2` where `ω^2` belongs']],
  [4 * PI, '`4π`', ['the `4π` in the area of a sphere, or in `1/(4π ε_0)`']],
  [Math.sqrt(3), '`√3`', ['sine where cosine belongs, if the angle was 30° or 60°', 'a 3 lost from under a square root'], 'trig'],
  [4 / 3, '', ['sine where cosine belongs, if the angle was 37° or 53°'], 'trig'],
  [3, '', ['one direction counted in place of all three, or a missing ⅓']],
  [1.5, '', ['`k T` where `3/2 k T` belongs']],
  [8, '', ['a diameter where a radius belongs, then cubed']],
  [16, '', ['a diameter where a radius belongs, to the fourth power']],
  [4 * PI / 3, '`4π/3`', ['the `4π/3` in the volume of a ball']],
  [PI * PI, '`π^2`', ['a missing `π^2`']],
  [1000, '', ['grams where kilograms belong, or a lost milli or kilo'], 'units'],
  [10, '', ['a decimal point in the wrong place'], 'units'],
  [100, '', ['centimetres where metres belong, or a percentage where a fraction belongs'], 'units'],
  [1e4, '', ['square centimetres where square metres belong, or gauss where tesla belong'], 'units'],
  [1e6, '', ['cubic centimetres where cubic metres belong, or a lost micro or mega'], 'units'],
  [1e7, '', ['ergs where joules belong'], 'units'], [1e9, '', ['a lost nano or giga'], 'units'], [1e10, '', ['ångströms where metres belong'], 'units'],
  [1e12, '', ['a lost pico'], 'units'], [1e15, '', ['femtometres where metres belong'], 'units'],
  [1 / E, '', ['electronvolts where joules belong'], 'units'],
  [9.8, '`g`', ['a missing `g`: kilograms where newtons belong']],
  [3.6, '', ['km/h where m/s belongs'], 'units'],
  [180 / PI, '', ['degrees where radians belong'], 'units'],
  [60, '', ['minutes where seconds belong'], 'units'], [3600, '', ['hours where seconds belong'], 'units'], [86400, '', ['days where seconds belong'], 'units'], [3.156e7, '', ['years where seconds belong'], 'units'],
  [299792458, '`c`', ['a missing `c`']], [299792458 ** 2, '`c^2`', ['a missing `c^2`']],
  [1836.15, '', ['a proton’s mass where an electron’s belongs']], [137.036, '', ['a missing fine-structure constant']],
  [Math.LN10, '`ln 10`', ['`log` to base ten where `ln` belongs']], [1 / Math.LN2, '`1/ln 2`', ['half-life where mean life belongs']],
  [6.02214e23, '', ['one mole where one particle belongs']], [8.314, '`R`', ['a missing gas constant']],
  [1 / 1.380649e-23, '', ['a missing Boltzmann constant']], [8.98755e9, '`1/(4π ε_0)`', ['a missing `1/(4π ε_0)`']],
  [1 / 6.62607e-34, '', ['a missing `h`']], [1 / 1.054572e-34, '', ['a missing `ħ`']], [1 / (4e-7 * PI), '', ['a missing `μ_0`']], [1 / 8.8541878e-12, '', ['a missing `ε_0`']],
  [13.6057, '', ['a missing 13.6 eV']], [1.22, '', ['the 1.22 for a round opening']], [101325, '', ['atmospheres where pascals belong'], 'units']
]

function decode(a, b) {
  const tol = Math.max(.0015, Math.min(.03, .6 * (Math.pow(10, 1 - a.digits) + Math.pow(10, 1 - b.digits))))
  const x = a.x, y = b.x, r = y / x, size = Math.abs(r), off = (u, v) => Math.abs(u - v) <= tol * Math.abs(v)
  if (Math.abs(r - 1) <= tol / 2 || x === y) return { ok: true }
  const found = []
  const add = (d, fam, name, why) => found.push({ d, fam, name, why })
  if (off(y, -x)) return { fam: 'sign', lead: 'The size is right, but the sign is the wrong way round.', why: ['a direction taken as positive in one step and negative in another'] }
  if (isFinite(size) && size > 0) OUT.forEach(([f, name, why, fam], i) => {
    const d = Math.min(Math.abs(Math.log(size / f)), Math.abs(Math.log(size * f)))
    if (d <= tol) add(d / tol + i / 40, fam || 'number', name, why)
  })
  if (r > 0) {
    const unit = !a.unit || ['K', '°C'].includes(a.unit)
    if (unit && Math.abs(Math.abs(y - x) - 273.15) < .6) add(-1, 'units', '', ['degrees Celsius where kelvin belong'])
    if (x > 0 && x < 1 && Math.abs(x + y - 1) <= tol / 2) add(-.5, 'other', '', ['the other part: `1 - x` where `x` belongs'])
    if (Math.abs(x + y - 100) <= 100 * tol / 4 && x < 100) add(0, 'other', '', ['the other part, out of 100%'])
    if (Math.abs(x + y - 90) <= .6 && (!a.unit || UNIT[a.unit]?.kind === 'angle')) add(-.5, 'trig', '', ['the angle measured from the other line, 90° minus it'])
    if (Math.abs(Math.log(x)) > .05 && off(y, 1 / x)) add(-.4, 'flip', '', ['a fraction turned over'])
    if (Math.abs(Math.log(x)) > .05 && off(y, x * x)) add(.6, 'power', '', ['a square too many'])
    if (Math.abs(Math.log(x)) > .05 && off(y, Math.sqrt(x))) add(.6, 'power', '', ['a square root too many'])
  }
  found.sort((p, q) => p.d - q.d)
  const best = found[0], big = size > 1 ? size : 1 / size, lot = `${sig(big)} times too ${size > 1 ? 'big' : 'small'}`
  const lead = !isFinite(big) ? 'One of these is zero, so there is nothing to compare.'
    : `Yours is ${lot}${r < 0 ? ', with the wrong sign' : ''}${best && best.name ? `, and ${sig(big)} is ${best.name}` : ''}.`
  return { fam: best ? best.fam : 'unknown', lead, big, why: found.slice(0, 3).flatMap(f => f.why).slice(0, 4) }
}

// Something the page can treat like any other pair, or null if these aren't two numbers
function make({ name = '', right, mine }) {
  const a = read(right), b = read(mine)
  if (!a || !b) return null
  const ua = UNIT[a.unit], ub = UNIT[b.unit]
  if (a.unit && b.unit && a.unit !== b.unit) {
    if (!ua || !ub || ua.kind !== ub.kind) throw new M.ReadError('Those two are in different units. Type both in the same one.')
    b.x *= ub.f / ua.f
  }
  const unit = a.unit || b.unit, show = x => sig(x, 4) + (unit ? (unit === '°' ? '' : ' ') + unit : '')
  const label = /^\s*([^=]{1,12}?)\s*=/.exec(right), v = decode(a, b)
  const ast = (x) => ({ t: 'num', v: x, as: show(x) })
  const q = {
    id: 'numbers', title: name || 'Your own', own: true, num: true, v: {}, spec: {}, right, rightAst: ast(a.x), S: [{}], G: [], keys: [], name: '',
    ans: { s: label ? label[1] : '', u: M.ZERO, f: show }, main: [t => `The answer is ${show(t)}.`, u => `It comes out as ${show(u)}.`],
    moments: [{ n: 'The two numbers', set: {}, why: '', here: t => `The answer is ${show(t)}.`, there: u => `It comes out as ${show(u)}.`, s: () => 50 }], start: 0, def: {}
  }
  if (v.ok) return { q, verdict: { ok: true, ast: ast(b.x) } }
  const say = v.why.length ? v.lead : `${v.lead} No common slip gives that. Type the two formulas instead, and it can point to the exact spot.`
  return { q, verdict: { ok: false, ast: ast(b.x), fam: v.fam, say, why: v.why, big: v.big, sure: !!v.why.length, units: null } }
}

const api = { read, decode, make, OUT }
if (node) module.exports = api
else root.Numbers = api
})(typeof self !== 'undefined' ? self : this)
