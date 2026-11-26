import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import chalk from 'chalk';
import { registry } from '../providers/registry.js';

export async function executeChat(filePath: string, options: { provider?: string }): Promise<void> {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    console.error(chalk.red(`File not found: ${filePath}`));
    process.exit(1);
  }

  if (options.provider) {
    registry.use(options.provider);
  }
  const provider = registry.getActive();
  const rawCode = fs.readFileSync(resolved, 'utf8');
  const fileName = path.basename(resolved);

  console.log(chalk.cyan.bold(`💬 CodeSage Interactive Chat Session`));
  console.log(chalk.gray(`Loaded: ${fileName} (${provider.name}:${provider.modelId})\nType 'exit' or Ctrl+C to finish.\n`));

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: chalk.cyan.bold('CodeSage > ')
  });

  rl.prompt();

  for await (const line of rl) {
    const trimmed = line.trim();
    if (trimmed.toLowerCase() === 'exit' || trimmed.toLowerCase() === 'quit') {
      console.log(chalk.gray('Ending session.'));
      process.exit(0);
    }

    if (!trimmed) {
      rl.prompt();
      continue;
    }

    process.stdout.write(chalk.green('AI: '));
    await provider.streamChat(
      {
        file: fileName,
        code: rawCode,
        prompt: trimmed
      },
      (chunk) => {
        process.stdout.write(chunk);
      }
    );
    console.log('\n');
    rl.prompt();
  }
}
