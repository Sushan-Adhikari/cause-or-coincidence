import test from 'node:test';
import assert from 'node:assert/strict';
import { Machine, LEVELS, randomLevel, shuffle, solve, check } from '../web/machine.js';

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
