'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { toast } from 'sonner';
import { type ColumnDef } from '@tanstack/react-table';
import { TrendingUp, Wallet, Target, BarChart3 } from 'lucide-react';

const MarketCapChart = dynamic(() => import('@/components/charts/market-cap-chart'), { ssr: false });
const VolumeTimeline = dynamic(() => import('@/components/charts/volume-timeline'), { ssr: false });
const PnlDistribution = dynamic(() => import('@/components/charts/pnl-distribution'), { ssr: false });

import { useAnalysisStore } from '@/stores/analysis-store';
import { useAnalysis } from '@/hooks/use-analysis';
import { AnalysisConfigForm } from '@/components/sidebar/analysis-config';
import { FileUpload } from '@/components/sidebar/file-upload';
import { KpiCard } from '@/components/ui/kpi-card';
import { Alert } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { DataTable } from '@/components/ui/data-table';
import { DownloadButton } from '@/components/ui/download-button';
import { Tabs } from '@/components/ui/tabs';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { formatUsd, formatSol, formatCompact, formatPercent, truncateAddress, percentile } from '@/lib/utils';
import type { AnalyzedTransaction, EarlyEntry, WhaleWallet, WalletPnL } from '@/types';

const TABS = [
  { id: 'transactions', label: 'Parsed Transactions', icon: '📈' },
  { id: 'early', label: 'Early Entries', icon: '🎯' },
  { id: 'whales', label: 'Whale Wallets', icon: '🐋' },
  { id: 'pnl', label: 'P&L Analysis', icon: '💰' },
];

export default function Home() {
  const {
    config, setConfig,
    file, setFile,
    results, setResults,
    status, setStatus,
    activeTab, setActiveTab,
    pnlFilter, setPnlFilter,
    walletSearch, setWalletSearch,
  } = useAnalysisStore();

  const [showInstructions, setShowInstructions] = useState(false);
  const mutation = useAnalysis();

  const handleAnalyze = () => {
    if (!file) {
      toast.error('Please upload a CSV file first');
      return;
    }
    if (!config.tokenAddress || config.tokenAddress.length < 32) {
      toast.error('Please enter a valid token address (32+ characters)');
      return;
    }

    setStatus('analyzing');
    mutation.mutate(
      { file, config },
      {
        onSuccess: (response) => {
          setResults(response.data ?? null);
          setStatus('done');
          toast.success(`Analysis complete! ${response.meta.parsedCount} transactions parsed.`);
        },
        onError: (error) => {
          setStatus('error');
          toast.error(error.message);
        },
      }
    );
  };

  // Column definitions
  const txColumns = useMemo<ColumnDef<AnalyzedTransaction, unknown>[]>(
    () => [
      { accessorKey: 'signature', header: 'Signature', cell: ({ getValue }) => truncateAddress(getValue<string>(), 6) },
      { accessorKey: 'humanTime', header: 'Timestamp' },
      { accessorKey: 'value', header: 'Value ($)', cell: ({ getValue }) => formatUsd(getValue<number>()) },
      { accessorKey: 'adjustedTokenAmount', header: 'Token Amount', cell: ({ getValue }) => getValue<number>().toLocaleString() },
      { accessorKey: 'price', header: 'Price', cell: ({ getValue }) => `$${getValue<number>().toFixed(6)}` },
      { accessorKey: 'marketCap', header: 'Market Cap', cell: ({ getValue }) => formatCompact(getValue<number>()) },
      { accessorKey: 'from', header: 'Wallet', cell: ({ getValue }) => truncateAddress(getValue<string>()) },
      { accessorKey: 'earlyFlag', header: 'Early Entry', cell: ({ getValue }) => getValue<boolean>() ? '🟢 Yes' : '⚫ No' },
    ],
    []
  );

  const earlyColumns = useMemo<ColumnDef<EarlyEntry, unknown>[]>(
    () => [
      { accessorKey: 'wallet', header: 'Wallet', cell: ({ getValue }) => truncateAddress(getValue<string>()) },
      { accessorKey: 'totalSolValue', header: 'Total SOL Spent', cell: ({ getValue }) => formatSol(getValue<number>()) },
      { accessorKey: 'firstTxTime', header: 'First Entry Time' },
      { accessorKey: 'avgEntryCapWeighted', header: 'Avg Entry Cap (Weighted)', cell: ({ getValue }) => formatCompact(getValue<number>()) },
      { accessorKey: 'txCount', header: 'Tx Count' },
    ],
    []
  );

  const whaleColumns = useMemo<ColumnDef<WhaleWallet, unknown>[]>(
    () => [
      { accessorKey: 'wallet', header: 'Wallet', cell: ({ getValue }) => truncateAddress(getValue<string>()) },
      { accessorKey: 'totalSolValue', header: 'Total SOL Spent', cell: ({ getValue }) => formatSol(getValue<number>()) },
      { accessorKey: 'firstEntryTime', header: 'First Entry Time' },
      { accessorKey: 'avgMarketCapWeighted', header: 'Avg Market Cap (Weighted)', cell: ({ getValue }) => formatCompact(getValue<number>()) },
      { accessorKey: 'txCount', header: 'Tx Count' },
    ],
    []
  );

  const pnlColumns = useMemo<ColumnDef<WalletPnL, unknown>[]>(
    () => [
      { accessorKey: 'wallet', header: 'Wallet', cell: ({ getValue }) => truncateAddress(getValue<string>()) },
      { accessorKey: 'totalBuyValueUsd', header: 'Total Buy ($)', cell: ({ getValue }) => formatUsd(getValue<number>()) },
      { accessorKey: 'totalSellValueUsd', header: 'Total Sell ($)', cell: ({ getValue }) => formatUsd(getValue<number>()) },
      {
        accessorKey: 'realizedPnlSol',
        header: 'Realized P&L (SOL)',
        cell: ({ getValue }) => {
          const v = getValue<number>();
          return <span className={v > 0 ? 'text-green-600' : v < 0 ? 'text-red-600' : ''}>{formatSol(v, 3)}</span>;
        },
      },
      {
        accessorKey: 'unrealizedPnlSol',
        header: 'Unrealized P&L (SOL)',
        cell: ({ getValue }) => {
          const v = getValue<number>();
          return <span className={v > 0 ? 'text-green-600' : v < 0 ? 'text-red-600' : ''}>{formatSol(v, 3)}</span>;
        },
      },
      {
        accessorKey: 'totalPnlSol',
        header: 'Total P&L (SOL)',
        cell: ({ getValue }) => {
          const v = getValue<number>();
          return <span className={`font-semibold ${v > 0 ? 'text-green-600' : v < 0 ? 'text-red-600' : ''}`}>{formatSol(v, 3)}</span>;
        },
      },
      {
        accessorKey: 'roiPercentage',
        header: 'ROI %',
        cell: ({ getValue }) => {
          const v = getValue<number>();
          return <span className={v > 0 ? 'text-green-600' : v < 0 ? 'text-red-600' : ''}>{formatPercent(v)}</span>;
        },
      },
      { accessorKey: 'hasPosition', header: 'Has Position', cell: ({ getValue }) => getValue<boolean>() ? '🟢' : '⚫' },
    ],
    []
  );

  // Filtered P&L data
  const filteredPnl = useMemo(() => {
    if (!results) return [];
    let data = results.pnlAnalysis;
    if (pnlFilter === 'profitable') data = data.filter((w) => w.isProfitable);
    else if (pnlFilter === 'loss') data = data.filter((w) => !w.isProfitable);
    if (walletSearch) data = data.filter((w) => w.wallet.toLowerCase().includes(walletSearch.toLowerCase()));
    return data;
  }, [results, pnlFilter, walletSearch]);

  // Summary metrics
  const summary = results?.summary;

  // Market cap stats for Key Insights
  const marketCapStats = useMemo(() => {
    if (!results || results.parsedTransactions.length === 0) return null;
    const caps = results.parsedTransactions.map((tx) => tx.marketCap);
    return {
      min: Math.min(...caps),
      max: Math.max(...caps),
      median: summary?.medianMarketCap ?? null,
      p25: percentile(caps, 25),
      p75: percentile(caps, 75),
    };
  }, [results, summary]);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Token Momentum Analyzer</h1>
          <button
            onClick={() => setShowInstructions(!showInstructions)}
            className="text-sm text-primary hover:underline mt-1"
          >
            {showInstructions ? 'Hide instructions' : 'How to use this tool'}
          </button>
          {showInstructions && (
            <div className="mt-3 text-sm text-gray-600 bg-blue-50 p-4 rounded-lg">
              <ol className="list-decimal list-inside space-y-1">
                <li>Export your token transactions from Solscan as CSV</li>
                <li>Enter the token address and configure analysis parameters in the sidebar</li>
                <li>Upload the CSV file</li>
                <li>Click &quot;Analyze&quot; to process the data</li>
                <li>Explore results across 4 tabs: Transactions, Early Entries, Whales, P&amp;L</li>
              </ol>
            </div>
          )}
        </header>

        {/* Main layout */}
        <div className="flex flex-col lg:grid lg:grid-cols-[300px_1fr] min-h-[calc(100vh-80px)]">
          {/* Sidebar */}
          <aside className="bg-white border-r border-gray-200 p-4 space-y-6 lg:overflow-y-auto">
            <AnalysisConfigForm config={config} onConfigChange={setConfig} />
            <FileUpload onFileSelect={setFile} selectedFile={file} />

            <button
              onClick={handleAnalyze}
              disabled={status === 'analyzing' || !file}
              className="w-full rounded-md bg-primary px-4 py-3 text-white font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {status === 'analyzing' ? (
                <>
                  <Spinner size={18} className="text-white" />
                  Analyzing...
                </>
              ) : (
                'Analyze'
              )}
            </button>

            {status === 'error' && (
              <Alert variant="error">Analysis failed. Check your file and configuration.</Alert>
            )}
          </aside>

          {/* Main content */}
          <main className="p-6 overflow-x-hidden">
            {!results && status !== 'analyzing' && (
              <div className="flex flex-col items-center justify-center h-full text-center py-20">
                <BarChart3 className="h-16 w-16 text-gray-300 mb-4" />
                <p className="text-lg text-gray-500">Upload a CSV to begin analysis</p>
                <p className="text-sm text-gray-400 mt-2">Configure parameters in the sidebar, upload your Solscan export, and click Analyze</p>
              </div>
            )}

            {status === 'analyzing' && (
              <div className="flex flex-col items-center justify-center py-20">
                <Spinner size={48} />
                <p className="mt-4 text-gray-600">Analyzing transactions...</p>
              </div>
            )}

            {results && summary && (
              <>
                {/* KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <KpiCard
                    label="Total Buy Transactions"
                    value={summary.totalBuyTransactions.toLocaleString()}
                    icon={<TrendingUp className="h-5 w-5" />}
                  />
                  <KpiCard
                    label="Wallets with Activity"
                    value={summary.walletsWithActivity.toLocaleString()}
                    icon={<Wallet className="h-5 w-5" />}
                  />
                  <KpiCard
                    label="Profitable Wallets"
                    value={summary.profitableWallets.toLocaleString()}
                    icon={<Target className="h-5 w-5" />}
                  />
                  <KpiCard
                    label="Avg Market Cap (Weighted)"
                    value={summary.avgMarketCapWeighted ? formatCompact(summary.avgMarketCapWeighted) : 'N/A'}
                    icon={<BarChart3 className="h-5 w-5" />}
                  />
                </div>

                {/* Tabs */}
                <Tabs tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab} />

                <div className="mt-4">
                  {/* Parsed Transactions Tab */}
                  {activeTab === 'transactions' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <h2 className="text-lg font-semibold">Parsed Buy Transactions</h2>
                        <DownloadButton
                          data={results.parsedTransactions as unknown as Record<string, unknown>[]}
                          filename="parsed_transactions"
                        />
                      </div>
                      <DataTable columns={txColumns} data={results.parsedTransactions} />
                    </div>
                  )}

                  {/* Early Entries Tab */}
                  {activeTab === 'early' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <h2 className="text-lg font-semibold">Early Entry Wallets</h2>
                        <DownloadButton
                          data={results.earlyEntries as unknown as Record<string, unknown>[]}
                          filename="early_entries"
                        />
                      </div>
                      {results.earlyEntries.length === 0 ? (
                        <Alert variant="info">No early entries found below the threshold.</Alert>
                      ) : (
                        <DataTable columns={earlyColumns} data={results.earlyEntries} />
                      )}
                    </div>
                  )}

                  {/* Whale Wallets Tab */}
                  {activeTab === 'whales' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <h2 className="text-lg font-semibold">Whale Wallets</h2>
                        <DownloadButton
                          data={results.whaleWallets as unknown as Record<string, unknown>[]}
                          filename="whale_wallets"
                        />
                      </div>
                      {results.whaleWallets.length === 0 ? (
                        <Alert variant="info">No whale wallets found above the threshold.</Alert>
                      ) : (
                        <DataTable columns={whaleColumns} data={results.whaleWallets} />
                      )}
                    </div>
                  )}

                  {/* P&L Tab */}
                  {activeTab === 'pnl' && (
                    <div className="space-y-4">
                      {/* P&L Filters */}
                      <div className="flex flex-wrap gap-3 items-center">
                        <select
                          value={pnlFilter}
                          onChange={(e) => setPnlFilter(e.target.value as 'all' | 'profitable' | 'loss')}
                          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
                        >
                          <option value="all">All Wallets</option>
                          <option value="profitable">Profitable Only</option>
                          <option value="loss">Loss-making Only</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Search wallet..."
                          value={walletSearch}
                          onChange={(e) => setWalletSearch(e.target.value)}
                          className="rounded-md border border-gray-300 px-3 py-2 text-sm w-48"
                        />
                        <DownloadButton
                          data={filteredPnl as unknown as Record<string, unknown>[]}
                          filename="pnl_analysis"
                        />
                      </div>

                      {/* P&L KPI Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <KpiCard
                          label="Total P&L (SOL)"
                          value={formatSol(
                            filteredPnl.reduce((s, w) => s + w.totalPnlSol, 0),
                            3
                          )}
                        />
                        <KpiCard
                          label="Avg ROI"
                          value={formatPercent(
                            filteredPnl.length > 0
                              ? filteredPnl.reduce((s, w) => s + w.roiPercentage, 0) / filteredPnl.length
                              : 0
                          )}
                        />
                        <KpiCard
                          label="Realized P&L (SOL)"
                          value={formatSol(
                            filteredPnl.reduce((s, w) => s + w.realizedPnlSol, 0),
                            3
                          )}
                        />
                        <KpiCard
                          label="Unrealized P&L (SOL)"
                          value={formatSol(
                            filteredPnl.reduce((s, w) => s + w.unrealizedPnlSol, 0),
                            3
                          )}
                        />
                      </div>

                      <DataTable columns={pnlColumns} data={filteredPnl} />

                      {/* Top/Bottom performers */}
                      {filteredPnl.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                          <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                            <h4 className="font-semibold text-green-800 mb-2">Top 5 Performers</h4>
                            {[...filteredPnl]
                              .sort((a, b) => b.totalPnlSol - a.totalPnlSol)
                              .slice(0, 5)
                              .map((w) => (
                                <div key={w.wallet} className="flex justify-between text-sm py-1">
                                  <span className="text-green-700">{truncateAddress(w.wallet)}</span>
                                  <span className="font-medium text-green-800">{formatSol(w.totalPnlSol, 3)}</span>
                                </div>
                              ))}
                          </div>
                          <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                            <h4 className="font-semibold text-red-800 mb-2">Bottom 5 Performers</h4>
                            {[...filteredPnl]
                              .sort((a, b) => a.totalPnlSol - b.totalPnlSol)
                              .slice(0, 5)
                              .map((w) => (
                                <div key={w.wallet} className="flex justify-between text-sm py-1">
                                  <span className="text-red-700">{truncateAddress(w.wallet)}</span>
                                  <span className="font-medium text-red-800">{formatSol(w.totalPnlSol, 3)}</span>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}

                      {/* P&L Distribution Chart */}
                      <div className="bg-white p-4 rounded-lg border border-gray-200">
                        <h3 className="font-medium text-gray-700 mb-3">P&L Distribution (Top/Bottom Wallets)</h3>
                        <PnlDistribution data={filteredPnl} />
                      </div>
                    </div>
                  )}
                </div>

                {/* Key Insights */}
                <div className="mt-8 space-y-4">
                  <h2 className="text-lg font-semibold">Key Insights</h2>

                  {/* Charts */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-4 rounded-lg border border-gray-200">
                      <h3 className="font-medium text-gray-700 mb-3">Market Cap Distribution</h3>
                      <MarketCapChart data={results.parsedTransactions} />
                    </div>
                    <div className="bg-white p-4 rounded-lg border border-gray-200">
                      <h3 className="font-medium text-gray-700 mb-3">Volume Timeline</h3>
                      <VolumeTimeline data={results.parsedTransactions} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {marketCapStats && (
                      <div className="bg-white p-4 rounded-lg border border-gray-200">
                        <h3 className="font-medium text-gray-700 mb-3">Market Cap Distribution</h3>
                        <div className="space-y-2 text-sm text-gray-600">
                          <div className="flex justify-between">
                            <span>Min:</span>
                            <span className="font-medium">{formatCompact(marketCapStats.min)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>25th Percentile:</span>
                            <span className="font-medium">{marketCapStats.p25 !== null ? formatCompact(marketCapStats.p25) : 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Median:</span>
                            <span className="font-medium">{marketCapStats.median !== null ? formatCompact(marketCapStats.median) : 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>75th Percentile:</span>
                            <span className="font-medium">{marketCapStats.p75 !== null ? formatCompact(marketCapStats.p75) : 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Max:</span>
                            <span className="font-medium">{formatCompact(marketCapStats.max)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="bg-white p-4 rounded-lg border border-gray-200">
                      <h3 className="font-medium text-gray-700 mb-3">Transaction Volume</h3>
                      <div className="space-y-2 text-sm text-gray-600">
                        <div className="flex justify-between">
                          <span>Total USD Volume:</span>
                          <span className="font-medium">{formatUsd(summary.totalUsdVolume)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Avg Transaction Size:</span>
                          <span className="font-medium">{formatUsd(summary.avgTxSize)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Unique Wallets:</span>
                          <span className="font-medium">{summary.uniqueWallets}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Total Transactions:</span>
                          <span className="font-medium">{summary.totalBuyTransactions}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
