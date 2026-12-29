/** The children of the signed-in login (`backend/app/api/endpoints/children.py`). */
import { authApi } from '@/lib/authApiClient';
import type { PlayTier } from './manifest/preschool-play/playCanvases';
import type { Reads } from './learner/profile';

export interface Child {
  student_id: number;
  /** Null until a grown-up names the login's own child. */
  name: string | null;
  /** The level the play days start from. The order of the days is the same for every child. */
  play_start: PlayTier | null;
  /** What print a grown-up says this child reads. Wins over the grade and the records; null (or absent): Lumina works it out. */
  reads?: Reads | null;
  /** The login's own student: the record every login has had from the start. */
  own: boolean;
}
export type ChildDetails = { name: string; play_start: PlayTier | null; reads?: Reads | null };

export const listChildren = async (): Promise<Child[]> => (await authApi.get<{ children: Child[] }>('/api/children')).children;
export const addChild = (details: ChildDetails): Promise<Child> => authApi.post<Child>('/api/children', details);
export const updateChild = (studentId: number, details: ChildDetails): Promise<Child> => authApi.put<Child>(`/api/children/${studentId}`, details);

// Who played last on this browser, so the next visit opens as them even before the list arrives, or offline.
const key = (uid: string) => `lumina-playing:${uid}`;

export function lastPlaying(uid: string): Child | null {
  try {
    const c = JSON.parse(window.localStorage.getItem(key(uid)) ?? 'null');
    return typeof c?.student_id === 'number' ? c : null;
  } catch {
    return null;
  }
}

export function rememberPlaying(uid: string, child: Child | null): void {
  try {
    if (child) window.localStorage.setItem(key(uid), JSON.stringify(child));
    else window.localStorage.removeItem(key(uid));
  } catch { /* storage blocked */ }
}
