/**
 * The child agent's lines for the play session on screen, where a canvas reads them (`AgentCanvas.tsx`). Set by the play
 * note when the card arrives, cleared when the session closes. No imports, so the canvas does not load the note's saving.
 */
let lines = new Map<string, string>();
const key = (canvasId: string, problem: string) => `${canvasId}\n${problem}`;

export function setCardLines(games: ReadonlyArray<{ game: string; lines: ReadonlyArray<{ problem: string; say: string }> }>): void {
  lines = new Map(games.flatMap(g => g.lines.map(l => [key(g.game, l.problem), l.say] as const)));
}

export const cardLine = (canvasId: string | undefined, problem: string): string | undefined => (canvasId ? lines.get(key(canvasId, problem)) : undefined);
