import { generateText, generateObject, streamText } from 'ai';
import { gateway } from '@ai-sdk/gateway';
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

export class GatewayProvider implements ModelProvider {
  readonly name = 'vercel-gateway';
  readonly modelId: string;

  constructor(modelId = 'google/gemini-2.5-flash-lite') {
    this.modelId = process.env.AI_GATEWAY_MODEL ?? modelId;
  }

  async review(input: ReviewInput): Promise<Result<CodeReview>> {
    try {
      const { object } = await generateObject({
        model: gateway(this.modelId),
        schema: CodeReviewSchema,
        prompt: `Conduct a rigorous code review of the following sanitized source file (${input.file}):\n${input.sanitized}`
      });
      return ok(object);
    } catch (e: any) {
      return err(Errors.model(`AI Gateway review failed: ${e?.message ?? e}`));
    }
  }

  async streamChat(input: ChatInput, onToken: (chunk: string) => void): Promise<Result<string>> {
    try {
      const result = streamText({
        model: gateway(this.modelId),
        prompt: `File context: ${input.file}\n\`\`\`\n${input.code}\n\`\`\`\nUser query: ${input.prompt}`
      });

      let fullText = '';
      for await (const delta of result.textStream) {
        fullText += delta;
        onToken(delta);
      }
      return ok(fullText);
    } catch (e: any) {
      return err(Errors.model(`AI Gateway chat stream failed: ${e?.message ?? e}`));
    }
  }

  async decide(input: DecisionInput): Promise<Result<DecisionResult>> {
    try {
      const { object } = await generateObject({
        model: gateway(this.modelId),
        schema: DecisionResultSchema,
        prompt: `Analyze the following file for production readiness and security gates:\nFile: ${input.file}\n\`\`\`\n${input.code}\n\`\`\``
      });
      return ok(object);
    } catch (e: any) {
      return err(Errors.model(`AI Gateway decision failed: ${e?.message ?? e}`));
    }
  }

  async fix(input: FixInput, review: CodeReview): Promise<Result<FixResult>> {
    try {
      const { object } = await generateObject({
        model: gateway(this.modelId),
        schema: FixResultSchema,
        prompt: `Refactor and fix this code based on review issues:\nFile: ${input.file}\nIssues: ${JSON.stringify(review.issues)}\n\`\`\`\n${input.code}\n\`\`\``
      });
      return ok(object);
    } catch (e: any) {
      return err(Errors.model(`AI Gateway fix generation failed: ${e?.message ?? e}`));
    }
  }
}
