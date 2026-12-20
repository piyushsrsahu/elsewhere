# Elsewhere

**A physics app for wrong answers. Type yours, and it builds the universe where you'd be right.**

[**Open the app**](https://piyushsrsahu.github.io/elsewhere/). It runs in the browser, on a laptop or a phone, with nothing to install and no sign-up.

<a href="https://piyushsrsahu.github.io/elsewhere/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.webp">
    <img src="assets/hero-light.webp" width="100%" alt="Someone types v² sin θ / g for how far a thrown ball goes. The page splits in two. Here, a ball thrown straight up comes back down to your hand. Elsewhere, it lands 40.8 m away. The page shows the slip, sin θ instead of sin 2θ, and the right answer closes the other universe.">
  </picture>
</a>

A wrong formula still describes a world. Elsewhere works out which one and runs it next to ours, at the spot where the two look most different. Then it names the slip you made, and the quick check that would have caught it.

## Six wrong answers

Click one to go there.

<p>
<a href="https://piyushsrsahu.github.io/elsewhere/#fast-probe=u+v"><img src="assets/fast-probe.webp" width="270" alt="w = u + v. The light passes you at 1.5c."></a>
<a href="https://piyushsrsahu.github.io/elsewhere/#warm-planet=Ts*sqrt(Rs/d)"><img src="assets/warm-planet.webp" width="270" alt="T = Ts √(Rs/d). Earth sits at 120 °C, and the oceans have boiled away."></a>
<a href="https://piyushsrsahu.github.io/elsewhere/#moving-clock=tau*sqrt(1-v^2/c^2)"><img src="assets/moving-clock.webp" width="270" alt="t = τ √(1 − v²/c²). You fly for 10 years. Your twin on Earth ages only 1.99 years."></a>
<a href="https://piyushsrsahu.github.io/elsewhere/#half-life=N0/2*(t/T)"><img src="assets/half-life.webp" width="270" alt="N = (N₀/2)(t/T). The sample has grown to 5,000 atoms."></a>
<a href="https://piyushsrsahu.github.io/elsewhere/#light-into-water=n2*sin(theta1)/n1"><img src="assets/light-into-water.webp" width="270" alt="sin θ₂ = n₂ sin θ₁ / n₁. None of it gets in. The pool is a perfect mirror."></a>
<a href="https://piyushsrsahu.github.io/elsewhere/#satellite=GM/r^2"><img src="assets/satellite.webp" width="270" alt="v = GM/r². At 8.67 m/s it falls and hits the ground after 5.07 minutes."></a>
</p>

## What it tells you

| You type | The slip | The check that would have caught it |
| --- | --- | --- |
| `2π√(g/L)` for a pendulum | The fraction is upside down. | Check the units: it comes out in 1/s, not s. |
| `V₀ e^(-t/(RC))` for a charging capacitor | That's a full capacitor draining, not an empty one filling. | Put t = 0. It has to start empty. |
| `√(GM/R)` for escape speed | That's the speed to circle just above the ground. | Rockets leave Earth at about 11 km/s. |

It uses no AI. Every verdict is worked out from the algebra, so any correct form of the answer counts. If it can't name the slip, it says so instead of guessing.

## What's in it

- **Problems**: 50 of them, from a thrown ball to the electrons in a metal, each with several situations to look at. 23 are on topics that GATE PH, the physics paper of India's graduate entrance exam, has asked about, with the years.
- **Your own**: the right answer and yours from any book or mock test, as two formulas or two numbers.
- **Play**: put out 47 wrong universes until only ours is left, find ours among four, or repair a broken formula.
- **Atlas**: every wrong answer you've given. Each one comes back after 1, 3, 7, 21 and 60 days. It's saved in your browser and sent nowhere.
- **Links**: put an answer after a problem's name, as in [`#fast-probe=u+v`](https://piyushsrsahu.github.io/elsewhere/#fast-probe=u+v), to send someone to that universe.

## How it decides

1. `math.js` reads what you typed. `1/2mv^2` can mean more than one thing, so it keeps every sensible reading, and you're right if any of them is.
2. It compares your formula with the right one at many random values, not as text.
3. If it's wrong, it checks the units, then looks for the smallest change that turns yours into the right one. That change is the slip it names.
4. It scores each situation by how badly your formula goes wrong there, and shows you the worst.

## Run it yourself

Clone it and open `index.html`. It's plain HTML, CSS and JavaScript, with no libraries and no build step.

| File | What it does |
| --- | --- |
| `js/math.js` | Reads, prints and compares formulas; units; naming the slip |
| `js/problems.js`, `js/gate.js` | The problems |
| `js/scenes.js`, `js/gate-scenes.js` | The moving pictures |
| `js/numbers.js` | Which slip turns one number into another |
| `js/checks.js` | Quick checks, and the universes for the games |
| `js/own.js` | Turns two typed formulas into a problem |
| `js/store.js` | Saving, and when each slip comes back |
| `js/app.js` | The page |

### Adding a problem

Add an entry to `gate.js` and a picture with the same id to `gate-scenes.js`. `two-slits` in `problems.js` is a good one to copy.

| Field | Meaning |
| --- | --- |
| `ask`, `ans`, `v` | The question, the answer's symbol and units, and each letter with its range and units |
| `ok` | Where the formula holds, such as `p.r <= p.R` inside the Earth |
| `right`, `proof` | The right formula, and why in a sentence or two |
| `like` | Usual wrong answers with their own explanation. They're also the universes you can visit once you're right, so word them as anybody's slip |
| `slips` | Wrong answers for the games and the tests |
| `below` | What a negative answer would mean, if the real one can't be negative |
| `moments` | Situations to look at: what happens here, what happens there, and how telling it is |

### Tests

```bash
node --test
```

That covers the maths, every problem, every picture, the games, the review dates, and saving across two devices.

`test/page.html` clicks through the real page and lists anything that overflows, is hard to read or breaks. Browsers won't let it run from a file, so serve the folder first:

```bash
python3 -m http.server
```

Then open `http://localhost:8000/test/page.html?part=problems&w=360,1280`. The other parts are `places`, `flows`, `walls`, `saved`, `broken` and `calm`. Keep the page in front for `calm`, because browsers stop drawing hidden pages and it would wait forever. `test/gallery.html` shows every picture at once.

## Credit

Simulating a wrong answer to show why it's wrong is called error-based simulation. [Hirashima, Horiguchi and colleagues](https://scispace.com/papers/error-based-simulation-for-error-visualization-and-its-3k0rticl0o) have studied it since the 1990s.

The questions are written from scratch. The years come from reading the official GATE PH papers for 2007 to 2024 and 2026. The 2025 paper is missing.
