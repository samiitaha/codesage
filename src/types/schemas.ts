import { z } from 'zod';

// ==========================================
// Branded Types for Compile-Time Safety
// ==========================================
declare const __brand: unique symbol;
export type Branded<T, B> = T & { readonly [__brand]: B };

export type FilePath = Branded<string, 'FilePath'>;
export type ContentHash = Branded<string, 'ContentHash'>;
export type ReviewScore = Branded<number, 'ReviewScore'>;

export const FilePath = (val: string): FilePath => {
  if (!val || val.trim().length === 0) throw new TypeError('FilePath cannot be empty');
  return val.trim() as FilePath;
};

export const ReviewScore = (val: number): ReviewScore => {
  if (val < 0 || val > 100) throw new RangeError(`ReviewScore must be between 0 and 100, received ${val}`);
  return val as ReviewScore;
};

// ==========================================
// Core Enums & Schemas
// ==========================================
export const SeveritySchema = z.enum(['critical', 'high', 'medium', 'low', 'info']);
export type Severity = z.infer<typeof SeveritySchema>;

export const CategorySchema = z.enum([
  'security',
  'performance',
  'bug',
  'style',
  'architecture',
  'maintainability',
  'reliability'
]);
export type Category = z.infer<typeof CategorySchema>;

export const IssueSchema = z.object({
  id: z.string().describe('Unique identifier for this finding'),
  line: z.number().int().positive().describe('Starting line number where issue occurs'),
  endLine: z.number().int().positive().optional().describe('Ending line number if multiline'),
  severity: SeveritySchema,
  category: CategorySchema,
  rule: z.string().min(1).describe('Rule or pattern name (e.g., OWASP-A01, no-unhandled-rejection)'),
  description: z.string().describe('Precise explanation of what is defective or risky'),
  patch: z.string().describe('Drop-in code replacement or fix snippet'),
  explanation: z.string().describe('Technical rationale for why this fix is necessary'),
  confidence: z.number().min(0).max(1).default(0.9).describe('Model confidence level between 0 and 1'),
  autofixable: z.boolean().default(true).describe('Whether this issue can be safely auto-patched')
});
export type Issue = z.infer<typeof IssueSchema>;

export const RefactorOpportunitySchema = z.object({
  pattern: z.string().describe('Design smell or pattern (e.g., God Method, Prop Drilling)'),
  suggestion: z.string().describe('Concrete refactoring advice'),
  complexity: z.enum(['trivial', 'moderate', 'major']),
  impact: z.enum(['low', 'medium', 'high'])
});
export type RefactorOpportunity = z.infer<typeof RefactorOpportunitySchema>;

export const CodeReviewSchema = z.object({
  file: z.string().describe('Relative path of the analyzed file'),
  language: z.string().describe('Programming language detected (e.g. typescript, python)'),
  overallScore: z.number().min(0).max(100).describe('Overall code quality score from 0 to 100'),
  securityScore: z.number().min(0).max(100).describe('Security posture score from 0 to 100'),
  performanceScore: z.number().min(0).max(100).describe('Runtime and resource efficiency score from 0 to 100'),
  maintainabilityScore: z.number().min(0).max(100).describe('Readability and clean code score from 0 to 100'),
  grade: z.enum(['A+', 'A', 'B', 'C', 'D', 'F']).describe('Academic grade assessment'),
  securityPosture: z.enum(['safe', 'low-risk', 'medium-risk', 'high-risk', 'critical']),
  summary: z.string().describe('High-level executive summary of code quality and health'),
  criticalPath: z.string().describe('The single highest-priority issue or fix requiring immediate attention'),
  issues: z.array(IssueSchema).default([]),
  refactorOpportunities: z.array(RefactorOpportunitySchema).default([]),
  dependenciesFlagged: z.array(z.string()).default([])
});
export type CodeReview = z.infer<typeof CodeReviewSchema>;

export const FixResultSchema = z.object({
  originalFile: z.string(),
  fixedCode: z.string(),
  changesMade: z.array(
    z.object({
      line: z.number(),
      description: z.string(),
      appliedPatch: z.string()
    })
  ),
  issuesResolved: z.number(),
  issuesRemaining: z.number()
});
export type FixResult = z.infer<typeof FixResultSchema>;

export const DecisionResultSchema = z.object({
  file: z.string(),
  hasSecurityRisk: z.number().min(0).max(1).describe('Calibrated probability 0.0 to 1.0 of security vulnerability'),
  isProductionReady: z.number().min(0).max(1).describe('Calibrated probability 0.0 to 1.0 of production readiness'),
  complexity: z.enum(['simple', 'moderate', 'complex', 'critical']),
  confidence: z.number().min(0).max(1),
  gatePassed: z.boolean()
});
export type DecisionResult = z.infer<typeof DecisionResultSchema>;

export interface ScanResult {
  file: string;
  review?: CodeReview;
  decision?: DecisionResult;
  fromCache: boolean;
  durationMs: number;
}
