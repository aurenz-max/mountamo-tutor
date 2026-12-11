function Display({ params, lumina }) {
  // Echo drums (preschool, age 4). A bear on the left plays a short beat pattern on its own drums; the child plays it back
  // on their drums on the right. Each tap on a child's drum sounds it and adds a dot under the drums, big or small, in
  // order. Tapping the bear plays its pattern again and clears the dots.
  // params.drums: ['big'] or ['little', 'big'] (the little drum is first on the page). params.pattern: drum keys, at most 3.
  // params.curtain: true hides the bear's drums behind a curtain, so the pattern is only heard. params.rug: rug colour.
  const W = 680, H = 430;
  const drums = (Array.isArray(params.drums) && params.drums.length ? params.drums : ['big']).filter(d => d === 'big' || d === 'little').slice(0, 2);
  const pattern = (Array.isArray(params.pattern) && params.pattern.length ? params.pattern : ['big', 'big']).filter(d => drums.includes(d)).slice(0, 3);
  const curtain = !!params.curtain;
  const rug = params.rug || '#7c3aed';
  const BEAT = 650, LEAD = 350;
  const NAME = d => (drums.length === 1 ? 'drum' : d === 'big' ? 'big drum' : 'little drum');

  const [taps, setTaps] = useState([]);       // the child's taps since the bear last played
  const [played, setPlayed] = useState(false); // the bear has played at least once
  const [playing, setPlaying] = useState(false);
  const [bearBeat, setBearBeat] = useState(null); // { d, n } the bear's drum that is sounding now
  const [hit, setHit] = useState(null);       // { d, n } the child's drum that was just tapped
  const [press, setPress] = useState(null);   // { kind, x0, y0, finger }
  const audio = useRef(null);
  const timers = useRef([]);
  const svgRef = useRef(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    lumina.goal(!playing && taps.length === pattern.length && taps.every((d, i) => d === pattern[i]));
    lumina.scene({
      childDrums: drums.map(NAME),
      rugUnderTheChildsDrums: ({ '#7c3aed': 'purple', '#0e7490': 'blue', '#be185d': 'pink', '#15803d': 'green', '#c2410c': 'orange' })[rug] || 'coloured',
      bearHasPlayed: played,
      bearIsPlaying: playing,
      bearDrumsBehindACurtain: curtain,
      dotsUnderTheDrumsInOrder: taps.length ? taps.map(d => (drums.length === 1 ? 'dot' : d === 'big' ? 'big dot' : 'small dot')) : 'none',
    });
  }, [taps, played, playing]);

  const tone = d => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!audio.current) audio.current = new Ctx();
      const ctx = audio.current;
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      const big = d === 'big';
      // A drum: a body tone that drops in pitch, plus a short upper partial so small speakers still carry it.
      [[big ? 170 : 560, big ? 95 : 400, big ? 0.9 : 0.22, big ? 0.42 : 0.18, 'sine'], [big ? 340 : 1120, big ? 190 : 800, big ? 0.35 : 0.08, big ? 0.2 : 0.1, 'triangle']].forEach(([f0, f1, vol, len, type]) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f0, t);
        osc.frequency.exponentialRampToValueAtTime(f1, t + len);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t); osc.stop(t + len + 0.02);
      });
    } catch (e) { /* no sound device: the drum still bounces */ }
  };

  const bearPlays = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setTaps([]); setPlayed(true); setPlaying(true); setBearBeat(null);
    pattern.forEach((d, i) => timers.current.push(setTimeout(() => { tone(d); setBearBeat({ d, n: i + 1 }); }, LEAD + i * BEAT)));
    timers.current.push(setTimeout(() => { setPlaying(false); setBearBeat(null); }, LEAD + pattern.length * BEAT));
  };
  const childTaps = d => {
    setHit(h => ({ d, n: (h ? h.n : 0) + 1, quiet: playing }));
    if (playing) return; // the bear is still playing: the drum wobbles but makes no beat
    tone(d);
    setTaps(t => (t.length >= 5 ? [d] : [...t, d]));
  };

  const point = e => svgPoint(svgRef.current, e);
  const down = (kind, e) => { if (press) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setPress({ kind, x0: p.x, y0: p.y, finger: e.pointerId }); };
  const up = e => {
    if (!press || e.pointerId !== press.finger) return;
    const p = point(e), k = press.kind;
    setPress(null);
    if (Math.abs(p.x - press.x0) + Math.abs(p.y - press.y0) >= 12) return; // a drag, not a tap
    if (k === 'bear') bearPlays(); else childTaps(k);
  };

  // ---------- drawing ----------
  const drum = (d, scale, key, bounce, flat) => {
    const big = d === 'big';
    const rx = big ? 66 : 42, ry = big ? 18 : 12, h = big ? 74 : 50;
    const body = big ? '#dc2626' : '#2563eb', dark = big ? '#7f1d1d' : '#1e3a8a', hoop = big ? '#fbbf24' : '#e2e8f0';
    const zig = Array.from({ length: big ? 7 : 5 }, (_, i) => { const x0 = -rx + (2 * rx * i) / (big ? 7 : 5), x1 = -rx + (2 * rx * (i + 1)) / (big ? 7 : 5); return `M ${x0 + 4} ${-h + 16} L ${(x0 + x1) / 2} ${-12} L ${x1 - 4} ${-h + 16}`; }).join(' ');
    return <g transform={`scale(${scale})`}>
      <ellipse cy="4" rx={rx + 10} ry={ry} fill="#000" opacity="0.28" />
      <g key={key} className={bounce ? (flat ? 'edWob' : 'edBounce') : ''}>
        <path d={`M ${-rx} ${-h} V 0 A ${rx} ${ry} 0 0 0 ${rx} 0 V ${-h} Z`} fill={body} stroke={dark} strokeWidth="2.5" />
        <path d={`M ${-rx} ${-h} V 0 A ${rx} ${ry} 0 0 0 ${rx} 0 V ${-h} Z`} fill="url(#edCyl)" />
        <path d={zig} fill="none" stroke="#fef3c7" strokeWidth="3" strokeLinejoin="round" opacity="0.85" />
        <path d={`M ${-rx} -6 A ${rx} ${ry} 0 0 0 ${rx} -6`} fill="none" stroke={hoop} strokeWidth="7" />
        <ellipse cy={-h} rx={rx} ry={ry} fill="#fef7e6" stroke={hoop} strokeWidth="6" />
        <ellipse cy={-h} rx={rx * 0.55} ry={ry * 0.5} fill="#000" opacity="0.06" />
        <ellipse cx={-rx * 0.3} cy={-h - ry * 0.25} rx={rx * 0.28} ry={ry * 0.3} fill="#fff" opacity="0.6" />
      </g>
    </g>;
  };

  // The child's drums: one in the middle, or the little drum then the big drum.
  const spots = drums.length === 1 ? { [drums[0]]: { x: 500, y: 316 } } : { little: { x: 420, y: 306 }, big: { x: 572, y: 316 } };
  const bearSpots = drums.length === 1 ? { [drums[0]]: { x: 168, y: 330 } } : { little: { x: 120, y: 324 }, big: { x: 214, y: 332 } };
  const beating = bearBeat && !curtain;

  const dots = () => {
    const sizes = taps.map(d => (drums.length === 1 || d === 'big' ? 17 : 10));
    const gap = 50, x0 = 496 - ((taps.length - 1) * gap) / 2;
    return taps.map((d, i) => <g key={i + '-' + d} className="edDot" transform={`translate(${x0 + i * gap} 392)`}>
      <circle r={sizes[i]} fill="#fbbf24" stroke="#92400e" strokeWidth="2" /><circle cx={-sizes[i] * 0.3} cy={-sizes[i] * 0.3} r={sizes[i] * 0.3} fill="#fff" opacity="0.5" />
    </g>);
  };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerUp={up} onPointerCancel={() => setPress(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="edCyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.35" /><stop offset="0.3" stopColor="#fff" stopOpacity="0.28" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></linearGradient>
          <radialGradient id="edBall" cx="0.35" cy="0.28" r="0.8"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></radialGradient>
          <linearGradient id="edWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fde9c8" /><stop offset="1" stopColor="#f6d19c" /></linearGradient>
          <linearGradient id="edFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9783f" /><stop offset="1" stopColor="#7c4a21" /></linearGradient>
          <linearGradient id="edVelvet" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7f1d1d" /><stop offset="0.25" stopColor="#dc2626" /><stop offset="0.5" stopColor="#991b1b" /><stop offset="0.75" stopColor="#dc2626" /><stop offset="1" stopColor="#7f1d1d" /></linearGradient>
          <style>{`.edBounce{animation:edB .32s ease-out}@keyframes edB{0%{transform:translateY(0) scaleY(1)}30%{transform:translateY(5px) scaleY(.92)}65%{transform:translateY(-8px) scaleY(1.03)}100%{transform:translateY(0) scaleY(1)}}.edWob{animation:edW .3s ease-in-out}@keyframes edW{30%{transform:rotate(-3deg)}70%{transform:rotate(3deg)}}.edDot{animation:edD .3s cubic-bezier(.3,1.6,.6,1)}@keyframes edD{0%{opacity:0}100%{opacity:1}}.edPaw{animation:edP .32s ease-out}@keyframes edP{40%{transform:translateY(16px)}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="url(#edWall)" />
          {Array.from({ length: 11 }, (_, i) => <rect key={i} x={i * 64 + 14} width="30" height="214" fill="#f5c98a" opacity="0.25" />)}
          {/* bunting across the wall */}
          <path d="M 20 34 Q 340 86 660 34" fill="none" stroke="#92400e" strokeWidth="2" />
          {Array.from({ length: 11 }, (_, i) => { const x = 50 + i * 58, y = 34 + 52 * (1 - Math.pow((x - 340) / 320, 2)) * 0.98; return <path key={i} d={`M ${x - 14} ${y - 2} L ${x + 14} ${y - 2} L ${x} ${y + 24} Z`} fill={['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'][i % 5]} />; })}
          <rect y="214" width={W} height="12" fill="#fffaf0" /><rect y="224" width={W} height="4" fill="#c9a36a" />
          <path d={`M 0 228 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#edFloor)" />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 85} 228 L ${(i - 4) * 150 + 340} ${H}`} stroke="#6b3f1a" strokeOpacity="0.45" strokeWidth="2" />)}
          {/* the bear's mat and the child's rug */}
          <ellipse cx="168" cy="340" rx="150" ry="42" fill="#000" opacity="0.15" /><ellipse cx="168" cy="336" rx="146" ry="40" fill="#0d9488" /><ellipse cx="168" cy="336" rx="128" ry="32" fill="none" stroke="#99f6e4" strokeWidth="4" strokeDasharray="10 8" />
          <rect x="358" y="262" width="300" height="156" rx="20" fill="#000" opacity="0.15" /><rect x="354" y="256" width="300" height="156" rx="20" fill={rug} /><rect x="368" y="270" width="272" height="128" rx="14" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="3" strokeDasharray="10 8" />
        </g>

        {/* the bear and its drums: one target */}
        <g id="bear" onPointerDown={e => down('bear', e)} style={{ cursor: 'pointer', touchAction: 'none' }}>
          <rect x="30" y="74" width="276" height="300" rx="30" fill="transparent" />
          <g transform="translate(168 214)">
            {/* legs and body */}
            {[-36, 36].map(x => <g key={x}><ellipse cx={x} cy="62" rx="26" ry="20" fill="#a16207" stroke="#713f12" strokeWidth="2" /><ellipse cx={x} cy="64" rx="14" ry="10" fill="#e7c78f" /></g>)}
            <ellipse cy="30" rx="50" ry="46" fill="#b7791f" stroke="#713f12" strokeWidth="2" /><ellipse cy="36" rx="30" ry="28" fill="#e7c78f" />
            {[-34, 34].map(x => <g key={x}><circle cx={x} cy="-82" r="20" fill="#a16207" stroke="#713f12" strokeWidth="2" /><circle cx={x} cy="-81" r="10" fill="#e7c78f" /></g>)}
            <circle cy="-50" r="46" fill="#b7791f" stroke="#713f12" strokeWidth="2" /><circle cy="-50" r="46" fill="url(#edBall)" opacity="0.6" />
            <ellipse cy="-34" rx="22" ry="17" fill="#f3dcae" />
            <circle cx="-16" cy="-58" r="6" fill="#1c1917" /><circle cx="16" cy="-58" r="6" fill="#1c1917" /><circle cx="-14" cy="-60" r="2" fill="#fff" /><circle cx="18" cy="-60" r="2" fill="#fff" />
            <ellipse cy="-41" rx="8" ry="6" fill="#1c1917" /><path d="M 0 -35 V -28 M -10 -25 Q 0 -18 10 -25" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />
            {/* paws holding sticks: the paw over the sounding drum comes down */}
            {[-1, 1].map(s => {
              const side = drums.length === 1 ? true : s < 0 ? 'little' : 'big';
              const down2 = bearBeat && !curtain && (drums.length === 1 || bearBeat.d === side);
              return <g key={s + (down2 ? '-' + bearBeat.n : '')} className={down2 ? 'edPaw' : ''}>
                <path d={`M ${s * 20} ${30} L ${s * 52} ${64}`} stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
                <circle cx={s * 54} cy="66" r="6" fill="#fde68a" stroke="#78350f" strokeWidth="2" />
                <ellipse cx={s * 40} cy="24" rx="15" ry="22" fill="#a16207" stroke="#713f12" strokeWidth="2" transform={`rotate(${s * -30} ${s * 40} 24)`} />
              </g>;
            })}
          </g>
          {drums.map(d => { const p = bearSpots[d]; return <g key={d} transform={`translate(${p.x} ${p.y})`}>{drum(d, 0.62, bearBeat && bearBeat.d === d ? bearBeat.n : 'still', beating && bearBeat.d === d, false)}</g>; })}
          {curtain && <g>
            <rect x="34" y="262" width="268" height="104" rx="8" fill="url(#edVelvet)" stroke="#450a0a" strokeWidth="2.5" />
            {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M ${50 + i * 33} 266 V 362`} stroke="#450a0a" strokeOpacity="0.35" strokeWidth="3" />)}
            <rect x="26" y="252" width="284" height="16" rx="6" fill="#b45309" stroke="#451a03" strokeWidth="2" /><path d="M 34 362 Q 168 380 302 362" fill="none" stroke="#fbbf24" strokeWidth="5" />
          </g>}
          {playing && curtain && <g transform="translate(168 236)"><path d="M -24 -10 l 10 0 l 12 -12 v 44 l -12 -12 l -10 0 z" fill="#fef3c7" stroke="#92400e" strokeWidth="2" /><path d="M 8 -10 q 8 10 0 20 M 16 -18 q 14 18 0 36" fill="none" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" /></g>}
        </g>

        {/* the child's drums: the little drum first on the page */}
        {drums.map(d => { const p = spots[d], big = d === 'big'; return (
          <g key={d} id={'drum-' + d} onPointerDown={e => down(d, e)} style={{ cursor: 'pointer', touchAction: 'none' }}>
            <rect x={p.x - (big ? 82 : 60)} y={p.y - (big ? 112 : 92)} width={big ? 164 : 120} height={big ? 136 : 116} rx="20" fill="transparent" />
            <g transform={`translate(${p.x} ${p.y})`} style={{ pointerEvents: 'none' }}>{drum(d, 1, hit && hit.d === d ? hit.n : 'still', !!(hit && hit.d === d), !!(hit && hit.quiet))}</g>
          </g>); })}

        <g style={{ pointerEvents: 'none' }}>{dots()}</g>
      </svg>
    </Panel>
  );
}
