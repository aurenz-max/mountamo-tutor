import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { drawPicture } from '../../../service/lessonApi';
import { Wrench, Gauge, Zap, Clock, Globe, Ruler, Sparkles, Cog, History as HistoryIcon, Image as ImageIcon, ArrowRight } from 'lucide-react';
import { SpotlightCard } from '../../../components/SpotlightCard';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import {
  LuminaCard,
  LuminaCardContent,
  LuminaCardDescription,
  LuminaCardHeader,
  LuminaCardTitle,
  LuminaButton,
  LuminaBadge,
  surface, LuminaSubjectPicture, useSubjectDrawing } from '../../../ui';
import { SoundManager } from '../../../utils/SoundManager';
import { usePrimitiveEvaluation, type MachineProfileMetrics, type PrimitiveEvaluationResult } from '../../../evaluation';
import SizeItUp, { type SizeResult } from '../../profile-acts/SizeItUp';
import { SIZE_TOLERANCE, drawingFor, firstSize } from '../../profile-acts/sizeItUpModel';
import { describeSize, sizeAsk, sizeItems, sizeMiss, sizeScene } from '../../profile-acts/sizeItUpWorkspace';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import type { TeachingEvaluationResult } from '../../../components/live-activity/runtime/useWorkspaceRunner';
import { useWorkspaceProgressFor } from '../../../components/live-activity/runtime/useWorkspaceProgress';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { machineProfileBoss } from './machineProfile.boss';

const useSizeProgress = useWorkspaceProgressFor('machine-profile');

// ============================================================================
// Data Interfaces (Single Source of Truth)
// ============================================================================

export interface QuickStats {
  topSpeed?: string | null;
  weight?: string | null;
  range?: string | null;
  capacity?: string | null;
  yearIntroduced?: string | null;
  powerSource?: string | null;
  size?: string | null;
  speedComparison?: string | null;
  weightComparison?: string | null;
  sizeComparison?: string | null;
}

export interface KeyComponent {
  name: string;
  description: string;
  funAnalogy?: string | null;
}

export interface MachineHistory {
  inventor?: string | null;
  yearInvented?: string | null;
  originStory?: string | null;
  milestones?: string[];
  famousExamples?: string[];
}

export interface FascinatingFact {
  title: string;
  description: string;
  icon?: 'sparkles' | 'zap' | 'gauge' | 'clock' | 'globe' | 'ruler';
}

export interface MachineProfileData {
  machineName: string;
  designation?: string | null;
  nameMeaning?: string | null;
  category?: 'airplane' | 'helicopter' | 'car' | 'train' | 'ship' | 'truck' | 'submarine' | 'bicycle' | 'construction' | 'spacecraft';
  era?: string;
  imageUrl?: string | null;
  imagePrompt?: string;
  quickStats?: QuickStats;
  howItWorks?: string;
  keyComponents?: KeyComponent[];
  history?: MachineHistory;
  fascinatingFacts?: FascinatingFact[];
  realWorldConnections?: string[];
  relatedMachines?: string[];
  gradeBand?: 'K-2' | '3-5';
  // Evaluation props, injected by the renderer (`supportsEvaluation`).
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: unknown) => void;
}

// ============================================================================
// Category Theming
// ============================================================================
// Per-category accent (text + hex) drives the ambient glow, SpotlightCard
// color, and accent text throughout. These categories don't map 1:1 onto the
// LUMINA_ACCENTS palette, so this bespoke map stays as the source of category
// color identity.

const CATEGORY_COLORS = {
  airplane: { text: 'text-sky-300', accent: '#0ea5e9', rgb: '14, 165, 233' },
  helicopter: { text: 'text-teal-300', accent: '#14b8a6', rgb: '20, 184, 166' },
  car: { text: 'text-red-300', accent: '#f87171', rgb: '248, 113, 113' },
  train: { text: 'text-orange-300', accent: '#fb923c', rgb: '251, 146, 60' },
  ship: { text: 'text-blue-300', accent: '#60a5fa', rgb: '96, 165, 250' },
  truck: { text: 'text-amber-300', accent: '#fbbf24', rgb: '251, 191, 36' },
  submarine: { text: 'text-cyan-300', accent: '#22d3ee', rgb: '34, 211, 238' },
  bicycle: { text: 'text-green-300', accent: '#86efac', rgb: '134, 239, 172' },
  construction: { text: 'text-yellow-300', accent: '#fde047', rgb: '253, 224, 71' },
  spacecraft: { text: 'text-violet-300', accent: '#c084fc', rgb: '192, 132, 252' },
};

/** A machine's drawing when its own name finds none ("Boeing 747" is a jet). */
const CATEGORY_DRAWING: Record<string, string> = {
  airplane: 'airplane', helicopter: 'helicopter', car: 'car', train: 'locomotive', ship: 'ship', truck: 'truck',
  submarine: 'submarine', bicycle: 'bike', construction: 'excavator', spacecraft: 'rocket',
};

const FACT_ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  sparkles: Sparkles,
  zap: Zap,
  gauge: Gauge,
  clock: Clock,
  globe: Globe,
  ruler: Ruler,
};

// ============================================================================
// Component
// ============================================================================

interface MachineProfileProps {
  data: MachineProfileData;
  className?: string;
  runtimePlanItemId?: string;
  runtimeEvalMode?: string;
}

/**
 * The machine profile on the tutor's runtime (its boss: `machineProfile.boss.ts`): one act, size it up, judged in code;
 * the profile's size shows once the child sizes it close. The tutor decides what Pip says and when to move on.
 */
const MachineProfileSurface: React.FC<MachineProfileProps> = ({ data, className = '', runtimePlanItemId }) => {
  const drawing = useSubjectDrawing(data.machineName);
  const [imageError, setImageError] = useState(false);
  const [isLoadingImage, setIsLoadingImage] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);

  const category = data.category || 'airplane';
  const colors = CATEGORY_COLORS[category];
  const isPreReader = data.gradeBand === 'K-2';

  // Size it up (PRINCIPLES.md principle 1): before the size shows, the child drags the machine to the size they think.
  // The key is the profile's own size; with none code can read, there is no act and nothing is recorded.
  const qs = data.quickStats;
  const trueSize = useMemo(
    () => firstSize([[qs?.size, 'length'], [qs?.sizeComparison, 'length']]),
    [qs?.size, qs?.sizeComparison],
  );
  const actDrawing = useMemo(
    () => drawingFor(data.machineName, [data.designation ?? '', CATEGORY_DRAWING[category] ?? '']),
    [data.machineName, data.designation, category],
  );
  const [sizeResult, setSizeResult] = useState<SizeResult | null>(null);
  // Try again remounts the act, so the handle starts over.
  const [tryKey, setTryKey] = useState(0);
  const sizeShown = !trueSize || sizeResult?.withinTolerance === true;
  const resolvedInstanceId = data.instanceId || `machine-profile-${data.machineName}`;
  const workspace = useRef<TeachingWorkspace | null>(null);
  const items = useMemo(() => sizeItems(data.machineName, trueSize), [data.machineName, trueSize]);
  const finish = useRef<(r: TeachingEvaluationResult) => void>(() => {});
  const progress = useSizeProgress({
    challenges: items, getChallengeId: i => i.id,
    instanceId: resolvedInstanceId, objectiveId: data.objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: machineProfileBoss.assignment,
    onItemOpened: () => { setSizeResult(null); setTryKey(k => k + 1); },
    onFinished: r => finish.current(r),
  });

  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<MachineProfileMetrics>({
    primitiveType: 'machine-profile',
    instanceId: resolvedInstanceId,
    skillId: data.skillId,
    subskillId: data.subskillId,
    objectiveId: data.objectiveId,
    exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  const onSized = useCallback((r: SizeResult) => {
    const item = items[0];
    if (!item || progress.canAttempt === false) return;
    setSizeResult(r);
    progress.commitCheck(describeSize(item, r.guessMetres), r.withinTolerance, sizeMiss(r.guessMetres, r.trueMetres));
  }, [items, progress]);

  finish.current = result => {
    if (hasSubmitted || !trueSize || !sizeResult || progress.recordsEvaluation === false) return;
    const r = sizeResult;
    submitResult(result.passed, result.accuracy, {
      type: 'machine-profile', machineName: data.machineName, dimension: trueSize.dimension,
      guessMetres: r.guessMetres, trueMetres: r.trueMetres, ratio: r.ratio, withinTolerance: r.withinTolerance,
      tolerance: SIZE_TOLERANCE, sizeSource: trueSize.source, sizeText: trueSize.text,
    }, { guessMetres: r.guessMetres, challengeResults: result.outcomes, learningResponses: result.learningResponses,
      teachingAttempts: result.teachingAttempts, assistanceProvenance: result.assistanceProvenance },
    undefined, result.diagnosisEvidence);
  };

  useLayoutEffect(() => {
    const item = items[0];
    if (!item) return;
    workspace.current = { ...sizeScene(item, sizeResult?.guessMetres ?? null, sizeShown, isPreReader) };
  });

  // Handle on-demand image generation
  const handleGenerateImage = async () => {
    if (!data.imagePrompt || isLoadingImage || generatedImageUrl) return;
    SoundManager.tap();

    setIsLoadingImage(true);
    setImageError(false);

    try {
      const url = await drawPicture({ show: data.imagePrompt });
      if (url) {
        setGeneratedImageUrl(url);
      } else {
        setImageError(true);
      }
    } catch (error) {
      console.error('Failed to generate machine image:', error);
      setImageError(true);
    } finally {
      setIsLoadingImage(false);
    }
  };

  // Helper to render stat rows
  const renderStatRow = (label: string, value: string | null | undefined, icon: React.ReactNode) => {
    if (!value) return null;
    return (
      <div className="flex items-start gap-3">
        <div className="p-2 bg-white/5 rounded border border-white/10">
          {icon}
        </div>
        <div>
          <p className="text-slate-200 font-semibold text-sm">{label}</p>
          <p className="text-slate-300 text-sm">{value}</p>
        </div>
      </div>
    );
  };

  return (
    <div className={`w-full max-w-6xl mx-auto mb-16 ${className}`}>
      <LuminaCard className="overflow-hidden">

        {/* Header Section */}
        <LuminaCardHeader className="relative bg-gradient-to-br from-slate-900/90 to-slate-800/90 backdrop-blur-xl border-b border-white/10">
          {/* Ambient glow */}
          <div
            className="absolute top-0 right-0 w-96 h-96 rounded-full blur-[120px] opacity-20"
            style={{ backgroundColor: colors.accent }}
          />

          <div className="relative flex items-start justify-between">
            <div className="flex-1">
              <LuminaCardTitle className={`text-4xl font-bold ${colors.text} mb-2 drop-shadow-lg`}>
                {data.machineName}
              </LuminaCardTitle>
              {data.designation && (
                <LuminaCardDescription className="text-slate-300 italic text-lg mb-1">
                  {data.designation}
                </LuminaCardDescription>
              )}
              {data.nameMeaning && (
                <p className="text-slate-400 text-sm">
                  <span className="font-semibold">Name Origin:</span> {data.nameMeaning}
                </p>
              )}
              {data.era && (
                <p className="text-slate-400 text-sm mt-1">
                  <span className="font-semibold">Era:</span> {data.era}
                </p>
              )}
            </div>
            <LuminaBadge className={`bg-white/5 backdrop-blur-sm border-white/20 text-xs font-bold ${colors.text} uppercase tracking-wider`}>
              {category}
            </LuminaBadge>
          </div>
        </LuminaCardHeader>

        {/* Size it up: the act comes before the profile's size. */}
        {trueSize && (
          <div className="p-6 pb-0 bg-slate-900/40">
            <PipDock />
            <PipWorkspace>
              <SizeItUp
                key={tryKey}
                open={progress.canAttempt !== false}
                onHear={() => progress.requestHear?.(`The learner tapped to hear the question again. Say only this, once: "${sizeAsk(items[0])}"`)}
                name={data.machineName}
                size={trueSize}
                drawing={actDrawing}
                preReader={isPreReader}
                onDone={onSized}
                comparison={qs?.sizeComparison ?? null}
              />
            </PipWorkspace>
          </div>
        )}

        {/* Main Content Grid */}
        <LuminaCardContent className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6 bg-slate-900/40 backdrop-blur-xl">

          {/* Left Column: Image & How It Works */}
          <div className="space-y-4">
            {/* Image Section: our drawing when the library has one, else the picture made on request */}
            {drawing ? (
              <SpotlightCard color={colors.rgb}><div className="rounded-xl overflow-hidden bg-black/40 border border-white/10"><LuminaSubjectPicture name={data.machineName} className="h-72" /></div></SpotlightCard>
            ) : isLoadingImage ? (
              <SpotlightCard color={colors.rgb}>
                <div className="glass-panel rounded-xl flex flex-col items-center justify-center min-h-[300px] p-8">
                  <div
                    className="w-12 h-12 border-4 border-white/10 border-t-current rounded-full animate-spin mb-4"
                    style={{ color: colors.accent }}
                  />
                  <p className={`${colors.text} font-medium mb-2`}>Generating machine visualization...</p>
                </div>
              </SpotlightCard>
            ) : (data.imageUrl || generatedImageUrl) && !imageError ? (
              <SpotlightCard color={colors.rgb}>
                <div className="relative rounded-xl overflow-hidden bg-black/60 backdrop-blur-sm border border-white/10">
                  <img
                    src={data.imageUrl || generatedImageUrl || ''}
                    alt={data.machineName}
                    className="w-full h-auto object-cover"
                    onError={() => setImageError(true)}
                    loading="lazy"
                  />
                </div>
              </SpotlightCard>
            ) : data.imagePrompt ? (
              <SpotlightCard color={colors.rgb}>
                <div className="glass-panel p-8 border border-dashed border-white/20 rounded-xl flex flex-col items-center justify-center min-h-[300px]">
                  <Wrench className={`w-16 h-16 ${colors.text} mb-4`} />
                  {!imageError && (
                    <LuminaButton
                      onClick={handleGenerateImage}
                      className={colors.text}
                    >
                      <ImageIcon className="w-4 h-4 mr-2" />
                      Generate Visual
                    </LuminaButton>
                  )}
                  <p className="text-xs text-slate-500 text-center mt-3 italic">
                    {imageError ? 'Image generation failed. Please try again.' : 'Click to generate an AI visualization'}
                  </p>
                </div>
              </SpotlightCard>
            ) : null}

            {/* How It Works */}
            {data.howItWorks && (
              <SpotlightCard color={colors.rgb}>
                <LuminaCard surface="nested">
                  <LuminaCardHeader className="pb-3">
                    <LuminaCardTitle className={`text-sm font-bold ${colors.text} flex items-center gap-2`}>
                      <Cog className="w-4 h-4" />
                      How It Works
                    </LuminaCardTitle>
                  </LuminaCardHeader>
                  <LuminaCardContent>
                    <p className="text-slate-300 text-sm leading-relaxed">
                      {data.howItWorks}
                    </p>
                  </LuminaCardContent>
                </LuminaCard>
              </SpotlightCard>
            )}
          </div>

          {/* Right Column: Accordion Sections */}
          <div className="space-y-3">
            <Accordion
              type="single"
              collapsible
              defaultValue="quickStats"
              onValueChange={(value) => SoundManager.toggle(!!value)}
            >

              {/* Quick Stats Section */}
              {data.quickStats && (
                <AccordionItem value="quickStats" className="border-white/10">
                  <SpotlightCard color={colors.rgb}>
                    <LuminaCard surface="nested">
                      <AccordionTrigger className="px-4 py-3 text-slate-300 hover:text-slate-100 hover:no-underline">
                        <div className="flex items-center gap-2">
                          <Gauge className={`w-5 h-5 ${colors.text}`} />
                          <span className={`font-bold ${colors.text}`}>Quick Stats</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4">
                        <div className="space-y-3">
                          {renderStatRow('Top Speed', data.quickStats.topSpeed, <Zap className={`w-4 h-4 ${colors.text}`} />)}
                          {renderStatRow('Weight', data.quickStats.weight, <Gauge className={`w-4 h-4 ${colors.text}`} />)}
                          {renderStatRow('Range', data.quickStats.range, <Globe className={`w-4 h-4 ${colors.text}`} />)}
                          {renderStatRow('Capacity', data.quickStats.capacity, <Ruler className={`w-4 h-4 ${colors.text}`} />)}
                          {renderStatRow('Year Introduced', data.quickStats.yearIntroduced, <Clock className={`w-4 h-4 ${colors.text}`} />)}
                          {renderStatRow('Power Source', data.quickStats.powerSource, <Cog className={`w-4 h-4 ${colors.text}`} />)}
                          {sizeShown && renderStatRow('Size', data.quickStats.size, <Ruler className={`w-4 h-4 ${colors.text}`} />)}

                          {/* Comparisons */}
                          {(data.quickStats.speedComparison || data.quickStats.weightComparison || (sizeShown && data.quickStats.sizeComparison)) && (
                            <div className="mt-3 pt-3 border-t border-white/10">
                              <p className="text-slate-200 font-semibold text-sm mb-2">Kid-Friendly Comparisons</p>
                              <div className="flex flex-wrap gap-2">
                                {data.quickStats.speedComparison && (
                                  <LuminaBadge className="text-xs">
                                    {data.quickStats.speedComparison}
                                  </LuminaBadge>
                                )}
                                {data.quickStats.weightComparison && (
                                  <LuminaBadge className="text-xs">
                                    {data.quickStats.weightComparison}
                                  </LuminaBadge>
                                )}
                                {sizeShown && data.quickStats.sizeComparison && (
                                  <LuminaBadge className="text-xs">
                                    {data.quickStats.sizeComparison}
                                  </LuminaBadge>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </AccordionContent>
                    </LuminaCard>
                  </SpotlightCard>
                </AccordionItem>
              )}

              {/* Key Components Section */}
              {data.keyComponents && data.keyComponents.length > 0 && (
                <AccordionItem value="keyComponents" className="border-white/10">
                  <SpotlightCard color={colors.rgb}>
                    <LuminaCard surface="nested">
                      <AccordionTrigger className="px-4 py-3 text-slate-300 hover:text-slate-100 hover:no-underline">
                        <div className="flex items-center gap-2">
                          <Wrench className={`w-5 h-5 ${colors.text}`} />
                          <span className={`font-bold ${colors.text}`}>Key Components</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4">
                        <div className="space-y-4">
                          {data.keyComponents.map((component, idx) => (
                            <div key={idx} className="flex items-start gap-3">
                              <div className="p-2 bg-white/5 rounded border border-white/10 shrink-0">
                                <Cog className={`w-4 h-4 ${colors.text}`} />
                              </div>
                              <div>
                                <p className="text-slate-200 font-semibold text-sm">{component.name}</p>
                                <p className="text-slate-300 text-sm">{component.description}</p>
                                {component.funAnalogy && (
                                  <p className="text-slate-400 text-xs italic mt-1">
                                    {component.funAnalogy}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </AccordionContent>
                    </LuminaCard>
                  </SpotlightCard>
                </AccordionItem>
              )}

              {/* History Section */}
              {data.history && (
                <AccordionItem value="history" className="border-white/10">
                  <SpotlightCard color={colors.rgb}>
                    <LuminaCard surface="nested">
                      <AccordionTrigger className="px-4 py-3 text-slate-300 hover:text-slate-100 hover:no-underline">
                        <div className="flex items-center gap-2">
                          <HistoryIcon className={`w-5 h-5 ${colors.text}`} />
                          <span className={`font-bold ${colors.text}`}>History</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4">
                        <div className="space-y-3">
                          {data.history.inventor && (
                            <div>
                              <p className="text-slate-200 font-semibold text-sm">Inventor</p>
                              <p className="text-slate-300 text-sm">{data.history.inventor}</p>
                            </div>
                          )}
                          {data.history.yearInvented && (
                            <div>
                              <p className="text-slate-200 font-semibold text-sm">Year Invented</p>
                              <p className="text-slate-300 text-sm">{data.history.yearInvented}</p>
                            </div>
                          )}
                          {data.history.originStory && (
                            <div>
                              <p className="text-slate-200 font-semibold text-sm">Origin Story</p>
                              <p className="text-slate-300 text-sm leading-relaxed">{data.history.originStory}</p>
                            </div>
                          )}
                          {data.history.milestones && data.history.milestones.length > 0 && (
                            <div>
                              <p className="text-slate-200 font-semibold text-sm mb-2">Milestones</p>
                              <div className="space-y-1">
                                {data.history.milestones.map((milestone, idx) => (
                                  <div key={idx} className="flex items-start gap-2">
                                    <ArrowRight className={`w-3 h-3 ${colors.text} mt-1 shrink-0`} />
                                    <p className="text-slate-300 text-sm">{milestone}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {data.history.famousExamples && data.history.famousExamples.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-white/10">
                              <p className="text-slate-200 font-semibold text-sm mb-2">Famous Examples</p>
                              <div className="flex flex-wrap gap-2">
                                {data.history.famousExamples.map((example, idx) => (
                                  <LuminaBadge key={idx}>
                                    {example}
                                  </LuminaBadge>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </AccordionContent>
                    </LuminaCard>
                  </SpotlightCard>
                </AccordionItem>
              )}

            </Accordion>
          </div>
        </LuminaCardContent>

        {/* Fascinating Facts Section */}
        {data.fascinatingFacts && data.fascinatingFacts.length > 0 && (
          <div className="border-t border-white/10 p-6 bg-slate-900/40 backdrop-blur-xl">
            <h3 className={`text-lg font-bold ${colors.text} mb-4 flex items-center gap-2`}>
              <Sparkles className="w-5 h-5" />
              Fascinating Facts
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.fascinatingFacts.map((fact, idx) => {
                const IconComponent = fact.icon ? FACT_ICON_MAP[fact.icon] || Sparkles : Sparkles;
                return (
                  <SpotlightCard key={idx} color={colors.rgb}>
                    <LuminaCard surface="nested">
                      <LuminaCardHeader className="pb-3">
                        <LuminaCardTitle className={`text-sm font-bold ${colors.text} flex items-center gap-2`}>
                          <IconComponent className="w-4 h-4" />
                          {fact.title}
                        </LuminaCardTitle>
                      </LuminaCardHeader>
                      <LuminaCardContent>
                        <p className="text-slate-300 text-sm leading-relaxed">
                          {fact.description}
                        </p>
                      </LuminaCardContent>
                    </LuminaCard>
                  </SpotlightCard>
                );
              })}
            </div>
          </div>
        )}

        {/* Real World Connections */}
        {data.realWorldConnections && data.realWorldConnections.length > 0 && (
          <div className="border-t border-white/10 p-6 bg-slate-900/40 backdrop-blur-xl">
            <h3 className={`text-sm font-bold ${colors.text} mb-3 flex items-center gap-2`}>
              <Globe className="w-4 h-4" />
              Real World Connections
            </h3>
            <div className="space-y-2">
              {data.realWorldConnections.map((connection, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <ArrowRight className={`w-3 h-3 ${colors.text} mt-1 shrink-0`} />
                  <p className="text-slate-300 text-sm">{connection}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Related Machines Footer */}
        {data.relatedMachines && data.relatedMachines.length > 0 && (
          <div className={`border-t px-6 py-3 ${surface.nested}`}>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-slate-400 text-xs font-semibold">Related Machines:</p>
              {data.relatedMachines.map((machine, idx) => (
                <LuminaBadge key={idx} className="italic text-xs">
                  {machine}
                </LuminaBadge>
              ))}
            </div>
          </div>
        )}

      </LuminaCard>
    </div>
  );
};

/** Taught only on the shared tutor/JEV workspace (its boss: `machineProfile.boss.ts`). */
const MachineProfile = withWorkspaceOnly<MachineProfileProps>('machine-profile', MachineProfileSurface, props => props.data.machineName);
export default MachineProfile;
