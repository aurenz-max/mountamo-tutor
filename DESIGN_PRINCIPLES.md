# Lumina design principles

This is the "why" and "what" of Lumina for the next phase of work. Read it before you design anything a child will see
or hear, and before you answer any feedback from Chris about how a lesson feels.

Three documents work together:

| Document | What it holds |
|---|---|
| `DESIGN_PRINCIPLES.md` (this file) | What we are building, the product principles of a tutoring session, and how to design a change |
| `PRINCIPLES.md` | The ledger of Chris's feedback on single activities, canvases and pictures: his words, where each rule applies, what enforces it, and how far each sweep has got |
| `CLAUDE.md` | How to work in this repository: rulings, commands, gates, verification |

Every principle below comes from something Chris said more than once. His words are quoted with the date, so you can
tell what he meant and not only what we wrote down.

---

## 1. What Lumina is for

**A young child sits down with a tutor.** The tutor says hello and what they will learn today. The screen shows what the
tutor is talking about. The child chooses where to go, by tapping or by saying it. The tutor teaches one idea at a time
on a picture the child can touch, checks it, and decides what comes next from what the child just did.

> "I don't want to just be able to scroll down. I want there to be you sit down with a tutor. Hey, here's what we're
> going to learn today... On the screen, we have 3 different directions we can go... The student can click on one or say
> one, and then the screen itself... shows what's happening. We're trying to move from a scrolling experience to an
> interactive tutoring session." (12-28)

**Ages 3 to 5 come first.** These are the ages of Chris's children, and they are the real testers. A three-year-old who
cannot read and is still learning the mouse is the hardest user and the most honest one. If a session works for them,
it works.

> "I just really want to make sure we're doing great things for 3-year-olds, 4-year-olds, and 5-year-olds. That's the
> horizon I feel like we're honing in on right now. That's the ages of my kids." (12-22)

**Lumina uses today's models, not yesterday's harness.** Much of the platform (the manifest that assembles seven
activities up front, schema-filled primitives, scripted tutoring) was the best design for the models we had then. It is
still a good foundation. The forefront now is an agent that decides what to teach next and causes the content on the
page.

> "it could just be the technology has progressed to the point where the agent can be the one causing the content on the
> page... There so clearly is good stuff about what we've developed, but maybe the forefront here is a little bit
> different." (12-28)

**Lesson quality is won where the content is made.** The path from the learning objective, to the schema a generator
fills, to the content the child sees is where a lesson lands or misses. A wrapper around that content (a check that
removes what does not fit, an agent that repairs it live, a different order of building) cannot make up for content
that was made wrong. Change the handoff that makes it: what the objective says, what the schema has room for, what the
generator is asked to build.

> "anytime you point a prompt to something 'is this a valid question' but you don't have an agent harness that can
> actually fix the content, you end up with heavily censored lessons that actually don't land? In the past, I tried the
> agent manifest style harness that could do work on the lesson and latency becomes the thing that kills you, and
> quality is not really much better." (12-29)
>
> "I think the heart of your issue is how flexible or inflexible the schemas we are asking to make the content right?
> You are putting a wrapper around the content. Whether the content is parallel or in series or from the orchestrator,
> the real issue is the handoff to actually create the content" (12-29)

The evidence so far: across 26 activities in 5 recorded kindergarten lessons (12-29), about 17 landed, 4 were partly
off and 5 clearly missed. Every miss was a general-purpose activity. The ones that landed had a place in their schema
for the lesson's idea itself.

**The direction: many more canvases, each built for its assignment.** A canvas is made for one idea, so it carries that
idea in its design instead of fitting it into a general schema. Chris's direction is an order of magnitude more of them,
so that a lesson becomes a few general primitives plus canvases built for its objectives.

> "I have long felt improvements to the learning objective to the schemas to actual generated content are high yield
> changes to lumina that we have not explored heavily enough. Canvas primitives are the ultimate arbitrage around that in
> the sense it's extremely custom tailored to the individual assignment. The way out of this may be an order of
> magnitude more canvas primitives purpose built for the assignment, then your lessons become a few general primitives
> plus specific canvases." (12-29)

This is his direction, not a proven result ("may be the way out"). What it means for work now:

- Effort on lesson quality goes first into the objective, the schema and the canvas library, before more checks or
  more orchestration around the content.
- A general primitive gets a place in its schema for the lesson's idea, so the generator builds the idea in rather than
  having stray items removed afterwards.
- Checks that take content out (such as the one in S5) are a floor that stops a wrong question reaching the child. They
  are not how a lesson gets good, and a check that removes a lot is a sign the handoff upstream needs work.
- Canvases stay inside the foundation (D4): built through `/canvas-primitive`, held by the canvas gate, wired once
  through the shared layer (D1), never with their own copy of praise or moving on.

---

## 2. The session: product principles

### S1. The tutor drives the lesson

The tutor (the lesson director plus Pip) decides what to teach, when to move on, what to show and what to ask. The
lesson is material the tutor uses. The child's scrolling never decides what the tutor talks about.

> "the student drives the page up and down, the tutor gets new context... the lesson drives the tutor, not the tutor
> driving the lesson, so this is why she feels fake right?" (12-27)

- There is no Next button for the child to find and no scrolling to reach the task.
- A silence of more than about 8 seconds that the child did not cause is a bug.
- The child never waits at a spinner while content is made: something of the lesson's own is on the board at once, and
  Pip teaches from it ("we should be able to pretty quickly get some content up on the screen", 12-28; principle 12 in
  `PRINCIPLES.md`).
- Pip says what the director decided. The voice model is only Pip's voice; it does not plan the lesson.
- The app never moves the lesson on by itself. A finished build, a timer or a loaded piece is information for the
  tutor, not a move (§3).

### S2. Teach like a real teacher

For a child who cannot read, teaching the content is the lesson. Pip teaches the real idea, in her own words, while
pointing at the picture. "Frame, then ask" alone is too thin.

> "a student who cant read 'read the content' is clearly part of the pedagogy and not just 'frame then ask' if the
> content itself is important... we're getting to the heart of how a real teacher would teach content" (12-27)

One cycle for every idea:

1. **Hook:** one line that makes the child want to look.
2. **I do:** teach one key idea, with a real detail, naming the part of the picture while it lights up.
3. **We do:** right away, one question the child answers by looking, tapping or a word or two. Right gets one line of
   why. A miss gets the idea taught again another way, with no praise.
4. **You do:** the activity's own task. This is where the child shows mastery. Pip stays quiet unless the child is stuck.
5. **Close:** one line.

Never more than about two short sentences before the child's turn. Never read the screen out, narrate transitions,
name activities or recap. The detailed rules for Pip's lines are principle 11 in `PRINCIPLES.md`.

### S3. One stage that changes in place

A session has one main picture (the stage) that stays on the screen from the first word to the last. It changes in
place to show what Pip is saying: parts light up, it zooms in, the moving drawing moves. Activities grow out of the part
they are about and shrink back when they are done. The board never hops from card to map to card.

> "why didn't we just stay on the first card? Why didn't the first card just transform and kind of visually show what
> we're trying to accomplish?" (12-28)

- The roadmap at the start is the teaching ("we'll find the arm, see the bucket scoop"), shown on the picture, not a
  list of activity titles.
- The picture with its check marks is the "what's next" map.

### S4. Everything Pip asks for is real

If Pip asks the child to tap the bucket, the bucket is a real target with an exact shape, the tap shows at once, and
code knows what was hit. An activity that cannot give the session real targets and its own verdict is not ready for the
session yet. Do not fake it with a crop of a scrolling page or a guess from a picture finder.

> "the picture itself is not clickable. It's not designed for what we want it to be designed for... It should be a
> schema that allows the person to actually click on the thing, but we haven't actually solved that problem." (12-28)

This is the **tutor-ready contract** ("Tutor-ready activities: a contract", 12-28). An activity in a tutor session gives:

1. **Frames:** one thing at a time, built for the board (a picture, one question, one sorting row, the result).
2. **Targets:** the parts a child can tap, each with a name and an exact shape; no big overlaps; finger-sized.
3. **Every tap shows:** a mark where the finger landed, the part's name, right or wrong; a "nothing there" pulse on
   empty space; taps work while Pip talks.
4. **The activity judges and reports:** "tapped the bucket, right", "step 2 done", "finished". The director decides
   what Pip says next.

Shapes come from the picture library's parts views first (drawn from 3D models with named parts), then from checked
picture-finder boxes, and otherwise there is no tap question on that picture.

### S5. The tutor builds what the moment needs

The objectives, the curriculum links, the catalog, the generators and the boss modes stay. What changes is the order of
work: the tutor takes one objective, builds the smallest piece that teaches it, teaches it, checks it, and only then
decides what to build next. A child who gets it meets it in one or two
more ways and moves on. A child who misses gets a different
or simpler piece for the same idea, never the same one again.

> "it could be literally better to have the learning objectives. Go and create a couple pieces of content that the tutor
> can say, okay, here's a 10 frame. We are going to learn to count, from 5 to 10... assemble just the minimum scaffolding
> required to teach that concept. And then teach it. Then move to the second phase." (12-28)

Every question the child is asked needs the lesson's idea: "Red skin. Is that the apple or the toy block?" does not belong in a lesson on
weight (Chris raised it, 12-29). The beta reads each question as the child hears it (`beta/fits.ts`); code takes a stray one out, or
refuses the activity when too few are left (`onIdea`, `lessonWorkspacePlan.ts`). Enforced by `fits.test.ts`. Open: today's lesson mode
does not run this check.
This check is a floor, not the fix: the fix for stray questions is in the handoff that makes them ("Lesson quality is
won where the content is made", §1).

This is the beta tutor ("Beta: the tutor builds the lesson as it teaches", 12-28). Today's lesson mode stays the default
until Chris chooses otherwise.

**A whole plan to choose from** (Chris, 2026-12-28, after a lesson on backhoes and excavators that showed only an
excavator, in two near-copies of one activity: "merge together the manifest which goes learning objective to primitive
selection to then go over to the agent driver so we actually get a wider array of content ... 2 activities that happen fast
should not be the cost of that"). The lesson planner chooses varied activities for every objective while Pip says hello.
They are made ahead, and the tutor picks from that pool: the order, what to skip, when an idea is done. It is a pool,
never a playlist. Enforced by `beta/lessonPlan.test.ts`: code sets how many different activities an idea gets at least
(`piecesWanted`), unless the child asks to move on or stops.

### S6. Built for the real child

Design for a 3, 4 or 5 year old who cannot read and is still learning the mouse or the tablet. Print only words an
earlier day taught. Every word that matters is heard or drawn. Big targets. One new idea and one new hand skill at a
time. Real machines and animals are drawn as the real thing, never as toys. Bedtime Bear is the bar for day 1. The
detailed rules are principles 4, 5 and 7 in `PRINCIPLES.md`.

The best evidence is a real session: Chris's son opening the curtain on his own (12-23) taught us more than any bench.
Read the session log before you guess.

### S7. What the child does is the record

Every tap, spoken answer, miss and "how did you know?" is saved under the real child, the real activity and the real
curriculum link (principle 9). The child agent reads those records to answer "how is she doing with...?" and, next, to
choose what to teach tomorrow. A feature that produces nothing the next lesson can use should say why it is worth it.

---

## 3. Who decides what

The agent makes the teaching choices. Code keeps it honest. Rules written only into a prompt have not held on the voice
model (three Live runs on 12-27 and 12-28), so anything that must always be true lives in code.

**The tutor runs the session; the app does the wiring.** The app shows what is on the screen, takes the child's taps
and answers, judges them, updates the screen, and reports what happened. It does not decide that the lesson moves on.
Moving to the next piece, changing what is on the board and ending a task are the tutor's moves, made because the tutor
judged that the child got what they needed from this piece.

> "If we trust our agent, it should be the one kind of controlling the experience. Our app is all about wiring... The
> app should show what's on the screen. It should control the wiring. It should control the questions... and the screen
> will update accordingly. Those are, I feel like, what the app needs to do. But I think there's a principle here where
> when we're in this new beta mode, it should really be coming from the tutor, and we should try to really empower the
> tutor to do a good job." (12-28)

The example: in the beta tutor, Chris was labelling the parts of a backhoe drawing when a canvas replaced it, because
app code showed the next piece as soon as it had finished building. "I was in the middle of doing that item, and it got
undone. It felt more like the app instead of... the agent saying, 'Hey, okay, good, we got what we needed out of this.
Now it's time to move on.'" (12-28) A piece that is ready waits until the tutor calls for it; it never takes the board
from a task the child is in the middle of.

**The agent picks the activity; the boss mode runs the interaction inside it.** Which activity and which boss mode come
next is the tutor's choice. Once an activity is on the board, how it plays is the boss mode's: posing each item, saying
a teaching part's own line, moving to the next part once Pip has said it, help levers, judging and praise. No activity
speaks or times its own steps, and the agent is not asked to decide each of those steps again.

> "Right, exactly, boss modes are designed to entirely control the wiring, the real bridge you may need is the agent
> chooses which wiring to select right? But the boss mode controls the interaction" (12-29)

The example: deep dive had its own code that sent Pip each section's line and opened the next section after she
stopped, beside the boss runtime that already does this for every activity. Now a teaching part gives the runtime its
line (`teachLine`) and how to move on (`nextSection`), and `useTeachingWorkspace` says it and moves on, for every
activity. `boss.test.ts` fails a boss component that speaks or moves on by itself.

| Decision | Who decides | Held by |
|---|---|---|
| What to teach next, which piece, what it shows | The tutor agent (director) | Code: only the lesson's objectives; only tutor-ready activities; the generator's own checks |
| What Pip says | The tutor agent | Code: line checks (length, no screen talk, no praise after a miss, never speak a teaching direction) |
| Whether a tap or build is right | The activity, in code | Never the agent, never Pip |
| Whether a spoken answer is right | The boss modes (the live tutor plus the decisions model) | Never local volume thresholds or word matching (principle 6) |
| Whether the objective is met | Code, from the checks | The agent may ask for one more check; it cannot overrule a miss |
| Saying a teaching part's line and moving to its next part | The boss mode (`useTeachingWorkspace`) | Code: the part moves on only after its own line was said in full |
| When to move on, and what goes on the board next | The tutor agent | Code: a built piece waits for the tutor's move; nothing replaces a task the child is in the middle of |
| Another go at an idea, the next one, or back to an earlier one | The tutor agent | Code (`beta/next.ts`): an idea counts as got only when a piece was judged right; at most four pieces on one idea |
| Whether to go on with an activity the child keeps missing | The tutor agent, after the boss modes have shown help and an easier item | Code: asked from the fourth miss running |
| When to stop | The child, or code at a time limit | |

---

## 4. How to design a change

These are the lessons Chris has had to repeat most often. Each is a rule for every change, not only for the example that
prompted it.

### D1. Solve the class, not the example

When Chris gives feedback on one activity, canvas, picture or lesson, it is a principle for everything it fits. Fix the
example, then find every other place, and fix them or file them.

> "it takes it one single direction but does not generalize" (12-26); "make sure you arent solving 1 at a time" (12-27);
> "generalize harder" (12-27); "wait why did we not generalize? only those 3 primitives work?" (12-28)

- A new surface (the tutor session, the beta) works with the whole catalog through a shared path, not with a hand-picked
  set of three activities.
- When something can only work for a few activities today, say so, and build the shared step that brings the rest in.

**Wire behaviour once, in the shared layer.** How the session behaves (praise, moving on, help after a miss, judging a
spoken answer, what Pip says about a tap) is built once, in the boss modes, the tutor and the director, so every
activity gets it at the same time. An activity describes its content and reports what the child did: its items, its
targets, its answer key, right or wrong. It does not carry its own copy of the session's behaviour.

> "Every time we can do something where... the boss mode wires it, you get it on all the boss modes. I feel like that's
> like the goal. Um, but if we have to wire it on every one, it just increases the amount of disjointedness. And then
> the moment that, oh, it didn't work great on this one lesson, okay, cool, now we got to go and fix it on another 200.
> It just really doesn't resonate, which is why we want to avoid that design philosophy." (12-28)

The test: if changing how praise or moving on works would mean editing more than one place, the design is wrong. Fix it
by moving the behaviour into the shared layer and leaving the activities with only their content, not by repeating the
change in each activity. When a change seems to need per-activity work (a frame, a line, a hook in each primitive),
first look for the shared contract that would let one change cover them all, and build that.

Enforced by (in the gate): `service/director/beta/tutorWiring.test.ts` lists every activity the beta tutor offers that has
no boss, reports no result, or gives no sign of a right answer. The lists are exact and only shrink.
`components/director/useActivityNotes.test.tsx` holds that Pip speaks to every answer and that a missed task opens again;
`service/director/beta/leave.test.ts` holds that a ready piece waits while the child is working.

### D2. Answer the experience, not the symptom

When Chris describes how a session feels, the fix is usually a change of shape, not a patch. Before you fix the
mechanism he named, ask what experience he is describing and whether the current design can ever give it.

> "I feel like you're hearing what I say. You're adding a couple lines of code. I'm really trying to push the envelope on
> these lessons." (12-28); "I know you're going to read this and think, oh, cool, let me go back and we'll fix the mouse
> detection. But it doesn't resolve the underlying conflict" (12-28)

### D3. Follow the pedagogy, not the literal words

Chris's examples describe the experience he wants. Build what a good teacher would do, not a literal copy of the
example.

> "It's like I've given you the roadmap, and we literally like went exactly on the roadmap that I described, but it
> wasn't the pedagogical roadmap that we actually needed." (12-28)

### D4. Build on the foundation; never narrow it

Objectives, the curriculum, the manifest, the catalog and its eval modes, the boss modes, spoken answers, the picture
library and the records are the foundation. A new surface uses all of it. Never drop eval modes, answer kinds or catalog
entries to make a new surface easier to build. Never remove the old path while the new one is a beta.

> "why would you remove the foundation of my spoken boss modes? this is not a new concept?" (12-28)

### D5. Put structure in code, not in prompts

If something must always happen (Pip never reads her instructions aloud, never praises "Continue, please", only asks
about parts that exist, the session never stalls in silence), make code enforce it. A prompt can ask for style; it cannot
guarantee behaviour.

This is about guarantees, not about who teaches. Code holds the limits and the judging: what may never happen, and
whether an answer is right. Teaching decisions (what to teach, when the child has got it, when to move on, what to show
next) stay with the tutor agent, which code gives good information and checks. Do not move a teaching decision into app
code because it is easier to make reliable there; make the agent's move reliable instead (give it the events it needs,
check what it returns, and fall back only when it fails to answer). Code that shows the next piece the moment it is
built, or moves on after a timer, takes the lesson away from the tutor (see "The tutor runs the session" in §3).

### D6. Pedagogy or garnish?

Every feature must change what the child learns or what we know about the child. If it does neither, it is garnish.

> "is this good pedagogy or garnish?" (12-27)

Example: the first "how did you know?" step asked every child the same question at a fixed rhythm and nothing read the
answer. It became real only when the way the child named chose the next item.

### D7. Prove it the way Chris will see it

A green type check is not proof, and neither is a lab page alone. Before you say something is ready:

- drive it in the running app (the lab with the stand-in voice is fine for flow);
- if the change is for the desktop app, rebuild it and say the version number;
- for a Live change, hand Chris the exact thing to try and the pass bar, then read his session log
  (`%APPDATA%\com.lumina.desktop\logs\lumina-sessions\`) before you answer.

The pass bar for a tutoring session (12-28): Pip talks less than 40% of the time; no turn over 30 words; no praise for a
non-answer; no instructions spoken aloud; no silence over 8 seconds that the child did not cause; no Next button or
scrolling needed. Pip's voice starts within 1 second of a tap and within 2 seconds of the child's last word; the task is said
as soon as it is on the board. Measure with `my-tutoring-app/scripts/tutor-talk.mjs` (free).

The speed comes from who waits for whom: **no reaction waits for the agent.** The agent writes Pip's replies when a task comes
up, the activity judges, Pip answers at once, and the agent decides where to go next while she talks.

> "i think you may have too tight a requirement that pip waits to hear from the agent before responding, it feels
> unnatural." (12-28)

> "i mean literally i have a lesson typed, its not allowing me to click it?" (12-28): a button that was merged but
> never clicked in the real app.

---

## 5. How the work runs

- **Decide what you can.** Ask Chris only about his goals and about steps that cannot be undone. "Did you need to ask
  me that, or can you just handle these types of questions?" (12-12)
- **Go wide once a direction is right.** Pilot one, show Chris, then sweep everything it fits in parallel. "We're not
  really cooking as much as I'd like." (12-12)
- **Keep his app current.** Whatever merges into main also goes into the branch his tutor folder uses, and the desktop
  app is rebuilt when a change is for him to try. Tell him the version.
- **Cheapest model that does the job.** Opus 5.5 by default; Opus 5.6 only where drawing or animation is the work.
- **Paid runs are his.** Agents never run Live sessions or tutor replays (CLAUDE.md, ruling of 2026-10-17). Automated
  spend stops at the daily cap.
- **Protect his PC.** Every browser launch uses the shared safe flags, so tests do not knock his speaker off the USB bus.

---

## 6. The next phase

The direction as of 2026-12-28. This list is the work, in order; the README's status section says what is already
built.

1. **Every activity tutor-ready.** Give the whole catalog frames, targets and reports (S4), through shared kit pieces,
   not one activity at a time. An activity that cannot meet the contract yet is skipped by the session or shown whole
   with Pip quiet.
2. **A stage for every topic.** The session needs one picture with named parts. Grow the picture library's parts views
   (278 things today) toward the topics lessons ask for, and fall back cleanly when there is none.
3. **One session path.** Lesson mode with the director (S1 to S4) and the beta tutor that builds pieces (S5) share the
   runner, the board and the contract. Bring them together into one path once Chris has run both, and keep scrolling
   lesson mode until he retires it.
4. **Spoken answers everywhere in the session.** Every boss mode works under the director, judged the same way as in a
   normal lesson.
   Every beta lesson holds at least one activity the child answers aloud (12-28). The planner is asked for it,
   `addSpokenPiece` adds one when it is missing, and `offered` keeps the lesson from ending without it (`beta/`).
   No spoken question holds a child ("no matter what i say, it wont continue forward", 12-29). The decisions model judges and moves on, as in a
   normal lesson. "How did you know?" ends after any answer; any other question ends after three tries or silence, with the answer said
   kindly. Only the child's own words are an answer: what the app sends for Pip is marked `host`. Enforced by
   `directedSpoken.workspace.test.tsx` and `LuminaAIContext.runtime.test.tsx`.
   A question with an answer is answered by Pip from the child's recording, never from its transcript ("go back to the boss mode where
   the tutor responds, decisions API hears her response, then moves forward", 2027-01-02). She is told the question, its key and, for a
   speech sound, to listen for the sound (`sendSpokenQuestion`, `for_a_spoken_answer`, `OpenAILiveSession.ask`). The director writes only
   what needs no ear. Enforced by `directedSpoken.workspace.test.tsx` and `backend/tests/test_openai_live.py`.
   A reply that is too slow is said as "Can you say that one more time?", so the question stays answerable, and only the child's own work
   counts as them being busy, never a judge's note (kindergarten lessons, 12-29). A child who cannot read and has not started hears the
   task again after 10 seconds (`beta/quiet.ts`, `quiet.test.ts`). Pip names the lesson in plain words, never the standard's text
   (`topicWords.ts`).
   What an activity knows reaches the tutor through the boss runtime, never by a line written in the activity (letter S lesson, 12-29; Chris:
   "method is as important as outcome"): a tap to hear something is said as asked (`hearLine`); a wrong pick on work that is only submitted
   when right is a wrong answer (`noteTry`); lines written ahead are given what is so when the task is right (`whenRight`); a child's sound is
   listened to by the decisions model before Pip replies (`withHearing`), and a hum with no words in it is still their turn. Held by
   `hearLine.test.ts`, `sortedPicks.test.ts`, `directedSpoken.workspace.test.tsx` and `backend/tests/test_openai_live.py`.
   A child who cannot read hears the task again from a button in place of its sentence (`ui/spokenPrompts.tsx`).
   The beta never puts up an activity whose boss refused its content, and gives a pre-reader the ones on a boss first (`heardFirst`,
   `tutorWiring.test.ts`); once an idea has had one of those, no other follows. Pip never says the child did what they did not (`leave.test.ts`),
   and no line announces an activity: it comes up and she teaches it. A right placement is checked within about a second at the child's own
   pace, a wrong one after its whole window (`stillness.test.ts`). A count the child has begun is not taken away (`board.test.ts`).
   A child who says "I don't know" is helped before they are told; every tap on the opening board is answered; an activity is at most five
   problems (`countingLesson.test.ts`).
5. **Content made for the idea.** Improve the objective, the schemas and the handoff to the generators, and grow the
   canvas library toward many canvases built for single assignments (§1, Chris's direction of 12-29, not yet proven).
   A trial of a more flexible question slot in the general primitives is being built and is not proven yet.
6. **The evidence loop.** Saved ways, misses and the child agent's notes choose tomorrow's first objective and piece.
7. **Measure every session.** Each Live run is read against the pass bar in D7, and the numbers go in the reply.

Open questions for Chris:

- Do play days (the preschool canvases, three sessions a day) move into the tutor session, or stay their own surface?
- When does the beta replace today's lesson mode as the default?
- May the child agent save its own notes, or only suggest them?
- How does a lesson find the right canvas for its objective at runtime, given that the subskill link on a canvas is a QA
  record and is never read when a lesson is served?
- When does a new canvas get made for an assignment: ahead of time in bulk, or by the live author when nothing fits
  (and how does that avoid the latency that sank the agent manifest)?
- Where do canvases stop and native primitives start? Literacy has needed the word library, the mic and tutor wiring
  that a canvas does not have.
