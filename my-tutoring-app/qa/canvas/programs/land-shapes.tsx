// Shape the land (K social studies). The land is seen from the side as a row of columns. A finger on the picture sets
// how high the land is there, and sliding along draws it. Land pressed right down to the bottom lets the water in.
// A white knob on the top of each column shows where to pull.
// params.start: the heights at the start (0 water, 1 low flat land, up to 5). params.make: what to make, any of
//   'mountain' (a top at 4 or 5), 'hill' (a separate top at 2 or 3), 'island' (land with water on both sides), 'island-with-both' (one island that has a mountain and a hill), 'lake' (water
//   with land on both sides), 'one-of-each' (one mountain and one hill, no more), 'wide-lake' (one lake at least three dots wide), 'valley' (land or water between two tops at 4 or 5, down at 2 or less), 'plain' (a flat stretch of low
//   land, five wide or more). params.apart: true wants every one of them in the picture at once (always so).
// Goal: every landform in make is there. Nothing names what the child has made.
function Display({ params, lumina }) {
  const start = (Array.isArray(params.start) ? params.start : [1, 1, 1, 1, 1, 1, 1, 1, 1]).map(Number), N = start.length;
  const make = Array.isArray(params.make) ? params.make : ['hill'];
  const [land, setLand] = useState(start), [down, setDown] = useState(false), [puff, setPuff] = useState(null);
  const svgRef = useRef(null);
  const W = 680, H = 400, CW = (W - 32) / N, U = 58, BASE = 380;
  // Runs of one height, so a flat top is one top.
  const runs = []; land.forEach((h, i) => { const r = runs[runs.length - 1]; if (r && r.h === h) r.n++; else runs.push({ h, i, n: 1 }); });
  const tops = runs.filter((r, k) => r.h > 1 && (k === 0 || runs[k - 1].h < r.h) && (k === runs.length - 1 || runs[k + 1].h < r.h));
  const high = tops.filter(t => t.h >= 4), low = tops.filter(t => t.h === 2 || t.h === 3);
  const wet = []; land.forEach((h, i) => { const r = wet[wet.length - 1], w = h === 0; if (r && r.w === w) r.n++; else wet.push({ w, i, n: 1 }); });
  const inside = r => r.i > 0 && r.i + r.n < N;
  const isles = wet.filter(r => !r.w && inside(r));
  const between = high.length > 1 && land.slice(high[0].i, high[high.length - 1].i + 1).some(h => h <= 2);
  const there = { mountain: high.length > 0, hill: low.length > 0, 'one-of-each': high.length === 1 && low.length === 1, 'wide-lake': wet.filter(r => r.w).length === 1 && wet.some(r => r.w && inside(r) && r.n >= 3), island: isles.length > 0, 'island-with-both': isles.some(r => { const on = t => t.i >= r.i && t.i < r.i + r.n; return high.some(on) && low.some(on); }), lake: wet.some(r => r.w && inside(r)), valley: between, plain: runs.some(r => r.h === 1 && r.n >= 5) };
  const met = make.every(m => there[m]);
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({ landFromLeftToRight: land.map(h => (h === 0 ? 'water' : h === 1 ? 'low' : h <= 3 ? 'middle' : 'high')).join(', ') });
  }, [land, met]);
  const set = (p) => { const i = Math.max(0, Math.min(N - 1, Math.floor((p.x - 16) / CW))), h = Math.max(0, Math.min(5, Math.round((BASE - p.y) / U))); setLand(l => (l[i] === h ? l : l.map((v, k) => (k === i ? h : v)))); return { x: 16 + (i + 0.5) * CW, y: BASE - h * U }; };
  const begin = e => { e.currentTarget.setPointerCapture(e.pointerId); setDown(true); playSound('pop', { loud: 0.4 }); setPuff({ ...set(svgPoint(svgRef.current, e)), k: Date.now() }); };
  const slide = e => { if (down) set(svgPoint(svgRef.current, e)); };
  // The outline runs through the middle of each column, smooth between them.
  const y = h => BASE - h * U - (h === 0 ? -14 : 0), pts = [[0, y(land[0])], ...land.map((h, i) => [16 + (i + 0.5) * CW, y(h)]), [W, y(land[N - 1])]];
  let d = `M ${pts[0][0]} ${pts[0][1]}`; for (let k = 1; k < pts.length; k++) { const [a, b] = pts[k - 1], [c, e] = pts[k], m = (a + c) / 2; d += ` C ${m} ${b} ${m} ${e} ${c} ${e}`; }
  const body = d + ` L ${W} ${H} L 0 ${H} Z`;
  return (
    <Panel title="Make the Land" caption="Pull a white dot up to raise the land, or down to let the water in.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerDown={begin} onPointerMove={slide} onPointerUp={() => setDown(false)} onPointerCancel={() => setDown(false)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none', cursor: 'pointer' }}>
        <Art.Sky w={W} h={H} time="day" /><Art.Defs /><Art.Cloud x={150} y={56} s={0.8} /><Art.Cloud x={520} y={40} s={0.6} />
        <defs><clipPath id="ls-land"><path d={body} /></clipPath></defs>
        <rect x="0" y={BASE - 34} width={W} height={H - BASE + 34} fill="#1d6fb8" /><rect x="0" y={BASE - 34} width={W} height={H - BASE + 34} fill={Art.fill.water} opacity="0.7" /><path d={`M 0 ${BASE - 34} H ${W}`} stroke="#bae6fd" strokeWidth="2" />
        <path d={body} fill="#3f8f4a" /><g clipPath="url(#ls-land)">
          <rect x="0" y={BASE - 3.4 * U} width={W} height={H} fill="#3f8f4a" /><rect x="0" y="0" width={W} height={BASE - 3.4 * U} fill="#8b95a8" /><rect x="0" y="0" width={W} height={BASE - 4.5 * U} fill="#f1f5f9" />
          <rect x="0" y={BASE - 3.4 * U - 6} width={W} height="14" fill="#6f7f78" opacity="0.7" /></g>
        <path d={body} fill={Art.fill.shade} opacity="0.7" /><path d={d} fill="none" stroke="#d9f99d" strokeOpacity="0.7" strokeWidth="2.5" />
        {puff && <Art.Burst x={puff.x} y={puff.y} kind={puff.y >= BASE ? 'splash' : 'dust'} play={puff.k} size={0.8} />}
        {land.map((_, i) => [0, 1, 2, 3, 4, 5].map(h => <rect key={i + '-' + h} id={`at-${i + 1}-${h}`} x={16 + i * CW + 4} y={BASE - h * U - 25} width={CW - 8} height="50" fill="transparent" style={{ cursor: 'grab' }} />))}
        {land.map((h, i) => <g key={'k' + i} id={'knob-' + (i + 1)} transform={`translate(${16 + (i + 0.5) * CW}, ${Math.min(y(h), BASE - 8)})`} style={{ cursor: 'grab' }}><circle r="26" fill="transparent" /><circle r="12" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" /><path d="M -4 -3 L 0 -7 L 4 -3 M -4 3 L 0 7 L 4 3" fill="none" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></g>)}
      </svg>
    </Panel>
  );
}
