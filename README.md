<p align="center">
  <img src="docs/screenshots/home.jpg" alt="Lumina home: What will you learn about?" width="900">
</p>

<h1 align="center">Lumina</h1>

<p align="center">
  A tutor a young child sits down with.<br>
  Pip says what you'll learn today, teaches one idea at a time on a picture you can touch, checks it, and decides what
  comes next from what you just did.
</p>

<p align="center">
  <a href="#what-lumina-is">What it is</a> ·
  <a href="#three-ways-to-play">Ways to play</a> ·
  <a href="#how-a-tutoring-session-works">A session</a> ·
  <a href="#the-parts-the-tutor-teaches-with">The parts</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#where-things-stand">Status</a> ·
  <a href="#documents">Documents</a>
</p>

---

## What Lumina is

Lumina is an adaptive tutor for children from age 3 through grade 5, built first for 3, 4 and 5 year olds who cannot read yet and are still
learning the mouse or the tablet. It is not a worksheet generator and not a chat window with pictures.

- **The tutor drives the lesson.** A lesson director (a text model) plans what to teach and decides each move. Pip, the
  voice tutor, speaks the director's lines. The child never has to scroll or find a Next button.
- **Teaching happens on a picture the child can touch.** One main picture stays on the screen and changes in place:
  parts light up while Pip teaches, the drawing moves, and every tap shows where it landed and what it hit.
- **Code judges, not the model.** Each activity checks the child's work in code. Spoken answers are judged through the
  boss modes (the live tutor plus a decisions model). The agent decides what to teach; it never decides whether an
  answer is right.
- **Everything is a record.** Every tap, spoken answer and miss is saved under the real child, activity and curriculum
  link, and the child agent reads those records to answer "how is she doing with...?".

Why it is built this way, and the rules every change follows: [`DESIGN_PRINCIPLES.md`](DESIGN_PRINCIPLES.md).

## Three ways to play

| | Who it is for | What happens |
|---|---|---|
| **Play days** | Ages 3 to 5 | 161 hand-written days that climb from age 3 to ready for kindergarten. Each day is three short sessions (hands, thinking, a calm finisher), and one canvas is always new. Press **Play today** at the Pre-K level. |
| **Lessons** | Any topic, any grade | Type a topic ("excavators and backhoes"). The curator writes the objectives and "I wonder" cards, the manifest picks the activities, and the lesson director runs it as a tutoring session on one stage. |
| **Beta tutor** | Any topic, opt-in | **Try the beta tutor** under the search bar. The lesson starts with only its objectives; the tutor builds the smallest piece for one objective, teaches it, checks it, and then decides what to build next. |

Older students also get **Daily Pulse** (the adaptive measurement session) and the curriculum browser.

## How a tutoring session works

```text
hello and what's coming     Pip names the ideas while those parts light up on the stage picture
        |
choose a direction           three "I wonder" cards sit on their parts; the child taps one or says it
        |
for each idea:
  I do                       Pip teaches one idea in her own words; the picture zooms and lights that part
  we do                      one question the child answers by tapping the part; right or miss is judged in code
  you do                     the activity grows out of its part and the child does its task; the activity judges itself
        |
close                        one line; the stage picture, with a check on each idea, is the summary
```

The pass bar for a session: Pip talks less than 40% of the time, no turn is over 30 words, no silence over 8 seconds the
child did not cause, no praise for a non-answer, and no scrolling or Next button.

## The parts the tutor teaches with

| Part | How many | What it is |
|---|---:|---|
| Catalog activities | about 250 | Native primitives (ten frame, number line, food web, periodic table, bridge builder, knowledge check...), each with eval modes: task identities with calibrated difficulty priors |
| Canvases | 678 specs | Small HTML+JS programs a child operates (drag, place, build, trace), written by Claude Code offline or by the model in the app, all through one gate |
| Picture library | about 680 drawings | SVG drawings in one Lumina look, built from real measurements. 278 have a parts view (named, exact shapes a child can tap); many move |
| Boss modes | shared | The one path for judging spoken answers, levers when a child is stuck, and "how did you know?" |
| Child agent | one per child | Reads the child's records to answer questions about them and give Pip a card for each session |

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/primitive-base-ten-blocks.jpg" alt="Base ten blocks primitive"><br><sub><b>Base Ten Blocks</b> · build 348 from hundreds, tens, and ones.</sub></td>
    <td width="50%"><img src="docs/screenshots/primitive-habitat-diorama.jpg" alt="Habitat diorama primitive"><br><sub><b>Habitat Diorama</b> · observe, connect, predict, restore a living ecosystem.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/primitive-food-web.jpg" alt="Food web builder primitive"><br><sub><b>Food Web Builder</b> · draw the energy flow between living things.</sub></td>
    <td><img src="docs/screenshots/primitive-bridge-builder.jpg" alt="Bridge builder primitive"><br><sub><b>Bridge Builder</b> · beams and cables across a river, load-tested by a school bus.</sub></td>
  </tr>
</table>

## How it adapts

- **Eval modes are task identities, not difficulty levels.** The adaptive engine picks the mode; the generator
  constrains its content to it. Difficulty never just means bigger numbers.
- **The curriculum is the map; the manifest or the tutor picks the route.** The published K–5 curriculum defines skills,
  standards and prerequisites. At runtime the manifest (or the beta tutor) resolves which activity and mode teach a
  subskill from the live catalog, so adding an activity never needs a curriculum edit.
- **2PL IRT** ability per skill and a four-gate `MasteryLifecycleEngine`; `PlanningService` builds the next session
  from mastery state and the prerequisite graph.
- **In the session:** a miss gets a different piece for the same idea; the way a child explains ("I counted each one")
  changes the next item.

## Architecture

```text
Next.js app (my-tutoring-app)                               FastAPI backend (backend/)
-----------------------------                               --------------------------
/lumina -> App.tsx + StudentProvider                        Firebase Auth on every route
   |                                                         /api/curriculum   published K-5 graph
   +- home: Play today, lesson search, beta tutor            /api/competency   ability, mastery
   |                                                         /api/pulse        Daily Pulse planner
   +- useExhibitSession.generate(sessionShape)               /api/mastery      4-gate lifecycle
        |  lesson | pulse | play | tutor                     ws lumina_tutor   Live voice relay (Pip)
        |                                                         tutor_instructions.py, openai_live.py
        +- curator brief: objectives, "I wonder" cards
        +- manifest + per-part generators (lesson)
        |  or one piece at a time (tutor: service/director/beta/)
        v
   Lesson director (service/director/)    plans the lesson, writes Pip's lines, decides each move
        |                                  agent-kit ask loop; code checks every plan and line
        v
   TutorSession + TutorStage              one board, one stage picture with named parts
        |
        +- parts: catalog primitives (primitiveRegistry) and canvases (agent-canvas)
        +- judges: the activity in code; spoken answers through the boss modes (live-activity/)
        +- records -> EvaluationProvider -> backend -> child agent (service/childAgent/)

OpenAI: curator, manifest, generators, director, Realtime voice (Pip)
Firestore: curriculum (draft -> lineage-check -> publish), students, attempts, mastery, plans
Desktop: Tauri 2 window around the same frontend and backend (desktop/)
```

Deeper reading: [`ARCHITECTURE.md`](my-tutoring-app/src/components/lumina/ARCHITECTURE.md) (frontend map),
[`MANIFEST_ARCHITECTURE.md`](my-tutoring-app/src/components/lumina/docs/MANIFEST_ARCHITECTURE.md),
[`EVALUATION_PIPELINE_ARCHITECTURE.md`](my-tutoring-app/src/components/lumina/docs/EVALUATION_PIPELINE_ARCHITECTURE.md),
[`desktop/README.md`](desktop/README.md), [`backend/docs/`](backend/docs/).

## Getting started

### Prerequisites

- Node 20+ and Python 3.11+
- A Firebase project (Auth + Firestore) and a service-account key
- An OpenAI API key with access to the Realtime API

### Frontend

```bash
cd my-tutoring-app
npm install --no-audit --no-fund
npm run dev                         # http://localhost:3000 (port 3000 only)
```

Create `my-tutoring-app/.env.local` with at least:

```text
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
LUMINA_BACKEND_URL=http://localhost:8000
LUMINA_GENERATION_SIGNING_KEY=          # must match the backend
OPENAI_API_KEY=
```

### Backend

```bash
cd backend
python -m venv venv && venv/Scripts/activate   # source venv/bin/activate on macOS/Linux
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

`backend/.env` needs at least (ASCII only; the loader is strict UTF-8):

```text
OPENAI_API_KEY=
FIREBASE_PROJECT_ID=
FIREBASE_ADMIN_CREDENTIALS_PATH=credentials/service-account.json
GCP_PROJECT_ID=
LUMINA_GENERATION_SIGNING_KEY=          # must match the frontend
SECRET_KEY=
```

### Desktop app (Windows)

`desktop/` wraps the same frontend and backend in a Tauri window. `node desktop/scripts/build.mjs --install` rebuilds
and installs it; settings, keys and session logs live in `%APPDATA%\com.lumina.desktop`. See
[`desktop/README.md`](desktop/README.md).

### Verify

```bash
cd my-tutoring-app
./node_modules/.bin/tsc --noEmit     # full typecheck (use the project-local binary)
npm run typecheck:lumina             # Lumina-scoped gate, must be 0
npm test                             # vitest
npm run gates                        # what the pre-push hook runs
```

Then open `http://localhost:3000/lumina`. The labs at `/lumina/lab/tutor-session?lesson=excavator` and
`/lumina/lab/tutor-beta` run a tutoring session with a stand-in voice, with no paid model voice.

## Repository layout

```text
my-tutoring-app/                         Next.js app (the product)
  src/app/lumina/                        entry route (?topic=&grade=) and labs (lab/)
  src/components/lumina/
    service/director/                    lesson director, runner, stage; beta/ builds one piece at a time
    components/director/                 TutorSession, TutorStage, BetaTutorSession
    components/live-activity/            boss modes, teaching workspace, spoken-answer judging
    service/manifest/catalog/            the activity catalog (eval modes, affordances, tutoring text)
    service/manifest/preschool-play/     play days, sessions, the ideas and hand-skill ladders
    service/agent-kit/                   shared agent loop, canvas host, test browser flags
    service/childAgent/                  the agent that knows each child
    things/                              the picture library (drawings, parts views, moving drawings)
    primitives/                          React components, one per native primitive
    hooks/                               exhibit session, voice capture, judged loops
  qa/canvas/specs/                       canvas specs (program + spec.json), checked by scripts/canvas-check.mjs
  scripts/                               tutor-talk.mjs, principles-scan.mjs, ai-spend.mjs and other free tools

backend/                                 FastAPI + Firestore; tutor instructions and the Live relay
desktop/                                 Tauri 2 Windows app
curriculum-authoring-service/            draft -> lineage-check -> publish pipeline
curriculum-designer-app/                 Next.js UI for curriculum authors
.claude/skills/                          the build, check and planning skills
docs/archive/2025/                       older planning documents and PRDs, kept for history
```

## Where things stand

As of 2026-12-28. Pull requests are on GitHub; the next phase is in [`DESIGN_PRINCIPLES.md`](DESIGN_PRINCIPLES.md) §6.

- **Built:** the lesson director on every lesson (PR 256, 259), the tutoring session board (PR 260), the stage that
  stays and changes in place with exact part taps (PR 261), the beta tutor that builds a piece at a time with the whole
  catalog and spoken boss modes (PR 262, 263), the child agent (PR 243), 161 play days, the picture library in one look.
- **In progress:** each activity's own one-step-at-a-time frames for the board (the tutor-ready contract), so every
  activity in a session takes real taps.
- **Waiting on Chris:** Live runs of the stage session and the beta tutor.

## Documents

| File | Read it for |
|---|---|
| [`DESIGN_PRINCIPLES.md`](DESIGN_PRINCIPLES.md) | What Lumina is for, the session principles, how to design a change, the next phase |
| [`PRINCIPLES.md`](PRINCIPLES.md) | Chris's feedback on single activities as rules, with where each applies and what is still open |
| [`CLAUDE.md`](CLAUDE.md) | How to work in this repository: rulings, commands, gates, verification |
| [`my-tutoring-app/src/components/lumina/CLAUDE.md`](my-tutoring-app/src/components/lumina/CLAUDE.md) | UI kit rules |
| [`WORKSTREAMS.md`](WORKSTREAMS.md) | The older work queues |

## License

MIT. See [LICENSE](LICENSE).
