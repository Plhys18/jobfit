import { create } from 'zustand';
import type {
  AgentStep,
  FitAnalysisResult,
  TailoringResult,
  CoverLetterResult,
  LLMProvider,
} from '../types';

type AgentPhase = 'idle' | 'analyzing' | 'tailoring' | 'generating_letter' | 'complete' | 'error';

interface AgentState {
  phase: AgentPhase;
  steps: AgentStep[];
  fitResult: FitAnalysisResult | null;
  tailoringResult: TailoringResult | null;
  coverLetterResult: CoverLetterResult | null;
  selectedProvider: LLMProvider;
  error: string | null;

  setPhase: (phase: AgentPhase) => void;
  addStep: (step: AgentStep) => void;
  updateStep: (stepId: string, update: Partial<AgentStep>) => void;
  setFitResult: (result: FitAnalysisResult) => void;
  setTailoringResult: (result: TailoringResult) => void;
  setCoverLetterResult: (result: CoverLetterResult) => void;
  setProvider: (provider: LLMProvider) => void;
  setError: (error: string) => void;
  reset: () => void;
}

const initialState = {
  phase: 'idle' as AgentPhase,
  steps: [],
  fitResult: null,
  tailoringResult: null,
  coverLetterResult: null,
  selectedProvider: 'claude' as LLMProvider,
  error: null,
};

export const useAgentStore = create<AgentState>((set) => ({
  ...initialState,

  setPhase: (phase) => set({ phase }),

  addStep: (step) =>
    set((state) => ({ steps: [...state.steps, step] })),

  updateStep: (stepId, update) =>
    set((state) => ({
      steps: state.steps.map((s) =>
        s.id === stepId ? { ...s, ...update } : s
      ),
    })),

  setFitResult: (result) => set({ fitResult: result }),
  setTailoringResult: (result) => set({ tailoringResult: result }),
  setCoverLetterResult: (result) => set({ coverLetterResult: result }),
  setProvider: (provider) => set({ selectedProvider: provider }),
  setError: (error) => set({ error, phase: 'error' }),
  reset: () => set(initialState),
}));
