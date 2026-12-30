/**
 * Say and show on a canvas (USER 2026-11-15). A canvas whose ask has one value a child can say reports it with
 * `lumina.answer(value, misrules)`: the program computes it from its params, as it computes its goal. The author's
 * playthroughs record what the page reported, so no author writes a key into a tool call or a spec. The child may then
 * say the answer (the tutor judges it against this key) or show it on the canvas and press Check (the program's goal
 * judges it). A canvas that reports no answer is shown only, as before.
 *
 * One pure module for both authors' gates (`canvasAuthor.ts`, `scripts/canvas-check.mjs`), the boss and the tests.
 */
import { askLeaks, containsPhrase, tokenize, type SpokenKey } from '../../../components/live-activity/spokenKey';
import { spokenNumber, type KnownMiss } from '../../../components/live-activity/runtime/spokenMissContract';
import { childSound } from '../../../primitives/visual-primitives/literacy/spokenReadingMisses';
import { SENTENCE_HAS, sayAnyAnswer, sayAnyRuleText, tellExampleIssues, tellSentenceMeaning, useInSentenceMeaning, type SayAnyRule, type SentenceHas, type TellSentence, type UseInSentence } from '../sayAny';
import { literacyAnswer, literacyKey, literacyMisses, literacySay, readLiteracy, type CanvasLiteracy } from './canvasLiteracy';

/** A wrong answer a child holding one misrule says, and the misrule in a few words. */
export interface CanvasMisrule { says: string | number; because: string }

/**
 * What a canvas problem's page reported with `lumina.answer`. `choices` are the words the ask offers ("first",
 * "second", "same"; "yes", "no"): the answer and every misrule are among them, and the ask says them all.
 */
export interface CanvasSpoken {
  answer: string | number; misrules?: CanvasMisrule[]; choices?: string[];
  /** An open answer (2026-11-29): any word the rule holds for, a sentence that uses a word, or (2026-12-30) a sentence
   *  the child tells with named parts. `answer` is then the key's description ("any real word that rhymes with cat")
   *  or the sentence's example. */
  open?: CanvasOpen;
  /** A letter's sound, a letter's name, or a printed word read aloud (`canvasLiteracy.ts`): code writes the key and the
   *  known misses, and the clip is heard blind among every letter or every word one sound away. */
  literacy?: CanvasLiteracy;
  /** Library words the rule holds for, written by the gate (`sayAnyWords.ts`), never by the program. */
  examples?: string[];
}

/**
 * What a program passes to `lumina.answer` when many words are right: `{ any: 'rhymes', with: 'cat' }`,
 * `{ any: 'same-sound', at: 'first', as: 'sun' }`, `{ any: 'kind', is: 'animal' }`, or a sentence that uses a word,
 * `{ use: 'huge', means: 'very big', example: 'The elephant is huge.' }`. Stored as `CanvasOpen`.
 */
export type CanvasOpen = { say: SayAnyRule } | { use: UseInSentence; example: string } | { tell: TellSentence; example: string };

/** The word library's kinds a child can name many of. */
export const SAY_ANY_KINDS: ReadonlySet<string> = new Set(['animal', 'food', 'action', 'vehicle', 'clothing', 'toy', 'body', 'color', 'weather', 'nature', 'person', 'place', 'tool', 'drink', 'shape', 'number', 'sport', 'music', 'feeling', 'home', 'school', 'describing']);
const word1 = (v: unknown) => (typeof v === 'string' && /^[a-z][a-z' -]{0,20}$/i.test(v.trim()) ? v.trim().toLowerCase() : null);
const sayToReport = (r: SayAnyRule) => (r.type === 'rhymes' ? { any: 'rhymes', with: r.word }
  : r.type === 'same-sound' ? { any: 'same-sound', at: r.at, as: r.word } : { any: 'kind', is: r.is });

/** The open answer a page reported (or a stored problem holds), or null. */
export function readOpen(v: unknown): CanvasOpen | null {
  const o = v as Record<string, unknown> | null;
  if (!o || typeof o !== 'object') return null;
  if (o.say && typeof o.say === 'object') return readOpen(sayToReport(o.say as SayAnyRule));
  if (o.use && typeof o.use === 'object') { const u = o.use as UseInSentence; return readOpen({ use: u.word, means: u.means, example: o.example }); }
  // A told sentence: { tell: 'the dog', has: ['describes'], example: 'The big dog runs.' } (a stored problem holds tell as { about, has }).
  const tell = o.tell && typeof o.tell === 'object' ? o.tell as TellSentence : typeof o.tell === 'string' ? { about: o.tell, has: o.has as SentenceHas[] } : null;
  if (tell) {
    const about = typeof tell.about === 'string' ? tell.about.trim() : '', has = Array.isArray(tell.has) ? tell.has.filter((h): h is SentenceHas => SENTENCE_HAS.includes(h)) : [];
    const ex = typeof o.example === 'string' ? o.example.trim() : '';
    return about && about.length <= 60 && has.length && has.length === (tell.has as unknown[]).length && ex && ex.length <= 120
      ? { tell: { about, has: Array.from(new Set(has)) }, example: ex } : null;
  }
  if (o.any === 'rhymes' && word1(o.with)) return { say: { type: 'rhymes', word: word1(o.with)! } };
  if (o.any === 'same-sound' && (o.at === 'first' || o.at === 'last') && word1(o.as)) return { say: { type: 'same-sound', at: o.at, word: word1(o.as)! } };
  if (o.any === 'kind' && typeof o.is === 'string' && SAY_ANY_KINDS.has(o.is)) return { say: { type: 'kind', is: o.is } };
  const means = typeof o.means === 'string' ? o.means.trim() : '', example = typeof o.example === 'string' ? o.example.trim() : '';
  if (word1(o.use) && means && means.length <= 80 && example && example.length <= 120) return { use: { word: word1(o.use)!, means }, example };
  return null;
}
/** The key's answer line for an open answer. */
const openAnswer = (o: CanvasOpen) => ('say' in o ? sayAnyAnswer(o.say) : o.example);
/** An open answer judged on meaning: a sentence, never a word from a list. */
const isSentence = (o: CanvasOpen): o is Exclude<CanvasOpen, { say: SayAnyRule }> => 'use' in o || 'tell' in o;

/** The miss ids a canvas can name from speech, in the order the program lists its misrules. */
export const MISRULE_IDS = ['misrule_first', 'misrule_second', 'misrule_third'] as const;

const MAX_WORDS = 40;
const sayable = (v: unknown): v is string | number =>
  typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' && !!v.trim() && v.trim().length <= MAX_WORDS;
const same = (a: unknown, b: unknown) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/** The page's report as a `CanvasSpoken`, or null when it reported none or one that cannot be read. */
export function readSpoken(reported: unknown): CanvasSpoken | null {
  const r = reported as { value?: unknown; answer?: unknown; misrules?: unknown; choices?: unknown; open?: unknown; examples?: unknown; literacy?: unknown } | null;
  const raw = r && typeof r === 'object' ? r.value ?? r.answer : undefined;
  // An open answer: the page passes the rule as the value; a stored problem holds it as `open`.
  const open = r && typeof r === 'object' ? readOpen(r.open) ?? readOpen(raw) : null;
  const literacy = r && typeof r === 'object' && !open ? readLiteracy(r.literacy) ?? readLiteracy(raw) : null;
  if (literacy) return { answer: literacyAnswer(literacy), literacy };
  const value = open ? openAnswer(open) : raw;
  if (!(open ? typeof value === 'string' && !!value : sayable(value))) return null;
  const misrules = (Array.isArray(r!.misrules) ? r!.misrules : []).flatMap((m): CanvasMisrule[] => {
    const says = (m as CanvasMisrule | null)?.says, because = (m as CanvasMisrule | null)?.because;
    return sayable(says) && typeof because === 'string' && because.trim() ? [{ says: typeof says === 'string' ? says.trim() : says, because: because.trim().slice(0, 200) }] : [];
  });
  const choices = Array.isArray(r!.choices) ? r!.choices.filter(sayable).map(c => String(c).trim()) : [];
  const examples = open && Array.isArray(r!.examples) ? r!.examples.filter((x): x is string => typeof x === 'string' && !!x.trim()).slice(0, 8) : [];
  return { answer: typeof value === 'string' ? value.trim() : value as number, ...(misrules.length ? { misrules } : {}), ...(choices.length ? { choices } : {}),
    ...(open ? { open } : {}), ...(examples.length ? { examples } : {}) };
}

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** A whole number below one hundred in words. */
const underHundred = (n: number): string =>
  n <= 20 ? spokenNumber(n) : TENS[Math.floor(n / 10)] + (n % 10 ? ` ${spokenNumber(n % 10)}` : '');
/**
 * A whole number in words, to 9,999 (place value in wave 2 says 305, 3,005 and 4,050); null past that (said as
 * digits). "three hundred five": the "and" form is added by `spokenForms`.
 */
const numberWord = (n: number): string | null => {
  if (!Number.isInteger(n) || n < 0 || n > 9999) return null;
  if (n < 100) return underHundred(n);
  const th = Math.floor(n / 1000), h = Math.floor((n % 1000) / 100), rest = n % 100;
  return [th ? `${spokenNumber(th)} thousand` : '', h ? `${spokenNumber(h)} hundred` : '', rest ? underHundred(rest) : '']
    .filter(Boolean).join(' ');
};
/** The name of one of `d` equal parts, and of several. */
const PARTS: Record<number, [string, string]> = {
  2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'],
  7: ['seventh', 'sevenths'], 8: ['eighth', 'eighths'], 9: ['ninth', 'ninths'], 10: ['tenth', 'tenths'],
  12: ['twelfth', 'twelfths'], 16: ['sixteenth', 'sixteenths'], 100: ['hundredth', 'hundredths'],
};
const DIGITS = (s: string) => s.split('').map(d => spokenNumber(Number(d))).join(' ');

/**
 * How a child says the value. The first form is the value as the program wrote it; the last is the most usual way to
 * say it (the harness speaks that one). A whole number to 100 has its word; "3/4" is "three fourths" (and "three
 * quarters", "three over four"); "0.35" is "zero point three five" (and "point three five", "thirty five hundredths").
 */
export function spokenForms(v: string | number): string[] {
  const raw = String(v).trim();
  const out = [raw];
  // A negative number (DI wave 6, 11-16: -7 on a number line, a slope of -2/3) takes the positive's spoken forms
  // after "minus" or "negative"; "negative ..." comes last, the form a grade 6-8 child is taught.
  const neg = /^-\s*(\d.*)$/.exec(raw);
  if (neg) {
    const words = spokenForms(neg[1]).slice(1);
    out.push(...words.map(w => `minus ${w}`), ...words.map(w => `negative ${w}`));
    return out.filter((f, i) => out.indexOf(f) === i);
  }
  const frac = /^(\d+)\s*\/\s*(\d+)$/.exec(raw), dec = /^(\d*)\.(\d+)$/.exec(raw);
  if (frac) {
    const n = Number(frac[1]), d = Number(frac[2]), top = numberWord(n), bottom = numberWord(d), part = PARTS[d];
    if (top && bottom) out.push(`${top} over ${bottom}`);
    if (top && d === 4) out.push(`${top} ${n === 1 ? 'quarter' : 'quarters'}`);
    // Past one whole, a child may say the mixed number: "one and one fourth" for 5/4.
    if (part && d > 1 && n > d && n % d) out.push(`${numberWord(Math.floor(n / d))} and ${numberWord(n % d)} ${part[n % d === 1 ? 0 : 1]}`);
    if (top && part) out.push(`${top} ${part[n === 1 ? 0 : 1]}`);
  } else if (dec) {
    const whole = Number(dec[1] || 0), places = dec[2].length, count = numberWord(Number(dec[2]));
    if (whole === 0 && count && places <= 2) out.push(`${count} ${PARTS[places === 1 ? 10 : 100][Number(dec[2]) === 1 ? 0 : 1]}`);
    if (whole === 0) out.push(`point ${DIGITS(dec[2])}`);
    out.push(`${numberWord(whole) ?? String(whole)} point ${DIGITS(dec[2])}`);
  } else if (/^\d{1,3}(,\d{3})*$|^\d+$/.test(raw)) {
    const n = Number(raw.replace(/,/g, '')), word = numberWord(n);
    // "three hundred and five" is how many children say it; the plain form stays last (the harness speaks it).
    if (word && n > 100 && n % 100) out.push(`${numberWord(n - (n % 100))} and ${underHundred(n % 100)}`);
    // A child asked "how many are left" says "none" as often as "zero".
    if (n === 0) out.push('none', 'nothing');
    if (word) out.push(word);
  }
  return out.filter((f, i) => out.indexOf(f) === i);
}
const forms = spokenForms;

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** A fraction's value as [top, bottom] in lowest terms, or null when the value is not a fraction. */
const fractionValue = (v: string | number): [number, number] | null => {
  const m = /^(\d+)\s*\/\s*(\d+)$/.exec(String(v).trim());
  if (!m || !Number(m[2])) return null;
  const n = Number(m[1]), d = Number(m[2]), g = gcd(n, d) || 1;
  return [n / g, d / g];
};
const sameValue = (a: unknown, b: unknown) => {
  const x = fractionValue(String(a)), y = fractionValue(String(b));
  return same(a, b) || (!!x && !!y && x[0] === y[0] && x[1] === y[1]);
};

/**
 * The other names of a fraction's amount: 3/6 is also one half, two fourths and six twelfths (DI batch 2, 11-15: a child who recuts 1/2 + 1/4 into eighths says "six eighths", which is right). Only denominators with a part name, so
 * every form is one a child says. A whole number is not added: "one whole" is how an ask states the amount to shade.
 */
function equalFractionForms(v: string | number): string[] {
  const f = fractionValue(v);
  if (!f || f[1] === 1) return [];
  const [n, d] = f;
  return Object.keys(PARTS).map(Number)
    .filter(p => p % d === 0 && (n * p) / d <= 100)
    .map(p => `${(n * p) / d}/${p}`)
    .filter(x => !same(x, v))
    // The part names only ("two fourths", "one and one half"): the tutor reads this list, so no digits or "over" forms.
    .flatMap(x => forms(x).filter(f => f !== x && !f.includes(' over ')));
}

/** The key the tutor judges by. Never written by an author: read from what the page reported. */
export function canvasSpokenKey(s: CanvasSpoken): SpokenKey {
  if (s.literacy) return literacyKey(s.literacy);
  if (s.open) {
    if ('use' in s.open) return { answer: s.open.example, alsoAccept: [], meaning: useInSentenceMeaning(s.open.use) };
    if ('tell' in s.open) return { answer: s.open.example, alsoAccept: [], meaning: tellSentenceMeaning(s.open.tell) };
    return { answer: sayAnyAnswer(s.open.say), alsoAccept: s.examples ?? [], ...sayAnyRuleText(s.open.say) };
  }
  const [answer, ...alsoAccept] = forms(s.answer);
  const equal = equalFractionForms(s.answer).filter(x => x !== answer && !alsoAccept.includes(x));
  return { answer, alsoAccept: [...alsoAccept, ...equal], ...(s.choices?.length ? { menu: s.choices } : {}) };
}

/** The known wrong answers of this problem, one per misrule the program named. */
export function canvasSpokenMisses(s: CanvasSpoken): KnownMiss[] {
  if (s.literacy) return literacyMisses(s.literacy);
  // An open answer's misses carry no examples: with no closed set of options, the blind hearing must not run on it.
  return (s.misrules ?? []).slice(0, MISRULE_IDS.length).map((m, i) => ({
    id: MISRULE_IDS[i], pattern: `The learner's answer is ${String(m.says)}: ${m.because}.`, ...(s.open ? {} : { examples: forms(m.says).slice(-1) }),
  }));
}

/** The harness's spoken answers: the key's own words, and a misrule's answer or a plainly different one. */
export function canvasSay(s: CanvasSpoken): { correct: string; plainWrong: string } {
  if (s.literacy) return literacySay(s.literacy);
  if (s.open) {
    // A told sentence's plain wrong answer is the thing named alone: a word, not a sentence.
    const ref = 'use' in s.open ? s.open.use.word : 'tell' in s.open ? s.open.tell.about : s.open.say.type === 'kind' ? 'blue' : s.open.say.word;
    return { correct: isSentence(s.open) ? s.open.example : s.examples?.[0] ?? '', plainWrong: String(s.misrules?.[0]?.says ?? ref) };
  }
  const wrong = s.misrules?.[0]?.says ?? s.choices?.find(c => !same(c, s.answer)) ?? (typeof s.answer === 'number' ? s.answer + 1 : 'banana');
  return { correct: forms(s.answer).at(-1)!, plainWrong: forms(wrong).at(-1)! };
}

/**
 * What blocks a said answer, as sentences an author can act on. `reports` are the raw `lumina.answer` reports of the
 * plays that were run (rest, after the proof, after the wrong attempt); a stored lesson passes none.
 */
export function spokenIssues(ask: string, rest: unknown, reports: readonly unknown[] = []): string[] {
  if (rest == null) return reports.some(r => r != null) ? ['lumina.answer is reported only after the child acts: report it from the first render, from params'] : [];
  const s = readSpoken(rest);
  if (!s) return ["lumina.answer takes one value a child can say (a number or a few words, under 40 characters), a letter or a printed word ({ sound: 'm' }, { sound: 'm', of: 'moon' }, { name: 'm' }, { read: 'cat' }), or an open answer: { any: 'rhymes', with }, { any: 'same-sound', at: 'first' | 'last', as }, { any: 'kind', is }, { use, means, example }, or { tell, has: ['who-does' | 'describes' | 'and' | 'but' | 'question' | 'he' | 'she' | 'they'], example }"];
  const e: string[] = [];
  if (s.literacy && (((rest as { misrules?: unknown[] }).misrules ?? []).length || (rest as { choices?: unknown }).choices != null))
    e.push('a letter or a printed word takes no misrules and no choices: code knows the wrong answers children give');
  if (s.open) {
    if ((rest as { choices?: unknown }).choices != null) e.push('an open answer takes no choices: any word that fits is right');
    if ('use' in s.open && !containsPhrase(s.open.example, s.open.use.word)) e.push(`the example sentence does not use "${s.open.use.word}"`);
    if (isSentence(s.open) && containsPhrase(ask, s.open.example)) e.push('the ask says the example sentence');
    if ('tell' in s.open) e.push(...tellExampleIssues(s.open.tell, s.open.example));
  }
  // The assignment is fixed when the problem opens, so the said answer cannot depend on what the child does.
  if (reports.some(r => !same(readSpoken(r)?.answer, s.answer)))
    e.push('the said answer changed when the child acted: lumina.answer must be the one answer to the ask for these params, computed from params, not from the child\'s work');
  const raw = (rest as { misrules?: unknown }).misrules;
  const listed = Array.isArray(raw) && !s.literacy ? raw.length : 0;
  if (listed > MISRULE_IDS.length) e.push(`at most ${MISRULE_IDS.length} misrules: keep the wrong answers children most often give`);
  if (listed !== (s.misrules?.length ?? 0)) e.push('each misrule needs { says, because }: the wrong value a child says, and the wrong rule behind it in a few words');
  for (const m of s.misrules ?? []) if (sameValue(m.says, s.answer)) e.push(`a misrule says ${String(m.says)}, which is the right answer`);
  if (new Set((s.misrules ?? []).map(m => String(m.says).toLowerCase())).size !== (s.misrules?.length ?? 0)) e.push('two misrules say the same value');
  const rawChoices = (rest as { choices?: unknown }).choices;
  if (rawChoices != null && !s.literacy) {
    const c = s.choices ?? [];
    if (!Array.isArray(rawChoices) || c.length !== rawChoices.length || c.length < 2 || c.length > 4 || new Set(c.map(x => x.toLowerCase())).size !== c.length)
      e.push('choices takes 2 to 4 different words the child chooses from ("first", "second", "same")');
    else {
      if (!c.some(x => same(x, s.answer))) e.push(`the answer ${String(s.answer)} is not one of the choices`);
      for (const m of s.misrules ?? []) if (!c.some(x => same(x, m.says))) e.push(`a misrule says ${String(m.says)}, which is not one of the choices`);
      e.push(...askLeaks(ask, canvasSpokenKey(s)).map(problem => `the ask ${problem}: an ask with choices says every choice, so the child knows what to pick from`));
    }
  } else e.push(...askLeaks(ask, canvasSpokenKey(s), s.literacy?.type === 'sound' && s.literacy.of ? [s.literacy.of] : []).map(problem => `the ask ${problem}, and the child may answer out loud`));
  return e;
}

/**
 * What blocks a spec that states a `rule` (a DI canvas, `qa/canvas/DI_CANVAS_ROADMAP.md`): one rule shown over a range
 * of problems, with the wrong rule it replaces named where the two give different answers. `problems` are each
 * problem's report at rest, in order (null: shown only).
 */
export function ruleIssues(problems: ReadonlyArray<CanvasSpoken | null>): string[] {
  const e: string[] = [];
  if (problems.length < 5) e.push(`a rule needs a range of examples: 5 or more problems (it has ${problems.length})`);
  const named = problems.filter(p => p?.misrules?.length).length;
  if (named < 3) e.push(`${named} problem(s) name a misrule: at least 3 need one, on problems where the wrong rule gives a different answer from the right one`);
  const said = problems.map(p => (p ? String(p.answer).toLowerCase() : null));
  const run = said.findIndex((a, i) => a !== null && a === said[i + 1] && a === said[i + 2]);
  if (run >= 0) e.push(`problems ${run + 1} to ${run + 3} have the same answer (${said[run]}): a child can repeat it without using the rule`);
  return e;
}

/**
 * A blind player's answer to one problem's said question (USER 2026-12-18, from Speedrun's blind solver): a fresh
 * subagent that never saw the key reads the ask and the first screen, says its answer, names any other answer it
 * thinks is also right, and says what on screen or in the ask states the answer outright. `/canvas-eval` records it
 * with the blind play.
 */
export interface BlindSaid { said?: string | number | null; alsoRight?: ReadonlyArray<string | number> | null; givenAway?: string | null }
export type BlindSaidVerdict = 'right' | 'misrule' | 'wrong' | 'missing' | 'not-compared';

/** Whether `said` is one of `accepted`, as a child would say it: word tokens equal, or the same fraction. */
const saysOneOf = (said: string | number, accepted: ReadonlyArray<string | number>) => {
  const t = tokenize(String(said)).join(' ');
  return !!t && accepted.some(a => tokenize(String(a)).join(' ') === t || sameValue(said, a));
};

/**
 * The blind answer checked against the key the page reported. `right`: an answer the tutor accepts. `misrule`: the
 * wrong answer of a misrule the program named. `wrong`: any other answer. `missing`: none given. `not-compared`: an
 * open answer with no library examples, or a sentence judged on meaning, which the judge reads instead. `issues` are
 * the reasons the blind play does not pass, as sentences an author can act on: a wrong answer, a second right
 * answer (the question is ambiguous), or an answer the screen or the ask states outright.
 */
export function blindSaidIssues(key: CanvasSpoken, blind: BlindSaid): { verdict: BlindSaidVerdict; issues: string[] } {
  const k = canvasSpokenKey(key);
  // A letter's sound is written "/m/" by a blind player and "mmm" by the key.
  const accepted = [k.answer, ...k.alsoAccept, ...(k.letterSound ? [k.letterSound, childSound(k.letterSound)] : [])];
  const said = blind.said == null || String(blind.said).trim() === '' ? null : blind.said;
  const issues: string[] = [];
  let verdict: BlindSaidVerdict;
  if (said == null) verdict = 'missing';
  else if (key.open && isSentence(key.open)) verdict = 'not-compared';
  else if (saysOneOf(said, key.open ? k.alsoAccept : accepted)) verdict = 'right';
  else if ((key.misrules ?? []).some(m => saysOneOf(said, forms(m.says)))) verdict = 'misrule';
  // An open answer holds for words past the library's examples, so another word is for the judge to read.
  else verdict = key.open ? 'not-compared' : 'wrong';
  if (verdict === 'missing') issues.push('the blind player gave no answer to the said question: brief it to say one from the ask and the first screen, before acting');
  if (verdict === 'misrule') {
    const m = (key.misrules ?? []).find(x => saysOneOf(said!, forms(x.says)))!;
    issues.push(`the blind player said ${String(said)}, the answer of a child who ${m.because}: the first screen or the ask leads there (an unclear ask, a picture that draws the wrong case, or a key that answers another question)`);
  }
  if (verdict === 'wrong') issues.push(`the blind player said ${String(said)}, which the key does not accept: the ask or the first screen does not lead to the answer (unclear wording, something hidden, or a key that answers another question)`);
  // A second answer the player thinks is right is a fault only when the key does not accept it too ("four" beside "4").
  // An open answer has many right words by design.
  const others = key.open ? [] : (blind.alsoRight ?? []).filter(a => String(a).trim() && !saysOneOf(a, accepted));
  if (others.length) issues.push(`the blind player found another right answer (${others.map(String).join(', ')}): the question can be read two ways, so rewrite the ask or the picture until one answer is right`);
  if (blind.givenAway?.trim()) issues.push(`the blind player says the answer is given away: ${blind.givenAway.trim()}`);
  return { verdict, issues };
}
