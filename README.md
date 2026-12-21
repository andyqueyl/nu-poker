# NU Poker site

Static site for the Northwestern Poker Club (part of NU Fintech). Open `index.html` in a browser; no build step, no libraries.

Look: NUFT purple + white with warm gold (#f2c14e) as the accent. Headlines and card faces are Bodoni Moda (opsz 11 so the thin strokes stay visible on dark); body text and buttons are Manrope. Previously Manrope headlines were big, light
(500), mixed case with tight letter-spacing, like nuft.dev. No small gray description text.

It is a set of pages, not one long scroll: the header switches between #home, #about, #hand, #events, #board
and #join (a tiny router at the bottom of index.html; back/forward work).

## Pages
Home (drawn royal flush) · About · Play a hand (game + practice links) · Events · Board · Join

The hand game cycles through six hand-picked draw spots. The turn and river are drawn live when revealed
(never a pre-shuffled deck). Edit the `SPOTS` list in `assets/js/game.js`; `node tests/poker.test.js` checks each spot.

## Still to fill in (search index.html for `data-todo`)
- Join form: paste a Google Form `formResponse` URL or a Formspree URL into `data-endpoint` on `#signup` (until then it says "Sign-ups open soon")
Board names and photos · mailing list link · club email or Instagram · event dates, times and rooms

## Files
- `index.html`, `assets/css/style.css`, `assets/css/game.css`
- `assets/js/cards.js` (draws the cards), `poker.js` (hand evaluator + equity), `game.js` (the hand game), `signup.js` (Join form)
- `assets/img/` — Pexels photos, see `CREDITS.md`
- `_fancy/` — the over-the-top version (GSAP, smooth scroll, curtain menu), kept in case you want pieces back
- `_v2/` — an older version
