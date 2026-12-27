// The calculations for how.html, kept apart from the page so that they can be tested.
import { Machine, LEVELS } from './machine.js';

/** Looks at the machine `count` times, five seconds apart, so that the looks have nothing to do with each other. */
export function looks(count, how, random = Math.random) {
  const m = new Machine(3, LEVELS[1].wires, random), seen = [];
  for (let i = 0; i < count; i++) {
    m.held = [how === 'hold' ? 0 : null, how === 'turn' ? (random() - 0.5) * 3 : null, null];
    m.step(5); seen.push([m.values[1], m.values[2]]);
  }
  return seen;
}
export function correlation(pairs) {
  const mean = (f) => pairs.reduce((s, p) => s + f(p), 0) / pairs.length, x = mean((p) => p[0]), y = mean((p) => p[1]);
  return mean((p) => (p[0] - x) * (p[1] - y)) / Math.sqrt(mean((p) => (p[0] - x) ** 2) * mean((p) => (p[1] - y) ** 2));
}

/** The number of ways to wire n dials without a circle (Robinson). */
export function countWirings(n) {
  const a = [1n], choose = (m, k) => { let r = 1n; for (let i = 1n; i <= k; i++) r = (r * (m - i + 1n)) / i; return r; };
  for (let m = 1n; m <= n; m++) { let sum = 0n; for (let k = 1n; k <= m; k++) sum += (k % 2n ? 1n : -1n) * choose(m, k) * 2n ** (k * (m - k)) * a[Number(m - k)]; a.push(sum); }
  return a[n];
}
