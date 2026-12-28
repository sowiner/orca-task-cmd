// The Taskfile panel: lists the focused workspace's Taskfile tasks and starts one on press.
// State lives in atoms; the worker answers through plugin.request.
import {
  atom,
  Badge,
  Callout,
  EmptyState,
  Heading,
  host,
  IconButton,
  Input,
  List,
  ListItem,
  on,
  plugin,
  read,
  Row,
  set,
  Spinner,
  Stack,
  Text,
  type PanelContext
} from 'orca'
import { filterTasks, taskTag, type TaskEntry } from './protocol'

type WorkspaceContext = {
  workspaceId?: string
  branch: string
  displayName: string
  terminals: { id: string; title?: string }[]
} | null

type Workspace = { workspaceId: string; displayName: string }

const workspace = atom<Workspace | null>(null)
/** null until the first answer for the current workspace lands. */
const tasks = atom<readonly TaskEntry[] | null>(null)
const error = atom<string | null>(null)
const loading = atom(false)
const started = atom<string | null>(null)
const query = atom('')

// Latest load wins: workspace switches can have an older request answer late.
let loadSeq = 0

async function load(context?: WorkspaceContext): Promise<void> {
  const seq = ++loadSeq
  set(error, null)
  set(started, null)
  const current = context === undefined ? await host.call('workspace.readContext') : context
  if (seq !== loadSeq) return
  if (!current?.workspaceId) {
    set(workspace, null)
    set(tasks, [])
    set(loading, false)
    return
  }
  const active = { workspaceId: current.workspaceId, displayName: current.displayName }
  set(workspace, active)
  set(loading, true)
  try {
    const answer = await plugin.request('tasks.list', { workspaceId: active.workspaceId })
    if (seq !== loadSeq) return
    set(tasks, answer.tasks)
  } catch (cause) {
    if (seq !== loadSeq) return
    set(tasks, [])
    set(error, cause instanceof Error ? cause.message : String(cause))
  } finally {
    if (seq === loadSeq) set(loading, false)
  }
}

async function run(name: string): Promise<void> {
  const active = read(workspace)
  if (!active) return
  set(error, null)
  set(started, null)
  try {
    await plugin.request('tasks.run', { workspaceId: active.workspaceId, name })
    set(started, name)
  } catch (cause) {
    set(error, cause instanceof Error ? cause.message : String(cause))
  }
}

export function setup(ctx: PanelContext): void {
  ctx.subscriptions.push(
    on('workspace.changed', (payload) => {
      // Opening a terminal also emits workspace.changed; only a different workspace needs a reload.
      if (
        (payload.context?.workspaceId ?? null) !== (read(workspace)?.workspaceId ?? null)
      ) {
        void load(payload.context)
      }
    })
  )
  void load()
}

export default function Panel() {
  const active = read(workspace)
  const list = read(tasks)
  const failure = read(error)
  const busy = read(loading)
  const lastStarted = read(started)
  const search = read(query)
  const visible = list ? filterTasks(list, search) : []

  return (
    <Stack gap="md">
      <Row justify="between" align="center">
        <Stack gap="none">
          <Heading level={3}>Taskfile</Heading>
          <Text muted size="xs" truncate>
            {active ? active.displayName : '沒有選取的 workspace'}
          </Text>
        </Stack>
        <IconButton
          icon="refresh"
          label="重新整理 Taskfile"
          tooltip="重新讀取 Taskfile"
          variant="ghost"
          size="sm"
          disabled={busy}
          onPress={() => void load()}
        />
      </Row>

      {failure ? (
        <Callout tone="danger" title="讀取 Taskfile 失敗" icon="warning">
          <Text size="xs">{failure}</Text>
        </Callout>
      ) : null}

      {busy && list === null ? <Spinner label="讀取 Taskfile 任務" /> : null}

      {list !== null && list.length === 0 && !failure ? (
        <EmptyState
          icon="hammer"
          title={active ? '沒有 task' : '沒有選取的 workspace'}
          description={
            active
              ? 'workspace 根目錄沒有可執行的 Taskfile.yml task。'
              : '先切到一個專案 workspace，面板才會讀它的 Taskfile.yml。'
          }
        />
      ) : null}

      {list !== null && list.length > 0 ? (
        <Input
          label="搜尋 Taskfile tasks"
          labelHidden
          type="search"
          placeholder="搜尋 task name、描述、tag"
          value={search}
          onChange={(value) => set(query, value)}
        />
      ) : null}

      {list !== null && list.length > 0 && visible.length === 0 ? (
        <Text muted size="xs">
          沒有符合「{search}」的 task
        </Text>
      ) : null}

      {visible.length > 0 ? (
        <List label="Taskfile tasks">
          {visible.map((task) => (
            <ListItem
              key={task.name}
              title={task.name}
              description={task.desc || undefined}
              icon="play"
              onPress={() => void run(task.name)}
            >
              {taskTag(task.name) ? <Badge>{taskTag(task.name)}</Badge> : null}
            </ListItem>
          ))}
        </List>
      ) : null}

      {lastStarted ? (
        <Text muted size="xs">
          已開啟新終端機執行 task {lastStarted}
        </Text>
      ) : null}
    </Stack>
  )
}
