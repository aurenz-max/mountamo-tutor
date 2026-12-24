/** The light on a round glass vessel, laid over whatever is in it: a bright streak, a soft one, and shade at both sides. */
export const GlassShine = () => (
  <div aria-hidden className="pointer-events-none absolute inset-0"
    style={{ background: 'linear-gradient(to right, rgba(2,6,23,0.35), transparent 14%, rgba(255,255,255,0.22) 18%, rgba(255,255,255,0.04) 27%, transparent 60%, rgba(2,6,23,0.38) 90%, rgba(255,255,255,0.12))' }} />
);
