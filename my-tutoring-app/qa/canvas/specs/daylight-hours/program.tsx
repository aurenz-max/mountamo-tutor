function Display({ params, lumina }) {
  // Season rows stacked over one clock strip each, from 4 in the morning to 10 at night. Every hour is a space between
  // two tick marks. A row's daylight is a light band from sunrise to sunset; the rest of the row is night.
  // params.rows: [{ season, rise, set }] in order, top to bottom; rise and set are hours on a 24-hour clock (5, 21).
  //   A row with no rise and set is the row the child fills.
  // params.place: the season whose sunrise and sunset markers the child drags onto the strip.
  // params.card: { rise, set } the times on that season's card (omit: no times, the band must fit between the others).
  // params.count: the season whose daylight hours the child marks one space at a time (and can say).
  // params.bedtime: an hour; the child tags the seasons still light then.
  const SEASON = {
    spring: { e: '🌷', w: 'Spring' }, summer: { e: '☀️', w: 'Summer' }, fall: { e: '🍂', w: 'Fall' }, winter: { e: '❄️', w: 'Winter' },
  };
  const rows = (Array.isArray(params?.rows) && params.rows.length ? params.rows : [{ season: 'summer' }]).filter(r => SEASON[r.season]).slice(0, 4);
  const place = typeof params?.place === 'string' ? params.place : null;
  const card = params?.card && typeof params.card === 'object' ? params.card : null;
  const count = typeof params?.count === 'string' ? params.count : null;
  const bedtime = Number(params?.bedtime) || 0;

  const H0 = 4, H1 = 22, HW = 35, X0 = 26;
  const xOf = h => X0 + (h - H0) * HW;
  const W = 680;
  const TOP = place ? 118 : 12;
  const ROW = 112;
  const H = TOP + rows.length * ROW + 34;
  const rowY = i => TOP + i * ROW; // top of the row's title line
  const stripY = i => rowY(i) + (bedtime ? 48 : 36);
  const SH = bedtime ? 40 : 48;
  const label = h => String(h > 12 ? h - 12 : h);
  const timeWords = h => (h < 12 ? h + ' in the morning' : h === 12 ? '12 noon' : h < 18 ? (h - 12) + ' in the afternoon' : (h - 12) + (h < 21 ? ' in the evening' : ' at night'));

  const placeRow = rows.findIndex(r => r.season === place);
  const countRow = rows.findIndex(r => r.season === count);
  const PARK = { rise: { x: 486, y: 60 }, set: { x: 590, y: 60 } };

  const [marks, setMarks] = useState({ rise: null, set: null }); // hours or null (on the card)
  const [drag, setDrag] = useState(null); // { which, x, y }
  const [spaces, setSpaces] = useState([]); // hours whose space holds a counter
  const [tags, setTags] = useState([]);

  const rowTimes = (r, i) => (i === placeRow ? (marks.rise !== null && marks.set !== null ? { rise: Math.min(marks.rise, marks.set), set: Math.max(marks.rise, marks.set) } : null) : (r.rise != null && r.set != null ? { rise: r.rise, set: r.set } : null));

  const drop = (which, p) => {
    setDrag(null);
    if (placeRow < 0) return;
    const sy = stripY(placeRow);
    const onStrip = p.y > sy - 44 && p.y < sy + SH + 44 && p.x > xOf(H0) - 24 && p.x < xOf(H1) + 24;
    const h = Math.max(H0, Math.min(H1, Math.round((p.x - X0) / HW) + H0));
    setMarks(m => ({ ...m, [which]: onStrip ? h : null }));
  };
  const toggleSpace = h => setSpaces(s => (s.includes(h) ? s.filter(v => v !== h) : [...s, h]));
  const toggleTag = season => setTags(t => (t.includes(season) ? t.filter(v => v !== season) : [...t, season]));

  // ---------- goal ----------
  let met = false;
  if (placeRow >= 0) {
    if (card) met = marks.rise === card.rise && marks.set === card.set;
    else {
      const others = rows.filter((r, i) => i !== placeRow && r.rise != null && r.set != null);
      const lo = { rise: Math.min(...others.map(r => r.rise)), set: Math.min(...others.map(r => r.set)) };
      const hi = { rise: Math.max(...others.map(r => r.rise)), set: Math.max(...others.map(r => r.set)) };
      met = marks.rise !== null && marks.set !== null && marks.rise > lo.rise && marks.rise < hi.rise && marks.set > lo.set && marks.set < hi.set;
    }
  }
  const counted = countRow >= 0 ? rows[countRow] : null;
  if (counted) {
    const want = [];
    for (let h = counted.rise; h < counted.set; h++) want.push(h);
    met = spaces.length === want.length && want.every(h => spaces.includes(h));
  }
  if (bedtime) {
    const light = rows.filter(r => r.rise < bedtime && r.set > bedtime).map(r => r.season);
    met = tags.length === light.length && light.every(s => tags.includes(s));
  }

  useEffect(() => {
    if (counted) {
      lumina.answer(counted.set - counted.rise, [
        { says: counted.set - counted.rise + 1, because: 'counts the hour marks, not the spaces between them' },
        { says: counted.set > 12 ? counted.set - 12 : counted.set, because: 'says the time the sun goes down' },
      ]);
    }
  }, []);

  useEffect(() => {
    lumina.goal(met);
    const facts = { view: 'season rows over a clock strip from 4 in the morning to 10 at night; each hour is a space between two tick marks' };
    rows.forEach((r, i) => {
      const t = rowTimes(r, i);
      if (i === placeRow) {
        facts[r.season] = 'the row to fill: sun-up marker ' + (marks.rise === null ? 'still on the card' : 'at ' + timeWords(marks.rise)) + ', sun-down marker ' + (marks.set === null ? 'still on the card' : 'at ' + timeWords(marks.set));
      } else facts[r.season] = t ? 'light from ' + timeWords(t.rise) + ' to ' + timeWords(t.set) : 'empty';
    });
    if (placeRow >= 0) facts.card = card ? SEASON[place].w + ' card: sun up at ' + timeWords(card.rise) + ', sun down at ' + timeWords(card.set) : SEASON[place].w + ' card: no times on it';
    if (counted) facts.counters = spaces.length + ' counters in the ' + SEASON[count].w + ' row' + (spaces.length ? ', in the spaces after ' + spaces.slice().sort((a, b) => a - b).map(timeWords).join(', ') : '');
    if (bedtime) { facts.bedtime = timeWords(bedtime); facts.tagged = tags.map(s => SEASON[s].w); }
    lumina.scene(facts);
  }, [met, marks, spaces, tags]);

  // ---------- drawing ----------
  const stars = (x1, x2, y, key) => {
    const out = [];
    for (let x = x1 + 12, k = 0; x < x2 - 6; x += 23, k++) out.push(<circle key={key + x} cx={x} cy={y + 10 + ((k * 17) % 28)} r={k % 3 === 0 ? 1.8 : 1.2} fill="#e0e7ff" opacity="0.7" />);
    return out;
  };
  const FALL = 'hue-rotate(-75deg) saturate(1.5) brightness(1.15)'; // the leaf drawing is green: a fall leaf is orange
  // Signs for sun up and sun down: half a sun on a line, with an arrow. Small plain shapes, they are the page's markers.
  const sunSign = (up, k) => <g transform={`scale(${k})`} style={{ pointerEvents: 'none' }}>
    <path d="M -9 6 A 9 9 0 0 1 9 6 Z" fill="#fbbf24" stroke="#fef3c7" strokeWidth="1.2" /><path d="M -14 6 H 14" stroke="#e2e8f0" strokeWidth="2.2" strokeLinecap="round" />
    <path d={up ? 'M 0 -8 V -17 M -4.5 -13 L 0 -17.5 L 4.5 -13' : 'M 0 -17 V -8 M -4.5 -12 L 0 -7.5 L 4.5 -12'} stroke="#fef3c7" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M -13 -2 L -16 -5 M 13 -2 L 16 -5" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
  </g>;
  const strip = (r, i) => {
    const y = stripY(i), t = rowTimes(r, i), x1 = xOf(H0), x2 = xOf(H1);
    const empty = !t;
    return (
      <g key={'strip' + r.season}>
        {empty ? (
          <rect x={x1} y={y} width={x2 - x1} height={SH} rx="8" fill="#13203c" stroke="#8fb4e8" strokeWidth="2" strokeDasharray="6 5" />
        ) : (
          <g>
            <rect x={x1} y={y} width={x2 - x1} height={SH} rx="8" fill="#0a1230" />
            {stars(x1, xOf(t.rise), y, 'a')}{stars(xOf(t.set), x2, y, 'b')}
            <rect x={xOf(t.rise)} y={y} width={xOf(t.set) - xOf(t.rise)} height={SH} fill="url(#day)" />
            <rect x={xOf(t.rise)} y={y + SH - 8} width={xOf(t.set) - xOf(t.rise)} height="8" fill="#2f8a4e" /><line x1={xOf(t.rise)} x2={xOf(t.set)} y1={y + SH - 8} y2={y + SH - 8} stroke="#9df0b4" strokeWidth="1.5" />
            {i !== countRow && <Drawn x={(xOf(t.rise) + xOf(t.set)) / 2} y={y + SH / 2 - 3} textAnchor="middle" dominantBaseline="middle" fontSize="32" pointerEvents="none">☀️</Drawn>}
            <rect x={x1} y={y} width={x2 - x1} height={SH} rx="8" fill="none" stroke="#a9c4f0" strokeWidth="2" />
          </g>
        )}
        {Array.from({ length: H1 - H0 + 1 }, (_, k) => {
          const h = H0 + k;
          return (
            <g key={h} pointerEvents="none">
              <line x1={xOf(h)} x2={xOf(h)} y1={y - 4} y2={y + SH + 4} stroke={empty ? '#64748b' : '#0f172a'} strokeOpacity={empty ? 1 : 0.55} strokeWidth="2" />
              <text x={xOf(h)} y={y + SH + 20} textAnchor="middle" fontSize="14" fill="#cbd5e1">{label(h)}</text>
            </g>
          );
        })}
        {i === countRow && Array.from({ length: H1 - H0 }, (_, k) => {
          const h = H0 + k, on = spaces.includes(h);
          return (
            <g key={'sp' + h} id={'space-' + h} onClick={() => toggleSpace(h)} style={{ cursor: 'pointer' }}>
              <rect x={xOf(h) + 1} y={y - 6} width={HW - 2} height={SH + 12} fill="transparent" />
              {on && <g><circle cx={xOf(h) + HW / 2} cy={y + SH / 2} r="12" fill="#f43f5e" /><circle cx={xOf(h) + HW / 2} cy={y + SH / 2} r="12" fill={Art.fill.sheen} stroke="#fff1f2" strokeWidth="2.2" style={{ pointerEvents: 'none' }} /></g>}
            </g>
          );
        })}
        {i === placeRow && Array.from({ length: H1 - H0 + 1 }, (_, k) => (
          <circle key={'t' + k} id={'tick-' + (H0 + k)} cx={xOf(H0 + k)} cy={y + SH / 2} r="2" fill="transparent" pointerEvents="none" />
        ))}
      </g>
    );
  };
  const title = (r, i) => (
    <g key={'title' + r.season}>
      <Drawn x={(bedtime ? X0 + 84 : X0) + 13} y={rowY(i) + (bedtime ? 24 : 16)} fontSize="26" textAnchor="middle" dominantBaseline="middle" style={r.season === "fall" ? { filter: FALL } : undefined}>{SEASON[r.season].e}</Drawn><text x={(bedtime ? X0 + 84 : X0) + 32} y={rowY(i) + (bedtime ? 30 : 24)} fontSize="18" fontWeight="700" fill="#e2e8f0">{SEASON[r.season].w}</text>
      {bedtime > 0 && (
        <g id={'tag-' + r.season} onClick={() => toggleTag(r.season)} style={{ cursor: 'pointer' }}>
          <rect x={X0 - 6} y={rowY(i) + 2} width="76" height="44" rx="10"
            fill={tags.includes(r.season) ? '#22365e' : 'transparent'} stroke="#8fb4e8" strokeWidth="2" strokeDasharray={tags.includes(r.season) ? undefined : '6 5'} />
          {tags.includes(r.season) && <Drawn x={X0 + 32} y={rowY(i) + 24} textAnchor="middle" dominantBaseline="middle" fontSize="36">🛏️</Drawn>}
        </g>
      )}
    </g>
  );
  const marker = which => {
    const sy = placeRow >= 0 ? stripY(placeRow) : 0;
    const at = drag && drag.which === which ? drag : marks[which] !== null ? { x: xOf(marks[which]), y: sy + SH / 2 } : PARK[which];
    return (
      <Handle key={which} id={which} x={at.x} y={at.y} r={22}
        onDrag={p => setDrag({ which, x: p.x, y: p.y })} onDrop={p => drop(which, p)}>
        <ellipse cx="2" cy="6" rx="22" ry="20" fill="#000" opacity="0.3" />
        <circle r="23" fill="#22365e" stroke="#8fb4e8" strokeWidth="2.5" />
        <g transform="translate(0 6)">{sunSign(which === 'rise', 1)}</g>
      </Handle>
    );
  };

  const last = rows.length - 1;
  return (
    <Panel title="Long Day, Short Day" caption={placeRow >= 0 ? 'Drag the sun-up and sun-down markers onto the strip.' : countRow >= 0 ? 'Tap a space to put a counter in it.' : 'Tap the box by a season to tag it.'}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="day" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2f86bd" />
            <stop offset="1" stopColor="#8fd0ea" />
          </linearGradient>
        </defs>
        <Art.Defs />
        <Art.Sky w={W} h={H} time="night" />
        {placeRow >= 0 && (
          <g>
            <rect x="20" y="14" width="370" height="90" rx="14" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" />
            <Drawn x="52" y="36" fontSize="30" textAnchor="middle" dominantBaseline="middle" style={place === "fall" ? { filter: FALL } : undefined}>{SEASON[place].e}</Drawn><text x="74" y="44" fontSize="20" fontWeight="700" fill="#e2e8f0">{SEASON[place].w}</text>
            {card ? (
              <g>
                <g transform="translate(48 70)">{sunSign(true, 0.62)}</g><text x="64" y="72" fontSize="16" fill="#e2e8f0">sun up: {timeWords(card.rise)}</text>
                <g transform="translate(48 92)">{sunSign(false, 0.62)}</g><text x="64" y="94" fontSize="16" fill="#e2e8f0">sun down: {timeWords(card.set)}</text>
              </g>
            ) : (
              <text x="38" y="80" fontSize="16" fill="#cbd5e1">no times on this card</text>
            )}
            <circle cx={PARK.rise.x} cy={PARK.rise.y} r="30" fill="none" stroke="#8fb4e8" strokeWidth="2" strokeDasharray="6 5" />
            <circle cx={PARK.set.x} cy={PARK.set.y} r="30" fill="none" stroke="#8fb4e8" strokeWidth="2" strokeDasharray="6 5" />
            <text x={PARK.rise.x} y="106" textAnchor="middle" fontSize="14" fill="#cbd5e1">sun up</text>
            <text x={PARK.set.x} y="106" textAnchor="middle" fontSize="14" fill="#cbd5e1">sun down</text>
          </g>
        )}
        {rows.map((r, i) => <g key={r.season}>{title(r, i)}{strip(r, i)}</g>)}
        <text x={xOf(6)} y={stripY(last) + SH + 42} textAnchor="middle" fontSize="14" fill="#94a3b8">morning</text>
        <text x={xOf(12)} y={stripY(last) + SH + 42} textAnchor="middle" fontSize="14" fill="#94a3b8">noon</text>
        <text x={xOf(15.5)} y={stripY(last) + SH + 42} textAnchor="middle" fontSize="14" fill="#94a3b8">afternoon</text>
        <text x={xOf(20)} y={stripY(last) + SH + 42} textAnchor="middle" fontSize="14" fill="#94a3b8">night</text>
        {placeRow >= 0 && marker('rise')}
        {placeRow >= 0 && marker('set')}
      </svg>
    </Panel>
  );
}
