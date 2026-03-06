'use client';
import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatCompact } from '@/lib/utils';
import type { AnalyzedTransaction } from '@/types';

interface MarketCapChartProps {
  data: AnalyzedTransaction[];
}

export default function MarketCapChart({ data }: MarketCapChartProps) {
  const chartData = useMemo(() => {
    if (data.length === 0) return [];
    const caps = data.map((tx) => tx.marketCap);
    const min = Math.min(...caps);
    const max = Math.max(...caps);
    const bucketCount = 10;
    const bucketSize = (max - min) / bucketCount || 1;

    const buckets = Array.from({ length: bucketCount }, (_, i) => ({
      range: `${formatCompact(min + i * bucketSize)}`,
      count: 0,
      from: min + i * bucketSize,
      to: min + (i + 1) * bucketSize,
    }));

    for (const cap of caps) {
      const idx = Math.min(Math.floor((cap - min) / bucketSize), bucketCount - 1);
      buckets[idx].count++;
    }

    return buckets;
  }, [data]);

  if (chartData.length === 0) {
    return <p className="text-sm text-gray-500 text-center py-8">No data available</p>;
  }

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="range" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            formatter={((value: number) => [value, 'Transactions']) as any}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            labelFormatter={((_label: string, payload: Array<{ payload: { from: number; to: number } }>) => {
              if (payload?.[0]?.payload) {
                return `${formatCompact(payload[0].payload.from)} - ${formatCompact(payload[0].payload.to)}`;
              }
              return _label;
            }) as any}
          />
          <Bar dataKey="count" fill="#FF6B6B" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
