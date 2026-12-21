// Run: node tests/poker.test.js
const assert = require('assert');
const P = require('../assets/js/poker.js');
const cat = (cards) => P.categoryName(P.evaluate(cards));

// Hand categories
assert.strictEqual(cat(['Ah','Kh','Qh','Jh','Th','2c','3d']), 'Straight flush');
assert.strictEqual(cat(['9s','9h','9d','9c','2h','3h','4c']), 'Quads');
assert.strictEqual(cat(['Ks','Kh','Kd','2c','2h','5d','7c']), 'Full house');
assert.strictEqual(cat(['Ks','Kh','Kd','2c','2h','2d','7c']), 'Full house'); // two trips
assert.strictEqual(cat(['Ah','9h','5h','3h','2h','Kc','Kd']), 'Flush');
assert.strictEqual(cat(['As','2d','3c','4h','5s','Kd','Qc']), 'Straight'); // wheel
assert.strictEqual(cat(['Ts','Jd','Qc','Kh','As','2d','3c']), 'Straight');
assert.strictEqual(cat(['7s','7d','7c','Ah','Ks','2d','3c']), 'Trips');
assert.strictEqual(cat(['7s','7d','4c','4h','Ks','2d','3c']), 'Two pair');
assert.strictEqual(cat(['7s','7d','4c','9h','Ks','2d','3c']), 'Pair');
assert.strictEqual(cat(['7s','8d','4c','9h','Ks','2d','Jc']), 'High card');

// Ordering and kickers
const ev = P.evaluate;
assert(ev(['As','Ad','Kc','Qh','Js']) > ev(['As','Ad','Kc','Qh','Ts']), 'kicker matters');
assert(ev(['6s','7d','8c','9h','Ts']) > ev(['As','2d','3c','4h','5s']), '10-high straight beats wheel');
assert(ev(['Ah','Kh','2h','3h','5h']) > ev(['Kd','Qd','Jd','9d','8d']), 'ace-high flush beats king-high');
assert.strictEqual(ev(['As','Kd','Qc','Jh','9s','2c','3d']), ev(['Ad','Ks','Qh','Jc','9d','2s','3h']), 'suits do not matter');

// The site's original example: A-Q of hearts vs A-K on K-7-2 with two hearts
const hero = ['Ah','Qh'], villain = ['As','Kd'], flop = ['Kh','7h','2c'];
const used = new Set([...hero, ...villain, ...flop]);
const rest = P.FULL_DECK.filter((c) => !used.has(c));
const eq = P.equity(hero, villain, flop, rest);
assert(eq > 0.35 && eq < 0.39, 'flush draw + runner-runner ~37%, got ' + eq);
assert.strictEqual(P.countOuts(hero, villain, flop, rest), 9);

// Dealer never repeats a card and draws all 52
const d = P.createDealer();
const seen = new Set();
for (let i = 0; i < 52; i++) seen.add(d.draw());
assert.strictEqual(seen.size, 52);

// Generated spots meet the rules
for (let i = 0; i < 25; i++) {
  const s = P.createSpot();
  const all = [...s.hero, ...s.villain, ...s.flop];
  assert.strictEqual(new Set(all).size, 7, 'no duplicate cards');
  assert(P.evaluate(s.villain.concat(s.flop)) > P.evaluate(s.hero.concat(s.flop)), 'opponent ahead on flop');
  assert(s.equity >= 0.12 && s.equity <= 0.5);
  assert(s.outs >= 4);
  assert(Math.abs(s.need - s.bet / (s.pot + 2 * s.bet)) < 1e-9);
  assert.strictEqual(s.dealer.remaining().length, 45);
}
// Teaching spots used by the site: check each verdict is what the lesson claims
const spots = [
  [['Ah','Qh'],['As','Kd'],['Kh','7h','2c'],50,'call'],
  [['6s','5s'],['Kc','Jd'],['8d','4c','Kh'],75,'fold'],
  [['Jc','Tc'],['Ah','5h'],['9h','8h','2s'],50,'call'],
  [['7d','6d'],['Qd','Jd'],['Ad','Kd','2c'],33,'fold'],
  [['Jh','Th'],['9c','9d'],['9h','8c','2h'],100,'call'],
  [['9s','8s'],['Qc','Qd'],['7d','6c','2h'],100,'close'],
];
for (const [hero, villain, flop, bet, expect] of spots) {
  const sp = P.spotFrom({ hero, villain, flop, bet });
  const diff = sp.equity - sp.need;
  const got = Math.abs(diff) < 0.015 ? 'close' : diff > 0 ? 'call' : 'fold';
  assert.strictEqual(got, expect, `${hero} vs ${villain} on ${flop}: expected ${expect}, got ${got}`);
  assert(P.evaluate(villain.concat(flop)) > P.evaluate(hero.concat(flop)), 'villain ahead on flop');
  assert.strictEqual(sp.dealer.remaining().length, 45);
}
const t0 = Date.now(); for (let i = 0; i < 20; i++) P.createSpot();
console.log('all poker tests passed; avg spot', ((Date.now() - t0) / 20).toFixed(1) + 'ms', 'example equity', eq.toFixed(4));
