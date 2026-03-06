// === Raw CSV Row from Solscan export ===
export interface RawTransaction {
  Signature: string;
  'Block Time': string;
  'Human Time': string;
  Action: string;
  From: string;
  Token1: string;
  Amount1: string;
  TokenDecimals1: string;
  Token2: string;
  Amount2: string;
  TokenDecimals2: string;
  Value: string;
  Platforms: string;
  Sources: string;
}

// === Cleaned/parsed transaction ===
export interface ParsedTransaction {
  signature: string;
  blockTime: number;
  humanTime: string;
  action: string;
  from: string;
  token1: string;
  amount1: number;
  tokenDecimals1: number;
  token2: string;
  amount2: number;
  tokenDecimals2: number;
  value: number;
  platforms: string;
  sources: string;
}

// === Analyzed buy transaction (with calculated fields) ===
export interface AnalyzedTransaction extends ParsedTransaction {
  adjustedTokenAmount: number;
  price: number;
  marketCap: number;
  earlyFlag: boolean;
  solAmount: number;
}

// === Early entry wallet summary ===
export interface EarlyEntry {
  wallet: string;
  totalSolValue: number;
  firstTxTime: string;
  avgEntryCapWeighted: number;
  txCount: number;
}

// === Whale wallet summary ===
export interface WhaleWallet {
  wallet: string;
  totalSolValue: number;
  firstEntryTime: string;
  avgMarketCapWeighted: number;
  txCount: number;
}

// === P&L analysis per wallet ===
export interface WalletPnL {
  wallet: string;
  totalBought: number;
  totalSold: number;
  remainingTokens: number;
  avgBuyPriceUsd: number;
  avgSellPriceUsd: number;
  totalBuyValueUsd: number;
  totalSellValueUsd: number;
  realizedPnlUsd: number;
  unrealizedPnlUsd: number;
  totalPnlUsd: number;
  realizedPnlSol: number;
  unrealizedPnlSol: number;
  totalPnlSol: number;
  roiPercentage: number;
  isProfitable: boolean;
  hasPosition: boolean;
}

// === Configuration from sidebar ===
export interface AnalysisConfig {
  tokenAddress: string;
  totalSupply: number;
  earlyThreshold: number;
  whaleThreshold: number;
  solUsdPrice: number;
  currentTokenPrice: number;
}

// === Analysis results (all tabs) ===
export interface AnalysisResults {
  parsedTransactions: AnalyzedTransaction[];
  earlyEntries: EarlyEntry[];
  whaleWallets: WhaleWallet[];
  pnlAnalysis: WalletPnL[];
  summary: AnalysisSummary;
}

// === Summary metrics for KPI cards ===
export interface AnalysisSummary {
  totalBuyTransactions: number;
  walletsWithActivity: number;
  profitableWallets: number;
  avgMarketCapWeighted: number | null;
  totalUsdVolume: number;
  avgTxSize: number;
  uniqueWallets: number;
  minMarketCap: number | null;
  maxMarketCap: number | null;
  medianMarketCap: number | null;
}

// === API response wrapper ===
export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

// === Upload state ===
export type UploadStatus = 'idle' | 'uploading' | 'parsing' | 'analyzing' | 'done' | 'error';
