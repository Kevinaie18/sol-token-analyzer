import { create } from 'zustand';
import type { AnalysisConfig, AnalysisResults, UploadStatus } from '@/types';

interface AnalysisState {
  // Config
  config: AnalysisConfig;
  setConfig: (config: Partial<AnalysisConfig>) => void;

  // File
  file: File | null;
  setFile: (file: File | null) => void;

  // Results
  results: AnalysisResults | null;
  setResults: (results: AnalysisResults | null) => void;

  // Status
  status: UploadStatus;
  setStatus: (status: UploadStatus) => void;

  // Active tab
  activeTab: string;
  setActiveTab: (tab: string) => void;

  // P&L filters
  pnlFilter: 'all' | 'profitable' | 'loss';
  setPnlFilter: (filter: 'all' | 'profitable' | 'loss') => void;
  pnlSortBy: string;
  setPnlSortBy: (field: string) => void;
  pnlSortOrder: 'asc' | 'desc';
  setPnlSortOrder: (order: 'asc' | 'desc') => void;
  walletSearch: string;
  setWalletSearch: (search: string) => void;

  // Reset
  reset: () => void;
}

const defaultConfig: AnalysisConfig = {
  tokenAddress: '',
  totalSupply: 1000000,
  earlyThreshold: 100000,
  whaleThreshold: 10000,
  solUsdPrice: 100,
  currentTokenPrice: 0,
};

export const useAnalysisStore = create<AnalysisState>((set) => ({
  config: defaultConfig,
  setConfig: (partial) => set((state) => ({ config: { ...state.config, ...partial } })),

  file: null,
  setFile: (file) => set({ file }),

  results: null,
  setResults: (results) => set({ results }),

  status: 'idle',
  setStatus: (status) => set({ status }),

  activeTab: 'transactions',
  setActiveTab: (activeTab) => set({ activeTab }),

  pnlFilter: 'all',
  setPnlFilter: (pnlFilter) => set({ pnlFilter }),
  pnlSortBy: 'totalPnlSol',
  setPnlSortBy: (pnlSortBy) => set({ pnlSortBy }),
  pnlSortOrder: 'desc',
  setPnlSortOrder: (pnlSortOrder) => set({ pnlSortOrder }),
  walletSearch: '',
  setWalletSearch: (walletSearch) => set({ walletSearch }),

  reset: () => set({
    config: defaultConfig,
    file: null,
    results: null,
    status: 'idle',
    activeTab: 'transactions',
    pnlFilter: 'all',
    pnlSortBy: 'totalPnlSol',
    pnlSortOrder: 'desc',
    walletSearch: '',
  }),
}));
