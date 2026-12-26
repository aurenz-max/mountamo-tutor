import React from 'react';
import { CuratorBrief } from '../primitives/CuratorBrief';
import ConceptCardGrid from '../primitives/ConceptCardGrid';
import { GenerativeTable } from '../primitives/GenerativeTable';
import { KnowledgeCheck } from '../primitives/KnowledgeCheck';
import { FeatureExhibit } from '../primitives/FeatureExhibit';
import { ComparisonPanel } from '../primitives/ComparisonPanel';
import { DRAWER_REGISTRY } from '../primitives/visual-primitives/drawers/drawerRegistry';
import { FormulaCard } from '../primitives/FormulaCard';
import { MathVisuals } from '../primitives/MathVisuals';
import SentenceAnalyzer from '../primitives/visual-primitives/literacy/SentenceAnalyzer';
import YouAndMe from '../primitives/visual-primitives/literacy/YouAndMe';
import StoryBridge from '../primitives/visual-primitives/literacy/StoryBridge';
import StoryRibbon from '../primitives/visual-primitives/literacy/StoryRibbon';
import { CustomVisual } from '../primitives/CustomVisual';
import GraphBoard from '../primitives/GraphBoard';
import ThreeDShapeExplorer from '../primitives/visual-primitives/math/ThreeDShapeExplorer';
import AdditionSubtractionScene from '../primitives/visual-primitives/math/AdditionSubtractionScene';
import BarModel from '../primitives/visual-primitives/math/BarModel';
import NumberLine from '../primitives/visual-primitives/math/NumberLine';
import BaseTenBlocks from '../primitives/visual-primitives/math/BaseTenBlocks';
import FractionCircles from '../primitives/visual-primitives/math/FractionCircles';
import FractionBar from '../primitives/visual-primitives/math/FractionBar';
import PlaceValueChart from '../primitives/visual-primitives/math/PlaceValueChart';
import AreaModel from '../primitives/visual-primitives/math/AreaModel';
import ArrayGrid from '../primitives/visual-primitives/math/ArrayGrid';
import DoubleNumberLine from '../primitives/visual-primitives/math/DoubleNumberLine';
import EquationBuilder from '../primitives/visual-primitives/math/EquationBuilder';
import EquationWorkspace from '../primitives/visual-primitives/math/EquationWorkspace';
import PercentBar from '../primitives/visual-primitives/math/PercentBar';
import FactorTree from '../primitives/visual-primitives/math/FactorTree';
import RatioTable from '../primitives/visual-primitives/math/RatioTable';
import TapeDiagram from '../primitives/visual-primitives/math/TapeDiagram';
import BalanceScale from '../primitives/visual-primitives/math/BalanceScale';
import FunctionMachine from '../primitives/visual-primitives/math/FunctionMachine';
import FunctionSketch from '../primitives/visual-primitives/math/FunctionSketch';
import FormulaLab from '../primitives/visual-primitives/math/FormulaLab';
import { DistributionExplorer } from '../primitives/DistributionExplorer';
import CompareObjects from '../primitives/visual-primitives/math/CompareObjects';
import ComparisonBuilder from '../primitives/visual-primitives/math/ComparisonBuilder';
import NumberBond from '../primitives/visual-primitives/math/NumberBond';
import NumberSequencer from '../primitives/visual-primitives/math/NumberSequencer';
import OrdinalLine from '../primitives/visual-primitives/math/OrdinalLine';
import SortingStation from '../primitives/visual-primitives/math/SortingStation';
import CoordinateGraph from '../primitives/visual-primitives/math/CoordinateGraph';
import SlopeTriangle from '../primitives/visual-primitives/math/SlopeTriangle';
import PolygonAreaBuilder from '../primitives/visual-primitives/math/PolygonAreaBuilder';
import CircleExplorer from '../primitives/visual-primitives/math/CircleExplorer';
import AngleWorkshop from '../primitives/visual-primitives/math/AngleWorkshop';
import TransformationLab from '../primitives/visual-primitives/math/TransformationLab';
import SystemsEquationsVisualizer from '../primitives/visual-primitives/math/SystemsEquationsVisualizer';
import MatrixDisplay from '../primitives/visual-primitives/math/MatrixDisplay';
import DotPlot from '../primitives/visual-primitives/math/DotPlot';
import Histogram from '../primitives/visual-primitives/math/Histogram';
import TwoWayTable from '../primitives/visual-primitives/math/TwoWayTable';
import TenFrame from '../primitives/visual-primitives/math/TenFrame';
import TimeSequencer from '../primitives/visual-primitives/math/TimeSequencer';
import CountingBoard from '../primitives/visual-primitives/math/CountingBoard';
import ParameterExplorer from '../primitives/visual-primitives/math/ParameterExplorer';
import PatternBuilder from '../primitives/visual-primitives/math/PatternBuilder';
import PracticeProblem from '../primitives/visual-primitives/math/PracticeProblem';
import SkipCountingRunner from '../primitives/visual-primitives/math/SkipCountingRunner';
import RegroupingWorkbench from '../primitives/visual-primitives/math/RegroupingWorkbench';
import MultiplicationExplorer from '../primitives/visual-primitives/math/MultiplicationExplorer';
import MeasureLab from '../primitives/visual-primitives/math/MeasureLab';
import MeasurementTools from '../primitives/visual-primitives/math/MeasurementTools';
import ShapeBuilder from '../primitives/visual-primitives/math/ShapeBuilder';
import ShapeComposer from '../primitives/visual-primitives/math/ShapeComposer';
import ShapeSorter from '../primitives/visual-primitives/math/ShapeSorter';
import SpatialScene from '../primitives/visual-primitives/math/SpatialScene';
import SpatialPath from '../primitives/visual-primitives/math/SpatialPath';
import ShapeTracer from '../primitives/visual-primitives/math/ShapeTracer';
import NumberTracer from '../primitives/visual-primitives/math/NumberTracer';
import MathFactFluency from '../primitives/visual-primitives/math/MathFactFluency';
import AdditionFactStrategies from '../primitives/visual-primitives/math/AdditionFactStrategies';
import DotCards from '../primitives/visual-primitives/math/DotCards';
import StrategyPicker from '../primitives/visual-primitives/math/StrategyPicker';
import HundredsChart from '../primitives/visual-primitives/math/HundredsChart';
import LengthLab from '../primitives/visual-primitives/math/LengthLab';
import AnalogClock from '../primitives/visual-primitives/math/AnalogClock';
import CalendarExplorer from '../primitives/visual-primitives/calendar/CalendarExplorer';
import TimelineBuilder from '../primitives/visual-primitives/calendar/TimelineBuilder';
import CoinCounter from '../primitives/visual-primitives/math/CoinCounter';
import NetFolder from '../primitives/visual-primitives/math/NetFolder';
import FactFile from '../primitives/visual-primitives/core/FactFile';
import HowItWorks from '../primitives/visual-primitives/core/HowItWorks';
import FastFact from '../primitives/visual-primitives/core/FastFact';
import DigitalSkillsSim from '../primitives/visual-primitives/core/DigitalSkillsSim';
import TimelineExplorer from '../primitives/visual-primitives/core/TimelineExplorer';
import VocabularyExplorer from '../primitives/visual-primitives/core/VocabularyExplorer';
import DeepDive from '../primitives/visual-primitives/core/deep-dive/DeepDive';
import WonderWalk from '../primitives/visual-primitives/core/wonder-walk/WonderWalk';
import PracticeStudio from '../primitives/visual-primitives/core/practice-studio/PracticeStudio';
import AgentCanvas from '../primitives/visual-primitives/core/agent-canvas/AgentCanvas';
import PassageStudio from '../primitives/visual-primitives/core/passage-studio/PassageStudio';
import ScaleSpectrum from '../primitives/ScaleSpectrum';
import AnnotatedExample from '../primitives/AnnotatedExample';

import ImagePanel from '../primitives/ImagePanel';
import TakeHomeActivity from '../primitives/TakeHomeActivity';
import InteractivePassage from '../primitives/InteractivePassage';
import WordBuilder from '../primitives/WordBuilder';
import MoleculeViewer from '../primitives/MoleculeViewer';
import PeriodicTable from '../primitives/PeriodicTable';
import MatterExplorer from '../primitives/visual-primitives/chemistry/MatterExplorer';
import ReactionLab from '../primitives/visual-primitives/chemistry/ReactionLab';
import StatesOfMatter from '../primitives/visual-primitives/chemistry/StatesOfMatter';
import AtomBuilder from '../primitives/visual-primitives/chemistry/AtomBuilder';
import MixingAndDissolving from '../primitives/visual-primitives/chemistry/MixingAndDissolving';
import MoleculeConstructor from '../primitives/visual-primitives/chemistry/MoleculeConstructor';
import EnergyOfReactions from '../primitives/visual-primitives/chemistry/EnergyOfReactions';
import EquationBalancer from '../primitives/visual-primitives/chemistry/EquationBalancer';
import StoichiometryLab from '../primitives/visual-primitives/chemistry/StoichiometryLab';
import GasLawsSimulator from '../primitives/visual-primitives/chemistry/GasLawsSimulator';
import PhExplorer from '../primitives/visual-primitives/chemistry/PhExplorer';
import SafetyLab from '../primitives/visual-primitives/chemistry/SafetyLab';
import SpeciesProfile from '../primitives/biology-primitives/SpeciesProfile';
import OrganismCard from '../primitives/visual-primitives/biology/OrganismCard';
import ClassificationSorter from '../primitives/visual-primitives/biology/ClassificationSorter';
import LifeCycleSequencer from '../primitives/visual-primitives/biology/LifeCycleSequencer';
import BodySystemExplorer from '../primitives/visual-primitives/biology/BodySystemExplorer';
import HabitatDiorama from '../primitives/visual-primitives/biology/HabitatDiorama';
import EcosystemDiorama from '../primitives/visual-primitives/biology/EcosystemDiorama';
import CompareContrast from '../primitives/visual-primitives/biology/CompareContrast';
import ProcessAnimator from '../primitives/visual-primitives/biology/ProcessAnimator';
import MicroscopeViewer from '../primitives/visual-primitives/biology/MicroscopeViewer';
import FoodWebBuilder from '../primitives/visual-primitives/biology/FoodWebBuilder';
import AdaptationInvestigator from '../primitives/visual-primitives/biology/AdaptationInvestigator';
import CellBuilder from '../primitives/visual-primitives/biology/CellBuilder';
import BodyWorkshop from '../primitives/visual-primitives/biology/BodyWorkshop';
import InheritanceLab from '../primitives/visual-primitives/biology/InheritanceLab';
import DnaExplorer from '../primitives/visual-primitives/biology/DnaExplorer';
import ProteinFolder from '../primitives/visual-primitives/biology/ProteinFolder';
import EnergyCycleEngine from '../primitives/visual-primitives/biology/EnergyCycleEngine';
import EvolutionTimeline from '../primitives/visual-primitives/biology/EvolutionTimeline';
import MediaPlayer from '../primitives/MediaPlayer';
import FlashcardDeck from '../primitives/FlashcardDeck';
import ImageComparison from '../primitives/ImageComparison';
// Engineering Primitives
import LeverLab from '../primitives/visual-primitives/engineering/LeverLab';
import PulleySystemBuilder from '../primitives/visual-primitives/engineering/PulleySystemBuilder';
import RampLab from '../primitives/visual-primitives/engineering/RampLab';
import WheelAxleExplorer from '../primitives/visual-primitives/engineering/WheelAxleExplorer';
import GearTrainBuilder from '../primitives/visual-primitives/engineering/GearTrainBuilder';
import BridgeBuilder from '../primitives/visual-primitives/engineering/BridgeBuilder';
import TowerStacker from '../primitives/visual-primitives/engineering/TowerStacker';
import ShapeStrengthTester from '../primitives/visual-primitives/engineering/ShapeStrengthTester';
import FoundationBuilder from '../primitives/visual-primitives/engineering/FoundationBuilder';
import ExcavatorArmSimulator from '../primitives/visual-primitives/engineering/ExcavatorArmSimulator';
import DumpTruckLoader from '../primitives/visual-primitives/engineering/DumpTruckLoader';
import ConstructionSequencePlanner from '../primitives/visual-primitives/engineering/ConstructionSequencePlanner';
import BlueprintCanvas from '../primitives/visual-primitives/engineering/BlueprintCanvas';
import MachineProfile from '../primitives/visual-primitives/engineering/MachineProfile';
import PaperAirplaneDesigner from '../primitives/visual-primitives/engineering/PaperAirplaneDesigner';
import FlightForcesExplorer from '../primitives/visual-primitives/engineering/FlightForcesExplorer';
import AirfoilLab from '../primitives/visual-primitives/engineering/AirfoilLab';
import VehicleComparisonLab from '../primitives/visual-primitives/engineering/VehicleComparisonLab';
import PropulsionLab from '../primitives/visual-primitives/engineering/PropulsionLab';
import PropulsionTimeline from '../primitives/visual-primitives/engineering/PropulsionTimeline';
import EngineExplorer from '../primitives/visual-primitives/engineering/EngineExplorer';
import VehicleDesignStudio from '../primitives/visual-primitives/engineering/VehicleDesignStudio';
import HydraulicsLab from '../primitives/visual-primitives/engineering/HydraulicsLab';
import TransportChallenge from '../primitives/visual-primitives/engineering/TransportChallenge';
import TrainYard from '../primitives/visual-primitives/engineering/TrainYard';
import AirplaneDiorama from '../primitives/visual-primitives/engineering/AirplaneDiorama';
import ConstructionSiteDiorama from '../primitives/visual-primitives/engineering/ConstructionSiteDiorama';
import SkidSteerYard from '../primitives/visual-primitives/engineering/SkidSteerYard';
// Creation Primitives
import OpenBuilder from '../primitives/visual-primitives/creation/OpenBuilder';
// Astronomy Primitives
import SolarSystemExplorer from '../primitives/visual-primitives/astronomy/SolarSystemExplorer';
import ScaleComparator from '../primitives/visual-primitives/astronomy/ScaleComparator';
import DayNightSeasons from '../primitives/visual-primitives/astronomy/DayNightSeasons';
import MoonPhasesLab from '../primitives/visual-primitives/astronomy/MoonPhasesLab';
import RocketBuilder from '../primitives/visual-primitives/astronomy/RocketBuilder';
import OrbitMechanicsLab from '../primitives/visual-primitives/astronomy/OrbitMechanicsLab';
import MissionPlanner from '../primitives/visual-primitives/astronomy/MissionPlanner';
import TelescopeSimulator from '../primitives/visual-primitives/astronomy/TelescopeSimulator';
import LightShadowLab from '../primitives/visual-primitives/astronomy/LightShadowLab';
import ConstellationBuilder from '../primitives/visual-primitives/astronomy/ConstellationBuilder';
import PlanetaryExplorer from '../primitives/visual-primitives/astronomy/PlanetaryExplorer';
// Physics Primitives
import MotionDiagram from '../primitives/visual-primitives/physics/MotionDiagram';
import SoundWaveExplorer from '../primitives/visual-primitives/physics/SoundWaveExplorer';
import PushPullArena from '../primitives/visual-primitives/physics/PushPullArena';
import RaceTrackLab from '../primitives/visual-primitives/physics/RaceTrackLab';
import GravityDropTower from '../primitives/visual-primitives/physics/GravityDropTower';
import BuoyancyHarbor from '../primitives/visual-primitives/physics/BuoyancyHarbor';
import CircuitWorkbench from '../primitives/visual-primitives/physics/CircuitWorkbench';
import VolcanoIsland from '../primitives/visual-primitives/physics/VolcanoIsland';
import MarbleRunPark from '../primitives/visual-primitives/physics/MarbleRunPark';
import MachineWorkshop from '../primitives/visual-primitives/engineering/MachineWorkshop';
import WaveTank from '../primitives/visual-primitives/physics/WaveTank';
// History Primitives
import CauseEffectChain from '../primitives/visual-primitives/history/CauseEffectChain';
import EraExplorer from '../primitives/visual-primitives/history/EraExplorer';
import WorldGlobe from '../primitives/visual-primitives/history/WorldGlobe';
import MapExplorer from '../primitives/visual-primitives/history/MapExplorer';
// Literacy Primitives (Wave 1 - K-6 ELA)
import ParagraphArchitect from '../primitives/visual-primitives/literacy/ParagraphArchitect';
import SentenceBuilder from '../primitives/visual-primitives/literacy/SentenceBuilder';
import StoryMap from '../primitives/visual-primitives/literacy/StoryMap';
import PhonicsBlender from '../primitives/visual-primitives/literacy/PhonicsBlender';
import DiDiceRoll from '../primitives/visual-primitives/direct-instruction/DiDiceRoll';
import DiLetterSounds from '../primitives/visual-primitives/direct-instruction/DiLetterSounds';
import DiWordReading from '../primitives/visual-primitives/direct-instruction/DiWordReading';
import DiMathFacts from '../primitives/visual-primitives/direct-instruction/DiMathFacts';
import DiShapes from '../primitives/visual-primitives/direct-instruction/DiShapes';
import DiSentenceReading from '../primitives/visual-primitives/direct-instruction/DiSentenceReading';
import DiSpokenPractice from '../primitives/visual-primitives/direct-instruction/DiSpokenPractice';
import DiWorkedProcedure from '../primitives/visual-primitives/direct-instruction/DiWorkedProcedure';
import DiDeduction from '../primitives/visual-primitives/direct-instruction/DiDeduction';
import DiWordProblemSetup from '../primitives/visual-primitives/direct-instruction/DiWordProblemSetup';
import DecodableReader from '../primitives/visual-primitives/literacy/DecodableReader';
import EvidenceFinder from '../primitives/visual-primitives/literacy/EvidenceFinder';
import ContextCluesDetective from '../primitives/visual-primitives/literacy/ContextCluesDetective';
import OpinionBuilder from '../primitives/visual-primitives/literacy/OpinionBuilder';
import TextStructureAnalyzer from '../primitives/visual-primitives/literacy/TextStructureAnalyzer';
import CharacterWeb from '../primitives/visual-primitives/literacy/CharacterWeb';
import FigurativeLanguageFinder from '../primitives/visual-primitives/literacy/FigurativeLanguageFinder';
import PoetryLab from '../primitives/visual-primitives/literacy/PoetryLab';
import StoryPlanner from '../primitives/visual-primitives/literacy/StoryPlanner';
import RevisionWorkshop from '../primitives/visual-primitives/literacy/RevisionWorkshop';
import GenreExplorer from '../primitives/visual-primitives/literacy/GenreExplorer';
import InteractiveBook from '../primitives/visual-primitives/literacy/InteractiveBook';
import SpellingPatternExplorer from '../primitives/visual-primitives/literacy/SpellingPatternExplorer';
import ReadAloudStudio from '../primitives/visual-primitives/literacy/ReadAloudStudio';
import ReadingRepairStudio from '../primitives/visual-primitives/literacy/ReadingRepairStudio';
import RhymeStudio from '../primitives/visual-primitives/literacy/RhymeStudio';
import SyllableClapper from '../primitives/visual-primitives/literacy/SyllableClapper';
import PhonemeExplorer from '../primitives/visual-primitives/literacy/PhonemeExplorer';
import PictureVocabulary from '../primitives/visual-primitives/literacy/PictureVocabulary';
import OralSentenceStudio from '../primitives/visual-primitives/literacy/OralSentenceStudio';
import SoundSwap from '../primitives/visual-primitives/literacy/SoundSwap';
import LetterSpotter from '../primitives/visual-primitives/literacy/LetterSpotter';
import LetterSoundLink from '../primitives/visual-primitives/literacy/LetterSoundLink';
import LetterWorkshop from '../primitives/visual-primitives/literacy/LetterWorkshop';
import CvcSpeller from '../primitives/visual-primitives/literacy/CvcSpeller';
import WordWorkout from '../primitives/visual-primitives/literacy/WordWorkout';
import WordSorter from '../primitives/visual-primitives/literacy/WordSorter';
import StoryTalk from '../primitives/visual-primitives/literacy/StoryTalk';
import WordFlip from '../primitives/visual-primitives/literacy/WordFlip';
// Foundational Concept Teaching
import FoundationExplorer from '../primitives/FoundationExplorer';
import { ComponentId } from '../types';

/**
 * Configuration for rendering a primitive component
 */
export interface PrimitiveConfig {
  /**
   * The React component to render.
   *
   * PLATFORM PROP CONTRACT — the props type must accept the generated content as
   * ONE `data` prop, because that is how EVERY renderer mounts a primitive
   * (`<Component data={…} index={…} />`: ManifestOrderRenderer, KindergartenStage,
   * PulseActivityRenderer). Evaluation props are merged
   * INTO `data` by the renderer, not passed alongside it.
   *
   * This was `ComponentType<any>`, which let a primitive declared props-are-data
   * (`React.FC<XData> = (data) => …`) register cleanly: its standalone tester
   * spreads the data across props so it renders perfectly on the bench, then
   * `data.<anything>` is undefined the first time it lands in a real lesson.
   * That shipped in the whole DI family plus calendar-explorer, timeline-builder
   * and equation-workspace before anyone hit it (2026-08-06). The index signature
   * keeps components with extra props (onRowClick, onTermClick, totalCards)
   * assignable — those must stay OPTIONAL to satisfy this contract.
   */
  component: React.ComponentType<{ data: any; index?: number; [key: string]: any }>;

  /**
   * Optional wrapper component (e.g., for adding headers, managing state)
   */
  wrapper?: React.ComponentType<{ children: React.ReactNode; data: any; index?: number }>;

  /**
   * Section title displayed above the primitive
   */
  sectionTitle?: string;

  /**
   * Whether to render a header divider
   */
  showDivider?: boolean;

  /**
   * Divider style: 'left' (one-sided) or 'center' (both sides)
   */
  dividerStyle?: 'left' | 'center';

  /**
   * Custom container className
   */
  containerClassName?: string;

  /**
   * Whether this primitive supports multiple instances
   */
  allowMultiple?: boolean;

  /**
   * Whether this primitive supports evaluation tracking.
   * When true, the ManifestOrderRenderer will automatically inject
   * evaluation props (instanceId, skillId, exhibitId, etc.) from the manifest.
   */
  supportsEvaluation?: boolean;
}

/**
 * Registry mapping component IDs to their rendering configurations
 */
export const PRIMITIVE_REGISTRY: Record<ComponentId, PrimitiveConfig> = {
  'curator-brief': {
    component: CuratorBrief,
    allowMultiple: false,
    containerClassName: 'max-w-4xl mx-auto mb-20',
  },

  'concept-card-grid': {
    component: ConceptCardGrid,
    // The grid records its "which card?" round (PRINCIPLES.md principle 1).
    supportsEvaluation: true,
    allowMultiple: true,
    containerClassName: 'grid grid-cols-1 lg:grid-cols-3 gap-8 justify-items-center max-w-7xl mx-auto mb-20',
  },

  'fact-file': {
    component: FactFile,
    sectionTitle: 'Fact File',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'how-it-works': {
    component: HowItWorks,
    sectionTitle: 'How It Works',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'fast-fact': {
    component: FastFact,
    sectionTitle: 'Fast Fact',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'timeline-explorer': {
    component: TimelineExplorer,
    sectionTitle: 'Timeline Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'vocabulary-explorer': {
    component: VocabularyExplorer,
    sectionTitle: 'Vocabulary Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'feature-exhibit': {
    component: FeatureExhibit,
    allowMultiple: false,
    supportsEvaluation: true, // 3-phase comprehension assessment
  },

  'detail-drawer': {
    component: () => null, // Managed as modal/drawer, not in flow
    allowMultiple: false,
  },

  'comparison-panel': {
    component: ComparisonPanel,
    allowMultiple: false,
    supportsEvaluation: true,
  },

  'generative-table': {
    component: GenerativeTable,
    sectionTitle: 'Data Analysis',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
  },

  'sentence-analyzer': {
    component: SentenceAnalyzer,
    sectionTitle: 'Sentence Analyzer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'you-and-me': {
    component: YouAndMe,
    sectionTitle: 'You & Me',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'story-bridge': {
    component: StoryBridge,
    sectionTitle: 'Story Bridge',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'story-ribbon': {
    component: StoryRibbon,
    sectionTitle: 'Story Ribbon',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'graph-board': {
    component: GraphBoard,
    sectionTitle: 'Interactive Graph',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: false, // Standalone component, typically one per exhibit
    containerClassName: 'max-w-5xl mx-auto mb-20',
  },

  'scale-spectrum': {
    component: ScaleSpectrum,
    supportsEvaluation: true,
    sectionTitle: 'Spectrum Analysis',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
  },

  'annotated-example': {
    component: AnnotatedExample,
    // The faded last step is picked by the child and recorded (PRINCIPLES.md principle 1).
    supportsEvaluation: true,
    sectionTitle: 'Worked Example',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-4xl mx-auto mb-20',
  },


  'image-panel': {
    component: ImagePanel,
    sectionTitle: 'Visual Context',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // Drawers: ungraded displays, one per idea (drawerRegistry.ts)
  ...DRAWER_REGISTRY,

  'formula-card': {
    component: FormulaCard,
    sectionTitle: 'Formula Decoder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
  },

  // Math Visualization Primitives
  '3d-shape-explorer': {
    component: ThreeDShapeExplorer,
    sectionTitle: '3D Shape Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'formula-lab': {
    component: FormulaLab,
    sectionTitle: 'Formula Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'addition-subtraction-scene': {
    component: AdditionSubtractionScene,
    sectionTitle: 'Addition & Subtraction Scene',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'analog-clock': {
    component: AnalogClock,
    sectionTitle: 'Analog Clock',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'calendar-explorer': {
    component: CalendarExplorer,
    sectionTitle: 'Calendar Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'timeline-builder': {
    component: TimelineBuilder,
    sectionTitle: 'Timeline Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'coin-counter': {
    component: CoinCounter,
    sectionTitle: 'Coin Counter',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'bar-model': {
    component: BarModel,
    sectionTitle: 'Bar Model',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
  },

  'number-bond': {
    component: NumberBond,
    sectionTitle: 'Number Bond',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'number-line': {
    component: NumberLine,
    sectionTitle: 'Number Line',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'base-ten-blocks': {
    component: BaseTenBlocks,
    sectionTitle: 'Base Ten Blocks',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'fraction-circles': {
    component: FractionCircles,
    sectionTitle: 'Fraction Circles',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'fraction-bar': {
    component: FractionBar,
    sectionTitle: 'Fraction Bar',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'place-value-chart': {
    component: PlaceValueChart,
    sectionTitle: 'Place Value Chart',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'area-model': {
    component: AreaModel,
    sectionTitle: 'Area Model',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'array-grid': {
    component: ArrayGrid,
    sectionTitle: 'Array / Grid',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'double-number-line': {
    component: DoubleNumberLine,
    sectionTitle: 'Double Number Line',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'equation-builder': {
    component: EquationBuilder,
    sectionTitle: 'Equation Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'equation-workspace': {
    component: EquationWorkspace,
    sectionTitle: 'Equation Workspace',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'percent-bar': {
    component: PercentBar,
    sectionTitle: 'Percent Bar',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'factor-tree': {
    component: FactorTree,
    sectionTitle: 'Factor Tree',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'ratio-table': {
    component: RatioTable,
    sectionTitle: 'Ratio Table',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'tape-diagram': {
    component: TapeDiagram,
    sectionTitle: 'Tape Diagram',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'balance-scale': {
    component: BalanceScale,
    sectionTitle: 'Balance Scale',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'function-machine': {
    component: FunctionMachine,
    sectionTitle: 'Function Machine',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'function-sketch': {
    component: FunctionSketch,
    sectionTitle: 'Function Sketch',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'distribution-explorer': {
    component: DistributionExplorer,
    sectionTitle: 'Distribution Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'math-fact-fluency': {
    component: MathFactFluency,
    sectionTitle: 'Math Fact Fluency',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'dot-cards': {
    component: DotCards,
    sectionTitle: 'Dot Cards',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'addition-fact-strategies': {
    component: AdditionFactStrategies,
    sectionTitle: 'Addition Fact Strategies',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'compare-objects': {
    component: CompareObjects,
    sectionTitle: 'Compare Objects',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'comparison-builder': {
    component: ComparisonBuilder,
    sectionTitle: 'Comparison Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'number-sequencer': {
    component: NumberSequencer,
    sectionTitle: 'Number Sequencer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'ordinal-line': {
    component: OrdinalLine,
    sectionTitle: 'Ordinal Line',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'sorting-station': {
    component: SortingStation,
    sectionTitle: 'Sorting Station',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'spatial-scene': {
    component: SpatialScene,
    sectionTitle: 'Spatial Scene',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'spatial-path': {
    component: SpatialPath,
    sectionTitle: 'Spatial Path',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'strategy-picker': {
    component: StrategyPicker,
    sectionTitle: 'Strategy Picker',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'coordinate-graph': {
    component: CoordinateGraph,
    sectionTitle: 'Coordinate Graph',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'slope-triangle': {
    component: SlopeTriangle,
    sectionTitle: 'Slope Triangle',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
  },

  'polygon-area-builder': {
    component: PolygonAreaBuilder,
    sectionTitle: 'Polygon Area Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'angle-workshop': {
    component: AngleWorkshop,
    sectionTitle: 'Angle Workshop',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'transformation-lab': {
    component: TransformationLab,
    sectionTitle: 'Transformation Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'circle-explorer': {
    component: CircleExplorer,
    sectionTitle: 'Circle Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'systems-equations-visualizer': {
    component: SystemsEquationsVisualizer,
    sectionTitle: 'Systems of Equations',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
  },

  'matrix-display': {
    component: MatrixDisplay,
    sectionTitle: 'Matrix Operations',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
  },

  'dot-plot': {
    component: DotPlot,
    sectionTitle: 'Dot Plot',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
  },

  'histogram': {
    component: Histogram,
    sectionTitle: 'Histogram',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
  },

  'two-way-table': {
    component: TwoWayTable,
    sectionTitle: 'Two-Way Table',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
  },

  // Math Phase 2 Primitives (K-5 Foundations)
  'ten-frame': {
    component: TenFrame,
    sectionTitle: 'Ten Frame',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'time-sequencer': {
    component: TimeSequencer,
    sectionTitle: 'Time Sequencer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'counting-board': {
    component: CountingBoard,
    sectionTitle: 'Counting Board',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'pattern-builder': {
    component: PatternBuilder,
    sectionTitle: 'Pattern Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'practice-problem': {
    component: PracticeProblem,
    sectionTitle: 'Practice Problem',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'skip-counting-runner': {
    component: SkipCountingRunner,
    sectionTitle: 'Skip Counting Runner',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'regrouping-workbench': {
    component: RegroupingWorkbench,
    sectionTitle: 'Regrouping Workbench',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'multiplication-explorer': {
    component: MultiplicationExplorer,
    sectionTitle: 'Multiplication Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'measure-lab': {
    component: MeasureLab,
    sectionTitle: 'Measure Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'measurement-tools': {
    component: MeasurementTools,
    sectionTitle: 'Measurement Tools',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'shape-builder': {
    component: ShapeBuilder,
    sectionTitle: 'Shape Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'shape-composer': {
    component: ShapeComposer,
    sectionTitle: 'Shape Composer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'shape-sorter': {
    component: ShapeSorter,
    sectionTitle: 'Shape Sorter',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'shape-tracer': {
    component: ShapeTracer,
    sectionTitle: 'Shape Tracer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'number-tracer': {
    component: NumberTracer,
    sectionTitle: 'Number Tracer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'hundreds-chart': {
    component: HundredsChart,
    sectionTitle: 'Hundreds Chart',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'length-lab': {
    component: LengthLab,
    sectionTitle: 'Length Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'net-folder': {
    component: NetFolder,
    sectionTitle: 'Net Folder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'parameter-explorer': {
    component: ParameterExplorer,
    sectionTitle: 'Parameter Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // Deprecated: Use specific math primitives instead
  'math-visual': {
    component: MathVisuals,
    allowMultiple: true,
  },

  'custom-visual': {
    component: CustomVisual,
    allowMultiple: true,
  },

  'knowledge-check': {
    component: KnowledgeCheck,
    sectionTitle: 'Knowledge Assessment',
    showDivider: true,
    dividerStyle: 'center',
    allowMultiple: false,
    containerClassName: 'max-w-4xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'take-home-activity': {
    component: TakeHomeActivity,
    sectionTitle: 'Take Home Activity',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
  },

  'interactive-passage': {
    component: InteractivePassage,
    sectionTitle: 'Interactive Reading',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
  },

  'word-builder': {
    component: WordBuilder,
    sectionTitle: 'Word Construction Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
  },

  'molecule-viewer': {
    component: MoleculeViewer,
    sectionTitle: 'Molecular Structure',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
  },

  'periodic-table': {
    component: PeriodicTable,
    sectionTitle: 'Periodic Table of Elements',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: false,
    containerClassName: 'max-w-7xl mx-auto mb-20',
  },

  'matter-explorer': {
    component: MatterExplorer,
    sectionTitle: 'Matter Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'reaction-lab': {
    component: ReactionLab,
    sectionTitle: 'Reaction Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'states-of-matter': {
    component: StatesOfMatter,
    sectionTitle: 'States of Matter',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'atom-builder': {
    component: AtomBuilder,
    sectionTitle: 'Atom Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'mixing-and-dissolving': {
    component: MixingAndDissolving,
    sectionTitle: 'Mixing and Dissolving',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'molecule-constructor': {
    component: MoleculeConstructor,
    sectionTitle: 'Molecule Constructor',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'energy-of-reactions': {
    component: EnergyOfReactions,
    sectionTitle: 'Energy of Reactions',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'equation-balancer': {
    component: EquationBalancer,
    sectionTitle: 'Equation Balancer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'stoichiometry-lab': {
    component: StoichiometryLab,
    sectionTitle: 'Stoichiometry Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'gas-laws-simulator': {
    component: GasLawsSimulator,
    sectionTitle: 'Gas Laws Simulator',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'ph-explorer': {
    component: PhExplorer,
    sectionTitle: 'pH Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'safety-lab': {
    component: SafetyLab,
    sectionTitle: 'Safety Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'organism-card': {
    component: OrganismCard,
    sectionTitle: 'Organism Card',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true, // Put it home: the child drags it to its home and food before the card says
  },

  'species-profile': {
    component: SpeciesProfile,
    sectionTitle: 'Species Profile',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true, // Size it up: the child sizes the animal before the profile shows its size
  },

  'classification-sorter': {
    component: ClassificationSorter,
    sectionTitle: 'Classification Activity',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true, // Interactive sorting with evaluation
  },

  'life-cycle-sequencer': {
    component: LifeCycleSequencer,
    sectionTitle: 'Life Cycle Sequencer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true, // Interactive temporal sequencing with evaluation
  },

  'body-system-explorer': {
    component: BodySystemExplorer,
    sectionTitle: 'Body System Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
    supportsEvaluation: false, // Exploratory anatomy tool (could add evaluation later)
  },

  'ecosystem-diorama': {
    component: EcosystemDiorama,
    sectionTitle: 'Island Tank',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'habitat-diorama': {
    component: HabitatDiorama,
    sectionTitle: 'Habitat Diorama',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
    supportsEvaluation: true, // Interactive exploration with tracking
  },

  'bio-compare-contrast': {
    component: CompareContrast,
    sectionTitle: 'Compare & Contrast',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true, // Venn-interactive mode supports evaluation
  },

  'bio-process-animator': {
    component: ProcessAnimator,
    sectionTitle: 'Process Animation',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true, // Checkpoint questions support evaluation
  },

  'microscope-viewer': {
    component: MicroscopeViewer,
    sectionTitle: 'Microscope Viewer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
    supportsEvaluation: true, // Labeling and observation tracking
  },

  'food-web-builder': {
    component: FoodWebBuilder,
    sectionTitle: 'Food Web Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
    supportsEvaluation: true, // Connection accuracy and disruption prediction tracking
  },

  'adaptation-investigator': {
    component: AdaptationInvestigator,
    sectionTitle: 'Adaptation Investigator',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true, // What If? scenario accuracy tracking
  },

  'body-workshop': {
    component: BodyWorkshop,
    sectionTitle: 'Body Workshop',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'cell-builder': {
    component: CellBuilder,
    sectionTitle: 'Cell Structure Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true, // Organelle placement accuracy tracking
  },

  'inheritance-lab': {
    component: InheritanceLab,
    sectionTitle: 'Genetics Inheritance Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true, // Punnett square accuracy tracking
  },

  'dna-explorer': {
    component: DnaExplorer,
    sectionTitle: 'DNA Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true, // Build challenge accuracy tracking
  },

  'protein-folder': {
    component: ProteinFolder,
    sectionTitle: 'Protein Folding Simulator',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true, // Folding placement and mutation prediction tracking
  },

  'energy-cycle-engine': {
    component: EnergyCycleEngine,
    sectionTitle: 'Energy Cycle Engine',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
    supportsEvaluation: true, // Experiment completion and systems thinking tracking
  },

  'evolution-timeline': {
    component: EvolutionTimeline,
    sectionTitle: 'Evolution Timeline',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
    supportsEvaluation: true, // Exploration tracking (events, lineages, extinctions)
  },

  'media-player': {
    component: MediaPlayer,
    sectionTitle: 'Interactive Lesson',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
    supportsEvaluation: true,  // Enable evaluation for knowledge checks
  },

  'flashcard-deck': {
    component: FlashcardDeck,
    supportsEvaluation: true,
    sectionTitle: 'Study Flashcards',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
  },

  'image-comparison': {
    component: ImageComparison,
    sectionTitle: 'Visual Transformation',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
  },

  // Engineering Primitives (K-5 STEM)
  'lever-lab': {
    component: LeverLab,
    sectionTitle: 'Lever Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'pulley-system-builder': {
    component: PulleySystemBuilder,
    sectionTitle: 'Pulley System Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'ramp-lab': {
    component: RampLab,
    sectionTitle: 'Ramp Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'wheel-axle-explorer': {
    component: WheelAxleExplorer,
    sectionTitle: 'Wheel & Axle Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'gear-train-builder': {
    component: GearTrainBuilder,
    sectionTitle: 'Gear Train Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'bridge-builder': {
    component: BridgeBuilder,
    sectionTitle: 'Bridge Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'tower-stacker': {
    component: TowerStacker,
    sectionTitle: 'Tower Stacker',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'shape-strength-tester': {
    component: ShapeStrengthTester,
    sectionTitle: 'Shape Strength Tester',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'foundation-builder': {
    component: FoundationBuilder,
    sectionTitle: 'Foundation Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'excavator-arm-simulator': {
    component: ExcavatorArmSimulator,
    sectionTitle: 'Excavator Arm Simulator',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'dump-truck-loader': {
    component: DumpTruckLoader,
    sectionTitle: 'Dump Truck Loader',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'construction-sequence-planner': {
    component: ConstructionSequencePlanner,
    sectionTitle: 'Construction Sequence Planner',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'blueprint-canvas': {
    component: BlueprintCanvas,
    sectionTitle: 'Blueprint Canvas',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // Vehicles, Flight & Machines Primitives
  'machine-profile': {
    component: MachineProfile,
    sectionTitle: 'Machine Profile',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true, // Size it up: the child sizes the machine before the profile shows its size
  },

  'paper-airplane-designer': {
    component: PaperAirplaneDesigner,
    sectionTitle: 'Paper Airplane Designer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'flight-forces-explorer': {
    component: FlightForcesExplorer,
    sectionTitle: 'Flight Forces Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'airfoil-lab': {
    component: AirfoilLab,
    sectionTitle: 'Airfoil Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'vehicle-comparison-lab': {
    component: VehicleComparisonLab,
    sectionTitle: 'Vehicle Comparison Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'propulsion-lab': {
    component: PropulsionLab,
    sectionTitle: 'Propulsion Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'propulsion-timeline': {
    component: PropulsionTimeline,
    sectionTitle: 'Propulsion Timeline',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'engine-explorer': {
    component: EngineExplorer,
    sectionTitle: 'Engine Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'vehicle-design-studio': {
    component: VehicleDesignStudio,
    sectionTitle: 'Vehicle Design Studio',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'hydraulics-lab': {
    component: HydraulicsLab,
    sectionTitle: 'Hydraulics Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'transport-challenge': {
    component: TransportChallenge,
    sectionTitle: 'Transport Challenge',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'train-yard': {
    component: TrainYard,
    sectionTitle: 'Train Yard',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'airplane-diorama': {
    component: AirplaneDiorama,
    sectionTitle: 'Airplane',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'construction-site-diorama': {
    component: ConstructionSiteDiorama,
    sectionTitle: 'Work Site',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'machine-workshop': {
    component: MachineWorkshop,
    sectionTitle: 'Machine Workshop',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'skid-steer-yard': {
    component: SkidSteerYard,
    sectionTitle: 'Skid Steer Yard',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // Creation Primitives
  'open-builder': {
    component: OpenBuilder,
    sectionTitle: 'Open Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // Astronomy Primitives
  'solar-system-explorer': {
    component: SolarSystemExplorer,
    sectionTitle: 'Solar System Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'scale-comparator': {
    component: ScaleComparator,
    sectionTitle: 'Scale Comparator',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'day-night-seasons': {
    component: DayNightSeasons,
    sectionTitle: 'Day, Night, and Seasons',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: false, // Display-only primitive for exploration
  },
  'moon-phases-lab': {
    component: MoonPhasesLab,
    sectionTitle: 'Moon Phases Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'rocket-builder': {
    component: RocketBuilder,
    sectionTitle: 'Rocket Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'orbit-mechanics-lab': {
    component: OrbitMechanicsLab,
    sectionTitle: 'Orbit Mechanics Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'mission-planner': {
    component: MissionPlanner,
    sectionTitle: 'Mission Planner',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'telescope-simulator': {
    component: TelescopeSimulator,
    sectionTitle: 'Telescope Simulator',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'light-shadow-lab': {
    component: LightShadowLab,
    sectionTitle: 'Light & Shadow Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'constellation-builder': {
    component: ConstellationBuilder,
    sectionTitle: 'Constellation Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'planetary-explorer': {
    component: PlanetaryExplorer,
    sectionTitle: 'Planetary Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // Physics Primitives (Middle School - High School)
  'motion-diagram': {
    component: MotionDiagram,
    sectionTitle: 'Motion Diagram',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'sound-wave-explorer': {
    component: SoundWaveExplorer,
    sectionTitle: 'Sound Wave Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'push-pull-arena': {
    component: PushPullArena,
    sectionTitle: 'Push & Pull Arena',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'race-track-lab': {
    component: RaceTrackLab,
    sectionTitle: 'Race Track Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'gravity-drop-tower': {
    component: GravityDropTower,
    sectionTitle: 'Gravity Drop Tower',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'buoyancy-harbor': {
    component: BuoyancyHarbor,
    sectionTitle: 'Sink or Float Harbor',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'circuit-workbench': {
    component: CircuitWorkbench,
    sectionTitle: 'Circuit Workbench',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'wave-tank': {
    component: WaveTank,
    sectionTitle: 'Wave Tank',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'marble-run-park': {
    component: MarbleRunPark,
    sectionTitle: 'Marble Run Park',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'volcano-island': {
    component: VolcanoIsland,
    sectionTitle: 'Volcano Island',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // History Primitives
  'cause-effect-chain': {
    component: CauseEffectChain,
    sectionTitle: 'Cause & Effect Chain',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'era-explorer': {
    component: EraExplorer,
    sectionTitle: 'Era Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'world-globe': {
    component: WorldGlobe,
    sectionTitle: 'World Globe',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'map-explorer': {
    component: MapExplorer,
    sectionTitle: 'Map Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // DeepDive — Orchestrated multi-block learning experience
  'deep-dive': {
    component: DeepDive,
    sectionTitle: 'Deep Dive',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-4xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // Practice Studio: the general agent primitive (items assembled from kit surfaces and displays)
  'practice-studio': {
    component: PracticeStudio,
    sectionTitle: 'Practice Studio',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-4xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // Agent Canvas: a program the author agent writes and plays itself; the child operates it in a sandboxed frame
  'agent-canvas': {
    component: AgentCanvas,
    sectionTitle: 'Canvas',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-4xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // WonderWalk — agent-authored Kindergarten picture walk
  'wonder-walk': {
    component: WonderWalk,
    sectionTitle: 'Wonder Walk',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-4xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // PassageStudio — Multi-block orchestrator anchored to a text stimulus
  'passage-studio': {
    component: PassageStudio,
    sectionTitle: 'Passage Studio',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-4xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // Foundational Concept Teaching
  'foundation-explorer': {
    component: FoundationExplorer,
    sectionTitle: 'Foundational Concepts',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    supportsEvaluation: true,
    containerClassName: 'max-w-7xl mx-auto mb-20',
  },

  // Literacy Primitives — Wave 1 (K-6 ELA)
  'paragraph-architect': {
    component: ParagraphArchitect,
    sectionTitle: 'Paragraph Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'sentence-builder': {
    component: SentenceBuilder,
    sectionTitle: 'Sentence Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'story-map': {
    component: StoryMap,
    sectionTitle: 'Story Map',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // Literacy Primitives — Wave 2
  'phonics-blender': {
    component: PhonicsBlender,
    sectionTitle: 'Phonics Blender',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'di-dice-roll': {
    component: DiDiceRoll,
    sectionTitle: 'Dice Roll',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'di-letter-sounds': {
    component: DiLetterSounds,
    sectionTitle: 'Letter Sounds',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'di-word-reading': {
    component: DiWordReading,
    sectionTitle: 'Word Reading',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'di-shapes': {
    component: DiShapes,
    sectionTitle: 'Shape Naming',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'di-math-facts': {
    component: DiMathFacts,
    sectionTitle: 'Math Facts',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'di-sentence-reading': {
    component: DiSentenceReading,
    sectionTitle: 'Sentence Reading',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'di-spoken-practice': {
    component: DiSpokenPractice,
    sectionTitle: 'Say It Out Loud',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'di-worked-procedure': {
    component: DiWorkedProcedure,
    sectionTitle: 'Talk It Through',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'di-deduction': {
    component: DiDeduction,
    sectionTitle: 'Use the Rule',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'di-word-problem-setup': {
    component: DiWordProblemSetup,
    sectionTitle: 'Set Up the Story',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'decodable-reader': {
    component: DecodableReader,
    sectionTitle: 'Decodable Reader',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  // Literacy Primitives — Wave 2-4 (placeholder entries for scaffolded ComponentIds)
  'interactive-book': {
    component: InteractiveBook,
    sectionTitle: 'Interactive Book',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'character-web': {
    component: CharacterWeb,
    sectionTitle: 'Character Web',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'poetry-lab': {
    component: PoetryLab,
    sectionTitle: 'Poetry Lab',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'genre-explorer': {
    component: GenreExplorer,
    sectionTitle: 'Genre Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'text-structure-analyzer': {
    component: TextStructureAnalyzer,
    sectionTitle: 'Text Structure Analyzer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'evidence-finder': {
    component: EvidenceFinder,
    sectionTitle: 'Evidence Finder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'story-planner': {
    component: StoryPlanner,
    sectionTitle: 'Story Planner',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'story-talk': {
    component: StoryTalk,
    sectionTitle: 'Listen & Tell',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'word-flip': {
    component: WordFlip,
    sectionTitle: 'Word Flip',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'opinion-builder': {
    component: OpinionBuilder,
    sectionTitle: 'Opinion Builder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'revision-workshop': {
    component: RevisionWorkshop,
    sectionTitle: 'Revision Workshop',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'reading-repair-studio': {
    component: ReadingRepairStudio,
    sectionTitle: 'Reading Repair Studio',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-4xl mx-auto mb-20',
    supportsEvaluation: false, // Provisional local evidence; not an adaptive assessment yet.
  },
  'read-aloud-studio': {
    component: ReadAloudStudio,
    sectionTitle: 'Read Aloud Studio',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'context-clues-detective': {
    component: ContextCluesDetective,
    sectionTitle: 'Context Clues Detective',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'figurative-language-finder': {
    component: FigurativeLanguageFinder,
    sectionTitle: 'Figurative Language Finder',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },
  'spelling-pattern-explorer': {
    component: SpellingPatternExplorer,
    sectionTitle: 'Spelling Pattern Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-5xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'rhyme-studio': {
    component: RhymeStudio,
    sectionTitle: 'Rhyme Studio',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'syllable-clapper': {
    component: SyllableClapper,
    sectionTitle: 'Syllable Clapper',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'phoneme-explorer': {
    component: PhonemeExplorer,
    sectionTitle: 'Phoneme Explorer',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'picture-vocabulary': {
    component: PictureVocabulary,
    sectionTitle: 'Picture Vocabulary',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'oral-sentence-studio': {
    component: OralSentenceStudio,
    sectionTitle: 'Oral Sentence Studio',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'sound-swap': {
    component: SoundSwap,
    sectionTitle: 'Sound Swap',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'letter-spotter': {
    component: LetterSpotter,
    sectionTitle: 'Letter Spotter',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'letter-sound-link': {
    component: LetterSoundLink,
    sectionTitle: 'Letter-Sound Link',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'letter-workshop': {
    component: LetterWorkshop,
    sectionTitle: 'Letter Workshop',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'cvc-speller': {
    component: CvcSpeller,
    sectionTitle: 'CVC Speller',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'word-workout': {
    component: WordWorkout,
    sectionTitle: 'Word Workout',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'word-sorter': {
    component: WordSorter,
    sectionTitle: 'Word Sorter',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

  'digital-skills-sim': {
    component: DigitalSkillsSim,
    sectionTitle: 'Digital Skills Sim',
    showDivider: true,
    dividerStyle: 'left',
    allowMultiple: true,
    containerClassName: 'max-w-6xl mx-auto mb-20',
    supportsEvaluation: true,
  },

};

/**
 * Section header component - left-aligned with right divider
 */
export const SectionHeader: React.FC<{ title: string }> = ({ title }) => (
  <div className="flex items-center gap-4 mb-8">
    <span className="text-slate-400 text-sm font-mono uppercase tracking-widest">
      {title}
    </span>
    <div className="h-px flex-1 bg-gradient-to-l from-transparent to-slate-700"></div>
  </div>
);

/**
 * Centered section header with dividers on both sides
 */
export const CenteredSectionHeader: React.FC<{ title: string }> = ({ title }) => (
  <div className="flex items-center gap-4 mb-8">
    <div className="h-px flex-1 bg-gradient-to-r from-transparent to-slate-700"></div>
    <span className="text-slate-400 text-sm font-mono uppercase tracking-widest">
      {title}
    </span>
    <div className="h-px flex-1 bg-gradient-to-l from-transparent to-slate-700"></div>
  </div>
);

/**
 * Register a new primitive component
 * Use this to add custom primitives without modifying the core registry
 */
export function registerPrimitive(id: ComponentId, config: PrimitiveConfig) {
  PRIMITIVE_REGISTRY[id] = config;
}

/**
 * Get primitive configuration by ID
 */
export function getPrimitive(id: ComponentId): PrimitiveConfig | undefined {
  return PRIMITIVE_REGISTRY[id];
}
