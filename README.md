<div align="center">

```
 ██████╗ ██████╗ ██████╗ ███████╗███████╗ █████╗  ██████╗ ███████╗
██╔════╝██╔═══██╗██╔══██╗██╔════╝██╔════╝██╔══██╗██╔════╝ ██╔════╝
██║     ██║   ██║██║  ██║█████╗  ███████╗███████║██║  ███╗█████╗  
██║     ██║   ██║██║  ██║██╔══╝  ╚════██║██╔══██║██║   ██║██╔══╝  
╚██████╗╚██████╔╝██████╔╝███████╗███████║██║  ██║╚██████╔╝███████╗
 ╚═════╝ ╚═════╝ ╚═════╝ ╚══════╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝
```

### **Think deeper. Ship better.**
*The AI-Native Code Intelligence Platform · DAG-Aware · Auto-Patching · Zero-Config*

[![CI](https://github.com/samiitaha/codesage/actions/workflows/ci.yml/badge.svg)](https://github.com/samiitaha/codesage/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg)](https://www.typescriptlang.org/)
[![Powered by Gemini](https://img.shields.io/badge/Model-Gemini%203.5%20Flash-F4B400.svg)](https://aistudio.google.com/)
[![SARIF 2.1.0](https://img.shields.io/badge/SARIF-2.1.0%20Compliant-success.svg)](https://sarifweb.azurewebsites.net/)

</div>

---

## 💡 What is CodeSage? (In Plain English)

Imagine you take your car to a mechanic, but instead of taking 3 days and charging you thousands, an automated scanner checks the entire engine in 2 seconds, hands you a health grade, pinpoints the loose bolt, and **hands you the exact replacement tool to fix it instantly**.

That is **CodeSage** for software:
- 🩺 **It checks your code's health:** Overall quality, security safety, and speed ratings.
- 🎯 **It pinpoints hidden dangers:** Leaked passwords, dangerous functions, and memory leaks.
- 🛠️ **It writes the fix for you:** You don't just get complaints; you get the corrected code ready to run.
- ⚡ **It remembers what didn't change:** It uses an intelligent cache so it only analyzes code that actually changed, saving time and energy.

---

## 🏛️ System Architecture & Workflow

```mermaid
flowchart TD
    subgraph Input["📥 Source Code"]
        A["Local Codebase / Commits"]
    end

    subgraph Security["🛡️ Layer 1: Security & Guardrails"]
        B["Sanitizer & XML Scoping"]
        C["Prompt Injection Neutralizer"]
    end

    subgraph DAG["⚡ Layer 2: Incremental DAG Engine"]
        D["SHA-256 Content Hasher"]
        E["AST Import Cascade Graph"]
        F{Is File Stale?}
    end

    subgraph AI["🧠 Layer 3: AI Reasoning & Multi-Provider"]
        G["Circuit Breaker"]
        H["Gemini 3.5 Flash Engine"]
        I["Vercel AI Gateway"]
        J["Deterministic Mock"]
    end

    subgraph Output["📤 Layer 4: Quality & Delivery"]
        K["Terminal UI (Chalk / Boxen / Gauges)"]
        L["Auto-Fix Generator (.fixed.ts)"]
        M["OASIS SARIF 2.1.0 Exporter"]
        N["Git-Style Object Store (.codesage/objects)"]
    end

    A --> B --> C --> D --> E --> F
    F -- "No (Cached)" --> K
    F -- "Yes (Stale)" --> G --> H & I & J
    H & I & J --> K & L & M & N
```

---

## ⚡ The 11-Tier Engineering Matrix

Built from the ground up to satisfy Principal & Staff engineering rigor:

| Tier | Component | Engineering Rigor |
| :--- | :--- | :--- |
| **1. Type Safety** | `src/types/schemas.ts` | Single source of truth via Zod, branded compile-time primitives (`FilePath`, `ReviewScore`). |
| **2. Tagged Errors** | `src/errors/types.ts` | Discriminated union error types (`NetworkError`, `QuotaExceeded`, `CircuitOpen`, `ModelError`) with exhaustive pattern matching. |
| **3. Security Shield** | `src/security/sanitizer.ts` | Token boundary neutralization, injection signature blocking, and strict `<user_code>` XML isolation. |
| **4. Circuit Breaker** | `src/resilience/breaker.ts` | Three-state (`CLOSED`, `OPEN`, `HALF_OPEN`) circuit breaker preventing upstream API thrashing. |
| **5. Coalescer** | `src/resilience/coalescer.ts` | In-flight request deduplication and debounce queues for live continuous watching. |
| **6. Provider Abstraction** | `src/providers/interface.ts` | Decoupled `ModelProvider` contract. The core engine never depends on concretions. |
| **7. Gemini Engine** | `src/providers/gemini.ts` | Multi-model fallback across `gemini-3.5-flash`, `gemini-3.5-flash-lite`, and `gemini-3.6-flash`. |
| **8. Gateway Engine** | `src/providers/gateway.ts` | Vercel AI Gateway integration via `@ai-sdk/gateway` and `ai`. |
| **9. Persistent DAG** | `src/dag/graph.ts` | Dependency graph tracking content hashes and reverse imports in `.codesage/dag.json`. |
| **10. Content Store** | `src/dag/store.ts` | Git-style content-addressable storage (`.codesage/objects/ab/cdef...json`). |
| **11. SARIF Engine** | `src/reporter/sarif.ts` | OASIS SARIF 2.1.0 engine for native GitHub Code Scanning inline pull-request annotations. |

---

## 🚀 Quickstart & Commands

### 1. Diagnostics & Key Verification
Verify your local setup, keys, and cache:
```bash
npx tsx codesage.ts doctor
```

### 2. Deep Structured Code Review
Inspect any code file:
```bash
npx tsx codesage.ts review src/index.ts
```

Output as JSON or GitHub-compatible SARIF:
```bash
npx tsx codesage.ts review -f json src/index.ts
npx tsx codesage.ts review -f sarif src/index.ts > results.sarif
```

### 3. Automated Code Auto-Fix
Detect defects and write the clean, fixed replacement:
```bash
npx tsx codesage.ts fix src/index.ts
```
*(Creates `src/index.fixed.ts` automatically)*

### 4. Batch Quality Gate with Incremental DAG
Analyze an entire directory or project:
```bash
npx tsx codesage.ts scan .
```
*(Subsequent runs skip unchanged files via DAG cache hits in milliseconds)*

### 5. Interactive Streaming Code Assistant
Start a live, streaming conversation about any file:
```bash
npx tsx codesage.ts chat src/index.ts
```

### 6. Continuous Watch Mode
Watch files for changes with debounced automatic re-analysis:
```bash
npx tsx codesage.ts watch src
```

---

## ⚖️ Comparison Matrix

| Capability | ESLint / Prettier | SonarQube | CodeRabbit (SaaS) | **CodeSage** |
| :--- | :---: | :---: | :---: | :---: |
| Deterministic AST Rules | ✅ | ✅ | ❌ | **✅** |
| Frontier AI Reasoning | ❌ | ❌ | ✅ | **✅** |
| Drop-in Code Patch Synthesis | Partial | ❌ | ✅ | **✅** |
| Calibrated Probability Gates | ❌ | ❌ | ❌ | **✅** |
| Incremental Dependency DAG | ❌ | ❌ | ❌ | **✅** |
| Interactive Streaming Code Chat | ❌ | ❌ | ❌ | **✅** |
| Native SARIF 2.1.0 Export | Plugin | ✅ | ❌ | **✅** |
| Local Keys & $0 Forever | ✅ | ❌ | ❌ | **✅** |

---

## 📄 License

MIT © [Sami Taha](https://github.com/samiitaha)
