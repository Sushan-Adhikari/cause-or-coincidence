// A machine of dials. Some are joined by hidden wires: when one turns, the next one turns with it.
// wires: [[from, to, strength]]. Dials have to be numbered so that wires go from low to high.
export class Machine {
  constructor(count, wires, random = Math.random) {
    Object.assign(this, { count, wires, random, held: Array(count).fill(null) });
    this.own = Array.from({ length: count }, () => this.noise()); // what each dial does by itself
    this.values = Array(count).fill(0);
    this.settle();
  }

  noise() { return Math.sqrt(-2 * Math.log(1 - this.random())) * Math.cos(2 * Math.PI * this.random()); }

  // seconds since the last step. A dial's own movement is slow and forgets itself in about a second.
  step(seconds) {
    const keep = Math.exp(-seconds / 0.9), fresh = Math.sqrt(1 - keep * keep);
    this.own = this.own.map((v) => keep * v + fresh * this.noise());
    this.settle();
  }

  // A held dial ignores its wires. The others follow at once, so watching does not show who was first.
  settle() {
    for (let i = 0; i < this.count; i++) {
      const into = this.wires.filter((w) => w[1] === i);
      this.values[i] = this.held[i] ?? into.reduce((sum, [a, , w]) => sum + w * this.values[a], (into.length ? 0.4 : 0.8) * this.own[i]);
    }
  }
}

export const same = (a, b) => a[0] === b[0] && a[1] === b[1];
export function check(drawn, wires) {
  return { wrong: drawn.filter((d) => !wires.some((w) => same(d, w))), missing: wires.filter((w) => !drawn.some((d) => same(d, w))) };
}

export const LEVELS = [
  { count: 2, wires: [[0, 1, 0.9]], says: 'Both dials move together, whoever is the cause. Only turning one of them tells you.' },
  { count: 3, wires: [[0, 1, 0.9], [0, 2, 0.9]], says: 'Two dials moved together without a wire between them, because the third turns both. That is a coincidence with a common cause.' },
  { count: 3, wires: [[0, 1, 0.9], [1, 2, 0.9]], says: 'The first dial reaches the last one only through the middle. If you hold the middle still, nothing gets through.' },
  { count: 3, wires: [[0, 1, 0.9], [1, 2, 0.6], [0, 2, 0.6]], says: 'Here one dial reaches another in two ways, directly and through the third. You have to hold the third to see the direct one.' },
  { count: 3, wires: [[0, 2, 0.8], [1, 2, -0.8]], says: 'Two causes with one effect. The causes do not move together, although they share a wire to the same dial.' },
  { count: 4, wires: [[0, 1, 0.9], [0, 2, -0.8], [1, 3, 0.6], [2, 3, -0.6]], says: 'Two ways around, and both push in the same direction in the end.' },
];

// A random machine in which every dial has at least one wire.
export function randomLevel(count, random = Math.random) {
  for (;;) {
    const wires = [];
    for (let a = 0; a < count; a++) for (let b = a + 1; b < count; b++) if (random() < 0.45) wires.push([a, b, (random() < 0.3 ? -1 : 1) * (0.6 + 0.3 * random())]);
    const used = new Set(wires.flatMap(([a, b]) => [a, b])), most = Math.max(...Array.from({ length: count }, (_, i) => wires.filter((w) => w[1] === i).length));
    if (used.size === count && most <= 2) return { count, wires, says: 'You found every wire by turning and holding.' };
  }
}

// Hides the numbering, so that the first dial on the screen is not always a cause.
export function shuffle(count, random = Math.random) {
  const places = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [places[i], places[j]] = [places[j], places[i]]; }
  return places;
}

// The sure way to find all wires: hold every other dial still, turn one, and see whether the last one follows.
export function solve(machine, looks = 60) {
  const found = [];
  for (let a = 0; a < machine.count; a++) for (let b = 0; b < machine.count; b++) {
    if (a === b) continue;
    const mean = [1.5, -1.5].map((turn) => {
      machine.held = machine.held.map((_, i) => (i === b ? null : i === a ? turn : 0));
      let sum = 0;
      for (let k = 0; k < looks; k++) { machine.step(5); sum += machine.values[b]; }
      return sum / looks;
    });
    if (Math.abs(mean[0] - mean[1]) > 0.8) found.push([a, b]);
  }
  machine.held.fill(null);
  return found;
}
