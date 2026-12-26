/**
 * Lumina Evaluation System
 *
 * Provides standardized evaluation tracking for interactive primitives
 * with automatic prop injection for evaluable primitives.
 *
 * Quick Start:
 * ```tsx
 * import {
 *   EvaluationProvider,
 *   usePrimitiveEvaluation,
 *   type TowerStackerMetrics,
 * } from '@/components/lumina/evaluation';
 *
 * // 1. Wrap your app with EvaluationProvider
 * <EvaluationProvider studentId="123" exhibitId="abc">
 *   <ManifestOrderRenderer orderedComponents={...} />
 * </EvaluationProvider>
 *
 * // 2. Mark primitive as evaluable in registry
 * 'tower-stacker': {
 *   component: TowerStacker,
 *   supportsEvaluation: true,  // ← Add this
 * }
 *
 * // 3. Use the hook in your primitive (props auto-injected)
 * const { submitResult } = usePrimitiveEvaluation<TowerStackerMetrics>({
 *   primitiveType: 'tower-stacker',
 *   instanceId: data.instanceId,  // ← Auto-injected by renderer
 *   skillId: data.skillId,        // ← Auto-injected by renderer
 * });
 * ```
 *
 * For detailed integration guide, see:
 * - INTEGRATION_GUIDE.md - Auto-injection pattern and setup
 * - README.md - Full evaluation system documentation
 */

// Types
export type {
  LessonContext,
  PrimitiveEvaluationResult,
  PrimitiveMetrics,
  BasePrimitiveMetrics,
  // Engineering metrics
  TowerStackerMetrics,
  BridgeBuilderMetrics,
  LeverLabMetrics,
  PulleySystemMetrics,
  GearTrainMetrics,
  RampLabMetrics,
  ShapeStrengthTesterMetrics,
  FoundationBuilderMetrics,
  ExcavatorArmSimulatorMetrics,
  DumpTruckLoaderMetrics,
  BlueprintCanvasMetrics,
  FlightForcesExplorerMetrics,
  AirfoilLabMetrics,
  VehicleComparisonLabMetrics,
  PropulsionLabMetrics,
  HydraulicsLabMetrics,
  PropulsionTimelineMetrics,
  PaperAirplaneDesignerMetrics,
  EngineExplorerMetrics,
  VehicleDesignStudioMetrics,
  TransportChallengeMetrics,
  TrainYardMetrics,
  AirplaneDioramaMetrics,
  ConstructionSiteDioramaMetrics,
  SkidSteerYardMetrics,
  MachineWorkshopMetrics,
  BodyWorkshopMetrics,
  WorldGlobeMetrics,
  MapExplorerMetrics,
  EcosystemDioramaMetrics,
  // Creation metrics
  OpenBuilderMetrics,
  // Assessment metrics
  MultipleChoiceMetrics,
  FillInBlanksMetrics,
  MatchingActivityMetrics,
  SequencingActivityMetrics,
  CategorizationActivityMetrics,
  TrueFalseMetrics,
  ShortAnswerMetrics,
  ComparisonPanelMetrics,
  FeatureExhibitMetrics,
  FlashcardDeckMetrics,
  ScaleSpectrumMetrics,
  ConceptCardGridMetrics,
  AnnotatedExampleMetrics,
  SpeciesProfileMetrics,
  MachineProfileMetrics,
  OrganismCardMetrics,
  SizeGuessRecord,
  // Math metrics
  BalanceScaleMetrics,
  BaseTenBlocksMetrics,
  FractionCirclesMetrics,
  ComparisonBuilderMetrics,
  FractionBarMetrics,
  AreaModelMetrics,
  NumberLineMetrics,
  DoubleNumberLineMetrics,
  PercentBarMetrics,
  CoordinateGraphMetrics,
  PlaceValueChartMetrics,
  FactorTreeMetrics,
  BarModelMetrics,
  FormulaCardMetrics,
  FormulaLabMetrics,
  ArrayGridMetrics,
  RatioTableMetrics,
  TapeDiagramMetrics,
  // Exploration metrics
  FunctionMachineMetrics,
  // Visual Annotation metrics
  ImagePanelMetrics,
  // Media metrics
  MediaPlayerMetrics,
  // Math Phase 2 metrics
  HundredsChartMetrics,
  TenFrameMetrics,
  CountingBoardMetrics,
  PatternBuilderMetrics,
  MultiplicationExplorerMetrics,
  MeasureLabMetrics,
  MeasurementToolsMetrics,
  HistogramMetrics,
  MatrixDisplayMetrics,
  TwoWayTableMetrics,
  SlopeTriangleMetrics,
  PolygonAreaBuilderMetrics,
  CircleExplorerMetrics,
  AngleWorkshopMetrics,
  TransformationLabMetrics,
  SystemsEquationsMetrics,
  LengthLabMetrics,
  AnalogClockMetrics,
  ShapeBuilderMetrics,
  NumberSequencerMetrics,
  NumberBondMetrics,
  AdditionSubtractionSceneMetrics,
  OrdinalLineMetrics,
  SortingStationMetrics,
  ShapeSorterMetrics,
  ThreeDShapeExplorerMetrics,
  ShapeTracerMetrics,
  NumberTracerMetrics,
  MathFactFluencyMetrics,
  FastFactMetrics,
  StrategyPickerMetrics,
  EquationBuilderMetrics,
  ParameterExplorerMetrics,
  EquationWorkspaceMetrics,
  FunctionSketchMetrics,
  PracticeProblemMetrics,
  // Astronomy metrics
  ScaleComparatorMetrics,
  DayNightSeasonsMetrics,
  MoonPhasesLabMetrics,
  MissionPlannerMetrics,
  TelescopeSimulatorMetrics,
  LightShadowLabMetrics,
  ConstellationBuilderMetrics,
  PlanetaryExplorerMetrics,
  // Biology metrics
  MicroscopeViewerMetrics,
  FoodWebBuilderMetrics,
  AdaptationInvestigatorMetrics,
  CellBuilderMetrics,
  InheritanceLabMetrics,
  DnaExplorerMetrics,
  ProteinFolderMetrics,
  EnergyCycleEngineMetrics,
  EvolutionTimelineMetrics,
  // Physics metrics
  MotionDiagramMetrics,
  SoundWaveExplorerMetrics,
  PushPullArenaMetrics,
  RaceTrackLabMetrics,
  GravityDropTowerMetrics,
  BuoyancyHarborMetrics,
  CircuitWorkbenchMetrics,
  VolcanoIslandMetrics,
  MarbleRunParkMetrics,
  WaveTankMetrics,
  // Chemistry metrics
  MatterExplorerMetrics,
  ReactionLabMetrics,
  StatesOfMatterMetrics,
  AtomBuilderMetrics,
  MoleculeConstructorMetrics,
  EquationBalancerMetrics,
  StoichiometryLabMetrics,
  GasLawsSimulatorMetrics,
  EnergyOfReactionsMetrics,
  MixingAndDissolvingMetrics,
  PhExplorerMetrics,
  SafetyLabMetrics,
  // Literacy metrics (Wave 1)
  ParagraphArchitectMetrics,
  SentenceBuilderMetrics,
  StoryMapMetrics,
  PhonemeExplorerMetrics,
  RhymeStudioMetrics,
  SyllableClapperMetrics,
  SoundSwapMetrics,
  LetterSpotterMetrics,
  LetterSoundLinkMetrics,
  LetterWorkshopMetrics,
  CvcSpellerMetrics,
  PictureVocabularyMetrics,
  OralSentenceStudioMetrics,
  ReadingRepairStudioMetrics,
  StoryTalkMetrics,
  WordFlipMetrics,
  YouAndMeMetrics,
  StoryBridgeMetrics,
  StoryRibbonMetrics,
  InteractiveBookMetrics,
  WordWorkoutMetrics,
  WordSorterMetrics,
  SentenceAnalyzerMetrics,
  // Core metrics
  FoundationExplorerMetrics,
  FactFileMetrics,
  HowItWorksMetrics,
  TimelineExplorerMetrics,
  VocabularyExplorerMetrics,
  DigitalSkillsSimMetrics,
  CoinCounterMetrics,
  TimeSequencerMetrics,
  SpatialSceneMetrics,
  SpatialPathMetrics,
  AdditionFactStrategiesMetrics,
  ShapeComposerMetrics,
  DotCardsMetrics,
  NetFolderMetrics,
  DeepDiveMetrics,
  WonderWalkMetrics,
  PracticeStudioMetrics,
  AgentCanvasMetrics,
  // Calendar metrics
  CalendarExplorerMetrics,
  TimelineBuilderMetrics,
  CompareObjectsMetrics,
  // Direct Instruction metrics
  DiDiceRollMetrics,
  DiLetterSoundsMetrics,
  DiWordReadingMetrics,
  DiMathFactsMetrics,
  DiSentenceReadingMetrics,
  // History metrics
  CauseEffectChainMetrics,
  EraExplorerMetrics,
  // Session types
  SessionEvaluationSummary,
  CompetencyUpdateSuggestion,
  DemonstratedSkill,
  SessionEngagement,
  QueuedEvaluation,
  EvaluationStatus,
} from './types';

// Type guards
export {
  isTowerStackerMetrics,
  isBridgeBuilderMetrics,
  isMultipleChoiceMetrics,
} from './types';

// Misconception Loop — S1 evidence contract (primitives supply DATA on
// failures; the shared distiller diagnoses). See diagnosis/types.ts.
export {
  classifyEvidenceTier,
  type DiagnosisEvidence,
  type EvidenceTier,
  type MisconceptionDiagnosis,
  type MisconceptionAbstain,
  type MisconceptionResult,
} from './diagnosis/types';

// Hook
export {
  usePrimitiveEvaluation,
  type UsePrimitiveEvaluationOptions,
  type UsePrimitiveEvaluationReturn,
} from './hooks/usePrimitiveEvaluation';

// Context
export {
  EvaluationProvider,
  useEvaluationContext,
  useRequiredEvaluationContext,
  type EvaluationContextType,
  type EvaluationProviderProps,
} from './contexts/EvaluationContext';

// API
export {
  submitEvaluationToBackend,
  submitBatchEvaluations,
  submitSessionSummary,
  getEvaluationHistory,
  getEvaluationStats,
  getEvaluationReplay,
  getActivityDetail,
  type EvaluationSubmitResponse,
  type BatchEvaluationResponse,
  type SessionSummaryResponse,
  type ActivityHistoryRow,
  type ActivityHistoryResponse,
  type ActivityGroupStats,
  type ActivityStatsResponse,
  type ActivityDetail,
} from './api/evaluationApi';
