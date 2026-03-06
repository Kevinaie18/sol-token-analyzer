'use client';
import type { AnalysisConfig } from '@/types';

interface AnalysisConfigProps {
  config: AnalysisConfig;
  onConfigChange: (config: Partial<AnalysisConfig>) => void;
}

export function AnalysisConfigForm({ config, onConfigChange }: AnalysisConfigProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Configuration</h3>

      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1">Token Address</label>
        <input
          type="text"
          value={config.tokenAddress}
          onChange={(e) => onConfigChange({ tokenAddress: e.target.value })}
          placeholder="Enter token mint address"
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1">Total Supply</label>
        <input
          type="number"
          value={config.totalSupply}
          onChange={(e) => onConfigChange({ totalSupply: parseFloat(e.target.value) || 0 })}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1">Early Entry Threshold ($)</label>
        <input
          type="number"
          value={config.earlyThreshold}
          onChange={(e) => onConfigChange({ earlyThreshold: parseFloat(e.target.value) || 0 })}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1">Whale Threshold ($)</label>
        <input
          type="number"
          value={config.whaleThreshold}
          onChange={(e) => onConfigChange({ whaleThreshold: parseFloat(e.target.value) || 0 })}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1">SOL/USD Price</label>
        <input
          type="number"
          value={config.solUsdPrice}
          onChange={(e) => onConfigChange({ solUsdPrice: parseFloat(e.target.value) || 0 })}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1">Current Token Price ($)</label>
        <input
          type="number"
          value={config.currentTokenPrice}
          onChange={(e) => onConfigChange({ currentTokenPrice: parseFloat(e.target.value) || 0 })}
          step="0.000001"
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
        />
      </div>
    </div>
  );
}
