/**
 * Grade 2 Language Arts: which named misconceptions the diagnoser is offered
 * for each published subskill. A subskill that is not listed has none, and its
 * diagnosis stays free text.
 *
 * Checked against `__fixtures__/literacy-g2.subskills.json` by literacyScopes.test.ts.
 */
import type { MisconceptionScope } from '../types';

export const LITERACY_G2: MisconceptionScope = {
  subject: 'LANGUAGE_ARTS',
  grade: '2',
  bySubskill: {
    // Reading foundations
    'LA001-01-a': ['decode.letters-sound-separately', 'spell.long-vowel-single-letter', 'spell.silent-e-for-every-long-vowel'],
    'LA001-01-b': ['decode.vowel-pair-one-sound', 'decode.letters-sound-separately'],
    'LA001-01-c': ['decode.r-vowel-kept-short', 'spell.r-vowel-left-out'],
    'LA001-02-a': ['decode.letters-sound-separately'],
    'LA001-02-b': ['decode.cluster-one-sound'],
    'LA001-03-a': ['syllable.counts-sounds'],
    'LA001-03-b': ['syllable.first-vowel-short'],
    'LA001-03-c': ['affix.letters-always-affix', 'decode.ed-own-beat'],
    'LA001-04-a': ['decode.irregular-sounded-out', 'decode.first-letter-is-enough'],
    'LA001-05-a': ['decode.first-letter-is-enough', 'decode.context-guess'],
    'LA001-05-b': ['prosody.pause-at-line-end'],
    'LA001-05-c': ['read.sense-not-checked', 'decode.context-guess'],

    // Writing
    'LA002-01-a': ['opinion.restated-as-reason', 'opinion.any-fact-is-reason'],
    'LA002-01-b': ['cause.either-way-round', 'opinion.restated-as-reason'],
    'LA002-01-c': ['ending.one-more-fact', 'ending.the-end-is-enough'],
    'LA002-02-a': ['define.example-is-definition'],
    'LA002-02-b': ['detail.any-true-fact-supports'],
    'LA002-02-c': ['ending.one-more-fact', 'ending.the-end-is-enough'],
    'LA002-03-c': ['ending.the-end-is-enough', 'wordchoice.more-adjectives-is-better'],
    'LA002-04-a': ['wordchoice.more-adjectives-is-better', 'synonym.interchangeable'],
    'LA002-04-b': ['sentence.comma-joins'],

    // Listening and speaking
    'LA003-01-a': ['detail.interesting-is-important'],
    'LA003-01-b': ['mainidea.one-detail', 'theme.topic-is-message'],
    'LA003-02-a': ['question.why-as-what-happened', 'text.own-knowledge-as-answer'],
    'LA003-02-b': ['question.already-answered', 'question.telling-is-asking'],
    'LA003-03-a': ['sentence.fragment-is-enough'],
    'LA003-03-b': ['retell.favorite-part'],

    // Grammar and punctuation
    'LA004-01-a': ['noun.collective-any-plural'],
    'LA004-01-b': ['plural.always-just-s', 'plural.irregular-plus-s'],
    'LA004-02-a': ['reflexive.built-on-his-their', 'reflexive.polite-form-of-me'],
    'LA004-02-b': ['past.always-ed', 'past.irregular-plus-ed'],
    'LA004-03-a': ['adverb.ends-in-ly'],
    'LA004-03-b': ['adverb.adjective-does-both'],
    'LA004-04-a': ['comma.letter-after-greeting-word'],
    'LA004-04-b': ['apostrophe.at-the-join'],
    'LA004-04-c': ['apostrophe.every-final-s', 'apostrophe.plural-owner-as-singular'],

    // Vocabulary
    'LA005-01-a': ['context.nearby-word'],
    'LA005-01-b': ['context.nearby-word'],
    'LA005-02-a': ['compound.any-small-word-inside', 'compound.literal-sum'],
    'LA005-02-b': ['prefix.any-means-not', 'affix.letters-always-affix'],
    'LA005-02-c': ['affix.base-is-whole-meaning', 'suffix.less-means-smaller-amount'],
    'LA005-03-a': ['dictionary.first-letter-only'],
    'LA005-04-a': ['sort.by-look-or-letter', 'wordrel.met-together-is-match'],
    'LA005-04-b': ['synonym.interchangeable'],

    // Reading literature
    'LA006-01-a': ['sequence.order-of-mention'],
    'LA006-01-b': ['theme.plot-is-message', 'theme.topic-is-message', 'theme.any-good-advice'],
    'LA006-02-b': ['trait.feeling-is-trait', 'trait.looks-are-trait'],
    'LA006-03-a': ['pov.characters-share-one-view'],
    'LA006-04-b': ['genre.animals-mean-fable', 'genre.real-things-means-true'],
    'LA006-04-c': ['plot.climax-is-ending'],

    // Reading informational text
    'LA007-01-a': ['mainidea.one-detail', 'mainidea.first-sentence'],
    'LA007-01-b': ['mainidea.one-detail', 'mainidea.first-sentence'],
    'LA007-02-a': ['feature.contents-for-any-word', 'feature.index-glossary-swapped'],
    'LA007-02-b': ['text.own-knowledge-as-answer'],
    'LA007-03-a': ['cause.earlier-is-cause', 'sequence.order-of-mention'],
    'LA007-04-a': ['structure.one-signal-word', 'structure.topic-decides'],
    'LA007-04-b': ['compare.fact-stays-where-read', 'sources.same-topic-same-content'],
    'LA007-04-c': ['detail.any-true-fact-supports', 'sources.same-topic-same-content'],
  },
};
