function Display({ params, lumina }) {
  // Turn the tiles (ready for kindergarten): the same shape can be turned to face another way. A small picture made of four tiles hangs on
  // the wall. The big one on the floor has the same tiles, some facing the wrong way. A tap turns a tile a quarter turn.
  // params.want and params.have: four turns, 0-3, for top left, top right, bottom left, bottom right. params.shape: 'corner' (a
  // triangle filling one corner half) or 'round' (a quarter circle). params.color: the shape's colour.
  const W = 680, H = 440, turns = v => (Array.isArray(v) ? v : [0, 1, 3, 2]).map(Number).slice(0, 4), want = turns(params.want), have = turns(params.have), round = params.shape === 'round', color = params.color || '#ef4444', CORNER = ['top left', 'top right', 'bottom right', 'bottom left'], PLACE = ['top left', 'top right', 'bottom left', 'bottom right'];
  const [r, setR] = useState(have);
  useEffect(() => { lumina.goal(r.every((v, i) => v % 4 === want[i] % 4)); lumina.scene({ shapeOnEachTile: round ? 'a quarter circle' : 'a triangle', bigPicture: r.map((v, i) => `${PLACE[i]} tile: its shape fills the ${CORNER[v % 4]} corner`), smallPicture: want.map((v, i) => `${PLACE[i]} tile: its shape fills the ${CORNER[v % 4]} corner`) }); }, [r.join()]);
  // One tile 100 wide, centred, its shape in the top left corner before it is turned.
  const face = <g><rect x="-50" y="-50" width="100" height="100" fill="#fffdf5" /><path d={round ? 'M -50 -50 H 44 A 94 94 0 0 1 -50 44 Z' : 'M -50 -50 H 50 L -50 50 Z'} fill={color} /></g>;
  const turn = i => { playSound('pop'); setR(l => l.map((v, k) => (k === i ? v + 1 : v))); };
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs><linearGradient id="ttFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7d4c24" /><stop offset="1" stopColor="#5f3d22" /></linearGradient><clipPath id="ttView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#ttView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#ttFloor)" />{[88, 176, 264, 352].map(y => <path key={y} d={`M 0 ${y} H 680`} stroke="#a5733d" strokeWidth="3" opacity="0.45" />)}<rect x="24" y="84" width="214" height="262" rx="18" fill="#b9d3ea" stroke="#64748b" strokeWidth="4" />
            <g transform="translate(0 38)"><path d="M 131 70 L 70 116 M 131 70 L 192 116" stroke="#78716c" strokeWidth="4" /><circle cx="131" cy="70" r="7" fill="#57534e" /><rect x="50" y="112" width="162" height="162" rx="6" fill="#7a4a1f" /><rect x="61" y="123" width="140" height="140" fill="#fffdf5" />{want.map((v, i) => <g key={i} transform={`translate(${96 + (i % 2) * 70} ${158 + Math.floor(i / 2) * 70}) scale(0.7) rotate(${v * 90})`}>{face}</g>)}<path d="M 131 123 V 263 M 61 193 H 201" stroke="#94a3b8" strokeWidth="2" /></g><rect x="266" y="30" width="390" height="390" rx="16" fill="#000" opacity="0.2" /><rect x="262" y="24" width="390" height="390" rx="16" fill="#475569" /></g>
          {r.map((v, i) => <g key={i} id={'tile-' + i} onClick={() => turn(i)} style={{ cursor: 'pointer' }} transform={`translate(${367 + (i % 2) * 180} ${129 + Math.floor(i / 2) * 180})`}><g style={{ transform: `rotate(${v * 90}deg)`, transition: 'transform .25s ease-out' }}><g transform="scale(1.74)">{face}</g><rect x="-87" y="-87" width="174" height="174" fill="none" stroke="#1e293b" strokeWidth="3" /></g></g>)}
        </g>
      </svg>
    </Panel>
  );
}
