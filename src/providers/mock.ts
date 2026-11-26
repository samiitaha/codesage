import { Result, ok } from '../errors/types.js';
import {
  CodeReview,
  DecisionResult,
  FixResult
} from '../types/schemas.js';
import { ModelProvider, ReviewInput, ChatInput, DecisionInput, FixInput } from './interface.js';

export class MockProvider implements ModelProvider {
  readonly name = 'mock';
  readonly modelId = 'codesage-mock-v1';

  async review(input: ReviewInput): Promise<Result<CodeReview>> {
    const isClean = !input.code.includes('eval') && !input.code.includes('password') && !input.code.includes('dangerously');
    const review: CodeReview = {
      file: input.file,
      language: input.file.endsWith('.py') ? 'python' : 'typescript',
      overallScore: isClean ? 94 : 58,
      securityScore: isClean ? 96 : 42,
      performanceScore: 88,
      maintainabilityScore: isClean ? 92 : 65,
      grade: isClean ? 'A' : 'D',
      securityPosture: isClean ? 'safe' : 'high-risk',
      summary: isClean
        ? 'Well-structured codebase following solid design boundaries and strong typing.'
        : 'Found potential security risks and fragile dynamic execution patterns.',
      criticalPath: isClean
        ? 'No blocking defects detected. Consider optimizing async pipeline.'
        : 'Eliminate direct dynamic evaluation / unsanitized input exposure immediately.',
      issues: isClean
        ? []
        : [
            {
              id: 'SEC-001',
              line: 12,
              endLine: 14,
              severity: 'critical',
              category: 'security',
              rule: 'no-eval-or-dangerous-execution',
              description: 'Direct code evaluation can lead to arbitrary code execution / injection.',
              patch: 'const result = safeParser(input);',
              explanation: 'Never pass untrusted user data to dynamic evaluation engines.',
              confidence: 0.98,
              autofixable: true
            },
            {
              id: 'PERF-002',
              line: 25,
              severity: 'medium',
              category: 'performance',
              rule: 'avoid-unbounded-synchronous-loops',
              description: 'Tight synchronous loop over collection blocks the event loop.',
              patch: 'for await (const item of streamBatch(items)) { ... }',
              explanation: 'Batch processing prevents thread starvation during heavy loads.',
              confidence: 0.88,
              autofixable: true
            }
          ],
      refactorOpportunities: [
        {
          pattern: 'Extract Guard Clause',
          suggestion: 'Invert nested if-statements to reduce cognitive cyclomatic complexity.',
          complexity: 'trivial',
          impact: 'medium'
        }
      ],
      dependenciesFlagged: []
    };
    return ok(review);
  }

  async streamChat(input: ChatInput, onToken: (chunk: string) => void): Promise<Result<string>> {
    const text = `Analyzing ${input.file} for request: "${input.prompt}"...\n\n` +
      `The file structure shows clear separation of concerns. ` +
      `To improve resilience, ensure all promises are bounded with cancellation tokens and timeouts.`;
    
    // Simulate streaming chunks
    for (const word of text.split(' ')) {
      onToken(word + ' ');
      await new Promise((r) => setTimeout(r, 20));
    }
    return ok(text);
  }

  async decide(input: DecisionInput): Promise<Result<DecisionResult>> {
    const hasVuln = input.code.includes('eval') || input.code.includes('dangerously');
    const res: DecisionResult = {
      file: input.file,
      hasSecurityRisk: hasVuln ? 0.85 : 0.05,
      isProductionReady: hasVuln ? 0.35 : 0.95,
      complexity: hasVuln ? 'complex' : 'simple',
      confidence: 0.92,
      gatePassed: !hasVuln
    };
    return ok(res);
  }

  async fix(input: FixInput, review: CodeReview): Promise<Result<FixResult>> {
    let patched = input.code;
    const changes: FixResult['changesMade'] = [];

    for (const issue of review.issues) {
      if (issue.patch) {
        changes.push({
          line: issue.line,
          description: `Resolved ${issue.rule}: ${issue.description}`,
          appliedPatch: issue.patch
        });
      }
    }

    // Add safe comment header
    patched = `// [CodeSage Auto-Fixed] - Resolved ${changes.length} issue(s)\n` + patched;

    return ok({
      originalFile: input.file,
      fixedCode: patched,
      changesMade: changes,
      issuesResolved: changes.length,
      issuesRemaining: 0
    });
  }
}
