// Runs on the desktop: lists the focused workspace's Taskfile tasks with the `task` CLI and
// starts a new terminal running the chosen task. Reuses `task --list-all --json`, so included
// Taskfiles and platform-specific task discovery stay Taskfile's own rules.
import { execFile } from 'node:child_process'
import type { OrcaWorkerApi } from 'orca/worker'
import type { TaskEntry } from './protocol'

export function parseTaskList(raw: string): TaskEntry[] {
  try {
    const parsed = JSON.parse(raw) as {
      tasks?: Array<{ name?: unknown; task?: unknown; desc?: unknown; aliases?: unknown }>
    }
    return (parsed.tasks ?? []).flatMap((entry) => {
      const name = typeof entry.task === 'string' ? entry.task : entry.name
      if (typeof name !== 'string' || name.length === 0) return []
      const aliases = Array.isArray(entry.aliases)
        ? entry.aliases.filter((alias): alias is string => typeof alias === 'string')
        : []
      return [{ name, desc: typeof entry.desc === 'string' ? entry.desc : '', aliases }]
    })
  } catch {
    return []
  }
}

// shortcut: task names with shell metacharacters are refused, task @ 1.x never needs them
const SAFE_TASK_NAME = /^[A-Za-z0-9_.:-]+$/

function execTask(args: string[], cwd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      'task',
      args,
      { cwd, encoding: 'utf8', timeout: 8000, maxBuffer: 4 * 1024 * 1024 },
      (error, stdout, stderr) => {
        if (!error) {
          resolve(stdout)
          return
        }
        const detail = stderr.trim() || error.message
        reject(new Error(detail))
      }
    )
  })
}

async function listTasks(orca: OrcaWorkerApi, workspaceId: string): Promise<TaskEntry[]> {
  const { workspaces } = await orca.host.call('workspace.list')
  const workspace = workspaces.find((row) => row.id === workspaceId)
  if (!workspace) {
    throw new Error(`找不到 workspace：${workspaceId}`)
  }
  if (workspace.hostId !== null && workspace.hostId !== 'local') {
    throw new Error('只支援本機 workspace；遠端 workspace 的 Taskfile 不在這台機器上。')
  }
  return parseTaskList(await execTask(['--list-all', '--json'], workspace.path))
}

export default function activate(orca: OrcaWorkerApi): void {
  orca.panels.handle('tasks.list', async ({ workspaceId }) => ({
    tasks: await listTasks(orca, workspaceId)
  }))

  orca.panels.handle('tasks.run', async ({ workspaceId, name }) => {
    if (!SAFE_TASK_NAME.test(name)) {
      throw new Error(`task 名稱含不支援的字元：${name}`)
    }
    const tasks = await listTasks(orca, workspaceId)
    if (!tasks.some((task) => task.name === name)) {
      throw new Error(`Taskfile 沒有 task：${name}`)
    }
    const { terminalId } = await orca.host.call('terminal.create', {
      workspaceId,
      title: `task ${name}`,
      command: `task ${name}`
    })
    return { terminalId }
  })
}
