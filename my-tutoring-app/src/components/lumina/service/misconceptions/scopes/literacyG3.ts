/**
 * Grade 3 Language Arts: which named misconceptions the diagnoser is offered
 * for each published subskill. A subskill that is not listed has none, and its
 * diagnosis stays free text.
 *
 * Checked against `__fixtures__/literacy-g3.subskills.json` by literacyScopes.test.ts.
 */
import type { MisconceptionScope } from '../types';

export const LITERACY_G3: MisconceptionScope = {
  subject: 'LANGUAGE_ARTS',
  grade: '3',
  bySubskill: {
    // Reading literature
    'LA001-01-a': ['theme.plot-is-message', 'theme.topic-is-message', 'theme.any-good-advice'],
    'LA001-01-b': ['detail.any-true-fact-supports'],
    'LA001-01-c': ['compare.surface-match'],
    'LA001-02-a': ['trait.feeling-is-trait', 'trait.looks-are-trait', 'trait.others-word-is-fact'],
    'LA001-02-c': ['cause.earlier-is-cause'],
    'LA001-03-a': ['plot.climax-is-ending', 'sequence.order-of-mention'],
    'LA001-03-b': ['plot.chapter-is-next-event'],
    'LA001-04-a': ['pov.person-named-is-teller'],
    'LA001-04-b': ['pov.same-as-mine'],
    'LA001-05-b': ['figurative.read-literally', 'theme.topic-is-message'],

    // Reading informational text
    'LA002-01-a': ['mainidea.first-sentence', 'mainidea.one-detail', 'mainidea.topic-word'],
    'LA002-01-b': ['detail.any-true-fact-supports', 'detail.interesting-is-important'],
    'LA002-01-c': ['mainidea.one-detail', 'mainidea.first-sentence'],
    'LA002-02-a': ['sequence.order-of-mention'],
    'LA002-02-b': ['cause.either-way-round', 'cause.earlier-is-cause'],
    'LA002-02-c': ['compare.fact-stays-where-read'],
    'LA002-03-a': ['purpose.facts-mean-inform'],
    'LA002-03-b': ['pov.same-as-mine', 'opinion.agree-means-fact'],
    'LA002-04-a': ['feature.index-glossary-swapped'],
    'LA002-04-b': ['feature.contents-for-any-word', 'feature.index-glossary-swapped'],
    'LA002-05-a': ['context.nearby-word'],

    // Writing
    'LA003-01-a': ['opinion.restated-as-reason', 'opinion.any-fact-is-reason'],
    'LA003-01-b': ['cause.either-way-round', 'link.any-joining-word-will-do', 'ending.one-more-fact'],
    'LA003-02-a': ['detail.any-true-fact-supports', 'ending.one-more-fact', 'ending.the-end-is-enough'],
    'LA003-02-c': ['link.any-joining-word-will-do'],
    'LA003-03-a': ['story.no-problem-needed', 'story.problem-goes-away'],
    'LA003-03-b': ['wordchoice.more-adjectives-is-better'],
    'LA003-03-c': ['quote.tag-inside'],
    'LA003-04-a': ['wordchoice.more-adjectives-is-better', 'synonym.interchangeable'],
    'LA003-04-b': ['sentence.comma-joins', 'sentence.and-joins-everything'],
    'LA003-05-a': ['synonym.interchangeable'],
    'LA003-05-b': ['link.any-joining-word-will-do'],

    // Listening
    'LA004-01-a': ['mainidea.one-detail', 'mainidea.first-sentence'],
    'LA004-01-b': ['mainidea.one-detail', 'detail.any-true-fact-supports'],
    'LA004-02-a': ['text.own-knowledge-as-answer'],

    // Grammar and mechanics
    'LA005-01-a': ['noun.felt-is-concrete'],
    'LA005-01-b': ['plural.always-just-s', 'plural.irregular-plus-s'],
    'LA005-02-a': ['past.always-ed', 'past.irregular-plus-ed'],
    'LA005-02-b': ['tense.time-word-is-enough', 'tense.will-with-past-form'],
    'LA005-02-c': ['agree.s-on-verb-means-many', 'agree.nearest-noun'],
    'LA005-03-a': ['degree.more-with-er', 'degree.er-est-on-every-word', 'degree.est-for-two'],
    'LA005-03-b': ['adverb.ends-in-ly'],
    'LA005-04-a': ['link.any-joining-word-will-do'],
    'LA005-04-b': ['link.any-joining-word-will-do', 'cause.either-way-round', 'sentence.dependent-clause-alone'],
    'LA005-05-a': ['comma.after-every-part', 'quote.punctuation-outside'],
    'LA005-05-b': ['quote.tag-inside', 'quote.punctuation-outside'],
    'LA005-05-c': ['apostrophe.plural-owner-as-singular', 'apostrophe.irregular-plural-after-s', 'apostrophe.every-final-s'],

    // Vocabulary
    'LA006-01-a': ['context.nearby-word', 'define.example-is-definition'],
    'LA006-01-b': ['context.contrast-read-as-same'],
    'LA006-01-c': ['context.known-meaning-only'],
    'LA006-02-a': ['prefix.any-means-not', 'affix.letters-always-affix'],
    'LA006-02-b': ['suffix.less-means-smaller-amount', 'affix.base-is-whole-meaning'],
    'LA006-02-c': ['root.look-alike-is-related', 'affix.base-is-whole-meaning'],
    'LA006-03-a': ['figurative.read-literally'],
    'LA006-03-b': ['figurative.read-literally'],
    'LA006-04-a': ['define.example-is-definition'],
    'LA006-04-b': ['synonym.interchangeable'],
  },
};
