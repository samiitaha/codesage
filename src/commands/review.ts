import fs from 'node:fs';
import path from 'node:path';
import ora from 'ora';
import chalk from 'chalk';
import { sanitizeCode } from '../security/sanitizer.js';
import { registry } from '../providers/registry.js';
import { CircuitBreaker } from '../resilience/breaker.js';
import { renderReview } from '../reporter/renderer.js';
import { toSarif } from '../reporter/sarif.js';
import { ContentAddressableStore } from '../dag/store.js';
import { DependencyGraph } from '../dag/graph.js';

const breaker = new CircuitBreaker({ failureThreshold: 3, resetTimeoutMs: 25000 });
const store = new ContentAddressableStore();
const dag = new DependencyGraph();

export async function executeReview(filePath: string, options: { format?: string; provider?: string }): Promise<void> {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    console.error(chalk.red(`❌ File not found: ${filePath}`));
    process.exit(1);
  }

  const rawCode = fs.readFileSync(resolved, 'utf8');
  const spinner = ora({ text: `Analyzing ${path.basename(resolved)} with CodeSage AI...`, color: 'cyan' }).start();

  try {
    // 1. Sanitize & Protect against prompt injection
    const sanitizedRes = sanitizeCode(rawCode, path.basename(resolved));
    if (sanitizedRes.isErr()) {
      spinner.fail(chalk.red(`Security Alert: Prompt Injection attempt detected!`));
      console.error(chalk.yellow(`Pattern matched: ${sanitizedRes.error.pattern}`));
      process.exit(1);
    }

    // 2. Select Provider
    if (options.provider) {
      registry.use(options.provider);
    }
    const provider = registry.getActive();
    spinner.text = `Inspecting code with [${provider.name}:${provider.modelId}]...`;

    // 3. Execute through Circuit Breaker
    const reviewResult = await breaker.execute(async () => {
      return await provider.review({
        file: path.relative(process.cwd(), resolved),
        code: rawCode,
        sanitized: sanitizedRes.value
      });
    });

    if (reviewResult.isErr()) {
      spinner.fail(chalk.red(`Analysis failed: ${reviewResult.error.tag}`));
      if ('message' in reviewResult.error) {
        console.error(chalk.red(reviewResult.error.message));
      }
      process.exit(1);
    }

    const review = reviewResult.value;
    spinner.succeed(chalk.green(`Analysis complete for ${path.basename(resolved)}`));

    // 4. Cache & Object Store
    store.put(review);
    dag.updateFile(resolved, rawCode);
    dag.markAnalyzed(resolved);
    dag.persist();

    // 5. Output rendering
    if (options.format === 'sarif') {
      const sarif = toSarif([review]);
      console.log(JSON.stringify(sarif, null, 2));
    } else if (options.format === 'json') {
      console.log(JSON.stringify(review, null, 2));
    } else {
      renderReview(review);
    }
  } catch (e: any) {
    spinner.fail(chalk.red(`Fatal error during review execution: ${e?.message ?? e}`));
    process.exit(1);
  }
}
