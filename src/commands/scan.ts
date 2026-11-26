import fs from 'node:fs';
import path from 'node:path';
import ora from 'ora';
import chalk from 'chalk';
import { DependencyGraph } from '../dag/graph.js';
import { ContentAddressableStore } from '../dag/store.js';
import { registry } from '../providers/registry.js';
import { sanitizeCode } from '../security/sanitizer.js';
import { renderScanSummary } from '../reporter/renderer.js';
import { toSarif } from '../reporter/sarif.js';
import { CodeReview, ScanResult } from '../types/schemas.js';

export async function executeScan(dirPath: string, options: { format?: string; provider?: string; all?: boolean }): Promise<void> {
  const root = path.resolve(dirPath);
  if (!fs.existsSync(root)) {
    console.error(chalk.red(`Directory not found: ${dirPath}`));
    process.exit(1);
  }

  if (options.provider) {
    registry.use(options.provider);
  }
  const provider = registry.getActive();
  const dag = new DependencyGraph();
  const store = new ContentAddressableStore();

  // Find all code files
  const files: string[] = [];
  function walk(current: string) {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const ent of entries) {
      if (ent.name === 'node_modules' || ent.name === '.git' || ent.name === 'dist' || ent.name === '.codesage') continue;
      const full = path.join(current, ent.name);
      if (ent.isDirectory()) {
        walk(full);
      } else if (/\.(ts|js|tsx|jsx|mjs|cjs)$/.test(ent.name) && !ent.name.endsWith('.d.ts')) {
        files.push(full);
      }
    }
  }
  walk(root);

  console.log(chalk.cyan(`🔍 CodeSage DAG Scan starting across ${files.length} file(s)...`));
  const spinner = ora({ text: 'Evaluating dependency graph and cache...', color: 'cyan' }).start();

  const scanResults: ScanResult[] = [];
  const reviewsForSarif: CodeReview[] = [];

  for (const file of files) {
    const relFile = path.relative(process.cwd(), file);
    const content = fs.readFileSync(file, 'utf8');
    const start = Date.now();

    dag.updateFile(file, content);
    const isStale = options.all || dag.isStale(file);

    if (!isStale) {
      scanResults.push({
        file: relFile,
        fromCache: true,
        durationMs: Date.now() - start
      });
      continue;
    }

    spinner.text = `Analyzing [${provider.name}] ${relFile}...`;
    const sanitized = sanitizeCode(content, path.basename(file));
    if (sanitized.isErr()) {
      continue;
    }

    const decisionRes = await provider.decide({ file: relFile, code: content });
    const reviewRes = await provider.review({ file: relFile, code: content, sanitized: sanitized.value });

    if (reviewRes.isOk()) {
      store.put(reviewRes.value);
      dag.markAnalyzed(file);
      reviewsForSarif.push(reviewRes.value);
    }

    scanResults.push({
      file: relFile,
      decision: decisionRes.isOk() ? decisionRes.value : undefined,
      review: reviewRes.isOk() ? reviewRes.value : undefined,
      fromCache: false,
      durationMs: Date.now() - start
    });
  }

  dag.persist();
  spinner.succeed(chalk.green(`Scan completed over ${files.length} file(s)`));

  if (options.format === 'sarif') {
    console.log(JSON.stringify(toSarif(reviewsForSarif), null, 2));
  } else if (options.format === 'json') {
    console.log(JSON.stringify(scanResults, null, 2));
  } else {
    renderScanSummary(scanResults);
  }
}
