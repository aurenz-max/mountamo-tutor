import { Type, Schema } from "../aiProvider/aiTypes";
import { ai } from "../aiClient";
import type { GenerationContext } from "../generation/generationContext";
import { resolveEvalModes, type ChallengeTypeDoc } from "../evalMode";
import type { WorldGlobeData } from "../../primitives/visual-primitives/history/WorldGlobe";
import {
  PLACES, STATE_COUNTRIES, askable, inWords, kindWord, nameOf, placeOf, scopeWords, validScope, whereFacts,
  type GlobeScope, type Place,
} from "../../primitives/visual-primitives/history/globe/atlas";
import {
  GLOBE_TASKS, buildGlobeSession, codeFact, tourFor, type GlobeChallenge, type GlobeTask, type GlobeTier,
} from "../../primitives/visual-primitives/history/globe/globeModel";

export type { WorldGlobeData };

/**
 * World globe generator. Code owns the map: every place, border, size, ask and answer comes from the atlas. The model
 * does what a map cannot:
 *   1. plan (fast): which part of the world this lesson is about, and which places it names;
 *   2. write (smart for clues, fast without): one thing worth knowing about each place, and the clues for a mystery place;
 *   3. check (smart, a separate call that never sees the answers): guess each mystery place from its clues alone, and
 *      judge every sentence true or not. What fails is replaced by a plain fact read off the map.
 */

const CHALLENGE_TYPE_DOCS: Record<GlobeTask, ChallengeTypeDoc> = {
  find_place: { promptDoc: '"find_place": spin a real globe and tap a named continent, country or state.', schemaDescription: "'find_place' (find it on the globe)" },
  true_size: { promptDoc: '"true_size": compare how big two places really are by sliding one over the other on the globe; flat maps stretch places near the poles.', schemaDescription: "'true_size' (which is really bigger)" },
  place_piece: { promptDoc: '"place_piece": drag a continent, country or state shaped like a puzzle piece to where it belongs on the globe.', schemaDescription: "'place_piece' (map puzzle)" },
  name_place: { promptDoc: '"name_place": say the name of the continent, country or state that glows on the globe.', schemaDescription: "'name_place' (say its name)" },
  mystery_place: { promptDoc: '"mystery_place": work out which country or state fits a set of clues, then tap it.', schemaDescription: "'mystery_place' (solve the clues)" },
  fly_in: { promptDoc: '"fly_in": zoom from space to a continent, then a country, then a state: which place is inside which.', schemaDescription: "'fly_in' (a place inside a place)" },
  neighbors: { promptDoc: '"neighbors": tap every country or state that shares a border with a named one.', schemaDescription: "'neighbors' (who touches it)" },
};
const ASKS = 5;

const CONTINENTS = askable({ kind: "continent", parent: null }).map(p => p.id);
const str = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();

/** Atlas places the lesson's own words name, as whole words. */
export function placesNamed(text: string): Place[] {
  const t = ` ${norm(text)} `;
  const hit = PLACES.filter(p => p.ask && t.includes(` ${norm(p.name.replace(/^The /, ""))} `));
  // "South America" is not the country "America", and "New Mexico" is not Mexico.
  return hit.filter(p => !hit.some(q => q !== p && norm(q.name).includes(norm(p.name)) && norm(q.name) !== norm(p.name)
    && !t.split(` ${norm(q.name)} `).join("  ").includes(` ${norm(p.name)} `)));
}

/** Without a plan: a place the lesson names, else what the grade studies. */
export function fallbackScope(named: readonly Place[], text: string, grade: string): GlobeScope {
  const country = named.find(p => p.kind === "country" && (STATE_COUNTRIES as readonly string[]).includes(p.id));
  if (/\b(states|provinces|territories)\b/i.test(text)) return { kind: "state", parent: country?.id ?? "USA" };
  const state = named.find(p => p.kind === "state");
  if (state && !named.some(p => p.kind === "country")) return { kind: "state", parent: state.parent! };
  const continent = named.find(p => p.kind === "continent");
  if (named.some(p => p.kind === "country")) {
    const parents = Array.from(new Set(named.filter(p => p.kind === "country").map(p => p.parent!)));
    return { kind: "country", parent: parents.length === 1 ? parents[0] : null };
  }
  if (continent && /\bcountr/i.test(text)) return validScope({ kind: "country", parent: continent.id })!;
  if (/\bcountr/i.test(text)) return { kind: "country", parent: null };
  if (/\bcontinent/i.test(text) || /^(k|1|2|kindergarten)$/i.test(grade)) return { kind: "continent", parent: null };
  return { kind: "country", parent: continent && continent.id !== "antarctica" ? continent.id : null };
}

const planSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Names the activity in 2-5 words, e.g. 'Around South America'. Never names a place that is an answer." },
    description: { type: Type.STRING, description: "One warm sentence inviting the child to explore. No facts and no answers." },
    level: { type: Type.STRING, enum: ["continents", "countries", "states"], description: "What the child finds, names or compares: continents, countries, or the states/provinces of one country." },
    inside: { type: Type.STRING, enum: ["world", ...CONTINENTS, ...STATE_COUNTRIES], description: "Where: for countries, the one continent the lesson is about, or world; for states, the country; for continents, world." },
    places: { type: Type.ARRAY, items: { type: Type.STRING }, description: "At most 10 real places of that level, by their common English names: the ones the lesson names, or the ones in the region it means (the American South, Scandinavia, the Middle East). Empty when it means the whole area." },
  },
  required: ["title", "description", "level", "inside", "places"],
};

async function planLesson(ctx: GenerationContext, named: readonly Place[], text: string) {
  const back = { title: "", description: "", scope: fallbackScope(named, text, ctx.grade ?? ctx.gradeLevel), focus: named.map(p => p.id) };
  try {
    const res = await ai.models.generateContent({
      model: "fast",
      contents: `LESSON TOPIC: ${ctx.topic}\n${ctx.title ? `ACTIVITY TITLE: ${ctx.title}\n` : ""}${ctx.intent ? `ACTIVITY INTENT: ${ctx.intent}\n` : ""}`
        + `${ctx.objective?.text ? `LEARNING OBJECTIVE: ${ctx.objective.text}\n` : ""}LEARNER: ${ctx.gradeContext || "elementary"}\n\n`
        + "You are choosing the part of a real globe this geography lesson works on. The app holds the map and writes every question. "
        + "Follow the lesson's own words first. When it names no place: Kindergarten to grade 2 works on continents; grade 3 and up on countries. "
        + "When the lesson means a region smaller than that area, list the region's places in `places`; leaving them out sends the child somewhere else. "
        + "Use states only when the lesson is about states, provinces or territories, or names one.",
      config: { responseMimeType: "application/json", responseSchema: planSchema },
    });
    const d = res.text ? JSON.parse(res.text) : null;
    const kind = ({ continents: "continent", countries: "country", states: "state" } as const)[str(d?.level) as "states"];
    const scope = validScope({ kind, parent: str(d?.inside) }) ?? back.scope;
    const focus = new Set(back.focus);
    console.log(`[WorldGlobe] plan: ${str(d?.level)} in ${str(d?.inside)}, places [${(d?.places ?? []).join(", ")}]`);
    for (const name of Array.isArray(d?.places) ? d.places : [])
      for (const p of askable(scope)) if (norm(str(name).replace(/^the /i, "")) === norm(p.name.replace(/^The /, ""))) focus.add(p.id);
    return { title: str(d?.title), description: str(d?.description), scope, focus: Array.from(focus) };
  } catch (err) {
    console.warn("[WorldGlobe] plan failed, using the lesson's own words:", err);
    return back;
  }
}

const writeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    places: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "The id given for the place." },
          wonder: { type: Type.STRING, description: "One true sentence, at most 18 words, that makes a child want to go there." },
          clues: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Only for a place marked MYSTERY: three clues, hardest first. Otherwise empty." },
        },
        required: ["id", "wonder", "clues"],
      },
    },
  },
  required: ["places"],
};
const checkSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    guesses: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: {
      riddle: { type: Type.INTEGER },
      place: { type: Type.STRING, description: "The one place that fits every clue, by its common English name." },
      alsoFits: { type: Type.STRING, description: "Another place of that kind that fits every clue just as well, or empty." },
      falseClue: { type: Type.BOOLEAN, description: "True when any clue is false of that place, or you are not sure it is true." },
    }, required: ["riddle", "place", "alsoFits", "falseClue"] } },
    sentences: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: {
      n: { type: Type.INTEGER },
      problem: { type: Type.STRING, description: "What is false, out of date, doubtful, unkind or a stereotype about it. Empty when it is plainly true and fair." },
      ok: { type: Type.BOOLEAN },
    }, required: ["n", "problem", "ok"] } },
  },
  required: ["guesses", "sentences"],
};

const says = (text: string, p: Place) => {
  const t = ` ${norm(text)} `, name = norm(p.name.replace(/^The /, ""));
  // "Brazilian" gives Brazil away as surely as "Brazil" does.
  return t.includes(name) || (name.length > 5 && t.includes(` ${name.slice(0, Math.max(4, name.length - 2))}`));
};
const short = (s: string, words: number) => !!s && s.split(" ").length <= words;

interface Written { wonder?: string; clues?: string[] }

/** Steps 2 and 3. Whatever does not come back checked is simply absent. */
async function writeAndCheck(places: readonly Place[], mystery: ReadonlySet<string>, gradeContext: string): Promise<Map<string, Written>> {
  const out = new Map<string, Written>();
  const res = await ai.models.generateContent({
    // Clues need thought to fit one place only; a single sentence does not, and the check below reads both.
    model: mystery.size ? "smart" : "fast",
    contents: `You are a geographer who loves talking with children. Learner: ${gradeContext || "elementary school"}.\n\n`
      + `For each place below write one "wonder": a true sentence that makes the place real and memorable: an animal, a river, a mountain, a food people `
      + `there love, something people built, what the land is like. Concrete, not "is known for its rich culture". Prefer what stays true for many years. `
      + `No leaders, wars, populations or money. No "-est" or "only" claim unless every encyclopedia agrees. Name the place itself, never "this place".\n\n`
      + `For a place marked MYSTERY also write three clues a child can use to find it on a globe: first something about life, nature or land there; then what is `
      + `around it (seas, mountains, neighbors); then the easiest, almost a giveaway. Together they must fit that one place and no other. Never write its name, `
      + `a word made from its name, its people's name, or its capital.\n\nThe map facts given are certain. Do not contradict them.\n\n`
      + places.map(p => `id ${p.id}: ${p.name}${p.parent ? `, a ${kindWord(p)} in ${inWords(p.parent)}` : ", a continent"}${mystery.has(p.id) ? " [MYSTERY]" : ""}. Map facts: ${whereFacts(p).join(" ") || "none"}`).join("\n"),
    config: { responseMimeType: "application/json", responseSchema: writeSchema },
  });
  const rows: { p: Place; wonder: string; clues: string[] }[] = [];
  for (const r of (res.text ? JSON.parse(res.text).places : []) ?? []) {
    const p = places.find(q => q.id === str(r?.id));
    if (!p) continue;
    const clues = (Array.isArray(r.clues) ? r.clues : []).map(str).filter(Boolean);
    rows.push({ p, wonder: short(str(r.wonder), 24) ? str(r.wonder) : "",
      clues: mystery.has(p.id) && clues.length === 3 && clues.every((c: string) => short(c, 26) && !says(c, p) && !(p.cap && says(c, { ...p, name: p.cap }))) ? clues : [] });
  }
  const riddles = rows.filter(r => r.clues.length), sentences = rows.filter(r => r.wonder);
  if (!rows.length) return out;
  const check = await ai.models.generateContent({
    model: "smart",
    contents: "You check geography for a children's globe. Be strict: a child will believe every word.\n\n"
      + (riddles.length ? `RIDDLES. For each, name the one place that fits every clue.\n${riddles.map((r, i) => `Riddle ${i + 1} (a ${kindWord(r.p)}${r.p.kind === "state" ? ` of ${inWords(r.p.parent!)}` : ""}): ${r.clues.join(" ")}`).join("\n")}\n\n` : "")
      + `SENTENCES. For each, say whether it is plainly true today, fair to the people who live there, and right for children.\n${sentences.map((r, i) => `${i + 1}. ${r.wonder}`).join("\n")}`,
    config: { responseMimeType: "application/json", responseSchema: checkSchema },
  });
  const verdict = check.text ? JSON.parse(check.text) : {};
  const dropped: string[] = [];
  sentences.forEach((r, i) => {
    const v = (verdict.sentences ?? []).find((s: { n: number }) => s.n === i + 1);
    if (v?.ok === true) out.set(r.p.id, { ...out.get(r.p.id), wonder: r.wonder }); else dropped.push(`"${r.wonder}" (${str(v?.problem) || "not judged"})`);
  });
  riddles.forEach((r, i) => {
    const v = (verdict.guesses ?? []).find((g: { riddle: number }) => g.riddle === i + 1);
    const right = v && norm(str(v.place).replace(/^the /i, "")) === norm(r.p.name.replace(/^The /, "")) && !v.falseClue && !str(v.alsoFits);
    if (right) out.set(r.p.id, { ...out.get(r.p.id), clues: r.clues }); else dropped.push(`clues for ${r.p.name} (guessed ${str(v?.place) || "nothing"}${str(v?.alsoFits) ? ` or ${str(v.alsoFits)}` : ""}${v?.falseClue ? ", a clue is doubtful" : ""})`);
  });
  if (dropped.length) console.log(`[WorldGlobe] the checker turned down ${dropped.length}: ${dropped.join("; ")}`);
  return out;
}

export const generateWorldGlobe = async (ctx: GenerationContext): Promise<WorldGlobeData> => {
  const text = [ctx.topic, ctx.intent, ctx.objective?.text].filter(Boolean).join(" ");
  const [resolution, plan] = await Promise.all([
    resolveEvalModes("world-globe", { targetEvalMode: ctx.targetEvalMode, intent: ctx.intent, objectiveText: ctx.objective?.text }, CHALLENGE_TYPE_DOCS),
    planLesson(ctx, placesNamed(text), text),
  ]);
  // Code builds every ask, so a mixed session is the ladder itself: find, compare, place, name, solve.
  const tasks: GlobeTask[] = resolution ? GLOBE_TASKS.filter(t => resolution.allowedTypes.includes(t)) : GLOBE_TASKS.slice(0, ASKS);
  const tier: GlobeTier = ctx.supportTier ?? "medium";
  const count = Math.max(ASKS, tasks.length);
  const challenges = buildGlobeSession({ tasks: tasks.length ? tasks : ["find_place"], scope: plan.scope, count, tier, focus: plan.focus });
  if (!challenges.length) throw new Error(`[WorldGlobe] no asks for ${scopeWords(plan.scope)}`);
  const tour = tourFor(challenges, tier);

  const ids = Array.from(new Set(challenges.map(c => c.targetId)));
  const mystery = new Set(challenges.filter(c => c.type === "mystery_place").map(c => c.targetId));
  let written = new Map<string, Written>();
  try { written = await writeAndCheck(ids.map(id => placeOf(id)!), mystery, ctx.gradeContext); }
  catch (err) { console.warn("[WorldGlobe] writing or checking failed, using map facts:", err); }
  console.log(`[WorldGlobe] ${tasks.join("+")} on ${scopeWords(plan.scope)} (${tier}): ${ids.map(nameOf).join(", ")}; `
    + `${Array.from(written.values()).filter(w => w.wonder).length}/${ids.length} written facts and ${Array.from(written.values()).filter(w => w.clues).length}/${mystery.size} riddles passed`);

  const finish = (c: GlobeChallenge): GlobeChallenge => {
    const w = written.get(c.targetId);
    return { ...c, ...(c.type === "mystery_place" && w?.clues ? { clues: w.clues } : {}),
      ...(w?.wonder ? { wonder: w.wonder } : c.type === "true_size" ? {} : { wonder: codeFact(placeOf(c.targetId)!) }) };
  };
  return {
    title: plan.title || "Spin the World",
    description: plan.description || `Explore ${scopeWords(plan.scope)} on a real globe.`,
    challenges: challenges.map(finish),
    challengeType: challenges[0].type,
    ...(tour.length ? { tour: tour.map(s => ({ ...s, fact: written.get(s.id)?.wonder ?? s.fact })) } : {}),
    ...(ctx.supportTier ? { supportTier: ctx.supportTier } : {}),
  };
};
