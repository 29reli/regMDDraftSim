# regMDDraftSim

A live draft assistant for a Pokémon Champions VGC Regulation M-D draft league, built for a coach drafting on 75 points against coaches with 100.

**Live at https://29reli.github.io/regMDDraftSim/**

It is a static site with no build step.

## Using it
1. Open League setup. Choose 3 to 8 coaches, your seat, names and points.
2. Enter each coach's pick as it happens: type part of a name and press Enter.
3. On your turn, the left panel ranks the best picks. Between turns it plans ahead and shows how likely each target is to reach you.
4. After the draft, Weekly prep shows which 6 to register against each opponent.

Picks are saved in your browser. "Copy draft link" makes a link that restores the draft anywhere.
Use "Edit point values" on the board to move Pokémon between prices.

## How it works
- `model.json`: a rating for all 365 board entries, a 365 x 365 matchup table and team-synergy weights.
- `engine.js`: evaluates rosters, models the other coaches and tests each candidate by finishing the draft many times.
- `worker.js`, `app.js`, `app.css`, `index.html`: the interface.
- `openings.json`: precomputed first-pick values for every seat.
- `sim/`: the battle simulator that produced the matchup table. It runs on Pokémon Showdown's engine, and both sides build sets for the opponent from full legal movepools.
- `sim/gate_*.js`: checks for damage estimates, illegal choices and special interactions.
- `research/`: the scripts that fitted the ratings to real draft results.

## Notes
- The league sheet lists Meganium twice, at 12 and 1. The 12-point entry is Mega Meganium.
- Percentages assume equally skilled players. Treat gaps under about 1 point as a tie.

## Credits
Pokémon data and battle engine: [Pokémon Showdown](https://github.com/smogon/pokemon-showdown) (MIT). Draft data: public Showdown replays and Smogon's VGC Draft IV sheets. Community prices: Drafteon. Tournament records: Pikalytics. Font: Barlow (SIL Open Font License). Sprites load from Pokémon Showdown.

Unofficial fan project, not affiliated with Nintendo, The Pokémon Company, Smogon or Pokémon Showdown.
