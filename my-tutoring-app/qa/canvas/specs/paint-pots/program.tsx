function Display({ params, lumina }) {
  // Preschool paint table. Paint pots stand on a table. In picture mode a picture waits on the easel, uncoloured: a
  // tapped pot splashes and the picture takes that colour (another pot paints over it). In bowl mode a tapped pot pours
  // into a mixing bowl: two paints mix (red + yellow = orange, blue + yellow = green, red + blue = purple; three = brown)
  // and a tap on the bowl tips it out. The world reacts the same to every pot: Check judges the colour shown.
  // params.mode: 'picture' | 'bowl'. params.thing: 'balloon' | 'banana' | 'frog' (picture mode).
  // params.pots: colour names in table order. params.target: the colour the picture or bowl must show.
  // Stands in the kit's Art.Scene (a room, no window, no loose decorations to confuse a colour); a tapped pot hops and
  // splashes its own paint (Art.Bounce, Art.Burst), the same for every pot.
  // params.said: true when the ask has a colour the child can say (the target is then the said answer).
  const mode = params.mode === 'bowl' ? 'bowl' : 'picture';
  const thing = ['balloon', 'banana', 'frog'].includes(params.thing) ? params.thing : 'balloon';
  const pots = (Array.isArray(params.pots) && params.pots.length ? params.pots : ['red', 'yellow', 'blue']).slice(0, 4);
  const target = String(params.target || 'red');
  const said = !!params.said;
  const PAINT = { red: '#dc2626', yellow: '#facc15', blue: '#2563eb', green: '#16a34a', orange: '#f97316', purple: '#9333ea', brown: '#7c4a1e' };
  const MIX = { 'red+yellow': 'orange', 'blue+yellow': 'green', 'blue+red': 'purple' };
  const mixOf = list => {
    if (!list.length) return null;
    if (list.length === 1) return list[0];
    return MIX[[...list].sort().join('+')] || 'brown';
  };

  const [painted, setPainted] = useState(null); // picture mode: the colour on the picture
  const [poured, setPoured] = useState([]);     // bowl mode: the paints in the bowl
  const [splash, setSplash] = useState(null);   // { i, k }
  const [tip, setTip] = useState(0);
  const shown = mode === 'bowl' ? mixOf(poured) : painted;

  useEffect(() => {
    if (!said) return;
    let misrules = [];
    if (mode === 'bowl') misrules = Object.keys(MIX).filter(k => MIX[k] === target).flatMap(k => k.split('+')).map(c => ({ says: c, because: 'named one of the two paints poured in, not the new colour' }));
    else if (thing === 'banana') misrules = [{ says: 'green', because: 'thinks of a banana that is not ripe yet' }];
    else if (thing === 'frog') misrules = [{ says: 'brown', because: 'named the colour of the dirt under the grass' }];
    lumina.answer(target, misrules.filter(m => m.says !== target).slice(0, 3));
  }, []);

  useEffect(() => {
    lumina.goal(shown === target);
    const facts = { potsOnTheTable: pots.map(c => c + ' paint') };
    if (mode === 'bowl') lumina.scene({ ...facts, mixingBowl: shown ? 'holds ' + shown + ' paint' : 'empty' });
    else lumina.scene({ ...facts, picture: thing, pictureColor: shown || 'grey, not painted yet' });
  }, [painted, poured]);

  const W = 680, H = 450, TABLE = 300;
  const n = pots.length, gap = Math.min(150, 560 / n);
  const potAt = i => ({ x: W / 2 + (i - (n - 1) / 2) * gap, y: 380 });
  const AIM = mode === 'bowl' ? { x: 340, y: 200 } : { x: 340, y: 150 };

  const tapPot = i => {
    const c = pots[i];
    setSplash(s => ({ i, k: (s ? s.k : 0) + 1 }));
    if (mode === 'bowl') setPoured(p => (p.includes(c) ? p : [...p, c]));
    else {
      // Asked for a colour, the first pot tapped is the first try: painting through every pot is not knowing its name.
      if (!painted && c !== target) lumina.event('wrong-try', c + ' paint first');
      setPainted(c);
    }
  };
  const tipBowl = () => { setTip(t => t + 1); setPoured([]); };

  const fill = shown ? PAINT[shown] || '#94a3b8' : '#cbd5e1';
  const ink = '#334155';
  const paintStyle = { fill, transition: 'fill .35s ease .3s' };

  const picture = () => {
    if (thing === 'banana') return <g>
      <path d="M 252 92 Q 286 236 448 176 Q 456 168 446 158 Q 312 186 282 86 Z" style={paintStyle} stroke={ink} strokeWidth="5" strokeLinejoin="round" />
      <path d="M 252 92 Q 286 236 448 176 Q 456 168 446 158 Q 312 186 282 86 Z" fill="url(#ppShade)" />
      <path d="M 266 84 L 262 62 L 280 60 L 282 86 Z" fill="#78350f" stroke={Art.line('#78350f')} strokeWidth="3" />
      <path d="M 300 168 Q 340 200 420 178" fill="none" stroke={ink} strokeOpacity="0.35" strokeWidth="3" />
    </g>;
    if (thing === 'frog') return <g>
      {[-1, 1].map(s => <ellipse key={s} cx={340 + s * 80} cy="208" rx="34" ry="19" style={paintStyle} stroke={ink} strokeWidth="5" />)}
      <ellipse cx="340" cy="168" rx="98" ry="62" style={paintStyle} stroke={ink} strokeWidth="5" />
      {[-1, 1].map(s => <circle key={s} cx={340 + s * 46} cy="104" r="30" style={paintStyle} stroke={ink} strokeWidth="5" />)}
      <ellipse cx="340" cy="168" rx="98" ry="62" fill="url(#ppShade)" />
      {[-1, 1].map(s => <g key={s}><circle cx={340 + s * 46} cy="100" r="16" fill="#fff" stroke={ink} strokeWidth="2" /><circle cx={340 + s * 46 + 3} cy="102" r="8" fill="#0f172a" /></g>)}
      <path d="M 290 170 Q 340 204 390 170" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
      {[-1, 1].map(s => <circle key={s} cx={340 + s * 64} cy="160" r="9" fill="#f472b6" opacity="0.5" />)}
    </g>;
    return <g>
      <path d="M 340 222 Q 320 250 348 268 Q 368 282 340 296" fill="none" stroke={ink} strokeWidth="3" />
      <path d="M 330 226 L 350 226 L 344 214 L 336 214 Z" style={paintStyle} stroke={ink} strokeWidth="4" strokeLinejoin="round" />
      <ellipse cx="340" cy="128" rx="74" ry="88" style={paintStyle} stroke={ink} strokeWidth="5" />
      <ellipse cx="340" cy="128" rx="74" ry="88" fill="url(#ppBall)" />
      <ellipse cx="312" cy="92" rx="14" ry="24" fill="#fff" opacity="0.6" transform="rotate(24 312 92)" />
    </g>;
  };

  const bowl = () => <g id="bowl" onClick={tipBowl} style={{ cursor: 'pointer' }}>
    <rect x="200" y="130" width="280" height="150" fill="transparent" />
    <Art.Shadow x={340} y={284} w={270} h={14} opacity={0.4} />
    <g key={tip} className={tip ? 'ppTip' : ''}>
      <path d="M 214 190 Q 222 276 340 280 Q 458 276 466 190 Z" fill="#f8fafc" stroke="#64748b" strokeWidth="3" />
      <path d="M 214 190 Q 222 276 340 280 Q 458 276 466 190 Z" fill="url(#ppShade)" />
      <path d="M 300 278 H 380 L 372 290 H 308 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="2" />
      <ellipse cx="340" cy="190" rx="126" ry="30" fill="#e2e8f0" stroke="#64748b" strokeWidth="3" />
      <ellipse cx="340" cy="194" rx="110" ry="22" fill="#94a3b8" opacity="0.5" />
      {shown && <ellipse cx="340" cy="196" rx="104" ry="19" style={{ fill: PAINT[shown], transition: 'fill .35s ease .3s' }} />}
      {shown && <ellipse cx="310" cy="192" rx="34" ry="5" fill="#fff" opacity="0.35" />}
    </g>
  </g>;

  const pot = (c, i) => {
    const p = potAt(i), col = PAINT[c] || '#94a3b8';
    return <g key={i} id={'pot-' + c} onClick={() => tapPot(i)} style={{ cursor: 'pointer' }}>
      <rect x={p.x - 50} y={p.y - 52} width="100" height="104" fill="transparent" />
      <Art.Shadow x={p.x + 4} y={p.y + 44} w={104} h={9} opacity={0.4} />
      <Art.Bounce play={splash && splash.i === i ? splash.k : 0} kind="hop"><g>
      <path d={`M ${p.x - 42} ${p.y - 30} V ${p.y + 34} A 42 10 0 0 0 ${p.x + 42} ${p.y + 34} V ${p.y - 30} Z`} fill="#cbd5e1" />
      <path d={`M ${p.x - 42} ${p.y - 6} H ${p.x + 42} V ${p.y + 22} H ${p.x - 42} Z`} fill={col} />
      <path d={`M ${p.x - 42} ${p.y - 30} V ${p.y + 34} A 42 10 0 0 0 ${p.x + 42} ${p.y + 34} V ${p.y - 30} Z`} fill="url(#ppSide)" />
      <ellipse cx={p.x} cy={p.y - 30} rx="42" ry="11" fill="#e2e8f0" stroke="#64748b" strokeWidth="2" />
      <ellipse cx={p.x} cy={p.y - 29} rx="35" ry="8" fill={col} />
      <path d={`M ${p.x + 18} ${p.y - 24} q 4 12 0 20 q -4 6 -6 -2 q -2 -10 0 -16 Z`} fill={col} />
      <ellipse cx={p.x - 12} cy={p.y - 31} rx="10" ry="2.5" fill="#fff" opacity="0.5" />
      </g></Art.Bounce>
    </g>;
  };

  const blob = () => {
    if (!splash) return null;
    const p = potAt(splash.i), col = PAINT[pots[splash.i]] || '#94a3b8';
    return <g key={splash.k} transform={`translate(${p.x} ${p.y - 34})`} style={{ pointerEvents: 'none' }}>
      <g className="ppFly" style={{ '--dx': `${AIM.x - p.x}px`, '--dy': `${AIM.y - (p.y - 34)}px` }}>
        <circle r="16" fill={col} /><circle cx="-14" cy="10" r="7" fill={col} /><circle cx="12" cy="12" r="6" fill={col} /><circle cx="-5" cy="-5" r="5" fill="#fff" opacity="0.4" />
      </g>
    </g>;
  };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ppShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          <linearGradient id="ppSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.3" /><stop offset="0.3" stopColor="#fff" stopOpacity="0.3" /><stop offset="0.6" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></linearGradient>
          <radialGradient id="ppBall" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></radialGradient>
          <style>{`.ppFly{animation:ppFly .45s cubic-bezier(.3,.1,.5,1) forwards}@keyframes ppFly{0%{transform:translate(0,0) scale(.6)}50%{transform:translate(calc(var(--dx)*.5),calc(var(--dy)*.5 - 70px)) scale(1.1)}90%{transform:translate(var(--dx),var(--dy)) scale(1.4);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(2.2);opacity:0}}
.ppTip{animation:ppTip .7s ease-in-out;transform-box:fill-box;transform-origin:50% 100%}@keyframes ppTip{40%{transform:rotate(-28deg) translateY(-10px)}100%{transform:rotate(0)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="room" ground={TABLE} wall="#fde9c8" window={false} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 70 + 20} width="34" height={TABLE} fill="#f5c98a" opacity="0.06" />)}
          {/* the table */}
          <rect y={TABLE} width={W} height={H - TABLE} fill={Art.fill.wood} />
          <rect y={TABLE} width={W} height={H - TABLE} fill="#fff" opacity="0.12" />
          <rect y={TABLE - 6} width={W} height="10" fill="#5c381b" />
          {Array.from({ length: 4 }, (_, i) => <path key={i} d={`M 0 ${TABLE + 30 + i * 34} Q 340 ${TABLE + 22 + i * 34} ${W} ${TABLE + 34 + i * 34}`} fill="none" stroke="#7c4a1e" strokeOpacity="0.25" strokeWidth="2" />)}
          {mode === 'picture' && <g>
            {/* the easel and its paper */}
            <path d="M 250 300 L 280 30 M 430 300 L 400 30" stroke="#92400e" strokeWidth="10" strokeLinecap="round" />
            <rect x="220" y="20" width="240" height="268" rx="6" fill="#000" opacity="0.15" transform="translate(6 6)" />
            <rect x="220" y="20" width="240" height="268" rx="6" fill="#fffdf7" stroke="#d6d3d1" strokeWidth="2" />
            <rect x="212" y="284" width="256" height="12" rx="4" fill="#b45309" />
            {picture()}
          </g>}
        </g>
        {mode === 'bowl' && bowl()}
        {pots.map(pot)}
        {blob()}
        {pots.map((c, i) => <Art.Burst key={'s' + i} x={potAt(i).x} y={potAt(i).y - 40} kind="splash" color={PAINT[c] || '#94a3b8'} play={splash && splash.i === i ? splash.k : 0} />)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
