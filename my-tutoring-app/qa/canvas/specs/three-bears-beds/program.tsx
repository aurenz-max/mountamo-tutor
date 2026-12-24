function Display({ params, lumina }) {
  // Three bears, three beds (preschool, age 4): small, middle and big. Three beds and one to three sleepy bears. The child
  // drags a bear to a bed. Any bear gets into any bed: too big a bear hangs over the sides, too small a one is lost in the
  // pillow. A bear put in a full bed sends the other back to the rug.
  // params.bears: 1-3 of 'small' | 'middle' | 'big', as they stand on the rug. params.beds: the three sizes, left to right.
  // params.covers: three colours, left to right. It stands in the kit's Art.Scene (a bedroom at night); every drop puffs
  // dust and squashes the bear, wherever it lands.
  const W = 680, H = 460, BASE = 276;
  const K = { big: 0.86, middle: 0.62, small: 0.42 }, FONT = { big: 122, middle: 88, small: 60 };
  const three = (v, d) => (Array.isArray(v) && v.length === 3 ? v : d);
  const beds = three(params.beds, ['small', 'middle', 'big']), covers = three(params.covers, ['#60a5fa', '#f472b6', '#fbbf24']);
  const bears = (Array.isArray(params.bears) && params.bears.length ? params.bears : ['big']).slice(0, 3);
  const BX = (() => { let x = 34; const gap = (W - 68 - beds.reduce((a, b) => a + 296 * K[b], 0)) / 2; return beds.map(b => { const c = x + 148 * K[b]; x += 296 * K[b] + gap; return c; }); })();
  const home = i => ({ x: W / 2 + (i - (bears.length - 1) / 2) * 160, y: 430 - FONT[bears[i]] * 0.5 });
  const [at, setAt] = useState(() => bears.map(() => -1));
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState({ n: 0, x: 0, y: 0, i: -1 });
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(bears.every((s, i) => at[i] >= 0 && beds[at[i]] === s));
    lumina.scene({ bedsLeftToRight: beds, bears: bears.map((s, i) => `the ${s} bear is ${at[i] < 0 ? 'on the rug' : `in the ${beds[at[i]]} bed`}`) });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), i = drag.i;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const off = k => Math.max(0, Math.abs(p.x - BX[k]) - 148 * K[beds[k]]), b = p.y > 312 ? -1 : [0, 1, 2].reduce((a, k) => (off(k) < off(a) ? k : a), 0);
    setLand(l => ({ n: l.n + 1, x: p.x, y: p.y, i }));
    setAt(a => a.map((x, j) => (j === i ? b : x === b ? -1 : x)));
  };

  const bear = i => {
    const held = drag && drag.i === i, b = at[i], f = FONT[bears[i]];
    const p = held ? drag : b >= 0 ? { x: BX[b], y: BASE - 82 * K[beds[b]] - f * 0.2 } : home(i);
    return <g key={i} id={'bear-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.06 : 1})`, transition: held ? 'none' : 'transform .35s ease-out' }}>
      <circle r={Math.max(42, f * 0.52)} fill="transparent" />{!held && b < 0 && <ellipse cy={f * 0.49} rx={f * 0.46} ry={f * 0.08} fill="#000" opacity="0.25" />}
      <Art.Bounce play={land.i === i ? land.n : 0} kind="squash"><Drawn textAnchor="middle" dominantBaseline="central" fontSize={f} style={{ pointerEvents: 'none' }}>🧸</Drawn></Art.Bounce>
    </g>;
  };
  const free = bears.map((_, i) => i).filter(i => at[i] < 0 || (drag && drag.i === i)).sort((a, b) => (drag && drag.i === a ? 1 : 0) - (drag && drag.i === b ? 1 : 0));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="tbShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
        </defs>
        <Art.Scene w={W} h={H} place="bedroom" ground={244} window={false} wall="#a26d3c">
        <g style={{ pointerEvents: 'none' }}>
          {/* a log cabin wall */}
          {Array.from({ length: 6 }, (_, i) => <g key={i}><rect y={i * 40 + 4} width={W} height="36" rx="14" fill="#fff" opacity="0.07" /><path d={`M 0 ${i * 40 + 42} H ${W}`} stroke="#4a2c12" strokeOpacity="0.5" strokeWidth="4" /></g>)}
          <Art.Glow x={W / 2} y={30} r={260} color="#fde68a" />
          <ellipse cx="340" cy="412" rx="286" ry="40" fill="#782323" stroke="#fecaca" strokeWidth="2.5" /><ellipse cx="340" cy="412" rx="266" ry="32" fill="none" stroke="#e11d48" strokeWidth="4" strokeDasharray="12 9" />
        </g>
        {beds.map((b, i) => <g key={b} transform={`translate(${BX[i]} ${BASE}) scale(${K[b]})`} style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={0} y={22} w={330} />
          <path d="M -136 18 V -176 Q -136 -216 -96 -216 Q 0 -250 96 -216 Q 136 -216 136 -176 V 18 Z" fill="#e0a868" stroke="#ffbb6e" strokeWidth="5" /><path d="M -136 18 V -176 Q -136 -216 -96 -216 Q 0 -250 96 -216 Q 136 -216 136 -176 V 18 Z" fill="url(#tbShade)" />
          <path d="M 0 -186 C -10 -198 -26 -200 -26 -212 C -24 -226 -6 -226 0 -214 C 6 -226 24 -226 26 -212 C 26 -200 10 -198 0 -186 Z" fill="#b45309" />
          <rect x="-116" y="-120" width="232" height="90" rx="10" fill="#f8fafc" /><path d="M -82 -94 Q -92 -150 -54 -148 Q 0 -156 54 -148 Q 92 -150 82 -94 Z" fill="#fff" stroke="#cbd5e1" strokeWidth="3" />
        </g>)}
        {bears.map((_, i) => i).filter(i => at[i] >= 0 && !(drag && drag.i === i)).map(bear)}
        {beds.map((b, i) => <g key={b} id={'bed-' + b} transform={`translate(${BX[i]} ${BASE}) scale(${K[b]})`} style={{ pointerEvents: 'none' }}>
          <path d="M -124 -78 Q 0 -98 124 -78 V -8 H -124 Z" fill={covers[i]} /><path d="M -124 -78 Q 0 -98 124 -78 V -8 H -124 Z" fill="url(#tbShade)" /><path d="M -124 -74 Q 0 -94 124 -74" fill="none" stroke="#fff" strokeWidth="14" />{[-80, -27, 27, 80].map(x => <circle key={x} cx={x} cy="-38" r="9" fill="#fff" opacity="0.6" />)}
          <rect x="-144" y="-14" width="288" height="34" rx="7" fill="#e0a868" stroke="#ffbb6e" strokeWidth="5" />{[-1, 1].map(s => <circle key={s} cx={s * 136} cy="-18" r="13" fill="#f0c48a" stroke="#ffc06e" strokeWidth="4" />)}
        </g>)}
        {free.map(bear)}
        <Art.Burst x={land.x} y={land.y + 30} kind="dust" play={land.n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
