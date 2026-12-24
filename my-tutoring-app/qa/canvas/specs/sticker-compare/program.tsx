// Sticker compare (1.OA.A.1, compare stories with the bigger or the smaller amount unknown). Two sticker strips, one
// above the other and lined up at the left: Ben's on top, Mia's below. Mia always has more. find 'bigger': Ben's
// stickers are drawn and the child sticks Mia's. find 'smaller': Mia's are drawn and the child sticks Ben's. The known
// strip can be inside an envelope with its number on it, so the child cannot match one to one. The "more" amount is
// only in the story: no gap is printed and nothing changes when the rows fit the story.
function Display({ params, lumina }) {
  const find = params.find === 'smaller' ? 'smaller' : 'bigger';
  const known = Number(params.known) || 4;
  const more = Number(params.more) || 2;
  const hidden = params.hide === 'known';
  const PLACES = 12;
  const [made, setMade] = useState(0);
  const answer = find === 'bigger' ? known + more : known - more;

  useEffect(() => {
    const misrules = (find === 'bigger'
      ? [
        { says: more, because: 'gave the "more" number as Mia\'s stickers' },
        { says: known - more, because: 'took the "more" number away from Ben\'s stickers' },
      ]
      : [
        { says: known + more, because: 'added because the story says more' },
        { says: more, because: 'gave the "more" number as Ben\'s stickers' },
      ]).filter((m, k, all) => m.says !== answer && m.says > 0 && all.findIndex(o => o.says === m.says) === k);
    lumina.answer(answer, misrules);
  }, []);

  useEffect(() => {
    lumina.goal(made === answer);
    const fixed = hidden ? 'in an envelope that says ' + known : known;
    lumina.scene(find === 'bigger'
      ? { bensStickers: fixed, stickersTheChildPutOnMiasStrip: made, emptyPlacesOnMiasStrip: PLACES - made }
      : { miasStickers: fixed, stickersTheChildPutOnBensStrip: made, emptyPlacesOnBensStrip: PLACES - made });
  }, [made]);

  const add = () => setMade(n => Math.min(n + 1, PLACES));
  const take = () => setMade(n => Math.max(0, n - 1));

  // Stickers in fives, with a wider gap after each fifth. Both strips start at the same x so they can be matched.
  const sx = i => 96 + i * 46 + Math.floor(i / 5) * 10;
  const ROW = { ben: 92, mia: 212 };
  const COLOR = { ben: '#22d3ee', mia: '#fbbf24' };

  const sticker = (x, y, color) => (
    <g>
      <circle cx={x} cy={y} r="22" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="2.5" />
      <Drawn x={x} y={y + 2} textAnchor="middle" dominantBaseline="middle" fontSize="36">⭐</Drawn>
    </g>
  );

  const strip = (who, face, name) => {
    const y = ROW[who], color = COLOR[who];
    const mine = (who === 'mia') === (find === 'bigger');
    return (
      <g>
        <Drawn x="36" y={y - 13} textAnchor="middle" dominantBaseline="middle" fontSize="40">{face}</Drawn>
        <text x="36" y={y + 26} textAnchor="middle" fontSize="16" fontWeight="700" fill="#e2e8f0">{name}</text>
        {!mine && hidden ? (
          <g>
            <rect x="70" y={y - 34} width="250" height="68" rx="6" fill="#fef3c7" stroke="#78350f" strokeWidth="2" />
            <polyline points={'70,' + (y - 34) + ' 195,' + (y + 4) + ' 320,' + (y - 34)} fill="none" stroke="#78350f" strokeWidth="2" />
            <text x="150" y={y + 14} textAnchor="middle" dominantBaseline="middle" fontSize="30" fontWeight="800" fill="#451a03">{known}</text>
            <text x="222" y={y + 15} textAnchor="middle" dominantBaseline="middle" fontSize="18" fontWeight="700" fill="#78350f">stickers</text>
          </g>
        ) : (
          <g>
            <rect x="68" y={y - 32} width="584" height="64" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            {Array.from({ length: PLACES }, (_, i) => {
              const x = sx(i);
              if (!mine) return i < known ? <g key={i}>{sticker(x, y, color)}</g> : null;
              const full = i < made;
              return (
                <g key={i} id={full ? 'sticker-' + i : 'place-' + i} onPointerDown={full ? take : add} style={{ cursor: 'pointer' }}>
                  <rect x={x - 23} y={y - 30} width="46" height="60" fill="#000" fillOpacity="0" />
                  {full ? sticker(x, y, color) : <circle cx={x} cy={y} r="20" fill="none" stroke="#64748b" strokeWidth="2" strokeDasharray="6 5" />}
                </g>
              );
            })}
          </g>
        )}
      </g>
    );
  };

  return (
    <Panel title="Sticker Strips" caption="Tap a place to put a sticker there. Tap a sticker to take it off.">
      <svg viewBox="0 0 680 290" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="290" fill="#0f172a" />
        {strip('ben', '🧒', 'Ben')}
        {strip('mia', '👧', 'Mia')}
      </svg>
    </Panel>
  );
}
