/**
 * The canvas style guide (USER 2026-11-14): one written look for every canvas, whoever writes it. The model reads
 * CANVAS_STYLE, CANVAS_MANIPULATIVES and CANVAS_EXAMPLE in its prompt (`canvasAuthor.ts`); Claude Code reads this file through
 * `/canvas-primitive`; `scripts/canvas-check.mjs` and the author's play result report `styleNotes` for both.
 *
 * Before this, the prompt said only "dark page, light text, 720px, 44px targets", and AI runs differed from each
 * other and from the canvases Claude wrote (which copied an existing spec): instruction captions that said what to make, tip lines, kit
 * buttons and readouts under the picture, and a new colour set and gradients on each run.
 */

/** Colours for the canvas's own surfaces and words. Things in the world (wood, water, a red apple) keep natural colours. */
export const CANVAS_COLORS = {
  stage: '#0f172a', // the background of the whole picture
  card: '#1e293b', // a card, tray, shelf or panel the child's things sit on
  cardRaised: '#334155', // a card the child has picked or is holding
  line: '#475569', // card borders, dashed places where a thing can go
  lineStrong: '#64748b', // borders of things the child can grab
  text: '#e2e8f0', // names and numbers the child must read
  textSoft: '#cbd5e1', // labels under things
  textMuted: '#94a3b8', // small marks: tick numbers, step numbers
  // Accents, the same names as the kit's colours: cyan, amber, emerald, pink, indigo, rose.
  cyan: '#22d3ee', amber: '#fbbf24', emerald: '#34d399', pink: '#f472b6', indigo: '#818cf8', rose: '#fb7185',
} as const;

export const CANVAS_STYLE = `## How a Lumina canvas looks
All Lumina canvases share one look, so a child moving between them sees one world. Follow it unless the objective needs otherwise.
- <Panel title caption> holding one <svg> with a viewBox about 680 wide (style width 100%, height auto) whose first shape is a rect filling it with the stage colour ${CANVAS_COLORS.stage}. Do not wrap the picture in your own boxes, borders or extra backgrounds.
- A canvas set in a place (USER 2026-12-17: a garden, a farm, a beach, the snow, a bedroom, a kitchen, space; every preschool canvas, and any story or science world) stands in the kit's Art.Scene: one painted world with lit sky, sun or moon, hills in haze, ground, a little life that moves and a soft vignette, the same in every canvas. Make Art.Scene the svg's first child (it draws the stage rect itself), set its ground to where your things stand, and draw your things inside it. Never paint your own sky gradient, sun, clouds, hills or floor. Give your things depth with the kit's materials: draw a flat shape in its colour, then again with fill Art.fill.shade (light top, dark bottom), Art.fill.sheen on round things, Art.fill.cylinder on pipes, trunks and cans, and a soft Art.Shadow where each thing meets the ground. A dark stage with flat cards stays right for abstract math (a number line, a graph, base ten blocks).
- Every action gets a reply from the world (juice), the same for a right and a wrong try: a tapped thing bounces (Art.Bounce), a bubble pops, a block lands in dust, water splashes, a fed friend shows hearts (Art.Burst), with a kit sound. Nothing stays still that would move in life: a balloon floats (Art.Float), a flower sways (Art.Sway).
- Surfaces: cards, trays and shelves ${CANVAS_COLORS.card} with a ${CANVAS_COLORS.line} border (rounded, rx 10-16); a card the child is holding or has picked ${CANVAS_COLORS.cardRaised}; a thing the child can grab has a ${CANVAS_COLORS.lineStrong} border.
- A place where something can go is a dashed outline (${CANVAS_COLORS.line}, strokeDasharray "6 5"), empty until the child fills it.
- Words: ${CANVAS_COLORS.text} for what the child must read, ${CANVAS_COLORS.textSoft} for labels, ${CANVAS_COLORS.textMuted} for small marks. Labels 14px or more, never under 12px.
- Accents for the child's own work (a path walked, a wire, a mark placed): cyan ${CANVAS_COLORS.cyan}, amber ${CANVAS_COLORS.amber}, emerald ${CANVAS_COLORS.emerald}, pink ${CANVAS_COLORS.pink}, indigo ${CANVAS_COLORS.indigo}, rose ${CANVAS_COLORS.rose}. Things in the world keep their natural colours (wood brown, water blue, grass green).
- Objects are emoji at 30px or more, or simple flat shapes. Put each emoji in the kit's Drawn instead of an svg <text>: it shows Lumina's own drawing of that thing when every emoji on the canvas has one. Give a drawn animal 44px or more. Keep a face emoji (a bear's face) out of Drawn when it plays a character; use the kit's Buddy. Use a gradient only for a material that needs it (glass, metal, a glow) and keep them few.
- Build worlds are the exception (USER 2026-11-29): when the child builds or runs a machine, vehicle or place (a train, a crane, an engine, a harbour), draw it with depth and detail so it feels state of the art, still in SVG. Give every solid body a front face plus a lighter top face offset up and to the right (the same offset for the whole picture), shade faces and cylinders with one shared overlay gradient over the flat colour (light at the top, dark at the bottom; a highlight band on a cylinder), and add the parts a child who loves the machine knows are there: bogies with springs and axle boxes, spoked or disc wheels with a rim highlight, handrails, ladders, rivets and panel lines, headlights with a glow, exhaust that drifts. Put a soft shadow under everything that stands on the ground and build the scene in layers (sky, far hills in haze, near ground, track bed with ties and two-tone rails). Define the shared gradients and filters once in <defs>. Detail never carries the answer: a right and a wrong build are drawn with the same care.
- Panel title: a short name for the world ("Circuit Workshop"). Panel caption: one line on how to work the controls ("Tap a sound to hear it. Drag it into a box."), never what to make or how to solve it: the lesson shows the ask above the canvas. No other instruction text, no "Tip:" lines.
- No row of buttons under the picture, no Reset or Clear (the lesson has Start over), and no live readout of the quantity the goal checks. A Test or Launch button inside the picture is welcome when the world must run before the child sees the result.
- Nothing changes colour, shows a tick, turns green or says "Correct" when the goal is met: the lesson's Check does that.
- A character the child helps, feeds, wakes or tells what to do is the kit's Buddy (a bear, dog, cat, bunny, lion or frog with a mood and a move), so the same friends appear in every canvas. Its mood and moves answer what the child did in the world, the same way for a right and a wrong try: a puppy that was told to sleep sleeps.
- For a preschool canvas, things the child moves into places use the kit's useDragDrop, so a near miss lands and a tap-then-tap works; finger drawing uses useDraw with shapeOf; blocks that stack use settleStack. When the child makes something and many builds are right (a bridge, a house, a wall), use useBuild with settleBlocks and judge the build with buildTop: what it does, never one layout.
- Sound comes from the kit: playNote, playDrum and playSound for the world's own sounds, useBeat for a steady beat. Never write an AudioContext.
- A canvas may be worked by voice (useVoiceHeard for how the child used their voice, soft or loud, as the lesson heard each turn; useVoice only to draw the voice as it happens; useHeard for the words said, to make the world answer them). Heard words never meet lumina.goal: a said answer goes to lumina.answer and the tutor judges it. The rest of the screen still works by hand: every word a child can say has a picture to tap, and a loudness canvas draws the child's voice (rings that grow with it) so the child sees they are heard.`;

/**
 * How the standard classroom manipulatives are drawn (USER 2026-11-28). The kit's displays (`displays.ts`) drew these
 * one way in every practice-studio item; a canvas author redrew them differently each time. This is the same
 * convention as prose, so a child who learned ten rods in one canvas reads them in the next. Guidance, never a
 * component: the program draws and moves its own pieces.
 */
export const CANVAS_MANIPULATIVES = `## Standard manipulatives
When the objective uses one of these, draw it this way in every canvas. Draw your own shapes; these are conventions, not components.
- An amount a child counts is drawn as that many things (5 riders are 5 riders), never as a number in a box. A number is written only where the real thing carries one (a price tag, a label on a cup, a clock face).
- Counters: circles of radius 22-26, in rows of five with a wider gap after the fifth. One colour per group: the first group cyan ${CANVAS_COLORS.cyan}, a second group amber ${CANVAS_COLORS.amber}.
- Ten frame: 2 rows of 5 square cells of 44px or more with a ${CANVAS_COLORS.lineStrong} border. Counters fill the top row left to right, then the bottom row.
- Base ten blocks: a one is a small square in emerald ${CANVAS_COLORS.emerald}; a ten is a rod 1 square wide and 10 tall in cyan ${CANVAS_COLORS.cyan} with 9 dark lines marking its squares; a hundred is a 10 by 10 flat in indigo ${CANVAS_COLORS.indigo} with a grid. All three use one square size, so ten ones stand as tall as a rod. Hundreds on the left, then tens, then ones, with ones in rows of five. A piece smaller than 44px gets an unseen larger shape to grab it by.
- Number line: one horizontal line in ${CANVAS_COLORS.text} with a tick at every step and numbers under the ticks. A point is a filled cyan circle on the line. A hop is an arc above the line in an accent colour, drawn when the child makes it.
- Clock: a round face with 60 ticks, every fifth longer, and 1-12 inside the rim. The hour hand is short and thick in ${CANVAS_COLORS.text}; the minute hand is long and thin in cyan. The hour hand sits between two numbers when the minutes are not zero.
- Coins: circles with the coin's name on them and no value (the value is what the child knows). Penny copper #c2743c, nickel ${CANVAS_COLORS.textMuted}, dime ${CANVAS_COLORS.textSoft}, quarter ${CANVAS_COLORS.text}; sizes in the order dime, penny, nickel, quarter. A bill is an emerald rectangle with "$1" on it.
- Array and equal groups: one thing in each cell of a square grid. A group is a dashed outline round its things.
- Bar graph and picture graph: category names beside or under the bars, bars cyan, a scale line with numbers. A picture graph has one line "Key: 🍎 = 2" under it, and half a picture for half the key.
- Fraction of a shape: the whole has a ${CANVAS_COLORS.lineStrong} outline, the cuts are lines in the same colour, a chosen part is filled cyan. Parts are equal unless unequal parts are the lesson.`;

/** A short canvas in the house style. It shows the look and the idioms, not a task to copy. */
export const CANVAS_EXAMPLE = `// Style example only (a jar to fill with counters): copy the look and the idioms, not the task.
function Display({ params, lumina }) {
  const want = Number(params.want) || 4;
  const [inJar, setInJar] = useState([]);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const ids = Array.from({ length: 7 }, (_, i) => 'c' + i);
  useEffect(() => {
    lumina.goal(inJar.length === want);
    lumina.scene({ countersInJar: inJar.length, countersOnTray: ids.length - inJar.length, jarLabel: want });
  }, [inJar]);
  const JAR = { x: 400, y: 60, w: 220, h: 230 };
  const grab = (id, e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ id }); };
  const move = e => { if (drag) { const p = svgPoint(svgRef.current, e); setDrag({ ...drag, x: p.x, y: p.y }); } };
  const drop = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e), id = drag.id, inside = p.x > JAR.x && p.x < JAR.x + JAR.w && p.y > JAR.y && p.y < JAR.y + JAR.h;
    setDrag(null);
    setInJar(j => (inside ? (j.includes(id) ? j : [...j, id]) : j.filter(x => x !== id)));
  };
  const at = id => {
    if (drag && drag.id === id && drag.x !== undefined) return { x: drag.x, y: drag.y };
    const k = inJar.indexOf(id), i = ids.indexOf(id);
    return k >= 0 ? { x: JAR.x + 50 + (k % 3) * 60, y: JAR.y + 190 - Math.floor(k / 3) * 56 } : { x: 70 + (i % 4) * 76, y: 120 + Math.floor(i / 4) * 90 };
  };
  return (
    <Panel title="Strawberry Jar" caption="Drag a strawberry into the jar or back out.">
    <svg ref={svgRef} viewBox="0 0 680 310" onPointerMove={move} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
      <rect width="680" height="310" fill="#0f172a" />
      <rect x="24" y="60" width="300" height="230" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
      <rect id="jar" x={JAR.x} y={JAR.y} width={JAR.w} height={JAR.h} rx="16" fill="none" stroke="#475569" strokeWidth="2.5" strokeDasharray="6 5" />
      <text x={JAR.x + JAR.w / 2} y="44" textAnchor="middle" fontSize="22" fill="#e2e8f0">{want}</text>
      {ids.map(id => { const p = at(id); return (
        <g key={id} id={'counter-' + id} transform={\`translate(\${p.x}, \${p.y})\`} onPointerDown={e => grab(id, e)} onPointerUp={drop} style={{ cursor: 'grab', touchAction: 'none' }}>
          <circle r="26" fill="#334155" stroke="#64748b" strokeWidth="2" />
          <text y="2" textAnchor="middle" dominantBaseline="middle" fontSize="30">🍓</text>
        </g>); })}
    </svg>
    </Panel>
  );
}`;

/** Advisory notes on a program's look against the guide. Never blocking: a canvas may need what the guide avoids. */
export function styleNotes(source: string): string[] {
  const notes: string[] = [];
  if (/<Readout\b/.test(source)) notes.push('it shows a live Readout: a readout of the quantity the goal checks lets the child wiggle until it matches; keep it only if the relation is the lesson, and hide it on later problems');
  const buttons = (source.match(/<Button\b/g) ?? []).length;
  if (buttons > 1) notes.push(`it has ${buttons} kit Buttons: keep only a Test or Launch the world needs; the lesson has Start over, and the child acts on the picture itself`);
  const gradients = (source.match(/<(linear|radial)Gradient\b/g) ?? []).length;
  if (gradients > 10) notes.push(`it defines ${gradients} gradients: define a few shared overlays (shade, cylinder, glow) in <defs> and reuse them`);
  if (/\bTip:/.test(source)) notes.push('it has a "Tip:" line: at most one short line on how to operate a control');
  if (/(Correct|Well done|Great job|You did it)/i.test(source)) notes.push('it has praise or a verdict in its words: the lesson\'s Check gives the verdict');
  if (/id=["'][A-Za-z]*Sky["']/.test(source) && !/\bArt\.Scene\b/.test(source)) notes.push('it paints its own sky: stand the picture in Art.Scene (place and time), so every canvas shares one sky, one light and one ground');
  if (/\bAudioContext\b/.test(source)) notes.push('it builds its own AudioContext: use the kit\'s playNote, playDrum, playSound or useBeat, so every canvas sounds alike and stays silent where there is no sound device');
  return notes;
}
