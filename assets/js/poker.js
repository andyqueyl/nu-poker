// Poker engine for the "Should you call?" game: a 7-card hand evaluator, exact
// turn+river equity, and a generator for flop spots where you hold a draw.
// Cards are drawn one at a time from the undealt set at the moment they are dealt;
// there is never a pre-shuffled deck.
(function (root) {
  const RANKS = '23456789TJQKA';
  const SUITS = 'shdc';
  const FULL_DECK = [...RANKS].flatMap((r) => [...SUITS].map((s) => r + s));
  const BASE = 15;

  const rankOf = (code) => RANKS.indexOf(code[0]) + 2; // 2..14
  const suitOf = (code) => code[1];

  /** Uniform random integer in [0, n) from the platform CSPRNG when available. */
  function randomInt(n) {
    const c = root.crypto || (typeof require === 'function' ? require('crypto').webcrypto : null);
    if (c?.getRandomValues) {
      const limit = Math.floor(0x100000000 / n) * n;
      const buf = new Uint32Array(1);
      do { c.getRandomValues(buf); } while (buf[0] >= limit);
      return buf[0] % n;
    }
    return Math.floor(Math.random() * n);
  }

  /** A dealer that draws each card from what's left, only when asked. */
  function createDealer(alreadyOut = []) {
    const undealt = new Set(FULL_DECK);
    alreadyOut.forEach((c) => undealt.delete(c));
    return {
      draw() {
        const pool = [...undealt];
        const card = pool[randomInt(pool.length)];
        undealt.delete(card);
        return card;
      },
      remaining: () => [...undealt],
    };
  }

  function straightHigh(rankSet) {
    for (let high = 14; high >= 5; high--) {
      let ok = true;
      for (let r = high; r > high - 5; r--) {
        const need = r === 1 ? 14 : r;
        if (!rankSet.has(need)) { ok = false; break; }
      }
      if (ok) return high;
    }
    return 0;
  }

  const encode = (category, kickers) =>
    kickers.slice(0, 5).reduce((acc, k, i) => acc + k * BASE ** (4 - i), category * BASE ** 5);

  /** Score the best 5-card hand from 5-7 cards. Higher is better. */
  function evaluate(cards) {
    const counts = new Map();
    const bySuit = { s: [], h: [], d: [], c: [] };
    for (const card of cards) {
      const r = rankOf(card);
      counts.set(r, (counts.get(r) || 0) + 1);
      bySuit[suitOf(card)].push(r);
    }
    const flushRanks = Object.values(bySuit).find((list) => list.length >= 5);
    if (flushRanks) {
      const sf = straightHigh(new Set(flushRanks));
      if (sf) return encode(8, [sf]);
    }
    const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
    const ranksDesc = [...counts.keys()].sort((a, b) => b - a);
    const others = (exclude) => ranksDesc.filter((r) => !exclude.includes(r));

    if (groups[0][1] === 4) return encode(7, [groups[0][0], others([groups[0][0]])[0]]);
    const trips = groups.filter((g) => g[1] === 3).map((g) => g[0]);
    const pairs = groups.filter((g) => g[1] === 2).map((g) => g[0]);
    if (trips.length && (trips.length > 1 || pairs.length)) {
      const pairPart = Math.max(trips[1] || 0, pairs[0] || 0);
      return encode(6, [trips[0], pairPart]);
    }
    if (flushRanks) return encode(5, flushRanks.sort((a, b) => b - a));
    const st = straightHigh(new Set(ranksDesc));
    if (st) return encode(4, [st]);
    if (trips.length) return encode(3, [trips[0], ...others([trips[0]]).slice(0, 2)]);
    if (pairs.length >= 2) return encode(2, [pairs[0], pairs[1], others([pairs[0], pairs[1]])[0]]);
    if (pairs.length === 1) return encode(1, [pairs[0], ...others([pairs[0]]).slice(0, 3)]);
    return encode(0, ranksDesc.slice(0, 5));
  }

  const CATEGORY_NAMES = ['High card', 'Pair', 'Two pair', 'Trips', 'Straight', 'Flush', 'Full house', 'Quads', 'Straight flush'];
  const categoryName = (score) => CATEGORY_NAMES[Math.floor(score / BASE ** 5)];

  /** Exact chance hero wins (ties count half) over every remaining runout. */
  function equity(hero, villain, board, remaining) {
    const toCome = 5 - board.length;
    let total = 0;
    let wins = 0;
    const settle = (runout) => {
      const full = board.concat(runout);
      const h = evaluate(hero.concat(full));
      const v = evaluate(villain.concat(full));
      total += 1;
      wins += h > v ? 1 : h === v ? 0.5 : 0;
    };
    if (toCome === 0) settle([]);
    else if (toCome === 1) remaining.forEach((c) => settle([c]));
    else {
      for (let i = 0; i < remaining.length; i++) {
        for (let j = i + 1; j < remaining.length; j++) settle([remaining[i], remaining[j]]);
      }
    }
    return wins / total;
  }

  /** Turn cards that put hero ahead right away. */
  function countOuts(hero, villain, board, remaining) {
    return remaining.filter((c) => evaluate(hero.concat(board, [c])) > evaluate(villain.concat(board, [c]))).length;
  }

  const BET_FRACTIONS = [0.33, 0.5, 0.75, 1, 1.5];
  const POT = 100;
  const MIN_EQUITY = 0.12;
  const MAX_EQUITY = 0.5;
  const MAX_TRIES = 600;

  /**
   * A flop where the opponent is ahead and you have a real draw.
   * Only hole cards and the flop are drawn here; turn and river are drawn later.
   */
  function createSpot() {
    for (let t = 0; t < MAX_TRIES; t++) {
      const dealer = createDealer();
      const hero = [dealer.draw(), dealer.draw()];
      const villain = [dealer.draw(), dealer.draw()];
      const flop = [dealer.draw(), dealer.draw(), dealer.draw()];
      if (evaluate(villain.concat(flop)) <= evaluate(hero.concat(flop))) continue;
      const remaining = dealer.remaining();
      const eq = equity(hero, villain, flop, remaining);
      if (eq < MIN_EQUITY || eq > MAX_EQUITY) continue;
      const outs = countOuts(hero, villain, flop, remaining);
      if (outs < 4) continue;
      const bet = Math.max(5, Math.round((POT * BET_FRACTIONS[randomInt(BET_FRACTIONS.length)]) / 5) * 5);
      return { dealer, hero, villain, flop, equity: eq, outs, pot: POT, bet, need: bet / (POT + 2 * bet) };
    }
    throw new Error('Could not build a spot');
  }

  /**
   * A fixed teaching spot: known hole cards, flop and bet.
   * The turn and river are still drawn live from the cards left.
   */
  function spotFrom({ hero, villain, flop, bet, pot = POT }) {
    const dealer = createDealer([...hero, ...villain, ...flop]);
    const remaining = dealer.remaining();
    return {
      dealer, hero, villain, flop, pot, bet,
      equity: equity(hero, villain, flop, remaining),
      outs: countOuts(hero, villain, flop, remaining),
      need: bet / (pot + 2 * bet),
    };
  }

  const api = { FULL_DECK, createDealer, evaluate, equity, countOuts, createSpot, spotFrom, categoryName, rankOf, randomInt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NUPoker = api;
})(typeof window !== 'undefined' ? window : globalThis);
