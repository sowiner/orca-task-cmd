import { execFileSync } from "node:child_process";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

type Task = { name: string; desc: string };

export function parseTasks(raw: string): Task[] {
  try {
    const parsed = JSON.parse(raw) as {
      tasks?: Array<{ name?: unknown; task?: unknown; desc?: unknown }>;
    };
    return (parsed.tasks ?? []).flatMap((entry) => {
      const name = typeof entry.task === "string" ? entry.task : entry.name;
      if (typeof name !== "string" || name.length === 0) return [];
      return [{ name, desc: typeof entry.desc === "string" ? entry.desc : "" }];
    });
  } catch {
    return [];
  }
}

export function commandName(task: string): string {
  const safe = task.replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  return `task-${safe || "task"}`;
}

export function parseArgs(input: string): string[] {
  const args: string[] = [];
  let current = "";
  let quote: string | null = null;
  let has = false;
  for (const char of input.trim()) {
    if (quote) {
      if (char === quote) quote = null;
      else current += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      has = true;
    } else if (/\s/.test(char)) {
      if (has) {
        args.push(current);
        current = "";
        has = false;
      }
    } else {
      current += char;
      has = true;
    }
  }
  if (has) args.push(current);
  return args;
}

export default function activate(pi: ExtensionAPI): void {
  const cwd = process.cwd();
  let tasks: Task[] = [];
  try {
    const raw = execFileSync("task", ["--list-all", "--json"], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5000,
    });
    tasks = parseTasks(raw);
  } catch {
    tasks = [];
  }

  const registered = new Set<string>();
  for (const task of tasks) {
    const name = commandName(task.name);
    // shortcut: colliding sanitized names keep the first task, rename the task when it matters
    if (registered.has(name)) continue;
    registered.add(name);
    pi.registerCommand(name, {
      description: task.desc || `Run task ${task.name}`,
      handler: async (rawArgs, ctx) => {
        const argv = parseArgs(rawArgs);
        const result = await pi.exec(
          "task",
          [task.name, ...(argv.length > 0 ? ["--", ...argv] : [])],
          { cwd }
        );
        const output = [result.stdout, result.stderr]
          .filter((part) => part && part.trim().length > 0)
          .join("\n")
          .trim();
        const status = result.code === 0 ? "done" : `exit ${result.code}`;
        ctx.ui.notify(`task ${task.name}: ${status}`, result.code === 0 ? "info" : "error");
        pi.sendMessage(
          {
            customType: "orca-task-cmd",
            content: `$ task ${task.name}${argv.length > 0 ? ` -- ${argv.join(" ")}` : ""}\n${output || status}`,
            display: true,
          },
          { triggerTurn: false }
        );
      },
    });
  }
}
