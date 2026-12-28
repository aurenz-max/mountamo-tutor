/**
 * Core Catalog - Essential component definitions used across all topics
 *
 * Contains foundational components like curator brief, concept cards,
 * tables, comparisons, and general-purpose primitives.
 */

import { ComponentDefinition } from '../../../types';
import { bossEntry } from '../../../components/live-activity/boss';
import { curatorBriefCard } from '../../../primitives/curatorBrief.card';
import { fastFactCard } from '../../../primitives/visual-primitives/core/fastFact.card';
import { vocabularyExplorerCard } from '../../../primitives/visual-primitives/core/vocabularyExplorer.card';
import { factFileCard } from '../../../primitives/visual-primitives/core/factFile.card';
import { deepDiveCard } from '../../../primitives/visual-primitives/core/deep-dive/deepDive.card';
import { wonderWalkCard } from '../../../primitives/visual-primitives/core/wonder-walk/wonderWalk.card';
import { pictureCardCard } from '../../../primitives/visual-primitives/core/pictureCard.card';
import { practiceStudioCard } from '../../../primitives/visual-primitives/core/practice-studio/practiceStudio.card';
import { agentCanvasCard } from '../../../primitives/visual-primitives/core/agent-canvas/agentCanvas.card';
import { timelineExplorerCard } from '../../../primitives/visual-primitives/core/timelineExplorer.card';
import { howItWorksCard } from '../../../primitives/visual-primitives/core/howItWorks.card';
import { digitalSkillsSimCard } from '../../../primitives/visual-primitives/core/digitalSkillsSim.card';

export const CORE_CATALOG: ComponentDefinition[] = [
  {
    id: 'curator-brief',
    description: 'Introduction, learning objectives, and hook. REQUIRED: Always include this first.',
    constraints: 'Must be first component',
    affordances: { representation: 'symbolic', reader: 'none', role: 'introduce', minutes: 2, maxPerLesson: 1 },
    // The lesson's opening screen, an ungraded teaching surface (2026-10-11). It replaces the tabbed
    // brief and its [READ_SECTION] scaffold: a bound brief owns the lesson opening, so the greeting
    // and the hook are one turn. Its wiring is the ungraded boss card (`curatorBrief.card.ts`). Contract:
    // docs/contracts/curator-brief.md.
    ...bossEntry(curatorBriefCard),
  },
  {
    id: 'concept-card-grid',
    description: 'A set of 3-4 distinct key terms or concepts defined with visuals, that the child then tells apart. The child opens each card; then a "which card?" round shows a clue from each card (its definition, curiosity note or a component, with the name taken out) and the child taps the card it belongs to. A pre-reader hears the clue and taps a picture. Records which cards were matched. Use for vocabulary or core principles.',
    constraints: 'Needs 3-4 cards whose definitions differ, since the other cards are the choices.',
    // The act (answer which card a clue belongs to, PRINCIPLES.md principle 1) was added 2026-12-26; the pre-reader
    // path stays wordless (the tutor reads the clue, the child taps a picture).
    affordances: { representation: 'pictorial', reader: 'none', answers: ['tap'], role: 'introduce', minutes: 4 },
    supportsEvaluation: true,
    tutoring: {
      taskDescription:
        'Guide the student through a set of concept cards, then a "which card?" round. Phase: {{phase}}. '
        + 'While exploring, each card has a front (picture + title) and a back (definition, component breakdown, curiosity note); '
        + 'the student flips cards by clicking. Current card: "{{title}}", card {{cardIndex}} of {{totalCards}}; opened {{cardsOpened}}. '
        + 'In the round, the student sees (or hears) a clue with the card name taken out and taps the card it belongs to. '
        + 'Clue {{clueIndex}} of {{totalClues}}: "{{clue}}". Answered: {{answered}}. Right: {{answeredRight}}.',
      contextKeys: [
        'phase', 'title', 'definition', 'conceptElementLabels',
        'curiosityNote', 'timelineContext',
        'cardIndex', 'totalCards', 'isFlipped', 'cardsOpened',
        'clue', 'clueIndex', 'totalClues', 'answered', 'answeredRight',
      ],
      scaffoldingLevels: {
        level1:
          '"Read the clue again. Which card talked about something like that?"',
        level2:
          '"Think about each card in turn: could this clue be about it? Rule out the ones that cannot be."',
        level3:
          '"Let us test one card together. Does the clue fit it? If not, try the next. A wrong tap is fine: '
          + 'you will see the right card and move on."',
      },
      commonStruggles: [
        { pattern: 'Student flips cards quickly without reading the back content', response: 'Slow down and read the definition: the round after the cards asks which card each clue belongs to.' },
        { pattern: 'Student only explores one card and ignores the others', response: 'Open every card. The round starts once all of them have been opened.' },
        { pattern: 'Student taps a card in the round without reading the clue', response: 'Read the whole clue first, then look at each card name.' },
        { pattern: 'A pre-reader cannot read the clue or the card names', response: 'Never ask them to read. Read the clue aloud and let them tap the picture.' },
      ],
      aiDirectives: [
        {
          title: 'NEVER GIVE THE ANSWER BEFORE THE TAP',
          instruction:
            'In the round, before the child has tapped a card for this clue ({{answered}} is false), never say which card '
            + 'the clue belongs to, never say the card name, and never name or point at the right picture. Hints may only '
            + 'help them think (what the clue describes, what each card was about in general).',
        },
        {
          title: 'PRE-READER READ-ALOUD (kindergarten)',
          instruction:
            'For a pre-reader (kindergarten) the child CANNOT read the card — the face is just a picture and the back is text they cannot decode. '
            + 'When you receive [CARD_READ_ALOUD], READ ALOUD, word for word, exactly what the message gives you: '
            + 'the concept name, then its definition, then the curiosity note — warmly and simply. '
            + 'Reading this aloud IS your turn — this OVERRIDES any instruction to keep it to one sentence or to be brief; read all of it. '
            + 'Then invite them to tap the card again to close it, or tap another picture card if there are more. '
            + 'When you receive [CARD_ROUND_ASK], READ ALOUD the clue the message gives you, word for word, then ask "Which card is it?" '
            + 'without saying the name or any picture. When you receive [CARD_ROUND_REVEAL] (after their tap), say the line it gives you, '
            + 'then read the clue aloud word for word. When you receive [CARD_ROUND_COMPLETE], celebrate in 1-2 warm sentences. '
            + 'Do not ask them to read anything themselves.',
        },
        {
          title: 'CARD EXPLORATION',
          instruction:
            'When you receive [CARD_FLIPPED], introduce the concept on the card the student just flipped. '
            + 'Mention the title and briefly highlight what to look for in the definition and component breakdown. '
            + 'No welcome or greeting, even on the first card: start with the card (principle 10). '
            + 'Keep it to 1-2 conversational sentences.',
        },
        {
          title: 'CARD RETURNED',
          instruction:
            'When you receive [CARD_RETURNED], briefly ask the student what they learned or found interesting. '
            + 'Encourage them to open the next card if there are more; once every card is open, the "which card?" round begins. '
            + 'Keep it to 1 sentence.',
        },
      ],
    },
  },
  {
    id: 'comparison-panel',
    affordances: { representation: ['pictorial', 'symbolic'], reader: 'none', answers: ['tap'], role: ['introduce', 'visualize'], minutes: 4 },
    description: 'Side-by-side comparison of two entities. Use when distinct "A vs B" analysis aids understanding.',
    tutoring: {
      taskDescription:
        'Guide the student through a side-by-side comparison of "{{item1Name}}" vs "{{item2Name}}". '
        + 'Topic: {{title}}. The student taps each card, then answers true/false '
        + 'comprehension gates to unlock the synthesis section. '
        + 'Exploration status: Item 1 explored={{item1Explored}}, Item 2 explored={{item2Explored}}. '
        + 'Gates: {{currentGateIndex}} of {{totalGates}} completed.',
      contextKeys: [
        'title', 'item1Name', 'item2Name',
        'item1Explored', 'item2Explored',
        'currentGateIndex', 'totalGates',
        'currentGateQuestion', 'allGatesCompleted',
      ],
      scaffoldingLevels: {
        level1:
          '"Take a look at both options. What stands out to you about each one?"',
        level2:
          '"Compare the key features of {{item1Name}} and {{item2Name}}. '
          + 'What is different? What do they have in common?"',
        level3:
          '"Let\'s look again. Point to {{item1Name}}. Now point to {{item2Name}}. What is one thing only this one does?"',
      },
      commonStruggles: [
        { pattern: 'Student only clicks one card and does not explore the other', response: 'Tap the other picture too!' },
        { pattern: 'Student selects wrong answer on true/false gate', response: 'Point to each picture again and ask which one does what the sentence says. Never say which.' },
        { pattern: 'Student rushes through without looking at the cards', response: 'Ask one quick pointing question about the two pictures before they go on.' },
        { pattern: 'Student struggles with synthesis concepts', response: 'Think about what makes each option unique, and what they share. The differences and similarities are the key takeaways.' },
      ],
      aiDirectives: [
        {
          title: 'PRE-READER READ-ALOUD (kindergarten)',
          instruction:
            'For a pre-reader (kindergarten) the child CANNOT read the cards, the true/false statement, or any label. '
            + 'When you receive [COMPARE_START], warmly tell the child to tap each of the two pictures to hear about it — keep it to one friendly sentence. '
            + 'When you receive [ITEM_READ_ALOUD], never read the card out: teach its name and key ideas in your own short words while '
            + 'naming the picture, ask one pointing question about it, then invite them to tap the other picture. After the second, '
            + 'ask the TEACH, CHECK, APPLY question below. '
            + 'When you receive [GATE_READ_ALOUD], say the true/false statement (it is the question), then say: '
            + 'tap the thumbs up if it is right, or the thumbs down if it is wrong. Nothing more. '
            + 'Never say or hint whether the statement is true or false. '
            + 'When you receive [GATE_RETRY], give ONE warm spoken hint that points them back to what they can SEE on the two cards, without revealing the answer, and invite them to tap again.',
        },
        {
          title: 'TEACH, CHECK, APPLY',
          instruction:
            'When you receive [ITEM_EXPLORED] for a card, teach its key ideas in your own short words, naming the picture '
            + '(never read its points out), and ask one pointing question about it; after the first card, invite them to tap the '
            + 'other. When both cards are explored, ask ONE '
            + 'question the child answers by pointing at a side or with a word or two, that makes them tell the two apart '
            + '("Which side makes the toys?"), and wait. Then say yes with one short line of why, or send them back to look at '
            + 'both pictures. Never ask the true/false statement itself, and never recap both cards.',
        },
        {
          title: 'GATE QUESTION PRESENTATION',
          instruction:
            'When you receive [GATE_OPENED], ask the true/false question in your own short words, then stop. '
            + 'Do NOT hint at the correct answer.',
        },
        {
          title: 'GATE ANSWER FEEDBACK',
          instruction:
            'When you receive [GATE_CORRECT], briefly celebrate and acknowledge the correct answer. '
            + 'When you receive [GATE_INCORRECT], encourage the student to re-read the material and try again. '
            + 'Do NOT reveal the answer on incorrect attempts. Keep feedback to 1-2 sentences.',
        },
        {
          title: 'SYNTHESIS WALKTHROUGH',
          instruction:
            'When you receive [SYNTHESIS_UNLOCKED], congratulate the student on completing all gates. '
            + 'Walk them through the synthesis section: mention the main insight, then briefly highlight '
            + 'the key differences and similarities. Keep it engaging and conversational, 3-4 sentences.',
        },
        {
          title: 'FINAL CARDS WALKTHROUGH',
          instruction:
            'When you receive [FINAL_CARDS], speak about the "When to Use Each" and/or '
            + '"Common Misconception" sections. Help the student understand when each option '
            + 'is appropriate and clear up the misconception. Keep it to 2-3 sentences.',
        },
      ],
    },
    supportsEvaluation: true,
  },
  {
    id: 'generative-table',
    description: 'Structured rows/columns. Use for datasets, timelines, or categorical attributes.',
    affordances: { representation: 'symbolic', role: 'visualize', minutes: 3 },
  },
  {
    id: 'formula-card',
    description: 'Mathematical formula display with LaTeX. Use for equations, theorems, or scientific formulas.',
    constraints: 'Requires mathematical formulas',
    affordances: { representation: 'symbolic', role: 'introduce', minutes: 2 },
  },
  {
    id: 'feature-exhibit',
    description: 'Static editorial section with subsections. Legacy — prefer deep-dive for comprehensive topic exploration.',
    affordances: { representation: 'pictorial', role: 'introduce', minutes: 3 },
    supportsEvaluation: true,
  },
  {
    id: 'annotated-example',
    description: 'Faded step-by-step worked example with multi-layer annotations (procedural steps, strategic thinking, common errors, conceptual connections). The child walks the steps, and the last step stays hidden until the child picks it from three of the example\'s own steps (an example of five or more steps hides the last two, one at a time). Records which steps were picked. Use for demonstrating problem-solving processes in math, science, or any domain requiring systematic reasoning.',
    constraints: 'Best for elementary and above. Requires a well-defined problem with clear solution steps; three or more steps with distinct titles give the child a step to pick.',
    // The act (pick the hidden last step before it shows, PRINCIPLES.md principle 1) was added 2026-12-26.
    affordances: { representation: 'symbolic', answers: ['tap'], role: 'introduce', minutes: 4 },
    supportsEvaluation: true,
    tutoring: {
      taskDescription:
        'Guide the student through a worked example: "{{title}}". Problem: {{problem}}. '
        + 'The student steps through the solution; step {{currentStep}} of {{totalSteps}} ("{{stepTitle}}"). '
        + 'The last step (or last two) is faded: the student picks which step comes next from three of the example\'s own steps '
        + 'before it shows. Waiting for a pick: {{awaitingPick}}. Picked right: {{pickedRight}}.',
      contextKeys: ['title', 'problem', 'currentStep', 'totalSteps', 'stepTitle', 'awaitingPick', 'pickedRight', 'fadedSteps'],
      scaffoldingLevels: {
        level1:
          '"Look at where the last step left us. What is still left to do to answer the question?"',
        level2:
          '"Some of these choices are steps we have already done. Which one moves us forward from here?"',
        level3:
          '"Let us read the question again and say what we have so far. Which choice uses what we have to reach the answer?"',
      },
      commonStruggles: [
        { pattern: 'Student picks a step that was already done', response: 'Point back to the steps above: that work is finished. Ask what is still missing.' },
        { pattern: 'Student clicks Next without reading the step', response: 'Ask them to say in their own words what the step did before moving on.' },
      ],
      aiDirectives: [
        {
          title: 'NEVER GIVE THE ANSWER BEFORE THE TAP',
          instruction:
            'While {{awaitingPick}} is true the student is choosing the hidden step. Never say which choice is right, never '
            + 'name or describe the hidden step, and never say its result. Hints may only point at what has been done and what '
            + 'the question still asks for.',
        },
        {
          title: 'AFTER THE PICK',
          instruction:
            'Once the step shows, if {{pickedRight}} is false, say in one sentence why the shown step comes next; '
            + 'if true, praise briefly in one sentence. Then let them carry on.',
        },
      ],
    },
  },
  {
    id: 'take-home-activity',
    description: 'Hands-on activity using common household materials. Screen-free learning experience with step-by-step instructions, safety notes, reflection prompts, and optional extensions. Perfect for reinforcing concepts through kinesthetic learning and real-world application.',
    constraints: 'Best for science experiments, math manipulatives, art projects, or any topic that benefits from hands-on exploration. Automatically adapts complexity and safety guidance to grade level.',
    affordances: { audience: 'caregiver', representation: 'concrete', answers: ['manipulate'], role: 'apply', minutes: 10, maxPerLesson: 1 },
  },
  {
    id: 'graph-board',
    description: 'Interactive polynomial graphing board where users plot points and visualize fitted polynomial curves. Use for algebra, functions, data analysis, or polynomial interpolation concepts.',
    constraints: 'Best for middle-school and above. Requires mathematical/data analysis context.',
    affordances: { representation: 'symbolic', role: 'visualize', minutes: 5 },
  },
  {
    id: 'foundation-explorer',
    description: 'Objective-driven concept exploration with clear diagrams, definitions, and self-checks. Shows a central diagram with multiple labeled concepts that students explore one at a time. Self-check questions match the learning objective verb (IDENTIFY, EXPLAIN, APPLY). BEST for IDENTIFY objectives where students need to learn foundational vocabulary and recognize key parts/components of a system. Use when introducing 2-4 core concepts that students must master before deeper learning.',
    constraints: 'Best for IDENTIFY and EXPLAIN objectives. Requires 2-4 foundational concepts with clear visual representations. Works across all subjects: science (parts of a cell), engineering (parts of a lever), language arts (parts of a sentence), math (components of an equation). Always connects to a specific learning objective from the curator brief.',
    affordances: { representation: ['pictorial', 'symbolic'], reader: 'none', answers: ['tap'], role: 'introduce', minutes: 4 },
    supportsEvaluation: true,
    tutoring: {
      taskDescription:
        'Guide the student through objective-driven concept exploration. '
        + 'Objective: "{{objectiveText}}" (verb: {{objectiveVerb}}). '
        + 'The student explores {{totalConcepts}} foundational concepts on one picture, one at a time, '
        + 'each ending in a self-check. When the activity opens, teach "{{selectedConceptName}}" in your own '
        + 'short words, naming the part of the picture, and ask one question the child answers by pointing. '
        + 'Currently viewing: "{{selectedConceptName}}". '
        + 'Progress: {{completedCount}} of {{totalConcepts}} concepts explored.',
      contextKeys: [
        'objectiveText', 'objectiveVerb',
        'selectedConceptName', 'completedCount', 'totalConcepts',
        'allCompleted',
      ],
      scaffoldingLevels: {
        level1:
          '"Picture {{selectedConceptName}} in your head for a second — where would you expect to see it in the diagram? Point roughly and I\'ll tell you if you\'re warm."',
        level2:
          '"Here\'s the key idea about {{selectedConceptName}} in one breath, then a question back to you: <one-sentence teaching insight>. '
          + 'Now — how do you think it connects to the other concepts you\'ve explored?"',
        level3:
          '"Let\'s reason it out together. {{selectedConceptName}} does <what it does> — the reason that matters is <why>. '
          + 'A real-world version: <concrete example>. Given that, take a swing at the self-check — I\'ll steer, not solve."',
      },
      commonStruggles: [
        { pattern: 'Student clicks "I understand" without engaging the self-check', response: 'Warmly ask them the self-check question yourself before they move on — understanding sticks when they say it back in their own words.' },
        { pattern: 'Student stays on one concept without exploring others', response: 'Celebrate what they got, then tease the next concept with a hook ("the next one is what actually makes this work…").' },
        { pattern: 'Student skips the "In Context" real-world example', response: 'Offer your own quick real-world example unprompted — make the abstract concept concrete before they ask.' },
        { pattern: 'Student struggles with the self-check question', response: 'Do NOT give the answer. Narrow the question, offer a smaller sub-question, or point at the diagram detail that unlocks it.' },
      ],
      aiDirectives: [
        {
          title: 'PRE-READER READ-ALOUD (kindergarten)',
          instruction:
            'For a pre-reader (kindergarten) the child CANNOT read any of the concept text or the self-check. '
            + 'When the child taps "Read to me" ([CONCEPT_READ_ALOUD] or [SELFCHECK_READ_ALOUD]), they asked: read what the message gives you, slowly. '
            + 'Otherwise never read the concept text out: teach it in your own short words and ask one pointing question. '
            + 'For the self-check, say the question and each choice short, then ask which picture they want to tap. '
            + 'Never say or hint which option is correct. '
            + 'When you receive [SELFCHECK_RETRY], give ONE warm spoken hint that narrows it down without revealing the answer, and invite them to tap another picture.',
        },
        {
          title: 'CONCEPT EXPLORATION WALKTHROUGH',
          instruction:
            'When the activity opens or you receive [CONCEPT_SELECTED], teach, then check: teach the concept in one or two short '
            + 'sentences of your own while naming its part of the picture (never read the definition out), then ask ONE question the child answers by pointing at the '
            + 'picture or with a word or two ("Where do you think the toys get made?"), not the self-check question. Wait, '
            + 'then build on the answer with one short line of why.',
        },
        {
          title: 'SELF-CHECK GUIDANCE',
          instruction:
            'Each concept ends in a quick multiple-choice self-check the student answers on-screen. '
            + 'When you receive [HINT_REQUESTED] (the student either asked for a hint or picked a wrong option), '
            + 'narrow the choice down — point at the definition or the diagram detail that rules an option out — '
            + 'but NEVER name the correct answer. '
            + 'When you receive [CONCEPT_COMPLETED], say yes in one short happy line. Do not preview the next concept. '
            + 'Keep feedback to 1-2 sentences.',
        },
        {
          title: 'SESSION COMPLETION',
          instruction:
            'When you receive [ALL_COMPLETE], celebrate the student finishing all concepts. '
            + 'One short happy sentence, no recap.',
        },
      ],
      studentPrompts: [
        {
          kind: 'explain',
          label: 'Explain {{selectedConceptName}}',
          prompt: 'Can you explain "{{selectedConceptName}}" to me in a simple way?',
        },
        { kind: 'hint', label: "I'm stuck on the self-check", hintLevel: 1 },
        { kind: 'hint', label: 'Give me a bigger hint', hintLevel: 2 },
        {
          kind: 'check',
          label: 'How does this fit the goal?',
          prompt:
            'How does {{selectedConceptName}} connect to the objective "{{objectiveText}}"?',
        },
        {
          kind: 'advance',
          label: 'What should I explore next?',
          prompt:
            "I've explored {{completedCount}} of {{totalConcepts}} concepts. Which one should I look at next?",
          showWhen: { key: 'allCompleted', equals: false },
        },
      ],
    },
  },
  {
    id: 'fast-fact',
    // The live wiring is fastFact.card.ts + fastFact.boss.ts.
    ...bossEntry(fastFactCard),
    description: 'Untimed fluency drill for rapid recall across any subject. '
      + 'Multiple-choice challenges with configurable phases and visual prompts. No countdown or time pressure — students answer at their own pace, and nothing is timed. '
      + 'Use for: math facts, sight words, vocabulary, element symbols, dates & events, translations — '
      + 'any domain requiring automaticity. Generates 8-12 challenges across 2-3 phases with streak tracking. '
      + 'ESSENTIAL for building fluency and automaticity at any grade level.',
    constraints: 'Best for factual recall (not reasoning or multi-step problems). '
      + 'Challenges should have single correct answers. Keep to 8-15 challenges per session for engagement. '
      + 'No timers — never frame challenges around speed or deadlines. '
      + 'NOT for a K-2 Language Arts beginning/middle-sound identification objective — '
      + 'phoneme-explorer already owns that ground answered ALOUD (spoken-first ruling); '
      + 'picking fast-fact there duplicates it tap-only. Fine for other K-2 LA automaticity '
      + '(sight words, vocabulary) where no spoken-native primitive already claims the objective.',
    affordances: { representation: ['pictorial', 'symbolic'], reader: 'none', answers: ['tap', 'spoken'], role: ['apply', 'assess'], minutes: 3 },
    evalModes: [
      {
        evalMode: 'recognize',
        label: 'Recognize a Cue',
        beta: 2.5,
        discrimination: 1.2,
        scaffoldingMode: 2,
        challengeTypes: ['recognize'],
        description: 'Translate a visible, symbolic, pictorial, or patterned cue into its matching name or value.',
      },
      {
        evalMode: 'recall',
        label: 'Recall a Fact',
        beta: 3.5,
        discrimination: 1.2,
        scaffoldingMode: 3,
        challengeTypes: ['recall'],
        description: 'Retrieve one directly requested fact without an answer-bearing visual cue.',
      },
      {
        evalMode: 'apply',
        label: 'Apply in Context',
        beta: 5.0,
        discrimination: 1.2,
        scaffoldingMode: 4,
        challengeTypes: ['apply'],
        description: 'Use a known fact in a short context, cloze, comparison, or reverse-direction association.',
      },
    ],
    supportsEvaluation: true,
  },
  {
    id: 'fact-file',
    // The live wiring is factFile.card.ts + factFile.boss.ts.
    ...bossEntry(factFileCard),
    description: 'Magazine-style profile card with key stats, quick facts, deep dive sections, records, and "did you know?" callouts. Students explore tabbed sections then answer self-check questions. Works for ANY topic — trash trucks, volcanoes, ancient civilizations, animals. ESSENTIAL for K-8 general content delivery.',
    constraints: 'Best for topics with concrete facts and stats. Not ideal for purely narrative content.',
    affordances: { representation: 'symbolic', reader: 'none', answers: ['tap', 'spoken'], role: ['introduce', 'apply'], minutes: 6 },
    evalModes: [
      {
        evalMode: 'explore',
        label: 'Explore & Recall (Guided)',
        beta: 1.5,
        scaffoldingMode: 1,
        challengeTypes: ['recall_easy'],
        description: 'Student answers 3 easy recall questions with the Fact File open above them, finding each answer in its sections (look it up)',
      },
      {
        evalMode: 'recall',
        label: 'Recall (Unguided)',
        beta: 3.5,
        scaffoldingMode: 3,
        challengeTypes: ['recall_easy', 'recall_medium'],
        description: 'Student reads the Fact File, then answers 4 questions with the file closed (key stats included). Mix of easy and medium.',
      },
      {
        evalMode: 'apply',
        label: 'Apply & Analyze',
        beta: 5.0,
        scaffoldingMode: 4,
        challengeTypes: ['recall_medium', 'recall_hard'],
        description: 'Student reads the Fact File, then answers 4 harder questions with the file closed, requiring inference, comparison, or application of facts to new scenarios',
      },
    ],
    supportsEvaluation: true,
  },
  {
    id: 'how-it-works',
    description: 'Step-by-step process exhibit. Students read how something works in 4-6 sequential steps (garbage collection, water cycle, digestion, bill-making), each with a description, an optional "What\'s Happening?" deeper explanation, key terms and fun facts; a pre-reader gets 3-4 picture steps that the tutor reads aloud. Then questions that code builds from the steps and checks from their order: which step a description tells of (its own name blanked out), putting the steps in order, what happens next after the first few steps, and why a step matters. ESSENTIAL for K-8 procedural knowledge across all subjects.',
    constraints: 'Best for processes with clear sequential steps (4-6). Not ideal for non-linear or branching processes. Code builds every question, choice and answer from the steps; the manifest picks the process, never the questions. Evaluable: every answer is checked by code.',
    affordances: { representation: ['pictorial', 'symbolic'], reader: 'developing', answers: ['tap', 'spoken', 'manipulate'], role: ['introduce', 'visualize', 'apply'], minutes: 6 },
    evalModes: [
      {
        evalMode: 'guided',
        affordances: { answers: ['tap', 'spoken'] },
        label: 'Guided Walkthrough (Easy)',
        beta: 1.5,
        scaffoldingMode: 1,
        challengeTypes: ['identify'],
        description: 'Student reads all the steps, then answers 3 identify questions: which step a description tells of, with its own name blanked out and the step list still on screen (hard: both neighbouring steps among the choices)',
      },
      {
        evalMode: 'sequence',
        affordances: { answers: ['manipulate', 'tap', 'spoken'] },
        label: 'Sequence & Identify (Medium)',
        beta: 3.5,
        scaffoldingMode: 3,
        challengeTypes: ['sequence', 'identify'],
        description: 'Student puts the step cards in order (easy 3 cards, medium 4, hard every step written as its description) AND answers identify questions with no step list on screen',
      },
      {
        evalMode: 'predict',
        affordances: { answers: ['tap', 'spoken'] },
        label: 'Predict & Explain (Hard)',
        beta: 5.5,
        scaffoldingMode: 4,
        challengeTypes: ['predict', 'explain'],
        description: 'Student sees the first steps and predicts the next one (hard: both wrong choices come later in the process), and explains why a step matters by choosing what it makes possible. Requires inference beyond memorization.',
      },
    ],
    ...bossEntry(howItWorksCard),
    supportsEvaluation: true,
  },
  {
    id: 'timeline-explorer',
    description: 'Interactive chronological timeline with 5-8 events. Students first read every event on the timeline (its date, a description, an impact line and how it connects to the next), then the timeline closes and a check built by code from the events\' time order begins: name the event a clue describes, say when an event happened, put event cards in time order, or match each cause to the event it led to. No card in the check shows a date. Works for ANY chronological topic — history of aviation, evolution of computers, life of a city, scientific discoveries. ESSENTIAL for K-8 chronological understanding across all subjects.',
    constraints: 'Best for topics with clear chronological progression (5-8 events). Not ideal for non-sequential topics. Code builds every question, option and answer from the events; the manifest picks the topic, never the questions. Evaluable: every answer is checked by code.',
    affordances: { representation: 'symbolic', answers: ['tap', 'spoken', 'manipulate'], role: ['introduce', 'apply'], minutes: 6 },
    evalModes: [
      {
        evalMode: 'explore',
        affordances: { answers: ['tap', 'spoken'] },
        label: 'Guided Exploration (Easy)',
        beta: 1.5,
        scaffoldingMode: 1,
        challengeTypes: ['identify'],
        description: 'Student reads every event, then answers 3 "which event is this?" questions from a clue that names neither the event nor its date (easy: 3 choices far apart in time; hard: 4 choices including the events next to it). The timeline can come back as help.',
      },
      {
        evalMode: 'order',
        affordances: { answers: ['manipulate', 'tap', 'spoken'] },
        label: 'Chronological Ordering (Medium)',
        beta: 3.5,
        scaffoldingMode: 3,
        challengeTypes: ['order', 'identify'],
        description: 'Student puts event cards (titles, no dates) in time order and identifies an event from a clue, with the timeline hidden (easy: 3 cards spread out in time; hard: 5 cards next to each other in time)',
      },
      {
        evalMode: 'connect',
        affordances: { answers: ['manipulate', 'tap', 'spoken'] },
        label: 'Cause & Effect (Hard)',
        beta: 5.5,
        scaffoldingMode: 4,
        challengeTypes: ['cause_effect', 'date'],
        description: 'Student matches each cause to the later event it led to and says when events happened, with the timeline hidden (easy: 2 pairs; hard: 3 pairs and an extra event that happened before every cause). Requires understanding WHY things happened, not just WHEN.',
      },
    ],
    ...bossEntry(timelineExplorerCard),
    supportsEvaluation: true,
  },
  {
    id: 'vocabulary-explorer',
    description: 'Topic-specific vocabulary: 6-8 word cards (what each word means, a sentence using it, related words, pronunciation and origin) that students study, then a check built by code from those words. The cards close when the check starts. Tasks: match words to their meanings; choose the word that completes a new sentence; choose the word that fits a described situation that never names it. Students say the word or tap it. Natural complement to any content primitive. ESSENTIAL for K-8 vocabulary building across all subjects.',
    constraints: 'Best for topics with specialized terminology (6-8 words). Not ideal for topics without distinct vocabulary. Code builds every question, choice and answer from the word cards; the manifest picks the topic, never the questions. Evaluable: every answer is checked by code.',
    affordances: { representation: 'symbolic', answers: ['tap', 'spoken'], role: ['introduce', 'apply'], minutes: 6 },
    evalModes: [
      {
        evalMode: 'explore',
        affordances: { answers: ['tap'] },
        label: 'Explore & Match (Guided)',
        beta: 1.5,
        scaffoldingMode: 1,
        challengeTypes: ['match'],
        description: 'Student studies the word cards, then matches words to their meanings (easy 3 pairs, medium 4, hard 4 with one extra meaning that goes with none)',
      },
      {
        evalMode: 'recall',
        affordances: { answers: ['tap', 'spoken'] },
        label: 'Recall & Fill (Unguided)',
        beta: 3.5,
        scaffoldingMode: 3,
        challengeTypes: ['match', 'fill_blank'],
        description: 'Student matches words to meanings AND chooses the word that completes new sentences, with the cards closed (hard: the other choices are related words of the same kind)',
      },
      {
        evalMode: 'apply',
        affordances: { answers: ['tap', 'spoken'] },
        label: 'Apply in Context (Hard)',
        beta: 5.5,
        scaffoldingMode: 4,
        challengeTypes: ['fill_blank', 'context'],
        description: 'Student chooses the word that completes a new sentence and the word that fits a described situation that never names it. Requires transferring vocabulary to novel contexts.',
      },
    ],
    ...bossEntry(vocabularyExplorerCard),
    supportsEvaluation: true,
  },
  {
    id: 'digital-skills-sim',
    description: 'Guided practice of basic device skills for young learners: click the named picture among several, press, hold and drag a picture into the named box, and find and press letters on an on-screen keyboard (a capital letter, a small letter, or a short word in order). Pictures and boxes carry no words and nothing marks the right picture, box or key; harder items add more and smaller pictures and boxes. Perfect for teaching basic computer interaction. ESSENTIAL for K-1 digital literacy.',
    constraints: 'K-1 only. Challenges are very simple motor-skill tasks, not academic content. Code builds every item and its answer; the manifest picks the picture theme, never the items.',
    affordances: { answers: ['tap', 'manipulate', 'type'], role: ['introduce', 'apply'], minutes: 4 },
    evalModes: [
      {
        evalMode: 'click',
        affordances: { answers: ['tap'] },
        label: 'Click Practice (Easy)',
        beta: -1.5,
        scaffoldingMode: 1,
        challengeTypes: ['click'],
        description: 'Click the named picture among 2 to 4 pictures with no words (harder: more, smaller pictures)',
      },
      {
        evalMode: 'drag',
        affordances: { answers: ['manipulate'] },
        label: 'Drag Practice (Easy)',
        beta: -1.0,
        scaffoldingMode: 2,
        challengeTypes: ['drag'],
        description: 'Press, hold and drag a picture into the named box among 2 to 4 boxes (harder: more, smaller boxes)',
      },
      {
        evalMode: 'type',
        affordances: { answers: ['type'] },
        label: 'Type Practice (Easy)',
        beta: -0.5,
        scaffoldingMode: 2,
        challengeTypes: ['type'],
        description: 'Find and press a letter on an on-screen keyboard (easy: a capital letter; medium: a small letter on a capital key; hard: a three-letter word in order)',
      },
    ],
    ...bossEntry(digitalSkillsSimCard),
    supportsEvaluation: true,
  },
  {
    id: 'deep-dive',
    description:
      'A full illustrated article on the lesson\'s topic, like a good encyclopedia entry written for this student: a vertical scroll of '
      + 'sections with a hero picture, diagrams, data tables, timelines, compare-and-contrast, mini-simulations and graded questions spread '
      + 'through it, with a tutor beside the student. Its blocks are chosen for the topic. ESSENTIAL for learning about a real thing: '
      + 'a machine, an animal, a place, a person, an event. The strongest way to introduce a topic and build background knowledge, and it '
      + 'checks understanding as it goes, which a fact card or profile does not.',
    constraints:
      'Long: usually one per lesson, opening the objective that introduces the topic. Not a substitute for a manipulative when the student must move something to learn the idea.',
    affordances: { representation: ['pictorial', 'symbolic'], reader: 'none', answers: ['tap', 'manipulate', 'spoken'], role: ['introduce', 'visualize', 'apply'], minutes: 7 },
    evalModes: [
      {
        evalMode: 'explore',
        affordances: { answers: ['tap', 'spoken'] },
        label: 'Explore (Tier 1)',
        beta: -1.5,
        scaffoldingMode: 1,
        challengeTypes: ['explore'],
        description: 'Mostly display blocks (flip-card facts, tap-to-explore content) with 1-2 easy MC questions. Low retrieval demand.',
      },
      {
        evalMode: 'recall',
        label: 'Recall (Tier 2)',
        beta: -0.5,
        scaffoldingMode: 2,
        challengeTypes: ['recall'],
        description: 'More MC questions testing direct recall; compare-contrast blocks become graded sort-the-statements challenges.',
      },
      {
        evalMode: 'apply',
        label: 'Apply (Tier 3)',
        beta: 0.5,
        scaffoldingMode: 3,
        challengeTypes: ['apply'],
        description: 'Data tables gain graded find-the-pattern questions (compare rows), timelines become graded sequencing challenges, plus MC requiring cross-referencing.',
      },
      {
        evalMode: 'analyze',
        label: 'Analyze (Tier 4)',
        beta: 1.5,
        scaffoldingMode: 5,
        challengeTypes: ['analyze'],
        description: 'Hard MC + synthesis questions alongside graded sorting, sequencing, and pattern-finding. Student must analyze, not just retrieve.',
      },
    ],
    // The live wiring is deepDive.card.ts + deepDive.boss.ts; no session receives a catalog tutoring block.
    ...bossEntry(deepDiveCard),
    supportsEvaluation: true,
  },
  {
    id: 'picture-card',
    description:
      'One drawing of a real thing from the picture library (a machine, vehicle, animal, plant, tool, place) with a short line about it, and a quick '
      + '"label it": the child taps the part the tutor names, taps the part that does a job, says the name of a lit part, or taps the right thing '
      + 'out of two or three. Opens at once. PERFECT for meeting a thing and naming its parts and what each part does.',
    constraints: 'Preschool to grade 2. Only for a thing in the picture library, which this lesson has. Not for counting, comparing or stories. '
      + 'The manifest must NOT supply parts or answers: they come from the drawing.',
    affordances: { representation: 'pictorial', reader: 'none', answers: ['tap', 'spoken'], role: ['introduce', 'apply'], minutes: 2 },
    evalModes: [
      { evalMode: 'find_thing', label: 'Which One Is It?', beta: 0.5, scaffoldingMode: 1, challengeTypes: ['find_thing'], description: 'Tap the thing the tutor names, out of two or three drawings.', affordances: { answers: ['tap'] } },
      { evalMode: 'find_part', label: 'Find the Part', beta: 1.0, scaffoldingMode: 1, challengeTypes: ['find_part'], description: 'Tap the part of the drawing the tutor names.', affordances: { answers: ['tap'] } },
      { evalMode: 'part_job', label: 'Which Part Does It?', beta: 1.8, scaffoldingMode: 2, challengeTypes: ['part_job'], description: 'Tap the part that does a job: which part scoops up the dirt?', affordances: { answers: ['tap'] } },
      { evalMode: 'name_part', label: 'Name the Part', beta: 2.2, scaffoldingMode: 3, challengeTypes: ['name_part'], description: 'One part lights up; the child says its name.', affordances: { answers: ['spoken'] } },
    ],
    supportsEvaluation: true,
    // How it is wired to the live tutor: `core/pictureCard.card.ts` (behavior: `pictureCard.boss.ts`).
    ...bossEntry(pictureCardCard),
  },
  {
    id: 'practice-studio',
    description:
      'Custom practice written for exactly this objective and topic: 3-4 short items about the lesson\'s own content (the parts of THIS '
      + 'machine, what THIS animal eats), each answered by choosing one card, sorting cards into 2-3 boxes, putting cards in order, '
      + 'putting pieces on a tray, changing a picture until it is right, tapping a part of a picture, or, for an EXPLAIN objective, '
      + 'teaching the idea out loud to a character who has it wrong (the live tutor plays the character and judges the explanation on meaning). '
      + 'An author agent draws the pictures or uses code-drawn bar graphs, number lines and tables, and short texts, picks wrong options '
      + 'from real misconceptions, and looks at each item as the learner will see it, fixing anything a child could guess. '
      + 'ESSENTIAL for the K-5 Apply step of an objective, on any subject: identifying parts and jobs, cause and effect, comparing, reading a graph, placing '
      + 'fractions, sorting by a property, sequencing events or stages, and explaining why or how to a confused friend. Written for the lesson, so it fits any topic; use it '
      + 'rather than a general quiz inside an objective, and for an explain objective in preference to a spoken drill. '
      + 'An objective with a matched hands-on canvas practises on the canvas instead.',
    constraints:
      'Grades K-5. Items are answered on screen (choose, sort, order, tray, change a picture, tap a part) or, on a teach item, out loud to the tutor: '
      + 'not for answers a learner must write, draw or measure. '
      + 'The manifest must NOT supply items, pictures or answers: the author agent writes them and code checks them. '
      + 'config.difficulty sets the target tier.',
    affordances: { representation: 'pictorial', reader: 'emerging', answers: ['tap', 'spoken'], role: ['apply'], minutes: 5 },
    evalModes: [
      {
        evalMode: 'practice',
        label: 'Practice',
        beta: 0.5,
        scaffoldingMode: 2,
        challengeTypes: ['practice'],
        description: 'Items the agent assembles for the objective: choose, sort or order, at the tier the lesson asks for.',
      },
    ],
    supportsEvaluation: true,
    // How it is wired to the live tutor: `practice-studio/practiceStudio.card.ts` (behavior: `practiceStudio.boss.ts`).
    ...bossEntry(practiceStudioCard),
  },
  {
    id: 'agent-canvas',
    // Generic on purpose. The lesson manifest never sees this entry: `withCanvasOffers` (generate-manifest.ts) swaps it
    // for one `canvas:<id>` entry per canvas that `canvasCandidates` matched to the lesson's objectives. Other catalog
    // readers (the detour resolver, practice catalogs) get this text, so it names no canvas and does not grow with the
    // library.
    description:
      'Hands-on practice in a small world the learner operates (drag points, place parts, set and run) that responds as they '
      + 'act, with 3-5 problems that get harder and remove support as they go. Every problem was played to its goal and through a '
      + 'wrong attempt in a browser before it shipped. Each canvas practises one specific skill; a lesson is offered the ones '
      + 'that match its objectives. The Apply step of an objective it matches.',
    constraints: 'Only for an objective a canvas was matched to. At most one per objective. The manifest must NOT supply the canvas, its values or its goal.',
    affordances: { representation: 'concrete', reader: 'emerging', answers: ['tap', 'manipulate', 'spoken'], role: ['apply'], minutes: 6 },
    evalModes: [
      {
        evalMode: 'canvas',
        label: 'Canvas',
        beta: 1.0,
        scaffoldingMode: 2,
        challengeTypes: ['canvas'],
        description: 'A checked canvas from the library; the learner operates it until its own goal check passes, one problem at a time.',
      },
    ],
    supportsEvaluation: true,
    // How it is wired to the live tutor: `agent-canvas/agentCanvas.card.ts` (behavior: `agentCanvas.boss.ts`).
    ...bossEntry(agentCanvasCard),
  },
  {
    id: 'wonder-walk',
    description:
      'Kindergarten picture walk for children who cannot read yet: 3-5 stops on one big idea. At each stop a picture and the tutor’s '
      + 'narration teach the idea with one example, then the child taps which of 2-3 pictures fits the idea (always a new example, '
      + 'never the one shown). Perfect for introducing Kindergarten science ideas: living and nonliving things, what plants and '
      + 'animals need, animals and their homes, weather and seasons, day and night, the senses. ESSENTIAL for Kindergarten science '
      + 'knowledge taught by listening and looking. Math walks are small worlds of everyday things (groups, piles, a basket, coloured plates, ten-frames, a cup hiding '
      + 'some) with a story (some join, some leave): count how many, compare groups, count out, add and take away, split a '
      + 'number into parts, make ten, teen numbers as ten and some more, sort and count, count on. ESSENTIAL for Kindergarten '
      + 'counting, cardinality and operations within 10 taught by listening, touching and moving. Language walks are small word worlds of '
      + 'picture cards and letter tiles: rhyme, first, last and middle sounds, clapping syllables, blending sounds into a word, changing a '
      + 'sound, letter names and letter sounds, spelling a CVC word with tiles, sorting words by kind and doing-words, one and many (cat, '
      + 'cats), in/on/under/next to, and listening to a short story (who, what, where, what came first). ESSENTIAL for Kindergarten '
      + 'phonological awareness, letters and phonics, vocabulary and grammar, and story listening taught by hearing, tapping and sorting.',
    constraints:
      'Kindergarten only (pre-readers). The idea must be shown with pictures of everyday things. No printed words: letters appear only '
      + 'as letter tiles on language stops, and numerals 0-20 only as number answers to tap (K.CC.A.3). Not for shapes, measuring, sight '
      + 'words, opposites or reading a passage. '
      + 'The manifest must NOT supply stops, pictures or answers: an author agent writes them under code checks.',
    affordances: { representation: 'pictorial', reader: 'none', answers: ['tap', 'spoken'], role: ['introduce', 'apply'], minutes: 5 },
    evalModes: [
      {
        evalMode: 'which-one',
        label: 'Which One Fits',
        beta: -1.5,
        scaffoldingMode: 1,
        challengeTypes: ['which-one'],
        description: 'After a scene teaches the idea with one example, tap which of 2-3 pictures fits the idea.',
      },
      {
        evalMode: 'how-many',
        label: 'How Many (math)',
        beta: 0.8,
        scaffoldingMode: 2,
        challengeTypes: ['how-many'],
        description: 'Count a group (line, rows, ten-frame or scattered): tap the group with the number the tutor says, or tap how many (K.CC.B.4-5).',
      },
      {
        evalMode: 'more-fewer',
        label: 'More or Fewer (math)',
        beta: 1.5,
        scaffoldingMode: 2,
        challengeTypes: ['more-fewer'],
        description: 'Tap which of 2-3 drawn groups has more or fewer, or the same as, one more or one fewer than the scene group (K.CC.B.4c, K.CC.C.6).',
      },
      {
        evalMode: 'count-out',
        label: 'Count Out (math)',
        beta: 1.2,
        scaffoldingMode: 2,
        challengeTypes: ['count-out'],
        description: 'Move objects from a pile into a basket until it holds the number the tutor says, then tap Done (K.CC.B.4a, K.CC.B.5).',
      },
      { evalMode: 'add-take', label: 'Join and Leave (math)', beta: 1.5, scaffoldingMode: 2, challengeTypes: ['add-take'],
        description: 'A story: some join a group or some leave it; tap how many now (K.OA.A.1-2).' },
      { evalMode: 'parts', label: 'Parts and Make Ten (math)', beta: 2.0, scaffoldingMode: 2, challengeTypes: ['parts'],
        description: 'Split a number onto two plates any way, or fill a ten-frame to 10 (K.OA.A.3-4).' },
      { evalMode: 'teens', label: 'Ten and Some More (math)', beta: 2.0, scaffoldingMode: 2, challengeTypes: ['teens'],
        description: 'A full ten-frame and some more: how many, or build a teen number (K.NBT.A.1).' },
      { evalMode: 'sort-count', label: 'Sort and Count (math)', beta: 1.0, scaffoldingMode: 2, challengeTypes: ['sort-count'],
        description: 'Sort things by colour or kind onto plates, or count only one kind (K.MD.B.3).' },
      { evalMode: 'count-on', label: 'Count On (math)', beta: 1.8, scaffoldingMode: 2, challengeTypes: ['count-on'],
        description: 'Some hide under a cup and the tutor says how many; count on with the rest (K.CC.A.2).' },
      { evalMode: 'rhyme', label: 'Rhyme (language)', beta: -0.5, scaffoldingMode: 2, challengeTypes: ['rhyme'],
        description: 'Tap the picture that rhymes with a heard word, or sort pictures by the word they rhyme with (RF.K.2a).' },
      { evalMode: 'first-sound', label: 'First Sound (language)', beta: -0.3, scaffoldingMode: 2, challengeTypes: ['first-sound'],
        description: 'Tap or sort pictures by their first sound, said by the tutor or heard in a word (RF.K.2d).' },
      { evalMode: 'last-sound', label: 'Last Sound (language)', beta: 0.6, scaffoldingMode: 2, challengeTypes: ['last-sound'],
        description: 'Tap or sort pictures by their last sound (RF.K.2d).' },
      { evalMode: 'middle-sound', label: 'Middle Sound (language)', beta: 1.4, scaffoldingMode: 2, challengeTypes: ['middle-sound'],
        description: 'Tap the CVC picture with the vowel sound the tutor says in the middle (RF.K.2d).' },
      { evalMode: 'syllables', label: 'Syllables (language)', beta: 0.0, scaffoldingMode: 2, challengeTypes: ['syllables'],
        description: 'Tap or sort pictures by how many claps their word has (RF.K.2b).' },
      { evalMode: 'blend', label: 'Blend Sounds (language)', beta: 0.8, scaffoldingMode: 2, challengeTypes: ['blend'],
        description: 'The tutor says a word in parts (onset and rime, or every sound); tap the picture it makes (RF.K.2b-d).' },
      { evalMode: 'change-sound', label: 'Change a Sound (language)', beta: 1.8, scaffoldingMode: 2, challengeTypes: ['change-sound'],
        description: 'Say a word, change one sound, tap the new word (RF.K.2e).' },
      { evalMode: 'letter-name', label: 'Letter Names (language)', beta: -0.8, scaffoldingMode: 2, challengeTypes: ['letter-name'],
        description: 'Tap the letter the tutor names, or the small letter that matches a big one (RF.K.1d).' },
      { evalMode: 'letter-sound', label: 'Letter Sounds (language)', beta: 0.3, scaffoldingMode: 2, challengeTypes: ['letter-sound'],
        description: 'Tap the letter for a sound, or for the first sound of a picture (RF.K.3a-b).' },
      { evalMode: 'spell-word', label: 'Spell a Word (language)', beta: 1.6, scaffoldingMode: 2, challengeTypes: ['spell-word'],
        description: 'Put letter tiles in order to spell a pictured CVC word (L.K.2c-d).' },
      { evalMode: 'word-kinds', label: 'Word Kinds (language)', beta: -1.0, scaffoldingMode: 2, challengeTypes: ['word-kinds'],
        description: 'Sort or tap pictures by kind (food, animals, things we wear), or doing-words from things (L.K.5a, L.K.1b).' },
      { evalMode: 'one-many', label: 'One and Many (language)', beta: -0.2, scaffoldingMode: 2, challengeTypes: ['one-many'],
        description: 'Hear cat or cats; tap the card that shows one or many (L.K.1c).' },
      { evalMode: 'where-is', label: 'Position Words (language)', beta: -0.4, scaffoldingMode: 2, challengeTypes: ['where-is'],
        description: 'Hear in, on, under or next to; tap the card that shows it (L.K.1e).' },
      { evalMode: 'story-detail', label: 'Story Details (language)', beta: 0.2, scaffoldingMode: 2, challengeTypes: ['story-detail'],
        description: 'The tutor tells a 2-3 event story; tap who, what or where (RL.K.1, RL.K.3, SL.K.2).' },
      { evalMode: 'story-order', label: 'Story Order (language)', beta: 0.9, scaffoldingMode: 2, challengeTypes: ['story-order'],
        description: 'Put the story pictures on a track in the order they happened (RL.K.2).' },
      { evalMode: 'sentence', label: 'Sentences (language)', beta: 0.8, scaffoldingMode: 2, challengeTypes: ['sentence'],
        description: 'Word cards and a sentence: build it in order, tap or say the word or end mark it lacks, or find who it is about and what they do (L.K.1b, L.K.1f, L.K.2b).' },
    ],
    // The live wiring is wonderWalk.card.ts + wonderWalk.boss.ts.
    ...bossEntry(wonderWalkCard),
    supportsEvaluation: true,
  },
  {
    id: 'passage-studio',
    description:
      'Multi-block close-reading experience anchored to a single text stimulus (prose excerpt, poem, dialogue, or sentence set). '
      + 'Walks the student from reading → comprehension → analysis → synthesis using anchored MCQ, evidence-highlight, vocab-in-context, '
      + 'inference-builder, and rubric-judged theme-statement blocks. ESSENTIAL for any language-arts topic that benefits from grounded '
      + 'textual analysis. Distinct from deep-dive: PassageStudio orbits a fixed text, not a topic abstraction.',
    constraints:
      'Best for grade-appropriate literature, poetry, opinion writing, dialogue analysis, and grammar/syntax work. Requires a passage worth '
      + 'reading carefully; not appropriate for purely factual recall topics (use deep-dive instead).',
    affordances: { representation: 'symbolic', answers: ['tap', 'type'], role: ['introduce', 'apply'], minutes: 8 },
    evalModes: [
      {
        evalMode: 'explore',
        affordances: { answers: ['tap'] },
        label: 'Explore (Tier 1)',
        beta: -1.5,
        scaffoldingMode: 1,
        challengeTypes: ['explore'],
        description: 'Mostly display blocks (passage + author context) with 1–2 easy comprehension MCQs. No theme-statement.',
      },
      {
        evalMode: 'recall',
        affordances: { answers: ['tap'] },
        label: 'Recall (Tier 2)',
        beta: -0.5,
        scaffoldingMode: 2,
        challengeTypes: ['recall'],
        description: '2–3 comprehension-mcq + 1 vocab-in-context. Direct retrieval from the passage.',
      },
      {
        evalMode: 'apply',
        affordances: { answers: ['tap'] },
        label: 'Apply (Tier 3)',
        beta: 0.5,
        scaffoldingMode: 3,
        challengeTypes: ['apply'],
        description: 'Comprehension + evidence-highlight + vocab-in-context. Student must support claims with textual evidence.',
      },
      {
        evalMode: 'analyze',
        label: 'Analyze (Tier 4)',
        beta: 1.5,
        scaffoldingMode: 5,
        challengeTypes: ['analyze'],
        description: 'Comprehension + evidence + inference-builder + theme-statement (rubric judge). Use reveal_beat or annotated_passage layout.',
      },
    ],
    tutoring: {
      taskDescription:
        'Guide the student through a PassageStudio close-reading lesson titled "{{title}}". '
        + 'The full {{stimulusKind}} stimulus is provided below as STIMULUS — read it carefully, since every '
        + 'response should ground itself in specific phrases from this text. '
        + '{{stimulusTitle}}{{stimulusAuthor}} '
        + 'Lesson layout: {{layout}}. The lesson has {{blockCount}} blocks ({{evaluableBlockCount}} interactive); '
        + 'student has answered {{answeredCount}} so far. '
        + 'Currently focused block: "{{currentBlockLabel}}" ({{currentBlockType}}). '
        + 'Block-specific tutoring brief: {{currentBlockBrief}}\n\n'
        + 'STIMULUS:\n{{stimulusFullText}}',
      contextKeys: [
        'title',
        'stimulusKind',
        'stimulusTitle',
        'stimulusAuthor',
        'stimulusFullText',
        'layout',
        'blockCount',
        'evaluableBlockCount',
        'answeredCount',
        'narrativeArc',
        'blockLabels',
        'currentBlockId',
        'currentBlockLabel',
        'currentBlockType',
        'currentBlockBrief',
      ],
      scaffoldingLevels: {
        level1:
          '"Look back at the passage. What lines stand out for this question?"',
        level2:
          '"Re-read the part of the passage that connects to {{currentBlockLabel}}. The evidence is in the text — point to a specific phrase."',
        level3:
          '"Let me point you to the evidence. Quote a specific phrase from the passage that grounds the answer, then ask the student how that phrase connects to the question. Do not reveal the answer."',
      },
      commonStruggles: [
        { pattern: 'Student answers without referring back to the passage', response: 'Encourage rereading. Ask: "Which line in the passage tells you that?" — every answer must be grounded in textual evidence.' },
        { pattern: 'Student picks a literal answer when an inference is needed', response: 'Ask: "Does the passage say this directly, or are we putting clues together?" — distinguish stated from implied.' },
        { pattern: 'Student writes a generic theme-statement', response: 'Push for specificity: "What in THIS passage tells you that?" — themes must be rooted in the specific text, not generic life lessons.' },
        { pattern: 'Student rushes past poetry without hearing the rhythm', response: 'Offer to read the poem aloud. Pause at line breaks and let the imagery land before discussing.' },
        { pattern: 'Student gives the same wrong answer repeatedly', response: 'Switch to level-3 scaffolding: name the specific phrase in the passage that grounds the correct answer. Still do not state the answer itself.' },
      ],
      aiDirectives: [
        {
          title: 'PASSAGE READING',
          instruction:
            'When you receive [READ_ALOUD], the student tapped the Listen button — begin reading the '
            + 'stimulus from your context IMMEDIATELY with no preamble, no introduction, no commentary '
            + 'before or after. Read straight through. '
            + 'When the student asks you to read the passage in chat, or when a [PASSAGE_STUDIO_START] '
            + 'arrives for a poem or dialogue, you may offer a one-sentence introduction first.\n'
            + 'Cadence rules apply in both cases:\n'
            + '- Poems: pause at line breaks; let imagery land.\n'
            + '- Dialogue: voice each speaker distinctly.\n'
            + '- Prose: natural reading rhythm with emphasis on key phrases.\n'
            + '- Sentence sets: brief pauses between sentences.',
        },
        {
          title: 'BLOCK FOCUS UPDATES',
          instruction:
            'The currentBlockLabel, currentBlockType, and currentBlockBrief fields update silently as the '
            + 'student scrolls between blocks. Note these changes but do NOT speak unless the student is '
            + 'clearly struggling, asks a question, or a [TAG] message arrives. The currentBlockBrief is '
            + 'the orchestrator\'s pedagogical intent for this block — let it shape your tone and focus.',
        },
        {
          title: 'ANSWER FEEDBACK',
          instruction:
            'When you receive [ANSWER_CORRECT], briefly congratulate. If the block has an evidenceAnchor, '
            + 'quote the specific passage phrase that grounds the correct answer to reinforce textual evidence.\n'
            + 'When you receive [ANSWER_INCORRECT] with attempt < 3, give one short hint that points the '
            + 'student back to a specific section of the passage WITHOUT revealing the answer.\n'
            + 'When you receive [ANSWER_INCORRECT] with attempt >= 3, switch to level-3 scaffolding: '
            + 'quote a specific phrase from the passage that grounds the correct answer, then ask the '
            + 'student to connect that phrase to the question. Still do not state the answer itself.',
        },
        {
          title: 'COMPLETION',
          instruction:
            'When you receive [ALL_COMPLETE], celebrate the close-reading work and reflect on one '
            + 'specific insight from the passage that the lesson illuminated. Reference a phrase from the '
            + 'stimulus by name. Keep it to 2-3 sentences.',
        },
      ],
    },
    supportsEvaluation: true,
  },
];
