import { NextRequest, NextResponse } from 'next/server';
import { parseCSV } from '@/lib/csv-parser';
import { runFullAnalysis } from '@/lib/analyzer';
import { AnalysisConfigSchema } from '@/lib/validation';
import { clientErrorMessage, logError } from '@/lib/errors';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const configRaw = formData.get('config') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      return NextResponse.json({ error: 'Only CSV files are accepted' }, { status: 400 });
    }

    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json({ error: 'File must be under 50MB' }, { status: 400 });
    }

    if (!configRaw) {
      return NextResponse.json({ error: 'Analysis configuration is required' }, { status: 400 });
    }

    const configParsed = AnalysisConfigSchema.safeParse(JSON.parse(configRaw));
    if (!configParsed.success) {
      return NextResponse.json(
        { error: `Invalid configuration: ${configParsed.error.issues.map((i) => i.message).join(', ')}` },
        { status: 400 }
      );
    }

    const content = await file.text();
    const { data: parsedTxs, delimiter, rawCount } = parseCSV(content);

    if (parsedTxs.length === 0) {
      return NextResponse.json({ error: 'No valid transactions found in CSV' }, { status: 400 });
    }

    const results = runFullAnalysis(parsedTxs, configParsed.data);

    return NextResponse.json({
      data: results,
      meta: { delimiter, rawCount, parsedCount: parsedTxs.length },
    });
  } catch (error) {
    logError('API /analyze', error);
    return NextResponse.json({ error: clientErrorMessage(error) }, { status: 500 });
  }
}
