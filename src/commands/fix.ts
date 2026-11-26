import fs from 'node:fs';
import path from 'node:path';
import ora from 'ora';
import chalk from 'chalk';
import { registry } from '../providers/registry.js';
import { sanitizeCode } from '../security/sanitizer.js';

export async function executeFix(filePath: string, options: { provider?: string; inplace?: boolean }): Promise<void> {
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

  const spinner = ora({ text: `Analyzing issues for auto-patching...`, color: 'cyan' }).start();

  const sanitized = sanitizeCode(rawCode, path.basename(resolved));
  if (sanitized.isErr()) {
    spinner.fail(chalk.red('Security block: Injection detected.'));
    process.exit(1);
  }

  const reviewRes = await provider.review({
    file: path.relative(process.cwd(), resolved),
    code: rawCode,
    sanitized: sanitized.value
  });

  if (reviewRes.isErr()) {
    spinner.fail(chalk.red(`Review failed prior to fix.`));
    process.exit(1);
  }

  const review = reviewRes.value;
  if (review.issues.length === 0) {
    spinner.succeed(chalk.green(`No issues found in ${path.basename(resolved)}. Fix not needed!`));
    return;
  }

  spinner.text = `Generating auto-fixed code for ${review.issues.length} detected issue(s)...`;
  const fixRes = await provider.fix({ file: path.relative(process.cwd(), resolved), code: rawCode }, review);

  if (fixRes.isErr()) {
    spinner.fail(chalk.red('Fix generation failed.'));
    process.exit(1);
  }

  const result = fixRes.value;
  const targetPath = options.inplace
    ? resolved
    : path.join(path.dirname(resolved), `${path.basename(resolved, path.extname(resolved))}.fixed${path.extname(resolved)}`);

  fs.writeFileSync(targetPath, result.fixedCode, 'utf8');
  spinner.succeed(chalk.green(`Auto-fix complete! Saved to ${path.relative(process.cwd(), targetPath)}`));

  console.log(chalk.bold(`\nApplied Patches (${result.changesMade.length}):`));
  for (const change of result.changesMade) {
    console.log(chalk.green(`  ✓ L${change.line}: ${change.description}`));
  }
  console.log();
}
