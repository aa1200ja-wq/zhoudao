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

## 營運管理（v0.3.1：僅公開資料追蹤）

沿用 settings collection，新增兩種獨立紀錄鍵（舊版客戶端會略過，不會覆寫）。
- 帳號鍵 `ops-account:<id>`：payload 包含 key、id、name、platform、handle、manager、active、startDate（台灣 YYYY-MM-DD）、updatedAt。
- 每日查核鍵 `ops-day:<accountId>:<YYYY-MM-DD>`：payload 包含 key、accountId、date、status（published / missed / pending）、publicSnapshot、source、note、checkedAt、updatedAt。未知數值使用 null。日期依 Asia/Taipei。舊版私有指標原樣保留，不用於公開顯示。
- 只讀公開帳號頁面／公開內容，不使用 Metricool 私有洞察、後台或新帳號授權。排程、置頂排序不可當作已發布或最新發布。若登入牆、隱藏數字、分頁未完整讀取或來源無法驗證，記 pending，不能寫 missed 或假造 0。若已看到今日發布內容，可記 published，即使其他數字未知。若同日原已確認發布，後續查核失敗不可降回 pending。
- publicSnapshot 欄位：posts（公開可見非 Reels 貼文數）、reels、followers、comments（觀察範圍內公開留言總數）、reelViews（觀察範圍內公開 Reels 累計觀看）、todayPosts、todayReels、latestPostDate（YYYY-MM-DD）。contentScope、commentsScope、viewsScope 各自說明統計範圍；只查到部分內容須明記，不得把 Instagram 混合總貼文數當成非 Reels 數。縮寫／約數不可當作精確值；可將原始顯示文字放 note，精確數值留 null。平台不顯示就留 null。
- source 記公開頁網址或公開來源說明。checkedAt 是查核時間而非發布時間。每日粉絲差值由公開精確快照計算，不能宣稱完整當日增量。觀看數是公開累計數，而非當日帳號觀看。更新同日紀錄時，若讀不到已驗證欄位，保留原查核值與範圍並註明時間。
- 用已驗證的 owner user_id 限定所有讀寫；寫入前讀現有帳號鍵及當日查核鍵，避免重複帳號及覆寫較新的結果。建立新日紀錄用 INSERT，修改既有紀錄用 revision 樂觀鎖。完成後查詢驗證。手機實際接收仍需驗收。
- 帳號暫停追蹤時不計提醒；重新啟用從當日重新計算。每天用未發布或未查核的連續日數產生提醒，不將未查核聲稱為確定未發布。

- 目前只在使用者指示後執行公開查核與回寫，沒有常駐抓取排程。公開網站可能限制存取，不得宣稱已查核不可見數據。

## 專案目錄（v0.3.2）

- 沿用 projects collection，不另建資料庫或更動既有紀錄的 ID；保留原專案內容與流程。
- 新增 category（自訂分類）、manager（負責人／工作平台）、links（[{label,url}]，僅 HTTP(S) 網址）；status 可用籌備中、進行中、待驗收、暫停、已完成。未知欄位留空，不猜測進度、狀態、對話網址。
- current 是目前狀況、next 是下一步，原有 draft、流程、架構、版本等欄位不得任意覆寫。修改採前述 revision 檢查並寫入活動紀錄。
- 明確要求移除指定目錄項目時才標記 tombstone；只影響小周的目錄，不刪除原始 GitHub 倉庫、GPT 對話或其他成果。名稱有歧義先確認。

## 下一步與每日紀錄（v0.4.0）

- 下一步沿用 inbox collection，單次行動的 payload.recurring='once'。欄位：id、text、bucket='today'、recurring、completed、completedDate、skippedDate=''、pinned=false、priorityRank（有限數字，數值越小越優先）、createdAt、updatedAt（Unix 毫秒）。完成後永久完成；還原時設 completed=false。不要用 daily 新建單次行動。
- 舊 recurring='daily' 或無 recurring 的紀錄保留為原每日待辦，不自動改寫或刪除。明確要求移入下一步時保留 ID，調整 recurring、狀態與 priorityRank。
- 每日紀錄沿用 settings collection；record_id/key 為 daily-record:<UUID>，payload 包含 key、id（UUID）、date（台灣 YYYY-MM-DD）、category（飲食／運動／心得／其他）、text、createdAt、updatedAt。不推測飲食或運動數據。刪除採既有 tombstone。
- 每次讀寫遵守前述已驗證 user_id 與 revision 規則。私人任務和生活內容只放入已授權的私人資料庫，不存入公開原始碼。
