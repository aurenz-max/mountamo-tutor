function Display({ params, lumina }) {
  // Odd one out (preschool, age 4): the one that does not belong. Four things sit in a toy wagon. A tapped one hops out onto
  // the grass, whichever it is; another tap puts a different one out, and a tap on the one outside puts it back.
  // Stands in the kit's Art.Scene (a meadow); a tapped thing hops and lands with a puff, wherever it goes.
  // params.things: four emoji, left to right. params.odd: the place (from 0) of the one that does not belong.
  const W = 680, H = 450;
  const things = (Array.isArray(params.things) && params.things.length ? params.things : ['🐱', '🐱', '🚗', '🐱']).slice(0, 4);
  const [out, setOut] = useState(null);
  const [taps, setTaps] = useState({ n: 0, i: 0 });
  useEffect(() => { lumina.goal(out === Number(params.odd)); lumina.scene({ inTheWagon: things.filter((t, i) => i !== out), onTheGrass: out === null ? 'nothing yet' : things[out] }); }, [out]);
  const X = i => 340 + (i - 1.5) * 138;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ooRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f87171" /><stop offset="1" stopColor="#b91c1c" /></linearGradient>
        </defs>
        <Art.Scene w={W} h={H} place="meadow" ground={214} decor={false} sun={false} clouds={2}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={340} y={292} w={640} h={13} opacity={0.35} />
          <path d="M 622 214 Q 656 204 658 150 M 644 146 H 672" fill="none" stroke="#475569" strokeWidth="9" strokeLinecap="round" />
          <rect x="44" y="70" width="592" height="130" rx="18" fill="#7f1d1d" /><rect x="44" y="70" width="592" height="130" rx="18" fill={Art.fill.shade} /><rect x="58" y="80" width="564" height="112" rx="12" fill="#fef2f2" />
          <ellipse id="grass" cx="340" cy="386" rx="92" ry="44" fill="#d9f99d" fillOpacity="0.15" stroke="#cdff6e" strokeWidth="4" strokeDasharray="12 9" />
        </g>
        {things.map((t, i) => <g key={i} id={'thing-' + i} onClick={() => { setTaps(q => ({ n: q.n + 1, i })); setOut(o => (o === i ? null : i)); }} style={{ cursor: 'pointer', transform: out === i ? 'translate(340px, 366px)' : `translate(${X(i)}px, 134px)`, transition: 'transform .4s ease-out' }}><rect x="-58" y="-54" width="116" height="112" fill="transparent" /><Art.Bounce play={taps.i === i ? taps.n : 0} kind="hop"><Drawn textAnchor="middle" dominantBaseline="central" fontSize="96" style={{ pointerEvents: 'none' }}>{t}</Drawn></Art.Bounce></g>)}
        <g style={{ pointerEvents: 'none' }}><path d="M 32 186 H 648 L 636 250 Q 634 262 620 262 H 60 Q 46 262 44 250 Z" fill="url(#ooRed)" stroke="#7f1d1d" strokeWidth="4" strokeLinejoin="round" /><path d="M 32 186 H 648 L 636 250 Q 634 262 620 262 H 60 Q 46 262 44 250 Z" fill={Art.fill.shade} opacity="0.6" /><path d="M 60 206 H 620" stroke="#fff" strokeOpacity="0.5" strokeWidth="6" strokeLinecap="round" />{[132, 548].map(x => <g key={x}><circle cx={x} cy="262" r="32" fill="#1e293b" /><circle cx={x} cy="262" r="17" fill="#e2e8f0" /><circle cx={x} cy="262" r="6" fill="#475569" /><circle cx={x} cy="262" r="32" fill={Art.fill.sheen} /></g>)}</g>
        {taps.n > 0 && <Art.Burst x={out === taps.i ? 340 : X(taps.i)} y={out === taps.i ? 410 : 180} kind="dust" play={taps.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
