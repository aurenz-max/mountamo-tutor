function Display({ params, lumina }) {
  // A model of space with places to put things: the middle, one or two big paths around the middle, and a small path
  // around the place on each big path. Whatever sits on a small path goes around whatever sits on that big path,
  // which goes around whatever sits in the middle. The child builds who goes around whom.
  // params.bigPaths: 1 or 2; params.small: draw the small paths; params.placed: { body: place } fixed at the start;
  // params.tray: bodies the child places; params.rules: the true model as [a, 'around' | 'nearer', b] (never drawn):
  // a goes around b, or a is on a big path nearer the middle than b's.
  const LOOK = {
    Sun: { r: 30, fill: '#fbbf24', ring: '#fde68a' }, Earth: { r: 18, fill: '#3b82f6', ring: '#93c5fd' },
    Moon: { r: 10, fill: '#e2e8f0', ring: '#94a3b8' }, Mars: { r: 14, fill: '#ef4444', ring: '#fca5a5' },
  };
  const bodies = Object.keys(LOOK);
  const bigPaths = params?.bigPaths === 2 ? 2 : 1;
  const small = params?.small !== false;
  const placed = params?.placed && typeof params.placed === 'object' ? params.placed : {};
  const tray = (Array.isArray(params?.tray) && params.tray.length ? params.tray : ['Moon']).filter((n) => bodies.includes(n));
  const rules = Array.isArray(params?.rules) && params.rules.length ? params.rules : [['Moon', 'around', 'Earth']];

  const W = 680, H = 540, CX = 340, CY = 222, TRAY_Y = 490;
  const RB = { path1: bigPaths === 2 ? 122 : 150, path2: 198 };
  const SLOT_ANG = { path1: 35, path2: 205 };
  const RS = 62;
  const rad = (d) => (d * Math.PI) / 180;
  const slot = (path) => ({ x: CX + RB[path] * Math.cos(rad(SLOT_ANG[path])), y: CY - RB[path] * Math.sin(rad(SLOT_ANG[path])) });
  const moonSlot = (k) => { const c = slot('path' + k); return { x: c.x + RS * Math.cos(rad(-40)), y: c.y - RS * Math.sin(rad(-40)) }; };
  const places = ['middle', 'path1'].concat(bigPaths === 2 ? ['path2'] : []).concat(small ? ['moon1'].concat(bigPaths === 2 ? ['moon2'] : []) : []);
  const placePt = (pl) => (pl === 'middle' ? { x: CX, y: CY } : pl.startsWith('path') ? slot(pl) : moonSlot(Number(pl.slice(4))));

  const [where, setWhere] = useState(() => {
    const w = {};
    Object.keys(placed).forEach((n) => { if (bodies.includes(n) && places.includes(placed[n])) w[n] = placed[n]; });
    return w;
  });
  const [drag, setDrag] = useState(null);
  const who = (pl) => Object.keys(where).find((n) => where[n] === pl);

  useEffect(() => {
    const around = (a, b) => {
      const pa = where[a], pb = where[b];
      if (!pa || !pb) return false;
      if (pb === 'middle') return pa.startsWith('path');
      return pb.startsWith('path') && pa === 'moon' + pb.slice(4);
    };
    const nearer = (a, b) => !!where[a] && !!where[b] && where[a].startsWith('path') && where[b].startsWith('path') && where[a] < where[b];
    const met = tray.every((n) => where[n]) && rules.every(([a, rel, b]) => (rel === 'nearer' ? nearer(a, b) : around(a, b)));
    lumina.goal(met);
    const say = (pl) => who(pl) || 'nothing';
    const facts = { middle: say('middle') };
    facts['big path' + (bigPaths === 2 ? ' 1 (nearer the middle)' : '') + ', going around the middle'] = say('path1');
    if (bigPaths === 2) facts['big path 2 (farther out), going around the middle'] = say('path2');
    if (small) facts['small path going around what is on big path' + (bigPaths === 2 ? ' 1' : '')] = say('moon1');
    if (small && bigPaths === 2) facts['small path going around what is on big path 2'] = say('moon2');
    lumina.scene({
      view: 'a model of space: a place in the middle, ' + (bigPaths === 2 ? 'two big round paths' : 'a big round path') + ' around it' + (small ? ', and a small round path around the place on each big path' : ''),
      places: facts,
      notPlacedYet: tray.filter((n) => !where[n]),
    });
  }, [where]);

  const dropAt = (name) => (p) => {
    setDrag(null);
    let best = null, gap = Infinity;
    places.forEach((pl) => {
      const q = placePt(pl), d = Math.hypot(p.x - q.x, p.y - q.y);
      const reach = pl.startsWith('moon') ? 30 : 40;
      if (d <= reach && d < gap) { best = pl; gap = d; }
    });
    if (!best) {
      // On the line of a big path, away from its place: it still goes on that path.
      const d = Math.hypot(p.x - CX, p.y - CY);
      ['path1', 'path2'].forEach((pl) => { if (places.includes(pl) && Math.abs(d - RB[pl]) < 26 && Math.abs(d - RB[pl]) < gap) { best = pl; gap = Math.abs(d - RB[pl]); } });
    }
    setWhere((w) => {
      const n = { ...w };
      delete n[name];
      if (!best) return n;
      const there = Object.keys(n).find((b) => n[b] === best);
      if (there && placed[there] === best) return w; // a fixed thing stays put
      if (there) delete n[there];
      n[name] = best;
      return n;
    });
  };

  const trayX = (i) => W / 2 + (i - (tray.length - 1) / 2) * 120;
  // The worlds in Lumina's look, one drawing each for every canvas about space: ball3(name, r) is a lit ball round 0,0.
  const LOOK3 = {
    Earth: ['#1d5fd0', '#9cc9ff'], Moon: ['#d5dce6', '#fffbea'], Mars: ['#c04a28', '#ffb596'],
  };
  const FACE3 = {
    Earth: <g><path d="M -62 -52 Q -34 -78 -8 -66 Q 10 -46 -12 -34 Q -20 -14 -38 -18 Q -46 -4 -32 6 Q -8 8 -6 30 Q -14 60 -30 76 Q -46 52 -52 24 Q -70 0 -76 -20 Z M 20 -46 Q 46 -60 66 -42 Q 80 -14 70 12 Q 52 40 36 22 Q 30 0 18 -6 Q 6 -26 20 -46 Z M 52 50 q 14 -8 22 0 q -8 14 -20 12 Z" fill="#2f9e5b" stroke="#8ee6ae" strokeWidth="2.4" strokeLinejoin="round" /><path d="M -40 -94 Q 0 -78 40 -94 L 0 -110 Z M -34 96 Q 0 84 34 96 L 0 110 Z" fill="#f1f7ff" /><path d="M -84 10 Q -62 2 -44 14 M 4 44 Q 30 34 56 40 M -14 -52 Q 10 -62 30 -58" stroke="#fff" strokeOpacity="0.6" strokeWidth="7" fill="none" strokeLinecap="round" /></g>,
    Moon: <g><g fill="#a5b1c4"><ellipse cx="-33" cy="-33" rx="33" ry="27" /><ellipse cx="20" cy="-43" rx="23" ry="17" /><ellipse cx="-43" cy="17" rx="23" ry="30" /><ellipse cx="27" cy="13" rx="17" ry="13" /></g><g fill="#bfc9d7" stroke="#f8fafc" strokeWidth="3"><circle cx="40" cy="50" r="13" /><circle cx="-7" cy="66" r="10" /><circle cx="66" cy="-7" r="9" /></g></g>,
    Mars: <g><path d="M -92 -10 Q -52 -34 -16 -12 Q 20 -2 46 -22 Q 72 -26 96 -8 Q 70 18 34 14 Q 6 30 -26 18 Q -62 26 -92 -10 Z M -30 52 Q 6 38 40 54 Q 14 70 -30 52 Z" fill="#7f2d18" fillOpacity="0.75" /><path d="M -38 -92 Q 0 -72 38 -92 L 0 -112 Z M -24 97 Q 0 86 24 97 L 0 110 Z" fill="#fff4ec" /><circle cx="-34" cy="-46" r="9" fill="#a13a1e" stroke="#ef9270" strokeWidth="3" /></g>,
  };
  const space3Defs = <defs key="d3"><clipPath id="ball3"><circle r="100" /></clipPath><radialGradient id="sun3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b8" /><stop offset="0.55" stopColor="#fdd94a" /><stop offset="0.86" stopColor="#fbb42a" /><stop offset="1" stopColor="#f08c1c" /></radialGradient></defs>;
  const ball3 = (n, r, flat) => <g style={{ pointerEvents: 'none' }}><g transform={`scale(${r / 100})`}><circle r="100" fill={LOOK3[n][0]} /><g clipPath="url(#ball3)">{FACE3[n]}</g>{!flat && <circle r="100" fill={Art.fill.sheen} />}</g><circle r={r} fill="none" stroke={LOOK3[n][1]} strokeWidth={Math.min(2, 0.9 + r / 40)} /></g>;
  // The half turned away from the Sun, when the Sun is on the left.
  const night3 = r => <path d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#040a1f" opacity="0.76" style={{ pointerEvents: 'none' }} />;
  const sunBall = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r * 1.45} fill={Art.fill.glow} opacity="0.7" /><circle cx={x} cy={y} r={r} fill="url(#sun3)" stroke="#fff0b0" strokeWidth="2" /></g>;
  const space3 = (w, h) => <g style={{ pointerEvents: 'none' }}><Art.Defs />{space3Defs}<Art.Sky w={w} h={h} time="night" /><rect width={w} height={h} fill="#040a1f" opacity="0.35" /></g>;
  const draw = (n) => {
    const L = LOOK[n];
    return (
      <g>
        {n === 'Sun' ? sunBall(0, 0, L.r) : ball3(n, L.r)}
        <text x="0" y={n === 'Sun' ? 6 : L.r + 18} fill={n === 'Sun' ? '#78350f' : '#e2e8f0'} fontSize={n === 'Sun' ? 15 : 15} fontWeight="700" textAnchor="middle">{n}</text>
      </g>
    );
  };

  return (
    <Panel title="Who Goes Around" caption="Drag each one to a place. Drag it away to move it back.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        {space3(W, H)}
        {[[40, 40], [630, 50], [80, 420], [610, 420], [560, 140], [110, 200], [470, 20], [250, 30]].map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r="1.6" fill="#e2e8f0" opacity="0.6" />
        ))}
        {places.filter((pl) => pl.startsWith('path')).map((pl) => (
          <circle key={'r' + pl} cx={CX} cy={CY} r={RB[pl]} fill="none" stroke="#8fb4e8" strokeOpacity="0.6" strokeWidth="2.5" strokeDasharray="6 5" />
        ))}
        {places.filter((pl) => pl.startsWith('moon')).map((pl) => {
          const c = slot('path' + pl.slice(4));
          return <circle key={'s' + pl} cx={c.x} cy={c.y} r={RS} fill="none" stroke="#8fb4e8" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="4 4" />;
        })}
        {places.map((pl) => {
          const q = placePt(pl);
          const r = pl.startsWith('moon') ? 18 : 32;
          return <circle key={'p' + pl} id={'place-' + pl} cx={q.x} cy={q.y} r={r} fill="#22365e" fillOpacity="0.5" stroke="#8fb4e8" strokeWidth="2" strokeDasharray="6 5" />;
        })}

        <rect x="16" y={TRAY_Y - 50} width={W - 32} height={H - TRAY_Y + 34} rx="14" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" />

        {Object.keys(placed).filter((n) => where[n] === placed[n]).map((n) => {
          const q = placePt(placed[n]);
          return <g key={n} transform={'translate(' + q.x + ' ' + q.y + ')'} pointerEvents="none">{draw(n)}</g>;
        })}
        {tray.map((n, i) => {
          const q = drag && drag.name === n ? drag : where[n] ? placePt(where[n]) : { x: trayX(i), y: TRAY_Y - (n === 'Sun' ? 4 : 10) };
          return (
            <Handle key={n} id={'body-' + n.toLowerCase()} x={q.x} y={q.y} r={Math.max(LOOK[n].r, 24)}
              onDrag={(p) => setDrag({ name: n, x: p.x, y: p.y })} onDrop={dropAt(n)}>
              {draw(n)}
            </Handle>
          );
        })}
      </svg>
    </Panel>
  );
}
