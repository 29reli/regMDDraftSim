# regMDDraftSim

A live draft assistant for a Pokémon Champions VGC Regulation M-D draft league, built for a coach drafting on 75 points against coaches with 100.

**Live at https://29reli.github.io/regMDDraftSim/**

It is a static site with no build step.

## Using it
1. Open League setup. Choose 3 to 14 coaches, your seat, names and points. Coaches can be renamed any time on the Rosters tab.
2. Enter each coach's pick as it happens: type part of a name and press Enter.
3. Round 1 is always a Mega: Froslass, Gengar, Staraptor, Charizard Y, Dragonite, in that order, then the other Megas by projected wins.
4. After that, the left panel ranks picks purely by simulated results. For the leading options it searches for the best plan for every pick you have left and shows that plan. Between turns it plans ahead and shows how likely each target is to reach you.
5. After the draft, Weekly prep shows which 6 to register against each opponent.

Picks are saved in your browser. "Copy draft link" makes a link that restores the draft anywhere.
Use "Edit point values" on the board to move Pokémon between prices.
The board shows sprites only. Point at one, move to it with the arrow keys, or search, and its name appears. "Show names" keeps every name on.

## How it works
- `model.json`: a rating for all 365 board entries, a 365 x 365 matchup table and team-synergy weights.
- `engine.js`: evaluates rosters, models the other coaches, tests each candidate by finishing the draft many times, and searches for the best full plan.
- `worker.js`, `app.js`, `app.css`, `index.html`: the interface.
- `sim/`: the battle simulator that produced the matchup table. It runs on Pokémon Showdown's engine, and both sides build sets for the opponent from full legal movepools.
- `sim/gate_*.js`: checks for damage estimates, illegal choices and special interactions.
- `research/`: the scripts that fitted the ratings to real draft results.

## How the other coaches draft
The simulated coaches copy real ones. `research/draft_behaviour.py` and `calib_draft.js` learn how often, and in which round, each Pokémon is taken from:
- 20 Reg M-C leagues of 8 coaches (Smogon VGC Draft IV), with pick order
- 11 Reg M-B leagues of 8 coaches (Reg M-B Draft Kickoff), with pick order
- the teams of 336 coaches seen in draft-league replays during Reg M-D

`research/check_draft.js` tests this on drafts that were hidden from the model:

| Hidden test | First version | Now |
|---|---|---|
| Round-1 picks, Reg M-C leagues (correlation) | 0.53 | 0.85 |
| Round-1 picks, Reg M-B leagues (correlation) | 0.19 | 0.82 |
| Ownership among the 336 coaches, 10+ points (correlation) | 0.51 | 0.83 |

No public Reg M-D draft with pick order was found, so Pokémon new to M-D are assumed to go about when others at their price do, adjusted for tournament usage. Tournament win rates are not used in the ratings: they added nothing reliable to predicting real draft-league results.

## Checks
**Win percentages.** The evaluator was scored on 4,621 real draft-league games. When it was most confident (top quarter), it gave the favorite 58.9% and the favorite won 58.9%. Player skill still decides most games.

**Drafting.** 75 simulated drafts, 6 to 14 coaches, with the tested coach on 75 points and everyone else on 100. The rosters then played about 2,800 battles per method (`sim/strat3.js`, `sim/stratbattle.js`):

| How the 75-point coach drafted | Battles won |
|---|---|
| Whole-draft search (what the site does) | 55.8% |
| Two picks ahead | 51.9% |
| Like a typical drafter | 40.1% |

The gap between the first two is 3.9 points, give or take 1.8.

**Direct matchups.** About 140,000 extra 2v2 battles between single Pokémon (`sim/duel.js`) did not predict real games, so they are not used. The damage comparison between the two rosters did.

**Accessibility.** `research/check_a11y.py` checks 17 views on a desktop, a phone and at 200% zoom against the WCAG 2.2 A and AA rules that can be tested automatically. The lowest text contrast is 4.85 to 1 (the rule is 4.5) and no text is smaller than 14px.

## Notes
- Greninja is rated with its best legal ability. In paired battles Protean won 55.6%, Battle Bond 53.6% and Torrent 51.7%.
- The league sheet lists Meganium twice, at 12 and 1. The 12-point entry is Mega Meganium.
- Percentages assume equally skilled players. Treat gaps under about 1 point as a tie.

## Credits
Pokémon data and battle engine: [Pokémon Showdown](https://github.com/smogon/pokemon-showdown) (MIT). Draft data: public Showdown replays and Smogon's VGC Draft IV and Reg M-B Draft Kickoff sheets. Community prices: Drafteon. Tournament records: Pikalytics. Sprites load from Pokémon Showdown.

Unofficial fan project, not affiliated with Nintendo, The Pokémon Company, Smogon or Pokémon Showdown.
