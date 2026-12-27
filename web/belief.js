// What a Bayesian would believe about the wires, from everything the dials have done so far.
// It scores every possible wiring without loops: 3 for two dials, 25 for three, 543 for four, 29,281 for five.
// The score is the BGe marginal likelihood (Heckerman and Geiger): straight-line effects, strengths and noise unknown.
// A dial says nothing about its own causes while it is held (Cooper and Yoo).

const MEMORY = 0.9; // seconds in which a dial forgets its own movement, the same as in machine.js

const logGamma = (x) => { // Lanczos
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953];
  let y = x, sum = 1.000000000190015;
  for (const v of c) sum += v / ++y;
  return (x + 0.5) * Math.log(x + 5.5) - (x + 5.5) + Math.log((2.5066282746310005 * sum) / x);
};
function logDet(m) { // of a small positive matrix
  const a = m.map((r) => [...r]); let sum = 0;
  for (let k = 0; k < a.length; k++) {
    sum += Math.log(a[k][k]);
    for (let i = k + 1; i < a.length; i++) { const f = a[i][k] / a[k][k]; for (let j = k; j < a.length; j++) a[i][j] -= f * a[k][j]; }
  }
  return sum;
}

/** Every way to give each dial a set of causes (as bits) without going in circles. */
export function wirings(count) {
  const all = [], causes = Array(count).fill(0);
  const reaches = (from, to, seen = 0) => { // is `to` among the causes of `from`, directly or not?
    for (let p = 0; p < count; p++) if (causes[from] >> p & 1 && !(seen >> p & 1)) { seen |= 1 << p; if (p === to || reaches(p, to, seen)) return true; }
    return false;
  };
  const choose = (i) => {
    if (i === count) { all.push([...causes]); return; }
    for (let set = 0; set < 1 << count; set++) {
      if (set >> i & 1) continue;
      causes[i] = set;
      if (!reaches(i, i)) choose(i + 1);
      causes[i] = 0;
    }
  };
  choose(0);
  return all;
}

export class Belief {
  constructor(count) {
    this.count = count;
    this.wirings = wirings(count);
    this.looks = 0;
    this.turned = false; // whether any dial was held at any look
    this.free = Array(count).fill(0); // looks at which each dial was free
    this.sums = Array.from({ length: count }, () => Array.from({ length: count }, () => Array(count).fill(0)));
    this.last = null;
  }

  /** One look at all dials, `seconds` after the one before. */
  look(values, held, seconds) {
    const keep = Math.exp(-seconds / MEMORY), scale = 1 / Math.sqrt(1 - keep * keep), now = { values: [...values], held: held.map((h) => h !== null) };
    // what is new since the last look: the slow part of the movement is taken out, so that every look counts as one
    const fresh = this.last && values.map((v, i) => scale * (v - keep * this.last.values[i]));
    for (let i = 0; i < this.count; i++) {
      if (now.held[i]) continue;
      const row = this.last && !this.last.held[i] ? fresh : values;
      for (let a = 0; a < this.count; a++) for (let b = 0; b < this.count; b++) this.sums[i][a][b] += row[a] * row[b];
      this.free[i]++;
    }
    this.last = now; this.looks++; this.turned ||= now.held.some(Boolean);
  }

  /** The log evidence for dial i having these causes, with every strength and noise averaged out. */
  score(i, causes) {
    const set = (bits) => [...Array(this.count).keys()].filter((k) => bits >> k & 1), prior = 0.3;
    const joint = (dials) => {
      const l = dials.length, n = this.free[i], before = 2 + l; // two more than the smallest that is allowed
      if (!l) return 0;
      let sum = -(l * n / 2) * Math.log(Math.PI) + (before / 2) * l * Math.log(prior);
      for (let j = 0; j < l; j++) sum += logGamma((before + n - j) / 2) - logGamma((before - j) / 2);
      return sum - ((before + n) / 2) * logDet(dials.map((a) => dials.map((b) => this.sums[i][a][b] + (a === b ? prior : 0))));
    };
    return joint(set(causes | 1 << i)) - joint(set(causes));
  }

  /** wires[a][b] is the probability of a wire from a to b. `best` is the most likely wiring. */
  read() {
    const table = Array.from({ length: this.count }, (_, i) => Array.from({ length: 1 << this.count }, (_, set) => (set >> i & 1 ? 0 : this.score(i, set))));
    const logs = this.wirings.map((w) => w.reduce((sum, set, i) => sum + table[i][set], 0)), top = logs.reduce((a, b) => Math.max(a, b));
    const wires = Array.from({ length: this.count }, () => Array(this.count).fill(0));
    let total = 0, best = 0;
    logs.forEach((l, k) => {
      const p = Math.exp(l - top); total += p; if (l > logs[best]) best = k;
      if (p > 1e-12) this.wirings[k].forEach((set, b) => { for (let a = 0; a < this.count; a++) if (set >> a & 1) wires[a][b] += p; });
    });
    return { wires: wires.map((r) => r.map((p) => p / total)), best: this.wirings[best].flatMap((set, b) => [...Array(this.count).keys()].filter((a) => set >> a & 1).map((a) => [a, b])), share: 1 / total };
  }
}

/** One sentence about what the probabilities mean and what to try next. `name` turns a dial into its letter. */
export function advice(wires, name, looks) {
  if (looks < 4) return 'Watch for a moment.';
  const pairs = [];
  for (let a = 0; a < wires.length; a++) for (let b = a + 1; b < wires.length; b++) {
    const p = [wires[a][b], wires[b][a]]; p.push(Math.max(0, 1 - p[0] - p[1]));
    pairs.push({ a, b, p, doubt: p.reduce((s, x) => (x > 0 ? s - x * Math.log2(x) : s), 0) });
  }
  const worst = pairs.reduce((x, y) => (y.doubt > x.doubt ? y : x)), [x, y] = [name(worst.a), name(worst.b)].sort();
  if (Math.min(...pairs.map((q) => Math.max(...q.p))) > 0.95) return 'That is close to certain for every pair. Draw it, and check.';
  if (worst.p[0] + worst.p[1] > 0.9 && Math.abs(worst.p[0] - worst.p[1]) < 0.02) return `${x} and ${y} are connected, but both directions fit equally well. More watching will never change that. Turn one of them.`;
  return `The least certain pair is ${x} and ${y}. Turn one of them${wires.length > 2 ? ', and hold the others still' : ''}.`;
}
