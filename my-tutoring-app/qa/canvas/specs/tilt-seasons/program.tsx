function Display({ params, lumina }) {
  // Earth's path round the Sun seen a little from the side, so the round path looks flat. Earth's axis leans the same
  // way (top to the right) all year. The child drags Earth along the path; it stops at one of 8 places.
  // Place angle t: 0 = right of the Sun, 90 = in front, 180 = left, 270 = behind. The Sun sits a little right of the
  // path's middle, so Earth is a little nearer the Sun on the right, where the north half leans away (as in January).
  // Noon Sun height at latitude L: 90 - |L - d|, d = -23.5 cos t (the latitude where the noon Sun is straight up).
  // params.houses: [{ name, lat }] (1-2; north positive); params.start: Earth's starting place angle;
  // params.want: 'summer' | 'winter' | 'even' (spring or fall at every house) | 'spring' | 'fall' (north, with the way arrow); params.showWay: draw the arrow for the way Earth goes; params.who: house the goal is about;
  // params.showSky: show the noon Sun as seen from the first house.
  const houses = (Array.isArray(params?.houses) && params.houses.length ? params.houses : [{ name: 'home', lat: 45 }]).slice(0, 2);
  const start = typeof params?.start === 'number' ? params.start : 90;
  const want = typeof params?.want === 'string' ? params.want : 'summer';
  const who = typeof params?.who === 'string' ? params.who : houses[0].name;
  const showSky = params?.showSky === true;
  const showWay = params?.showWay === true;
  const hasSouth = houses.some((h) => h.lat < 0);

  const W = 680, H = 430, OX = 330, OY = 250, RX = 250, RY = 80, SX = 348, SR = 46, ER = 46, TILT = 23.5;
  const norm = (a) => ((a % 360) + 360) % 360;
  const rad = (a) => (a * Math.PI) / 180;
  const [t, setT] = useState(norm(start));
  const pos = (a) => ({ x: OX + RX * Math.cos(rad(a)), y: OY + RY * Math.sin(rad(a)) });
  const snapped = Math.round(t / 45) * 45 % 360;
  const dec = -TILT * Math.cos(rad(t));
  const noon = (lat) => 90 - Math.abs(lat - dec);

  const placeWords = (a) => {
    const n = norm(Math.round(a / 45) * 45);
    return { 0: 'right of the Sun', 45: 'front right', 90: 'in front of the Sun', 135: 'front left', 180: 'left of the Sun', 225: 'back left', 270: 'behind the Sun', 315: 'back right' }[n];
  };
  const leanWords = () => {
    if (Math.abs(dec) < 1) return 'sideways: neither half leans toward the Sun';
    if (Math.abs(dec) > 20) return dec > 0 ? 'the north half leans toward the Sun' : 'the north half leans away from the Sun';
    return dec > 0 ? 'the north half leans partly toward the Sun' : 'the north half leans partly away from the Sun';
  };
  const heightWords = (e) => (e >= 60 ? 'high' : e <= 30 ? 'low' : 'part way up');

  useEffect(() => {
    const h = houses.find((x) => x.name === who) || houses[0];
    const leansToward = h.lat * dec > 0 && Math.abs(dec) > 20;
    const leansAway = h.lat * dec < 0 && Math.abs(dec) > 20;
    const exact = Math.abs(t - snapped) < 0.5 || Math.abs(t - snapped - 360) < 0.5;
    const met = exact && (want === 'summer' ? leansToward : want === 'winter' ? leansAway : want === 'fall' ? snapped === 90 : want === 'spring' ? snapped === 270 : Math.abs(dec) < 1);
    lumina.goal(met);
    const s = {
      view: 'Earth on its path round the Sun, seen a little from the side; Earth\'s axis leans the same way all year, top to the right',
      earthIs: placeWords(t),
      lean: leanWords(),
      distance: Math.abs(Math.cos(rad(t))) < 0.4 ? 'middle distance from the Sun' : (Math.cos(rad(t)) > 0 ? 'a little nearer the Sun than on the left' : 'a little farther from the Sun than on the right'),
      houses: houses.map((x) => ({ name: x.name, half: x.lat >= 0 ? 'north half' : 'south half' })),
    };
    if (showWay) s.arrow = 'Earth moves along its path the way the arrow points: from right of the Sun round behind it, then left, then in front';
    if (showSky) s.noonSunAtFirstHouse = heightWords(noon(houses[0].lat)) + ' in the sky';
    lumina.scene(s);
  }, [t]);

  const toAngle = (p) => norm((Math.atan2((p.y - OY) / RY, (p.x - OX) / RX) * 180) / Math.PI);
  const drag = (p) => setT(toAngle(p));
  const drop = (p) => setT(norm(Math.round(toAngle(p) / 45) * 45));

  const e = pos(t);
  const behind = Math.sin(rad(t)) < -0.05;
  // Earth on the front half covers the Sun's middle, so the Sun's name moves above it there.
  const inFront = Math.sin(rad(t)) > 0.5;

  // Lit part of Earth as the viewer sees it: the Sun's direction from Earth has a sideways part (-cos t) and a part
  // toward the viewer (-sin t). cosA = -sin t: 1 = the whole face lit, -1 = the whole face dark.
  const litPath = () => {
    const cosA = -Math.sin(rad(t));
    const side = -Math.cos(rad(t));
    const r = ER, rx = Math.abs(cosA) * r;
    if (cosA > 0.995) return 'M ' + -r + ' 0 A ' + r + ' ' + r + ' 0 1 1 ' + r + ' 0 A ' + r + ' ' + r + ' 0 1 1 ' + -r + ' 0 Z';
    if (cosA < -0.995) return '';
    if (side >= 0) return 'M 0 ' + -r + ' A ' + r + ' ' + r + ' 0 0 1 0 ' + r + ' A ' + rx + ' ' + r + ' 0 0 ' + (cosA > 0 ? 1 : 0) + ' 0 ' + -r + ' Z';
    return 'M 0 ' + -r + ' A ' + r + ' ' + r + ' 0 0 0 0 ' + r + ' A ' + rx + ' ' + r + ' 0 0 ' + (cosA > 0 ? 0 : 1) + ' 0 ' + -r + ' Z';
  };

  const earth = (
    <Handle id="earth" x={e.x} y={e.y} r={ER} onDrag={drag} onDrop={drop}>
      <circle cx="0" cy="0" r={ER} fill="#1e3a5f" stroke="#94a3b8" strokeWidth="2" />
      <path d={litPath()} fill="#60a5fa" />
      <g transform={'rotate(' + TILT + ')'}>
        <line x1="0" y1={-ER - 14} x2="0" y2={ER + 14} stroke="#e2e8f0" strokeWidth="4" />
        <line x1={-ER} y1="0" x2={ER} y2="0" stroke="#e2e8f0" strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="5 4" />
        <text x="0" y={-ER - 22} fill="#e2e8f0" stroke="#0f172a" strokeWidth="4" paintOrder="stroke" fontSize="18" fontWeight="700" textAnchor="middle" transform={'rotate(' + -TILT + ' 0 ' + (-ER - 28) + ')'}>N</text>
        {hasSouth && <text x="0" y={ER + 34} fill="#e2e8f0" stroke="#0f172a" strokeWidth="4" paintOrder="stroke" fontSize="18" fontWeight="700" textAnchor="middle" transform={'rotate(' + -TILT + ' 0 ' + (ER + 28) + ')'}>S</text>}
        {houses.map((h, i) => (
          <text key={h.name} x={i === 0 ? -12 : 12} y={-Math.sin(rad(h.lat)) * ER * 0.95 + 8} fontSize="20" textAnchor="middle" transform={'rotate(' + -TILT + ' ' + (i === 0 ? -12 : 12) + ' ' + (-Math.sin(rad(h.lat)) * ER * 0.95) + ')'}>{i === 0 ? '🏠' : '👵'}</text>
        ))}
      </g>
    </Handle>
  );

  // The Sun is drawn again over Earth when Earth is behind it, so Earth's handle never remounts mid-drag.
  const sun = (key, named) => (
    <g key={key} pointerEvents="none">
      <circle cx={SX} cy={OY} r={SR} fill="#fbbf24" stroke="#fde68a" strokeWidth="3" />
      {named && (inFront ? <text x={SX} y={OY - SR - 12} fill="#fde68a" fontSize="17" fontWeight="700" textAnchor="middle">Sun</text> : <text x={SX} y={OY + 6} fill="#78350f" fontSize="17" fontWeight="700" textAnchor="middle">Sun</text>)}
    </g>
  );

  // The way Earth goes, seen from above the north: anticlockwise, so t falls (left, front, right, behind). An arc on the path's back right, pointing behind, away from the places the asks use.
  const wayPts = [340, 325, 310, 295].map((a) => ({ x: OX + (RX + 22) * Math.cos(rad(a)), y: OY + (RY + 22) * Math.sin(rad(a)) }));
  const wayPath = 'M ' + wayPts.map((p) => p.x + ' ' + p.y).join(' L ');

  const spots = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => ({ a, ...pos(a) }));

  // The noon sky as seen from the first house.
  const sky = () => {
    const el = noon(houses[0].lat);
    const gx = 520, gy = 122, L = 80;
    const sx = gx + L * Math.cos(rad(el)) * 0.9, sy = gy - L * Math.sin(rad(el));
    return (
      <g id="noon-sky">
        <rect x="470" y="10" width="196" height="130" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <line x1="482" y1={gy} x2="654" y2={gy} stroke="#a16207" strokeWidth="3" />
        <text x={gx} y={gy - 4} fontSize="24" textAnchor="middle">🏠</text>
        <line x1={gx} y1={gy - 14} x2={sx} y2={sy} stroke="#fbbf24" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="5 4" />
        <circle cx={sx} cy={sy} r="12" fill="#fbbf24" />
        <text x="568" y="32" fill="#cbd5e1" fontSize="14" fontWeight="600" textAnchor="middle">noon at the house</text>
      </g>
    );
  };

  return (
    <Panel title="Earth's Year" caption="Drag Earth along its path around the Sun.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <ellipse cx={OX} cy={OY} rx={RX} ry={RY} fill="none" stroke="#475569" strokeWidth="2.5" strokeDasharray="6 8" />
        {spots.map((s) => <circle key={s.a} id={'spot-' + s.a} cx={s.x} cy={s.y} r="4" fill="#475569" />)}
        {sun('sun', !behind)}
        {showWay && <path id="way-arrow" d={wayPath} fill="none" stroke="#22d3ee" strokeWidth="3.5" markerEnd="url(#way-head)" />}
        <defs><marker id="way-head" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#22d3ee" /></marker></defs>
        {earth}
        {behind && sun('sun-front', true)}
        {houses.length > 1 && (
          <g>
            <text x="24" y="40" fontSize="20">🏠</text>
            <text x="52" y="38" fill="#e2e8f0" fontSize="15" fontWeight="600">{houses[0].name}</text>
            <text x="24" y="70" fontSize="20">👵</text>
            <text x="52" y="68" fill="#e2e8f0" fontSize="15" fontWeight="600">{houses[1].name}</text>
          </g>
        )}
        {showSky && sky()}
      </svg>
    </Panel>
  );
}
