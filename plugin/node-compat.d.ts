// Minimal ambient typings for the Node built-ins the worker and its test use.
// `.orca/types` ships no @types/node; keep only what this plugin calls.
declare module 'node:child_process' {
  export interface ExecFileError extends Error {
    code?: string | number
  }
  export function execFile(
    file: string,
    args: readonly string[],
    options: {
      cwd: string
      encoding: 'utf8'
      timeout: number
      maxBuffer: number
    },
    callback: (error: ExecFileError | null, stdout: string, stderr: string) => void
  ): void
}

declare module 'node:fs' {
  export function mkdtempSync(prefix: string): string
  export function mkdirSync(path: string): void
  export function writeFileSync(path: string, data: string): void
  export function rmSync(path: string, options: { recursive: boolean; force: boolean }): void
}

declare module 'node:os' {
  export function tmpdir(): string
}

declare module 'node:path' {
  export function join(...parts: string[]): string
}
