'use client';
/**
 * Whether an activity is the one on the board for the child to do now. A tutor session keeps every activity mounted (so
 * its work survives) and shows one; a directed activity starts its frames and its lines only when it is shown, or Pip
 * would talk about a hidden activity over the lesson (the tutor-ready contract, `service/director/tutorReady.ts`).
 * Outside a tutor session there is no provider, and an activity is always on the board.
 */
import React, { createContext, useContext } from 'react';

const OnBoard = createContext<boolean | null>(null);

export const OnBoardProvider: React.FC<{ shown: boolean; children: React.ReactNode }> = ({ shown, children }) =>
  <OnBoard.Provider value={shown}>{children}</OnBoard.Provider>;

/** True when the activity is on the board (or there is no tutor session around it). */
export const useOnBoard = (): boolean => useContext(OnBoard) ?? true;
