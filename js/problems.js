// The 24 built-in problems. Each has the right formula, the mistakes people make with it,
// and a few real situations ("moments") where a wrong formula shows itself.
(function (root) {
'use strict'
const M = typeof module !== 'undefined' ? require('./math.js') : root.M

const RAD = Math.PI / 180, C = 299792458, EV = 1.602176634e-19, H = 6.62607015e-34
const HB = H / (2 * Math.PI), KB = 1.380649e-23, GN = 6.6743e-11, ME = 9.1093837e-31
const YEAR = 3.15576e7, EARTH = 5.972e24, RE = 6.371e6

// ---------- numbers people can read ----------

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const minus = s => s.replace('-', '−')
const BROKEN = '\u0000' // stands in for a number that doesn't exist
function sig(x, n = 3) {
  if (!isFinite(x)) return BROKEN
  if (x === 0) return '0'
  const a = Math.abs(x)
  if (a >= 1e6 || a < 1e-3) {
    let e = Math.floor(Math.log10(a)), m = +(a / Math.pow(10, e)).toPrecision(n)
    if (m >= 10) { m /= 10; e++ }
    const pw = [...String(e)].map(c => c === '-' ? '⁻' : SUP[c]).join('')
    return (x < 0 ? '−' : '') + (m === 1 ? '' : m + ' × ') + '10' + pw
  }
  return minus((+x.toPrecision(Math.max(n, a >= 1000 ? Math.floor(Math.log10(a)) : n))).toLocaleString('en-US', { maximumFractionDigits: 6 }))
}
const pickUnit = (x, table) => {
  const a = Math.abs(x)
  for (const [from, size, name] of table) if (a >= from) return `${sig(x / size)} ${name}`
  return null
}
const F = {
  len: x => x === 0 ? '0 m' : pickUnit(x, [[9.46e15, 9.4607e15, 'light years'], [1e12, 1e12, 'billion km'], [1e9, 1e9, 'million km'], [1e3, 1e3, 'km'], [1, 1, 'm'], [.01, .01, 'cm'], [1e-3, 1e-3, 'mm'], [1e-6, 1e-6, 'µm'], [1e-10, 1e-9, 'nm']]) || `${sig(x)} m`,
  time: x => x === 0 ? '0 s' : pickUnit(x, [[YEAR, YEAR, 'years'], [172800, 86400, 'days'], [7200, 3600, 'hours'], [120, 60, 'minutes'], [1, 1, 's'], [1e-3, 1e-3, 'ms'], [1e-6, 1e-6, 'µs'], [1e-10, 1e-9, 'ns']]) || `${sig(x)} s`,
  speed: x => Math.abs(x) > C * 1.0001 ? sig(x / C) === '1' ? 'the speed of light' : `${sig(x / C)} times the speed of light` : Math.abs(x) >= 1000 ? `${sig(x / 1000)} km/s` : `${sig(x)} m/s`,
  c: x => Math.abs(x) < 1e6 ? `${sig(x)} m/s` : Math.abs(x / C - 1) < 1e-9 ? 'c' : `${sig(x / C)}c`,
  ev: x => { const e = x / EV, a = Math.abs(e); return a === 0 ? '0 eV' : a >= 1e6 || a < 1e-6 ? `${sig(e)} eV` : a >= 1e3 ? `${sig(e / 1e3)} keV` : a >= .1 ? `${sig(e)} eV` : `${sig(e * 1e3)} meV` },
  volt: x => `${sig(x)} V`,
  hz: x => `${sig(x)} Hz`,
  thz: x => `${sig(x / 1e12)} THz`,
  kg: x => x >= 1e6 || x < 1e-3 ? `${sig(x)} kg` : `${sig(x)} kg`,
  acc: x => `${sig(x)} m/s²`,
  deg: x => `${sig(x / RAD)}°`,
  ohm: x => Math.abs(x) >= 1000 ? `${sig(x / 1000)} kΩ` : `${sig(x)} Ω`,
  amp: x => Math.abs(x) < 1e-3 ? `${sig(x * 1e6)} µA` : Math.abs(x) < 1 ? `${sig(x * 1e3)} mA` : `${sig(x)} A`,
  farad: x => `${sig(x * 1e6)} µF`,
  kelvin: x => `${sig(x)} K`,
  tesla: x => `${sig(x)} T`,
  newton: x => `${sig(x)} N`,
  gpm: x => `${sig(x * 1e3)} g/m`,
  pct: x => `${sig(x * 100)}%`,
  coul: x => `${sig(x)} C`,
  num: x => sig(x),
  per: x => `${sig(x)} per m`
}

// ---------- shared wording ----------

const times = r => `${sig(r)} times`
const nm = l => `${sig(l * 1e9)} nm`
function colour(l) {
  const n = l * 1e9
  return n < 380 ? (n < 10 ? 'X-ray' : 'ultraviolet') : n < 450 ? 'violet' : n < 485 ? 'blue' : n < 500 ? 'blue-green' : n < 565 ? 'green' : n < 590 ? 'yellow' : n < 625 ? 'orange' : n <= 750 ? 'red' : n < 1e6 ? 'infrared' : 'radio'
}
const seen = l => l >= 380e-9 && l <= 750e-9
const lightName = l => { const c = colour(l); return c === 'X-ray' ? 'X-rays' : c === 'radio' ? 'radio waves' : `${c} light` }
const gap = (u, t) => { // how striking a plain difference in size is, 0 to 60
  if (M.close(u, t, 5e-3)) return u === t ? 0 : 4
  if (u * t < 0) return 72
  if (t === 0 || u === 0) return 58
  return Math.min(60, 22 + 11 * Math.abs(Math.log(u / t)))
}
const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const note = f => { const n = Math.round(69 + 12 * Math.log2(f / 440)); return n < 12 || n > 127 ? '' : NOTES[n % 12] + (Math.floor(n / 12) - 1) }

// ---------- units, as powers of kg, m, s, A, K ----------

const U = {
  one: [0, 0, 0, 0, 0], m: [0, 1, 0, 0, 0], s: [0, 0, 1, 0, 0], kg: [1, 0, 0, 0, 0], K: [0, 0, 0, 0, 1],
  v: [0, 1, -1, 0, 0], a: [0, 1, -2, 0, 0], hz: [0, 0, -1, 0, 0], J: [1, 2, -2, 0, 0], V: [1, 2, -3, -1, 0],
  ohm: [1, 2, -3, -2, 0], F: [-1, -2, 4, 2, 0], T: [1, 0, -2, -1, 0], q: [0, 0, 1, 1, 0], N: [1, 1, -2, 0, 0],
  G: [-1, 3, -2, 0, 0], h: [1, 2, -1, 0, 0], kb: [1, 2, -2, 0, -1], perm: [0, -1, 0, 0, 0], lin: [1, -1, 0, 0, 0]
}

// s: shown name, d: what it is, f: formatter, k: a constant of nature, x: a decoy that shouldn't matter
const gv = { d: 'gravity', min: 1.5, max: 25, def: 9.8, u: U.a, f: F.acc, two: 'Double gravity' }
const constant = (d, def, u, f) => ({ d, def, min: def / 2, max: def * 2, log: true, u, f, k: true })
const angle = (d, def, max = 89, two = 'Go from 30° to 60°') => ({ d, min: 0, max: max * RAD, def: def * RAD, u: U.one, f: F.deg, angle: true, from: 30 * RAD, to: 60 * RAD, two })
const massX = (d, def = 1) => ({ d, min: .1, max: 10, def, u: U.kg, f: F.kg, log: true, x: true, two: 'Double the mass' })

// ---------- physics the pictures and the wording both need ----------

// Where a satellite goes if it is let go sideways at speed v
function orbitFate(v, r, GM, Rp) {
  const e = v * v / 2 - GM / r
  if (!isFinite(v) || e >= -1e-9 * GM / r) return { kind: 'away' }
  const a = -GM / (2 * e), other = 2 * a - r
  if (Math.abs(other - r) < r * 2e-3) return { kind: 'circle', a }
  if (other > r) return { kind: 'out', a, far: other }
  if (other > Rp) return { kind: 'dip', a, low: other }
  const ecc = (r - other) / (r + other)
  const cosE = (1 - Rp / a) / ecc // eccentric anomaly measured from the low point
  const E = Math.acos(Math.max(-1, Math.min(1, cosE)))
  const half = Math.PI - (E - ecc * Math.sin(E))
  return { kind: 'crash', a, when: half * Math.sqrt(a * a * a / GM) }
}
const planetR = m => RE * Math.cbrt(m / EARTH)
const climb = (v, t, R) => v >= t ? Infinity : R * v * v / (t * t - v * v) // how high before it falls back
const partner = (v1, p) => p.m1 * (p.u - v1) / p.m2 // the other trolley, from momentum

// ---------- the problems ----------

const away = x => x === 0 ? 'right at your feet' : x < 0 ? `${F.len(-x)} behind you` : `${F.len(x)} away`
const gains = a => `${sig(Math.abs(a))} m/s every second`
const slide = a => a <= 0 ? 'It stays put. Friction holds it.' : `It speeds up by ${gains(a)}.`
const roll = v => Math.abs(v) < 1e-9 ? 'It stops dead.' : v > 0 ? `It carries on at ${F.speed(v)}.` : `It bounces back at ${F.speed(-v)}.`
const fly = (v, p) => {
  const R = planetR(p.M), f = orbitFate(v, p.r, p.G * p.M, R)
  const at = `At ${F.speed(v)} it `
  if (f.kind === 'away') return at + 'flies off and never comes back.'
  if (f.kind === 'circle') return at + `circles every ${F.time(2 * Math.PI * p.r / v)}.`
  if (f.kind === 'out') return at + `swings out to ${F.len(f.far - R)} before coming back.`
  const giant = p.M > 1e26 // nothing solid to hit
  if (f.kind === 'dip') return at + `dips to ${F.len(f.low - R)} above the ${giant ? 'clouds' : 'ground'} and climbs again.`
  return at + (giant ? `falls in after ${F.time(f.when)}.` : `falls and hits the ground after ${F.time(f.when)}.`)
}
const whole = n => Math.abs(n) >= 100 ? sig(n) : String(Math.round(n)).replace('-', '−')
const atoms = n => n > 0 && n < .5 ? 'almost none' : Math.round(n) === 1 ? '1 atom' : `${n < 0 ? sig(n) : whole(n)} atoms`
const toss = (v, t, p) => {
  if (v <= 0) return "It doesn't even leave the ground."
  if (M.close(v, t, 2e-3)) return `At ${F.speed(v)} it just gets away.`
  if (v < t) return `At ${F.speed(v)} it climbs ${F.len(climb(v, t, p.R))}, stops, and falls back.`
  return `At ${F.speed(v)} it gets away, going ${times(v / t)} faster than it needed to.`
}
const leave = k => k <= 0 ? 'No electrons come out.' : `Electrons leave with up to ${F.ev(k)}.`
const ray = s => Math.abs(s) > 1 ? 'None of it gets through. It all reflects.' : `It carries on at ${F.deg(Math.asin(s))} from the normal.`
const upper = r => { const n = r * 1000; return n < .001 ? 'none' : n > 1e6 ? 'more than a million' : sig(n) }
const each = r => `For every 1,000 atoms in the lower level, ${upper(r)} are in the upper one.`
const work = e => e < 0 ? `It makes no work. It needs ${sig(-100 * e)} J pushed in for every 100 J of heat.` : `At best, ${F.pct(e)} of the heat becomes work.`

const P = [
{
  id: 'thrown-ball', title: 'Thrown ball', area: 'Motion',
  ask: 'You throw a ball at speed {v}, at an angle {th} above flat ground. Gravity is {g}. How far away does it land?',
  ans: { s: 'R', u: U.m, f: F.len },
  v: {
    v: { d: 'launch speed', min: 5, max: 40, def: 20, u: U.v, f: F.speed, two: 'Throw twice as fast' },
    th: angle('launch angle', 40, 90), g: gv
  },
  alias: { u: 'v' },
  right: 'v^2 sin(2θ)/g',
  proof: 'It stays up for `2v sin θ/g` seconds and drifts `v cos θ` metres in each one. Multiply the two, and `2 sin θ cos θ` turns into `sin 2θ`.',
  like: [
    ['v^2 sin(θ)^2/(2g)', "That's how high the ball gets, not how far it goes."],
    ['2v sin(θ)/g', "That's how long it stays in the air, not how far it goes."],
    ['v^2 sin(θ)/g', 'It should be `sin 2θ`, not `sin θ`. The angle matters twice: for how long the ball stays up, and for how fast it drifts.', 'trig'],
    ['2v^2 sin(θ)/g', 'The `cos θ` is missing. Only the sideways part of the speed, `v cos θ`, carries the ball along.', 'missing']
  ],
  slips: ['v^2 sin(θ)/g', 'v^2 cos(2θ)/g', 'v^2 sin(2θ) g', 'v sin(2θ)/g', 'v^2 sin^2 θ/(2g)', 'v^2 sin θ cos θ/g'],
  main: [t => `It lands ${away(t)}.`, u => `It lands ${away(u)}.`],
  moments: [
    { n: 'Straight up', by: 'edge', go: 'throw it straight up, with `θ` at 90°', set: { v: 20, th: 90 * RAD }, zero: true,
      here: () => 'It comes straight back down to your hand.',
      there: u => `It lands ${away(u)}.`, s: u => 92,
      why: 'Nothing pushes the ball sideways, so straight up has to mean straight back down.' },
    { n: 'A steep throw', by: 'known', go: 'a steep throw lands nearer than one at 45°', set: { v: 20, th: 60 * RAD },
      here: t => `It lands ${F.len(t)} in front of you.`,
      there: u => `It lands ${u < 0 ? F.len(-u) + ' behind you' : F.len(u) + ' in front of you'}.`,
      s: (u, t) => u < 0 ? 96 : gap(u, t) - 6,
      why: 'A ball thrown forwards keeps moving forwards until it lands.' },
    { n: '30° against 60°', by: 'equal', go: 'throw at 30°, then at 60°; they have to land together', set: { v: 20, th: 30 * RAD }, pair: { th: 60 * RAD },
      here: t => `Both throws land in the same spot, ${F.len(t)} away.`,
      there: (u, t, p, f) => { const b = f({ th: 60 * RAD }); return M.close(b, u, 1e-3) ? `Both throws land ${away(u)}.` : `The 60° throw lands ${F.len(Math.abs(b - u))} ${b > u ? 'further' : 'shorter'}.` },
      s: (u, t, p, f) => M.close(f({ th: 60 * RAD }), u, 1e-3) ? gap(u, t) - 8 : 66,
      why: 'A low throw drifts fast but lands soon. A high throw drifts slowly but stays up longer. The two effects cancel exactly.' },
    { n: 'On the Moon', by: 'trend', go: 'make gravity weaker; it has to go further', set: { v: 20, th: 45 * RAD, g: 1.62 },
      here: t => `It goes ${F.len(t)}, six times as far as on Earth.`,
      there: (u, t, p, f) => { const r = u / f({ g: 9.8 }); return M.close(r, 1, 1e-3) ? `It goes ${F.len(u)}, the same as on Earth.` : r < 1 && r > 0 ? `It goes only ${F.len(u)}, shorter than on Earth.` : `It lands ${away(u)}.` },
      s: (u, t, p, f) => { const r = u / f({ g: 9.8 }); return r > 0 && r < .99 ? 88 : M.close(r, 1, 1e-3) ? 80 : gap(u, t) - 6 },
      why: 'Weak gravity keeps the ball up for longer, so it has to travel further.' },
    { n: 'An everyday throw', by: 'known', go: 'put in a throw you have made yourself', set: {}, s: gap,
      why: 'You can check this one yourself with a ball, a phone camera and a tape measure.' }
  ]
},
{
  id: 'pendulum', title: 'Pendulum', area: 'Motion',
  ask: 'A weight of mass {m} swings gently on a string of length {L}. Gravity is {g}. How long does one full swing take, there and back?',
  ans: { s: 'T', u: U.s, f: F.time },
  v: {
    L: { d: 'string length', min: .1, max: 4, def: 1, u: U.m, f: F.len, two: 'Double the string' },
    g: gv, m: massX('mass of the weight')
  },
  right: '2π√(L/g)',
  proof: 'Near the bottom, gravity pulls the weight back with an acceleration of `(g/L) x`. That makes `ω^2 = g/L`, and one swing takes `2π/ω`.',
  like: [
    ['√(g/L)/(2π)', "That's how many swings happen each second, the frequency. The question asks for the time of one."],
    ['√(g/L)', "That's `ω`, the angular frequency. One swing takes `2π/ω`."],
    ['√(L/g)', 'The `2π` is missing. `√(L/g)` is the time for one radian of the cycle, not for the whole swing.', 'number']
  ],
  slips: ['2π√(g/L)', '√(L/g)', '2π√(Lg)', '2πL/g', '2π√(mL/g)', 'π√(L/g)'],
  main: [t => `One full swing takes ${F.time(t)}.`, u => `One full swing takes ${F.time(u)}.`],
  below: [u => `One swing takes ${F.time(u)}, so it ends before it starts.`, 'Every swing takes some time, however short.'],
  moments: [
    { n: 'On the Moon', by: 'trend', go: 'make gravity weaker; the swing has to slow down', set: { L: 1, g: 1.62 },
      here: (t, p, g) => `It swings slower: ${F.time(t)} instead of ${F.time(g({ g: 9.8 }))}.`,
      there: (u, t, p, f) => { const e = f({ g: 9.8 }), r = u / e; return M.close(r, 1, 1e-3) ? `Nothing changes: still ${F.time(u)}.` : `It swings ${r < 1 ? 'faster' : 'slower'}: ${F.time(u)} instead of ${F.time(e)}.` },
      s: (u, t, p, f) => { const r = u / f({ g: 9.8 }); return r < .99 ? 91 : M.close(r, 1, 1e-3) ? 80 : gap(u, t) },
      why: 'Gravity is what brings the weight back. Make it weaker and the weight takes longer to return.' },
    { n: 'A longer string', by: 'trend', go: 'make the string longer; the swing has to slow down', set: { L: 4 },
      here: t => `Four times the string, twice the time: ${F.time(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ L: 1 }); return r < .99 ? `The longer pendulum swings faster: ${F.time(u)}.` : M.close(r, 1, 1e-3) ? `The length makes no difference: ${F.time(u)}.` : `Four times the string, ${times(r)} the time: ${F.time(u)}.` },
      s: (u, t, p, f) => { const r = u / f({ L: 1 }); return r < .99 ? 87 : M.close(r, 1, 1e-3) ? 80 : M.close(r, 2, .01) ? gap(u, t) - 6 : 56 },
      why: 'A longer string gives the weight a longer way back, with the same pull to bring it.' },
    { n: 'A heavier weight', by: 'trend', go: 'make the weight heavier; nothing may change', set: { m: 5 },
      here: t => `It keeps exactly the same time: ${F.time(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ m: 1 }); return M.close(r, 1, 1e-3) ? `One full swing takes ${F.time(u)}, heavy or light.` : `The heavier weight swings ${r < 1 ? 'faster' : 'slower'}: ${F.time(u)}.` },
      s: (u, t, p, f) => M.close(u / f({ m: 1 }), 1, 1e-3) ? gap(u, t) - 12 : 89,
      why: 'Gravity pulls a heavy weight harder, but it is also harder to move, by exactly the same amount.' },
    { n: 'A one-metre string', by: 'known', go: 'a one-metre pendulum takes about two seconds', num: true, set: {}, s: gap,
      why: 'Try it: tie a key to a metre of string and time ten swings. You should get about 20 seconds.' }
  ]
},
{
  id: 'sliding-block', title: 'Sliding block', area: 'Motion',
  ask: 'A block of mass {m} slides down a ramp tilted at {th}. The friction coefficient is {mu} and gravity is {g}. What is its acceleration down the ramp?',
  ans: { s: 'a', u: U.a, f: F.acc },
  v: {
    th: angle('tilt of the ramp', 35, 88),
    mu: { d: 'friction coefficient', min: 0, max: .8, def: .2, u: U.one, f: F.num, two: 'Double the friction' },
    g: gv, m: massX('mass of the block')
  },
  right: 'g(sin θ - μ cos θ)',
  proof: 'Along the ramp, gravity pulls with `m g sin θ`. Friction drags back with `μ N`, and `N = m g cos θ`. Divide what is left by `m`.',
  like: [
    ['g sin θ', "That's a ramp with no friction. The drag `μ g cos θ` still has to come off.", 'missing'],
    ['g(sin θ + μ cos θ)', 'It should be minus `μ cos θ`. Plus is for a block sliding up the ramp, where friction and gravity pull the same way.', 'sign'],
    ['g(cos θ - μ sin θ)', 'Sine and cosine have traded places. Gravity along the ramp is `g sin θ`, which is zero on a flat floor.', 'trig'],
    ['g(sin θ - μ)', 'Friction depends on how hard the block presses on the ramp, so the `μ` needs a `cos θ`.', 'missing']
  ],
  slips: ['g(cos θ - μ sin θ)', 'g(sin θ + μ cos θ)', 'g(sin θ - μ)', 'mg(sin θ - μ cos θ)', 'g sin θ - μ cos θ', 'g sin θ'],
  main: [slide, slide],
  moments: [
    { n: 'A flat floor', by: 'edge', go: 'lay the ramp flat, `θ = 0`', set: { th: 0, mu: .2 }, agree: (u, t) => u <= 1e-9,
      here: () => 'It stays exactly where you put it.',
      there: u => `It sets off by itself, gaining ${gains(u)}.`, s: () => 94,
      why: 'Gravity pulls straight down. With no slope, nothing is pulling the block along.' },
    { n: 'Sandpaper', by: 'trend', go: 'make it rougher; the block has to slow down', set: { th: 35 * RAD, mu: .5 },
      here: (t, p, g) => `The rough ramp holds it back: ${F.acc(t)} instead of ${F.acc(g({ mu: 0 }))}.`,
      there: (u, t, p, f) => { const e = f({ mu: 0 }); return u > e + 1e-9 && u > 0 ? `The rough ramp speeds it up: ${F.acc(u)} instead of ${F.acc(e)}.` : M.close(u, e, 1e-6) ? `The rough ramp makes no difference: ${F.acc(u)}.` : u <= 0 && e <= 0 ? 'It doesn’t move, on a rough ramp or a smooth one.' : slide(u) },
      s: (u, t, p, f) => { const e = f({ mu: 0 }); return u > e + 1e-9 ? 91 : M.close(u, e, 1e-6) ? 82 : gap(u, t) - 4 },
      why: 'Friction always drags against the motion. It can never help the block along.' },
    { n: 'Almost a cliff', by: 'edge', go: 'tip the ramp almost upright; it has to fall almost freely', set: { th: 85 * RAD, mu: .8 },
      here: t => `Rough as it is, it drops nearly as fast as a falling stone: ${F.acc(t)}.`,
      there: u => u <= 0 ? 'It hangs there without moving.' : u > 9.81 ? `It falls faster than a dropped stone: ${F.acc(u)}.` : u < 5 ? `It only creeps down: ${F.acc(u)}.` : `It speeds up at ${F.acc(u)}.`,
      s: (u, t) => u <= 0 ? 88 : u > 9.81 ? 86 : u < 5 ? 84 : gap(u, t) - 4,
      why: 'On a near-vertical ramp the block hardly presses on the surface, so even a rough one can’t hold it back much.' },
    { n: 'A heavier block', by: 'trend', go: 'make the block heavier; nothing may change', set: { m: 5 },
      here: t => `Heavy or light, it speeds up the same: ${F.acc(t)}.`,
      there: (u, t, p, f) => M.close(u, f({ m: 1 }), 1e-3) ? slide(u) : `The heavier block goes ${times(u / f({ m: 1 }))} as hard: ${F.acc(u)}.`,
      s: (u, t, p, f) => M.close(u, f({ m: 1 }), 1e-3) ? gap(u, t) - 10 : 88,
      why: 'Both gravity and friction grow with mass, and so does the effort to move the block. The mass cancels.' },
    { n: 'An ordinary ramp', by: 'known', go: 'put in an ordinary ramp; it can’t beat free fall', set: {}, s: gap, why: 'At 35° with a little friction, a block should gain about 4 m/s every second.' }
  ]
},
{
  id: 'two-weights', title: 'Two weights on a pulley', area: 'Motion',
  ask: 'Weights {m1} and {m2} hang on either side of a smooth pulley. Gravity is {g}. You let go. What is the downward acceleration of {m1}?',
  ans: { s: 'a', u: U.a, f: F.acc },
  v: {
    m1: { d: 'first weight', min: .5, max: 10, def: 3, u: U.kg, f: F.kg, two: 'Double m₁' },
    m2: { d: 'second weight', min: .5, max: 10, def: 2, u: U.kg, f: F.kg, two: 'Double m₂' },
    g: gv
  },
  ok: p => Math.abs(p.m1 - p.m2) > .05,
  right: 'g(m1 - m2)/(m1 + m2)',
  proof: 'The pull left over is `(m1 - m2) g`, and it has to move both weights at once, `m1 + m2`.',
  like: [
    ['2 m1 m2 g/(m1+m2)', "That's the tension in the string, not the acceleration."],
    ['g(m1-m2)/m1', 'The leftover pull has to move both weights, so divide by `m1 + m2`, not just `m1`.', 'missing'],
    ['g(m1-m2)/m2', 'The leftover pull has to move both weights, so divide by `m1 + m2`, not just `m2`.', 'missing']
  ],
  slips: ['g(m1+m2)/(m1-m2)', 'g(m2-m1)/(m1+m2)', 'g m1/(m1+m2)', 'g(m1-m2)/m1', '(m1-m2)g', '2m1 m2 g/(m1+m2)'],
  main: [
    t => Math.abs(t) < 1e-9 ? 'Nothing moves.' : `The first weight ${t > 0 ? 'sinks' : 'rises'}, gaining ${gains(t)}.`,
    u => Math.abs(u) < 1e-9 ? 'Nothing moves.' : `The first weight ${u > 0 ? 'sinks' : 'rises'}, gaining ${gains(u)}.`
  ],
  moments: [
    { n: 'Equal weights', by: 'equal', go: 'make the two weights equal; nothing may move', set: { m1: 3, m2: 3 }, zero: true,
      here: () => 'Nothing moves. They balance.',
      there: u => `One side ${u > 0 ? 'sinks' : 'rises'} anyway, gaining ${gains(u)}.`, s: () => 93,
      why: 'Equal weights pull equally hard, so nothing is left over to move them.' },
    { n: 'The lighter side', by: 'equal', go: 'swap the two weights; it has to move the other way', set: { m1: 2, m2: 4 },
      here: () => 'The lighter side goes up.',
      there: u => u > 0 ? `The lighter side goes down and lifts the heavier one.` : `The lighter side goes up, gaining ${gains(u)}.`,
      s: (u, t) => u > 0 ? 92 : gap(u, t) - 5,
      why: 'The heavier side has the stronger pull, so it has to be the one that sinks.' },
    { n: 'Barely any counterweight', by: 'edge', go: 'let `m2` shrink to nothing; `m1` has to fall freely', set: { m1: 10, m2: .2 },
      here: t => `It falls almost freely: ${F.acc(t)}.`,
      there: u => u > 9.81 ? `It falls faster than free fall: ${F.acc(u)}.` : u < 0 ? `It shoots upwards: ${F.acc(-u)}.` : `It falls at ${F.acc(u)}.`,
      s: (u, t) => u > 9.81 ? 88 : u < 0 ? 94 : gap(u, t) - 4,
      why: 'Gravity alone gives 9.8 m/s². A weight on the other side can only slow that down.' },
    { n: '3 kg against 2 kg', by: 'known', go: 'put in 3 kg against 2 kg; it has to be a gentle fall', set: {}, s: gap, why: 'With weights this close, the drop is gentle: about a fifth of free fall.' }
  ]
},
{
  id: 'bouncing-trolleys', title: 'Bouncing trolleys', area: 'Motion',
  ask: 'A trolley of mass {m1} rolls at speed {u} into a trolley of mass {m2} that is standing still. They bounce without losing any energy. What is the first trolley’s velocity afterwards?',
  ans: { s: 'v1', u: U.v, f: F.speed },
  v: {
    m1: { d: 'moving trolley', min: .5, max: 1000, def: 2, log: true, u: U.kg, f: F.kg, two: 'Double m₁' },
    m2: { d: 'standing trolley', min: .5, max: 1000, def: 4, log: true, u: U.kg, f: F.kg, two: 'Double m₂' },
    u: { d: 'speed before', min: 1, max: 10, def: 5, u: U.v, f: F.speed, two: 'Roll in twice as fast' }
  },
  alias: { u1: 'u' },
  ok: p => Math.abs(Math.log(p.m1 / p.m2)) > .02,
  right: 'u(m1 - m2)/(m1 + m2)',
  proof: 'Momentum says `m1(u - v1) = m2 v2`. Energy then leaves only `u + v1 = v2`. Put the second into the first and solve for `v1`.',
  like: [
    ['2 m1 u/(m1+m2)', "That's the other trolley's velocity."],
    ['m1 u/(m1+m2)', "That's the speed if they stick together instead of bouncing."]
  ],
  slips: ['u(m1+m2)/(m1-m2)', 'u(m2-m1)/(m1+m2)', 'm1 u/(m1+m2)', '2m1 u/(m1+m2)', 'u(m1-m2)/m1', 'm1 u/m2'],
  main: [roll, roll],
  moments: [
    { n: 'Equal trolleys', by: 'equal', go: 'make the two masses equal; the first one has to stop dead', set: { m1: 3, m2: 3, u: 5 }, zero: true,
      here: () => 'The first stops dead. The second leaves with all its speed.',
      there: (u, t, p) => { const w = partner(u, p); return u < 0 ? `The first bounces back at ${F.speed(-u)}.` : M.close(u, w, 1e-3) ? `They stick together and roll on at ${F.speed(u)}.` : u > w ? 'The first drives straight through the second.' : `The first keeps rolling at ${F.speed(u)}.` },
      s: (u, t, p) => u > partner(u, p) * 1.001 ? 95 : 84,
      why: 'Between equal masses, a perfect bounce simply swaps the two speeds.' },
    { n: 'Into a wall', by: 'edge', go: 'make `m2` huge; it has to bounce straight back', set: { m1: 1, m2: 1000, u: 5 },
      here: () => 'It bounces back as fast as it came.',
      there: u => u > .01 ? `It goes straight through the wall at ${F.speed(u)}.` : u > -.01 ? 'It stops at the wall and stays there.' : `It bounces back at ${F.speed(-u)}.`,
      s: (u, t) => u > .01 ? 96 : u > -.01 ? 86 : u < t * 1.01 ? 88 : gap(u, t),
      why: 'A wall that big hardly moves, so it can take almost none of the energy. All of it comes back.' },
    { n: 'Count the energy', by: 'bound', go: 'add up the energy before and after', set: {},
      here: (t, p) => `${sig(p.m1 * p.u * p.u / 2)} J goes in and ${sig(p.m1 * p.u * p.u / 2)} J comes out.`,
      there: (u, t, p) => { const a = p.m1 * p.u * p.u / 2, w = partner(u, p), b = (p.m1 * u * u + p.m2 * w * w) / 2; return M.close(a, b, 1e-3) ? `${sig(a)} J goes in and ${sig(b)} J comes out, but the speeds are wrong.` : b > a ? `${sig(a)} J goes in and ${sig(b)} J comes out.` : `${sig(a)} J goes in and only ${sig(b)} J comes out.` },
      s: (u, t, p) => { const w = partner(u, p), r = (p.m1 * u * u + p.m2 * w * w) / (p.m1 * p.u * p.u); return r > 1.01 ? 83 : r < .99 ? 64 : 50 },
      why: 'A perfect bounce can pass energy from one trolley to the other. It can’t make any, and it can’t lose any.' },
    { n: 'A truck hits a ball', by: 'edge', go: 'make `m1` huge; it should hardly notice', set: { m1: 1000, m2: 1, u: 5 },
      here: () => 'The truck barely notices.',
      there: (u, t) => Math.abs(u) < .05 ? 'The ball stops the truck dead.' : u < 0 ? `The ball throws the truck back at ${F.speed(-u)}.` : `The truck carries on at ${F.speed(u)}.`,
      s: (u, t) => u < -.05 ? 94 : Math.abs(u) < .05 ? 90 : gap(u, t) - 4,
      why: 'Something a thousand times lighter can’t change the truck’s speed by much.' }
  ]
},
{
  id: 'satellite', start: 0, title: 'Satellite', area: 'Gravity',
  ask: 'A satellite of mass {m} circles a planet of mass {M}, at distance {r} from its centre. The gravitational constant is {G}. What speed keeps it there?',
  ans: { s: 'v', u: U.v, f: F.speed },
  launch: true,
  v: {
    G: constant('gravitational constant', GN, U.G, sig),
    M: { d: 'mass of the planet', min: 1e23, max: 2e27, def: EARTH, log: true, u: U.kg, f: F.kg, two: 'Double the planet’s mass' },
    r: { d: 'distance from the centre', min: 6.6e6, max: 4e8, def: 6.78e6, log: true, u: U.m, f: F.len, two: 'Double the distance' },
    m: massX('mass of the satellite', 1)
  },
  tame: p => ({ r: Math.max(p.r, 1.03 * planetR(p.M)) }), // keep it outside the planet
  right: '√(GM/r)',
  proof: 'Gravity, `G M m/r^2`, has to supply exactly the pull that a circle needs, `m v^2/r`. The satellite’s own mass cancels.',
  like: [
    ['√(2GM/r)', "That's the speed to leave for good. To stay in a circle you need `√2` times less."],
    ['GM/r^2', "That's how strong gravity is out there, an acceleration. Set it equal to `v^2/r`."]
  ],
  slips: ['√(2GM/r)', 'GM/r', '√(GM/r^2)', '√(GM/(2r))', '√(GMr)', '√(GMm/r)'],
  claim: (u, p) => `It needs ${F.speed(u)}, so one lap takes ${F.time(2 * Math.PI * p.r / u)}.`,
  main: [(t, p) => fly(t, p), (u, t, p) => fly(u, p)],
  below: [(u, t) => `It ${M.close(-u, t, 1e-3) ? 'goes round' : 'sets off'} the other way, at ${F.speed(-u)}.`, 'A speed says how fast, not which way, so it can’t be below zero.'],
  moments: [
    { n: 'Low Earth orbit', by: 'known', go: 'the space station goes round in about 90 minutes', num: true, set: { M: EARTH, r: 6.78e6 },
      here: (t, p) => fly(t, p), there: (u, t, p) => fly(u, p),
      s: (u, t, p) => { const k = orbitFate(u, p.r, p.G * p.M, planetR(p.M)).kind; return k === 'crash' ? 92 : k === 'away' ? 88 : k === 'circle' ? 0 : 60 },
      why: 'An orbit is falling and missing. Too slow and the ground gets in the way. Too fast and the satellite gets away.' },
    { n: 'As far as the Moon', by: 'known', go: 'the Moon takes about a month', num: true, set: { M: EARTH, r: 3.844e8 },
      here: t => `Further out, it can go slower: ${F.speed(t)}.`,
      there: (u, t, p, f) => u > f({ r: 6.78e6 }) * 1.001 ? `Further out, it has to go faster: ${F.speed(u)}.` : fly(u, p),
      s: (u, t, p, f) => u > f({ r: 6.78e6 }) * 1.001 ? 87 : orbitFate(u, p.r, p.G * p.M, planetR(p.M)).kind === 'circle' ? 0 : 70,
      why: 'Gravity is weaker out there, so a slow satellite already falls gently enough to keep missing.' },
    { n: 'Around Jupiter', by: 'known', go: 'its moon Io goes round in under two days', num: true, set: { M: 1.898e27, r: 4.217e8 },
      here: t => `At ${F.speed(t)}, the moon Io circles every 42 hours.`,
      there: (u, t, p) => fly(u, p).replace(/ it /, ' Io '),
      s: (u, t) => gap(u, t) - 2,
      why: 'Io has been watched since 1610, and it keeps this time exactly.' },
    { n: 'A heavier satellite', by: 'trend', go: 'make the satellite heavier; nothing may change', set: { m: 10, M: EARTH, r: 6.78e6 },
      here: t => `Same speed, whatever it weighs: ${F.speed(t)}.`,
      there: (u, t, p, f) => M.close(u, f({ m: 1 }), 1e-3) ? fly(u, p) : `The heavier one needs ${times(u / f({ m: 1 }))} the speed.`,
      s: (u, t, p, f) => M.close(u, f({ m: 1 }), 1e-3) ? gap(u, t) - 12 : 90,
      why: 'An astronaut and a space station float side by side. If mass mattered, they would drift apart.' }
  ]
},
{
  id: 'escape-speed', start: 0, title: 'Escape speed', area: 'Gravity',
  ask: 'You throw something of mass {m} from the surface of a planet of mass {M} and radius {R}. The gravitational constant is {G}. How fast must it go so that it never comes back?',
  ans: { s: 'v', u: U.v, f: F.speed },
  launch: true,
  v: {
    G: constant('gravitational constant', GN, U.G, sig),
    M: { d: 'mass of the planet', min: 1e22, max: 2e27, def: EARTH, log: true, u: U.kg, f: F.kg, two: 'Double the planet’s mass' },
    R: { d: 'radius of the planet', min: 1e6, max: 8e7, def: RE, log: true, u: U.m, f: F.len, two: 'Double the radius' },
    m: massX('mass of the thing you throw')
  },
  derive: p => ({ g: p.G * p.M / (p.R * p.R) }),
  also: { g: { d: 'gravity at the surface', u: U.a } },
  right: '√(2GM/R)',
  proof: 'It must start with enough energy to climb all the way out: `1/2 m v^2 = G M m/R`. The mass cancels.',
  like: [
    ['√(GM/R)', "That's the speed to circle just above the ground. Getting away takes √2 times more."],
    ['√(gR)', "That's the speed to circle just above the ground. Getting away takes √2 times more."],
    ['GM/R^2', "That's `g`, the strength of gravity at the surface."]
  ],
  slips: ['√(GM/R)', '2GM/R', '√(2GM/R^2)', '√(2GMR)', '√(GM/(2R))', '√(2GMm/R)'],
  claim: u => `It takes ${F.speed(u)} to get away.`,
  main: [(t, p) => toss(t, t, p), (u, t, p) => toss(u, t, p)],
  below: [() => 'It doesn’t even leave the ground.', 'A speed can’t be below zero. Standing still is as slow as it gets.'],
  moments: [
    { n: 'Leaving Earth', by: 'known', go: 'rockets leave Earth at about 11 km/s', num: true, set: { M: EARTH, R: RE },
      here: t => `At ${F.speed(t)} it just gets away.`,
      there: (u, t, p) => toss(u, t, p),
      s: (u, t) => u < t * .998 ? 90 : u > C ? 86 : 62,
      why: 'Every kilogram has to pay for the whole climb out of Earth’s gravity at the start. Pay less and it comes back.' },
    { n: 'Leaving the Moon', by: 'known', go: 'the Moon is far easier to leave', set: { M: 7.346e22, R: 1.737e6 },
      here: t => `It takes only ${F.speed(t)}.`,
      there: (u, t, p) => toss(u, t, p), s: (u, t) => gap(u, t) + 2,
      why: 'The Moon has 81 times less mass than Earth, so there is far less gravity to climb out of. A small lander was enough to lift the Apollo crews off it.' },
    { n: 'On a small asteroid', by: 'edge', go: 'shrink the planet to a rock; you have to be able to jump off', set: { M: 1.09e13, R: 1000 },
      here: t => `A gentle jump is enough: ${F.speed(t)}.`,
      there: (u, t, p) => u > 5 ? `You'd need ${F.speed(u)} to get off a rock one kilometre in radius.` : u < t * .99 ? `A hop at ${F.speed(u)} brings you back down.` : toss(u, t, p),
      s: (u, t) => u > 5 ? 74 : gap(u, t),
      why: 'A rock that small has almost no gravity, so almost any speed should do.' },
    { n: 'A heavier thing', by: 'trend', go: 'throw something heavier; nothing may change', set: { m: 10 },
      here: t => `A pebble or a rocket, the speed is the same: ${F.speed(t)}.`,
      there: (u, t, p, f) => M.close(u, f({ m: 1 }), 1e-3) ? toss(u, t, p) : `The heavier one needs ${times(u / f({ m: 1 }))} the speed.`,
      s: (u, t, p, f) => M.close(u, f({ m: 1 }), 1e-3) ? gap(u, t) - 12 : 89,
      why: 'Twice the mass needs twice the energy, but at the same speed it already has twice the energy.' }
  ]
},
{
  id: 'moving-clock', start: 0, title: 'Moving clock', area: 'Relativity', gate: [2009, 2014],
  ask: 'A spaceship flies past at speed {v}. Its own clock ticks off a time {tau}. Light travels at {c}. How much time passes on Earth meanwhile?',
  ans: { s: 't', u: U.s, f: F.time },
  v: {
    tau: { d: 'time on the ship', min: 1, max: 1e9, def: 10 * YEAR, log: true, u: U.s, f: F.time, two: 'Double the trip' },
    v: { d: 'speed of the ship', min: 0, max: .999 * C, def: .8 * C, u: U.v, f: F.c, from: .4 * C, to: .8 * C, two: 'Go from 0.4c to 0.8c' },
    c: constant('speed of light', C, U.v, F.speed)
  },
  alias: { t0: 'tau', T0: 'tau' },
  derive: p => ({ be: p.v / p.c, ga: 1 / Math.sqrt(1 - p.v * p.v / (p.c * p.c)) }),
  also: { be: { d: 'v / c', u: U.one }, ga: { d: '1 / √(1 − v²/c²)', u: U.one } },
  ok: p => p.v < .995 * p.c,
  right: 'τ/√(1 - v^2/c^2)',
  proof: 'Seen from Earth, light inside the moving clock has a longer, slanted path at the same speed `c`. So each tick takes longer.',
  like: [
    ['τ/√(1 - v/c)', 'The speeds should be squared: `v^2/c^2`, not `v/c`.', 'power'],
    ['τ√(1 - v^2/c^2)', 'The factor is right but used backwards. This says the moving clock runs fast, and moving clocks run slow.', 'flip'],
    ['τ/(1 - v^2/c^2)', 'The square root is missing.', 'power']
  ],
  slips: ['τ√(1 - v^2/c^2)', 'τ/√(1 + v^2/c^2)', 'τ/√(1 - v/c)', 'τ/(1 - v^2/c^2)', 'τ/√(v^2/c^2 - 1)', 'τ(1 - v^2/c^2)'],
  main: [(t, p) => `While the ship counts ${F.time(p.tau)}, Earth counts ${F.time(t)}.`, (u, t, p) => `While the ship counts ${F.time(p.tau)}, Earth counts ${F.time(u)}.`],
  below: [(u, t, p) => p.tau < 1e-3 ? 'They die before they are made.' : `On Earth the clock runs backwards, to ${F.time(u)}.`, 'Time can slow down, but it never runs backwards.'],
  moments: [
    { n: 'The twins', by: 'edge', go: 'go almost as fast as light; the traveller has to age less', set: { v: .98 * C, tau: 10 * YEAR },
      here: t => `You fly for 10 years. Your twin on Earth ages ${F.time(t)}.`,
      there: (u, t, p) => `You fly for 10 years. Your twin on Earth ages ${u < p.tau ? 'only ' : ''}${F.time(u)}.`,
      s: (u, t, p) => u < p.tau ? 93 : gap(u, t) + 8,
      why: 'From Earth, the light in your clock has further to go between ticks. Your clock is the slow one, so you come back younger.' },
    { n: 'A parked ship', by: 'edge', go: 'stop the ship, `v = 0`; both clocks have to agree', set: { v: 0, tau: 3600 },
      here: () => 'Parked next to you, the two clocks agree.',
      there: (u, t, p) => `Parked next to you, one hour on the ship is ${F.time(u)} on Earth.`, s: () => 91,
      why: 'With no motion there is nothing to stretch time. Put `v = 0` into any formula for this and `t = τ` has to come out.' },
    { n: 'Muons from the sky', by: 'known', go: 'muons made high up do reach the ground', set: { v: .998 * C, tau: 2.197e-6 },
      here: (t, p) => `They live long enough to fall ${F.len(t * p.v)}, and reach the ground.`,
      there: (u, t, p) => u * p.v < 8000 ? `They die after ${F.len(u * p.v)}, high up in the air.` : `They live long enough to fall ${F.len(u * p.v)}.`,
      s: (u, t, p) => u * p.v < 8000 ? 86 : gap(u, t),
      why: 'Muons are made about 10 km up and last 2.2 µs. Detectors on the ground count them all day, so their clocks must run slow.' },
    { n: 'A ten-hour flight', by: 'edge', go: 'fly for ten hours; the clocks may only drift by billionths of a second', sees: (u, t, p) => !(Math.abs(u - p.tau) < 1e-6), set: { v: 250, tau: 36000 }, tiny: true,
      here: (t, p) => `Speed alone makes your watch fall behind by ${F.time(Math.max(0, t - p.tau))}.`,
      there: (u, t, p) => Math.abs(u - p.tau) < 1e-10 ? 'Your watch agrees perfectly.' : `Your watch ${u > p.tau ? 'falls behind' : 'runs ahead'} by ${F.time(Math.abs(u - p.tau))}.`,
      s: (u, t, p) => M.close(u - p.tau, t - p.tau, .02) ? 0 : 44,
      why: 'In 1971, atomic clocks were flown around the world to check. The shifts were billionths of a second. Height adds a shift of its own.' }
  ]
},
{
  id: 'fast-probe', start: 1, title: 'Adding fast speeds', area: 'Relativity',
  ask: 'A ship passes you at speed {v}. It fires a probe straight ahead at speed {u}, measured on the ship. Light travels at {c}. How fast does the probe pass you?',
  ans: { s: 'w', u: U.v, f: F.c },
  v: {
    u: { d: 'probe, seen from the ship', min: 0, max: C, def: .6 * C, u: U.v, f: F.c, from: .4 * C, to: .8 * C, two: 'Fire it at 0.8c, not 0.4c' },
    v: { d: 'speed of the ship', min: 0, max: .999 * C, def: .7 * C, u: U.v, f: F.c, from: .4 * C, to: .8 * C, two: 'Fly at 0.8c, not 0.4c' },
    c: constant('speed of light', C, U.v, F.speed)
  },
  ok: p => p.u <= p.c && p.v <= p.c,
  right: '(u + v)/(1 + u v/c^2)',
  proof: 'You and the ship disagree about lengths and times, so speeds can’t simply add. The `1 + u v/c^2` keeps every total at `c` or below.',
  like: [
    ['u + v', 'Plain adding works for trains, but not near the speed of light. It still needs dividing by `1 + u v/c^2`.', 'missing'],
    ['(u - v)/(1 - u v/c^2)', "That's for a probe fired backwards, against the motion of the ship.", 'sign']
  ],
  slips: ['u + v', '(u + v)/(1 - u v/c^2)', '(u - v)/(1 - u v/c^2)', '(u + v)/√(1 + u v/c^2)', '(u + v)/(1 + u v/c)', '(u + v)/(1 + u^2 v^2/c^4)'],
  main: [t => `It passes you at ${F.c(t)}.`, u => u < 0 ? `It flies backwards past you at ${F.c(-u)}.` : `It passes you at ${F.c(u)}.`],
  moments: [
    { n: 'Switch on the headlights', by: 'bound', go: 'fire a beam of light; nothing may pass `c`', set: { u: C, v: .5 * C },
      here: () => 'The light still passes you at exactly c.',
      there: u => u < 0 ? 'The light goes backwards.' : `The light passes you at ${F.c(u)}.`,
      s: u => u < 0 ? 97 : u > C ? 96 : 88,
      why: 'However fast the lamp is moving, every experiment finds the same speed for its light.' },
    { n: 'Fast ship, fast probe', by: 'bound', go: 'add two huge speeds; the total may not pass `c`', set: { u: .8 * C, v: .8 * C },
      here: t => `It passes you at ${F.c(t)}, still slower than light.`,
      there: u => Math.abs(u) < 1 ? 'It hangs still in front of you.' : u < 0 ? `It flies backwards past you at ${F.c(-u)}.` : u > C ? `It passes you at ${F.c(u)}, outrunning its own light.` : `It passes you at ${F.c(u)}.`,
      s: (u, t) => Math.abs(u) < 1 ? 90 : u > C ? 92 : gap(u, t),
      why: 'Nothing you build and fire can overtake light, however many ships you stack.' },
    { n: 'On a train', by: 'edge', go: 'go slowly; the speeds have to simply add', set: { u: 10, v: 30 }, agree: (u, t) => M.close(u, t, 1e-4),
      here: () => 'It passes you at 40 m/s, as you would expect.',
      there: u => u < 0 ? `It flies backwards at ${F.c(-u)}.` : `It passes you at ${F.c(u)}.`, s: (u, t) => M.close(u, t, 1e-6) ? 0 : 74,
      why: 'At everyday speeds, plain adding works. The right formula has to turn into it.' },
    { n: 'A parked ship', by: 'edge', go: 'stop the ship, `v = 0`; nothing may change', set: { u: .6 * C, v: 0 },
      here: () => 'Fired from a parked ship, it simply goes 0.6c.',
      there: u => u < 0 ? `Fired from a parked ship, it goes backwards at ${F.c(-u)}.` : `Fired from a parked ship, it goes ${F.c(u)}.`, s: () => 85,
      why: 'With the ship standing still there is nothing to add.' }
  ]
},
{
  id: 'electron-in-a-box', title: 'Electron in a box', area: 'Quantum', gate: [2010, 2014, 2015, 2016, 2018, 2021, 2023, 2024],
  ask: 'An electron of mass {m} is trapped between two walls a distance {L} apart. Planck’s constant is {h}. What is the energy of level {n}, counting from 1?',
  ans: { s: 'E', u: U.J, f: F.ev },
  v: {
    n: { d: 'level', min: 1, max: 6, def: 1, int: true, u: U.one, f: F.num, from: 1, to: 2, two: 'Go from level 1 to 2' },
    L: { d: 'width of the box', min: .3e-9, max: 5e-9, def: 1e-9, log: true, u: U.m, f: F.len, two: 'Double the width' },
    h: constant('Planck’s constant', H, U.h, sig),
    m: constant('mass of the electron', ME, U.kg, F.kg)
  },
  alias: { a: 'L', me: 'm' },
  derive: p => ({ hb: p.h / (2 * Math.PI) }),
  also: { hb: { d: 'h / 2π', u: U.h } },
  right: 'n^2 h^2/(8 m L^2)',
  proof: 'The wave has to fit: `L` is `n` half-waves, so `λ = 2L/n`. Then `p = h/λ = n h/(2L)`, and the energy is `p^2/(2m)`.',
  like: [
    ['n^2 ħ^2/(2 m L^2)', "That's a particle going round a ring of radius `L`. Between walls it is `n^2 π^2 ħ^2/(2 m L^2)`.", 'other'],
    ['n h^2/(8 m L^2)', '`n` should be squared. Energy goes as momentum squared, and the momentum is what grows with `n`.', 'power']
  ],
  slips: ['n h^2/(8 m L^2)', 'n^2 h^2/(8 m L)', 'n^2 h^2 L^2/(8m)', 'n^2 ħ^2/(8 m L^2)', 'n^2 h^2/(2 m L^2)', 'n^2 h/(8 m L^2)'],
  main: [(t, p) => `Level ${p.n} sits at ${F.ev(t)}.`, (u, t, p) => `Level ${p.n} sits at ${F.ev(u)}.`],
  below: [(u, t, p, f) => `The levels go down instead of up, starting at ${F.ev(f({ n: 1 }))}.`, 'The walls squeeze the electron’s wave, and that always costs energy.'],
  moments: [
    { n: 'What colour is its light?', by: 'known', go: 'work out the light it gives off', sees: () => false, set: { L: .7e-9, n: 2 }, glow: true,
      here: (t, p, g) => `Falling from level 2 to 1, it glows ${colour(H * C / (g({ n: 2 }) - g({ n: 1 })))}.`,
      there: (u, t, p, f) => { const d = f({ n: 2 }) - f({ n: 1 }); return d <= 0 ? 'Level 2 is no higher than level 1, so it gives off no light at all.' : `Falling from level 2 to 1, it gives off ${lightName(H * C / d)}${seen(H * C / d) ? '' : ', which you can’t see'}.` },
      s: (u, t, p, f, g) => { const a = H * C / (f({ n: 2 }) - f({ n: 1 })), b = H * C / (g({ n: 2 }) - g({ n: 1 })); return a <= 0 ? 88 : colour(a) !== colour(b) ? 80 : 24 },
      why: 'The colour comes from the gap between two levels. Get the energy wrong and the colour is wrong too.' },
    { n: 'Squeeze the box', by: 'trend', go: 'halve the box; the energy has to go up four times', set: { L: .5e-9, n: 1 },
      here: t => `Half the width, four times the energy: ${F.ev(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ L: 1e-9 }); return M.close(r, 1, 1e-3) ? 'Squeezing it changes nothing.' : r < 1 ? `Half the width, less energy: ${F.ev(u)}.` : `Half the width, ${times(r)} the energy: ${F.ev(u)}.` },
      s: (u, t, p, f) => { const r = u / f({ L: 1e-9 }); return M.close(r, 1, 1e-3) ? 86 : r < 1 ? 90 : M.close(r, 4, .01) ? gap(u, t) - 6 : 70 },
      why: 'Squeezing a wave makes it shorter, and a shorter wave means a faster particle. Small boxes have high energies.' },
    { n: 'Climb the levels', by: 'trend', go: 'go up a level; the gaps have to widen', set: { n: 3, L: 1e-9 },
      here: () => 'Levels 1, 2 and 3 sit at 1, 4 and 9 times the lowest energy.',
      there: (u, t, p, f) => { const e = f({ n: 1 }), b = f({ n: 2 }) / e, c = u / e; return M.close(b, 1, 1e-3) ? 'Every level has the same energy.' : M.close(b, 4, 1e-3) && M.close(c, 9, 1e-3) ? `The steps are right, but the lowest level sits at ${F.ev(e)} instead of ${F.ev(t / 9)}.` : `Levels 1, 2 and 3 sit at 1, ${sig(b)} and ${sig(c)} times the lowest energy.` },
      s: (u, t, p, f) => M.close(u / f({ n: 1 }), 9, 1e-3) ? gap(u, t) - 12 : 78,
      why: 'Each level fits one more half-wave between the walls, and energy grows as the square of that.' },
    { n: 'A one-nanometre box', by: 'known', go: 'an electron in a nanometre box has about 0.4 eV', num: true, set: { n: 1, L: 1e-9 }, s: gap, why: 'A box a few atoms wide should give energies of a fraction of an electronvolt.' }
  ]
},
{
  id: 'quantum-spring', title: 'Quantum spring', area: 'Quantum',
  ask: 'A particle sits in a spring-like trap that vibrates at angular frequency {om}. What is the energy of level {n}, counting from 0? Use {hb}.',
  ans: { s: 'E', u: U.J, f: F.ev },
  v: {
    n: { d: 'level', min: 0, max: 5, def: 2, int: true, u: U.one, f: F.num, from: 0, to: 1, two: 'Go from level 0 to 1' },
    om: { d: 'angular frequency', min: 5e13, max: 2e15, def: 5.4e14, log: true, u: U.hz, f: x => `${sig(x)} rad/s`, two: 'Double the frequency' },
    hb: constant('h / 2π', HB, U.h, sig)
  },
  derive: p => ({ h: p.hb * 2 * Math.PI, f: p.om / (2 * Math.PI) }),
  also: { h: { d: 'Planck’s constant', u: U.h }, f: { d: 'ω / 2π', u: U.hz } },
  alias: { ν: 'f' },
  right: '(n + 1/2) ħ ω',
  proof: 'Pinning the particle to one spot would cost it endless momentum, so it can’t sit at zero. The best bargain is `ħω/2`, and each step adds `ħω`.',
  like: [
    ['(2n + 3/2) ħ ω', "That's the half oscillator, with a wall down the middle. Only every second level survives there."],
    ['(n + 3/2) ħ ω', "That's a trap in three dimensions, with `ħω/2` for each direction."],
    ['n ħ ω', 'The ½ is missing. Even the lowest level keeps `ħω/2`.', 'missing']
  ],
  slips: ['n ħ ω', '(n - 1/2) ħ ω', '(n + 1) ħ ω', '(n + 1/2) h ω', '(n + 1/2) ħ/ω', 'n^2 ħ ω'],
  main: [(t, p) => `Level ${p.n} has an energy of ${F.ev(t)}.`, (u, t, p) => `Level ${p.n} has an energy of ${F.ev(u)}.`],
  moments: [
    { n: 'As cold as it gets', by: 'edge', go: 'put `n = 0`; it can’t be completely still', set: { n: 0 },
      here: t => `It still trembles, with ${F.ev(t)} it can never give up.`,
      there: (u, t) => u === 0 ? 'It stops completely: perfectly still, in one exact place.' : Math.abs(u) < t * 1e-6 ? `It all but stops, with only ${F.ev(u)} left.` : u < 0 ? `Its energy is ${F.ev(u)}: less than lying still at the bottom.` : `It still trembles, with ${F.ev(u)}.`,
      s: (u, t) => Math.abs(u) < t * 1e-9 ? 95 : u < 0 ? 93 : gap(u, t) + 4,
      why: 'Nothing can have an exact place and an exact motion at once. This leftover tremble is why helium stays liquid even at absolute zero.' },
    { n: 'One step up', was: { n: 0 }, by: 'trend', go: 'go up one level; every step has to be the same size', set: { n: 1 },
      here: (t, p, g) => `Every step up costs the same: ${F.ev(g({ n: 1 }) - g({ n: 0 }))}.`,
      there: (u, t, p, f) => { const a = f({ n: 1 }) - f({ n: 0 }), b = f({ n: 2 }) - f({ n: 1 }); return M.close(a, b, 1e-6) ? a < 0 ? `Every step up gives back ${F.ev(-a)}.` : `Every step up costs ${F.ev(a)}.` : `The steps are uneven: ${F.ev(a)}, then ${F.ev(b)}.` },
      s: (u, t, p, f, g) => { const a = f({ n: 1 }) - f({ n: 0 }), b = f({ n: 2 }) - f({ n: 1 }); return !M.close(a, b, 1e-6) ? 79 : M.close(a, g({ n: 1 }) - g({ n: 0 }), 1e-3) ? 0 : 62 },
      agree: (u, t, f, g) => M.close(f({ n: 1 }) - f({ n: 0 }), g({ n: 1 }) - g({ n: 0 }), 1e-6) && M.close(f({ n: 2 }) - f({ n: 1 }), g({ n: 2 }) - g({ n: 1 }), 1e-6),
      why: 'A vibrating molecule gives off light at its own frequency `ω`, whichever step it takes. So every step has to be `ħω`.' },
    { n: 'A stiffer spring', was: { n: 0 }, by: 'trend', go: 'double the frequency; the energy has to double', set: { n: 0, om: 1.08e15 },
      here: () => 'Twice the frequency, twice the energy.',
      there: (u, t, p, f) => { const e = f({ om: 5.4e14 }), r = u / e; return !isFinite(r) ? 'Still nothing, however stiff the spring.' : r < .99 ? 'Twice the frequency, less energy.' : M.close(r, 2, 1e-3) ? `Twice the energy, but ${F.ev(u)} instead of ${F.ev(t)}.` : `Twice the frequency, ${times(r)} the energy.` },
      s: (u, t, p, f) => { const r = u / f({ om: 5.4e14 }); return !isFinite(r) ? 50 : r < .99 ? 84 : M.close(r, 2, 1e-3) ? gap(u, t) - 8 : 60 },
      why: 'Energy comes in packets of `ħω`, so a faster vibration has bigger packets.' },
    { n: 'The second level', was: { n: 0 }, by: 'trend', go: 'go up another level; every step has to be the same size', set: { n: 2 }, s: gap, why: 'From the bottom, each level up adds exactly one `ħω`.' }
  ]
},
{
  id: 'matter-waves', title: 'Matter waves', area: 'Quantum',
  ask: 'Every moving thing is also a wave. What is the wavelength of a particle of mass {m} moving at speed {v}? Planck’s constant is {h}.',
  ans: { s: 'λ', u: U.m, f: F.len },
  v: {
    m: { d: 'mass', min: 1e-31, max: 1, def: ME, log: true, u: U.kg, f: F.kg, two: 'Double the mass' },
    v: { d: 'speed', min: 1, max: 5e6, def: 1e6, log: true, u: U.v, f: F.speed, two: 'Double the speed' },
    h: constant('Planck’s constant', H, U.h, sig)
  },
  derive: p => ({ hb: p.h / (2 * Math.PI), p: p.m * p.v }),
  also: { hb: { d: 'h / 2π', u: U.h }, p: { d: 'momentum', u: [1, 1, -1, 0, 0] } },
  right: 'h/(m v)',
  proof: 'Light carries momentum `p = h/λ`. De Broglie’s bet was that everything else obeys the same rule, so `λ = h/p`.',
  like: [['m v^2/h', "That's closer to a frequency: energy divided by `h`."]],
  slips: ['m v/h', 'h/(m v^2)', 'h m v', 'ħ/(m v)', 'h/(2 m v)', 'h v/m'],
  main: [t => `Its wavelength is ${F.len(t)}.`, u => `Its wavelength is ${F.len(u)}.`],
  below: [u => `Its wave is ${F.len(u)} long, which is shorter than nothing.`, 'No length can be below zero.'],
  moments: [
    { n: 'A cricket ball', by: 'known', go: 'a cricket ball never looks like a wave', set: { m: .16, v: 40 },
      here: () => 'Its wave is far smaller than an atom, so it flies straight.',
      there: u => u > 1e-3 ? `Its wave is ${F.len(u)} long. The ball smears out, and nobody can catch it.` : 'Its wave is still too small to notice.',
      s: u => u > 1e-3 ? 95 : 12,
      why: 'Nobody has ever seen a ball spread out like a ripple, so its wavelength has to be absurdly small.' },
    { n: 'An electron', by: 'known', go: 'an electron at a million m/s has a wave of about 0.7 nm', num: true, set: { m: ME, v: 1e6 },
      here: t => `Its wave is ${F.len(t)} long, a few atoms wide, so crystals scatter it into patterns.`,
      there: u => `Its wave is ${F.len(u)} long${u < 2e-11 ? ', far too small for a crystal to notice' : u > 1e-8 ? ', far too big for a crystal to notice' : ''}.`,
      s: (u, t) => u > 1e-8 || u < 2e-11 ? 78 : gap(u, t),
      why: 'In 1927, electrons bounced off a nickel crystal made exactly the pattern this formula predicts.' },
    { n: 'Speed it up', by: 'trend', go: 'go faster; the wave has to get shorter', set: { m: ME, v: 3e6 },
      here: () => 'Three times the speed, a third of the wavelength.',
      there: (u, t, p, f) => { const r = u / f({ v: 1e6 }); return M.close(r, 1, 1e-3) ? 'The speed makes no difference.' : r > 1 ? `Faster electrons make longer waves: ${times(r)} longer.` : `Three times the speed, and the wave is ${sig(1 / r)} times shorter.` },
      s: (u, t, p, f) => { const r = u / f({ v: 1e6 }); return r > 1.001 ? 84 : M.close(r, 1 / 3, 1e-3) ? gap(u, t) - 10 : 66 },
      why: 'That’s why electron microscopes use fast electrons. A shorter wave can pick out smaller things.' }
  ]
},
{
  id: 'hydrogen-light', start: 0, title: 'Hydrogen light', area: 'Atoms', gate: [2015],
  ask: 'An electron in a hydrogen atom falls from level {n2} down to level {n1} and gives off light. The Rydberg constant is {R}. What is one over the wavelength of that light?',
  ans: { s: '1/λ', u: U.perm, f: F.per },
  v: {
    n1: { d: 'lower level', min: 1, max: 4, def: 2, int: true, u: U.one, f: F.num, from: 1, to: 2, two: 'Land on level 2, not 1', base: { n2: 4 } },
    n2: { d: 'upper level', min: 2, max: 8, def: 3, int: true, u: U.one, f: F.num, from: 3, to: 6, two: 'Fall from level 6, not 3' },
    R: constant('Rydberg constant', 1.0973731568e7, U.perm, F.per)
  },
  alias: { RH: 'R' },
  tame: p => ({ n2: Math.max(p.n2, p.n1 + 1) }),
  ok: p => p.n2 > p.n1,
  right: 'R(1/n1^2 - 1/n2^2)',
  proof: 'Level `n` has an energy of `-13.6/n^2` eV. The light carries off the difference between two levels, and `1/λ` is that energy over `h c`.',
  like: [
    ['R/(n2 - n1)^2', 'The subtraction comes too early here. Each `n` has to be squared and turned upside down first.', 'power'],
    ['R/(n2^2 - n1^2)', 'Turn each `n^2` upside down before you subtract. `1/a - 1/b` is not `1/(b - a)`.', 'flip'],
    ['R(1/n2^2 - 1/n1^2)', 'The subtraction is the wrong way round. `n1` is the lower level, so `1/n1^2` is the bigger number and comes first.', 'sign'],
    ['R(1/n1 - 1/n2)', 'Both `n1` and `n2` should be squared. Hydrogen’s energies go as `1/n^2`.', 'power']
  ],
  slips: ['R(1/n1 - 1/n2)', 'R(1/n2^2 - 1/n1^2)', 'R(1/n1^2 + 1/n2^2)', 'R/(n2 - n1)^2', 'R(1/n1^2 - 1/n2)', 'R/(n2^2 - n1^2)'],
  main: [
    t => `The light is ${colour(1 / t)}, at ${nm(1 / t)}.`,
    u => u < 0 ? 'The wavelength is negative. The atom would have to swallow light as it falls.' : u === 0 ? 'No light comes out at all.' : `The light is ${colour(1 / u)}, at ${nm(1 / u)}.`
  ],
  moments: [
    { n: 'A glowing nebula', by: 'known', go: 'hydrogen glows red, at 656 nm', num: true, set: { n1: 2, n2: 3 },
      here: t => `Hydrogen clouds in space glow red, at ${nm(1 / t)}.`,
      there: u => u < 0 ? 'The clouds swallow light instead of giving it out.' : seen(1 / u) ? `Hydrogen clouds in space glow ${colour(1 / u)}, at ${nm(1 / u)}.` : `Hydrogen clouds look dark. Their light is ${colour(1 / u)}, at ${nm(1 / u)}.`,
      s: u => u < 0 ? 95 : !seen(1 / u) ? 90 : colour(1 / u) !== 'red' ? 88 : 40,
      why: 'This exact red is in almost every photo of a nebula. It is hydrogen falling from level 3 to 2.' },
    { n: 'The lines you can see', by: 'known', go: 'this line is blue-green, at 486 nm', num: true, set: { n1: 2, n2: 4 }, lines: true,
      here: () => 'Four lines are visible: red, blue-green and two violets.',
      there: (u, t, p, f) => { const k = [3, 4, 5, 6].filter(n => seen(1 / f({ n2: n }))); return k.length ? `${['', 'One line is', 'Two lines are', 'Three lines are', 'Four lines are'][k.length]} visible: ${M.list(k.map(n => colour(1 / f({ n2: n }))).filter((c, i, a) => a.indexOf(c) === i))}.` : 'None of these lines is visible.' },
      s: (u, t, p, f) => [3, 4, 5, 6].some(n => seen(1 / f({ n2: n }))) ? 58 : 76,
      agree: (u, t, f, g) => [3, 4, 5, 6].every(n => M.close(f({ n2: n }), g({ n2: n }), 1e-6)),
      why: 'Four visible lines were measured long before anyone could explain them. Any theory of the atom has to hit all four.' },
    { n: 'Tear the atom apart', by: 'edge', go: 'send `n2` to infinity; that takes 13.6 eV', set: { n1: 1, n2: 1000 }, agree: (u, t) => M.close(u, t, 2e-3),
      here: t => `Pulling the electron right out costs ${sig(H * C * t / EV)} eV.`,
      there: (u, t) => u <= 0 ? 'The electron falls out by itself.' : u < t * 1e-3 ? 'Pulling the electron right out costs next to nothing.' : `Pulling the electron right out costs ${F.ev(H * C * u)}.`,
      s: (u, t) => M.close(u, t, 2e-3) ? 2 : u <= 0 ? 80 : gap(u, t),
      why: 'This energy is measured to many decimal places: 13.6 eV, for every hydrogen atom anywhere.' }
  ]
},
{
  id: 'light-on-metal', title: 'Light on metal', area: 'Atoms',
  ask: 'Light of frequency {f} shines on a metal whose work function is {phi}. Planck’s constant is {h}. What is the most kinetic energy an electron can leave with?',
  ans: { s: 'K', u: U.J, f: F.ev },
  v: {
    f: { d: 'frequency of the light', min: 3e14, max: 2e15, def: 1.2e15, u: U.hz, f: F.thz, two: 'Double the frequency', from: 6e14, to: 1.2e15 },
    phi: { d: 'work function', min: 1.8 * EV, max: 6 * EV, def: 2.28 * EV, u: U.J, f: F.ev, two: 'Double the work function' },
    h: constant('Planck’s constant', H, U.h, sig)
  },
  alias: { ν: 'f', nu: 'f', W: 'phi' },
  derive: p => ({ hb: p.h / (2 * Math.PI) }),
  also: { hb: { d: 'h / 2π', u: U.h } },
  right: 'h f - φ',
  proof: 'One electron takes one packet of light, `h f`. It pays `φ` to get out of the metal and keeps the rest.',
  like: [
    ['h f', "That's all the energy in one packet of light. The electron still has to pay `φ` to get out.", 'missing'],
    ['φ - h f', 'The subtraction is the wrong way round. The light brings `h f`, and `φ` comes off it.', 'sign']
  ],
  slips: ['h f + φ', 'φ - h f', 'h f', 'h f/φ', 'ħ f - φ', 'h/f - φ'],
  main: [leave, leave],
  moments: [
    { n: 'Red light on sodium', by: 'edge', go: 'use light too weak to free an electron; nothing may come out', set: { f: 4.6e14, phi: 2.28 * EV }, agree: u => u <= 0,
      here: () => 'Nothing comes out, however bright the lamp.',
      there: u => `Electrons fly out with ${F.ev(u)}.`, s: () => 94,
      why: 'A packet of red light carries 1.9 eV. Sodium asks for 2.3 eV before it lets an electron go.' },
    { n: 'An ultraviolet lamp', by: 'bound', go: 'the electron can’t carry more than the light gave it', set: { f: 1.2e15, phi: 2.28 * EV },
      here: t => `Each electron keeps what’s left over: ${F.ev(t)}.`,
      there: (u, t, p) => u > p.h * p.f * 1.0001 ? `Electrons leave with ${F.ev(u)}, more than the ${F.ev(p.h * p.f)} the light brought.` : u <= 0 ? 'Nothing comes out, even in strong ultraviolet.' : M.close(u, p.h * p.f, 1e-6) ? `Electrons keep all ${F.ev(u)}, as if leaving were free.` : leave(u),
      s: (u, t, p) => u > p.h * p.f * 1.0001 ? 91 : u <= 0 ? 88 : gap(u, t) + 4,
      why: 'An electron gets one packet of light and pays to leave. It can’t end up with more than it was given.' },
    { n: 'A metal that holds on harder', by: 'trend', go: 'hold on harder; the electron has to come out slower', set: { f: 1.2e15, phi: 4.5 * EV },
      here: t => `Less is left over: ${F.ev(t)}.`,
      there: (u, t, p, f) => { const e = f({ phi: 2.28 * EV }); return u > e * 1.0001 && u > 0 ? `Electrons come out with more energy: ${F.ev(u)}.` : M.close(u, e, 1e-4) ? `It makes no difference: ${F.ev(u)}.` : leave(u) },
      s: (u, t, p, f) => { const e = f({ phi: 2.28 * EV }); return u > e * 1.0001 && u > 0 ? 89 : M.close(u, e, 1e-4) ? 78 : gap(u, t) },
      why: 'If the metal charges more to let go, the electron has to keep less.' }
  ]
},
{
  id: 'perfect-engine', start: 1, title: 'Perfect engine', area: 'Heat', gate: [2007, 2011, 2017, 2023],
  ask: 'An engine takes in heat at temperature {Th} and throws away waste heat at {Tc}. What fraction of the heat can it turn into work, at the very best?',
  ans: { s: 'η', u: U.one, f: F.pct },
  v: {
    Th: { d: 'hot side', min: 300, max: 2000, def: 800, u: U.K, f: F.kelvin, two: 'Double the hot temperature' },
    Tc: { d: 'cold side', min: 3, max: 600, def: 300, u: U.K, f: F.kelvin, two: 'Double the cold temperature' }
  },
  alias: { T1: 'Th', T2: 'Tc', TL: 'Tc' },
  tame: p => ({ Tc: Math.min(p.Tc, p.Th) }),
  ok: p => p.Tc < p.Th * .97,
  right: '1 - Tc/Th',
  proof: 'Taking heat `Q_h` from the hot side lowers its entropy by `Q_h/T_h`. The waste has to raise the cold side’s by at least as much, so `Q_c` is never less than `Q_h T_c/T_h`.',
  like: [
    ['(Th - Tc)/Tc', 'Divide by the hot temperature, not the cold one. The heat came in from the hot side.', 'swap'],
    ['1 - Tc^2/Th^2', 'The ratio of the two temperatures shouldn’t be squared.', 'power'],
    ['Tc/(Th - Tc)', "That's for a fridge: heat moved for each unit of work."],
    ['Th/(Th - Tc)', "That's for a heat pump: heat delivered for each unit of work."],
    ['Tc/Th', "That's the fraction that has to be thrown away, not the fraction you keep."],
    ['1 - √(Tc/Th)', "That's the efficiency when the engine runs at full power, not the best it could ever do."]
  ],
  slips: ['1 - Th/Tc', 'Tc/Th', '1 + Tc/Th', '(Th - Tc)/Tc', 'Th/(Th - Tc)', '1 - Tc^2/Th^2'],
  main: [work, u => u > 1 ? `Put in 100 J of heat and ${sig(100 * u)} J of work comes out.` : work(u)],
  moments: [
    { n: 'No hot side at all', by: 'equal', go: 'make both sides equally hot; there is nothing to run on', set: { Th: 300, Tc: 300 }, zero: true,
      here: () => "It doesn't run. There's nowhere for the heat to flow.",
      there: u => u < 0 ? 'It runs backwards and eats work.' : u >= 1 ? `It runs on the warmth of a still room, turning ${F.pct(u)} of it into work.` : `It runs on the warmth of a still room, turning ${F.pct(u)} of it into work.`, s: () => 95,
      why: 'Heat only does work on its way from hot to cold. If this engine ran, a ship could cross the sea by cooling the water.' },
    { n: 'A power station', by: 'bound', go: 'no engine turns more than 100% of its heat into work', set: { Th: 800, Tc: 300 },
      here: t => `At best, ${F.pct(t)} of the heat becomes work.`,
      there: u => u > 1 ? `Put in 100 J of heat and ${sig(100 * u)} J of work comes out.` : work(u),
      s: (u, t) => u > 1 ? 94 : u < 0 ? 90 : gap(u, t) + 6,
      why: 'Work has to come from the heat you put in. You can’t get out more than that, and a working engine gives out more than nothing.' },
    { n: 'Exhaust into deep space', by: 'edge', go: 'cool the exhaust towards zero; it has to near 100%', set: { Th: 800, Tc: 3 },
      here: t => `The colder the exhaust, the better: ${F.pct(t)}.`,
      there: (u, t, p, f) => { const e = f({ Tc: 300 }); return u > 1 ? `Put in 100 J of heat and ${sig(100 * u)} J of work comes out.` : u < e ? `The colder the exhaust, the worse it runs: ${F.pct(u)}.` : work(u) },
      s: (u, t, p, f) => u > 1 ? 85 : u < f({ Tc: 300 }) ? 87 : gap(u, t),
      why: 'A colder place to dump the waste means less of it has to be dumped.' }
  ]
},
{
  id: 'hot-and-cold-atoms', title: 'Hot and cold atoms', area: 'Heat',
  ask: 'Atoms can sit in a lower or an upper level, an energy {E} apart. Boltzmann’s constant is {k}. At temperature {T}, how many are in the upper level for each one in the lower level?',
  ans: { s: 'N2/N1', u: U.one, f: F.num },
  v: {
    E: { d: 'gap between the levels', min: .01 * EV, max: .3 * EV, def: .05 * EV, log: true, u: U.J, f: F.ev, two: 'Double the gap' },
    T: { d: 'temperature', min: 100, max: 5000, def: 300, log: true, u: U.K, f: F.kelvin, two: 'Double the temperature' },
    k: constant('Boltzmann’s constant', KB, U.kb, sig)
  },
  alias: { kB: 'k', dE: 'E', ΔE: 'E' },
  derive: p => ({ be: 1 / (p.k * p.T) }),
  also: { be: { d: '1 / kT', u: [-1, -2, 2, 0, 0] } },
  right: 'e^(-E/(kT))',
  proof: 'Heat arrives in random packets of about `k T`. Collecting a whole `E` by luck gets exponentially harder as `E` grows.',
  like: [
    ['E/(kT)', 'That only compares the gap with one packet of heat. The number upstairs falls off as `e` to the minus that.', 'missing'],
    ['1 - e^(-E/(kT))', "That's the chance of finding a vibration in its lowest level." ],
    ['1/(e^(E/(kT)) + 1)', "That's the share of all the atoms that are in the upper level, not the number for each one below."],
    ['1/(e^(E/(kT)) - 1)', "That's how many photons sit in one vibration of light, the Planck formula."],
    ['e^(E/(kT))', 'The minus sign in the power is missing. Higher levels have to be rarer.', 'sign']
  ],
  slips: ['e^(E/(kT))', 'e^(-kT/E)', 'e^(-E/(2kT))', 'E/(kT)', '1 - e^(-E/(kT))', 'e^(-E/T)'],
  main: [each, each],
  moments: [
    { n: 'Close to absolute zero', by: 'edge', go: 'cool it towards zero; everything has to settle at the bottom', set: { T: 2, E: .05 * EV }, zero: true,
      here: () => 'Everything sinks to the lower level.',
      there: u => u > 1 ? 'As it gets colder, everything climbs to the upper level.' : u > .4 ? `Even this cold, the levels are almost equally full.` : `Even this cold, ${upper(u)} atoms stay up for every 1,000 below.`,
      s: u => u > 1 ? 95 : 84,
      why: 'Cooling takes energy away. It can’t lift atoms up.' },
    { n: 'Does your table glow?', by: 'known', go: 'your table doesn’t glow', set: { T: 300, E: 1.9 * EV }, zero: true,
      here: () => 'Nothing at room temperature glows red by itself.',
      there: u => u > 1e-12 ? 'Tables, walls and people all glow red by themselves.' : 'Still too few to see.',
      s: u => u > 1e-12 ? 88 : 8,
      why: 'An atom has to be lifted 1.9 eV before it can give off red light. At room temperature, heat comes in packets of about 0.026 eV.' },
    { n: 'Blazing hot', by: 'edge', go: 'heat it without limit; the two levels have to even out', set: { T: 2e5, E: .05 * EV },
      here: () => 'Both levels are almost equally full.',
      there: u => u > 1.2 ? 'There are more atoms up than down.' : u < .5 ? `The upper level empties: ${upper(u)} for every 1,000 below.` : `There are ${upper(u)} up for every 1,000 below.`,
      s: (u, t) => u > 1.2 ? 80 : u < .5 ? 82 : 6,
      why: 'When heat packets are huge, the gap hardly matters, so atoms end up spread evenly.' },
    { n: 'Room temperature', by: 'known', go: 'put in room temperature; most have to stay at the bottom', set: {}, s: gap, why: 'A gap of 0.05 eV is about twice `k T`, so the upper level is thinly filled but not empty.' }
  ]
},
{
  id: 'particle-in-a-magnet', title: 'Particle in a magnet', area: 'Electricity',
  ask: 'A particle of mass {m} and charge {q} crosses a magnetic field {B} at speed {v}. The field bends its path into a circle. What is the radius?',
  ans: { s: 'r', u: U.m, f: F.len },
  v: {
    m: { d: 'mass', min: 1e-28, max: 1e-26, def: 1.6726e-27, log: true, u: U.kg, f: F.kg, two: 'Double the mass' },
    v: { d: 'speed', min: 5e5, max: 1e7, def: 2e6, log: true, u: U.v, f: F.speed, two: 'Double the speed' },
    q: { d: 'charge', min: EV, max: 4 * EV, def: EV, u: U.q, f: F.coul, two: 'Double the charge' },
    B: { d: 'magnetic field', min: .1, max: 4, def: .5, log: true, u: U.T, f: F.tesla, two: 'Double the field' }
  },
  alias: { e: 'q' },
  right: 'm v/(q B)',
  proof: 'The magnetic force `q v B` supplies the pull that a circle needs, `m v^2/r`. One `v` cancels.',
  like: [
    ['q B/m', "That's how fast it goes round, the angular frequency."],
    ['2π m/(q B)', "That's the time for one lap, not the size of the circle."],
    ['m v^2/(q B)', 'There is one `v` too many. One `v` cancels between `q v B` and `m v^2/r`.', 'power']
  ],
  slips: ['q B/(m v)', 'm v^2/(q B)', 'm v B/q', 'q v B/m', 'm v/B', '2π m/(q B)'],
  main: [t => `It goes round in a circle of radius ${F.len(t)}.`, u => `It goes round in a circle of radius ${F.len(u)}.`],
  below: [u => `It turns the other way, in a circle of radius ${F.len(-u)}.`, 'A radius says how tight the turn is, not which way, so it can’t be below zero.'],
  moments: [
    { n: 'A stronger magnet', by: 'trend', go: 'make the magnet stronger; the circle has to shrink', set: { B: 2 },
      here: t => `Four times the field, a quarter of the circle: ${F.len(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ B: .5 }); return M.close(r, 1, 1e-3) ? 'The stronger magnet changes nothing.' : r > 1 ? `The stronger magnet bends it less: ${F.len(u)}.` : M.close(r, .25, 1e-3) ? `A quarter of the circle, but ${F.len(u)} instead of ${F.len(t)}.` : `Four times the field, and the circle is ${sig(1 / r)} times smaller.` },
      s: (u, t, p, f) => { const r = u / f({ B: .5 }); return r > 1.001 ? 88 : M.close(r, 1, 1e-3) ? 82 : M.close(r, .25, 1e-3) ? gap(u, t) - 8 : 60 },
      why: 'More field means more sideways push, so the path has to curl tighter.' },
    { n: 'A faster particle', by: 'trend', go: 'go faster; the circle has to grow', set: { v: 6e6 },
      here: t => `Three times the speed, three times the circle: ${F.len(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ v: 2e6 }); return M.close(r, 1, 1e-3) ? 'The speed makes no difference.' : r < 1 ? `The faster particle curls up tighter: ${F.len(u)}.` : M.close(r, 3, 1e-3) ? `Three times the circle, but ${F.len(u)} instead of ${F.len(t)}.` : `Three times the speed, ${times(r)} the circle.` },
      s: (u, t, p, f) => { const r = u / f({ v: 2e6 }); return r < .999 ? 86 : M.close(r, 1, 1e-3) ? 81 : M.close(r, 3, 1e-3) ? gap(u, t) - 8 : 58 },
      why: 'A faster particle is harder to turn. That’s why big accelerators are kilometres across.' },
    { n: 'A proton in the lab', by: 'known', go: 'a proton in a lab magnet turns in a circle of centimetres', num: true, set: {}, s: gap,
      why: 'Half a tesla is a strong lab magnet. It turns a proton this fast within a few centimetres.' }
  ]
},
{
  id: 'charging-capacitor', title: 'Charging capacitor', area: 'Electricity',
  ask: 'A battery of voltage {V0} charges an empty capacitor {C} through a resistor {R}. What is the voltage on the capacitor after a time {t}?',
  ans: { s: 'V', u: U.V, f: F.volt },
  v: {
    V0: { d: 'battery', min: 1, max: 24, def: 9, u: U.V, f: F.volt, two: 'Double the battery' },
    t: { d: 'time', min: 0, max: 10, def: 1.5, u: U.s, f: F.time, from: 1, to: 2, two: 'Wait twice as long' },
    R: { d: 'resistor', min: 2e4, max: 5e5, def: 1e5, log: true, u: U.ohm, f: F.ohm, two: 'Double the resistor' },
    C: { d: 'capacitor', min: 2e-6, max: 5e-5, def: 1e-5, log: true, u: U.F, f: F.farad, two: 'Double the capacitor' }
  },
  alias: { V: 'V0' },
  ok: p => p.t / (p.R * p.C) < 12,
  right: 'V0(1 - e^(-t/(RC)))',
  proof: 'As the capacitor fills, less voltage is left to push more charge in. So it creeps up on `V0`, closing the gap by the same fraction each second.',
  like: [
    ['V0 e^(-t/(RC))', "That's a full capacitor draining, not an empty one filling."],
    ['V0/R e^(-t/(RC))', "That's the current into the capacitor, not its voltage."],
    ['V0 t/(RC)', 'That’s right for the first instant only. It ignores how the push fades as the capacitor fills.', 'missing']
  ],
  slips: ['V0 e^(-t/(RC))', 'V0(1 - e^(t/(RC)))', 'V0(1 + e^(-t/(RC)))', 'V0 t/(RC)', 'V0(1 - e^(-RC/t))', 'V0(1 - e^(-tRC))'],
  main: [(t, p) => `After ${F.time(p.t)} it has reached ${F.volt(t)}.`, (u, t, p) => `After ${F.time(p.t)} it has reached ${F.volt(u)}.`],
  moments: [
    { n: 'The moment you connect it', by: 'edge', go: 'put `t = 0`; it has to start empty', set: { t: 0 }, zero: true,
      here: () => "It starts empty, at 0 V.",
      there: (u, t, p) => M.close(u, p.V0, 1e-6) ? `It is already full, at ${F.volt(u)}, before any charge has arrived.` : `It is already at ${F.volt(u)} before any charge has arrived.`, s: () => 91,
      why: 'A capacitor’s voltage comes from the charge on it, and at `t = 0` no charge has had time to get there.' },
    { n: 'Leave it for a while', by: 'edge', go: 'wait a long time; it has to reach the battery’s voltage', set: { t: 10 },
      here: t => `It fills up to ${F.volt(t)} and stops.`,
      there: (u, t, p) => M.close(u, t, 1e-2) ? `It settles at ${F.volt(u)} too, but from above.` : Math.abs(u) > p.V0 * 1.01 ? `It runs away to ${F.volt(u)}.` : u < -p.V0 * .02 ? `It charges backwards, to ${F.volt(u)}.` : u < p.V0 * .02 ? 'It ends up empty.' : `It settles at ${F.volt(u)}.`,
      s: (u, t, p) => Math.abs(u) > p.V0 * 1.01 ? 94 : u < p.V0 * .02 ? 85 : gap(u, t),
      why: 'The battery can’t push the capacitor past its own voltage. Once they match, the current stops.' },
    { n: 'A bigger resistor', by: 'trend', go: 'make the resistor bigger; it has to fill more slowly', set: { R: 5e5 },
      here: (t, p, g) => `It fills more slowly: ${F.volt(t)} by now, instead of ${F.volt(g({ R: 1e5 }))}.`,
      there: (u, t, p, f) => { const e = f({ R: 1e5 }); return M.close(u, e, 1e-3) ? `The resistor makes no difference: ${F.volt(u)}.` : u < 0 && e < 0 && e > -p.V0 ? `It charges backwards: ${F.volt(u)} by now, instead of ${F.volt(e)}.` : `It ${u < 0 && e < 0 ? Math.abs(u) < Math.abs(e) ? 'runs away more slowly' : 'runs away faster' : u > e ? 'gets fuller' : 'fills more slowly'}: ${F.volt(u)} by now, instead of ${F.volt(e)}.` },
      s: (u, t, p, f) => { const e = f({ R: 1e5 }); return M.close(u, e, 1e-3) ? 80 : u > e ? 87 : gap(u, t) - 4 },
      why: 'The resistor is the narrow part of the path. Make it narrower and the charge takes longer to get through.' },
    { n: 'After one RC', by: 'known', go: 'after one `RC` it is 63% full', num: true, set: { t: 1 },
      here: () => 'It has got 63% of the way.',
      there: (u, t, p) => `It is ${u < 0 ? 'at ' + F.volt(u) : F.pct(u / p.V0) + ' of the way'}.`, s: (u, t) => gap(u, t),
      why: 'After a time `R C` the gap has shrunk to `1/e` of what it was. That leaves 37% still to go.' }
  ]
},
{
  id: 'op-amp', title: 'Op-amp', area: 'Electricity', gate: [2017, 2018, 2024],
  ask: 'An ideal op-amp has its + input grounded. A signal {Vin} reaches the − input through a resistor {Rin}, and {Rf} links the output back to the − input. What is the output voltage?',
  ans: { s: 'V_out', u: U.V, f: F.volt },
  v: {
    Vin: { d: 'signal in', min: .1, max: 1, def: .5, u: U.V, f: F.volt, two: 'Double the signal' },
    Rf: { d: 'feedback resistor', min: 2e3, max: 1e5, def: 2e4, log: true, u: U.ohm, f: F.ohm, two: 'Double the feedback resistor' },
    Rin: { d: 'input resistor', min: 2e3, max: 1e5, def: 1e4, log: true, u: U.ohm, f: F.ohm, two: 'Double the input resistor' }
  },
  right: '-(Rf/Rin) Vin',
  proof: 'The op-amp holds its − input at 0 V. The current `V_in/R_in` can’t go in there, so it all flows on through `R_f` and pulls the output down to `-V_in R_f/R_in`.',
  like: [
    ['-(1 + Rf/Rin) Vin', 'The 1 + belongs to the non-inverting amplifier. Here the gain is only `-R_f/R_in`.', 'missing'],
    ['-Rf Vin/(Rf + Rin)', '`R_f` shouldn’t be on the bottom. The − input is held at 0 V, so `R_in` alone sets the current.', 'missing'],
    ['(1 + Rf/Rin) Vin', "That's the non-inverting amplifier, with the signal on the + input."],
    ['Rf Vin/(Rf + Rin)', "That's a plain voltage divider, with no op-amp holding the − input at zero."],
    ['Rf Vin/Rin', 'The minus sign is missing. This amplifier turns the signal upside down.', 'sign']
  ],
  slips: ['Rf Vin/Rin', '-(Rin/Rf) Vin', '(1 + Rf/Rin) Vin', '-(1 + Rf/Rin) Vin', '-Rf Vin', '-Rf Vin/(Rf + Rin)'],
  main: [t => `The output sits at ${F.volt(t)}.`, u => `The output sits at ${F.volt(u)}.`],
  moments: [
    { n: 'Follow the current', by: 'bound', go: 'the current that goes in has to come out through `Rf`', sees: () => true, set: {},
      here: (t, p) => `${F.amp(p.Vin / p.Rin)} comes in, and the same ${F.amp(-t / p.Rf)} flows on through \`R_f\`.`,
      there: (u, t, p) => { const a = p.Vin / p.Rin, b = -u / p.Rf; return b < -1e-12 ? `${F.amp(a)} comes in from one side and ${F.amp(-b)} from the other, with nowhere to go.` : `${F.amp(a)} comes in, but ${F.amp(b)} flows on.` },
      s: (u, t, p) => -u / p.Rf < -1e-12 ? 88 : 72,
      why: 'No current goes into an ideal op-amp. Whatever comes through `R_in` has to leave through `R_f`.' },
    { n: 'Turn up the feedback', by: 'trend', go: 'make `Rf` bigger; the output has to grow', set: { Rf: 1e5 },
      here: t => `Five times the resistor, five times the output: ${F.volt(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ Rf: 2e4 }); return r < .99 ? `It gets quieter: ${F.volt(u)}.` : M.close(r, 1, 1e-3) ? 'It changes nothing.' : M.close(r, 5, 1e-3) ? `Five times the output, but at ${F.volt(u)} instead of ${F.volt(t)}.` : `Five times the resistor, ${times(r)} the output.` },
      s: (u, t, p, f) => { const r = u / f({ Rf: 2e4 }); return r < .99 ? 86 : M.close(r, 5, 1e-3) ? gap(u, t) - 4 : 60 },
      why: 'The same current has to cross a bigger resistor, and that takes a bigger voltage.' },
    { n: 'Feed it a wave', by: 'known', go: 'it has to come out upside down', set: { Rf: 2e4, Rin: 1e4, Vin: 1 },
      here: () => 'The wave comes out twice as tall and upside down.',
      there: u => `The wave comes out ${Math.abs(u) >= 1 ? sig(Math.abs(u)) + ' times as tall' : sig(1 / Math.abs(u)) + ' times smaller'}${u > 0 ? ', the same way up' : ' and upside down'}.`,
      s: (u, t) => u > 0 ? 76 : gap(u, t),
      why: 'To hold the − input at 0 V, the output has to pull down whenever the signal pushes up.' }
  ]
},
{
  id: 'light-into-water', start: 0, title: 'Light into water', area: 'Light and sound',
  ask: 'Light crosses from a material of index {n1} into one of index {n2}. It arrives at an angle {th1} from the normal. What is the sine of its angle on the far side?',
  ans: { s: 'sin θ2', u: U.one, f: F.num },
  v: {
    n1: { d: 'index on the near side', min: 1, max: 2.4, def: 1, u: U.one, f: F.num, from: 1, to: 1.5, two: 'Start in glass (1.5), not air' },
    n2: { d: 'index on the far side', min: 1, max: 2.4, def: 1.33, u: U.one, f: F.num, from: 1.2, to: 2.4, two: 'Double n₂' },
    th1: angle('arriving angle', 60)
  },
  ok: p => p.n1 >= 1 && p.n2 >= 1 && p.n1 * Math.sin(p.th1) <= p.n2,
  right: 'n1 sin(θ1)/n2',
  proof: 'Along the surface, the wave crests on the two sides have to line up. That is only possible if `n1 sin θ1 = n2 sin θ2`.',
  like: [
    ['n2 sin(θ1)/n1', '`n1` and `n2` have traded places.', 'swap'],
    ['sin(θ1)/n2', '`n1` is missing. This only works when the light starts in air.', 'missing'],
    ['n2/n1', "That's the sine of the critical angle, where light just fails to get through."]
  ],
  slips: ['n2 sin(θ1)/n1', 'n1 cos(θ1)/n2', 'sin(θ1)/n2', 'n1 n2 sin(θ1)', 'n1 θ1/n2', 'n1 sin(θ1)'],
  main: [ray, ray],
  below: [u => u < -1 ? ray(u) : `It bends back to the side it came from, at ${F.deg(Math.asin(-u))}.`, 'Light that crosses into water keeps going forwards.'],
  moments: [
    { n: 'Into a pool', by: 'known', go: 'light going into water bends towards the upright', set: { n1: 1, n2: 1.33, th1: 60 * RAD },
      here: t => `It bends towards the vertical, from 60° to ${F.deg(Math.asin(t))}.`,
      there: u => Math.abs(u) > 1 ? 'None of it gets in. The pool is a perfect mirror.' : Math.asin(u) > 60.01 * RAD ? `It bends away from the vertical, to ${F.deg(Math.asin(u))}.` : `It goes in at ${F.deg(Math.asin(u))}.`,
      s: (u, t) => u > 1 ? 95 : u > Math.sin(60.01 * RAD) ? 88 : gap(u, t) + 6,
      why: 'Light is slower in water, and a wave swings towards the side where it goes slower.' },
    { n: 'Straight down', by: 'edge', go: 'go straight in, `θ1 = 0`; it may not bend', set: { n1: 1, n2: 1.33, th1: 0 }, zero: true,
      here: () => 'It carries straight on.',
      there: u => Math.abs(u) > 1 ? 'It can’t get in, even straight down.' : `It swerves off at ${F.deg(Math.asin(u))}, for no reason.`, s: () => 94,
      why: 'Coming straight down, left and right look exactly the same. The light has no reason to pick one.' },
    { n: 'From under the water', by: 'edge', go: 'look up from under the water; past some angle nothing gets out', set: { n1: 1.33, n2: 1, th1: 60 * RAD }, agree: u => Math.abs(u) > 1,
      here: () => 'It can’t get out. From below, the surface is a mirror.',
      there: u => `It slips out at ${F.deg(Math.asin(u))}.`, s: () => 85,
      why: 'Beyond about 49° the light would have to bend past flat. Swimmers looking up see this mirror.' },
    { n: 'Glass into the same glass', by: 'equal', go: 'make both sides the same; it may not bend', set: { n1: 1.5, n2: 1.5, th1: 40 * RAD },
      here: () => 'It goes straight on, as if there were no surface.',
      there: u => Math.abs(u) > 1 ? 'It bounces off a surface that isn’t there.' : `It bends to ${F.deg(Math.asin(u))} at a surface that isn’t there.`, s: () => 86,
      why: 'If both sides are the same, nothing changes speed, so nothing should bend.' }
  ]
},
{
  id: 'two-slits', start: 0, title: 'Two slits', area: 'Light and sound', gate: [2016, 2022, 2023],
  ask: 'Light of wavelength {lam} passes through two slits a distance {d} apart and lands on a screen at distance {L}. How far apart are the bright stripes?',
  ans: { s: 'y', u: U.m, f: F.len },
  v: {
    lam: { d: 'wavelength', min: 400e-9, max: 700e-9, def: 600e-9, u: U.m, f: nm, from: 350e-9, to: 700e-9, two: 'Double the wavelength' },
    L: { d: 'distance to the screen', min: .5, max: 5, def: 2, u: U.m, f: F.len, two: 'Double the distance' },
    d: { d: 'gap between the slits', min: 5e-5, max: 1e-3, def: 2e-4, log: true, u: U.m, f: F.len, two: 'Double the slit gap' }
  },
  alias: { D: 'L' },
  right: 'λ L/d',
  proof: 'Moving over by one stripe makes one path exactly one `λ` longer. That extra path is about `d y/L`.',
  like: [
    ['λ L/(2d)', "That's from a bright stripe to the dark one next to it."],
    ['2 λ L/d', "That's two stripes over, or the width of the middle band from a single slit."]
  ],
  slips: ['λ d/L', 'd L/λ', 'L/(λ d)', 'λ L/(2d)', 'λ/d', 'λ L d'],
  main: [t => `The stripes are ${F.len(t)} apart.`, u => `The stripes are ${F.len(u)} apart.`],
  below: [u => `The stripes are ${F.len(u)} apart, which is closer than touching.`, 'No length can be below zero.'],
  moments: [
    { n: 'On the screen', by: 'known', go: 'stripes you can see are millimetres apart', set: {},
      here: t => `The stripes are ${F.len(t)} apart, easy to see.`,
      there: u => u < 1e-5 ? `The stripes are ${F.len(u)} apart, far too fine to see.` : u > 5 ? `The stripes are ${F.len(u)} apart. You'd never find the second one.` : `The stripes are ${F.len(u)} apart.`,
      s: (u, t) => u < 1e-5 || u > 5 ? 83 : gap(u, t),
      why: 'You can do this with a laser pointer and see the stripes with your own eyes, a few millimetres apart.' },
    { n: 'Slits closer together', by: 'trend', go: 'bring the slits together; the stripes have to spread', set: { d: 1e-4 },
      here: t => `The stripes spread out, to ${F.len(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ d: 2e-4 }); return M.close(r, 1, 1e-3) ? 'Nothing changes on the screen.' : r < 1 ? `The stripes squeeze together, to ${F.len(u)}.` : `The stripes spread out, to ${F.len(u)}.` },
      s: (u, t, p, f) => { const r = u / f({ d: 2e-4 }); return r < .999 ? 88 : M.close(r, 1, 1e-3) ? 82 : gap(u, t) - 4 },
      why: 'With closer slits, you have to go to a bigger angle before one path is a whole wave longer.' },
    { n: 'Move the screen back', by: 'trend', go: 'move the screen back; the stripes have to spread', set: { L: 4 },
      here: t => `Twice as far away, twice as wide: ${F.len(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ L: 2 }); return M.close(r, 1, 1e-3) ? `The stripes stay ${F.len(u)} apart.` : r < 1 ? `The stripes squeeze together, to ${F.len(u)}.` : M.close(r, 2, 1e-3) ? `Twice as wide, but ${F.len(u)} instead of ${F.len(t)}.` : `The stripes get ${times(r)} as wide: ${F.len(u)}.` },
      s: (u, t, p, f) => { const r = u / f({ L: 2 }); return M.close(r, 1, 1e-3) ? 84 : r < .999 ? 87 : gap(u, t) - 6 },
      why: 'The light leaves the slits at fixed angles, so the stripes keep spreading the further they go.' },
    { n: 'Red, then blue', by: 'trend', go: 'go from red to blue; the stripes have to close up', set: { lam: 650e-9 }, pair: { lam: 450e-9 },
      here: () => 'Red stripes are wider apart than blue ones.',
      there: (u, t, p, f) => { const b = f({ lam: 450e-9 }); return M.close(u, b, 1e-3) ? 'Red and blue make the same stripes.' : b > u ? 'Blue stripes are wider apart than red ones.' : `Red stripes are ${F.len(u)} apart.` },
      s: (u, t, p, f) => { const b = f({ lam: 450e-9 }); return M.close(u, b, 1e-3) ? 80 : b > u ? 86 : gap(u, t) - 6 },
      why: 'Red light has the longer wave, so you have to move further for the paths to differ by one.' }
  ]
},
{
  id: 'passing-siren', start: 0, title: 'Passing siren', area: 'Light and sound', sound: true,
  ask: 'An ambulance drives towards you at speed {v}, with a siren of frequency {f}. Sound travels at speed {c}. What frequency do you hear?',
  ans: { s: 'f′', u: U.hz, f: F.hz },
  v: {
    f: { d: 'frequency of the siren', min: 300, max: 1200, def: 700, u: U.hz, f: F.hz, two: 'Double the siren’s pitch' },
    v: { d: 'speed of the ambulance', min: 0, max: 100, def: 30, u: U.v, f: F.speed, two: 'Drive twice as fast' },
    c: { d: 'speed of sound', min: 250, max: 1500, def: 343, u: U.v, f: F.speed, two: 'Double the speed of sound' }
  },
  ok: p => p.v < p.c,
  right: 'f c/(c - v)',
  proof: 'Each crest sets off from a little closer than the one before, so they arrive squeezed together. The spacing shrinks from `c/f` to `(c - v)/f`.',
  like: [
    ['f(c + v)/(c - v)', "That's for an echo off something coming towards you."],
    ['f(c + v)/c', "That's for you driving towards a parked ambulance."],
    ['f c/(c + v)', "That's for an ambulance driving away from you."]
  ],
  slips: ['f c/(c + v)', 'f(c - v)/c', 'f(c + v)/c', 'f c/v', 'f(c + v)/(c - v)', 'f v/c'],
  main: [t => `You hear ${F.hz(t)}.`, u => `You hear ${F.hz(u)}.`],
  below: [u => `You hear nothing. ${F.hz(u)} is fewer than no waves a second.`, 'A count can’t go below zero.'],
  moments: [
    { n: 'It drives towards you', by: 'known', go: 'as it comes towards you, the note goes up', set: { f: 700, v: 30, c: 343 },
      here: t => `The siren sounds higher: ${F.hz(t)} instead of 700.`,
      there: (u, t, p) => M.close(u, p.f, 1e-3) ? 'The siren sounds just the same.' : u < p.f ? `The siren sounds lower: ${F.hz(u)} instead of 700.` : `The siren sounds higher: ${F.hz(u)} instead of 700.`,
      s: (u, t, p) => u < p.f * .999 ? 92 : M.close(u, p.f, 1e-3) ? 80 : gap(u, t) + 4,
      why: 'You know this sound: the pitch is high while it comes and drops as it passes.' },
    { n: 'Parked', by: 'edge', go: 'stop the ambulance, `v = 0`; nothing may change', set: { f: 700, v: 0, c: 343 },
      here: () => 'Parked, it sounds the way it should: 700 Hz.',
      there: u => u <= 0 ? 'A parked ambulance makes no sound at all.' : `A parked ambulance sounds like ${F.hz(u)}.`, s: () => 91,
      why: 'If nothing moves, nothing can change the pitch.' },
    { n: 'Nearly as fast as sound', by: 'edge', go: 'let it almost catch its own sound; the note has to shoot up', sees: (u, t) => !(u > t / 3), set: { f: 700, v: 330, c: 343 },
      here: t => `The pitch climbs almost out of hearing: ${F.hz(t)}.`,
      there: (u, t) => u > 20000 ? `The pitch climbs right out of hearing, to ${F.hz(u)}.` : `The pitch ${u < 700 ? 'drops' : u > t ? 'climbs' : 'only gets'} to ${F.hz(u)}.`, s: (u, t) => u > 20000 ? 55 : 63,
      why: 'The ambulance nearly keeps up with its own sound, so the crests pile up in front of it.' }
  ]
},
{
  id: 'guitar-string', title: 'Guitar string', area: 'Light and sound', sound: true,
  ask: 'A guitar string has length {L}, tension {T} and mass per metre {mu}. What is the frequency of the note it plays?',
  ans: { s: 'f', u: U.hz, f: F.hz },
  v: {
    L: { d: 'length', min: .2, max: 1, def: .65, u: U.m, f: F.len, two: 'Double the length' },
    T: { d: 'tension', min: 20, max: 200, def: 65, u: U.N, f: F.newton, two: 'Double the tension' },
    mu: { d: 'mass per metre', min: 4e-4, max: 8e-3, def: 1e-3, log: true, u: U.lin, f: F.gpm, two: 'Double the mass per metre' }
  },
  alias: { m: 'mu' },
  right: '√(T/μ)/(2L)',
  proof: 'The string holds one half-wave, so `λ = 2L`. Waves run along it at `√(T/μ)`, and frequency is speed over wavelength.',
  like: [
    ['√(T/μ)', "That's how fast waves run along the string, not how often it shakes."],
    ['√(T/μ)/L', "That's the second harmonic, an octave above the note.", 'number'],
    ['√(T/μ)/(4L)', "That's for a pipe closed at one end."]
  ],
  slips: ['√(μ/T)/(2L)', '√(T/μ)/L', '2L√(T/μ)', '√(Tμ)/(2L)', 'T/(2Lμ)', '2L√(μ/T)'],
  main: [t => `It plays ${F.hz(t)}${note(t) ? `, about ${note(t)}` : ''}.`, u => `It plays ${F.hz(u)}${note(u) ? `, about ${note(u)}` : u > 20000 ? ', too high to hear' : ', too low to hear'}.`],
  below: [u => `No note comes out. ${F.hz(u)} is fewer than no shakes a second.`, 'A count can’t go below zero.'],
  moments: [
    { n: 'Tighten the peg', by: 'trend', go: 'tighten the string; the note has to go up', set: { T: 130 }, from: { T: 65 },
      here: (t, p, g) => `The note goes up, from ${F.hz(g({ T: 65 }))} to ${F.hz(t)}.`,
      there: (u, t, p, f) => { const e = f({ T: 65 }); return M.close(u, e, 1e-3) ? 'The note stays the same.' : `The note goes ${u > e ? 'up' : 'down'}, from ${F.hz(e)} to ${F.hz(u)}.` },
      s: (u, t, p, f) => { const r = u / f({ T: 65 }); return r < .999 ? 93 : M.close(r, 1, 1e-3) ? 84 : gap(u, t) },
      why: 'A tighter string snaps back faster. Anyone who has tuned a guitar has heard it.' },
    { n: 'Press the middle fret', by: 'trend', go: 'halve the string; the note has to go up an octave', set: { L: .325 }, from: { L: .65 },
      here: t => `Half the string plays an octave higher: ${F.hz(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ L: .65 }); return M.close(r, 1, 1e-3) ? 'Half the string plays the same note.' : r < 1 ? `Half the string plays a lower note: ${F.hz(u)}.` : M.close(r, 2, 1e-3) ? `It goes up an octave, but to ${F.hz(u)} instead of ${F.hz(t)}.` : `Half the string plays ${times(r)} the frequency.` },
      s: (u, t, p, f) => { const r = u / f({ L: .65 }); return r < .999 ? 89 : M.close(r, 1, 1e-3) ? 84 : M.close(r, 2, 1e-3) ? gap(u, t) - 5 : 60 },
      why: 'Half the length means half the wavelength, and that doubles the frequency: one octave up.' },
    { n: 'A thicker string', by: 'trend', go: 'use a thicker string; the note has to go down', set: { mu: 4e-3 }, from: { mu: 1e-3 },
      here: t => `Four times as heavy, an octave lower: ${F.hz(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ mu: 1e-3 }); return M.close(r, 1, 1e-3) ? 'The thick string plays the same note.' : r > 1 ? `The thick string plays a higher note: ${F.hz(u)}.` : `The thick string plays ${F.hz(u)}.` },
      s: (u, t, p, f) => { const r = u / f({ mu: 1e-3 }); return r > 1.001 ? 87 : M.close(r, 1, 1e-3) ? 82 : gap(u, t) - 4 },
      why: 'A heavy string is slower to move. That’s why the low strings on a guitar are the thick ones.' },
    { n: 'Pluck it', by: 'known', go: 'a guitar’s open strings run from 82 to 330 Hz', sees: u => u < 80 || u > 340, set: {}, s: gap, why: 'These are close to the numbers for a real G string, which plays at 196 Hz.' }
  ]
},
{
  id: 'half-life', title: 'Half-life', area: 'Nuclear', gate: [2019],
  ask: 'A sample starts with {N0} radioactive atoms. Their half-life is {T}. How many are left after a time {t}?',
  ans: { s: 'N', u: U.one, f: F.num },
  v: {
    N0: { d: 'atoms at the start', min: 200, max: 5000, def: 1000, log: true, u: U.one, f: F.num, two: 'Start with twice as many' },
    t: { d: 'time', min: 0, max: 3e4 * YEAR, def: 5730 * YEAR, u: U.s, f: F.time, from: 5730 * YEAR, to: 11460 * YEAR, two: 'Wait for two half-lives, not one' },
    T: { d: 'half-life', min: 1e3 * YEAR, max: 2e4 * YEAR, def: 5730 * YEAR, log: true, u: U.s, f: F.time, two: 'Double the half-life' }
  },
  alias: { N: 'N0' },
  derive: p => ({ lam: Math.LN2 / p.T }),
  also: { lam: { d: 'decay constant', u: U.hz } },
  ok: p => p.t / p.T < 12,
  right: 'N0 (1/2)^(t/T)',
  proof: 'An atom doesn’t age. In every half-life each one has the same 50% chance of going, so half of whatever is left survives.',
  like: [
    ['N0/2 (t/T)', 'Halving once and multiplying by the time isn’t the same as halving again and again.', 'power'],
    ['N0 2^(t/T)', 'This doubles every half-life instead of halving. It needs ½ where the 2 is, or a minus sign in the power.', 'flip'],
    ['N0 e^(-t/T)', 'This treats `T` as the average lifetime. With a half-life, use a 2 in place of `e`, or put `ln 2` in the power.', 'number'],
    ['N0 (1 - (1/2)^(t/T))', "That's how many have decayed, not how many are left."],
    ['N0 (1 - t/(2T))', 'It isn’t the same number each half-life. It’s half of what is left.', 'other']
  ],
  slips: ['N0 2^(t/T)', 'N0 e^(-t/T)', 'N0 (1/2)^(T/t)', 'N0 (1 - t/(2T))', 'N0 (1 - (1/2)^(t/T))', 'N0/2 (t/T)'],
  main: [
    (t, p) => t < .5 ? 'Almost none are left.' : `Of ${whole(p.N0)} atoms, about ${whole(t)} ${Math.round(t) === 1 ? 'is' : 'are'} left.`,
    (u, t, p) => u > p.N0 * 1.0001 ? `There are ${whole(u)} atoms now, more than you started with.` : u < -.5 ? `There are ${whole(u)} atoms, fewer than none.` : u < .5 ? 'None are left.' : `Of ${whole(p.N0)} atoms, about ${whole(u)} ${Math.round(u) === 1 ? 'is' : 'are'} left.`
  ],
  moments: [
    { n: 'Day one', by: 'edge', go: 'put `t = 0`; all of them have to be there', set: { t: 0 },
      here: () => 'All 1,000 are still there.',
      there: u => Math.abs(u) < .5 ? 'The sample is empty before it starts.' : `There are ${sig(u)} before any time has passed.`, s: () => 91,
      why: 'At `t = 0` nothing has had time to happen. Any right formula has to give back `N0`.' },
    { n: 'Ten half-lives', by: 'edge', go: 'wait a long time; the number left has to shrink towards zero', set: { t: 57300 * YEAR },
      here: () => 'About 1 in 1,000 is left.',
      there: (u, t, p) => u > p.N0 * 1.01 ? `The sample has grown to ${sig(u)} atoms.` : u < 0 ? `There are ${sig(u)} atoms, fewer than none.` : u > 100 ? `${whole(u)} of them are still there.` : u < .5 ? 'None are left, most likely.' : `About ${whole(u)} in 1,000 ${Math.round(u) === 1 ? 'is' : 'are'} left.`,
      s: (u, t, p) => u > p.N0 * 1.01 ? 95 : u < 0 ? 93 : u > 100 ? 80 : gap(u, t) - 8,
      why: 'Atoms can decay, but nothing puts them back.' },
    { n: 'A pharaoh’s linen', by: 'known', go: 'cloth of a known age has been measured', set: { t: 3350 * YEAR },
      here: t => `${sig(t)} of every 1,000 are left. That’s how we can tell its age.`,
      there: (u, t, p) => u > p.N0 * 1.01 ? `There are ${sig(u)}, more than when it was woven.` : u <= 0 ? 'None are left.' : `${sig(u)} of every 1,000 are left.`, s: (u, t) => gap(u, t) + 2,
      why: 'Cloth of a known age has been measured, and the carbon-14 left in it follows this curve.' },
    { n: 'Two half-lives', by: 'known', go: 'after two half-lives, a quarter has to be left', num: true, set: { t: 11460 * YEAR },
      here: () => 'Half of a half is left: 250.',
      there: (u, t, p) => Math.abs(u) < .5 ? 'All of them are gone.' : u < 0 ? `There are ${sig(u)} atoms, fewer than none.` : u > p.N0 * 1.01 ? `There are ${sig(u)}, more than you started with.` : `${sig(u)} are left.`,
      s: (u, t) => Math.abs(u) < .5 ? 79 : gap(u, t) - 2,
      why: 'The second half-life takes half of the 500 that were left, not the other 500.' }
  ]
}
]

// ---------- getting them ready ----------

const WORDS = {
  th: ['θ', 'theta'], mu: ['μ', 'mu'], lam: ['λ', 'lambda'], hb: ['ħ', 'hbar'], om: ['ω', 'omega', 'w'], tau: ['τ', 'tau'],
  phi: ['φ', 'phi'], th1: ['θ1', 'theta1', 'θ', 'theta'], be: ['β', 'beta'], ga: ['γ', 'gamma'],
  ep: ['ε', 'epsilon', 'eps'], e0: ['ε0', 'epsilon0', 'eps0'], kap: ['κ', 'kappa'], lam1: ['λ1', 'lambda1'], lam2: ['λ2', 'lambda2']
}

function ready(q) {
  q.spec = q.v
  const all = { ...q.v, ...(q.also || {}) }
  q.names = {}
  for (const k of Object.keys(all)) for (const w of WORDS[k] || [k]) q.names[w] = k
  for (const [w, k] of Object.entries(q.alias || {})) q.names[w] = k // what other textbooks call it
  q.D = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.u]))
  q.S = M.samples(q.v, { derive: q.derive, ok: q.ok })
  q.G = M.samples(Object.fromEntries(Object.entries(q.v).map(([k, v]) => [k, v.angle ? { min: .1, max: 1.4 } : v.int ? { min: 1, max: 7, int: true } : { min: .4, max: 2.5 }])), { derive: q.derive, n: 40, seed: 11 })
  q.rightAst = M.parse(q.right, q.names)
  q.likeAst = (q.like || []).map(([e, say, fam]) => ({ ast: M.parse(e, q.names), say, fam }))
  q.def = fill(q, {})
  if (q.start == null) q.start = q.moments.length - 1 // the moment shown before you answer
  return q
}
function fill(q, set) {
  const p = {}
  for (const [k, v] of Object.entries(q.v)) p[k] = k in set ? set[k] : v.def
  if (q.tame) Object.assign(p, q.tame(p))
  if (q.derive) Object.assign(p, q.derive(p))
  return p
}

// A typed number: 9.8, 3e8 or 3 × 10^8
function literal(x) {
  if (x.t === 'num') return x.v
  if (x.t === '*' && x.a.t === 'num' && x.b.t === '^' && x.b.a.t === 'num' && x.b.a.v === 10 && !M.vars(x.b).size) return M.ev(x, {})
  return null
}
// People type 9.8 for g and 3e8 for c. Put the symbol back.
function unplug(a, q) {
  const missing = Object.entries({ g: 9.8, ...Object.fromEntries(Object.entries(q.v).filter(([, v]) => v.k).map(([k, v]) => [k, v.def])) })
    .filter(([k]) => k in q.v && !M.vars(a).has(k))
  if (!missing.length) return a
  const go = x => {
    const v = literal(x)
    if (v != null) {
      const hit = missing.find(([k, d]) => M.close(v, d, .012) || (k === 'g' && v === 10))
      if (hit) return M.vr(hit[0])
    }
    return { ...x, ...(x.a && { a: go(x.a) }), ...(x.b && { b: go(x.b) }) }
  }
  return go(a)
}

// Read what was typed. If any fair reading is right, it's right.
function judge(q, src) {
  const rs = M.readings(src, q.names).map(a => unplug(a, q))
  const good = rs.find(a => M.equal(a, q.rightAst, q.S, q.G))
  if (good) return { ok: true, ast: good }
  const ast = rs.find(a => !M.unitTrouble(a, q.D, q.ans.u)) || rs[0]
  if (!M.vars(ast).size) throw new M.ReadError("That's only a number. Type a formula with the letters above.")
  const d = M.decode(ast, { right: q.rightAst, S: q.S, G: q.G, spec: q.v, D: q.D, want: q.ans.u, like: q.likeAst })
  return { ok: false, ast, ...d, units: M.unitTrouble(ast, q.D, q.ans.u) }
}
const preview = (q, src) => {
  const rs = M.readings(src, q.names).map(a => unplug(a, q))
  return rs.find(a => !M.unitTrouble(a, q.D, q.ans.u)) || rs[0]
}

const law = (ast, q, p) => over => {
  const x = over ? { ...p, ...over } : p
  return M.ev(ast, q.derive && over ? { ...x, ...q.derive(x) } : x)
}

// What one moment looks like here and there
function tell(q, i, ast) {
  const m = i < 0 ? null : q.moments[i]
  return tellAt(q, m, fill(q, m ? m.set : {}), ast)
}
function tellAt(q, m, p, ast) {
  const f = law(ast, q, p), g = law(q.rightAst, q, p)
  const u = f(), t = g()
  const here = m && m.here ? m.here(t, p, g) : q.main[0](t, p, g)
  const dust = 1e-12 * Math.max(M.bulk(ast, p), M.bulk(q.rightAst, p))
  const alike = (a, b) => (!isFinite(a) && !isFinite(b)) || M.close(a, b, 1e-6) || Math.abs(a - b) < dust
  let same
  if (m && m.agree) same = m.agree(u, t, f, g, p)
  else if (m && m.zero) same = Math.abs(u - t) < 1e-9 * Math.abs(M.ev(q.rightAst, q.def)) || alike(u, t) // ours is zero, or as good as
  else if (m && m.tiny) same = M.close(u - p.tau, t - p.tau, .02)
  else same = alike(u, t) && (!m || !m.pair || alike(f(m.pair), g(m.pair)))
  const out = { p, u, t, f, g, here, same, pair: m && m.pair, from: m && m.from, lines: m && m.lines }
  if (same) return { ...out, there: 'The same as here.', s: 0, why: '' }
  if (u !== u) {
    return { ...out, there: `There is no answer at all. The formula ${M.breaks(ast, p) || 'falls apart'}.`, s: 89, why: (m && m.why) || 'A real situation always has an answer.' }
  }
  if (!isFinite(u)) {
    return { ...out, there: `The answer is infinite. The formula ${M.breaks(ast, p) || 'runs off past every number'}.`, s: 90, why: (m && m.why) || 'A real situation always has an answer you could measure.' }
  }
  if (u < 0 && t > 0 && q.below) return { ...out, there: q.below[0](u, t, p, f, m), s: 92, why: q.below[1] }
  const there = m && m.there ? m.there(u, t, p, f, g) : q.main[1](u, t, p, f, g)
  if (there.includes(BROKEN)) return { ...out, there: 'Part of this has no answer at all, so there is nothing to compare.', s: 45, why: m ? m.why : '' }
  if (there === here) return { ...out, same: true, there: 'The same as here.', s: 0, why: '' } // too close to tell apart
  const s = m && m.s ? Math.max(1, m.s(u, t, p, f, g)) : gap(u, t)
  return { ...out, there, s, why: m ? m.why : '' }
}
// The moment that gives the formula away most clearly
function best(q, ast) {
  const top = q.moments.map((m, i) => ({ i, ...tell(q, i, ast) })).reduce((a, b) => b.s > a.s ? b : a)
  if (top.s) return top
  // every moment agrees, so hunt for numbers where they don't
  const miss = p => { const u = M.ev(ast, p), t = M.ev(q.rightAst, p); return isFinite(u) ? Math.abs(u - t) / Math.abs(t || 1) : 1e9 }
  const p = q.S.reduce((a, b) => miss(b) > miss(a) ? b : a)
  return { i: -1, ...tellAt(q, null, p, ast) }
}

// What happens when one thing changes, here and there
function effects(q, ast) {
  return Object.entries(q.v).filter(([, v]) => !v.k).map(([k, v]) => {
    const from = v.from != null ? v.from : v.def, to = v.to != null ? v.to : v.def * 2
    const p = fill(q, { ...(v.base || {}), [k]: from })
    const a = M.effect(q.rightAst, p, k, to, q.derive), b = M.effect(ast, p, k, to, q.derive)
    return { k, label: v.two, here: change(a), there: change(b), same: M.close(a.ratio, b.ratio, 1e-6) || change(a) === change(b) }
  })
}
function change({ before, after, ratio: r }) {
  if (after !== after || before !== before) return 'no answer'
  if (!isFinite(after) || !isFinite(before)) return 'infinite'
  const tiny = 1e-12 * Math.max(Math.abs(before), Math.abs(after))
  if (Math.abs(after - before) <= tiny * 1e3) return 'no change'
  if (Math.abs(before) <= tiny) return 'starts from zero'
  if (Math.abs(after) <= Math.abs(before) * 1e-9) return 'drops to zero'
  if (r < 0) return 'flips sign'
  if (M.close(r, 1, 5e-4)) return 'barely changes'
  return r > 1 ? `× ${sig(r)}` : `÷ ${sig(1 / r)}`
}

P.forEach(ready)
// More problems can come from other files
const add = list => { for (const q of list) P.push(ready(q)) }

const api = { P, add, U, gv, constant, angle, massX, nm, BROKEN, KB, GN, F, sig, atoms, whole, law, judge, preview, lightName, tell, tellAt, best, effects, fill, colour, seen, note, orbitFate, planetR, climb, partner, RAD, C, EV, H, HB, ME, YEAR, EARTH, RE, gap, times, change }
if (typeof module !== 'undefined') module.exports = api
else root.Q = api
})(typeof self !== 'undefined' ? self : this)
