function Display({ params, lumina }) {
  // More fish (preschool, age 4): more is how many, not how big or how spread out. Two tanks of fish and a shaker of food.
  // The child drags the shaker to the tank with more fish, or with fewer, and food falls in there; the fish of that tank
  // look up. It works the same for both tanks, and the shaker can be taken to the other.
  // params.tanks: two of { n: 1-5, size: 0.6-1.3, spread: 0.3-1, colour }. params.want: 'more' | 'fewer'.
  // It stands in the kit's Art.Scene (a room by day); food landing in either tank splashes the water.
  const W = 680, H = 460, TX = [174, 506], TW = 300, TOP = 62, BOT = 296;
  const tanks = (Array.isArray(params.tanks) && params.tanks.length === 2 ? params.tanks : [{ n: 4 }, { n: 1 }]);
  const more = tanks[0].n > tanks[1].n ? 0 : 1, want = params.want === 'fewer' ? 1 - more : more;
  const [over, setOver] = useState(-1);
  const [drag, setDrag] = useState(null);
  const [fx, setFx] = useState({ n: 0, x: 0, y: 0, kind: 'splash' }); // juice: every put-down, the same for both tanks
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(over === want); lumina.scene({ leftTank: `${tanks[0].n} ${tanks[0].colour} fish`, rightTank: `${tanks[1].n} ${tanks[1].colour} fish`, foodIn: over < 0 ? 'no tank yet' : over ? 'the right tank' : 'the left tank' }); }, [over]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const to = p.y > 316 ? -1 : p.x < 340 ? 0 : 1; setFx(f => (to < 0 ? { n: f.n + 1, x: 340, y: 430, kind: 'dust' } : { n: f.n + 1, x: TX[to], y: TOP + 22, kind: 'splash' })); setOver(p.y > 316 ? -1 : p.x < 340 ? 0 : 1); };
  const PLACE = { 1: [[0, 0]], 2: [[-1, 0.5], [1, -0.5]], 3: [[-1, 0.6], [0.1, -0.8], [1, 0.5]], 4: [[-1, -0.6], [0.8, -0.8], [-0.6, 0.8], [1, 0.6]], 5: [[-1, -0.7], [0.9, -0.8], [0, 0], [-0.9, 0.8], [1, 0.8]] };
  const COL = { orange: ['#fb923c', '#9a3412'], purple: ['#c084fc', '#6b21a8'], yellow: ['#fde047', '#a16207'], red: ['#f87171', '#991b1b'] };
  const fish = (t, k) => { const f = tanks[t], [x, y] = PLACE[f.n][k], sp = Number(f.spread) || 1, s = Number(f.size) || 1, [c, d] = COL[f.colour] || COL.orange; return <g key={k} style={{ transform: `translate(${x * 92 * sp}px, ${y * 62 * sp}px) scale(${k % 2 ? -s : s}, ${s}) rotate(${over === t ? -24 : 0}deg)`, transition: 'transform .5s ease-out' }}><path d="M -22 0 L -46 -18 Q -40 0 -46 18 Z" fill={c} stroke={Art.line(c)} strokeWidth="3" strokeLinejoin="round" /><path d="M -6 -18 Q 4 -32 16 -17 Z" fill={c} stroke={Art.line(c)} strokeWidth="3" strokeLinejoin="round" /><ellipse rx="31" ry="20" fill={c} stroke={Art.line(c)} strokeWidth="3" /><path d="M -22 -8 Q 0 -20 20 -10" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="5" strokeLinecap="round" /><circle cx="16" cy="-4" r="5.5" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" /><circle cx="17" cy="-4" r="2.8" fill="#1c1917" /></g>; };
  const p = drag || (over < 0 ? { x: 340, y: 396 } : { x: TX[over], y: 46 }), shake = !drag && over >= 0;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="mfWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#276f86" /><stop offset="1" stopColor="#194358" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="room" ground={306} window={false} wall="#f7d7c4">
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={340} y={436} w={130} />
          {[0, 1].map(t => <g key={t}><Art.Shadow x={TX[t]} y={302} w={320} /><rect x={TX[t] - TW / 2} y={TOP + 16} width={TW} height={BOT - TOP - 16} rx="10" fill="url(#mfWater)" /><path d={`M ${TX[t] - TW / 2 + 4} ${BOT - 22} Q ${TX[t]} ${BOT - 38} ${TX[t] + TW / 2 - 4} ${BOT - 22} V ${BOT - 6} H ${TX[t] - TW / 2 + 4} Z`} fill="#f2c9a0" />{[-124, 118].map(x => <path key={x} d={`M ${TX[t] + x} ${BOT - 22} q -14 -34 2 -70 q 16 32 -2 70`} fill="#3aa86c" opacity="0.9" />)}
            <g transform={`translate(${TX[t]} 176)`}>{Array.from({ length: tanks[t].n }, (_, k) => fish(t, k))}</g>
            {shake && over === t && Array.from({ length: 9 }, (_, k) => <circle key={k} cx={TX[t] - 44 + k * 11} cy={96 + (k * 37) % 46} r="4.5" fill="#92400e" />)}
            <rect x={TX[t] - TW / 2} y={TOP} width={TW} height={BOT - TOP} rx="10" fill={Art.fill.glass} opacity="0.35" /><rect x={TX[t] - TW / 2} y={TOP} width={TW} height={BOT - TOP} rx="10" fill="#fff" fillOpacity="0.1" stroke="#cbd5e1" strokeWidth="5" /><rect x={TX[t] - TW / 2 - 6} y={BOT - 4} width={TW + 12} height="12" rx="4" fill="#334155" /><rect x={TX[t] - TW / 2 - 6} y={BOT - 4} width={TW + 12} height="12" rx="4" fill={Art.fill.metal} opacity="0.6" /><path d={`M ${TX[t] - TW / 2 + 14} 94 V 210`} stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.6" /></g>)}
        </g>
        {[0, 1].map(t => <rect key={t} id={'tank-' + t} x={TX[t] - 8} y="168" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        <g id="food" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) rotate(${shake ? 168 : 0}deg) scale(${shake ? 0.72 : 1})`, transition: drag ? 'none' : 'transform .35s ease-out' }}><rect x="-48" y="-50" width="96" height="100" fill="transparent" /><rect x="-28" y="-26" width="56" height="66" rx="9" fill="#34d399" stroke="#6effca" strokeWidth="4" /><rect x="-28" y="-26" width="56" height="66" rx="9" fill={Art.fill.cylinder} /><rect x="-32" y="-44" width="64" height="20" rx="7" fill="#fef3c7" stroke="#ffe26e" strokeWidth="4" />{[-16, 0, 16].map(x => <circle key={x} cx={x} cy="-34" r="3" fill="#065f46" />)}<g transform="translate(2 10) scale(.5)"><path d="M -22 0 L -46 -18 Q -40 0 -46 18 Z" fill="#fff" /><ellipse rx="31" ry="20" fill="#fff" /><circle cx="16" cy="-4" r="4" fill="#065f46" /></g></g>
        {fx.n > 0 && <Art.Burst x={fx.x} y={fx.y} kind={fx.kind} play={fx.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
