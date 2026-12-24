function Display({ params, lumina }) {
  // Draw a Face (preschool, age 4): drawing a person, the way four-year-olds start: a round head, two eyes, a mouth.
  // A friend's body stands on the paper with no head (or a head with no face yet); the child draws the missing part with
  // a finger. Whatever is drawn stays as drawn. A round line that closes, dots placed inside it, and a mouth below the
  // eyes: drawing with a plan, and the parts of a face. The kit's useDraw, shapeOf and encloses read the marks.
  // params.given: what is drawn already: 'body' | 'head' | 'eyes'. params.want: what makes the picture finished:
  // 'head' | 'eyes' | 'mouth' | 'face'. params.crayon: the crayon colour.
  // The paper lies on the kit's Art.Scene table; every finished mark puffs a little crayon dust where it ends.
  const W = 680, H = 450, HC = { x: 340, y: 160 }, HR = 92, NECK = 262;
  const given = ['body', 'head', 'eyes'].includes(params.given) ? params.given : 'body';
  const want = ['head', 'eyes', 'mouth', 'face'].includes(params.want) ? params.want : 'head';
  const crayon = params.crayon || '#1d4ed8';
  const svgRef = useRef(null);
  const draw = useDraw({ svgRef, max: 16 });
  const done = draw.strokes.filter((s, i) => !(draw.drawing && i === draw.strokes.length - 1));
  const marks = done.map((s, i) => ({ s, m: shapeOf(s), i }));
  // The head: the drawn one if a head was given, else the child's biggest round closed line above the neck.
  const drawnHead = marks.filter(({ m }) => (m.kind === 'circle' || (m.closed && m.kind !== 'dot')) && m.box.w >= 90 && m.box.h >= 80 && m.center.y < NECK && Math.abs(m.center.x - HC.x) < 120)
    .sort((a, b) => b.m.box.w * b.m.box.h - a.m.box.w * a.m.box.h)[0] || null;
  const hasHead = given !== 'body' || !!drawnHead;
  const inHead = p => (given !== 'body' ? Math.hypot(p.x - HC.x, p.y - HC.y) < HR - 6 : drawnHead ? encloses(drawnHead.s, p) : false);
  const hc = given !== 'body' ? HC : drawnHead ? drawnHead.m.center : HC;
  const rest = marks.filter(x => !drawnHead || x.i !== drawnHead.i);
  const eyes = given === 'eyes' ? 2 : rest.filter(({ m }) => (m.kind === 'dot' || (m.box.w < 34 && m.box.h < 34)) && inHead(m.center) && m.center.y <= hc.y + 8).length;
  const eyeY = given === 'eyes' ? HC.y - 22 : hc.y - 10;
  const mouth = rest.some(({ m }) => m.kind !== 'dot' && m.box.w >= 28 && m.box.w > m.box.h && inHead(m.center) && m.center.y > eyeY + 18);
  const met = want === 'head' ? !!drawnHead : want === 'eyes' ? eyes === 2 : want === 'mouth' ? mouth : !!drawnHead && eyes === 2 && mouth;
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      crayon: { '#1d4ed8': 'blue', '#16a34a': 'green', '#dc2626': 'red', '#7c3aed': 'purple' }[crayon] || 'a crayon',
      onThePaper: given === 'body' ? 'a body with no head' : given === 'head' ? 'a body and a round head with no face' : 'a body and a head with two eyes and no mouth',
      head: given !== 'body' ? 'drawn already' : drawnHead ? 'the child drew a round head' : 'none yet',
      eyesInTheHead: given === 'eyes' ? 'two, drawn already' : eyes,
      mouthBelowTheEyes: mouth ? 'yes' : 'no',
      otherMarks: Math.max(0, rest.length - (given === 'eyes' ? 0 : eyes) - (mouth ? 1 : 0)),
    });
  }, [done.length, draw.drawing]);

  return (
    <Panel title="Draw a Friend" caption="Draw with one finger.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...draw.svg} style={{ ...draw.svg.style, width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="table">
        <rect x="14" y="18" width={W - 20} height={H - 20} rx="12" fill="#000" opacity="0.3" filter={Art.filter.soft} style={{ pointerEvents: 'none' }} />
        <rect id="paper" x="10" y="10" width={W - 20} height={H - 20} rx="12" fill="#fffbeb" stroke="#e7e5e4" strokeWidth="3" />
        <rect x="10" y="10" width={W - 20} height={H - 20} rx="12" fill="url(#dfLight)" style={{ pointerEvents: 'none' }} />
        <defs><radialGradient id="dfLight" cx="0.3" cy="0.2" r="0.9"><stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="1" stopColor="#d6b98c" stopOpacity="0.18" /></radialGradient></defs>
        <g style={{ pointerEvents: 'none' }} fill="none" stroke="#57534e" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M 340 ${NECK} V 274 M 290 274 H 390 L 400 370 H 280 Z M 290 286 L 230 340 M 390 286 L 450 340 M 310 370 V 425 M 370 370 V 425`} fill="#fde68a" />
          {given !== 'body' && <circle cx={HC.x} cy={HC.y} r={HR} fill="#fef3c7" />}
          {given === 'eyes' && [-30, 30].map(dx => <circle key={dx} cx={HC.x + dx} cy={HC.y - 22} r="7" fill="#57534e" />)}
        </g>
        <Art.Shadow x={596} y={400} w={90} /><g transform="translate(590 380) rotate(-35)" style={{ pointerEvents: 'none' }}><rect x="-14" y="-60" width="28" height="100" rx="5" fill={crayon} stroke={Art.line(crayon)} strokeWidth="3" /><rect x="-14" y="-60" width="28" height="100" rx="5" fill={Art.fill.cylinder} /><path d="M -14 -60 L 0 -88 L 14 -60 Z" fill={crayon} stroke={Art.line(crayon)} strokeWidth="3" /><rect x="-14" y="-30" width="28" height="30" fill="#fff" opacity="0.35" /></g>
        <g style={{ pointerEvents: 'none' }} fill="none" stroke={crayon} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
          {draw.strokes.map((s, i) => (s.length < 3 ? <circle key={i} cx={s[0].x} cy={s[0].y} r="9" fill={crayon} /> : <path key={i} d={draw.path(s)} />))}
        </g>
        {done.length > 0 && (() => { const last = done[done.length - 1], e = last[last.length - 1]; return <Art.Burst x={e.x} y={e.y} kind="dust" color={crayon} play={done.length} size={0.5} />; })()}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
