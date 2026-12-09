(function () {
  "use strict";

  window.HEALTHGROW_SCENARIO_BANK = [
    {
      id: "fire",
      title: "公共場所火災",
      reviewStatus: "待專業審查",
      approved: false,
      videoId: "clE9j_XDnso",
      videoTitle: "火災避難逃生要領 微學習影片",
      videoUrl: "https://www.youtube.com/watch?v=clE9j_XDnso",
      sourceTitle: "內政部消防署 NFA 官方影片",
      sourceUrl: "https://www.youtube.com/watch?v=clE9j_XDnso",
      animationSteps: [
        { icon: "🚨", caption: "聽到警報，先看出口標示。" },
        { icon: "🚶‍♀️ ➜ 🚪", caption: "依標示與現場指引前往安全出口。" },
        { icon: "🙋‍♀️", caption: "需要協助時，告知現場人員。" }
      ],
      keyPoints: [
        "先留意出口標示，遇到警報聽從現場人員指引。",
        "不要搭電梯，也不要回頭取物。",
        "不勉強進入濃煙；需要協助時告知工作人員或救援人員。"
      ],
      questions: [
        {
          id: "fire-1",
          prompt: "在公共場所聽到火警警報，哪個做法較合適？",
          options: ["先拍照傳給朋友", "聽從現場指示，前往安全出口", "搭電梯快速離開"],
          correctIndex: 1,
          explanation: "先注意現場指引與安全出口。"
        },
        {
          id: "fire-2",
          prompt: "火警時要離開樓層，應優先怎麼做？",
          options: ["依標示與現場指引使用安全逃生路線", "使用電梯", "回座位等候，不理會警報"],
          correctIndex: 0,
          explanation: "依出口標示及現場人員指示選擇安全路線。"
        },
        {
          id: "fire-3",
          prompt: "平常走的出口已被濃煙擋住，怎麼辦？",
          options: ["直接穿過濃煙", "改走安全替代路線並求助", "搭電梯離開"],
          correctIndex: 1,
          explanation: "不要勉強進入濃煙；改走安全路線並尋求協助。"
        },
        {
          id: "fire-4",
          prompt: "離開火場後才想到重要物品還在裡面，怎麼做？",
          options: ["回去拿", "請救援人員協助，不自行折返", "趁沒人注意快速跑回去"],
          correctIndex: 1,
          explanation: "離開危險區後不要折返取物。"
        },
        {
          id: "fire-5",
          prompt: "長者行動較慢、需要協助疏散時，較合適的做法是？",
          options: ["勉強自己跑下樓", "告知工作人員或救援人員需要協助", "躲起來不告訴任何人"],
          correctIndex: 1,
          explanation: "提早告知現場人員需求，依現場安全安排求助。"
        }
      ]
    },
    {
      id: "quake",
      title: "地震",
      reviewStatus: "待專業審查",
      approved: false,
      videoId: "bWeoWObUAvA",
      videoTitle: "地震避難趴下掩護穩住（常規版30秒）",
      videoUrl: "https://www.youtube.com/watch?v=bWeoWObUAvA",
      sourceTitle: "內政部消防署 NFA 官方影片",
      sourceUrl: "https://www.youtube.com/watch?v=bWeoWObUAvA",
      animationSteps: [
        { icon: "🌎 〰️", caption: "地面開始搖晃，先保護自己。" },
        { icon: "🧎‍♀️ 🛡️", caption: "就近趴下、掩護、穩住。" },
        { icon: "🧍‍♀️ ✓", caption: "搖晃停止後，留意官方訊息。" }
      ],
      keyPoints: [
        "室內搖晃時：趴下、掩護、穩住。",
        "遠離玻璃與可能掉落的物品，保護頭部。",
        "搖晃停止後，留意官方訊息與後續提醒。"
      ],
      questions: [
        {
          id: "quake-1",
          prompt: "人在室內，地面開始搖晃，記得哪三個動作？",
          options: ["趴下、掩護、穩住", "跑向電梯、按樓層、等門開", "站在窗邊觀察"],
          correctIndex: 0,
          explanation: "消防署宣導的抗震口訣是「趴下、掩護、穩住」。"
        },
        {
          id: "quake-2",
          prompt: "地震時人在窗戶旁，較合適的做法是？",
          options: ["靠近玻璃看外面", "保護頭部，避開玻璃與可能掉落物", "立刻伸手打開窗戶"],
          correctIndex: 1,
          explanation: "留意周遭可能掉落或破裂的物品，先保護自己。"
        },
        {
          id: "quake-3",
          prompt: "室內搖晃還沒停止，應該先做什麼？",
          options: ["跑去樓梯或電梯", "就近掩護並穩住", "衝到陽台"],
          correctIndex: 1,
          explanation: "搖晃時先就近保護自己，不急著移動。"
        },
        {
          id: "quake-4",
          prompt: "人在戶外遇到地震，哪個位置較適合暫避？",
          options: ["建築物外牆旁", "遠離建築物與可能掉落物的空曠處", "招牌下方"],
          correctIndex: 1,
          explanation: "戶外應留意周遭掉落風險，選擇較開闊的位置。"
        },
        {
          id: "quake-5",
          prompt: "地震搖晃停止後，下一步較合適的是？",
          options: ["搭電梯離開", "留意官方訊息，並注意後續搖晃", "立刻進入受損建築物"],
          correctIndex: 1,
          explanation: "依官方訊息行動，並留意後續提醒。"
        }
      ]
    },
    {
      id: "fraud",
      title: "疑似詐騙",
      reviewStatus: "待專業審查",
      approved: false,
      videoId: "-RaNTJ5pabY",
      videoTitle: "冷靜想想反詐系列 EP4：可疑電話先掛斷，165 系統馬上查",
      videoUrl: "https://www.youtube.com/watch?v=-RaNTJ5pabY",
      sourceTitle: "內政部警政署刑事警察局 CIB 官方影片",
      sourceUrl: "https://www.youtube.com/watch?v=-RaNTJ5pabY",
      animationSteps: [
        { icon: "📞 ❓", caption: "陌生來電要求匯款或個人資料。" },
        { icon: "📴", caption: "先掛斷，不提供密碼或驗證碼。" },
        { icon: "☎️ 165", caption: "改用官方管道查證、求助。" }
      ],
      keyPoints: [
        "接到可疑來電，先冷靜，不依電話指示轉帳。",
        "掛斷後，透過官方管道查證；可撥165諮詢。",
        "不要點陌生連結，也不要提供密碼或驗證碼。"
      ],
      questions: [
        {
          id: "fraud-1",
          prompt: "陌生來電說親友出事，要求你立刻匯款，怎麼做？",
          options: ["先匯款再說", "掛斷後用熟悉的電話聯絡親友查證", "照對方指示保密"],
          correctIndex: 1,
          explanation: "先掛斷並透過自己知道的聯絡方式查證，不依陌生來電匯款。"
        },
        {
          id: "fraud-2",
          prompt: "來電者說帳戶有問題，要求你提供密碼或簡訊驗證碼，怎麼做？",
          options: ["先提供，避免帳戶被鎖", "不要提供，掛斷後找官方管道查證", "請對方替你輸入"],
          correctIndex: 1,
          explanation: "不要把密碼或驗證碼交給未查證的來電者。"
        },
        {
          id: "fraud-3",
          prompt: "收到陌生簡訊，附連結要你登入銀行帳戶，怎麼做？",
          options: ["先不要點，改用銀行官方App或電話查證", "點開連結輸入資料", "把訊息轉給朋友幫忙點"],
          correctIndex: 0,
          explanation: "不要透過陌生連結輸入資料，改走官方管道查證。"
        },
        {
          id: "fraud-4",
          prompt: "陌生人要求安裝遠端操控App來「協助處理帳戶」，怎麼做？",
          options: ["依指示安裝", "停止操作，找可信任的人或165查證", "把手機交給對方遠端操作"],
          correctIndex: 1,
          explanation: "不依陌生人的指示安裝或開放遠端操控。"
        },
        {
          id: "fraud-5",
          prompt: "如果已經匯款或提供帳戶資料，應該怎麼做？",
          options: ["先等幾天看看", "儘快聯絡銀行官方客服與警方求助", "再匯一筆錢才能取消"],
          correctIndex: 1,
          explanation: "儘快透過官方管道求助；可撥165諮詢。"
        }
      ]
    }
  ];
}());
