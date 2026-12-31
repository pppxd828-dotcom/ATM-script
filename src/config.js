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
      rule: "所有輸入框檢核錯誤統一呈現：輸入框轉為淡紅底紅框（.is-field-error）並清空框內文字且不顯示提示文字，錯誤訊息統一顯示於最後一個輸入框下方（中文最多 3 列／每列 38 全形字，英文緊接中文下方，最多 3 列）。",
    },
    inputFieldRules: {
      focusDefault: "進入頁面預設 Focus 停於欄位 1；Focus 欄位內不顯示提示中文，尚未輸入的非 Focus 欄位顯示灰階提示中文，已輸入文字為黑色且一律齊左對齊。",
      numberFormat: "金額依《資料編排規則》顯示千分位（如 999,999,999，最大 9 位）；輸入框內帳號不加空格；餘額查詢抽屜之存簿帳號採 7+7 並與餘額齊右對齊。",
      emptyConfirm: "輸入框未輸入即按確認鍵（特殊欄位如手機門號轉帳銀行代碼除外）視為無效動作：無提示、無語音、重置逾時秒數。",
      fieldSwitching: "僅可透過 [回上一頁]／[上一步] 與 [○ 確認並下一步]／[○ 確認] 相鄰逐格切換，禁止點擊輸入框跳格；上一步清空目前欄與前一欄（回到欄位 1 重播語音）；按 [更正/Backspace] 逐字刪除，清空後再按則退回上一欄並清空。",
      balanceDrawer: "輸入框頁開啟左下角綠色帳戶餘額抽屜時立即清除錯誤訊息、恢復目前欄位 Focus、保留已輸入資料且不重播語音；餘額預設遮蔽（*********，可點「顯示餘額 Show」切換），點擊上方白色半透明遮罩、右側「✕」圓鈕、「0 關閉畫面 Hide」或按鍵盤「0／Esc」皆會關閉抽屜回到原輸入頁。",
      bankLookup: "查詢代號頁點選 [0 回上一頁] → 退回欄位 1 並播報標題語音；選取金融機構 → 代入欄位 1、Focus 移至欄位 2 且不播報標題語音。",
      passwordSetup: "設定密碼、使用者代號類輸入頁禁止退回上一個設定步驟。",
    },
    suspendedButtonStyle: {
      mainTiles: "主功能鍵（1 提款～6 其他服務及無卡交易 1／2）暫停使用時採半透明霧化停用底色，並於左下角顯示深綠底白字「暫停使用」（Unavailable）角標，隱藏右上角標籤（如「供換鈔」），不使用紅色「暫停」膠囊。",
      compactButtons: "左側快速提款鍵（71～77）與左下角斜角頁籤（0 帳戶餘額/切換）暫停使用時僅採半透明霧化停用外觀，不顯示「暫停使用」文字角標。",
    },
  },

  DEMO_DATA: {
    validPin: "123456", // 預設測試密碼（後續可調整）
    maxPinAttempts: 3,
    bankCode: "700",
    accountNo: "1234-5678-901234567",
    passbookAccountNo: "12345678901234",
    maskedAccountNo: "1234*** **34567",
    bankName: {
      zh: "中華郵政",
      en: "Chunghwa Post",
    },
    banks: [
      { code: "700", name: "中華郵政" },
      { code: "004", name: "臺灣銀行" },
      { code: "005", name: "土地銀行" },
      { code: "008", name: "華南銀行" },
      { code: "012", name: "台北富邦" },
      { code: "013", name: "國泰世華" },
      { code: "808", name: "玉山銀行" },
      { code: "812", name: "台新銀行" },
      { code: "822", name: "中國信託" },
    ],
    initialBalance: 128400,
    fee: 0, // 本行提款／轉帳免手續費；跨行轉帳 $15
    interbankTransferFee: 15,
    singleLimit: 60000,
    transferSingleLimit: 30000,
    dailyLimit: 150000,
    quickAmounts: [1000, 3000, 5000, 10000, 20000],
    quickWithdrawOptions: [
      { key: "71", subKey: "1", amount: 1000 },
      { key: "73", subKey: "3", amount: 3000 },
      { key: "75", subKey: "5", amount: 5000 },
      { key: "76", subKey: "6", amount: 10000 },
      { key: "77", subKey: "7", amount: 20000 },
    ],
    availableDenominations: [1000, 100],
    atmId: "029128-1J3",
    branchCode: "700",
    hotline: "0800-700-365",
    standbyAnnouncement: {
      zh: "公告：系統於2023/01/01 00:00-01:00進行維護，將暫停各項服務，敬請見諒",
      en: "Notice: Scheduled maintenance 2023/01/01 00:00–01:00. Services paused.",
    },
    standbyHeroTitle: {
      zh: "離天空最近的郵局",
      en: "Highest Post Office Above the Clouds",
    },
    standbyHeroLocation: {
      zh: "嘉義阿里山郵局",
      en: "Alishan Post Office",
    },
    standbyServiceAlert: {
      zh: "暫停提款、存款、補摺、明細表列印服務",
      en: "Suspension of withdrawal, deposit, passbook update, and paper receipt services.",
    },
    isPlaceholderNotice: {
      zh: "目前為示範用假資料（密碼 123456、餘額 NT$128,400），後續開發階段可依需求調整。",
      en: "Placeholder demo data (PIN: 123456, Balance: NT$128,400). Editable in src/config.js.",
    },
  },

  /** 硬體模組狀態快速預設情境（對應待機頁與首頁招呼語規格表） */
  MODULE_PRESETS: [
    {
      id: "all_ok",
      label: { zh: "全部模組正常（預設）", en: "All Modules OK (Default)" },
      modules: { cardReader: "ok", withdrawModule: "ok", depositModule: "ok", passbookModule: "ok", receiptModule: "ok" },
      cardContext: "passbook",
    },
    {
      id: "card_only",
      label: { zh: "僅讀卡機異常（無卡交易）", en: "Card Reader Fault Only" },
      modules: { cardReader: "fault", withdrawModule: "ok", depositModule: "ok", passbookModule: "ok", receiptModule: "ok" },
      cardContext: "cardless",
    },
    {
      id: "card_plus_wd",
      label: { zh: "讀卡機＋提款異常（尚可存款）", en: "Card Reader + Withdraw Fault" },
      modules: { cardReader: "fault", withdrawModule: "fault", depositModule: "ok", passbookModule: "ok", receiptModule: "ok" },
      cardContext: "cardless",
    },
    {
      id: "card_wd_dep",
      label: { zh: "讀卡機＋存提皆異常（A2.10）", en: "Card + WD + Dep Fault (A2.10)" },
      modules: { cardReader: "fault", withdrawModule: "fault", depositModule: "fault", passbookModule: "ok", receiptModule: "ok" },
      cardContext: "passbook",
    },
    {
      id: "partial_all",
      label: { zh: "讀卡正常＋存提補摺明細皆異常", en: "Card OK + All Partial Faults" },
      modules: { cardReader: "ok", withdrawModule: "fault", depositModule: "fault", passbookModule: "fault", receiptModule: "fault" },
      cardContext: "passbook",
    },
    {
      id: "wd_fault",
      label: { zh: "提款異常（鈔匣餘鈔足額）", en: "Withdraw Fault (Notes Full)" },
      modules: { cardReader: "ok", withdrawModule: "fault", depositModule: "ok", passbookModule: "ok", receiptModule: "ok" },
      cardContext: "passbook",
    },
    {
      id: "no_1000",
      label: { zh: "千鈔用罄（視同提款異常）", en: "NT$1,000 Empty (WD Fault)" },
      modules: { cardReader: "ok", withdrawModule: "no_1000", depositModule: "ok", passbookModule: "ok", receiptModule: "ok" },
      cardContext: "passbook",
    },
    {
      id: "no_100",
      label: { zh: "百鈔用罄（千鈔仍可提領）", en: "NT$100 Empty (1,000 Only)" },
      modules: { cardReader: "ok", withdrawModule: "no_100", depositModule: "ok", passbookModule: "ok", receiptModule: "ok" },
      cardContext: "passbook",
    },
    {
      id: "dep_fault",
      label: { zh: "存款模組異常", en: "Deposit Module Fault" },
      modules: { cardReader: "ok", withdrawModule: "ok", depositModule: "fault", passbookModule: "ok", receiptModule: "ok" },
      cardContext: "passbook",
    },
    {
      id: "wd_dep_fault",
      label: { zh: "存提模組皆異常", en: "Withdraw & Deposit Fault" },
      modules: { cardReader: "ok", withdrawModule: "fault", depositModule: "fault", passbookModule: "ok", receiptModule: "ok" },
      cardContext: "passbook",
    },
    {
      id: "rcpt_fault",
      label: { zh: "明細表故障／用罄（最高優先）", en: "Receipt Fault / Empty (Top Prio)" },
      modules: { cardReader: "ok", withdrawModule: "ok", depositModule: "ok", passbookModule: "ok", receiptModule: "fault" },
      cardContext: "passbook",
    },
    {
      id: "cardless_ok",
      label: { zh: "無卡交易入口（模組正常）", en: "Cardless Menu (Normal)" },
      modules: { cardReader: "ok", withdrawModule: "ok", depositModule: "ok", passbookModule: "ok", receiptModule: "ok" },
      cardContext: "cardless",
    },
  ],

  /** 招呼語與語音優先順序：明細故障 > 存提故障 > 節慶 > 預設招呼語 */
  MODULE_RULES: {
    priorityOrder: "明細故障 > 存提故障 > 節慶 > 預設招呼語",
    greetings: {
      menu1: {
        voiceCode: "選單1",
        greetingZh: "親愛的客戶，您好！",
        greetingSub: "Welcome!",
        voiceText: {
          zh: "親愛的客戶您好，快速提款請按71至77，查詢餘額請按0或選擇其他功能",
          en: "Dear customer, for quick withdrawal press 71 to 77, for balance inquiry press 0 or select another service.",
        },
      },
      menu2: {
        voiceCode: "選單2",
        greetingZh: "親愛的客戶，您好！目前暫停提款服務",
        greetingSub: "Cash withdrawal is temporarily unavailable.",
        voiceText: {
          zh: "親愛的客戶您好，本ATM目前提款功能暫停使用，可選擇其他功能或改用鄰近ATM",
          en: "Dear customer, cash withdrawal is temporarily unavailable at this ATM. Please choose another service or use a nearby ATM.",
        },
      },
      menu3: {
        voiceCode: "選單3",
        greetingZh: "親愛的客戶，您好！目前暫停存款服務",
        greetingSub: "Cash deposit is temporarily unavailable.",
        voiceText: {
          zh: "親愛的客戶您好，本ATM目前存款功能暫停使用，可選擇其他功能或改用鄰近ATM",
          en: "Dear customer, cash deposit is temporarily unavailable at this ATM. Please choose another service or use a nearby ATM.",
        },
      },
      menu4: {
        voiceCode: "選單4",
        greetingZh: "親愛的客戶，您好！目前暫停提款及存款服務",
        greetingSub: "Withdrawal & deposit are temporarily unavailable.",
        voiceText: {
          zh: "親愛的客戶您好，本ATM目前提款及存款功能暫停使用，可選擇其他功能或改用鄰近ATM",
          en: "Dear customer, both withdrawal and deposit are temporarily unavailable at this ATM. Please choose another service or use a nearby ATM.",
        },
      },
      menu5: {
        voiceCode: "選單5",
        greetingZh: "親愛的客戶，您好！目前暫停明細表列印服務",
        greetingSub: "Receipt printing is temporarily unavailable.",
        voiceText: {
          zh: "親愛的客戶您好，本ATM目前暫停明細表列印服務",
          en: "Dear customer, receipt printing is temporarily unavailable at this ATM.",
        },
      },
      menu34: {
        voiceCode: "選單34",
        greetingZh: "無卡交易",
        greetingSub: "Cardless Transaction",
        voiceText: {
          zh: "無卡交易，提款請按1，存款請按2，或按0回首頁",
          en: "Cardless Transaction. Press 1 for withdrawal, 2 for deposit, or 0 for home.",
        },
      },
      menu34WithdrawOnly: {
        voiceCode: "選單34",
        greetingZh: "無卡交易",
        greetingSub: "Cardless Transaction",
        voiceText: {
          zh: "無卡交易，提款請按1，或按0回首頁",
          en: "Cardless Transaction. Press 1 for withdrawal, or 0 for home.",
        },
      },
      festival: {
        greetingZh: "親愛的客戶，您好！祝您佳節愉快！",
        greetingSub: "Happy Holidays!",
      },
    },
  },

  SCREEN_ORDER: [
    "S01_IDLE",
    "S01B_CARDLESS_MENU",
    "S01C_VOICE_CARD_ERROR",
    "S02_READING_CARD",
    "S03_PIN_ENTRY",
    "S03B_FACE_CHECK",
    "S04_VERIFYING",
    "S05_MAIN_MENU",
    "S05B_WITHDRAW_AMOUNT",
    "S05D_CHANGE_NOTES",
    "S05C_BALANCE_RESULT",
    "S05E_TRANSFER_INPUT",
    "S05F_BANK_CODE_LOOKUP",
    "S06_PROCESSING",
    "S07_COUNTING_CASH",
    "S08_RESULT",
    "S08B_CONTINUE_TXN",
    "S09_TAKE_CARD",
    "S09B_RETAIN_PROCESSING",
    "S09C_CARD_RETURN_FAILED",
    "S09D_RETAIN_RECEIPT",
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
        zh: "硬體監聽插卡槽感應器；「暫停服務公告」區、底部「本機可提領面額／語言」區與「暫停服務頁 (A2.10)」皆會依右側訊息說明框內的硬體模組狀態即時聯動。",
        en: "Standby service alert, bottom denomination/language bar, and Out-of-Service screen (A2.10) dynamically update based on the hardware module controls in the Spec Box.",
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
        { label: { zh: "1 無卡交易", en: "1 Cardless" }, target: "S01B_CARDLESS_MENU" },
      ],
    },

    S01B_CARDLESS_MENU: {
      id: "S01B_CARDLESS_MENU",
      stepIndex: 1,
      stageLabel: { zh: "無卡交易", en: "Cardless" },
      title: { zh: "無卡交易首頁", en: "Cardless Menu" },
      voiceCode: "選單34",
      voiceText: {
        zh: "無卡交易，提款請按1，存款請按2，或按0回首頁",
        en: "Cardless Transaction. Press 1 for withdrawal, 2 for deposit, or 0 to return home.",
      },
      timeoutSec: 45,
      timeoutLabel: { zh: "45 秒", en: "45 seconds" },
      timeoutBehavior: {
        zh: "45 秒無操作自動返回待機頁（S01_IDLE）。",
        en: "Returns automatically to Standby (S01_IDLE) after 45s idle.",
      },
      systemNote: {
        zh: "存提機顯示「1 提款（供換鈔）＋ 2 存款」（不含 3 彈性使用）；單提機僅顯示「1 提款」一顆按鍵。招呼語與語音依模組狀態即時聯動。",
        en: "Deposit/Withdraw ATM shows 1 Withdraw + 2 Deposit (no 3 Flexible Use); Withdraw-only ATM shows only 1 Withdraw button. Greeting & voice follow live module state.",
      },
      errorSpecs: [
        {
          code: "E-SVC-01",
          trigger: { zh: "點選無卡提款／無卡存款", en: "Cardless withdraw/deposit selected" },
          uiChange: {
            zh: "顯示柔和藍色提示訊息條，不中斷當前無卡選單。",
            en: "Shows non-blocking informational banner without leaving the menu.",
          },
          text: {
            zh: "無卡交易子流程將於下一階段擴充，目前優先展示介面配置與機型差異（存提機／單提機）。",
            en: "Cardless sub-flows are planned for Phase 2. Current screen demonstrates machine-type layout differences.",
          },
          severity: "info",
        },
      ],
      transitions: [
        { label: { zh: "0 回待機頁", en: "0 Back to Standby" }, target: "S01_IDLE" },
      ],
    },

    S01C_VOICE_CARD_ERROR: {
      id: "S01C_VOICE_CARD_ERROR",
      stepIndex: 1,
      isExceptionBranch: true,
      stageLabel: { zh: "讀卡異常分支", en: "Card Reader Fault" },
      title: { zh: "視障語音：讀卡機故障提示", en: "Voice Mode: Card Reader Error" },
      voiceCode: "語音-讀卡異常",
      voiceText: {
        zh: "親愛的客戶您好本ATM目前讀卡模組故障，暫時無法提供服務，請在營業時間內逕洽營業窗口辦理，或改用鄰近自動櫃員機，不便之處，敬請見諒。",
        en: "Dear customer, this ATM's card reader is currently out of order. Please visit a branch counter during business hours or use a nearby ATM. We apologize for the inconvenience.",
      },
      timeoutSec: 8,
      noSessionTimeout: true,
      isAutoAdvance: true,
      autoTarget: "S01_IDLE",
      timeoutLabel: { zh: "8 秒（自動回待機頁）", en: "8s (Return to Standby)" },
      timeoutBehavior: {
        zh: "播報完畢後自動返回待機頁（點擊畫面或按 0／Esc 可立即返回）。",
        en: "Returns to Standby after voice announcement (click or press 0/Esc to return immediately).",
      },
      systemNote: {
        zh: "待機頁顯示讀卡模組故障時，客戶仍插入耳機並按實體鍵「5」進入視障語音模式時顯示此提示頁。",
        en: "Displayed when the user plugs in headphones and presses key '5' for voice guidance while the card reader is faulted on Standby.",
      },
      errorSpecs: [],
      transitions: [
        { label: { zh: "返回待機頁", en: "Back to Standby" }, target: "S01_IDLE" },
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
      title: { zh: "金融卡首頁", en: "Card Home Menu" },
      voiceCode: "選單1",
      voiceText: {
        zh: "親愛的客戶您好，快速提款請按71至77，查詢餘額請按0或選擇其他功能",
        en: "Dear customer, for quick withdrawal press 71 to 77, for balance inquiry press 0 or select another service.",
      },
      timeoutSec: 45,
      timeoutLabel: { zh: "45 秒", en: "45 seconds" },
      timeoutBehavior: {
        zh: "45 秒無操作跳出續辦提醒視窗（10 秒），逾期自動退卡。",
        en: "Shows 10-second continuation prompt after 45s idle; ejects card if unanswered.",
      },
      systemNote: {
        zh: "招呼語與語音依「明細故障 > 存提故障 > 節慶 > 預設招呼語」優先順序動態切換（選單1～5／選單34）。暫停服務時，主功能鍵（1～6）採霧化底色並於左下角加註「暫停使用」角標（隱藏原標籤、不用紅底膠囊）；左側快速提款（71～77）與「0 帳戶餘額/切換」僅霧化停用不加文字角標。可於右側勾選「全部按鈕暫停預覽」檢視整頁停用效果。",
        en: "Greeting and voice prompt follow priority: Receipt Fault > WD/Dep Fault > Festival > Default (選單1–5 / 選單34). When suspended, main tiles (1–6) use a frosted muted surface with a bottom-left dark-green 'Unavailable' corner badge (no red pill); quick-cash buttons (71–77) and the bottom-left '0 A/C Balance/Switch' tab show only the muted surface without the badge. Toggle 'Preview All Suspended' in the Spec Box to inspect all buttons.",
      },
      errorSpecs: [
        {
          code: "E-AMT-03",
          trigger: { zh: "快速提款餘額不足", en: "Insufficient balance on quick cash" },
          uiChange: {
            zh: "被點選金額鈕閃爍紅框，畫面浮出紅色「餘額不足」提示條。",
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
            zh: "顯示柔和藍色提示訊息條，不中斷當前選單操作。",
            en: "Shows non-blocking informational toast without leaving the menu.",
          },
          text: {
            zh: "目前原型優先展示「1 提款／71–77 快速提款」與「0 帳戶餘額」完整流程，其餘項目可於下階段擴充。",
            en: "This prototype highlights Withdrawal (1 / 71–77) and Balance Inquiry (0). Other services can be expanded next.",
          },
          severity: "info",
        },
      ],
      transitions: [
        { label: { zh: "快速提款 (71–77) → 發鈔", en: "Quick Cash (71–77)" }, target: "S06_PROCESSING" },
        { label: { zh: "1 提款（供換鈔）", en: "1 Withdrawal" }, target: "S05B_WITHDRAW_AMOUNT" },
        { label: { zh: "3 轉帳（三欄輸入範例）", en: "3 Transfer (3-Field)" }, target: "S05E_TRANSFER_INPUT" },
        { label: { zh: "0 帳戶餘額", en: "0 Balance" }, target: "S05C_BALANCE_RESULT" },
      ],
    },

    S05B_WITHDRAW_AMOUNT: {
      id: "S05B_WITHDRAW_AMOUNT",
      stepIndex: 6,
      stageLabel: { zh: "提款金額", en: "Withdrawal Amount" },
      title: { zh: "輸入提款金額", en: "Withdrawal Services" },
      voiceCode: "V-005B",
      voiceText: {
        zh: "請輸入提款金額，每次限額六萬元，可提領一千元、一百元，輸入完畢請按確認鍵。",
        en: "Please enter withdrawal amount. Max NT$60,000 per transaction with NT$1,000 or NT$100 notes.",
      },
      timeoutSec: 45,
      timeoutLabel: { zh: "45 秒", en: "45 seconds" },
      timeoutBehavior: {
        zh: "逾時跳出續辦提醒視窗（10 秒），未回應自動退卡。",
        en: "Prompts on timeout with 10s grace window before ejecting card.",
      },
      systemNote: {
        zh: "顯示金融機構「700 中華郵政」、交易帳號與淡綠交易金額框；金額達 NT$1,000 以上會進入「是否換鈔」，未滿 NT$1,000 直接發鈔。檢核錯誤採統一「淡紅底紅框＋欄位下方橘色中英文字」呈現。",
        en: "Shows bank code, account, and mint amount field. Amounts ≥ NT$1,000 route to Change Notes. Validation errors use standard red field + orange inline bilingual text.",
      },
      errorSpecs: [
        {
          code: "E-AMT-01",
          trigger: { zh: "金額非 100 元倍數或為 0", en: "Amount not a multiple of 100" },
          uiChange: {
            zh: "金額輸入框轉為淡紅底紅框並左右震動，欄位下方以橘色中英文字提示錯誤訊息。",
            en: "Amount box turns soft pink-red with red border and shakes; orange bilingual error text appears below the field.",
          },
          text: {
            zh: "本機台提供仟元鈔與佰元鈔，請輸入 100 的整數倍金額。",
            en: "This ATM dispenses NT$1,000 and NT$100 notes. Please enter a multiple of 100.",
          },
          severity: "warning",
        },
        {
          code: "E-AMT-02",
          trigger: { zh: "超過單筆上限 NT$60,000", en: "Exceeds single limit (NT$60,000)" },
          uiChange: {
            zh: "金額輸入框轉為淡紅底紅框並左右震動，欄位下方以橘色中英文字提示超過上限。",
            en: "Amount box turns soft pink-red with red border and shakes; orange bilingual limit error appears below the field.",
          },
          text: {
            zh: "已超過單筆提款上限 NT$60,000，請重新輸入。",
            en: "Amount exceeds the single withdrawal limit of NT$60,000.",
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
        { label: { zh: "確認（≥1,000）→ 是否換鈔", en: "Confirm → Change Notes" }, target: "S05D_CHANGE_NOTES" },
        { label: { zh: "確認（<1,000）→ 處理中", en: "Confirm → Processing" }, target: "S06_PROCESSING" },
        { label: { zh: "回首頁", en: "Home" }, target: "S05_MAIN_MENU" },
      ],
    },

    S05D_CHANGE_NOTES: {
      id: "S05D_CHANGE_NOTES",
      stepIndex: 7,
      stageLabel: { zh: "換鈔選擇", en: "Change Notes" },
      title: { zh: "是否換鈔", en: "Do You Want to Change Notes?" },
      voiceCode: "V-005D",
      voiceText: {
        zh: "請問是否需要換鈔？不需要請按8，需要請按9。",
        en: "Do you want to change notes? Press 8 for No, or 9 for Yes.",
      },
      timeoutSec: 30,
      timeoutLabel: { zh: "30 秒", en: "30 seconds" },
      timeoutBehavior: {
        zh: "30 秒未選擇將跳出續辦提醒視窗，預設可按 8 否或 9 是繼續。",
        en: "Prompts on timeout after 30s idle.",
      },
      systemNote: {
        zh: "提款金額 ≥ NT$1,000 且非快速提款時出現；固定提示將提供 10 張佰元鈔（若提款 NT$1,000 為 10 張百元，其餘金額為 10 張百元＋其餘千元）。支援鍵盤 8／9。",
        en: "Displayed on standard withdrawals ≥ NT$1,000. Provides 10 NT$100 notes when Yes (9) is selected.",
      },
      errorSpecs: [],
      transitions: [
        { label: { zh: "8 否（不換鈔）", en: "8 No" }, target: "S06_PROCESSING" },
        { label: { zh: "9 是（換 10 張百元）", en: "9 Yes" }, target: "S06_PROCESSING" },
      ],
    },

    S05C_BALANCE_RESULT: {
      id: "S05C_BALANCE_RESULT",
      stepIndex: 8,
      stageLabel: { zh: "餘額查詢", en: "Balance Inquiry" },
      title: { zh: "帳戶餘額查詢結果", en: "Balance Result" },
      voiceCode: "V-005C",
      voiceText: {
        zh: "已為您查詢帳戶餘額，如需其他服務請按回首頁，或選擇是否列印明細表並退卡。",
        en: "Your balance is displayed on screen. Choose to print a receipt or return to the menu.",
      },
      timeoutSec: 30,
      timeoutLabel: { zh: "30 秒", en: "30 seconds" },
      timeoutBehavior: {
        zh: "逾時提示後自動退卡並返回待機頁。",
        en: "Prompts on timeout, then ejects card and returns to Standby.",
      },
      systemNote: {
        zh: "支援「顯示餘額／隱藏餘額」切換，並可選擇「列印明細表退卡」、「不列印退卡」或「繼續其他交易」。",
        en: "Includes live balance mask toggle, receipt choice, and continue-transaction button.",
      },
      errorSpecs: [],
      transitions: [
        { label: { zh: "列印明細表退卡", en: "Print Receipt & Exit" }, target: "S09_TAKE_CARD" },
        { label: { zh: "回首頁", en: "Back to Menu" }, target: "S05_MAIN_MENU" },
      ],
    },

    S05E_TRANSFER_INPUT: {
      id: "S05E_TRANSFER_INPUT",
      stepIndex: 7,
      stageLabel: { zh: "轉帳（三欄輸入）", en: "Transfer (3 Fields)" },
      title: { zh: "跨行／本行轉帳輸入", en: "Transfer Input" },
      voiceCode: "V-005E",
      voiceText: {
        zh: "請輸入轉入銀行代碼、轉入帳號與轉帳金額，也可點選查詢代號選取金融機構。",
        en: "Please enter recipient bank code, account number, and transfer amount.",
      },
      timeoutSec: 45,
      timeoutLabel: { zh: "45 秒", en: "45 seconds" },
      timeoutBehavior: {
        zh: "逾時跳出續辦提醒視窗（10 秒）；未輸入即按確認鍵視為無效動作（無提示、無語音、重置秒數）。",
        en: "Prompts on timeout after 45s. Empty confirm is a no-op that resets the timer.",
      },
      systemNote: {
        zh: "示範三欄輸入框完整規範：禁止觸控欄位跳格、Focus 欄無提示中文、未輸入欄灰階提示、已輸入文字黑色齊左、錯誤訊息統一顯示於第 3 欄下方（中文最多 3 列、英文緊接下方）、上一步清空當欄與前欄（回第 1 欄重播語音）、開啟帳戶餘額抽屜清錯誤且保留資料不重播語音。",
        en: "Demonstrates 3-field UX spec: button-only adjacent stepping, no placeholder in focused/error fields, left-aligned black values, errors pinned below Field 3, back clears current & previous field, Balance Drawer preserves data without replaying voice.",
      },
      errorSpecs: [
        {
          code: "E-TRF-01",
          trigger: { zh: "銀行代碼非有效 3 碼", en: "Invalid 3-digit bank code" },
          uiChange: {
            zh: "欄位 1 轉淡紅底紅框並清空文字（無提示字），錯誤訊息顯示於最後一欄（欄位 3）下方。",
            en: "Field 1 turns pink-red and clears; error text appears below Field 3.",
          },
          text: {
            zh: "銀行代碼不存在，請輸入正確之 3 碼金融機構代號或點選「查詢代號」。",
            en: "Invalid bank code. Enter a valid 3-digit code or tap 'Lookup'.",
          },
          severity: "error",
        },
        {
          code: "E-TRF-02",
          trigger: { zh: "轉入帳號位數不符（需 8–16 碼）", en: "Account length not 8–16 digits" },
          uiChange: {
            zh: "欄位 2 轉淡紅底紅框並清空文字（無提示字），錯誤訊息顯示於欄位 3 下方。",
            en: "Field 2 turns pink-red and clears; error text appears below Field 3.",
          },
          text: {
            zh: "轉入帳號格式錯誤，請輸入 8 至 16 碼純數字帳號（不需輸入空格或分隔符）。",
            en: "Invalid account format. Please enter 8 to 16 digits without spaces.",
          },
          severity: "error",
        },
        {
          code: "E-TRF-03",
          trigger: { zh: "金額為 0／超逾單筆上限 $30,000／餘額不足", en: "Invalid amount or insufficient balance" },
          uiChange: {
            zh: "欄位 3 轉淡紅底紅框並清空文字（無提示字），錯誤訊息顯示於欄位 3 下方。",
            en: "Field 3 turns pink-red and clears; error text appears below Field 3.",
          },
          text: {
            zh: "轉帳金額須介於 NT$1 至 NT$30,000，且不得超過帳戶可用餘額（含跨行手續費）。",
            en: "Amount must be NT$1–30,000 and within available balance (incl. fee).",
          },
          severity: "error",
        },
      ],
      transitions: [
        { label: { zh: "查詢銀行代號", en: "Lookup Bank Code" }, target: "S05F_BANK_CODE_LOOKUP" },
        { label: { zh: "確認轉帳 → 處理中", en: "Confirm → Processing" }, target: "S06_PROCESSING" },
        { label: { zh: "回首頁", en: "Home" }, target: "S05_MAIN_MENU" },
      ],
    },

    S05F_BANK_CODE_LOOKUP: {
      id: "S05F_BANK_CODE_LOOKUP",
      stepIndex: 7,
      isExceptionBranch: true,
      stageLabel: { zh: "查詢代號", en: "Bank Lookup" },
      title: { zh: "查詢金融機構代號", en: "Bank Code Lookup" },
      voiceCode: "V-005F",
      voiceText: {
        zh: "請選擇轉入金融機構代號，或按0回上一頁。",
        en: "Please select a bank code, or press 0 to go back.",
      },
      timeoutSec: 45,
      timeoutLabel: { zh: "45 秒", en: "45 seconds" },
      timeoutBehavior: {
        zh: "逾時提示後返回；點選 [0 回上一頁] 退回欄位 1 並播報標題語音；選取銀行則代入欄位 1、Focus 移至欄位 2 且不播報標題語音。",
        en: "0 Back returns to Field 1 & replays title voice; picking a bank fills Field 1, focuses Field 2, and suppresses voice replay.",
      },
      systemNote: {
        zh: "示範「查詢代號頁」返回規範：選取任一銀行（如 700 中華郵政）會自動帶入欄位 1 並將 Focus 移到第 2 欄，且不重播標題語音。",
        en: "Demonstrates Bank Code Lookup return behavior.",
      },
      errorSpecs: [],
      transitions: [
        { label: { zh: "0 回上一頁（回第 1 欄＋播語音）", en: "0 Back (Field 1 + Voice)" }, target: "S05E_TRANSFER_INPUT" },
      ],
    },

    S06_PROCESSING: {
      id: "S06_PROCESSING",
      stepIndex: 8,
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
        zh: "主機完成帳務扣款後自動進入發鈔頁。",
        en: "Automatically proceeds to Processing / Dispensing once ledger debit succeeds.",
      },
      systemNote: {
        zh: "對應流程圖黃色節點「提款電文送出／帳務扣款」，此階段禁止使用者取消避免帳務不一致。",
        en: "Executes core banking debit authorization; cancellation disabled.",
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
            zh: "交易未完成（超過今日累積提款限額 NT$150,000），請洽客服。",
            en: "Transaction declined: Daily withdrawal limit exceeded.",
          },
          severity: "error",
        },
      ],
      transitions: [
        { label: { zh: "扣款成功 → 發鈔中", en: "Approved → Dispensing" }, target: "S07_COUNTING_CASH" },
      ],
    },

    S07_COUNTING_CASH: {
      id: "S07_COUNTING_CASH",
      stepIndex: 9,
      stageLabel: { zh: "出鈔準備", en: "Dispensing" },
      title: { zh: "發鈔中", en: "Processing" },
      voiceCode: "V-007",
      voiceText: {
        zh: "發鈔中，請稍候。",
        en: "Dispensing cash. Please wait.",
      },
      timeoutSec: 2.5,
      isAutoAdvance: true,
      autoTarget: "S08_RESULT",
      timeoutLabel: { zh: "自動跳轉（2.5 秒）", en: "Auto-advance (2.5s)" },
      timeoutBehavior: {
        zh: "鈔箱點鈔確認無誤後自動跳至「交易成功」畫面。",
        en: "Automatically moves to Transaction Successful once notes are staged.",
      },
      systemNote: {
        zh: "對應附圖吉祥物抱持藍色鈔票「發鈔中 / Processing」畫面。",
        en: "Matches reference Processing screen with mascot holding a blue banknote.",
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
        { label: { zh: "發鈔完成 → 交易成功", en: "Done → Result" }, target: "S08_RESULT" },
      ],
    },

    S08_RESULT: {
      id: "S08_RESULT",
      stepIndex: 10,
      stageLabel: { zh: "交易完成", en: "Transaction Done" },
      title: { zh: "交易成功", en: "Transaction Successful" },
      voiceCode: "V-008",
      voiceText: {
        zh: "交易已完成，請確認畫面資訊，並選擇是否列印交易明細表。",
        en: "Transaction successful. Please review the details and choose whether to print a receipt.",
      },
      timeoutSec: 0,
      noSessionTimeout: true,
      timeoutLabel: { zh: "無操作逾時", en: "No Timeout" },
      timeoutBehavior: {
        zh: "交易成功頁（含）起往後所有畫面皆不會觸發操作逾時。",
        en: "No session timeout from Transaction Successful screen onward.",
      },
      systemNote: {
        zh: "右上角顯示環保嫩芽提醒（手機拍下交易結果）；可用餘額預設遮蔽（**********），按 0 或點「0 顯示餘額 Show」可切換顯示。按 8 列印明細表、9 不列印明細表；快速提款完成後直接跳「請取出卡片」（不進入連續交易），一般提款則進入「是否繼續其他交易」。",
        en: "Eco pill top-right; balance masked by default (press 0 to toggle). Quick withdrawals go straight to Take Card (no continuous transaction); standard withdrawals go to Continue Transaction.",
      },
      errorSpecs: [
        {
          code: "E-PRN-01",
          trigger: { zh: "明細表感熱紙用罄", en: "Receipt paper empty" },
          uiChange: {
            zh: "左側「8 列印明細表」鈕反灰並顯示提示標籤，僅保留「9 不列印明細表」。",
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
        { label: { zh: "一般提款 → 是否繼續交易", en: "Standard → Continue?" }, target: "S08B_CONTINUE_TXN" },
        { label: { zh: "快速提款 → 請取出卡片", en: "Quick Cash → Take Card" }, target: "S09_TAKE_CARD" },
      ],
    },

    S08B_CONTINUE_TXN: {
      id: "S08B_CONTINUE_TXN",
      stepIndex: 11,
      stageLabel: { zh: "連續交易", en: "Continue?" },
      title: { zh: "本交易完成後是否繼續其他交易", en: "Continue with Other Services?" },
      voiceCode: "V-008B",
      voiceText: {
        zh: "本交易完成後是否繼續其他交易？繼續交易請按8，結束交易請按9。",
        en: "Continue with other services? Press 8 for Yes, or 9 for No.",
      },
      timeoutSec: 0,
      noSessionTimeout: true,
      timeoutLabel: { zh: "無操作逾時", en: "No Timeout" },
      timeoutBehavior: {
        zh: "交易成功頁（含）後方皆無操作逾時。",
        en: "No session timeout after Transaction Successful.",
      },
      systemNote: {
        zh: "僅一般提款（非快速提款）會顯示此頁。選擇「8 繼續交易」將保留卡片並直接跳至「請取出鈔票」，取物完畢後回到金融卡首頁；選擇「9 結束交易」則依序執行取卡 → 取鈔 → 取明細（如有）。",
        en: "Only standard withdrawals reach this screen. Choosing 8 keeps card inserted, collects cash/receipt, and returns to Menu; 9 proceeds to Take Card → Cash → Receipt.",
      },
      errorSpecs: [],
      transitions: [
        { label: { zh: "8 繼續交易 → 先取鈔", en: "8 Yes → Take Cash" }, target: "S10_TAKE_CASH" },
        { label: { zh: "9 結束交易 → 取卡", en: "9 No → Take Card" }, target: "S09_TAKE_CARD" },
      ],
    },

    S09_TAKE_CARD: {
      id: "S09_TAKE_CARD",
      stepIndex: 12,
      stageLabel: { zh: "取物 1/3", en: "Collect 1/3" },
      title: { zh: "請取出卡片", en: "Please Take Your Card" },
      voiceCode: "V-009",
      voiceText: {
        zh: "請取出您的卡片。",
        en: "Please take your card.",
      },
      timeoutSec: 0,
      noSessionTimeout: true,
      waitDelaySec: 10,
      retentionCountdownSec: 30,
      timeoutLabel: { zh: "等待 10 秒 → 畫面倒數 30 秒", en: "Wait 10s → 30s Countdown" },
      timeoutBehavior: {
        zh: "不觸發操作逾時彈窗；先靜默等待 10 秒，第 10 秒後於步驟 ① 下方顯示橘字倒數 30 秒「機器將在 30 秒後回收卡片」。",
        en: "No timeout popup; waits 10s, then displays orange 30s card-retention countdown.",
      },
      systemNote: {
        zh: "依交易與是否列印明細動態顯示步驟（若選「不列印明細表」僅顯示 ① 取卡、② 取鈔兩步驟）；點擊左側高亮步驟文字或右側插畫，皆可模擬取回卡片並進入下一步。等待 10 秒後自動跳出橘字 30 秒回收倒數。",
        en: "Dynamically shows only required steps (shows 2 steps—Card & Notes—when 'No Receipt' is selected). Click either the highlighted step on the left or the illustration on the right to advance. 30s retention countdown appears after 10s wait.",
      },
      errorSpecs: [
        {
          code: "E-TIMEOUT-CARD",
          trigger: { zh: "未取卡超過 10 秒", en: "Card uncollected > 10s" },
          uiChange: {
            zh: "步驟 ① 下方顯示「機器將在 30 秒後回收卡片」並以橘色大字倒數。",
            en: "Displays orange 30s countdown notice below step 1.",
          },
          text: {
            zh: "機器將在 30 秒後回收卡片",
            en: "Please take your card back in 30 seconds.",
          },
          severity: "warning",
        },
      ],
      transitions: [
        { label: { zh: "已取卡 → 取鈔", en: "Card Taken → Cash" }, target: "S10_TAKE_CASH" },
        { label: { zh: "提款退卡失敗 → 回收鈔券", en: "WD Eject Fail → Reclaim" }, target: "S09B_RETAIN_PROCESSING" },
        { label: { zh: "其他交易退卡失敗 → 退卡失敗", en: "Other Eject Fail" }, target: "S09C_CARD_RETURN_FAILED" },
      ],
    },

    S09B_RETAIN_PROCESSING: {
      id: "S09B_RETAIN_PROCESSING",
      stepIndex: 12,
      isExceptionBranch: true,
      stageLabel: { zh: "退卡異常 1/3", en: "Eject Fault 1/3" },
      title: { zh: "退卡失敗：處理中（回收鈔券）", en: "Card Return Failed: Reclaiming Notes" },
      voiceCode: "V-ERR-09B",
      voiceText: {
        zh: "交易異常處理中，正在回收鈔券，請稍候。",
        en: "Processing error. Reclaiming banknotes, please wait.",
      },
      timeoutSec: 2.5,
      noSessionTimeout: true,
      isAutoAdvance: true,
      autoTarget: "S09C_CARD_RETURN_FAILED",
      timeoutLabel: { zh: "自動跳轉（2.5 秒）", en: "Auto-advance (2.5s)" },
      timeoutBehavior: {
        zh: "回收鈔券完成後自動進入「退卡失敗」畫面（點擊畫面可立即略過）。",
        en: "Automatically proceeds to Card Return Failed once notes are reclaimed.",
      },
      systemNote: {
        zh: "僅「提款交易」退卡失敗（30 秒倒數歸零並回收卡片）時執行此步驟以回收鈔券；其他非提款交易退卡失敗會略過回收鈔券，直接跳至「退卡失敗」。",
        en: "Executed ONLY when a withdrawal transaction encounters card-eject failure (reclaims staged banknotes). Other transactions skip directly to Card Return Failed.",
      },
      errorSpecs: [],
      transitions: [
        { label: { zh: "回收完成 → 退卡失敗", en: "Done → Card Return Failed" }, target: "S09C_CARD_RETURN_FAILED" },
      ],
    },

    S09C_CARD_RETURN_FAILED: {
      id: "S09C_CARD_RETURN_FAILED",
      stepIndex: 12,
      isExceptionBranch: true,
      stageLabel: { zh: "退卡異常 2/3", en: "Eject Fault 2/3" },
      title: { zh: "退卡失敗", en: "Card Return Failed" },
      voiceCode: "V-ERR-09C",
      voiceText: {
        zh: "退卡失敗，卡片已回收，請向櫃檯辦理。",
        en: "Card return failed. Your card has been collected, please contact branch counter.",
      },
      timeoutSec: 5,
      noSessionTimeout: true,
      isAutoAdvance: true,
      autoTarget: "S09D_RETAIN_RECEIPT",
      timeoutLabel: { zh: "5 秒（自動跳至取明細）", en: "5s (Auto → Receipt)" },
      timeoutBehavior: {
        zh: "無操作逾時；顯示 5 秒後自動跳轉至「請取出交易明細」（點擊畫面可立即略過）。",
        en: "No timeout popup; advances automatically to Take Receipt after 5s.",
      },
      systemNote: {
        zh: "卡片已被機器回收，畫面顯示紅圈叉叉與「卡片已回收，請向櫃檯辦理」，5 秒後出明細表。",
        en: "Displays red cross icon and branch counter guidance for 5 seconds before dispensing the receipt.",
      },
      errorSpecs: [],
      transitions: [
        { label: { zh: "5 秒後 → 請取出交易明細", en: "Next → Take Receipt" }, target: "S09D_RETAIN_RECEIPT" },
      ],
    },

    S09D_RETAIN_RECEIPT: {
      id: "S09D_RETAIN_RECEIPT",
      stepIndex: 12,
      isExceptionBranch: true,
      stageLabel: { zh: "退卡異常 3/3", en: "Eject Fault 3/3" },
      title: { zh: "退卡失敗：請取出交易明細", en: "Card Retained: Take Receipt" },
      voiceCode: "V-ERR-09D",
      voiceText: {
        zh: "請取出交易明細。",
        en: "Please take your receipt.",
      },
      timeoutSec: 0,
      noSessionTimeout: true,
      silentAutoAdvanceSec: 10,
      timeoutLabel: { zh: "等待 10 秒（不倒數）→ 待機頁", en: "Wait 10s (No Countdown) → Standby" },
      timeoutBehavior: {
        zh: "畫面不顯示倒數；等待 10 秒後自動返回待機頁（點擊插圖可立即返回）。",
        en: "No visible countdown; returns automatically to Standby after 10s.",
      },
      systemNote: {
        zh: "退卡失敗專屬取明細頁（不顯示 ① ② ③ 步驟導引），可點擊下方按鈕預覽含「卡片已回收」註記之明細表。",
        en: "Dedicated receipt pickup screen for card-eject failure (no numbered ①②③ list). Click button below to inspect the slip.",
      },
      errorSpecs: [],
      transitions: [
        { label: { zh: "已取明細 → 待機頁", en: "Receipt Taken → Standby" }, target: "S01_IDLE" },
      ],
    },

    S10_TAKE_CASH: {
      id: "S10_TAKE_CASH",
      stepIndex: 13,
      stageLabel: { zh: "取物 2/3", en: "Collect 2/3" },
      title: { zh: "請取出鈔票", en: "Please Take Your Notes" },
      voiceCode: "V-010",
      voiceText: {
        zh: "請取出您的鈔票並請當面點清。",
        en: "Please take your notes and verify the amount.",
      },
      timeoutSec: 0,
      noSessionTimeout: true,
      waitDelaySec: 10,
      retentionCountdownSec: 30,
      timeoutLabel: { zh: "等待 10 秒 → 畫面倒數 30 秒", en: "Wait 10s → 30s Countdown" },
      timeoutBehavior: {
        zh: "不觸發操作逾時彈窗；先靜默等待 10 秒，第 10 秒後於步驟 ② 下方顯示橘字倒數 30 秒「機器將在 30 秒後回收鈔票」。",
        en: "No timeout popup; waits 10s, then displays orange 30s note-retention countdown.",
      },
      systemNote: {
        zh: "依交易與是否列印明細動態顯示步驟（若選「不列印明細表」僅顯示 ① 取卡、② 取鈔兩步驟）；點擊左側高亮步驟文字或右側插畫，皆可模擬取回鈔票並進入下一步。等待 10 秒後自動跳出橘字 30 秒回收倒數。",
        en: "Dynamically shows only required steps (2 steps when 'No Receipt' is selected). Click either the highlighted step on the left or the illustration on the right to advance. 30s retention countdown appears after 10s wait.",
      },
      errorSpecs: [
        {
          code: "E-TIMEOUT-CASH",
          trigger: { zh: "未取鈔超過 10 秒", en: "Notes uncollected > 10s" },
          uiChange: {
            zh: "步驟 ② 下方顯示「機器將在 30 秒後回收鈔票」並以橘色大字倒數。",
            en: "Displays orange 30s countdown notice below step 2.",
          },
          text: {
            zh: "機器將在 30 秒後回收鈔票",
            en: "Please take the notes in 30 seconds.",
          },
          severity: "warning",
        },
      ],
      transitions: [
        { label: { zh: "已取鈔 → 取明細", en: "Cash Taken → Receipt" }, target: "S11_TAKE_RECEIPT" },
        { label: { zh: "已取鈔 → 感謝使用（未印明細）", en: "Cash Taken → Thank You" }, target: "S12_THANK_YOU" },
      ],
    },

    S11_TAKE_RECEIPT: {
      id: "S11_TAKE_RECEIPT",
      stepIndex: 14,
      stageLabel: { zh: "取物 3/3", en: "Collect 3/3" },
      title: { zh: "請取出交易明細", en: "Please Take Your Receipt" },
      voiceCode: "V-011",
      voiceText: {
        zh: "請取出您的交易明細。",
        en: "Please take your receipt.",
      },
      timeoutSec: 0,
      noSessionTimeout: true,
      silentAutoAdvanceSec: 10,
      timeoutLabel: { zh: "等待 10 秒（不倒數）→ 感謝使用", en: "Wait 10s (No Countdown) → Thank You" },
      timeoutBehavior: {
        zh: "不觸發操作逾時且畫面不顯示倒數；等待 10 秒後自動跳轉至「感謝使用」（若為連續交易則返回金融卡首頁）。",
        en: "No timeout popup and no visible countdown; automatically transitions to Thank You after 10s (or Menu if continuing).",
      },
      systemNote: {
        zh: "左側 3 步驟導引高亮 ③；畫面保持乾淨不顯示倒數數字，點擊插畫可立即模擬取回，或點擊下方按鈕預覽紙本明細表。",
        en: "Step 3 highlighted; no visible countdown. Click illustration to simulate pickup or preview the receipt slip.",
      },
      errorSpecs: [
        {
          code: "E-PRN-02",
          trigger: { zh: "明細表出口卡紙", en: "Receipt jam" },
          uiChange: {
            zh: "明細表圖示改顯示黃色警告，引導改用行動銀行查詢紀錄。",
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
        { label: { zh: "已取明細 → 感謝使用", en: "Receipt Taken → Thank You" }, target: "S12_THANK_YOU" },
      ],
    },

    S12_THANK_YOU: {
      id: "S12_THANK_YOU",
      stepIndex: 15,
      stageLabel: { zh: "交易結束", en: "Complete" },
      title: { zh: "感謝使用", en: "Thank You" },
      voiceCode: "V-012",
      voiceText: {
        zh: "感謝您的使用，歡迎再度光臨。",
        en: "Thank you for using our ATM. Have a great day.",
      },
      timeoutSec: 5,
      noSessionTimeout: true,
      isAutoAdvance: true,
      autoTarget: "S01_IDLE",
      timeoutLabel: { zh: "5 秒（自動回待機頁）", en: "5s (Return to Standby)" },
      timeoutBehavior: {
        zh: "不觸發操作逾時；5 秒後自動返回「待機頁 S01_IDLE」。",
        en: "No timeout popup; loops back to S01_IDLE automatically after 5s.",
      },
      systemNote: {
        zh: "顯示愛心揮手吉祥物與下方 928×206 等比例放大宣導橫幅；點擊畫面任意處可立即返回待機頁。",
        en: "Displays waving heart mascot and 928×206 promo banner; tap anywhere to return to Standby.",
      },
      errorSpecs: [],
      transitions: [
        { label: { zh: "返回待機頁", en: "Back to Standby" }, target: "S01_IDLE" },
      ],
    },
  },
};
