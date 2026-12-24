// Tow Truck (NBT003-01-b, -c). A car has broken down at a kilometre post, and garages stand at every ten (or every
// hundred) kilometres. The child rounds the number on the post and turns the tow truck's number drums to that garage.
// Built to test and fix `round.down-lowers-digit` ("rounding down makes the digit in the rounding place one less"): that
// child sets 30 for 43 and 110 for 124, and has no trouble rounding up. The drums can show any number, so nothing on the first
// screen offers or warns about 30. On the problems with a map, Send opens the road: the truck tows the car to the garage
// the drums name, so 110 is seen as a long tow that goes past the open garage at 120.
// params: km (where the car stopped), every (10 | 100: how far apart the garages are), drums (digits on the dial),
// map true | false (whether Send and the road are there).
function Display({ params, lumina }) {
  const km = Number(params.km) || 43, every = Number(params.every) === 100 ? 100 : 10;
  const drums = Math.max(2, Math.min(3, Number(params.drums) || 2)), map = !!params.map;
  const garage = Math.round(km / every) * every, low = Math.floor(km / every) * every;
  const [dial, setDial] = useState(() => Array.from({ length: drums }, () => 0));
  const [seen, setSeen] = useState(false);   // the road has been opened by a Send
  const [tow, setTow] = useState(null);      // the garage the truck last went to, until the dial is turned again
  const reads = Number(dial.join(''));

  useEffect(() => {
    const up = garage > km;
    const wrong = (up
      ? [{ says: low, because: 'changed the later digits to zeros and never rounds up' }, { says: km + every, because: 'made the digit one more and kept the later digits' }]
      : [{ says: low - every, because: 'made the digit one less to round down' }, { says: low + every, because: 'rounded up, though the next digit is less than 5' }]
    ).filter((m, i, all) => m.says !== garage && m.says >= 0 && all.findIndex(x => x.says === m.says) === i);
    lumina.answer(garage, wrong);
  }, []);
  // The garages the tow drove past, so the tutor can talk about what the child watched.
  const passed = to => { const out = []; for (let g = Math.ceil(Math.min(km, to) / every) * every; g <= Math.max(km, to); g += every) if (g !== to) out.push(g); return out; };
  useEffect(() => {
    lumina.goal(reads === garage);
    const scene = { carStoppedAtKm: km, garagesEveryKm: every, dialReads: reads };
    if (map) scene.lastTow = tow === null ? 'none since the dial was turned' : { toKm: tow, kmTowed: Math.abs(tow - km), garagesDrivenPast: passed(tow) };
    lumina.scene(scene);
  }, [dial, tow]);

  const turn = (i, d) => { setTow(null); setDial(v => v.map((x, k) => (k === i ? (x + d + 10) % 10 : x))); };
  const canSend = tow === null && reads > 0; // the map stays shut until the child has set a garage
  const send = () => { setSeen(true); setTow(reads); };

  // ---- shapes shared by the roadside and the map ----
  const wheel = (x, r) => (
    <g transform={`translate(${x} ${-r})`}>
      <circle r={r} fill="#111827" /><circle r={r * 0.62} fill="#9ca3af" /><circle r={r * 0.62} fill="url(#tgShade)" />
      {[0, 60, 120].map(a => <line key={a} x1={-r * 0.55} x2={r * 0.55} y1="0" y2="0" transform={`rotate(${a})`} stroke="#374151" strokeWidth={r * 0.13} />)}
      <circle r={r * 0.18} fill="#e5e7eb" />
      <path d={`M ${-r * 0.85} ${-r * 0.35} A ${r * 0.92} ${r * 0.92} 0 0 1 ${-r * 0.1} ${-r * 0.92}`} fill="none" stroke="#6b7280" strokeWidth={r * 0.1} />
    </g>
  );
  const shadow = (x, w) => <ellipse cx={x} cy="2" rx={w} ry="6" fill="#000000" opacity="0.38" />;
  // A small car, wheels on y = 0, about 112 long, facing right.
  const car = hood => (
    <g>
      {shadow(56, 62)}
      <path d="M 6 -18 Q 4 -34 18 -36 L 30 -38 Q 42 -56 56 -56 H 70 Q 82 -55 90 -38 L 100 -35 Q 110 -32 109 -18 Z" fill="#2563eb" />
      <path d="M 30 -38 Q 42 -56 56 -56 H 70 Q 82 -55 90 -38 l 5 -4 Q 86 -60 74 -61 H 60 Q 45 -61 35 -42 Z" fill="#93c5fd" opacity="0.55" />
      <path d="M 6 -18 Q 4 -34 18 -36 L 30 -38 Q 42 -56 56 -56 H 70 Q 82 -55 90 -38 L 100 -35 Q 110 -32 109 -18 Z" fill="url(#tgShade)" />
      <path d="M 37 -38 Q 45 -50 55 -51 V -38 Z M 60 -51 H 69 Q 77 -50 83 -38 H 60 Z" fill="url(#tgGlass)" stroke="#0f172a" strokeWidth="1" />
      <path d="M 57 -37 V -19 M 34 -35 V -20" stroke="#0f172a" strokeOpacity="0.5" strokeWidth="1" /><rect x="61" y="-32" width="8" height="2.5" rx="1" fill="#dbeafe" />
      <rect x="5" y="-19" width="105" height="4" rx="2" fill="#1e293b" />
      <rect x="104" y="-31" width="6" height="6" rx="2" fill="#fef3c7" /><rect x="5" y="-31" width="4" height="6" rx="1.5" fill="#ef4444" />
      {hood && <g><path d="M 88 -38 L 104 -58 L 107 -56 L 94 -37 Z" fill="#3b82f6" stroke="#0f172a" strokeWidth="1" />
        {['', ' tgPuff2', ' tgPuff3'].map(c => <circle key={c} className={'tgPuff' + c} cx="99" cy="-46" r="7" fill="#cbd5e1" style={{ pointerEvents: 'none' }} />)}</g>}
      {wheel(27, 10.5)}{wheel(88, 10.5)}
    </g>
  );
  // The tow truck, wheels on y = 0, about 150 long, facing right, its boom over the back.
  const truck = () => (
    <g>
      {shadow(78, 84)}
      <rect x="4" y="-28" width="146" height="9" rx="2" fill="#1f2937" />
      <path d="M 4 -34 l 6 -5 h 80 l -2 5 Z" fill="#fde68a" /><rect x="4" y="-34" width="84" height="12" rx="2" fill="#f59e0b" /><rect x="4" y="-34" width="84" height="12" rx="2" fill="url(#tgShade)" />
      <path d="M 70 -36 L 14 -70 L 10 -64 L 58 -34 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" /><path d="M 66 -36 L 14 -67" stroke="#fca5a5" strokeWidth="1.5" />
      <path d="M 60 -34 L 72 -62 L 78 -62 L 80 -34 Z" fill="#b91c1c" /><circle cx="75" cy="-58" r="4" fill="#9ca3af" />
      <path d="M 12 -67 V -42" stroke="#d1d5db" strokeWidth="1.6" /><path d="M 12 -42 q 0 7 -5 6" stroke="#e5e7eb" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M 90 -72 l 6 -5 h 26 l 14 23 -5 4 Z" fill="#fde68a" />
      <path d="M 90 -22 V -72 H 118 L 132 -48 L 148 -44 Q 152 -42 152 -36 V -22 Z" fill="#f59e0b" />
      <path d="M 90 -22 V -72 H 118 L 132 -48 L 148 -44 Q 152 -42 152 -36 V -22 Z" fill="url(#tgShade)" />
      <path d="M 101 -66 H 115 L 126 -48 H 101 Z" fill="url(#tgGlass)" stroke="#0f172a" strokeWidth="1" />
      <path d="M 99 -46 V -23 M 130 -46 V -23" stroke="#0f172a" strokeOpacity="0.45" /><rect x="103" y="-42" width="8" height="2.5" rx="1" fill="#fef9c3" />
      <rect x="98" y="-79" width="16" height="6" rx="3" fill="#fb923c" /><circle className="tgBlink" cx="106" cy="-76" r="11" fill="url(#tgGlow)" />
      <rect x="147" y="-39" width="6" height="7" rx="2" fill="#fef3c7" /><rect x="136" y="-24" width="18" height="6" rx="2" fill="#4b5563" />
      {wheel(28, 13)}{wheel(54, 13)}{wheel(126, 13)}
    </g>
  );

  // ---- the roadside ----
  const ROAD = 176, MAP_Y = 208, MAP_H = 132, DIAL_Y = map ? MAP_Y + MAP_H + 12 : 212, H = DIAL_Y + 168;
  const roadside = () => (
    <g>
      <clipPath id="tgView"><rect width="680" height="200" /></clipPath>
      <g clipPath="url(#tgView)">
        <rect width="680" height="200" fill="url(#tgSky)" />
        <circle cx="560" cy="44" r="15" fill="#fef9c3" opacity="0.9" /><circle cx="560" cy="44" r="34" fill="url(#tgGlow)" opacity="0.4" />
        <path d="M 0 118 Q 70 70 150 104 T 320 96 T 480 104 T 680 84 V 170 H 0 Z" fill="#243454" />
        <path d="M 0 134 Q 110 102 230 130 T 450 124 T 680 122 V 170 H 0 Z" fill="#1c3a3a" />
        {[30, 66, 250, 452, 640].map((x, i) => <g key={x} transform={`translate(${x} ${142 + (i % 2) * 4}) scale(${0.8 + (i % 3) * 0.15})`}><rect x="-2" y="-6" width="4" height="10" fill="#4a3426" /><path d="M -13 -4 L 0 -30 L 13 -4 Z M -10 -16 L 0 -40 L 10 -16 Z" fill="#14532d" /><path d="M 0 -40 L 10 -16 H 4 L 13 -4 H 0 Z" fill="#000000" opacity="0.25" /></g>)}
        <rect y="146" width="680" height="54" fill="#334155" /><rect y="146" width="680" height="54" fill="url(#tgShade)" /><rect y="144" width="680" height="4" fill="#94a3b8" />
        {Array.from({ length: 12 }, (_, k) => <rect key={k} x={k * 62 + 6} y="186" width="34" height="4" fill="#fde68a" opacity="0.8" />)}
        {/* the sign that says where the garages are */}
        <rect x="262" y="66" width="5" height="80" fill="#94a3b8" /><rect x="350" y="66" width="5" height="80" fill="#94a3b8" />
        <path d="M 236 32 l 5 -4 h 144 l -5 4 Z" fill="#93c5fd" /><rect x="236" y="32" width="144" height="58" rx="6" fill="#1d4ed8" stroke="#e2e8f0" strokeWidth="2" />
        <Drawn x="258" y="50" textAnchor="middle" dominantBaseline="middle" fontSize="24">🔧</Drawn><text x="319" y="56" textAnchor="middle" fontSize="18" fontWeight="700" fill="#ffffff">Garages</text>
        <text x="308" y="79" textAnchor="middle" fontSize="17" fill="#ffffff">every {every} km</text>
        <g transform={`translate(28 ${ROAD})`}>{truck()}</g>
        <g transform={`translate(430 ${ROAD})`}>{car(true)}</g>
        {/* the post beside the car */}
        <rect x="590" y="92" width="6" height="58" fill="#cbd5e1" /><rect x="590" y="92" width="6" height="58" fill="url(#tgShade)" />
        <path d="M 552 56 l 5 -4 h 82 l -5 4 Z" fill="#bbf7d0" /><rect x="552" y="56" width="82" height="42" rx="5" fill="#166534" stroke="#f8fafc" strokeWidth="2" />
        <text x="593" y="85" textAnchor="middle" fontSize={km > 99 ? 19 : 22} fontWeight="800" fill="#ffffff">{km} km</text>
      </g>
    </g>
  );

  // ---- the road, opened by Send ----
  const from = Math.max(0, low - 3 * every), to = from + 6 * every, MX0 = 52, MX1 = 628, RY = MAP_Y + 92;
  const mx = v => MX0 + ((Math.max(from - every * 0.45, Math.min(to + every * 0.45, v)) - from) / (to - from)) * (MX1 - MX0);
  const garageAt = g => (
    <g key={g} transform={`translate(${mx(g)} ${RY - 8})`}>
      <path d="M -19 -24 l 5 -5 h 38 l -5 5 Z" fill="#fca5a5" /><path d="M 19 -24 l 5 -5 v 26 l -5 5 Z" fill="#57534e" />
      <rect x="-19" y="-24" width="38" height="26" fill="#a8a29e" /><rect x="-19" y="-24" width="38" height="26" fill="url(#tgShade)" /><rect x="-19" y="-26" width="38" height="6" fill="#b91c1c" />
      <rect x="-12" y="-16" width="24" height="18" fill="#fde68a" /><path d="M -12 -12 h 24 M -12 -8 h 24" stroke="#b45309" strokeOpacity="0.5" />
      <text y="35" textAnchor="middle" fontSize="16" fontWeight="700" fill="#e2e8f0">{g}</text>
    </g>
  );
  const road = () => {
    const at = tow === null ? km : tow, a = mx(km), b = mx(at);
    return (
      <g>
        <rect x="12" y={MAP_Y} width="656" height={MAP_H} rx="12" fill={seen ? '#17301f' : '#111c31'} stroke="#475569" strokeWidth="2" strokeDasharray={seen ? undefined : '6 5'} />
        {!seen && <text x="340" y={MAP_Y + MAP_H / 2 + 6} textAnchor="middle" fontSize="16" fill="#94a3b8">Road map</text>}
        {seen && <g>
          {Array.from({ length: 7 }, (_, i) => garageAt(from + i * every))}
          <rect x="14" y={RY - 6} width="652" height="16" fill="#475569" /><rect x="14" y={RY - 6} width="652" height="16" fill="url(#tgShade)" />
          {Array.from({ length: 61 }, (_, i) => <line key={i} x1={mx(from + i * every / 10)} x2={mx(from + i * every / 10)} y1={RY - 6} y2={RY + (i % 10 ? 0 : 10)} stroke="#e2e8f0" strokeOpacity={i % 10 ? 0.5 : 1} strokeWidth={i % 10 ? 1 : 2} />)}
          {/* where the car stopped, and the tow from there */}
          <path d={`M ${a} ${RY - 2} V ${MAP_Y + 30}`} stroke="#f8fafc" strokeWidth="2" />
          <rect x={a - 30} y={MAP_Y + 8} width="60" height="24" rx="5" fill="#166534" stroke="#f8fafc" strokeWidth="1.5" /><text x={a} y={MAP_Y + 25} textAnchor="middle" fontSize="15" fontWeight="700" fill="#ffffff">{km} km</text>
          {tow !== null && a !== b && <line key={'t' + tow} className="tgTrail" x1={a} x2={b} y1={RY + 2} y2={RY + 2} pathLength="1" stroke="#fbbf24" strokeWidth="6" strokeLinecap="round" />}
          <circle key={'c' + tow} cx={a} cy={RY + 2} r="8" fill="#2563eb" stroke="#f8fafc" strokeWidth="2.5" className={tow !== null ? 'tgGo' : undefined} style={{ '--go': `${b - a}px`, pointerEvents: 'none' }} />
        </g>}
      </g>
    );
  };

  // ---- the dial: one drum for each digit, turned by the arrows above and below it ----
  const DW = 66, DX = 340 - (drums * (DW + 8) - 8) / 2 - (map ? 60 : 0);
  const arrow = (id, x, y, up, act) => (
    <g id={id} onPointerDown={act} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y + 2} width={DW} height="44" rx="10" fill="#0b1120" /><rect x={x} y={y} width={DW} height="44" rx="10" fill="#475569" stroke="#64748b" strokeWidth="1.5" /><rect x={x} y={y} width={DW} height="44" rx="10" fill="url(#tgShade)" />
      <path d={up ? `M ${x + DW / 2 - 13} ${y + 29} l 13 -15 13 15 Z` : `M ${x + DW / 2 - 13} ${y + 15} l 13 15 13 -15 Z`} fill="#e2e8f0" />
    </g>
  );
  const dialBox = () => {
    const w = drums * (DW + 8) - 8;
    return (
      <g>
        <rect x={DX - 92} y={DIAL_Y} width={w + 168} height="162" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x={DX - 14} y={DIAL_Y + 78} textAnchor="end" fontSize="16" fill="#cbd5e1">Garage</text><text x={DX - 14} y={DIAL_Y + 98} textAnchor="end" fontSize="16" fill="#cbd5e1">at</text>
        <text x={DX + w + 14} y={DIAL_Y + 90} fontSize="20" fontWeight="700" fill="#cbd5e1">km</text>
        {dial.map((d, i) => { const x = DX + i * (DW + 8); return (
          <g key={i}>
            {arrow(`up-${i + 1}`, x, DIAL_Y + 5, true, () => turn(i, 1))}
            <rect x={x} y={DIAL_Y + 54} width={DW} height="54" rx="5" fill="#f8fafc" /><rect x={x} y={DIAL_Y + 54} width={DW} height="54" rx="5" fill="url(#tgDrum)" />
            <text x={x + DW / 2} y={DIAL_Y + 96} textAnchor="middle" fontSize="42" fontWeight="800" fill="#0f172a">{d}</text>
            {arrow(`down-${i + 1}`, x, DIAL_Y + 113, false, () => turn(i, -1))}
          </g>); })}
        {map && <g id="send" onPointerDown={canSend ? send : undefined} style={{ cursor: canSend ? 'pointer' : 'default' }} opacity={canSend ? 1 : 0.4}>
          <rect x="530" y={DIAL_Y + 56} width="116" height="54" rx="12" fill="#7c2d12" /><rect x="530" y={DIAL_Y + 51} width="116" height="54" rx="12" fill="#ea580c" /><rect x="530" y={DIAL_Y + 51} width="116" height="54" rx="12" fill="url(#tgShade)" />
          <text x="588" y={DIAL_Y + 85} textAnchor="middle" fontSize="21" fontWeight="700" fill="#ffffff">Send</text>
        </g>}
      </g>
    );
  };

  return (
    <Panel title="Tow Truck" caption={map ? 'Tap the arrows to turn the dial. Press Send to start the tow truck.' : 'Tap the arrows to turn the dial.'}>
      <svg viewBox={`0 0 680 ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="tgShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.26" /><stop offset="0.45" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.34" /></linearGradient>
          <linearGradient id="tgDrum" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.55" /><stop offset="0.3" stopColor="#000" stopOpacity="0" /><stop offset="0.7" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.55" /></linearGradient>
          <linearGradient id="tgGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e0f2fe" /><stop offset="0.45" stopColor="#38bdf8" /><stop offset="1" stopColor="#0c4a6e" /></linearGradient>
          <linearGradient id="tgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1120" /><stop offset="0.5" stopColor="#1e2a52" /><stop offset="0.8" stopColor="#5b3a5e" /></linearGradient>
          <radialGradient id="tgGlow"><stop offset="0" stopColor="#fde68a" stopOpacity="0.9" /><stop offset="1" stopColor="#f59e0b" stopOpacity="0" /></radialGradient>
          <style>{`.tgPuff{animation:tgPuff 2.6s ease-out infinite;transform-box:fill-box;transform-origin:center;opacity:0}.tgPuff2{animation-delay:.85s}.tgPuff3{animation-delay:1.7s}@keyframes tgPuff{0%{transform:translate(0,0) scale(.5);opacity:.6}100%{transform:translate(14px,-44px) scale(1.9);opacity:0}}.tgBlink{animation:tgBlink 1s ease-in-out infinite}@keyframes tgBlink{50%{opacity:.25}}.tgTrail{stroke-dasharray:1;animation:tgTrail 1.6s ease-in-out both}@keyframes tgTrail{0%{stroke-dashoffset:1}100%{stroke-dashoffset:0}}.tgGo{animation:tgGo 1.6s ease-in-out both}@keyframes tgGo{0%{transform:translateX(0)}100%{transform:translateX(var(--go))}}`}</style>
        </defs>
        <rect width="680" height={H} fill="#0f172a" />
        {roadside()}
        {map && road()}
        {dialBox()}
      </svg>
    </Panel>
  );
}
