'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { setActiveChild } from '@/lib/activeChild';
import { addChild, lastPlaying, listChildren, rememberPlaying, updateChild, type Child, type ChildDetails } from '../service/children';

// ═══════════════════════════════════════════════════════════════════════
// StudentContext — the single place student identity is resolved in Lumina.
//
// Every consumer (daily session, evaluation attribution, generation
// personalization, tutor) reads the id from here, never from a literal.
//
// Resolution order (step 4 of the personalization plan — auth is live):
//   1. NEXT_PUBLIC_LUMINA_DEV_STUDENT_ID — explicit dev pin. Wins over auth
//      so IRT/persona paths can be tested against a seeded student (e.g.
//      1004); StudentBadge shows the amber "dev:N" marker when it diverges
//      from the signed-in user's mapping.
//   2. The child who is playing. One login can hold several children, each with
//      a student record of their own; a grown-up picks who is playing, and this
//      browser remembers it. `activeChild` tells the backend on every request.
//   3. The authenticated user's own student_id (firebase_uid → student_id,
//      resolved by get_user_context on the backend and carried on
//      AuthContext.userProfile).
//   4. FALLBACK_STUDENT_ID — unauthenticated / profile still loading. Auth
//      loading briefly resolves here, then flips to the real id; sessions
//      started after load (the normal path) never see the fallback.
// ═══════════════════════════════════════════════════════════════════════

const DEV_PIN = process.env.NEXT_PUBLIC_LUMINA_DEV_STUDENT_ID;
const FALLBACK_STUDENT_ID = '1';

interface StudentContextValue {
  studentId: string;
  /**
   * True when no real student is behind this session — no signed-in user and
   * no dev pin, so studentId is the shared FALLBACK. Consumers use this to
   * invite the visitor to create an account (the "sign up to save" on-ramp)
   * before their progress is attributed to the anonymous fallback and lost.
   */
  isAnonymous: boolean;
  /**
   * True once identity is RESOLVED: dev pin, confirmed signed-out (anonymous),
   * or the signed-in user's student mapping has arrived. While auth/profile
   * are in flight, studentId is still the shared fallback — surfaces that
   * fetch student-scoped data must wait for ready instead of firing requests
   * for the fallback id (they 403 and get cached as empty).
   */
  ready: boolean;
  /** The child who is playing, when it is known. */
  child: Child | null;
  /** This login's children, its own first. Empty when signed out, dev-pinned, or before they load. */
  children: Child[];
  /** True once `child` is as good as it will get: the list arrived, or could not. */
  childReady: boolean;
  /** NEXT_PUBLIC_LUMINA_DEV_STUDENT_ID is in force, so nobody can be picked. */
  pinned: boolean;
  /** How many times a grown-up changed who is playing on this page: the app starts fresh for each. */
  switches: number;
  choose: (child: Child) => void;
  add: (details: ChildDetails) => Promise<void>;
  update: (child: Child, details: ChildDetails) => Promise<void>;
}

const StudentContext = createContext<StudentContextValue>({
  studentId: DEV_PIN || FALLBACK_STUDENT_ID,
  isAnonymous: !DEV_PIN,
  ready: true,
  child: null,
  children: [],
  childReady: true,
  pinned: !!DEV_PIN,
  switches: 0,
  choose: () => {},
  add: async () => {},
  update: async () => {},
});

export const StudentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, userProfile, loading } = useAuth();

  const uid = DEV_PIN ? undefined : user?.uid;
  const own = userProfile?.student_id;
  // Everything below is one login's: another login's list and pick never show.
  const [list, setList] = useState<{ uid: string; children: Child[] } | null>(null);
  const [pick, setPick] = useState<{ uid: string; child: Child | null } | null>(null);
  const [switches, setSwitches] = useState(0);
  const remembered = useMemo(() => (uid ? lastPlaying(uid) : null), [uid]);
  const kids = useMemo(() => (list && list.uid === uid ? list.children : []), [list, uid]);
  const picked = pick && pick.uid === uid ? pick.child : remembered;
  // The list's copy is the newest. With no pick, the login's own child is playing.
  const child = !uid ? null : picked ? kids.find(c => c.student_id === picked.student_id) ?? picked : kids.find(c => c.own) ?? null;
  const playingId = child?.student_id ?? own;

  useEffect(() => {
    if (!uid || own == null) return;
    let cancelled = false;
    listChildren()
      .then(children => {
        if (cancelled) return;
        setList({ uid, children });
        // A remembered child who is no longer this login's.
        const was = lastPlaying(uid);
        if (was && !children.some(c => c.student_id === was.student_id)) { rememberPlaying(uid, null); setPick({ uid, child: null }); }
      })
      .catch(err => {
        console.warn('[Student] children not loaded:', err);
        if (!cancelled) setList({ uid, children: [] });
      });
    return () => { cancelled = true; };
  }, [uid, own]);

  const choose = useCallback((next: Child) => {
    if (!uid) return;
    rememberPlaying(uid, next);
    setPick({ uid, child: next });
    if (next.student_id !== playingId) setSwitches(n => n + 1);
  }, [uid, playingId]);

  const put = useCallback((saved: Child) => {
    if (!uid) return;
    setList(l => {
      const had = l && l.uid === uid ? l.children : [];
      return { uid, children: had.some(c => c.student_id === saved.student_id) ? had.map(c => (c.student_id === saved.student_id ? saved : c)) : [...had, saved] };
    });
    if (lastPlaying(uid)?.student_id === saved.student_id) rememberPlaying(uid, saved);
  }, [uid]);
  const add = useCallback(async (details: ChildDetails) => { const c = await addChild(details); put(c); choose(c); }, [put, choose]);
  const update = useCallback(async (c: Child, details: ChildDetails) => put(await updateChild(c.student_id, details)), [put]);

  const studentId = DEV_PIN || (playingId != null ? String(playingId) : FALLBACK_STUDENT_ID);

  // Set while rendering, not in an effect: the screens under this provider fetch in their own effects, which run first.
  setActiveChild(uid && own != null && playingId !== own ? String(playingId) : null);
  useEffect(() => () => setActiveChild(null), []);

  // A dev pin is a real (seeded) student for testing; only treat a session as
  // anonymous when there's neither a pin nor a signed-in Firebase user.
  const isAnonymous = !DEV_PIN && !user;

  // Signed-in but profile not yet loaded (initial fetch or background retry
  // after a transient failure) → not ready; AuthContext keeps retrying, so
  // this resolves rather than sticking.
  const ready = !!DEV_PIN || (!loading && (!user || userProfile?.student_id != null));

  return (
    <StudentContext.Provider value={{
      studentId, isAnonymous, ready, child, children: kids, childReady: ready && (!uid || list?.uid === uid), pinned: !!DEV_PIN, switches, choose, add, update,
    }}>
      {children}
    </StudentContext.Provider>
  );
};

export function useStudent(): StudentContextValue {
  return useContext(StudentContext);
}
