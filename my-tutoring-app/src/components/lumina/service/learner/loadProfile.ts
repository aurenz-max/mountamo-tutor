/**
 * Loads one child's learner profile at lesson start (`profile.ts`): the letter tallies the "My activity" page shows, and the
 * curriculum's mastery of the reading units the progress report shows. Each read is bounded and may fail: a missing one leaves
 * its source out, and with nothing at all the profile is the grade's default. Never blocks a lesson.
 */
import { analyticsApi, type ProgressReportResponse } from '@/lib/studentAnalyticsAPI';
import { buildLearnerProfile, type LearnerProfile, type ParentSetting } from './profile';

const WAIT_MS = 4000;
/** The curriculum units that say whether a child reads (Language Arts). */
export const READING_UNIT = /phonics|word recognition|reading foundations/i;

const bounded = <T>(p: Promise<T>): Promise<T | null> =>
  Promise.race([p.catch(() => null), new Promise<null>(r => setTimeout(() => r(null), WAIT_MS))]);

/** Mastered and total subskills in the reading units of the report's grade map. Null when it has none. */
export function readingMastery(report: Pick<ProgressReportResponse, 'grade_map'> | null): { mastered: number; total: number } | null {
  const units = (report?.grade_map ?? []).flatMap(s => s.units ?? []).filter(u => READING_UNIT.test(u.title ?? ''));
  const total = units.reduce((n, u) => n + (u.total ?? 0), 0);
  return total ? { mastered: units.reduce((n, u) => n + (u.mastered ?? 0), 0), total } : null;
}

export async function loadLearnerProfile(studentId: string | undefined, grade: string, parent?: ParentSetting | null): Promise<LearnerProfile> {
  const id = Number.parseInt(studentId ?? '', 10);
  if (!Number.isFinite(id)) return buildLearnerProfile({ grade, parent });
  const [letters, report] = await Promise.all([
    bounded(analyticsApi.getComponentMastery(id, 'letter_sound')),
    bounded(analyticsApi.getProgressReport(id)),
  ]);
  return buildLearnerProfile({ grade, letterSounds: letters?.components ?? null, reading: readingMastery(report), parent });
}
