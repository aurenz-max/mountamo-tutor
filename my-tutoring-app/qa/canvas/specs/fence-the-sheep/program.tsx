function Display({ params, lumina }) {
  // Fence the sheep (preschool, age 4): inside and outside, drawn with a finger. Sheep stand in a field and a wolf is
  // about. The child draws one fence round the sheep, with the wolf left out. A fence may be drawn in pieces when each
  // piece starts near the end of the last; a line that starts somewhere else starts a new fence and the old one goes.
  // The kit's useDraw (the strokes) and encloses (what is inside), on the kit's Art.Scene lawn; each finished line
  // kicks up dust where it ends and the animals give a little hop, the same for any line.
  // params.sheep: 1-3 of { x, y }. params.others: 0-2 of { who: 'wolf' | 'fox', x, y } that stay outside.
  // params.field: the grass colour.
  const W = 680, H = 450, sheep = (Array.isArray(params.sheep) && params.sheep.length ? params.sheep : [{ x: 260, y: 230 }]).slice(0, 3), others = (Array.isArray(params.others) ? params.others : []).slice(0, 2);
  const [lines, setLines] = useState(0);
  const svgRef = useRef(null), draw = useDraw({ svgRef, max: 8 }), JOIN = 76;
  // the fence so far: the last strokes that join end to start
  const st = draw.strokes, gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let from = st.length - 1; while (from > 0 && gap(st[from - 1][st[from - 1].length - 1], st[from][0]) <= JOIN) from--;
  const fence = st.length ? st.slice(from).flat() : [], long = fence.reduce((s, p, i) => s + (i ? gap(p, fence[i - 1]) : 0), 0);
  const closed = !draw.drawing && fence.length > 8 && long > 220 && gap(fence[0], fence[fence.length - 1]) <= JOIN;
  const inside = a => closed && encloses(fence, { x: a.x, y: a.y });
  const sIn = sheep.filter(inside).length, oIn = others.filter(inside);

  useEffect(() => { if (draw.drawing) return; if (st.length) { playDrum('tap'); setLines(k => k + 1); } lumina.goal(closed && sIn === sheep.length && !oIn.length); lumina.scene({ inTheField: `${sheep.length} sheep${others.map(o => ' and a ' + o.who).join('')}`, fence: !st.length ? 'not started' : closed ? 'goes all the way round' : 'has an opening', ...(closed ? { insideTheFence: `${sIn} sheep${oIn.map(o => ' and a ' + o.who).join('')}` } : {}) }); }, [st.length, draw.drawing]);

  // posts along the fence, one every 30 or so
  const posts = []; let run = 30; fence.forEach((p, i) => { if (i) run += gap(p, fence[i - 1]); if (run >= 30) { posts.push(p); run = 0; } });
  const line = closed ? [...fence, fence[0]] : fence, d = line.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const animal = (who, a, i) => <g key={who + i} transform={`translate(${a.x} ${a.y})`}><Art.Shadow x={0} y={30} w={72} /><Art.Bounce play={lines} kind="hop"><Drawn textAnchor="middle" dominantBaseline="central" fontSize="66">{{ sheep: '🐑', wolf: '🐺', fox: '🦊' }[who]}</Drawn></Art.Bounce></g>;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...draw.svg} id="field" style={{ ...draw.svg.style, width: '100%', height: 'auto', display: 'block', userSelect: 'none', cursor: 'pointer' }}>
        <Art.Scene w={W} h={H} place="lawn" life={false}>
        <rect id="field" width={W} height={H} fill={params.field || '#93cf70'} opacity="0.3" />
        <g style={{ pointerEvents: 'none' }}>
          {[[70, 130], [196, 70], [330, 60], [462, 108], [612, 168], [560, 396], [300, 412], [170, 344], [52, 322], [440, 340]].map(([x, y]) => <path key={x} d={`M ${x} ${y} l -6 -13 M ${x} ${y} l 0 -17 M ${x} ${y} l 6 -13`} stroke="#4f9440" strokeWidth="4" strokeLinecap="round" />)}{[[56, 180, '#fff'], [330, 106, '#fde047'], [600, 250, '#f9a8d4'], [236, 396, '#fde047'], [640, 60, '#fff']].map(([x, y, c]) => <g key={x}><circle cx={x} cy={y} r="8" fill={c} /><circle cx={x} cy={y} r="3" fill="#f59e0b" /></g>)}
          {others.map((o, i) => animal(o.who, o, i))}{sheep.map((s, i) => animal('sheep', s, i))}
          {fence.length > 0 && <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#5b3413" strokeWidth="13" /><path d={d} stroke="#e0a868" strokeWidth="7" />{posts.map((p, i) => <g key={i}><path d={`M ${p.x + 4} ${p.y + 16} l 10 -4`} stroke="#000" strokeOpacity="0.18" strokeWidth="10" /><path d={`M ${p.x} ${p.y + 12} V ${p.y - 16}`} stroke="#5b3413" strokeWidth="13" /><path d={`M ${p.x} ${p.y + 11} V ${p.y - 15}`} stroke="#f3d9ae" strokeWidth="7" /></g>)}</g>}
          {fence.length > 0 && <Art.Burst x={st[st.length - 1][st[st.length - 1].length - 1].x} y={st[st.length - 1][st[st.length - 1].length - 1].y} kind="dust" play={lines} />}
        </g>
        </Art.Scene>
      </svg>
    </Panel>
  );
}
