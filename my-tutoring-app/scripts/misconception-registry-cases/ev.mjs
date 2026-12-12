// One evidence packet from rows of [challenge, expected, observed]; every first response wrong.
export const ev = (summary, rows) => ({
  challengeSummary: summary, expected: rows[0][1], observed: rows[0][2], firstResponseScore: 0,
  priorAttempts: rows.slice(1).map(([challenge, , observed]) => ({ challenge, observed })),
  phases: rows.map(([challenge, expected, observed], i) => ({ itemId: `item-${i + 1}`, phase: 'answer', challenge, expected, observed, support: 'No hint opened' })),
});
