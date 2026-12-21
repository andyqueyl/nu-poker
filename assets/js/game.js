// "Should you call?" — six hand-picked draw spots, played in order. You're behind
// with a draw, the opponent bets, you call or fold. The turn and river are drawn
// live (only when revealed), then the result and the math are shown.
(function () {
  const P = window.NUPoker;
  const C = window.NUPCards;
  const root = document.getElementById('hand');
  if (!P || !C || !root) return;

  // Exact equities checked with poker.js (see tests/poker.test.js)
  const SPOTS = [
    { name: 'Nut flush draw vs top pair', hero: ['Ah', 'Qh'], villain: ['As', 'Kd'], flop: ['Kh', '7h', '2c'], bet: 50, lesson: 'Big draw, small bet. Easy call.' },
    { name: 'Gutshot vs top pair', hero: ['6s', '5s'], villain: ['Kc', 'Jd'], flop: ['8d', '4c', 'Kh'], bet: 75, lesson: 'Four outs can\'t pay for a big bet.' },
    { name: 'Straight draw vs flush draw', hero: ['Jc', 'Tc'], villain: ['Ah', '5h'], flop: ['9h', '8h', '2s'], bet: 50, lesson: 'The Q or 7 of hearts makes your straight and their flush.' },
    { name: 'Small flush draw vs bigger one', hero: ['7d', '6d'], villain: ['Qd', 'Jd'], flop: ['Ad', 'Kd', '2c'], bet: 33, lesson: 'Not every flush draw is live.' },
    { name: 'Combo draw vs a set', hero: ['Jh', 'Th'], villain: ['9c', '9d'], flop: ['9h', '8c', '2h'], bet: 100, lesson: 'Flush + straight draw can call a pot-size bet.' },
    { name: 'Open-ender vs overpair', hero: ['9s', '8s'], villain: ['Qc', 'Qd'], flop: ['7d', '6c', '2h'], bet: 100, lesson: 'A pot-size bet makes 8 outs break-even.' },
  ];
  const START_STACK = 1000;
  const CLOSE_CALL = 0.015; // within 1.5 points of break-even counts as fine either way
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
  const pct = (x) => `${Math.round(x * 100)}%`;
  const money = (n) => `$${Math.abs(n).toLocaleString('en-US')}`;

  const el = {
    hero: [$('h1'), $('h2')], villain: [$('v1'), $('v2')], board: [$('b1'), $('b2'), $('b3'), $('b4'), $('b5')],
    heroLabel: $('gHeroLabel'), villainLabel: $('gVillainLabel'), betChips: $('gBetChips'), betAmt: $('gBetAmt'), pot: $('gPot'),
    ask: $('gAsk'), prompt: $('gPrompt'), need: $('gNeed'), callAmt: $('gCallAmt'), call: $('gCall'), fold: $('gFold'),
    hint: $('gHint'), hintText: $('gHintText'),
    result: $('gResult'), luck: $('gLuck'), verdict: $('gVerdict'), resNeed: $('gResNeed'), resHave: $('gResHave'),
    eqFill: $('gEqFill'), eqMark: $('gEqMark'), delta: $('gDelta'), next: $('gNext'), lesson: $('gLesson'), spotName: $('gSpot'),
    stack: $('gStack'), hands: $('gHands'), right: $('gRight'),
  };
  const state = { stack: START_STACK, hands: 0, right: 0, spot: null, busy: false, next: 0, current: null };

  function place(node, code, faceUp, animate) {
    C.setSmall(node, code);
    node.classList.remove('win', 'dim', 'deal');
    node.classList.toggle('up', !!faceUp);
    if (animate && !reduced) { void node.offsetWidth; node.classList.add('deal'); }
  }

  function setButtons(enabled) {
    el.call.disabled = !enabled;
    el.fold.disabled = !enabled;
  }

  async function newHand() {
    state.busy = true;
    setButtons(false);
    const def = SPOTS[state.next % SPOTS.length];
    state.current = def;
    state.next += 1;
    const s = P.spotFrom(def);
    state.spot = s;
    el.spotName.textContent = `Hand ${((state.next - 1) % SPOTS.length) + 1} of ${SPOTS.length} · ${def.name}`;

    el.result.hidden = true;
    el.ask.hidden = false;
    el.hint.hidden = false;
    el.hint.setAttribute('aria-expanded', 'false');
    el.hintText.hidden = true;
    el.heroLabel.textContent = 'You';
    el.villainLabel.textContent = 'Opponent';
    el.heroLabel.classList.remove('win');
    el.villainLabel.classList.remove('win');
    el.board.forEach((b) => place(b, null, false));
    el.villain.forEach((v) => place(v, null, false));
    el.hero.forEach((h) => place(h, null, false));
    el.betChips.classList.add('gone');
    el.pot.textContent = money(s.pot);
    el.prompt.textContent = `They bet ${money(s.bet)} into ${money(s.pot)}.`;
    el.need.textContent = pct(s.need);
    el.callAmt.textContent = money(s.bet);
    el.betAmt.textContent = money(s.bet);

    for (let i = 0; i < 2; i++) {
      place(el.villain[i], s.villain[i], false, true);
      await sleep(90);
      place(el.hero[i], s.hero[i], true, true);
      await sleep(90);
    }
    await sleep(150);
    for (let i = 0; i < 3; i++) { place(el.board[i], s.flop[i], true, true); await sleep(110); }
    await sleep(250);
    el.betChips.classList.remove('gone');
    setButtons(true);
    state.busy = false;
  }

  function verdictFor(call, equity, need) {
    const diff = equity - need;
    if (Math.abs(diff) < CLOSE_CALL) return { right: true, text: 'Coin flip.' };
    if (call) return diff > 0 ? { right: true, text: 'Good call.' } : { right: false, text: 'Bad call.' };
    return diff < 0 ? { right: true, text: 'Good fold.' } : { right: false, text: 'Should have called.' };
  }

  async function decide(call) {
    if (state.busy || !state.spot) return;
    state.busy = true;
    setButtons(false);
    const s = state.spot;
    if (call) { el.pot.textContent = money(s.pot + 2 * s.bet); el.betChips.classList.add('gone'); }
    el.hint.hidden = true;
    el.hintText.hidden = true;

    el.villain.forEach((v) => v.classList.add('up'));
    await sleep(550);
    const turn = s.dealer.draw();
    place(el.board[3], turn, true, true);
    await sleep(650);
    const river = s.dealer.draw();
    place(el.board[4], river, true, true);
    await sleep(500);

    const board = s.flop.concat([turn, river]);
    const h = P.evaluate(s.hero.concat(board));
    const v = P.evaluate(s.villain.concat(board));
    const outcome = h > v ? 'win' : h < v ? 'lose' : 'tie';
    el.heroLabel.textContent = `You · ${P.categoryName(h)}`;
    el.villainLabel.textContent = `Opponent · ${P.categoryName(v)}`;
    el.heroLabel.classList.toggle('win', outcome !== 'lose');
    el.villainLabel.classList.toggle('win', outcome !== 'win');
    if (outcome === 'win') el.villain.forEach((c) => c.classList.add('dim'));
    if (outcome === 'lose') el.hero.forEach((c) => c.classList.add('dim'));

    let delta = 0;
    if (call) delta = outcome === 'win' ? s.pot + s.bet : outcome === 'tie' ? s.pot / 2 : -s.bet;
    const verdict = verdictFor(call, s.equity, s.need);
    const luck = call
      ? { win: 'You won the pot.', lose: 'You lost this one.', tie: 'Split pot.' }[outcome]
      : { win: 'You would have won.', lose: 'You would have lost.', tie: 'It would have split.' }[outcome];

    state.hands += 1;
    state.right += verdict.right ? 1 : 0;
    state.stack += delta;
    el.stack.textContent = state.stack.toLocaleString('en-US');
    el.stack.classList.toggle('up', state.stack > START_STACK);
    el.hands.textContent = String(state.hands);
    el.right.textContent = pct(state.right / state.hands);

    el.luck.textContent = luck;
    el.lesson.textContent = state.current.lesson;
    el.verdict.textContent = verdict.text;
    el.resNeed.textContent = pct(s.need);
    el.resHave.textContent = pct(s.equity);
    el.eqMark.style.left = `${s.need * 100}%`;
    el.eqFill.style.transform = 'scaleX(0)';
    el.delta.textContent = delta === 0 ? '$0' : `${delta > 0 ? '+' : '−'}${money(delta)}`;
    el.delta.className = `panel-delta ${delta > 0 ? 'pos' : delta < 0 ? 'neg' : ''}`;
    el.ask.hidden = true;
    el.result.hidden = false;
    requestAnimationFrame(() => { el.eqFill.style.transform = `scaleX(${s.equity})`; });
    el.next.focus({ preventScroll: true });
    state.busy = false;
  }

  el.call.addEventListener('click', () => decide(true));
  el.fold.addEventListener('click', () => decide(false));
  el.next.addEventListener('click', () => { if (!state.busy) newHand(); });
  el.hint.addEventListener('click', () => {
    const s = state.spot;
    if (!s) return;
    el.hintText.textContent = `${s.outs} outs. Rule of 4: about ${Math.min(s.outs * 4, 100)}% by the river.`;
    el.hintText.hidden = false;
    el.hint.setAttribute('aria-expanded', 'true');
  });

  newHand();
  window.NUPGame = { newHand, decide, state };
})();
