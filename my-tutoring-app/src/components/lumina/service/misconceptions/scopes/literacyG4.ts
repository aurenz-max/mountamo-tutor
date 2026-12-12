/**
 * Grade 4 Language Arts: which named misconceptions the diagnoser is offered
 * for each published subskill. A subskill that is not listed has none, and its
 * diagnosis stays free text.
 *
 * Checked against `__fixtures__/literacy-g4.subskills.json` by literacyScopes.test.ts.
 */
import type { MisconceptionScope } from '../types';

export const LITERACY_G4: MisconceptionScope = {
  subject: 'LANGUAGE_ARTS',
  grade: '4',
  bySubskill: {
    // Reading literature
    'LA001-01-a': ['theme.topic-is-message', 'theme.plot-is-message', 'theme.any-good-advice'],
    'LA001-01-b': ['summary.opinion-included', 'summary.everything-retold'],
    'LA001-01-c': ['detail.any-true-fact-supports'],
    'LA001-02-a': ['trait.feeling-is-trait', 'trait.others-word-is-fact', 'trait.own-words-at-face-value'],
    'LA001-02-b': ['setting.place-only', 'setting.only-background'],
    'LA001-03-a': ['pov.any-i-means-first-person', 'pov.third-knows-everything'],
    'LA001-03-b': ['pov.narrator-is-author', 'pov.narrator-always-right'],
    'LA001-04-a': ['poem.must-rhyme', 'poem.line-is-sentence'],
    'LA001-04-b': ['drama.any-talk-is-play', 'drama.directions-are-spoken'],
    'LA001-04-c': ['plot.chapter-is-next-event'],

    // Reading informational text
    'LA002-01-a': ['mainidea.first-sentence', 'mainidea.one-detail', 'mainidea.topic-word'],
    'LA002-01-b': ['summary.opinion-included', 'summary.everything-retold', 'detail.interesting-is-important'],
    'LA002-02-b': ['cause.earlier-is-cause', 'cause.either-way-round'],
    'LA002-03-a': ['account.facts-mean-firsthand'],
    'LA002-03-b': ['account.one-must-be-wrong', 'sources.same-topic-same-content'],
    'LA002-04-a': ['sources.same-topic-same-content', 'compare.fact-stays-where-read'],
    'LA002-04-b': ['sources.same-topic-same-content'],
    'LA002-05-a': ['sequence.order-of-mention', 'structure.one-signal-word'],
    'LA002-05-b': ['cause.either-way-round', 'cause.earlier-is-cause'],
    'LA002-05-c': ['structure.one-signal-word', 'structure.topic-decides'],

    // Writing
    'LA003-01-a': ['opinion.restated-as-reason', 'opinion.any-fact-is-reason'],
    'LA003-01-b': ['link.any-joining-word-will-do', 'ending.one-more-fact', 'ending.the-end-is-enough'],
    'LA003-02-a': ['define.example-is-definition', 'detail.any-true-fact-supports'],
    'LA003-02-b': ['ending.one-more-fact', 'ending.the-end-is-enough'],
    'LA003-03-a': ['story.no-problem-needed', 'story.problem-goes-away'],
    'LA003-03-b': ['wordchoice.more-adjectives-is-better', 'quote.tag-inside'],
    'LA003-04-a': ['notes.copied-sentences'],
    'LA003-04-b': ['detail.any-true-fact-supports'],
    'LA003-05-a': ['wordchoice.more-adjectives-is-better', 'synonym.interchangeable', 'revise.only-corrections'],
    'LA003-05-b': ['sentence.comma-joins', 'sentence.and-joins-everything', 'link.any-joining-word-will-do'],

    // Listening
    'LA004-01-a': ['paraphrase.swap-one-word', 'mainidea.one-detail'],
    'LA004-01-b': ['summary.opinion-included', 'summary.everything-retold'],
    'LA004-02-a': ['opinion.restated-as-reason'],
    'LA004-02-b': ['evidence.agree-means-strong', 'evidence.number-means-strong'],

    // Language
    'LA005-01-a': ['relative.who-which-swapped-freely', 'relative.pronoun-repeated'],
    'LA005-01-b': ['relative.where-for-any-noun'],
    'LA005-02-a': ['progressive.ing-means-now'],
    'LA005-02-b': ['tense.time-word-is-enough', 'progressive.ing-needs-no-helper'],
    'LA005-03-a': ['modal.all-the-same', 'modal.ending-on-main-verb'],
    'LA005-04-a': ['adjorder.any-order'],
    'LA005-05-a': ['prep.verb-in-phrase', 'prep.preposition-only', 'prep.to-with-verb'],
    'LA005-05-b': ['prep.always-place'],
    'LA005-06-a': ['homophone.one-spelling-for-all', 'homophone.too-only-also'],
    'LA005-06-b': ['homophone.one-spelling-for-all', 'homophone.apostrophe-shows-owner'],

    // Vocabulary
    'LA006-01-a': ['context.nearby-word', 'define.example-is-definition'],
    'LA006-01-b': ['context.contrast-read-as-same'],
    'LA006-02-a': ['prefix.any-means-not', 'affix.base-is-whole-meaning'],
    'LA006-02-b': ['root.familiar-word-meaning'],
    'LA006-03-a': ['figurative.read-literally', 'simile.every-comparison', 'simile.any-like-or-as'],
    'LA006-04-a': ['figurative.read-literally'],
    'LA006-05-b': ['define.example-is-definition'],
  },
};
