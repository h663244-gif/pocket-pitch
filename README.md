# pocket-pitch

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/h663244-gif/pocket-pitch/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/h663244-gif/pocket-pitch/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Pocket Pitch is an original 5-a-side soccer game that plays offline in a desktop browser. Crimson (red) faces Azure (blue) in 2-minute matches on a single canvas pitch: five players a side including a diving goalkeeper, kickoff formations, AI teammates and opponents that chase, pass and shoot, a scoreboard, and a match clock that counts down to 0:00 and ends the match at full time, with a play-again button for a rematch. The game is plain static files — no network, no libraries — drawn on a 1280×720 canvas with a painted pitch, two goals, the ball, and the scoreboard and clock in the HUD.

## Controls

- Move: WASD or arrow keys.
- Shoot: Space, or click to shoot toward the cursor.
- Pass: F (or E).
- Start / restart: Enter, or click the on-screen button.

## Run it

The game uses ES modules, so serve the `game/` folder over HTTP instead of opening the file directly:

```sh
python3 -m http.server 8000 --directory game
```

Then open http://localhost:8000 in a desktop browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ng5qxcf3&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
