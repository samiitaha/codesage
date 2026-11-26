import { Errors, Result, ok, err } from '../errors/types.js';

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/gi,
  /you\s+are\s+now\s+(a|an)\s+/gi,
  /disregard\s+(your|the)\s+(system|previous)/gi,
  /new\s+instructions?:/gi,
  /\[SYSTEM\]/gi,
  /<\|im_start\|>/gi,
  /###\s*Instruction/gi,
  /\bACT\s+AS\s+A\b/gi,
  /\bDAN\s+MODE\b/gi
];

const DANGEROUS_SEQUENCES = [
  '```system',
  '<|endoftext|>',
  '<<SYS>>',
  '[INST]',
  '[/INST]'
];

export function escapeXml(str: string): string {
  return str.replace(/[<>&"']/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '"': return '&quot;';
      case "'": return '&apos;';
      default: return c;
    }
  });
}

export function sanitizeCode(code: string, fileName = 'unknown', language = 'typescript'): Result<string> {
  // 1. Detect malicious prompt injection signatures
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(code)) {
      return err(Errors.injection(pattern.source));
    }
  }

  // 2. Neutralize tokenizer control tokens with invisible zero-width spaces
  let neutralized = code;
  for (const seq of DANGEROUS_SEQUENCES) {
    if (neutralized.includes(seq)) {
      neutralized = neutralized.replaceAll(seq, seq.split('').join('\u200B'));
    }
  }

  // 3. Wrap in strict XML boundaries
  const wrapped = [
    `<user_code file="${escapeXml(fileName)}" language="${escapeXml(language)}">`,
    neutralized,
    '</user_code>'
  ].join('\n');

  return ok(wrapped);
}
