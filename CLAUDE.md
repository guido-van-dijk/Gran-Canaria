# CLAUDE.md

Guidance for Claude Code (claude.ai/code) and other AI assistants working in this repository.

## Repository

- **Remote:** https://github.com/guido-van-dijk/Gran-Canaria (public)
- **Owner:** guido-van-dijk

## Project structure

- `school-tour/`: a 3D onboarding tour of a school entrance for new students, built with three.js.
  - `index.html` is the entry point. It loads three.js from `node_modules` through an import map, so there is no bundler.
  - `main.js` builds the scene: the coloured-panel wing, the cream tower with porthole domes, the entrance, golden-hour lighting, and a camera matched to the reference photo.
  - `tour.js` adds the guided onboarding layer: numbered stops, camera flights and Dutch info cards. Its "Zelf rondlopen" button switches to walk mode.
  - `walk.js` is the free-walk mode. You walk with WASD or the arrow keys and drag to look around, then go through the revolving door into the lobby and the classroom corridor. It has five people you can talk to (reception, a student buddy, a mentor, a coach on the balcony and the kantine), with Dutch dialogue trees and a first-day checklist. The walkable areas are rectangles in `WALK` and the obstacles are in `BLOCK`.
  - `env.js` builds the surroundings: the paved square, bike shed, trees, benches, street with cars, houses, and the outer skin of the atrium. It also exports `ENV_WALK` and `ENV_BLOCK`.
  - `agora.js` builds the Agora atrium behind the lobby, modelled on photos of the real hall. It has a glulam roof with round skylights, a timber volume with a grass roof, a curved yellow balcony with a winged statue and a stair, a cork cube with portholes, a mural with a climbing wall, a yellow food-trailer kantine, student-built desks, a globe and chessboard cabinets. It exports `AGORA_WALK` and `AGORA_BLOCK`. Walk rects can carry a floor height or a ramp function, and the player steps between floors that are less than 0.6 m apart.
  - `tour.js`, `walk.js`, `env.js` and `agora.js` are loaded only when the page is opened without `?capture`, so capture renders stay identical to the photo-matched view.
- `s3-teamkompas/`: S3 Teamkompas, a web app that guides teams through Sociocracy 3.0 (drivers, consent decision-making, evaluations, domains, roles, peer review, proposal forming). Its UI text is in Dutch.
  - `public/` holds the app as plain scripts with no build step. `core.js` exposes `window.S3`, and the modules (`dashboard.js`, `agenda.js`, `export.js`, `rollen.js`, `review.js`, `voorstel.js`, `uitleg.js`, `hackathon.js`, `beheer.js`) register on it. `dashboard.js` is the "Overzicht" tab: an action list, the circles coloured by status, the stages and the next 30 days; `punten(k)` is the single source for what needs attention. `uitleg.js` holds the "Uitleg" tab and the fold-out help above each tab (`HELP`, keyed by view).
  - `hackathon.js` is the hackathon mode: design thinking phases with timers, quick consent, pitch cards, a live organiser view, and passing results on as drivers. Its teams are child kringen; its data lives in `hackathons` and `hteams`.
  - `beheer.js` is the admin area (gear icon, beheerders only): organisation settings and default terms (`S3.util.termijn()`), circles and people, user accounts, data and backup, coach status. The menu has five tabs (`GROUPS` in `core.js`); Verslag sits under Overzicht and Hackathon under Vergadering.
  - `cirkels.js` draws the organisation on the Organisatie tab in four views (nested circles with its own circle packing, structure tree, people, status), with a detail panel and PNG export.
  - `taal.js` holds wording and examples per kind of organisation (general, education, care, government). Use `S3TAAL.T(key)` instead of hard-coding sector terms.
  - `demo.js` supplies an in-memory fictional organisation when the URL has `?demo`. `public/video/` holds the instruction video recorded in that demo.
  - `public/local.js` provides the `window.claude` runtime outside claude.ai: shared storage through the server, a coach via `/api/ai`, and browser downloads.
  - `server.js` is a Node server with no dependencies. It serves `public/`, stores data in `DATA_DIR/teamkompas.json` and pushes changes over Server-Sent Events. It has per-person accounts with roles beheerder, lid and lezer (`DATA_DIR/users.json`, scrypt hashes, HttpOnly session cookie, CSRF header `X-Requested-With: s3`), enforced on every `/api` route; the first beheerder is made on the setup screen or via `ADMIN_EMAIL`/`ADMIN_PASSWORD`, and `node server.js --reset-password <email>` resets a password. Tests: `npm test`. It reads `AZURE_OPENAI_ENDPOINT`/`AZURE_OPENAI_API_KEY`/`AZURE_OPENAI_DEPLOYMENT` (coach via Azure, all three or none) and `ANTHROPIC_API_KEY` (coach via Anthropic, only when Azure is empty), all optional.
  - `site/` holds the landing page for teamkompas.l-e-x.nl. With `LANDING=1` the server shows it at `/` and the app at `/app/` (the app's own URLs, including `api/`, are relative, so it works under both). Without it the app stays at `/`. Its contact form posts to the public `POST /api/contact` (honeypot, rate limit); messages are stored in `DATA_DIR/berichten.json`, shown to beheerders under Beheer, Berichten (`beheer-berichten`), and optionally forwarded to `CONTACT_WEBHOOK`.
  - Run it with `docker compose up -d --build` or `node server.js`; both serve http://localhost:8080.
- `hartslag/`: a fitness web app that measures heart rate and HRV with light through the fingertip (camera photoplethysmography). UI text is in Dutch. No dependencies, no build step.
  - `ppg.js` is the pure signal processing (frame averages, finger detection, resampling to 30 Hz, band-pass, BPM via autocorrelation, peaks, RMSSD), tested with synthetic signals in `ppg.test.mjs` (`npm test`).
  - `app.js` drives the camera: with the front camera the page turns white so the screen lights the finger; with the rear camera it switches on the torch. A measurement takes 30 s; results with a context (rust, voor/na training, herstel) are kept in `localStorage` (`hartslag.metingen`) and compared with the user's own resting baseline.
  - Camera access needs a secure context: localhost or https. `npm start` serves it at http://127.0.0.1:4180. For an end-to-end check, run Chromium with `--use-fake-device-for-media-stream --use-file-for-fake-video-capture=<file>.y4m` and a red, pulsing video.
- `.claude/skills/dream-loop/`: the vendored Dream Loop skill (MIT, achimala/dream-loop), used to iterate the visuals against a target image.
- `.dream-loop/` (gitignored): the skill's working files, including `target.png`, captures and the capture/compare scripts.

## Build, test, and run

```bash
cd school-tour && npm install         # installs three.js
npm start                             # serves the repo root at http://127.0.0.1:4172
# open http://127.0.0.1:4172/school-tour/            -> interactive tour
# open http://127.0.0.1:4172/school-tour/?walk       -> start directly in walk mode (window.__player holds position/yaw)
# open http://127.0.0.1:4172/school-tour/?capture    -> fixed photo-matched view, renders 3 frames, exposes window.__png
node --test .claude/skills/dream-loop/scripts/fal-batch.test.mjs   # skill helper tests
```

The project has no build step and no linter. Headless capture uses the preinstalled Playwright Chromium with SwiftShader. `?capture` mode stops the render loop after 3 frames because software WebGL is slow.

## Conventions

- Plain ES modules, 2-space indent, single quotes, no build tooling.
- Scene units are metres. The camera sits at (0, 1.6, 0) looking down -z, with a lens-shifted projection (`view` in `main.js`) that reproduces the reference photo.
- Textures are generated procedurally on canvases. There are no binary assets in the repo.
- UI text for students is in Dutch.

## Development workflow

- Work happens on feature branches. Claude Code sessions use `claude/<topic>-<suffix>` and push only to that branch: `git push -u origin <branch>`.
- One logical change per commit, with imperative subject lines. Commit and push only when the user asks.
- Do not open a pull request unless the user explicitly requests one.

## Notes for AI assistants

- Verify instead of assuming: run the commands above and keep this file current when the layout or commands change.
