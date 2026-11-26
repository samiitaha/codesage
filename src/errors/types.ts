// ==========================================
// Discriminated Union & Tagged Error Architecture
// ==========================================

export type CodeSageError =
  | { readonly tag: 'NetworkError'; readonly message: string; readonly retryable: true }
  | { readonly tag: 'QuotaExceeded'; readonly resetAt?: Date; readonly retryable: false }
  | { readonly tag: 'CircuitOpen'; readonly retryAt: Date; readonly retryable: false }
  | { readonly tag: 'ModelError'; readonly message: string; readonly retryable: true }
  | { readonly tag: 'SchemaParseError'; readonly raw: unknown; readonly retryable: true }
  | { readonly tag: 'ASTParseError'; readonly file: string; readonly retryable: false }
  | { readonly tag: 'FileNotFound'; readonly path: string; readonly retryable: false }
  | { readonly tag: 'PromptInjection'; readonly pattern: string; readonly retryable: false }
  | { readonly tag: 'ConfigInvalid'; readonly issues: string[]; readonly retryable: false }
  | { readonly tag: 'ProviderNotFound'; readonly name: string; readonly retryable: false };

export const Errors = {
  network: (message: string): CodeSageError => ({ tag: 'NetworkError', message, retryable: true }),
  quota: (resetAt?: Date): CodeSageError => ({ tag: 'QuotaExceeded', resetAt, retryable: false }),
  circuitOpen: (retryAt: Date): CodeSageError => ({ tag: 'CircuitOpen', retryAt, retryable: false }),
  model: (message: string): CodeSageError => ({ tag: 'ModelError', message, retryable: true }),
  schemaParse: (raw: unknown): CodeSageError => ({ tag: 'SchemaParseError', raw, retryable: true }),
  astParse: (file: string): CodeSageError => ({ tag: 'ASTParseError', file, retryable: false }),
  fileNotFound: (path: string): CodeSageError => ({ tag: 'FileNotFound', path, retryable: false }),
  injection: (pattern: string): CodeSageError => ({ tag: 'PromptInjection', pattern, retryable: false }),
  configInvalid: (issues: string[]): CodeSageError => ({ tag: 'ConfigInvalid', issues, retryable: false }),
  noProvider: (name: string): CodeSageError => ({ tag: 'ProviderNotFound', name, retryable: false })
};

// ==========================================
// Result<T, E> Monadic Pattern
// ==========================================
export type Result<T, E = CodeSageError> =
  | { readonly ok: true; readonly value: T; isOk(): true; isErr(): false }
  | { readonly ok: false; readonly error: E; isOk(): false; isErr(): true };

export function ok<T, E = CodeSageError>(value: T): Result<T, E> {
  return {
    ok: true,
    value,
    isOk: () => true,
    isErr: () => false
  };
}

export function err<T, E = CodeSageError>(error: E): Result<T, E> {
  return {
    ok: false,
    error,
    isOk: () => false,
    isErr: () => true
  };
}

export function matchError<R>(
  error: CodeSageError,
  cases: { [K in CodeSageError['tag']]: (e: Extract<CodeSageError, { tag: K }>) => R }
): R {
  const handler = cases[error.tag];
  if (!handler) {
    throw new Error(`Unhandled error tag in matchError: ${(error as any).tag}`);
  }
  return (handler as any)(error);
}
