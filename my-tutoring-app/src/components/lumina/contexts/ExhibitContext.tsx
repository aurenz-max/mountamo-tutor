'use client';

import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo } from 'react';
import { thingsWithParts } from '../things/lessonThings';
import { setLessonThings } from '../things/things';
import { ObjectiveData, ManifestItem, OrderedComponent } from '../types';

interface ExhibitContextType {
  objectives: ObjectiveData[];
  manifestItems: ManifestItem[];
  /** The lesson's sections in the order they render. Empty outside a lesson. */
  sections: OrderedComponent[];
  getObjectivesForComponent: (instanceId: string) => ObjectiveData[];
}

const ExhibitContext = createContext<ExhibitContextType | null>(null);

interface ExhibitProviderProps {
  /** The lesson's topic, so that "Bucket" in a lesson about excavators shows the excavator's (`lessonPart`). */
  topic?: string;
  objectives: ObjectiveData[];
  manifestItems: ManifestItem[];
  sections?: OrderedComponent[];
  children: React.ReactNode;
}

const NO_SECTIONS: OrderedComponent[] = [];
const NO_THINGS: string[] = [];
const useBeforeActivities = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// Stable no-provider fallback — consumers hold context values in hook
// dependency arrays, so identity must not churn per call.
const EMPTY_EXHIBIT_CONTEXT: ExhibitContextType = {
  objectives: [],
  manifestItems: [],
  sections: NO_SECTIONS,
  getObjectivesForComponent: () => [],
};

export const ExhibitProvider: React.FC<ExhibitProviderProps> = ({
  topic,
  objectives,
  manifestItems,
  sections = NO_SECTIONS,
  children
}) => {
  const things = useMemo(() => (topic ? thingsWithParts(topic, objectives.map(o => o.text)).map(t => t.thing) : NO_THINGS), [topic, objectives]);
  // Set while rendering, because the activities below look their pictures up as they render. One lesson is open at a time.
  if (typeof window !== 'undefined') setLessonThings(things);
  // A layout effect runs before the activities' own effects, which look pictures up too.
  useBeforeActivities(() => { setLessonThings(things); return () => setLessonThings(NO_THINGS); }, [things]);

  // Memoized so consumers (e.g. usePrimitiveEvaluation's submitResult) keep a
  // stable identity across unrelated re-renders.
  const value = useMemo<ExhibitContextType>(() => ({
    objectives,
    manifestItems,
    sections,
    getObjectivesForComponent: (instanceId: string): ObjectiveData[] => {
      const item = manifestItems.find(m => m.instanceId === instanceId);
      if (!item || !item.objectiveIds) return [];
      return objectives.filter(obj => item.objectiveIds?.includes(obj.id));
    },
  }), [objectives, manifestItems, sections]);

  return (
    <ExhibitContext.Provider value={value}>
      {children}
    </ExhibitContext.Provider>
  );
};

export const useExhibitContext = () => {
  const context = useContext(ExhibitContext);
  if (!context) {
    // Empty default if not in context (graceful degradation)
    return EMPTY_EXHIBIT_CONTEXT;
  }
  return context;
};
