'use client';
import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatUsd } from '@/lib/utils';
import type { AnalyzedTransaction } from '@/types';

interface VolumeTimelineProps {
  data: AnalyzedTransaction[];
}

export default function VolumeTimeline({ data }: VolumeTimelineProps) {
  const chartData = useMemo(() => {
    if (data.length === 0) return [];
    const dayMap = new Map<string, number>();

    for (const tx of data) {
      const day = tx.humanTime?.slice(0, 10) || 'Unknown';
      dayMap.set(day, (dayMap.get(day) || 0) + tx.value);
    }

    return Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, volume]) => ({ date, volume: Math.round(volume * 100) / 100 }));
  }, [data]);

  if (chartData.length === 0) {
    return <p className="text-sm text-gray-500 text-center py-8">No data available</p>;
  }

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} />
          <Tooltip
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            formatter={((value: number) => [formatUsd(value), 'Volume']) as any}
          />
          <defs>
            <linearGradient id="volumeGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#FF6B6B" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#FF6B6B" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="volume" stroke="#FF6B6B" fill="url(#volumeGradient)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
