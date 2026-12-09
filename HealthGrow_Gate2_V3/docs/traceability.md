# F→P→T 追溯表
| 需求 | 頁面／資料 | 任務 | 驗收證據（待產出） |
|---|---|---|---|
| F01 | P01 / healthRecord | T01–T03、T07 | A01 四類紀錄、錯誤、重載、跨日截圖與測試表 |
| F02 | P02 / scenario、question、attempt | T01、T04、T07、T08 | A02 三情境各5題、本機動畫與官方原片來源、草稿標示、作答紀錄及專業審查 |
| F03 | P01/P02/P03 / reward、garden、spend | T03–T07 | A03 首次獎勵、去重、四種支出、重載測試 |
| 共通 | P01–P03 / state | T01、T03、T07、T08 | 360px、鍵盤、對比、儲存失敗、清除確認、匿名試用 |


## V2 測試追溯
F01 → AT01–AT10、AT37–AT39；F02 → AT11–AT16、AT31–AT35、AT40；F03 → AT17–AT26；共用可及性與儲存安全 → AT27–AT30、AT36、AT41。詳細步驟見 tests/acceptance-cases.csv。