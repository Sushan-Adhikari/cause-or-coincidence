import test from 'node:test';
import assert from 'node:assert/strict';
import { Belief, wirings, advice } from '../web/belief.js';
import { correlation, countWirings, looks } from '../web/experiments.js';
import { Machine, LEVELS, randomLevel, shuffle, solve, check, same } from '../web/machine.js';

let seed = 5;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const together = (m, a, b, looks = 4000) => { // correlation
  let x = 0, y = 0, xx = 0, yy = 0, xy = 0;
  for (let i = 0; i < looks; i++) { m.step(5); const p = m.values[a], q = m.values[b]; x += p; y += q; xx += p * p; yy += q * q; xy += p * q; }
  return (xy / looks - (x * y) / looks ** 2) / Math.sqrt((xx / looks - (x / looks) ** 2) * (yy / looks - (y / looks) ** 2) + 1e-12);
};

test('a common cause makes two dials move together, and holding it stops that', () => {
  const m = new Machine(3, LEVELS[1].wires, random);
  const shared = 0.9 ** 2 * 0.8 ** 2; // what both get from dial 0
  assert.ok(Math.abs(together(m, 1, 2) - shared / (shared + 0.4 ** 2)) < 0.05);
  m.held[0] = 1;
  assert.ok(Math.abs(together(m, 1, 2)) < 0.08);
});

test('in a chain, holding the middle stops everything', () => {
  const m = new Machine(3, LEVELS[2].wires, random);
  assert.ok(together(m, 0, 2) > 0.5);
  m.held[1] = 0;
  assert.ok(Math.abs(together(m, 0, 2)) < 0.08);
});

test('two causes of one effect do not move together', () => {
  assert.ok(Math.abs(together(new Machine(3, LEVELS[4].wires, random), 0, 1)) < 0.08);
});

test('turning an effect does not move its cause', () => {
  const m = new Machine(2, LEVELS[0].wires, random), mean = (turn) => { m.held[1] = turn; let s = 0; for (let i = 0; i < 4000; i++) { m.step(5); s += m.values[0]; } return s / 4000; };
  assert.ok(Math.abs(mean(2) - mean(-2)) < 0.08);
});

test('every level, and 200 random machines, can be solved by turning and holding', () => {
  const machines = [...LEVELS, ...Array.from({ length: 200 }, (_, i) => randomLevel(4 + (i % 2), random))];
  for (const { count, wires } of machines) {
    const { wrong, missing } = check(solve(new Machine(count, wires, random)), wires);
    assert.deepEqual([wrong, missing], [[], []]);
  }
});

test('shuffling keeps every dial', () => assert.deepEqual(shuffle(5, random).sort(), [0, 1, 2, 3, 4]));

const watch = (m, b, looks) => { for (let k = 0; k < looks; k++) { m.step(0.5); b.look(m.values, m.held, 0.5); } };

test('every wiring without loops is considered once', () => {
  assert.deepEqual([2, 3, 4, 5].map((n) => wirings(n).length), [3, 25, 543, 29281]); // the known numbers of directed acyclic graphs
});

test('watching never tells the direction, turning does', () => {
  const m = new Machine(2, LEVELS[0].wires, random), b = new Belief(2);
  assert.ok(Math.abs(b.read().wires[0][1] - 1 / 3) < 1e-9, 'no opinion at first');
  watch(m, b, 500);
  let { wires } = b.read();
  assert.ok(Math.abs(wires[0][1] - wires[1][0]) < 1e-6 && wires[0][1] + wires[1][0] > 0.99);
  assert.match(advice(wires, (i) => 'AB'[i], b.looks), /both directions fit equally well/);
  for (const turn of [1.2, -1.2]) { m.held = [turn, null]; watch(m, b, 8); }
  assert.ok(b.read().wires[0][1] > 0.99);
});

test('wirings that watching cannot tell apart get the same score', () => {
  const m = new Machine(3, LEVELS[2].wires, random), b = new Belief(3); watch(m, b, 100);
  const score = (causes) => causes.reduce((s, set, i) => s + b.score(i, set), 0), chain = score([0, 1, 2]);
  assert.ok(Math.abs(chain - score([2, 4, 0])) < 1e-6, 'the chain backwards'); assert.ok(Math.abs(chain - score([2, 0, 2])) < 1e-6, 'a common cause in the middle');
  assert.ok(Math.abs(chain - score([0, 5, 0])) > 1, 'two causes of the middle dial are different');
});

test('when it is at least 90% sure of a wire, the wire is there', () => {
  let sure = 0, right = 0, best = 0;
  for (let r = 0; r < 300; r++) {
    const { count, wires } = randomLevel(3 + (r % 2), random), m = new Machine(count, wires, random), b = new Belief(count);
    watch(m, b, 10);
    for (let round = 0; round <= r % 4; round++) for (let a = 0; a < count; a++) for (const turn of [1.2, -1.2]) { m.held = m.held.map((_, i) => (i === a ? turn : round % 2 && random() < 0.5 ? 0 : null)); watch(m, b, 3); }
    const said = b.read(), c = check(said.best, wires); best += !c.wrong.length && !c.missing.length;
    said.wires.forEach((row, i) => row.forEach((p, j) => { if (p >= 0.9) { sure++; right += wires.some((w) => same(w, [i, j])); } }));
  }
  console.log(`sure of ${sure} wires, right about ${right}; the most likely wiring was right in ${best} of 300 machines`);
  assert.ok(right / sure > 0.97 && best > 250);
});

test('the experiments on the explaining page show what it says', () => {
  assert.ok(correlation(looks(2000, 'watch', random)) > 0.65);
  assert.ok(Math.abs(correlation(looks(2000, 'hold', random))) < 0.1);
  assert.ok(Math.abs(correlation(looks(2000, 'turn', random))) < 0.1);
});
test('counting the wirings gives as many as listing them', () => {
  for (const n of [2, 3, 4, 5]) assert.equal(countWirings(n), BigInt(wirings(n).length));
  assert.equal(countWirings(6), 3781503n);
});
