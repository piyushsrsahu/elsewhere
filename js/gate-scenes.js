// Pictures for the problems in gate.js
(function (root) {
'use strict'
const node = typeof module !== 'undefined'
const Q = node ? require('./gate.js') : root.Q
const Scenes = node ? require('./scenes.js') : root.Scenes
const { S, kit, tint, rgb, NIGHT } = Scenes
const { F, spot, cross, person, ground, lost, tag, burst, wavy, noise, clamp, ease, label, ok, TAU } = kit
const { sig, C, EV, RE } = Q
const cap = (v, m = 1e5) => clamp(v, -m, m)
const plot = (f, a, b, n = 80) => { const out = []; for (let i = 0; i <= n; i++) { const v = f(a + (b - a) * i / n); if (v === v) out.push([a + (b - a) * i / n, v]) } return out }

// Solid when k is small, hollow near 1, a sliding block at 0
function roller(d, x, y, r, k, turn) {
  if (k < .02) return d.box(x - r, y - r, 2 * r, 2 * r, { r: 3 })
  const hole = r * .8 * Math.sqrt(clamp((k - .5) / .5, 0, 1))
  d.disc(x, y, r)
  if (hole > 2) d.disc(x, y, hole, { fill: d.pal.bg })
  for (let i = 0; i < (hole > 2 ? 3 : 1); i++) { const a = turn + i * Math.PI / 3; d.line(x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r, { w: hole > 2 ? 1.5 : 2.5 }) }
}
const down = (v, h) => ok(v) && v > 0 ? clamp(6 * h / v, .05, 12) : 12 // seconds to the bottom of a ramp three times as long as it is high
S['rolling-race'] = {
  len: o => clamp(Math.max(...[o.t, o.u].filter(v => ok(v) && v > 0).map(v => down(v, o.p.h)), 1) * 1.35, 1.8, 6) + .7,
  still: o => clamp(down(o.t, o.p.h) * .92, .4, 5) + .2,
  draw(d, o) {
    const { W, H } = d, { p, law, T, m } = o, ks = m && m.pair ? [p.k, m.pair.k] : [p.k], two = ks.length > 1
    const by = H - 34, rise = clamp((H - 112) * Math.pow(p.h / 2, .3), 50, H - 96), ax = two ? 46 : 26, bx = W * .6, ay = by - rise
    const L = Math.hypot(bx - ax, rise), cx = (bx - ax) / L, cy = rise / L, r = 19, off = 26
    for (let i = ks.length - 1; i >= 0; i--) {
      const dx = i * -off * .6, dy = -i * off, v = law({ k: ks[i] }), when = down(v, p.h), t = v < 0 ? 0 : Math.max(0, T - .2)
      d.path([[ax + dx, ay + dy], [bx + dx, by + dy], [ax + dx, by + dy]], { fill: i ? d.pal.bg : d.pal.soft, w: 0, shut: true })
      d.path([[ax + dx, by + dy], [ax + dx, ay + dy], [bx + dx, by + dy], [W, by + dy]], { w: i ? 2 : 3, a: i ? .6 : 1 })
      if (v !== v) { lost(d, ax + dx + r * 2, ay + dy - r, r, T); continue }
      const q = t < when ? L * (t / when) ** 2 : L, flat = t > when ? (t - when) * 2 * L / when : 0, from = r * .4
      const px = flat > 0 ? bx + dx + Math.min(flat, W) : ax + dx + from * cx + q * cx * (1 - from / L) + r * cy, py = flat > 0 ? by + dy - r : ay + dy + from * cy + q * cy * (1 - from / L) - r * cx
      if (flat > 0 || ks[i] >= .02) roller(d, px, py, r, ks[i], (q + flat) / r)
      else d.at(px, py, Math.atan2(cy, cx), () => roller(d, 0, 0, r, 0, 0))
    }
    ks.forEach((k, i) => { const v = law({ k }); if (v === v) d.text(`${two ? `${k < .5 ? 'ball' : 'hoop'}: ` : ''}${label(F.speed, v)}`, W - 16, 26 + i * 24, { align: 'right', bold: true, size: 16 }) })
  }
}

function spring(d, x1, x2, y, r = 9, n = 9, end = 8) {
  const pts = [[x1, y]], a = x1 + end, b = x2 - end
  for (let i = 0; i <= n * 2; i++) pts.push([a + (b - a) * i / (n * 2), y + (i % 2 ? r : -r) * (i && i < n * 2 ? 1 : 0)])
  d.path([...pts, [x2, y]])
}
S['two-blocks-on-a-spring'] = {
  len: () => 5,
  still: () => .02,
  draw(d, o) {
    const { W, H } = d, { p, x, t, T } = o, atoms = p.m1 < 1e-20, wall = p.m2 > 1e3 * p.m1
    const tall = Math.min(120, H - 144), s1 = atoms ? 54 : clamp(48 * Math.cbrt(p.m1), 24, tall), s2 = atoms ? 60 : wall ? Math.min(H * .42, H - 144) : clamp(48 * Math.cbrt(p.m2), 24, tall)
    const by = atoms ? H * .6 + s2 / 2 : H - 40, y = by - Math.min(s1, s2) / 2, gap = clamp(W * .3, 90, 210)
    const w = ok(x) ? clamp(x * clamp(t, 3, 12) / t, 0, 45) : 0, A = Math.min(gap * .42, 60), all = p.m1 + p.m2
    const mid = wall ? W * .34 : (W + s1 / 2 - s2 / 2) / 2, c = Math.cos(w * T)
    const x1 = mid - gap / 2 - s1 / 2 + A * p.m2 / all * c, x2 = mid + gap / 2 + s2 / 2 - A * p.m1 / all * c
    if (!atoms) { ground(d, by); for (let q = 20; q < W; q += 74) d.line(q, by + 12, q + 22, by + 12, { w: 2, a: .4 }) }
    spring(d, x1 + s1 / 2, x2 - s2 / 2, y, atoms ? 7 : 9)
    if (x !== x) { lost(d, x1, y, s1 / 2, T); lost(d, x2, by - s2 / 2, Math.min(s2 / 2, 40), T + 2) }
    else if (atoms) for (const [X, r, n] of [[x1, s1 / 2, 'C'], [x2, s2 / 2, 'O']]) { d.disc(X, y, r); d.text(n, X, y + 1, { size: 22, bold: true, col: d.pal.onFill }) }
    else { d.box(x1 - s1 / 2, by - s1, s1, s1); d.box(x2 - s2 / 2, by - s2, wall ? W : s2, s2) }
    // the same wobble, drawn out in time
    const top = 46, speed = 92
    if (x === x) d.path(plot(X => top - 17 * Math.cos(w * (T - (W - 24 - X) / speed)), 24, W - 24, Math.round(W / 1.5)), { w: 2, a: .75 })
    if (x === x) tag(d, x === 0 ? 'no wobble at all' : x > 0 && x < .06 ? `one wobble in ${F.time(TAU / x)}` : label(v => `${sig(v / TAU)} ${atoms ? 'per' : 'a'} second`, x), W / 2, 86)
  }
}

S['spinning-hoop'] = {
  len: () => 6,
  still: () => .9,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, cx = W * .56, r = clamp(Math.min(H * .35, W * .27) * Math.pow(p.R / .5, .3), 50, H * .39), cy = H / 2 + 2
    const spin = T * clamp(p.om * .3, 1.2, 8) + .6, k = Math.cos(spin), low = cy + r
    d.line(cx, cy - r - 22, cx, low + 20, { w: 2, dash: [6, 6], a: .6 })
    d.path(plot(a => a, 0, TAU, 60).map(([a]) => [cx + Math.sin(a) * r * k, cy + Math.cos(a) * r]), { w: 4 })
    d.path(plot(a => a, -.4, 3.5, 20).map(([a]) => [cx + Math.cos(a) * 17, cy - r - 13 + Math.sin(a) * 5]), { w: 2.5 })
    d.line(cx - 6, cy, cx + 6, cy, { w: 2, a: .6 })
    if (x !== x) return lost(d, cx, cy, 16, T)
    const to = low - x / p.R * r, y = clamp(to, 16, H - 14), side = 1 - x / p.R, on = Math.abs(side) <= 1, bx = on ? cx + Math.sqrt(1 - side * side) * r * k : cx
    const left = Math.max(34, cx - r - 40)
    d.line(left - 8, low, left + 8, low, { w: 2.5 }); d.line(left, low, left, y, { w: 2.5 })
    if (to === y) d.line(left - 8, y, left + 8, y, { w: 2.5 }); else d.arrow(left, (low + y) / 2, left, y, { w: 2.5 })
    d.line(left + 12, y, bx - 12, y, { w: 1.5, dash: [3, 6], a: .7 })
    if (to === y) d.disc(bx, y, 11); else d.arrow(cx, y + Math.sign(y - to) * 34, cx, y, { w: 3.5 })
    d.text(label(F.len, x), left - 12 < 60 ? 12 : left - 12, clamp((low + y) / 2, 20, H - 20), { align: left - 12 < 60 ? 'left' : 'right', bold: true, size: 16, halo: true })
  }
}

S['tunnel-through-earth'] = {
  len: o => o.p.r >= o.p.R * .999 ? 3 : 4.6,
  still: () => 2.6,
  draw(d, o) {
    const { W, H } = d, { p, law, T } = o, big = Math.min(H * .39, W * .235), cx = 20 + big, cy = H / 2 + 14, hole = 22
    const go = ease((T - .4) / 2), r = p.R + (p.r - p.R) * go, at = r => law({ r, R: p.R })
    d.disc(cx, cy, big, { fill: d.pal.soft, w: 3 })
    d.box(cx - hole / 2, cy - big - 2, hole, big + hole / 2 + 2, { fill: d.pal.bg, w: 0, r: 8 })
    d.path([[cx - hole / 2, cy - big + 1], [cx - hole / 2, cy], [cx, cy + hole / 2], [cx + hole / 2, cy], [cx + hole / 2, cy - big + 1]], { w: 2.5 })
    const y = cy - r / p.R * big, a = at(r), feet = y + (r > p.R * .99 ? 0 : 12 * Math.min(1, (p.R - r) / p.R * 4))
    if (r > p.R * .99) d.line(cx - hole / 2, cy - big, cx + hole / 2, cy - big, { w: 3 })
    person(d, cx, feet, { s: .72, arm: r < p.R * .1 && Math.abs(a) < .5 ? 1.2 : .4 })
    const L = ok(a) ? cap(a / p.g * 46, H * .42) : 0
    if (a !== a) lost(d, cx + 44, y, 13, T)
    else if (Math.abs(L) > 4) d.arrow(cx + 26, feet - 14, cx + 26, clamp(feet - 14 + L, 8, H - 8), { w: 4, head: 12 })
    // pull against depth, filling in on the way down
    const X = W * .62, Y = H - 44, w = W - X - 20, h = H - 92, top = p.g * 1.7, gx = r => X + r / p.R * w, gy = a => Y - cap(a, top * 60) / top * h
    d.path([[X, Y - h - 8], [X, Y], [X + w + 8, Y]], { w: 2 })
    d.text('centre', X, Y + 18, { size: 14, align: 'left' }); d.text('surface', X + w + 8, Y + 18, { size: 14, align: 'right' })
    d.clip(X - 1, Y - h - 14, w + 16, h + 22, () => {
      d.path(plot(q => at(q), p.R * 1e-3, p.R, 90).map(([q, a]) => [gx(q), gy(a)]), { w: 2, dash: [4, 6], a: .55 })
      if (r < p.R * .995) d.path(plot(q => at(q), Math.max(r, p.R * 1e-3), p.R, 60).map(([q, a]) => [gx(q), gy(a)]), { w: 3.5 })
    })
    if (a === a) {
      const yy = clamp(gy(a), Y - h - 6, Y)
      if (Math.abs(a) > top * 1.05) d.arrow(gx(r), yy + 30, gx(r), yy, { w: 3.5 }); else d.disc(gx(r), yy, 7)
      tag(d, label(F.acc, Math.abs(a) < 1e-9 ? 0 : a), gx(r), Y - h - 22)
    }
  }
}

S.recoil = {
  len: () => 4,
  still: () => 1.75,
  draw(d, o) {
    const { W, H } = d, { p, x, t, T } = o, cx = W / 2, cy = H * .42, E = p.M * C * C, rest = p.m * C * C, E2 = E - x, can = E2 >= rest * (1 - 1e-9) && x >= 0
    const P2 = can ? Math.sqrt(Math.max(0, E2 * E2 - rest * rest)) : NaN, r1 = clamp(30 * Math.cbrt(p.M / (1e9 * EV / C / C)), 18, 40), r2 = p.m ? clamp(30 * Math.cbrt(p.m / (1e9 * EV / C / C)), 11, 34) : 0
    const go = T - .9, light = W * .3
    const flash = (from, way, e) => {
      const head = from + way * Math.max(0, go) * light, len = clamp(22 * t / Math.max(e, 1e-30), 7, 70), n = 92
      const pts = []; for (let i = 0; i <= n; i += 1.5) pts.push([head - way * (n / 2 - i), cy + 13 * Math.sin(i / len * TAU) * Math.sin(i / n * Math.PI)])
      d.path(pts, { w: 3 })
    }
    if (go < 0) { const j = Math.max(0, T) * 2.2; d.disc(cx + Math.sin(T * 60) * j, cy + Math.cos(T * 47) * j, r1) } else {
      if (go < .25) burst(d, cx, cy, r1 * 1.5, 10)
      if (x > 0 && x === x) flash(cx, -1, x)
      if (!can) { lost(d, cx + 46, cy, Math.max(12, r2 * .8), T) } else if (!p.m) { if (E2 > 0) flash(cx, 1, E2) } else d.disc(cx + Math.min(go * light * P2 / E2, W), cy, r2)
    }
    // the two pushes, which have to match
    const y = H - 62, k = W * .34 / Math.max(t, 1e-30), draw = (way, q) => { const L = Math.min(q * k, W * .45); if (L > 3) d.arrow(cx + way * 5, y, cx + way * (5 + L), y, { w: 6, head: 16 }) }
    d.line(cx, y - 14, cx, y + 14, { w: 2 })
    if (x > 0) draw(-1, x)
    if (P2 > 0) draw(1, P2)
    d.text(x === x ? label(v => `${F.mev(v)}/c`, x) : '?', cx - 14, y + 30, { align: 'right', bold: true }); d.text(can ? `${F.mev(P2)}/c` : '?', cx + 14, y + 30, { align: 'left', bold: true })
  }
}

S['mirror-charge'] = {
  len: () => 5,
  still: () => 4.6,
  draw(d, o) {
    const { W, H } = d, { p, x, t, T } = o, wx = W * .5, gap = clamp(W * .24 * Math.pow(p.d / .1, .35), 40, W * .42), L = H * .5
    const eq = ok(x) ? Math.atan(x / t * Math.min(.42, .62 * gap / L)) : 0, a = eq * (1 - Math.exp(-1.1 * T) * Math.cos(4.5 * T))
    const px = wx + gap, cx = Math.max(wx + 24, px - Math.sin(a) * L), cy = 14 + Math.cos(a) * L, plus = p.q >= 0
    for (let y = -6; y < H; y += 17) d.line(wx - 5, y + 12, wx + 5, y, { w: 2, a: .6 })
    d.box(wx - 6, -6, 12, H - 24, { fill: null, w: 2.5 })
    d.line(wx, H - 30, wx, H - 20); for (let i = 0; i < 3; i++) d.line(wx - 15 + i * 5, H - 20 + i * 6, wx + 15 - i * 5, H - 20 + i * 6)
    d.line(px - 14, 10, px + 14, 10, { w: 4 }); d.line(px, 12, cx, cy, { w: 2 })
    const mark = (X, ghost, pos) => {
      d.disc(X, cy, 17, ghost ? { fill: null, dash: [4, 5], w: 2 } : {})
      const col = ghost ? d.pal.ink : d.pal.onFill
      d.line(X - 7, cy, X + 7, cy, { w: 3, col }); if (pos) d.line(X, cy - 7, X, cy + 7, { w: 3, col })
    }
    if (x !== x) return lost(d, cx, cy, 17, T)
    if (x > 0) {
      for (const j of [-2, -1, 0, 1, 2]) { const y = cy + j * 34, q = (t, a, b, c) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c; d.path(plot(t => t, 0, 1, 14).map(([t]) => [q(t, cx, (cx + wx) / 2, wx + 7), q(t, cy, y, y)]), { w: 1.5, a: .5 }) }
      const g = Math.sqrt(p.k * p.q * p.q / x) / (2 * p.d), X = cx - g * 2 * (cx - wx) // where a single opposite charge would have to be
      if (X > 18 && X < cx - 4) mark(X, true, !plus); else if (X <= 18) d.arrow(52, cy, 14, cy, { w: 3, dash: [5, 5] })
      if (X > 18) d.line(X + 20, cy, cx - 20, cy, { w: 1.5, dash: [3, 6], a: .7 })
    } else if (x < 0) d.arrow(cx + 22, cy, Math.min(W - 10, cx + 66), cy, { w: 4, head: 13 })
    mark(cx, false, plus)
    const s = label(v => `${F.force(Math.abs(v))}${v < 0 ? ' away' : ''}`, x)
    tag(d, s, Math.max(cx + (x < 0 ? 26 : 10), wx + 16 + d.width(s, 15, true) / 2), cy + 40)
  }
}

S['falling-rod'] = {
  len: () => 4.4,
  still: () => 2.6,
  draw(d, o) {
    const { W, H } = d, { p, x, t, T } = o, x1 = 26, x2 = clamp(W * .46, 130, 330), mid = H * .56, time = T * .55, end = 2.6
    const free = !ok(x) || Math.abs(x) > 1e4, speed = s => x === 0 || Math.abs(x) < 1e-9 ? 0 : free ? p.g * s : x * (1 - Math.exp(-p.g * s / Math.abs(x)))
    const tau = Math.abs(x) / p.g, gone = Math.abs(x) < 1e-9 ? 0 : free ? .5 * p.g * time * time : x * (time - tau * (1 - Math.exp(-time / tau)))
    const y0 = 66, y = y0 + gone * 70, ry = clamp(y, 20, mid), up = y - ry, step = 46
    d.clip(0, 0, x2 + 30, H, () => {
      const top = -up + 22
      for (let i = Math.floor(up / step); i <= Math.ceil((H + up) / step) + 1; i++) {
        const yy = i * step - up + 4
        if (yy < Math.max(top, -20) + 6 || yy > H + 20) continue
        if (p.B > 0) for (let q = x1 + 24; q < x2 - 10; q += step) { const s = clamp(4 + 2.5 * Math.log2(1 + p.B), 4, 9); d.line(q - s, yy - s, q + s, yy + s, { w: 2, a: .55 }); d.line(q + s, yy - s, q - s, yy + s, { w: 2, a: .55 }) }
        for (const X of [x1, x2]) d.line(X - 7, yy + 20, X + 7, yy + 20, { w: 2, a: .5 })
      }
      for (const X of [x1, x2]) d.line(X, Math.max(top, -10), X, H + 10, { w: 3 })
      if (top > -30) { d.line(x1, top, x2, top, { w: 3 }); const c = (x1 + x2) / 2; if (p.R > 0) { d.box(c - 30, top - 11, 60, 22, { fill: d.pal.bg }); d.text(F.ohm(p.R), c, top + 1, { size: 14, bold: true }) } }
      if (x !== x) lost(d, (x1 + x2) / 2, ry, 18, T); else d.box(x1 - 14, ry - 7, x2 - x1 + 28, 14, { r: 5 })
    })
    // speed against time
    const X = x2 + 44, w = W - X - 18, Y = H - 40, h = H - 86, top = Math.max(ok(t) && t < 1e4 ? t * 1.75 : p.g * end, .05), gx = s => X + s / end * w, gy = v => Y - cap(v / top, 40) * h
    if (w < 70) return
    d.path([[X, Y - h - 6], [X, Y], [X + w + 4, Y]], { w: 2 }); d.text('time', X + w + 4, Y + 18, { size: 14, align: 'right' }); d.text('speed', X, Y - h - 20, { size: 14, align: 'left' })
    if (x !== x) return
    const high = Math.abs(x) > top * 1.02, way = Math.sign(x) || 1
    d.clip(X - 1, Y - h - 8, w + 10, h + 12, () => {
      if (!high) d.line(X, gy(Math.abs(x)), X + w, gy(Math.abs(x)), { w: 2, dash: [5, 6], a: .7 })
      d.path(plot(s => speed(s) * way, 0, Math.max(.01, Math.min(time, end)), 60).map(([s, v]) => [gx(s), gy(v)]), { w: 4 })
    })
    const yy = clamp(gy(Math.abs(x)), Y - h, Y - 2)
    tag(d, label(v => F.speed(Math.abs(v)) + (v < 0 ? ' up' : ''), x), X + w / 2, high ? Y - h + 4 : yy < Y - h + 22 ? yy + 18 : yy - 16)
  }
}

S['hall-voltage'] = {
  len: () => 6,
  still: () => 2.6,
  draw(d, o) {
    const { W, H } = d, { p, law, T, m } = o, ns = m && m.pair ? [p.n, m.pair.n] : [p.n], two = ns.length > 1, each = (H - 12) / ns.length
    ns.forEach((n, i) => {
      const V = law({ n }), h = clamp((two ? each * .42 : each * .46) * Math.pow(p.w / .01, .3), 30, each * .62), deep = clamp(7 * Math.log10(p.t / 1e-6), 3, 26), X = 22, w = W * .62 - X, Y = 6 + i * each + (each - h) / 2 + (two ? 8 : 4)
      d.path([[X, Y], [X + deep, Y - deep * .8], [X + w + deep, Y - deep * .8], [X + w + deep, Y + h - deep * .8], [X + w, Y + h], [X + w, Y]], { fill: d.pal.soft, shut: true, w: 2 })
      d.box(X, Y, w, h, { fill: d.pal.bg })
      const up = ease(T / 1.6)
      d.clip(X, Y, w, h, () => {
        if (p.B > 0) for (let a = X + 22; a < X + w; a += 46) for (let b = Y + h * .28; b < Y + h; b += h * .46) { d.disc(a, b, 5, { fill: null, w: 1.5, a: .45 }); d.disc(a, b, 1.2, { fill: d.pal.ink, w: 0, a: .45 }) }
        const N = clamp(Math.round(5 + 5.5 * (Math.log10(n) - 20)), 4, 56), v = clamp(90 - 8.4 * (Math.log10(n) - 20), 9, 110)
        for (let k = 0; k < N; k++) { const s = noise(k + i * 70), at = (noise(k * 3 + 5) * w + T * v * (.85 + .3 * s)) % w; d.disc(X + at, Y + 12 + s * (h - 24) - (p.B > 0 ? (1 - up) * at / w * 16 : 0), 3.5, { w: 0, fill: d.pal.ink }) }
      })
      if (V !== V) return lost(d, W * .8, Y + h / 2, 16, T)
      const size = Math.abs(V), many = size < 1e-15 ? 0 : clamp(Math.round(2.2 + (Math.log10(size) + 9) * .95), 1, 13), shown = Math.round(many * up), way = V < 0 ? -1 : 1
      for (let k = 0; k < shown; k++) { const a = X + w * (k + .5) / many, t = Y + 9, b = Y + h - 9; for (const [yy, plus] of [[t, way > 0], [b, way < 0]]) { d.line(a - 5, yy, a + 5, yy, { w: 2.5 }); if (plus) d.line(a, yy - 5, a, yy + 5, { w: 2.5 }) } }
      const mx = W * .62 + deep + 24, cy = Y + h / 2, tx = X + w * .8
      d.path([[tx, Y], [tx, Y - deep * .8 - 10], [mx + 26, Y - deep * .8 - 10], [mx + 26, cy - 15]], { w: 2 }); d.path([[tx, Y + h], [tx, Y + h + 10], [mx + 26, Y + h + 10], [mx + 26, cy + 15]], { w: 2 })
      const s = label(F.volts, V), bw = Math.max(70, d.width(s, 16, true) + 20), bx = Math.min(mx, W - bw - 8)
      d.box(bx, cy - 17, bw, 34, { r: 6 }); d.text(s, bx + bw / 2, cy + 1, { bold: true, size: 16, col: d.pal.onFill })
      if (two) d.text(i ? 'copper' : 'silicon', X + 2, Y - deep * .8 - 12, { align: 'left', size: 14, bold: true })
    })
  }
}

// ---------- second batch ----------

const WL = [400, 430, 460, 490, 520, 550, 580, 610, 640, 670, 700].map(n => n * 1e-9), EYE = { 0: .08, 1: .3, 2: .8 } // eyes see little violet
// White light after each colour has been kept as strongly as `weight` says
function blend(weight) {
  const sum = [0, 0, 0], all = [0, 0, 0]
  WL.forEach((l, n) => { const w = weight(l), e = EYE[n] || 1; tint(l).forEach((v, i) => { all[i] += v * e; if (w > 0) sum[i] += v * e * Math.min(w, 1e9) }) })
  const a = sum.map((v, i) => v / all[i]), top = Math.max(...a)
  return top > 1e-12 ? a.map(v => Math.round(255 * v / top)) : [14, 15, 20]
}
const between = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k))
S['blue-sky'] = {
  len: () => 6,
  still: () => 2.2,
  draw(d, o) {
    const { W, H } = d, { law, T, m } = o, low = !!(m && m.low), gy = H - 40
    const f = l => { const v = law({ lam1: l, lam2: 550e-9 }); return v > 0 ? Math.min(v, 1e6) : 0 }
    const high = blend(low ? l => f(l) * Math.exp(-.4 * f(l)) : f), sun = blend(l => Math.exp(-(low ? 2.4 : .1) * f(l))), glow = blend(l => (f(l) + .05) * Math.exp(-2 * f(l)))
    const empty = WL.every(l => f(l) === 0), top = low ? high.map(v => v * .62) : high, rim = empty ? high : low ? glow : between(high, [255, 255, 255], .5), n = 30
    for (let i = 0; i < n; i++) d.box(0, gy * i / n, W, gy / n + 1, { w: 0, fill: rgb(between(top, rim, Math.pow(i / (n - 1), low ? 1.5 : 2))) })
    const sx = W * .8 - T * 3, sy = low ? gy - 20 + T * 1.5 : H * .2
    for (let i = 3; i > 0; i--) d.disc(sx, sy, 24 + i * 11, { w: 0, fill: rgb(low ? sun : [255, 255, 255]), a: .13 })
    d.disc(sx, sy, 24, { w: 0, fill: rgb(low ? sun : between(sun, [255, 255, 240], .7)) })
    // how much each colour scatters, as a skyline
    const cols = [400, 450, 500, 550, 600, 650, 700].map(n => n * 1e-9), most = Math.max(...cols.map(f), 1e-12), bw = clamp((W * .62 - 20) / cols.length, 16, 44)
    d.box(-5, gy, W + 10, H, { fill: NIGHT, w: 0 })
    cols.forEach((l, i) => { const h = f(l) / most * H * .42; if (h > 1) d.box(20 + i * bw, gy - h, bw, h + 2, { fill: rgb(tint(l)), col: NIGHT, w: 2.5 }) })
    d.text('violet', 20, gy + 20, { size: 14, align: 'left', col: '#fff' }); d.text('red', 20 + 7 * bw, gy + 20, { size: 14, align: 'right', col: '#fff' })
    // light crossing the air: some of it gets knocked down towards you
    for (let i = 0; i < 12; i++) {
      const l = cols[i % 7], start = noise(i) * 3, t = (T + start) % 3, y0 = H * (.1 + .3 * noise(i + 40)), turn = W * (.2 + .5 * noise(i + 9)), x = W - t * W / 2.1
      const kicked = f(l) / most > noise(i + 77) && x < turn, y = kicked ? y0 + (turn - x) * 1.1 : y0, X = kicked ? turn - (turn - x) * .25 : x
      if (y < gy - 4 && X > -10) d.disc(X, y, 4.5, { fill: rgb(tint(l)), col: '#fff', w: 1.5 })
    }
  }
}

S['no-glare'] = {
  len: () => 5,
  still: () => 1.2,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, under = p.n1 > p.n2, s = under ? -1 : 1, sy = H * (under ? .56 : .46), hx = W * .52
    d.box(-5, under ? -5 : sy, W + 10, under ? sy + 5 : H - sy + 5, { fill: d.pal.soft, w: 0 }); d.line(0, sy, W, sy, { w: 3, cap: 'butt' })
    d.line(hx, 12, hx, H - 12, { w: 2, dash: [5, 7], a: .5 })
    const fine = x >= 0 && x <= Math.PI / 2 + 1e-9, a = fine ? Math.min(x, 1.55) : 0, bend = p.n1 / p.n2 * Math.sin(a), b = bend <= 1 ? Math.asin(bend) : NaN
    const near = (under ? H - sy : sy) - 14, far = (under ? sy : H - sy) - 14
    const reach = (ang, room, depth) => Math.min(room / Math.max(Math.sin(ang), 1e-3), depth / Math.max(Math.cos(ang), 1e-3))
    const r0 = Math.abs(p.n1 - p.n2) / (p.n1 + p.n2), rp = b === b ? Math.abs(a + b - Math.PI / 2) < 1e-6 ? 0 : a < 1e-6 ? r0 : Math.abs(Math.tan(a - b) / Math.tan(a + b)) : 1, glare = fine ? r0 < 1e-9 ? 0 : clamp(1.7 * rp / r0, 0, 1) : 1
    // what you see through polarised glasses
    const R = clamp(H * .17, 30, 52), lx = R + 16, ly = sy + s * (far * .52 + 8)
    d.disc(lx, ly, R, { fill: NIGHT, w: 3 })
    d.c.save(); d.c.beginPath(); d.c.arc(lx, ly, R - 2, 0, TAU); d.c.clip()
    const fx = lx + Math.sin(T * 1.25) * 5, k = R / 46
    d.path(plot(q => q, 0, TAU, 24).map(([q]) => [fx + Math.cos(q) * 19 * k, ly + Math.sin(q) * 9 * k]), { fill: '#fff', w: 0, shut: true }); d.path([[fx + 15 * k, ly], [fx + 29 * k, ly - 9 * k], [fx + 29 * k, ly + 9 * k]], { fill: '#fff', w: 0, shut: true }); d.disc(fx - 10 * k, ly - 2 * k, 2 * k, { fill: NIGHT, w: 0 })
    if (glare > .02) for (let i = -2; i <= 2; i++) d.path(wavy(lx - R, lx + R, ly + i * R * .42, 4, 34, T * 20 + i * 9), { col: '#fff', w: R * .38, a: glare * .9 })
    d.c.restore()
    if (!fine) return lost(d, hx - 50, sy - s * near * .6, 17, T)
    const sin = Math.sin(a), cos = Math.cos(a), Li = reach(a, hx - 12, near), Lo = reach(a, W - hx - 12, near)
    const marks = (x0, y0, ux, uy, L, ticks) => { for (let q = (T * 26) % 30 + 6; q < L - 4; q += 30) { const X = x0 + ux * q, Y = y0 + uy * q; if (ticks > .03) d.line(X - uy * 8, Y + ux * 8, X + uy * 8, Y - ux * 8, { w: 2.5, a: ticks }); d.disc(X + ux * 15, Y + uy * 15, 3, { fill: d.pal.ink, w: 0 }) } }
    d.line(hx - sin * Li, sy - s * cos * Li, hx, sy, { w: 3.5 }); marks(hx - sin * Li, sy - s * cos * Li, sin, s * cos, Li, 1)
    d.arrow(hx, sy, hx + sin * Lo, sy - s * cos * Lo, { w: 3 }); marks(hx, sy, sin, -s * cos, Lo, glare)
    if (b === b) { const Lb = reach(b, W - hx - 12, far); d.arrow(hx, sy, hx + Math.sin(b) * Lb, sy + s * Math.cos(b) * Lb, { w: 3 }) }
    d.arc(hx, sy, 34, under ? Math.PI / 2 : -Math.PI / 2 - a, under ? Math.PI / 2 + a : -Math.PI / 2, { w: 2 })
    const wide = Math.tan(a) * near * .76 // between the ray and the dashed line if there's room, else outside the ray
    d.text(F.deg(x), hx - (wide > 62 ? Math.min(wide / 2, hx * .5) : wide + 34), sy - s * near * .76, { bold: true, size: 16, halo: true })
    if (b === b) {
      const open = Math.PI - a - b, u1 = [sin, -s * cos], u2 = [Math.sin(b), s * Math.cos(b)]
      if (Math.abs(open - Math.PI / 2) < .005) d.path([[hx + u1[0] * 18, sy + u1[1] * 18], [hx + (u1[0] + u2[0]) * 18, sy + (u1[1] + u2[1]) * 18], [hx + u2[0] * 18, sy + u2[1] * 18]], { w: 2 })
      else { const g = [u1[0] + u2[0], u1[1] + u2[1]], L = Math.hypot(...g); if (L > .05) { const far = [58, 76, 96, 118, 142], [X, Y] = spot(d, F.deg(open), [...far.map(q => [hx + g[0] / L * q, sy + g[1] / L * q]), ...far.map(q => [hx + g[0] / L * q, sy + s * 16])], [[[0, sy], [W, sy]], [[hx, 0], [hx, H]], [[hx, sy], [hx + u1[0] * 400, sy + u1[1] * 400]], [[hx, sy], [hx + u2[0] * 400, sy + u2[1] * 400]]], [], 14); d.text(F.deg(open), X, Y, { size: 14, halo: true }) } }
    }
  }
}

S['through-the-wall'] = {
  len: () => 4,
  still: () => 1,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, base = H - 26, hV = Math.min(H * .66 * clamp(Math.pow(p.V / (2 * EV), .18), .8, 1.12), base - 62), eY = base - hV * clamp(p.E / p.V, .12, .9)
    const wx = W * .4, ww = clamp(78 * Math.pow(p.L / 4e-10, .7), 0, W * .34), A = 25, out = x > 0 ? Math.sqrt(Math.min(x, 1e6)) : 0
    ground(d, base)
    if (ww > 1) { const inside = ww > d.width(F.ev(p.V), 14, true) + 12; d.box(wx, base - hV, ww, hV, { fill: d.pal.soft }); d.text(F.ev(p.V), wx + ww / 2, x > 1.0001 ? H - 11 : base - hV + (inside ? 15 : -13), { size: 14, bold: true }) } // a growing wave would run through it
    d.line(0, eY, W, eY, { w: 1.5, dash: [3, 6], a: .6 })
    const wave = X => { const past = X - wx, amp = past <= 0 ? A : past < ww ? A * (out > 0 ? Math.pow(out, past / ww) : Math.exp(-9 * past / ww)) : A * out, at = past <= 0 ? X : past < ww ? wx : X - ww; return eY - Math.min(amp, H * 2) * Math.cos(at / 44 * TAU - T * Math.PI * 2) }
    d.path(plot(wave, 0, wx, Math.round(wx / 2)), { w: 3.5 })
    if (x === x) { if (ww > 1) d.path(plot(wave, wx, wx + ww, 30), { w: 3.5 }); d.path(plot(wave, wx + ww, W, Math.round(W / 4)), { w: 3.5 }) } else lost(d, wx + ww + 50, eY, 18, T)
    if (x === x) { const plate = x > 1.0001, s = plate ? label(v => `${sig(v)} times as many`, x) : F.oneIn(x); tag(d, s, W - 14, 24, { align: 'right', size: 17, plate }); tag(d, 'come out', W - 14, 45, { align: 'right', size: 14, bold: false, plate }) }
  }
}

S['bicycle-pump'] = {
  len: () => 4.8,
  still: () => 3,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, when = .8, go = ease((T - when) / (p.V2 < p.V1 ? .45 : 1.2)), V = p.V1 + (p.V2 - p.V1) * go
    const x0 = 20, room = W - x0 - 96, w = Math.max(V / Math.max(p.V1, p.V2) * room, 46), h = clamp(H * .4, 70, 130), y0 = H * .5 - h / 2 + 12
    const end = ok(x) ? clamp(x, 0, 1e7) : NaN, hot = p.T1 + (end - p.T1) * go
    if (hot === hot) d.box(x0, y0, w, h, { fill: hot > p.T1 ? '#ff5a1f' : '#5fb4ff', w: 0, a: clamp(Math.abs(hot - p.T1) / (hot > p.T1 ? 900 : 160), 0, .85) })
    d.path([[x0 + room + 12, y0], [x0, y0], [x0, y0 + h], [x0 + room + 12, y0 + h]], { w: 4 })
    const v1 = .34 * Math.sqrt(p.T1 / 300), v2 = .34 * Math.sqrt(clamp(end === end ? end : 300, 1, 6000) / 300), ph = T < when ? T * v1 : when * v1 + (T - when) * v2, tri = q => 1 - Math.abs((q % 2 + 2) % 2 - 1)
    for (let i = 0; i < 24; i++) { const X = x0 + 7 + tri(noise(i) * 2 + ph * (.6 + noise(i + 50))) * Math.max(w - 14, 0), Y = y0 + 9 + tri(noise(i + 90) * 2 + ph * (.5 + noise(i + 20) * 1.3)) * (h - 18); d.disc(X, Y, 4, { fill: d.pal.ink, w: 0 }) }
    d.box(x0 + w, y0 - 3, 13, h + 6); d.line(x0 + w + 13, y0 + h / 2, x0 + w + room * .3 + 40, y0 + h / 2, { w: 6, cap: 'butt' }); d.line(x0 + w + room * .3 + 40, y0 + h / 2 - 24, x0 + w + room * .3 + 40, y0 + h / 2 + 24, { w: 8 })
    if (x !== x) return lost(d, W / 2, y0 - 30, 14, T)
    const lit = p.V1 / p.V2 > 12 && hot > 500 && go > .98
    if (lit) { const a = x0 + w / 2 - 1, f = 1 + .12 * Math.sin(T * 21), q = h * .33; d.path([[a, y0 + h / 2 - q * 1.25 * f], [a + q * .5, y0 + h / 2 + q * .05], [a + q * .34, y0 + h / 2 + q * .7], [a - q * .34, y0 + h / 2 + q * .7], [a - q * .5, y0 + h / 2 + q * .05]], { fill: '#ffd23f', shut: true, w: 3 }) }
    tag(d, label(F.celsius, go > .98 ? x : hot), x0 + room / 2, y0 - 24, { size: 18 })
  }
}

S['two-choices'] = {
  len: () => 60 / 11,
  still: () => .9,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, N = 30, lowY = H - 40, gap = H * .44, highY = lowY - gap, L = 20, R = W - 20, step = (R - L) / N, r = clamp(step * .36, 3, 9)
    for (const y of [lowY, highY]) d.line(L, y + r + 3, R, y + r + 3, { w: 3 })
    const share = x / p.ep
    if (share !== share) return lost(d, W / 2, (lowY + highY) / 2, 18, T)
    const up = clamp(share, 0, 2) * N, state = (i, k) => { const rank = (i * 11 + k * 7) % N; return up > N && rank < up - N ? 1.5 : rank < Math.round(up) ? 1 : 0 }
    const beat = T * 1.1, k = Math.floor(beat), f = ease((beat - k) * 3)
    if (up > N) d.line(L, lowY - gap * 1.5 + r + 3, R, lowY - gap * 1.5 + r + 3, { w: 2, dash: [5, 7] })
    for (let i = 0; i < N; i++) { const a = state(i, k), b = state(i, k + 1); d.disc(L + step * (i + .5), lowY - gap * (a + (b - a) * f), r) }
    const y = clamp(lowY - gap * share, 16, lowY)
    d.line(L, y, Math.abs(y - highY - r - 20) < 11 ? R - d.width(F.ev(p.ep), 14) - 10 : R, y, { w: 2, dash: [8, 6] })
    const rows = [lowY, highY, lowY - gap * 1.5], at = [-r - 12, r + 14, -r - 32, r + 34, r + 50].map(q => y + q).find(q => q > 12 && q < H - 12 && rows.every(v => Math.abs(q - v) > r + 11 && Math.abs(q - v - r - 3) > 9))
    tag(d, label(v => `average ${F.ev(v)}`, x), W / 2, at == null ? y - 13 : at)
    d.text(F.ev(p.ep), R, highY + r + 20, { size: 14, align: 'right', halo: true }); d.text('0 eV', R, lowY + r + 18, { size: 14, align: 'right' })
  }
}

// A planet at a given temperature: ice, sea, desert, lava, or glowing
function world(d, X, Y, r, K, T) {
  const look = K < 110 ? ['#e9eef2', '#b9c6d2'] : K < 262 ? ['#d4e6f3', '#8fb4d4'] : K < 335 ? ['#2d6fb6', '#5f9c46'] : K < 720 ? ['#c98d53', '#95602f'] : K < 1700 ? ['#a02c16', '#ff8a2b'] : ['#fff1c9', '#ffc24d']
  if (K > 900) for (let i = 1; i < 4; i++) d.disc(X, Y, r + i * 7, { w: 0, fill: look[1], a: .16 })
  d.disc(X, Y, r, { fill: look[0], w: 0 })
  d.c.save(); d.c.beginPath(); d.c.arc(X, Y, r, 0, TAU); d.c.clip()
  for (let i = 0; i < 7; i++) { const w = r * (.35 + .5 * noise(i + 3)), q = ((noise(i) * 4 * r + T * r * .5) % (4 * r)) - 2 * r; d.path(plot(a => a, 0, TAU, 14).map(([a]) => [X + q + Math.cos(a) * w * (1 + .3 * Math.sin(3 * a + i)), Y + (noise(i + 11) * 1.8 - .9) * r + Math.sin(a) * w * .45]), { fill: look[1], w: 0, shut: true }) }
  if (K >= 262 && K < 335) for (const s of [-1, 1]) d.box(X - r, s < 0 ? Y - r : Y + r * .86, 2 * r, r * .14, { fill: '#fff', w: 0 })
  d.c.restore()
  d.disc(X, Y, r, { fill: null, w: 3 })
}
S['warm-planet'] = {
  len: () => 8,
  still: () => 1,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, cy = H * .5, sr = clamp(H * .3 * Math.pow(p.Rs / 6.957e8, .25), 40, H * .42), r = clamp(27 * Math.pow(p.R / RE, .27), 14, 54), touch = p.d < p.Rs * 1.5
    const sx = sr * .42, X = touch ? sx + sr + r + 4 : clamp(W * (.6 + .15 * Math.log10(p.d / 1.496e11)), sx + sr + r + 34, W - r - 34), sun = p.Ts < 4200 ? '#ff9d5c' : p.Ts < 7500 ? '#ffd84d' : '#d5e3ff'
    for (let i = 3; i > 0; i--) d.disc(sx, cy, sr + i * 9, { w: 0, fill: sun, a: .2 })
    d.disc(sx, cy, sr, { fill: sun, w: 3 })
    if (!touch) for (let i = -2; i <= 2; i++) { const a = sx + sr * Math.cos(i * .22) + 12, b = X - r * Math.sqrt(1 - (i / 2.6) ** 2) - 6, ya = cy + sr * Math.sin(i * .22), yb = cy + i / 2.6 * r; if (b - a > 14) d.line(a, ya, b, yb, { w: 2, dash: [9, 8], shift: -T * 34, a: .8 }) }
    if (x !== x || x < 0) return lost(d, X, cy, r, T)
    world(d, X, cy, r, x, T)
    const glow = clamp(Math.pow(x / 280, .5), .15, 1)
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .35, pts = []; for (let q = 0; q <= 22; q += 2) { const s = Math.sin((q - T * 18) / 11 * TAU) * 3, R = r + 9 + q; pts.push([X + Math.cos(a) * R - Math.sin(a) * s, cy + Math.sin(a) * R + Math.cos(a) * s]) } if (pts.every(([u]) => u > sx + sr + 4 && u < W)) d.path(pts, { w: 2, a: glow }) }
    tag(d, touch ? F.kelvin(x) : F.celsius(x), X, Math.max(20, cy - r - 46), { size: 18 })
  }
}

S['spinning-molecule'] = {
  len: () => TAU / .8,
  still: () => .7,
  draw(d, o) {
    const { W, H } = d, { p, x, law, g, T } = o, turn = T * .8 * Math.round(Math.sqrt(p.J * (p.J + 1)) * 2), cx = W * .22, strip = 46, cy = (H - strip) * .5, arm = clamp(H * .14, 26, 44)
    if (p.J === 0) d.disc(cx, cy, arm, { fill: null, w: 2, dash: [3, 7], a: .6 })
    const c = Math.cos(turn + .5) * arm, s = Math.sin(turn + .5) * arm
    d.line(cx - c, cy - s, cx + c, cy + s, { w: 7 }); d.disc(cx - c, cy - s, 17); d.disc(cx + c, cy + s, 21)
    d.text(`J = ${p.J}`, cx, cy + arm + 44, { size: 15, bold: true })
    // the ladder this law builds, one step on top of the other
    const say = label(F.ev, x), L = W * .46, R = W - 18 - Math.max(74, d.width(say, 15, true)), base = H - strip - 26, top = 20, n = Math.max(p.J + 2, 4), ours = [0], mine = [0]
    for (let J = 0; J < n; J++) { ours.push(ours[J] + g({ J })); mine.push(mine[J] + law({ J })) }
    const y = e => base - cap(e / ours[n], 30) * (base - top)
    if (mine.some(e => e !== e)) lost(d, (L + R) / 2, (base + top) / 2, 18, T)
    else {
      d.clip(0, 0, W, H - strip - 4, () => mine.forEach((e, J) => { d.line(L, y(e), R, y(e), { w: J === p.J || J === p.J + 1 ? 4 : 2, a: J === p.J || J === p.J + 1 ? 1 : .55 }) }))
      const a = clamp(y(mine[p.J]), 8, base), b = clamp(y(mine[p.J + 1]), 8, base)
      if (Math.abs(a - b) > 8) d.arrow((L + R) / 2, a - 2, (L + R) / 2, b + 3, { w: 3.5, head: 11 }); else d.disc((L + R) / 2, b, 6)
      d.text(say, R + 8, clamp((a + b) / 2, 14, base), { align: 'left', size: 15, bold: true })
    }
    // the same steps as lines in a spectrum
    d.box(0, H - strip, W, strip, { fill: NIGHT, w: 0 })
    for (let J = 0; J < 6; J++) { const X = 18 + law({ J }) / (6.6 * g({ J: 0 })) * (W - 36); if (X >= 17 && X < W - 4) d.line(X, H - strip + 8, X, H - 8, { col: '#fff', w: 3.5, cap: 'butt' }) }
  }
}

// A wave that follows a bent line
function ride(d, pts, amp, len, shift, o) {
  const out = []
  let s = 0
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1], [x, y] = pts[i], L = Math.hypot(x - a, y - b), ux = (x - a) / L, uy = (y - b) / L
    for (let q = 0; q < L; q += 1.5) { const k = amp * Math.sin((s + q - shift) / len * TAU); out.push([a + ux * q - uy * k, b + uy * q + ux * k]) }
    s += L
  }
  d.path(out, o)
}
S['crystal-mirror'] = {
  len: () => 4,
  still: () => 1,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, gap = clamp(H * .2 * Math.sqrt(p.d / 2.82e-10), 26, H * .28), y0 = H * .58 - (gap - H * .2) * .4, hx = W * .5, sin = Math.sin(p.th), cos = Math.cos(p.th)
    for (let r = 0; r < 4; r++) for (let X = hx % 44; X < W; X += 44) d.disc(X, y0 + r * gap, 6, { fill: d.pal.ink, w: 0, a: r < 2 ? .9 : .4 })
    for (let r = 0; r < 4; r++) d.line(0, y0 + r * gap, W, y0 + r * gap, { w: 1.5, a: .3 })
    const L = Math.min((hx - 8) / Math.max(cos, 1e-3), (y0 - 8) / Math.max(sin, 1e-3)), extra = gap * sin, side = sin > .97 ? 8 : 0, lam = ok(x) ? Math.abs(x) / p.d * gap : 0
    const legs = (y, more) => [[hx - side - cos * (L + more), y - sin * (L + more)], [hx - side, y], [hx + side, y], [hx + side + cos * (L + more), y - sin * (L + more)]]
    const one = legs(y0, 0), two = legs(y0 + gap, extra), shift = T * 40
    if (extra > 1) for (const k of [-1, 1]) d.line(hx + k * side, y0 + gap, hx + k * (side + cos * extra), y0 + gap - sin * extra, { w: 11, col: d.pal.fill, a: .95, cap: 'butt' })
    if (lam > 3.5) for (const way of [one, two]) ride(d, side ? way : [way[0], way[1], way[3]], Math.min(7, lam / 3), Math.min(lam, 1e5), shift, { w: 2.5 })
    else for (const way of [one, two]) d.path(way, { w: 2.5 })
    if (x !== x) return lost(d, W - 40, 34, 14, T)
    // in step they add up, out of step they cancel
    const behind = lam > 0 ? 2 * extra / lam : 0, bright = lam > 3.5 && extra > .5 ? Math.abs(Math.cos(Math.PI * behind)) : 0, bx = W - 34, by = 32
    if (bright > .97) burst(d, bx, by, 23, 12)
    d.disc(bx, by, 4 + 8 * bright, { w: 2.5 })
    const say = F.len(Math.abs(x)) === '0 m' ? 'no wave' : label(v => `λ = ${Math.abs(v) < 1e-6 && Math.abs(v) > 1e-13 ? `${sig(v * 1e9)} nm` : F.len(v)}`, x, 'λ has no limit'), w = d.width(say, 16, true)
    d.text(say, (y0 - 34) * cos / Math.max(sin, 1e-3) > w / 2 + 14 ? hx - w / 2 : 14, 24, { align: 'left', bold: true, size: 16, halo: true })
  }
}

// A small graph of what this universe says, with a dot where we are. Off the chart, an arrow points the way
function graph(d, [X, Y, w, h], f, [a, b], [lo, hi], at, o = {}) {
  const px = v => X + (v - a) / (b - a) * w, py = v => Y + h - clamp((v - lo) / (hi - lo), -3, 4) * h, zero = py(Math.max(lo, 0)), left = px(Math.max(a, 0))
  d.line(X, zero, X + w, zero, { w: 2.5 }); if (!o.bare) d.line(left, Y, left, Y + h, { w: 2.5 })
  const all = plot(f, a, b, 160), dots = [].concat(at), used = [], lines = [[[X, zero], [X + w, zero]], ...(o.bare ? [] : [[[left, Y], [left, Y + h]]])]
  for (const v of dots) if (v > a && v < b && ok(f(v))) all.push([v, f(v)])
  all.sort((p, q) => p[0] - q[0])
  if (o.xn) { const y = py(f(b)) > zero + 8 ? zero - 13 : Math.min(zero + 17, d.H - 9), half = d.width(o.xn, 14) / 2; used.push([X + w - half, y, half, 8]); d.text(o.xn, X + w, y, { size: 14, align: 'right', halo: true }) }
  if (o.yn) { const half = d.width(o.yn, 14) / 2; used.push([left - 1 + half, Y - 12, half, 8]); d.text(o.yn, left - 1, Y - 12, { size: 14, align: 'left', halo: true }) }
  if (o.under) o.under(px, py, zero, lines, used)
  const line = all.map(([u, v]) => [px(u), py(v)]); lines.push(line)
  d.clip(X - 4, Y - 4, w + 8, h + 8, () => d.path(line, { w: 3.5 }))
  const marks = dots.map(v => { const y = f(v), x = px(clamp(v, a, b)), Q = clamp(py(y), Y, Y + h), off = py(y) < Y - 2 ? -1 : py(y) > Y + h + 2 ? 1 : 0; if (y === y) lines.push(off ? [[x, Q], [x, Q - off * 26]] : cross(x, Q, 8)); return [y, x, Q, off] })
  for (const [y, x, Q, off] of marks) {
    if (y !== y) { lost(d, x, Y + h / 2, 13, o.T || 0); continue }
    if (off) d.arrow(x, Q - off * 26, x, Q, { w: 3.5, head: 12 })
    else d.disc(x, Q, 7)
    if (o.say) {
      const s = o.say(y), w = d.width(s, 15, true) / 2, lx = x - X < 24 ? X + 14 + w : x, up = Q < Y + 34 ? 1 : -1, side = w + 12
      const near = off ? [40, 60, 80].map(q => [lx, Q - off * q]).concat([-1, 1].map(q => [x + q * (w + 14), Q - off * 14]))
        : [[lx, Q + up * 21], [lx, Q - up * 21], ...[-1, 1].flatMap(q => [[x + q * side, Q + up * 13], [x + q * side, Q - up * 13]]), [lx, Q + up * 40], [lx, Q - up * 40], [lx, Q + up * 62], [lx, Q + up * 86]]
      const [sx, sy] = spot(d, s, near.filter(q => q[1] > 10 && q[1] < d.H - 9), lines, used); tag(d, s, sx, sy)
    }
  }
  return { px, py, zero }
}

S['chain-of-atoms'] = {
  len: () => 6,
  still: () => .4,
  draw(d, o) {
    const { W, H } = d, { p, law, T, m } = o, top = 2 * Math.sqrt(p.C / p.m), ks = m && m.pair ? [p.k, m.pair.k] : [p.k]
    const gap = clamp(46 * Math.pow(p.a / 3e-10, .3), 36, 62), n = Math.ceil(W / gap / 2) + 1
    ks.forEach((k, j) => {
      const w = law({ k }), y = 26 + j * 36, at = i => W / 2 + i * gap + gap * .2 * Math.cos(k * p.a * i - clamp(5 * w / top, -45, 45) * T)
      if (w !== w) return lost(d, W / 2, y, 14, T)
      for (let i = -n; i < n; i++) spring(d, at(i) + 9, at(i + 1) - 9, y, 5, 4, 1)
      for (let i = -n; i <= n; i++) d.disc(at(i), y, 9)
    })
    const edge = Math.PI / p.a, far = Math.max(...ks) > edge * 1.02 ? 2 * edge : edge * 1.12, Y = 26 + ks.length * 36 + 8, hs = [o.f, o.g]
    const under = hs.some(f => f({ k: far * .99 }) < -.3 * top)
    graph(d, [26, Y, W - 44, H - Y - 28], k => law({ k }) / top, [0, far], [under ? -1.2 : 0, 1.62], ks, { yn: 'frequency', say: v => label(v => `${sig(v * top / TAU / 1e12)} THz`, v), T, under: (px, py, zero, lines, used) => {
      const x = px(edge), nx = Math.min(x, W - 76), ny = under ? H - 10 : zero + 17
      d.line(x, Y, x, H - 26, { w: 1.5, dash: [4, 6], a: .7 }); d.text('neighbours opposite', nx, ny, { size: 14, halo: true }); used.push([nx, ny, 68, 8])
    } })
  }
}

S['warm-silicon'] = {
  len: () => 8,
  still: () => 1.3,
  draw(d, o) {
    const { W, H } = d, { p, law, T, m } = o, two = m && m.pair, Ts = two ? [p.T, m.pair.T] : [p.T]
    const slab = (X, Y, w, h, N) => {
      d.box(X, Y, w, h, { fill: d.pal.bg, r: 4 })
      d.clip(X, Y, w, h, () => {
        for (let a = X + 15; a < X + w; a += 26) for (let b = Y + 15; b < Y + h; b += 26) d.disc(a, b, 3, { fill: d.pal.ink, w: 0, a: .25 })
        for (let i = 0; i < N; i++) { const v = 16 + 26 * noise(i + 9); d.disc(X + (noise(i) * w + T * v) % w, Y + 9 + noise(i * 3 + 1) * (h - 18) + 5 * Math.sin(T * 2 + i), 5, { w: 2 }) }
      })
    }
    if (two) {
      const a = law({ T: Ts[0] }), b = law({ T: Ts[1] }), w = (W - 60) / 2, h = H - 92
      if (!(a > 0) || !ok(b)) return lost(d, W / 2, H / 2, 18, T)
      ;[label(() => 12, a, 120), label(() => clamp(Math.round(12 * b / a), 0, 120), b, 120)].forEach((N, i) => { const X = 20 + i * (w + 20); slab(X, 44, w, h, N); d.text(F.kelvin(Ts[i]), X + w / 2, 24, { bold: true, size: 16 }) })
      return tag(d, label(() => Math.abs(b / a - 1) < 1e-3 ? 'no change' : `${sig(b / a)} times as many`, Math.max(a, b)), W - 20 - w / 2, H - 24)
    }
    const x = o.x, part = x / p.N, Y = H * .46, h = H - Y - 40, L = 34, R = W - 34, lx = W / 2, ly = 40
    d.path([[L, Y + h / 2], [12, Y + h / 2], [12, ly], [lx - 17, ly]]); d.path([[R, Y + h / 2], [W - 12, Y + h / 2], [W - 12, ly], [lx + 17, ly]])
    if (x !== x) return lost(d, W / 2, Y + h / 2, 18, T)
    slab(L, Y, R - L, h, part > 1.001 ? 130 : x > 0 ? clamp(Math.round((Math.log10(x) - 9) * 2.2), 0, 60) : 0)
    const g = part > 0 ? clamp((Math.log10(part) + 7) / 6, 0, 1) : 0
    if (part > 1.001) burst(d, lx, ly, 34, 14)
    else for (let i = 0; i < 12 && g > .05; i++) { const a = i / 12 * TAU; d.line(lx + Math.cos(a) * 23, ly + Math.sin(a) * 23, lx + Math.cos(a) * (23 + 13 * g), ly + Math.sin(a) * (23 + 13 * g), { w: 3 }) }
    d.disc(lx, ly, 17, g > .05 ? {} : { fill: d.pal.bg }); d.path([[lx - 7, ly + 6], [lx - 5, ly - 5], [lx, ly + 3], [lx + 5, ly - 5], [lx + 7, ly + 6]], { w: 2, col: g > .05 ? d.pal.onFill : d.pal.ink })
    d.text(F.kelvin(p.T), 26, Y - 18, { align: 'left', size: 15, bold: true })
    d.text(part > 1.001 ? label(v => `${sig(v)} in every place`, part) : x <= 0 || part < 1e-30 ? 'not one is free' : part > .01 ? `${F.pct(part)} of places taken` : `1 in ${sig(1 / part)} places taken`, W / 2, H - 18, { bold: true })
  }
}

S['floating-magnet'] = {
  len: () => TAU,
  still: () => .8,
  draw(d, o) {
    const { W, H } = d, { p, law, x, T } = o, cx = W * .27, top = H - 46, wide = clamp(W * .2, 56, 92), up = x > 0 && ok(x) ? clamp(H * .3 * Math.sqrt(x / p.B0), 7, H * .5) + 2 * Math.sin(T * 2) : 0, my = top - up - 11
    for (const R of [46, 78, 116]) for (const side of [-1, 1]) {
      const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI, s = Math.sin(a); pts.push([cx + side * R * s ** 3 * .8, Math.min(my - R * s * s * Math.cos(a) * .9, up > 5 ? top - 4 - R * .03 : 1e4)]) }
      d.clip(0, 8, W * .56, H - 8, () => d.path(pts, { w: 1.5, a: .55 }))
    }
    d.box(cx - wide, top, wide * 2, 16, { r: 3 }); d.path([[cx - wide - 12, top - 6], [cx - wide - 6, top + 28], [cx + wide + 6, top + 28], [cx + wide + 12, top - 6]], { w: 3 })
    if (x !== x) lost(d, cx, top - 50, 18, T)
    else { d.box(cx - 24, my - 11, 48, 22, { r: 3 }); d.line(cx, my - 11, cx, my + 11, { w: 2, col: d.pal.onFill }); d.text('N', cx - 12, my + 1, { size: 14, bold: true, col: d.pal.onFill }); d.text('S', cx + 12, my + 1, { size: 14, bold: true, col: d.pal.onFill }) }
    const X = W * .56, under = [o.f, o.g].some(f => f() < 0), say = v => v <= 0 ? 'none' : label(tesla, v * p.B0)
    graph(d, [X, 26, W - X - 18, H - 62], t => law({ T: t }) / p.B0, [0, p.Tc * 1.4], [under ? -.5 : 0, 1.45], p.T, { yn: 'field kept out', say, T, under: (px, py, zero, lines, used) => { d.text(F.kelvin(p.Tc), px(p.Tc), H - 18, { size: 14 }); used.push([px(p.Tc), H - 18, 24, 8]); lines.push([[cx + wide, H - 18], [cx + wide + 12, top - 6], [cx, top]]) } })
  }
}
const tesla = v => v < 1 ? `${sig(v * 1e3)} mT` : F.tesla(v)

S['one-way-street'] = {
  len: () => 6,
  still: () => 1.1,
  draw(d, o) {
    const { W, H } = d, { p, law, T, m } = o, Vs = m && m.pair ? [p.V, m.pair.V] : [p.V], x = law({ V: Vs[Vs.length - 1] })
    const L = 26, R = W * .45, A = 46, B = H - 42, cx = (L + R) / 2, cy = (A + B) / 2, loop = [[L, A], [R, A], [R, B], [L, B], [L, A]]
    d.path(loop)
    const size = Math.abs(x), g = size > 0 ? clamp((Math.log10(size) + 6) / 4, 0, 1) : 0, round = 2 * (R - L + B - A)
    // battery on the left, turned round for a negative voltage
    const b = p.V < 0 ? -1 : 1
    d.box(L - 10, cy - 8, 20, 16, { fill: d.pal.bg, w: 0 }); if (p.V) { d.line(L - 15, cy - 7 * b, L + 15, cy - 7 * b, { w: 3 }); d.line(L - 8, cy + 7 * b, L + 8, cy + 7 * b, { w: 6, cap: 'butt' }) } else d.line(L - 5, cy + 9, L + 11, cy - 7)
    if (ok(x) && size > 1e-9) for (let i = 0; i < 9; i++) {
      let s = (((i / 9 + Math.sign(x) * T * .16 * (.25 + g)) % 1) + 1) % 1 * round, k = 0
      while (k < 3) { const l = Math.hypot(loop[k + 1][0] - loop[k][0], loop[k + 1][1] - loop[k][1]); if (s <= l) break; s -= l; k++ }
      const [a, q] = loop[k], [u, v] = loop[k + 1], l = Math.hypot(u - a, v - q) || 1
      d.disc(a + (u - a) * s / l, q + (v - q) * s / l, 4.5, { w: 0, fill: d.pal.ink })
    }
    d.path([[cx - 13, A - 14], [cx + 12, A], [cx - 13, A + 14]], { shut: true, fill: d.pal.fill, w: 2.5 }); d.line(cx + 13, A - 14, cx + 13, A + 14, { w: 3.5 })
    if (x > 10) burst(d, cx, B, 34, 14)
    else for (let i = 0; i < 10 && g > .05; i++) { const a = i / 10 * TAU; d.line(cx + Math.cos(a) * 20, B + Math.sin(a) * 20, cx + Math.cos(a) * (20 + 11 * g), B + Math.sin(a) * (20 + 11 * g), { w: 3 }) }
    d.disc(cx, B, 14, g > .05 ? {} : { fill: d.pal.bg }); d.line(cx - 8, B - 8, cx + 8, B + 8, { w: 2, col: g > .05 ? d.pal.onFill : d.pal.ink }); d.line(cx - 8, B + 8, cx + 8, B - 8, { w: 2, col: g > .05 ? d.pal.onFill : d.pal.ink })
    if (x !== x) lost(d, cx, cy, 15, T)
    d.text(F.volts(Vs[Vs.length - 1]), L + 22, cy, { size: 14, align: 'left' })
    const X = W * .53, far = Math.max(.72, p.V * 1.1), unit = Math.abs(o.g({ V: Math.max(.6, ...Vs) }))
    graph(d, [X, 26, W - X - 16, H - 60], V => law({ V }) / unit, [Math.min(-.3, p.V * 1.15), far], [-.35, 1.35], Vs, { yn: 'current', xn: 'voltage', T, say: v => Math.abs(v) * unit < 1e-16 ? 'nothing' : label(F.amps, Math.abs(v) * unit) })
  }
}

S['muffled-music'] = {
  len: () => 6,
  still: () => .7,
  draw(d, o) {
    const { W, H } = d, { p, law, x, T } = o, half = H * .46, y0 = half / 2 + 10, A = Math.min(half * .3, 34), wc = 1 / (p.R * p.C), a = W * .34, b = W * .66
    const len = p.om > 0 ? clamp(64 * Math.pow(wc / p.om, .4), 12, 300) : 0, way = T * 46, late = Math.atan(p.om / wc) / TAU * len
    const wave = (x0, x1, amp, lag) => { const out = []; for (let X = x0; X <= x1; X += 1.5) out.push([X, y0 - clamp(amp, -400, 400) * (len ? Math.cos((X - way + lag) / len * TAU) : 1)]); return out }
    d.clip(0, 4, W, half, () => {
      d.path(wave(12, a - 12, A, 0), { w: 3.5 })
      if (ok(x)) d.path(wave(b + 12, W - 12, A * x, late), { w: 3.5 })
    })
    const mid = (a + b) / 2 + 12, low = Math.min(half + 4, y0 + 44)
    spring(d, a, mid, y0, 7, 5, 6); d.line(mid, y0, b, y0); d.line(mid, y0, mid, low - 16); d.line(mid - 13, low - 16, mid + 13, low - 16, { w: 3.5 }); d.line(mid - 13, low - 8, mid + 13, low - 8, { w: 3.5 }); d.line(mid, low - 8, mid, low + 2); d.line(mid - 8, low + 2, mid + 8, low + 2)
    if (x !== x) lost(d, (b + W) / 2, y0, 15, T)
    tag(d, 'in', 14, 14, { size: 14, bold: false, align: 'left', plate: true }); tag(d, 'out', W - 14, 14, { size: 14, bold: false, align: 'right', plate: true })
    const Y = half + 22, lg = v => Math.log10(v / wc)
    graph(d, [16, Y, W - 32, H - Y - 28], s => law({ om: p.om || s > -2 ? wc * 10 ** s : 0 }), [-2, 2], [0, 1.3], p.om > 0 ? clamp(lg(p.om), -2, 2) : -2, { say: v => label(F.pct, v), T, bare: true, under: (px, py, zero, lines) => { d.line(16, py(1), W - 16, py(1), { w: 1.5, dash: [4, 6], a: .7 }); lines.push([[16, py(1)], [W - 16, py(1)]]) } })
    d.text('low notes', 16, H - 11, { size: 14, align: 'left' }); d.text('high notes', W - 16, H - 11, { size: 14, align: 'right' })
  }
}

// Straight at a charge and back again: how far away it is, with the turn at time 0
function bounce(near, far) {
  return kit.keep(`b${near.toPrecision(5)}|${far | 0}`, () => { const out = []; for (let e = 0; e < 14; e += .04) { const r = near / 2 * (1 + Math.cosh(e)); out.push([near / 2 * (Math.sinh(e) + e), r]); if (r > far) break } return out })
}
S['closest-approach'] = {
  len: () => 4.6,
  still: () => 2.2,
  draw(d, o) {
    const { W, H } = d, { p, x, t, T } = o, nx = W - 52, y = H * .56, room = nx + 24, usual = p.Z ? t : 4.5e-14, s = clamp(.4 * nx * Math.pow(usual / 4.55e-14, .3), 40, .72 * nx) / usual
    const R = clamp(1.2e-15 * Math.cbrt(2.5 * p.Z) * s, 5, 44)
    if (p.Z) d.disc(nx, y, R); else d.disc(nx, y, 22, { fill: null, dash: [4, 6], w: 2 })
    if (p.Z && R > 12) d.text('+', nx, y, { bold: true, size: 20, col: d.pal.onFill })
    if (x !== x) return lost(d, W * .4, y, 18, T)
    const near = Math.max(x, 0) * s // below zero: straight through
    if (near > room) { d.arrow(W * .3, y, 14, y, { w: 4, head: 14 }); tag(d, 'It never gets this far.', W * .42, y - 30); tag(d, label(v => `It turns back ${F.fm(v)} out.`, x, 'It turns back before it sets off.'), W * .42, y + 32); return }
    let r
    if (near < .5) r = nx - (T / 4.6 * (W + 60) - 30)
    else { const way = bounce(near, room + 20), all = way[way.length - 1][0], at = Math.abs(T - 2.2) / 2.2 * all, k = way.findIndex(q => q[0] >= at); r = k < 0 ? room + 20 : k ? way[k - 1][1] + (way[k][1] - way[k - 1][1]) * (at - way[k - 1][0]) / (way[k][0] - way[k - 1][0]) : near }
    const X = nx - r
    d.line(0, y, X - 12, y, { w: 1.5, dash: [3, 7], a: .7 })
    if (near >= .5) {
      d.line(nx - near, y - 44, nx - near, y + 50, { w: 1.5, dash: [4, 5], a: .8 }); d.line(nx, y + R + 4, nx, y + 50, { w: 1.5, dash: [4, 5], a: .8 })
      if (near > 26) { d.arrow((2 * nx - near) / 2, y + 42, nx - near, y + 42, { w: 2 }); d.arrow((2 * nx - near) / 2, y + 42, nx, y + 42, { w: 2 }) }
      tag(d, label(F.fm, x), nx - near / 2, y + 62)
    }
    for (const [a, b, q] of [[-5, -5, 1], [5, -4, 0], [-4, 5, 0], [5, 5, 1]]) d.disc(X + a, y + b, 6, { w: 2, fill: q ? d.pal.fill : d.pal.bg })
    const left = p.Z ? 1 - t / Math.max(Math.abs(r) / s, 1e-18) : 1, bw = Math.min(150, W * .36), e = clamp(left, 0, 1)
    d.box(16, 18, bw, 18, { fill: null, r: 3 }); if (e > .01) d.box(16, 18, bw * e, 18, { r: 3 })
    d.text(left < -.01 ? `overspent by ${F.mev(-left * p.E)}` : `${left < .01 ? 'no energy' : F.mev(left * p.E)} left`, 16 + bw + 12, 28, { align: 'left', bold: left < -.01 })
  }
}

const BALL = [...Array(240)].map((_, i) => { const z = 1 - 2 * ((i * .618034) % 1), a = i * 2.4 * 1.7, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), z, q * Math.sin(a)] })
function cluster(d, cx, cy, R, A, r, T) {
  const pts = []
  for (let i = 0; i < Math.min(A, 240); i++) {
    const s = A < 2 ? 0 : Math.max(0, R - r) * Math.cbrt((i + .5) / A), [x, y, z] = BALL[i], c = Math.cos(T * .35), n = Math.sin(T * .35)
    pts.push([cx + s * (x * c - z * n), cy + s * y, x * n + z * c, i])
  }
  pts.sort((a, b) => a[2] * (R - r) - b[2] * (R - r))
  for (const [x, y, , i] of pts) d.disc(x, y, Math.max(r, 1.4), { fill: r < 2 ? d.pal.ink : i % 5 < 2 ? d.pal.fill : d.pal.bg, w: r < 2 ? 0 : r > 7 ? 2 : 1.2 })
}
S['packed-nucleus'] = {
  len: () => TAU / .35,
  still: () => .6,
  draw(d, o) {
    const { W, H } = d, { p, law, x, T, m } = o
    if (x !== x) return lost(d, W / 2, H / 2, 22, T)
    if (p.A > 1e20) {
      const base = H - 40, z = Math.abs(x) || 1, R = clamp(62 * Math.pow(z / 14.3e3, .32), 4, H * 3), km = R / z * 1e3, cx = R > base / 2 ? Math.min(W * .33, W * .7 - Math.sqrt(2 * R * base - base * base)) : W * .33
      d.disc(cx, base - R, R); ground(d, base)
      if (km * 20 > 14 && km < 40) { const X = W * .62; for (let i = 0; i < 11; i++) { const w = km * 20 / 11, h = Math.max(3, km * (1.2 + 3 * noise(i + 3)) * .8); d.box(X + i * w, base - h, w, h, { fill: d.pal.ink, w: 0 }) } d.text('a city', X + km * 10, base + 20, { size: 14 }) }
      return tag(d, F.len(x), Math.max(cx, W * .2), base + 20)
    }
    const As = m && m.pair ? [p.A, m.pair.A] : [p.A], xs = As.map(A => Math.abs(law({ A }))), big = Math.max(...xs, p.r0 * 1.5)
    const room = As.length > 1 ? Math.min(H * .34, W * .23) : Math.min(H * .3 * clamp(Math.pow(Math.abs(x) / 6.98e-15, .25), .5, 1.5), H * .42, W * .42), s = room / big
    As.forEach((A, i) => {
      const cx = As.length > 1 ? W * (i ? .73 : .24) : W / 2, cy = H * .46, R = xs[i] * s
      cluster(d, cx, cy, R, A, p.r0 * s, T); d.disc(cx, cy, R, { fill: null, dash: [4, 6], w: 2 })
      const y = Math.min(cy + Math.max(R, p.r0 * s) + 14, H - 30); d.line(cx, y, cx + R, y, { w: 2 }); d.line(cx, y - 5, cx, y + 5, { w: 2 }); d.line(cx + R, y - 5, cx + R, y + 5, { w: 2 })
      tag(d, F.fm(law({ A })), cx + R / 2, y + 17)
      if (As.length > 1) d.text(`${A} of them`, cx, 16, { size: 14 })
    })
  }
}

S['bounced-x-ray'] = {
  len: () => 4,
  still: () => .5,
  draw(d, o) {
    const { W, H } = d, { p, x, T } = o, cx = W * .46, cy = H * .56, cos = Math.cos(p.th), sin = Math.sin(p.th), R = clamp(10 * Math.pow(p.m / 9.11e-31, .12), 8, 32), back = 15 * clamp((-cos - .75) / .25, 0, 1), L0 = 22
    const len = clamp(L0 * (1 + x / 5e-12), 4, 900), shift = T * 55
    ride(d, [[0, cy + back], [cx - R - 3, cy + back]], 9, L0, shift, { w: 3 })
    d.text('in', 14, cy + back + 26, { size: 14, align: 'left' })
    if (x !== x) { d.disc(cx, cy, R); return lost(d, W * .75, H * .3, 18, T) }
    const reach = Math.min(cos > .01 ? (W - cx) / cos : cos < -.01 ? cx / -cos : 1e9, sin > .01 ? (cy - 6) / sin : 1e9)
    const ax = cx + cos * (R + 3), ay = cy - back - sin * (R + 3), bx = cx + cos * reach, by = cy - back - sin * reach
    if (Math.hypot(bx - ax, by - ay) > 8) ride(d, [[ax, ay], [bx, by]], 9, len, shift * len / L0, { w: 3 })
    // what the electron carries off
    const q = L0 / len, ex = 1 - cos * q, ey = sin * q, kick = Math.hypot(ex, ey), far = clamp(46 * kick * Math.min(1, 9.11e-31 / p.m * 40), 0, 80)
    if (far > 4) d.arrow(cx + ex / kick * (R + 2), cy + ey / kick * (R + 2), cx + ex / kick * (R + 8 + far), cy + ey / kick * (R + 8 + far), { w: 3.5, head: 12 })
    d.disc(cx, cy, R)
    const none = Math.abs(x) < 1e-20, fx = cx + cos * reach * .62, fy = cy - back - sin * reach * .62
    tag(d, none ? 'no change' : label(v => `${v > 0 ? '+' : '−'}${sig(Math.abs(v) * 1e12)} pm`, x), clamp(fx + sin * 62, 50, W - 50), clamp(fy - Math.abs(cos) * 26, 16, H - 16), { size: 16 })
  }
}

S['fast-electron'] = {
  len: o => { const b = clamp(o.p.v / C, .02, 1); return b < .1 ? 4 : 3.2 / b },
  still: o => { const b = clamp(o.p.v / C, .02, 1); return b < .1 ? 2 : 1.5 / b },
  draw(d, o) {
    const { W, H } = d, { p, law, t, T } = o, b = p.v / C, mc = p.m * C * C, slow = b < .1, sp = W / 3
    const X = slow ? (b ? W * .12 + T * 34 * clamp(b / .0033, 0, 3) : W * .2) : T * b * sp, lx = T * sp
    if (!slow) d.path(wavy(Math.max(0, lx - 46), Math.min(lx, W), 17, 6, 13, lx), { w: 2.5 })
    for (let i = 1; i < 4 && b; i++) d.line(X - 12 - i * 12 * Math.max(b, .15), 38 + (i - 2) * 6, X - 12, 38 + (i - 2) * 6, { w: 2, a: .5 })
    d.disc(X, 38, 8); d.text('−', X, 38, { bold: true, size: 15, col: d.pal.onFill }); ground(d, 54)
    if (!slow && lx > 60 && lx < W) d.text('light', Math.max(22, lx - 70), 17, { size: 14, align: 'right' })
    const far = slow ? Math.max(3 * p.v, 2e6) : 1.06 * C, hi = slow ? Math.max(4 * t, 1e-19) : mc * clamp(1.4 * t / mc, 3, 1e6)
    graph(d, [22, 76, W - 40, H - 104], v => v < C * .9999995 ? law({ v }) / hi : NaN, [0, far], [0, 1], p.v, { yn: 'energy', T, say: v => F.mev(v * hi), under: (px, py, zero, lines) => { lines.push([[0, 54], [W, 54]]); if (!slow) d.line(px(C), 72, px(C), H - 28, { w: 1.5, dash: [4, 6], a: .8 }) } })
    d.text(slow ? 'speed' : 'speed of light', W - (slow ? 18 : 12), H - 11, { size: 14, align: 'right' })
  }
}

const SEATS = [2, 6, 6, 8, 8, 10, 10, 10] // a level holds more the higher it is
S['crowded-metal'] = {
  len: () => 5,
  still: () => 4.4,
  draw(d, o) {
    const { W, H } = d, { x, t, T } = o, n = SEATS.length, by = H - 26, dy = clamp(15 * Math.pow(t / 1.13e-18, .2), 12, (H - 78) / n), dx = clamp(W * .037, 11.5, 17), cx = W * .4, seats = i => i < n ? SEATS[i] : 10 + 2 * Math.round((i - n + 1) / 4)
    const rows = x / t * n, most = Math.floor((by - 34) / dy), shown = ok(x) ? clamp(Math.round(rows), 0, most) : 0, wall = []
    if (x !== x) return lost(d, cx, H / 2, 20, T)
    for (const side of [-1, 1]) { const line = []; for (let y = 0; y <= by - 18; y += 6) line.push([cx + side * (dx * (1.5 + 1.95 * Math.sqrt(y / dy))), by - y]); wall.push(line) }
    d.path([...wall[0].slice().reverse(), ...wall[1]], { w: 3 })
    const total = SEATS.reduce((a, b) => a + b), drop = T * total / 3.4
    let k = 0, out = 0
    for (let i = 0; i < Math.max(shown, n); i++) {
      const c = seats(i), y = by - (i + .55) * dy
      for (let j = 0; j < c; j++) {
        const here = i < n && k < drop, px = cx + (j - (c - 1) / 2) * dx
        if (i < shown) d.disc(px, y, clamp(dy * .34, 3.5, 5.5), here ? { w: 1.5 } : { fill: d.pal.bg, w: 1.5, a: .6 })
        else if (here) { const s = out++; d.disc(W - 18 - (s % 9) * 12, by - 7 - Math.floor(s / 9) * 12, 4.5, { w: 1.5 }) }
        if (i < n) k++
      }
    }
    if (rows > most) d.arrow(cx, 52, cx, 18, { w: 4, head: 14 }); else if (rows < -1) d.arrow(cx, by - 34, cx, H - 4, { w: 4, head: 14 })
    const y = rows > most ? 22 : by - rows * dy
    if (rows <= most) d.line(16, y, W - 16, y, { w: 2, dash: [8, 6] })
    if (rows < 1.2) tag(d, `top ${F.ev(x)}`, 12, H - 11, { align: 'left' })
    else tag(d, label(v => `top ${F.ev(v)}`, x, 'no top'), W * .84, rows > most ? 30 : y - 13)
    if (out) d.text('no room for these', W - 12, H - 11, { size: 14, align: 'right' })
  }
}

if (node) module.exports = Scenes
})(typeof self !== 'undefined' ? self : this)
