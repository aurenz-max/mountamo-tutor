// Which part does it? (K science). A child, an animal or a plant stands on the stage, and a round place hangs off each part. The
// tray holds jobs: a bell to hear, a ball to kick, water to drink. The child gives each job to the part that does it. A job may
// be done by more than one part (hands and arms both hug). Name stickers work the same way: the part it names is the part it goes on.
// params.figures: 1 or 2 keys of FIGURES. params.parts: which parts hang a place, as 'figure.part'. params.jobs: 2 to 5 keys of JOBS. params.share: true lets a part hold more than one job.
// params.title: the Panel's title. params.say: the job the spoken question is about; params.choices: the parts the ask names;
// params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const W = 680, FH = 352, H = 470, TRAY = 414, R = 35;
  // drawing, its pixel size, height on the stage, x of its left edge when alone, then parts: spoken name, the point on the drawing (0 to 1), where its place hangs.
  const FIGURES = {
    face: { name: 'child', art: ['child', 348, 400], h: 268, y: 60, place: 'room', parts: { eyes: ['eyes', 0.6, 0.38, 174, -30], ears: ['ears', 0.2, 0.43, -178, -20], nose: ['nose', 0.5, 0.49, 182, 58], mouth: ['mouth', 0.48, 0.58, -178, 70] } },
    body: { name: 'child', art: ['child-standing', 137, 400], h: 322, y: 16, place: 'park', parts: { head: ['head', 0.6, 0.07, 120, -108], hand: ['hands', 0.93, 0.62, 128, 40], arm: ['arms', 0.13, 0.47, -126, -28], leg: ['legs', 0.32, 0.75, -128, 72], foot: ['feet', 0.78, 0.96, 128, 134], knee: ['knee', 0.27, 0.77, -128, 92] } },
    eagle: { name: 'eagle', art: ['eagle', 400, 355], h: 216, y: 22, place: 'meadow', parts: { eyes: ['eyes', 0.27, 0.86, -112, 128], wings: ['wings', 0.86, 0.36, 128, 62], feet: ['claws', 0.66, 0.87, 92, 146] } },
    elephant: { name: 'elephant', art: ['elephant', 400, 287], h: 208, y: 96, place: 'meadow', parts: { trunk: ['trunk', 0.15, 0.8, -118, 84], ears: ['ears', 0.5, 0.25, -40, -142], legs: ['legs', 0.86, 0.85, 116, 88] } },
    duck: { name: 'duck', art: ['duck', 400, 352], h: 226, y: 70, place: 'meadow', parts: { feet: ['webbed feet', 0.52, 0.93, 96, 108], bill: ['bill', 0.06, 0.13, -112, 20], wings: ['wings', 0.7, 0.4, 116, -78] } },
    rabbit: { name: 'rabbit', art: ['rabbit', 400, 384], h: 226, y: 92, place: 'meadow', parts: { ears: ['long ears', 0.34, 0.12, 82, -132], legs: ['strong legs', 0.85, 0.8, 110, 58], nose: ['nose', 0.04, 0.52, -116, 58] } },
    giraffe: { name: 'giraffe', art: ['giraffe', 269, 400], h: 296, y: 28, place: 'meadow', parts: { neck: ['long neck', 0.4, 0.27, 104, -92], legs: ['legs', 0.88, 0.86, 116, 82] } },
    owl: { name: 'owl', art: ['owl', 327, 400], h: 272, y: 46, place: 'forest', parts: { eyes: ['big eyes', 0.38, 0.2, 124, -96], claws: ['claws', 0.32, 0.84, -122, 74] } },
    sunflower: { name: 'sunflower', art: ['sunflower', 235, 400], h: 224, y: 14, place: 'soil', parts: { seeds: ['seeds', 0.5, 0.29, -128, -62], stem: ['stem', 0.52, 0.86, -128, 118], roots: ['roots', 0.5, 1.2, 128, 146], leaves: ['leaves', 0.2, 0.72, -126, 34], flower: ['flower', 0.86, 0.17, 122, -72] } },
    seedling: { name: 'little plant', art: ['seedling', 378, 400], h: 210, y: 32, place: 'soil', parts: { roots: ['roots', 0.5, 1.14, 128, 134], stem: ['stem', 0.5, 0.5, -132, 10], leaves: ['leaves', 0.76, 0.12, 128, -74] } },
    tree: { name: 'tree', art: ['tree', 333, 400], h: 224, y: 14, place: 'soil', parts: { roots: ['roots', 0.5, 1.2, 134, 146], stem: ['trunk', 0.5, 0.8, -140, 72], leaves: ['leaves', 0.82, 0.3, 142, -56] } },
  };
  // spoken words, drawing, the parts that do it ('figure.part', or a bare part for any figure). A null drawing is a name sticker.
  const JOBS = {
    hear: ['hear the bell', 'bell', 'ears'], see: ['look at the book', 'open-book', 'eyes'], smell: ['smell the flower', 'rose', 'nose'], eat: ['eat the apple', 'apple', 'mouth'],
    hold: ['hold the cup', 'cup', 'hand'], kick: ['kick the ball', 'soccer-ball', 'foot leg'], hug: ['hug the teddy', 'teddy-bear', 'arm hand'], pedal: ['pedal the bike', 'bike', 'leg foot knee'], shoe: ['walk in the shoe', 'shoe', 'foot leg'], draw: ['draw with a crayon', 'crayon', 'hand'], think: ['think about the puzzle', 'puzzle', 'head'],
    nhead: ['head', null, 'head'], narm: ['arm', null, 'arm'], nknee: ['knee', null, 'knee'], nfoot: ['foot', null, 'foot'], nhand: ['hand', null, 'hand'],
    nroots: ['roots', null, 'roots'], nstem: ['stem', null, 'stem'], nleaves: ['leaves', null, 'leaves'], nflower: ['flower', null, 'flower'], nseeds: ['seeds', null, 'seeds'], tall: ['hold the flower up high', 'sunflower', 'stem'], baby: ['grow into a new sunflower', 'seedling', 'seeds'],
    spotmouse: ['find a tiny mouse far away', 'mouse', 'eyes'], grab: ['grab a fish', 'fish', 'feet claws'], catch: ['grab a mouse', 'mouse', 'feet claws'], fly: ['fly up to the clouds', 'cloud', 'wings'],
    drink: ['drink the water', 'water-drop', 'trunk bill roots'], swim: ['push through the water', 'wave', 'duck.feet'], fox: ['hear the fox coming', 'fox', 'ears'], hop: ['hop over the log', 'log', 'rabbit.legs'], carrot: ['smell out a carrot', 'carrot', 'nose'],
    treetop: ['reach the leaves at the top', 'tree', 'neck'], dark: ['see in the dark night', 'moon', 'eyes'], light: ['catch the sunlight', 'sun', 'leaves'], bee: ['call a bee to visit', 'bee', 'flower'],
  };
  const figs = (Array.isArray(params.figures) ? params.figures : []).filter(f => FIGURES[f]).slice(0, 2), figures = figs.length ? figs : ['face'];
  const all = figures.flatMap(f => Object.keys(FIGURES[f].parts).map(p => f + '.' + p));
  const some = (Array.isArray(params.parts) ? params.parts : []).filter(p => all.includes(p)), parts = some.length >= 2 ? some : all;
  const js = (Array.isArray(params.jobs) ? params.jobs : []).filter(j => JOBS[j]).slice(0, 5), jobs = js.length >= 2 ? js : ['hear', 'smell'];
  const does = (j, p) => JOBS[j][2].split(' ').some(k => k === p || k === p.split('.')[1]);
  const partName = p => FIGURES[p.split('.')[0]].parts[p.split('.')[1]][0];

  const PW = W / figures.length;
  const lay = f => { const g = FIGURES[f], i = figures.indexOf(f), k = figures.length > 1 ? 0.8 : 1, h = g.h * k, w = h * g.art[1] / g.art[2], cx = PW * (i + 0.5); return { k, x: cx - w / 2, y: g.y + (g.h - h) * 0.6, w, h, cx, cy: g.y + (g.h - h) * 0.6 + h / 2 }; };
  const geo = p => { const [f, q] = p.split('.'), l = lay(f), [, px, py, dx, dy] = FIGURES[f].parts[q]; return { px: l.x + px * l.w, py: l.y + py * l.h, x: Math.min(l.cx + PW / 2 - R - 14, Math.max(l.cx - PW / 2 + R + 14, l.cx + dx * (l.k < 1 ? 0.96 : 1))), y: Math.min(FH - R - 4, Math.max(R + 6, l.cy + dy * l.k)) }; };
  const svgRef = useRef(null);
  const ZONES = Object.fromEntries(parts.map(p => { const g = geo(p); return [p.replace('.', '-'), { x: g.x - R, y: g.y - R, w: R * 2, h: R * 2 }]; }));
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 26, onDrop: (j, z) => { if (z) { jobs.forEach(o => { if (o !== j && dnd.at[o] === z && jobs.length <= parts.length && !params.share) dnd.move(o, null); }); playSound('pop', { loud: 0.35 }); } } });
  useEffect(() => { if (dnd.lifted) lumina.say(JOBS[dnd.lifted][0]); }, [dnd.lifted]);
  const at = j => (dnd.dragging && dnd.held === j ? null : (dnd.at[j] || '').replace('-', '.') || null);
  const now = jobs.map(at).join();
  useEffect(() => {
    lumina.goal(jobs.every(j => at(j) && does(j, at(j))));
    lumina.scene({ onTheStage: figures.map(f => FIGURES[f].name), partsWithAPlace: parts.map(p => `the ${FIGURES[p.split('.')[0]].name}'s ${partName(p)}`), jobs: jobs.map(j => (at(j) ? `"${JOBS[j][0]}" is on the ${partName(at(j))}` : `"${JOBS[j][0]}" is on the tray`)) });
  }, [now]);
  useEffect(() => {
    const j = params.say, ch = Array.isArray(params.choices) ? params.choices : [];
    if (!j || !JOBS[j] || ch.length < 2) return;
    const right = ch.filter(c => parts.some(p => partName(p) === c && does(j, p)));
    if (right.length === 1) lumina.answer(right[0], Array.isArray(params.wrong) ? params.wrong : [], ch);
  }, []);

  const pic = (name, x, y, s) => <Drawn thing={name} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">⬜</Drawn>;
  const boxed = ([name, iw, ih], x, y, h) => { const k = Math.min(1.3 / Math.max(iw, ih), 1.1 / Math.sqrt(iw * ih)), F = h / (ih * k); return <Drawn thing={name} x={x + h * iw / ih / 2} y={y + h / 2 - Math.min(0.55 * F - h / 2, 0.15 * F)} fontSize={F} textAnchor="middle" dominantBaseline="middle">⬜</Drawn>; };
  const ground = (f, i) => {
    const pl = FIGURES[f].place, x = i * PW;
    if (pl === 'room') return <g><rect x={x} width={PW} height={FH} fill="#3b3a78" /><circle cx={x + PW / 2} cy="196" r="160" fill="#5b5bb0" opacity="0.5" /></g>;
    if (pl === 'soil') return <g><rect x={x} width={PW} height={FH} fill="#2578c0" /><rect x={x} y="232" width={PW} height={FH - 232} fill="#5b3a22" /><rect x={x} y="226" width={PW} height="14" fill="#3f9a4f" />{f === 'tree' ? <g stroke="#b9804a" strokeWidth="13" fill="none" strokeLinecap="round">{[-1, 1].map(s => <g key={s}><path d={`M ${x + PW / 2 + s * 6} 236 q ${s * 10} 34 ${s * 66} 54`} /><path d={`M ${x + PW / 2 + s * 20} 262 q ${s * 50} 4 ${s * 92} 14`} strokeWidth="7" /><path d={`M ${x + PW / 2 + s * 40} 280 q ${s * 12} 20 ${s * 14} 44`} strokeWidth="6" /></g>)}<path d={`M ${x + PW / 2} 236 q -6 40 4 92`} /></g>
      : <g stroke="#f3d9b1" strokeWidth="5" fill="none" strokeLinecap="round">{[-1, 1].map(s => <g key={s}><path d={`M ${x + PW / 2} 236 q ${s * 4} 40 ${s * 34} 62`} /><path d={`M ${x + PW / 2 + s * 10} 268 q ${s * 34} 6 ${s * 50} 24`} strokeWidth="3.5" /></g>)}<path d={`M ${x + PW / 2} 236 v 76`} /></g>}{[0.14, 0.3, 0.72, 0.9].map((u, k) => <ellipse key={u} cx={x + PW * u} cy={270 + (k % 3) * 24} rx="9" ry="6" fill="#94714f" />)}</g>;
    return <g><rect x={x} width={PW} height={FH} fill={pl === 'forest' ? '#1b2f5e' : '#2578c0'} /><path d={`M ${x} 236 Q ${x + PW * 0.4} 196 ${x + PW} 230 V ${FH} H ${x} Z`} fill="#256b45" /><path d={`M ${x} 268 Q ${x + PW / 2} 254 ${x + PW} 268 V ${FH} H ${x} Z`} fill="#3f9a4f" /><rect x={x} y="250" width={PW} height={FH - 250} fill={Art.fill.shade} opacity="0.35" /></g>;
  };
  const gap = Math.min(124, (W - 40) / jobs.length);
  const job = (j, i) => {
    const p = at(j), stack = p ? jobs.filter(o => at(o) === p).indexOf(j) : 0, g = p ? geo(p) : null, held = dnd.held === j;
    const home = p ? { x: g.x + stack * 14, y: g.y - stack * 8, s: 48 } : { x: W / 2 + (i - (jobs.length - 1) / 2) * gap, y: TRAY, s: 68 }, q = dnd.pos(j, home);
    return <g key={j} {...dnd.item(j)} aria-label={JOBS[j][0]} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y}px)`, transition: held && dnd.dragging ? 'none' : 'transform .3s ease-out' }}>
      <circle r={p ? 32 : 42} fill="#fff" fillOpacity={held ? 0.18 : 0.001} stroke="#fff" strokeOpacity={held ? 0.9 : 0} strokeWidth="2.5" />
      <g style={{ pointerEvents: 'none' }}>{JOBS[j][1] ? pic(JOBS[j][1], 0, 0, home.s) : <g transform={p ? 'scale(.86)' : ''}><rect x="-38" y="-24" width="76" height="48" rx="24" fill="#fbbf24" stroke="#fef3c7" strokeWidth="3" /><text y="7" fontSize="21" fontWeight="800" textAnchor="middle" fill="#1f2937">{JOBS[j][0]}</text></g>}</g></g>;
  };
  return (
    <Panel title={params.title || 'Which Part?'} caption="Drag each picture to a part. Tap a picture or a part to hear it.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />
        <clipPath id="wpClip"><rect x="8" y="4" width={W - 16} height={FH - 4} rx="16" /></clipPath>
        <g clipPath="url(#wpClip)" style={{ pointerEvents: 'none' }}>{figures.map((f, i) => <g key={f}>{ground(f, i)}{boxed(FIGURES[f].art, lay(f).x, lay(f).y, lay(f).h)}</g>)}{figures.length > 1 && <path d={`M ${W / 2} 4 V ${FH}`} stroke="#0f172a" strokeWidth="6" />}</g>
        {parts.map(p => { const g = geo(p), z = p.replace('.', '-'), pr = dnd.zone(z), d = Math.hypot(g.px - g.x, g.py - g.y) || 1, over = dnd.hover === z; return <g key={p}>
          <g style={{ pointerEvents: 'none' }}><path d={`M ${g.x + (g.px - g.x) * R / d} ${g.y + (g.py - g.y) * R / d} L ${g.px} ${g.py}`} stroke="#0f172a" strokeWidth="6" /><path d={`M ${g.x + (g.px - g.x) * R / d} ${g.y + (g.py - g.y) * R / d} L ${g.px} ${g.py}`} stroke="#fff" strokeWidth="3" /><circle cx={g.px} cy={g.py} r="6" fill="#fff" stroke="#0f172a" strokeWidth="2" /></g>
          <circle {...pr} onClick={e => (dnd.picked ? pr.onClick(e) : jobs.every(j => JOBS[j][1]) ? lumina.say(partName(p)) : playSound('pop', { loud: 0.2 }))} cx={g.x} cy={g.y} r={R} fill="#1b2a4c" fillOpacity="0.92" stroke={over ? '#fff' : '#bcd2ff'} strokeWidth={over ? 5 : 3} style={{ cursor: 'pointer' }} /></g>; })}
        <rect x="8" y={TRAY - 50} width={W - 16} height="100" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {jobs.map((j, i) => (dnd.held === j ? null : job(j, i)))}{jobs.map((j, i) => (dnd.held === j ? job(j, i) : null))}
      </svg>
    </Panel>
  );
}
