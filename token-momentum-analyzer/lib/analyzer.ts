import type {
  ParsedTransaction, AnalyzedTransaction, EarlyEntry, WhaleWallet, WalletPnL, AnalysisResults, AnalysisSummary, AnalysisConfig,
} from '@/types';
import { safeDivide, median } from '@/lib/utils';

const SOL_ADDRESS = 'So11111111111111111111111111111111111111112';

/** Filter buy-side transactions where token2 matches the target token */
export function filterBuyTransactions(txs: ParsedTransaction[], tokenAddress: string): ParsedTransaction[] {
  return txs.filter((tx) => tx.token2 === tokenAddress);
}

/** Filter sell-side transactions where token1 matches the target token */
export function filterSellTransactions(txs: ParsedTransaction[], tokenAddress: string): ParsedTransaction[] {
  return txs.filter((tx) => tx.token1 === tokenAddress);
}

/** Calculate price, market cap, SOL amount, early flag for each buy tx */
export function analyzeBuyTransactions(
  buyTxs: ParsedTransaction[],
  totalSupply: number,
  earlyThreshold: number
): AnalyzedTransaction[] {
  return buyTxs.map((tx) => {
    const adjustedTokenAmount = tx.tokenDecimals2 > 0 ? tx.amount2 / Math.pow(10, tx.tokenDecimals2) : tx.amount2;
    const price = safeDivide(tx.value, adjustedTokenAmount) ?? 0;
    const marketCap = price * totalSupply;
    const isSolToken1 = tx.token1 === SOL_ADDRESS;
    const solAmount = isSolToken1 && tx.tokenDecimals1 > 0
      ? tx.amount1 / Math.pow(10, tx.tokenDecimals1)
      : 0;

    return {
      ...tx,
      adjustedTokenAmount,
      price,
      marketCap,
      earlyFlag: marketCap < earlyThreshold,
      solAmount,
    };
  });
}

/** Aggregate early entry wallets */
export function computeEarlyEntries(analyzedTxs: AnalyzedTransaction[]): EarlyEntry[] {
  const earlyTxs = analyzedTxs.filter((tx) => tx.earlyFlag);
  const walletMap = new Map<string, { txs: AnalyzedTransaction[] }>();

  for (const tx of earlyTxs) {
    const existing = walletMap.get(tx.from);
    if (existing) existing.txs.push(tx);
    else walletMap.set(tx.from, { txs: [tx] });
  }

  return Array.from(walletMap.entries()).map(([wallet, { txs }]) => {
    const totalSolValue = txs.reduce((sum, tx) => sum + tx.solAmount, 0);
    const totalUsdValue = txs.reduce((sum, tx) => sum + tx.value, 0);
    const weightedCap = totalUsdValue > 0
      ? txs.reduce((sum, tx) => sum + tx.marketCap * tx.value, 0) / totalUsdValue
      : txs.reduce((sum, tx) => sum + tx.marketCap, 0) / txs.length;

    return {
      wallet,
      totalSolValue: Math.round(totalSolValue * 100) / 100,
      firstTxTime: txs.reduce((min, tx) => tx.humanTime < min ? tx.humanTime : min, txs[0].humanTime),
      avgEntryCapWeighted: Math.round(weightedCap * 100) / 100,
      txCount: txs.length,
    };
  });
}

/** Aggregate whale wallets */
export function computeWhaleWallets(analyzedTxs: AnalyzedTransaction[], whaleThreshold: number): WhaleWallet[] {
  const walletMap = new Map<string, AnalyzedTransaction[]>();

  for (const tx of analyzedTxs) {
    const existing = walletMap.get(tx.from);
    if (existing) existing.push(tx);
    else walletMap.set(tx.from, [tx]);
  }

  return Array.from(walletMap.entries())
    .map(([wallet, txs]) => {
      const totalUsdValue = txs.reduce((sum, tx) => sum + tx.value, 0);
      const totalSolValue = txs.reduce((sum, tx) => sum + tx.solAmount, 0);
      const weightedCap = totalUsdValue > 0
        ? txs.reduce((sum, tx) => sum + tx.marketCap * tx.value, 0) / totalUsdValue
        : txs.reduce((sum, tx) => sum + tx.marketCap, 0) / txs.length;

      return {
        wallet,
        totalSolValue: Math.round(totalSolValue * 100) / 100,
        totalUsdValue,
        firstEntryTime: txs.reduce((min, tx) => tx.humanTime < min ? tx.humanTime : min, txs[0].humanTime),
        avgMarketCapWeighted: Math.round(weightedCap * 100) / 100,
        txCount: txs.length,
      };
    })
    .filter((w) => w.totalUsdValue > whaleThreshold)
    .map(({ totalUsdValue: _, ...rest }) => rest);
}

/** Compute P&L per wallet */
export function computePnL(
  allTxs: ParsedTransaction[],
  tokenAddress: string,
  currentTokenPrice: number | null,
  solUsdPrice: number
): WalletPnL[] {
  const buyTxs = allTxs.filter((tx) => tx.token2 === tokenAddress);
  const sellTxs = allTxs.filter((tx) => tx.token1 === tokenAddress);

  const allWallets = new Set<string>();
  buyTxs.forEach((tx) => allWallets.add(tx.from));
  sellTxs.forEach((tx) => allWallets.add(tx.from));

  return Array.from(allWallets).map((wallet) => {
    const walletBuys = buyTxs.filter((tx) => tx.from === wallet);
    const walletSells = sellTxs.filter((tx) => tx.from === wallet);

    const totalBought = walletBuys.reduce((sum, tx) => {
      const adj = tx.tokenDecimals2 > 0 ? tx.amount2 / Math.pow(10, tx.tokenDecimals2) : tx.amount2;
      return sum + adj;
    }, 0);
    const totalBuyValue = walletBuys.reduce((sum, tx) => sum + tx.value, 0);
    const avgBuyPrice = safeDivide(totalBuyValue, totalBought) ?? 0;

    const totalSold = walletSells.reduce((sum, tx) => {
      const adj = tx.tokenDecimals1 > 0 ? tx.amount1 / Math.pow(10, tx.tokenDecimals1) : tx.amount1;
      return sum + adj;
    }, 0);
    const totalSellValue = walletSells.reduce((sum, tx) => sum + tx.value, 0);
    const avgSellPrice = safeDivide(totalSellValue, totalSold) ?? 0;

    const tokensTraded = Math.min(totalBought, totalSold);
    const realizedPnlUsd = tokensTraded > 0 ? tokensTraded * (avgSellPrice - avgBuyPrice) : 0;

    const remainingTokens = totalBought - totalSold;
    const unrealizedPnlUsd = remainingTokens > 0 && currentTokenPrice && avgBuyPrice > 0
      ? remainingTokens * (currentTokenPrice - avgBuyPrice)
      : 0;

    const totalPnlUsd = realizedPnlUsd + unrealizedPnlUsd;
    const roiPercentage = totalBuyValue > 0 ? (totalPnlUsd / totalBuyValue) * 100 : 0;

    return {
      wallet,
      totalBought: Math.round(totalBought * 1e6) / 1e6,
      totalSold: Math.round(totalSold * 1e6) / 1e6,
      remainingTokens: Math.round(remainingTokens * 1e6) / 1e6,
      avgBuyPriceUsd: Math.round(avgBuyPrice * 1e6) / 1e6,
      avgSellPriceUsd: Math.round(avgSellPrice * 1e6) / 1e6,
      totalBuyValueUsd: Math.round(totalBuyValue * 100) / 100,
      totalSellValueUsd: Math.round(totalSellValue * 100) / 100,
      realizedPnlUsd: Math.round(realizedPnlUsd * 100) / 100,
      unrealizedPnlUsd: Math.round(unrealizedPnlUsd * 100) / 100,
      totalPnlUsd: Math.round(totalPnlUsd * 100) / 100,
      realizedPnlSol: Math.round((realizedPnlUsd / solUsdPrice) * 1000) / 1000,
      unrealizedPnlSol: Math.round((unrealizedPnlUsd / solUsdPrice) * 1000) / 1000,
      totalPnlSol: Math.round((totalPnlUsd / solUsdPrice) * 1000) / 1000,
      roiPercentage: Math.round(roiPercentage * 100) / 100,
      isProfitable: totalPnlUsd > 0,
      hasPosition: remainingTokens > 0,
    };
  });
}

/** Compute summary metrics */
export function computeSummary(
  analyzedTxs: AnalyzedTransaction[],
  pnlResults: WalletPnL[]
): AnalysisSummary {
  const marketCaps = analyzedTxs.map((tx) => tx.marketCap);
  const values = analyzedTxs.map((tx) => tx.value);
  const wallets = new Set(analyzedTxs.map((tx) => tx.from));
  const totalVolume = values.reduce((s, v) => s + v, 0);
  const weightedAvgCap = totalVolume > 0
    ? analyzedTxs.reduce((s, tx) => s + tx.marketCap * tx.value, 0) / totalVolume
    : null;

  return {
    totalBuyTransactions: analyzedTxs.length,
    walletsWithActivity: pnlResults.length,
    profitableWallets: pnlResults.filter((w) => w.isProfitable).length,
    avgMarketCapWeighted: weightedAvgCap ? Math.round(weightedAvgCap) : null,
    totalUsdVolume: Math.round(totalVolume * 100) / 100,
    avgTxSize: analyzedTxs.length > 0 ? Math.round((totalVolume / analyzedTxs.length) * 100) / 100 : 0,
    uniqueWallets: wallets.size,
    minMarketCap: marketCaps.length > 0 ? Math.min(...marketCaps) : null,
    maxMarketCap: marketCaps.length > 0 ? Math.max(...marketCaps) : null,
    medianMarketCap: median(marketCaps),
  };
}

/** Main analysis entry point — runs all computations */
export function runFullAnalysis(
  parsedTxs: ParsedTransaction[],
  config: AnalysisConfig
): AnalysisResults {
  const buyTxs = filterBuyTransactions(parsedTxs, config.tokenAddress);
  const analyzedTxs = analyzeBuyTransactions(buyTxs, config.totalSupply, config.earlyThreshold);
  const earlyEntries = computeEarlyEntries(analyzedTxs);
  const whaleWallets = computeWhaleWallets(analyzedTxs, config.whaleThreshold);
  const pnlAnalysis = computePnL(
    parsedTxs,
    config.tokenAddress,
    config.currentTokenPrice > 0 ? config.currentTokenPrice : null,
    config.solUsdPrice
  );
  const summary = computeSummary(analyzedTxs, pnlAnalysis);

  return { parsedTransactions: analyzedTxs, earlyEntries, whaleWallets, pnlAnalysis, summary };
}
