function Display({ params, lumina }) {
  // Open the Curtains (preschool, age 3): the third rung of the mouse ladder, press, hold and move. A friend hides
  // behind a curtain in a window. The child presses anywhere on the curtain and, keeping the finger down, pulls it open.
  // The curtain only slides one way along its rail, so there is nothing to aim: holding on while moving is the whole
  // job. Let go half way and the curtain stays there, ready to be pulled again. The kit's Buddy and playSound.
  // params.curtains: ['right'] | ['left'] | ['up'] | ['left', 'right'], the way each curtain opens (a pair parts in
  // the middle). params.w, params.h: the window's size, which is how far the child pulls. params.friend: a Buddy kind.
  // It stands in the kit's Art.Scene (a room by day, with the canvas's own window); each let-go puffs dust at the curtain's edge.
  const W = 680, H = 440;
  const ways = (Array.isArray(params.curtains) && params.curtains.length ? params.curtains : ['right']).filter(w => ['left', 'right', 'up'].includes(w)).slice(0, 2);
  const pair = ways.length === 2;
  const ww = Math.max(180, Math.min(460, Number(params.w) || 240)), wh = Math.max(200, Math.min(300, Number(params.h) || 260));
  const friend = ['bear', 'dog', 'cat', 'bunny', 'lion', 'frog'].includes(params.friend) ? params.friend : 'bunny';
  const L = (W - ww) / 2, T = 36, R = L + ww, B = T + wh;
  const travel = way => (way === 'up' ? wh : pair ? ww / 2 : ww);
  const [off, setOff] = useState(() => ways.map(() => 0));
  const [drag, setDrag] = useState(null); // { i, finger, x0, y0, o0 }
  const [pulls, setPulls] = useState(0);
  const [lastI, setLastI] = useState(0);
  const svgRef = useRef(null);
  const OPEN = 0.85;
  const open = ways.map((w, i) => off[i] >= travel(w) * OPEN);
  const allOpen = open.every(Boolean);

  useEffect(() => {
    lumina.goal(allOpen);
    lumina.scene({ curtains: ways.map((w, i) => `${pair ? (w === 'left' ? 'left curtain' : 'right curtain') : 'curtain'} ${open[i] ? 'open' : Math.round(off[i] / travel(w) * 100) + '% open'}`), pullTo: ways.map(w => (w === 'up' ? 'up' : w)), windowSize: ww >= 380 ? 'big' : 'small', friendBehind: allOpen ? friend : 'someone', pullsSoFar: pulls, pullingNow: drag ? 'yes' : 'no' });
  }, [off, !!drag]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => {
    if (drag || open[i]) return;
    e.preventDefault(); e.stopPropagation();
    try { svgRef.current.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ }
    const p = point(e);
    setDrag({ i, finger: e.pointerId, x0: p.x, y0: p.y, o0: off[i] });
  };
  const onMove = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), w = ways[drag.i];
    const d = w === 'right' ? p.x - drag.x0 : w === 'left' ? drag.x0 - p.x : drag.y0 - p.y;
    const o = Math.max(0, Math.min(travel(w), drag.o0 + d));
    setOff(a => a.map((v, k) => (k === drag.i ? o : v)));
  };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const i = drag.i, w = ways[i];
    setDrag(null); setPulls(n => n + 1); setLastI(i);
    if (off[i] >= travel(w) * OPEN) { setOff(a => a.map((v, k) => (k === i ? travel(w) : v))); playSound('whoosh', { loud: 0.4 }); }
  };

  // A curtain gathers towards the side it opens to; what is left of it is drawn in folds.
  const rect = (w, i) => {
    const o = off[i] * 0.86;
    if (w === 'up') return { x: L, y: T, w: ww, h: Math.max(26, wh - o) };
    if (pair) return w === 'left' ? { x: L, y: T, w: Math.max(26, ww / 2 - o), h: wh } : { x: L + ww / 2 + Math.min(o, ww / 2 - 26), y: T, w: Math.max(26, ww / 2 - o), h: wh };
    return w === 'right' ? { x: L + Math.min(o, ww - 26), y: T, w: Math.max(26, ww - o), h: wh } : { x: L, y: T, w: Math.max(26, ww - o), h: wh };
  };
  const ringAt = (w, r) => (w === 'up' ? { x: r.x + r.w / 2, y: r.y + r.h - 18 } : (w === 'right' ? { x: r.x + 18, y: r.y + r.h / 2 } : { x: r.x + r.w - 18, y: r.y + r.h / 2 }));
  const CLOTH = ['#ef4444', '#991b1b'];

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><clipPath id="otcWin"><rect x={L} y={T} width={ww} height={wh} /></clipPath></defs>
        <Art.Scene w={W} h={H} place="room" ground={384} window={false}>
        <g style={{ pointerEvents: 'none' }}>
          <rect x={L - 14} y={T - 14} width={ww + 28} height={wh + 28} rx="10" fill="#92400e" /><rect x={L - 14} y={T - 14} width={ww + 28} height={wh + 28} rx="10" fill={Art.fill.wood} />
          <g clipPath="url(#otcWin)">
            <Art.Sky w={W} h={H} time="day" />
            <Art.Cloud x={L + 50} y={T + 50} s={0.6} />
            <circle cx={R - 40} cy={T + 40} r="22" fill="#fde047" /><circle cx={R - 40} cy={T + 40} r="22" fill={Art.fill.sheen} />
            <Art.Hills y={B - 70} w={W} h={H} color="#a7f3d0" amp={18} n={3} />
            <rect x={L} y={B - 40} width={ww} height="40" fill="#86efac" />
            <rect x={L} y={B - 40} width={ww} height="4" fill="#bbf7d0" />
            <Buddy id="friend" kind={friend} x={(L + R) / 2} y={B - 8} size={Math.min(1, wh / 230)} mood={allOpen ? 'happy' : 'calm'} act={allOpen ? 'wave' : null} actKey={allOpen ? 1 : 0} />
          </g>
          <rect x={L - 20} y={B + 8} width={ww + 40} height="16" rx="6" fill="#78350f" /><rect x={L - 20} y={B + 8} width={ww + 40} height="16" rx="6" fill={Art.fill.wood} />
          {ways[0] !== 'up' && <g><rect x={L - 24} y={T - 26} width={ww + 48} height="10" rx="5" fill="#57534e" /><rect x={L - 24} y={T - 26} width={ww + 48} height="10" rx="5" fill={Art.fill.metal} /></g>}
        </g>
        {ways.map((w, i) => {
          const r = rect(w, i), ring = ringAt(w, r), folds = Math.max(2, Math.round((w === 'up' ? r.h : r.w) / 34));
          return <g key={i} id={'curtain-' + i} onPointerDown={e => grab(i, e)} aria-label="curtain" style={{ cursor: open[i] ? 'default' : 'grab', touchAction: 'none' }}>
            <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={CLOTH[0]} stroke={CLOTH[1]} strokeWidth="3" />
            <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={Art.fill.shade} style={{ pointerEvents: 'none' }} />
            {Array.from({ length: folds }, (_, k) => (w === 'up'
              ? <rect key={k} x={r.x} y={r.y + (k + 0.5) * (r.h / folds) - 3} width={r.w} height="6" fill={CLOTH[1]} opacity="0.35" style={{ pointerEvents: 'none' }} />
              : <rect key={k} x={r.x + (k + 0.5) * (r.w / folds) - 4} y={r.y} width="8" height={r.h} fill={CLOTH[1]} opacity="0.35" style={{ pointerEvents: 'none' }} />))}
            {!open[i] && <g id={'ring-' + i} transform={`translate(${ring.x} ${ring.y})`}>
              <circle r="22" fill="#fde047" stroke="#a16207" strokeWidth="5" />
              <circle r="22" fill={Art.fill.sheen} />
              <circle r="9" fill={CLOTH[0]} stroke="#a16207" strokeWidth="3" />
            </g>}
          </g>;
        })}
        {(() => { const r = rect(ways[lastI] || ways[0], lastI), at = ringAt(ways[lastI] || ways[0], r); return <Art.Burst x={at.x} y={at.y} kind="dust" play={pulls} />; })()}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
