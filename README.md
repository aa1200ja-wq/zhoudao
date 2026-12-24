# 周到｜小助手

個人使用的 Local-first PWA，先解決「專案做到哪、下一步是什麼、Prompt／素材放哪裡」的續接問題。

## v0.2.4
- 本機資料交易確認完成後快速觸發同步；離線、背景狀態保留資料。
- 雲端 Realtime 通知自動觸發原有雙向版本比較，保留 15 秒定期同步備援。
- 登入與啟用同步後即可透過授權的 Supabase 連線由 ChatGPT 查詢或寫入。
- 參考 [ChatGPT 操作規範](supabase/agent-operations.md)；首次帳號驗證與手機端到端驗收仍需使用者完成。

## v0.2.0
- 保留五項入口、首頁人物、IndexedDB 與 JSON 備份
- 設定內可上傳或恢復首頁背景及人物圖片
- CSS 人物呼吸動畫：預設幅度 7.5%、週期 5 秒，可自行設定
- 移除本機 AI 模型與 Worker
- 新增 Supabase 登入、明確啟用雲端同步、私有資料及圖片同步
- 連線時每 15 秒檢查同步，離線持續本機操作，衝突由使用者選擇
- 既有待辦與活動流水號遷移至 UUID，避免跨裝置 ID 衝突

## 本機啟動

~~~bash
git clone https://github.com/aa1200ja-wq/zhoudao.git
cd zhoudao
npm install
npm run dev
~~~

瀏覽器開啟 Vite 顯示的 localhost 網址即可。

## 資料流
手機／電腦 PWA → Dexie IndexedDB → 連線時自動同步 → Supabase 私人資料與 Storage。
未登入或未啟用同步時資料保留本機，不會自動上傳。
登入使用原專案所有者電子郵件，首次須建立帳號並完成驗證。
在升級或啟用同步前，請先匯出 JSON 備份。
雲端衝突會暫停該筆並提示保留哪一版，不會無提示覆蓋。
GitHub 僅存放程式碼，前端只使用 publishable key，私有紀錄受 RLS 保護。
API 使用 Supabase，六類資料以 collection 與 JSON payload 儲存，圖檔放私人 bucket。
