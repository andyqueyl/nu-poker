// Draws playing cards in code (no photos).
//   <span class="pc" data-card="Ah">   small table card (rank + suit, flips face down)
//   <div class="bigcard" data-card="Ks"> large card: corners + center pip, or an italic letter on face cards
// Card codes: rank (A K Q J T 9..2) + suit (s h d c). Content is fixed, not user input.
(function () {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const SUITS = {
    s: { id: 's-spade', red: false },
    h: { id: 's-heart', red: true },
    d: { id: 's-diamond', red: true },
    c: { id: 's-club', red: false },
  };
  const RANK_LABELS = { T: '10' };
  const FACE_RANKS = ['J', 'Q', 'K'];

  function parse(code) {
    const rank = code.slice(0, -1);
    const suit = SUITS[code.slice(-1)];
    return suit ? { rank, label: RANK_LABELS[rank] || rank, suit } : null;
  }

  function suitIcon(suit, className) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    if (className) svg.setAttribute('class', className);
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', `#${suit.id}`);
    svg.appendChild(use);
    return svg;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function buildSmall(node) {
    const card = parse(node.dataset.card || '');
    if (!card) { node.replaceChildren(); return; }
    const inner = el('span', 'pc-in');
    const front = el('span', `pc-face pc-front${card.suit.red ? ' red' : ''}`);
    front.append(el('b', 'pc-rank', card.label), suitIcon(card.suit));
    inner.append(front, el('span', 'pc-face pc-back'));
    node.replaceChildren(inner);
  }

  function corner(card, flipped) {
    const c = el('span', flipped ? 'bc-corner flip' : 'bc-corner');
    c.append(el('b', '', card.label), suitIcon(card.suit));
    return c;
  }

  /** Render (or re-render) a big card for a code like "Qd". */
  function setBig(node, code) {
    const card = parse(code);
    if (!card) return;
    node.dataset.card = code;
    const face = el('div', `bc-face ${card.suit.red ? 'red' : 'black'}`);
    const center = FACE_RANKS.includes(card.rank)
      ? el('span', 'bc-letter', card.label)
      : suitIcon(card.suit, 'bc-pip');
    face.append(corner(card, false), center, corner(card, true));
    node.replaceChildren(face);
  }

  document.querySelectorAll('.pc[data-card]').forEach(buildSmall);
  document.querySelectorAll('.bigcard[data-card]').forEach((n) => setBig(n, n.dataset.card));

  /** Set (or clear, with null) a small table card. */
  function setSmall(node, code) {
    if (code) node.dataset.card = code; else delete node.dataset.card;
    buildSmall(node);
  }

  window.NUPCards = { setBig, setSmall };
})();
