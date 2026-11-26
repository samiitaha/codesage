import path from 'node:path';
import chokidar from 'chokidar';
import chalk from 'chalk';
import { RequestCoalescer } from '../resilience/coalescer.js';
import { executeReview } from './review.js';

export function executeWatch(targetDir: string, options: { provider?: string }): void {
  const root = path.resolve(targetDir);
  console.log(chalk.cyan.bold(`👁️  CodeSage Continuous Watch Mode Activated`));
  console.log(chalk.gray(`Watching: ${root}\nChanges trigger instant debounced re-analysis...\n`));

  const coalescer = new RequestCoalescer(800, 2);

  coalescer.setHandler(async (file: string) => {
    console.log(chalk.yellow(`\n⚡ File modified: ${path.relative(process.cwd(), file)}`));
    await executeReview(file, { provider: options.provider });
  });

  const watcher = chokidar.watch(root, {
    ignored: [/node_modules/, /\.git/, /dist/, /\.codesage/],
    persistent: true,
    ignoreInitial: true
  });

  watcher.on('change', (filePath) => {
    if (/\.(ts|js|tsx|jsx)$/.test(filePath) && !filePath.endsWith('.d.ts')) {
      coalescer.schedule(filePath);
    }
  });

  process.on('SIGINT', () => {
    console.log(chalk.gray('\nStopping watch mode...'));
    coalescer.cancelAll();
    watcher.close();
    process.exit(0);
  });
}
