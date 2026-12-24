function Display({ params, lumina }) {
  // Cookie shapes (ready for kindergarten): a shape keeps its name when it is turned, small or thin. A baking tray holds
  // cookies. The child taps every cookie of the named shape; a tapped cookie gets icing and sprinkles, another tap takes
  // the icing off. Every cookie takes icing alike.
  // params.find: 'triangle' | 'circle' | 'square'. params.cookies: 5 or 6 of { shape, turn (degrees), size (0.7-1.15) };
  // shape: triangle, thin (a thin triangle), corner (a triangle with a square corner), circle, oval, square, rectangle,
  // slice (a triangle with one round side), kite, star, heart.
  const W = 680, H = 460;
  const D = {
    triangle: 'M 0 -56 L 56 42 H -56 Z', thin: 'M 0 -64 L 30 52 H -30 Z', corner: 'M -50 -56 V 46 H 58 Z',
    circle: 'M -52 0 A 52 52 0 1 0 52 0 A 52 52 0 1 0 -52 0 Z', oval: 'M -68 0 A 68 40 0 1 0 68 0 A 68 40 0 1 0 -68 0 Z',
    square: 'M -46 -46 H 46 V 46 H -46 Z', rectangle: 'M -68 -36 H 68 V 36 H -68 Z', slice: 'M 0 -60 L 52 26 Q 0 74 -52 26 Z',
    kite: 'M 0 -62 L 40 -18 L 0 62 L -40 -18 Z', star: 'M 0 -60 L 17 -20 L 60 -18 L 26 9 L 38 52 L 0 27 L -38 52 L -26 9 L -60 -18 L -17 -20 Z',
    heart: 'M 0 54 C -26 30 -62 8 -58 -24 C -54 -56 -14 -60 0 -30 C 14 -60 54 -56 58 -24 C 62 8 26 30 0 54 Z',
  };
  const KIND = { triangle: 'triangle', thin: 'triangle', corner: 'triangle', circle: 'circle', square: 'square' };
  const SAYS = { triangle: 'triangle', thin: 'thin triangle', corner: 'triangle with a square corner', slice: 'shape with two straight sides and one round side' };
  const find = ['triangle', 'circle', 'square'].includes(params.find) ? params.find : 'triangle';
  const cookies = (Array.isArray(params.cookies) && params.cookies.length >= 4 ? params.cookies : [{ shape: 'triangle' }, { shape: 'circle' }, { shape: 'square' }, { shape: 'triangle', turn: 180 }, { shape: 'heart' }]).slice(0, 6).map(c => ({ shape: D[c.shape] ? c.shape : 'circle', turn: Number(c.turn) || 0, size: Math.max(0.7, Math.min(1.15, Number(c.size) || 1)) }));
  const [iced, setIced] = useState([]);

  useEffect(() => {
    lumina.goal(cookies.every((c, i) => (KIND[c.shape] === find) === iced.includes(i)));
    const name = c => `${c.size < 0.85 ? 'small ' : ''}${c.turn ? 'turned ' : ''}${SAYS[c.shape] || c.shape}`;
    lumina.scene({ cookiesWithIcing: cookies.filter((c, i) => iced.includes(i)).map(name), plainCookies: cookies.filter((c, i) => !iced.includes(i)).map(name) });
  }, [iced]);

  const tap = i => setIced(s => (s.includes(i) ? s.filter(x => x !== i) : [...s, i]));
  const top = Math.ceil(cookies.length / 2);
  const spot = i => { const n = i < top ? top : cookies.length - top, k = i < top ? i : i - top; return { x: 340 + (k - (n - 1) / 2) * 196, y: i < top ? 136 : 314 }; };
  const SPRINKLES = [[-16, 4, 20, '#2563eb'], [12, -6, -40, '#facc15'], [2, 20, 70, '#16a34a'], [-4, -16, 10, '#dc2626'], [18, 14, 35, '#7c3aed'], [-20, 22, -20, '#f97316']];

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="shTray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a97a8" /><stop offset="1" stopColor="#66748a" /></linearGradient>
          <linearGradient id="shDough" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6d08f" /><stop offset="1" stopColor="#dc9c4c" /></linearGradient>
          <pattern id="shCloth" width="56" height="56" patternUnits="userSpaceOnUse"><rect width="56" height="56" fill="#4a1a2a" /><rect width="28" height="56" fill="#a83a4a" opacity="0.35" /><rect width="56" height="28" fill="#a83a4a" opacity="0.35" /></pattern>
          <clipPath id="shView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#shView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#shCloth)" />
            <rect x="30" y="34" width="632" height="410" rx="34" fill="#000" opacity="0.22" /><rect x="24" y="24" width="632" height="410" rx="34" fill="#a9b5c4" stroke="#6eaeff" strokeWidth="3" /><rect x="40" y="40" width="600" height="378" rx="24" fill="url(#shTray)" stroke="#4b5768" strokeWidth="2" />
            <path d="M 66 64 H 330 M 66 82 H 190" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.16" />
          </g>
          {cookies.map((c, i) => { const p = spot(i), on = iced.includes(i); return <g key={i} id={'cookie-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer' }} transform={`translate(${p.x} ${p.y})`}>
            <circle r="76" fill="#fff" fillOpacity="0.001" />
            <g style={{ pointerEvents: 'none' }} strokeLinejoin="round">
              <g transform={`translate(5 9) rotate(${c.turn}) scale(${c.size})`}><path d={D[c.shape]} fill="#1e293b" stroke="#1e293b" strokeWidth="12" opacity="0.3" /></g>
              <g transform={`rotate(${c.turn}) scale(${c.size})`}><path d={D[c.shape]} fill="#a8672a" stroke="#a8672a" strokeWidth="14" /><path d={D[c.shape]} fill="url(#shDough)" stroke="#e2a95c" strokeWidth="7" />
                {on ? <g clipPath={`url(#shIce${i})`}><clipPath id={'shIce' + i}><path d={D[c.shape]} transform="scale(.9)" /></clipPath><path d={D[c.shape]} transform="scale(.86)" fill="#fbcfe8" stroke="#f472b6" strokeWidth="5" />{SPRINKLES.map(([x, y, r, col]) => <rect key={x + ',' + y} x={x - 7} y={y - 2.5} width="14" height="5" rx="2.5" fill={col} transform={`rotate(${r} ${x} ${y})`} />)}</g>
                  : [[-14, 6], [12, -8], [4, 22], [16, 16]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.5" fill="#b9762f" opacity="0.7" />)}</g>
            </g>
          </g>; })}
        </g>
      </svg>
    </Panel>
  );
}
