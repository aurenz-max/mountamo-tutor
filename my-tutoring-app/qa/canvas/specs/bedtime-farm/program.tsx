function Display({ params, lumina }) {
  // Preschool. The living farm at night: two or three of one animal are still up, round a barn, hay or a hen house, and
  // there is one blanket. A tap tucks an animal in; a tap on it again takes the blanket off. The child walks round to look.
  // params.place: 'barn', 'bale', 'under', 'pile' or 'coop'. params.kind: the animal. params.where: where each one stands.
  // params.find: the place the ask names. params.start: how many stretches round the child starts (2 is the side).
  const place = String(params.place || 'pile'), kind = String(params.kind || 'dog'), find = String(params.find || 'behind');
  const where = Array.isArray(params.where) && params.where.length ? params.where.map(String) : ['behind', 'front'];
  const start = Number(params.start) || 0, W = 680, H = 440;
  const THING = { barn: 'barn', bale: 'hay', under: 'hen house', pile: 'hay', coop: 'hen house' }[place] || 'hay';
  const SPOT = { in: 'in', on: 'on', under: 'under', behind: 'behind', front: 'in front of', beside: 'next to' };
  const who = useMemo(() => where.map((at, i) => ({ id: `animal-${i + 1}`, kind, at })), []);

  const night = useRef(null), drag = useRef(null);
  const [marks, setMarks] = useState([]);
  const [tucked, setTucked] = useState(null);
  const [look, setLook] = useState({ side: Math.abs(start) >= 2 ? 'side' : 'front', left: true, right: true });

  const looked = () => { const n = night.current, [left, right] = n.room(); setLook({ side: n.side(), left, right }); };
  const ready = (n) => {
    night.current = n; looked();
    n.onFrame = (m) => setMarks(was => (was.length === m.length && m.every((q, i) => q.seen === was[i].seen && Math.abs(q.x - was[i].x) * W < 1.5 && Math.abs(q.y - was[i].y) * H < 1.5) ? was : m));
  };
  const walk = (n) => { if (!night.current) return; night.current.walk(n); looked(); };
  const tuck = (id) => { const next = tucked === id ? null : id; setTucked(next); night.current.tuck(next); };

  const at = tucked ? where[who.findIndex(q => q.id === tucked)] : null;
  useEffect(() => {
    lumina.goal(at !== null && at === find);
    lumina.scene({ place: `the farm at night, by the ${THING}`, childIsLookingFrom: look.side === 'side' ? 'the side' : look.side === 'behind' ? 'behind it' : 'the front', animalsInSight: `${marks.filter(m => m.seen).length} ${kind}`, blanketIsOn: at ? `the ${kind} ${SPOT[at]} the ${THING}` : 'nobody yet' });
  }, [at, look.side, marks]);

  // A finger drawn across the picture walks round as well as the arrows do.
  const down = (e) => { drag.current = { x: e.clientX }; };
  const move = (e) => { if (!drag.current || !night.current) return; const dx = e.clientX - drag.current.x; if (Math.abs(dx) < 3) return; drag.current.x = e.clientX; night.current.drag(dx / W); };
  const up = () => { if (drag.current && night.current) looked(); drag.current = null; };

  const arrow = (id, n, on, d) => on && <button id={id} aria-label={n < 0 ? 'Walk round to the left' : 'Walk round to the right'} onClick={() => walk(n)}
    style={{ position: 'absolute', bottom: 14, [n < 0 ? 'left' : 'right']: 12, width: 72, height: 72, borderRadius: 36, border: '2px solid rgba(147,197,253,.6)', background: 'rgba(15,42,99,.82)', boxShadow: 'inset 0 2px 0 rgba(255,255,255,.3)', pointerEvents: 'auto', cursor: 'pointer', padding: 0 }}>
    <svg viewBox="0 0 24 24" width="42" height="42" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', margin: 'auto' }}><path d={d} /></svg>
  </button>;

  return (
    <Panel>
      <div style={{ position: 'relative', width: '100%', height: H, borderRadius: 18, overflow: 'hidden', touchAction: 'none', background: '#101a3c' }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}>
        <Live3D thing="bedtime" w={W} h={H} options={{ place, who, start }} onReady={ready} style={{ height: '100%', aspectRatio: 'auto' }}>
          {marks.map((m) => {
            const size = Math.max(76, Math.min(190, m.size * H));
            return m.seen && <button key={m.id} id={m.id} aria-label={kind} onClick={() => tuck(m.id)} style={{ position: 'absolute', left: `${m.x * 100}%`, top: `${m.y * 100}%`, width: size, height: size, transform: 'translate(-50%, -50%)', borderRadius: '50%', border: 0, background: 'transparent', pointerEvents: 'auto', cursor: 'pointer', padding: 0 }} />;
          })}
          {night.current && arrow('walk-left', -1, look.left, 'M15 5l-7 7 7 7')}
          {night.current && arrow('walk-right', 1, look.right, 'M9 5l7 7-7 7')}
        </Live3D>
      </div>
    </Panel>
  );
}
