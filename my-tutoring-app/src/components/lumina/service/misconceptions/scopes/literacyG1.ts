/**
 * Grade 1 Language Arts: which named misconceptions the diagnoser is offered
 * for each published subskill. A subskill that is not listed has none, and its
 * diagnosis stays free text. Drawing, open writing, reading rate, expression
 * and open talk have no single wrong rule and are left out on purpose.
 *
 * Checked against `__fixtures__/literacy-g1.subskills.json` by literacyScopes.test.ts.
 */
import type { MisconceptionScope } from '../types';

export const LITERACY_G1: MisconceptionScope = {
  subject: 'LANGUAGE_ARTS',
  grade: '1',
  bySubskill: {
    // Phonics and decoding
    'LA001-01-a': ['decode.vowel-says-name', 'decode.first-letter-is-enough'],
    'LA001-01-b': ['decode.final-e-sounded', 'decode.final-e-ignored'],
    'LA001-01-c': ['decode.final-e-ignored', 'decode.final-e-sounded', 'decode.vowel-says-name'],
    'LA001-02-a': ['decode.cluster-one-sound'],
    'LA001-02-b': ['decode.cluster-one-sound'],
    'LA001-04-a': ['plural.always-just-s'],
    'LA001-04-b': ['suffix.added-without-change', 'suffix.always-double', 'suffix.ed-by-sound'],
    'LA001-07-a': ['decode.irregular-sounded-out', 'decode.first-letter-is-enough'],
    'LA001-07-b': ['decode.irregular-sounded-out', 'decode.first-letter-is-enough'],

    // Early spelling, names and sentences
    'LA002-02-b': ['spell.vowel-left-out'],
    'LA002-03-a': ['capital.mixed-anywhere'],
    'LA002-03-b': ['spell.vowel-left-out'],
    'LA002-04-b': ['sentence.fragment-is-enough'],

    // Reading accuracy and stories
    'LA003-01-a': ['decode.first-letter-is-enough', 'decode.context-guess'],
    'LA003-01-b': ['read.sense-not-checked', 'decode.context-guess'],
    'LA003-04-a': ['story.object-as-character', 'story.first-named-is-main'],
    'LA003-05-a': ['sequence.order-of-mention'],
    'LA003-05-b': ['sequence.order-of-mention'],
    'LA003-06-a': ['theme.plot-is-message', 'theme.topic-is-message', 'theme.any-good-advice'],
    'LA003-07-a': ['detail.any-true-fact-supports'],
    'LA003-07-b': ['detail.interesting-is-important'],
    'LA003-09-a': ['predict.what-i-want'],

    // Grammar
    'LA004-01-b': ['capital.people-names-only', 'capital.important-common-noun'],
    'LA004-02-a': ['verb.only-visible-movement'],
    'LA004-04-a': ['pronoun.object-form-as-subject'],
    'LA004-11-a': ['endmark.only-period', 'endmark.question-word-needed', 'endmark.exclamation-for-nice'],
    'LA004-11-b': ['comma.after-every-part', 'comma.date-after-month'],
    'LA004-12-a': ['capital.sentence-start-only', 'capital.people-names-only', 'capital.important-common-noun'],

    // Vocabulary
    'LA005-02-a': ['wordrel.same-and-opposite-swapped', 'wordrel.met-together-is-match'],
    'LA005-03-a': ['wordrel.same-and-opposite-swapped', 'wordrel.met-together-is-match'],
    'LA005-04-a': ['sort.by-look-or-letter', 'wordrel.met-together-is-match'],
    'LA005-04-b': ['sort.by-look-or-letter', 'wordrel.met-together-is-match'],
    'LA005-08-a': ['decode.irregular-sounded-out', 'decode.first-letter-is-enough'],

    // Writing practice
    'LA006-07-a': ['spell.long-vowel-single-letter', 'spell.vowel-left-out'],
    'LA006-07-b': ['spell.long-vowel-single-letter', 'spell.r-vowel-left-out', 'suffix.ed-by-sound'],
    'LA006-08-a': ['endmark.only-period', 'endmark.question-word-needed', 'comma.after-every-part'],
    'LA006-09-a': ['capital.sentence-start-only', 'capital.people-names-only', 'capital.important-common-noun'],

    // Speaking and listening
    'LA007-01-a': ['text.own-knowledge-as-answer'],
    'LA007-02-a': ['retell.favorite-part'],
    'LA007-06-a': ['text.own-knowledge-as-answer'],
    'LA007-07-a': ['question.telling-is-asking'],
  },
};
