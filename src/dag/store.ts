import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export class ContentAddressableStore {
  private readonly rootDir: string;

  constructor(baseDir = '.codesage') {
    this.rootDir = path.join(baseDir, 'objects');
    if (!fs.existsSync(this.rootDir)) {
      fs.mkdirSync(this.rootDir, { recursive: true });
    }
  }

  public put<T>(obj: T): string {
    const raw = JSON.stringify(obj, null, 2);
    const sha = crypto.createHash('sha256').update(raw).digest('hex');
    const prefix = sha.slice(0, 2);
    const suffix = sha.slice(2);

    const dir = path.join(this.rootDir, prefix);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const targetFile = path.join(dir, `${suffix}.json`);
    if (!fs.existsSync(targetFile)) {
      fs.writeFileSync(targetFile, raw, 'utf8');
    }
    return sha;
  }

  public get<T>(sha: string): T | null {
    if (!sha || sha.length < 4) return null;
    const prefix = sha.slice(0, 2);
    const suffix = sha.slice(2);
    const targetFile = path.join(this.rootDir, prefix, `${suffix}.json`);

    if (!fs.existsSync(targetFile)) return null;
    try {
      const content = fs.readFileSync(targetFile, 'utf8');
      return JSON.parse(content) as T;
    } catch {
      return null;
    }
  }

  public stats(): { objectCount: number; totalSizeBytes: number } {
    let objectCount = 0;
    let totalSizeBytes = 0;

    try {
      if (fs.existsSync(this.rootDir)) {
        const dirs = fs.readdirSync(this.rootDir);
        for (const d of dirs) {
          const sub = path.join(this.rootDir, d);
          if (fs.statSync(sub).isDirectory()) {
            const files = fs.readdirSync(sub);
            objectCount += files.length;
            for (const f of files) {
              totalSizeBytes += fs.statSync(path.join(sub, f)).size;
            }
          }
        }
      }
    } catch {
      // ignore
    }

    return { objectCount, totalSizeBytes };
  }
}
