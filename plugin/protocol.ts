// The panel <-> worker contract, declared once and read by both sides.
export type TaskEntry = {
  name: string
  desc: string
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
