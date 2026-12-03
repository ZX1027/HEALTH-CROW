# 資料字典 V2.0
| 欄位 | 型別／例子 | 驗證 |
|---|---|---|
| date | string / 2026-11-26 | 裝置本地日 YYYY-MM-DD |
| taskId | enum / activity,bp,med,diet | 必須存在任務定義 |
| value.activityType | enum / walk,alternative | activity 專用 |
| value.systolic, value.diastolic | integer / 120,80 | 正整數、前者大於後者；不判讀 |
| value.status | enum / recorded,notApplicable | med 專用；後者不完成、不發點 |
| value.reviewed | boolean / true | diet 專用，true 才完成 |
| completed | boolean | 取消後 false，獎勵不追回 |
| scenario.id | string / fire,quake,fraud | 唯一 |
| scenario.options | array of {id,label} | 已審題至少兩選項 |
| scenario.correctId | string/null | 已審題須對應選項 |
| scenario.approved | boolean | 預設 false；人工確認才改 |
| scenario.source, explanation | string/null | 已審題不得空白 |
| attempt | date,scenarioId,optionId,correct,submittedAt | 只記有效正式提交 |
| reward.key | string / 2026-11-26:health:activity | 唯一，points 固定10 |
| garden.capacity | integer | 初始1，擴建+1 |
| plant.id,level,waterCount | string,integer,integer | ID唯一；等級>=1，澆水>=0 |
| spend | id,action,plantId,cost,at | ID唯一；成本依操作 |
| state.version | integer / 1 | 不支援版本不得靜默覆寫 |
餘額、進度及連續日數皆衍生計算，不另存重複欄位。所有示例為虛構。