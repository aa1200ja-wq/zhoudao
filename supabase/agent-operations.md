# 周到：ChatGPT 雙向資料操作

- GitHub Pages 是前端；Supabase `zhoudao`（project ref `euephkwqcrknkbqdfvwx`）是共享資料庫。
- 使用已授權的 Supabase 連線操作該專案，不要使用其他專案，也不要把管理金鑰放入瀏覽器或 GitHub。
- 操作前確認使用者已完成電子郵件驗證並啟用手機雲端同步。管理連線可能越過 RLS，所以每次查詢都必須明確限定已驗證的所有者 user_id；不可用「第一個帳號」猜測。
- 不讀取密碼、憑證、其他帳號或與指令無關的資料。
- 待辦 `inbox`、專案 `projects`、圖庫 `library`、作品集 `portfolio`、活動 `activity`、外觀 `settings` 都透過 `public.zhoudao_records` 的 collection、record_id、payload 欄位同步。
- 查詢只讀取 `deleted=false` 的需要紀錄。插入使用新的 UUID（專案及圖庫等依原有 ID 前綴），並讓 payload.id 和 record_id 一致。
- 新增每日待辦 payload：id、text、bucket='today'、recurring='daily'、completed=false、completedDate=''、skippedDate=''、pinned=false、updatedAt（Unix 毫秒）。
- 修改前讀取當下 revision，使用 user_id、collection、record_id、revision 一起限定 UPDATE，保留未修改的 payload 欄位，更新 payload.updatedAt。若未更新任何一列，重新讀取確認差異，不盲目覆蓋。
- 刪除採用 tombstone（deleted=true、payload={}），禁止直接 DELETE；僅在使用者明確要求時執行。
- 修改專案時，保留原有活動紀錄，並在需要時新增 actor 為 ChatGPT 的活動項目。
- 圖片仍使用私人 Storage，不能把私有圖片放進公開 GitHub；不得任意覆蓋 storagePath。
- 寫入後再次查詢相同紀錄、驗證版本與內容；只有手機端確認收到，才宣告端到端測試通過。
- 手機前景啟用同步後，Realtime 事件觸發原有衝突保護流程；15 秒定期同步備援。離線先保留本機，恢復連線時補同步。
- ChatGPT 是按使用者指令查詢或寫入，沒有常駐背景監聽對話。
