/**
 * ATM 15" Pure-Touch Simulator — Single Source of Truth Configuration
 *
 * 所有展示假資料、語音編號／文案、逾時秒數、錯誤提示變化與畫面流向皆集中於此檔，
 * 後續與廠商討論定案後，直接修改本檔即可同步更新所有畫面與說明框。
 */
window.ATM_CONFIG = {
  /** 專案共用介面規範（後續所有輸入欄位檢核錯誤皆沿用此格式） */
  UI_CONVENTIONS: {
    inputValidationError: {
      inputFill: "#FDE4E6",
      inputBorder: "#F25C66",
      textColorZh: "#FFA726",
      textColorEn: "#FFB74D",
      rule: "所有輸入框檢核錯誤統一呈現：輸入框轉為淡紅底紅框（.is-field-error）並震動，錯誤訊息以無外框橘色中英文字直接顯示於欄位正下方（.input-error-slot / .input-error-msg）。",
    },
  },

  DEMO_DATA: {
    validPin: "123456", // 預設測試密碼（後續可調整）
    maxPinAttempts: 3,
    accountNo: "0012-3456-789012",
    maskedAccountNo: "0012-****-9012",
    bankName: {
      zh: "示範銀行",
      en: "Demo Bank",
    },
    initialBalance: 58400,
    fee: 0, // 本行提款免手續費
    singleLimit: 20000,
    dailyLimit: 100000,
    quickAmounts: [1000, 2000, 3000, 5000, 10000],
    availableDenominations: [1000, 100],
    atmId: "029128-1J3",
    branchCode: "082",
    hotline: "0800-000-123",
    standbyAnnouncement: {
      zh: "公告：系統於2026/01/01 00:00-01:00進行維護，將暫停各項服務，敬請見諒",
      en: "Notice: Scheduled maintenance 2026/01/01 00:00–01:00. Services paused.",
    },
    standbyHeroTitle: {
      zh: "離天空最近的據點",
      en: "Highest Branch Above the Clouds",
    },
    standbyHeroLocation: {
      zh: "嘉義阿里山示範據點",
      en: "Alishan Demo Branch",
    },
    standbyServiceAlert: {
      zh: "暫停提款、存款、補摺、明細表列印服務",
      en: "Suspension of withdrawal, deposit, passbook update, and paper receipt services.",
    },
    isPlaceholderNotice: {
      zh: "目前為示範用假資料（密碼 123456、餘額 NT$58,400），後續開發階段可依需求調整。",
      en: "Placeholder demo data (PIN: 123456, Balance: NT$58,400). Editable in src/config.js.",
    },
  },

  SCREEN_ORDER: [
    "S01_IDLE",
    "S02_READING_CARD",
    "S03_PIN_ENTRY",
    "S03B_FACE_CHECK",
    "S04_VERIFYING",
    "S05_MAIN_MENU",
    "S05B_WITHDRAW_AMOUNT",
    "S05C_BALANCE_RESULT",
    "S06_PROCESSING",
    "S07_COUNTING_CASH",
    "S08_RESULT",
    "S09_TAKE_CARD",
    "S10_TAKE_CASH",
    "S11_TAKE_RECEIPT",
    "S12_THANK_YOU",
  ],

  SCREENS: {
    S01_IDLE: {
      id: "S01_IDLE",
      stepIndex: 1,
      stageLabel: { zh: "待機階段", en: "Standby" },
      title: { zh: "待機頁", en: "Standby Screen" },
      voiceCode: "V-001",
      voiceText: {
        zh: "歡迎光臨，請插入金融卡或點選螢幕服務項目。",
        en: "Welcome. Please insert your card or select a service on the screen.",
      },
      timeoutSec: 0,
      timeoutLabel: { zh: "無（待機輪播）", en: "None (Idle Loop)" },
      timeoutBehavior: {
        zh: "持續輪播廣告與防詐提醒；觸控語言切換若 30 秒無操作自動恢復繁體中文。",
        en: "Continuously rotates promotional banners; language reverts to Traditional Chinese after 30s idle.",
      },
      systemNote: {
        zh: "硬體監聽插卡槽感應器；支援螢幕右下角直接切換繁中／英文，點選右側「請插入金融卡」圖示即可模擬插卡。",
        en: "Hardware listens to card-reader sensor. Tap the glowing card slot on the right to simulate card insertion.",
      },
      errorSpecs: [
        {
          code: "E-CARD-01",
          trigger: { zh: "卡片插反或晶片異常", en: "Card inserted upside down / chip unreadable" },
          uiChange: {
            zh: "畫面中央彈出黃色警告卡，插卡槽箭頭改為紅色閃爍並退回卡片。",
            en: "Amber warning overlay appears; card slot arrow flashes red and ejects card.",
          },
          text: {
            zh: "卡片無法讀取，請確認晶片面朝上並重新插入。",
            en: "Unable to read card. Please insert with chip facing up.",
          },
          severity: "warning",
        },
        {
          code: "E-SYS-01",
          trigger: { zh: "暫停提款／補鈔維護", en: "Out of service / low cash" },
          uiChange: {
            zh: "插卡按鈕灰階鎖定，顯示紅色「暫停服務」狀態標籤。",
            en: "Insert-card action is disabled with a red 'Temporarily Unavailable' banner.",
          },
          text: {
            zh: "本機台暫停服務，造成不便敬請見諒。",
            en: "This ATM is temporarily out of service. We apologize for the inconvenience.",
          },
          severity: "error",
        },
      ],
      transitions: [
        { label: { zh: "插入金融卡", en: "Insert Card" }, target: "S02_READING_CARD" },
      ],
    },

    S02_READING_CARD: {
      id: "S02_READING_CARD",
      stepIndex: 2,
      stageLabel: { zh: "讀卡階段", en: "Card Reading" },
      title: { zh: "卡片讀取中", en: "Reading Card" },
      voiceCode: "V-002",
      voiceText: {
        zh: "卡片讀取中，請稍候。",
        en: "Reading your card. Please wait a moment.",
      },
      timeoutSec: 2.5,
      isAutoAdvance: true,
      autoTarget: "S03_PIN_ENTRY",
      timeoutLabel: { zh: "自動跳轉（2.5 秒）", en: "Auto-advance (2.5s)" },
      timeoutBehavior: {
        zh: "讀卡完成後自動進入輸入密碼頁；展示時若關閉「自動過場」，可點擊畫面手動繼續。",
        en: "Advances automatically to PIN Entry once chip reading completes; click screen to skip manually.",
      },
      systemNote: {
        zh: "執行 EMV／晶片卡 ATR 與金融卡帳號讀取；下方顯示行銷宣導橫幅降低等候焦慮。",
        en: "Performs EMV chip ATR handshake and reads account metadata. Bottom banner fills wait time.",
      },
      errorSpecs: [
        {
          code: "E-READ-01",
          trigger: { zh: "讀卡逾時／晶片毀損", en: "Card read timeout / damaged chip" },
          uiChange: {
            zh: "讀取進度條轉紅停止，彈出退卡導引提示框。",
            en: "Progress indicator turns red and displays card-eject modal.",
          },
          text: {
            zh: "讀取卡片失敗，請取回金融卡或洽發卡銀行。",
            en: "Card read failed. Please take your card and contact your bank.",
          },
          severity: "error",
        },
      ],
      transitions: [
        { label: { zh: "完成讀卡", en: "Card Ready" }, target: "S03_PIN_ENTRY" },
      ],
    },

    S03_PIN_ENTRY: {
      id: "S03_PIN_ENTRY",
      stepIndex: 3,
      stageLabel: { zh: "身分驗證", en: "Authentication" },
      title: { zh: "輸入晶片金融卡密碼", en: "Enter Card PIN" },
      voiceCode: "V-003",
      voiceText: {
        zh: "請輸入您的晶片金融卡密碼，輸入完畢請按確認鍵。",
        en: "Please enter the PIN of your card and press Confirm when finished.",
      },
      pinNotices: {
        withFace: {
          zh: "為保障交易安全，<br>請您暫時將臉部遮蔽物移除",
          en: "Please remove face coverings<br>temporarily.",
        },
        withoutFace: {
          zh: "請勿依他人指示操作。<br>替不法集團交易恐觸犯刑責",
          en: "Beware of scams. Illegal use will<br>result in legal liability.",
        },
      },
      timeoutSec: 30,
      timeoutLabel: { zh: "30 秒", en: "30 seconds" },
      timeoutBehavior: {
        zh: "倒數結束彈出「是否繼續操作？」警示視窗（再給 10 秒），逾期自動退卡並回待機頁。",
        en: "Shows a 10-second continuation prompt at 0s; ejects card and returns to Standby if unanswered.",
      },
      systemNote: {
        zh: "支援 6-12 碼遮蔽顯示（●）。右上角警示徽章依機台類型自動切換：含臉部辨識機台（開啟「人臉辨識分支」）提示移除臉部遮蔽物；一般機台則顯示防詐騙刑責提醒。",
        en: "Supports 6–12 masked digits. Top-right siren pill adapts by terminal type: face-recognition ATMs prompt removing face coverings; standard ATMs display an anti-fraud warning.",
      },
      errorSpecs: [
        {
          code: "E-PIN-01",
          trigger: { zh: "未滿 6 碼按下確認", en: "Confirm pressed with < 6 digits" },
          uiChange: {
            zh: "密碼輸入框轉為淡紅底紅框並左右震動，欄位下方以橘色中英文字提示錯誤（不扣除錯誤次數）。",
            en: "PIN box turns soft pink-red with red border and shakes; orange bilingual text appears directly below the field.",
          },
          text: {
            zh: "請輸入 6-12 位數晶片金融卡密碼。",
            en: "Please enter 6–12 digits for your PIN.",
          },
          severity: "warning",
        },
        {
          code: "E-PIN-02",
          trigger: { zh: "密碼錯誤（第 1～2 次）", en: "Incorrect PIN (Attempt 1–2)" },
          uiChange: {
            zh: "密碼輸入框清空並轉為淡紅底紅框，欄位下方以橘色中英文字顯示錯誤與鎖卡提醒。",
            en: "PIN box clears and turns soft pink-red with red border; orange bilingual error & card-block notice appears below the field.",
          },
          text: {
            zh: "密碼錯誤，請重新輸入，如連續3次輸入錯誤將鎖卡",
            en: "PIN error, please try again. If you enter your PIN incorrectly 3 times in a row, the card will be blocked.",
          },
          severity: "error",
        },
        {
          code: "E-PIN-03",
          trigger: { zh: "連續錯誤達 3 次（鎖卡）", en: "3 consecutive wrong PINs (Card Locked)" },
          uiChange: {
            zh: "顯示全螢幕高風險紅色警示卡片，鎖定數字鍵盤並引導按「退卡結束」。",
            en: "Full critical modal locks keypad and guides user to retrieve card.",
          },
          text: {
            zh: "密碼連續錯誤已達 3 次，為保障安全暫停交易並退回卡片，請洽客服處理。",
            en: "PIN entered incorrectly 3 times. Card will be ejected for your protection.",
          },
          severity: "critical",
        },
      ],
      transitions: [
        { label: { zh: "驗證通過（含人臉）", en: "Valid (Face Branch)" }, target: "S03B_FACE_CHECK" },
        { label: { zh: "驗證通過（略過人臉）", en: "Valid (Skip Face)" }, target: "S04_VERIFYING" },
        { label: { zh: "取消退卡", en: "Cancel / Eject" }, target: "S09_TAKE_CARD" },
      ],
    },

    S03B_FACE_CHECK: {
      id: "S03B_FACE_CHECK",
      stepIndex: 4,
      stageLabel: { zh: "防詐檢核（選用分支）", en: "Anti-Fraud Check" },
      title: { zh: "防詐騙人臉辨識", en: "Face Verification" },
      voiceCode: "V-003B",
      voiceText: {
        zh: "為保障您的交易安全，請脫下口罩、墨鏡與安全帽，正視螢幕上方鏡頭。",
        en: "For your security, please remove masks, sunglasses, and helmets and look at the camera.",
      },
      timeoutSec: 30,
      timeoutLabel: { zh: "30 秒", en: "30 seconds" },
      timeoutBehavior: {
        zh: "逾時提示「未完成臉部辨識，是否繼續？」；可於展示控制列開關此分支。",
        en: "Prompts on timeout. Branch can be toggled on/off from the top Demo Control Bar.",
      },
      systemNote: {
        zh: "對應流程圖下方分支：中央藍色掃描框顯示即時鏡頭畫面，左右兩側以紅叉圖示提醒勿戴口罩／墨鏡／安全帽。",
        en: "Matches lower branch in flowchart: centered scan frame with crossed-out mask/helmet icons.",
      },
      errorSpecs: [
        {
          code: "E-FACE-01",
          trigger: { zh: "偵測到遮蔽物（口罩／安全帽）", en: "Face obstruction detected" },
          uiChange: {
            zh: "人臉定位框由藍色轉為紅色並閃爍，對應遮蔽物紅叉圖示放大強調。",
            en: "Scan frame turns red and highlights obstruction warning banner.",
          },
          text: {
            zh: "偵測到臉部遮蔽物，請脫下口罩、墨鏡或安全帽後重新辨識。",
            en: "Obstruction detected. Please remove mask, sunglasses, or helmet and retry.",
          },
          severity: "warning",
        },
      ],
      transitions: [
        { label: { zh: "辨識通過", en: "Verification Passed" }, target: "S04_VERIFYING" },
        { label: { zh: "取消退卡", en: "Cancel / Eject" }, target: "S09_TAKE_CARD" },
      ],
    },

    S04_VERIFYING: {
      id: "S04_VERIFYING",
      stepIndex: 5,
      stageLabel: { zh: "主機連線", en: "Host Verification" },
      title: { zh: "身分驗證／處理中", en: "Verifying Credentials" },
      voiceCode: "V-004",
      voiceText: {
        zh: "交易處理中，請稍候。",
        en: "Verifying your request. Please wait.",
      },
      timeoutSec: 2,
      isAutoAdvance: true,
      autoTarget: "S05_MAIN_MENU",
      timeoutLabel: { zh: "自動跳轉（2 秒）", en: "Auto-advance (2s)" },
      timeoutBehavior: {
        zh: "主機回覆驗證成功後自動進入主選單（對應流程圖黃色節點「密碼驗證／主機檢核」）。",
        en: "Automatically proceeds to Main Menu upon host approval.",
      },
      systemNote: {
        zh: "送出 PIN Block 與人臉檢核結果至財金／核心主機進行驗證。",
        en: "Transmits encrypted PIN block and optional face check result to host.",
      },
      errorSpecs: [
        {
          code: "E-NET-01",
          trigger: { zh: "主機連線逾時", en: "Host connection timeout" },
          uiChange: {
            zh: "讀取動畫停止，顯示網路異常圖示與退卡按鈕。",
            en: "Spinner stops; network error panel displays retry / eject options.",
          },
          text: {
            zh: "系統連線忙碌中，請稍後再試或取回卡片。",
            en: "Host connection timed out. Please try again later.",
          },
          severity: "error",
        },
      ],
      transitions: [
        { label: { zh: "進入主選單", en: "Main Menu" }, target: "S05_MAIN_MENU" },
      ],
    },

    S05_MAIN_MENU: {
      id: "S05_MAIN_MENU",
      stepIndex: 6,
      stageLabel: { zh: "選擇交易", en: "Select Service" },
      title: { zh: "主選單／服務項目", en: "Main Menu" },
      voiceCode: "V-005",
      voiceText: {
        zh: "請選擇您所需的交易項目，如需快速提款請直接點選左側金額。",
        en: "Please select a service, or choose a quick withdrawal amount on the left.",
      },
      timeoutSec: 45,
      timeoutLabel: { zh: "45 秒", en: "45 seconds" },
      timeoutBehavior: {
        zh: "45 秒無觸控操作跳出續辦提醒視窗（10 秒），未回應則自動退卡。",
        en: "Shows 10-second prompt after 45s idle; auto-ejects card if unanswered.",
      },
      systemNote: {
        zh: "左側提供 5 組常用「快速提款」白底按鈕（點選即直達交易處理），右側為 2×3「服務項目」方格與下方宣導橫幅。",
        en: "Left column: 5 quick cash buttons. Right grid: 2×3 service tiles plus promotional banner.",
      },
      errorSpecs: [
        {
          code: "E-AMT-03",
          trigger: { zh: "快速提款餘額不足", en: "Insufficient balance on quick cash" },
          uiChange: {
            zh: "被點選金額鈕閃爍紅框，畫面中央浮出紅色「餘額不足」提示條。",
            en: "Selected amount highlights red and displays insufficient-balance banner.",
          },
          text: {
            zh: "帳戶可用餘額不足，請重新選擇金額或查詢餘額。",
            en: "Insufficient available balance. Please select another amount.",
          },
          severity: "error",
        },
        {
          code: "E-SVC-01",
          trigger: { zh: "點選非第一階段功能", en: "Phase-2 service tile clicked" },
          uiChange: {
            zh: "顯示柔和藍色提示訊息條，不中斷當前主選單操作。",
            en: "Shows non-blocking informational toast without leaving the menu.",
          },
          text: {
            zh: "目前原型優先展示「提款／快速提款」與「餘額查詢」完整流程，其餘項目可於下階段擴充。",
            en: "This prototype highlights Withdrawal and Balance Inquiry. Other services can be expanded next.",
          },
          severity: "info",
        },
      ],
      transitions: [
        { label: { zh: "快速提款 → 處理中", en: "Quick Cash → Processing" }, target: "S06_PROCESSING" },
        { label: { zh: "自訂提款金額", en: "Custom Withdrawal" }, target: "S05B_WITHDRAW_AMOUNT" },
        { label: { zh: "餘額查詢", en: "Balance Inquiry" }, target: "S05C_BALANCE_RESULT" },
        { label: { zh: "退出／退卡", en: "Exit / Eject Card" }, target: "S09_TAKE_CARD" },
      ],
    },

    S05B_WITHDRAW_AMOUNT: {
      id: "S05B_WITHDRAW_AMOUNT",
      stepIndex: 6,
      stageLabel: { zh: "提款金額", en: "Withdrawal Amount" },
      title: { zh: "輸入自訂提款金額", en: "Enter Amount" },
      voiceCode: "V-005B",
      voiceText: {
        zh: "請輸入提款金額，限千元鈔且單筆上限兩萬元，輸入完畢請按確認鍵。",
        en: "Please enter your withdrawal amount in multiples of NT$1,000, up to NT$20,000.",
      },
      timeoutSec: 45,
      timeoutLabel: { zh: "45 秒", en: "45 seconds" },
      timeoutBehavior: {
        zh: "逾時跳出續辦提醒視窗（10 秒），未回應自動退卡。",
        en: "Prompts on timeout with 10s grace window before ejecting card.",
      },
      systemNote: {
        zh: "提供純觸控數字鍵盤與常用金額快選標籤；即時顯示千分位與千元倍數檢核提示。",
        en: "Touch numeric keypad with quick chips, thousand separators, and live limit guidance.",
      },
      errorSpecs: [
        {
          code: "E-AMT-01",
          trigger: { zh: "金額非 1,000 元倍數或為 0", en: "Amount not a multiple of 1,000" },
          uiChange: {
            zh: "金額輸入框轉為淡紅底紅框並左右震動，欄位下方以橘色中英文字提示錯誤訊息。",
            en: "Amount box turns soft pink-red with red border and shakes; orange bilingual error text appears below the field.",
          },
          text: {
            zh: "本機台僅提供千元鈔，請輸入 1,000 的整數倍金額。",
            en: "This ATM dispenses NT$1,000 notes only. Please enter a multiple of 1,000.",
          },
          severity: "warning",
        },
        {
          code: "E-AMT-02",
          trigger: { zh: "超過單筆上限 NT$20,000", en: "Exceeds single limit (NT$20,000)" },
          uiChange: {
            zh: "金額輸入框轉為淡紅底紅框並左右震動，欄位下方以橘色中英文字提示超過上限。",
            en: "Amount box turns soft pink-red with red border and shakes; orange bilingual limit error appears below the field.",
          },
          text: {
            zh: "已超過本行單筆提款上限 NT$20,000，請重新輸入。",
            en: "Amount exceeds the single withdrawal limit of NT$20,000.",
          },
          severity: "error",
        },
        {
          code: "E-AMT-03",
          trigger: { zh: "帳戶可用餘額不足", en: "Insufficient account balance" },
          uiChange: {
            zh: "金額輸入框轉為淡紅底紅框並左右震動，欄位下方以橘色中英文字提示餘額不足。",
            en: "Amount box turns soft pink-red with red border and shakes; orange bilingual balance error appears below the field.",
          },
          text: {
            zh: "帳戶可用餘額不足，請重新輸入較小金額。",
            en: "Insufficient available balance. Please enter a lower amount.",
          },
          severity: "error",
        },
      ],
      transitions: [
        { label: { zh: "確認金額 → 處理中", en: "Confirm → Processing" }, target: "S06_PROCESSING" },
        { label: { zh: "回主選單", en: "Back to Menu" }, target: "S05_MAIN_MENU" },
      ],
    },

    S05C_BALANCE_RESULT: {
      id: "S05C_BALANCE_RESULT",
      stepIndex: 7,
      stageLabel: { zh: "餘額查詢", en: "Balance Inquiry" },
      title: { zh: "帳戶餘額查詢結果", en: "Balance Result" },
      voiceCode: "V-005C",
      voiceText: {
        zh: "已為您查詢帳戶餘額，如需其他服務請按回主選單，或選擇是否列印明細表並退卡。",
        en: "Your balance is displayed on screen. Choose to print a receipt or return to the main menu.",
      },
      timeoutSec: 30,
      timeoutLabel: { zh: "30 秒", en: "30 seconds" },
      timeoutBehavior: {
        zh: "逾時提示後自動退卡並返回待機頁。",
        en: "Prompts on timeout, then ejects card and returns to Standby.",
      },
      systemNote: {
        zh: "支援右上角「隱藏餘額／顯示餘額」即時遮蔽，並可選擇「列印明細表退卡」、「不列印退卡」或「繼續其他交易」。",
        en: "Includes live balance mask toggle, receipt choice, and continue-transaction button.",
      },
      errorSpecs: [],
      transitions: [
        { label: { zh: "列印明細表退卡", en: "Print Receipt & Exit" }, target: "S09_TAKE_CARD" },
        { label: { zh: "回主選單", en: "Back to Menu" }, target: "S05_MAIN_MENU" },
      ],
    },

    S06_PROCESSING: {
      id: "S06_PROCESSING",
      stepIndex: 7,
      stageLabel: { zh: "交易執行", en: "Processing" },
      title: { zh: "交易處理中", en: "Processing Transaction" },
      voiceCode: "V-006",
      voiceText: {
        zh: "交易處理中，請稍候。",
        en: "Your transaction is being processed. Please wait.",
      },
      timeoutSec: 2,
      isAutoAdvance: true,
      autoTarget: "S07_COUNTING_CASH",
      timeoutLabel: { zh: "自動跳轉（2 秒）", en: "Auto-advance (2s)" },
      timeoutBehavior: {
        zh: "主機完成帳務扣款後自動進入數鈔頁。",
        en: "Automatically proceeds to Counting Cash once ledger debit succeeds.",
      },
      systemNote: {
        zh: "對應流程圖黃色節點「提款電文送出／帳務扣款」，此階段禁止使用者取消避免帳務不一致。",
        en: "Executes core banking debit authorization; cancellation disabled to prevent reconciliation mismatches.",
      },
      errorSpecs: [
        {
          code: "E-TXN-01",
          trigger: { zh: "主機拒絕／超過當日限額", en: "Host declined / daily limit exceeded" },
          uiChange: {
            zh: "顯示交易失敗卡片並列出回應碼，提供回主選單或退卡。",
            en: "Displays decline reason and response code with menu/eject actions.",
          },
          text: {
            zh: "交易未完成（超過今日累積提款限額 NT$100,000），請洽發卡行。",
            en: "Transaction declined: Daily withdrawal limit exceeded.",
          },
          severity: "error",
        },
      ],
      transitions: [
        { label: { zh: "扣款成功 → 數鈔", en: "Approved → Counting" }, target: "S07_COUNTING_CASH" },
      ],
    },

    S07_COUNTING_CASH: {
      id: "S07_COUNTING_CASH",
      stepIndex: 8,
      stageLabel: { zh: "出鈔準備", en: "Dispensing Prep" },
      title: { zh: "數鈔中", en: "Counting Cash" },
      voiceCode: "V-007",
      voiceText: {
        zh: "正在為您點鈔，請稍候。",
        en: "Counting your banknotes. Please wait.",
      },
      timeoutSec: 2.5,
      isAutoAdvance: true,
      autoTarget: "S08_RESULT",
      timeoutLabel: { zh: "自動跳轉（2.5 秒）", en: "Auto-advance (2.5s)" },
      timeoutBehavior: {
        zh: "鈔箱點鈔確認無誤後自動跳至「交易完成／明細確認」畫面。",
        en: "Automatically moves to Transaction Result once notes are staged.",
      },
      systemNote: {
        zh: "對應流程圖綠色吉祥物數鈔插畫；硬體層完成鈔票厚薄與張數檢核。",
        en: "Matches mascot counting-cash screen. Cash dispenser validates note count and integrity.",
      },
      errorSpecs: [
        {
          code: "E-DISP-01",
          trigger: { zh: "出鈔機構卡鈔／張數異常", en: "Dispenser jam / note error" },
          uiChange: {
            zh: "自動觸發沖正交易並顯示黃底異常提示與客服電話。",
            en: "Triggers host reversal and shows amber fault modal with support hotline.",
          },
          text: {
            zh: "出鈔異常，系統已自動沖正本次交易（未扣款），請取回卡片並洽客服。",
            en: "Dispensing error. This transaction has been reversed automatically.",
          },
          severity: "critical",
        },
      ],
      transitions: [
        { label: { zh: "點鈔完成", en: "Counting Complete" }, target: "S08_RESULT" },
      ],
    },

    S08_RESULT: {
      id: "S08_RESULT",
      stepIndex: 9,
      stageLabel: { zh: "交易完成", en: "Transaction Done" },
      title: { zh: "交易完成／明細確認", en: "Transaction Successful" },
      voiceCode: "V-008",
      voiceText: {
        zh: "交易已完成，請確認畫面資訊，並選擇是否列印交易明細表。",
        en: "Transaction successful. Please review the details and choose whether to print a receipt.",
      },
      timeoutSec: 30,
      timeoutLabel: { zh: "30 秒", en: "30 seconds" },
      timeoutBehavior: {
        zh: "若 30 秒未選擇是否列印明細表，系統預設「不列印明細表」並直接進入退卡步驟。",
        en: "Defaults to 'No Receipt' and moves to Take Card after 30s timeout.",
      },
      systemNote: {
        zh: "對應流程圖上下雙箭頭版本差異：右上角提供「隱藏餘額／顯示餘額」即時切換；底部左側白鈕「列印明細表」，右側金黃鈕「不列印明細表」。",
        en: "Supports live balance masking toggle (matching both flowchart variants). Left white button prints receipt; right gold button skips receipt.",
      },
      errorSpecs: [
        {
          code: "E-PRN-01",
          trigger: { zh: "明細表感熱紙用罄", en: "Receipt paper empty" },
          uiChange: {
            zh: "左側「列印明細表」鈕反灰並顯示提示標籤，僅保留「不列印明細表」。",
            en: "Print Receipt button is disabled with paper-out warning badge.",
          },
          text: {
            zh: "本機台明細紙已用罄，請選擇「不列印明細表」繼續取卡與取鈔。",
            en: "Receipt paper is out. Please select 'No Receipt' to continue.",
          },
          severity: "warning",
        },
      ],
      transitions: [
        { label: { zh: "列印明細表 → 取卡", en: "Print Receipt → Card" }, target: "S09_TAKE_CARD" },
        { label: { zh: "不列印明細表 → 取卡", en: "No Receipt → Card" }, target: "S09_TAKE_CARD" },
      ],
    },

    S09_TAKE_CARD: {
      id: "S09_TAKE_CARD",
      stepIndex: 10,
      stageLabel: { zh: "取物 1/3", en: "Collect 1/3" },
      title: { zh: "請取回金融卡", en: "Please Take Your Card" },
      voiceCode: "V-009",
      voiceText: {
        zh: "請取回您的金融卡。",
        en: "Please take your card.",
      },
      timeoutSec: 30,
      timeoutLabel: { zh: "30 秒", en: "30 seconds" },
      timeoutBehavior: {
        zh: "逾時將響起急促提示音並彈出警示；持續未取則執行保護性吞卡並記錄事件。",
        en: "Plays urgent chime and warning modal; retains card safely if uncollected after grace period.",
      },
      systemNote: {
        zh: "左側 3 步驟導引條高亮第 1 項；右側卡片插槽與黃色向下箭頭動畫引導。點擊插圖可模擬取回金融卡。",
        en: "Step 1 highlighted on left checklist; click animated card illustration to simulate taking the card.",
      },
      errorSpecs: [
        {
          code: "E-TIMEOUT-CARD",
          trigger: { zh: "逾時未取回金融卡", en: "Card left uncollected" },
          uiChange: {
            zh: "畫面切換高對比琥珀／紅色警示條，插卡槽箭頭加快閃爍並觸發蜂鳴提示。",
            en: "High-contrast alert banner flashes; arrow accelerates with urgent audio cue.",
          },
          text: {
            zh: "提醒您！尚未取回金融卡，請立即取回以免卡片被機台收回。",
            en: "Reminder! Please take your card immediately to prevent card retention.",
          },
          severity: "critical",
        },
      ],
      transitions: [
        { label: { zh: "已取卡 → 取鈔", en: "Card Taken → Cash" }, target: "S10_TAKE_CASH" },
      ],
    },

    S10_TAKE_CASH: {
      id: "S10_TAKE_CASH",
      stepIndex: 11,
      stageLabel: { zh: "取物 2/3", en: "Collect 2/3" },
      title: { zh: "請取回鈔票", en: "Please Take Your Cash" },
      voiceCode: "V-010",
      voiceText: {
        zh: "請取回您的鈔票並請當面點清。",
        en: "Please take your cash and verify the amount.",
      },
      timeoutSec: 30,
      timeoutLabel: { zh: "30 秒", en: "30 seconds" },
      timeoutBehavior: {
        zh: "逾時響起警示音；持續未取將關閉出鈔閘門並回收鈔票，同步記錄帳務異常待查。",
        en: "Urgent chime plays; shutter retracts cash safely and logs event for reconciliation.",
      },
      systemNote: {
        zh: "左側步驟 1 顯示綠色勾選、步驟 2 高亮；右側顯示出鈔金額與取鈔手勢動畫。點擊插圖可模擬取回鈔票。",
        en: "Step 1 checked, Step 2 highlighted. Click animated cash shutter illustration to simulate pickup.",
      },
      errorSpecs: [
        {
          code: "E-TIMEOUT-CASH",
          trigger: { zh: "逾時未取回鈔票", en: "Cash left uncollected" },
          uiChange: {
            zh: "頂部出現紅色緊急警示框，提醒即將關閉出鈔口。",
            en: "Urgent red alert warns that cash shutter will close shortly.",
          },
          text: {
            zh: "提醒您！請立即取回您的鈔票，逾時機台將自動收回。",
            en: "Reminder! Please take your cash immediately before the shutter closes.",
          },
          severity: "critical",
        },
      ],
      transitions: [
        { label: { zh: "已取鈔 → 取明細", en: "Cash Taken → Receipt" }, target: "S11_TAKE_RECEIPT" },
        { label: { zh: "已取鈔 → 感謝頁（未印明細）", en: "Cash Taken → Thank You" }, target: "S12_THANK_YOU" },
      ],
    },

    S11_TAKE_RECEIPT: {
      id: "S11_TAKE_RECEIPT",
      stepIndex: 12,
      stageLabel: { zh: "取物 3/3", en: "Collect 3/3" },
      title: { zh: "請取回交易明細表", en: "Please Take Your Receipt" },
      voiceCode: "V-011",
      voiceText: {
        zh: "請取回您的交易明細表。",
        en: "Please take your transaction receipt.",
      },
      timeoutSec: 20,
      timeoutLabel: { zh: "20 秒", en: "20 seconds" },
      timeoutBehavior: {
        zh: "逾時 20 秒未取明細表仍自動進入感謝使用頁，避免阻擋下一位使用者。",
        en: "Advances to Thank You screen after 20s to avoid blocking the next customer.",
      },
      systemNote: {
        zh: "左側步驟 1、2 皆顯示完成勾選、步驟 3 高亮；可點擊「檢視明細表內容」展開預覽紙本明細表排版。",
        en: "Steps 1 & 2 checked, Step 3 active. Includes expandable receipt slip preview.",
      },
      errorSpecs: [
        {
          code: "E-PRN-02",
          trigger: { zh: "明細表出口卡紙", en: "Receipt jam" },
          uiChange: {
            zh: "明細表圖示改顯示黃色警告，引導改用網銀查詢交易紀錄。",
            en: "Displays amber notice directing customer to check mobile banking.",
          },
          text: {
            zh: "明細表輸出異常，交易已完成，可至行動銀行查詢紀錄。",
            en: "Unable to dispense receipt. Your transaction succeeded; check mobile banking.",
          },
          severity: "warning",
        },
      ],
      transitions: [
        { label: { zh: "已取明細 → 感謝頁", en: "Receipt Taken → Thank You" }, target: "S12_THANK_YOU" },
      ],
    },

    S12_THANK_YOU: {
      id: "S12_THANK_YOU",
      stepIndex: 13,
      stageLabel: { zh: "交易結束", en: "Complete" },
      title: { zh: "感謝使用", en: "Thank You" },
      voiceCode: "V-012",
      voiceText: {
        zh: "感謝您的使用，歡迎再度光臨。",
        en: "Thank you for using our ATM. Have a great day.",
      },
      timeoutSec: 5,
      isAutoAdvance: true,
      autoTarget: "S01_IDLE",
      timeoutLabel: { zh: "5 秒（自動回待機頁）", en: "5s (Return to Standby)" },
      timeoutBehavior: {
        zh: "5 秒倒數結束後清除本次會話資料，自動返回「待機頁 S01_IDLE」。",
        en: "Clears session data and loops back to S01_IDLE automatically.",
      },
      systemNote: {
        zh: "顯示揮手吉祥物與下方宣導橫幅；點擊畫面任意處可立即返回待機頁開始下一輪測試。",
        en: "Displays waving mascot and promo banner; tap anywhere to return to Standby immediately.",
      },
      errorSpecs: [],
      transitions: [
        { label: { zh: "返回待機頁", en: "Back to Standby" }, target: "S01_IDLE" },
      ],
    },
  },
};
