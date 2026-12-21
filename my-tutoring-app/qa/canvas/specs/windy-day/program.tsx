function Display({ params, lumina }) {
  // Windy Day (kindergarten): wind is moving air, and it pushes. The child sets the wind with a lever on the left,
  // from calm to a storm, and the whole meadow answers live and by the same rules on every problem: the flag, the
  // grass and the tree bend, the windmill turns faster, a sailboat is pushed across the pond (a storm tips it over),
  // a kite climbs with more wind (a storm snaps its string), and a strong wind blows Bear's hat off.
  // params.start: the wind at the start, 0 calm, 1 a breeze, 2 windy, 3 a storm.
  // params.things: what is out today, any of 'boat', 'kite', 'hat'.
  // params.want: which winds do the job, a list of levels (from 0 to 3).
  // params.say: true asks the child to say whether the wind now is strong or gentle before changing it.
  const W = 680, H = 460;
  const start = Math.max(0, Math.min(3, Math.round(Number(params.start) || 0)));
  const things = (Array.isArray(params.things) ? params.things : ['boat']).filter(t => ['boat', 'kite', 'hat'].includes(t));
  const want = (Array.isArray(params.want) ? params.want : [1, 2]).map(Number);
  const has = t => things.includes(t);
  const svgRef = useRef(null);
  const LEVEL_Y = [392, 306, 220, 134], LX = 70;
  const [level, setLevel] = useState(start);
  const [drag, setDrag] = useState(null);
  const [t, setT] = useState(0); // time since the wind last changed, for the boat's trip
  const [boatX, setBoatX] = useState(440);
  const [snapped, setSnapped] = useState(false);
  const [tipped, setTipped] = useState(false);

  const levelAt = y => { let best = 0; LEVEL_Y.forEach((ly, i) => { if (Math.abs(y - ly) < Math.abs(y - LEVEL_Y[best])) best = i; }); return best; };
  const onDown = e => { e.preventDefault(); e.stopPropagation(); svgRef.current.setPointerCapture(e.pointerId); setDrag({ y: LEVEL_Y[level] }); };
  const onMove = e => { if (!drag) return; const p = svgPoint(svgRef.current, e); setDrag({ y: Math.max(LEVEL_Y[3], Math.min(LEVEL_Y[0], p.y)) }); };
  const onUp = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e), l = levelAt(Math.max(LEVEL_Y[3], Math.min(LEVEL_Y[0], p.y)));
    setDrag(null);
    if (l !== level) { setLevel(l); playSound('whoosh', { loud: 0.25 + l * 0.2 }); }
  };
  const tapNotch = l => { if (l !== level) { setLevel(l); playSound('whoosh', { loud: 0.25 + l * 0.2 }); } };

  // The world moves with the wind.
  useEffect(() => {
    if (level === 3) { if (has('boat')) setTipped(true); if (has('kite')) setSnapped(true); }
  }, [level]);
  useEffect(() => {
    const id = setInterval(() => {
      setT(x => x + 60);
      setBoatX(x => (tipped || level === 0 ? x : Math.min(612, x + [0, 1.2, 2.4, 0][level] * 2.2)));
    }, 60);
    return () => clearInterval(id);
  }, [level, tipped]);

  const L = drag ? levelAt(drag.y) : level;
  const met = want.includes(level) && !drag && !tipped && !snapped;
  const key = params.say ? (start >= 2 ? 'strong' : 'gentle') : null;
  useEffect(() => {
    if (key === 'strong') lumina.answer('strong', [{ says: 'gentle', because: 'does not read the bending tree and flag as wind' }], ['strong', 'gentle']);
    if (key === 'gentle') lumina.answer('gentle', [{ says: 'strong', because: 'thinks any wind is strong' }], ['strong', 'gentle']);
  }, []);
  const WIND = ['calm, no wind', 'a gentle breeze', 'a strong wind', 'a storm wind'];
  const boatWord = tipped ? 'the sailboat has tipped over in the pond' : boatX >= 600 ? 'the sailboat is at the dock' : level === 0 ? 'the sailboat sits still on the pond' : 'the sailboat is sailing across the pond';
  const kiteWord = snapped ? 'the kite string snapped and the kite blew away' : ['the kite lies on the grass', 'the kite flies low, just above the bushes', 'the kite flies high in the sky', 'the kite is pulling hard'][level];
  const hatWord = level >= 2 ? "Bear's hat has blown off and is tumbling away" : "Bear's hat is on his head";
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      wind: WIND[level],
      lever: ['at the bottom, by the still leaf', 'one step up', 'two steps up', 'at the top, by the storm'][level],
      flagAndTree: ['the flag hangs down and the tree is still', 'the flag waves and the leaves rustle', 'the flag stands straight out and the tree bends', 'the flag snaps hard and the tree bends far over'][level],
      windmill: ['still', 'turning slowly', 'turning fast', 'spinning very fast'][level],
      ...(has('boat') ? { boat: boatWord } : {}),
      ...(has('kite') ? { kite: kiteWord } : {}),
      ...(has('hat') ? { hat: hatWord } : {}),
    });
  }, [met, level, boatWord, kiteWord, hatWord]);

  const sway = [0, 3, 9, 16][L], speed = [0, 3, 1.1, 0.45][L];
  const skyTop = L === 3 ? '#64748b' : '#38bdf8';
  const bend = (x0, y0, h, k) => `M ${x0} ${y0} Q ${x0 + k * 0.3} ${y0 - h * 0.6} ${x0 + k} ${y0 - h}`;

  return (
    <Panel title="Windy Day" caption="Drag the lever up for more wind and down for less, or tap a picture beside it.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="wdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={skyTop} style={{ transition: 'stop-color .8s' }} /><stop offset="0.75" stopColor="#bae6fd" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient>
          <linearGradient id="wdWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="#0369a1" /></linearGradient>
          <linearGradient id="wdShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.25" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
          <linearGradient id="wdMetal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#e2e8f0" /><stop offset="1" stopColor="#64748b" /></linearGradient>
          <filter id="wdSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <style>{`.wdSway{transform-box:fill-box;transform-origin:50% 100%;animation:wdSway var(--sp) ease-in-out infinite alternate}@keyframes wdSway{from{transform:rotate(calc(var(--sw) * 0.4deg))}to{transform:rotate(calc(var(--sw) * 1deg))}}
.wdSpin{transform-box:fill-box;transform-origin:50% 50%;animation:wdSpin var(--sp) linear infinite}@keyframes wdSpin{to{transform:rotate(360deg)}}
.wdStreak{animation:wdStreak var(--sp) linear infinite}@keyframes wdStreak{from{transform:translateX(-120px);opacity:0}20%{opacity:.8}to{transform:translateX(720px);opacity:0}}
.wdFlap{transform-box:fill-box;transform-origin:0% 50%;animation:wdFlap var(--sp) ease-in-out infinite alternate}@keyframes wdFlap{from{transform:scaleY(1)}to{transform:scaleY(.7) skewY(6deg)}}
.wdCloud{animation:wdCloud var(--sp) linear infinite}@keyframes wdCloud{from{transform:translateX(-200px)}to{transform:translateX(760px)}}
.wdTumble{animation:wdTumble 1.6s linear infinite}@keyframes wdTumble{from{transform:translate(0,0) rotate(0)}to{transform:translate(360px,-60px) rotate(720deg)}}
.wdAway{animation:wdAway 2.4s ease-in forwards}@keyframes wdAway{to{transform:translate(400px,-260px) rotate(200deg) scale(.4);opacity:0}}
.wdBob{animation:wdBob 1.4s ease-in-out infinite alternate}@keyframes wdBob{to{transform:translateY(-6px)}}`}</style>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill="url(#wdSky)" />
        <g style={{ pointerEvents: 'none' }}>
          {/* clouds move faster with more wind */}
          {[0, 1].map(k => <g key={k} className={L ? 'wdCloud' : ''} style={{ '--sp': [0, 40, 16, 7][L] + 's', animationDelay: -k * [0, 20, 8, 3.5][L] + 's' }}>
            <g transform={`translate(${L ? 0 : 260 + k * 220} ${54 + k * 30})`} fill={L === 3 ? '#94a3b8' : '#fff'} opacity="0.95"><circle cx="0" cy="10" r="20" /><circle cx="26" cy="0" r="26" /><circle cx="54" cy="12" r="18" /><rect x="-4" y="10" width="62" height="20" rx="10" /></g>
          </g>)}
          <path d="M 120 300 Q 300 240 460 290 T 680 270 V 360 H 120 Z" fill="#86efac" opacity="0.6" />
          <path d={`M 0 330 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#22c55e" />
          {/* the windmill, far back */}
          <g transform="translate(300 330)">
            <path d="M -14 0 L -6 -130 H 6 L 14 0 Z" fill="url(#wdMetal)" />
            <path d="M -14 0 L 6 -130 M 14 0 L -6 -130 M -11 -40 H 11 M -9 -86 H 9" stroke="#475569" strokeWidth="2" />
            <g transform="translate(0 -134)"><g className={L ? 'wdSpin' : ''} style={{ '--sp': speed + 's' }}>
              {[0, 60, 120, 180, 240, 300].map(a => <path key={a} d="M 0 0 L -7 -50 Q 0 -56 7 -50 Z" fill="#f1f5f9" stroke="#64748b" strokeWidth="1.5" transform={`rotate(${a})`} />)}
              <circle r="7" fill="#475569" />
            </g></g>
            <path d="M 8 -134 L 40 -130 L 40 -138 Z" fill="#ef4444" />
          </g>
          {/* the tree */}
          <g transform="translate(222 342)">
            <ellipse cx="0" cy="4" rx="70" ry="10" fill="#0f172a" opacity="0.22" filter="url(#wdSoft)" />
            <g className={L ? 'wdSway' : ''} style={{ '--sw': sway, '--sp': [1, 2.2, 1, 0.5][L] + 's' }}>
              <path d="M -10 0 Q -6 -60 -4 -110 L 6 -110 Q 8 -60 12 0 Z" fill="#92400e" />
              {[[0, -150, 52], [-40, -120, 38], [40, -120, 38], [0, -110, 40]].map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill="#16a34a" stroke="#14532d" strokeOpacity="0.25" strokeWidth="2" />)}
              <circle cx="-14" cy="-166" r="18" fill="#fff" opacity="0.12" />
            </g>
          </g>
          {/* the flag */}
          <g transform="translate(366 340)">
            <rect x="-3" y="-150" width="6" height="150" fill="#94a3b8" />
            <circle cx="0" cy="-152" r="6" fill="#fbbf24" />
            {L === 0
              ? <path d="M 3 -146 L 12 -146 Q 18 -110 10 -84 L 3 -84 Z" fill="#ef4444" />
              : <g className="wdFlap" style={{ '--sp': [0, 0.7, 0.35, 0.15][L] + 's' }}><path d={`M 3 -146 Q ${3 + [0, 26, 44, 50][L]} ${-146 + [0, 20, 6, 2][L]} ${3 + [0, 52, 82, 92][L]} ${-146 + [0, 34, 10, 4][L]} L ${3 + [0, 40, 80, 92][L]} ${-120 + [0, 26, 6, 2][L]} Q ${3 + [0, 22, 40, 46][L]} ${-120 + [0, 8, 2, 0][L]} 3 -118 Z`} fill="#ef4444" stroke="#991b1b" strokeWidth="1.5" /></g>}
          </g>
          {/* grass tufts that bend */}
          {Array.from({ length: 18 }, (_, k) => <path key={k} d={bend(130 + k * 30, 446 - (k % 3) * 6, 18, sway * 0.8)} stroke="#15803d" strokeWidth="4" strokeLinecap="round" fill="none" />)}
          {/* the pond and the dock */}
          <ellipse cx="530" cy="384" rx="140" ry="36" fill="url(#wdWater)" />
          {L > 0 && [0, 1, 2].map(k => <path key={k} d={`M ${430 + k * 70} ${376 + (k % 2) * 14} q 10 -${2 + L} 20 0 t 20 0`} stroke="#e0f2fe" strokeWidth="2.5" fill="none" />)}
          <rect x="626" y="356" width="50" height="10" fill="#92400e" /><rect x="632" y="356" width="6" height="40" fill="#78350f" /><rect x="664" y="356" width="6" height="40" fill="#78350f" />
          {/* wind streaks */}
          {L > 0 && Array.from({ length: [0, 4, 8, 14][L] }, (_, k) => <path key={k} className="wdStreak" d={`M 0 ${80 + ((k * 53) % 260)} q 30 -6 60 0 t 60 0`} stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8" style={{ '--sp': [0, 3, 1.6, 0.8][L] + 's', animationDelay: (-(k * 0.37) % 3).toFixed(2) + 's' }} />)}
        </g>
        {has('boat') && <g transform={`translate(${boatX} ${378})`} style={{ pointerEvents: 'none' }}>
          <g style={{ transform: tipped ? 'translate(10px, 18px) rotate(96deg)' : `rotate(${[0, -4, -9, 0][L]}deg)`, transition: 'transform 1.2s ease' }}>
            <path d="M -36 0 L 36 0 L 26 16 L -26 16 Z" fill="#f97316" stroke="#7c2d12" strokeWidth="2" />
            <rect x="-2" y="-70" width="4" height="70" fill="#78350f" />
            <path d={`M 2 -68 Q ${12 + L * 8} -40 2 -6 Z`} fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
            <path d="M -2 -60 L -30 -8 L -2 -8 Z" fill="#fde68a" stroke="#ca8a04" strokeWidth="1.5" />
          </g>
        </g>}
        {(has('kite') || has('hat')) && <g style={{ pointerEvents: 'none' }}>
          <Buddy kind="bear" x={400} y={444} size={0.6} mood={L >= 2 && has('hat') ? 'surprised' : 'happy'} />
          {has('hat') && (L >= 2
            ? <g transform="translate(400 356)"><g className="wdTumble"><ellipse rx="24" ry="6" fill="#2563eb" /><rect x="-13" y="-16" width="26" height="14" rx="4" fill="#2563eb" /><rect x="-13" y="-7" width="26" height="4" fill="#fbbf24" /></g></g>
            : <g transform="translate(400 358)"><ellipse rx="24" ry="6" fill="#2563eb" /><rect x="-13" y="-16" width="26" height="14" rx="4" fill="#2563eb" /><rect x="-13" y="-7" width="26" height="4" fill="#fbbf24" /></g>)}
          {has('kite') && (() => {
            const hand = { x: 424, y: 412 };
            const k = snapped ? { x: 560, y: 120 } : [{ x: 470, y: 436 }, { x: 500, y: 300 }, { x: 560, y: 120 }, { x: 600, y: 90 }][L];
            return <g>
              {!snapped && <path d={`M ${hand.x} ${hand.y} Q ${(hand.x + k.x) / 2 + 30} ${(hand.y + k.y) / 2 + 40} ${k.x} ${k.y + 30}`} stroke="#f8fafc" strokeWidth="1.8" fill="none" style={{ transition: 'd 1s' }} />}
              {snapped && <path d={`M ${hand.x} ${hand.y} q 14 -20 6 -40`} stroke="#f8fafc" strokeWidth="1.8" fill="none" />}
              <g style={{ transform: `translate(${k.x}px, ${k.y}px) rotate(${L ? -18 : 70}deg)`, transition: 'transform 1.2s ease' }}>
                <g className={snapped ? 'wdAway' : L ? 'wdBob' : ''}>
                  <path d="M 0 -30 L 22 0 L 0 40 L -22 0 Z" fill="#ec4899" stroke="#831843" strokeWidth="2" />
                  <path d="M 0 -30 L 0 40 M -22 0 L 22 0" stroke="#831843" strokeWidth="1.5" />
                  <path d="M 0 -30 L 22 0 L 0 0 Z" fill="#fde047" />
                  <path d="M 0 40 q 8 12 0 22 q -8 10 0 22" stroke="#a855f7" strokeWidth="2.5" fill="none" />
                </g>
              </g>
            </g>;
          })()}
        </g>}
        {/* the wind lever */}
        <g>
          <rect x={LX - 34} y="108" width="68" height="310" rx="18" fill="#1e293b" stroke="#475569" strokeWidth="2" style={{ pointerEvents: 'none' }} />
          <rect x={LX - 6} y={LEVEL_Y[3]} width="12" height={LEVEL_Y[0] - LEVEL_Y[3]} rx="6" fill="#334155" style={{ pointerEvents: 'none' }} />
          {['🍃', '🌬️', '💨', '🌪️'].map((icon, i) => <g key={i} id={'notch-' + i} onClick={() => tapNotch(i)} style={{ cursor: 'pointer' }}>
            <circle cx={LX + 64} cy={LEVEL_Y[i]} r="30" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <text x={LX + 64} y={LEVEL_Y[i] + 11} textAnchor="middle" fontSize="28" style={{ pointerEvents: 'none' }}>{icon}</text>
          </g>)}
          <g id="lever" onPointerDown={onDown} transform={`translate(${LX} ${drag ? drag.y : LEVEL_Y[level]})`} style={{ cursor: 'grab', touchAction: 'none', transition: drag ? 'none' : 'transform .25s ease' }}>
            <circle r="30" fill="transparent" />
            <circle r="24" fill="#f8fafc" stroke="#22d3ee" strokeWidth="5" />
            <path d="M -10 -5 H 10 M -10 3 H 10" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>
      </svg>
    </Panel>
  );
}
