// The panel <-> worker contract, declared once and read by both sides.
export type TaskEntry = {
  name: string
  desc: string
  aliases: string[]
}

/** Namespace prefix before the last `:`, shown as the task's tag (`dev:setup` -> `dev`). */
export function taskTag(name: string): string {
  const colon = name.lastIndexOf(':')
  return colon > 0 ? name.slice(0, colon) : ''
}

export function filterTasks(tasks: readonly TaskEntry[], query: string): readonly TaskEntry[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return tasks
  return tasks.filter((task) =>
    [task.name, task.desc, taskTag(task.name), ...task.aliases]
      .join('\n')
      .toLowerCase()
      .includes(needle)
  )
}

declare module 'orca' {
  interface PluginRequests {
    /** Lists the workspace's Taskfile tasks, including included Taskfiles. */
    'tasks.list': {
      input: { workspaceId: string }
      output: { tasks: TaskEntry[] }
    }
    /** Starts `task <name>` in a new background terminal of the workspace. */
    'tasks.run': {
      input: { workspaceId: string; name: string }
      output: { terminalId: string }
    }
  }
}
