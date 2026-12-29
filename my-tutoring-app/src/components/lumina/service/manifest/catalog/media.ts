/**
 * Media Catalog - Component definitions for multimedia primitives
 *
 * Contains components for audio-visual content, flashcards, and image-based learning.
 */

import { mediaPlayerCard } from '../../../primitives/mediaPlayer.card';
import { ComponentDefinition } from '../../../types';
import { bossEntry } from '../../../components/live-activity/boss';
import { flashcardDeckCard } from '../../../primitives/flashcardDeck.card';

export const MEDIA_CATALOG: ComponentDefinition[] = [
  {
    id: 'media-player',
    description: 'Narrated listening-comprehension walkthrough. The live tutor VOICES a multi-segment story or explanation (3-4 segments), and after each segment the student answers a comprehension check about what they just HEARD — listen, then show you understood. Presentation adapts by reading band: kindergarteners get picture-answer checks with everything read aloud; readers get text checks. Each segment plays as a short animated film that follows the voice of the tutor: animals, vehicles, people and everyday things that move in painted places, close-ups, a look inside a machine or a body at work, or a change such as a seed growing. ESSENTIAL for oral comprehension, listen-and-answer objectives, narrated stories, holiday/history narratives, and any "listen to a passage and answer questions" task from K up.',
    constraints: 'Best when LISTENING is the channel: oral comprehension, listen-for-details, narrated story or process walkthroughs. 3-4 segments, one check per segment; each part is told while its film plays, then its question is tapped and judged in code; the tutor decides when to move on. BAND MAP: Kindergarten = listen_and_look (picture-primary check, fully voiced); Grade 1 = listen_for_details (short-text options, voiced); Grade 2+ = story_analysis (why/how/evidence/sequence questions). NOT for reading-a-text-with-evidence (interactive-passage), student read-aloud production (read-aloud-studio), or decoding practice (decodable-reader).',
    // Tag conservatively per docs/contracts/media-player.md — no reader-fit VERDICT file
    // exists yet (reimagining B1 landed the band split; B5 live confirmation is still
    // outstanding), so `reader` is deliberately omitted rather than inferred from the
    // tutor narration alone.
    affordances: { representation: ['pictorial', 'symbolic'], answers: ['tap', 'spoken'], role: 'apply', minutes: 6 },
    supportsEvaluation: true,
    evalModes: [
      {
        evalMode: 'listen_and_look',
        affordances: { representation: 'pictorial' },
        label: 'Listen & Look (PRE)',
        beta: -1.5,
        scaffoldingMode: 1,
        challengeTypes: ['listen_and_look'],
        description: 'Pre-reader (K): tutor voices each segment script + question + picture options in one beat; child taps the picture for the main idea or key detail, judged in code; the tutor decides when to move on.',
      },
      {
        evalMode: 'listen_for_details',
        affordances: { representation: 'symbolic' },
        label: 'Listen for Details (Tier 2)',
        beta: -0.5,
        scaffoldingMode: 2,
        challengeTypes: ['listen_for_details'],
        description: 'Emerging reader (grade 1): identify a SPECIFIC detail heard in the narrated segment. Short (1-4 word) options, tapped and judged in code.',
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
    ...bossEntry(mediaPlayerCard),
  },
  {
    id: 'flashcard-deck',
    description: 'Flashcards the child answers. Each card asks before it turns over: a reader sees the term and taps its meaning from three, a pre-reader hears the meaning (the word itself left out) and taps its picture from three. The other choices are other cards of the same deck. A tap turns the card over to its meaning; the tutor moves on. Records which cards were right the first time. Perfect for vocabulary, key terms, definitions, facts, language learning, or any term-meaning pairs.',
    constraints: 'Best for content with discrete facts or term-definition pairs; needs at least 3 cards whose meanings differ, since the other cards are the choices. Generates about 12-20 cards for open study, fewer for young learners; when a lesson asks for a specific number of cards, or for a review of material it already taught, the deck honors that exactly and introduces no new vocabulary. Ideal for review, test prep, or building fluency. Works for all grade levels - vocabulary and definitions adapt to audience.',
    // reader: 'none' — READY @ PRE, qa/reader-fit/flashcard-deck-PRE-2026-07-16.md; the act (answer before the
    // card turns, PRINCIPLES.md principle 1) was added 2026-12-26 and keeps the pre-reader path wordless.
    affordances: { representation: ['pictorial', 'symbolic'], reader: 'none', answers: ['tap'], role: 'apply', minutes: 6 },
    supportsEvaluation: true,
    evalModes: [
      { evalMode: 'recall', label: 'Answer each card before it turns', beta: 1.5, scaffoldingMode: 1, challengeTypes: ['recall'],
        description: 'Each card is one tap: a reader picks the meaning of the word, a pre-reader the picture that fits the meaning heard.' },
    ],
    ...bossEntry(flashcardDeckCard),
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
