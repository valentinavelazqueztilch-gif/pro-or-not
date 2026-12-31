# AI-powered workflow — how Pro or Not? was built

> Bonus prize: Best AI-Powered Workflow Story.

## The setup
One designer with no programming background, a booth idea, and AI agents. I played every build and gave
feedback in plain Spanish. The agents turned each note into code, a test and a new build the same day.

- **JetBrains WebStorm** is the project home: the repository is opened, edited, reviewed and committed
  there (the `.idea/` project settings are in this repo).
- **Junie inside WebStorm (through JetBrains Air, JetBrains AI Ultimate)** takes tasks written in plain
  words, edits the files, asks before running commands and reviews the code.
- **Claude Code** in the terminal built most of the first versions and runs the automated playthroughs.

## The loop
1. **Feedback in plain words.** "I don't understand anything and it looks childish." "The reflex test is
   boring." "The star counts if I tap anywhere." "Shooting is good but too fast."
2. **A change with a test.** Every note became a code change plus a Playwright check that plays the game
   the way a visitor would (touch on a phone, mouse on a booth screen).
3. **A new build the same day.** Played again on a phone and on a big screen.

| Feedback | What changed |
|---|---|
| "No se entiende nada y es feo" (can't understand it, looks childish) | Full redesign: esports look, a visual tutorial before each test, clear result cards |
| "Reflejos aburrido" (reflexes is boring) | Go/no-go test: shapes fly by, tap only the blue star, the pink star is a trap |
| "La estrella marca en cualquier lado" (counts anywhere) | Only a tap on the star counts; misses show a red cross |
| "Me gusta pero rápido" (shooting too fast) | Slower targets and spawns, tuned with simulated players |
| "Que sea profesional y visualmente atractivo" | Arena background, team role + radar scouting report |
| "Bombástico" (make it explode) | Generated music, announcer, hit feel, signing screen, booth showcase, social clip |

## Junie in WebStorm: what it actually did

**1. Ready for international judges.** Junie switched the default language to English (Spanish stays one
tap away and through `?lang=es`) and added the "Built with JetBrains WebStorm + Junie" credit on the title
and results screens. Commit `df4c9ff`.

**2. Reduced motion for sensitive visitors.** A real booth issue: shake, slow motion and confetti can bother
some people. I asked Junie in one sentence. It read six files, found that the existing check only ran at
page load, and changed five files: the game now follows the system `prefers-reduced-motion` setting, and
staff get an Auto / On / Off switch in the operator panel. Shake, slow motion, confetti and vibration turn
off; colour, rings and sound stay, and scoring and timers do not change. Junie asked before every shell
command. Its own syntax check could not run on this Windows machine (no Node.js), so the change was then
checked with `node --check`, the new `tests/reduced-motion.js` and full phone and booth playthroughs.
Commit `2f4460a`.

![Junie takes the task inside WebStorm](docs/img/junie-1-task.png)
![Junie asks before running a command](docs/img/junie-2-approval.png)
![Five files changed](docs/img/junie-3-result.png)

**3. A booth-readiness review.** I asked Junie to look for what could break during a long event day. It
found three real risks, with file and line:
- a visitor who walks away on a tutorial screen leaves the game stuck there;
- rounds keep running behind the operator panel while staff use it;
- daily rankings and stats are saved forever and never pruned.

![Junie's review of the booth build](docs/img/junie-4-review.png)

**4. Then Junie fixed them.** In a new session I gave it the three risks. It split the work (it started a
subagent for the storage part), made idle tutorials return to the attract screen, paused the game clock,
timers and frames while the operator panel is open, and kept only the last 7 days of data. It wrote one
test per fix. With no Node.js installed on Windows, it found the Node bundled with Playwright and ran its
tests with it inside WebStorm: all passing. I then re-ran them, played full phone and booth runs, and checked
the idle reset and the panel pause in a real browser. Commit `8df120b`.

![Junie runs its own tests](docs/img/junie-5-runs-tests.png)
![Three fixes, three tests, all passing](docs/img/junie-6-fixes.png)

## Where AI did the heavy lifting
- **Calibration with simulated players.** A script plays the whole game as rookie, casual and pro-level
  bots to set an honest pro benchmark, instead of guessing a number (`tests/calibrate.py`).
- **Sound without assets.** Music, effects, crowd and reverb are synthesized in code; announcer lines are
  generated and packed into the build.
- **Checking its own work.** The agents read their own screenshots and video frames to catch layout
  problems (a banner pushing the title off screen, confetti over text, a clip that was too long).

## What I learned
Writing the problem the way a visitor would feel it ("the star counts anywhere") worked better than
describing code. Asking an agent to review before shipping found problems I would only have seen at the
event. And every change still gets played by a person before it counts as done.
