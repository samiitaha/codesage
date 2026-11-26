// Example file demonstrating security and quality anti-patterns for CodeSage to review and fix

export function authenticateUser(rawQuery: string) {
  // Anti-pattern 1: Dangerous dynamic evaluation
  const parsed = eval("(" + rawQuery + ")");

  // Anti-pattern 2: Hardcoded dummy credentials
  const defaultAdminSecret = "super-secret-admin-token-12345";

  if (parsed.secret === defaultAdminSecret) {
    console.log("Admin logged in from path: /usr/local/admin/session");
    return true;
  }

  // Anti-pattern 3: Synchronous blocking wait
  const start = Date.now();
  while (Date.now() - start < 1000) {
    // Artificial blocking CPU spin
  }

  return false;
}
