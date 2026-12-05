# snarl-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/muse-psyai/snarl-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/muse-psyai/snarl-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**SNARL — Pull the words. Mind the knots.** A browser word game about one knotted string of letters. A few everyday words (CAT, OWL, HEN…) are woven into a single string like COWHENLAT. Pull any word you can see in one unbroken run and the ends snap together — sometimes revealing a brand-new word across the seam. But some choices are traps: pull COW out of COWLAT and you have stolen letters from both CAT and OWL, and the board is **SNARLED** — it can never be cleared. A solver checks every pull the moment you make it and tells you exactly which words broke and which letters were taken. Features: a CHOICES list showing every word you can pull right now (traps included, nothing marked), the bag signature ticking off hidden word lengths, **Call Your Shot** — queue predictions in tap order and each next hit pays more (+10, +20, +30…) — cheap UNDO, HINT, 4 rounds of random deals from a 280-word bank (longer words join in the later rounds), 3 lives, a scripted demo, synthesized sound effects, and a switchable yarn-ball cat who reacts to everything you do. Three ways to play: the 4-round game, a **Daily Knot** (one shared deal per day, with a shareable score), and **Endless** (rounds keep growing until you tangle). Your best score is remembered. Every deal is solver-verified clearable with at least one real trap. No network, no dependencies: plain HTML/CSS/JS.

## Run it

```sh
node serve.ts --port 8901
# then open http://localhost:8901/ in a desktop browser
# (or just open game/index.html directly)
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=muse-psyai&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
