# Devpost submission text (draft)

## Tagline
Try out for Cloud9 in 90 seconds — and find out which role you'd play on the team.

## Inspiration
At an esports booth, people wait in line, play for a minute and leave. We wanted that minute to
feel like a real tryout: short tests that anyone understands, a score against a pro, and something
personal to take home.

## What it does
Pro or Not? is a 90-second tryout: Reflexes (tap only the blue star), Aim (shooting gallery),
Call memory (repeat the call) and a Final round that mixes everything. The result is a scouting
report — your role on the team (Entry fragger, Sniper, Shotcaller, Clutch player or Flex), a radar
chart of your skills against the pro, and a tier from Rookie to Signed as a starter. A QR code puts
the card on the player's phone. Booth staff get a daily top 10, a 2-player duel, CSV export and an
operator panel where they can replace the estimated pro score with a real player's score.

## How we built it
Plain HTML, CSS and JavaScript bundled into one offline file by a small Python build script.
Automated playthroughs with Playwright run the whole game on a phone (touch) and a booth screen
(mouse), and a calibration script simulates rookie, casual and pro-level players to tune the pro
benchmark.

**JetBrains tools:** _(fill in: WebStorm / Junie — what each one was used for, with the `.idea` /
`.junie` folders committed as evidence)_

## AI-powered workflow
_(fill in for the "Best AI-Powered Workflow Story" bonus: Claude Code wrote and tested the game
from the designer's feedback in Spanish; each round of feedback — "boring", "too fast", "the star
counts anywhere" — became a change, a test and a new build the same day.)_

## Challenges
Making each test understandable in seconds without reading (tutorial screen with a live demo per
round), keeping it fair on touch screens, and being honest about the pro score: it is an estimate,
and the game says so.

## What's next
A shared leaderboard across booth devices, and real Cloud9 players' scores as the benchmark.

## Built with
html5, css, javascript, python, playwright, jetbrains-webstorm, junie
