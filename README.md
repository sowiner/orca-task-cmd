# orca-task-cmd

把專案的 Taskfile 任務變成 Orca chat `/` 清單裡的指令（OMP 聊天）。

Orca plugin 目前沒有 chat 指令貢獻點（`contributes.skills` 保留、必須為空），所以用 OMP extension：對話中輸入 `/` 會列出 `task-<task>`，直接執行 `task <task>`。

## 安裝

```bash
ln -sf "$PWD/extensions/task-cmd.ts" ~/.omp/agent/extensions/orca-task-cmd.ts
```

重開 OMP 或 Orca chat。Taskfile 在 session 啟動時的 cwd；Taskfile 改動後需新 session。

## 用法

- `/task-tag` → 在專案根跑 `task tag`
- `/task-tag --force` → 參數接在 `task tag --` 後（送進 Task 的 `CLI_ARGS`）
- 任務名稱的 `:` 會換成 `-`（`dev:setup` → `/task-dev-setup`）

## 限制

- 只適用 OMP chat（Claude / Codex 聊天不列這份清單）。
- 名稱轉換後撞名只保留第一個。
- 輸出以 custom message 顯示在 transcript，並跳通知；沒有截斷，長輸出會整段送進 session。

## 測試

```bash
npm test
```
