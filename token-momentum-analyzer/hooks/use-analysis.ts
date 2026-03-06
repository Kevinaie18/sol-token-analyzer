import { useMutation } from '@tanstack/react-query';
import type { AnalysisConfig, AnalysisResults } from '@/types';

interface AnalyzeResponse {
  data: AnalysisResults;
  meta: { delimiter: string; rawCount: number; parsedCount: number };
}

async function analyzeFile(file: File, config: AnalysisConfig): Promise<AnalyzeResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('config', JSON.stringify(config));

  const response = await fetch('/api/analyze', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(errorData.error || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export function useAnalysis() {
  return useMutation({
    mutationFn: ({ file, config }: { file: File; config: AnalysisConfig }) =>
      analyzeFile(file, config),
  });
}
