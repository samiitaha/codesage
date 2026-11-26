#!/usr/bin/env node
import * as dotenv from 'dotenv';
import { Command } from 'commander';
import { renderBanner } from './src/reporter/renderer.js';
import { executeReview } from './src/commands/review.js';
import { executeScan } from './src/commands/scan.js';
import { executeFix } from './src/commands/fix.js';
import { executeChat } from './src/commands/chat.js';
import { executeWatch } from './src/commands/watch.js';
import { executeDoctor } from './src/commands/doctor.js';

// Load .env.local if present
dotenv.config({ path: '.env.local' });
dotenv.config();

const program = new Command();

program
  .name('codesage')
  .description('AI-Native Code Intelligence Platform powered by Gemini API')
  .version('1.0.0')
  .hook('preAction', () => {
    if (process.argv.slice(2)[0] !== 'doctor') {
      renderBanner();
    }
  });

program
  .command('review')
  .description('Perform deep structured code review with automated fix patches')
  .argument('<file>', 'Target file to review')
  .option('-f, --format <format>', 'Output format: terminal | json | sarif', 'terminal')
  .option('-p, --provider <provider>', 'AI Provider: gemini | vercel-gateway | mock')
  .action(async (file, opts) => {
    await executeReview(file, opts);
  });

program
  .command('scan')
  .description('Run batch DAG-aware quality gate analysis across directory')
  .argument('[dir]', 'Directory path to scan', '.')
  .option('-f, --format <format>', 'Output format: terminal | json | sarif', 'terminal')
  .option('-p, --provider <provider>', 'AI Provider: gemini | vercel-gateway | mock')
  .option('-a, --all', 'Force re-analysis of all files (bypass DAG cache)')
  .action(async (dir, opts) => {
    await executeScan(dir, opts);
  });

program
  .command('fix')
  .description('Auto-generate and write corrected code resolving all detected issues')
  .argument('<file>', 'File to fix')
  .option('-p, --provider <provider>', 'AI Provider: gemini | vercel-gateway | mock')
  .option('-i, --inplace', 'Overwrite original file directly instead of creating .fixed.ts')
  .action(async (file, opts) => {
    await executeFix(file, opts);
  });

program
  .command('chat')
  .description('Interactive streaming code assistant and tutoring session')
  .argument('<file>', 'Target context file')
  .option('-p, --provider <provider>', 'AI Provider: gemini | vercel-gateway | mock')
  .action(async (file, opts) => {
    await executeChat(file, opts);
  });

program
  .command('watch')
  .description('Real-time continuous watch mode with debounced DAG re-analysis')
  .argument('[dir]', 'Directory to watch', '.')
  .option('-p, --provider <provider>', 'AI Provider: gemini | vercel-gateway | mock')
  .action((dir, opts) => {
    executeWatch(dir, opts);
  });

program
  .command('doctor')
  .description('Run system, credentials, and DAG cache diagnostics')
  .action(async () => {
    await executeDoctor();
  });

program.parse(process.argv);
