function Display({ params, lumina }) {
  // Drum machine (ready for kindergarten): listen to a short song made of three sounds and build the same one. Frog plays its song
  // when tapped. A tap on a drum, the hands or the shaker plays it and puts it in the next empty box; a tap on a full box takes the
  // last one out. The round button plays the child's own song. The screen never shows Frog's song: it is found by ear.
  // params.song: 3-5 of 'big' | 'clap' | 'shaker'. params.beat: ms between sounds. params.friend: who plays.
  const W = 680, H = 470, KIND = { big: ['🥁', '#ef4444'], clap: ['👏', '#f59e0b'], shaker: ['🪇', '#22c55e'] }, keys = Object.keys(KIND);
  const song = (Array.isArray(params.song) ? params.song : ['big', 'big', 'clap']).filter(k => KIND[k]).slice(0, 5), gap = Number(params.beat) || 560, kind = params.friend || 'frog';
  const [row, setRow] = useState([]);
  const [plays, setPlays] = useState(0);
  const [now, setNow] = useState({ who: null, i: -1 });
  const timers = useRef([]);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => stop, []);
  useEffect(() => { lumina.goal(row.length === song.length && row.every((k, i) => k === song[i])); lumina.scene({ friend: kind, timesTheFriendPlayed: plays, soundsTheChildPut: row.length ? row : 'none yet', boxes: song.length }); }, [row, plays]);
  const play = (who, list) => { stop(); if (!list.length) return; timers.current = list.map((k, i) => setTimeout(() => { playDrum(k); setNow({ who, i }); }, 120 + i * gap)).concat([setTimeout(() => setNow({ who: null, i: -1 }), 120 + list.length * gap)]); };
  const add = k => { stop(); setNow({ who: null, i: -1 }); playDrum(k); setRow(r => (r.length < song.length ? [...r, k] : r)); };
  const bx = i => 340 + (i - (song.length - 1) / 2) * 100;
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs><linearGradient id="dmWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#201939" /><stop offset="1" stopColor="#32225b" /></linearGradient><linearGradient id="dmFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401e" /><stop offset="1" stopColor="#4a2f19" /></linearGradient><clipPath id="dmView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#dmView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#dmWall)" /><path d="M 170 0 L 60 214 H 320 L 210 0 Z" fill="#fff" opacity="0.1" />{[[40, 40], [300, 60], [420, 30], [560, 70], [640, 34], [480, 110]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="#fde68a" opacity="0.8" />)}<path d="M 0 206 H 680 V 470 H 0 Z" fill="url(#dmFloor)" /><path d="M 0 206 H 680" stroke="#f0c894" strokeWidth="8" /><ellipse cx="190" cy="214" rx="104" ry="15" fill="#000" opacity="0.2" /></g>
          <g id="friend" onClick={() => { setPlays(n => n + 1); play('friend', song); }} style={{ cursor: 'pointer' }}><rect x="96" y="22" width="188" height="200" fill="#fff" fillOpacity="0.001" /><g style={{ pointerEvents: 'none' }}><Buddy kind={kind} x={190} y={212} size={1.02} mood="happy" act={now.who === 'friend' ? 'nod' : null} actKey={now.who === 'friend' ? now.i + 1 + plays * 10 : 0} />
            {now.who === 'friend' && <g key={now.i}><text x="300" y="80" fontSize="46" fill="#fde68a">♪</text><text x="76" y="70" fontSize="38" fill="#fde68a">♫</text></g>}{now.who !== 'friend' && <g transform="translate(268 60)"><circle r="27" fill="#fde68a" stroke="#ffe26e" strokeWidth="4" /><path d="M -8 -13 L 14 0 L -8 13 Z" fill="#92400e" /></g>}</g></g>
          <g id="my-song" onClick={() => play('child', row)} style={{ cursor: 'pointer' }} transform="translate(560 120)"><circle r="58" fill="#fff" fillOpacity="0.001" /><circle cy="5" r="46" fill="#000" opacity="0.25" /><circle r="46" fill="#38bdf8" stroke="#6ed2ff" strokeWidth="5" /><path d="M -14 -23 L 25 0 L -14 23 Z" fill="#fff" /></g>
          {song.map((_, i) => <g key={i} id={'box-' + i} onClick={() => { if (row[i]) { playSound('pop'); setRow(r => r.slice(0, -1)); } }} style={{ cursor: row[i] ? 'pointer' : 'default' }} transform={`translate(${bx(i)} 282)`}><rect x="-45" y="-45" width="90" height="90" rx="16" fill="#fff7ed" fillOpacity={row[i] ? 1 : 0.35} stroke={now.who === 'child' && now.i === i ? '#38bdf8' : '#7a4a1f'} strokeWidth={now.who === 'child' && now.i === i ? 9 : 4} strokeDasharray={row[i] ? undefined : '9 7'} />{row[i] && <Drawn textAnchor="middle" dominantBaseline="central" y="3" fontSize="62" style={{ pointerEvents: 'none' }}>{KIND[row[i]][0]}</Drawn>}</g>)}
          {keys.map((k, i) => <g key={k} id={'sound-' + k} onClick={() => add(k)} style={{ cursor: 'pointer' }} transform={`translate(${340 + (i - 1) * 180} 400)`}><rect x="-76" y="-46" width="152" height="98" rx="20" fill="#000" opacity="0.2" /><rect x="-78" y="-52" width="156" height="98" rx="20" fill={KIND[k][1]} stroke="#1e293b" strokeWidth="4" /><rect x="-70" y="-45" width="140" height="28" rx="14" fill="#fff" opacity="0.25" /><Drawn textAnchor="middle" dominantBaseline="central" fontSize="72" style={{ pointerEvents: 'none' }}>{KIND[k][0]}</Drawn></g>)}
        </g>
      </svg>
    </Panel>
  );
}
