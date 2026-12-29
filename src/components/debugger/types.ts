export type DebuggerLang = 'go' | 'python' | 'cpp' | 'java';

export interface HighlightToken {
  content: string;
  lightColor?: string;
  darkColor?: string;
  fontStyle?: number;
}

export interface LanguageSourceSpec {
  lang: DebuggerLang;
  filename: string;
  badge: string;
  code: string;
  breakpoints: number[];
  lineMap: Record<string, number>;
}

export interface HighlightedLanguageFile {
  lang: DebuggerLang;
  filename: string;
  badge: string;
  rawCode: string;
  lines: HighlightToken[][];
  breakpoints: number[];
  lineMap: Record<string, number>;
}

export type DebugStage = 'ENTRY' | 'INIT' | 'ITER' | 'PHASE1' | 'PHASE2' | 'RETURN';

export interface WatchVar {
  name: string;
  value: string;
  changed?: boolean;
  tone?: 'sky' | 'pink' | 'emerald' | 'neutral';
}

export interface DebuggerStep {
  stage: DebugStage;
  stageLabel: string;
  lineKey: string;
  inlay?: string;
  caption: string;
  vars: WatchVar[];
  returnValue?: string;
}
