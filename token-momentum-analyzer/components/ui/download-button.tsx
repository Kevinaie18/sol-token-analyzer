'use client';
import { Download } from 'lucide-react';
import { csvToBlob, timestampedFilename } from '@/lib/utils';
import { useCallback } from 'react';

interface DownloadButtonProps {
  data: Record<string, unknown>[];
  filename: string;
  label?: string;
}

export function DownloadButton({ data, filename, label = 'Download CSV' }: DownloadButtonProps) {
  const handleDownload = useCallback(() => {
    if (data.length === 0) return;

    const headers = Object.keys(data[0]);
    const rows = data.map((row) => headers.map((h) => String(row[h] ?? '')));
    const url = csvToBlob(headers, rows);
    const timestamped = timestampedFilename(filename);

    const link = document.createElement('a');
    link.href = url;
    link.download = timestamped;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [data, filename]);

  return (
    <button
      onClick={handleDownload}
      disabled={data.length === 0}
      className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    >
      <Download className="h-4 w-4" />
      {label}
    </button>
  );
}
