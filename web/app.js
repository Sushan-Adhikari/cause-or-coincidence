import { Machine, LEVELS, randomLevel, shuffle, check, same } from './machine.js';
import { Belief, advice } from './belief.js';

const $ = (id) => document.getElementById(id), NAMES = 'ABCDE', TURN = 135, WIDE = 1.7;
const make = (tag, props, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
// where the dials are, in parts of the panel
const PLACES = {
  2: [[.27, .5], [.73, .5]], 3: [[.2, .3], [.8, .3], [.5, .7]], 4: [[.24, .27], [.76, .27], [.24, .74], [.76, .74]],
  5: [[.17, .27], [.5, .22], [.83, .27], [.3, .75], [.7, .75]],
};
const NARROW = { ...PLACES, 2: [[.5, .25], [.5, .75]], 3: [[.25, .2], [.75, .48], [.25, .78]], 5: [[.24, .19], [.76, .19], [.5, .5], [.24, .82], [.76, .82]] };
const small = matchMedia('(max-width: 640px)');

let machine, level, at = 0, order, drawn = [], from = null, dials = [], shown = null, turned = false, belief, unseen = 0;
const solved = new Set(JSON.parse(localStorage.getItem('solved') ?? '[]'));
const name = (i) => NAMES[order.indexOf(i)]; // order[place] is the number of the dial in the machine
const say = (text) => { $('says').textContent = text; };

function start(index) {
  at = index; level = LEVELS[index] ?? randomLevel(4 + (index % 2));
  order = shuffle(level.count); machine = new Machine(level.count, level.wires); belief = new Belief(level.count); unseen = 0;
  drawn = []; from = null; shown = null; turned = false; build(); levels(); believe();
  say(index === 0 ? 'A and B move together. Which one is the cause? Turn a dial and see.' : `Machine ${index + 1}. ${level.count} dials.`);
  $('next').hidden = true; $('check').hidden = $('show').hidden = false;
}

function levels() {
  $('levels').replaceChildren(...[...LEVELS.keys(), LEVELS.length].map((i) => {
    const random = i === LEVELS.length, b = make('button', { textContent: random ? 'Random' : i + 1, ariaLabel: random ? 'Random machine' : `Machine ${i + 1}`, className: solved.has(i) ? 'done' : '' });
    if (i === Math.min(at, LEVELS.length)) b.setAttribute('aria-current', 'true');
    b.onclick = () => start(random ? Math.max(LEVELS.length, at + 1) : i);
    return b;
  }));
}

function build() {
  dials = order.map((id, place) => {
    const hand = make('i'), knob = make('div', { className: 'knob', tabIndex: 0, role: 'slider', ariaLabel: `Dial ${NAMES[place]}`, ariaValueMin: -100, ariaValueMax: 100 }, hand);
    knob.dataset.name = NAMES[place];
    const trace = make('canvas'), socket = make('button', { className: 'socket', ariaLabel: `Socket of ${NAMES[place]}`, onclick: () => plug(id) });
    const free = make('button', { className: 'free', textContent: 'Let go', hidden: true, ariaLabel: `Let go of ${NAMES[place]}`, onclick: () => { machine.held[id] = null; knob.focus({ preventScroll: true }); } });
    const box = make('div', { className: 'dial' }, knob, trace, make('div', { className: 'row' }, socket, free));
    let grip = null;
    const angle = (e) => { const r = knob.getBoundingClientRect(); return (Math.atan2(e.clientX - r.x - r.width / 2, r.y + r.height / 2 - e.clientY) * 180) / Math.PI; };
    const hold = (degrees) => { machine.held[id] = (Math.max(-TURN, Math.min(TURN, degrees)) / TURN) * WIDE; turned = true; };
    knob.onpointerdown = (e) => { knob.setPointerCapture(e.pointerId); grip = { last: angle(e), degrees: toAngle(machine.values[id]) }; hold(grip.degrees); };
    knob.onpointermove = (e) => { // follows the finger around the middle, without a jump at the bottom
      if (!grip) return;
      const now = angle(e); let d = now - grip.last; d -= 360 * Math.round(d / 360);
      grip.degrees = Math.max(-TURN, Math.min(TURN, grip.degrees + d)); grip.last = now; hold(grip.degrees);
    };
    knob.onpointerup = knob.onpointercancel = () => { grip = null; };
    knob.onkeydown = (e) => {
      const d = { ArrowUp: 15, ArrowRight: 15, ArrowDown: -15, ArrowLeft: -15 }[e.key];
      if (d) { hold(toAngle(machine.values[id]) + d); e.preventDefault(); } else if (e.key === 'Escape') machine.held[id] = null;
    };
    return { id, box, knob, hand, trace, socket, free, past: [] };
  });
  $('dials').replaceChildren(...dials.map((d) => d.box));
  place();
}
const toAngle = (value) => Math.max(-1, Math.min(1, value / WIDE)) * TURN;
const spot = (id) => (small.matches ? NARROW : PLACES)[level.count][order.indexOf(id)];

function place() {
  dials.forEach((d) => {
    const [x, y] = spot(d.id);
    d.box.style.left = `${x * 100}%`; d.box.style.top = `${y * 100}%`;
    d.trace.width = d.trace.clientWidth * devicePixelRatio; d.trace.height = d.trace.clientHeight * devicePixelRatio;
  });
  drawWires();
}

function plug(id) {
  if (from === null) { from = id; say(`Wire from ${name(id)} to which dial? Press its socket.`); } else if (from === id) { from = null; say('No wire.'); } else {
    const wire = [from, id], had = drawn.some((w) => same(w, wire));
    drawn = drawn.filter((w) => !same(w, wire) && !same(w, [id, from])); // the other direction goes out too
    if (!had) drawn.push(wire);
    say(had ? `Took out the wire from ${name(from)} to ${name(id)}.` : `${name(from)} drives ${name(id)}. Press the same two sockets again to take the wire out.`);
    from = null;
  }
  shown = null; drawWires();
}

function drawWires() {
  dials.forEach((d) => d.socket.classList.toggle('from', d.id === from));
  const svg = $('wires'), frame = svg.getBoundingClientRect(); svg.querySelectorAll('.wire').forEach((p) => p.remove());
  const socket = (id) => { const r = dials.find((d) => d.id === id).socket.getBoundingClientRect(); return [r.x + r.width / 2 - frame.x, r.y + r.height / 2 - frame.y]; };
  const draw = ([a, b], kind) => {
    const [x, y] = socket(a), [u, v] = socket(b), long = Math.hypot(u - x, v - y), sag = 26 + long * .1, p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    // a hanging cable that starts and ends at the rim of the sockets
    const c = [(x + u) / 2, Math.max(y, v) + sag], edge = (px, py) => { const l = Math.hypot(c[0] - px, c[1] - py); return [px + ((c[0] - px) * 25) / l, py + ((c[1] - py) * 25) / l]; };
    p.setAttribute('d', `M${edge(x, y)} Q${c} ${edge(u, v)}`); p.setAttribute('class', `wire ${kind}`); p.setAttribute('marker-end', 'url(#tip)'); svg.append(p);
  };
  drawn.forEach((w) => draw(w, shown?.wrong.some((x) => same(x, w)) ? 'wrong' : ''));
  if (shown?.all) shown.missing.forEach((w) => draw(w, 'missing'));
}

const list = (wires) => new Intl.ListFormat('en').format(wires.map(([a, b]) => `${name(a)} to ${name(b)}`));
$('check').onclick = () => {
  if (!drawn.length) return say('There are no wires yet. Press the socket of a cause, and then the socket of its effect.');
  shown = check(drawn, level.wires); drawWires();
  const { wrong, missing } = shown;
  if (!wrong.length && !missing.length) {
    if (at < LEVELS.length) { solved.add(at); localStorage.setItem('solved', JSON.stringify([...solved])); levels(); }
    say(`Right! ${level.says}`); $('next').hidden = false; $('check').hidden = $('show').hidden = true; $('next').focus({ preventScroll: true });
  } else {
    const parts = [];
    if (wrong.length) parts.push(`${wrong.length === 1 ? 'One wire is' : `${wrong.length} wires are`} not in the machine (dotted).`);
    if (missing.length) parts.push(`${missing.length === 1 ? 'One wire is' : `${missing.length} wires are`} missing.`);
    say(`${parts.join(' ')} ${turned ? 'Hold one dial still and turn another. Does the effect still follow?' : 'Watching cannot tell. Turn a dial.'}`);
  }
};
$('show').onclick = () => { shown = { ...check(drawn, level.wires), all: true }; drawWires(); say(`The wires are ${list(level.wires)}.${at < LEVELS.length ? ' ' + level.says : ''}`); $('next').hidden = false; };
$('next').onclick = () => start(at + 1);
$('free').onclick = () => { machine.held.fill(null); };

// ---- what the evidence says: for each pair, the probability of a wire in either direction or of none ----

const LOOK = 0.5; // seconds between two looks
function believe() {
  if (!$('belief').open) return;
  const { wires } = belief.read(), rows = [], whole = (p) => (p > .99 && p < 1 ? 'over 99%' : `${Math.round(100 * p)}%`);
  for (let i = 0; i < level.count; i++) for (let j = i + 1; j < level.count; j++) {
    const a = order[i], b = order[j], there = wires[a][b], back = wires[b][a], none = Math.max(0, 1 - there - back);
    const parts = [[there, 'there', `${NAMES[i]} drives ${NAMES[j]}`], [none, 'none', 'no wire'], [back, 'back', `${NAMES[j]} drives ${NAMES[i]}`]];
    rows.push([NAMES[i], NAMES[j], parts.map(([p, kind, text]) => ({ p, kind, text: `${text}, ${whole(p)}` }))]);
  }
  const list = $('pairs');
  if (list.children.length !== rows.length) list.replaceChildren(...rows.map(() => make('li', {}, make('b'), make('span', { className: 'odds' }, make('i'), make('i'), make('i')), make('b'))));
  rows.forEach(([a, b, parts], n) => {
    const [left, odds, right] = list.children[n].children; left.textContent = a; right.textContent = b;
    parts.forEach(({ p, kind, text }, k) => { const e = odds.children[k]; e.className = kind; e.style.flexGrow = p; e.textContent = p > .3 ? text : ''; e.title = text; });
    list.children[n].ariaLabel = `${a} and ${b}: ${parts.map((x) => x.text).join('; ')}`;
  });
  const text = advice(wires, name, belief.looks); if ($('advice').textContent !== text) $('advice').textContent = text;
  $('looks').textContent = `${belief.looks} looks so far${belief.turned ? '' : ', all without touching anything'}.`;
}
$('belief').ontoggle = believe;

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let last = performance.now(), sum = 0;
function frame(now) {
  const seconds = Math.min(now - last, 100) / 1000; last = now;
  const step = calm.matches ? seconds / 4 : seconds;
  machine.step(step); sum += seconds; unseen += step;
  if (unseen >= LOOK) { belief.look(machine.values, machine.held, unseen); unseen = 0; believe(); }
  const mark = sum > .05; if (mark) sum = 0;
  for (const d of dials) {
    const value = machine.values[d.id], held = machine.held[d.id] !== null;
    d.hand.style.transform = `rotate(${toAngle(value)}deg)`; d.knob.ariaValueNow = Math.round((100 * toAngle(value)) / TURN);
    d.box.classList.toggle('held', held); d.free.hidden = !held;
    if (!mark) continue;
    d.past.push([value, held]); if (d.past.length > 120) d.past.shift();
    const pen = d.trace.getContext('2d'), w = d.trace.width, h = d.trace.height;
    pen.clearRect(0, 0, w, h); pen.lineWidth = 2.5 * devicePixelRatio; pen.lineJoin = 'round';
    for (let i = 1; i < d.past.length; i++) { // the last six seconds
      const y = (v) => h / 2 - Math.max(-1, Math.min(1, v / 2.2)) * h * .45;
      pen.beginPath(); pen.moveTo(((i - 1) / 119) * w, y(d.past[i - 1][0])); pen.lineTo((i / 119) * w, y(d.past[i][0]));
      pen.strokeStyle = d.past[i][1] ? '#ffd21f' : '#c3ceff'; pen.stroke();
    }
  }
  requestAnimationFrame(frame);
}
start(0);
new ResizeObserver(place).observe($('panel')); small.onchange = place;
requestAnimationFrame(frame);
