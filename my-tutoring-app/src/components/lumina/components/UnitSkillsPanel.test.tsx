// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { subskillsOf } from '../service/tries/curriculumLinks';
import UnitSkillsPanel from './UnitSkillsPanel';

const api = vi.hoisted(() => ({ getPartTries: vi.fn(), getProgressReport: vi.fn(async () => ({ subskill_stats: {} })) }));
vi.mock('@/lib/studentAnalyticsAPI', () => ({ analyticsApi: api }));
vi.mock('@/components/landing/LandingPrimitiveDemos', () => ({ subjectVisual: () => ({ accent: 'cyan' }) }));

const GROUP_2 = subskillsOf('letter:name:K')[0];
const unit = (id: string): any => ({ id: 'u', title: 'The Alphabet', subject: 'Language Arts', grade: 'K', skills: [{ id: 's', description: 'Letter Recognition',
  subskills: [{ id, description: 'Letter Group 2', parentSummary: null, status: 'not_started', gate: 0, theta: null, sigma: null, abilityObservations: 0, pCorrect: null }] }] });
const tried = (day: string) => ({ id: day, at: `2026-12-${day}T18:00:00Z`, primitive_type: 'agent-canvas', game_id: 'letter-names-keh', evidence: [],
  tries: [{ about: ['letter:name:K'], ask: 'name', letter: 'K', by: 'picked', right: true }] });

beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); api.getPartTries.mockReset(); });
afterEach(cleanup);

it('shows play beside a linked subskill, and leaves its mastery alone', async () => {
  api.getPartTries.mockResolvedValue({ attempts: [tried('20'), tried('21'), tried('22')], more: false });
  render(<UnitSkillsPanel detail={unit(GROUP_2)} studentId={7} onClose={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: /skill focus/ }));
  expect(await screen.findByText('Names the capital K.')).toBeTruthy();
  expect(screen.getByText('Seen in play games, not counted toward mastery')).toBeTruthy();
  expect(screen.getByText('0 of 1 mastered')).toBeTruthy();
  expect(screen.getByText('Not started')).toBeTruthy();
});

it('reads no play for a unit nothing is linked to', async () => {
  render(<UnitSkillsPanel detail={unit('OTHER')} studentId={7} onClose={() => {}} />);
  await waitFor(() => expect(api.getProgressReport).toHaveBeenCalled());
  expect(api.getPartTries).not.toHaveBeenCalled();
});
