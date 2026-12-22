/**
 * agent-canvas's card: how it is wired to the live tutor (`components/live-activity/boss.ts`). The catalog reads it;
 * the behavior is `agentCanvas.boss.ts`. One mode (a general agent primitive): the author writes the program the
 * child operates, and the program's own goal check judges it on Check, so no key reaches the tutor for a shown canvas.
 * A canvas whose program reports one sayable answer (`lumina.answer`) is also answered out loud and the tutor judges
 * the words against that key (2026-11-15), so the mode is SAY_OR_SHOW, like practice-studio's. An explain item
 * (2026-11-23, the kit's teach surface) is said to a character who has the idea wrong and judged on meaning.
 */
import { defineCard, SAY_OR_SHOW, SPOKEN_AUDIO } from '../../../../components/live-activity/boss';

export const CANVAS_MODES = ['canvas'] as const;
export type AgentCanvasMode = typeof CANVAS_MODES[number];

/**
 * The misses a canvas can name. Shown: its program reports only whether the goal is met, not why it is not. Said: the
 * wrong answers its program listed as misrules, in order (`MISRULE_IDS` in `service/agent-kit/canvas/canvasSpoken.ts`).
 * Explained: the kit's teach misses (`TEACH_MISSES` in `service/agent-kit/teachSurface.ts`). Written out: a card
 * imports no behavior.
 */
export const CANVAS_MISSES = ['goal_unmet', 'misrule_first', 'misrule_second', 'misrule_third',
  'agreed_with_character', 'read_back', 'named_only', 'opposite_idea',
  // Letters and printed words (`canvasLiteracy.ts`), the ids the native spoken families use.
  'letter_name', 'said_the_sound', 'keyword_word', 'added_vowel', 'last_sound', 'first_sound', 'other_sound', 'other_name', 'sounds_no_word',
  'read_backwards', 'similar_word', 'first_sound_changed', 'middle_sound_changed', 'last_sound_changed'] as const;
export type CanvasMiss = typeof CANVAS_MISSES[number];

export const agentCanvasCard = defineCard<CanvasMiss>({
  id: 'agent-canvas',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'],
  audio: SPOKEN_AUDIO,
  // Levers: a problem may carry its own help and simplify levers, written in its spec and played by the gate
  // (`service/agent-kit/canvas/canvasPractice.ts`). A canvas written before them offers none.
  levers: true,
  modes: {
    canvas: {
      ...SAY_OR_SHOW,
      misses: CANVAS_MISSES,
      moves: 'drags, places, connects and sets things on the screen, runs it with its own Test or Launch button when it has one; it checks itself once it does what the question asks. When the task has a key, the answer can be said instead. An explain item is said, not built',
    },
  },
  words: {
    job: 'move, connect and set things on the screen until they do what the question asks (it checks itself, there is nothing to press); when there is one sayable answer, say the answer or show it; or, on an explain item, say an idea out loud to a character who has it wrong',
    answer: 'the screen as the learner left it, or what the learner said',
    question: 'the question, and the screen: its picture, its controls and the readouts it shows; on an explain item, the character and what it thinks',
    special: 'Short sentences, everyday words. First ask the question aloud. Say what changed when the '
      + 'learner moved something, never the count, word or letter they must find. More than one way can be right: never say what to set or where to put a thing. '
      + 'Never tell the learner to press or tap Check: it checks itself. After a miss, ask what the learner sees and invite one change. '
      + 'On an explain item you ARE the character: say its wrong idea in its voice, keep it until the explanation means the key, press back with the scene\'s lines when a try is thin, never say the idea before it is credited, then say in character that you get it now.',
  },
});
