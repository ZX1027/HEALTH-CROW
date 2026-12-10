# HealthGrow 安心樂活

以高齡者為主要使用者的每日健康促進平台原型，將健康任務、公共安全情境練習和虛擬花園串成簡單的日常循環。

## 開始使用

直接用瀏覽器開啟 [`src/index.html`](src/index.html)。也可開啟 [`HealthGrow-standalone.html`](HealthGrow-standalone.html)，使用內嵌樣式、程式與圖片的單檔版本。應用不需安裝套件或連線服務；資料保存在目前瀏覽器的 LocalStorage。若瀏覽器限制 `file://` 頁面的本機儲存，請使用本機靜態伺服器開啟專案。

## 目前功能

- 每日活動、血壓格式紀錄、早上／中午／晚上／睡前用藥時段，以及早餐、午餐、晚餐、點心、消夜的本機餐點照片。
- 首次有效紀錄每日每類獲得 10 顆星星，依固定成本種植、澆水、擴建及升級花園。
- 火災、地震、疑似詐騙各 5 題草稿練習、免外掛的本機情境動畫、官方原片連結與本機答題紀錄。
- 直式、橫式版面自動調整，包含短高度橫向手機；安全情境動畫不依賴 YouTube 播放器或影片解碼器。
- 紀錄與縮小後的餐點照片只保存在本機；不要求姓名、藥名或劑量，不提供健康判讀或用藥建議，也不會分析或上傳照片。

安全題庫與本機情境動畫尚未經專業審查；題目、答案、動畫及解析只供草稿預覽，不屬於實際應變指引、不發放學習點數。官方原片連結會開啟 YouTube 並需要網路。請勿把內容當成緊急或專業建議。

## 專案內容

- [`src/`](src/)：可互動的 HTML/CSS/JavaScript 原型
- [`docs/requirements.md`](docs/requirements.md)、[`docs/design.md`](docs/design.md)：需求與設計規格
- [`data/`](data/)：虛構的示範資料
- [`tests/acceptance-cases.csv`](tests/acceptance-cases.csv)：驗收案例；尚未逐項完成驗收
- [`assets/`](assets/)：視覺素材及來源

本原型是展示用途，並未經正式使用者試驗或專業內容審核。
最新成果預覽連結：https://zen-garden-care.base44.app
