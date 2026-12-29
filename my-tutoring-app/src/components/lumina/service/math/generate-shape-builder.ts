import { Type, Schema } from "../aiProvider/aiTypes";
import { ShapeBuilderData, type ShapeBuilderChallenge } from "../../primitives/visual-primitives/math/ShapeBuilder";
import { ai } from "../aiClient";
import type { GenerationContext } from "../generation/generationContext";
import {
  resolveEvalModeConstraint,
  constrainChallengeTypeEnum,
  buildChallengeTypePromptSection,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from "../evalMode";
import { buildScopePromptSection } from "../scopeContext";
import { askIsOpen, asksFor, shapeAskText, type ShapeAsk, type ShapeBand } from "../../primitives/visual-primitives/math/shapeMakeBuild";
import { stampShapeScenesAndPip } from "../../primitives/visual-primitives/math/shapeBuilderPip";

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  build: {
    promptDoc:
      `"build": Construct a shape matching given properties. Set targetProperties. `
      + `For K-2: "Build a shape with 4 sides!" Use dot grid, simple language ("sides", "corners"). `
      + `For 3-5: specify right angles, parallel sides, equal sides. `
      + `Concrete — full guidance, manipulative construction.`,
    schemaDescription: "'build' (construct given shape)",
  },
  measure: {
    promptDoc:
      `"measure": Use ruler/protractor/parallel tools to discover properties of a preloaded shape. `
      + `Include a preloaded shape. Enable ruler: true. For 3-5: enable protractor for angles. `
      + `Pictorial with prompts — guided measurement of side lengths and angles.`,
    schemaDescription: "'measure' (find side lengths / angles)",
  },
  classify: {
    promptDoc:
      `"classify": Sort multiple preloaded shapes into categories. `
      + `Write ONE classify challenge: the child sorts every shape in it. Code writes its ask, the categories and each shape's correctCategory from the corners you draw. `
      + `Include 4-6 preloaded shapes spread across the grid — a mix of 3-sided, 4-sided, and 5+-sided shapes. `
      + `Pictorial with reduced prompts — identify shape properties to sort.`,
    schemaDescription: "'classify' (identify shape properties)",
  },
  classify_by_lines: {
    promptDoc:
      `"classify_by_lines": Sort preloaded shapes by parallel/perpendicular line relationships (CCSS 4.G.1, 4.G.2 — Grade 4). Write ONE such challenge: the child sorts every shape in it. `
      + `Set classificationCategories to EXACTLY ["Has Parallel Sides", "Has Perpendicular Sides", "Has Both", "Has Neither"]. `
      + `Include 4-6 preloaded shapes spread across the grid that cover ALL four categories: `
      + `trapezoid / parallelogram (parallel only, no right angles), right triangle (perpendicular only, no parallel sides), `
      + `rectangle / square (both parallel and perpendicular), scalene triangle or irregular quadrilateral (neither). `
      + `CRITICAL: Each preloadedShape MUST have a "correctCategory" field set to one of the four categories above — `
      + `base the category on the actual line geometry of the vertices you provide. `
      + `Enable parallelMarker: true so students can mark parallel sides. Enable ruler: true. `
      + `Shape vertices must use integer grid coordinates so parallel/perpendicular relationships are visually exact. `
      + `Pictorial with reduced prompts — reason about line properties, not just vertex counts.`,
    schemaDescription: "'classify_by_lines' (sort by parallel/perpendicular lines)",
  },
  compose: {
    promptDoc:
      `"compose": Combine pattern blocks (tangram-style pieces) to form a target shape. `
      + `Enable patternBlocks with appropriate shapes (e.g., ['triangle', 'square', 'rhombus']). `
      + `Transitional — spatial reasoning to combine shapes.`,
    schemaDescription: "'compose' (combine shapes)",
  },
  find_symmetry: {
    promptDoc:
      `"find_symmetry": Draw lines of symmetry on a preloaded shape. `
      + `Include a preloaded shape. Set targetProperties.linesOfSymmetry. Enable symmetryLine tool. `
      + `CRITICAL GRID CONSTRAINT: ALL vertices must use EVEN x and y coordinates (e.g., 2,4,6,8 — never odd). `
      + `This ensures lines of symmetry pass through integer grid points that students can click. `
      + `Example rectangle: (2,2),(6,2),(6,6),(2,6) — center at (4,4), symmetry lines at x=4 and y=4. `
      + `BAD example: (1,1),(4,1),(4,4),(1,4) — center at (2.5,2.5), impossible to draw. `
      + `Symbolic — analyze and identify symmetry lines.`,
    schemaDescription: "'find_symmetry' (analyze symmetry lines)",
  },
  make_shape: {
    promptDoc:
      `"make_shape": Open build. The learner makes ANY shape with a set of properties on an empty dot grid. `
      + `Code writes each make_shape challenge's properties and instruction, so for these write only a short, warm `
      + `narration line; never name a shape (square, trapezoid...) and never give a hint about where to place corners. `
      + `No preloaded shapes are needed for make_shape.`,
    schemaDescription: "'make_shape' (make any shape with the asked properties)",
  },
  coordinate_shape: {
    promptDoc:
      `"coordinate_shape": Build a shape by plotting vertices on a coordinate grid. `
      + `Set grid.type to "coordinate" and grid.showCoordinates to true. `
      + `Grade 3-5 only. Instructions should give explicit coordinate points. `
      + `Symbolic, multi-step — build shapes on coordinate plane.`,
    schemaDescription: "'coordinate_shape' (build shapes on coordinate plane)",
  },
};

// ---------------------------------------------------------------------------
// Within-mode SUPPORT TIER (config.difficulty) — second axis of the two-field
// contract: targetEvalMode = WHICH skill (the task / target shape), difficulty =
// HOW MUCH on-screen construction scaffolding within it. A tier withdraws
// build-time perception/tracking aids (the ghost target outline, the vertex
// snap-dots, the side-count badge) — it NEVER changes the target shape or its
// eval-mode difficulty class. The checker validates the built shape from
// GEOMETRY (computeShapeProperties on the placed vertices), independent of any
// show* flag, so showing the ghost at easy is a deliberate self-check aid, not
// an auto-solve. See memory [[structural-difficulty-not-numeric]].
// ---------------------------------------------------------------------------

type SupportTier = 'easy' | 'medium' | 'hard';
const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/** STRICT lookup — the manifest enum-constrains config.difficulty to these.
 *  Unknown/absent → null (no tier applied; current defaults stand). */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

/** Construction-scaffold lever set, resolved per challenge type + tier. Every
 *  field is DISPLAY-ONLY — the geometry checker never reads any of them. */
interface SupportScaffold {
  /** Faint dashed ghost of the target outline drawn behind the workspace, plus
   *  emphasized snap-dots at the target vertices (perception/tracking aid #1).
   *  Self-check only — the answer is validated from the built geometry, so the
   *  ghost can never auto-solve, and at hard it is withdrawn entirely. */
  showTargetGhost: boolean;
  /** Live "N sides placed / M needed" badge while constructing (tracking aid
   *  #1) — offloads counting corners as you go. */
  showSideCountBadge: boolean;
  /** Prompt lines describing the tier to the LLM (hint-tone only #2). */
  promptLines: string[];
}

const TIER_GUARDRAIL =
  'This tier changes only the on-screen CONSTRUCTION SCAFFOLDING (ghost outline, ' +
  'vertex snap-dots, side-count badge, hint explicitness). It NEVER changes the ' +
  'target shape, its properties, or the challenge type — the shape the student ' +
  'must build is identical at every tier.';

/** easy → hard construction-scaffold gradient, per pinned challenge type. */
function resolveSupportStructure(type: string, tier: SupportTier): SupportScaffold {
  // Construction scaffolds only exist where the student BUILDS a shape.
  // For measure/classify/classify_by_lines/find_symmetry/compose there is no
  // build-ghost; the tier only dials hint explicitness via promptLines.
  const isConstruct = type === 'build' || type === 'coordinate_shape';

  if (isConstruct) {
    return {
      // easy: ghost outline + vertex snap-dots show WHERE to build.
      // medium: snap-dots only (ghost withdrawn) — see the corners, not the shape.
      // hard: no ghost, no snap-dots — construct unaided from the properties.
      showTargetGhost: tier === 'easy',
      showSideCountBadge: tier !== 'hard',
      promptLines: [
        TIER_GUARDRAIL,
        tier === 'easy'
          ? 'EASY: a faint ghost of the target outline and its vertex snap-dots are shown so the student can place corners against a model and self-check. Hint may name the shape and walk the first corner.'
          : tier === 'medium'
            ? 'MEDIUM: the ghost outline is withdrawn — only the vertex snap-dots remain, plus a running side-count. Hint names the property to aim for (e.g. "4 equal sides") but not the placement.'
            : 'HARD: no ghost outline, no snap-dots, no side-count — the student builds the shape from its named properties alone and counts their own corners. Hint asks what properties the target needs; it must NOT name where to place vertices or reveal the finished shape.',
      ],
    };
  }

  return {
    showTargetGhost: false,
    showSideCountBadge: false,
    promptLines: [
      TIER_GUARDRAIL,
      tier === 'easy'
        ? 'EASY: hint may name the strategy and walk the first step.'
        : tier === 'medium'
          ? 'MEDIUM: hint nudges the next step without naming the strategy.'
          : 'HARD: hint only asks what the student notices; it never names the rule or reveals the answer.',
    ],
  };
}

// ---------------------------------------------------------------------------
// Base schema (all challenge types)
// ---------------------------------------------------------------------------

const shapeBuilderSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Title for the geometry activity (e.g., 'Build a Rectangle!', 'Shape Sort Challenge')"
    },
    description: {
      type: Type.STRING,
      description: "Brief educational description of what students will learn"
    },
    mode: {
      type: Type.STRING,
      enum: ["build", "discover", "classify", "compose", "decompose", "symmetry"],
      description: "Primary activity mode: build (construct shapes), discover (explore properties), classify (sort shapes), compose (combine shapes), decompose (break apart shapes), symmetry (find lines of symmetry)"
    },
    grid: {
      type: Type.OBJECT,
      properties: {
        type: {
          type: Type.STRING,
          enum: ["dot", "coordinate", "none"],
          description: "Grid type: 'dot' (dot paper), 'coordinate' (coordinate plane), 'none' (free-form)"
        },
        size: {
          type: Type.OBJECT,
          properties: {
            rows: {
              type: Type.NUMBER,
              description: "Number of grid rows (typically 8-12)"
            },
            columns: {
              type: Type.NUMBER,
              description: "Number of grid columns (typically 8-12)"
            }
          },
          required: ["rows", "columns"]
        },
        showCoordinates: {
          type: Type.BOOLEAN,
          description: "Whether to display coordinate labels on the grid axes"
        }
      },
      required: ["type", "size", "showCoordinates"]
    },
    targetShape: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        name: {
          type: Type.STRING,
          nullable: true,
          description: "Name of the target shape (e.g., 'Rectangle', 'Equilateral Triangle'). Null if the student must discover it."
        },
        properties: {
          type: Type.OBJECT,
          properties: {
            sides: {
              type: Type.NUMBER,
              description: "Number of sides the target shape should have"
            },
            rightAngles: {
              type: Type.NUMBER,
              nullable: true,
              description: "Number of right angles (90°) the target shape should have"
            },
            parallelPairs: {
              type: Type.NUMBER,
              nullable: true,
              description: "Number of pairs of parallel sides"
            },
            equalSides: {
              type: Type.STRING,
              nullable: true,
              enum: ["all", "pairs", "none"],
              description: "Whether sides should be equal: 'all' (regular), 'pairs' (opposite equal), 'none'"
            },
            linesOfSymmetry: {
              type: Type.NUMBER,
              nullable: true,
              description: "Number of lines of symmetry the target shape has"
            }
          },
          required: ["sides"]
        }
      },
      required: ["name", "properties"]
    },
    preloadedShapes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Unique shape ID (e.g., 's1', 's2')"
          },
          vertices: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                x: { type: Type.NUMBER, description: "X grid coordinate" },
                y: { type: Type.NUMBER, description: "Y grid coordinate" }
              },
              required: ["x", "y"]
            },
            description: "Array of vertex coordinates defining the shape"
          },
          name: {
            type: Type.STRING,
            description: "Display name for the shape (e.g., 'Triangle A', 'Square')"
          },
          locked: {
            type: Type.BOOLEAN,
            description: "Whether the shape cannot be modified by the student"
          },
          correctCategory: {
            type: Type.STRING,
            description: "For classify modes: the category this shape belongs to. For 'classify' code writes it from the corners. For 'classify_by_lines' (by line geometry): 'Has Parallel Sides', 'Has Perpendicular Sides', 'Has Both', or 'Has Neither'. MUST match one of classificationCategories."
          }
        },
        required: ["id", "vertices", "name", "locked"]
      },
      description: "Pre-placed shapes on the grid (for classify, compose, discover, symmetry modes)"
    },
    challenges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Unique challenge ID (e.g., 'c1', 'c2')"
          },
          type: {
            type: Type.STRING,
            enum: ["build", "measure", "classify", "classify_by_lines", "compose", "find_symmetry", "coordinate_shape"],
            description: "Challenge type: build (construct a shape), measure (use tools to discover properties), classify (sort by vertex count), classify_by_lines (sort by parallel/perpendicular line relationships — 4.G), compose (combine shapes), find_symmetry (draw lines of symmetry), coordinate_shape (build on coordinate grid)"
          },
          instruction: {
            type: Type.STRING,
            description: "Student-facing instruction, warm and encouraging"
          },
          targetProperties: {
            type: Type.OBJECT,
            nullable: true,
            properties: {
              sides: {
                type: Type.NUMBER,
                description: "Required number of sides"
              },
              rightAngles: {
                type: Type.NUMBER,
                description: "Required number of right angles"
              },
              parallelPairs: {
                type: Type.NUMBER,
                description: "Required number of parallel side pairs"
              },
              equalSides: {
                type: Type.STRING,
                enum: ["all", "pairs", "none"],
                description: "Required equal sides pattern"
              },
              linesOfSymmetry: {
                type: Type.NUMBER,
                description: "Required number of lines of symmetry to find"
              }
            }
          },
          hint: {
            type: Type.STRING,
            description: "Hint text shown after 2+ incorrect attempts"
          },
          narration: {
            type: Type.STRING,
            description: "AI narration for this challenge (used by the tutor to introduce it)"
          },
          showTargetGhost: {
            type: Type.BOOLEAN,
            nullable: true,
            description: "Construction scaffold (set by support tier, not the LLM): show a faint ghost of the target outline behind the workspace. Leave unset."
          },
          showSideCountBadge: {
            type: Type.BOOLEAN,
            nullable: true,
            description: "Construction scaffold (set by support tier, not the LLM): show a running side-count badge while building. Leave unset."
          },
          supportTier: {
            type: Type.STRING,
            nullable: true,
            enum: ["easy", "medium", "hard"],
            description: "Support tier (set by the generator, not the LLM). Leave unset."
          }
        },
        required: ["id", "type", "instruction", "hint", "narration"]
      },
      description: "Array of 3-5 progressive challenges"
    },
    tools: {
      type: Type.OBJECT,
      properties: {
        ruler: {
          type: Type.BOOLEAN,
          description: "Enable ruler tool for measuring side lengths"
        },
        protractor: {
          type: Type.BOOLEAN,
          description: "Enable protractor tool for measuring angles"
        },
        symmetryLine: {
          type: Type.BOOLEAN,
          description: "Enable symmetry line drawing tool"
        },
        parallelMarker: {
          type: Type.BOOLEAN,
          description: "Enable parallel side marker tool"
        }
      },
      required: ["ruler", "protractor", "symmetryLine", "parallelMarker"]
    },
    classificationCategories: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
      },
      description: "Categories for classify modes. For 'classify' code writes them. For 'classify_by_lines' (by line geometry): EXACTLY ['Has Parallel Sides', 'Has Perpendicular Sides', 'Has Both', 'Has Neither']."
    },
    patternBlocks: {
      type: Type.OBJECT,
      properties: {
        enabled: {
          type: Type.BOOLEAN,
          description: "Whether pattern blocks (tangram-style pieces) are available"
        },
        availableShapes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Available pattern block shapes (e.g., ['triangle', 'square', 'hexagon', 'rhombus', 'trapezoid'])"
        }
      },
      required: ["enabled", "availableShapes"]
    },
    imagePrompt: {
      type: Type.STRING,
      nullable: true,
      description: "Optional prompt for generating an illustrative image for the activity"
    },
    gradeBand: {
      type: Type.STRING,
      enum: ["K-2", "3-5"],
      description: "Grade band: 'K-2' for younger students, '3-5' for upper elementary"
    }
  },
  required: ["title", "description", "mode", "grid", "challenges", "tools", "gradeBand"]
};

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

type ShapeBuilderConfig = Partial<ShapeBuilderData> & {
    /** Target eval mode from the IRT calibration system. Constrains which challenge types to generate. */
    targetEvalMode?: string;
    /** Intent or title from the manifest item. */
    intent?: string;
    /**
     * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
     * Second axis of the two-field contract: targetEvalMode = which skill,
     * difficulty = how much construction scaffolding within it. NEVER changes
     * the target shape or its eval-mode difficulty class.
     */
    difficulty?: string;
};

/** Four equal sides and equal diagonals, in the order the corners are drawn. */
export const isSquare = (v: ReadonlyArray<{ x: number; y: number }>): boolean => {
  if (v.length !== 4) return false;
  const d = (a: number, b: number) => (v[a].x - v[b].x) ** 2 + (v[a].y - v[b].y) ** 2;
  return d(0, 1) > 0 && d(0, 1) === d(1, 2) && d(1, 2) === d(2, 3) && d(2, 3) === d(3, 0) && d(0, 2) === d(1, 3);
};

export const generateShapeBuilder = async (
  ctx: GenerationContext,
): Promise<ShapeBuilderData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const config: ShapeBuilderConfig = { ...(ctx.raw as ShapeBuilderConfig), intent: ctx.intent };
  // ── Resolve eval mode from the catalog (single source of truth) ──
  const evalConstraint = resolveEvalModeConstraint(
    'shape-builder',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );

  // ── Build mode-constrained schema ──
  const activeSchema = evalConstraint
    ? constrainChallengeTypeEnum(shapeBuilderSchema, evalConstraint.allowedTypes, CHALLENGE_TYPE_DOCS)
    : shapeBuilderSchema;

  // ── Resolve the support tier (the STUDENT's tier — drives application) ──
  const supportTier = normalizeSupportTier(config?.difficulty);
  // pinnedType is ONLY for prompt tone (a blend has no single mode to describe).
  const pinnedType =
    evalConstraint && evalConstraint.allowedTypes.length === 1
      ? evalConstraint.allowedTypes[0]
      : undefined;
  const tierScaffold = pinnedType && supportTier
    ? resolveSupportStructure(pinnedType, supportTier)
    : null;
  const tierSection = tierScaffold
    ? `\n## WITHIN-MODE SUPPORT TIER (construction scaffolding level — NOT the target shape)\n${tierScaffold.promptLines.map((l) => `- ${l}`).join('\n')}\n`
    : '';

  // ── Build prompt ──
  const challengeTypeSection = buildChallengeTypePromptSection(evalConstraint, CHALLENGE_TYPE_DOCS);
  // Pedagogical scope is resolved once at the registry boundary (ctx.scope). Injected
  // right after the opening line and BEFORE the grade-band guidance below so its rules
  // reframe grade as a CEILING (topic/objective wins when narrower).
  const scopeSection = buildScopePromptSection(ctx.scope);

  const prompt = `
Create an educational geometry activity for teaching "${topic}" to ${gradeLevel} students.
${scopeSection}
CONTEXT:
- Shape Builder is an interactive workspace where students construct shapes on a dot/coordinate grid
- Students click grid points to place vertices and connect edges
- Key skills: shape construction, property discovery, classification, composition/decomposition, symmetry
- The AI tutor names properties as students discover them

${challengeTypeSection}
${tierSection}
${!evalConstraint ? `
GUIDELINES FOR GRADE LEVELS:
- K-2 (gradeBand "K-2"):
  * Build basic shapes: triangles, squares, rectangles, circles concept
  * Count sides and corners (vertices)
  * Simple classification: "Is this a triangle or a rectangle?"
  * Introduce symmetry with familiar shapes (butterfly, heart shapes)
  * Use dot grid (type: "dot"), larger grid (10x10), no coordinates
  * Warm, simple language: "Can you build a shape with 4 sides?"
  * Challenge types: build, classify, find_symmetry (simple)
  * Tools: ruler only (count sides), symmetryLine for symmetry activities
  * Preloaded shapes for classify should be simple and well-spaced

- 3-5 (gradeBand "3-5"):
  * Properties-based construction: "Build a shape with 4 right angles and 2 pairs of parallel sides"
  * Shape hierarchy: square → rectangle → parallelogram → quadrilateral
  * Compose shapes from pattern blocks, decompose complex shapes
  * Coordinate grid shapes: "Plot vertices at (2,3), (5,3), (5,7), (2,7)"
  * Multi-line symmetry, rotational symmetry concepts
  * Use coordinate grid for coordinate_shape challenges
  * Challenge types: all types including measure, compose, coordinate_shape
  * All tools enabled for discover/measure activities
  * Formal classification categories: Triangles, Quadrilaterals, Pentagons, Hexagons
` : ''}

${config ? `
CONFIGURATION HINTS:
${config.mode ? `- Mode: ${config.mode}` : ''}
${config.gradeBand ? `- Grade band: ${config.gradeBand}` : ''}
${(config.grid as { type?: string } | undefined)?.type ? `- Grid type: ${(config.grid as { type?: string }).type}` : ''}
${(config.targetShape as { name?: string } | null | undefined)?.name ? `- Target shape: ${(config.targetShape as { name?: string }).name}` : ''}
${config.classificationCategories ? `- Categories: ${(config.classificationCategories as string[]).join(', ')}` : ''}
${(config.patternBlocks as { enabled?: boolean } | undefined)?.enabled ? `- Pattern blocks enabled` : ''}
` : ''}

REQUIREMENTS:
1. Generate 3-5 challenges that progress in difficulty
2. Start with easier challenges and build complexity
3. Use warm, encouraging instruction text appropriate for the grade band
4. For K-2: keep instructions simple, use "sides" and "corners" instead of "edges" and "vertices"
5. For 3-5: use proper geometric vocabulary (parallel, perpendicular, congruent)
6. For classify mode: include 4-6 preloaded shapes spread across the grid
7. For find_symmetry: include a preloaded shape with ALL vertices at EVEN coordinates (2,4,6,8 — never odd) and set targetProperties.linesOfSymmetry
8. For compose mode: enable patternBlocks with appropriate shapes
9. For build challenges: always set targetProperties with at least the number of sides
10. Enable appropriate tools based on the challenge types:
    - ruler: true for measure and discover modes
    - protractor: true for 3-5 grade measure activities
    - symmetryLine: true for symmetry activities
    - parallelMarker: true for 3-5 grade activities involving parallelograms/trapezoids
11. Include meaningful hints that guide without giving the answer
12. Include narration text the AI tutor can use to introduce each challenge
13. Ensure preloaded shape vertices form valid, non-degenerate polygons on the grid
14. For coordinate_shape: set grid.type to "coordinate" and grid.showCoordinates to true

Return the complete shape builder configuration.
`;

  logEvalModeResolution('ShapeBuilder', config?.targetEvalMode, evalConstraint);

  // A pinned make_shape session is written by code alone (the asks, the words, an empty dot grid): the model has
  // nothing to add, and its runaway numbers ("sides": 4.0000…) truncated the JSON on a live run.
  const makeShapePinned = evalConstraint?.allowedTypes.length === 1 && evalConstraint.allowedTypes[0] === 'make_shape';
  const data = makeShapePinned
    ? { title: 'Make a Shape', description: 'Make your own shapes that have the properties asked for.', mode: 'build',
        gradeBand: ctx.grade ? (['K', '1', '2'].includes(ctx.grade) ? 'K-2' : '3-5') : undefined, challenges: [] }
    : await (async () => {
      const result = await ai.models.generateContent({
        model: "fast",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: activeSchema,
        },
      });
      return result.text ? JSON.parse(result.text) : null;
    })();

  if (!data) {
    throw new Error('No valid shape builder data returned from AI API');
  }

  // Validation: ensure gradeBand is valid
  if (data.gradeBand !== 'K-2' && data.gradeBand !== '3-5') {
    const lower = gradeLevel.toLowerCase();
    if (lower.includes('k') || lower.includes('1') || lower.includes('2') || lower.includes('kinder')) {
      data.gradeBand = 'K-2';
    } else {
      data.gradeBand = '3-5';
    }
  }

  // Validation: ensure mode is valid
  const validModes = ['build', 'discover', 'classify', 'compose', 'decompose', 'symmetry'];
  if (!validModes.includes(data.mode)) {
    data.mode = 'build';
  }

  // Validation: ensure grid has valid defaults
  if (!data.grid) {
    data.grid = { type: 'dot', size: { rows: 10, columns: 10 }, showCoordinates: false };
  } else {
    if (!['dot', 'coordinate', 'none'].includes(data.grid.type)) {
      data.grid.type = 'dot';
    }
    if (!data.grid.size) {
      data.grid.size = { rows: 10, columns: 10 };
    } else {
      if (!data.grid.size.rows || data.grid.size.rows < 4) data.grid.size.rows = 10;
      if (!data.grid.size.columns || data.grid.size.columns < 4) data.grid.size.columns = 10;
    }
    if (data.grid.showCoordinates === undefined) {
      data.grid.showCoordinates = false;
    }
  }

  // Validation: ensure tools has valid defaults
  if (!data.tools) {
    data.tools = { ruler: true, protractor: false, symmetryLine: false, parallelMarker: false };
  } else {
    if (data.tools.ruler === undefined) data.tools.ruler = true;
    if (data.tools.protractor === undefined) data.tools.protractor = false;
    if (data.tools.symmetryLine === undefined) data.tools.symmetryLine = false;
    if (data.tools.parallelMarker === undefined) data.tools.parallelMarker = false;
  }

  // Ensure challenges have valid types (safety net — schema enum handles the eval mode case)
  const validChallengeTypes = ['build', 'measure', 'classify', 'classify_by_lines', 'compose', 'find_symmetry', 'coordinate_shape', 'make_shape'];
  data.challenges = (data.challenges || []).filter(
    (c: { type: string }) => validChallengeTypes.includes(c.type)
  );

  // ── Fallback if empty ──
  if (data.challenges.length === 0) {
    const fallbackType = evalConstraint?.allowedTypes[0] ?? 'build';
    const isK2 = data.gradeBand === 'K-2';
    const fallbacks: Record<string, { type: string; instruction: string; targetProperties?: { sides: number }; hint: string; narration: string }> = {
      build: {
        type: 'build',
        instruction: isK2 ? 'Can you build a shape with 4 sides? Click the dots to place corners!' : 'Construct a quadrilateral by clicking grid points to place vertices.',
        targetProperties: { sides: 4 },
        hint: isK2 ? 'Count the dots you click — you need 4 corners!' : 'A quadrilateral has exactly 4 sides and 4 vertices.',
        narration: "Let's build a shape together! Click on the grid dots to place your corners.",
      },
      measure: {
        type: 'measure',
        instruction: 'Use the ruler to measure the sides of this shape. What do you notice?',
        hint: 'Click each side with the ruler tool to see its length.',
        narration: "Let's explore the properties of this shape!",
      },
      classify: {
        type: 'classify',
        instruction: 'Sort these shapes by how many sides they have.',
        hint: 'Touch each side as you count it.',
        narration: "Let's sort these shapes by counting their sides!",
      },
      classify_by_lines: {
        type: 'classify_by_lines',
        instruction: 'Sort these shapes by whether they have parallel sides, perpendicular sides, both, or neither.',
        hint: 'Parallel sides never meet and stay the same distance apart. Perpendicular sides meet at a right angle (like the corner of a book).',
        narration: "Let's sort these shapes by their line relationships!",
      },
      compose: {
        type: 'compose',
        instruction: 'Can you put two triangles together to make a rectangle?',
        hint: 'Line up the longest sides of the triangles.',
        narration: "Let's combine shapes to make a new shape!",
      },
      find_symmetry: {
        type: 'find_symmetry',
        instruction: 'Draw a line of symmetry on this shape.',
        hint: 'Imagine folding the shape in half — where would both sides match perfectly?',
        narration: "Let's find where this shape is perfectly balanced!",
      },
      make_shape: {
        type: 'make_shape',
        instruction: 'Make a shape with 4 sides.',
        hint: 'Count your sides. Check each corner.',
        narration: "Let's make a shape of your own!",
      },
      coordinate_shape: {
        type: 'coordinate_shape',
        instruction: 'Plot vertices at (1,1), (4,1), (4,4), (1,4) to build a square.',
        hint: 'Find each coordinate on the grid: go right for x, then up for y.',
        narration: "Let's build a shape using coordinates!",
      },
    };
    console.log(`[ShapeBuilder] No valid challenges — using ${fallbackType} fallback`);
    data.challenges = [{ id: 'c1', ...fallbacks[fallbackType] ?? fallbacks.build }];
  }

  // ── make_shape (open build): code owns every ask. The model's properties, instruction and hint are replaced by a
  //    property set from the menu, each proved satisfiable and open (two different shapes pass it) by the board's
  //    own judge; asks are distinct within the session. A pinned session is all make_shape on an empty 10x10 dot grid.
  const makeShapeOnly = evalConstraint?.allowedTypes.length === 1 && evalConstraint.allowedTypes[0] === 'make_shape';
  if (makeShapeOnly || (data.challenges as Array<{ type: string }>).some(c => c.type === 'make_shape')) {
    const band: ShapeBand = data.gradeBand === '3-5' ? '3-5' : 'K-2';
    const kindergarten = ctx.grade === 'K' || /kinder/i.test(gradeLevel);
    let pool = asksFor(band, `${topic} ${ctx.intent ?? ''}`)
      .filter(a => !kindergarten || Object.keys(a).length === 1)
      .filter(a => askIsOpen(a, 10));
    if (!pool.length) pool = [{ sides: 4 }];
    pool = pool.map(a => ({ a, r: Math.random() })).sort((x, y) => x.r - y.r).map(x => x.a);
    const asks: ShapeAsk[] = [];
    if (makeShapeOnly) {
      data.challenges = (data.challenges as Array<{ type: string }>).filter(c => c.type === 'make_shape');
      while (data.challenges.length < Math.min(4, pool.length)) data.challenges.push({ type: 'make_shape' });
      data.challenges = data.challenges.slice(0, Math.min(4, pool.length));
    }
    for (const ch of data.challenges as Array<Record<string, unknown>>) {
      if (ch.type !== 'make_shape') continue;
      const ask = pool[asks.length % pool.length];
      asks.push(ask);
      ch.targetProperties = { sides: ask.sides, rightAngles: ask.rightAngles ?? null, parallelPairs: ask.parallelPairs ?? null,
        equalSides: ask.equalSides ?? null, linesOfSymmetry: ask.linesOfSymmetry ?? null };
      ch.instruction = shapeAskText(ask, band);
      ch.hint = band === 'K-2' ? 'Count your sides. Check each corner.' : 'Count your sides, then check each corner and each pair of sides.';
      ch.narration = "Let's make a shape of your own!";
      delete ch.showTargetGhost; delete ch.showSideCountBadge;
    }
    (data.challenges as Array<{ id?: string }>).forEach((c, i) => { if (!c.id) c.id = `c${i + 1}`; });
    if (new Set((data.challenges as Array<{ id: string }>).map(c => c.id)).size !== data.challenges.length) {
      (data.challenges as Array<{ id: string }>).forEach((c, i) => { c.id = `c${i + 1}`; });
    }
    if (makeShapeOnly) {
      data.mode = 'build';
      data.grid = { type: 'dot', size: { rows: 10, columns: 10 }, showCoordinates: false };
      data.tools = { ruler: false, protractor: false, symmetryLine: false, parallelMarker: false };
      data.targetShape = null;
      data.preloadedShapes = [];
    }
    console.log(`[ShapeBuilder] make_shape asks (${band}): ${asks.map(a => JSON.stringify(a)).join(' ')}`);
  }

  // Final summary log
  const typeBreakdown = (data.challenges as Array<{ type: string }>).map((c: { type: string }) => c.type).join(', ');
  console.log(`[ShapeBuilder] Final: ${data.challenges.length} challenge(s) → [${typeBreakdown}]`);

  // Ensure preloadedShapes is an array
  if (!Array.isArray(data.preloadedShapes)) {
    data.preloadedShapes = [];
  }

  // Validate preloaded shape vertices
  data.preloadedShapes = data.preloadedShapes.filter(
    (s: { vertices?: unknown[] }) => Array.isArray(s.vertices) && s.vertices.length >= 3
  );

  // Canonical classify categories per classify variant
  // A young child sorts by what they can count. "Quadrilaterals" under an ask for "4-sided shapes" asked for a word instead (2026-12-29).
  const young = data.gradeBand !== '3-5';
  const CANONICAL_CATEGORIES_BY_SIDES = young ? ['3 sides', '4 sides', '5 or more sides'] : ['Triangles', 'Quadrilaterals', 'Pentagons & More'];
  const CANONICAL_CATEGORIES_BY_LINES = ['Has Parallel Sides', 'Has Perpendicular Sides', 'Has Both', 'Has Neither'];

  // Ensure classificationCategories is an array
  if (!Array.isArray(data.classificationCategories)) {
    data.classificationCategories = [];
  }

  const hasClassifyChallenge = (data.challenges as Array<{ type: string }>).some(
    (c: { type: string }) => c.type === 'classify'
  );
  const hasClassifyByLinesChallenge = (data.challenges as Array<{ type: string }>).some(
    (c: { type: string }) => c.type === 'classify_by_lines'
  );

  // A sort is one task on all the shapes there are, so there is one, and code words it: three asks ("the 3-sided shapes", "the
  // 4-sided shapes"...) each wanted the same five shapes sorted all over again (2026-12-29).
  const sortAsk = hasClassifyChallenge
    ? young ? 'Count the sides of each shape. Does it have 3 sides, 4 sides, or 5 or more?' : 'Sort every shape: triangles, quadrilaterals, or pentagons and more.'
    : 'Sort every shape: does it have parallel sides, perpendicular sides, both, or neither?';
  let sorts = 0;
  data.challenges = (data.challenges as Array<{ type: string; instruction?: string; hint?: string; narration?: string }>).filter(c => {
    if (c.type !== 'classify' && c.type !== 'classify_by_lines') return true;
    if (sorts++) return false;
    c.instruction = sortAsk;
    c.narration = "Let's sort these shapes!";
    if (hasClassifyChallenge) c.hint = 'Touch each side as you count it.';
    return true;
  });

  // For classify mode: force canonical side-count categories and derive correctCategory from vertex count
  if (hasClassifyChallenge) {
    data.classificationCategories = CANONICAL_CATEGORIES_BY_SIDES;
    for (const shape of data.preloadedShapes as Array<{ correctCategory?: string; vertices: Array<{ x: number; y: number }>; name: string }>) {
      // The drawn corners decide the group, whatever the model wrote.
      const sides = shape.vertices.length;
      const category = CANONICAL_CATEGORIES_BY_SIDES[Math.min(Math.max(sides, 3), 5) - 3];
      if (shape.correctCategory !== category) {
        console.warn(`[ShapeBuilder] "${shape.name}" has ${sides} corners: keyed "${category}", not "${shape.correctCategory ?? '(none)'}"`);
        shape.correctCategory = category;
      }
      if (/^rectangle$/i.test(shape.name?.trim() ?? '') && isSquare(shape.vertices)) shape.name = 'Square';
    }
  } else if (hasClassifyByLinesChallenge) {
    // For classify_by_lines: enforce canonical line-relationship categories. Trust the LLM's correctCategory
    // assignment (deriving parallel/perpendicular from vertices server-side is non-trivial).
    data.classificationCategories = CANONICAL_CATEGORIES_BY_LINES;
    for (const shape of data.preloadedShapes as Array<{ correctCategory?: string; name: string }>) {
      if (!shape.correctCategory || !CANONICAL_CATEGORIES_BY_LINES.includes(shape.correctCategory)) {
        console.warn(`[ShapeBuilder] classify_by_lines: "${shape.name}" has invalid correctCategory "${shape.correctCategory ?? '(none)'}" — defaulting to "Has Neither"`);
        shape.correctCategory = 'Has Neither';
      }
    }
    // classify_by_lines relies on the parallel marker tool
    if (data.tools) {
      data.tools.parallelMarker = true;
    }
  }

  // Ensure patternBlocks has valid defaults if present
  if (data.patternBlocks) {
    if (data.patternBlocks.enabled === undefined) data.patternBlocks.enabled = false;
    if (!Array.isArray(data.patternBlocks.availableShapes)) {
      data.patternBlocks.availableShapes = [];
    }
  }

  // Apply explicit config overrides
  if (config) {
    if (config.mode !== undefined) data.mode = config.mode;
    if (config.gradeBand !== undefined) data.gradeBand = config.gradeBand;
    if (config.grid !== undefined) data.grid = { ...data.grid, ...config.grid };
    if (config.targetShape !== undefined) data.targetShape = config.targetShape;
    if (config.tools !== undefined) data.tools = { ...data.tools, ...config.tools };
    if (config.classificationCategories !== undefined && !hasClassifyChallenge && !hasClassifyByLinesChallenge) data.classificationCategories = config.classificationCategories;
    if (config.patternBlocks !== undefined) data.patternBlocks = config.patternBlocks;
  }

  // ── Apply the support tier PER CHALLENGE (gated only on a tier being
  //    present, never on pinnedType — a blended session must get it too).
  //    Each challenge resolves its OWN scaffold from its own type. Display-only:
  //    the component's geometry checker never reads these flags. ──
  if (supportTier) {
    for (const ch of data.challenges as Array<{
      type: string;
      showTargetGhost?: boolean;
      showSideCountBadge?: boolean;
      supportTier?: string;
    }>) {
      const sc = resolveSupportStructure(ch.type, supportTier);
      ch.showTargetGhost = sc.showTargetGhost;
      ch.showSideCountBadge = sc.showSideCountBadge;
      ch.supportTier = supportTier;
    }
    console.log(
      `[ShapeBuilder] Support tier "${supportTier}" applied per-challenge `
      + `(${pinnedType ? `single-mode ${pinnedType}` : 'blended'})`,
    );
  }

  // ── Outline scenes and Pip's tries on make_shape (USER 2026-12-27: elevate the old maths tools), after every gate.
  //    Code picks both: an ask that is the outline of a real thing says so beside its drawing, and from the third
  //    make_shape on, every other one opens with Pip's wrong try for the child to check and fix. Neither changes an
  //    ask, the judge or the misses (`shapeBuilderPip.ts`).
  {
    const band: ShapeBand = data.gradeBand === '3-5' ? '3-5' : 'K-2';
    const size = Math.min(data.grid?.size?.rows ?? 10, data.grid?.size?.columns ?? 10);
    stampShapeScenesAndPip(data.challenges as ShapeBuilderChallenge[], band, size);
  }

  return data;
};
