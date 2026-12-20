// More problems, picked from what the GATE physics papers (2007 to 2024, and 2026) keep coming
// back to. The wording, numbers and mistakes are all new. `gate` lists years I checked.
(function (root) {
'use strict'
const node = typeof module !== 'undefined'
const M = node ? require('./math.js') : root.M
const Q = node ? require('./problems.js') : root.Q
const { U, F, gv, constant, angle, massX, nm, sig, gap, times, C, EV, H, HB, ME, RE, KB, RAD, colour, seen, lightName, whole } = Q

const same = (a, b) => M.close(a, b, 1e-3)
// The sky's picture asks the formula about each colour against green, so its words have to as well
const tones = f => [450e-9, 650e-9].map(l => Math.max(0, f({ lam1: l, lam2: 550e-9 }) || 0))
const sky = f => { const [b, r] = tones(f); return b / r } // blue over red overhead, NaN when it's black
const dusk = f => { const [b, r] = tones(f); return Math.exp(2.4 * (b - r)) } // red over blue in the setting Sun
const mev = x => { const e = x / EV, a = Math.abs(e); return a === 0 ? '0 MeV' : a >= 1e9 ? `${sig(e / 1e9)} GeV` : a >= 1e5 ? `${sig(e / 1e6)} MeV` : a >= 1e3 ? `${sig(e / 1e3)} keV` : `${sig(e)} eV` }
const mass = x => `${sig(x * C * C / EV / 1e6)} MeV/c²`
const MEV = 1e6 * EV / (C * C), K0 = 8.9875518e9
const volts = x => { const a = Math.abs(x); return a === 0 ? '0 V' : a < 1e-12 ? `${sig(x)} V` : a < 1e-9 ? `${sig(x * 1e12)} pV` : a < 1e-6 ? `${sig(x * 1e9)} nV` : a < 1e-3 ? `${sig(x * 1e6)} µV` : a < 1 ? `${sig(x * 1e3)} mV` : `${sig(x)} V` }
const force = x => { const a = Math.abs(x); return a === 0 ? '0 N' : a < 1e-9 ? `${sig(x)} N` : a < 1e-6 ? `${sig(x * 1e9)} nN` : a < 1e-3 ? `${sig(x * 1e6)} µN` : a < 1 ? `${sig(x * 1e3)} mN` : `${sig(x)} N` }
const beats = w => `${sig(w / (2 * Math.PI))} times a second`
const celsius = T => T <= 0 ? 'below absolute zero' : `${sig(T - 273.15)} °C`
const oneIn = x => x > 1.0001 ? `${sig(x)} times as many as went in` : x <= 0 ? 'none' : x >= .1 ? F.pct(x) : `1 in ${sig(1 / x)}`
const litres = x => `${sig(x * 1e3)} litres`
Object.assign(F, { mev, volts, force, celsius, oneIn })
const block = (d, def, two) => ({ d, min: .1, max: 100, def, u: U.kg, f: F.kg, log: true, two })

Q.add([
{
  id: 'rolling-race', start: 1, title: 'Rolling race', area: 'Motion', gate: [2017],
  ask: 'Something round, of mass {m}, rolls down from height {h} without slipping. Its moment of inertia is {k} times that of a thin hoop. Gravity is {g}. How fast is it going at the bottom?',
  ans: { s: 'v', u: U.v, f: F.speed },
  v: {
    h: { d: 'height of the ramp', min: .2, max: 10, def: 2, log: true, u: U.m, f: F.len, two: 'Double the height' },
    k: { d: 'how hoop-like it is', min: 0, max: 1, def: .4, u: U.one, f: F.num, from: .4, to: 1, two: 'Swap a ball for a hoop' },
    g: gv, m: massX('mass', 2)
  },
  right: 'sqrt(2 g h/(1 + k))',
  proof: 'The drop gives `m g h`. Moving along takes `1/2 m v^2` of it and turning takes `1/2 k m v^2`, so `g h = 1/2 (1 + k) v^2`.',
  like: [
    ['sqrt(2 g h)', 'That’s for something that slides. A rolling thing also has to turn, and turning takes a share of the energy.', 'missing'],
    ['sqrt(2 g h/k)', 'That counts the turning and forgets that it moves along too.', 'missing'],
    ['sqrt(g h/(1 + k))', 'The ½ in `1/2 m v^2` got lost.', 'number']
  ],
  slips: ['sqrt(2 g h)', 'sqrt(g h/(1 + k))', 'sqrt(2 g h (1 + k))', 'sqrt(2 g h)/(1 + k)', 'sqrt(2 g h/k)', '2 g h/(1 + k)'],
  main: [t => `It reaches the bottom at ${F.speed(t)}.`, u => `It reaches the bottom at ${F.speed(u)}.`],
  below: [(u, t, p, f, m) => m && m.pair ? 'Both stay at the top, and neither arrives.' : 'It stays at the top and never arrives.', 'A speed can’t be below zero. Standing still is as slow as it gets.'],
  moments: [
    { n: 'A block of ice', by: 'edge', go: 'let nothing turn, `k = 0`; it has to arrive like something sliding', set: { k: 0 },
      here: t => `It slides without turning, and arrives at ${F.speed(t)}.`, there: u => `It arrives at ${F.speed(u)}.`,
      why: 'With nothing to turn, the whole drop goes into speed.' },
    { n: 'A ball against a hoop', by: 'trend', go: 'race a ball against a hoop; the hoop has to lose', set: { k: .4 }, pair: { k: 1 },
      here: (t, p, g) => `The ball wins, at ${F.speed(t)} against ${F.speed(g({ k: 1 }))}.`,
      there: (u, t, p, f) => { const w = f({ k: 1 }); return same(u, w) ? `It’s a dead heat, at ${F.speed(u)} each.` : u < w ? `The hoop wins, at ${F.speed(w)} against ${F.speed(u)}.` : `The ball wins, at ${F.speed(u)} against ${F.speed(w)}.` },
      s: (u, t, p, f) => { const w = f({ k: 1 }); return same(u, w) ? 90 : u < w ? 92 : gap(u, t) - 4 },
      why: 'A hoop keeps its mass out at the rim, so more of its energy is tied up in turning.' },
    { n: 'Count the energy', by: 'bound', go: 'add up the energy at the bottom; it has to match the drop', set: {}, sees: () => true,
      here: (t, p) => `${sig(p.m * p.g * p.h)} J of drop becomes ${sig(p.m * p.g * p.h)} J of moving and turning.`,
      there: (u, t, p) => `${sig(p.m * p.g * p.h)} J of drop becomes ${sig(.5 * (1 + p.k) * p.m * u * u)} J of moving and turning.`,
      s: (u, t) => u > t * 1.01 ? 84 : 64,
      why: 'The drop is all it has to spend, and nothing is lost when it rolls without slipping.' },
    { n: 'From the roof', by: 'trend', go: 'start four times as high; it has to arrive twice as fast', set: { h: 8 },
      here: t => `Four times the height, twice the speed: ${F.speed(t)}.`, there: (u, t, p, f) => `Four times the height makes it ${times(u / f({ h: 2 }))} as fast: ${F.speed(u)}.`,
      s: (u, t, p, f) => same(u / f({ h: 2 }), 2) ? gap(u, t) - 8 : 78,
      why: 'Energy grows with the square of speed, so four times the energy is only twice the speed.' }
  ]
},
{
  id: 'two-blocks-on-a-spring', start: 3, title: 'Two blocks on a spring', area: 'Motion', gate: [2011, 2013, 2016],
  derive: p => ({ mu: p.m1 * p.m2 / (p.m1 + p.m2) }), also: { mu: { d: 'reduced mass', u: U.kg } },
  ask: 'Two blocks, {m1} and {m2}, are joined by a spring of stiffness {k} and slide freely on ice. You squeeze them together and let go. What is the angular frequency of the wobble?',
  ans: { s: 'ω', u: U.hz, f: x => `${sig(x)} rad/s` },
  v: {
    m1: block('first block', 1, 'Double `m1`'), m2: block('second block', 2, 'Double `m2`'),
    k: { d: 'stiffness of the spring', min: 10, max: 1000, def: 100, log: true, u: [1, 0, -2, 0, 0], f: x => `${sig(x)} N/m`, two: 'Double the stiffness' }
  },
  right: 'sqrt(k (m1 + m2)/(m1 m2))',
  proof: 'Their shared centre of mass stays still and both blocks swing about it. The mass that counts is `m1 m2/(m1 + m2)`, which is always less than either block.',
  like: [
    ['sqrt(2 k/(m1 + m2))', 'That uses the average of the two masses. What counts is `m1 m2/(m1 + m2)`, which is smaller than either of them.', 'other'],
    ['sqrt(k/m1)', 'That’s `m1` on a spring fixed to a wall. Here the other end gives way too.', 'missing'],
    ['sqrt(k/m2)', 'That’s `m2` on a spring fixed to a wall. Here the other end gives way too.', 'missing'],
    ['sqrt(k/(m1 + m2))', 'Adding the masses would shake both blocks together, as one. They move against each other.', 'other'],
    ['sqrt(k m1 m2/(m1 + m2))', 'The mass that counts is `m1 m2/(m1 + m2)`, and it belongs underneath.', 'flip'],
    ['sqrt(k (m1 + m2)/(m1 m2))/(2π)', 'That’s how many wobbles a second. The question asks for the angular frequency, which is `2π` times that.', 'number']
  ],
  slips: ['sqrt(k/(m1 + m2))', 'sqrt(k m1 m2/(m1 + m2))', 'sqrt(k/m1)', 'sqrt(m1 m2/(k (m1 + m2)))', 'sqrt(k (m1 + m2)/(m1 m2))/(2π)', 'sqrt(2 k/(m1 + m2))'],
  main: [t => `They wobble ${beats(t)}.`, u => `They wobble ${beats(u)}.`],
  below: [u => `They wobble ${beats(u)}, which is fewer than none.`, 'A count can’t go below zero.'],
  moments: [
    { n: 'A block and a wall', by: 'edge', go: 'make `m2` enormous; it has to act like a wall', set: { m1: 1, m2: 1e4 },
      here: t => `The big one stays put and the small one swings ${beats(t)}.`,
      there: (u, t) => u < t / 20 ? `One wobble takes ${F.time(2 * Math.PI / u)}, as if the small one were heavy too.` : `The small one swings ${beats(u)}.`,
      s: (u, t) => u < t / 20 ? 88 : gap(u, t), why: 'A block ten thousand times heavier hardly moves, so this is just `m1` on a spring.' },
    { n: 'Make one lighter', by: 'trend', go: 'make one block lighter; the wobble has to speed up', set: { m1: .1 },
      here: t => `The light one buzzes: ${beats(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ m1: 1 }); return same(r, 1) ? `Nothing changes: ${beats(u)}.` : r < 1 ? `It gets slower: ${beats(u)}.` : r < 1.3 ? `It hardly notices: ${beats(u)}.` : `It speeds up, to ${beats(u)}.` },
      s: (u, t, p, f) => { const r = u / f({ m1: 1 }); return r < 1.001 ? 88 : r < 1.3 ? 80 : gap(u, t) - 4 },
      why: 'The same spring pushes a tenth of the mass, so it answers faster.' },
    { n: 'Twins', by: 'equal', go: 'make both blocks equal; each has to act as if tied to half the spring', set: { m1: 1, m2: 1 }, sees: () => true,
      here: t => `They mirror each other, ${beats(t)}.`, there: u => `They mirror each other, but ${beats(u)}.`, s: (u, t) => gap(u, t) + 2,
      why: 'The middle of the spring stays still. Half a spring is twice as stiff, so `ω = √(2k/m)`.' },
    { n: 'Carbon monoxide', by: 'known', num: true, go: 'carbon monoxide swallows infrared light of 4.7 µm', set: { m1: 1.9926e-26, m2: 2.656e-26, k: 1860 },
      here: t => `The molecule shakes 6.4 × 10¹³ times a second, so it swallows infrared light of ${F.len(2 * Math.PI * C / t)}.`,
      there: u => { const l = 2 * Math.PI * C / u; return `The molecule would swallow ${lightName(l)} of ${F.len(l)}.` }, s: (u, t) => gap(u, t) + 4,
      why: 'We can measure exactly which light carbon monoxide swallows. It’s how we find it in space, and in car exhausts.' }
  ]
},
{
  id: 'spinning-hoop', start: 0, title: 'Bead on a spinning hoop', area: 'Motion',
  ask: 'A bead slides freely on a hoop of radius {R} that spins about its upright diameter at {om} radians per second. Gravity is {g}. Spun fast enough, the bead climbs. How high above the bottom does it settle?',
  ans: { s: 'h', u: U.m, f: F.len },
  v: {
    R: { d: 'radius of the hoop', min: .2, max: 1, def: .5, u: U.m, f: F.len, two: 'Double the hoop' },
    om: { d: 'spin', min: 7.1, max: 30, def: 7.5, u: U.hz, f: x => `${sig(x)} rad/s`, two: 'Spin it twice as fast' },
    g: { ...gv, max: 10 }
  },
  ok: p => p.om ** 2 * p.R > p.g * 1.02,
  right: 'R - g/ω^2',
  proof: 'The hoop’s push has to hold the bead up and turn it in a circle. Balancing the two puts the bead a distance `g/ω^2` below the middle of the hoop.',
  like: [
    ['R - g/(2 ω^2)', 'The ½ belongs to energies. Here two forces balance, and there’s no ½ in either of them.', 'number'],
    ['g/ω^2', 'That’s how far the bead hangs below the middle. The question asks for its height above the bottom.', 'other'],
    ['ω^2 R^2/(2 g)', 'That turns speed into height, as if the bead had been thrown. It sits still on the hoop, held by forces that balance.', 'other'],
    ['R + g/ω^2', 'Gravity pulls the bead down from the middle, so this has to be subtracted.', 'sign']
  ],
  slips: ['R + g/ω^2', 'g/ω^2', 'ω^2 R^2/(2 g)', 'R - g/(2 ω^2)', 'R - ω^2/g', 'R (1 - g/ω)'],
  main: [(t, p) => perch(t, p), (u, t, p) => perch(u, p)],
  moments: [
    { n: 'Spin it like mad', by: 'edge', go: 'spin it without limit; it has to creep up to the middle and stop there', set: { om: 60 },
      here: t => `It creeps up to ${F.len(t)}, level with the middle of the hoop.`,
      there: (u, t, p) => perch(u, p),
      s: (u, t, p) => u > 2.02 * p.R ? 94 : u < .5 * p.R ? 90 : u > 1.01 * p.R ? 80 : same(u, t) ? 4 : gap(u, t),
      why: 'However fast it spins, something has to hold the bead up, and the hoop can only do that from below the middle.' },
    { n: 'Barely fast enough', by: 'edge', go: 'spin it just fast enough to lift; it has to start from the bottom', set: { om: 4.5 },
      here: t => `It has only just left the bottom: ${F.len(t)}.`, there: (u, t, p) => perch(u, p),
      s: (u, t, p) => u > .25 * p.R || u < 0 ? 86 : gap(u, t),
      why: 'Below a certain spin the bead just sits at the bottom, so the climb has to start from nothing.' },
    { n: 'On the Moon', by: 'trend', go: 'make gravity weaker; the bead has to climb', set: { g: 1.62 },
      here: t => `With less to hold up, it climbs to ${F.len(t)}.`,
      there: (u, t, p, f) => u >= 0 && u < f({ g: 9.8 }) ? `It sinks, to ${F.len(u)}.` : perch(u, p),
      s: (u, t, p, f) => u < f({ g: 9.8 }) ? 88 : gap(u, t),
      why: 'Gravity is the only thing pulling the bead down the hoop.' }
  ]
},
{
  id: 'tunnel-through-earth', start: 0, title: 'Tunnel through the Earth', area: 'Gravity',
  ask: 'You climb down a tunnel towards the centre of the Earth. Take the Earth as an even ball of radius {R}, with gravity {g} at the surface. How strong is gravity at a distance {r} from the centre?',
  ans: { s: 'a', u: U.a, f: F.acc },
  v: {
    r: { d: 'distance from the centre', min: 0, max: RE, def: RE / 2, u: U.m, f: F.len, from: RE / 4, to: RE / 2, two: 'Twice as far from the centre' },
    R: { d: 'radius of the Earth', min: RE, max: 2 * RE, def: RE, u: U.m, f: F.len, two: 'Double the planet, same `g`' },
    g: gv
  },
  ok: p => p.r <= p.R, // outside the Earth it's a different law
  right: 'g r/R',
  proof: 'Only the ball below you pulls; the shell above you cancels itself out. That ball’s mass grows as `r^3` and its pull fades as `r^2`, so one `r` is left. The field inside an even ball of charge works the same way.',
  like: [
    ['g (R - r)^2/R^2', 'That’s zero at the surface, where gravity should be `g`. Measure `r` from the centre, and it simply grows with `r`.', 'other'],
    ['g R^2/r^2', 'That’s right outside the Earth. Inside it, only the part below you pulls.', 'other'],
    ['g', 'Gravity doesn’t stay the same on the way down. The shell you leave above you stops counting.', 'missing'],
    ['g (1 - r/R)', 'That measures `r` from the surface down. It’s the distance from the centre.', 'other'],
    ['g r^3/R^3', 'That’s how much of the Earth is below you. You’re also closer to its centre, which makes it pull harder.', 'missing']
  ],
  slips: ['g R^2/r^2', 'g R/r', 'g r^2/R^2', 'g (1 - r/R)', 'g r^3/R^3', 'g (R - r)^2/R^2'],
  main: [t => `You’re pulled at ${F.acc(t)}.`, u => `You’re pulled at ${F.acc(u)}.`],
  below: [u => `You fall away from the centre, at ${F.acc(-u)}.`, 'Every bit of the Earth pulls you towards it, so you’re never pushed away.'],
  moments: [
    { n: 'At the very centre', by: 'edge', go: 'go to the centre, `r = 0`; the pull has to cancel out', set: { r: 0 }, zero: true,
      here: () => 'You float. Every side pulls you equally.', there: u => `You’re pulled at ${F.acc(u)}, but it can’t say which way.`, s: () => 93,
      why: 'There is as much Earth on one side of you as on the other, so no direction can win.' },
    { n: 'Back at the surface', by: 'edge', go: 'come back up, `r = R`; it has to be ordinary gravity', set: { r: RE },
      here: t => `It’s ordinary gravity: ${F.acc(t)}.`, there: u => u < .1 ? 'You’re weightless standing on the ground.' : `You’re pulled at ${F.acc(u)} standing on the ground.`, s: (u, t) => Math.abs(u) < .1 ? 94 : gap(u, t) + 20,
      why: 'Standing on the ground, you already know the answer.' },
    { n: 'Halfway down', by: 'trend', go: 'go deeper; the pull has to fade', set: { r: RE / 2 }, was: { r: RE },
      here: t => `Half the distance, half the pull: ${F.acc(t)}.`, there: (u, t, p) => u > p.g * 1.01 ? `The pull has grown to ${F.acc(u)}.` : `The pull is ${F.acc(u)}.`, s: (u, t, p) => u > p.g * 1.01 ? 86 : gap(u, t),
      why: 'An eighth of the Earth is still below you, and you’re twice as close to its centre: an eighth times four is a half.' }
  ]
},
{
  id: 'recoil', start: 0, title: 'Recoil', area: 'Relativity', gate: [2010, 2015, 2016, 2023],
  ask: 'A particle of mass {M}, at rest, turns into a lighter one of mass {m} and a flash of light. Light travels at {c}. How much energy does the flash carry?',
  ans: { s: 'E', u: U.J, f: mev },
  v: {
    M: { d: 'mass before', min: 600 * MEV, max: 2000 * MEV, def: 1000 * MEV, u: U.kg, f: mass, from: 800 * MEV, to: 1600 * MEV, two: 'Start twice as heavy' },
    m: { d: 'mass left over', min: 0, max: 500 * MEV, def: 400 * MEV, u: U.kg, f: mass, from: 200 * MEV, to: 400 * MEV, two: 'Leave twice as much' },
    c: constant('speed of light', C, U.v, F.speed)
  },
  right: '(M^2 - m^2) c^2/(2 M)',
  proof: 'The flash and the leftover particle fly apart with equal and opposite momentum. Put `E/c` for the flash into `(M c^2 - E)^2 = E^2 + m^2 c^4`, and `E^2` drops out.',
  like: [
    ['(M - m)^2 c^2/(2 M)', '`M^2 - m^2` isn’t `(M - m)^2`. Balancing energy and momentum gives a difference of squares.', 'other'],
    ['(M - m) c^2', 'That hands all the spare energy to the light. The other particle has to recoil, and that takes some of it.', 'missing'],
    ['(M^2 + m^2) c^2/(2 M)', 'That’s the energy of the particle left over, not of the light.', 'sign'],
    ['(M - m) c^2/2', 'They only share equally when nothing heavy is left over.', 'other']
  ],
  slips: ['(M - m) c^2', '(M^2 - m^2) c^2/M', '(M - m) c^2/2', '(M^2 + m^2) c^2/(2 M)', '(M - m)^2 c^2/(2 M)', '(M^2 - m^2) c/(2 M)'],
  main: [t => `The flash carries ${mev(t)}.`, u => `The flash carries ${mev(u)}.`],
  moments: [
    { n: 'Nothing left but light', by: 'edge', go: 'let `m = 0`; two flashes have to share it equally', set: { M: 135 * MEV, m: 0 },
      here: t => `A pion becomes two flashes of ${mev(t)} each.`,
      there: (u, t, p) => { const all = p.M * C * C; return u > all * 1.001 ? `One flash carries ${mev(u)}, out of only ${mev(all)}.` : u > all * .999 ? `One flash takes all ${mev(u)}, and the other gets nothing.` : `One flash gets ${mev(u)} and the other ${mev(all - u)}.` },
      s: () => 91, why: 'Two identical flashes flying apart can’t be told from each other, so neither can get more.' },
    { n: 'Balance the push', by: 'bound', go: 'compare the two pushes; they have to cancel', set: {}, sees: () => true,
      here: t => `The flash pushes one way and the particle the other, ${mev(t)}/c each.`,
      there: (u, t, p) => { const e = p.M * C * C - u, q2 = e * e - (p.m * C * C) ** 2; return e < p.m * C * C * .9999 ? 'There isn’t enough energy left to make the other particle.' : `The flash pushes with ${mev(u)}/c and the particle pushes back with ${mev(Math.sqrt(Math.max(0, q2)))}/c.` },
      s: (u, t, p) => p.M * C * C - u < p.m * C * C * .9999 ? 90 : 82,
      why: 'It started at rest. Nothing pushed it, so whatever flies off one way has to be matched the other way.' },
    { n: 'A small step down', by: 'edge', go: 'make the two masses nearly equal; the light has to take nearly all of the difference', set: { M: 1192.6 * MEV, m: 1115.7 * MEV },
      here: t => `Of the 76.9 MeV to spare, the flash takes ${mev(t)}.`, there: u => `Of the 76.9 MeV to spare, the flash takes ${mev(u)}.`,
      s: (u, t) => u > 1.01 * 76.9 * 1e6 * EV ? 88 : u < t * .7 ? 78 : gap(u, t),
      why: 'A heavy particle hardly moves when it recoils, so it keeps almost none of the energy.' }
  ]
},
{
  id: 'mirror-charge', start: 1, title: 'Charge near a metal wall', area: 'Electricity', gate: [2021],
  derive: p => ({ e0: 1 / (4 * Math.PI * p.k) }), also: { e0: { d: '1 / 4πk', u: [-1, -3, 4, 2, 0] } }, alias: { Q: 'q' },
  ask: 'A charge {q} hangs a distance {d} from a large sheet of metal that is connected to the ground. Coulomb’s constant is {k}. How hard is the charge pulled towards the metal?',
  ans: { s: 'F', u: U.N, f: force },
  v: {
    q: { d: 'charge', min: 1e-8, max: 1e-6, def: 2e-7, log: true, u: U.q, f: x => `${sig(x * 1e9)} nC`, two: 'Double the charge' },
    d: { d: 'distance to the metal', min: .01, max: 1, def: .1, log: true, u: U.m, f: F.len, two: 'Double the distance' },
    k: constant('Coulomb’s constant', K0, [1, 3, -4, -2, 0], x => `${sig(x)} N·m²/C²`)
  },
  right: 'k q^2/(4 d^2)',
  proof: 'The metal acts like an opposite charge the same distance behind it, as a mirror would. The two are `2d` apart, so `F = k q^2/(2 d)^2`.',
  like: [
    ['k q^2/d^2', 'The mirror charge sits as far behind the metal as the real one is in front, so they are `2d` apart, not `d`.', 'number'],
    ['k q^2/(2 d^2)', 'The whole `2d` has to be squared, which makes 4.', 'number'],
    ['k q/(4 d^2)', 'That’s the field at the charge. The force needs the charge once more.', 'power'],
    ['-k q^2/(4 d^2)', 'A minus sign often means “attracted”. But the question already asks how hard it’s pulled in, so here it would mean pushed away.', 'sign']
  ],
  slips: ['k q^2/d^2', 'k q^2/(2 d^2)', 'k q/(4 d^2)', 'k q^2/(4 d)', '4 k q^2/d^2', '-k q^2/(4 d^2)'],
  main: [(t, p) => `It is pulled in with ${force(t)}.`, u => u < 0 ? `It is pushed away with ${force(-u)}.` : `It is pulled in with ${force(u)}.`],
  moments: [
    { n: 'Look in the mirror', by: 'bound', go: 'draw the mirror charge and measure the gap between the two', set: {}, sees: () => true,
      here: (t, p) => `It feels an opposite charge ${F.len(2 * p.d)} away, as a mirror would show: ${force(t)}.`,
      there: (u, t, p) => u <= 0 ? `It is pushed away, with ${force(-u)}.` : `It feels a charge ${F.len(p.d * 2 * Math.sqrt(t / u))} away, and the mirror doesn’t sit there.`,
      s: u => u <= 0 ? 90 : 70, why: 'Charge in the metal spreads out until its surface is at zero volts. An opposite charge at the mirror spot does exactly the same.' },
    { n: 'Bring it closer', by: 'trend', go: 'halve the distance; the pull has to go up four times', set: { d: .05 },
      here: t => `Half the distance, four times the pull: ${force(t)}.`, there: (u, t, p, f) => u < 0 ? `Half the distance, and it’s pushed away ${times(u / f({ d: .1 }))} harder: ${force(-u)}.` : `Half the distance, ${times(u / f({ d: .1 }))} the pull: ${force(u)}.`,
      s: (u, t, p, f) => u < 0 ? 84 : same(u / f({ d: .1 }), 4) ? gap(u, t) - 8 : 78,
      why: 'Moving closer brings the mirror charge closer too, so the gap between them halves.' },
    { n: 'Make it negative', by: 'equal', go: 'flip the sign of the charge; it still has to be pulled in', set: { q: -2e-7 },
      here: t => `It’s still pulled in, with ${force(t)}.`, there: u => u < 0 ? `Now it is pushed away, with ${force(-u)}.` : `It’s still pulled in, with ${force(u)}.`, s: (u, t) => u < 0 ? 90 : gap(u, t) - 10,
      why: 'The mirror charge flips as well, and opposites still attract.' }
  ]
},
{
  id: 'falling-rod', start: 3, title: 'Rod falling past a magnet', area: 'Electricity',
  ask: 'A metal rod of mass {m} and length {L} slides down two upright rails. A resistor {R} joins the rails, and a magnetic field {B} points straight through the loop. Gravity is {g}. What steady speed does the rod reach?',
  ans: { s: 'v', u: U.v, f: F.speed },
  v: {
    m: { d: 'mass of the rod', min: .01, max: 1, def: .05, log: true, u: U.kg, f: F.kg, two: 'Double the mass' },
    L: { d: 'length of the rod', min: .1, max: 1, def: .4, log: true, u: U.m, f: F.len, two: 'Double the length' },
    R: { d: 'resistor', min: .1, max: 10, def: 1, log: true, u: U.ohm, f: F.ohm, two: 'Double the resistor' },
    B: { d: 'magnetic field', min: .2, max: 3, def: 1, log: true, u: U.T, f: F.tesla, two: 'Double the field' },
    g: gv
  },
  right: 'm g R/(B^2 L^2)',
  proof: 'Falling makes a voltage `B L v`, so a current `B L v/R` flows, and the magnet pushes back with `B^2 L^2 v/R`. The speed stops growing when that equals `m g`.',
  like: [['m g R/(B L)', 'One `B L` makes the current and a second one turns it into a push, so it has to be squared.', 'power']],
  slips: ['m g R/(B L)', 'm g B^2 L^2/R', 'm g/(B^2 L^2 R)', 'B^2 L^2/(m g R)', 'm g R/(2 B^2 L^2)', 'm g R/(B^2 L)'],
  main: [t => settles(t), u => settles(u)],
  below: [u => `The rod climbs by itself, at ${F.speed(-u)}.`, 'Gravity pulls the rod down, and the magnet can only slow it.'],
  moments: [
    { n: 'Switch the magnet off', by: 'edge', go: 'turn the field off; nothing may stop it speeding up', set: { B: 0 },
      here: () => 'It never settles. It just falls faster and faster.', there: u => Math.abs(u) < 1e-6 ? 'It hangs in mid-air with nothing holding it.' : settles(u), s: u => Math.abs(u) < 1e-6 ? 95 : 88,
      why: 'Without a field there is no current and no push, only gravity.' },
    { n: 'Perfect rails', by: 'edge', go: 'take the resistance away, `R = 0`; it has to barely move', set: { R: 0 }, zero: true,
      here: () => 'It barely moves. The slightest fall drives a huge current.', there: u => settles(u), s: () => 88,
      why: 'With no resistance, even a tiny speed makes a current big enough to hold the rod up.' },
    { n: 'A stronger magnet', by: 'trend', go: 'double the field; it has to fall four times slower', set: { B: 2 },
      here: t => `Twice the field, a quarter of the speed: ${F.speed(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ B: 1 }); return r > 1 ? `The stronger magnet lets it fall faster: ${F.speed(u)}.` : `Twice the field makes it ${times(1 / r)} slower: ${F.speed(u)}.` },
      s: (u, t, p, f) => { const r = u / f({ B: 1 }); return r > 1 ? 90 : same(r, .25) ? gap(u, t) - 8 : 76 },
      why: 'The field counts twice: once to make the current, and once to push on it.' },
    { n: 'A heavier rod', by: 'trend', go: 'make the rod heavier; it has to fall faster', set: { m: .2 },
      here: t => `Four times the weight, four times the speed: ${F.speed(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ m: .05 }); return r < 1 ? `The heavier rod falls slower: ${F.speed(u)}.` : `The heavier rod settles at ${F.speed(u)}.` },
      s: (u, t, p, f) => u < f({ m: .05 }) ? 88 : gap(u, t) - 4, why: 'More weight needs more push, and only more speed can make it.' }
  ]
},
{
  id: 'hall-voltage', start: 0, title: 'Sideways voltage', area: 'Solids', gate: [2010, 2015, 2016, 2022, 2023, 2024],
  ask: 'A current {I} flows along a strip of width {w} and thickness {t}, with a magnetic field {B} straight through its face. Every cubic metre holds {n} carriers of charge {q}. What voltage appears across the strip?',
  ans: { s: 'V_H', u: U.V, f: volts },
  v: {
    I: { d: 'current', min: .001, max: 5, def: .01, log: true, u: [0, 0, 0, 1, 0], f: F.amp, two: 'Double the current' },
    B: { d: 'magnetic field', min: .05, max: 5, def: .5, log: true, u: U.T, f: F.tesla, two: 'Double the field' },
    n: { d: 'carriers per cubic metre', min: 1e20, max: 1e29, def: 1e22, log: true, u: [0, -3, 0, 0, 0], f: x => `${sig(x)} per m³`, two: 'Double the carriers' },
    t: { d: 'thickness, along the field', min: 1e-6, max: 1e-2, def: 1e-4, log: true, u: U.m, f: F.len, two: 'Double the thickness' },
    w: { d: 'width, across the strip', min: 1e-3, max: .05, def: .01, log: true, u: U.m, f: F.len, x: true, two: 'Double the width' },
    q: { d: 'charge on each carrier', def: EV, min: EV / 2, max: EV * 2, log: true, u: U.q, f: F.coul, k: true }
  },
  alias: { d: 't', b: 'w', e: 'q' },
  right: 'I B/(n q t)',
  proof: 'Charge piles up at the edges until its push `q V/w` balances the magnet’s `q v B`. The drift speed is `v = I/(n q w t)`, so the width cancels.',
  like: [
    ['I B/(n q w)', 'That’s the width. The one that stays is the thickness, along the field.', 'swap'],
    ['I B/(n q)', 'That still needs dividing by the thickness. A thin strip squeezes the same current through faster.', 'missing']
  ],
  slips: ['I B/(n q w)', 'I B t/(n q)', 'n q t/(I B)', 'I B n/(q t)', 'I B/(n q)', 'I/(n q t B)'],
  main: [t => `The meter shows ${volts(t)}.`, u => `The meter shows ${volts(u)}.`],
  moments: [
    { n: 'Copper or silicon?', by: 'trend', go: 'use far fewer carriers; the voltage has to go up', set: { n: 1e22 }, was: { n: 8.5e28 }, pair: { n: 8.5e28 },
      here: (t, p, g) => `Silicon with a trace of impurity gives ${volts(t)}. Copper gives only ${volts(g({ n: 8.5e28 }))}.`,
      there: (u, t, p, f) => { const c = f({ n: 8.5e28 }); return Math.abs(c) > Math.abs(u) ? `Copper gives more, ${volts(c)} against ${volts(u)}.` : `Silicon gives ${volts(u)}, and copper ${volts(c)}.` },
      s: (u, t, p, f) => Math.abs(f({ n: 8.5e28 })) > Math.abs(u) ? 90 : gap(u, t) - 2,
      why: 'With fewer carriers, each has to move faster to make the same current, so the magnet pushes it harder.' },
    { n: 'No magnet', by: 'edge', go: 'take the magnet away, `B = 0`; the meter has to read zero', set: { B: 0 }, zero: true,
      here: () => 'The meter reads zero. Nothing pushes the carriers sideways.', there: u => `The meter shows ${volts(u)} with no magnet there.`, s: () => 92,
      why: 'Only the magnet pushes sideways. Without it, one edge is the same as the other.' },
    { n: 'A thinner strip', by: 'trend', go: 'make the strip thinner; the voltage has to go up', set: { t: 1e-5 },
      here: t => `Ten times thinner, ten times the voltage: ${volts(t)}.`,
      there: (u, t, p, f) => { const r = u / f({ t: 1e-4 }); return same(r, 1) ? `The thickness makes no difference: ${volts(u)}.` : r < 1 ? `The voltage drops, to ${volts(u)}.` : `It goes up ${times(r)}, to ${volts(u)}.` },
      s: (u, t, p, f) => u / f({ t: 1e-4 }) < 1.001 ? 88 : gap(u, t) - 6, why: 'The same current squeezed through a thinner strip has to move faster.' },
    { n: 'A wider strip', by: 'trend', go: 'make the strip wider; nothing may change', set: { w: .04 },
      here: t => `Nothing changes: ${volts(t)}.`,
      there: (u, t, p, f) => same(u, f({ w: .01 })) ? `Nothing changes: ${volts(u)}.` : `The wider strip gives ${volts(u)} instead of ${volts(f({ w: .01 }))}.`,
      s: (u, t, p, f) => same(u, f({ w: .01 })) ? gap(u, t) - 10 : 88, why: 'A wider strip slows the carriers down, but the voltage builds up over a longer way. The two cancel.' }
  ]
}
])
Q.add([
{
  id: 'blue-sky', start: 0, title: 'Blue sky', area: 'Light and sound',
  ask: 'Sunlight shakes the molecules in the air, and they send some of it off in every direction. They are far smaller than its waves. How many times as much does light of wavelength {lam1} scatter as light of wavelength {lam2}?',
  ans: { s: 'r', u: U.one, f: F.num },
  v: {
    lam1: { d: 'first wavelength', min: 380e-9, max: 750e-9, def: 450e-9, u: U.m, f: nm, from: 350e-9, to: 700e-9, two: 'Double the first wavelength' },
    lam2: { d: 'second wavelength', min: 380e-9, max: 750e-9, def: 650e-9, u: U.m, f: nm, from: 350e-9, to: 700e-9, two: 'Double the second wavelength' }
  },
  right: '(λ2/λ1)^4',
  proof: 'A shaking charge gives off light with a power that grows as `ω^4`. Since `ω` goes as `1/λ`, that’s `1/λ^4`.',
  like: [
    ['(λ2 - λ1)/λ1', 'That’s how much longer one wave is. How well they scatter goes by their ratio, raised to a power.', 'other'],
    ['(λ2/λ1)^2', 'That’s how the strength of the scattered wave goes. What you see is its power, which is the square of that.', 'power']
  ],
  slips: ['(λ2/λ1)^2', '(λ1/λ2)^4', 'λ2/λ1', '(λ2 - λ1)/λ1', '(λ1/λ2)^2', '(λ2/λ1)^3'],
  main: [t => `It scatters ${times(t)} as much.`, u => `It scatters ${times(u)} as much.`],
  moments: [
    { n: 'Look up', by: 'known', go: 'look at the sky; blue has to scatter a lot more than red', set: { lam1: 450e-9, lam2: 650e-9 },
      here: t => `The sky is blue. Blue scatters ${times(t)} as much as red.`,
      there: (u, t, p, f) => {
        const k = sky(f), h = k => k > 1.12 ? 'blue' : k > .89 ? 'white' : 'red'
        if (k !== k) return 'The sky is black in the middle of the day.'
        if (h(k) !== h(u)) return `The sky is ${h(k)}, and yet blue ${u > 0 ? `scatters ${u < 1 ? 'only ' : ''}${times(u)} as much as red` : 'doesn’t scatter at all'}.`
        return u > 2.5 ? `The sky is blue, but blue scatters ${times(u)} as much as red.` : u > 1.12 ? `The sky is a milky blue. Blue scatters only ${times(u)} as much as red.` : u > .89 ? 'The sky is white, because every colour scatters the same.' : u > 0 ? `The sky is red. Blue scatters only ${sig(u)} times as much.` : 'The sky is red, and blue doesn’t scatter at all.'
      },
      s: (u, t, p, f) => { const k = sky(f); return k !== k ? 94 : (k > 1.12) !== (u > 1.12) ? 88 : u > 2.5 ? gap(u, t) : u > 1.12 ? 82 : 94 }, why: 'Blue light has the shorter wave, so it shakes the air’s molecules faster, and they send more of it your way.' },
    { n: 'At sunset', by: 'trend', go: 'look at the Sun through a lot of air; it has to turn red', set: { lam1: 650e-9, lam2: 450e-9 }, low: true,
      here: t => `The Sun sets red. Red scatters only ${sig(t)} times as much as blue, so it gets through.`,
      there: (u, t, p, f) => { const k = dusk(f); return k > 4 ? `The Sun sets red, and red ${u > 0 ? `scatters ${times(u)} as much as blue` : 'doesn’t scatter at all'}.` : k > 1.3 ? 'The Sun sets pale yellow.' : k > .77 ? 'The Sun sets white, only dimmer.' : 'The Sun sets blue, as it really does on Mars. All the red has been lost on the way.' },
      s: (u, t, p, f) => { const k = dusk(f); return k > 4 ? Math.max(1, gap(u, t) - 4) : k > 1.3 ? 78 : 91 }, why: 'At sunset the light crosses about 40 times as much air. Whatever scatters easily is gone by the time it reaches you.' },
    { n: 'The same colour', by: 'equal', go: 'make both the same colour; the answer has to be 1', set: { lam1: 550e-9, lam2: 550e-9 },
      here: () => 'Green scatters exactly as much as green.', there: u => `Green scatters ${times(u)} as much as green.`, s: () => 93, why: 'Anything compared with itself has to come out as 1.' },
    { n: 'Half the wavelength', by: 'trend', go: 'halve the wavelength; scattering has to go up 16 times', set: { lam1: 350e-9, lam2: 700e-9 }, sees: () => true,
      here: () => 'Half the wavelength scatters 16 times as much.', there: u => same(u, 1) ? 'Half the wavelength makes no difference.' : `Half the wavelength scatters ${times(u)} as much.`, s: u => u < 1.01 ? 84 : 66,
      why: 'Twice the frequency, to the fourth power, is 16.' }
  ]
},
{
  id: 'no-glare', start: 0, title: 'Cutting the glare', area: 'Light and sound', gate: [2013, 2014, 2022],
  ask: 'Light travels in a material of index {n1} and some of it bounces off one of index {n2}. At one angle from the normal, the bounce is completely polarised, so polarised sunglasses can block it. What angle is that?',
  ans: { s: 'θ', u: U.one, f: F.deg },
  v: {
    n1: { d: 'index on the light’s side', min: 1, max: 2.5, def: 1, u: U.one, f: F.num, two: 'Double `n1`' },
    n2: { d: 'index on the other side', min: 1, max: 2.5, def: 1.33, u: U.one, f: F.num, two: 'Double `n2`' }
  },
  ok: p => p.n1 >= 1 && p.n2 >= 1,
  right: 'arctan(n2/n1)',
  proof: 'At this angle the bounced ray and the bent ray are at right angles, so Snell’s law reads `n1 sin θ = n2 cos θ`.',
  like: [
    ['arccos(n1/n2)', 'The bounced light and the bent light end up at right angles. With Snell’s law that makes `n2/n1` a tangent, not a cosine.', 'trig'],
    ['n2/n1', 'That’s the tangent of the angle. Take the arctan to get the angle.', 'trig'],
    ['arctan(n1/n2)', 'That’s the angle for light going the other way, out of the second material.', 'flip'],
    ['arcsin(n2/n1)', 'That’s the angle where light gets trapped inside. It’s a different effect, and it only happens coming from the denser side.', 'trig'],
    ['arcsin(n1/n2)', 'That’s where light gets trapped, for light going the other way.', 'trig']
  ],
  slips: ['arctan(n1/n2)', 'arcsin(n1/n2)', 'arcsin(n2/n1)', 'n2/n1', 'arccos(n1/n2)', 'arctan(n2/n1)/2'],
  main: [t => `The glare vanishes at ${F.deg(t)}.`, u => `The glare should vanish at ${F.deg(u)}.`],
  below: [u => `There is no such angle. ${F.deg(u)} is less than straight in.`, 'Angles here are counted from straight in, so none is below zero.'],
  moments: [
    { n: 'Look at a lake', by: 'known', num: true, go: 'try water; the glare goes at about 53°', set: {}, sees: u => Math.abs(u - .926) > .05,
      here: t => `At ${F.deg(t)} the glare is gone and you can see the fish.`, there: u => `At ${F.deg(u)} there is still glare, and no fish.`, s: () => 86,
      why: 'Anglers and photographers use this angle. Looking down at about 37° to the water, polarised lenses cut right through.' },
    { n: 'The two rays', by: 'bound', go: 'check the bounced and the bent ray; they have to be at right angles', set: { n2: 1.5 }, sees: () => true,
      here: () => 'The bounced ray and the bent ray are exactly 90° apart.', there: (u, t, p) => { const b = Math.asin(p.n1 / p.n2 * Math.sin(u)); return `The bounced ray and the bent ray are ${F.deg(Math.PI - u - b)} apart.` }, s: () => 80,
      why: 'Electrons in the glass shake along the direction of the bounced ray. They can’t send light that way, so none of that polarisation comes back.' },
    { n: 'Glass inside glass', by: 'equal', go: 'make both sides the same; it has to be 45°', set: { n1: 1.5, n2: 1.5 },
      here: t => `The light goes straight on, and the angle is ${F.deg(t)}.`, there: u => u > 1.57 ? `The light would have to skim along the surface, at ${F.deg(u)}.` : `The light goes straight on, and the angle is ${F.deg(u)}.`, s: (u, t) => gap(u, t) + 20,
      why: 'Nothing bends, so the bounced ray is at right angles to the straight one only at 45°.' },
    { n: 'From under the water', by: 'trend', go: 'look from the denser side; the angle has to drop below 45°', set: { n1: 1.33, n2: 1 },
      here: t => `From under the water, the angle drops to ${F.deg(t)}.`, there: u => u > Math.PI / 4 ? `From under the water, the angle is ${F.deg(u)}, still above 45°.` : `From under the water, the angle is ${F.deg(u)}.`, s: (u, t) => u > Math.PI / 4 ? 82 : gap(u, t) + 4,
      why: 'Coming out of water the ray bends away from the normal, so the right angle comes earlier.' }
  ]
},
{
  id: 'through-the-wall', start: 0, title: 'Through the wall', area: 'Quantum', gate: [2008, 2019],
  derive: p => ({ h: 2 * Math.PI * p.hb, kap: Math.sqrt(2 * p.m * (p.V - p.E)) / p.hb }), also: { h: { d: 'Planck’s constant', u: U.h }, kap: { d: '√(2m(V − E))/ħ', u: U.perm } }, alias: { V0: 'V', U0: 'V', U: 'V', a: 'L', d: 'L' },
  ask: 'An electron of mass {m} and energy {E} runs into a wall of height {V} and thickness {L}. It doesn’t have the energy to climb over. Roughly what fraction of such electrons turn up on the far side? Planck’s constant over `2π` is {hb}.',
  ans: { s: 'P', u: U.one, f: oneIn },
  v: {
    E: { d: 'energy of the electron', min: .1 * EV, max: 1.8 * EV, def: EV, u: U.J, f: F.ev, two: 'Double the energy', from: .5 * EV, to: EV },
    V: { d: 'height of the wall', min: 2 * EV, max: 10 * EV, def: 2 * EV, u: U.J, f: F.ev, two: 'Double the height' },
    L: { d: 'thickness of the wall', min: 5e-11, max: 1e-9, def: 4e-10, u: U.m, f: nm, two: 'Double the thickness' },
    m: constant('mass of an electron', ME, U.kg, F.kg), hb: constant('Planck’s constant over 2π', HB, U.h, x => `${sig(x)} J·s`)
  },
  ok: p => p.V > p.E * 1.05,
  right: 'e^(-2 L sqrt(2 m (V - E))/ħ)',
  proof: 'Inside the wall the wave fades as `e^(-κ x)`, with `κ = √(2 m (V - E))/ħ`. The chance is the square of the wave, and that puts a 2 in the exponent.',
  like: [
    ['1 - e^(-2 L sqrt(2 m (V - E))/ħ)', 'That’s the share that bounces back. The question asks how many get through.', 'other'],
    ['e^(-L sqrt(2 m (V - E))/ħ)', 'That’s how much of the wave is left. The chance is the wave squared, so the exponent doubles.', 'number'],
    ['e^(-2 L sqrt(2 m V)/ħ)', 'The electron already has energy `E`, so only the part of the wall above it counts, `V - E`.', 'missing'],
    ['e^(-2 L sqrt(2 m (E - V))/ħ)', 'The wall is higher than the electron’s energy, so this is the square root of something negative. It’s `V - E`.', 'sign'],
    ['E/V', 'That would make a higher wall a little harder to pass. Waves fade much faster than that.', 'other']
  ],
  slips: ['e^(-L sqrt(2 m (V - E))/ħ)', 'e^(2 L sqrt(2 m (V - E))/ħ)', 'e^(-2 L sqrt(2 m V)/ħ)', 'e^(-2 L sqrt(2 m (E - V))/ħ)', 'E/V', '1 - e^(-2 L sqrt(2 m (V - E))/ħ)'],
  main: [t => `${upTo(t)} get through.`, u => `${upTo(u)} get through.`],
  below: [() => 'Fewer than none get through.', 'A count can’t go below zero.'],
  moments: [
    { n: 'Count them', by: 'bound', go: 'count what comes out; it can’t be more than went in', set: {}, sees: u => u > 1 || u < 0,
      here: t => `Of 1,000 electrons, ${whole(1000 * t)} get through.`, there: u => `Of 1,000 electrons, ${whole(1000 * u)} get through.`, s: u => u > 1 ? 95 : u > .9 ? 80 : 60,
      why: 'Electrons can bounce back or slip through. They can’t multiply on the way.' },
    { n: 'No wall at all', by: 'edge', go: 'make the wall vanish, `L = 0`; they all have to get through', set: { L: 0 },
      here: () => 'There is no wall, and every electron gets through.', there: u => u <= 1e-9 ? 'There is no wall, and yet nothing gets through.' : `There is no wall, and yet only ${F.pct(u)} get through.`, s: () => 93,
      why: 'With nothing in the way, nothing can stop them.' },
    { n: 'Twice as thick', by: 'trend', go: 'double the thickness; far fewer have to get through', set: { L: 8e-10 },
      here: (t, p, g) => `Twice the wall turns ${oneIn(g({ L: 4e-10 }))} into ${oneIn(t)}.`,
      there: (u, t, p, f) => { const w = f({ L: 4e-10 }); return same(u, w) ? 'A thicker wall doesn’t stop a single one more.' : u > w ? `A thicker wall lets more through: ${oneIn(u)}.` : `Twice the wall turns ${oneIn(w)} into ${oneIn(u)}.` },
      s: (u, t, p, f) => { const w = f({ L: 4e-10 }); return same(u, w) ? 88 : u > w ? 92 : 58 }, why: 'Every extra slice of wall takes the same share of what’s left, so doubling the wall squares the chance.' },
    { n: 'Feel a single atom', by: 'known', go: 'pull a microscope needle back by 0.1 nm; the current has to drop about 9 times', set: { V: 5.5 * EV, E: EV, L: 6e-10 },
      sees: (u, t, p, f, g) => { const a = g({ L: 5e-10 }) / t, b = f({ L: 5e-10 }) / u; return b / a > 1.25 || a / b > 1.25 },
      here: (t, p, g) => `Pull a needle back by 0.1 nm and the current drops ${times(g({ L: 5e-10 }) / t)}. That’s how we see atoms.`,
      there: (u, t, p, f) => { const r = f({ L: 5e-10 }) / u; return same(r, 1) ? 'Pull a needle back by 0.1 nm and nothing changes. We’d never see an atom.' : r < 1 ? `Pull a needle back by 0.1 nm and the current goes up ${times(1 / r)}.` : `Pull a needle back by 0.1 nm and the current drops ${times(r)}.` },
      s: (u, t, p, f) => { const r = f({ L: 5e-10 }) / u; return r < 1.001 ? 86 : 64 }, why: 'A scanning tunnelling microscope runs on this. One atom’s bump changes the current so much that you can trace its outline.' }
  ]
},
{
  id: 'bicycle-pump', start: 0, title: 'Bicycle pump', area: 'Heat',
  ask: 'Air at temperature {T1} fills a pump of volume {V1}. You push it in fast, down to volume {V2}, and no heat has time to get out. Air’s heat capacity ratio is {ga}. How hot does it get?',
  ans: { s: 'T_2', u: U.K, f: celsius },
  v: {
    T1: { d: 'temperature at the start', min: 200, max: 500, def: 300, u: U.K, f: F.kelvin, two: 'Start twice as hot' },
    V1: { d: 'volume at the start', min: 2e-4, max: 5e-3, def: 1e-3, log: true, u: [0, 3, 0, 0, 0], f: litres, two: 'Double the volume at the start' },
    V2: { d: 'volume at the end', min: 1e-4, max: 5e-3, def: 2.5e-4, log: true, u: [0, 3, 0, 0, 0], f: litres, two: 'Double the volume at the end' },
    ga: { d: 'heat capacity ratio', min: 1.05, max: 1.67, def: 1.4, u: U.one, f: F.num, from: 1.4, to: 5 / 3, two: 'Swap air for helium' }
  },
  ok: p => p.ga > 1,
  right: 'T1 (V1/V2)^(γ - 1)',
  proof: 'Pushing does work on the air, and all of it stays inside as heat. That keeps `T V^(γ - 1)` the same from start to finish.',
  like: [
    ['T1 (V1/V2)^(1/γ)', 'That power turns a ratio of pressures into a ratio of volumes. From volumes to temperature it’s `γ - 1`.', 'power'],
    ['T1 (V1/V2)^γ', 'That’s how the pressure grows. The temperature has one power less.', 'power'],
    ['T1 (V2/V1)^(γ - 1)', 'The volumes are the wrong way round. As it stands, squeezing the air would cool it.', 'flip'],
    ['T1', 'That’s for pushing slowly, so the heat can leak away as you go.', 'missing'],
    ['T1 V2/V1', 'That’s for a gas kept at the same pressure. Here the pressure shoots up.', 'other'],
    ['T1 V1/V2', 'That needs the power `γ - 1`. Only part of the squeeze turns into heat.', 'power']
  ],
  slips: ['T1 (V1/V2)^γ', 'T1 (V2/V1)^(γ - 1)', 'T1', 'T1 V2/V1', 'T1 V1/V2', 'T1 (V1/V2)^(1/γ)'],
  main: [t => `The air ends up at ${celsius(t)}.`, u => `The air ends up at ${celsius(u)}.`],
  below: [() => 'The air is colder than absolute zero.', 'At absolute zero there’s no heat left to take away, so nothing can be colder.'],
  moments: [
    { n: 'Start a diesel', by: 'known', go: 'squeeze air 18 times, as a diesel engine does; it has to get hot enough to light the fuel', set: { V1: 1.8e-3, V2: 1e-4 }, sees: u => u < 500 || u > 2000,
      here: t => `Squeezed 18 times, the air reaches ${celsius(t)} and the fuel lights by itself.`,
      there: u => u < 500 ? `Squeezed 18 times, the air is at ${celsius(u)}. The fuel never lights.` : u > 2000 ? `Squeezed 18 times, the air reaches ${celsius(u)}, and the engine melts.` : `Squeezed 18 times, the air reaches ${celsius(u)}.`,
      s: (u, t) => u < 500 ? 92 : u > 2000 ? 90 : gap(u, t), why: 'A diesel engine has no spark plugs. The squeeze alone has to make the air hot enough.' },
    { n: 'Let it expand', by: 'trend', go: 'let the air expand instead; it has to cool', set: { V2: 2e-3 },
      here: t => `It cools to ${celsius(t)}. Rising air does this, and it makes clouds.`,
      there: (u, t, p) => same(u, p.T1) ? `It stays at ${celsius(u)}.` : u > p.T1 ? `It warms up to ${celsius(u)} by expanding.` : `It cools to ${celsius(u)}.`,
      s: (u, t, p) => same(u, p.T1) ? 80 : u > p.T1 ? 91 : gap(u, t), why: 'Expanding air pushes on its surroundings, and it pays for that with its own heat.' },
    { n: 'Helium instead', by: 'trend', go: 'swap air for helium; it has to get hotter', set: { ga: 5 / 3 },
      here: t => `Helium gets hotter than air would: ${celsius(t)}.`,
      there: (u, t, p, f) => { const a = f({ ga: 1.4 }); return same(u, a) ? `Helium and air end up the same: ${celsius(u)}.` : u < a ? `Helium stays cooler than air would: ${celsius(u)}.` : `Helium gets to ${celsius(u)}.` },
      s: (u, t, p, f) => { const a = f({ ga: 1.4 }); return same(u, a) ? 76 : u < a ? 84 : gap(u, t) - 4 }, why: 'Helium atoms can’t spin up like air’s molecules, so all the work goes into moving faster, and that’s temperature.' },
    { n: 'Leave it alone', by: 'equal', go: 'don’t move the handle; the temperature has to stay', set: { V2: 1e-3 },
      here: t => `Nothing moves, and it stays at ${celsius(t)}.`, there: u => `Nothing moves, and it goes to ${celsius(u)}.`, s: () => 93, why: 'No push, no work, no change.' }
  ]
},
{
  id: 'two-choices', start: 2, title: 'Two choices', area: 'Heat', gate: [2011, 2016, 2017],
  derive: p => ({ be: 1 / (p.k * p.T) }), also: { be: { d: '1 / kT', u: [-1, -2, 2, 0, 0] } }, alias: { kB: 'k', E: 'ep', Δ: 'ep' },
  ask: 'Each atom in a crystal can have energy zero or energy {ep}, and nothing else. Boltzmann’s constant is {k}. What’s the average energy of an atom at temperature {T}?',
  ans: { s: 'U', u: U.J, f: F.ev },
  v: {
    ep: { d: 'energy of the upper level', min: .005 * EV, max: .2 * EV, def: .05 * EV, log: true, u: U.J, f: F.ev, two: 'Double the gap' },
    T: { d: 'temperature', min: 20, max: 5000, def: 300, log: true, u: U.K, f: F.kelvin, two: 'Double the temperature' },
    k: constant('Boltzmann’s constant', KB, U.kb, x => `${sig(x)} J/K`)
  },
  right: 'ε/(e^(ε/(k T)) + 1)',
  proof: 'The upper level is `e^(-ε/(k T))` times as likely as the lower one. Divide by both chances together, `1 + e^(-ε/(k T))`, to get an average.',
  like: [
    ['ε/(e^(ε/(k T)) - 1)', 'That’s for a whole ladder of levels, like a light wave has. With only two levels it’s a plus.', 'sign'],
    ['ε e^(-ε/(k T))', 'The odds are right, but they still have to be divided by the total, `1 + e^(-ε/(k T))`.', 'missing'],
    ['ε/(e^(-ε/(k T)) + 1)', 'That puts most of the atoms in the upper level. The sign in the exponent is the other way round.', 'sign'],
    ['k T', 'That’s for something that can take any energy at all. These atoms only have two choices.', 'other'],
    ['ε/2', 'That’s where it ends up when it’s very hot. Before that, fewer than half are up.', 'missing']
  ],
  slips: ['ε/(e^(ε/(k T)) - 1)', 'ε e^(-ε/(k T))', 'ε/(e^(-ε/(k T)) + 1)', 'k T', 'ε/2', 'ε/(e^(k T/ε) + 1)'],
  main: [(t, p) => `${upShare(t, p)} of 100 atoms are up.`, (u, t, p) => `${upShare(u, p)} of 100 atoms are up.`],
  moments: [
    { n: 'Near absolute zero', by: 'edge', go: 'take away all the heat; every atom has to drop to the bottom', set: { T: 4 }, zero: true,
      here: () => 'Every atom sits at the bottom.', there: (u, t, p) => `With no heat left, each atom still holds ${F.ev(u)}.`, s: () => 91, why: 'Lifting an atom takes energy, and there is none to be had.' },
    { n: 'As hot as you like', by: 'edge', go: 'make it enormously hot; half have to be up, and no more', set: { T: 1e6 },
      here: t => `Half the atoms are up, and it levels off at ${F.ev(t)}.`,
      there: (u, t, p) => u > p.ep * 1.01 ? `Each atom holds ${F.ev(u)}, though the top level has only ${F.ev(p.ep)}.` : u > p.ep * .99 ? 'Every single atom is up.' : u < p.ep * .01 ? 'All the heat in the world can’t lift an atom.' : `${upShare(u, p)} of 100 atoms are up.`,
      s: (u, t, p) => u > p.ep * 1.01 ? 95 : u > p.ep * .99 || u < p.ep * .01 ? 90 : gap(u, t) + 10, why: 'Heat shakes atoms up and down equally often. The best it can do is spread them evenly over the two levels.' },
    { n: 'Count the atoms', by: 'bound', go: 'count the atoms that are up; heat can’t lift more than half', set: { T: 1500 }, sees: (u, t, p) => u > p.ep * .505,
      here: (t, p) => `${upShare(t, p)} of 100 atoms are up.`, there: (u, t, p) => u > p.ep * 1.005 ? `${upShare(u, p)} of 100 atoms are up, and that’s more than there are.` : `${upShare(u, p)} of 100 atoms are up.`,
      s: (u, t, p) => u > p.ep * 1.005 ? 94 : u > p.ep * .505 ? 86 : gap(u, t) + 4, why: 'The lower level is always the more likely one, so it always holds more than half.' }
  ]
},
{
  id: 'warm-planet', start: 0, title: 'Warm planet', area: 'Heat',
  alias: { D: 'd' },
  ask: 'A black planet of radius {R}, with no air, circles at distance {d} from a star of radius {Rs} and surface temperature {Ts}. It spins, so the heat spreads evenly. What temperature does it settle at?',
  ans: { s: 'T', u: U.K, f: celsius },
  v: {
    Ts: { d: 'temperature of the star', min: 2500, max: 12000, def: 5772, u: U.K, f: F.kelvin, two: 'Double the star’s temperature' },
    Rs: { d: 'radius of the star', min: 1e8, max: 5e9, def: 6.957e8, log: true, u: U.m, f: F.len, two: 'Double the star’s radius' },
    d: { d: 'distance to the star', min: 2e10, max: 6e12, def: 1.496e11, log: true, u: U.m, f: F.len, two: 'Double the distance' },
    R: { d: 'radius of the planet', min: 1e6, max: 1e8, def: RE, log: true, u: U.m, f: F.len, x: true, two: 'Double the planet' }
  },
  right: 'Ts sqrt(Rs/(2 d))',
  proof: 'It catches light on a disc, `π R^2`, and gives off heat from the whole ball, `4 π R^2`. So `T^4 = Ts^4 Rs^2/(4 d^2)`, and its own size cancels.',
  like: [
    ['Ts sqrt(Rs/d)', 'That lets only a disc give off heat. The whole ball glows, and that’s 4 times the surface.', 'number'],
    ['Ts sqrt(Rs/(4 d))', 'The 4 is under a fourth root, so it comes out as √2.', 'number'],
    ['Ts Rs/(2 d)', 'Heat given off grows as `T^4`, so there’s a fourth root to take. That leaves a square root here.', 'power']
  ],
  slips: ['Ts sqrt(Rs/d)', 'Ts Rs/(2 d)', 'Ts sqrt(d/(2 Rs))', 'Ts (Rs/d)^2', 'Ts sqrt(Rs/(4 d))', 'Ts sqrt(R/(2 d))'],
  main: [t => `It settles at ${celsius(t)}.`, u => `It settles at ${celsius(u)}.`],
  below: [() => 'The planet is colder than absolute zero.', 'At absolute zero there’s no heat left to take away, so nothing can be colder.'],
  moments: [
    { n: 'Put Earth there', by: 'known', num: true, go: 'put in Earth and the Sun; it has to come out near 5 °C', set: {}, sees: u => u < 240 || u > 320,
      here: t => `A black Earth without air sits at ${celsius(t)}.`, there: u => u < 1 ? `Earth sits at ${celsius(u)}, a hair above absolute zero.` : u < 240 ? `Earth sits at ${celsius(u)}, and every ocean is solid ice.` : u > 373 ? `Earth sits at ${celsius(u)}, and the oceans have boiled away.` : `Earth sits at ${celsius(u)}.`,
      s: (u, t) => u < 240 || u > 373 ? 90 : gap(u, t) + 20, why: 'Earth reflects a third of the light, which cools it, and its air traps heat, which warms it. The two nearly cancel.' },
    { n: 'Out to Neptune', by: 'trend', go: 'move it further out; it has to get colder', set: { d: 4.5e12 }, was: { d: 1.496e11 },
      here: t => `Thirty times further out, it’s ${celsius(t)}.`, there: (u, t, p, f) => u > f({ d: 1.496e11 }) ? `Thirty times further from the star, it’s hotter: ${celsius(u)}.` : `Thirty times further out, it’s ${celsius(u)}.`,
      s: (u, t, p, f) => u > f({ d: 1.496e11 }) ? 93 : gap(u, t) + 2, why: 'The light spreads over a sphere that grows as the square of the distance.' },
    { n: 'Touching the star', by: 'bound', go: 'put it right at the star; it can’t get hotter than the star itself', set: { d: 6.957e8 }, sees: (u, t, p) => u > p.Ts * 1.0001,
      here: (t, p) => `It reaches ${sig(t)} K, cooler than the star’s ${sig(p.Ts)} K.`, there: (u, t, p) => u > p.Ts * 1.0001 ? `It reaches ${sig(u)} K, hotter than the star that heats it.` : same(u, p.Ts) ? `It reaches ${sig(u)} K, exactly as hot as the star.` : `It reaches ${sig(u)} K.`,
      s: (u, t, p) => u > p.Ts * 1.0001 ? 94 : gap(u, t), why: 'Heat never flows on its own from something cooler to something hotter.' },
    { n: 'A bigger planet', by: 'trend', go: 'make the planet bigger; nothing may change', set: { R: 7e7 },
      here: t => `Eleven times bigger, and still ${celsius(t)}.`, there: (u, t, p, f) => same(u, f({ R: RE })) ? `Eleven times bigger, and still ${celsius(u)}.` : `Eleven times bigger, and it goes from ${celsius(f({ R: RE }))} to ${celsius(u)}.`,
      s: (u, t, p, f) => same(u, f({ R: RE })) ? gap(u, t) - 12 : 89, why: 'A bigger planet catches more light and gives off more heat, by exactly the same factor.' }
  ]
},
{
  id: 'spinning-molecule', start: 0, title: 'Spinning molecule', area: 'Atoms', gate: [2011, 2012, 2021, 2026],
  derive: p => ({ h: 2 * Math.PI * p.hb }), also: { h: { d: 'Planck’s constant', u: U.h } }, alias: { l: 'J', j: 'J' },
  ask: 'A molecule with moment of inertia {I} is in rotational level {J}. Planck’s constant over `2π` is {hb}. How much energy lifts it to the next level up?',
  ans: { s: 'ΔE', u: U.J, f: F.ev },
  v: {
    J: { d: 'level it starts in', min: 0, max: 8, def: 1, int: true, u: U.one, f: F.num, from: 1, to: 2, two: 'Start one level up' },
    I: { d: 'moment of inertia', min: 1e-47, max: 1e-44, def: 1.45e-46, log: true, u: [1, 2, 0, 0, 0], f: x => `${sig(x)} kg·m²`, two: 'Double the moment of inertia' },
    hb: constant('Planck’s constant over 2π', HB, U.h, x => `${sig(x)} J·s`)
  },
  right: '(J + 1) ħ^2/I',
  proof: 'Level `J` has energy `J (J + 1) ħ^2/(2 I)`. Take that away from `(J + 1)(J + 2) ħ^2/(2 I)`, the next one up, and `(J + 1) ħ^2/I` is left.',
  like: [
    ['J (J + 1) ħ^2/(2 I)', 'That’s the energy of level `J` itself. The question asks for the step to the next one.', 'other'],
    ['J ħ^2/I', 'That’s the step down to the level below.', 'other'],
    ['(2 J + 1) ħ^2/(2 I)', 'That would be right if the energy grew as `J^2`. It grows as `J (J + 1)`.', 'other'],
    ['ħ^2/I', 'That’s only the first step. They get bigger as you climb.', 'missing']
  ],
  slips: ['J (J + 1) ħ^2/(2 I)', 'J ħ^2/I', '(J + 1) ħ^2/(2 I)', '(2 J + 1) ħ^2/(2 I)', '(J + 1) ħ^2 I', 'ħ^2/I'],
  main: [t => `The next step takes ${F.ev(t)}.`, u => `The next step takes ${F.ev(u)}.`],
  below: [u => `It gives off ${F.ev(-u)} by spinning faster.`, 'Spinning faster always takes energy.'],
  moments: [
    { n: 'Start from rest', by: 'edge', go: 'start from `J = 0`; the first step has to cost something', set: { J: 0 }, sees: u => Math.abs(u) < 1e-30,
      here: t => `Getting it to spin at all takes ${F.ev(t)}.`, there: u => Math.abs(u) < 1e-30 ? 'It starts spinning for free.' : `Getting it to spin at all takes ${F.ev(u)}.`, s: (u, t) => Math.abs(u) < 1e-30 ? 92 : gap(u, t),
      why: 'A molecule can’t spin just a little. The gentlest spin it can have already costs this much.' },
    { n: 'Look at its lines', by: 'trend', go: 'climb one level at a time; the steps have to go 1, 2, 3, 4', set: { J: 3 }, sees: (u, t, p, f) => !same(f({ J: 1 }) / f({ J: 0 }), 2),
      here: () => 'Its lines sit at 1, 2, 3 and 4 times the first. They’re evenly spaced.',
      there: (u, t, p, f, g) => { const a = [0, 1, 2, 3].map(J => f({ J }) / g({ J: 0 })); return a[3] < .01 || a[3] > 1e4 ? `Its lines are nowhere near ours: ${F.ev(f({ J: 0 }))} for the first.` : same(a[0], a[3]) ? 'Its lines all sit in the same place, so there is only one.' : `Its lines sit at ${sig(a[0])}, ${sig(a[1])}, ${sig(a[2])} and ${sig(a[3])} times our first.` },
      s: (u, t, p, f) => same(f({ J: 1 }) / f({ J: 0 }), 2) ? gap(u, t) : 84, why: 'Evenly spaced lines are the fingerprint of something spinning, and you can read the size of the molecule off the spacing.' },
    { n: 'Cold gas in space', by: 'known', num: true, go: 'try carbon monoxide; its first line is at 2.6 mm', set: { J: 0 },
      here: t => `Carbon monoxide between the stars glows at ${F.len(H * C / t)}. Radio telescopes map whole galaxies with it.`,
      there: u => Math.abs(u) < 1e-30 ? 'Carbon monoxide between the stars doesn’t glow at all.' : `Carbon monoxide between the stars glows at ${F.len(H * C / u)}.`, s: (u, t) => Math.abs(u) < 1e-30 ? 88 : gap(u, t) + 10,
      why: 'The gas there is a few degrees above absolute zero, and this is the only step it can afford.' }
  ]
},
{
  id: 'crystal-mirror', start: 0, title: 'X-rays off a crystal', area: 'Solids', gate: [2011, 2014, 2022],
  alias: { m: 'n' },
  ask: 'X-rays hit a crystal whose layers of atoms are {d} apart. Bright reflection number {n} shows up when they meet the layers at angle {th}. What’s their wavelength?',
  ans: { s: 'λ', u: U.m, f: nm },
  v: {
    d: { d: 'distance between layers', min: 1e-10, max: 1e-9, def: 2.82e-10, u: U.m, f: nm, two: 'Double the spacing' },
    th: angle('angle from the layers', 15.9), n: { d: 'number of the reflection', min: 1, max: 4, def: 1, int: true, u: U.one, f: F.num, from: 1, to: 2, two: 'Use the second reflection' }
  },
  right: '2 d sin(θ)/n',
  proof: 'The ray off the next layer goes `d sin θ` further on the way in, and again on the way out. That has to be `n` whole waves.',
  like: [
    ['d sin(θ)/n', 'That counts the extra path on the way in. It’s there again on the way out.', 'number'],
    ['2 d cos(θ)/n', 'The angle here is measured from the layers, not from the normal, so it’s a sine.', 'trig']
  ],
  slips: ['d sin(θ)/n', '2 d cos(θ)/n', '2 d sin(θ)', '2 n d sin(θ)', '2 d tan(θ)/n', 'n/(2 d sin(θ))'],
  main: [t => `The wavelength is ${nm(t)}.`, u => `The wavelength is ${nm(u)}.`],
  below: [u => `The wave would have to be ${nm(u)} long, which is shorter than nothing.`, 'No length can be below zero.'],
  moments: [
    { n: 'Straight down', by: 'edge', go: 'send them straight at the layers; the extra path has to be down and back, `2 d`', set: { th: Math.PI / 2 },
      here: (t, p) => `The second ray goes ${nm(t)} further: down one gap and back.`, there: (u, t, p) => Math.abs(u) < 1e-16 ? 'The second ray goes no further at all, though it’s one layer deeper.' : `The wave would have to be ${nm(u)}, and down and back is ${nm(2 * p.d)}.`, s: (u, t) => Math.abs(u) < 1e-16 ? 93 : gap(u, t) + 8,
      why: 'Straight in and straight out, the extra distance is just the gap, twice.' },
    { n: 'Skim the surface', by: 'edge', go: 'skim along the layers, `θ = 0`; there can’t be any extra path', set: { th: 0 }, zero: true,
      here: () => 'Both rays travel the same distance, so there’s no wave to measure.', there: u => `Both rays travel the same distance, and yet the wave comes out as ${nm(u)}.`, s: () => 90, why: 'Along the layers, going one layer deeper takes you no further.' },
    { n: 'Rock salt', by: 'known', num: true, go: 'try rock salt; copper’s X-rays come out at 0.154 nm', set: {},
      here: t => `Copper’s X-rays come out at ${nm(t)}.`, there: u => `Copper’s X-rays come out at ${nm(u)}.`, s: (u, t) => gap(u, t) + 6, why: 'This line is how nearly every crystal has been measured, so its wavelength is known to many digits.' },
    { n: 'In step or not', by: 'bound', go: 'count the waves in the extra path; it has to be a whole number', set: { n: 3, th: 48 * RAD }, sees: (u, t, p) => { const k = 2 * p.d * Math.sin(p.th) / u; return Math.abs(k - 3) > .01 },
      here: () => 'The second ray is exactly 3 waves behind, so the two add up.', there: (u, t, p) => { const k = 2 * p.d * Math.sin(p.th) / u, off = Math.abs(k - Math.round(k)); return off > .02 ? `The second ray is ${sig(k)} waves behind, so the two don’t line up.` : `The second ray is ${same(k, 1) ? '1 wave' : `${sig(k)} waves`} behind, not 3.` }, s: (u, t, p) => { const k = 2 * p.d * Math.sin(p.th) / u; return Math.abs(k - Math.round(k)) > .02 ? 85 : 72 },
      why: 'Reflection number 3 means 3 whole waves of extra path.' }
  ]
}
])

const ALU = 4.48e-26, CELL = 3e-10, TWIN = 6e9, thz = w => `${sig(w / (2 * Math.PI) / 1e12)} THz`
const every = x => `${sig(x)} per m³`, pico = x => `${sig(x * 1e12)} pm`, fm = x => Math.abs(x) < 1e-11 ? `${sig(x * 1e15)} fm` : F.len(x)
const amps = x => { const a = Math.abs(x); return a === 0 ? '0 A' : a < 1e-14 ? `${sig(x)} A` : a < 1e-9 ? `${sig(x * 1e12)} pA` : a < 1e-6 ? `${sig(x * 1e9)} nA` : F.amp(x) }
const tesla = x => Math.abs(x) < 1 ? `${sig(x * 1e3)} mT` : F.tesla(x)
Object.assign(F, { pico, fm, amps })
const filled = (u, p) => Math.pow(Math.max(0, 2 * p.m * u), 1.5) / (3 * Math.PI ** 2 * p.hb ** 3) // how many electrons fit below an energy u
Q.add([
{
  id: 'chain-of-atoms', start: 3, title: 'Chain of atoms', area: 'Solids', gate: [2008, 2016],
  ask: 'Atoms of mass {m} sit in a row, {a} apart. Springs of stiffness {C} join each one to the next. A wave of wave number {k} runs along the row. What is its angular frequency?',
  alias: { K: 'C', M: 'm', q: 'k', d: 'a' }, ok: p => p.k * p.a < 3.1,
  ans: { s: 'ω', u: U.hz, f: x => `${sig(x)} rad/s` },
  v: {
    k: { d: 'wave number', min: 1e8, max: 1.04e10, def: 6e9, u: U.perm, f: F.per, two: 'Halve the wavelength', from: 3e9, to: 6e9 },
    a: { d: 'distance between atoms', min: 1e-10, max: 5e-10, def: CELL, log: true, u: U.m, f: F.len, two: 'Space them wider', from: 1.5e-10, to: 3e-10 },
    C: { d: 'stiffness of each spring', min: 2, max: 200, def: 20, log: true, u: [1, 0, -2, 0, 0], f: x => `${sig(x)} N/m`, two: 'Double the stiffness' },
    m: { d: 'mass of an atom', min: 5e-27, max: 4e-25, def: ALU, log: true, u: U.kg, f: F.kg, two: 'Double the mass' }
  },
  right: '2 sqrt(C/m) sin(k a/2)',
  proof: 'Each atom is pulled by the springs on both sides, so `m ω^2 = 2 C (1 - cos(k a))`. Since `1 - cos(k a) = 2 sin(k a/2)^2`, the root is simple.',
  like: [
    ['sqrt(C/m) sin(k a/2)', 'There’s a spring on both sides of every atom, and that leaves a 2 in front.', 'number'],
    ['2 sqrt(C/m) sin(k a)', 'That stops the row when neighbours swing opposite ways, which is when the springs work hardest. It’s half of `k a`.', 'number'],
    ['sqrt(C/m) k a', 'That’s right for long waves, which don’t notice single atoms. When a wave is only a few atoms long, it has to level off.', 'missing'],
    ['2 sqrt(C/m) cos(k a/2)', 'That makes the longest waves the fastest. When the whole row moves together, no spring is stretched at all.', 'trig']
  ],
  slips: ['sqrt(C/m) k a', 'sqrt(C/m) sin(k a/2)', '2 sqrt(C/m) sin(k a)', '2 sqrt(C/m) cos(k a/2)', '2 sqrt(m/C) sin(k a/2)', '4 (C/m) sin(k a/2)^2'],
  main: [t => `The atoms shake at ${thz(t)}.`, u => `The atoms shake at ${thz(u)}.`],
  moments: [
    { n: 'The whole row at once', by: 'edge', go: 'make the wave endlessly long, `k = 0`; every atom moves together and no spring is stretched', set: { k: 0 }, zero: true,
      here: () => 'The whole row moves as one, and nothing pulls it back.', there: u => `The whole row moves as one, and still shakes at ${thz(u)}.`, s: () => 91, why: 'A spring only pulls when one end moves more than the other.' },
    { n: 'Neighbours swing apart', by: 'edge', go: 'give neighbours opposite swings, `k a = π`; the row can’t shake any faster than that', set: { k: Math.PI / CELL },
      here: t => `Every other atom goes the opposite way, at ${thz(t)}. The row can’t shake faster.`, there: (u, t) => Math.abs(u) < t * 1e-6 ? 'Every other atom goes the opposite way, and yet nothing shakes.' : `Every other atom goes the opposite way, at ${thz(u)}.`,
      s: (u, t) => Math.abs(u) < t * 1e-6 ? 92 : gap(u, t) + 4, why: 'Then every spring is squeezed or stretched from both ends, and the row is as stiff as it gets.' },
    { n: 'One motion, two names', by: 'equal', go: 'compare `k` with `2π/a - k`; the atoms make the same motion, only mirrored, so both must give the same', set: { k: TWIN }, pair: { k: 2 * Math.PI / CELL - TWIN },
      here: t => `These two waves move the atoms the same way, only mirrored, and both give ${thz(t)}.`,
      there: (u, t, p, f) => { const w = f({ k: 2 * Math.PI / p.a - p.k }); return same(u, w) ? `Both waves give ${thz(u)}.` : `The same motion, only mirrored, and yet one wave gives ${thz(u)} and the other ${thz(w)}.` },
      s: (u, t, p, f) => same(u, f({ k: 2 * Math.PI / p.a - p.k })) ? gap(u, t) : 88, why: 'A wave in a row of atoms only exists where there are atoms. What it would do in between means nothing.' },
    { n: 'Knock on one end', by: 'known', go: 'try a very long wave, which is just sound; aluminium carries it at about 6 km/s', set: { k: 1e8 },
      here: (t, p) => `Long waves run along at ${F.speed(t / p.k)}. That’s the speed of sound in aluminium.`, there: (u, t, p) => `Long waves run along at ${F.speed(u / p.k)}.`,
      sees: (u, t) => Math.abs(Math.log(Math.abs(u) / t)) > .22, why: 'A wave thousands of atoms long is ordinary sound.' }
  ]
},
{
  id: 'warm-silicon', start: 3, title: 'Warm silicon', area: 'Solids', gate: [2024],
  ask: 'In pure silicon, an electron needs an energy {Eg} to break free. Every cubic metre has room for {N} free ones. Boltzmann’s constant is {k}. How many are there in a cubic metre at temperature {T}?',
  alias: { kB: 'k', E: 'Eg', Ni: 'N' },
  ans: { s: 'n', u: [0, -3, 0, 0, 0], f: every },
  v: {
    Eg: { d: 'energy to break free', min: .3 * EV, max: 3 * EV, def: 1.12 * EV, log: true, u: U.J, f: F.ev, two: 'Double the gap', from: .56 * EV, to: 1.12 * EV },
    T: { d: 'temperature', min: 150, max: 1200, def: 300, log: true, u: U.K, f: F.kelvin, two: 'Double the temperature' },
    N: { d: 'places for free electrons', min: 5e24, max: 1e26, def: 2.5e25, log: true, u: [0, -3, 0, 0, 0], f: every, two: 'Double the places' },
    k: constant('Boltzmann’s constant', KB, U.kb, x => `${sig(x)} J/K`)
  },
  right: 'N e^(-Eg/(2 k T))',
  proof: 'Every electron that breaks free leaves a hole, so there are as many of one as of the other. Their product is `N^2 e^(-Eg/(k T))`, and each is its square root.',
  like: [
    ['N e^(-Eg/(k T))', 'Breaking free makes two things at once, an electron and a hole, and they share the cost. Each one pays `Eg/2`.', 'number'],
    ['N e^(Eg/(2 k T))', 'That gives more electrons than there are places for them. The exponent needs a minus.', 'sign'],
    ['N e^(-2 k T/Eg)', 'The exponent is upside down. As it stands, silicon would conduct best when it’s frozen.', 'flip'],
    ['N k T/Eg', 'That only compares the heat with the gap. The odds of collecting that much heat by luck shrink exponentially.', 'missing'],
    ['N/(e^(Eg/(k T)) + 1)', 'That makes one electron pay for the whole gap. It’s shared with the hole, which makes it `Eg/2`.', 'number']
  ],
  slips: ['N e^(-Eg/(k T))', 'N e^(Eg/(2 k T))', 'N e^(-2 k T/Eg)', 'N k T/Eg', 'N/(e^(Eg/(k T)) + 1)'],
  main: [t => `${spare(t)} free in every cubic metre.`, u => `${spare(u)} free in every cubic metre.`],
  below: [() => 'Fewer than none are free.', 'A count can’t go below zero.'],
  moments: [
    { n: 'Deep cold', by: 'edge', go: 'cool it towards absolute zero; not one electron can break free', set: { T: 20 }, zero: true,
      here: () => 'Not one electron is free. It’s a perfect insulator.', there: u => `${spare(u)} still free in every cubic metre.`, s: () => 91, why: 'With no heat around, nothing can pay the price of breaking free.' },
    { n: 'Close the gap', by: 'edge', go: 'let breaking free cost nothing; every place has to fill up, as in a metal', set: { Eg: 1e-9 * EV },
      here: t => `Every place is taken, all ${sig(t)} of them. With no gap, it’s a metal.`, there: (u, t) => u < t * 1e-6 ? 'Breaking free costs nothing, and nobody does it.' : u > t * 1.01 ? `${sig(u)} of them are free, which is more than there are places for.` : `It costs nothing, and still only ${F.pct(u / t)} of the places fill up.`,
      s: (u, t) => u < t * 1e-6 || u > t * 1.01 ? 92 : 80, why: 'When there’s nothing to pay, nothing holds the electrons back.' },
    { n: 'Ten degrees warmer', by: 'known', go: 'warm it by ten degrees; a silicon chip then leaks about twice as much', set: { T: 300 }, pair: { T: 310 },
      here: (t, p, g) => `Ten degrees warmer, and there are ${times(g({ T: 310 }) / t)} as many.`, there: (u, t, p, f) => { const r = f({ T: 310 }) / u; return same(r, 1) ? 'Ten degrees warmer, and nothing changes.' : r < 1 ? `Ten degrees warmer, and only ${F.pct(r)} of them are left.` : `Ten degrees warmer, and there are ${times(r)} as many.` },
      s: (u, t, p, f) => { const r = f({ T: 310 }) / u; return r <= 1.001 ? 90 : Math.abs(Math.log(r / 2.01)) > .22 ? 76 : gap(u, t) }, why: 'That’s why a hot chip leaks more current, and gets hotter still.' },
    { n: 'On your desk', by: 'bound', go: 'count the free electrons against the places for them; there can’t be more', set: {}, sees: (u, t, p) => u > p.N * 1.001,
      here: (t, p) => `Only 1 place in ${sig(p.N / t)} is taken, so pure silicon hardly conducts.`, there: (u, t, p) => u > p.N * 1.001 ? `${sig(u / p.N)} electrons crowd into every single place.` : u > p.N * .01 ? `${F.pct(u / p.N)} of the places are taken. It conducts like a metal.` : `Only 1 place in ${sig(p.N / u)} is taken.`,
      s: (u, t, p) => u > p.N * 1.001 ? 95 : u > p.N * .01 ? 84 : gap(u, t), why: 'At room temperature heat comes in packets of about a fortieth of an electronvolt, and breaking free costs far more.' }
  ]
},
{
  id: 'floating-magnet', start: 2, title: 'Floating magnet', area: 'Solids', gate: [2019],
  ask: 'Below the temperature {Tc}, lead loses all its resistance and pushes magnetic fields out. At absolute zero it can keep out a field of {B0}. How strong a field can it keep out at temperature {T}?',
  alias: { H0: 'B0', t: 'T' }, ok: p => p.T < .97 * p.Tc,
  ans: { s: 'B_c', u: U.T, f: tesla },
  v: {
    T: { d: 'temperature', min: .5, max: 9, def: 4.2, u: U.K, f: F.kelvin, two: 'Double the temperature', from: 2.1, to: 4.2 },
    Tc: { d: 'where it turns ordinary', min: 2, max: 20, def: 7.19, log: true, u: U.K, f: F.kelvin, two: 'Double the limit', from: 7.19, to: 14.38 },
    B0: { d: 'field it keeps out when coldest', min: .01, max: .5, def: .0803, log: true, u: U.T, f: tesla, two: 'Double the field' }
  },
  right: 'B0 (1 - T^2/Tc^2)',
  proof: 'This one was measured first and explained later. The limit starts level at absolute zero and falls away as `T^2`, reaching zero at `Tc`.',
  like: [
    ['B0 (1 - T/Tc)', 'The first degree of warming hardly hurts, and the last ones hurt most. That’s a square, not a straight line.', 'power'],
    ['B0 (1 - Tc^2/T^2)', 'The temperatures are the wrong way round. That’s below zero whenever it’s cold enough to work.', 'flip'],
    ['B0 (1 + T^2/Tc^2)', 'That makes it stronger as it warms up. Heat is what ruins it.', 'sign'],
    ['B0 sqrt(1 - T^2/Tc^2)', 'There’s no square root here. The limit falls in a steady slope as it reaches `Tc`.', 'power'],
    ['B0 (1 - T/Tc)^2', 'Square the temperatures, not the whole bracket.', 'power'],
    ['B0 T^2/Tc^2', 'That’s the part it loses to heat. Take it away from the whole.', 'missing']
  ],
  slips: ['B0 (1 - T/Tc)', 'B0 (1 - Tc^2/T^2)', 'B0 (1 + T^2/Tc^2)', 'B0 sqrt(1 - T^2/Tc^2)', 'B0 (1 - T/Tc)^2', 'B0 T^2/Tc^2'],
  main: [t => holds(t), u => holds(u)],
  moments: [
    { n: 'As cold as it gets', by: 'edge', go: 'cool it to absolute zero; it has to keep out all of `B0`', set: { T: 0 },
      here: t => `It keeps out the full ${tesla(t)}.`, there: u => u <= 0 ? 'At its coldest, it keeps out nothing at all.' : `At its coldest, it keeps out ${tesla(u)}.`, s: (u, t) => u <= 0 ? 92 : gap(u, t) + 10, why: 'That’s what `B0` means.' },
    { n: 'Warm it up', by: 'edge', go: 'warm it to `Tc`; the magnet has to drop', set: { T: 7.19 }, zero: true,
      here: () => 'The magnet drops. It’s ordinary lead again.', there: u => u > 0 ? `It’s as warm as ordinary lead, and still keeps out ${tesla(u)}.` : 'The magnet dropped long ago.', s: u => u > 0 ? 90 : 60, why: 'At `Tc` the effect is gone, so no field is too weak to get in.' },
    { n: 'In liquid helium', by: 'bound', go: 'cool it below `Tc`; it has to keep out something, but never more than `B0`', set: {}, sees: (u, t, p) => u <= 0 || u > p.B0 * 1.001,
      here: t => `At the temperature of liquid helium it keeps out ${tesla(t)}, enough to float a magnet.`, there: (u, t, p) => u <= 0 ? 'It’s well below the limit, and the magnet still won’t float.' : u > p.B0 * 1.001 ? `It keeps out ${tesla(u)}, more than at its very coldest.` : `At the temperature of liquid helium it keeps out ${tesla(u)}.`,
      s: (u, t, p) => u <= 0 ? 93 : u > p.B0 * 1.001 ? 86 : gap(u, t), why: 'Cold is what makes it work, so colder is always stronger.' },
    { n: 'The first half degree', by: 'trend', go: 'warm it by half a degree from absolute zero; the third law says that has to make next to no difference', set: { T: .5 }, sees: (u, t) => Math.abs(u / t - 1) > .03,
      here: (t, p) => `Half a degree above absolute zero, it has lost only ${F.pct(1 - t / p.B0)} of its strength.`, there: (u, t, p) => u <= 0 ? 'Half a degree above absolute zero, it has no strength left.' : u > p.B0 ? `Half a degree above absolute zero, it has grown ${F.pct(u / p.B0 - 1)} stronger.` : same(u, t) ? `Half a degree above absolute zero, it has lost only ${F.pct(1 - u / p.B0)} of its strength.` : `Half a degree above absolute zero, it has already lost ${F.pct(1 - u / p.B0)} of its strength.`,
      s: (u, t, p) => u <= 0 ? 88 : Math.abs(u / t - 1) > .03 ? 79 : gap(u, t), why: 'Near absolute zero every kind of disorder dies away, so the curve has to start out level. A straight line or a steep start breaks the third law of thermodynamics.' }
  ]
},
{
  id: 'one-way-street', start: 2, title: 'One-way street', area: 'Electricity',
  ask: 'A diode leaks a tiny current {Is} when it’s connected backwards. Now connect it forwards, with a voltage {V}, at temperature {T}. An electron’s charge is {q} and Boltzmann’s constant is {k}. How much current flows?',
  alias: { e: 'q', I0: 'Is', IS: 'Is', kB: 'k', Va: 'V' },
  derive: p => ({ Vt: p.k * p.T / p.q }), also: { Vt: { d: 'kT/q', u: U.V } },
  ans: { s: 'I', u: [0, 0, 0, 1, 0], f: amps },
  v: {
    V: { d: 'voltage', min: .05, max: .75, def: .6, u: U.V, f: volts, two: 'Double the voltage', from: .3, to: .6 },
    T: { d: 'temperature', min: 250, max: 400, def: 300, u: U.K, f: F.kelvin, two: 'Warm it by 60 K', from: 300, to: 360 },
    Is: { d: 'current that leaks backwards', min: 1e-15, max: 1e-9, def: 1e-12, log: true, u: [0, 0, 0, 1, 0], f: amps, two: 'Double the leak' },
    q: constant('charge of an electron', EV, U.q, F.coul), k: constant('Boltzmann’s constant', KB, U.kb, x => `${sig(x)} J/K`)
  },
  right: 'Is (e^(q V/(k T)) - 1)',
  proof: 'The voltage lowers a hill of energy by `q V`, so `e^(q V/(k T))` times as many carriers get over it. The same small leak `Is` always runs the other way.',
  like: [
    ['Is e^(q V/(k T))', 'With no voltage, that still gives a current. A leak of the same size runs the other way, which is the `-1`.', 'missing'],
    ['Is (e^(-q V/(k T)) - 1)', 'That blocks the current when it’s connected forwards, and lets it rush backwards.', 'sign'],
    ['Is (e^(q V/(2 k T)) - 1)', 'Some real diodes come out near that 2. In the ideal one the whole voltage lowers the hill.', 'number'],
    ['Is (e^(k T/(q V)) - 1)', 'The exponent is upside down. More voltage has to give more current.', 'flip'],
    ['Is q V/(k T)', 'That’s right for a very small voltage. After that it shoots up exponentially.', 'missing'],
    ['Is (1 - e^(q V/(k T)))', 'That’s the right size, but it flows backwards.', 'sign']
  ],
  slips: ['Is e^(q V/(k T))', 'Is (e^(-q V/(k T)) - 1)', 'Is (e^(q V/(2 k T)) - 1)', 'Is (e^(k T/(q V)) - 1)', 'Is q V/(k T)', 'Is (1 - e^(q V/(k T)))'],
  main: [t => flows(t), u => flows(u)],
  moments: [
    { n: 'No battery', by: 'edge', go: 'take the voltage away; nothing can flow', set: { V: 0 }, zero: true,
      here: () => 'Nothing flows.', there: u => `${amps(Math.abs(u))} flows with nothing pushing it.`, s: () => 91, why: 'Without a push, as many carriers cross one way as the other.' },
    { n: 'Turn the battery round', by: 'edge', go: 'connect it backwards; only the small leak may get through', set: { V: -.6 },
      here: t => `Only ${amps(-t)} leaks backwards.`, there: (u, t) => u === 0 || Math.abs(u) < -t / 1e3 ? 'Nothing leaks at all.' : `${amps(Math.abs(u))} flows ${u > 0 ? 'forwards, against the battery' : 'backwards'}.`, s: (u, t) => u > 0 ? 92 : u < 100 * t ? 94 : 58, why: 'Letting current through one way only is what a diode is for.' },
    { n: 'Connect it', by: 'known', go: 'put 0.6 volts across it; an ordinary silicon diode then carries some milliamps', set: {}, sees: (u, t) => !(u > t / 50 && u < t * 50),
      here: t => `${amps(t)} flows, enough for a small lamp.`, there: u => flows(u), s: (u, t) => u <= 0 ? 90 : u > t / 50 && u < t * 50 ? gap(u, t) : 84, why: 'That 0.6 V is why a silicon diode seems to switch on all at once.' },
    { n: 'Sixty millivolts more', by: 'trend', go: 'add 60 millivolts; that has to make it ten times bigger', set: { V: .6 }, pair: { V: .66 },
      here: (t, p, g) => `60 mV more, and the current is ${times(g({ V: .66 }) / t)} as big.`, there: (u, t, p, f) => { const r = f({ V: .66 }) / u; return same(r, 1) ? '60 mV more, and nothing changes.' : r < 1 ? `60 mV more, and only ${F.pct(r)} of the current is left.` : `60 mV more, and the current is ${times(r)} as big.` },
      s: (u, t, p, f) => { const r = f({ V: .66 }) / u; return r < 1.001 ? 90 : same(r, 10.18) ? gap(u, t) : 78 }, why: 'Each extra `k T/q`, about 26 mV, makes it 2.7 times as big.' }
  ]
},
{
  id: 'muffled-music', start: 2, title: 'Muffled music', area: 'Electricity',
  ask: 'Music comes in through a resistor {R}, and you listen across a capacitor {C}. For a note of angular frequency {om}, what share of the voltage gets through?',
  derive: p => ({ tau: p.R * p.C, f: p.om / (2 * Math.PI) }), also: { tau: { d: 'RC', u: U.s }, f: { d: 'ω / 2π', u: U.hz } }, alias: { ν: 'f' },
  ans: { s: 'A', u: U.one, f: F.pct },
  v: {
    om: { d: 'angular frequency', min: 100, max: 1e6, def: 1e4, log: true, u: U.hz, f: x => `${sig(x)} rad/s`, two: 'An octave higher' },
    R: { d: 'resistor', min: 100, max: 1e6, def: 1e4, log: true, u: U.ohm, f: F.ohm, two: 'Double the resistor' },
    C: { d: 'capacitor', min: 1e-10, max: 1e-6, def: 1e-8, log: true, u: U.F, f: x => x < 1e-7 ? `${sig(x * 1e9)} nF` : F.farad(x), two: 'Double the capacitor' }
  },
  right: '1/sqrt(1 + (ω R C)^2)',
  proof: 'The same current runs through both. The capacitor takes `1/(ω C)` volts for each amp and the resistor takes `R`, a quarter turn out of step, so they add like the sides of a right triangle.',
  like: [
    ['1/(1 + ω R C)', 'The two voltages peak at different moments, so they don’t just add. They go together like the sides of a right triangle.', 'power'],
    ['ω R C/sqrt(1 + (ω R C)^2)', 'That’s what’s left across the resistor. It lets the high notes through instead.', 'swap'],
    ['1/(1 + (ω R C)^2)', 'That’s the share of the power. The voltage goes as its square root.', 'power'],
    ['sqrt(1 + (ω R C)^2)', 'That’s what went in, measured in what came out. It’s the other way up.', 'flip'],
    ['1/(ω R C)', 'That’s right for very high notes only. Low ones would come out louder than they went in.', 'missing'],
    ['1/sqrt(1 - (ω R C)^2)', 'With a minus, one note would come out endlessly loud. That takes a coil.', 'sign']
  ],
  slips: ['1/(1 + ω R C)', 'ω R C/sqrt(1 + (ω R C)^2)', '1/(1 + (ω R C)^2)', 'sqrt(1 + (ω R C)^2)', '1/(ω R C)', '1/sqrt(1 - (ω R C)^2)'],
  main: [t => through(t), u => through(u)],
  below: [u => `It comes out upside down, ${F.pct(-u)} as loud.`, 'This circuit can weaken a sound and delay it a little, but never flip it over.'],
  moments: [
    { n: 'The lowest note', by: 'edge', go: 'let the note get endlessly low; the capacitor fills up and everything gets through', set: { om: 0 },
      here: () => 'All of it gets through.', there: u => u < 1e-9 ? 'A steady voltage goes in and nothing comes out.' : through(u), s: u => u < 1e-9 ? 91 : 80, why: 'With all the time in the world, the capacitor charges to whatever you put in.' },
    { n: 'A very high note', by: 'edge', go: 'let the note get very high; almost nothing can get through', set: { om: 1e6 },
      here: t => `Only ${F.pct(t)} gets through.`, there: u => through(u), s: (u, t) => u > .5 ? 90 : gap(u, t), why: 'The capacitor never has time to fill before the voltage swings back.' },
    { n: 'A bass note', by: 'bound', go: 'compare what comes out with what went in; these two can’t make anything louder', set: { om: 2e3 }, sees: u => u > 1.001,
      here: t => `${F.pct(t)} of it gets through. The bass survives.`, there: u => through(u), s: (u, t) => u > 1.001 ? 92 : gap(u, t), why: 'A resistor and a capacitor have no power of their own to add.' },
    { n: 'The turning point', by: 'known', go: 'make `ω R C` equal to 1; there, 71% is left', set: {},
      here: t => `Right at the turning point, ${F.pct(t)} is left.`, there: u => through(u), sees: (u, t) => Math.abs(Math.log(u / t)) > .22, why: 'Resistor and capacitor then take the same voltage, a quarter turn apart, and each gets `1/√2` of the whole.' }
  ]
},
{
  id: 'closest-approach', start: 3, title: 'Closest approach', area: 'Nuclear', gate: [2018, 2026],
  ask: 'An alpha particle with energy {E} flies straight at a nucleus with {Z} protons. Each proton has charge {q}, and Coulomb’s constant is {k}. How close does it get before it turns back?',
  alias: { e: 'q', K: 'E', T: 'E' }, derive: p => ({ e0: 1 / (4 * Math.PI * p.k) }), also: { e0: { d: '1 / 4πk', u: [-1, -3, 4, 2, 0] } },
  ans: { s: 'd', u: U.m, f: fm },
  v: {
    E: { d: 'energy of the alpha particle', min: 1e6 * EV, max: 2e7 * EV, def: 5e6 * EV, log: true, u: U.J, f: mev, two: 'Double the energy' },
    Z: { d: 'protons in the nucleus', min: 1, max: 92, def: 79, int: true, u: U.one, f: whole, two: 'From silver to plutonium', from: 47, to: 94 },
    q: constant('charge of a proton', EV, U.q, F.coul), k: constant('Coulomb’s constant', K0, [1, 3, -4, -2, 0], x => `${sig(x)} N·m²/C²`)
  },
  right: '2 k Z q^2/E',
  proof: 'It stops when all its energy has gone into the push. Charges `2q` and `Z q` a distance `d` apart store `2 k Z q^2/d`, and that has to equal `E`.',
  like: [
    ['k Z q^2/E', 'An alpha particle holds two protons, so it’s pushed twice as hard.', 'missing'],
    ['2 k Z^2 q^2/E', 'The other charge is the alpha particle’s own. `Z` only comes in once.', 'power'],
    ['sqrt(2 k Z q^2/E)', 'A square root belongs to the force, which goes as `1/d^2`. Stored energy goes as `1/d`.', 'power'],
    ['4 k Z q^2/E', 'That takes the ½ out of `1/2 m v^2` once more. It’s already inside `E`.', 'number'],
    ['2 k Z q/E', 'Both charges count, so `q` comes in twice.', 'power']
  ],
  slips: ['k Z q^2/E', '2 k Z^2 q^2/E', 'sqrt(2 k Z q^2/E)', '4 k Z q^2/E', '2 k Z q/E', 'E/(2 k Z q^2)'],
  main: [t => `It turns back ${fm(t)} out.`, u => `It turns back ${fm(u)} out.`],
  below: [() => 'It goes straight through the nucleus.', 'Like charges push each other harder the closer they get, so it always stops short.'],
  moments: [
    { n: 'An empty target', by: 'edge', go: 'take the nucleus away, `Z = 0`; nothing should stop it', set: { Z: 0 }, zero: true,
      here: () => 'Nothing pushes back, and it flies straight through.', there: u => `It turns back ${fm(u)} away from nothing at all.`, s: () => 92, why: 'Only the charge of the nucleus turns it round.' },
    { n: 'Fire it harder', by: 'trend', go: 'give it twice the energy; it has to get twice as close', set: { E: 5e6 * EV }, pair: { E: 1e7 * EV },
      here: (t, p, g) => `Twice the energy brings it twice as close: ${fm(g({ E: 1e7 * EV }))}.`, there: (u, t, p, f) => { const w = f({ E: 1e7 * EV }), r = u / w; return r < .999 ? `Twice the energy, and it turns back ${times(1 / r)} as far out.` : `Twice the energy brings it ${times(r)} as close: ${fm(w)}.` },
      s: (u, t, p, f) => { const r = u / f({ E: 1e7 * EV }); return r < .999 ? 90 : same(r, 2) ? gap(u, t) : 76 }, why: 'The stored energy doubles when the distance halves.' },
    { n: 'Follow the energy', by: 'bound', go: 'add up the energy at the turning point; the push has to have taken exactly all of it', set: {}, sees: () => true,
      here: (t, p) => `The push has taken all ${mev(p.E)}, so it stops.`, there: (u, t, p) => { const w = 2 * p.k * p.Z * p.q ** 2 / u; return w > p.E ? `It turns back after giving up ${mev(w)}, though it only had ${mev(p.E)}.` : `It turns back with ${mev(p.E - w)} still to spend.` },
      s: (u, t, p) => 2 * p.k * p.Z * p.q ** 2 / u > p.E ? 86 : 78, why: 'It can only turn when it has stopped, and it stops when its energy has run out.' },
    { n: 'Gold leaf', by: 'known', go: 'try gold, `Z = 79`, at 5 MeV; it has to be some tens of fm, outside the nucleus but far inside the atom', set: {}, sees: (u, t) => !(u > t / 5 && u < t * 5),
      here: t => `It turns back ${fm(t)} out. That’s how Rutherford learned how small a nucleus has to be.`, there: u => `It turns back ${u > 1e-3 ? F.len(u) : fm(u)} out.`, s: (u, t) => u > t / 5 && u < t * 5 ? gap(u, t) : 82, why: 'A gold nucleus is about 7 fm in radius and the whole atom about 140,000 fm. Spread over the atom, the charge could never throw anything back.' }
  ]
},
{
  id: 'packed-nucleus', start: 1, title: 'Packed nucleus', area: 'Nuclear', gate: [2018],
  ask: 'Protons and neutrons pack together like marbles. One on its own has radius {r0}. What’s the radius of a nucleus that holds {A} of them?',
  alias: { R0: 'r0', N: 'A', n: 'A' },
  ans: { s: 'R', u: U.m, f: fm },
  v: {
    A: { d: 'protons and neutrons', min: 1, max: 240, def: 197, int: true, u: U.one, f: n => n > 1e6 ? sig(n) : whole(n), two: 'Double the number', from: 60, to: 120 },
    r0: { d: 'radius of one', min: 8e-16, max: 2e-15, def: 1.2e-15, u: U.m, f: fm, two: 'Double their size', from: 1e-15, to: 2e-15 }
  },
  right: 'r0 A^(1/3)',
  proof: 'Marbles don’t squash, so `A` of them fill `A` times the volume. Volume goes as the cube of the radius, so the radius goes as the cube root of `A`.',
  like: [
    ['r0 A', 'That lines them up in a row. A nucleus is a ball, so it’s the volume that grows with `A`.', 'power'],
    ['r0 sqrt(A)', 'That spreads them flat, like coins on a table. A nucleus is a ball.', 'power'],
    ['r0 A^3', 'The power is upside down. It’s the volume that goes as the cube, so the radius is a cube root.', 'power'],
    ['r0 A^(2/3)', 'That’s how the surface grows. The radius grows more slowly.', 'power'],
    ['r0/A^(1/3)', 'That makes the heaviest nuclei the smallest. More marbles need more room.', 'flip']
  ],
  slips: ['r0 A', 'r0 sqrt(A)', 'r0 A^3', 'r0 A^(2/3)', 'r0/A^(1/3)'],
  main: [t => `It’s ${fm(t)} in radius.`, u => `It’s ${fm(u)} in radius.`],
  below: [(u, t, p) => `Its radius is ${p.A > 1e20 ? F.len(u) : fm(u)}, which is smaller than nothing.`, 'No length can be below zero.'],
  moments: [
    { n: 'Eight times as many', by: 'trend', go: 'take eight times as many; a ball with eight times the volume is twice as wide', set: { A: 27 }, pair: { A: 216 },
      here: () => 'Eight times as many, and it’s only twice as wide.', there: (u, t, p, f) => { const r = f({ A: 216 }) / u; return r < 1 ? `Eight times as many, and it’s shrunk to ${F.pct(r)} of the width.` : `Eight times as many make it ${times(r)} as wide.` },
      s: (u, t, p, f) => { const r = f({ A: 216 }) / u; return same(r, 2) ? gap(u, t) : r < 1 ? 90 : 85 }, why: 'Double the width, and there’s room for `2 × 2 × 2` as many.' },
    { n: 'Nucleus of gold', by: 'bound', go: 'compare the room they need with the room they have; marbles can’t overlap, and they touch', set: {}, sees: () => true,
      here: t => `All 197 fit into ${fm(t)}, packed edge to edge.`, there: (u, t) => { const r = (t / u) ** 3; return r > 1.001 ? `They have 1 part in ${sig(r)} of the room they need.` : `It’s ${fm(u)} in radius, and ${r < .01 ? 'nearly all' : F.pct(1 - r)} of it is empty.` },
      s: (u, t) => u < t ? 91 : u / t > 2 ? 82 : 76, why: 'The force between them only works when they nearly touch, and it stops them from overlapping.' },
    { n: 'A whole star', by: 'known', go: 'pack a star that way, `A = 1.7 × 10^57`; a neutron star is about 10 km in radius', set: { A: 1.7e57 },
      here: t => `A dead star packed like this is ${F.len(t)} in radius, no bigger than a city.`, there: u => `A dead star packed like this is ${F.len(u)} in radius.`, s: (u, t) => Math.abs(Math.log(u / t)) > 5 ? 93 : 60, why: 'A neutron star really is one enormous nucleus, held together by gravity.' }
  ]
},
{
  id: 'bounced-x-ray', start: 1, title: 'Bounced X-ray', area: 'Atoms',
  ask: 'An X-ray bounces off a loose electron of mass {m} and leaves at angle {th} to the way it came. Planck’s constant is {h}, and light travels at {c}. How much longer has its wavelength become?',
  alias: { me: 'm', φ: 'th', phi: 'th' }, derive: p => ({ hb: p.h / (2 * Math.PI) }), also: { hb: { d: 'h / 2π', u: U.h } },
  ans: { s: 'Δλ', u: U.m, f: pico },
  v: {
    th: angle('angle it turns through', 90, 180, 'Go from 60° to 120°'),
    h: constant('Planck’s constant', H, U.h, x => `${sig(x)} J·s`), m: constant('mass of the electron', ME, U.kg, F.kg), c: constant('speed of light', C, U.v, F.speed)
  },
  right: 'h (1 - cos(θ))/(m c)',
  proof: 'Treat light as a particle with momentum `h/λ`, and balance energy and momentum as for two billiard balls. The electron’s speed drops out, and this is left.',
  like: [
    ['h (1 + cos(θ))/(m c)', 'That gives the biggest change to an X-ray that went straight on and hit nothing.', 'sign'],
    ['h cos(θ)/(m c)', 'That’s the part to take away. An X-ray that goes straight on has `cos(θ) = 1`, and nothing happened to it.', 'missing'],
    ['h/(m c)', 'That’s only right for a turn of 90°. How far it turns has to matter.', 'missing'],
    ['h sin(θ)/(m c)', 'That says one that’s thrown straight back lost nothing. It should lose the most.', 'trig'],
    ['ħ (1 - cos(θ))/(m c)', 'A photon’s momentum is `h/λ`, with the plain `h`.', 'number']
  ],
  slips: ['h (1 + cos(θ))/(m c)', 'h cos(θ)/(m c)', 'h/(m c)', 'h sin(θ)/(m c)', 'ħ (1 - cos(θ))/(m c)', 'h (1 - cos(θ))/(m c^2)'],
  main: [t => longer(t), u => longer(u)],
  moments: [
    { n: 'Straight on', by: 'edge', go: 'let it go straight on, `θ = 0`; it hit nothing, so nothing can change', set: { th: 0 }, zero: true,
      here: () => 'It goes straight on, and nothing has changed.', there: u => `It goes straight on, hits nothing, and still comes out ${pico(Math.abs(u))} ${u > 0 ? 'longer' : 'shorter'}.`, s: () => 91, why: 'Without a collision there’s nothing to pay for.' },
    { n: 'Straight back', by: 'edge', go: 'throw it straight back; that has to be the biggest change', set: { th: Math.PI },
      here: t => `Thrown straight back, it’s ${pico(t)} longer. Nothing changes it more.`, there: u => Math.abs(u) < 1e-20 ? 'Thrown straight back, it hasn’t changed at all.' : `Thrown straight back, it’s ${pico(Math.abs(u))} ${u > 0 ? 'longer' : 'shorter'}.`,
      s: (u, t) => Math.abs(u) < 1e-20 ? 92 : u < 0 ? 93 : gap(u, t) + 6, why: 'A head-on hit hands the most energy to the electron, and light that loses energy gets longer.' },
    { n: 'Off something heavy', by: 'trend', go: 'make the target a whole atom, thousands of times heavier; light has to bounce off as if from a wall', set: { m: 2e-26 },
      here: (t, p) => `Off a whole carbon atom the change is ${sig(p.m / ME)} times smaller, far too small to notice.`, there: u => longer(u), s: (u, t) => gap(u, t), why: 'A heavy target hardly moves, so it takes hardly any energy.' },
    { n: 'At a right angle', by: 'known', go: 'turn it by 90°; the change has to be the Compton wavelength, 2.43 pm', set: {}, sees: (u, t) => Math.abs(u - t) > .2 * t,
      here: t => `At a right angle it’s ${pico(t)} longer. That’s called the Compton wavelength.`, there: u => longer(u), why: 'Compton’s X-rays agreed with it in 1923, and that convinced most people that light comes in particles.' }
  ]
},
{
  id: 'fast-electron', start: 2, title: 'Fast electron', area: 'Relativity',
  ask: 'An electron of mass {m} flies at speed {v}. Light travels at {c}. What is its kinetic energy?',
  alias: { me: 'm', m0: 'm' }, ok: p => p.v < .99 * p.c,
  derive: p => ({ be: p.v / p.c, ga: 1 / Math.sqrt(1 - p.v * p.v / (p.c * p.c)) }), also: { be: { d: 'v / c', u: U.one }, ga: { d: '1 / √(1 − v²/c²)', u: U.one } },
  ans: { s: 'K', u: U.J, f: mev },
  v: {
    v: { d: 'speed', min: 1e6, max: .999 * C, def: .9 * C, u: U.v, f: F.c, two: 'Go from 0.45c to 0.9c', from: .45 * C, to: .9 * C },
    m: constant('mass of the electron', ME, U.kg, F.kg), c: constant('speed of light', C, U.v, F.speed)
  },
  right: 'm c^2 (1/sqrt(1 - v^2/c^2) - 1)',
  proof: 'All its energy together is `m c^2/√(1 - v^2/c^2)`. Sitting still it already has `m c^2`, so the part that comes from moving is the difference.',
  like: [
    ['1/2 m v^2', 'That’s the everyday formula, and it’s fine for anything slow. Near the speed of light it falls far short.', 'other'],
    ['m c^2/sqrt(1 - v^2/c^2)', 'That’s all the energy it has. Take away the `m c^2` it has sitting still.', 'missing'],
    ['1/2 m v^2/sqrt(1 - v^2/c^2)', 'Putting a bigger mass into the everyday formula doesn’t work. The whole formula changes.', 'other'],
    ['m c^2 (1 - sqrt(1 - v^2/c^2))', 'The square root belongs underneath. This way the energy could never pass `m c^2`.', 'flip'],
    ['m c^2 (1/(1 - v^2/c^2) - 1)', 'The square root is missing. At everyday speeds this gives twice the right energy.', 'power'],
    ['m c^2 (1/sqrt(1 - v/c) - 1)', 'The speeds should be squared: `v^2/c^2`, not `v/c`.', 'power']
  ],
  slips: ['1/2 m v^2', 'm c^2/sqrt(1 - v^2/c^2)', '1/2 m v^2/sqrt(1 - v^2/c^2)', 'm c^2 (1 - sqrt(1 - v^2/c^2))', 'm c^2 (1/(1 - v^2/c^2) - 1)', 'm c^2 (1/sqrt(1 - v/c) - 1)'],
  main: [t => `It carries ${mev(t)} of energy.`, u => `It carries ${mev(u)} of energy.`],
  below: [u => `It gives off ${mev(-u)} by speeding up.`, 'Speeding something up always takes energy.'],
  moments: [
    { n: 'Standing still', by: 'edge', go: 'stop it; there’s no kinetic energy left', set: { v: 0 }, zero: true,
      here: () => 'It isn’t moving, so it has none.', there: u => `It isn’t moving, and still has ${mev(u)}.`, s: () => 91, why: 'Kinetic energy is what moving adds.' },
    { n: 'An old television', by: 'edge', go: 'slow it right down; it has to turn into the everyday `1/2 m v^2`', set: { v: 1e6 },
      here: t => `This slow, it’s ${mev(t)}, the same as the everyday \`1/2 m v^2\`.`, there: (u, t) => M.close(u, t, 5e-3) ? `This slow, it’s ${mev(u)}, as it should be.` : `This slow, the everyday formula gives ${mev(t)}, but here it’s ${mev(u)}.`, s: (u, t) => M.close(u, t, 5e-3) ? 2 : gap(u, t) + 16, why: 'A new theory has to agree with the old one wherever the old one worked.' },
    { n: 'Chasing light', by: 'edge', go: 'push it almost to the speed of light; the energy has to grow without end', set: { v: .999999 * C },
      here: t => `At 99.9999% of the speed of light it takes ${mev(t)}, and there’s no end to it.`, there: u => `At 99.9999% of the speed of light it takes ${mev(u)}.`, s: (u, t) => u < t / 50 ? 91 : gap(u, t), why: 'That’s why nothing with mass ever gets there.' },
    { n: 'Timed in 1964', by: 'known', go: 'try 0.967c; in 1964 electrons given 1.5 MeV were timed at about that speed', set: { v: .9672 * C }, sees: (u, t) => Math.abs(Math.log(Math.abs(u) / t)) > .22,
      here: t => `Electrons were timed at this speed in 1964, after being given ${mev(t)}.`, there: u => `Electrons at this speed would need ${mev(u)}.`, why: 'The everyday formula says that much energy should have taken them past the speed of light.' }
  ]
},
{
  id: 'crowded-metal', start: 0, title: 'Crowded metal', area: 'Solids', gate: [2009, 2010, 2015, 2017, 2026],
  ask: 'A metal holds {n} free electrons in every cubic metre, each of mass {m}. Only two can share a state, so they stack up. Planck’s constant over `2π` is {hb}. How much energy does the topmost one have, at absolute zero?',
  alias: { me: 'm', N: 'n' }, derive: p => ({ h: 2 * Math.PI * p.hb, kF: Math.cbrt(3 * Math.PI ** 2 * p.n) }), also: { h: { d: 'Planck’s constant', u: U.h }, kF: { d: '(3π²n)^(1/3)', u: U.perm } },
  ans: { s: 'E_F', u: U.J, f: F.ev },
  v: {
    n: { d: 'free electrons', min: 5e27, max: 3e29, def: 8.5e28, log: true, u: [0, -3, 0, 0, 0], f: every, two: 'Double the crowd' },
    m: constant('mass of the electron', ME, U.kg, F.kg), hb: constant('h / 2π', HB, U.h, x => `${sig(x)} J·s`)
  },
  right: 'ħ^2 (3 π^2 n)^(2/3)/(2 m)',
  proof: 'Count the waves that fit: up to wave number `k` there’s room for `k^3/(3 π^2)` electrons in a cubic metre. Set that equal to `n`, and the top one has energy `ħ^2 k^2/(2 m)`.',
  like: [
    ['ħ^2 (6 π^2 n)^(2/3)/(2 m)', 'That puts one electron in each state. Two fit, one for each spin, so it’s `3 π^2 n`.', 'number'],
    ['h^2 (3 π^2 n)^(2/3)/(2 m)', 'That’s the plain `h`. A wave with wave number `k` has momentum `ħ k`.', 'number'],
    ['ħ^2 (3 π^2 n)^(2/3)/m', 'The ½ got lost. The energy is `p^2/(2 m)`.', 'number'],
    ['3 ħ^2 (3 π^2 n)^(2/3)/(10 m)', 'That’s the average. The question asks for the top one.', 'number'],
    ['ħ^2 (3 π^2 n)^(1/3)/(2 m)', 'The wave number goes as the cube root of `n`, and the energy as its square. That makes the power `2/3`.', 'power']
  ],
  slips: ['ħ^2 (6 π^2 n)^(2/3)/(2 m)', 'h^2 (3 π^2 n)^(2/3)/(2 m)', 'ħ^2 (3 π^2 n)^(2/3)/m', '3 ħ^2 (3 π^2 n)^(2/3)/(10 m)', 'ħ^2 (3 π^2 n)^(1/3)/(2 m)', 'ħ^2 (3 π^2 n)^(3/2)/(2 m)'],
  main: [t => `The top one has ${F.ev(t)}.`, u => `The top one has ${F.ev(u)}.`],
  below: [u => `The top one has ${F.ev(u)}, which is less than lying still.`, 'Nothing can move less than not at all, so no electron has less than zero.'],
  moments: [
    { n: 'A piece of copper', by: 'known', go: 'try copper, with `8.5 × 10^28` of them; the top one has about 7 eV', set: {},
      here: t => `The top one has ${F.ev(t)}, even at absolute zero. Heat would need ${F.kelvin(t / KB)} for that.`, there: u => `The top one has ${F.ev(u)}.`, sees: (u, t) => Math.abs(Math.log(Math.abs(u) / t)) > .22, why: 'The low places are taken, so most of them have to live high up.' },
    { n: 'Count them', by: 'bound', go: 'count the electrons that fit below the top one; it has to come to `n`', set: {}, sees: () => true,
      here: (t, p) => `There’s room below it for exactly ${sig(p.n)}, and that’s how many there are.`, there: (u, t, p) => { const w = filled(u, p); return `There’s room below it for ${sig(w)}, but there are ${sig(p.n)}.` }, s: (u, t) => Math.abs(Math.log(u / t)) > 1 ? 86 : 76, why: 'The top one is where the stack ends, so everybody has to fit underneath.' },
    { n: 'Squeeze it', by: 'trend', go: 'pack them eight times as tightly; the top one has to rise four times as high', set: { n: 8 * 8.5e28 },
      here: t => `Eight times as crowded, and the top one is four times as high: ${F.ev(t)}.`, there: (u, t, p, f) => `Eight times as crowded, and the top one is ${times(u / f({ n: 8.5e28 }))} as high: ${F.ev(u)}.`, s: (u, t, p, f) => same(u / f({ n: 8.5e28 }), 4) ? gap(u, t) - 6 : 78, why: 'Half the room doubles every wave number, and energy goes as its square.' },
    { n: 'A dead star', by: 'trend', go: 'squeeze it as tightly as a white dwarf; the push has to become enormous', set: { n: 1e36 },
      here: t => `The top one has ${F.ev(t)}. That push alone holds up a white dwarf.`, there: u => `The top one has ${F.ev(u)}.`, s: (u, t) => gap(u, t) - 4, why: 'Gravity squeezes, the electrons have nowhere lower to go, and the star stops shrinking.' }
  ]
}
])
function spare(x) { return x > 1e250 ? 'Endlessly many electrons are' : `${sig(x)} electrons are` }
function holds(x) { return x <= 0 ? 'It can’t keep out any field, so the magnet lies there.' : `It keeps out fields up to ${tesla(x)}.` }
function flows(x) { const a = Math.abs(x); return a === 0 ? 'Nothing flows.' : x < 0 ? `${amps(a)} flows backwards.` : x > 1e4 ? `${sig(x)} A flows, and it burns up.` : `${amps(x)} flows.` }
function through(x) { return x > 1.001 ? `It comes out ${times(x)} as loud as it went in.` : x > .9995 ? 'All of it gets through.' : x < 1e-9 ? 'Nothing gets through.' : `${F.pct(x)} of it gets through.` }
function longer(x) { return Math.abs(x) < 1e-20 ? 'It comes out just as it went in.' : `It comes out ${pico(Math.abs(x))} ${x > 0 ? 'longer' : 'shorter'}.` }
function upTo(x) { return x > 1 ? `${sig(x)} times as many as you sent` : x <= 0 ? 'None' : x >= .1 ? F.pct(x) : `About 1 in ${sig(1 / x)}` }
function upShare(x, p) { return whole(100 * x / p.ep) }
function perch(h, p) {
  return h > 2.01 * p.R ? `It sits at ${F.len(h)}, in the air above a hoop only ${F.len(2 * p.R)} tall.` : h < 0 ? `It sits ${F.len(-h)} below the bottom of the hoop.` : h > 1.01 * p.R ? `It climbs past the middle, to ${F.len(h)}.` : `It settles ${F.len(h)} above the bottom.`
}
function settles(v) { return v < 0 ? `It settles at ${F.speed(-v)}, going up.` : `It settles at ${F.speed(v)}.` }

if (node) module.exports = Q
})(typeof self !== 'undefined' ? self : this)
