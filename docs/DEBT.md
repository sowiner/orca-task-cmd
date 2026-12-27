# DEBT

- [ ] Orca plugin 無 chat `/` 指令貢獻點（`contributes.skills` 保留、必須為空），目前用 OMP extension 實作 ｜ 風險：Claude / Codex chat 看不到 `task-*` ｜ 觸發：要在非 OMP chat 列出 Taskfile 任務時
- [ ] 未在真實 Orca chat UI 目視確認 `/task-*` 選單與輸出呈現（只以 `omp --mode acp` 驗證 availableCommands、執行與輸出） ｜ 風險：ACP 有列命令與輸出，但 Orca 前端 rendering 可能有差異 ｜ 觸發：第一次在 Orca chat 開 `/` 選單或執行指令時
- [ ] 未實際安裝到 `~/.omp/agent/extensions`（測試以 `-e` 載入） ｜ 風險：README 的 symlink 指令未實跑 ｜ 觸發：使用者照 README 安裝時
