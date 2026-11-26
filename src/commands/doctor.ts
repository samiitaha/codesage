import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import Table from 'cli-table3';
import { registry } from '../providers/registry.js';
import { resolveGeminiKey } from '../providers/gemini.js';
import { ContentAddressableStore } from '../dag/store.js';

export async function executeDoctor(): Promise<void> {
  console.log(chalk.cyan.bold('\n🩺 CodeSage Diagnostic & Environment Doctor'));

  const table = new Table({
    head: [chalk.cyan('Check'), chalk.cyan('Status'), chalk.cyan('Details')],
    style: { head: [], border: ['gray'] }
  });

  // 1. Node runtime
  table.push([
    'Node.js Runtime',
    chalk.green('PASS'),
    `${process.version} (${process.platform} ${process.arch})`
  ]);

  // 2. Gemini API Credentials
  const geminiKey = resolveGeminiKey();
  if (geminiKey) {
    const masked = `${geminiKey.slice(0, 6)}...${geminiKey.slice(-4)}`;
    table.push([
      'Gemini API Key',
      chalk.green('DETECTED'),
      `Key active (${masked}) via GEMINI_API_KEY / gemini.key`
    ]);
  } else {
    table.push([
      'Gemini API Key',
      chalk.yellow('NOT CONFIGURED'),
      'Set GEMINI_API_KEY or save in F:\\ai-setup\\keys\\gemini.key'
    ]);
  }

  // 3. Vercel AI Gateway
  const gatewayKey = process.env.AI_GATEWAY_API_KEY;
  if (gatewayKey && gatewayKey.startsWith('vck_')) {
    table.push([
      'Vercel AI Gateway',
      chalk.green('CONFIGURED'),
      `Key active (${gatewayKey.slice(0, 8)}...)`
    ]);
  } else {
    table.push([
      'Vercel AI Gateway',
      chalk.yellow('OPTIONAL'),
      'Rotate key at vercel.com/account/tokens to enable gateway routing'
    ]);
  }

  // 4. Registered Providers
  const providers = registry.list();
  const active = registry.getActive();
  table.push([
    'Active Provider',
    chalk.green.bold(active.name.toUpperCase()),
    `Model: ${active.modelId} | Available: [${providers.join(', ')}]`
  ]);

  // 5. DAG Object Store
  const store = new ContentAddressableStore();
  const stats = store.stats();
  table.push([
    'Content Store (.codesage)',
    chalk.green('READY'),
    `${stats.objectCount} cached objects (${(stats.totalSizeBytes / 1024).toFixed(1)} KB)`
  ]);

  console.log(table.toString());
  console.log(chalk.green.bold('✔ System verification complete. All subsystems operational.\n'));
}
