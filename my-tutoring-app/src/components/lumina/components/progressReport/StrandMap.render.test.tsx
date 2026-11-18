// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { StrandMap } from './ProgressReportCharts';
import type { ProgressReportStrandSubject } from '@/lib/studentAnalyticsAPI';

const cell = (total: number, mastered = 0, learning = 0) =>
  ({ total, mastered, shown: 0, learning, tried: 0, units: ['Unit'] });

// Shape of GET .../report `strand_map` (student 1004, math, 2026-11-17), trimmed to two strands.
const math: ProgressReportStrandSubject = {
  subject: 'MATHEMATICS', name: 'Math', grades: ['K', '1', '3'],
  strands: [
    { id: 'NUMBER', name: 'Number & place value', cells: { K: cell(37, 26, 2), '1': cell(23, 5, 2), '3': cell(24, 1, 1) } },
    { id: 'FRACTIONS', name: 'Fractions', cells: { '3': cell(28, 4) } },
  ],
};

afterEach(() => { cleanup(); });

describe('StrandMap', () => {
  it('shows mastered + shown of the total for each strand and grade', () => {
    render(<StrandMap subject={math} grade="K" />);
    const k = screen.getByLabelText(/^Number & place value, Kindergarten: 26 mastered/);
    expect(k.textContent).toBe('26/37');
    expect(screen.getByLabelText(/^Fractions, grade 3: 4 mastered/).textContent).toBe('4/28');
  });

  it('marks a grade with no unit in the strand as not taught, with no count', () => {
    render(<StrandMap subject={math} grade="K" />);
    expect(screen.getByLabelText('Fractions, Kindergarten: not taught in this grade').textContent).toBe('—');
    expect(screen.getByLabelText('Fractions, grade 1: not taught in this grade')).toBeTruthy();
  });

  it("names the child's own grade column", () => {
    render(<StrandMap subject={math} grade="1" />);
    const marks = screen.getAllByText('(their grade)');
    expect(marks).toHaveLength(1);
    expect(marks[0].parentElement?.textContent).toBe('G1 (their grade)');
  });
});
