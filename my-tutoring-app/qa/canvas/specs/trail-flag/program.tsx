// The whole is 0 to 1, not the whole line (3.NF.A.2, frac.line-is-the-whole). A trail is a number line from 0 past 1.
// The child first stretches a band with equal gaps from 0 to a post, which says what the whole is, and then plants the
// flag on one of its marks, which says how many parts. So the two ideas are read apart: a band pulled to the last post
// is the line taken for the whole, whatever happens to the flag. The band repeats along the trail wherever it reaches.
// params.top / params.bottom: the fraction; the band has `bottom` gaps. params.end: the last post.
// params.walk: a hiker can walk from 0 to the flag, and a bar over each whole fills as they go.
function Display({ params, lumina }) {
  const top = Number(params.top) || 3, gaps = Number(params.bottom) || 4, end = Number(params.end) || 2;
  const canWalk = !!params.walk;
  const [reach, setReach] = useState(0);      // the post the band is stretched to, 0 while it is slack
  const [mark, setMark] = useState(null);     // the band mark the flag stands on
  const [walked, setWalked] = useState(false);
  const [drag, setDrag] = useState(null);     // { what: 'band' | 'flag', x, y }
  const svgRef = useRef(null);
  const marks = reach ? Math.floor((end * gaps) / reach + 1e-9) : 0;
  const place = mark === null ? null : (mark * reach) / gaps;

  useEffect(() => {
    lumina.goal(mark !== null && mark * reach === top);
    lumina.scene({
      card: `plant the flag at ${top}/${gaps}`, postsOnTrail: `0 to ${end}`, gapsInBand: gaps,
      bandStretchedFrom0ToPost: reach || 'not stretched yet',
      flagStandsAt: place === null ? 'not planted yet' : Number(place.toFixed(3)),
      ...(canWalk ? { hikerWalkedToFlag: walked } : {}),
    });
  }, [reach, mark, walked]);

  // ---------- geometry ----------
  const X0 = 56, UNIT = 568 / end, TRAIL = 262, BAND = 298, SLACK = 52;
  const sx = v => X0 + v * UNIT;
  const bandEnd = drag && drag.what === 'band' ? Math.min(sx(end), Math.max(X0 + 24, drag.x)) : reach ? sx(reach) : X0 + SLACK;
  const HOME = { x: 500, y: 410 };
  const grab = (what, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = svgPoint(svgRef.current, e); setWalked(false); setDrag({ what, x: what === 'band' ? bandEnd : p.x, y: p.y }); };
  const move = e => { if (!drag) return; const p = svgPoint(svgRef.current, e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : d)); };
  const drop = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e), v = (p.x - X0) / UNIT;
    if (drag.what === 'band') { const to = Math.min(end, Math.max(0, Math.round(v))); if (to !== reach) setMark(null); setReach(to); }
    else setMark(p.y < 336 && reach ? Math.min(marks, Math.max(0, Math.round((v * gaps) / reach))) : null);
    setDrag(null);
  };

  // ---------- drawing ----------
  const post = v => (
    <g key={v} id={'post-' + v}>
      <rect x={sx(v) - 24} y="190" width="48" height="74" fill="transparent" />
      <rect x={sx(v) - 5} y="220" width="10" height="42" fill="#8b5a2b" stroke="#3b2410" strokeWidth="1.5" /><rect x={sx(v) - 5} y="220" width="10" height="42" fill="url(#tfRound)" />
      <path d={`M${sx(v) - 22},190 l5,-5 h44 l-5,5 z`} fill="#e0b073" /><path d={`M${sx(v) + 22},190 l5,-5 v34 l-5,5 z`} fill="#6b4118" />
      <rect x={sx(v) - 22} y="190" width="44" height="34" fill="#b98148" stroke="#3b2410" strokeWidth="1.5" />
      <path d={`M${sx(v) - 18},199 h30 M${sx(v) - 10},216 h28`} stroke="#8b5a2b" strokeWidth="1.5" />
      <text x={sx(v)} y="216" textAnchor="middle" fontSize="26" fontWeight="800" fill="#1c1009">{v}</text>
    </g>
  );
  const flag = held => (
    <g>
      <ellipse cx="0" cy="3" rx="11" ry="3.5" fill="#000" opacity={held ? 0 : 0.35} />
      <rect x="-2.5" y="-120" width="5" height="123" rx="2" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
      <path d="M2.5,-118 q14,-6 24,0 t22,1 v26 q-12,5 -22,-1 t-24,0 z" fill="#f472b6" stroke="#831843" strokeWidth="1.5" /><circle cx="0" cy="-122" r="4" fill="#fbbf24" />
    </g>
  );
  const hiker = (
    <g>
      <ellipse cx="0" cy="2" rx="13" ry="3.5" fill="#000" opacity="0.35" />
      <path d="M-2,-22 L-9,0 M0,-22 L7,-1" stroke="#1e3a5f" strokeWidth="6" strokeLinecap="round" /><path d="M-12,1 h7 M5,0 h7" stroke="#3b2410" strokeWidth="5" strokeLinecap="round" />
      <rect x="-17" y="-45" width="11" height="22" rx="4" fill="#b45309" stroke="#451a03" strokeWidth="1.2" />
      <path d="M-7,-46 h11 q4,12 1,25 h-13 q-3,-13 1,-25 z" fill="#22d3ee" stroke="#155e75" strokeWidth="1.2" /><path d="M1,-40 L12,-29" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" /><path d="M13,-38 L15,1" stroke="#a16207" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="0" cy="-54" r="8" fill="#d9a273" /><path d="M-9,-56 a9,9 0 0 1 18,0 l5,1 h-23 z" fill="#a16207" />
    </g>
  );
  // The band: a rope with equal gaps, anchored at 0. While slack it is the same rope, gathered up.
  const rope = (a, b, key, strong) => {
    const g = (b - a) / gaps, sag = Math.min(9, 260 / Math.max(20, g));
    return <g key={key}>{Array.from({ length: gaps }, (_, i) => (a + i * g >= sx(end) - 1 ? null : <path key={i} d={`M${a + i * g},${BAND} q${g / 2},${sag} ${g},0`} fill="none" stroke={strong ? '#fbbf24' : '#b98a2c'} strokeWidth={strong ? 6 : 5} strokeLinecap="round" />))}</g>;
  };
  const laid = reach > 0 && !(drag && drag.what === 'band');
  const bars = canWalk && walked && place !== null;

  return (
    <Panel title="Trail Flags" caption={`Drag the ring to stretch the band to a post. Then drag the flag to a mark.${canWalk ? ' Tap the hiker to walk to the flag.' : ''}`}>
      <svg ref={svgRef} viewBox="0 0 680 440" onPointerMove={move} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="tfSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f172a" /><stop offset="0.6" stopColor="#274472" /><stop offset="1" stopColor="#b97a6a" /></linearGradient>
          <linearGradient id="tfRound" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.4" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.2" /><stop offset="1" stopColor="#000" stopOpacity="0.45" /></linearGradient>
          <linearGradient id="tfGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f6b3f" /><stop offset="1" stopColor="#1c3526" /></linearGradient>
        </defs>
        <rect width="680" height="440" fill="#0f172a" />
        <rect width="680" height="240" fill="url(#tfSky)" />
        {[[30, 20], [150, 34], [330, 16], [478, 30], [610, 18], [655, 44]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill="#e2e8f0" />)}
        <path d="M0,206 L70,140 L118,178 L196,108 L262,170 L330,132 L404,184 L486,116 L556,172 L612,138 L680,186 V250 H0 Z" fill="#2b3f63" />
        <path d="M196,108 l-22,20 14,4 10,-6 12,8 10,-6 z M486,116 l-20,17 13,5 9,-7 13,7 8,-4 z M70,140 l-15,14 12,2 8,-4 12,6 z" fill="#dbe7f3" opacity="0.85" />
        <path d="M0,226 q90,-38 190,-12 q110,-34 220,-2 q130,-34 270,4 V262 H0 Z" fill="#24503f" />
        {[18, 44, 120, 142, 236, 262, 286, 396, 420, 508, 534, 590, 660].map((x, i) => { const s = 0.8 + ((i * 7) % 5) / 9, y = 244 - (i % 3) * 5; return <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><rect x="-2" y="-4" width="4" height="9" fill="#3b2410" /><path d="M0,-40 l11,18 h-6 l9,18 h-28 l9,-18 h-6 z" fill="#173a2c" /><path d="M0,-40 l11,18 h-6 l9,18 h-14 z" fill="#102a20" /></g>; })}
        <rect y="240" width="680" height="200" fill="url(#tfGround)" />
        <path d="M0,252 H680 V277 H0 Z" fill="#a98256" /><path d="M0,252 H680 V258 H0 Z" fill="#cfa877" /><path d="M0,277 H680 v5 H0 Z" fill="#5c4326" />
        {Array.from({ length: 24 }, (_, i) => <ellipse key={i} cx={(i * 83 + 17) % 680} cy={262 + ((i * 5) % 12)} rx="4" ry="1.8" fill="#8a6740" />)}
        {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${(i * 131 + 22) % 680},${330 + ((i * 37) % 92)} l-3,-9 m3,9 l1,-11 m-1,11 l5,-8`} stroke="#5f9160" strokeWidth="2" strokeLinecap="round" />)}

        {bars ? Array.from({ length: end }, (_, v) => {
          const part = Math.min(1, Math.max(0, place - v)), w = UNIT - 8, x = sx(v) + 4;
          return (
            <g key={v}>
              <text x={x + w / 2} y="66" textAnchor="middle" fontSize="16" fill="#e2e8f0">one whole</text>
              <rect x={x} y="74" width={w} height="36" rx="4" fill="#0f172a" fillOpacity="0.75" />
              <rect x={x} y="74" width={w * part} height="36" rx="4" fill="#22d3ee" />
              {Array.from({ length: gaps - 1 }, (_, i) => <line key={i} x1={x + (w * (i + 1)) / gaps} x2={x + (w * (i + 1)) / gaps} y1="74" y2="110" stroke="#64748b" strokeWidth="2" />)}
              <rect x={x} y="74" width={w} height="36" rx="4" fill="none" stroke="#e2e8f0" strokeWidth="2.5" />
            </g>
          );
        }) : null}

        {/* the band, its repeats and its marks */}
        {laid ? Array.from({ length: Math.ceil(end / reach) - 1 }, (_, i) => rope(sx(reach * (i + 1)), sx(reach * (i + 2)), 'again' + i, false)) : null}
        {rope(X0, bandEnd, 'band', true)}
        {Array.from({ length: laid ? marks + 1 : gaps + 1 }, (_, i) => {
          const x = laid ? sx((i * reach) / gaps) : X0 + ((bandEnd - X0) * i) / gaps;
          return (
            <g key={i} id={'mark-' + i}>
              {laid ? <line x1={x} x2={x} y1="278" y2={BAND} stroke="#fde68a" strokeWidth="3" /> : null}
              <circle cx={x} cy={BAND} r={laid ? 6 : 4} fill="#fde68a" stroke="#78350f" strokeWidth="1.5" />
            </g>
          );
        })}
        <g><path d={`M${X0 - 7},${BAND - 14} h14 l-4,30 h-6 z`} fill="#94a3b8" stroke="#334155" strokeWidth="1.5" /></g>
        <g id="band-ring" style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab('band', e)} onPointerUp={drop} onPointerCancel={() => setDrag(null)}>
          <circle cx={bandEnd} cy={BAND + 14} r="25" fill="transparent" />
          <circle cx={bandEnd} cy={BAND + 16} r="14" fill="none" stroke="#78350f" strokeWidth="9" /><circle cx={bandEnd} cy={BAND + 16} r="14" fill="none" stroke="#fbbf24" strokeWidth="6" />
        </g>

        {/* the card, the flag's stand and the hiker */}
        <rect x="20" y="342" width="196" height="84" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="84" y="380" textAnchor="middle" fontSize="16" fill="#cbd5e1">Plant the</text><text x="84" y="400" textAnchor="middle" fontSize="16" fill="#cbd5e1">flag at</text>
        <text x="172" y="376" textAnchor="middle" fontSize="30" fontWeight="800" fill="#e2e8f0">{top}</text><line x1="154" x2="190" y1="385" y2="385" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" /><text x="172" y="414" textAnchor="middle" fontSize="30" fontWeight="800" fill="#e2e8f0">{gaps}</text>
        <ellipse cx={HOME.x} cy={HOME.y + 6} rx="34" ry="9" fill="#64748b" stroke="#334155" strokeWidth="2" /><ellipse cx={HOME.x} cy={HOME.y + 3} rx="30" ry="7" fill="#94a3b8" />
        {canWalk ? (
          <g id="hiker-card" opacity={place === null ? 0.35 : 1} style={{ cursor: place === null ? 'default' : 'pointer' }} onPointerDown={place === null ? undefined : () => setWalked(w => !w)}>
            <rect x="560" y="342" width="100" height="84" rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
            <g transform="translate(594 412)">{hiker}</g><path d="M618,384 h24 m-9,-8 l9,8 l-9,8" stroke="#e2e8f0" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ) : null}
        {bars ? <g transform={`translate(${sx(place) - 38} 268)`}>{hiker}</g> : null}
        {(() => {
          const held = drag && drag.what === 'flag', ready = laid || held;
          const at = held ? { x: drag.x, y: drag.y + 40 } : place !== null && laid ? { x: sx(place), y: 268 } : HOME;
          return (
            <g id="flag" transform={`translate(${at.x} ${at.y})`} opacity={ready ? 1 : 0.4} style={{ cursor: ready ? 'grab' : 'default', touchAction: 'none' }}
              onPointerDown={ready ? e => grab('flag', e) : undefined} onPointerUp={drop} onPointerCancel={() => setDrag(null)}>
              <rect x="-22" y="-124" width="74" height="132" fill="transparent" />{flag(held)}
            </g>
          );
        })()}
        {/* the posts stand in front of the flag and the hiker, so a number is never covered */}
        <g pointerEvents="none">{Array.from({ length: end + 1 }, (_, v) => post(v))}</g>
      </svg>
    </Panel>
  );
}
