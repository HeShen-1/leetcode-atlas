import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';
import type { FlagshipStepContent } from '../../data/flagships';
import type { SlidingWindowStageProps } from '../../components/flagships/engines/SlidingWindowStage';
import type { HashLookupStageProps } from '../../components/flagships/engines/HashLookupStage';
import type { StackEngineStageProps } from '../../components/flagships/engines/StackEngineStage';
import type { MonotonicStackStageProps } from '../../components/flagships/engines/MonotonicStackStage';
import type { BinarySearchStageProps } from '../../components/flagships/engines/BinarySearchStage';
import type { SequenceDP2DStageProps } from '../../components/flagships/engines/SequenceDP2DStage';
import type { GraphComponentStageProps } from '../../components/flagships/engines/GraphComponentStage';
import type { DagTopoStageProps } from '../../components/flagships/engines/DagTopoStage';
import type { MathStateStageProps } from '../../components/flagships/engines/MathStateStage';
import type { TreeHeapStageProps } from '../../components/flagships/engines/TreeHeapStage';

export type V2EngineKind =
  | 'array-linear'
  | 'hash-lookup'
  | 'sliding-window'
  | 'stack'
  | 'monotonic-stack'
  | 'binary-search'
  | 'grid-2d'
  | 'dp-2d'
  | 'interval-game'
  | 'graph-dsu'
  | 'dag-topo'
  | 'tree-heap'
  | 'math-state';

export type V2VisualPayload =
  | { engine: 'sliding-window'; props: Omit<SlidingWindowStageProps, 'id'> }
  | { engine: 'hash-lookup'; props: HashLookupStageProps }
  | { engine: 'stack'; props: StackEngineStageProps }
  | { engine: 'monotonic-stack'; props: Omit<MonotonicStackStageProps, 'id'> }
  | { engine: 'binary-search'; props: BinarySearchStageProps }
  | { engine: 'dp-2d'; props: SequenceDP2DStageProps }
  | { engine: 'graph-dsu'; props: GraphComponentStageProps }
  | { engine: 'dag-topo'; props: Omit<DagTopoStageProps, 'id'> }
  | { engine: 'tree-heap'; props: Omit<TreeHeapStageProps, 'id'> }
  | { engine: 'math-state' | 'array-linear' | 'grid-2d' | 'interval-game'; props: MathStateStageProps };

export interface V2InputField {
  key: string;
  label: string;
  widthClass?: string;
  placeholder?: string;
  maxLength?: number;
}

export interface V2Preset {
  id: string;
  label: string;
  inputs: Record<string, string>;
  expectedReturn: string;
}

export interface V2TraceFrame {
  debug: DebuggerStep;
  visual: V2VisualPayload | null;
  legend?: { label: string; tone: 'sky' | 'pink' | 'emerald' }[];
  badges?: { label: string; value: string; tone?: 'sky' | 'pink' | 'emerald' | 'neutral' }[];
}

export interface V2ProblemSpec {
  id: number;
  archetype: string;
  triggerCue: string;
  summary: string;
  timeTex: string;
  spaceTex: string;
  ladder: [FlagshipStepContent, FlagshipStepContent, FlagshipStepContent];
  pitfalls: { label: string; detail: string }[];
  statement: {
    description: string[];
    examples: { input: string; output: string; explanation?: string }[];
    constraints: string[];
  };
  engine: V2EngineKind;
  inputFields: V2InputField[];
  presets: V2Preset[];
  invalidMessage: string;
  codeSpecs: LanguageSourceSpec[];
  generateTrace: (inputs: Record<string, string>) => V2TraceFrame[];
}
