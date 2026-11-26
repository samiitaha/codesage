import fs from 'node:fs';
import { GoogleGenAI } from '@google/genai';
import { Errors, Result, ok, err } from '../errors/types.js';
import {
  CodeReview,
  CodeReviewSchema,
  DecisionResult,
  DecisionResultSchema,
  FixResult,
  FixResultSchema
} from '../types/schemas.js';
import { ModelProvider, ReviewInput, ChatInput, DecisionInput, FixInput } from './interface.js';

export function resolveGeminiKey(): string | undefined {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return process.env.GEMINI_API_KEY.trim();
  }
  if (process.env.GOOGLE_API_KEY && process.env.GOOGLE_API_KEY.trim()) {
    return process.env.GOOGLE_API_KEY.trim();
  }
  const keyPath = 'F:\\ai-setup\\keys\\gemini.key';
  try {
    if (fs.existsSync(keyPath)) {
      const content = fs.readFileSync(keyPath, 'utf8').trim();
      if (content.length > 5) return content;
    }
  } catch {
    // ignore
  }
  return undefined;
}

export class GeminiProvider implements ModelProvider {
  readonly name = 'gemini';
  readonly modelId: string;
  private client: GoogleGenAI;
  private candidateModels: string[];

  constructor(apiKey?: string, modelId = 'gemini-3.5-flash') {
    const key = apiKey ?? resolveGeminiKey();
    if (!key) {
      throw new Error('No Gemini API key available in GEMINI_API_KEY, GOOGLE_API_KEY, or F:\\ai-setup\\keys\\gemini.key');
    }
    this.modelId = modelId;
    this.candidateModels = [modelId, 'gemini-3.5-flash-lite', 'gemini-3.6-flash'];
    this.client = new GoogleGenAI({ apiKey: key });
  }

  private async callWithFallback(fn: (model: string) => Promise<any>): Promise<any> {
    let lastError: any;
    for (const model of this.candidateModels) {
      try {
        return await fn(model);
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message ?? '');
        if (msg.includes('503') || msg.includes('high demand') || msg.includes('404') || msg.includes('NOT_FOUND') || msg.includes('429')) {
          continue;
        }
        throw err;
      }
    }
    throw lastError;
  }

  async review(input: ReviewInput): Promise<Result<CodeReview>> {
    try {
      const prompt = `You are CodeSage, a world-class principal code reviewer.
Analyze this code file: "${input.file}"

${input.sanitized}

Return ONLY valid JSON matching this exact structure:
{
  "file": "${input.file}",
  "language": "typescript",
  "overallScore": 85,
  "securityScore": 90,
  "performanceScore": 80,
  "maintainabilityScore": 85,
  "grade": "B",
  "securityPosture": "low-risk",
  "summary": "Executive summary of findings...",
  "criticalPath": "The highest priority action item...",
  "issues": [
    {
      "id": "SEC-001",
      "line": 10,
      "endLine": 12,
      "severity": "high",
      "category": "security",
      "rule": "explicit-rule-name",
      "description": "Clear explanation of the flaw",
      "patch": "// exact replacement code",
      "explanation": "Why this fix is required",
      "confidence": 0.95,
      "autofixable": true
    }
  ],
  "refactorOpportunities": [
    {
      "pattern": "Design Pattern or Smell",
      "suggestion": "How to refactor",
      "complexity": "moderate",
      "impact": "high"
    }
  ],
  "dependenciesFlagged": []
}

Severity must be one of: critical, high, medium, low, info.
Category must be one of: security, performance, bug, style, architecture, maintainability, reliability.
Grade must be one of: A+, A, B, C, D, F.
SecurityPosture must be one of: safe, low-risk, medium-risk, high-risk, critical.
Complexity must be one of: trivial, moderate, major.
Impact must be one of: low, medium, high.`;

      const response = await this.callWithFallback((model) =>
        this.client.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json'
          }
        })
      );

      const rawText = response.text?.trim() ?? '{}';
      const parsedJson = JSON.parse(rawText);
      if (!parsedJson.file) parsedJson.file = input.file;
      const validated = CodeReviewSchema.parse(parsedJson);
      return ok(validated);
    } catch (e: any) {
      if (e?.status === 429) return err(Errors.quota());
      return err(Errors.model(`Gemini review failed: ${e?.message ?? e}`));
    }
  }

  async streamChat(input: ChatInput, onToken: (chunk: string) => void): Promise<Result<string>> {
    try {
      const prompt = `Context file (${input.file}):\n\`\`\`\n${input.code}\n\`\`\`\n\nUser Question:\n${input.prompt}`;
      const responseStream = await this.client.models.generateContentStream({
        model: this.modelId,
        contents: prompt
      });

      let accumulated = '';
      for await (const chunk of responseStream) {
        const text = chunk.text ?? '';
        accumulated += text;
        onToken(text);
      }

      return ok(accumulated);
    } catch (e: any) {
      return err(Errors.model(`Gemini streaming chat failed: ${e?.message ?? e}`));
    }
  }

  async decide(input: DecisionInput): Promise<Result<DecisionResult>> {
    try {
      const prompt = `Analyze this code and evaluate binary quality and risk gates:
File: ${input.file}
Code:
\`\`\`
${input.code}
\`\`\`

Return strictly a JSON object:
{
  "file": "${input.file}",
  "hasSecurityRisk": 0.05,
  "isProductionReady": 0.95,
  "complexity": "simple",
  "confidence": 0.90,
  "gatePassed": true
}
Complexity must be: simple, moderate, complex, or critical.`;

      const response = await this.callWithFallback((model) =>
        this.client.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json'
          }
        })
      );

      const raw = JSON.parse(response.text ?? '{}');
      raw.file = input.file;
      if (typeof raw.gatePassed !== 'boolean') {
        raw.gatePassed = (raw.isProductionReady ?? 0.8) >= 0.7 && (raw.hasSecurityRisk ?? 0.1) <= 0.3;
      }
      const validated = DecisionResultSchema.parse(raw);
      return ok(validated);
    } catch (e: any) {
      return err(Errors.model(`Gemini decision failed: ${e?.message ?? e}`));
    }
  }

  async fix(input: FixInput, review: CodeReview): Promise<Result<FixResult>> {
    try {
      const prompt = `You are an automated code refactoring and patching engine.
Original file: ${input.file}
Code:
\`\`\`
${input.code}
\`\`\`

Identified Issues:
${JSON.stringify(review.issues, null, 2)}

Refactor and produce the entire corrected, clean, hardened version of this code.
Return strictly a JSON object:
{
  "originalFile": "${input.file}",
  "fixedCode": "...entire code string...",
  "changesMade": [
    {
      "line": 1,
      "description": "What was fixed",
      "appliedPatch": "Code snippet applied"
    }
  ],
  "issuesResolved": 1,
  "issuesRemaining": 0
}`;

      const response = await this.callWithFallback((model) =>
        this.client.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json'
          }
        })
      );

      const raw = JSON.parse(response.text ?? '{}');
      raw.originalFile = input.file;
      const validated = FixResultSchema.parse(raw);
      return ok(validated);
    } catch (e: any) {
      return err(Errors.model(`Gemini auto-fix failed: ${e?.message ?? e}`));
    }
  }
}
