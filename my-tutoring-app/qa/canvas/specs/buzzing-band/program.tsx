function Display({ params, lumina }) {
  // A rubber band stretched over a wooden box on a table, a drum with rice beside a speaker, two banded boxes, or a
  // bell on a stand. The child pulls the band sideways and lets go (it blurs as it shakes; the shake dies away), drops
  // a finger on a thing to hold it still, turns the speaker up, or puts the sound tag on a band.
  // params.scene: 'band' | 'drum' | 'two' | 'bell'.
  // params.want (band): 'quietThenLoud' (the last two plucks are a quiet one, then a loud one) or 'stop' (the finger is on the band).
  // params.meter: draw the "how loud" bar. params.finger: a finger waits in its tray.
  // params.startAmp: how hard the band or bell shakes at the start (0: still). params.fade: seconds for the shake to die
  // down to about a third. params.lineAt (drum): how high above the skin the dashed line is. params.shaking (two):
  // which band is the one shaking, 'left' or 'right'.
  const scene = ['band', 'drum', 'two', 'bell'].includes(params?.scene) ? params.scene : 'band';
  const want = params?.want === 'stop' ? 'stop' : 'quietThenLoud';
  const meter = params?.meter === true;
  const finger = params?.finger === true;
  const startAmp = Number(params?.startAmp) || 0;
  const fade = Number(params?.fade) || 1.6;
  const lineAt = Number(params?.lineAt) || 55;
  const shakingSide = params?.shaking === 'right' ? 'right' : 'left';

  const QUIET_MAX = 30, LOUD_MIN = 55, MAX_UP = 90, MAX_DOWN = 60;
  const W = 680, H = 430, TABLE = 330;
  const clock = () => performance.now() / 1000;
  const svgRef = useRef(null);

  const [now, setNow] = useState(clock);
  useEffect(() => {
    let id = 0;
    const tick = () => { setNow(clock()); id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);

  const [ring, setRing] = useState(() => ({ amp: startAmp, at: clock() }));
  const [pull, setPull] = useState(null);
  const [plucks, setPlucks] = useState([]);
  const [fingerAt, setFingerAt] = useState(null); // { zone, x, y } or null (in the tray)
  const [fdrag, setFdrag] = useState(null);
  const [level, setLevel] = useState(0); // speaker 0..10
  const [tag, setTag] = useState(null); // 'left' | 'right' | null
  const [tdrag, setTdrag] = useState(null);

  const held = fingerAt && (fingerAt.zone === 'band' || fingerAt.zone === 'bell');
  const ampNow = held ? 0 : (() => { const a = ring.amp * Math.exp(-Math.max(0, now - ring.at) / fade); return a < 0.6 ? 0 : a; })();

  // ---------- geometry ----------
  const BOX = { x: 150, y: 236, w: 320, h: 94, dx: 36, dy: -30 };
  const BAND_Y = 221, BX1 = 178, BX2 = 482;
  const TWO = { left: { x: 70, y: 250, w: 220, h: 80 }, right: { x: 390, y: 250, w: 220, h: 80 } };
  const twoBand = b => ({ y: b.y - 13, x1: b.x + 22, x2: b.x + b.w + 8 });
  const TRAY = scene === 'bell' ? { x: 576, y: 176, w: 92, h: 124 } : { x: 566, y: 160, w: 96, h: 124 };
  const fingerHome = { x: TRAY.x + TRAY.w / 2, y: TRAY.y + TRAY.h - 22 };
  const FADER = { x: 75, top: 192, bottom: 318 };
  const knobY = FADER.bottom - (level / 10) * (FADER.bottom - FADER.top);
  const DRUM = { cx: 520, skin: 252, rx: 100, ry: 24 };
  const riceUp = level * 10; // how high every grain's jump peaks above the skin
  const HANG = { x: 340, y: 92 };

  // ---------- the child's moves ----------
  const pluckable = scene === 'band';
  const bandDown = e => {
    if (!pluckable || held) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setPull(0);
    setRing({ amp: 0, at: clock() });
  };
  const bandMove = e => {
    if (pull === null) return;
    const p = svgPoint(svgRef.current, e);
    setPull(Math.max(-MAX_UP, Math.min(MAX_DOWN, p.y - BAND_Y)));
  };
  const bandUp = () => {
    if (pull === null) return;
    const a = Math.abs(pull);
    setPull(null);
    if (a >= 4) { setPlucks(ps => [...ps, Math.round(a)]); setRing({ amp: a, at: clock() }); }
  };

  const zoneOf = p => {
    if (scene === 'band') {
      if (Math.abs(p.y - BAND_Y) <= 28 && p.x >= BX1 - 6 && p.x <= BX2 + 6) return { zone: 'band', x: Math.max(BX1 + 14, Math.min(BX2 - 14, p.x)), y: BAND_Y };
      const onTop = p.y >= BOX.y + BOX.dy && p.y < BOX.y && p.x >= BOX.x && p.x <= BOX.x + BOX.w + BOX.dx;
      const onFront = p.y >= BOX.y && p.y <= BOX.y + BOX.h && p.x >= BOX.x && p.x <= BOX.x + BOX.w + BOX.dx;
      // A finger on the box rests low on its front, so it never reads as touching the band.
      if (onTop || onFront) return { zone: 'box', x: Math.min(BOX.x + BOX.w - 20, p.x), y: Math.max(p.y, BOX.y + 70) };
    }
    if (scene === 'bell') {
      if (p.x >= 320 && p.x <= 360 && p.y >= 86 && p.y < 128) return { zone: 'strap', x: HANG.x, y: Math.max(102, p.y) };
      if (p.x >= 258 && p.x <= 422 && p.y >= 128 && p.y <= 280) return { zone: 'bell', x: p.x, y: Math.max(150, p.y) };
      if (p.y >= 56 && p.y <= 100 && p.x >= 118 && p.x <= 562) return { zone: 'stand', x: p.x, y: 70 };
      if ((p.x >= 112 && p.x <= 154 || p.x >= 528 && p.x <= 570) && p.y >= 60 && p.y <= TABLE) return { zone: 'stand', x: p.x < 340 ? 133 : 549, y: p.y };
    }
    return null;
  };
  const fingerDrop = p => {
    setFdrag(null);
    const z = zoneOf(p);
    setFingerAt(z);
    if (z && (z.zone === 'band' || z.zone === 'bell')) setRing({ amp: 0, at: clock() });
  };
  const tagDrop = p => {
    setTdrag(null);
    // A drop near where the tag waits (or a tap on it) leaves it there.
    setTag(p.y > 20 && p.y < 360 && Math.abs(p.x - W / 2) > 60 ? (p.x < W / 2 ? 'left' : 'right') : null);
  };

  // ---------- goal and scene ----------
  const shakeWords = a => (a >= LOUD_MIN ? 'shaking hard, a wide blur' : a >= 20 ? 'shaking' : a > 0 ? 'shaking a little, a thin blur' : 'still');
  const pullWords = a => (a <= QUIET_MAX ? 'a small pull' : a >= LOUD_MIN ? 'a big pull' : 'a middle pull');
  const zoneWords = z => (!z ? 'in its tray' : z.zone === 'band' ? 'pressing on the rubber band' : z.zone === 'box' ? 'on the wooden box, not on the band' : z.zone === 'bell' ? 'on the side of the bell' : z.zone === 'strap' ? 'on the strap the bell hangs from' : 'on the wooden stand');
  const levelWords = l => (l === 0 ? 'off' : l <= 3 ? 'turned up a little' : l <= 6 ? 'turned up half way' : 'turned up high');

  const n = plucks.length;
  let met = false;
  if (scene === 'band') met = want === 'stop' ? !!fingerAt && fingerAt.zone === 'band' : n >= 2 && plucks[n - 2] <= QUIET_MAX && plucks[n - 1] >= LOUD_MIN;
  if (scene === 'drum') met = riceUp > lineAt;
  if (scene === 'two') met = tag === shakingSide;
  if (scene === 'bell') met = !!fingerAt && fingerAt.zone === 'bell';

  useEffect(() => {
    lumina.goal(met);
    const a = ampNow;
    const facts = {};
    if (scene === 'band') {
      facts.view = 'a rubber band stretched across the top of a wooden box on a table';
      facts.band = pull !== null ? 'being pulled to one side' : shakeWords(a);
      facts.plucks = plucks.slice(-3).map(pullWords);
      if (meter) facts.howLoudBar = a === 0 ? 'empty' : a >= LOUD_MIN ? 'nearly full' : a <= QUIET_MAX ? 'a little lit' : 'half lit';
      if (finger) facts.finger = zoneWords(fingerAt);
    }
    if (scene === 'drum') {
      facts.view = 'a speaker with a volume slider, and a drum with rice on its skin and a dashed line above it';
      facts.speaker = levelWords(level);
      facts.rice = level === 0 ? 'sitting still on the drum' : riceUp > lineAt ? 'jumping above the dashed line' : 'jumping a little, below the dashed line';
    }
    if (scene === 'two') {
      const words = side => (side === shakingSide ? 'shaking fast, blurred' : 'pulled far to one side by a finger and held still');
      facts.view = 'two wooden boxes, each with a rubber band across the top';
      facts.leftBand = words('left');
      facts.rightBand = words('right');
      facts.soundTag = tag ? 'on the ' + tag + ' band' : 'not placed yet';
    }
    if (scene === 'bell') {
      facts.view = 'a bell hanging by a strap from a wooden stand';
      facts.bell = a > 0 ? 'ringing, shaking from side to side' : 'still';
      facts.finger = zoneWords(fingerAt);
    }
    lumina.scene(facts);
  }, [met, plucks, pull, fingerAt, level, tag, ring]);

  // ---------- drawing ----------
  const box3d = (b, dx, dy, front, top, side, id) => (
    <g id={id}>
      <ellipse cx={b.x + b.w / 2 + dx / 2} cy={b.y + b.h + 4} rx={b.w / 2 + 30} ry="12" fill="#000" opacity="0.4" filter="url(#soft)" />
      <polygon points={`${b.x + b.w},${b.y} ${b.x + b.w + dx},${b.y + dy} ${b.x + b.w + dx},${b.y + b.h + dy} ${b.x + b.w},${b.y + b.h}`} fill={side} />
      <polygon points={`${b.x},${b.y} ${b.x + b.w},${b.y} ${b.x + b.w + dx},${b.y + dy} ${b.x + dx},${b.y + dy}`} fill={top} />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={front} />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="url(#shade)" />
      {[0.33, 0.66].map(f => <line key={f} x1={b.x + 6} x2={b.x + b.w - 6} y1={b.y + b.h * f} y2={b.y + b.h * f + 2} stroke="#000" strokeOpacity="0.12" strokeWidth="2" />)}
      <line x1={b.x} y1={b.y} x2={b.x + b.w} y2={b.y} stroke="#fde68a" strokeOpacity="0.8" strokeWidth="2" />
      <path d={`M ${b.x} ${b.y} V ${b.y + b.h} H ${b.x + b.w} V ${b.y} M ${b.x + b.w} ${b.y + b.h} L ${b.x + b.w + dx} ${b.y + b.h + dy} V ${b.y + dy} H ${b.x + dx} L ${b.x} ${b.y}`} fill="none" stroke="#fde68a" strokeOpacity="0.45" strokeWidth="1.5" strokeLinejoin="round" />
    </g>
  );
  const peg = (x, y) => (
    <g key={'peg' + x}>
      <ellipse cx={x} cy={y + 6} rx="9" ry="4" fill="#000" opacity="0.35" />
      <rect x={x - 7} y={y - 14} width="14" height="20" rx="3" fill="#a8a29e" />
      <rect x={x - 7} y={y - 14} width="14" height="20" rx="3" fill="url(#cyl)" />
      <ellipse cx={x} cy={y - 14} rx="7" ry="3" fill="#e7e5e4" />
    </g>
  );
  // A band from x1 to x2 at y, pulled by `d` in the middle, shaking with amplitude `a` (a blur between two curves).
  const band = (x1, x2, y, d, a, keyId) => {
    const xm = (x1 + x2) / 2;
    const wob = a > 0 ? a * Math.sin(now * 47) : 0;
    return (
      <g key={keyId} pointerEvents="none">
        {a > 0 && <path d={`M ${x1} ${y} Q ${xm} ${y - 2 * a} ${x2} ${y} Q ${xm} ${y + 2 * a} ${x1} ${y} Z`} fill="#fb923c" opacity="0.22" />}
        {a > 0 && <path d={`M ${x1} ${y} Q ${xm} ${y - 2 * a} ${x2} ${y}`} fill="none" stroke="#fdba74" strokeWidth="3" opacity="0.5" />}
        {a > 0 && <path d={`M ${x1} ${y} Q ${xm} ${y + 2 * a} ${x2} ${y}`} fill="none" stroke="#fdba74" strokeWidth="3" opacity="0.5" />}
        <path d={`M ${x1} ${y} Q ${xm} ${y + 2 * (d + wob)} ${x2} ${y}`} fill="none" stroke="#7c2d12" strokeWidth="7" strokeLinecap="round" opacity="0.45" transform="translate(2 4)" />
        <path d={`M ${x1} ${y} Q ${xm} ${y + 2 * (d + wob)} ${x2} ${y}`} fill="none" stroke="#f97316" strokeWidth="6" strokeLinecap="round" />
        <path d={`M ${x1} ${y - 1.5} Q ${xm} ${y - 1.5 + 2 * (d + wob)} ${x2} ${y - 1.5}`} fill="none" stroke="#fed7aa" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
      </g>
    );
  };
  const fingerArt = () => (
    <g>
      <ellipse cx="2" cy="4" rx="14" ry="5" fill="#000" opacity="0.25" />
      <rect x="-14" y="-74" width="28" height="78" rx="14" fill="#f2b896" stroke="#ffe3d1" strokeWidth="2" />
      <rect x="-14" y="-74" width="28" height="78" rx="14" fill="url(#cyl)" opacity="0.7" />
      <rect x="-8" y="-24" width="16" height="20" rx="7" fill="#fde4d3" stroke="#d9a283" strokeWidth="1.2" />
      <path d="M -10 -44 q 10 4 20 0 M -10 -54 q 10 4 20 0" stroke="#b97a58" strokeWidth="1.5" fill="none" />
    </g>
  );

  const finger0 = fdrag || fingerAt || fingerHome;
  const fingerEl = finger && (
    <Handle id="finger" x={finger0.x} y={finger0.y} r={26}
      onDrag={p => setFdrag({ x: p.x, y: p.y })} onDrop={fingerDrop}>
      {fingerArt()}
    </Handle>
  );
  // A finger on the box front is drawn behind the band, so the shaking band passes in front of it, not through it.
  const behind = !fdrag && !!fingerAt && fingerAt.zone === 'box';
  const trayEl = finger && (
    <g>
      <rect x={TRAY.x} y={TRAY.y} width={TRAY.w} height={TRAY.h} rx="14" fill="#22365e" stroke="#8fb4e8" strokeOpacity="0.75" strokeWidth="2" />
      {fingerAt && <rect x={TRAY.x + 10} y={TRAY.y + 10} width={TRAY.w - 20} height={TRAY.h - 20} rx="10" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />}
    </g>
  );

  // A speaker sign for the loudness scale: a small plain shape, with waves for loud.
  const spk = (x, y, k, loud) => <g transform={`translate(${x} ${y}) scale(${k})`} pointerEvents="none"><path d="M -9 -4 H -4 L 3 -10 V 10 L -4 4 H -9 Z" fill="#dbeafe" /><path d={loud ? 'M 7 -5 Q 11 0 7 5 M 11 -9 Q 18 0 11 9' : 'M 7 -4 Q 10 0 7 4'} fill="none" stroke="#dbeafe" strokeWidth="2.4" strokeLinecap="round" /></g>;
  const room = (
    <g>
      <rect width={W} height={H} fill="#14233f" />
      {/* a wainscot wall at night, a lamp's warm light on it, and a plank table */}
      <rect width={W} height={TABLE} fill={Art.fill.shade} opacity="0.7" />
      {Array.from({ length: 9 }, (_, k) => <line key={'w' + k} x1={k * 85} y1="0" x2={k * 85} y2={TABLE} stroke="#6f97d6" strokeOpacity="0.16" strokeWidth="2" />)}
      <line x1="0" y1={TABLE - 76} x2={W} y2={TABLE - 76} stroke="#6f97d6" strokeOpacity="0.3" strokeWidth="3" />
      <rect x="0" y={TABLE} width={W} height={H - TABLE} fill={Art.fill.wood} />
      <rect x="0" y={TABLE} width={W} height={H - TABLE} fill="url(#shade)" />
      <line x1="0" y1={TABLE} x2={W} y2={TABLE} stroke="#e0a26a" strokeWidth="2.5" />
      <path d={`M 0 ${TABLE + 26} H ${W}`} stroke="#3b1f0c" strokeWidth="2" opacity="0.7" />
      {[60, 260, 440, 590].map(x => <path key={x} d={`M ${x} ${TABLE + 13} h 70`} stroke="#e0a26a" strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />)}
    </g>
  );

  const meterEl = meter && (
    <g>
      <rect x="24" y="22" width="312" height="70" rx="14" fill="#22365e" stroke="#8fb4e8" strokeOpacity="0.75" strokeWidth="2" />
      <text x="40" y="48" fill="#cbd5e1" fontSize="16" fontWeight="700">how loud</text>
      {spk(49, 71, 0.85, false)}
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={70 + i * 22} y="60" width="18" height="22" rx="4"
          fill={ampNow > 0 && i < Math.ceil((ampNow / MAX_UP) * 10) ? '#fbbf24' : '#334155'} stroke="#475569" strokeWidth="1" />
      ))}
      {spk(305, 71, 0.85, true)}
    </g>
  );

  let world = null;
  if (scene === 'band') {
    const d = pull !== null ? pull / 2 : 0;
    world = (
      <g>
        {box3d(BOX, BOX.dx, BOX.dy, '#a16207', '#ca8a04', '#78350f', 'box')}
        <rect id="box-front" x={BOX.x + 20} y={BOX.y + 40} width={BOX.w - 40} height={BOX.h - 50} fill="transparent" pointerEvents="none" />
        <ellipse cx="330" cy={BAND_Y} rx="58" ry="10" fill="#1c0a02" />
        <ellipse cx="330" cy={BAND_Y + 2} rx="52" ry="7" fill="#000" opacity="0.6" />
        {peg(BX1, BAND_Y)}{peg(BX2, BAND_Y)}
        {behind && fingerEl}
        {band(BX1, BX2, BAND_Y, d, pull !== null ? 0 : ampNow, 'b')}
        <rect id="band" x={BX1} y={BAND_Y - 34} width={BX2 - BX1} height="68" fill="transparent"
          style={{ cursor: held ? 'default' : 'grab', touchAction: 'none' }}
          onPointerDown={bandDown} onPointerMove={bandMove} onPointerUp={bandUp} onPointerCancel={() => setPull(null)} />
      </g>
    );
  }

  if (scene === 'two') {
    world = (
      <g>
        {['left', 'right'].map(side => {
          const b = TWO[side], bb = twoBand(b), shaking = side === shakingSide, xm = (bb.x1 + bb.x2) / 2;
          return (
            <g key={side}>
              {box3d(b, 30, -26, '#a16207', '#ca8a04', '#78350f', 'box-' + side)}
              <ellipse cx={xm + 6} cy={bb.y} rx="44" ry="8" fill="#1c0a02" />
              {peg(bb.x1, bb.y)}{peg(bb.x2, bb.y)}
              {shaking ? band(bb.x1, bb.x2, bb.y, 0, 30, 'b' + side) : (
                <g pointerEvents="none">
                  <polyline points={`${bb.x1},${bb.y} ${xm},${bb.y - 46} ${bb.x2},${bb.y}`} fill="none" stroke="#7c2d12" strokeWidth="7" opacity="0.45" transform="translate(2 4)" />
                  <polyline points={`${bb.x1},${bb.y} ${xm},${bb.y - 46} ${bb.x2},${bb.y}`} fill="none" stroke="#f97316" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
                  <g transform={`translate(${xm} ${bb.y - 42})`}>{fingerArt()}</g>
                </g>
              )}
              <rect id={'band-' + side} x={b.x} y="40" width={b.w + 30} height={b.y + b.h - 40} fill="transparent" pointerEvents="none" />
              <rect x={xm - 46} y="38" width="92" height="64" rx="12" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
            </g>
          );
        })}
      </g>
    );
  }

  if (scene === 'drum') {
    const sh = level > 0 ? 1 + level * 0.25 : 0;
    const rice = [[-62, 4], [-40, -6], [-22, 8], [-4, -2], [16, 6], [34, -7], [52, 3], [70, -3]];
    world = (
      <g>
        {/* volume slider on its own little stand */}
        {box3d({ x: 46, y: 170, w: 58, h: 160 }, 18, -16, '#334155', '#475569', '#1e293b', 'fader-box')}
        <rect x={FADER.x - 5} y={FADER.top} width="10" height={FADER.bottom - FADER.top} rx="5" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
        {Array.from({ length: 11 }, (_, i) => <line key={i} x1={FADER.x + 10} x2={FADER.x + 18} y1={FADER.bottom - i * 12.6} y2={FADER.bottom - i * 12.6} stroke="#94a3b8" strokeWidth="1.5" />)}
        {spk(73, 135, 1, true)}
        {spk(74, 355, 1, false)}
        {/* speaker cabinet */}
        {box3d({ x: 140, y: 160, w: 170, h: 170 }, 26, -22, '#27272a', '#3f3f46', '#18181b', 'speaker')}
        <circle cx="225" cy="245" r="66" fill="#18181b" stroke="#52525b" strokeWidth="3" />
        {sh > 0 && <circle cx="225" cy="245" r={58 + sh} fill="none" stroke="#a1a1aa" strokeWidth="2" opacity="0.35" />}
        <circle cx="225" cy="245" r={56 + (sh > 0 ? Math.sin(now * 40) * sh * 0.6 : 0)} fill="url(#cone)" />
        <circle cx="225" cy="245" r="20" fill="#52525b" />
        <circle cx="219" cy="239" r="7" fill="#a1a1aa" opacity="0.5" />
        {[0, 1, 2, 3].map(i => <circle key={i} cx={[154, 296, 154, 296][i]} cy={[174, 174, 316, 316][i]} r="4" fill="#71717a" />)}
        {level > 0 && [128, 152, 176].map((r, i) => (
          <path key={r} d={`M ${225 + r * Math.cos(0.42)} ${245 - r * Math.sin(0.42)} A ${r} ${r} 0 0 1 ${225 + r * Math.cos(0.42)} ${245 + r * Math.sin(0.42)}`}
            fill="none" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" opacity={Math.min(0.75, level * 0.08) * (1 - i * 0.2)} />
        ))}
        {/* drum */}
        <ellipse cx={DRUM.cx + 8} cy={TABLE + 4} rx="118" ry="14" fill="#000" opacity="0.4" filter="url(#soft)" />
        <path d={`M ${DRUM.cx - DRUM.rx} ${DRUM.skin} L ${DRUM.cx - DRUM.rx} ${TABLE - 6} A ${DRUM.rx} ${DRUM.ry} 0 0 0 ${DRUM.cx + DRUM.rx} ${TABLE - 6} L ${DRUM.cx + DRUM.rx} ${DRUM.skin} Z`} fill="#b91c1c" stroke="#fca5a5" strokeWidth="1.6" />
        <path d={`M ${DRUM.cx - DRUM.rx} ${DRUM.skin} L ${DRUM.cx - DRUM.rx} ${TABLE - 6} A ${DRUM.rx} ${DRUM.ry} 0 0 0 ${DRUM.cx + DRUM.rx} ${TABLE - 6} L ${DRUM.cx + DRUM.rx} ${DRUM.skin} Z`} fill="url(#cyl)" />
        {[-70, -35, 0, 35, 70].map(o => <path key={o} d={`M ${DRUM.cx + o} ${DRUM.skin + 16} L ${DRUM.cx + o + 18} ${TABLE - 16} L ${DRUM.cx + o - 18} ${TABLE - 16} Z`} fill="none" stroke="#fde68a" strokeWidth="2" opacity="0.7" />)}
        <path d={`M ${DRUM.cx - DRUM.rx} ${TABLE - 12} A ${DRUM.rx} ${DRUM.ry} 0 0 0 ${DRUM.cx + DRUM.rx} ${TABLE - 12}`} fill="none" stroke="#d4d4d8" strokeWidth="6" />
        <ellipse cx={DRUM.cx} cy={DRUM.skin} rx={DRUM.rx + 2} ry={DRUM.ry + 2} fill="#d4d4d8" />
        <ellipse cx={DRUM.cx} cy={DRUM.skin} rx={DRUM.rx - 4} ry={DRUM.ry - 3} fill="#f5f5f4" />
        {level > 0 && <ellipse cx={DRUM.cx} cy={DRUM.skin} rx={DRUM.rx - 4} ry={DRUM.ry - 3 + level * 0.5} fill="none" stroke="#a8a29e" strokeWidth="1.5" opacity="0.6" />}
        <ellipse cx={DRUM.cx - 30} cy={DRUM.skin - 6} rx="40" ry="6" fill="#fff" opacity="0.5" />
        <line id="line" x1={DRUM.cx - 128} x2={DRUM.cx + 128} y1={DRUM.skin - lineAt} y2={DRUM.skin - lineAt} stroke="#e2e8f0" strokeWidth="3" strokeDasharray="10 7" />
        {rice.map(([ox, oy], i) => {
          const base = DRUM.skin + oy * 0.9;
          // Every grain peaks at the same height above the skin (within 1.5px), so what is drawn agrees with the goal.
          const hop = riceUp > 0 ? riceUp + oy * 0.9 + ((i % 3) - 1) * 1.5 : 0;
          const y = base - hop * Math.abs(Math.sin(now * 7 + i * 0.8));
          return (
            <g key={i} pointerEvents="none">
              {level > 0 && <line x1={DRUM.cx + ox} x2={DRUM.cx + ox} y1={base} y2={base - hop} stroke="#fefce8" strokeWidth="2" strokeDasharray="2 4" opacity="0.45" />}
              <ellipse cx={DRUM.cx + ox} cy={y} rx="5" ry="3" fill="#fefce8" stroke="#a8a29e" strokeWidth="0.8" transform={`rotate(${i * 37} ${DRUM.cx + ox} ${y})`} />
            </g>
          );
        })}
        <Handle id="speaker-knob" x={FADER.x} y={knobY} r={22}
          onDrag={p => setLevel(Math.round(Math.max(0, Math.min(10, (FADER.bottom - p.y) / ((FADER.bottom - FADER.top) / 10)))))}
          onDrop={p => setLevel(Math.round(Math.max(0, Math.min(10, (FADER.bottom - p.y) / ((FADER.bottom - FADER.top) / 10)))))}>
          <rect x="-24" y="-13" width="48" height="26" rx="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
          <rect x="-24" y="-13" width="48" height="26" rx="6" fill="url(#shade)" />
          <line x1="-16" x2="16" y1="0" y2="0" stroke="#334155" strokeWidth="3" />
        </Handle>
      </g>
    );
  }

  if (scene === 'bell') {
    const swing = ampNow > 0 ? ampNow * 0.09 : 0;
    const BELL_D = 'M 302 140 Q 304 128 340 126 Q 376 128 378 140 L 386 222 Q 392 252 416 262 Q 340 280 264 262 Q 288 252 294 222 Z';
    const angle = swing * Math.sin(now * 18);
    const bellShape = (
      <g>
        <path d="M 302 140 Q 304 128 340 126 Q 376 128 378 140 L 386 222 Q 392 252 416 262 Q 340 280 264 262 Q 288 252 294 222 Z" fill="#d4a017" />
        <path d="M 302 140 Q 304 128 340 126 Q 376 128 378 140 L 386 222 Q 392 252 416 262 Q 340 280 264 262 Q 288 252 294 222 Z" fill="url(#brass)" />
        <path d="M 316 146 Q 314 200 300 248" stroke="#fef3c7" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.55" />
        <path d="M 292 230 Q 340 240 388 230" stroke="#92400e" strokeWidth="2" fill="none" opacity="0.6" />
        <ellipse cx="340" cy="264" rx="74" ry="9" fill="#78350f" />
        <line x1="340" y1="250" x2="340" y2="272" stroke="#57534e" strokeWidth="3" />
        <circle cx="340" cy="276" r="9" fill="#57534e" />
        <circle cx="337" cy="273" r="3" fill="#a8a29e" />
      </g>
    );
    world = (
      <g>
        {/* stand: two posts and a crossbar, each with a lit top face */}
        <ellipse cx="133" cy={TABLE + 2} rx="44" ry="9" fill="#000" opacity="0.4" filter="url(#soft)" />
        <ellipse cx="549" cy={TABLE + 2} rx="44" ry="9" fill="#000" opacity="0.4" filter="url(#soft)" />
        {[[112, 60, 30, TABLE - 60], [528, 60, 30, TABLE - 60]].map(([x, y, w, h]) => (
          <g key={x}>
            <polygon points={`${x + w},${y} ${x + w + 12},${y - 10} ${x + w + 12},${y + h - 10} ${x + w},${y + h}`} fill="#5b3413" />
            <rect x={x} y={y} width={w} height={h} fill="#8b5a2b" />
            <rect x={x} y={y} width={w} height={h} fill="url(#cyl)" />
          </g>
        ))}
        <polygon points={`112,60 570,60 582,50 124,50`} fill="#b07a45" />
        <rect x="112" y="60" width="458" height="28" fill="#8b5a2b" />
        <rect x="112" y="60" width="458" height="28" fill="url(#shade)" />
        {[130, 552].map(x => <circle key={x} cx={x} cy="74" r="3" fill="#3f2a14" />)}
        {/* the strap and the hook */}
        <rect x="330" y="88" width="20" height="44" rx="4" fill="#57534e" />
        <rect x="330" y="88" width="20" height="44" rx="4" fill="url(#cyl)" />
        <circle cx="340" cy="94" r="6" fill="#a8a29e" stroke="#57534e" strokeWidth="2" />
        <rect id="bell-strap" x="322" y="92" width="36" height="36" fill="transparent" pointerEvents="none" />
        {swing > 0 && [swing, -swing].map(r => (
          <path key={r} d={BELL_D} fill="#fde68a" opacity="0.28" stroke="#fde68a" strokeOpacity="0.5" strokeWidth="2" transform={`rotate(${r} ${HANG.x} ${HANG.y})`} />
        ))}
        <ellipse cx={340} cy={TABLE + 2} rx="70" ry="7" fill="#000" opacity="0.25" filter="url(#soft)" />
        <g transform={`rotate(${angle} ${HANG.x} ${HANG.y})`}>{bellShape}</g>
        <rect id="bell-body" x="290" y="150" width="100" height="100" fill="transparent" pointerEvents="none" />
      </g>
    );
  }

  const tag0 = tdrag || (tag ? { x: (twoBand(TWO[tag]).x1 + twoBand(TWO[tag]).x2) / 2, y: 70 } : { x: W / 2, y: 70 });

  return (
    <Panel title="Buzzing Band" caption={scene === 'drum' ? 'Slide the speaker up or down.' : scene === 'two' ? 'Drag the sound tag onto a band.' : scene === 'bell' ? 'Drag the finger onto the picture.' : finger ? 'Pull the band and let go. Drag the finger onto the picture.' : 'Pull the band and let go.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id="cyl" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#000" stopOpacity="0.35" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="0.25" />
            <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="brass" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#78350f" stopOpacity="0.5" />
            <stop offset="0.35" stopColor="#fff7d6" stopOpacity="0.35" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#451a03" stopOpacity="0.55" />
          </linearGradient>
          <radialGradient id="cone" cx="0.45" cy="0.4" r="0.6">
            <stop offset="0" stopColor="#71717a" />
            <stop offset="1" stopColor="#27272a" />
          </radialGradient>
          <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>
        <Art.Defs />
        {room}
        {meterEl}
        {trayEl}
        {world}
        {scene === 'two' && (
          <Handle id="tag" x={tag0.x} y={tag0.y} r={30} onDrag={p => setTdrag({ x: p.x, y: p.y })} onDrop={tagDrop}>
            <rect x="-40" y="-28" width="80" height="56" rx="12" fill="#2b4475" stroke="#8fb4e8" strokeWidth="2" />
            {spk(-4, 0, 1.6, true)}
          </Handle>
        )}
        {!behind && fingerEl}
      </svg>
    </Panel>
  );
}
