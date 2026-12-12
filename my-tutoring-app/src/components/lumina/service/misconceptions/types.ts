/** A named misconception: stable id, the wrong rule, and what it looks like in the child's work. */
export interface KnownMisconception {
  id: string;
  /** The wrong rule, as a claim about what the child believes. */
  idea: string;
  /** What the child does or answers when the rule is at work. */
  wrongAction: string;
}

export interface MisconceptionScope {
  /** Published subject id, e.g. MATHEMATICS. */
  subject: string;
  /** 'K' or '1'..'5'. */
  grade: string;
  bySubskill: Readonly<Record<string, readonly string[]>>;
}

export const M = (id: string, idea: string, wrongAction: string): KnownMisconception => ({ id, idea, wrongAction });
