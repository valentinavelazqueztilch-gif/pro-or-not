# Devpost submission text

> Category 3 — Event Mini Game. The one **TODO** left is the playtest result.

## Tagline
Try out for Cloud9 in 90 seconds: beat the pro, get signed, and walk away with a clip of your best shots.

## The problem
A booth has a few minutes of attention to win. People wait in line, play something generic for a minute,
and leave with nothing. The brand gets no story, no content and no numbers. Booth staff need a game that:

- anyone understands in seconds, without reading or a tutorial from staff;
- moves the line (short, predictable runs) and pulls people in when nobody is playing;
- gives fans something personal to take home and post;
- tells the organisation afterwards what happened at the booth.

## What it does
**Pro or Not? — Cloud9 Tryouts** turns a minute and a half into a team tryout.

1. **Four short tests:** Reflexes (tap only the blue star, the pink one is a trap), Aim (a shooting gallery
   with bullseyes and golden targets), Call memory (repeat the call) and a 12-second Final round that mixes
   everything. Each test opens with a one-screen visual tutorial.
2. **A live race against the pro.** The HUD shows how many points ahead or behind the pro you are at that
   exact moment. Staff can type in a real Cloud9 player's name and score, so fans race a real person.
3. **A scouting report.** Your role on the team (Entry fragger, Sniper, Shotcaller, Clutch player or Flex),
   a radar of your skills against the pro, and a tier from Rookie to Signed as a starter.
4. **The signing moment.** Beat the pro and the game announces your signing: your own jersey with your
   initials and number, a SIGNED stamp, crowd and confetti — the moment people film.
5. **Take it home.** A QR code opens your score card on your phone, where the browser records a 12-second
   vertical clip (title, replay of your best shots, final score, stamp) with sound, ready to share.
   The replay data travels inside the QR, so it works with no server and no app.
6. **Runs the booth by itself.** When nobody is playing, the screen cycles through a top 10 readable from
   across the hall, a replay of the day's record and the "Beat the pro" challenge with how many people beat
   them today. Hidden operator panel: event name, language (English/Spanish), sound, music, announcer, real
   pro score, CSV export and an **event report** (runs, completion rate, beat-the-pro rate, average score,
   run length, players-per-hour capacity, runs per hour).

It sounds like an event: generated esports music that speeds up in the final round, an announcer in English
and Spanish, steel-target pings, crowd cheers. Every hit lands with sparks, a ring, a short shake, a pop-up
and a phone vibration; bullseyes trigger a brief slow motion (the targets slow down, the round clock does not).

## Who it is for
- **Fans at a Cloud9 booth** — kids, casual players and competitive players all get a fair, readable test.
- **Cloud9 event and partnerships staff** — a self-running attraction that moves the line, creates
  shareable content with Cloud9 Tryouts branding and produces a report they can show sponsors.
- **Cloud9 players** — a "beat the pro" moment with their real score, at the booth or on stream.

## Methodology
- **Readable in seconds.** Each test uses one rule and one colour code (blue = tap, pink = trap, gold = more
  points) and a visual demo before it starts. Playtests on a phone and a booth screen check that nothing
  needs explaining. **TODO: playtest results.**
- **Predictable length.** Fixed round timers (reflexes by tries, memory clock pauses while the call is shown)
  keep a run at about two minutes including tutorials, so one screen serves roughly 25–30 people an hour.
  The event report measures the real number at each event.
- **An honest pro benchmark.** The default pro score (6,640) is an estimate calibrated with simulated
  rookie, casual and pro-level players (`tests/calibrate.py`), labelled as an estimate in the game.
  Staff replace it with a real player's score.
- **Booth-proof.** One self-contained HTML file: no install, no internet, no server, no accounts.
  Touch, mouse, keyboard and gamepad. Returns to the attract screen after 40 seconds idle.
  Original names and art; no Riot or third-party assets.
- **Tested end to end.** Playwright scripts play full runs on a phone (touch) and a 1920×1080 screen,
  and check the signing screen, the showcase, the HUD race, the QR card and the clip recorder
  (`tests/playthrough.py`, `tests/event.py`).

## How we built it
Plain HTML, CSS and JavaScript, bundled into one offline file by a small Python build script. Sound is
synthesized with the Web Audio API (music, effects, crowd, arena reverb); only the announcer lines are short
pre-rendered clips. The social clip is drawn on a canvas and recorded with `MediaRecorder`.

**JetBrains tools:**
- **WebStorm** is the project home: the repository is opened, edited, reviewed and committed there
  (project settings in `.idea/`).
- **Junie inside WebStorm (via JetBrains Air, AI Ultimate)** built two features from one-sentence requests:
  English by default with a "Built with JetBrains WebStorm + Junie" credit (`df4c9ff`), and a reduced-motion
  mode for sensitive visitors with an operator switch (`2f4460a`, five files, asking before every command).
  It also reviewed the build for booth risks, found three with file and line, then fixed them with a test
  for each and ran the tests inside WebStorm (`8df120b`). Screenshots and the full story are in `AI_SHOWCASE.md`.
- **Claude Code** in the terminal built most of the first versions and runs the automated playthroughs.

## Challenges
- Making four different skills understandable without words.
- Keeping touch fair: only a tap on the star counts, early taps are marked, slow motion never adds time.
- Making a 12-second clip without a server: the best five seconds of the run are compressed into the QR.
- Being honest about the pro score.

## What's next
Real Cloud9 players' benchmark runs recorded as "ghosts" that fans race against, and optional GRID data
for a pro-stats round.

## Built with
html5, css, javascript, web-audio-api, canvas, mediarecorder, python, playwright, jetbrains-webstorm, junie
