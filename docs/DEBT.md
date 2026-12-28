# DEBT

- [ ] Orca plugin 無 chat `/` 指令貢獻點（`contributes.skills` 保留、必須為空），目前用 OMP extension 實作 ｜ 風險：Claude / Codex chat 看不到 `task-*` ｜ 觸發：要在非 OMP chat 列出 Taskfile 任務時
- [ ] 未在真實 Orca chat UI 目視確認 `/task-*` 選單與輸出呈現（只以 `omp --mode acp` 驗證 availableCommands、執行與輸出） ｜ 風險：ACP 有列命令與輸出，但 Orca 前端 rendering 可能有差異 ｜ 觸發：第一次在 Orca chat 開 `/` 選單或執行指令時
- [ ] 未實際安裝到 `~/.omp/agent/extensions`（測試以 `-e` 載入） ｜ 風險：README 的 symlink 指令未實跑 ｜ 觸發：使用者照 README 安裝時
- [ ] scenario shot（`orca plugin shot --scenario`）仍因 Orca 視窗在前景而被拒；只以 `orca plugin check` 驗三種狀態 ｜ 風險：scenario 預覽畫面未親眼確認 ｜ 觸發：Orca 視窗隱藏或最小化時可補跑
- [x] 2026-12-27 以 `orca plugin install "$PWD" --approve` 安裝 `local.task-cmd`；`orca plugin open` + `orca plugin shot`（booking workspace，365×990 dark）目視面板列出 54 個 task；`dev load` 後 `orca plugin dev request` 實測 `tasks.list`（54 筆）與 `tasks.run`（開新終端機跑 `task dev:env`，`orca terminal read` 確認輸出）；測完 `dev unload` 並 `orca plugin enable --approve` 還原安裝版
- [ ] 面板搜尋框與 namespace tag Badge 只以 `orca plugin check` 與 `filterTasks` 單元測試驗證，未在真實 Orca UI 輸入過 ｜ 風險：Orca `Input` 受控 `value`／`onChange` 行為與預期不同 ｜ 觸發：第一次在 Orca 面板輸入搜尋字串時
- [ ] 只需本機 workspace：`ssh:`／`runtime:` workspace 直接報錯不執行 ｜ 風險：遠端 workspace 看不到 task 清單 ｜ 觸發：要在遠端 workspace 跑 task 時（需改走在那台 host 執行）
- [ ] Windows 與非 POSIX shell 未實測；task 名稱只接受 `[A-Za-z0-9_.:-]` ｜ 風險：含其他字元的 Taskfile task 被拒絕、Windows 執行行為未驗 ｜ 觸發：在 Windows 使用或遇到特殊 task 名稱時
