function Display({ params, lumina }) {
  // Fence the sheep (preschool, age 4): inside and outside, drawn with a finger. Sheep stand in a field and a wolf is
  // about. The child draws one fence round the sheep, with the wolf left out. A fence may be drawn in pieces when each
  // piece starts near the end of the last; a line that starts somewhere else starts a new fence and the old one goes.
  // The kit's useDraw (the strokes) and encloses (what is inside), on the kit's Art.Scene lawn; each finished line
  // kicks up dust where it ends and the animals give a little hop, the same for any line.
  // Until the first touch, a finger draws a small round fence in the emptiest part of the field: it shows how a fence is
  // made, never which animal goes inside. The wolf's coat is dark, so it cannot be taken for a sheep.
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

  // posts along a line, one every 34 or so, the far ones first so the near ones stand in front
  const postsOf = pts => { const out = []; let run = 34; pts.forEach((p, i) => { if (i) run += gap(p, pts[i - 1]); if (run >= 34) { out.push(p); run = 0; } }); return out.sort((a, b) => a.y - b.y); };
  const post = (p, key, more) => <g key={key}><ellipse cx={p.x + 5} cy={p.y + 14} rx="11" ry="4" fill="#020617" opacity="0.45" /><rect x={p.x - 6} y={p.y - 24} width="12" height="38" rx="4" fill="#b0703a" /><rect x={p.x - 6} y={p.y - 24} width="12" height="38" rx="4" fill={Art.fill.cylinder} stroke="#ffc58a" strokeWidth="1.6" />{more}</g>;
  const rails = (d, more) => [-13, 0].map(dy => <g key={dy} transform={`translate(0 ${dy})`} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#6b3a14" strokeWidth="9" {...more} /><path d={d} stroke="#e0a866" strokeWidth="5" {...more} /></g>);
  const line = closed ? [...fence, fence[0]] : fence, d = line.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  // the finger that shows how: a small loop where the field is emptiest
  const all = [...sheep, ...others], room = p => Math.min(...all.map(a => Math.hypot(a.x - p.x, (a.y - p.y) * 1.2)));
  const spot = [[90, 370], [330, 370], [590, 370], [80, 150], [330, 150], [600, 150], [600, 235]].map(([x, y]) => ({ x, y })).reduce((a, b) => (room(b) > room(a) + 1 ? b : a));
  const loop = Array.from({ length: 25 }, (_, i) => { const t = -Math.PI / 2 - (i / 24) * Math.PI * 2; return { x: spot.x + 54 * Math.cos(t), y: spot.y + 36 * Math.sin(t) }; }), loopD = loop.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const showHow = () => <g opacity="0.9">
    {rails(loopD, { pathLength: 1, strokeDasharray: '1 1.2', strokeDashoffset: 0.35, children: <animate attributeName="stroke-dashoffset" values="1;0;0" keyTimes="0;0.7;1" dur="5s" repeatCount="indefinite" /> })}
    {loop.slice(0, 24).filter((_, i) => i % 3 === 0).map((p, i) => ({ p, at: i / 8 })).sort((a, b) => a.p.y - b.p.y).map(({ p, at }) => <g key={at} opacity={at <= 0.65 ? 1 : 0}>{at > 0 && <animate attributeName="opacity" values="0;1" keyTimes={`0;${(at * 0.7).toFixed(3)}`} calcMode="discrete" dur="5s" repeatCount="indefinite" />}{post(p, 'p')}</g>)}
    <g><animateMotion path={loopD} keyPoints="0;1;1" keyTimes="0;0.7;1" calcMode="linear" dur="5s" repeatCount="indefinite" /><Drawn thing="hand-down" x={15} y={-42} textAnchor="middle" dominantBaseline="central" fontSize="80">{'👇'}</Drawn></g>
  </g>;

  const COAT = { wolf: { filter: 'brightness(0.5) sepia(0.25) hue-rotate(185deg) saturate(1.5) drop-shadow(0 0 1.5px #c7d2fe) drop-shadow(0 0 3px rgba(165,180,252,0.7))' } };
  const animal = (who, a, i) => <g key={who + i} transform={`translate(${a.x} ${a.y})`}><Art.Shadow x={0} y={47} w={104} h={10} /><Art.Bounce play={lines} kind="hop"><Drawn style={COAT[who]} textAnchor="middle" dominantBaseline="central" fontSize="104">{{ sheep: '🐑', wolf: '🐺', fox: '🦊' }[who]}</Drawn></Art.Bounce></g>;
  const herd = [...others.map((o, i) => [o.who, o, i]), ...sheep.map((s, i) => ['sheep', s, i])].sort((a, b) => a[1].y - b[1].y);
  // grass and flowers only where no animal stands
  const clear = ([x, y]) => all.every(a => Math.abs(a.x - x) > 74 || Math.abs(a.y + 10 - y) > 66);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...draw.svg} id="field" style={{ ...draw.svg.style, width: '100%', height: 'auto', display: 'block', userSelect: 'none', cursor: 'pointer' }}>
        <Art.Scene w={W} h={H} place="lawn" life={false} decor={false}>
        <rect id="field" width={W} height={H} fill={params.field || '#93cf70'} opacity="0.22" />
        <g style={{ pointerEvents: 'none' }}>
          {[[40, 70], [190, 52], [330, 60], [470, 56], [612, 90], [40, 215], [636, 250], [560, 420], [420, 428], [250, 424], [60, 420], [330, 250]].filter(clear).map(([x, y], i) => <Art.Grass key={i} x={x - 28} y={y} w={56} seed={i + 2} />)}
          {[[24, 130, '#ffffff', 'daisy'], [655, 172, '#fde047', 'tulip'], [648, 432, '#f472b6', 'daisy'], [160, 438, '#ffffff', 'daisy'], [404, 48, '#f472b6', 'daisy']].filter(clear).map(([x, y, c, k]) => <Art.Flower key={x} x={x} y={y} s={0.62} color={c} kind={k} />)}
          {herd.map(([who, a, i]) => animal(who, a, i))}
          {!st.length && showHow()}
          {fence.length > 0 && <g>{rails(d)}{postsOf(fence).map((p, i) => post(p, i))}</g>}
          {fence.length > 0 && <Art.Burst x={st[st.length - 1][st[st.length - 1].length - 1].x} y={st[st.length - 1][st[st.length - 1].length - 1].y} kind="dust" play={lines} />}
        </g>
        </Art.Scene>
      </svg>
    </Panel>
  );
}
