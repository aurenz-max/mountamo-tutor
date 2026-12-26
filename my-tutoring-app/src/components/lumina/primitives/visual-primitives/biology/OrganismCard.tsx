import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { drawPicture } from '../../../service/lessonApi';
import { Leaf, MapPin, Utensils, HeartPulse, Scale, Ruler, Sparkles } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LuminaReadAloud, LuminaSubjectPicture, useSubjectDrawing } from '../../../ui';
import { useLuminaAI } from '../../../hooks/useLuminaAI';
import { usePrimitiveEvaluation, type OrganismCardMetrics, type PrimitiveEvaluationResult } from '../../../evaluation';
import PutItHome from '../../profile-acts/PutItHome';
import { homeQuestions, type HomeAnswer } from '../../profile-acts/putItHomeModel';
import { drawingFor } from '../../profile-acts/sizeItUpModel';

/**
 * Organism Card - Foundational biology primitive for presenting living things
 *
 * Purpose: Present a living thing with key biological attributes in a structured,
 * visually rich format. The foundational "unit" of biology content—used for
 * comparison, classification, and reference.
 *
 * Grade Band: K-8 (complexity scales with grade)
 * Cognitive Operation: Identify, describe, classify
 *
 * Design: Card layout with image region, attribute grid, and expandable detail sections.
 * K-2 uses icons and simple labels. Grades 3-5 add habitat/diet/reproduction.
 * Grades 6-8 add taxonomy, evolutionary context, and cellular characteristics.
 */

// ============================================================================
// Type Definitions (Single Source of Truth)
// ============================================================================

export interface OrganismClassification {
  domain?: string | null;
  phylum?: string | null;
  class?: string | null;
  order?: string | null;
  family?: string | null;
}

export interface OrganismAttributes {
  habitat: string;
  diet: string;
  locomotion: string;
  lifespan: string;
  size: string;
  bodyTemperature?: 'warm-blooded' | 'cold-blooded' | 'N/A';
  reproduction?: string;
  specialAdaptations?: string[];
}

export interface OrganismInfo {
  commonName: string;
  scientificName?: string | null;
  imagePrompt: string; // Description for image generation or stock lookup
  kingdom: string;
  classification?: OrganismClassification;
}

export interface OrganismCardData {
  organism: OrganismInfo;
  attributes: OrganismAttributes;
  funFact: string;
  gradeBand: 'K-2' | '3-5' | '6-8';
  visibleFields: string[]; // Controls which attributes render at this grade band
  themeColor?: string; // Optional accent color

  // Evaluation props, injected by the renderer (`supportsEvaluation`); instanceId also scopes the tutor session.
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: unknown) => void;
}

// ============================================================================
// Component Props
// ============================================================================

interface OrganismCardProps {
  data: OrganismCardData;
  className?: string;
}

// ============================================================================
// Constants
// ============================================================================

const KINGDOM_COLORS: Record<string, { text: string; accent: string; rgb: string }> = {
  Animalia: { text: 'text-orange-300', accent: '#f97316', rgb: '249, 115, 22' },
  Plantae: { text: 'text-emerald-300', accent: '#10b981', rgb: '16, 185, 129' },
  Fungi: { text: 'text-purple-300', accent: '#a855f7', rgb: '168, 85, 247' },
  Protista: { text: 'text-cyan-300', accent: '#06b6d4', rgb: '6, 182, 212' },
  Bacteria: { text: 'text-yellow-300', accent: '#eab308', rgb: '234, 179, 8' },
  Archaea: { text: 'text-rose-300', accent: '#fb7185', rgb: '251, 113, 133' },
};

const BODY_TEMP_LABELS: Record<string, string> = {
  'warm-blooded': 'Warm-blooded',
  'cold-blooded': 'Cold-blooded',
  'N/A': 'N/A',
};

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get color scheme based on kingdom or custom theme
 */
const getColorScheme = (kingdom: string, themeColor?: string) => {
  if (themeColor) {
    return {
      text: 'text-slate-300',
      accent: themeColor,
      rgb: themeColor.replace('#', '').match(/.{2}/g)?.map(x => parseInt(x, 16)).join(', ') || '100, 100, 100',
    };
  }
  return KINGDOM_COLORS[kingdom] || KINGDOM_COLORS.Animalia;
};

/**
 * Check if field should be visible based on grade band configuration
 */
const isFieldVisible = (field: string, visibleFields: string[]): boolean => {
  return visibleFields.includes(field);
};

// ============================================================================
// Main Component
// ============================================================================

const OrganismCard: React.FC<OrganismCardProps> = ({ data, className = '' }) => {
  // Validate data structure (before any hook, so the card's hooks always run in the same order)
  if (!data || !data.organism) {
    console.error('Invalid OrganismCard data:', data);
    return (
      <Card className="border-red-500/50">
        <CardContent className="p-8">
          <p className="text-red-400">Error: Invalid organism data structure</p>
          <pre className="text-xs text-slate-400 mt-2">{JSON.stringify(data, null, 2)}</pre>
        </CardContent>
      </Card>
    );
  }
  return <OrganismCardBody data={data} className={className} />;
};

const OrganismCardBody: React.FC<OrganismCardProps> = ({ data, className = '' }) => {
  const drawing = useSubjectDrawing(data.organism.commonName);
  const [imageError, setImageError] = useState(false);
  const [isLoadingImage, setIsLoadingImage] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);

  const colors = getColorScheme(data.organism.kingdom, data.themeColor);
  const { organism, attributes, funFact, gradeBand, visibleFields } = data;

  // ============================================================================
  // Reading band
  // ============================================================================
  // At K-2 the card's Latin binomial, its kingdom badge, the "Grade Band: 3-5"
  // developer readout and the attribute VALUES are all undecodable. The card is
  // still the right shape for K — a picture plus a few facts — it just has to be
  // read TO them (reader-fit PRE contract rules 1, 7).
  const isPreReader = gradeBand === 'K-2';

  // Put it home (PRINCIPLES.md principle 1): before the card says where it lives and what it eats, the child drags it
  // to its home and to its food, each from three. Keyed by code from the card's own habitat and diet fields; a field
  // code cannot key is simply shown, and with neither there is no act and nothing is recorded.
  const questions = useMemo(
    () => homeQuestions({
      habitat: isFieldVisible('habitat', visibleFields) ? attributes.habitat : undefined,
      diet: isFieldVisible('diet', visibleFields) ? attributes.diet : undefined,
    }, organism.commonName),
    [attributes.habitat, attributes.diet, visibleFields, organism.commonName],
  );
  const actDrawing = useMemo(() => drawingFor(organism.commonName), [organism.commonName]);
  const [answered, setAnswered] = useState<HomeAnswer[]>([]);
  const [actDone, setActDone] = useState(questions.length === 0);
  const asked = (kind: 'home' | 'food') => questions.some(q => q.kind === kind);
  const shown = (kind: 'home' | 'food') => !asked(kind) || answered.some(a => a.kind === kind);
  const resolvedInstanceId = data.instanceId || `organism-card-${organism.commonName}`;

  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<OrganismCardMetrics>({
    primitiveType: 'organism-card',
    instanceId: resolvedInstanceId,
    skillId: data.skillId,
    subskillId: data.subskillId,
    objectiveId: data.objectiveId,
    exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  const onActDone = useCallback((all: HomeAnswer[]) => {
    setActDone(true);
    if (hasSubmitted || !questions.length) return;
    const correct = all.filter(a => a.correct).length;
    const answers = all.map(a => ({ ...a, fieldText: questions.find(q => q.kind === a.kind)?.fieldText ?? '' }));
    submitResult(correct === questions.length, Math.round((correct / questions.length) * 100), {
      type: 'organism-card',
      organismName: organism.commonName,
      questions: questions.length,
      correct,
      answers,
    }, { answers });
  }, [hasSubmitted, questions, submitResult, organism.commonName]);

  const attributeLabels = [
    'Habitat', 'Diet', 'Size', 'Locomotion', 'Lifespan',
    ...(attributes.bodyTemperature ? ['Body Temperature'] : []),
    ...(attributes.reproduction ? ['Reproduction'] : []),
  ];

  const aiPrimitiveData = useMemo(() => ({
    organismName: organism.commonName,
    attributeLabels: attributeLabels.join(', '),
    attributeCount: attributeLabels.length,
    openAttributeLabel: 'none',
    funFact,
    gradeBand,
    // Where it lives and what it eats stay out of the tutor's hands until the child has answered.
    habitat: shown('home') ? attributes.habitat : 'hidden until the child answers',
    diet: shown('food') ? attributes.diet : 'hidden until the child answers',
    homeActive: questions.length > 0,
    homeDone: actDone,
    homeRight: answered.filter(a => a.correct).length,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [organism.commonName, attributeLabels.join(','), funFact, gradeBand, answered, actDone, questions]);

  const { sendText, isAudioPlaying } = useLuminaAI({
    primitiveType: 'organism-card',
    instanceId: resolvedInstanceId,
    primitiveData: aiPrimitiveData,
    gradeLevel: isPreReader ? 'kindergarten' : 'elementary',
  });

  // Read-aloud: silent like every system trigger — `silent` suppresses only the
  // chat-transcript entry; the socket payload is unchanged, so the tutor speaks.
  const readAloud = useCallback((text: string) => {
    if (!text) return;
    sendText(
      `[ORGANISM_READ_ALOUD] The young learner tapped "read it to me" and cannot read the screen. `
      + `Read this aloud, word for word, warmly and slowly: "${text}". Then wait.`,
      { silent: true },
    );
  }, [sendText]);

  // ORIENT — fires once so a non-reader learns the task without asking.
  const hasOrientedRef = useRef(false);
  useEffect(() => {
    if (hasOrientedRef.current) return;
    hasOrientedRef.current = true;
    sendText(
      `[ORGANISM_ORIENT] A ${isPreReader ? 'pre-reader who cannot read any text' : 'student'} just opened `
      + `an information card about ${organism.commonName}. `
      + `${questions.length
        ? 'First they drag it to its home and then to its food, each from three pictures; the cue for each question follows. '
          + 'Say its name warmly. Never say where it lives or what it eats until they have chosen. '
        : 'They tap the little fact boxes to learn about it. Say its name warmly and invite them to explore.'}`
      + `${isPreReader
        ? ' NEVER say the scientific name to them, and never read out a measurement — say "about as big as you" instead.'
        : ''}`,
      { silent: true },
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendText, isPreReader, organism.commonName]);

  // Handle on-demand image generation
  const handleGenerateImage = async () => {
    if (!organism.imagePrompt || isLoadingImage || generatedImageUrl) return;

    setIsLoadingImage(true);
    setImageError(false);

    try {
      const url = await drawPicture({ show: organism.imagePrompt });
      if (url) {
        setGeneratedImageUrl(url);
      } else {
        setImageError(true);
      }
    } catch (error) {
      console.error('Failed to generate organism image:', error);
      setImageError(true);
    } finally {
      setIsLoadingImage(false);
    }
  };

  // ============================================================================
  // Render Helpers
  // ============================================================================

  const renderAttributeItem = (
    icon: React.ReactNode,
    label: string,
    value: string | undefined,
    field: string
  ) => {
    if (!isFieldVisible(field, visibleFields) || !value) return null;
    if ((field === 'habitat' && !shown('home')) || (field === 'diet' && !shown('food'))) return null;

    const body = (
      <>
        <div className={`mt-0.5 ${colors.text}`}>{icon}</div>
        <div className="flex-1 min-w-0 text-left">
          <div className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-1">
            {label}
          </div>
          <div className="text-sm text-slate-200">{value}</div>
        </div>
      </>
    );

    const shell = 'flex items-start gap-3 p-3 rounded-lg bg-slate-800/30 border border-slate-700/50 hover:border-slate-600/70 hover:bg-slate-800/50 transition-all';

    // At K-2 each fact is a line of text with no spoken twin of its own — the
    // header read-aloud covers habitat, diet and the fun fact, but not size or
    // locomotion. Making each box tappable gives every fact its own voice, and
    // is what makes the scaffold's "tap the little boxes" true rather than
    // aspirational (it was: these were static divs).
    if (!isPreReader) {
      return <div className={shell}>{body}</div>;
    }

    return (
      <button
        type="button"
        aria-label={`Hear about ${label}`}
        onClick={() => sendText(
          `[ORGANISM_FACT_OPENED] The student tapped the "${label}" fact for ${organism.commonName}. `
          + `Read it aloud in child words: ${label} — ${value}. One short sentence, then wait.`,
          { silent: true },
        )}
        className={`${shell} w-full text-left cursor-pointer active:scale-95`}
      >
        {body}
      </button>
    );
  };

  const renderClassification = () => {
    if (!organism.classification) return null;
    if (!isFieldVisible('classification', visibleFields)) return null;

    const { domain, phylum, class: className, order, family } = organism.classification;
    const hasAnyClassification = domain || phylum || className || order || family;

    if (!hasAnyClassification) return null;

    return (
      <Accordion type="single" collapsible defaultValue="classification" className="mt-6">
        <AccordionItem value="classification" className="border-white/10">
          <AccordionTrigger className="text-slate-300 hover:text-slate-100 hover:no-underline px-3">
            <div className="flex items-center gap-2">
              <Leaf className={`w-4 h-4 ${colors.text}`} />
              <span className="text-sm font-medium">Taxonomic Classification</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="pt-3">
            <div className="grid grid-cols-2 gap-3">
              {domain && (
                <div className="p-3 rounded-lg bg-slate-900/40 border border-slate-700/30">
                  <div className="text-xs font-mono text-slate-500 uppercase tracking-wider">Domain</div>
                  <div className="text-sm text-slate-200 mt-1.5 font-medium">{domain}</div>
                </div>
              )}
              {phylum && (
                <div className="p-3 rounded-lg bg-slate-900/40 border border-slate-700/30">
                  <div className="text-xs font-mono text-slate-500 uppercase tracking-wider">Phylum</div>
                  <div className="text-sm text-slate-200 mt-1.5 font-medium">{phylum}</div>
                </div>
              )}
              {className && (
                <div className="p-3 rounded-lg bg-slate-900/40 border border-slate-700/30">
                  <div className="text-xs font-mono text-slate-500 uppercase tracking-wider">Class</div>
                  <div className="text-sm text-slate-200 mt-1.5 font-medium">{className}</div>
                </div>
              )}
              {order && (
                <div className="p-3 rounded-lg bg-slate-900/40 border border-slate-700/30">
                  <div className="text-xs font-mono text-slate-500 uppercase tracking-wider">Order</div>
                  <div className="text-sm text-slate-200 mt-1.5 font-medium">{order}</div>
                </div>
              )}
              {family && (
                <div className="p-3 rounded-lg bg-slate-900/40 border border-slate-700/30">
                  <div className="text-xs font-mono text-slate-500 uppercase tracking-wider">Family</div>
                  <div className="text-sm text-slate-200 mt-1.5 font-medium">{family}</div>
                </div>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    );
  };

  const renderAdaptations = () => {
    if (!attributes.specialAdaptations || attributes.specialAdaptations.length === 0) return null;
    if (!isFieldVisible('specialAdaptations', visibleFields)) return null;

    return (
      <Accordion type="single" collapsible className="mt-4">
        <AccordionItem value="adaptations" className="border-white/10">
          <AccordionTrigger className="text-slate-300 hover:text-slate-100 hover:no-underline px-3">
            <div className="flex items-center gap-2">
              <Sparkles className={`w-4 h-4 ${colors.text}`} />
              <span className="text-sm font-medium">Special Adaptations</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="pt-3">
            <div className="space-y-2">
              {attributes.specialAdaptations.map((adaptation, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-slate-900/40 border border-slate-700/30">
                  <div className="mt-1 w-2 h-2 rounded-full" style={{ backgroundColor: colors.accent }}></div>
                  <div className="text-sm text-slate-200">{adaptation}</div>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    );
  };

  // ============================================================================
  // Main Render
  // ============================================================================

  return (
    <Card className={`backdrop-blur-xl bg-slate-900/40 border-white/10 shadow-2xl ${className}`}>
      <CardHeader>
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <CardTitle className="text-2xl text-slate-100 mb-1">
              {organism.commonName}
            </CardTitle>
            {/* A Latin binomial is undecodable at K-2 and the scaffold forbids
                the tutor from saying it — the screen should not print it either. */}
            {organism.scientificName && !isPreReader && (
              <CardDescription className="text-sm font-serif italic text-slate-400">
                {organism.scientificName}
              </CardDescription>
            )}
          </div>
          <LuminaReadAloud
            iconOnly
            size={isPreReader ? 'lg' : 'sm'}
            accent="cyan"
            speaking={isAudioPlaying}
            aria-label={`Tell me about the ${organism.commonName}`}
            className="ml-3 flex-shrink-0"
            onClick={() => readAloud(
              `${organism.commonName}. `
              + `${shown('home') ? `It lives in ${attributes.habitat}. ` : ''}`
              + `${shown('food') ? `It eats ${attributes.diet}. ` : ''}`
              + `Here is a fun fact. ${funFact}`,
            )}
          />
          {!isPreReader && (
            <Badge className={`ml-4 bg-slate-800/50 border-slate-700/50 ${colors.text}`}>
              {organism.kingdom}
            </Badge>
          )}
        </div>
        {/* A developer band readout has no business in any student's field. */}
        {!isPreReader && (
          <div className="text-xs font-mono text-slate-600 uppercase tracking-wider">
            Grade Band: {gradeBand}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Image Section: our drawing when the library has one, else the picture made on request */}
        {drawing ? (
          <div className="rounded-xl overflow-hidden border border-slate-700/50 bg-slate-800/30"><LuminaSubjectPicture name={organism.commonName} className="h-56" /></div>
        ) : isLoadingImage ? (
          <div className="rounded-lg overflow-hidden border border-slate-700/50 bg-slate-800/30 h-48 flex flex-col items-center justify-center p-6">
            <div
              className="w-12 h-12 border-4 border-white/10 border-t-current rounded-full animate-spin mb-4"
              style={{ color: colors.accent }}
            />
            <p className={`${colors.text} font-medium mb-2`}>Generating organism visualization...</p>
          </div>
        ) : generatedImageUrl && !imageError ? (
          <div className="rounded-xl overflow-hidden border border-slate-700/50 bg-slate-800/30">
            <img
              src={generatedImageUrl}
              alt={organism.commonName}
              className="w-full h-auto object-cover"
              onError={() => setImageError(true)}
              loading="lazy"
            />
          </div>
        ) : organism.imagePrompt ? (
          <div className="rounded-lg overflow-hidden border border-dashed border-slate-700/50 bg-slate-800/30 h-48 flex flex-col items-center justify-center p-6">
            <Leaf className={`w-12 h-12 mx-auto mb-3 ${colors.text} opacity-40`} />
            {!imageError && (
              <Button
                onClick={handleGenerateImage}
                variant="ghost"
                className={`bg-white/5 ${colors.text} border border-white/20 hover:bg-white/10`}
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
                Generate Visual
              </Button>
            )}
            <p className="text-xs text-slate-500 text-center mt-3 italic">
              {imageError ? 'Image generation failed. Please try again.' : 'Click to generate an AI visualization'}
            </p>
          </div>
        ) : null}

        {/* Put it home: the act comes before the card says where it lives and what it eats. */}
        {questions.length > 0 && !actDone && (
          <PutItHome
            name={organism.commonName}
            drawing={actDrawing}
            questions={questions}
            preReader={isPreReader}
            onAnswered={(a) => setAnswered(prev => [...prev, a])}
            onDone={onActDone}
            say={(m) => sendText(m, { silent: true })}
          />
        )}

        {/* Attributes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {renderAttributeItem(
            <MapPin className="w-4 h-4" />,
            'Habitat',
            attributes.habitat,
            'habitat'
          )}
          {renderAttributeItem(
            <Utensils className="w-4 h-4" />,
            'Diet',
            attributes.diet,
            'diet'
          )}
          {renderAttributeItem(
            <Ruler className="w-4 h-4" />,
            'Size',
            attributes.size,
            'size'
          )}
          {renderAttributeItem(
            <Scale className="w-4 h-4" />,
            'Locomotion',
            attributes.locomotion,
            'locomotion'
          )}
          {renderAttributeItem(
            <HeartPulse className="w-4 h-4" />,
            'Lifespan',
            attributes.lifespan,
            'lifespan'
          )}
          {attributes.bodyTemperature && isFieldVisible('bodyTemperature', visibleFields) && (
            renderAttributeItem(
              <HeartPulse className="w-4 h-4" />,
              'Body Temperature',
              BODY_TEMP_LABELS[attributes.bodyTemperature],
              'bodyTemperature'
            )
          )}
          {attributes.reproduction && renderAttributeItem(
            <Leaf className="w-4 h-4" />,
            'Reproduction',
            attributes.reproduction,
            'reproduction'
          )}
        </div>

        {/* Expandable Sections */}
        {renderClassification()}
        {renderAdaptations()}

        {/* Fun Fact */}
        {isFieldVisible('funFact', visibleFields) && (
          <div className="p-5 rounded-xl bg-gradient-to-br from-slate-800/50 to-slate-800/30 border border-slate-700/50">
            <div className="flex items-start gap-3">
              <Sparkles className={`w-5 h-5 mt-0.5 ${colors.text} flex-shrink-0`} />
              <div>
                <div className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2">
                  Fun Fact
                </div>
                <div className="flex items-start gap-3">
                  <p className="text-sm text-slate-200 leading-relaxed flex-1">
                    {funFact}
                  </p>
                  <LuminaReadAloud
                    iconOnly
                    size={isPreReader ? 'lg' : 'sm'}
                    accent="cyan"
                    speaking={isAudioPlaying}
                    aria-label="Read the fun fact to me"
                    className="flex-shrink-0"
                    onClick={() => readAloud(`Here is a fun fact about the ${organism.commonName}. ${funFact}`)}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default OrganismCard;
