import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export interface DagNode {
  file: string;
  contentHash: string;
  dependencies: string[];
  lastAnalysisHash: string | null;
}

export class DependencyGraph {
  private nodes = new Map<string, DagNode>();
  private readonly storagePath: string;

  constructor(storageDir = '.codesage') {
    this.storagePath = path.join(storageDir, 'dag.json');
    this.restore();
  }

  public computeHash(content: string): string {
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  public extractImports(content: string, filePath: string): string[] {
    const dir = path.dirname(filePath);
    const deps: string[] = [];
    const importRegex = /(?:import|from|require)\s*\(?['"](\.[^'"]+)['"]\)?/g;
    let match;

    while ((match = importRegex.exec(content)) !== null) {
      const relPath = match[1];
      const possibleExtensions = ['', '.ts', '.js', '.tsx', '.jsx', '/index.ts', '/index.js'];
      for (const ext of possibleExtensions) {
        const full = path.resolve(dir, relPath + ext);
        if (fs.existsSync(full) && fs.statSync(full).isFile()) {
          deps.push(path.normalize(full));
          break;
        }
      }
    }
    return deps;
  }

  public updateFile(filePath: string, content: string): boolean {
    const normalized = path.normalize(filePath);
    const hash = this.computeHash(content);
    const existing = this.nodes.get(normalized);

    const isChanged = !existing || existing.contentHash !== hash;
    const dependencies = this.extractImports(content, normalized);

    this.nodes.set(normalized, {
      file: normalized,
      contentHash: hash,
      dependencies,
      lastAnalysisHash: existing ? existing.lastAnalysisHash : null
    });

    return isChanged;
  }

  public isStale(filePath: string): boolean {
    const normalized = path.normalize(filePath);
    const node = this.nodes.get(normalized);
    if (!node) return true;
    if (node.lastAnalysisHash !== node.contentHash) return true;

    // Check if any direct dependency changed
    for (const dep of node.dependencies) {
      const depNode = this.nodes.get(dep);
      if (!depNode || depNode.lastAnalysisHash !== depNode.contentHash) {
        return true;
      }
    }
    return false;
  }

  public markAnalyzed(filePath: string): void {
    const normalized = path.normalize(filePath);
    const node = this.nodes.get(normalized);
    if (node) {
      node.lastAnalysisHash = node.contentHash;
    }
  }

  public persist(): void {
    try {
      const dir = path.dirname(this.storagePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const data = JSON.stringify(Array.from(this.nodes.values()), null, 2);
      fs.writeFileSync(this.storagePath, data, 'utf8');
    } catch {
      // ignore persistence error
    }
  }

  private restore(): void {
    try {
      if (fs.existsSync(this.storagePath)) {
        const raw = fs.readFileSync(this.storagePath, 'utf8');
        const list: DagNode[] = JSON.parse(raw);
        for (const item of list) {
          this.nodes.set(item.file, item);
        }
      }
    } catch {
      this.nodes.clear();
    }
  }
}
