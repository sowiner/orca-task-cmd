# orca-task-cmd

把專案的 Taskfile 任務帶進 Orca：

1. **Orca 外掛（側欄面板）**：右側欄的「Taskfile」面板列出目前聚焦 workspace 的 `Taskfile.yml` 任務（含 `includes:` 匯入的 Taskfile），點一下就在該 workspace 開新終端機執行 `task <name>`。
2. **OMP extension（chat `/` 指令）**：對話中輸入 `/` 會列出 `task-<task>`，例如 `/task-tag`。

兩者都讀目前目錄的 Taskfile。Taskfile 改動後，面板按「重新整理」；chat 指令需新 session。

## Orca 外掛（面板）

檔案在 `orca-plugin.json` 與 `plugin/`：

- `plugin/worker.ts`（trusted-worker）：用 `task --list-all --json` 讀 workspace 根目錄的 Taskfile（`includes:`、平台差異與 `internal` 隱藏由 Task 處理），透過 Orca host API 開背景終端機執行 `task <name>`。
- `plugin/panel.tsx`（components 面板）：列出 `name`、`desc` 與 namespace tag（如 `dev:setup` 的 `dev`），點選執行；搜尋框篩選 name、desc、alias 與 tag；收到 `workspace.changed` 且 workspace 換了時，重新讀取該 workspace。
- `plugin/panel.check.ts`：`orca plugin check` 用的三個畫面狀態（沒有 workspace、有 task、讀取失敗）。

能力（`capabilities`）：`workspace:read`（取得目前聚焦 workspace 的 id 與路徑）、`terminal:send`（開終端機執行 command）。第一次載入需要核准。

限制：

- 只支援本機 workspace（worker 在桌面機器執行 `task`）；`ssh:`、`runtime:` workspace 會顯示錯誤。
- 匯入全部可執行 task（`--list-all`，不含 `internal: true`）；點選即執行，沒有參數輸入框。
- task 名稱含 `[A-Za-z0-9_.:-]` 以外的字元會被拒絕。

### 開發與安裝

```bash
orca plugin validate .
orca plugin test .                # 跑 plugin/worker.test.ts（真的執行 task CLI）與 test/task-cmd.test.mjs
orca plugin check .               # 各 check 情境渲染面板、檢查 host 呼叫
npx -y -p typescript@5 tsc -p .   # 型別檢查（.orca/types 由 orca plugin types . 產生）
orca plugin dev watch .           # 載入這個資料夾到 Orca，持續輸出 log 與 reload；首次會給 --approve 指令
```

安裝：

```bash
orca plugin install "$PWD" --json
# 首次會回 approval_required，列出要授予的能力與 --approve <fingerprint>；確認後帶上再跑：
orca plugin install "$PWD" --json --approve <fingerprint>
orca plugin list --json           # 確認 local.task-cmd 的 status 為 idle
```

## OMP extension（chat `/task-*`）

`extensions/task-cmd.ts`。Orca 外掛沒有 chat `/` 指令貢獻點，所以 chat 指令走 OMP extension。

```bash
ln -sf "$PWD/extensions/task-cmd.ts" ~/.omp/agent/extensions/orca-task-cmd.ts
```

重開 OMP 或 Orca chat。Taskfile 在 session 啟動時的 cwd；Taskfile 改動後需新 session。

- `/task-tag`：在專案根目錄執行 `task tag`
- `/task-tag --force`：參數接在 `task tag --` 後（送進 Task 的 `CLI_ARGS`）
- 任務名稱的 `:` 會換成 `-`（`dev:setup` → `/task-dev-setup`）

## 測試

```bash
npm test                 # OMP extension 測試（test/task-cmd.test.mjs）
orca plugin test .       # Orca 外掛測試（plugin/worker.test.ts + extension 測試）
orca plugin check .      # 各 check 情境渲染面板
```

## 待辦與已知限制

見 `docs/DEBT.md`。
