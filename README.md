# orca-task-cmd

把專案的 Taskfile 任務帶進 Orca：

1. **Orca 外掛（側欄面板）**：在右側欄多一個「Taskfile」面板，列出目前 focus workspace 的 `Taskfile.yml` 任務（含 `includes:` 匯入的 Taskfile），點一下就在該 workspace 開新終端機跑 `task <name>`。
2. **OMP extension（chat `/` 指令）**：對話中輸入 `/` 會列出 `task-<task>`，例如 `/task-tag`。

兩者都讀目前目錄的 Taskfile；Taskfile 改動後，面板按「重新整理」，chat 指令則需新 session。

## Orca 外掛（面板）

檔案在 `orca-plugin.json` 與 `plugin/`：

- `plugin/worker.ts`（trusted-worker）：用 `task --list-all --json` 讀 workspace 根目錄的 Taskfile（Task 自己處理 `includes:`、平台差異與 internal 隱藏），透過 Orca host API 開背景終端機跑 `task <name>`。
- `plugin/panel.tsx`（components 面板）：列出 `name` 與 `desc`，點選執行；`workspace.changed` 時跟著換 workspace。
- `plugin/panel.check.ts`：`orca plugin check` 用的三個畫面狀態（空、有 task、讀取失敗）。

能力（`capabilities`）：`workspace:read`（找 focused workspace 的 id/path）、`terminal:send`（開終端機執行 command）。第一次載入需要 approve。

限制：

- 只支援本機 workspace（worker 在桌面機器跑 `task`）；`ssh:`／`runtime:` workspace 會顯示錯誤。
- 匯入全部可執行 task（`--list-all`，不含 `internal: true`）；點選即執行，沒有參數輸入框。
- task 名稱含 shell 不支援的字元會被拒絕。

### 開發與安裝

```bash
orca plugin validate .
orca plugin test .          # 跑 plugin/worker.test.ts（真的跑 task CLI）與 test/task-cmd.test.mjs
orca plugin check .         # 各 check 情境渲染面板、檢查 host 呼叫
npx -y -p typescript@5 tsc -p .   # 型別檢查（.orca/types 由 orca plugin types . 產生）
orca plugin dev watch .     # 載入這個資料夾到 Orca，stream logs/reload；首次會給 --approve 指令
```

正式安裝：

```bash
orca plugin install "$PWD" --json   # 首次會回 approval_required 與 --approve <fingerprint>，確認後帶上再跑
```

## OMP extension（chat `/task-*`）

`extensions/task-cmd.ts`。Orca plugin 目前沒有 chat `/` 指令貢獻點，所以 chat 指令走 OMP extension。

```bash
ln -sf "$PWD/extensions/task-cmd.ts" ~/.omp/agent/extensions/orca-task-cmd.ts
```

重開 OMP 或 Orca chat。Taskfile 在 session 啟動時的 cwd；Taskfile 改動後需新 session。

- `/task-tag` → 在專案根跑 `task tag`
- `/task-tag --force` → 參數接在 `task tag --` 後（送進 Task 的 `CLI_ARGS`）
- 任務名稱的 `:` 會換成 `-`（`dev:setup` → `/task-dev-setup`）

## 測試

```bash
npm test
```

## 待辦與已知限制

見 `docs/DEBT.md`。
