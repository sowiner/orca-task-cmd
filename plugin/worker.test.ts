// Runs plugin/worker.ts's activate(orca) against a mock host and a real `task` CLI.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { filterTasks, taskTag } from './protocol'
import * as main from './worker'

function writeDemoWorkspace(dir: string): void {
  mkdirSync(join(dir, 'docs'))
  writeFileSync(
    join(dir, 'Taskfile.yml'),
    [
      'version: "3"',
      'includes:',
      '  docs: ./docs/Taskfile.yml',
      'tasks:',
      '  tag:',
      '    desc: Create release tag',
      '    aliases: [t]',
      '    cmds:',
      '      - echo tag',
      '  internal:',
      '    internal: true',
      '    cmds:',
      '      - echo hidden',
      ''
    ].join('\n')
  )
  writeFileSync(
    join(dir, 'docs', 'Taskfile.yml'),
    ['version: "3"', 'tasks:', '  build:', '    desc: Build docs', '    cmds:', '      - echo build', ''].join(
      '\n'
    )
  )
}

test('lists Taskfile tasks including included Taskfiles, and runs one in a terminal', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'orca-task-cmd-'))
  try {
    writeDemoWorkspace(dir)
    const host = mockHost({
      results: {
        'workspace.list': {
          workspaces: [
            { id: 'ws-demo', kind: 'folder', name: 'demo', path: dir, branch: null, hostId: 'local' }
          ],
          truncated: false
        },
        'terminal.create': { terminalId: 'term-1' }
      }
    })
    const worker = await mountWorker(main, { host })

    const listed = await worker.request('tasks.list', { workspaceId: 'ws-demo' })
    assert.deepEqual(
      listed.tasks.map((task) => task.name).sort(),
      ['docs:build', 'tag']
    )
    assert.equal(listed.tasks.find((task) => task.name === 'tag')?.desc, 'Create release tag')
    assert.deepEqual(listed.tasks.find((task) => task.name === 'tag')?.aliases, ['t'])
    assert.equal(listed.tasks.find((task) => task.name === 'docs:build')?.desc, 'Build docs')

    assert.deepEqual(await worker.request('tasks.run', { workspaceId: 'ws-demo', name: 'tag' }), {
      terminalId: 'term-1'
    })
    assert.deepEqual(host.callsOf('terminal.create'), [
      { workspaceId: 'ws-demo', title: 'task tag', command: 'task tag' }
    ])

    await assert.rejects(worker.request('tasks.run', { workspaceId: 'ws-demo', name: 'tag; id' }))
    await assert.rejects(worker.request('tasks.run', { workspaceId: 'ws-demo', name: 'missing' }))
    assert.deepEqual(host.callsOf('terminal.create'), [
      { workspaceId: 'ws-demo', title: 'task tag', command: 'task tag' }
    ])
    assert.deepEqual(worker.refusals, [])
    await worker.deactivate()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('parseTaskList keeps names and descriptions and skips malformed rows', () => {
  const raw = JSON.stringify({
    tasks: [
      { name: 'tag', task: 'tag', desc: 'Create release tag', aliases: ['t'] },
      { name: 'dev:setup', task: 'dev:setup' },
      { desc: 'no name' },
      { name: '', task: '' }
    ]
  })
  assert.deepEqual(main.parseTaskList(raw), [
    { name: 'tag', desc: 'Create release tag', aliases: ['t'] },
    { name: 'dev:setup', desc: '', aliases: [] }
  ])
  assert.deepEqual(main.parseTaskList('not json'), [])
})

test('filterTasks matches name, description, alias and namespace tag', () => {
  const tasks = [
    { name: 'tag', desc: 'Create release tag', aliases: ['release'] },
    { name: 'dev:setup', desc: 'Prepare environment', aliases: [] },
    { name: 'docs:build', desc: 'Build docs', aliases: [] }
  ]
  assert.equal(taskTag('dev:setup'), 'dev')
  assert.equal(taskTag('dev:db:migrate'), 'dev:db')
  assert.equal(taskTag('tag'), '')
  assert.deepEqual(
    filterTasks(tasks, 'PREPARE').map((task) => task.name),
    ['dev:setup']
  )
  assert.deepEqual(
    filterTasks(tasks, 'release').map((task) => task.name),
    ['tag']
  )
  assert.deepEqual(
    filterTasks(tasks, 'docs').map((task) => task.name),
    ['docs:build']
  )
  assert.equal(filterTasks(tasks, '  ').length, 3)
  assert.deepEqual(filterTasks(tasks, 'missing'), [])
})
