import { Belief } from './belief.js';
import { correlation, countWirings, looks } from './experiments.js';
import { Machine, LEVELS } from './machine.js';

const $ = (id) => document.getElementById(id), percent = (p) => `${Math.round(p * 100)}%`;
document.querySelector('.shapes svg').insertAdjacentHTML('afterbegin', '<defs><marker id="tip" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.500" markerHeight="3.500" orient="auto"><path d="M0 0 10 5 0 10z" style="fill:var(--wire);stroke:none;marker:none"/></marker></defs>');

const SAYS = {
  watch: (r) => `B and C move together. Their correlation is ${r}, where 1 would be a straight line and 0 nothing at all. It looks like a wire, but it is only A.`,
  hold: (r) => `With A held, each one only moves by itself. The correlation is ${r}, close to nothing.`,
  turn: (r) => `Now you decide where B is, and C does not care. The correlation is ${r}, close to nothing. So there is no wire from B to C.`,
};
function experiment(how) {
  const seen = looks(200, how), at = (v, low, high) => low + ((Math.max(-2.3, Math.min(2.3, v)) + 2.3) / 4.6) * (high - low);
  $('scatter').innerHTML = `<path d="M40 20V290H345"/><text x="192" y="318">B</text><text x="20" y="160">C</text>${seen.map(([b, c]) => `<circle cx="${at(b, 45, 340).toFixed(1)}" cy="${at(c, 285, 25).toFixed(1)}" r="4"/>`).join('')}`;
  $('fork').innerHTML = `<path class="${how === 'turn' ? 'cut' : ''}" d="M160 62L92 120"/><path d="M200 62L268 120"/><circle class="${how === 'hold' ? 'held' : ''}" cx="180" cy="40" r="30"/><circle class="${how === 'turn' ? 'held' : ''}" cx="68" cy="146" r="30"/><circle cx="292" cy="146" r="30"/><text x="180" y="46">A</text><text x="68" y="152">B</text><text x="292" y="152">C</text>`;
  $('fork-says').textContent = SAYS[how](correlation(seen).toFixed(2).replace('-', '−'));
  for (const b of document.querySelectorAll('[data-do]')) b.setAttribute('aria-pressed', b.dataset.do === how);
}
for (const b of document.querySelectorAll('[data-do]')) b.onclick = () => experiment(b.dataset.do);
experiment('watch');

/* two dials and what a Bayesian believes about them */
let pair, belief, turns;
function again() { pair = new Machine(2, LEVELS[0].wires); belief = new Belief(2); turns = 0; look(false); }
function look(turn) {
  if (turn) turns++;
  for (let i = 0; i < 20; i++) { pair.held[0] = turn ? (i % 2 ? -1.4 : 1.4) : null; pair.step(5); belief.look(pair.values, pair.held, 5); }
  const { wires } = belief.read(), there = wires[0][1], back = wires[1][0], none = Math.max(0, 1 - there - back);
  $('odds').innerHTML = [['there', there, 'A drives B'], ['none', none, 'No wire'], ['back', back, 'B drives A']].map(([kind, p, text]) => `<i class="${kind}" style="flex-grow:${p}" title="${text}, ${percent(p)}">${p > 0.2 ? `${text}, ${percent(p)}` : ''}</i>`).join('');
  $('odds-says').textContent = turns ? `After ${belief.looks} looks, ${turns * 20} of them with A turned: ${percent(there)} for “A drives B”.` : `After ${belief.looks} looks without touching anything: ${percent(there)} against ${percent(back)}. It is sure that there is a wire, and has no idea which way it goes.`;
}
$('more-looks').onclick = () => look(false); $('turn-a').onclick = () => look(true); $('forget').onclick = again;
again();

$('counts').innerHTML = [2, 3, 4, 5, 6, 8, 10].map((n) => `<tr><td>${n}</td><td>${countWirings(n).toLocaleString('en-GB')}</td></tr>`).join('');
