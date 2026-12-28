// `orca plugin check` renders each scenario on a stand-in host; `requests` stubs the worker's
// answers so states show without a real workspace or `task` binary.
import { defineCheck, hostError } from 'orca/testing'

const demoContext = {
  workspaceId: 'identity:demo',
  branch: 'main',
  displayName: 'demo',
  terminals: []
}

export default defineCheck({
  empty: {},
  tasks: {
    results: { 'workspace.readContext': demoContext },
    requests: {
      'tasks.list': {
        tasks: [
          { name: 'tag', desc: 'Create release tag', aliases: [] },
          { name: 'ci:full', desc: 'Run the full local CI', aliases: ['ci'] },
          { name: 'docs:build', desc: '', aliases: [] }
        ]
      }
    }
  },
  failed: {
    results: { 'workspace.readContext': demoContext },
    requests: {
      'tasks.list': () => {
        throw hostError('action_failed', 'task: No Taskfile found at "/tmp/demo"')
      }
    }
  }
})
