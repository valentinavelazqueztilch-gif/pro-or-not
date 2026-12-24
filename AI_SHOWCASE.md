# AI-powered workflow — how Pro or Not? was built

> Bonus prize: Best AI-Powered Workflow Story. **Draft** — the JetBrains sections are completed as the work moves into WebStorm and Junie.

## The setup
One designer (no programming background) and AI coding agents. The designer played every build and
gave feedback in plain Spanish; the agents turned each note into code, a test and a new build.

## The loop
1. **Feedback in plain words.** "I don't understand anything and it looks childish." "The reflex test is
   boring." "The star counts if I tap anywhere." "Shooting is good but too fast."
2. **A change with a test.** Every note became a code change plus a Playwright check that plays the game
   the way a visitor would (touch on a phone, mouse on a booth screen).
3. **A new build the same day.** One self-contained HTML file, opened and played again.

Examples of what changed this way:

| Feedback | What changed |
|---|---|
| "No se entiende nada y es feo" (can't understand it, looks childish) | Full redesign: esports look, a visual tutorial before each test, clear result cards |
| "Reflejos aburrido" (reflexes is boring) | Go/no-go test: shapes fly by, tap only the blue star, the pink star is a trap |
| "La estrella marca en cualquier lado" (counts anywhere) | Only a tap on the star counts; misses show a red cross |
| "Me gusta pero rápido" (shooting too fast) | Slower targets and spawns, tuned with simulated players |
| "Que sea profesional y visualmente atractivo" | Arena background, team role + radar scouting report |
| "Bombástico" (make it explode) | Generated music, announcer, hit feel, signing screen, booth showcase, social clip |

## Where AI did the heavy lifting
- **Calibration with simulated players.** A script plays the whole game as rookie, casual and pro-level
  bots to set an honest pro benchmark, instead of guessing a number.
- **Sound without assets.** Music, effects, crowd and reverb are synthesized in code; announcer lines are
  generated and packed into the build.
- **Checking its own work.** The agents read their own screenshots and video frames to catch layout
  problems (a banner pushing the title off screen, confetti over text, a clip that was too long).

## JetBrains tools — TODO
- **WebStorm:** _how the project was opened, run, debugged and inspected in WebStorm._
- **Junie / JetBrains Air:** _which features were built, reviewed or refactored with the agent inside the IDE, with screenshots._
- Evidence: `.idea/` and `.junie/` folders are committed.
