import Papa from 'papaparse';
import type { RawTransaction, ParsedTransaction } from '@/types';

/** Detect delimiter (comma or semicolon) */
function detectDelimiter(content: string): string {
  const semicolons = (content.match(/;/g) || []).length;
  const commas = (content.match(/,/g) || []).length;
  return semicolons > commas ? ';' : ',';
}

/** Parse raw CSV string into typed transactions */
export function parseCSV(content: string): { data: ParsedTransaction[]; delimiter: string; rawCount: number } {
  const delimiter = detectDelimiter(content);

  const result = Papa.parse<RawTransaction>(content, {
    header: true,
    delimiter,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });

  const rawCount = result.data.length;

  const parsed: ParsedTransaction[] = result.data
    .filter((row) => row.Token2 && row.Value && (row.Amount2 || row.Amount1))
    .map((row) => ({
      signature: row.Signature?.trim() || '',
      blockTime: parseInt(row['Block Time'] || '0', 10),
      humanTime: row['Human Time']?.trim() || '',
      action: row.Action?.trim() || '',
      from: row.From?.trim() || '',
      token1: row.Token1?.trim() || '',
      amount1: parseFloat(row.Amount1 || '0'),
      tokenDecimals1: parseInt(row.TokenDecimals1 || '0', 10),
      token2: row.Token2?.trim() || '',
      amount2: parseFloat(row.Amount2 || '0'),
      tokenDecimals2: parseInt(row.TokenDecimals2 || '0', 10),
      value: parseFloat(String(row.Value || '0').replace(/,/g, '').replace(/\$/g, '')),
      platforms: row.Platforms?.trim() || '',
      sources: row.Sources?.trim() || '',
    }))
    .filter((row) => !isNaN(row.value) && row.value > 0);

  return { data: parsed, delimiter, rawCount };
}
