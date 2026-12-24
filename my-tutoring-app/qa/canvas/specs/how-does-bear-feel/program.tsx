function Display({ params, lumina }) {
  // How does Bear feel (preschool, age 3). Something happens to Bear, who turns a blank face to the child. Three big
  // faces wait below; a tapped face goes onto Bear, and another tap changes it. Bear wears any face the same way.
  // params.event: 'none' | 'ice-cream' | 'thunder' | 'present', what is drawn beside Bear. params.feel: 'happy' | 'sad' |
  // 'scared'. params.faces: the three faces in order. params.said: true when the ask has a feeling the child can say.
  // It stands in the kit's Art.Scene room (darker in the storm); a tapped face squashes and Bear wobbles as it goes on,
  // whichever face it is.
  const W = 680, H = 470;
  const event = ['ice-cream', 'thunder', 'present'].includes(params.event) ? params.event : 'none';
  const feel = params.feel || 'happy';
  const faces = (Array.isArray(params.faces) && params.faces.length ? params.faces : ['sad', 'happy', 'scared']).slice(0, 3);
  const [worn, setWorn] = useState(null);
  const [puts, setPuts] = useState({ n: 0, by: {} });
  const put = k => { setWorn(k); setPuts(p => ({ n: p.n + 1, by: { ...p.by, [k]: (p.by[k] || 0) + 1 } })); };

  useEffect(() => {
    if (!params.said) return;
    const wrong = feel === 'sad' ? { says: 'happy', because: 'thought of eating the ice cream, not of dropping it' }
      : feel === 'scared' ? { says: 'sad', because: 'uses sad for every feeling that is not nice' }
      : { says: 'sad', because: 'named a face without looking at what Bear got' };
    lumina.answer(feel, [wrong]);
  }, []);
  useEffect(() => {
    lumina.goal(worn === feel);
    lumina.scene({ whatHappened: { none: 'nothing yet, Bear is sitting down', 'ice-cream': "Bear's ice cream fell on the floor", thunder: 'loud thunder and lightning outside the window', present: 'Bear got a present' }[event], bearsFace: worn ? `the ${worn} face` : 'blank' });
  }, [worn]);

  // A face drawn round 0,0 in a circle of radius about 46.
  const face = kind => {
    const eye = x => <g key={x}><circle cx={x} cy="-10" r="7" fill="#1c1917" /><circle cx={x + 2} cy="-13" r="2.5" fill="#fff" /></g>;
    if (kind === 'happy') return <g>{eye(-18)}{eye(18)}<path d="M -24 8 Q 0 42 24 8 Z" fill="#7f1d1d" stroke="#ff6e6e" strokeWidth="3.5" strokeLinejoin="round" /><path d="M -12 23 Q 0 14 12 23 Q 0 30 -12 23 Z" fill="#fb7185" />{[-33, 33].map(x => <ellipse key={x} cx={x} cy="8" rx="7" ry="5" fill="#f472b6" opacity="0.6" />)}</g>;
    if (kind === 'sad') return <g>{eye(-18)}{eye(18)}<path d="M -28 -24 L -11 -31 M 28 -24 L 11 -31" stroke="#1c1917" strokeWidth="4.5" strokeLinecap="round" /><path d="M -19 30 Q 0 8 19 30" fill="none" stroke="#1c1917" strokeWidth="4.5" strokeLinecap="round" /><path d="M 24 0 q 9 13 0 19 q -9 -6 0 -19 Z" fill="#38bdf8" stroke="#6ed2ff" strokeWidth="1.5" /></g>;
    return <g>{[-18, 18].map(x => <g key={x}><circle cx={x} cy="-10" r="13" fill="#fff" stroke="#cbd5e1" strokeWidth="3" /><circle cx={x} cy="-9" r="5" fill="#1c1917" /></g>)}<path d="M -32 -27 Q -20 -37 -8 -30 M 32 -27 Q 20 -37 8 -30" fill="none" stroke="#1c1917" strokeWidth="4" strokeLinecap="round" /><path d="M -20 24 q 5 -9 10 0 t 10 0 t 10 0 t 10 0" fill="none" stroke="#1c1917" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></g>;
  };
  const BX = event === 'none' ? 340 : 250;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="hbBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></radialGradient>
          <linearGradient id="hbShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          <style>{`.hbPut{animation:hbPut .4s ease-out;transform-box:fill-box;transform-origin:center}@keyframes hbPut{0%{transform:scale(.3)}60%{transform:scale(1.12)}100%{transform:scale(1)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="room" time={event === 'thunder' ? 'night' : 'day'} ground={250} window={false}>
        <g style={{ pointerEvents: 'none' }}>
          {event !== 'thunder' && <path d="M 478 144 L 634 144 L 700 370 L 420 370 Z" fill={Art.fill.beam} />}
          {/* the window: a fair day, or the storm */}
          <g transform="translate(478 26)"><rect x="-10" y="-10" width="176" height="138" rx="6" fill="#6b4a2e" stroke="#d99a5c" strokeWidth="3" /><rect width="156" height="118" fill={event === 'thunder' ? '#1e293b' : '#1d4ed8'} />
            {event === 'thunder' ? <g><g fill="#64748b"><circle cx="40" cy="26" r="20" /><circle cx="70" cy="20" r="26" /><circle cx="104" cy="26" r="21" /></g>{[18, 40, 116, 138].map((x, i) => <path key={x} d={`M ${x} ${56 + (i % 2) * 20} l -5 16`} stroke="#7dd3fc" strokeWidth="3" strokeLinecap="round" />)}</g>
              : <g><circle cx="122" cy="28" r="15" fill="#fde047" /><path d="M 0 118 V 88 Q 40 64 84 90 T 156 82 V 118 Z" fill="#2f6b24" /></g>}
            <rect width="156" height="118" fill={Art.fill.glass} /><path d="M 78 0 V 118 M 0 59 H 156" stroke="#fff" strokeWidth="6" />
            {event === 'thunder' && <path d="M 78 34 L 52 76 H 74 L 58 114 L 106 64 H 84 L 100 34 Z" fill="#fde047" stroke="#f59e0b" strokeWidth="2" />}</g>
          <ellipse cx={BX} cy="292" rx="190" ry="30" fill="#0b4a4e" /><ellipse cx={BX} cy="290" rx="156" ry="22" fill="#0f6b6c" />
          {/* Bear, sitting on the rug */}
          <g id="bear" transform={`translate(${BX} 0)`}><Art.Bounce play={puts.n} kind="wobble">
            <ellipse cy="290" rx="92" ry="12" fill="#000" opacity="0.28" />
            <ellipse cy="236" rx="66" ry="58" fill="#b7791f" stroke="#ffc46e" strokeWidth="3" /><ellipse cy="244" rx="42" ry="40" fill="#e7c78f" />
            {[-1, 1].map(s => <g key={s}><ellipse cx={s * 68} cy="226" rx="20" ry="36" fill="#a16207" stroke="#ffc46e" strokeWidth="3" transform={`rotate(${s * -24} ${s * 68} 226)`} /><ellipse cx={s * 52} cy="280" rx="32" ry="21" fill="#a16207" stroke="#ffc46e" strokeWidth="3" /><ellipse cx={s * 56} cy="281" rx="17" ry="12" fill="#e7c78f" /></g>)}
            {[-54, 54].map(x => <g key={x}><circle cx={x} cy="62" r="25" fill="#a16207" stroke="#ffc46e" strokeWidth="3" /><circle cx={x} cy="64" r="13" fill="#e7c78f" /></g>)}
            <circle cy="112" r="78" fill="#b7791f" stroke="#ffc46e" strokeWidth="3" /><circle cy="112" r="78" fill="url(#hbBall)" /><ellipse cy="120" rx="58" ry="54" fill="#f3dcae" />
            {worn && <g key={worn} className="hbPut"><g transform="translate(0 118) scale(1.18)">{face(worn)}</g></g>}
          </Art.Bounce></g>
          {event === 'ice-cream' && <g transform="translate(470 262)"><ellipse cy="26" rx="64" ry="13" fill="#f9a8d4" /><ellipse cx="46" cy="30" rx="26" ry="8" fill="#f9a8d4" /><circle cx="-4" cy="8" r="27" fill="#f472b6" /><circle cx="-4" cy="8" r="27" fill="url(#hbBall)" /><path d="M 14 -8 L 76 -46 L 40 18 Z" fill="#d97706" stroke="#ffbc6e" strokeWidth="2.5" strokeLinejoin="round" /><path d="M 30 -16 L 48 4 M 46 -27 L 58 -14 M 26 6 L 62 -36" stroke="#92400e" strokeWidth="2" /></g>}
          {event === 'present' && <g transform="translate(470 222)"><ellipse cy="66" rx="62" ry="11" fill="#000" opacity="0.28" /><Art.Shadow x={8} y={64} w={130} h={8} /><path d="M -48 -6 L -32 -22 H 64 L 48 -6 Z" fill="#86efac" /><path d="M 48 -6 L 64 -22 V 48 L 48 64 Z" fill="#166534" /><rect x="-48" y="-6" width="96" height="70" fill="#22c55e" /><rect x="-48" y="-6" width="96" height="70" fill="url(#hbShade)" /><rect x="-9" y="-6" width="18" height="70" fill="#fde047" /><path d="M 4 -16 C -44 -56 -50 -10 4 -16 C 56 -58 64 -10 4 -16 Z" fill="#facc15" stroke="#ffe26e" strokeWidth="2.5" /></g>}
        </g>
        {faces.map((k, i) => (
          <g key={k} id={'face-' + k} onClick={() => put(k)} style={{ cursor: 'pointer' }} transform={`translate(${340 + (i - (faces.length - 1) / 2) * 170} 392)`}>
            <Art.Shadow x={3} y={62} w={104} h={7} />
            <Art.Bounce play={puts.by[k] || 0} kind="squash">
              <circle r="60" fill="#fbbf24" stroke="#ffd76e" strokeWidth="4" /><circle r="60" fill="url(#hbBall)" /><g transform="scale(1.12)">{face(k)}</g>
            </Art.Bounce>
          </g>
        ))}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
