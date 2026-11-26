import chalk from 'chalk';
import boxen from 'boxen';
import Table from 'cli-table3';
import { CodeReview, DecisionResult, Issue, ScanResult } from '../types/schemas.js';

export const SEVERITY_COLORS = {
  critical: chalk.bgRed.white.bold,
  high: chalk.red.bold,
  medium: chalk.yellow.bold,
  low: chalk.blue,
  info: chalk.gray
};

export function renderBanner(): void {
  const logo = chalk.cyan.bold(`
   ██████╗ ██████╗ ██████╗ ███████╗███████╗ █████╗  ██████╗ ███████╗
  ██╔════╝██╔═══██╗██╔══██╗██╔════╝██╔════╝██╔══██╗██╔════╝ ██╔════╝
  ██║     ██║   ██║██║  ██║█████╗  ███████╗███████║██║  ███╗█████╗  
  ██║     ██║   ██║██║  ██║██╔══╝  ╚════██║██╔══██║██║   ██║██╔══╝  
  ╚██████╗╚██████╔╝██████╔╝███████╗███████║██║  ██║╚██████╔╝███████╗
   ╚═════╝ ╚═════╝ ╚═════╝ ╚══════╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝`);

  console.log(logo);
  console.log(chalk.gray('             Think deeper. Ship better. · Gemini-Powered Intelligence\n'));
}

export function formatScoreBar(score: number): string {
  const filled = Math.round(score / 5);
  const empty = 20 - filled;
  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  if (score >= 85) return chalk.green(bar);
  if (score >= 70) return chalk.yellow(bar);
  return chalk.red(bar);
}

export function renderReview(review: CodeReview): void {
  const scoreColor = review.overallScore >= 80 ? chalk.green.bold : review.overallScore >= 60 ? chalk.yellow.bold : chalk.red.bold;
  const gradeColor = review.grade === 'A+' || review.grade === 'A' ? chalk.green.bold : review.grade === 'B' ? chalk.cyan.bold : chalk.red.bold;

  const headerContent = [
    `${chalk.bold('CodeSage Review Report')} · ${chalk.cyan(review.file)} (${chalk.dim(review.language)})`,
    '',
    `Overall Health:  ${scoreColor(review.overallScore + '/100')}  Grade: ${gradeColor(review.grade)}  Posture: ${chalk.bold(review.securityPosture.toUpperCase())}`,
    '',
    `${chalk.bold('Executive Summary:')}`,
    chalk.white(review.summary),
    '',
    `${chalk.yellow.bold('Critical Path Focus:')} ${review.criticalPath}`
  ].join('\n');

  console.log(
    boxen(headerContent, {
      padding: 1,
      margin: { top: 0, bottom: 1 },
      borderColor: 'cyan',
      borderStyle: 'round'
    })
  );

  console.log(chalk.bold('📊 Quality Domain Breakdown:'));
  console.log(`  Overall:          [${formatScoreBar(review.overallScore)}] ${review.overallScore}%`);
  console.log(`  Security:         [${formatScoreBar(review.securityScore)}] ${review.securityScore}%`);
  console.log(`  Performance:      [${formatScoreBar(review.performanceScore)}] ${review.performanceScore}%`);
  console.log(`  Maintainability:  [${formatScoreBar(review.maintainabilityScore)}] ${review.maintainabilityScore}%\n`);

  if (review.issues.length === 0) {
    console.log(chalk.green.bold('✨ No blocking defects found! Code passes all quality thresholds.\n'));
    return;
  }

  console.log(chalk.bold(`🔎 Discovered Issues (${review.issues.length}):`));
  const table = new Table({
    head: [
      chalk.cyan('Line'),
      chalk.cyan('Severity'),
      chalk.cyan('Category'),
      chalk.cyan('Rule / ID'),
      chalk.cyan('Description')
    ],
    colWidths: [8, 12, 16, 26, 46],
    wordWrap: true,
    style: { head: [], border: ['gray'] }
  });

  for (const issue of review.issues) {
    const sevBadge = SEVERITY_COLORS[issue.severity](issue.severity.toUpperCase());
    table.push([
      `L${issue.line}`,
      sevBadge,
      issue.category,
      chalk.bold(issue.rule),
      issue.description
    ]);
  }
  console.log(table.toString());

  console.log(chalk.bold('\n🛠️ Recommended Drop-in Fix Patches:'));
  for (const issue of review.issues) {
    if (issue.patch) {
      console.log(chalk.dim('─'.repeat(70)));
      console.log(`${SEVERITY_COLORS[issue.severity](`[${issue.severity.toUpperCase()}]`)} ${chalk.bold(issue.rule)} at line ${issue.line}:`);
      console.log(chalk.green(issue.patch));
      console.log(chalk.dim(`Rationale: ${issue.explanation}`));
    }
  }
  console.log();
}

export function renderScanSummary(results: ScanResult[]): void {
  console.log(chalk.bold('📈 Batch Scan & Quality Gate Results:'));
  const table = new Table({
    head: [
      chalk.cyan('File'),
      chalk.cyan('Cache'),
      chalk.cyan('Security Risk'),
      chalk.cyan('Prod Ready'),
      chalk.cyan('Gate')
    ],
    style: { head: [], border: ['gray'] }
  });

  let passCount = 0;
  for (const r of results) {
    const cacheStatus = r.fromCache ? chalk.green('HIT (DAG)') : chalk.dim('MISS');
    let secRisk = 'N/A';
    let prodReady = 'N/A';
    let gateStatus = chalk.gray('SKIPPED');

    if (r.decision) {
      secRisk = `${(r.decision.hasSecurityRisk * 100).toFixed(0)}%`;
      prodReady = `${(r.decision.isProductionReady * 100).toFixed(0)}%`;
      if (r.decision.gatePassed) {
        gateStatus = chalk.green.bold('PASSED');
        passCount++;
      } else {
        gateStatus = chalk.red.bold('FAILED');
      }
    } else if (r.review) {
      gateStatus = r.review.overallScore >= 70 ? chalk.green.bold('PASSED') : chalk.red.bold('FAILED');
      if (r.review.overallScore >= 70) passCount++;
    }

    table.push([
      chalk.white(r.file),
      cacheStatus,
      secRisk,
      prodReady,
      gateStatus
    ]);
  }
  console.log(table.toString());
  console.log(chalk.bold(`\nSummary: ${passCount}/${results.length} files passed production gate.\n`));
}
