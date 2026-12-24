# Pro or Not? — Cloud9 Tryouts

A 90-second booth mini game for Cloud9 events. A visitor "tries out for the team":
three short skill tests and a final round, scored against an estimated pro benchmark.
At the end the game writes a **scouting report**: the role on the team that fits the
player's profile (Entry fragger, Sniper, Shotcaller, Clutch player or Flex) with a radar
chart of their skills against the pro, plus a tier (Rookie → Signed as a starter).

Built for the Cloud9 × JetBrains "Sky's The Limit" hackathon — Category 3, Event Mini Game.

## How it plays

| Round | What you do | Time |
|---|---|---|
| 1. Reflexes | Shapes fly by. Tap **only the blue star**; the pink star is a trap. Six tries, each faster. | ~20 s |
| 2. Aim | Shooting gallery: targets pop up and slide on rails. Bullseyes and golden targets are worth more. | 20 s |
| 3. Call memory | Arrows light up in order; repeat the call. The clock stops while you watch. | 18 s |
| 4. Final round | Everything at once for 12 seconds. Pink stars cost 60 points and break the streak. | 12 s |

Hits in a row build a streak (x2, x3). Each round starts with a short tutorial screen and ends with a result card.

## Made for a booth

- **One file, works offline.** `dist/pro-or-not.html` has everything inside (fonts, image, code). No server, no internet.
- **Touch, mouse, keyboard and gamepad.** Tested on a phone viewport and a 1920×1080 screen.
- **2-player duel** mode for friends at the stand.
- **Daily top 10** with arcade initials, saved on the booth device.
- **QR score card**: the player scans it and gets their card (score, role, radar) on their phone, and can save it as an image.
- **Operator panel** (key **O**, or hold the top-left corner 3 s): event name, language (ES/EN), sound, share URL, fullscreen, CSV export of the day's scores, reset, and a field to **replace the estimated pro score with a real player's score** at the event.
- Returns to the title screen by itself after 40 s idle.
- **Sounds like an event.** Generated esports music that speeds up in the final round, an announcer (ES/EN) for countdowns, bullseyes, streaks and traps, arena reverb, crowd cheers. All sound is synthesized in the browser with Web Audio except the announcer lines (short clips in `voice/voice.js`, made with `voice/make_voice.py`). Music and announcer can be switched off in the operator panel.
- **Hit feel.** Every hit lands with sparks, a ring, a short screen shake, punchy score pop-ups and a phone vibration; a bullseye or golden target triggers a brief slow motion (targets slow down, the round clock does not). Respects *reduce motion*.
- **Live race against the pro** in the HUD: how many points ahead or behind the pro you are at that exact moment of the tryout.
- **Signing announcement** when you beat the pro: your own jersey with your initials and number, a FICHADO / SIGNED stamp, crowd and confetti.
- **Booth showcase** while nobody plays: a big top 10 readable from across the hall, a replay of the day's record (the best seconds of the final round, rebuilt from the recorded shots) and the "Beat the pro" challenge with how many people beat them today.
- **Beat the pro, live:** the operator can type the real pro's name and score; the challenge, the HUD race and the results all use it.
- **Video for social media:** the score card (on the player's phone, from the QR) records a 10–12 s vertical clip in the browser (title, highlight replay, final score, stamp) with sound, ready to share. The highlight travels inside the QR, no server needed.

## About the pro score

The default pro benchmark (6,640) is an **estimate**, calibrated with simulated players in
`tests/calibrate.py`. It is not the score of a real Cloud9 player and the game says so on the
results screen. At an event, staff can set a real player's score from the operator panel.

## Build and test

```bash
npm install            # playwright for tests
python3 build.py       # -> dist/pro-or-not.html
python3 tests/playthrough.py http://127.0.0.1:8765/pro-or-not.html shots   # full run on phone + booth screen
python3 tests/calibrate.py   # simulated players vs the pro benchmark
```

## Credits and licences

- Code: MIT (see `LICENSE`).
- Fonts: Chakra Petch and Inter (SIL Open Font License).
- QR code generator: qrcode-generator by Kazuhiko Arase (MIT).
- Background arena image: generated with an AI image tool for this project. No real team, league or game assets are used.
- Original names, rules and art. Not affiliated with Riot Games or any game publisher.
