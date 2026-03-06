'use client';
import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { truncateAddress, formatSol } from '@/lib/utils';
import type { WalletPnL } from '@/types';

interface PnlDistributionProps {
  data: WalletPnL[];
}

export default function PnlDistribution({ data }: PnlDistributionProps) {
  const chartData = useMemo(() => {
    if (data.length === 0) return [];
    const sorted = [...data].sort((a, b) => b.totalPnlSol - a.totalPnlSol);
    const top10 = sorted.slice(0, 10);
    const bottom10 = sorted.slice(-10).reverse();

    const combined = [...top10];
    for (const item of bottom10) {
      if (!combined.find((c) => c.wallet === item.wallet)) {
        combined.push(item);
      }
    }

    return combined.map((w) => ({
      wallet: truncateAddress(w.wallet),
      fullWallet: w.wallet,
      pnl: w.totalPnlSol,
      roi: w.roiPercentage,
    }));
  }, [data]);

  if (chartData.length === 0) {
    return <p className="text-sm text-gray-500 text-center py-8">No P&L data available</p>;
  }

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="wallet" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            formatter={((value: number) => [formatSol(value, 3), 'P&L']) as any}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            labelFormatter={((_: string, payload: Array<{ payload: { fullWallet: string; roi: number } }>) => {
              if (payload?.[0]?.payload) {
                return `${payload[0].payload.fullWallet} (ROI: ${payload[0].payload.roi.toFixed(1)}%)`;
              }
              return '';
            }) as any}
          />
          <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={index} fill={entry.pnl >= 0 ? '#22c55e' : '#ef4444'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
