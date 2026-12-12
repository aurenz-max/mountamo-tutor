/**
 * Grade 5 Language Arts: which named misconceptions the diagnoser is offered
 * for each published subskill. A subskill that is not listed has none, and its
 * diagnosis stays free text.
 *
 * Checked against `__fixtures__/literacy-g5.subskills.json` by literacyScopes.test.ts.
 */
import type { MisconceptionScope } from '../types';

export const LITERACY_G5: MisconceptionScope = {
  subject: 'LANGUAGE_ARTS',
  grade: '5',
  bySubskill: {
    // Reading literature
    'LA001-01-a': ['theme.topic-is-message', 'theme.plot-is-message', 'theme.any-good-advice'],
    'LA001-01-b': ['summary.opinion-included', 'quote.paraphrase-in-marks', 'detail.any-true-fact-supports'],
    'LA001-02-a': ['compare.surface-match'],
    'LA001-02-b': ['compare.surface-match'],
    'LA001-03-a': ['pov.narrator-always-right', 'pov.narrator-is-author'],
    'LA001-03-b': ['pov.any-i-means-first-person', 'pov.third-knows-everything'],
    'LA001-04-a': ['visual.pictures-only-repeat'],
    'LA001-05-a': ['plot.chapter-is-next-event'],
    'LA001-05-b': ['drama.directions-are-spoken', 'poem.must-rhyme', 'poem.line-is-sentence'],

    // Reading informational text
    'LA002-01-a': ['mainidea.only-one', 'mainidea.one-detail', 'mainidea.topic-word'],
    'LA002-01-b': ['detail.any-true-fact-supports', 'summary.everything-retold'],
    'LA002-02-b': ['cause.earlier-is-cause', 'cause.either-way-round', 'sequence.order-of-mention'],
    'LA002-03-a': ['account.one-must-be-wrong', 'sources.same-topic-same-content'],
    'LA002-03-b': ['purpose.facts-mean-inform', 'account.one-must-be-wrong'],
    'LA002-04-a': ['sources.same-topic-same-content'],
    'LA002-04-b': ['sources.same-topic-same-content', 'detail.any-true-fact-supports'],
    'LA002-05-a': ['evidence.agree-means-strong', 'evidence.number-means-strong'],
    'LA002-05-b': ['detail.any-true-fact-supports'],

    // Writing
    'LA003-01-a': ['opinion.restated-as-reason', 'opinion.any-fact-is-reason'],
    'LA003-01-b': ['link.any-joining-word-will-do', 'ending.one-more-fact', 'ending.the-end-is-enough'],
    'LA003-02-a': ['define.example-is-definition', 'detail.any-true-fact-supports'],
    'LA003-02-b': ['link.any-joining-word-will-do', 'ending.one-more-fact'],
    'LA003-03-b': ['wordchoice.more-adjectives-is-better', 'quote.tag-inside'],
    'LA003-04-a': ['paraphrase.swap-one-word', 'sources.same-topic-same-content'],
    'LA003-05-a': ['revise.only-corrections', 'wordchoice.more-adjectives-is-better', 'synonym.interchangeable'],
    'LA003-05-b': ['sentence.comma-joins', 'agree.nearest-noun'],

    // Listening and register
    'LA004-01-a': ['mainidea.one-detail', 'summary.opinion-included', 'summary.everything-retold'],
    'LA004-01-b': ['mainidea.one-detail', 'detail.any-true-fact-supports'],
    'LA004-02-a': ['mainidea.topic-word', 'mainidea.one-detail'],
    'LA004-02-b': ['detail.any-true-fact-supports'],
    'LA004-04-a': ['register.topic-decides', 'register.informal-is-wrong'],

    // Language
    'LA005-01-a': ['perfect.past-form-after-have', 'perfect.have-for-any-past'],
    'LA005-01-b': ['tense.one-tense-only', 'tense.time-word-is-enough'],
    'LA005-02-a': ['correlative.partners-mixed'],
    'LA005-03-a': ['interjection.any-feeling-word', 'interjection.word-before-exclamation-mark'],
    'LA005-04-a': ['quote.tag-inside', 'quote.punctuation-outside'],
    'LA005-04-b': ['comma.after-any-name'],
    'LA005-05-a': ['comma.after-linking-word', 'comma.where-you-breathe'],
    'LA005-05-b': ['title.one-style-for-all'],

    // Vocabulary
    'LA006-01-a': ['context.nearby-word'],
    'LA006-01-b': ['context.contrast-read-as-same'],
    'LA006-02-a': ['root.familiar-word-meaning'],
    'LA006-02-b': ['prefix.any-means-not', 'affix.base-is-whole-meaning', 'affix.letters-always-affix'],
    'LA006-03-a': ['figurative.read-literally', 'simile.every-comparison', 'simile.any-like-or-as'],
    'LA006-03-b': ['figurative.read-literally'],
    'LA006-04-a': ['figurative.read-literally'],
    'LA006-05-b': ['define.example-is-definition'],
  },
};
