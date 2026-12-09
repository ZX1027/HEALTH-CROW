# 系統設計說明書 v2.1
## 架構
HTML/CSS/JavaScript 靜態 Web App；固定 JSON 題庫與任務定義，LocalStorage 單一狀態鍵 healthgrow.v1。以本機 HTTP 靜態伺服器或 GitHub Pages（權限允許時）讀取 JSON，不依賴付費 API；離線展示備援為本機 HTTP。無後端、無帳號。
## 頁面與操作
| 頁面 | 內容與操作 | 對應 |
|---|---|---|
| P01 每日健康（首頁） | 日期、四張任務卡、n/4、用藥四時段、餐點照片即時本機保存、儲存／修改／取消、點數摘要、清除資料 | F01/F03 |
| P02 安全學習 | 三情境卡、本機動畫（播放／暫停／重看）、官方原片連結、每情境5題、短重點、單選、草稿回饋、本機紀錄及來源；未審標記 | F02 |
| P03 我的花園 | 餘額、植物與格數、四種操作、連續參與日數 | F03 |
底部固定三個文字導覽；各頁可自由返回。P01 儲存 → 更新紀錄及獎勵 → P02 選題 → 提交及解析 → P03 使用點數 → 返回首頁。非強制順序。
## 資料字典
| 實體 | 欄位與型別 | 規則 |
|---|---|---|
| healthRecord | date:string YYYY-MM-DD, taskId:string, value:object, completed:boolean | date+taskId 唯一；用藥時段與壓縮餐點照片依當日紀錄保存於 LocalStorage |
| scenario | `data/scenario-bank.js` 固定資料：id、title、三幕 animationSteps、videoUrl、keyPoints、questions、sourceUrl、approved:boolean | 官方原片可查證；本機動畫免外部解碼；未審僅草稿預覽 |
| question | id、prompt、options、correctIndex、explanation | 每情境5題；正式答案須審核 |
| attempt | date, scenarioId, questionId, optionIndex, correct:boolean, submittedAt, draftOnly:boolean | 每次草稿提交保留，不發點 |
| reward | key:string, date:string, points:integer | date+類型+ID唯一；每筆10 |
| garden | capacity:integer, plants:array of {id,level,waterCount} | 初始1格、1株、level=1、waterCount=0 |
| spend | id, action, plantId:string/null, cost:integer, at:string | 10/20/30/40 |
| state | version:1, records, attempts, rewards, garden, spends | 單一JSON；餘額由獎勵總和減支出總和計算 |
## 狀態及例外
每次操作先驗證，再複製狀態、更新紀錄與獎勵／花園、一次寫入；成功才更新畫面，失敗維持原狀。跨日以裝置本地日期計算，切頁及重新聚焦時刷新。連續日數從今天（今天未參與則從昨天）向前計算連續有獎勵日期；不扣既有點數。單分頁操作為MVP限制；不支援多分頁同時寫入。損壞資料提示並要求確認重設，不靜默覆蓋。
## UI 與素材
奶綠、米白底色，深綠文字；正文20px、按鈕48px以上、高對比4.5:1目標。花園示意使用自製SVG，非正式介面。所有圖片附替代文字；錯誤提示文字化。參考 assets/asset-manifest.csv；題庫未審前僅展示流程。
## 安全與驗證
不提供醫療判讀、用藥建議、即時避難指令或依服藥量計點；餐點照片僅供使用者自行記錄，不上傳或辨識。安全題庫與本機動畫未審前僅作草稿預覽，不發學習獎勵。本機動畫不需外部影片解碼；官方原片連結會另開 YouTube。健康、照片及練習紀錄仍只存本機。A01–A03 詳見需求，T07 驗證直式、橫式、360px、鍵盤、儲存失敗、跨日及重載。尚未完成專業審查。


## V2 補充設計
頁面狀態分為初始、輸入中、驗證失敗、儲存成功及儲存失敗。切頁前若有未儲存輸入，提示保留編輯或放棄；不自動計點。花園操作顯示成本與選定植物，確認後才寫入。資料讀取失敗時顯示重試，不使用空題庫假裝成功。
靜態原型見 assets/images/P01.svg、P02.svg、P03.svg；欄位見 docs/data-dictionary.md；測試見 tests/acceptance-cases.csv。所有圖示皆須搭配文字。