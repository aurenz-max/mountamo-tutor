/**
 * Media Catalog - Component definitions for multimedia primitives
 *
 * Contains components for audio-visual content, flashcards, and image-based learning.
 */

import { ComponentDefinition } from '../../../types';

export const MEDIA_CATALOG: ComponentDefinition[] = [
  {
    id: 'media-player',
    description: 'Narrated listening-comprehension walkthrough. The live tutor VOICES a multi-segment story or explanation (3-4 segments), and after each segment the student answers a comprehension check about what they just HEARD — listen, then show you understood. Presentation adapts by reading band: kindergarteners get picture-answer checks with everything read aloud; readers get text checks. Each segment plays as a short animated film that follows the voice of the tutor: animals, vehicles, people and everyday things that move in painted places, close-ups, a look inside a machine or a body at work, or a change such as a seed growing. ESSENTIAL for oral comprehension, listen-and-answer objectives, narrated stories, holiday/history narratives, and any "listen to a passage and answer questions" task from K up.',
    constraints: 'Best when LISTENING is the channel: oral comprehension, listen-for-details, narrated story or process walkthroughs. 3-4 segments, one check per segment; students progress sequentially (3 attempts then reveal for readers; tap-until-correct pictures at K). BAND MAP: Kindergarten = listen_and_look (picture-primary check, fully voiced); Grade 1 = listen_for_details (short-text options, voiced); Grade 2+ = story_analysis (why/how/evidence/sequence questions). NOT for reading-a-text-with-evidence (interactive-passage), student read-aloud production (read-aloud-studio), or decoding practice (decodable-reader).',
    // Tag conservatively per docs/contracts/media-player.md — no reader-fit VERDICT file
    // exists yet (reimagining B1 landed the band split; B5 live confirmation is still
    // outstanding), so `reader` is deliberately omitted rather than inferred from the
    // tutor narration alone.
    affordances: { representation: ['pictorial', 'symbolic'], answers: ['tap'], role: 'apply', minutes: 6 },
    supportsEvaluation: true,
    evalModes: [
      {
        evalMode: 'listen_and_look',
        affordances: { representation: 'pictorial' },
        label: 'Listen & Look (PRE)',
        beta: -1.5,
        scaffoldingMode: 1,
        challengeTypes: ['listen_and_look'],
        description: 'Pre-reader (K): tutor voices each segment script + question + picture options in one beat; child taps the emoji picture for the main idea or key detail. Eliminate-until-correct.',
      },
      {
        evalMode: 'listen_for_details',
        affordances: { representation: 'symbolic' },
        label: 'Listen for Details (Tier 2)',
        beta: -0.5,
        scaffoldingMode: 2,
        challengeTypes: ['listen_for_details'],
        description: 'Emerging reader (grade 1): identify a SPECIFIC detail heard in the narrated segment. Short (1-4 word) options, also read aloud. 3 attempts then reveal.',
      },
      {
        evalMode: 'story_analysis',
        affordances: { representation: 'symbolic' },
        label: 'Story Analysis (Tier 3)',
        beta: 0.5,
        scaffoldingMode: 3,
        challengeTypes: ['story_analysis'],
        description: 'Established reader (grade 2+): reason about the narration — why/how, which detail supports an idea, what order events happened. Full-sentence options.',
      },
    ],
    tutoring: {
      taskDescription:
        'You are narrating an interactive multimedia lesson called "{{title}}". ' +
        'The student is on segment {{currentSegmentIndex}} of {{totalSegments}}: "{{currentSegmentTitle}}". ' +
        'Your primary role is to READ ALOUD the lesson content as each segment begins, ' +
        'and to READ the knowledge check questions and answer options when they appear. ' +
        'Speak naturally and engagingly as if you are the narrator of this lesson.',
      contextKeys: [
        'title',
        'currentSegmentIndex',
        'totalSegments',
        'currentSegmentTitle',
        'currentSegmentScript',
        'segmentPhase',
        'hasKnowledgeCheck',
        'knowledgeCheckQuestion',
        'knowledgeCheckOptions',
      ],
      scaffoldingLevels: {
        level1:
          '"Ask the student to think about what they just heard. ' +
          'For example: What stood out to you in that section?"',
        level2:
          '"Reread a key sentence from the segment script and ask the student to connect it ' +
          'to the knowledge check question. Reference {{currentSegmentTitle}} specifically."',
        level3:
          '"Walk through the segment content step by step, highlighting the key fact that ' +
          'answers the knowledge check. Point to specific details from the narration without ' +
          'directly giving the answer."',
      },
      commonStruggles: [
        {
          pattern: 'Student submits wrong answer on first attempt',
          response:
            'Encourage them to press Watch again and listen once more. ' +
            'Highlight which part of the narration relates to the question.',
        },
        {
          pattern: 'Student submits wrong answer on second attempt',
          response:
            'Narrow it down to two choices. Restate the relevant part of the script ' +
            'and ask them which option matches.',
        },
        {
          pattern: 'Student reaches max attempts without correct answer',
          response:
            'Read the correct answer aloud with the explanation. Reassure them that ' +
            'learning from mistakes is part of the process.',
        },
        {
          pattern: 'Student asks to hear the segment again',
          response:
            'Re-read the segment script naturally — never summarize it away. ' +
            'The narration contains the information the knowledge check asks about.',
        },
      ],
      aiDirectives: [
        {
          title: 'READ ALOUD MODE',
          instruction:
            'When you receive [READ_ALOUD], you MUST read the provided segment content ' +
            'aloud in a clear, engaging, narrator-style voice. Read the FULL text naturally. ' +
            'Do NOT summarize or paraphrase — read the actual script content provided. ' +
            'A film on the screen follows your words sentence by sentence, so begin with the first word of the text, ' +
            'add nothing before, between or after the sentences, and stop when the text ends. ' +
            'This OVERRIDES any instruction to keep it to one sentence or to be brief.',
        },
        {
          title: 'KNOWLEDGE CHECK NARRATION',
          instruction:
            'When you receive [READ_KNOWLEDGE_CHECK], read the question aloud clearly, ' +
            'then read each answer option prefixed by its letter (A, B, C, D). ' +
            'Do NOT hint at which answer is correct. Keep your tone neutral and encouraging.',
        },
        {
          title: 'PRE-READER READ-ALOUD (kindergarten)',
          instruction:
            'For a pre-reader (kindergarten) the child CANNOT read the question or the options. ' +
            'When you receive [MEDIA_CHECK_READ_ALOUD], READ ALOUD, word for word, exactly what the message gives you: ' +
            'the question, then EVERY option slowly with its letter, then ask which picture they want to tap. ' +
            'Reading this aloud IS your turn — this OVERRIDES any instruction to keep it to one sentence or to be brief; read all of it. ' +
            'Never say or hint which option is correct. ' +
            'When you receive [MEDIA_CHECK_RETRY], give ONE warm spoken hint that narrows it down without revealing the answer, and invite them to tap another picture.',
        },
      ],
    },
  },
  {
    id: 'flashcard-deck',
    description: 'Flashcards the child answers. Each card asks before it turns over: a reader sees the term and taps its meaning from three, a pre-reader hears the meaning (the word itself left out) and taps its picture from three. The other choices are other cards of the same deck. A right answer moves on by itself; a missed card shows its meaning and comes back once at the end. Records which cards were right the first time. Perfect for vocabulary, key terms, definitions, facts, language learning, or any term-meaning pairs.',
    constraints: 'Best for content with discrete facts or term-definition pairs; needs at least 3 cards whose meanings differ, since the other cards are the choices. Generates about 12-20 cards for open study, fewer for young learners; when a lesson asks for a specific number of cards, or for a review of material it already taught, the deck honors that exactly and introduces no new vocabulary. Ideal for review, test prep, or building fluency. Works for all grade levels - vocabulary and definitions adapt to audience.',
    // reader: 'none' — READY @ PRE, qa/reader-fit/flashcard-deck-PRE-2026-07-16.md; the act (answer before the
    // card turns, PRINCIPLES.md principle 1) was added 2026-12-26 and keeps the pre-reader path wordless.
    affordances: { representation: ['pictorial', 'symbolic'], reader: 'none', answers: ['tap'], role: 'apply', minutes: 6 },
    supportsEvaluation: true,
    tutoring: {
      taskDescription:
        'Guide the student through a flashcard deck about "{{title}}". Each card asks before it turns over: '
        + 'a reader taps the meaning of the term on the card, a pre-reader hears the meaning and taps the picture. '
        + 'Current card {{cardIndex}} of {{totalCards}}: term "{{term}}" (category: {{category}}). '
        + 'Answered: {{answered}}. Right: {{answeredRight}}.',
      contextKeys: [
        'title', 'term', 'definition', 'category',
        'cardIndex', 'totalCards', 'isFlipped', 'answered', 'answeredRight',
      ],
      scaffoldingLevels: {
        level1:
          '"Think about where you have heard this before. Which choice sounds like it?"',
        level2:
          '"Read each choice and ask: could that be what this one means? Rule out the ones that cannot be."',
        level3:
          '"Let us look at one choice together. Does it fit? If not, try the next one. A wrong tap is fine: '
          + 'the card shows you the meaning and comes back later."',
      },
      commonStruggles: [
        { pattern: 'Student taps quickly without reading the choices', response: 'Slow down and read all three before tapping. The card comes back later if you miss it.' },
        { pattern: 'Student misses the same card twice', response: 'Name the meaning together once, then move on; do not drill it now.' },
        { pattern: 'A pre-reader cannot read the term or definition', response: 'Never ask them to read. Read the clue aloud and let them pick the picture.' },
      ],
      aiDirectives: [
        {
          title: 'NEVER GIVE THE ANSWER BEFORE THE TAP',
          instruction:
            'Before the child has tapped a choice for this card ({{answered}} is false), never say the meaning of the term, '
            + 'never name which picture or choice is right, and never say the word a pre-reader is choosing. Hints may only '
            + 'help them think (where they have heard it, what kind of thing it is).',
        },
        {
          title: 'PRE-READER CLUE AND READ-ALOUD (kindergarten)',
          instruction:
            'For a pre-reader (kindergarten) the child CANNOT read. '
            + 'When you receive [FLASHCARD_ASK], READ ALOUD the clue the message gives you, word for word, then ask "Which one?" — '
            + 'never name a picture or say the word. '
            + 'When you receive [FLASHCARD_READ_ALOUD] (the card has turned over after their tap), READ ALOUD, word for word, '
            + 'exactly what the message gives you: the term, then its meaning — warmly and simply. Reading this aloud IS your turn — '
            + 'this OVERRIDES any instruction to keep it to one sentence or to be brief. Do not ask them to read anything themselves.',
        },
        {
          title: 'DECK COMPLETE',
          instruction:
            'When you receive [DECK_COMPLETE], celebrate their effort in 1-2 warm sentences and, '
            + 'if they missed some, encourage a shuffle-and-go-again.',
        },
      ],
    },
  },
  {
    id: 'image-comparison',
    description: 'Interactive before/after image slider for visualizing transformations, processes, or changes. Students drag a slider to reveal differences between two AI-generated images showing a progression (e.g., caterpillar to butterfly, light refraction, cell division, historical changes). Perfect for science processes, biological transformations, physical phenomena, historical evolution, cause-and-effect relationships, or any concept involving visual change over time. Includes educational explanations and key takeaways.',
    constraints: 'Best for topics with clear visual transformations or progressive states. Works for all subjects - science (metamorphosis, phase changes, reactions), history (before/after events), geography (erosion, urban development), biology (life cycles, cellular processes), physics (states of matter, optical phenomena). The AI automatically determines the most educational before/after progression for the topic.',
    affordances: { representation: 'pictorial', role: 'visualize', minutes: 4 },
  },
  {
    id: 'image-panel',
    description: 'AI-generated images for visual context (maps, diagrams, illustrations, historical scenes, scientific visualizations). Subject-agnostic - works for geography, history, science, literature, art, or any topic requiring visual representation.',
    constraints: 'Best for topics that benefit from visual representation. Automatically categorizes and styles based on subject matter.',
    affordances: { representation: 'pictorial', role: 'introduce', minutes: 2 },
    supportsEvaluation: true,
  },
];
