import { z } from 'zod';

export const AnalysisConfigSchema = z.object({
  tokenAddress: z.string().min(32, 'Token address must be at least 32 characters').max(64),
  totalSupply: z.number().positive('Total supply must be positive'),
  earlyThreshold: z.number().positive('Early threshold must be positive'),
  whaleThreshold: z.number().positive('Whale threshold must be positive'),
  solUsdPrice: z.number().positive('SOL/USD price must be positive'),
  currentTokenPrice: z.number().min(0, 'Token price cannot be negative'),
});

export const UploadFileSchema = z.object({
  filename: z.string().endsWith('.csv', 'Only CSV files are accepted'),
  size: z.number().max(50 * 1024 * 1024, 'File must be under 50MB'),
});

export type AnalysisConfigInput = z.infer<typeof AnalysisConfigSchema>;
