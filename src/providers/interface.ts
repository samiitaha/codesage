import { Result } from '../errors/types.js';
import { CodeReview, DecisionResult, FixResult } from '../types/schemas.js';

export interface ReviewInput {
  file: string;
  code: string;
  sanitized: string;
}

export interface ChatInput {
  file: string;
  code: string;
  prompt: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface DecisionInput {
  file: string;
  code: string;
}

export interface FixInput {
  file: string;
  code: string;
}

export interface ModelProvider {
  readonly name: string;
  readonly modelId: string;

  review(input: ReviewInput): Promise<Result<CodeReview>>;
  streamChat(input: ChatInput, onToken: (chunk: string) => void): Promise<Result<string>>;
  decide(input: DecisionInput): Promise<Result<DecisionResult>>;
  fix(input: FixInput, review: CodeReview): Promise<Result<FixResult>>;
}
