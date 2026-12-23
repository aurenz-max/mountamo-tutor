function Display({ params, lumina }) {
  // Crane pull (preschool, age 4): heavy and light on a spring. Three loads hang from springs on a crane and each pulls its
  // spring down by its weight, whatever its size. The child taps one: it bobs on its spring and a worker's flag marks it,
  // the same for every load. Another tap moves the flag.
  // params.loads: three of { pic, weight (1-6), size }, left to right, all weights different; pic 'box' is a plain crate,
  // 'iron' a small iron block, 'sack' a big sack of feathers. params.want: 'heaviest' | 'lightest'.
  // It stands in the kit's Art.Scene (a meadow by day, its ground a dirt work site); a tapped load shakes off a puff of dust.
  const W = 680, H = 460, TOP = 92, X = i => 150 + i * 190;
  const loads = (Array.isArray(params.loads) && params.loads.length === 3 ? params.loads : [{ pic: '🪨', weight: 5 }, { pic: '🍃', weight: 1 }, { pic: '🪶', weight: 2 }]);
  const best = loads.reduce((a, l, i) => ((params.want === 'lightest' ? l.weight < loads[a].weight : l.weight > loads[a].weight) ? i : a), 0);
  const [pick, setPick] = useState(null);
  const [bob, setBob] = useState(0);
  const len = l => 34 + Number(l.weight) * 26;
  const name = l => ({ box: 'a crate', iron: 'a small iron block', sack: 'a big sack of feathers' }[l.pic] || l.pic);

  useEffect(() => { lumina.goal(pick === best); lumina.scene({ loadsFromTheLeft: loads.map((l, i) => ({ load: name(l), springPulledDown: len(l) > 150 ? 'a long way' : len(l) > 95 ? 'some way' : 'a little' })), flagOn: pick === null ? 'none yet' : `load ${pick + 1} from the left` }); }, [pick]);

  const spring = h => { const n = 9, s = (h - 12) / n; return `M 0 0 V 6 ${Array.from({ length: n }, (_, k) => `L ${k % 2 ? -15 : 15} ${(6 + s * (k + 0.5)).toFixed(1)}`).join(' ')} L 0 ${h - 6} V ${h}`; };
  const pic = l => { const s = Number(l.size) || 1; return l.pic === 'box' ? <g><rect x="-40" y="4" width="80" height="72" rx="5" fill="#d69a55" stroke="#6b3f14" strokeWidth="4" /><rect x="-40" y="4" width="80" height="72" rx="5" fill={Art.fill.shade} /><path d="M -38 22 H 38 M -38 58 H 38 M -30 58 L 30 22" stroke="#6b3f14" strokeWidth="4" /></g>
    : l.pic === 'iron' ? <g><path d="M -22 14 H 22 L 32 56 H -32 Z" fill="url(#cpIron)" stroke="#111827" strokeWidth="3.5" strokeLinejoin="round" /><path d="M -10 14 Q -12 0 0 0 Q 12 0 10 14" fill="none" stroke="#111827" strokeWidth="6" /><path d="M -14 22 L -20 48" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" opacity="0.7" /></g>
    : l.pic === 'sack' ? <g><path d="M -14 10 Q -74 34 -66 92 Q -60 128 0 128 Q 60 128 66 92 Q 74 34 14 10 Z" fill="#f3e3c3" stroke="#92704a" strokeWidth="4" strokeLinejoin="round" /><path d="M -20 10 H 20" stroke="#92704a" strokeWidth="9" strokeLinecap="round" /><Drawn y="76" textAnchor="middle" dominantBaseline="central" fontSize="62">🪶</Drawn></g>
    : <Drawn y={44 * s + 2} textAnchor="middle" dominantBaseline="central" fontSize={84 * s}>{l.pic}</Drawn>; };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <style>{'@keyframes cpBob { 0%,100% { transform: scaleY(1); } 25% { transform: scaleY(1.09); } 50% { transform: scaleY(.95); } 75% { transform: scaleY(1.04); } } .cpBob { animation: cpBob .8s ease-in-out 1; } @media (prefers-reduced-motion: reduce) { .cpBob { animation: none; } }'}</style>
        <defs><linearGradient id="cpYel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fde047" /><stop offset="1" stopColor="#eab308" /></linearGradient><linearGradient id="cpIron" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#94a3b8" /><stop offset="1" stopColor="#1f2937" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={392} decor={false} sun={false} clouds={0}>
        <g style={{ pointerEvents: 'none' }}>
          {[[245, 128, 0.6], [628, 150, 0.55]].map(([x, y, sc]) => <Art.Cloud key={x} x={x} y={y} s={sc} />)}{[[230, 250, 66, 120], [300, 210, 54, 160], [470, 236, 70, 134]].map(([x, y, w, h]) => <g key={x} opacity="0.45"><rect x={x} y={y} width={w} height={h} fill="#8fa8c4" />{[0, 1, 2].map(r => [0, 1].map(c => <rect key={r + ',' + c} x={x + 10 + c * (w / 2 - 2)} y={y + 14 + r * 30} width="14" height="16" fill="#e8f2fb" />))}</g>)}
          <path d={`M 0 396 Q 170 384 340 394 T ${W} 390 V ${H} H 0 Z`} fill="#c9a26a" /><path d={`M 0 396 Q 170 384 340 394 T ${W} 390 V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.5" /><path d={`M 0 396 Q 170 384 340 394 T ${W} 390`} fill="none" stroke="#86efac" strokeWidth="5" opacity="0.7" /><path d="M 60 426 h 34 M 220 436 h 50 M 420 424 h 40 M 560 440 h 60" stroke="#a67d45" strokeWidth="6" strokeLinecap="round" />
          {/* the crane: a tower on tracks and a long arm */}
          <path d="M 26 60 H 66 V 386 H 26 Z" fill="none" stroke="#a16207" strokeWidth="13" /><path d="M 26 60 H 66 V 386 H 26 Z" fill="none" stroke="#facc15" strokeWidth="7" />{Array.from({ length: 8 }, (_, k) => <path key={k} d={`M ${k % 2 ? 66 : 26} ${64 + k * 40} L ${k % 2 ? 26 : 66} ${104 + k * 40}`} stroke="#d4a106" strokeWidth="6" />)}<Art.Shadow x={52} y={414} w={120} /><rect x="6" y="386" width="92" height="26" rx="13" fill="#334155" /><rect x="6" y="386" width="92" height="26" rx="13" fill={Art.fill.shade} />{[22, 52, 82].map(x => <circle key={x} cx={x} cy="399" r="8" fill="#94a3b8" />)}
          <path d="M 46 22 L 10 60 M 46 22 L 360 58 M 46 22 L 620 58" stroke="#475569" strokeWidth="4" /><rect x="10" y="56" width="650" height="28" rx="6" fill="url(#cpYel)" stroke="#a16207" strokeWidth="4" /><rect x="10" y="56" width="650" height="28" rx="6" fill={Art.fill.shade} />{Array.from({ length: 13 }, (_, k) => <path key={k} d={`M ${90 + k * 42} 82 l 21 -24 l 21 24`} fill="none" stroke="#a16207" strokeWidth="3" />)}
        </g>
        {loads.map((l, i) => i).sort((a, b) => (a === best ? 0 : 1) - (b === best ? 0 : 1)).map(i => { const h = len(loads[i]); return <g key={i} id={'load-' + i} onClick={() => { setPick(i); setBob(b => b + 1); }} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} ${TOP - 8})`}>
          <rect x="-72" y="0" width="144" height={h + 110} fill="transparent" /><Art.Shadow x={0} y={304} w={92} />
          <g key={pick === i ? 'b' + bob : 's'} className={pick === i ? 'cpBob' : ''} style={{ transformOrigin: '0px 0px' }}><path d={spring(h)} fill="none" stroke="#1e293b" strokeWidth="8" strokeLinejoin="round" /><path d={spring(h)} fill="none" stroke="#cbd5e1" strokeWidth="4" strokeLinejoin="round" /><g transform={`translate(0 ${h})`}><path d="M 0 -4 V 6" stroke="#1e293b" strokeWidth="6" />{pic(loads[i])}</g></g>
          <Art.Burst x={0} y={h + 50} kind="dust" play={pick === i ? bob : null} />
          {pick === i && <g transform="translate(40 26)"><path d="M 0 62 V -6" stroke="#78350f" strokeWidth="6" strokeLinecap="round" /><path d="M 2 -6 L 46 10 L 2 28 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="3" strokeLinejoin="round" /></g>}</g>; })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
