/**
 * DeepDive Orchestrator Generator
 *
 * Two-stage generation:
 * 1. ORCHESTRATOR (gemini-flash-lite-latest) — plans which blocks to use, in what order,
 *    with per-block briefs and tutoring instructions.
 * 2. PARALLEL BLOCK GENERATORS (gemini-flash-lite-latest) — each gets a tight brief
 *    and a fixed schema for its block type. Runs concurrently.
 *
 * Image blocks use gemini-flash-lite-latest-image for real AI-generated images.
 */

import { Type, Schema } from '../aiProvider/aiTypes';
import { ai } from '../geminiClient';
import { buildScopePromptSection } from '../scopeContext';
import { shuffleIndexedChoices } from '../../utils/choiceOrder';
import type { GenerationContext } from '../generation/generationContext';
import type {
  DeepDiveData,
  DeepDiveBlock,
  HeroImageBlockData,
  KeyFactsBlockData,
  DataTableBlockData,
  MultipleChoiceBlockData,
  PullQuoteBlockData,
  ProseBlockData,
  TimelineBlockData,
  FillInBlankBlockData,
  CompareContrastBlockData,
  DiagramBlockData,
  MiniSimBlockData,
  PerspectivesBlockData,
  HypothesisLabBlockData,
  HypothesisVariableRole,
  BlockType,
  WrapperLayout,
} from '../../primitives/visual-primitives/core/deep-dive/types';
import { matchTemplate } from '../../primitives/visual-primitives/core/deep-dive/composition-templates';
import { isEvaluableBlock } from '../../primitives/visual-primitives/core/deep-dive/deepDiveWorkspace';
import { drawerMenu, drawerMenuLine, generateDrawerBlock } from './deep-dive-agent/drawers';
import { MATH_WRITING_RULE, repairMathDeep } from '../../utils/mathText';

// ═══════════════════════════════════════════════════════════════════════
// Stage 1: Orchestrator — plans the block layout
// ═══════════════════════════════════════════════════════════════════════

interface OrchestratorBlockPlan {
  blockType: string;
  label: string;
  brief: string;
  tutoringBrief: string;
  transitionCue: string;
}

interface OrchestratorPlan {
  title: string;
  subtitle: string;
  narrativeArc: string;
  layout: string;
  blocks: OrchestratorBlockPlan[];
}

const ORCHESTRATOR_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Engaging title for the deep dive' },
    subtitle: { type: Type.STRING, description: 'One-sentence subtitle explaining the scope' },
    narrativeArc: { type: Type.STRING, description: '2-3 sentences describing the learning journey from start to finish' },
    layout: {
      type: Type.STRING,
      description: 'Wrapper layout strategy: stack (vertical single column, default), grid_2col (two-column grid for comparison/analytical content), reveal_progressive (cards appear one at a time after interaction — great for misconception repair), masonry (Pinterest-style variable-height grid for broad overviews with many small blocks)',
    },
    blocks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          blockType: {
            type: Type.STRING,
            description: 'One of: hero-image, key-facts, data-table, multiple-choice, pull-quote, prose, timeline, fill-in-blank, compare-contrast, diagram, mini-sim, perspectives, hypothesis-lab',
          },
          label: { type: Type.STRING, description: 'Short display label for this block (e.g. "Key Facts", "Quick Quiz")' },
          brief: { type: Type.STRING, description: 'Detailed content brief for the block generator. Be specific about what to include.' },
          tutoringBrief: { type: Type.STRING, description: 'What the AI tutor should do when the student is on this block' },
          transitionCue: { type: Type.STRING, description: 'How this block connects to the next one — narrative flow' },
        },
        required: ['blockType', 'label', 'brief', 'tutoringBrief', 'transitionCue'],
      },
    },
  },
  required: ['title', 'subtitle', 'narrativeArc', 'layout', 'blocks'],
};

/**
 * Pre-reader (K / kindergarten) audience check on the prose `gradeLevel`
 * descriptor threaded through this generator ("grade K student" when ctx.grade
 * is canonical, band prose like "kindergarten" on free-form lessons). Same
 * signal class as the shared client-side isPreReaderGrade — duplicated here
 * because kindergartenMode.ts is a 'use client' module.
 */
export function isPreReaderAudience(gradeLevel: string): boolean {
  return /(grade\s*k\b|kinder|preschool|pre-?k\b|prek)/i.test(gradeLevel);
}

/**
 * Block palette + text-load rules for pre-readers (reader-fit PRE band
 * contract): pictures and audio carry the lesson, text never gates progress.
 * Text-gated block types (fill-in-blank word banks, data tables, timelines,
 * perspectives narratives, hypothesis-lab chips, compare-contrast sorts) are
 * excluded at the planning stage — the components have no pre-reader mode.
 */
function getPreReaderGuidance(): string {
  return `## AUDIENCE: PRE-READER (Kindergarten)
These students CANNOT READ YET. The AI tutor reads everything aloud; pictures carry the meaning.
- ONLY use these block types: hero-image, key-facts, prose, pull-quote, multiple-choice, diagram (explore), mini-sim.
- NEVER use: fill-in-blank, data-table, timeline, compare-contrast, perspectives, hypothesis-lab. These demand reading.
- 4-6 blocks total. Layout: stack.
- key-facts: each fact ONE short sentence; the emoji icon must visually depict the fact.
- prose: at most 2 SHORT paragraphs (2-3 simple sentences each); never request columns/masonry layouts.
- multiple-choice: question ONE short sentence (max 12 words); options 1-4 words each, each depictable by an emoji.`;
}

function buildOrchestratorPrompt(
  topic: string,
  gradeLevel: string,
  evalMode?: string,
  templateId?: string,
  scopeSection?: string,
): string {
  const evalGuidance = getEvalModeGuidance(evalMode);
  const { promptHint } = matchTemplate(evalMode, templateId);
  const preReaderSection = isPreReaderAudience(gradeLevel) ? `\n${getPreReaderGuidance()}\n` : '';

  return `You are an expert learning experience designer. Plan a DeepDive lesson on "${topic}" for ${gradeLevel} students.
${scopeSection ?? ''}${preReaderSection}

A DeepDive is a vertical scroll experience assembled from modular blocks. Your job is to plan which blocks to use, in what order, write a content brief for each, and choose a wrapper layout strategy.

## Available Block Types
- **hero-image**: An AI-generated image that anchors attention. Brief should describe the visual scene in detail.
- **key-facts**: 3-5 bullet-point facts with emoji icons. Quick knowledge transfer.
- **data-table**: Structured comparison or data table. Brief should specify headers and what data to include.
- **multiple-choice**: A comprehension question with 4 options and explanation. Brief should specify what concept to test and the difficulty level.
- **pull-quote**: An editorial highlight — 1-2 sentences that capture the most important insight from the surrounding content. The brief IS the quote text (pithy, not a paragraph). The label is the attribution source. No separate generation needed. Use pull quotes after display blocks to highlight key takeaways. Never place two pull quotes adjacent.
- **prose**: Explanatory narrative text — 2-4 paragraphs that explain *why* something matters, provide context, or connect structured blocks narratively. Brief should specify the explanatory focus and tone. Place between display blocks (e.g., KeyFacts → Prose → DataTable) to create reading flow. Never place two prose blocks adjacent. Optionally include a figure by mentioning "include a figure of [description]" in the brief. Layout options: mention "masonry layout" in the brief for card-grid style (best with 3-4+ short paragraphs, e.g., fun facts, multiple perspectives, comparisons). Mention "reveal animation" for text that animates in line-by-line on scroll (great for dramatic or climactic content). Mention "columns layout" to force newspaper-style multi-column text.
- **timeline**: A chronological sequence of 3-6 events with dates, titles, and descriptions. Perfect for history, biology (evolution), technology (inventions), and any narrative with a temporal dimension. Brief should specify the time period and what events to include.
- **fill-in-blank**: A vocabulary/concept question where one key word is blanked out of a sentence and the student picks from a word bank. Brief should specify the concept area and difficulty. Use for precise vocabulary testing — complements multiple-choice by testing recall rather than recognition.
- **compare-contrast**: Side-by-side comparison of two items, concepts, or perspectives with 3-4 points each. Brief should specify what two things to compare and what dimensions to highlight. Great for science (plant vs animal cell), history (opposing viewpoints), geography (regions), etc.
- **diagram**: AI-generated labeled diagram for spatial/structural understanding — how parts relate to a whole. Brief should describe the visual scene to generate and list 3-6 key features to label with their descriptions. Perfect for physics (double-slit apparatus, force diagrams), biology (cell organelles, organ systems), chemistry (molecular structure), geography (map features). In explore/recall modes, labels are pre-placed and clickable (display). In apply/analyze modes, students drag labels onto the image (evaluable). Use when spatial relationships ARE the concept — don't flatten spatial insights into bullet points.
- **mini-sim**: An interactive "what if?" experiment — the student manipulates ONE variable (toggle or slider) and observes what changes. Includes a prediction question asked BEFORE manipulation ("What do you think will happen?") that makes it evaluable. Brief should describe the experiment scenario, what variable the student controls (toggle for on/off, slider for continuous), and what observable outcomes change. Perfect for physics (double-slit detector on/off, temperature change), chemistry (concentration effects), biology (variable isolation), and any topic where manipulating a variable reveals counterintuitive behavior. Place after Prose or KeyFacts that introduce the concept — the student should understand the setup before experimenting.
- **perspectives**: 2-4 first-person accounts of the SAME event from different stakeholders (e.g. colonist vs. British soldier vs. Indigenous person; factory owner vs. worker vs. consumer; scientist vs. policymaker vs. citizen). Each perspective is a tabbed narrative. Includes a comprehension question that requires comparing perspectives ("Which perspective would most likely argue X?", "Why do these accounts differ?") — NOT single-perspective recall. Use for history, civics, current-events ethics, and any topic where the SAME facts produce different narratives depending on who is telling them. Brief should name the historical event and suggest 2-4 stakeholder roles whose viewpoints genuinely diverge. Don't use compare-contrast as a substitute — perspectives is for first-person voices, not bullet-point comparisons.
- **hypothesis-lab**: Scientific-method scaffold. Presents an experimental scenario and asks the student to classify factors as Independent Variable (one factor the experimenter changes), Dependent Variable (one factor that gets measured), or Held Constant (controls). Should include 1-2 distractor factors that don't belong to the experiment so students must reject them, not just place every chip. Use for science topics where experimental design IS the learning objective (NGSS science practices), or where students confuse what's being tested vs. what's being controlled. The scenario brief must describe the experiment in plain prose WITHOUT labeling which factor is which — that's the puzzle. Don't use mini-sim as a substitute — mini-sim manipulates one variable to observe outcomes; hypothesis-lab tests whether the student can read a scenario and identify the experimental structure.

## Wrapper Layout Strategies
Choose a layout for the entire deep dive. This controls how blocks are spatially arranged:
- **stack** — Vertical single-column. Default. Best for narrative-heavy lessons with a clear linear flow.
- **grid_2col** — Two-column grid. Compact/standard blocks fill cells; wide/full blocks span both columns. Best for comparison/analytical content where blocks pair naturally (e.g., evidence cards side by side).
- **reveal_progressive** — Cards appear one at a time after the student interacts with or dwells on the previous card. Best for misconception repair, dramatic reveals, or guided reasoning where premature exposure to later content would undermine the pedagogy.
- **masonry** — Pinterest-style variable-height grid. Best for broad overviews with many small, self-contained blocks (fun facts, multiple perspectives, mosaic-style exploration). Requires 5+ blocks to look good.

## Rules
1. Start with a hero-image to anchor the topic visually.
2. Place display blocks (key-facts, data-table) BEFORE the MC questions that reference them.
3. Each MC question should test comprehension of a specific display block above it.
4. The brief for each block must be detailed enough that a separate AI can generate the content without seeing the other blocks.
5. Include the topic name and grade level context in each brief.
6. Tutoring briefs describe what the AI tutor should SAY when the student reaches this block.
7. Transition cues create narrative flow between blocks.
8. IMPORTANT: Use a VARIETY of block types for visual and cognitive diversity. Every lesson MUST include at least one prose block and at least one pull-quote block. Use timeline for topics with chronological dimension. Use compare-contrast when two concepts can be juxtaposed. Use fill-in-blank alongside multiple-choice to vary assessment types.

${evalGuidance}

${promptHint}

Plan the blocks now. Choose a layout strategy and make each brief specific and detailed.`;
}

function getEvalModeGuidance(evalMode?: string): string {
  switch (evalMode) {
    case 'explore':
      return `## Eval Mode: EXPLORE (easy)
Favor display blocks. Include at most 1-2 easy MC questions. 5-6 blocks total.
MC questions should test basic recall of directly stated facts.
Use prose blocks to explain concepts narratively. Use pull-quote blocks after display blocks to highlight key insights.
Use diagram blocks (explore mode — clickable labels) when the topic has spatial structure.`;
    case 'recall':
      return `## Eval Mode: RECALL (medium-easy)
Mix of display and MC blocks. Include 2-3 MC questions testing direct recall.
6-7 blocks total.
Use prose blocks between display blocks for narrative flow. Use pull-quote blocks to highlight key takeaways.
Use diagram blocks (explore mode) when spatial relationships help explain the concept.
NOTE: at this tier, any compare-contrast block automatically becomes a sort-the-statements challenge (evaluable) — count it toward assessment when planning, and use one whenever two concepts can be juxtaposed.`;
    case 'apply':
      return `## Eval Mode: APPLY (medium-hard)
Include a data-table and MC questions that require cross-referencing data.
7-8 blocks total. MC questions should require multi-step reasoning.
Use prose blocks to explain context before data tables. Use pull-quote blocks to highlight important relationships.
Use diagram blocks (label mode — student places labels) when spatial understanding is a key learning objective.
NOTE: at this tier several blocks automatically become challenges (evaluable) — count them toward assessment when planning: compare-contrast becomes sort-the-statements, timeline becomes put-events-in-order, and data-table gains a find-the-pattern question.`;
    case 'analyze':
      return `## Eval Mode: ANALYZE (hard)
Include 3-4 challenging MC questions requiring synthesis across blocks.
7-9 blocks total. Questions should test analysis, not just recall.
Use prose blocks to build narrative depth. Use pull-quote blocks to highlight key insights for synthesis.
Use diagram blocks (label mode) to test spatial reasoning — students must demonstrate they know where things are and why.
NOTE: at this tier several blocks automatically become challenges (evaluable) — count them toward assessment when planning: compare-contrast becomes sort-the-statements, timeline becomes put-events-in-order, and data-table gains a find-the-pattern question.`;
    default:
      return `## Default Mode
Include a good mix of ALL block types: hero-image, key-facts, prose, pull-quote, data-table, and 2-3 MC questions.
Use prose blocks for narrative explanations between structured blocks. Use pull-quote blocks to highlight key insights.
6-8 blocks total.`;
  }
}

async function runOrchestrator(
  topic: string,
  gradeLevel: string,
  evalMode?: string,
  templateId?: string,
  scopeSection?: string,
): Promise<OrchestratorPlan> {
  const prompt = buildOrchestratorPrompt(topic, gradeLevel, evalMode, templateId, scopeSection);
  const { template } = matchTemplate(evalMode, templateId);

  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: ORCHESTRATOR_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) throw new Error('Orchestrator returned empty response');

  const plan: OrchestratorPlan = JSON.parse(text);

  // When a template was explicitly selected, enforce its slots deterministically.
  // The LLM planned content briefs; we override block types, order, and layout.
  if (templateId) {
    plan.layout = template.wrapperLayout;

    // Map LLM-generated briefs by blockType for reuse
    const briefsByType = new Map<string, OrchestratorBlockPlan[]>();
    for (const b of plan.blocks) {
      const list = briefsByType.get(b.blockType) || [];
      list.push(b);
      briefsByType.set(b.blockType, list);
    }

    plan.blocks = template.slots.map((slot) => {
      // Try to reuse a brief the LLM wrote for this block type
      const candidates = briefsByType.get(slot.primitive);
      const reused = candidates?.shift();
      return {
        blockType: slot.primitive,
        label: reused?.label || `${slot.primitive} (${slot.role})`,
        brief: reused?.brief || `Generate ${slot.primitive} content about "${topic}" for ${gradeLevel} students. Role: ${slot.role}.`,
        tutoringBrief: reused?.tutoringBrief || `Guide the student through this ${slot.role} section.`,
        transitionCue: reused?.transitionCue || '',
      };
    });
  }

  // Validate: filter to only known block types
  const validTypes = new Set<string>(['hero-image', 'key-facts', 'data-table', 'multiple-choice', 'pull-quote', 'prose', 'timeline', 'fill-in-blank', 'compare-contrast', 'diagram', 'mini-sim', 'perspectives', 'hypothesis-lab']);
  plan.blocks = plan.blocks.filter((b) => validTypes.has(b.blockType));

  if (plan.blocks.length === 0) {
    throw new Error('Orchestrator produced no valid blocks');
  }

  return plan;
}

// ═══════════════════════════════════════════════════════════════════════
// Stage 2: Parallel Block Generators
// ═══════════════════════════════════════════════════════════════════════

// ── Image generation ────────────────────────────────────────────────

export async function generateImage(prompt: string): Promise<string | null> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: { aspectRatio: '16:9' },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error('[DeepDive] Image generation failed:', error);
    return null;
  }
}

// ── Key Facts generator ─────────────────────────────────────────────

const KEY_FACTS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    fact0Icon: { type: Type.STRING, description: 'Emoji icon for fact 1' },
    fact0Text: { type: Type.STRING, description: 'Fact 1 text' },
    fact0Headline: { type: Type.STRING, description: 'Fact 1 headline: 2-4 word teaser that sparks curiosity WITHOUT giving the fact away' },
    fact1Icon: { type: Type.STRING, description: 'Emoji icon for fact 2' },
    fact1Text: { type: Type.STRING, description: 'Fact 2 text' },
    fact1Headline: { type: Type.STRING, description: 'Fact 2 headline teaser' },
    fact2Icon: { type: Type.STRING, description: 'Emoji icon for fact 3' },
    fact2Text: { type: Type.STRING, description: 'Fact 3 text' },
    fact2Headline: { type: Type.STRING, description: 'Fact 3 headline teaser' },
    fact3Icon: { type: Type.STRING, description: 'Emoji icon for fact 4 (optional)', nullable: true },
    fact3Text: { type: Type.STRING, description: 'Fact 4 text (optional)', nullable: true },
    fact3Headline: { type: Type.STRING, description: 'Fact 4 headline teaser (optional)', nullable: true },
    fact4Icon: { type: Type.STRING, description: 'Emoji icon for fact 5 (optional)', nullable: true },
    fact4Text: { type: Type.STRING, description: 'Fact 5 text (optional)', nullable: true },
    fact4Headline: { type: Type.STRING, description: 'Fact 5 headline teaser (optional)', nullable: true },
  },
  required: ['fact0Icon', 'fact0Text', 'fact0Headline', 'fact1Icon', 'fact1Text', 'fact1Headline', 'fact2Icon', 'fact2Text', 'fact2Headline'],
};

async function generateKeyFacts(brief: string, topic: string, gradeLevel: string): Promise<KeyFactsBlockData['facts']> {
  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Generate key facts for a ${gradeLevel} lesson on "${topic}".

Brief: ${brief}

Generate 3-5 facts. Each fact should be a clear, memorable statement with an appropriate emoji icon.
Keep facts concise (1-2 sentences max). Use age-appropriate vocabulary for ${gradeLevel}.${isPreReaderAudience(gradeLevel) ? '\nPRE-READER AUDIENCE: each fact is ONE short simple sentence (max 12 words) a tutor will read aloud to a 5-year-old; the emoji must visually depict the fact.' : ''}
For each fact also write a HEADLINE: a punchy 2-4 word teaser shown on the front of a flip card. It should spark curiosity but NOT contain the fact's answer or key detail \u2014 the student flips the card to discover the fact. Example: fact "A blue whale's heart is the size of a small car" \u2192 headline "A Giant Heart".`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: KEY_FACTS_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) return [{ icon: '\u2139\uFE0F', text: `Key fact about ${topic}` }];

  const data = JSON.parse(text);
  const facts: KeyFactsBlockData['facts'] = [];

  for (let i = 0; i < 5; i++) {
    const icon = data[`fact${i}Icon`];
    const factText = data[`fact${i}Text`];
    if (icon && factText) {
      facts.push({ icon, text: factText, headline: data[`fact${i}Headline`] || undefined });
    }
  }

  return facts.length > 0 ? facts : [{ icon: '\u2139\uFE0F', text: `Key fact about ${topic}` }];
}

// ── Data Table generator ────────────────────────────────────────────

const DATA_TABLE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    caption: { type: Type.STRING, description: 'Brief caption for the table' },
    header0: { type: Type.STRING, description: 'Column 1 header' },
    header1: { type: Type.STRING, description: 'Column 2 header' },
    header2: { type: Type.STRING, description: 'Column 3 header', nullable: true },
    header3: { type: Type.STRING, description: 'Column 4 header', nullable: true },
    // Up to 6 rows with up to 4 columns each (flat)
    row0col0: { type: Type.STRING }, row0col1: { type: Type.STRING },
    row0col2: { type: Type.STRING, nullable: true }, row0col3: { type: Type.STRING, nullable: true },
    row1col0: { type: Type.STRING }, row1col1: { type: Type.STRING },
    row1col2: { type: Type.STRING, nullable: true }, row1col3: { type: Type.STRING, nullable: true },
    row2col0: { type: Type.STRING }, row2col1: { type: Type.STRING },
    row2col2: { type: Type.STRING, nullable: true }, row2col3: { type: Type.STRING, nullable: true },
    row3col0: { type: Type.STRING, nullable: true }, row3col1: { type: Type.STRING, nullable: true },
    row3col2: { type: Type.STRING, nullable: true }, row3col3: { type: Type.STRING, nullable: true },
    row4col0: { type: Type.STRING, nullable: true }, row4col1: { type: Type.STRING, nullable: true },
    row4col2: { type: Type.STRING, nullable: true }, row4col3: { type: Type.STRING, nullable: true },
    row5col0: { type: Type.STRING, nullable: true }, row5col1: { type: Type.STRING, nullable: true },
    row5col2: { type: Type.STRING, nullable: true }, row5col3: { type: Type.STRING, nullable: true },
  },
  required: [
    'caption', 'header0', 'header1',
    'row0col0', 'row0col1', 'row1col0', 'row1col1', 'row2col0', 'row2col1',
  ],
};

async function generateDataTable(
  brief: string,
  topic: string,
  gradeLevel: string,
): Promise<{ headers: string[]; rows: string[][]; caption: string }> {
  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Generate a data table for a ${gradeLevel} lesson on "${topic}".

Brief: ${brief}

Generate a table with 2-4 columns and 3-6 rows. The data should be factually accurate and educational.
Use age-appropriate language for ${gradeLevel}.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: DATA_TABLE_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    return {
      headers: ['Item', 'Detail'],
      rows: [['(data)', '(unavailable)']],
      caption: `Table about ${topic}`,
    };
  }

  const data = JSON.parse(text);

  // Reconstruct headers
  const headers: string[] = [data.header0, data.header1];
  if (data.header2) headers.push(data.header2);
  if (data.header3) headers.push(data.header3);

  // Reconstruct rows
  const colCount = headers.length;
  const rows: string[][] = [];
  for (let r = 0; r < 6; r++) {
    const col0 = data[`row${r}col0`];
    if (!col0) break;
    const row: string[] = [col0];
    for (let c = 1; c < colCount; c++) {
      row.push(data[`row${r}col${c}`] || '');
    }
    rows.push(row);
  }

  return {
    headers,
    rows: rows.length > 0 ? rows : [['(data)', '(unavailable)']],
    caption: data.caption || `Table about ${topic}`,
  };
}

// ── Pattern Check generator (data-table companion, apply/analyze) ───
// Runs AFTER the table so the question is grounded in the actual generated
// rows — answering must require comparing at least two of them.

const PATTERN_CHECK_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    question: { type: Type.STRING, description: 'A question about the table that can ONLY be answered by comparing two or more rows' },
    option0: { type: Type.STRING, description: 'Option A' },
    option1: { type: Type.STRING, description: 'Option B' },
    option2: { type: Type.STRING, description: 'Option C' },
    option3: { type: Type.STRING, description: 'Option D' },
    correctIndex: { type: Type.NUMBER, description: 'Index of the correct option (0-3)' },
    explanation: { type: Type.STRING, description: 'Explanation naming WHICH rows to compare and what the comparison shows (2-3 sentences)' },
  },
  required: ['question', 'option0', 'option1', 'option2', 'option3', 'correctIndex', 'explanation'],
};

async function generatePatternCheck(
  headers: string[],
  rows: string[][],
  caption: string,
  topic: string,
  gradeLevel: string,
): Promise<NonNullable<DataTableBlockData['patternCheck']>> {
  const tableText = [headers.join(' | '), ...rows.map((r) => r.join(' | '))].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Here is a data table from a ${gradeLevel} lesson on "${topic}" (caption: "${caption}"):

${tableText}

Write ONE find-the-pattern comprehension question about this exact table.
Rules:
- Answering must REQUIRE comparing at least two rows (a trend, a biggest/smallest, a relationship) — never a fact readable from a single cell.
- Exactly 4 options; distractors plausible but wrong. Do NOT make the correct answer obvious from position or length.
- The explanation must name which rows to compare and what the comparison shows.
- Use age-appropriate language for ${gradeLevel}.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: PATTERN_CHECK_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) throw new Error('Pattern check generation returned empty');

  const data = JSON.parse(text);
  const question = String(data.question);
  const shuffled = shuffleIndexedChoices(
    [data.option0, data.option1, data.option2, data.option3],
    Math.max(0, Math.min(3, Math.round(data.correctIndex))),
    `deep-dive-table|${question}`,
  );
  return {
    question,
    options: shuffled.options,
    correctIndex: shuffled.correctIndex,
    explanation: data.explanation,
  };
}

// ── Multiple Choice generator ───────────────────────────────────────

const MC_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    question: { type: Type.STRING, description: 'The question text' },
    option0: { type: Type.STRING, description: 'Option A' },
    option1: { type: Type.STRING, description: 'Option B' },
    option2: { type: Type.STRING, description: 'Option C' },
    option3: { type: Type.STRING, description: 'Option D' },
    correctIndex: { type: Type.NUMBER, description: 'Index of the correct option (0-3)' },
    explanation: { type: Type.STRING, description: 'Explanation of why the correct answer is right (2-3 sentences)' },
    option0Emoji: { type: Type.STRING, description: 'Single emoji depicting option A (pre-reader lessons only)', nullable: true },
    option1Emoji: { type: Type.STRING, description: 'Single emoji depicting option B (pre-reader lessons only)', nullable: true },
    option2Emoji: { type: Type.STRING, description: 'Single emoji depicting option C (pre-reader lessons only)', nullable: true },
    option3Emoji: { type: Type.STRING, description: 'Single emoji depicting option D (pre-reader lessons only)', nullable: true },
  },
  required: ['question', 'option0', 'option1', 'option2', 'option3', 'correctIndex', 'explanation'],
};

async function generateMultipleChoice(
  brief: string,
  topic: string,
  gradeLevel: string,
): Promise<{ question: string; options: string[]; correctIndex: number; explanation: string; optionEmojis?: string[] }> {
  const preReader = isPreReaderAudience(gradeLevel);
  const preReaderRules = preReader
    ? `
AUDIENCE: PRE-READER (kindergarten) — the student cannot read; a tutor reads the quiz aloud and the child answers by PICTURE.
- Question: ONE short spoken-style sentence, max 12 words.
- Options: 1-4 words each, concrete nouns/actions a 5-year-old knows.
- REQUIRED: option0Emoji-option3Emoji — one emoji that VISUALLY depicts each option (🐄 for "Cow", 🐔 for "Hen"). The child answers by the picture, so every emoji must be unambiguous and distinct.`
    : '';
  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Generate a multiple choice question for a ${gradeLevel} lesson on "${topic}".

Brief: ${brief}

Generate exactly 4 options. Make distractors plausible but clearly wrong.
The explanation should teach, not just state the correct answer.
Use age-appropriate language for ${gradeLevel}.
IMPORTANT: Do NOT make the correct answer obvious from its position or length.${preReaderRules}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: MC_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    return {
      question: `Question about ${topic}`,
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctIndex: 0,
      explanation: 'Unable to generate explanation.',
    };
  }

  const data = JSON.parse(text);

  // Validate correctIndex
  const correctIndex = Math.max(0, Math.min(3, Math.round(data.correctIndex)));

  // Picture stand-ins ship only when ALL four resolved — a partial set would
  // leave some options picture-primary and others letter-only for a child who
  // cannot fall back to reading the label.
  const emojis = [data.option0Emoji, data.option1Emoji, data.option2Emoji, data.option3Emoji];
  const optionEmojis = emojis.every((e: unknown) => typeof e === 'string' && e.trim().length > 0)
    ? emojis.map((e: string) => e.trim())
    : undefined;

  const question = String(data.question);
  const shuffled = shuffleIndexedChoices(
    [data.option0, data.option1, data.option2, data.option3],
    correctIndex,
    `deep-dive-mcq|${question}`,
  );
  return {
    question,
    options: shuffled.options,
    correctIndex: shuffled.correctIndex,
    explanation: data.explanation,
    optionEmojis: optionEmojis
      ? shuffled.order.map((index) => optionEmojis[index])
      : undefined,
  };
}

// ── Prose generator ───────────────────────────────────────────────────

const PROSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    paragraph0: { type: Type.STRING, description: 'First paragraph' },
    paragraph1: { type: Type.STRING, description: 'Second paragraph' },
    paragraph2: { type: Type.STRING, description: 'Third paragraph (optional)', nullable: true },
    paragraph3: { type: Type.STRING, description: 'Fourth paragraph (optional)', nullable: true },
    figureCaption: { type: Type.STRING, description: 'Caption for optional inline figure', nullable: true },
    figureAltText: { type: Type.STRING, description: 'Alt text for optional inline figure', nullable: true },
    figurePlacement: { type: Type.STRING, description: 'Figure placement: left or right', nullable: true },
    figurePrompt: { type: Type.STRING, description: 'Detailed image generation prompt for the figure (only if the brief requests a figure)', nullable: true },
    layout: { type: Type.STRING, description: 'Layout mode: flow (default), masonry (card grid), or columns (newspaper). Only set if the brief requests a specific layout.', nullable: true },
    reveal: { type: Type.BOOLEAN, description: 'Whether to animate text appearing line-by-line on scroll. Only true if the brief requests reveal animation.', nullable: true },
    // Inset key facts — embedded alongside prose text via Pretext reflow
    insetFact0Icon: { type: Type.STRING, description: 'Emoji icon for inset fact 1 (only if brief requests embedded key facts)', nullable: true },
    insetFact0Text: { type: Type.STRING, description: 'Inset fact 1 text — concise takeaway from the prose', nullable: true },
    insetFact1Icon: { type: Type.STRING, description: 'Emoji icon for inset fact 2', nullable: true },
    insetFact1Text: { type: Type.STRING, description: 'Inset fact 2 text', nullable: true },
    insetFact2Icon: { type: Type.STRING, description: 'Emoji icon for inset fact 3', nullable: true },
    insetFact2Text: { type: Type.STRING, description: 'Inset fact 3 text', nullable: true },
    insetFactsPlacement: { type: Type.STRING, description: 'Inset facts placement: left or right (default right)', nullable: true },
  },
  required: ['paragraph0', 'paragraph1'],
};

async function generateProse(
  brief: string,
  topic: string,
  gradeLevel: string,
): Promise<{
  paragraphs: string[];
  figure?: { imageBase64: string; caption: string; altText: string; placement: 'left' | 'right' };
  insetFacts?: { facts: Array<{ icon: string; text: string }>; placement: 'left' | 'right' };
  layout?: 'flow' | 'masonry' | 'columns';
  reveal?: boolean;
}> {
  const wantsFigure = /figure|image|illustration|picture|visual/i.test(brief);
  const wantsMasonry = /masonry/i.test(brief);
  const wantsColumns = /columns?\s+layout/i.test(brief);
  const wantsReveal = /reveal\s+anim/i.test(brief);

  const layoutHint = wantsMasonry
    ? '\n\nThe brief requests masonry layout. Write 3-4+ SHORT paragraphs (1-2 sentences each) — each becomes a card in a masonry grid. Make each paragraph a self-contained point, fact, or perspective.'
    : wantsColumns
      ? '\n\nThe brief requests columns layout. Write 2-3 longer paragraphs — they will be split into newspaper-style columns.'
      : '';

  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Write explanatory narrative prose for a ${gradeLevel} lesson on "${topic}".

Brief: ${brief}

Write 2-3 paragraphs of clear, engaging explanatory text. Use age-appropriate vocabulary for ${gradeLevel}.
Write in an editorial, article-like tone — not bullet points, not a textbook. Explain *why* things matter, not just *what* they are.
Each paragraph should be 2-4 sentences.${isPreReaderAudience(gradeLevel) ? '\nPRE-READER AUDIENCE: write EXACTLY 2 short paragraphs, each 2-3 simple sentences with everyday words — a tutor reads this aloud to a 5-year-old, so it must sound natural spoken. Do not include inset facts.' : ''}${wantsFigure ? '\n\nThe brief requests a figure. Provide a figureCaption, figureAltText, figurePlacement (left or right), and a figurePrompt describing the image to generate.' : ''}${layoutHint}

## Visual variety — Inset Key Facts
To improve visual variety, consider adding an INSET KEY FACTS card that floats alongside the prose text. This works best when the prose has clear takeaways worth highlighting. If you choose to include them, provide exactly 3 inset facts: each with an emoji icon (insetFact0Icon, insetFact1Icon, insetFact2Icon) and a concise takeaway sentence (insetFact0Text, insetFact1Text, insetFact2Text). Set insetFactsPlacement to "right" (or "left"). When including inset facts, write 2-3 longer paragraphs so there is enough text for the card to float alongside.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: PROSE_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    return { paragraphs: [`Learn more about ${topic}.`] };
  }

  const data = JSON.parse(text);

  // Reconstruct paragraphs
  const paragraphs: string[] = [];
  for (let i = 0; i < 4; i++) {
    const p = data[`paragraph${i}`];
    if (p) paragraphs.push(p);
  }

  if (paragraphs.length === 0) {
    return { paragraphs: [`Learn more about ${topic}.`] };
  }

  // Generate figure image if requested and prompt provided
  let figure: { imageBase64: string; caption: string; altText: string; placement: 'left' | 'right' } | undefined;
  if (wantsFigure && data.figurePrompt) {
    const figureImage = await generateImage(
      `Educational illustration for ${gradeLevel} students: ${data.figurePrompt}. Clean, informative, no text overlays.`,
    );
    if (figureImage) {
      figure = {
        imageBase64: figureImage,
        caption: data.figureCaption || '',
        altText: data.figureAltText || `Illustration for ${topic}`,
        placement: data.figurePlacement === 'left' ? 'left' : 'right',
      };
    }
  }

  // Reconstruct inset facts if the LLM chose to include them
  let insetFacts: { facts: Array<{ icon: string; text: string }>; placement: 'left' | 'right' } | undefined;
  const insetFactsList: Array<{ icon: string; text: string }> = [];
  for (let i = 0; i < 3; i++) {
    const icon = data[`insetFact${i}Icon`];
    const factText = data[`insetFact${i}Text`];
    if (icon && factText) {
      insetFactsList.push({ icon, text: factText });
    }
  }
  if (insetFactsList.length > 0) {
    insetFacts = {
      facts: insetFactsList,
      placement: data.insetFactsPlacement === 'left' ? 'left' : 'right',
    };
  }

  // Resolve layout mode
  const layoutVal = data.layout as string | undefined;
  const layout: 'flow' | 'masonry' | 'columns' | undefined =
    wantsMasonry || layoutVal === 'masonry' ? 'masonry'
    : wantsColumns || layoutVal === 'columns' ? 'columns'
    : undefined;

  const reveal = wantsReveal || data.reveal === true || undefined;

  return { paragraphs, figure, insetFacts, layout, reveal };
}

// ── Timeline generator ──────────────────────────────────────────────

const TIMELINE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    event0Date: { type: Type.STRING, description: 'Date or time period for event 1' },
    event0Title: { type: Type.STRING, description: 'Short title for event 1' },
    event0Desc: { type: Type.STRING, description: '1-2 sentence description of event 1' },
    event1Date: { type: Type.STRING },
    event1Title: { type: Type.STRING },
    event1Desc: { type: Type.STRING },
    event2Date: { type: Type.STRING },
    event2Title: { type: Type.STRING },
    event2Desc: { type: Type.STRING },
    event3Date: { type: Type.STRING, nullable: true },
    event3Title: { type: Type.STRING, nullable: true },
    event3Desc: { type: Type.STRING, nullable: true },
    event4Date: { type: Type.STRING, nullable: true },
    event4Title: { type: Type.STRING, nullable: true },
    event4Desc: { type: Type.STRING, nullable: true },
    event5Date: { type: Type.STRING, nullable: true },
    event5Title: { type: Type.STRING, nullable: true },
    event5Desc: { type: Type.STRING, nullable: true },
  },
  required: [
    'event0Date', 'event0Title', 'event0Desc',
    'event1Date', 'event1Title', 'event1Desc',
    'event2Date', 'event2Title', 'event2Desc',
  ],
};

async function generateTimeline(
  brief: string,
  topic: string,
  gradeLevel: string,
  orderMode: boolean,
): Promise<TimelineBlockData['events']> {
  // In order mode the events are shuffled and the student reconstructs the
  // sequence — descriptions that reference other events' order would leak it.
  const orderRules = orderMode
    ? `
IMPORTANT — these events will be SHUFFLED and the student must reconstruct the chronological order:
- Each description must stand completely alone. Do NOT use sequence words ("then", "next", "after this", "finally") and do NOT reference other events.
- The order should be reasoned from cause and effect or the content itself, not from wording clues.`
    : '';

  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Generate a chronological timeline for a ${gradeLevel} lesson on "${topic}".

Brief: ${brief}

Generate 3-6 events in chronological order. Each event needs a date/time period, a short title, and a 1-2 sentence description.
Use age-appropriate language for ${gradeLevel}. Dates can be exact years, decades, or relative periods.${orderRules}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: TIMELINE_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) return [{ date: '?', title: topic, description: `Key event in ${topic}` }];

  const data = JSON.parse(text);
  const events: TimelineBlockData['events'] = [];

  for (let i = 0; i < 6; i++) {
    const date = data[`event${i}Date`];
    const title = data[`event${i}Title`];
    const desc = data[`event${i}Desc`];
    if (date && title && desc) {
      events.push({ date, title, description: desc });
    }
  }

  return events.length >= 3 ? events : [{ date: '?', title: topic, description: `Key event in ${topic}` }];
}

// ── Fill-in-Blank generator ─────────────────────────────────────────

const FILL_IN_BLANK_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    sentence: {
      type: Type.STRING,
      description: 'A complete sentence with ONE word that will be blanked out. The blank word should be at the position indicated by blankIndex.',
    },
    blankIndex: {
      type: Type.NUMBER,
      description: 'The 0-based word index of the word to blank out (splitting by spaces).',
    },
    correctAnswer: {
      type: Type.STRING,
      description: 'The exact word that fills the blank.',
    },
    distractor0: { type: Type.STRING, description: 'Plausible wrong word 1' },
    distractor1: { type: Type.STRING, description: 'Plausible wrong word 2' },
    distractor2: { type: Type.STRING, description: 'Plausible wrong word 3' },
  },
  required: ['sentence', 'blankIndex', 'correctAnswer', 'distractor0', 'distractor1', 'distractor2'],
};

async function generateFillInBlank(
  brief: string,
  topic: string,
  gradeLevel: string,
): Promise<{
  sentence: string;
  blankIndex: number;
  correctAnswer: string;
  wordBank: string[];
}> {
  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Generate a fill-in-the-blank vocabulary question for a ${gradeLevel} lesson on "${topic}".

Brief: ${brief}

Write a single complete sentence about the topic. Choose ONE important vocabulary word to blank out.
The blankIndex is the 0-based position of that word when the sentence is split by spaces.
Provide 3 plausible distractors that are wrong but related to the topic.
Use age-appropriate vocabulary for ${gradeLevel}.
IMPORTANT: The blank word must be a key vocabulary term, not a common word like "the" or "is".`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: FILL_IN_BLANK_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    return {
      sentence: `The key concept in ${topic} is important.`,
      blankIndex: 4,
      correctAnswer: topic.split(' ')[0],
      wordBank: [topic.split(' ')[0], 'concept', 'idea', 'theory'],
    };
  }

  const data = JSON.parse(text);

  const correctAnswer: string = data.correctAnswer;
  const words: string[] = data.sentence.split(' ');

  // Don't trust Gemini's blankIndex — find the answer word in the sentence ourselves.
  // Strip punctuation for comparison but keep the original sentence intact.
  let blankIndex = -1;
  for (let i = 0; i < words.length; i++) {
    const stripped = words[i].replace(/[.,;:!?"'()]/g, '');
    if (stripped.toLowerCase() === correctAnswer.toLowerCase()) {
      blankIndex = i;
      break;
    }
  }

  // If the answer isn't found verbatim, fall back to Gemini's blankIndex (clamped)
  if (blankIndex === -1) {
    blankIndex = Math.max(0, Math.min(words.length - 1, Math.round(data.blankIndex)));
  }

  // Replace the answer word in the sentence so it isn't visible in the text.
  // Preserve any trailing punctuation from the original word.
  const originalWord = words[blankIndex];
  const trailingPunct = originalWord.match(/[.,;:!?"'()]+$/)?.[0] || '';
  words[blankIndex] = '______' + trailingPunct;
  const sentence = words.join(' ');

  // Build word bank: correct answer + 3 distractors, shuffled
  const wordBank = [correctAnswer, data.distractor0, data.distractor1, data.distractor2]
    .filter(Boolean)
    .sort(() => Math.random() - 0.5);

  return { sentence, blankIndex, correctAnswer, wordBank };
}

// ── Compare/Contrast generator ──────────────────────────────────────

const COMPARE_CONTRAST_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    itemATitle: { type: Type.STRING, description: 'Title of first item' },
    itemAPoint0: { type: Type.STRING, description: 'First point about item A' },
    itemAPoint1: { type: Type.STRING, description: 'Second point about item A' },
    itemAPoint2: { type: Type.STRING, description: 'Third point about item A' },
    itemAPoint3: { type: Type.STRING, description: 'Fourth point about item A (optional)', nullable: true },
    itemBTitle: { type: Type.STRING, description: 'Title of second item' },
    itemBPoint0: { type: Type.STRING, description: 'First point about item B' },
    itemBPoint1: { type: Type.STRING, description: 'Second point about item B' },
    itemBPoint2: { type: Type.STRING, description: 'Third point about item B' },
    itemBPoint3: { type: Type.STRING, description: 'Fourth point about item B (optional)', nullable: true },
  },
  required: [
    'itemATitle', 'itemAPoint0', 'itemAPoint1', 'itemAPoint2',
    'itemBTitle', 'itemBPoint0', 'itemBPoint1', 'itemBPoint2',
  ],
};

async function generateCompareContrast(
  brief: string,
  topic: string,
  gradeLevel: string,
  sortMode: boolean,
): Promise<{ itemA: { title: string; points: string[] }; itemB: { title: string; points: string[] } }> {
  // In sort mode the points become a sorting challenge — a point that names its
  // own item would be solvable by keyword matching instead of meaning.
  const sortRules = sortMode
    ? `
IMPORTANT — these points will be SHUFFLED and the student must sort each statement to the correct item:
- Do NOT include either item's name (or an obvious synonym of it) inside any point text.
- Each point must be assignable by understanding its MEANING, not by spotting a keyword.
- Write points as standalone statements (e.g. "Homes here are tall buildings with many floors", not "City homes are tall").`
    : '';

  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Generate a compare/contrast analysis for a ${gradeLevel} lesson on "${topic}".

Brief: ${brief}

Compare two related items, concepts, or perspectives. Each item gets a title and 3-4 distinct points.
Points should highlight differences and unique characteristics.
Use age-appropriate language for ${gradeLevel}.${sortRules}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: COMPARE_CONTRAST_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    return {
      itemA: { title: 'Item A', points: ['Point 1', 'Point 2', 'Point 3'] },
      itemB: { title: 'Item B', points: ['Point 1', 'Point 2', 'Point 3'] },
    };
  }

  const data = JSON.parse(text);

  const itemAPoints: string[] = [];
  const itemBPoints: string[] = [];
  for (let i = 0; i < 4; i++) {
    const ap = data[`itemAPoint${i}`];
    const bp = data[`itemBPoint${i}`];
    if (ap) itemAPoints.push(ap);
    if (bp) itemBPoints.push(bp);
  }

  return {
    itemA: { title: data.itemATitle, points: itemAPoints.length > 0 ? itemAPoints : ['No data available'] },
    itemB: { title: data.itemBTitle, points: itemBPoints.length > 0 ? itemBPoints : ['No data available'] },
  };
}

// ── Diagram generator ──────────────────────────────────────────────

const DIAGRAM_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    imagePrompt: { type: Type.STRING, description: 'Detailed prompt for generating the diagram image. Describe the visual scene, layout, and key features clearly. NO text labels in the image.' },
    caption: { type: Type.STRING, description: 'Brief caption describing the diagram' },
    altText: { type: Type.STRING, description: 'Accessible alt text for the diagram image' },
    learningObjective: { type: Type.STRING, description: 'What the student should understand from this diagram' },
    label0Text: { type: Type.STRING, description: 'Label 1 name' },
    label0Desc: { type: Type.STRING, description: 'Label 1 description — what this part is and why it matters' },
    label1Text: { type: Type.STRING, description: 'Label 2 name' },
    label1Desc: { type: Type.STRING, description: 'Label 2 description' },
    label2Text: { type: Type.STRING, description: 'Label 3 name' },
    label2Desc: { type: Type.STRING, description: 'Label 3 description' },
    label3Text: { type: Type.STRING, description: 'Label 4 name' },
    label3Desc: { type: Type.STRING, description: 'Label 4 description' },
    label4Text: { type: Type.STRING, description: 'Label 5 name' },
    label4Desc: { type: Type.STRING, description: 'Label 5 description' },
    label5Text: { type: Type.STRING, description: 'Label 6 name (optional)', nullable: true },
    label5Desc: { type: Type.STRING, description: 'Label 6 description (optional)', nullable: true },
  },
  required: [
    'imagePrompt', 'caption', 'altText', 'learningObjective',
    'label0Text', 'label0Desc', 'label1Text', 'label1Desc', 'label2Text', 'label2Desc',
    'label3Text', 'label3Desc', 'label4Text', 'label4Desc',
  ],
};

const DIAGRAM_PLACEMENT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    label0X: { type: Type.NUMBER, description: 'Label 1 X position (0-100 percentage from left)' },
    label0Y: { type: Type.NUMBER, description: 'Label 1 Y position (0-100 percentage from top)' },
    label1X: { type: Type.NUMBER, description: 'Label 2 X position' },
    label1Y: { type: Type.NUMBER, description: 'Label 2 Y position' },
    label2X: { type: Type.NUMBER, description: 'Label 3 X position' },
    label2Y: { type: Type.NUMBER, description: 'Label 3 Y position' },
    label3X: { type: Type.NUMBER, description: 'Label 4 X position' },
    label3Y: { type: Type.NUMBER, description: 'Label 4 Y position' },
    label4X: { type: Type.NUMBER, description: 'Label 5 X position' },
    label4Y: { type: Type.NUMBER, description: 'Label 5 Y position' },
    label5X: { type: Type.NUMBER, description: 'Label 6 X position', nullable: true },
    label5Y: { type: Type.NUMBER, description: 'Label 6 Y position', nullable: true },
  },
  required: ['label0X', 'label0Y', 'label1X', 'label1Y', 'label2X', 'label2Y', 'label3X', 'label3Y', 'label4X', 'label4Y'],
};

async function generateDiagram(
  brief: string,
  topic: string,
  gradeLevel: string,
  evalMode?: string,
): Promise<{
  imageBase64: string;
  caption: string;
  altText: string;
  learningObjective: string;
  interactionMode: 'explore' | 'label';
  labels: DiagramBlockData['labels'];
}> {
  // Step 1: Generate diagram metadata (labels, image prompt)
  const metaResponse = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Generate a labeled diagram for a ${gradeLevel} lesson on "${topic}".

Brief: ${brief}

Generate an image prompt describing the diagram visual (no text/labels in the image — labels are overlaid separately). Then generate 5-6 labels, each with a name and a 1-2 sentence description of what it is and why it matters.

IMPORTANT requirements for the image prompt:
- Specify a DARK background (dark navy, charcoal, or black) — the diagram renders on a dark UI.
- Use bright, high-contrast colors for the diagram elements (glowing lines, vivid fills) so features pop against the dark background.
- Describe spatially distinct features spread across the image so labels don't cluster.
- NO text, labels, or annotations in the image itself.
- Think scientific illustration style: precise, beautiful, luminous on dark.

IMPORTANT: Generate at least 5 labels. 3 is not enough — dig into the topic's spatial details. For example, a double-slit experiment needs: coherent light source, collimating slit, double slit barrier, slit separation, constructive interference fringes, destructive interference fringes, detection screen, path length difference. Pick the 5-6 most important.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: DIAGRAM_SCHEMA,
    },
  });

  const metaText = metaResponse.text;
  if (!metaText) {
    throw new Error('Diagram meta generation returned empty');
  }

  const meta = JSON.parse(metaText);

  // Reconstruct labels
  const labels: DiagramBlockData['labels'] = [];
  for (let i = 0; i < 6; i++) {
    const text = meta[`label${i}Text`];
    const desc = meta[`label${i}Desc`];
    if (text && desc) {
      labels.push({ id: `label-${i}`, text, description: desc });
    }
  }

  if (labels.length === 0) {
    throw new Error('Diagram generated no labels');
  }

  // Determine interaction mode from eval mode
  const interactionMode: 'explore' | 'label' =
    evalMode === 'apply' || evalMode === 'analyze' ? 'label' : 'explore';

  // Step 2: Generate the diagram image
  const imagePrompt = `Educational diagram for ${gradeLevel} students: ${meta.imagePrompt}. DARK BACKGROUND (dark navy or charcoal). Bright, luminous, high-contrast diagram elements. Scientific illustration style. Clean, professional, clearly showing distinct spatial features. Do NOT include any text, labels, or annotations in the image.`;
  const imageBase64 = await generateImage(imagePrompt);

  if (!imageBase64) {
    throw new Error('Diagram image generation failed');
  }

  // Step 3 (explore mode only): Vision model places labels on the image
  if (interactionMode === 'explore') await placeDiagramLabels(imageBase64, labels);

  return {
    imageBase64,
    caption: meta.caption,
    altText: meta.altText,
    learningObjective: meta.learningObjective,
    interactionMode,
    labels,
  };
}

/** Explore-mode diagrams: a vision call places each label on the image; a grid is the fallback. Mutates `labels`. */
export async function placeDiagramLabels(imageBase64: string, labels: DiagramBlockData['labels']): Promise<void> {
  try {
    const labelList = labels.map((l, i) => `${i + 1}. "${l.text}"`).join('\n');

    const placementResponse = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: imageBase64.startsWith('data:image/png') ? 'image/png' : 'image/jpeg',
              data: imageBase64.replace(/^data:image\/[^;]+;base64,/, ''),
            },
          },
          {
            text: `Look at this educational diagram image. Place each of these labels at the correct position on the image. Return X and Y as percentages (0-100) where 0,0 is the top-left corner.

Labels to place:
${labelList}

For each label, identify the feature it describes in the image and return the center position of that feature as a percentage of the image dimensions.`,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: DIAGRAM_PLACEMENT_SCHEMA,
      },
    });

    const placementText = placementResponse.text;
    if (placementText) {
      const positions = JSON.parse(placementText);
      for (let i = 0; i < labels.length; i++) {
        const x = positions[`label${i}X`];
        const y = positions[`label${i}Y`];
        if (typeof x === 'number' && typeof y === 'number') {
          labels[i].position = {
            x: Math.max(5, Math.min(95, x)),
            y: Math.max(5, Math.min(95, y)),
          };
        }
      }
    }
  } catch (error) {
    console.warn('[DeepDive] Diagram label placement failed, falling back to grid layout:', error);
    // Fallback: distribute labels evenly across the image
    labels.forEach((label, i) => {
      const cols = Math.min(3, labels.length);
      const row = Math.floor(i / cols);
      const col = i % cols;
      label.position = {
        x: 20 + (col * 60) / Math.max(1, cols - 1),
        y: 25 + (row * 50) / Math.max(1, Math.ceil(labels.length / cols) - 1),
      };
    });
  }
}

// ── MiniSim generator ─────────────────────────────────────────────

const MINI_SIM_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    scenario: { type: Type.STRING, description: 'Setup context — describes the experiment/scenario in 2-3 sentences' },
    controlType: { type: Type.STRING, description: 'Either "toggle" or "slider"' },
    controlLabel: { type: Type.STRING, description: 'Label displayed above the control' },
    toggleOffLabel: { type: Type.STRING, description: 'Label for OFF state (toggle only)', nullable: true },
    toggleOnLabel: { type: Type.STRING, description: 'Label for ON state (toggle only)', nullable: true },
    sliderMin: { type: Type.NUMBER, description: 'Slider minimum value', nullable: true },
    sliderMax: { type: Type.NUMBER, description: 'Slider maximum value', nullable: true },
    sliderStep: { type: Type.NUMBER, description: 'Slider step increment', nullable: true },
    sliderUnit: { type: Type.STRING, description: 'Slider value unit (e.g., "nm", "°C")', nullable: true },
    sliderDefault: { type: Type.NUMBER, description: 'Slider starting value', nullable: true },
    state0Condition: { type: Type.STRING, description: 'State 0 condition: "off"/"on" for toggle, or "min-max" range for slider' },
    state0Title: { type: Type.STRING, description: 'State 0 title — short label for what happens' },
    state0Description: { type: Type.STRING, description: 'State 0 description — what the student observes (2-3 sentences)' },
    state0KeyObservation: { type: Type.STRING, description: 'State 0 key insight — the conceptual "aha" moment (1 sentence)' },
    state1Condition: { type: Type.STRING, description: 'State 1 condition' },
    state1Title: { type: Type.STRING, description: 'State 1 title' },
    state1Description: { type: Type.STRING, description: 'State 1 description' },
    state1KeyObservation: { type: Type.STRING, description: 'State 1 key insight' },
    state2Condition: { type: Type.STRING, description: 'State 2 condition (optional, slider only)', nullable: true },
    state2Title: { type: Type.STRING, description: 'State 2 title', nullable: true },
    state2Description: { type: Type.STRING, description: 'State 2 description', nullable: true },
    state2KeyObservation: { type: Type.STRING, description: 'State 2 key insight', nullable: true },
    predictionQuestion: { type: Type.STRING, description: 'Question asked BEFORE the student manipulates: "What do you think will happen when X?"' },
    predictionOption0: { type: Type.STRING, description: 'Prediction option A' },
    predictionOption1: { type: Type.STRING, description: 'Prediction option B' },
    predictionOption2: { type: Type.STRING, description: 'Prediction option C' },
    predictionOption3: { type: Type.STRING, description: 'Prediction option D' },
    predictionCorrectIndex: { type: Type.NUMBER, description: 'Index (0-3) of the correct prediction option' },
    predictionExplanation: { type: Type.STRING, description: 'Explanation of why the correct prediction is right — revealed after the student answers' },
    predictionOption0Emoji: { type: Type.STRING, description: 'Single emoji depicting prediction option A (pre-reader lessons only)', nullable: true },
    predictionOption1Emoji: { type: Type.STRING, description: 'Single emoji depicting prediction option B (pre-reader lessons only)', nullable: true },
    predictionOption2Emoji: { type: Type.STRING, description: 'Single emoji depicting prediction option C (pre-reader lessons only)', nullable: true },
    predictionOption3Emoji: { type: Type.STRING, description: 'Single emoji depicting prediction option D (pre-reader lessons only)', nullable: true },
  },
  required: [
    'scenario', 'controlType', 'controlLabel',
    'state0Condition', 'state0Title', 'state0Description', 'state0KeyObservation',
    'state1Condition', 'state1Title', 'state1Description', 'state1KeyObservation',
    'predictionQuestion', 'predictionOption0', 'predictionOption1',
    'predictionOption2', 'predictionOption3', 'predictionCorrectIndex', 'predictionExplanation',
  ],
};

async function generateMiniSim(
  brief: string,
  topic: string,
  gradeLevel: string,
): Promise<MiniSimBlockData['states'] extends (infer _) ? {
  scenario: string;
  controlType: 'toggle' | 'slider';
  controlLabel: string;
  toggleOffLabel?: string;
  toggleOnLabel?: string;
  sliderMin?: number;
  sliderMax?: number;
  sliderStep?: number;
  sliderUnit?: string;
  sliderDefault?: number;
  states: MiniSimBlockData['states'];
  prediction: NonNullable<MiniSimBlockData['prediction']>;
} : never> {
  const preReader = isPreReaderAudience(gradeLevel);
  const preReaderRules = preReader
    ? `

AUDIENCE: PRE-READER (kindergarten) — the student cannot read; a tutor reads the scenario and prediction aloud and the child answers by PICTURE.
- Scenario: 1-2 short spoken-style sentences that name a concrete thing to try.
- Prediction question: ONE short spoken-style sentence, max 12 words.
- Prediction options: 1-4 words each, concrete outcomes a 5-year-old can picture (e.g. "It floats", "It sinks").
- REQUIRED: predictionOption0Emoji-predictionOption3Emoji — one emoji that VISUALLY depicts each option. The child answers by the picture, so every emoji must be unambiguous and distinct.
- State titles/descriptions: short and concrete — the tutor reads them aloud when the child flips the control.`
    : '';
  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Generate an interactive mini-simulation for a ${gradeLevel} lesson on "${topic}".

Brief: ${brief}

A MiniSim lets the student manipulate ONE variable and observe what changes. The goal is to build intuition through experimentation, not memorization.

Design a simulation where:
1. There is ONE control — either a toggle (on/off binary) or a slider (continuous range).
2. Changing the control reveals different observable states (2 for toggle, 2-3 for slider).
3. Each state has a title, description of what the student observes, and a key insight.
4. A PREDICTION QUESTION is asked BEFORE the student can manipulate — "What do you think will happen when X?" with 4 options.

For toggles: states should have conditions "off" and "on".
For sliders: states should have conditions as "min-max" range strings (e.g., "0-33", "34-66", "67-100").

The prediction question should test the student's mental model — the kind of question where many students would guess wrong because the answer is counterintuitive.

IMPORTANT: The prediction must have exactly 4 options, one correct. The correctIndex is 0-based.
Use age-appropriate language for ${gradeLevel}.${preReaderRules}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: MINI_SIM_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('MiniSim generation returned empty');
  }

  const data = JSON.parse(text);

  const controlType: 'toggle' | 'slider' = data.controlType === 'slider' ? 'slider' : 'toggle';

  // Reconstruct states
  const states: MiniSimBlockData['states'] = [];
  for (let i = 0; i < 3; i++) {
    const cond = data[`state${i}Condition`];
    const title = data[`state${i}Title`];
    const desc = data[`state${i}Description`];
    const obs = data[`state${i}KeyObservation`];
    if (cond && title && desc && obs) {
      states.push({ condition: cond, title, description: desc, keyObservation: obs });
    }
  }

  if (states.length < 2) {
    throw new Error('MiniSim generated fewer than 2 states');
  }

  // Picture stand-ins ship only when ALL four resolved — a partial set would
  // leave some options picture-primary and others blank for a non-reader.
  const predEmojis = [
    data.predictionOption0Emoji, data.predictionOption1Emoji,
    data.predictionOption2Emoji, data.predictionOption3Emoji,
  ];
  const optionEmojis = predEmojis.every((e: unknown) => typeof e === 'string' && e.trim().length > 0)
    ? predEmojis.map((e: string) => e.trim())
    : undefined;

  const predictionQuestion = String(data.predictionQuestion);
  const shuffledPrediction = shuffleIndexedChoices(
    [data.predictionOption0, data.predictionOption1, data.predictionOption2, data.predictionOption3].filter(Boolean),
    Math.max(0, Math.min(3, Math.round(data.predictionCorrectIndex))),
    `deep-dive-prediction|${predictionQuestion}`,
  );
  const prediction = {
    question: predictionQuestion,
    options: shuffledPrediction.options,
    correctIndex: shuffledPrediction.correctIndex,
    explanation: data.predictionExplanation,
    ...(optionEmojis && {
      optionEmojis: shuffledPrediction.order.map((index) => optionEmojis[index]),
    }),
  };

  return {
    scenario: data.scenario,
    controlType,
    controlLabel: data.controlLabel,
    ...(controlType === 'toggle' && {
      toggleOffLabel: data.toggleOffLabel,
      toggleOnLabel: data.toggleOnLabel,
    }),
    ...(controlType === 'slider' && {
      sliderMin: data.sliderMin,
      sliderMax: data.sliderMax,
      sliderStep: data.sliderStep,
      sliderUnit: data.sliderUnit,
      sliderDefault: data.sliderDefault,
    }),
    states,
    prediction,
  };
}

// ── Perspectives generator ──────────────────────────────────────────

const PERSPECTIVES_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    eventDescription: { type: Type.STRING, description: 'The shared event/situation that all perspectives describe — 1-2 sentences, neutral framing' },

    p0Name: { type: Type.STRING, description: 'Perspective 1 speaker name (historical figure or representative individual)' },
    p0Role: { type: Type.STRING, description: 'Perspective 1 identity label — role, group, era, location (e.g. "Colonist farmer, Massachusetts, 1775")' },
    p0Para0: { type: Type.STRING, description: 'Perspective 1 first-person narrative paragraph (2-4 sentences)' },
    p0Para1: { type: Type.STRING, description: 'Perspective 1 second narrative paragraph (optional)', nullable: true },

    p1Name: { type: Type.STRING, description: 'Perspective 2 speaker name' },
    p1Role: { type: Type.STRING, description: 'Perspective 2 identity label' },
    p1Para0: { type: Type.STRING, description: 'Perspective 2 first-person narrative paragraph' },
    p1Para1: { type: Type.STRING, description: 'Perspective 2 second narrative paragraph (optional)', nullable: true },

    p2Name: { type: Type.STRING, description: 'Perspective 3 speaker name (optional — include only if a third perspective adds genuine new viewpoint)', nullable: true },
    p2Role: { type: Type.STRING, description: 'Perspective 3 identity label', nullable: true },
    p2Para0: { type: Type.STRING, description: 'Perspective 3 first-person narrative paragraph', nullable: true },
    p2Para1: { type: Type.STRING, description: 'Perspective 3 second narrative paragraph', nullable: true },

    p3Name: { type: Type.STRING, description: 'Perspective 4 speaker name (optional — only for events with 4 distinct stakeholder groups)', nullable: true },
    p3Role: { type: Type.STRING, description: 'Perspective 4 identity label', nullable: true },
    p3Para0: { type: Type.STRING, description: 'Perspective 4 first-person narrative paragraph', nullable: true },
    p3Para1: { type: Type.STRING, description: 'Perspective 4 second narrative paragraph', nullable: true },

    compQuestion: { type: Type.STRING, description: 'Comprehension question — should test analysis across perspectives, not single-perspective recall (e.g. "Which perspective would most likely argue X?", "Why do these accounts differ?")' },
    compOption0: { type: Type.STRING, description: 'Option A' },
    compOption1: { type: Type.STRING, description: 'Option B' },
    compOption2: { type: Type.STRING, description: 'Option C' },
    compOption3: { type: Type.STRING, description: 'Option D' },
    compCorrectIndex: { type: Type.NUMBER, description: 'Index of the correct option (0-3)' },
    compExplanation: { type: Type.STRING, description: 'Explanation of why the correct answer is right and what it reveals about how perspectives shape historical narrative' },
  },
  required: [
    'eventDescription',
    'p0Name', 'p0Role', 'p0Para0',
    'p1Name', 'p1Role', 'p1Para0',
    'compQuestion', 'compOption0', 'compOption1', 'compOption2', 'compOption3',
    'compCorrectIndex', 'compExplanation',
  ],
};

async function generatePerspectives(
  brief: string,
  topic: string,
  gradeLevel: string,
): Promise<{
  eventDescription: string;
  perspectives: PerspectivesBlockData['perspectives'];
  comprehension: NonNullable<PerspectivesBlockData['comprehension']>;
}> {
  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Generate a multi-perspective historical account for a ${gradeLevel} lesson on "${topic}".

Brief: ${brief}

Generate 2-4 distinct first-person perspectives on the SAME event. Each perspective is from a different stakeholder, witness, or affected party. The goal is to teach students that history looks different depending on who is telling it.

For each perspective:
- Pick a role/group whose viewpoint genuinely differs from the others (different experiences, interests, information, or social position)
- Write a brief first-person account (1-2 short paragraphs) describing what they saw, felt, and wanted
- Use age-appropriate language for ${gradeLevel}
- Stay historically grounded — no anachronisms or modern political projections

Then write ONE comprehension question that requires comparing perspectives — NOT recall of one perspective. Good question shapes:
- "Which perspective would most likely argue that...?"
- "What do perspectives A and B both leave out?"
- "Why does perspective C describe the event so differently?"

Bad question shapes (avoid):
- "What did [name] say?" (single-perspective recall)
- "What year was this?" (factual, not analytical)

The eventDescription should be a NEUTRAL framing of what happened — a journalist's summary, not any one perspective's view.

Make the perspectives genuinely different in stance, not just different speakers saying the same thing.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: PERSPECTIVES_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('Perspectives generation returned empty');
  }

  const data = JSON.parse(text);

  const perspectives: PerspectivesBlockData['perspectives'] = [];
  for (let i = 0; i < 4; i++) {
    const name = data[`p${i}Name`];
    const role = data[`p${i}Role`];
    const para0 = data[`p${i}Para0`];
    const para1 = data[`p${i}Para1`];
    if (name && role && para0) {
      const narrative: string[] = [para0];
      if (para1) narrative.push(para1);
      perspectives.push({
        id: `p-${i}`,
        name,
        role,
        narrative,
      });
    }
  }

  if (perspectives.length < 2) {
    throw new Error('Perspectives generated fewer than 2 voices');
  }

  const comprehensionQuestion = String(data.compQuestion);
  const shuffledComprehension = shuffleIndexedChoices(
    [data.compOption0, data.compOption1, data.compOption2, data.compOption3].filter(Boolean),
    Math.max(0, Math.min(3, Math.round(data.compCorrectIndex))),
    `deep-dive-perspectives|${comprehensionQuestion}`,
  );
  const comprehension = {
    question: comprehensionQuestion,
    options: shuffledComprehension.options,
    correctIndex: shuffledComprehension.correctIndex,
    explanation: data.compExplanation,
  };

  return {
    eventDescription: data.eventDescription,
    perspectives,
    comprehension,
  };
}

// ── Hypothesis Lab generator ───────────────────────────────────────

const VALID_ROLES: ReadonlySet<HypothesisVariableRole> = new Set<HypothesisVariableRole>([
  'iv', 'dv', 'control', 'irrelevant',
]);

const HYPOTHESIS_LAB_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    scenario: {
      type: Type.STRING,
      description: 'A 2-4 sentence experimental scenario in plain prose. Name each factor naturally ("Maya plants three sunflowers in different soil types and measures their height after 4 weeks. Each plant gets the same amount of water and sunlight."). MUST NOT pre-label which factor is the IV/DV/control — the student\'s job is to figure that out.',
    },
    var0Label: { type: Type.STRING, description: 'Factor 1 label — short noun phrase as named in the scenario (e.g. "soil type", "plant height")' },
    var0Role: { type: Type.STRING, description: 'Role for factor 1. Must be one of: "iv" (the changed variable), "dv" (the measured outcome), "control" (held constant), or "irrelevant" (mentioned but not part of the experiment).' },
    var1Label: { type: Type.STRING, description: 'Factor 2 label' },
    var1Role: { type: Type.STRING, description: 'Role for factor 2 — one of: iv, dv, control, irrelevant' },
    var2Label: { type: Type.STRING, description: 'Factor 3 label' },
    var2Role: { type: Type.STRING, description: 'Role for factor 3 — one of: iv, dv, control, irrelevant' },
    var3Label: { type: Type.STRING, description: 'Factor 4 label' },
    var3Role: { type: Type.STRING, description: 'Role for factor 4 — one of: iv, dv, control, irrelevant' },
    var4Label: { type: Type.STRING, description: 'Factor 5 label (optional — usually a control or distractor)', nullable: true },
    var4Role: { type: Type.STRING, description: 'Role for factor 5 — one of: iv, dv, control, irrelevant', nullable: true },
    var5Label: { type: Type.STRING, description: 'Factor 6 label (optional — only if scenario has 6 distinct named factors)', nullable: true },
    var5Role: { type: Type.STRING, description: 'Role for factor 6 — one of: iv, dv, control, irrelevant', nullable: true },
    explanation: {
      type: Type.STRING,
      description: 'Explanation after submission — explain WHY the IV is the IV (the thing the experimenter manipulates), WHY the DV is the DV (the thing that gets measured in response), and why the controls must be held constant (so observed differences can be attributed to the IV alone). 2-3 sentences.',
    },
  },
  required: [
    'scenario',
    'var0Label', 'var0Role',
    'var1Label', 'var1Role',
    'var2Label', 'var2Role',
    'var3Label', 'var3Role',
    'explanation',
  ],
};

async function generateHypothesisLab(
  brief: string,
  topic: string,
  gradeLevel: string,
): Promise<{
  scenario: string;
  variables: HypothesisLabBlockData['variables'];
  explanation: string;
}> {
  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Generate a hypothesis-lab challenge for a ${gradeLevel} lesson on "${topic}".

Brief: ${brief}

Design an experimental scenario where a student must classify factors into:
- exactly ONE independent variable (the factor the experimenter changes)
- exactly ONE dependent variable (the outcome that gets measured)
- one or more controls (factors held constant so the experiment is fair)
- optionally 1-2 irrelevant distractors (factors mentioned in passing but not actually part of the experiment — e.g., "Maya's age", "the date she started")

Output 4-6 factors total. Rules:
1. The scenario must describe the experiment in plain prose. NEVER use the words "independent variable", "dependent variable", "control", "constant", or label which factor is which. The student has to figure it out from context.
2. Each factor label is a short noun phrase as it appears in the scenario.
3. Role values must be exactly: "iv", "dv", "control", or "irrelevant".
4. Distractors should be PLAUSIBLE — things a student might mistakenly try to place — not absurd. Good distractor: "the student's grade in school". Bad distractor: "the color of Mars".
5. The dependent variable must be something that can be MEASURED (height, mass, time, count, distance), not a binary judgment.
6. Use ${gradeLevel}-appropriate experimental contexts. Elementary: plant growth, paper airplanes, ice melting. Middle: pendulum period, chemical reactions, friction. High: enzyme activity, projectile motion, electrolysis.

The explanation should teach the GENERAL principle of why each role plays its part, not just narrate the answer.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: HYPOTHESIS_LAB_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) throw new Error('Hypothesis-lab generation returned empty');

  const data = JSON.parse(text);

  const variables: HypothesisLabBlockData['variables'] = [];
  for (let i = 0; i < 6; i++) {
    const label = data[`var${i}Label`];
    const roleRaw = data[`var${i}Role`];
    if (!label || !roleRaw) continue;
    const role = String(roleRaw).toLowerCase().trim() as HypothesisVariableRole;
    if (!VALID_ROLES.has(role)) continue;
    variables.push({
      id: `var-${i}`,
      label: String(label).trim(),
      role,
    });
  }

  // Validate experimental structure
  const ivCount = variables.filter((v) => v.role === 'iv').length;
  const dvCount = variables.filter((v) => v.role === 'dv').length;
  const controlCount = variables.filter((v) => v.role === 'control').length;

  if (ivCount !== 1 || dvCount !== 1 || controlCount < 1) {
    throw new Error(
      `Hypothesis-lab structure invalid: ivCount=${ivCount}, dvCount=${dvCount}, controlCount=${controlCount}. Needs exactly 1 IV, 1 DV, and >=1 control.`,
    );
  }

  return {
    scenario: data.scenario,
    variables,
    explanation: data.explanation,
  };
}

// ═══════════════════════════════════════════════════════════════════════
// Assembly: Orchestrate + Generate in Parallel
// ═══════════════════════════════════════════════════════════════════════

async function generateBlock(
  plan: OrchestratorBlockPlan,
  index: number,
  topic: string,
  gradeLevel: string,
  evalMode?: string,
): Promise<DeepDiveBlock | null> {
  const baseId = `block-${index}`;
  const startedAt = performance.now();
  console.log(`[DeepDive] ▶ block ${index} (${plan.blockType}) started`);

  try {
    const result = await (async (): Promise<DeepDiveBlock | null> => {
    switch (plan.blockType as BlockType) {
      case 'hero-image': {
        const imagePrompt = `Educational illustration for ${gradeLevel} students: ${plan.brief}. Clean, professional, visually engaging. No text overlays.`;
        const imageBase64 = await generateImage(imagePrompt);
        return {
          id: baseId,
          blockType: 'hero-image',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          imageBase64: imageBase64 || '',
          caption: plan.brief.slice(0, 200),
          altText: `Visual illustration for ${topic}`,
        } as HeroImageBlockData;
      }

      case 'key-facts': {
        const facts = await generateKeyFacts(plan.brief, topic, gradeLevel);
        return {
          id: baseId,
          blockType: 'key-facts',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          facts,
        } as KeyFactsBlockData;
      }

      case 'data-table': {
        const tableData = await generateDataTable(plan.brief, topic, gradeLevel);
        // Tier gate (code-owned, like diagram's interactionMode): apply/analyze
        // tables carry a find-the-pattern question grounded in the actual rows.
        let patternCheck: DataTableBlockData['patternCheck'];
        if ((evalMode === 'apply' || evalMode === 'analyze') && tableData.rows.length >= 2) {
          try {
            patternCheck = await generatePatternCheck(
              tableData.headers, tableData.rows, tableData.caption, topic, gradeLevel,
            );
          } catch (error) {
            console.warn('[DeepDive] Pattern check generation failed — table ships as display-only:', error);
          }
        }
        return {
          id: baseId,
          blockType: 'data-table',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          headers: tableData.headers,
          rows: tableData.rows,
          caption: tableData.caption,
          patternCheck,
        } as DataTableBlockData;
      }

      case 'pull-quote': {
        // No Gemini call — the orchestrator generates quote content inline
        return {
          id: baseId,
          blockType: 'pull-quote',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          text: plan.brief,
          attribution: plan.label,
        } as PullQuoteBlockData;
      }

      case 'prose': {
        const proseData = await generateProse(plan.brief, topic, gradeLevel);
        return {
          id: baseId,
          blockType: 'prose',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          paragraphs: proseData.paragraphs,
          figure: proseData.figure,
          insetFacts: proseData.insetFacts,
          layout: proseData.layout,
          reveal: proseData.reveal,
        } as ProseBlockData;
      }

      case 'multiple-choice': {
        const mcData = await generateMultipleChoice(plan.brief, topic, gradeLevel);
        return {
          id: baseId,
          blockType: 'multiple-choice',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          question: mcData.question,
          options: mcData.options,
          correctIndex: mcData.correctIndex,
          explanation: mcData.explanation,
          optionEmojis: mcData.optionEmojis,
        } as MultipleChoiceBlockData;
      }

      case 'timeline': {
        // Tier gate (code-owned): apply/analyze timelines become a sequencing
        // challenge — events shuffle client-side and the student reconstructs.
        const orderMode = evalMode === 'apply' || evalMode === 'analyze';
        const events = await generateTimeline(plan.brief, topic, gradeLevel, orderMode);
        return {
          id: baseId,
          blockType: 'timeline',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          events,
          interactionMode: orderMode && events.length >= 3 ? 'order' : 'static',
        } as TimelineBlockData;
      }

      case 'fill-in-blank': {
        const fibData = await generateFillInBlank(plan.brief, topic, gradeLevel);
        return {
          id: baseId,
          blockType: 'fill-in-blank',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          sentence: fibData.sentence,
          blankIndex: fibData.blankIndex,
          correctAnswer: fibData.correctAnswer,
          wordBank: fibData.wordBank,
        } as FillInBlankBlockData;
      }

      case 'compare-contrast': {
        // Tier gate (code-owned): recall and above turns the comparison into a
        // sort-the-statements challenge — points pool up and the student assigns
        // each to the right item.
        const sortMode = evalMode === 'recall' || evalMode === 'apply' || evalMode === 'analyze';
        const ccData = await generateCompareContrast(plan.brief, topic, gradeLevel, sortMode);
        return {
          id: baseId,
          blockType: 'compare-contrast',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          itemA: ccData.itemA,
          itemB: ccData.itemB,
          interactionMode: sortMode ? 'sort' : 'static',
        } as CompareContrastBlockData;
      }

      case 'diagram': {
        const diagramData = await generateDiagram(plan.brief, topic, gradeLevel, evalMode);
        return {
          id: baseId,
          blockType: 'diagram',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          imageBase64: diagramData.imageBase64,
          caption: diagramData.caption,
          altText: diagramData.altText,
          interactionMode: diagramData.interactionMode,
          labels: diagramData.labels,
          learningObjective: diagramData.learningObjective,
        } as DiagramBlockData;
      }

      case 'mini-sim': {
        const simData = await generateMiniSim(plan.brief, topic, gradeLevel);
        return {
          id: baseId,
          blockType: 'mini-sim',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          ...simData,
        } as MiniSimBlockData;
      }

      case 'perspectives': {
        const perspectivesData = await generatePerspectives(plan.brief, topic, gradeLevel);
        return {
          id: baseId,
          blockType: 'perspectives',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          eventDescription: perspectivesData.eventDescription,
          perspectives: perspectivesData.perspectives,
          comprehension: perspectivesData.comprehension,
        } as PerspectivesBlockData;
      }

      case 'hypothesis-lab': {
        const labData = await generateHypothesisLab(plan.brief, topic, gradeLevel);
        return {
          id: baseId,
          blockType: 'hypothesis-lab',
          label: plan.label,
          tutoringBrief: plan.tutoringBrief,
          transitionCue: plan.transitionCue,
          scenario: labData.scenario,
          variables: labData.variables,
          explanation: labData.explanation,
        } as HypothesisLabBlockData;
      }

      default:
        console.warn(`[DeepDive] Unknown block type: ${plan.blockType}`);
        return null;
    }
    })();
    const elapsedMs = Math.round(performance.now() - startedAt);
    console.log(`[DeepDive] ✓ block ${index} (${plan.blockType}) finished in ${elapsedMs}ms`);
    return result;
  } catch (error) {
    const elapsedMs = Math.round(performance.now() - startedAt);
    console.error(`[DeepDive] ✗ block ${index} (${plan.blockType}) failed after ${elapsedMs}ms:`, error);
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════════════
// Main Export
// ═══════════════════════════════════════════════════════════════════════

type DeepDiveConfig = Partial<{ targetEvalMode?: string; templateId?: string; layoutOverride?: string }>;

export async function generateDeepDive(
  ctx: GenerationContext,
): Promise<DeepDiveData> {
  const { topic } = ctx;
  // Surface the canonical NUMERIC grade to the orchestrator + every block
  // generator. ctx.gradeContext is band prose only ('elementary' collapses
  // grades 1-5), so a grade-2 and a grade-4 lesson would otherwise be
  // indistinguishable. When ctx.grade is present, pass it through as a precise
  // audience descriptor; fall back to the band prose on free-form lessons.
  const gradeLevel = ctx.grade ? `grade ${ctx.grade} student` : ctx.gradeContext;
  const config = ctx.raw as DeepDiveConfig;
  const evalMode = config?.targetEvalMode;
  const templateId = config?.templateId;
  const layoutOverride = config?.layoutOverride;

  console.log(`[DeepDive] Starting orchestration for "${topic}" (grade: ${gradeLevel}, eval: ${evalMode || 'default'})`);

  // Stage 1: Orchestrator plans the blocks. The scope block focuses every
  // block brief on THIS component's intent + the lesson's pedagogical range.
  const scopeSection = buildScopePromptSection(ctx.scope);
  const plan = await runOrchestrator(topic, gradeLevel, evalMode, templateId, scopeSection);

  // Pre-reader palette gate (code-owned, backs up the prompt guidance): drop
  // text-gated block types the components cannot render for a non-reader —
  // whether the orchestrator slipped or a template slotted them in.
  if (isPreReaderAudience(gradeLevel)) {
    const PRE_READER_BLOCKED = new Set(['fill-in-blank', 'data-table', 'timeline', 'compare-contrast', 'perspectives', 'hypothesis-lab']);
    const before = plan.blocks.length;
    plan.blocks = plan.blocks.filter((b) => !PRE_READER_BLOCKED.has(b.blockType));
    if (plan.blocks.length < before) {
      console.warn(`[DeepDive] Pre-reader palette gate removed ${before - plan.blocks.length} text-gated block(s)`);
    }
  }
  // Resolve layout — explicit override > orchestrator choice > default stack
  const validLayouts = new Set(['stack', 'grid_2col', 'reveal_progressive', 'masonry']);
  const resolvedLayout: WrapperLayout = (layoutOverride && validLayouts.has(layoutOverride))
    ? layoutOverride as WrapperLayout
    : validLayouts.has(plan.layout) ? plan.layout as WrapperLayout : 'stack';
  console.log(`[DeepDive] Orchestrator planned ${plan.blocks.length} blocks (layout: ${resolvedLayout}): ${plan.blocks.map((b) => b.blockType).join(', ')}`);

  // Stage 2: Generate all blocks in parallel
  const blockPromises = plan.blocks.map((blockPlan, index) =>
    generateBlock(blockPlan, index, topic, gradeLevel, evalMode),
  );

  const generatedBlocks = await Promise.all(blockPromises);

  // Filter out failed blocks
  const validBlocks = generatedBlocks.filter((b): b is DeepDiveBlock => b !== null);

  const rejected = generatedBlocks.length - validBlocks.length;
  if (rejected > 0) {
    console.warn(`[DeepDive] ${rejected} block(s) failed generation and were filtered out`);
  }

  if (validBlocks.length === 0) {
    // Hardcoded fallback — should never happen but prevents empty render
    return {
      title: `Deep Dive: ${topic}`,
      subtitle: 'Content generation encountered an issue. Please try again.',
      topic,
      gradeLevel,
      blocks: [
        {
          id: 'fallback-0',
          blockType: 'key-facts',
          label: 'Key Facts',
          facts: [{ icon: '\u26A0\uFE0F', text: `We couldn't generate content for "${topic}". Please try again.` }],
        } as KeyFactsBlockData,
      ],
    };
  }

  // The live tutor teaches through the dive's checks (deepDive.boss.ts): a plan with none gets one, at the end.
  if (!validBlocks.some(isEvaluableBlock)) {
    const check = await generateBlock({
      blockType: 'multiple-choice', label: 'Quick Check', transitionCue: '',
      brief: `A comprehension question for ${gradeLevel} students about "${topic}", testing the central idea of this lesson: ${plan.narrativeArc}`,
      tutoringBrief: 'Ask the student to choose the answer that fits what the sections above showed.',
    }, plan.blocks.length, topic, gradeLevel, evalMode);
    if (check) validBlocks.push(check);
  }

  console.log(`[DeepDive] Successfully assembled ${validBlocks.length} blocks`);

  return {
    title: plan.title,
    subtitle: plan.subtitle,
    topic,
    gradeLevel,
    narrativeArc: plan.narrativeArc,
    layout: resolvedLayout,
    blocks: validBlocks,
  };
}

// ═══════════════════════════════════════════════════════════════════════
// Follow-up: answer a student's question with new blocks
// ═══════════════════════════════════════════════════════════════════════

/** What the client sends when the student asks a question mid-dive. */
export interface DeepDiveFollowUpRequest {
  question: string;
  topic: string;
  gradeLevel: string;
  title: string;
  narrativeArc?: string;
  /** Labels of the sections already on screen, so the answer builds on them instead of repeating them. */
  sectionLabels: string[];
  /** Questions of checks the student has not answered yet: the follow-up must never answer them. */
  openChecks: string[];
  /** Earlier questions in this dive, oldest first. */
  priorQuestions: string[];
}

export type DeepDiveFollowUpResult =
  | { kind: 'blocks'; reply: string; blocks: DeepDiveBlock[] }
  | { kind: 'redirect'; reason: 'off_topic'; reply: string }
  /** `check`: the index in `openChecks` of the check whose answer this question would give away. */
  | { kind: 'redirect'; reason: 'answers_open_check'; check: number; reply: string };

/** Blocks a follow-up may use: explanation and display first, at most one self-check. */
const FOLLOW_UP_TYPES = ['key-facts', 'prose', 'diagram', 'data-table', 'compare-contrast', 'timeline', 'mini-sim', 'multiple-choice', 'drawer'] as const;
const PRE_READER_FOLLOW_UP_TYPES = new Set<string>(['key-facts', 'prose', 'diagram', 'mini-sim', 'multiple-choice']);

interface FollowUpPlan {
  onTopic: boolean;
  blockingCheck: number;
  reply: string;
  blocks: Array<{ blockType: string; label: string; brief: string; tutoringBrief: string; drawerId?: string }>;
}

const FOLLOW_UP_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    onTopic: { type: Type.BOOLEAN, description: 'True when the question is about the lesson topic or something it naturally leads to.' },
    blockingCheck: { type: Type.INTEGER, description: 'The number of the unanswered check whose answer any answer to this question would give away; 0 when none would.' },
    reply: { type: Type.STRING, description: 'One sentence the tutor says to the student, never the answer itself. When onTopic is false or blockingCheck is not 0, a friendly redirect that gives no answer.' },
    blocks: {
      type: Type.ARRAY,
      description: 'One to three blocks that answer the question. Empty when onTopic is false or blockingCheck is not 0.',
      items: {
        type: Type.OBJECT,
        properties: {
          blockType: { type: Type.STRING, enum: [...FOLLOW_UP_TYPES] },
          label: { type: Type.STRING, description: 'Short display label' },
          brief: { type: Type.STRING, description: 'Detailed content brief for the block generator, naming the topic, grade and exactly what this block must show to answer the question.' },
          tutoringBrief: { type: Type.STRING, description: 'What the tutor should say about this block' },
          drawerId: { type: Type.STRING, nullable: true, description: 'blockType "drawer" only: the id of the display to embed.' },
        },
        required: ['blockType', 'label', 'brief', 'tutoringBrief'],
      },
    },
  },
  required: ['onTopic', 'blockingCheck', 'reply', 'blocks'],
};

function buildFollowUpPrompt(req: DeepDiveFollowUpRequest, preReader: boolean): string {
  const list = (items: string[]) => (items.length ? items.map(s => `- ${s}`).join('\n') : '- (none)');
  const numbered = (items: string[]) => (items.length ? items.map((s, i) => `${i + 1}. ${s}`).join('\n') : '- (none)');
  return `A ${req.gradeLevel} is working through a DeepDive lesson titled "${req.title}" on "${req.topic}".
${req.narrativeArc ? `Lesson arc: ${req.narrativeArc}\n` : ''}
Sections already on screen:
${list(req.sectionLabels)}

Earlier questions from this student:
${list(req.priorQuestions)}

Checks the student has NOT answered yet:
${numbered(req.openChecks)}

The student now asks: "${req.question}"

Plan new sections that answer this question for this student.
- onTopic: true when the question is about the topic or a natural next step from it. Curiosity that goes a little past the lesson is on topic; a question about something unrelated is not.
- blockingCheck: the number of an unanswered check when any honest answer to the question would tell the student that check's answer (it would have to use the missing word, name the right choice, or give the outcome asked for); otherwise 0. When it is not 0, plan no blocks: the question will be answered right after the student tries that check, and the reply tells them so warmly, without saying the answer.
- Otherwise plan 1-3 blocks. Prefer showing over telling: a diagram when the question is about how parts fit, a mini-sim when it is "what happens if", a data-table or compare-contrast when it is about differences, a timeline when it is about when or in what order, prose for why. Use key-facts for a quick factual answer. Add one multiple-choice self-check only after an explanation block, and only about what the new blocks teach; it asks something other than the student's own question (the next step, a new case, or the why).
- Do not repeat a section already on screen; build on it.
- Every brief must stand alone: name the topic, the grade, and what to show.
- reply: one sentence the tutor says as the new sections appear, naming what they will look at ("Good question - let us look at what happens inside a leaf in autumn."). It never gives the answer: the sections teach it, and a self-check may ask it. Never state the answer to an unanswered check.
${preReader ? '- The student CANNOT READ. Use only key-facts, prose, diagram, mini-sim, multiple-choice; keep every text very short.\n'
    : `- A "drawer" block is an interactive display from the lesson catalog; set drawerId and say in brief what it must show. Use one when the question has that display's shape:\n${drawerMenu(false).map((d) => `  - ${drawerMenuLine(d)}`).join('\n')}\n`}`;
}

/** Answer a student's question with new blocks, generated by the same block generators as the dive. */
export async function generateDeepDiveFollowUp(req: DeepDiveFollowUpRequest): Promise<DeepDiveFollowUpResult> {
  const preReader = isPreReaderAudience(req.gradeLevel);
  const response = await ai.models.generateContent({
    model: 'gemini-flash-latest',
    contents: buildFollowUpPrompt(req, preReader),
    config: { responseMimeType: 'application/json', responseSchema: FOLLOW_UP_SCHEMA },
  });
  if (!response.text) throw new Error('Follow-up planner returned empty response');
  const plan = JSON.parse(response.text) as FollowUpPlan;

  // Code holds the policy: the model only reports whether the question is on topic or answers an open check.
  if (!plan.onTopic) return { kind: 'redirect', reason: 'off_topic', reply: plan.reply };
  const check = Number.isInteger(plan.blockingCheck) ? plan.blockingCheck - 1 : -1;
  if (check >= 0 && check < req.openChecks.length) return { kind: 'redirect', reason: 'answers_open_check', check, reply: plan.reply };

  const allowed = new Set<string>(preReader ? PRE_READER_FOLLOW_UP_TYPES : FOLLOW_UP_TYPES);
  let checks = 0;
  const planned = (plan.blocks ?? []).filter(b => {
    if (!allowed.has(b.blockType)) return false;
    // At most one self-check, and never as the only block: the question gets an explanation first.
    if (b.blockType === 'multiple-choice') return ++checks === 1;
    return true;
  }).slice(0, 3);
  if (!planned.some(b => b.blockType !== 'multiple-choice')) throw new Error('Follow-up planner produced no explanation block');

  // Explore tier: diagrams keep their labels, timelines and comparisons stay display-only.
  const generated = await Promise.all(planned.map((b, i) => (b.blockType === 'drawer'
    ? generateDrawerBlock({ drawerId: b.drawerId ?? '', intent: b.brief, topic: req.topic, gradeLevel: req.gradeLevel, label: b.label, tutoringBrief: b.tutoringBrief })
      .catch((error) => { console.warn('[DeepDive] follow-up drawer failed:', error); return null; })
    : generateBlock({ ...b, brief: preReader ? b.brief : `${b.brief} ${MATH_WRITING_RULE}`, transitionCue: '' }, i, req.topic, req.gradeLevel, 'explore'))));
  // No repair loop here: an expression that does not render shows as its plain source.
  const blocks = generated.filter((b): b is DeepDiveBlock => b !== null).map((b) => repairMathDeep(b));
  if (!blocks.some(b => b.blockType !== 'multiple-choice')) throw new Error('Follow-up blocks failed to generate');
  return { kind: 'blocks', reply: plan.reply, blocks };
}
