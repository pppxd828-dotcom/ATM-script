/**
 * ATM 15" Pure-Touch Simulator — Interactive State Machine & Demo Engine
 */
(function () {
  "use strict";

  const CFG = window.ATM_CONFIG;
  const ILL = window.ATM_ILLUSTRATIONS;

  const state = {
    currentScreenId: "S01_IDLE",
    lang: "zh", // 'zh' | 'en'
    enableFaceCheck: true,
    autoAdvance: true,
    showSpecPanel: true,
    showHeaderRibbon: true,
    pinInput: "",
    pinErrorAttempts: 0,
    amountInput: "",
    withdrawAmount: 3000,
    transactionType: "withdrawal", // 'withdrawal' | 'balance' | 'exit'
    wantsReceipt: true,
    hideBalance: false,
    balance: CFG.DEMO_DATA.initialBalance,
    activeErrorCode: null,
    activeErrorTextOverride: null,
    activeErrorSeverityOverride: null,
    timeoutWarningOpen: false,
    timeoutGraceSec: 10,
    remainingSec: 0,
    totalSec: 0,
    timerPaused: false,
    receiptPreviewOpen: false,
    langPopoverOpen: false,
    contactModalOpen: false,
    isQuickWithdraw: false,
    wantsChangeNotes: false,
    continueAfterCollect: false,
    quickKeyPrefix: null,
    collectPhase: "idle", // 'idle' | 'wait' | 'countdown' | 'silent_wait'
    collectWaitSec: 10,
    collectCountdownSec: 30,
    modules: {
      cardReader: "ok", // 'ok' | 'fault'
      withdrawModule: "ok", // 'ok' | 'no_100' | 'no_1000' | 'fault'
      depositModule: "ok", // 'ok' | 'fault'
      passbookModule: "ok", // 'ok' | 'fault'
      receiptModule: "ok", // 'ok' | 'fault'
    },
    cardContext: "passbook", // 'passbook' | 'giro' | 'interbank' | 'cardless'
    machineType: "deposit_withdraw", // 'deposit_withdraw' | 'withdraw_only'
    festivalMode: false,
    previewAllSuspended: false,
    activeModulePreset: "all_ok",
    lastTxnTime: formatNow(),
    lastTxnSeq: "A082941",
    balanceDrawerOpen: false,
    drawerHideBalance: true,
    voiceEventNote: "",
    transfer: {
      focusIdx: 0, // 0: bankCode, 1: account, 2: amount
      bankCode: "",
      bankName: "",
      account: "",
      amount: "",
      fee: 0,
    },
    speaking: false,
  };

  let tickTimer = null;
  let toastTimer = null;
  let quickKeyTimer = null;

  /* ---------------- Utilities ---------------- */
  function t(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    return obj[state.lang] || obj.zh || obj.en || "";
  }

  function zhEn(zh, en) {
    return state.lang === "zh" ? zh : en;
  }

  function fmtMoney(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  function formatNow() {
    const d = new Date();
    const pad = (x) => String(x).padStart(2, "0");
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function formatRocDate() {
    const d = new Date();
    const pad = (x) => String(x).padStart(2, "0");
    return `${d.getFullYear() - 1911}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
  }

  /** 資料編排規則：存簿帳號於餘額查詢抽屜顯示為 7+7 */
  function formatPassbookAccount77(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 14) {
      return `${digits.slice(0, 7)} ${digits.slice(7)}`;
    }
    return raw || "";
  }

  /** 未輸入即按確認鍵：視為無效動作（無提示、無語音、重置逾時秒數） */
  function resetTimeoutSilently(note) {
    const scr = currentScreen();
    if (scr && scr.timeoutSec > 0 && !scr.noSessionTimeout) {
      state.remainingSec = scr.timeoutSec;
      state.totalSec = scr.timeoutSec;
    }
    if (note) state.voiceEventNote = note;
    updateLiveTimerUI();
    renderSpecPanel();
  }

  function currentScreen() {
    return CFG.SCREENS[state.currentScreenId];
  }

  function resolveStandbyModuleState() {
    const m = state.modules;
    const isWithdrawOnly = state.machineType === "withdraw_only";
    const cardOk = m.cardReader === "ok";
    const wdFault = m.withdrawModule === "fault" || m.withdrawModule === "no_1000";
    const onlyThousand = m.withdrawModule === "no_100";
    const depFault = !isWithdrawOnly && m.depositModule === "fault";
    const pbFault = m.passbookModule === "fault";
    const rcptFault = m.receiptModule === "fault";
    const anyPartialFault = wdFault || depFault || pbFault || rcptFault;

    const faultItemsZh = [];
    const faultItemsEn = [];
    if (wdFault) {
      faultItemsZh.push("提款");
      faultItemsEn.push("withdrawal");
    }
    if (depFault) {
      faultItemsZh.push("存款");
      faultItemsEn.push("deposit");
    }
    if (pbFault) {
      faultItemsZh.push("補摺");
      faultItemsEn.push("passbook update");
    }
    if (rcptFault) {
      faultItemsZh.push("明細表列印");
      faultItemsEn.push("paper receipt");
    }

    const alertZh = faultItemsZh.length ? `暫停${faultItemsZh.join("、")}服務` : "";
    const alertEn = faultItemsEn.length ? `Suspension of ${faultItemsEn.join(", ")} services.` : "";

    // 讀卡異常 ＋ 無可用存／提服務（存提機：存提皆異常；單提機：提款異常） -> 暫停服務頁 (A2.10)
    if (!cardOk && wdFault && (isWithdrawOnly || depFault)) {
      return {
        cardOk,
        wdFault,
        onlyThousand,
        depFault,
        pbFault,
        rcptFault,
        anyPartialFault,
        showOutOfServiceA210: true,
        showServiceAlert: true,
        alertZh,
        alertEn,
        bottomMode: "normal",
        showDenomBlock: false,
        availableBills: [],
        showLangBtn: false,
        insertCardDisabled: true,
      };
    }

    // 模組全正常（或僅百鈔用罄、千鈔尚可提領）
    if (cardOk && !anyPartialFault) {
      return {
        cardOk,
        wdFault,
        onlyThousand,
        depFault,
        pbFault,
        rcptFault,
        anyPartialFault,
        showOutOfServiceA210: false,
        showServiceAlert: false,
        alertZh: "",
        alertEn: "",
        bottomMode: "normal",
        showDenomBlock: true,
        availableBills: onlyThousand ? [1000] : [1000, 100],
        showLangBtn: true,
        insertCardDisabled: false,
      };
    }

    // 讀卡異常，其餘正常 -> 移除公告區，底部顯示讀卡故障提示並移除面額／icon／語言
    if (!cardOk && !anyPartialFault) {
      return {
        cardOk,
        wdFault,
        onlyThousand,
        depFault,
        pbFault,
        rcptFault,
        anyPartialFault,
        showOutOfServiceA210: false,
        showServiceAlert: false,
        alertZh: "",
        alertEn: "",
        bottomMode: "card_reader_error",
        showDenomBlock: false,
        availableBills: [],
        showLangBtn: false,
        insertCardDisabled: true,
      };
    }

    // 讀卡異常 ＋ 部分異常（存提至少一個正常）
    if (!cardOk && anyPartialFault) {
      return {
        cardOk,
        wdFault,
        onlyThousand,
        depFault,
        pbFault,
        rcptFault,
        anyPartialFault,
        showOutOfServiceA210: false,
        showServiceAlert: true,
        alertZh,
        alertEn,
        bottomMode: "card_reader_error",
        showDenomBlock: false,
        availableBills: [],
        showLangBtn: false,
        insertCardDisabled: true,
      };
    }

    // 讀卡正常 ＋ 部分異常
    return {
      cardOk,
      wdFault,
      onlyThousand,
      depFault,
      pbFault,
      rcptFault,
      anyPartialFault,
      showOutOfServiceA210: false,
      showServiceAlert: true,
      alertZh,
      alertEn,
      bottomMode: "normal",
      showDenomBlock: !wdFault,
      availableBills: wdFault ? [] : onlyThousand ? [1000] : [1000, 100],
      showLangBtn: true,
      insertCardDisabled: false,
    };
  }

  function resolveMenuGreetingAndVoice(opts = {}) {
    const g = (CFG.MODULE_RULES && CFG.MODULE_RULES.greetings) || {};
    const m = state.modules;
    const isWithdrawOnly = state.machineType === "withdraw_only";
    const isCardless = !!opts.forceCardless || state.cardContext === "cardless";
    const rcptFault = m.receiptModule === "fault";
    const wdFault = m.withdrawModule === "fault" || m.withdrawModule === "no_1000";
    // 單提機無存款模組；多語介面暫未開放他行卡存款
    const depFaultRaw = !isWithdrawOnly && m.depositModule === "fault";
    const effectiveDepFault =
      depFaultRaw && !(state.cardContext === "interbank" && state.lang !== "zh");

    // 優先順序：明細故障 > 存提故障 > 節慶 > 預設招呼語
    if (rcptFault) {
      return {
        ...g.menu5,
        tone: "warning",
        reason: zhEn("明細故障（最高優先）", "Receipt Fault (Highest)"),
        wdFault,
        depFault: depFaultRaw,
        rcptFault,
      };
    }

    if (wdFault && effectiveDepFault) {
      return {
        ...g.menu4,
        tone: "warning",
        reason: zhEn("存提故障", "WD & Dep Fault"),
        wdFault,
        depFault: depFaultRaw,
        rcptFault,
      };
    }

    if (wdFault) {
      return {
        ...g.menu2,
        tone: "warning",
        reason: zhEn("無法提款", "Withdraw Fault"),
        wdFault,
        depFault: depFaultRaw,
        rcptFault,
      };
    }

    if (effectiveDepFault) {
      return {
        ...g.menu3,
        tone: "warning",
        reason: zhEn("無法存款", "Deposit Fault"),
        wdFault,
        depFault: depFaultRaw,
        rcptFault,
      };
    }

    if (state.festivalMode) {
      const baseVoice = isCardless
        ? isWithdrawOnly && g.menu34WithdrawOnly
          ? g.menu34WithdrawOnly
          : g.menu34
        : g.menu1;
      return {
        voiceCode: baseVoice.voiceCode,
        voiceText: baseVoice.voiceText,
        greetingZh: g.festival.greetingZh,
        greetingSub: g.festival.greetingSub,
        tone: "festival",
        reason: zhEn("節慶招呼語", "Festival Greeting"),
        wdFault,
        depFault: depFaultRaw,
        rcptFault,
      };
    }

    if (isCardless) {
      const cardlessRule = isWithdrawOnly && g.menu34WithdrawOnly ? g.menu34WithdrawOnly : g.menu34;
      return {
        ...cardlessRule,
        tone: "normal",
        reason: isWithdrawOnly ? zhEn("無卡預設（單提機）", "Cardless (WD Only)") : zhEn("無卡預設", "Cardless Default"),
        wdFault,
        depFault: depFaultRaw,
        rcptFault,
      };
    }

    return {
      ...g.menu1,
      tone: "normal",
      reason: zhEn("預設招呼語", "Default Greeting"),
      wdFault,
      depFault: depFaultRaw,
      rcptFault,
    };
  }

  function getEffectiveVoice(scr) {
    if (scr && scr.id === "S05_MAIN_MENU") {
      const resolved = resolveMenuGreetingAndVoice();
      return {
        voiceCode: resolved.voiceCode,
        voiceText: resolved.voiceText,
      };
    }
    if (scr && scr.id === "S01B_CARDLESS_MENU") {
      const resolved = resolveMenuGreetingAndVoice({ forceCardless: true });
      return {
        voiceCode: resolved.voiceCode,
        voiceText: resolved.voiceText,
      };
    }
    return {
      voiceCode: scr ? scr.voiceCode : "",
      voiceText: scr ? scr.voiceText : "",
    };
  }

  function syncPresetIdFromModules() {
    const presets = CFG.MODULE_PRESETS || [];
    const matched = presets.find((p) => {
      if (p.cardContext !== state.cardContext) return false;
      return Object.keys(p.modules).every((k) => p.modules[k] === state.modules[k]);
    });
    state.activeModulePreset = matched ? matched.id : "custom";
  }

  function applyModulePreset(presetId) {
    const preset = (CFG.MODULE_PRESETS || []).find((p) => p.id === presetId);
    if (!preset) return;
    state.modules = { ...preset.modules };
    state.cardContext = preset.cardContext;
    state.activeModulePreset = preset.id;
    state.previewAllSuspended = false;
    renderAll();
  }

  function activeErrorSpec() {
    if (!state.activeErrorCode) return null;
    const scr = currentScreen();
    const found = (scr.errorSpecs || []).find((e) => e.code === state.activeErrorCode);
    if (found) return found;
    return null;
  }

  function setError(code, customText, customSeverity) {
    state.activeErrorCode = code;
    state.activeErrorTextOverride = customText || null;
    state.activeErrorSeverityOverride = customSeverity || null;
    renderAll();
  }

  function clearError() {
    state.activeErrorCode = null;
    state.activeErrorTextOverride = null;
    state.activeErrorSeverityOverride = null;
    renderAll();
  }

  function stopSpeech() {
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
    state.speaking = false;
  }

  function speakCurrentVoice() {
    const scr = currentScreen();
    const eff = getEffectiveVoice(scr);
    const text = t(eff.voiceText);
    if (!("speechSynthesis" in window)) {
      state.speaking = true;
      renderSpecPanel();
      setTimeout(() => {
        state.speaking = false;
        renderSpecPanel();
      }, 1500);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = state.lang === "zh" ? "zh-TW" : "en-US";
      utter.rate = 1.0;
      state.speaking = true;
      utter.onend = () => {
        state.speaking = false;
        renderSpecPanel();
      };
      utter.onerror = () => {
        state.speaking = false;
        renderSpecPanel();
      };
      window.speechSynthesis.speak(utter);
      renderSpecPanel();
    } catch (_) {
      state.speaking = false;
    }
  }

  /* ---------------- Navigation & Timer ---------------- */
  function clearTicker() {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (quickKeyTimer) {
      clearTimeout(quickKeyTimer);
      quickKeyTimer = null;
    }
  }

  function goToScreen(screenId, opts = {}) {
    if (!CFG.SCREENS[screenId]) return;
    stopSpeech();
    clearTicker();

    state.currentScreenId = screenId;
    state.activeErrorCode = null;
    state.activeErrorTextOverride = null;
    state.activeErrorSeverityOverride = null;
    state.timeoutWarningOpen = false;
    state.receiptPreviewOpen = false;
    state.langPopoverOpen = false;
    state.contactModalOpen = false;
    state.balanceDrawerOpen = false;
    state.voiceEventNote = "";
    state.quickKeyPrefix = null;
    state.timerPaused = false;
    state.collectPhase = "idle";

    if (screenId === "S01_IDLE") {
      state.pinInput = "";
      state.pinErrorAttempts = 0;
      state.amountInput = "";
      state.isQuickWithdraw = false;
      state.wantsChangeNotes = false;
      state.continueAfterCollect = false;
      state.wantsReceipt = true;
      state.transactionType = opts.keepTxn ? state.transactionType : "withdrawal";
    }
    if (screenId === "S03_PIN_ENTRY") {
      state.pinInput = "";
      state.voiceEventNote = zhEn("初次進入輸入頁：欄位清空、Focus 停於欄位 1、播報標題語音", "Initial entry: cleared, Focus on Field 1, title voice played");
    }
    if (screenId === "S05_MAIN_MENU") {
      state.isQuickWithdraw = false;
      state.wantsChangeNotes = false;
      state.continueAfterCollect = false;
      state.wantsReceipt = true;
    }
    if (screenId === "S05B_WITHDRAW_AMOUNT") {
      state.transactionType = "withdrawal";
      state.amountInput = "";
      state.voiceEventNote = zhEn("初次進入輸入頁：欄位清空、Focus 停於欄位 1、播報標題語音", "Initial entry: cleared, Focus on Field 1, title voice played");
    }
    if (screenId === "S05D_CHANGE_NOTES" || screenId === "S07_COUNTING_CASH") {
      state.transactionType = "withdrawal";
    }
    if (screenId === "S05E_TRANSFER_INPUT") {
      if (opts.fromLookupSelect) {
        state.transfer.focusIdx = 1;
        state.voiceEventNote = zhEn("查詢代號已代入欄位 1：Focus 移至欄位 2、不播報標題語音", "Bank code filled into Field 1: Focus on Field 2, no voice replay");
      } else if (opts.fromLookupCancel) {
        state.transfer = { focusIdx: 0, bankCode: "", bankName: "", account: "", amount: "", fee: 0 };
        state.voiceEventNote = zhEn("查詢代號點選「0 回上一頁」：退回欄位 1、播報標題語音", "Lookup canceled (0 Back): Focus on Field 1, replay title voice");
      } else if (!opts.preserveTransfer) {
        state.transfer = { focusIdx: 0, bankCode: "", bankName: "", account: "", amount: "", fee: 0 };
        state.voiceEventNote = zhEn("初次進入輸入頁：欄位皆清空、Focus 停於欄位 1、播報標題語音", "Initial entry: all cleared, Focus on Field 1, title voice played");
      }
    }
    if (screenId === "S08_RESULT") {
      state.hideBalance = true; // 預設遮蔽可用餘額 **********
      state.lastTxnTime = formatNow();
      state.lastTxnSeq = "A" + String(Math.floor(100000 + Math.random() * 899999));
    }
    if (screenId === "S05C_BALANCE_RESULT") {
      state.lastTxnTime = formatNow();
      state.lastTxnSeq = "A" + String(Math.floor(100000 + Math.random() * 899999));
    }

    const scr = currentScreen();
    state.totalSec = scr.timeoutSec || 0;
    state.remainingSec = scr.timeoutSec || 0;

    if (screenId === "S09_TAKE_CARD" || screenId === "S10_TAKE_CASH") {
      state.collectPhase = "wait";
      state.collectWaitSec = scr.waitDelaySec || 10;
      state.collectCountdownSec = scr.retentionCountdownSec || 30;
    } else if (screenId === "S11_TAKE_RECEIPT" || screenId === "S09D_RETAIN_RECEIPT") {
      state.collectPhase = "silent_wait";
      state.collectWaitSec = scr.silentAutoAdvanceSec || 10;
    }

    renderAll();
    startTimerForCurrentScreen();
  }

  function startTimerForCurrentScreen() {
    clearTicker();
    const scr = currentScreen();

    // S09 / S10: 靜默等待 10 秒 -> 畫面跳出橘字倒數 30 秒（不觸發操作逾時彈窗）
    if (scr.id === "S09_TAKE_CARD" || scr.id === "S10_TAKE_CASH") {
      tickTimer = setInterval(() => {
        if (state.timerPaused) return;
        if (state.collectPhase === "wait") {
          state.collectWaitSec = Math.max(0, state.collectWaitSec - 1);
          if (state.collectWaitSec <= 0) {
            state.collectPhase = "countdown";
            renderAll();
          } else {
            updateLiveTimerUI();
          }
        } else if (state.collectPhase === "countdown") {
          state.collectCountdownSec = Math.max(0, state.collectCountdownSec - 1);
          updateLiveTimerUI();
          if (state.collectCountdownSec <= 0) {
            if (scr.id === "S09_TAKE_CARD") {
              // 退卡失敗：提款交易先回收鈔券，其餘交易直接跳至退卡失敗頁
              goToScreen(
                state.transactionType === "withdrawal"
                  ? "S09B_RETAIN_PROCESSING"
                  : "S09C_CARD_RETURN_FAILED"
              );
            } else {
              goToScreen("S01_IDLE");
            }
          }
        }
      }, 1000);
      return;
    }

    // S11 / S09D: 等待 10 秒不顯示倒數 -> 直接跳下一頁
    if (scr.id === "S11_TAKE_RECEIPT" || scr.id === "S09D_RETAIN_RECEIPT") {
      tickTimer = setInterval(() => {
        if (state.timerPaused) return;
        state.collectWaitSec = Math.max(0, state.collectWaitSec - 1);
        updateLiveTimerUI();
        if (state.collectWaitSec <= 0) {
          if (scr.id === "S09D_RETAIN_RECEIPT") {
            goToScreen("S01_IDLE");
          } else {
            goToScreen(state.continueAfterCollect ? "S05_MAIN_MENU" : "S12_THANK_YOU");
          }
        }
      }, 1000);
      return;
    }

    if (!scr.timeoutSec || scr.timeoutSec <= 0) return;

    tickTimer = setInterval(() => {
      if (state.timerPaused) return;

      if (state.timeoutWarningOpen) {
        state.timeoutGraceSec = Math.max(0, state.timeoutGraceSec - 1);
        if (state.timeoutGraceSec <= 0) {
          state.timeoutWarningOpen = false;
          if (state.currentScreenId === "S01_IDLE" || state.currentScreenId === "S12_THANK_YOU") {
            goToScreen("S01_IDLE");
          } else {
            state.transactionType = "exit";
            goToScreen("S09_TAKE_CARD");
          }
          return;
        }
        renderAtmModalOnly();
        return;
      }

      if (scr.isAutoAdvance) {
        if (!state.autoAdvance) return;
        state.remainingSec = Math.max(0, Number((state.remainingSec - 0.1).toFixed(1)));
        updateLiveTimerUI();
        if (state.remainingSec <= 0) {
          const nextTarget =
            scr.id === "S06_PROCESSING" && state.transactionType === "transfer"
              ? "S08_RESULT"
              : scr.autoTarget;
          goToScreen(nextTarget);
        }
      } else if (!scr.noSessionTimeout) {
        state.remainingSec = Math.max(0, state.remainingSec - 1);
        updateLiveTimerUI();
        if (state.remainingSec <= 0) {
          triggerTimeoutModal();
        }
      }
    }, scr.isAutoAdvance ? 100 : 1000);
  }

  function triggerTimeoutModal() {
    const scr = currentScreen();
    if (scr.id === "S09_TAKE_CARD" || scr.id === "S10_TAKE_CASH") {
      state.collectPhase = "countdown";
      state.collectWaitSec = 0;
      state.collectCountdownSec = scr.retentionCountdownSec || 30;
      renderAll();
      return;
    }
    if (scr.noSessionTimeout) return;
    state.timeoutWarningOpen = true;
    state.timeoutGraceSec = 10;
    renderAll();
  }

  function resetCurrentTimer() {
    const scr = currentScreen();
    if (scr.id === "S09_TAKE_CARD" || scr.id === "S10_TAKE_CASH") {
      state.collectPhase = "wait";
      state.collectWaitSec = scr.waitDelaySec || 10;
      state.collectCountdownSec = scr.retentionCountdownSec || 30;
      state.timerPaused = false;
      renderAll();
      return;
    }
    if (scr.id === "S11_TAKE_RECEIPT" || scr.id === "S09D_RETAIN_RECEIPT") {
      state.collectPhase = "silent_wait";
      state.collectWaitSec = scr.silentAutoAdvanceSec || 10;
      state.timerPaused = false;
      renderAll();
      return;
    }
    state.remainingSec = scr.timeoutSec || 0;
    state.totalSec = scr.timeoutSec || 0;
    state.timeoutWarningOpen = false;
    state.timerPaused = false;
    renderAll();
  }

  function visibleScreenOrder() {
    return CFG.SCREEN_ORDER.filter((id) => {
      if (id === "S03B_FACE_CHECK" && !state.enableFaceCheck) return false;
      const scr = CFG.SCREENS[id];
      if (scr && scr.isExceptionBranch && id !== state.currentScreenId) return false;
      return true;
    });
  }

  function stepRelative(delta) {
    const order = visibleScreenOrder();
    const idx = order.indexOf(state.currentScreenId);
    const nextIdx = Math.max(0, Math.min(order.length - 1, idx + delta));
    goToScreen(order[nextIdx]);
  }

  /* ---------------- Transaction Logic ---------------- */
  function handlePinConfirm() {
    if (state.pinErrorAttempts >= CFG.DEMO_DATA.maxPinAttempts) {
      setError("E-PIN-03");
      return;
    }
    if (state.pinInput.length === 0) {
      resetTimeoutSilently(zhEn("未輸入即按確認：無效動作（無提示、無語音、重置秒數）", "Empty confirm: no-op, timer reset"));
      return;
    }
    if (state.pinInput.length < 6) {
      state.pinInput = "";
      setError("E-PIN-01");
      return;
    }
    if (state.pinInput !== CFG.DEMO_DATA.validPin) {
      state.pinErrorAttempts += 1;
      state.pinInput = "";
      if (state.pinErrorAttempts >= CFG.DEMO_DATA.maxPinAttempts) {
        setError("E-PIN-03");
      } else {
        setError("E-PIN-02");
      }
      return;
    }

    state.pinErrorAttempts = 0;
    goToScreen(state.enableFaceCheck ? "S03B_FACE_CHECK" : "S04_VERIFYING");
  }

  function attemptWithdraw(amt, isQuick = false) {
    const mod = state.modules.withdrawModule;
    if (mod === "fault" || mod === "no_1000") {
      setError("E-AMT-03", zhEn("本機台目前暫停提款服務，請選擇其他功能或改用鄰近ATM。", "Cash withdrawal is temporarily unavailable."), "error");
      return;
    }
    if (!isQuick && String(amt ?? "").trim() === "") {
      resetTimeoutSilently(zhEn("未輸入即按確認：無效動作（無提示、無語音、重置秒數）", "Empty confirm: no-op, timer reset"));
      return;
    }
    const onlyThousand = mod === "no_100";
    const minStep = onlyThousand ? 1000 : 100;
    const n = Number(amt);
    if (!n || n < minStep || n % minStep !== 0) {
      if (!isQuick) state.amountInput = "";
      if (onlyThousand) {
        setError(
          "E-AMT-01",
          zhEn("目前僅提供仟元鈔（百鈔已用罄），請輸入 1,000 的整數倍金額。", "NT$100 notes unavailable. Please enter a multiple of 1,000."),
          "warning"
        );
      } else {
        setError("E-AMT-01");
      }
      return;
    }
    if (n > CFG.DEMO_DATA.singleLimit) {
      if (!isQuick) state.amountInput = "";
      setError("E-AMT-02");
      return;
    }
    if (n > state.balance) {
      if (!isQuick) state.amountInput = "";
      setError("E-AMT-03");
      return;
    }
    state.transactionType = "withdrawal";
    state.withdrawAmount = n;
    state.isQuickWithdraw = !!isQuick;
    state.continueAfterCollect = false;

    if (isQuick || onlyThousand) {
      // 快速提款（71~77）或僅提供仟元鈔時直接扣款發鈔（略過是否換鈔）
      state.wantsChangeNotes = false;
      state.balance -= n;
      goToScreen("S06_PROCESSING");
    } else if (n >= 1000) {
      // 一般提款 >= 1,000 元進入「是否換鈔」畫面
      goToScreen("S05D_CHANGE_NOTES");
    } else {
      state.wantsChangeNotes = false;
      state.balance -= n;
      goToScreen("S06_PROCESSING");
    }
  }

  /* ---------------- Shared ATM Sub-components ---------------- */
  function renderTopBar() {
    const d = CFG.DEMO_DATA;
    return `
      <div class="atm-topbar">
        <div class="atm-bank-logo">
          <div class="atm-logo-mark">B</div>
          <div class="atm-bank-name">
            <strong>${t(d.bankName)}</strong>
            <span>${zhEn("自動化服務系統 · 15吋觸控機", "Self-Service ATM · 15\" Touch")}</span>
          </div>
        </div>
        <div class="atm-topbar-right">
          <span class="atm-id-chip">${d.atmId}</span>
          <div class="atm-lang-toggle" role="group" aria-label="Language">
            <button type="button" class="atm-lang-btn ${state.lang === "zh" ? "is-active" : ""}" data-action="set-lang" data-lang="zh">繁中</button>
            <button type="button" class="atm-lang-btn ${state.lang === "en" ? "is-active" : ""}" data-action="set-lang" data-lang="en">EN</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderPromoBanner(compact = false) {
    return `
      <div class="promo-banner ${compact ? "is-compact" : ""}">
        <div class="promo-copy">
          <h3>${zhEn("數位帳戶 × 行動提款更便利", "Digital Banking & Fast Cash")}</h3>
          <p>${zhEn("下載行動銀行 App，享受跨行提款優惠與即時帳務通知", "Download our mobile app for instant alerts & fee perks")}</p>
          ${compact ? "" : `<div class="promo-badges"><span class="store-badge">Google Play</span><span class="store-badge">App Store</span></div>`}
        </div>
        <div class="promo-visual">
          ${ILL.promoCard()}
          ${ILL.mascot("idle", compact ? 74 : 96)}
        </div>
      </div>
    `;
  }

  function renderActiveErrorBanner() {
    const spec = activeErrorSpec();
    if (!spec) return "";
    // E-PIN-03 uses critical modal instead of just inline bar
    if (spec.code === "E-PIN-03") return "";
    const sev = state.activeErrorSeverityOverride || spec.severity || "error";
    const text = state.activeErrorTextOverride || t(spec.text);
    const icon = sev === "warning" ? "⚠" : sev === "info" ? "ℹ" : "✖";
    return `
      <div class="atm-alert-bar ${sev}" role="alert" style="margin-bottom: 10px;">
        <span>${icon}</span>
        <span class="atm-alert-code">${spec.code}</span>
        <span style="flex:1;">${text}</span>
      </div>
    `;
  }

  /**
   * 專案共用：輸入框檢核錯誤提示（欄位正下方無外框橘色中英文字）
   * 後續所有輸入欄位檢核錯誤統一搭配 `.is-field-error` 使用此函式。
   */
  function renderInlineFieldError(allowedCodes = null) {
    const spec = activeErrorSpec();
    if (!spec || spec.code === "E-PIN-03") return "";
    if (Array.isArray(allowedCodes) && !allowedCodes.includes(spec.code)) return "";

    const primaryZh = state.activeErrorTextOverride
      ? state.activeErrorTextOverride
      : (spec.text && spec.text.zh) || t(spec.text);
    const secondaryEn = state.activeErrorTextOverride
      ? ""
      : (spec.text && spec.text.en) || "";

    if (state.lang === "en" && secondaryEn) {
      return `
        <div class="input-error-msg" role="alert">
          <div class="input-error-zh">${secondaryEn}</div>
          <div class="input-error-en">${primaryZh}</div>
        </div>
      `;
    }

    return `
      <div class="input-error-msg" role="alert">
        <div class="input-error-zh">${primaryZh}</div>
        ${secondaryEn ? `<div class="input-error-en">${secondaryEn}</div>` : ""}
      </div>
    `;
  }

  function renderNumericKeypad(confirmLabel, onCancelAction, cancelLabel) {
    const disabled = state.activeErrorCode === "E-PIN-03" ? "disabled" : "";
    const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
    return `
      <div class="touch-keypad">
        ${digits
          .map(
            (d) => `<button type="button" class="kp-key" data-action="kp-digit" data-digit="${d}" ${disabled}>${d}</button>`
          )
          .join("")}
        <button type="button" class="kp-key kp-clear" data-action="kp-clear" ${disabled}>${zhEn("清除", "Clear")}</button>
        <button type="button" class="kp-key" data-action="kp-digit" data-digit="0" ${disabled}>0</button>
        <button type="button" class="kp-key kp-back" data-action="kp-back" ${disabled}>⌫ ${zhEn("更正", "Del")}</button>
        <button type="button" class="kp-key kp-cancel" data-action="${onCancelAction}">${cancelLabel}</button>
        <button type="button" class="kp-key kp-confirm" data-action="kp-confirm" ${disabled}>${confirmLabel} ✓</button>
      </div>
    `;
  }

  /* ---------------- Individual Screen Renderers ---------------- */
  function renderScreenBody() {
    const id = state.currentScreenId;
    const err = activeErrorSpec();

    if (id === "S01_IDLE") {
      const d = CFG.DEMO_DATA;
      const outOfService = err && err.code === "E-SYS-01";
      const alertHtml = renderActiveErrorBanner();
      const langPopover = state.langPopoverOpen
        ? `
          <div class="s01-lang-popover" role="menu" aria-label="Language options">
            <button type="button" class="s01-lang-opt ${state.lang === "zh" ? "is-active" : ""}" data-action="select-lang-option" data-lang="zh">
              <span>繁體中文</span><span>${state.lang === "zh" ? "✓" : ""}</span>
            </button>
            <button type="button" class="s01-lang-opt ${state.lang === "en" ? "is-active" : ""}" data-action="select-lang-option" data-lang="en">
              <span>English</span><span>${state.lang === "en" ? "✓" : ""}</span>
            </button>
            <button type="button" class="s01-lang-opt" data-action="select-lang-option" data-lang="ja">
              <span>日本語</span><span class="phase-tag">${zhEn("第二階段", "Phase 2")}</span>
            </button>
            <button type="button" class="s01-lang-opt" data-action="select-lang-option" data-lang="id">
              <span>Bahasa Indonesia</span><span class="phase-tag">${zhEn("第二階段", "Phase 2")}</span>
            </button>
            <button type="button" class="s01-lang-opt" data-action="select-lang-option" data-lang="th">
              <span>ภาษาไทย</span><span class="phase-tag">${zhEn("第二階段", "Phase 2")}</span>
            </button>
            <button type="button" class="s01-lang-opt" data-action="select-lang-option" data-lang="vi">
              <span>Tiếng Việt</span><span class="phase-tag">${zhEn("第二階段", "Phase 2")}</span>
            </button>
          </div>
        `
        : "";

      const mod = resolveStandbyModuleState();
      if (mod.showOutOfServiceA210) {
        return `
          <div class="s01-oos-screen">
            <div class="s01-top-row">
              <div class="s01-announce-bar">
                <span class="s01-announce-icon">${ILL.bellIcon(21)}</span>
                <span class="s01-announce-text">${t(d.standbyAnnouncement)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:10px;">
                <span class="s01-oos-code-pill">A2.10</span>
                <span class="s01-machine-id">${d.atmId}</span>
              </div>
            </div>
            <div class="s01-oos-body">
              <div class="s01-oos-card">
                <div class="s01-oos-icon">!</div>
                <h1>${zhEn("本機台暫停服務", "Temporarily Out of Service")}</h1>
                <p class="s01-oos-en">${state.lang === "zh" ? "Temporarily Out of Service" : "本機台暫停服務"}</p>
                <div class="s01-service-alert">
                  <span class="s01-service-alert-icon">!</span>
                  <div class="s01-service-alert-text">
                    <strong>${state.lang === "zh" ? `讀卡機異常，${mod.alertZh}` : `Card reader error. ${mod.alertEn}`}</strong>
                    <span>${state.lang === "zh" ? `Card reader error. ${mod.alertEn}` : `讀卡機異常，${mod.alertZh}`}</span>
                  </div>
                </div>
                <div class="s01-oos-hotline">
                  ${zhEn("造成您的不便，敬請見諒。客服專線：", "We apologize for the inconvenience. Hotline:")}<strong>${d.hotline}</strong>
                </div>
              </div>
            </div>
            <div class="s01-bottom-bar" style="justify-content:flex-end;">
              <div class="s01-util-actions">
                <button type="button" class="s01-util-pill" data-action="open-contact-modal">
                  <span>${zhEn("聯絡我們 Contact Us", "Contact Us 聯絡我們")}</span>
                </button>
              </div>
            </div>
          </div>
        `;
      }

      const cardDisabled = outOfService || mod.insertCardDisabled;

      return `
        <div class="s01-screen">
          <div class="s01-top-row">
            <div class="s01-announce-bar">
              <span class="s01-announce-icon">${ILL.bellIcon(21)}</span>
              <span class="s01-announce-text">${t(d.standbyAnnouncement)}</span>
            </div>
            <span class="s01-machine-id">${d.atmId}</span>
          </div>

          ${alertHtml ? `<div class="s01-alert-overlay">${alertHtml}</div>` : ""}

          <div class="s01-teal-card">
            <div class="s01-hero-box">
              ${ILL.standbyHero()}
              ${state.showHeaderRibbon ? `<span class="s01-dim-badge">${zhEn("尺寸604*339", "604×339")}</span>` : ""}
              <div class="s01-hero-overlay">
                <div class="s01-hero-title">${t(d.standbyHeroTitle)}</div>
                <div class="s01-hero-loc">${t(d.standbyHeroLocation)} ${ILL.pinIcon(15)}</div>
              </div>
            </div>
            <div class="s01-qr-zone">
              <h3>${zhEn("下載行動服務", "Mobile App")}</h3>
              <p>${zhEn("開始你的便捷新生活", "Start your smart banking life")}</p>
              <div class="s01-qr-frame">
                ${ILL.qrCode(116)}
              </div>
              <div class="s01-qr-mascot">
                ${ILL.mascot("standby", 122)}
              </div>
            </div>
          </div>

          <div class="s01-middle-row">
            <div class="s01-left-col">
              <div class="s01-left-top">
                <button type="button" class="s01-cardless-pill" data-action="cardless-demo">
                  <span class="s01-cardless-num">1</span>
                  <div class="s01-cardless-copy">
                    <strong>${zhEn("無卡交易", "Cardless")}</strong>
                    <span>${zhEn("Cardless Transaction", "QR / Mobile Auth")}</span>
                  </div>
                </button>
                ${
                  state.machineType === "deposit_withdraw"
                    ? `<div class="s01-interbank-info">
                        <div class="s01-interbank-text">
                          <strong>${zhEn("本ATM提供<br>跨行存款服務", "Inter-bank<br>Deposit Here")}</strong>
                          <span>${zhEn("Inter-bank Deposit Available.<br>Please Insert Your Card.", "Insert card to begin.")}</span>
                        </div>
                        ${ILL.interbankDepositIcon()}
                      </div>`
                    : ""
                }
              </div>

              ${
                mod.showServiceAlert
                  ? `<div class="s01-service-alert">
                      <span class="s01-service-alert-icon">!</span>
                      <div class="s01-service-alert-text">
                        <strong>${state.lang === "zh" ? mod.alertZh : mod.alertEn}</strong>
                        <span>${state.lang === "zh" ? mod.alertEn : mod.alertZh}</span>
                      </div>
                    </div>`
                  : ""
              }
            </div>

            <button type="button" class="s01-insert-bare ${outOfService ? "is-disabled" : mod.insertCardDisabled ? "is-card-fault" : ""}" data-action="insert-card" ${cardDisabled ? "disabled" : ""} aria-label="${zhEn("請插入卡片", "Insert Card")}">
              <span class="s01-insert-title">${outOfService ? zhEn("暫停服務", "Unavailable") : mod.insertCardDisabled ? "暫時無法插卡" : zhEn("請插入卡片", "Insert Card")}</span>
              <span class="s01-insert-sub">${outOfService ? zhEn("維護中", "Out of Service") : mod.insertCardDisabled ? "Do Not Insert Card" : zhEn("Insert Card", "Tap to simulate")}</span>
              ${ILL.insertCardSlot(162, mod.insertCardDisabled && !outOfService)}
            </button>
          </div>

          <div class="s01-bottom-bar">
            ${
              mod.bottomMode === "card_reader_error"
                ? `<div class="s01-cardreader-err"><span class="cr-zh">讀卡機暫時故障，僅提供無卡交易</span><span class="cr-en">Card reader error. Cardless transactions only.</span></div>`
                : mod.showDenomBlock
                ? `<div class="s01-denom-group">
                    <span>${zhEn("本機可提領面額", "Available Notes")}</span>
                    <span class="s01-denom-bills">
                      ${mod.availableBills.map((amt) => ILL.billBadge(amt)).join("")}
                    </span>
                  </div>`
                : `<div></div>`
            }
            <div class="s01-util-actions">
              ${mod.showLangBtn ? langPopover : ""}
              ${
                mod.showLangBtn
                  ? `<button type="button" class="s01-util-pill ${state.langPopoverOpen ? "is-open" : ""}" data-action="toggle-lang-popover">
                      <span>${zhEn("語言 Language", "Language 語言")}</span>
                      ${ILL.langFlags()}
                    </button>`
                  : ""
              }
              <button type="button" class="s01-util-pill" data-action="open-contact-modal">
                <span>${zhEn("聯絡我們 Contact Us", "Contact Us 聯絡我們")}</span>
              </button>
            </div>
          </div>
        </div>
      `;
    }

    if (id === "S01B_CARDLESS_MENU") {
      const d = CFG.DEMO_DATA;
      const isWithdrawOnly = state.machineType === "withdraw_only";
      const mv = resolveMenuGreetingAndVoice({ forceCardless: true });
      const wdFault = mv.wdFault;
      const depFault = mv.depFault;
      const onlyThousand = state.modules.withdrawModule === "no_100";
      const allSusp = state.previewAllSuspended;

      const tiles = [
        {
          num: "1",
          key: "withdraw",
          icon: "withdraw",
          zh: "提款",
          en: "Cash Withdrawal",
          pill: wdFault || allSusp || onlyThousand ? "" : zhEn("供換鈔", "Change Notes"),
          isFault: wdFault || allSusp,
        },
        ...(!isWithdrawOnly
          ? [
              {
                num: "2",
                key: "deposit",
                icon: "deposit",
                zh: "存款",
                en: "Cash Deposit",
                pill: "",
                isFault: depFault || allSusp,
              },
            ]
          : []),
      ];

      const welcomeCls =
        mv.tone === "warning" ? "is-warning" : mv.tone === "festival" ? "is-festival" : "";
      const welcomePrimary =
        state.lang === "zh" ? mv.greetingZh : mv.greetingSub || mv.greetingZh;
      const welcomeSecondary =
        mv.tone === "warning"
          ? ""
          : state.lang === "zh"
          ? mv.greetingSub
          : mv.greetingZh;
      const alertHtml = renderActiveErrorBanner();

      return `
        <div class="ref-screen">
          <div class="ref-top-id-row"><span>${d.atmId}</span></div>
          ${alertHtml ? `<div class="s01-alert-overlay">${alertHtml}</div>` : ""}

          <div class="s01b-body">
            <div class="s01b-guide-card">
              <div class="s01b-guide-badge">${ILL.postAppBadge(56)}</div>
              <div class="s01b-guide-header">
                <strong>${zhEn("無卡提款<br>使用說明", "Cardless<br>Guide")}</strong>
              </div>
              <div class="s01b-guide-body">
                <div class="s01b-step">
                  <div class="s01b-step-pill">Step 1</div>
                  <div class="s01b-step-text">${zhEn("下載「行動郵局」APP<br>並申辦網路服務", "Download Post App<br>& activate online")}</div>
                </div>
                <div class="s01b-step">
                  <div class="s01b-step-pill">Step 2</div>
                  <div class="s01b-step-text">${zhEn("於「行動郵局」APP<br>開通「無卡提款」服務", "Enable Cardless<br>Cash in the App")}</div>
                </div>
                <div class="s01b-step">
                  <div class="s01b-step-pill">Step 3</div>
                  <div class="s01b-step-text">${zhEn("預約無卡提款<br>憑QR Code/序號及<br>無卡提款密碼進行提款", "Reserve & withdraw<br>with QR / PIN")}</div>
                </div>
                <div class="s01b-qr-box">
                  <span>${zhEn("掃描看申辦說明", "Scan for Guide")}</span>
                  ${ILL.qrCode(114)}
                </div>
              </div>
            </div>

            <div class="s01b-right-col">
              <div class="s01b-top-section">
                <div class="s01b-header-row">
                  <div class="s05-welcome-row ${welcomeCls}">
                    <strong>${welcomePrimary}</strong>
                    ${welcomeSecondary ? `<span>${welcomeSecondary}</span>` : ""}
                  </div>
                  <button type="button" class="s01b-home-btn" data-action="go-idle">0 ${zhEn("回首頁 Home", "Home 回首頁")}</button>
                </div>

                <div class="s01b-tile-grid">
                  ${tiles
                    .map(
                      (item) => `
                      <button type="button" class="s05-tile ${item.isFault ? "is-mod-disabled" : ""}" data-action="cardless-service" data-service="${item.key}" ${item.isFault ? "disabled" : ""}>
                        <div class="s05-tile-head">
                          <span class="s05-tile-num">${item.num}</span>
                          <span class="s05-tile-title">${zhEn(item.zh, item.en.split(" ")[0])}</span>
                          ${!item.isFault && item.pill ? `<span class="s05-tile-pill">${item.pill}</span>` : ""}
                        </div>
                        <div class="s05-tile-sub">${state.lang === "zh" ? item.en : item.zh}</div>
                        <div class="s05-tile-icon">${ILL.serviceIcon(item.icon)}</div>
                        ${item.isFault ? `<span class="s05-suspended-tag">${zhEn("暫停使用", "Unavailable")}</span>` : ""}
                      </button>`
                    )
                    .join("")}
                </div>
              </div>

              ${ILL.homePromoBanner(state.showHeaderRibbon ? "720*160" : "", "home")}
            </div>
          </div>
        </div>
      `;
    }

    if (id === "S01C_VOICE_CARD_ERROR") {
      return `
        <div class="s01c-voice-screen" data-action="return-idle" role="button" tabindex="0" aria-label="${zhEn("返回待機頁", "Return to Standby")}">
          <div class="ref-top-id-row" style="position:absolute;top:16px;right:48px;width:auto;">
            <span>${CFG.DEMO_DATA.atmId}</span>
          </div>
          <div class="s01c-voice-text">
            親愛的客戶您好<br/>
            本 ATM 目前讀卡模組故障，<br/>
            暫時無法提供服務，<br/>
            請在營業時間內逕洽營業窗口辦理，<br/>
            或改用鄰近自動櫃員機，<br/>
            不便之處，敬請見諒。
          </div>
          <div class="s01c-voice-hint">
            🎧 ${zhEn("點擊畫面或按 0／Esc 返回待機頁（8 秒後自動返回）", "Click or press 0 / Esc to return (auto-returns in 8s)")}
          </div>
        </div>
      `;
    }

    if (id === "S07_COUNTING_CASH") {
      return `
        <div class="ref-screen" data-action="skip-auto" style="cursor:pointer;">
          <div class="ref-top-id-row"><span>${CFG.DEMO_DATA.atmId}</span></div>
          <div class="ref-frame is-tall is-center" style="justify-content:flex-start;padding-top:68px;gap:42px;">
            <div>
              <h1 style="margin:0;font-size:44px;font-weight:800;letter-spacing:0.06em;">${zhEn("發鈔中", "Processing")}</h1>
              <p style="margin:6px 0 0;font-size:21px;font-weight:700;opacity:0.94;">${zhEn("Processing", "發鈔中")}</p>
            </div>
            <div style="margin-top:10px;">
              ${ILL.mascot("dispense", 290)}
            </div>
            <div class="processing-progress-track" style="width:320px;margin-top:8px;">
              <div class="processing-progress-fill" id="auto-progress-fill" style="width:${state.totalSec > 0 ? Math.max(0, Math.min(100, ((state.totalSec - state.remainingSec) / state.totalSec) * 100)) : 50}%;"></div>
            </div>
          </div>
        </div>
      `;
    }

    if (id === "S02_READING_CARD" || id === "S04_VERIFYING" || id === "S06_PROCESSING") {
      const copyMap = {
        S02_READING_CARD: {
          title: zhEn("卡片讀取中", "Reading Card"),
          sub: zhEn("請勿拔除金融卡，系統正在讀取晶片資訊…", "Please do not remove your card while we read chip data…"),
          node: zhEn("硬體節點：晶片讀卡機讀取 ATR", "Hardware: EMV Chip Read"),
        },
        S04_VERIFYING: {
          title: zhEn("身分驗證／處理中", "Verifying Credentials"),
          sub: zhEn("主機正在檢核密碼與帳戶狀態，請稍候…", "Validating PIN and account status with host…"),
          node: zhEn("流程節點：密碼驗證／主機檢核", "Node: PIN & Host Verification"),
        },
        S06_PROCESSING: {
          title: zhEn("交易處理中", "Processing Transaction"),
          sub: zhEn("帳務扣款處理中，請勿離開機台…", "Authorizing withdrawal debit. Please wait…"),
          node: zhEn(`流程節點：提款 NT$${fmtMoney(state.withdrawAmount)} 電文送出`, `Node: Debit NT$${fmtMoney(state.withdrawAmount)}`),
        },
        S07_COUNTING_CASH: {
          title: zhEn("數鈔中", "Counting Cash"),
          sub: zhEn(`正在為您點鈔 NT$${fmtMoney(state.withdrawAmount)}，請稍候…`, `Preparing NT$${fmtMoney(state.withdrawAmount)} in banknotes…`),
          node: zhEn("硬體節點：出鈔模組點鈔檢核", "Hardware: Note Dispenser Counting"),
        },
      };
      const c = copyMap[id];
      const pct = state.totalSec > 0 ? Math.max(0, Math.min(100, ((state.totalSec - state.remainingSec) / state.totalSec) * 100)) : 50;
      return `
        ${renderTopBar()}
        ${renderActiveErrorBanner()}
        <div class="processing-wrap" data-action="skip-auto">
          <div class="processing-hero">
            ${id === "S07_COUNTING_CASH" ? ILL.mascot("cash", 150) : `<div class="processing-spinner"></div>`}
            <div class="atm-title-center" style="margin-bottom:0;">
              <h1>${c.title}</h1>
              <p>${c.sub}</p>
            </div>
            <div class="processing-node-pill">${c.node}</div>
            <div class="processing-progress-track">
              <div class="processing-progress-fill" id="auto-progress-fill" style="width:${pct}%;"></div>
            </div>
            <div class="processing-skip-hint">
              ${state.autoAdvance
                ? zhEn("系統將自動進入下一步（點擊畫面可立即略過）", "Auto-advancing… (Click anywhere to skip ahead)")
                : zhEn("已暫停自動過場（點擊畫面進入下一步）", "Auto-advance paused (Click anywhere to continue)")}
            </div>
          </div>
          <div style="width:100%;">
            ${renderPromoBanner(false)}
          </div>
        </div>
      `;
    }

    if (id === "S03_PIN_ENTRY") {
      const scr = currentScreen();
      const notice = state.enableFaceCheck ? scr.pinNotices.withFace : scr.pinNotices.withoutFace;
      const isFieldError = err && (err.code === "E-PIN-01" || err.code === "E-PIN-02");
      const dotsHtml =
        state.pinInput.length > 0
          ? Array.from({ length: state.pinInput.length }, () => `<span class="pin-dot"></span>`).join("") +
            (!isFieldError ? `<span class="field-caret"></span>` : "")
          : isFieldError
          ? ""
          : `<span class="field-caret"></span>`;
      const pinBoxClass = isFieldError
        ? "is-field-error"
        : state.enableFaceCheck
        ? "is-face-mode"
        : "";
      return `
        <div class="s03-screen">
          <div class="s03-top-meta">
            <span class="s03-mode-chip">
              ${state.enableFaceCheck
                ? zhEn("機台模式：含臉部辨識功能", "Mode: Face Recognition Enabled")
                : zhEn("機台模式：一般機台（無臉部辨識）", "Mode: Standard ATM (No Face Check)")}
            </span>
            <span class="s03-machine-id">${CFG.DEMO_DATA.atmId}</span>
          </div>

          <div class="s03-notice-pill" role="note">
            <div class="s03-siren-circle">${ILL.sirenIcon(46)}</div>
            <div class="s03-notice-copy">
              <div class="s03-notice-zh">${notice.zh}</div>
              <div class="s03-notice-en">${notice.en}</div>
            </div>
          </div>

          <div class="s03-inner-frame">
            <div class="s03-title-block">
              <h1>${zhEn("請輸入晶片金融卡密碼", "Please Enter the PIN of Your Card")}</h1>
              <p>${zhEn("Please Enter the PIN of Your Card", "請輸入晶片金融卡密碼")}</p>
            </div>
            <div class="pin-layout">
              <div class="pin-left">
                ${ILL.handCoverKeypad()}
                <div class="pin-display-bar ${pinBoxClass}" aria-label="PIN display">
                  ${dotsHtml}
                </div>
                <div class="input-error-slot">
                  ${renderInlineFieldError(["E-PIN-01", "E-PIN-02"])}
                </div>
                <div class="pin-instruction-main">
                  ${zhEn("輸入6-12位數字，輸入完畢請按「確認」鍵", "Enter 6–12 digits and press Confirm")}
                </div>
                <div class="pin-hint-text">
                  ${zhEn("測試提示：預設密碼 <strong>123456</strong>（可點鍵盤或用實體數字鍵）", "Demo Hint: Default PIN is <strong>123456</strong>")}
                </div>
              </div>
              <div class="s03-keypad-wrap">
                ${renderNumericKeypad(zhEn("確認", "Confirm"), "exit-card", zhEn("退卡", "Cancel"))}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (id === "S03B_FACE_CHECK") {
      const hasErr = err && err.code === "E-FACE-01";
      return `
        ${renderTopBar()}
        <div class="atm-title-center">
          <h1>${zhEn("防詐騙人臉辨識", "Security Face Verification")}</h1>
          <p>${zhEn("請脫下口罩、墨鏡與安全帽，並正視螢幕上方鏡頭", "Please remove masks, sunglasses, or helmets and look at the camera")}</p>
        </div>
        ${renderActiveErrorBanner()}
        <div class="face-wrap">
          <div class="face-guide-box ${hasErr ? "is-error" : ""}">
            ${ILL.faceCheckGuide()}
          </div>
          <div class="face-actions">
            <button type="button" class="atm-btn atm-btn-ghost" data-action="exit-card">${zhEn("取消退卡", "Cancel & Eject")}</button>
            <button type="button" class="atm-btn atm-btn-white" data-action="face-pass">${zhEn("模擬辨識通過 →", "Simulate Passed →")}</button>
          </div>
        </div>
      `;
    }

    if (id === "S05_MAIN_MENU") {
      const d = CFG.DEMO_DATA;
      const mv = resolveMenuGreetingAndVoice();
      const wdFault = mv.wdFault;
      const depFault = mv.depFault;
      const onlyThousand = state.modules.withdrawModule === "no_100";
      const allSusp = state.previewAllSuspended;
      const quickDisabled = wdFault || allSusp;
      const balDisabled = allSusp;

      const quickList = d.quickWithdrawOptions || [
        { key: "71", subKey: "1", amount: 1000 },
        { key: "73", subKey: "3", amount: 3000 },
        { key: "75", subKey: "5", amount: 5000 },
        { key: "76", subKey: "6", amount: 10000 },
        { key: "77", subKey: "7", amount: 20000 },
      ];
      const quickButtons = quickList
        .map(
          (item) => `
          <button type="button" class="s05-quick-btn ${quickDisabled ? "is-mod-disabled" : ""} ${!quickDisabled && state.quickKeyPrefix === "7" ? "is-combo-hl" : ""} ${!quickDisabled && err && err.code === "E-AMT-03" && item.amount > state.balance ? "is-error-hl" : ""}" data-action="quick-withdraw" data-amount="${item.amount}" data-key="${item.key}" ${quickDisabled ? "disabled" : ""}>
            <span class="s05-key-circle">${item.key}</span>
            <span class="s05-quick-amt">${fmtMoney(item.amount)}</span>
          </button>`
        )
        .join("");

      const tiles = [
        {
          num: "1",
          key: "withdraw",
          icon: "withdraw",
          zh: "提款",
          en: "Cash Withdrawal",
          pill: wdFault || allSusp || onlyThousand ? "" : zhEn("供換鈔", "Change Notes"),
          isFault: wdFault || allSusp,
          isWide: state.machineType === "withdraw_only",
        },
        ...(state.machineType === "deposit_withdraw"
          ? [
              {
                num: "2",
                key: "deposit",
                icon: "deposit",
                zh: "存款",
                en: "Cash Deposit",
                pill: "",
                isFault: depFault || allSusp,
              },
            ]
          : []),
        { num: "3", key: "transfer", icon: "transfer", zh: "轉帳", en: "Transfer", pill: "", isFault: allSusp },
        { num: "4", key: "payment", icon: "payment", zh: "繳費稅", en: "Payment", pill: "", isFault: allSusp },
        { num: "5", key: "settings", icon: "settings", zh: "設定", en: "Settings", pill: "", isFault: allSusp },
        { num: "6", key: "more", icon: "more", zh: "其他服務", en: "Other Services", pill: "", isFault: allSusp },
      ];

      const alertHtml = renderActiveErrorBanner();
      const welcomeCls =
        mv.tone === "warning" ? "is-warning" : mv.tone === "festival" ? "is-festival" : "";
      const welcomePrimary =
        state.lang === "zh" ? mv.greetingZh : mv.greetingSub || mv.greetingZh;
      const welcomeSecondary =
        mv.tone === "warning"
          ? ""
          : state.lang === "zh"
          ? mv.greetingSub
          : mv.greetingZh;

      return `
        <div class="ref-screen">
          <div class="s01-top-row">
            <div class="s01-announce-bar">
              <span class="s01-announce-icon">${ILL.bellIcon(21)}</span>
              <span class="s01-announce-text">${t(d.standbyAnnouncement)}</span>
            </div>
            <span class="s01-machine-id">${d.atmId}</span>
          </div>

          ${!quickDisabled && state.quickKeyPrefix === "7" ? `<div class="s05-combo-pill">⌨ ${zhEn("已按 7 → 請再按 1 / 3 / 5 / 6 / 7 快速提款", "Pressed 7 → Press 1/3/5/6/7")}</div>` : ""}
          ${alertHtml ? `<div class="s01-alert-overlay">${alertHtml}</div>` : ""}

          <div class="s05-body">
            <div class="s05-quick-col">
              <div class="s05-quick-heading">${zhEn("快速提款", "Quick Cash")}</div>
              ${quickButtons}
            </div>
            <div class="s05-right-col">
              <div class="s05-welcome-row ${welcomeCls}">
                <strong>${welcomePrimary}</strong>
                ${welcomeSecondary ? `<span>${welcomeSecondary}</span>` : ""}
              </div>
              <div class="s05-tile-grid">
                ${tiles
                  .map(
                    (item) => `
                    <button type="button" class="s05-tile ${item.isWide ? "is-wide" : ""} ${item.isFault ? "is-mod-disabled" : ""}" data-action="menu-service" data-service="${item.key}" ${item.isFault ? "disabled" : ""}>
                      <div class="s05-tile-head">
                        <span class="s05-tile-num">${item.num}</span>
                        <span class="s05-tile-title">${zhEn(item.zh, item.en.split(" ")[0])}</span>
                        ${!item.isFault && item.pill ? `<span class="s05-tile-pill">${item.pill}</span>` : ""}
                      </div>
                      <div class="s05-tile-sub">${state.lang === "zh" ? item.en : item.zh}</div>
                      <div class="s05-tile-icon">${ILL.serviceIcon(item.icon)}</div>
                      ${item.isFault ? `<span class="s05-suspended-tag">${zhEn("暫停使用", "Unavailable")}</span>` : ""}
                    </button>`
                  )
                  .join("")}
              </div>
              ${ILL.homePromoBanner(state.showHeaderRibbon ? "720*160" : "", "home")}
            </div>
          </div>

          <div class="s05-bottom-tab-wrap">
            <button type="button" class="ref-slanted-tab ${balDisabled ? "is-mod-disabled" : ""}" data-action="menu-service" data-service="balance" ${balDisabled ? "disabled" : ""}>
              <strong>0 ${zhEn("帳戶餘額/切換", "A/C Balance/Switch")}</strong>
              <span>${state.lang === "zh" ? "A/C Balance/Switch" : "帳戶餘額/切換"}</span>
            </button>
          </div>
        </div>
      `;
    }

    if (id === "S05B_WITHDRAW_AMOUNT") {
      const d = CFG.DEMO_DATA;
      const onlyThousand = state.modules.withdrawModule === "no_100";
      const isFieldError = err && ["E-AMT-01", "E-AMT-02", "E-AMT-03"].includes(err.code);
      const boxCls = isFieldError ? "is-field-error" : "is-focused";
      const displayVal = state.amountInput ? fmtMoney(Number(state.amountInput)) : "";
      const limitZh = onlyThousand
        ? "每次限額6萬元，僅可提領1000元（百鈔已用罄）"
        : "每次限額6萬元，可提領1000元、100元";
      const limitEn = onlyThousand
        ? "Max. amount per transaction NT$60,000 with NT$1,000 notes only."
        : "Max. amount per transaction NT$60,000 with 1000 or 100 notes.";
      return `
        <div class="ref-screen">
          <div class="ref-top-id-row"><span>${d.atmId}</span></div>
          <div class="ref-frame is-with-btns" style="padding:26px 36px 20px;">
            <div class="s05b-title">
              <h1>${zhEn("輸入提款金額", "Withdrawal Services")}</h1>
              <p>${state.lang === "zh" ? "Withdrawal Services" : "輸入提款金額"}</p>
            </div>
            <div class="s05b-limit-bar">
              <span class="s01-service-alert-icon">!</span>
              <div>
                <strong>${zhEn(limitZh, limitEn)}</strong>
                <span>${state.lang === "zh" ? limitEn : limitZh}</span>
              </div>
            </div>
            <div class="s05b-content-grid">
              <div class="s05b-form">
                <div class="s05b-label">
                  <strong>${zhEn("金融機構", "Bank Code")}</strong>
                  <span>${state.lang === "zh" ? "Bank Code" : "金融機構"}</span>
                </div>
                <div class="s05b-static-val">${d.bankCode} ${t(d.bankName)}</div>

                <div class="s05b-label">
                  <strong>${zhEn("交易帳號", "A/C No.")}</strong>
                  <span>${state.lang === "zh" ? "A/C No." : "交易帳號"}</span>
                </div>
                <div class="s05b-static-val" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${d.maskedAccountNo}</div>

                <div class="s05b-label">
                  <strong>${zhEn("交易金額", "Amount")}</strong>
                  <span>${state.lang === "zh" ? "Amount" : "交易金額"}</span>
                </div>
                <div class="s05b-amount-col">
                  <div class="amount-box ${boxCls}" style="pointer-events:none;">
                    <span class="value">${isFieldError ? "" : `${displayVal}<span class="field-caret"></span>`}</span>
                  </div>
                  <div class="input-error-slot">
                    ${renderInlineFieldError(["E-AMT-01", "E-AMT-02", "E-AMT-03"])}
                  </div>
                </div>
              </div>

              <div class="s05b-mini-keypad">
                ${["1","2","3","4","5","6","7","8","9"].map((num) => `<button type="button" class="kp-key" data-action="kp-digit" data-digit="${num}">${num}</button>`).join("")}
                <button type="button" class="kp-key kp-clear" data-action="kp-clear">${zhEn("清除", "Clear")}</button>
                <button type="button" class="kp-key" data-action="kp-digit" data-digit="0">0</button>
                <button type="button" class="kp-key kp-back" data-action="kp-back">⌫</button>
              </div>
            </div>
          </div>

          <div class="s05b-confirm-row">
            <button type="button" class="ref-big-btn is-gold" style="height:82px;width:330px;" data-action="kp-confirm">
              <span class="k-num" style="font-size:28px;color:#15803d;">○</span>
              <span class="k-title" style="font-size:32px;">${zhEn("確認", "Confirm")}</span>
              <span class="k-sub">${state.lang === "zh" ? "Confirm" : "確認"}</span>
            </button>
          </div>

          <div class="s05b-footer">
            <button type="button" class="ref-slanted-tab" style="height:62px;min-width:210px;" data-action="open-balance-drawer">
              <strong style="font-size:20px;">${zhEn("帳戶餘額", "Balance Inquiry")}</strong>
              <span style="padding-left:0;font-size:12px;">${state.lang === "zh" ? "Balance Inquiry" : "帳戶餘額"}</span>
            </button>
            <button type="button" class="s05b-home-pill" data-action="back-menu">${zhEn("回首頁 Home", "Home 回首頁")}</button>
          </div>
        </div>
      `;
    }

    if (id === "S05D_CHANGE_NOTES") {
      return `
        <div class="ref-screen">
          <div class="ref-top-id-row"><span>${CFG.DEMO_DATA.atmId}</span></div>
          <div class="ref-frame is-tall is-center" style="justify-content:flex-start;padding-top:46px;">
            <div>
              <h1 style="margin:0;font-size:44px;font-weight:800;letter-spacing:0.04em;">${zhEn("是否換鈔", "Do You Want to Change Notes?")}</h1>
              <p style="margin:6px 0 0;font-size:20px;font-weight:700;opacity:0.94;">${state.lang === "zh" ? "Do You Want to Change Notes?" : "是否換鈔"}</p>
            </div>
            <div style="margin:36px 0 18px;">
              ${ILL.changeNotesIllustration()}
            </div>
            <div style="font-size:28px;font-weight:700;letter-spacing:0.03em;">
              ${zhEn("將提供您10張佰元鈔", "10 × NT$100 notes will be provided")}
            </div>
            <div class="ref-dual-btns inside-frame">
              <button type="button" class="ref-big-btn is-white" data-action="change-notes" data-change="no">
                <span class="k-num">8</span>
                <span class="k-title">${zhEn("否", "No")}</span>
                <span class="k-sub">${state.lang === "zh" ? "No" : "否"}</span>
              </button>
              <button type="button" class="ref-big-btn is-gold" data-action="change-notes" data-change="yes">
                <span class="k-num">9</span>
                <span class="k-title">${zhEn("是", "Yes")}</span>
                <span class="k-sub">${state.lang === "zh" ? "Yes" : "是"}</span>
              </button>
            </div>
          </div>
        </div>
      `;
    }

    if (id === "S05C_BALANCE_RESULT") {
      const balStr = state.hideBalance ? "**********" : `NT$${fmtMoney(state.balance)}`;
      return `
        ${renderTopBar()}
        <div class="result-card" style="margin-top:16px;">
          <div class="result-header">
            <div class="result-success-title">
              <div class="success-check-circle">✓</div>
              <div>
                <h2>${zhEn("餘額查詢成功", "Balance Inquiry Complete")}</h2>
                <p>${zhEn("請確認畫面資訊並選擇下一步操作", "Review your account balance below")}</p>
              </div>
            </div>
            <button type="button" class="mask-toggle-btn" data-action="toggle-mask">
              ${state.hideBalance ? "👁 " + zhEn("顯示餘額", "Show Balance") : "🙈 " + zhEn("隱藏餘額", "Hide Balance")}
            </button>
          </div>
          <div class="result-summary-grid" style="grid-template-columns:repeat(2,1fr);">
            <div class="summary-kpi">
              <div class="label">${zhEn("帳戶可用餘額", "Available Balance")}</div>
              <div class="val is-gold" style="font-size:38px;text-align:right;">${balStr}</div>
            </div>
            <div class="summary-kpi">
              <div class="label">${zhEn("查詢帳號", "Account Number")}</div>
              <div class="val" style="font-size:28px;text-align:right;">${formatPassbookAccount77(CFG.DEMO_DATA.passbookAccountNo)}</div>
            </div>
          </div>
          <div class="result-meta-table">
            <div class="m-label">${zhEn("查詢時間", "Timestamp")}</div>
            <div class="m-val">${state.lastTxnTime}</div>
            <div class="m-label">${zhEn("交易序號", "Ref No.")}</div>
            <div class="m-val">${state.lastTxnSeq}</div>
          </div>
        </div>
        <div class="result-actions">
          <button type="button" class="atm-btn atm-btn-ghost" data-action="back-menu">${zhEn("繼續其他交易", "More Services")}</button>
          <button type="button" class="atm-btn atm-btn-white" data-action="finish-receipt" data-receipt="yes">${zhEn("列印明細表退卡", "Print & Exit")}</button>
          <button type="button" class="atm-btn atm-btn-gold" data-action="finish-receipt" data-receipt="no">${zhEn("不列印退卡", "No Receipt & Exit")}</button>
        </div>
      `;
    }

    if (id === "S05E_TRANSFER_INPUT") {
      const d = CFG.DEMO_DATA;
      const tr = state.transfer;
      const focusIdx = tr.focusIdx;
      const errCode = err ? err.code : null;
      const f0Err = errCode === "E-TRF-01";
      const f1Err = errCode === "E-TRF-02";
      const f2Err = errCode === "E-TRF-03";

      const f0Cls = f0Err ? "is-field-error" : focusIdx === 0 ? "is-focused" : "";
      const f1Cls = f1Err ? "is-field-error" : focusIdx === 1 ? "is-focused" : "";
      const f2Cls = f2Err ? "is-field-error" : focusIdx === 2 ? "is-focused" : "";

      const f0Content = f0Err
        ? ""
        : tr.bankCode
        ? `<span>${tr.bankCode}</span>${tr.bankName ? `<span class="field-bank-suffix">${tr.bankName}</span>` : ""}${focusIdx === 0 ? `<span class="field-caret"></span>` : ""}`
        : focusIdx === 0
        ? `<span class="field-caret"></span>`
        : `<span class="field-placeholder">${zhEn("請輸入銀行代碼", "Bank Code")}</span>`;

      const f1Content = f1Err
        ? ""
        : tr.account
        ? `<span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${tr.account}</span>${focusIdx === 1 ? `<span class="field-caret"></span>` : ""}`
        : focusIdx === 1
        ? `<span class="field-caret"></span>`
        : `<span class="field-placeholder">${zhEn("請輸入轉入帳號", "Account Number")}</span>`;

      const f2Content = f2Err
        ? ""
        : tr.amount
        ? `<span>${fmtMoney(Number(tr.amount))}</span>${focusIdx === 2 ? `<span class="field-caret"></span>` : ""}`
        : focusIdx === 2
        ? `<span class="field-caret"></span>`
        : `<span class="field-placeholder">${zhEn("請輸入轉帳金額", "Amount")}</span>`;

      const prevLabelZh = focusIdx === 0 ? "回上一頁" : "上一步";
      const prevLabelEn = focusIdx === 0 ? "Back" : "Previous";
      const nextLabelZh = focusIdx === 2 ? "確認" : "確認並下一步";
      const nextLabelEn = focusIdx === 2 ? "Confirm" : "Confirm & Next";

      return `
        <div class="ref-screen">
          <div class="ref-top-id-row"><span>${d.atmId}</span></div>
          <div class="ref-frame is-with-btns" style="padding:22px 34px 18px;">
            <div class="s05b-title" style="margin-bottom:16px;">
              <h1>${zhEn("跨行／本行轉帳", "Transfer Services")}</h1>
              <p>${state.lang === "zh" ? "Transfer Services · 3-Field Input Spec Demo" : "跨行／本行轉帳 · 三欄輸入規範示範"}</p>
            </div>

            <div class="s05e-content-grid">
              <div class="s05e-form-wrap">
                <div class="s05e-form">
                  <div class="s05e-label">
                    <strong>${zhEn("銀行代碼", "Bank Code")}</strong>
                    <span>${state.lang === "zh" ? "Field 1 · 3 digits" : "欄位 1 · 3 碼"}</span>
                  </div>
                  <div class="s05e-code-row">
                    <div class="atm-field-box ${f0Cls}" aria-label="Bank Code field" data-field-idx="0">${f0Content}</div>
                    <button type="button" class="s05e-lookup-btn" data-action="open-bank-lookup">🔍 ${zhEn("查詢代號", "Lookup")}</button>
                  </div>

                  <div class="s05e-label">
                    <strong>${zhEn("轉入帳號", "Account")}</strong>
                    <span>${state.lang === "zh" ? "Field 2 · 8–16 digits" : "欄位 2 · 8–16 碼"}</span>
                  </div>
                  <div class="atm-field-box ${f1Cls}" aria-label="Recipient Account field" data-field-idx="1">${f1Content}</div>

                  <div class="s05e-label">
                    <strong>${zhEn("轉帳金額", "Amount")}</strong>
                    <span>${state.lang === "zh" ? "Field 3 · Max 9 digits" : "欄位 3 · 千分位"}</span>
                  </div>
                  <div class="atm-field-box ${f2Cls}" aria-label="Transfer Amount field" data-field-idx="2">${f2Content}</div>
                </div>

                <!-- 規範：檢核錯誤訊息統一顯示於最後一個輸入框下方（中文最多 3 列、英文緊接下方） -->
                <div class="s05e-error-slot">
                  <div class="input-error-slot">
                    ${renderInlineFieldError(["E-TRF-01", "E-TRF-02", "E-TRF-03"])}
                  </div>
                </div>
              </div>

              <div class="s05b-mini-keypad">
                ${["1","2","3","4","5","6","7","8","9"].map((num) => `<button type="button" class="kp-key" data-action="kp-digit" data-digit="${num}">${num}</button>`).join("")}
                <button type="button" class="kp-key kp-clear" data-action="kp-clear">${zhEn("清除", "Clear")}</button>
                <button type="button" class="kp-key" data-action="kp-digit" data-digit="0">0</button>
                <button type="button" class="kp-key kp-back" data-action="kp-back">⌫ ${zhEn("更正", "Del")}</button>
              </div>
            </div>
          </div>

          <div class="s05e-actions-row">
            <button type="button" class="ref-big-btn is-white" data-action="trf-prev">
              <span class="k-title" style="font-size:26px;">${zhEn(prevLabelZh, prevLabelEn)}</span>
              <span class="k-sub">${state.lang === "zh" ? prevLabelEn : prevLabelZh}</span>
            </button>
            <button type="button" class="ref-big-btn is-gold" data-action="trf-next">
              <span class="k-num" style="font-size:24px;color:#15803d;">○</span>
              <span class="k-title" style="font-size:26px;">${zhEn(nextLabelZh, nextLabelEn)}</span>
              <span class="k-sub">${state.lang === "zh" ? nextLabelEn : nextLabelZh}</span>
            </button>
          </div>

          <div class="s05b-footer">
            <button type="button" class="ref-slanted-tab" style="height:62px;min-width:210px;" data-action="open-balance-drawer">
              <strong style="font-size:20px;">${zhEn("帳戶餘額", "Balance Inquiry")}</strong>
              <span style="padding-left:0;font-size:12px;">${state.lang === "zh" ? "Balance Inquiry" : "帳戶餘額"}</span>
            </button>
            <button type="button" class="s05b-home-pill" data-action="back-menu">${zhEn("回首頁 Home", "Home 回首頁")}</button>
          </div>
        </div>
      `;
    }

    if (id === "S05F_BANK_CODE_LOOKUP") {
      const banks = CFG.DEMO_DATA.banks || [];
      return `
        <div class="ref-screen">
          <div class="ref-top-id-row"><span>${CFG.DEMO_DATA.atmId}</span></div>
          <div class="ref-frame is-with-btns" style="padding:26px 36px;">
            <div class="s05b-title">
              <h1>${zhEn("查詢金融機構代號", "Select Bank Code")}</h1>
              <p>${state.lang === "zh" ? "Select a bank to auto-fill Field 1 and move focus to Field 2 (no voice replay)." : "點選銀行後代入欄位 1 並移至欄位 2（不重播標題語音）"}</p>
            </div>
            <div class="s05f-bank-grid">
              ${banks
                .map(
                  (b) => `
                  <button type="button" class="s05f-bank-btn" data-action="pick-bank-code" data-code="${b.code}" data-name="${b.name}">
                    <span class="s05f-bank-code">${b.code}</span>
                    <span class="s05f-bank-name">${b.name}</span>
                  </button>`
                )
                .join("")}
            </div>
          </div>
          <div class="s05b-footer">
            <button type="button" class="ref-slanted-tab" style="height:62px;min-width:230px;" data-action="lookup-cancel">
              <strong style="font-size:20px;">0 ${zhEn("回上一頁", "Back")}</strong>
              <span style="padding-left:0;font-size:12px;">${state.lang === "zh" ? "Back (Focus Field 1 + Voice)" : "退回欄位 1 並播報語音"}</span>
            </button>
          </div>
        </div>
      `;
    }

    if (id === "S08_RESULT") {
      const d = CFG.DEMO_DATA;
      const isTransfer = state.transactionType === "transfer";
      const txnTypeZh = isTransfer ? "轉帳" : "提款";
      const txnTypeEn = isTransfer ? "Transfer" : "Withdraw";
      const txnFee = isTransfer ? state.transfer.fee : d.fee;
      const balDisplay = state.hideBalance ? "**********" : `NT$${fmtMoney(state.balance)}`;
      const rcptDisabled = (err && err.code === "E-PRN-01") || state.modules.receiptModule === "fault";
      return `
        <div class="ref-screen">
          <div class="ref-top-id-row"><span>${d.atmId}</span></div>

          <div class="s08-eco-pill" role="note">
            <div class="s08-eco-circle">${ILL.sproutIcon(44)}</div>
            <div class="s03-notice-copy">
              <div class="s03-notice-zh">${zhEn("手機拍下交易結果<br>為地球永續盡心力", "Photo this page,<br>save paper for Earth.")}</div>
              <div class="s03-notice-en">${state.lang === "zh" ? "Photo this page, save paper for Earth." : "手機拍下交易結果，為地球永續盡心力"}</div>
            </div>
          </div>

          <div class="ref-frame is-with-btns" style="padding:26px 36px;">
            <div class="s08-header">
              <div class="s08-check">✓</div>
              <div>
                <h1>${zhEn("交易成功", "Transaction Successful")}</h1>
                <p>${state.lang === "zh" ? "Transaction Successful" : "交易成功"}</p>
              </div>
            </div>

            ${renderActiveErrorBanner()}
            ${
              state.modules.receiptModule === "fault" && !(err && err.code === "E-PRN-01")
                ? `<div class="s08-mod-warn" role="alert">⚠ ${zhEn("本ATM目前暫停明細表列印服務，請選擇「9 不列印明細表」。", "Receipt printing is currently unavailable. Please choose '9 No Receipt'.")}</div>`
                : ""
            }

            <div class="s08-kpi-bar">
              <div class="s08-kpi-cell">
                <div class="l-zh">${zhEn("交易類別", "Tx. Type")}</div>
                <div class="l-en">${state.lang === "zh" ? "Tx. Type" : "交易類別"}</div>
                <div class="v">${zhEn(txnTypeZh, txnTypeEn)}</div>
              </div>
              <div class="s08-kpi-cell">
                <div class="l-zh">${zhEn("交易金額", "Amount")}</div>
                <div class="l-en">${state.lang === "zh" ? "Amount" : "交易金額"}</div>
                <div class="v">${fmtMoney(state.withdrawAmount)}</div>
              </div>
              <div class="s08-kpi-cell">
                <div class="l-zh">${zhEn("手續費", "Fee")}</div>
                <div class="l-en">${state.lang === "zh" ? "Fee" : "手續費"}</div>
                <div class="v">${fmtMoney(txnFee)}</div>
              </div>
              <div class="s08-kpi-cell">
                <div class="l-zh">${zhEn("交易日", "Tx. Date")}</div>
                <div class="l-en">${state.lang === "zh" ? "Tx. Date" : "交易日"}</div>
                <div class="v">${formatRocDate()}</div>
              </div>
            </div>

            <div class="s08-detail-grid">
              <div class="s08-detail-label">
                <strong>${zhEn("金融機構", "Bank Code")}</strong>
                <span>${state.lang === "zh" ? "Bank Code" : "金融機構"}</span>
              </div>
              <div class="s08-detail-val">${d.bankCode} ${t(d.bankName)}</div>

              <div class="s08-detail-label">
                <strong>${zhEn("交易帳號", "A/C No.")}</strong>
                <span>${state.lang === "zh" ? "A/C No." : "交易帳號"}</span>
              </div>
              <div class="s08-detail-val" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${d.maskedAccountNo}</div>

              <div class="s08-detail-label">
                <strong>${zhEn("可用餘額", "Avail. Bal.")}</strong>
                <span>${state.lang === "zh" ? "Avail. Bal." : "可用餘額"}</span>
              </div>
              <div>
                <div class="s08-detail-val" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${balDisplay}</div>
                <button type="button" class="s08-show-btn" data-action="toggle-mask">
                  <span>0</span>
                  <span>${state.hideBalance ? zhEn("顯示餘額 Show", "Show 顯示餘額") : zhEn("隱藏餘額 Hide", "Hide 隱藏餘額")}</span>
                </button>
              </div>
            </div>
          </div>

          <div class="ref-dual-btns">
            <button type="button" class="ref-big-btn is-white" data-action="finish-receipt" data-receipt="yes" ${rcptDisabled ? "disabled" : ""}>
              <span class="k-num">8</span>
              <span class="k-title">${zhEn("列印明細表", "Receipt")}</span>
              <span class="k-sub">${state.lang === "zh" ? "Receipt" : "列印明細表"}</span>
            </button>
            <button type="button" class="ref-big-btn is-gold" data-action="finish-receipt" data-receipt="no">
              <span class="k-num">9</span>
              <span class="k-title">${zhEn("不列印明細表", "No Receipt")}</span>
              <span class="k-sub">${state.lang === "zh" ? "No Receipt" : "不列印明細表"}</span>
            </button>
          </div>
        </div>
      `;
    }

    if (id === "S08B_CONTINUE_TXN") {
      return `
        <div class="ref-screen">
          <div class="ref-top-id-row"><span>${CFG.DEMO_DATA.atmId}</span></div>
          <div class="ref-frame is-with-btns is-center" style="justify-content:flex-start;padding-top:44px;gap:26px;">
            <div>
              <h1 style="margin:0;font-size:38px;font-weight:800;letter-spacing:0.03em;">${zhEn("本交易完成後是否繼續其他交易", "Continue with Other Services?")}</h1>
              <p style="margin:8px 0 0;font-size:20px;font-weight:700;opacity:0.94;">${state.lang === "zh" ? "Continue with Other Services?" : "本交易完成後是否繼續其他交易"}</p>
            </div>
            <div style="margin-top:8px;">
              ${ILL.mascot("continue", 310)}
            </div>
          </div>
          <div class="ref-dual-btns">
            <button type="button" class="ref-big-btn is-white" data-action="continue-choice" data-choice="yes">
              <span class="k-num">8</span>
              <span class="k-title">${zhEn("繼續交易", "Yes")}</span>
              <span class="k-sub">${state.lang === "zh" ? "Yes" : "繼續交易"}</span>
            </button>
            <button type="button" class="ref-big-btn is-gold" data-action="continue-choice" data-choice="no">
              <span class="k-num">9</span>
              <span class="k-title">${zhEn("結束交易", "No")}</span>
              <span class="k-sub">${state.lang === "zh" ? "No" : "結束交易"}</span>
            </button>
          </div>
        </div>
      `;
    }

    if (id === "S09_TAKE_CARD" || id === "S10_TAKE_CASH" || id === "S11_TAKE_RECEIPT") {
      const needCard = !state.continueAfterCollect || id === "S09_TAKE_CARD";
      const needCash = state.transactionType === "withdrawal" || id === "S10_TAKE_CASH";
      const needReceipt =
        (state.transactionType !== "exit" && state.wantsReceipt) || id === "S11_TAKE_RECEIPT";

      const showCardCd = id === "S09_TAKE_CARD" && state.collectPhase === "countdown";
      const showCashCd = id === "S10_TAKE_CASH" && state.collectPhase === "countdown";

      const steps = [];
      if (needCard) {
        steps.push({
          id: "S09_TAKE_CARD",
          title: zhEn("請取出卡片", "Please Take Your Card"),
          sub: state.lang === "zh" ? "Please Take Your Card" : "請取出卡片",
          countdownHtml: showCardCd
            ? `<div class="collect-ref-countdown" id="collect-cd-box">
                <div class="cd-zh">${zhEn("機器將在", "Please take back in")} <span class="cd-num" id="collect-cd-num">${state.collectCountdownSec}</span> ${zhEn("秒後回收卡片", "sec")}</div>
                <div class="cd-en" id="collect-cd-en">Please take your card back in ${state.collectCountdownSec} seconds.</div>
              </div>`
            : "",
        });
      }
      if (needCash) {
        steps.push({
          id: "S10_TAKE_CASH",
          title: zhEn("請取出鈔票", "Please Take Your Notes"),
          sub: state.lang === "zh" ? "Please Take Your Notes" : "請取出鈔票",
          countdownHtml: showCashCd
            ? `<div class="collect-ref-countdown" id="collect-cd-box">
                <div class="cd-zh">${zhEn("機器將在", "Please take notes in")} <span class="cd-num" id="collect-cd-num">${state.collectCountdownSec}</span> ${zhEn("秒後回收鈔票", "sec")}</div>
                <div class="cd-en" id="collect-cd-en">Please take the notes in ${state.collectCountdownSec} seconds.</div>
              </div>`
            : "",
        });
      }
      if (needReceipt) {
        steps.push({
          id: "S11_TAKE_RECEIPT",
          title: zhEn("請取出交易明細", "Please Take Your Receipt"),
          sub: state.lang === "zh" ? "Please Take Your Receipt" : "請取出交易明細",
          countdownHtml: "",
        });
      }

      const rightSvg =
        id === "S09_TAKE_CARD"
          ? ILL.takeCardIllustration()
          : id === "S10_TAKE_CASH"
          ? ILL.takeCashIllustration()
          : ILL.takeReceiptIllustration();

      const hintTxt =
        id === "S09_TAKE_CARD"
          ? zhEn("點擊步驟或插圖模擬：取出卡片", "Click step or illustration to take card")
          : id === "S10_TAKE_CASH"
          ? zhEn("點擊步驟或插圖模擬：取出鈔票", "Click step or illustration to take notes")
          : zhEn("點擊步驟或插圖模擬：取出明細", "Click step or illustration to take receipt");

      const stepsHtml = steps
        .map((step, idx) => {
          const isActive = step.id === id;
          return `
            <div class="collect-ref-item ${isActive ? "is-active" : ""}" ${
              isActive ? 'data-action="collect-next" role="button" tabindex="0"' : ""
            }>
              <div class="collect-ref-num">${idx + 1}</div>
              <div class="collect-ref-text">
                <h3>${step.title}</h3>
                <div class="sub">${step.sub}</div>
                ${step.countdownHtml}
              </div>
            </div>
          `;
        })
        .join("");

      return `
        <div class="ref-screen">
          <div class="ref-top-id-row"><span>${CFG.DEMO_DATA.atmId}</span></div>
          <div class="ref-frame is-tall">
            <div class="collect-ref-grid">
              <div class="collect-ref-steps ${steps.length === 2 ? "is-two-steps" : ""}">
                ${stepsHtml}
              </div>

              <div style="display:flex;flex-direction:column;align-items:center;gap:12px;">
                <button type="button" class="collect-ref-visual" data-action="collect-next">
                  ${rightSvg}
                  <span class="collect-ref-hint">${hintTxt}</span>
                </button>
                ${
                  id === "S11_TAKE_RECEIPT"
                    ? `<button type="button" class="receipt-preview-btn" data-action="open-receipt-preview">🔍 ${zhEn("檢視明細表內容", "Preview Receipt Slip")}</button>`
                    : ""
                }
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (id === "S09B_RETAIN_PROCESSING") {
      return `
        <div class="ref-screen" data-action="skip-auto" style="cursor:pointer;">
          <div class="ref-top-id-row"><span>${CFG.DEMO_DATA.atmId}</span></div>
          <div class="ref-frame is-tall is-center">
            <div class="s09-fail-center">
              <div>
                <h1 class="s09-fail-title">${zhEn("處理中", "Processing")}</h1>
                <p class="s09-fail-sub">${state.lang === "zh" ? "Processing" : "處理中"}</p>
              </div>
              <div style="margin:18px 0;">
                ${ILL.radialSpinner(116)}
              </div>
              ${state.showHeaderRibbon ? `<div class="s09-reclaim-pill">${zhEn("回收鈔券", "Reclaiming Notes")}</div>` : ""}
            </div>
          </div>
        </div>
      `;
    }

    if (id === "S09C_CARD_RETURN_FAILED") {
      return `
        <div class="ref-screen" data-action="skip-auto" style="cursor:pointer;">
          <div class="ref-top-id-row"><span>${CFG.DEMO_DATA.atmId}</span></div>
          <div class="ref-frame is-tall is-center">
            <div class="s09-fail-center" style="gap:24px;">
              <div>
                <h1 class="s09-fail-title">${zhEn("退卡失敗", "Card Return Failed")}</h1>
                <p class="s09-fail-sub">${state.lang === "zh" ? "Card Return Failed" : "退卡失敗"}</p>
              </div>
              <div style="margin:12px 0;">
                ${ILL.cardReturnFailedIcon(128)}
              </div>
              <div>
                <p class="s09-fail-msg">${zhEn("卡片已回收，請向櫃檯辦理", "The card has been collected, please contact branch counter.")}</p>
                <p class="s09-fail-msg-en">${state.lang === "zh" ? "The card has been collected, please contact branch counter." : "卡片已回收，請向櫃檯辦理"}</p>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (id === "S09D_RETAIN_RECEIPT") {
      return `
        <div class="ref-screen">
          <div class="ref-top-id-row"><span>${CFG.DEMO_DATA.atmId}</span></div>
          <div class="ref-frame is-tall">
            <div class="s09d-receipt-grid">
              <div class="s09d-receipt-copy">
                <h1>${zhEn("請取出交易明細", "Please Take Your Receipt")}</h1>
                <p>${state.lang === "zh" ? "Please Take Your Receipt" : "請取出交易明細"}</p>
              </div>
              <div style="display:flex;flex-direction:column;align-items:center;gap:12px;">
                <button type="button" class="collect-ref-visual" data-action="collect-next">
                  ${ILL.takeReceiptIllustration()}
                  <span class="collect-ref-hint">${zhEn("點擊插圖模擬：取出明細並回待機頁", "Click illustration to finish")}</span>
                </button>
                <button type="button" class="receipt-preview-btn" data-action="open-receipt-preview">🔍 ${zhEn("檢視明細表內容", "Preview Receipt Slip")}</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (id === "S12_THANK_YOU") {
      return `
        <div class="ref-screen" data-action="return-idle" style="cursor:pointer;padding-bottom:44px;justify-content:space-between;align-items:center;">
          <div class="ref-top-id-row" style="width:100%;"><span>${CFG.DEMO_DATA.atmId}</span></div>
          <div style="text-align:center;margin-top:8px;">
            <h1 style="margin:0;font-size:46px;font-weight:800;letter-spacing:0.06em;">${zhEn("感謝使用", "Thank You")}</h1>
            <p style="margin:6px 0 0;font-size:21px;font-weight:700;opacity:0.94;">${state.lang === "zh" ? "Thank You" : "感謝使用"}</p>
          </div>
          <div style="margin:10px 0 18px;">
            ${ILL.mascot("thankyou", 310)}
          </div>
          <div>
            ${ILL.homePromoBanner(state.showHeaderRibbon ? "首頁Banner 等比例放大(尺寸:928*206)" : "", "thankyou")}
          </div>
        </div>
      `;
    }

    return "";
  }

  function renderAtmModal() {
    if (state.timeoutWarningOpen) {
      return `
        <div class="atm-modal-backdrop" id="atm-modal-root">
          <div class="atm-modal">
            <div class="modal-icon-circle">⏱</div>
            <h2>${zhEn("操作逾時提醒", "Session Timeout Warning")}</h2>
            <p>${zhEn("您已有一段時間未操作，是否繼續進行本次交易？逾期將自動退回金融卡。", "No activity detected. Would you like to continue? Your card will be ejected automatically.")}</p>
            <div class="modal-countdown-num" id="modal-grace-num">${state.timeoutGraceSec}s</div>
            <div class="modal-actions">
              <button type="button" class="atm-btn atm-btn-ghost" style="color:#334155;border-color:#94a3b8;" data-action="timeout-exit">${zhEn("結束並退卡", "Exit & Eject")}</button>
              <button type="button" class="atm-btn atm-btn-gold" data-action="timeout-continue">${zhEn("繼續操作", "Continue")}</button>
            </div>
          </div>
        </div>
      `;
    }

    if (state.activeErrorCode === "E-PIN-03") {
      return `
        <div class="atm-modal-backdrop" id="atm-modal-root">
          <div class="atm-modal is-critical">
            <div class="modal-icon-circle">!</div>
            <h2>${zhEn("密碼錯誤已達上限", "Card Temporarily Locked")}</h2>
            <p>${zhEn("密碼連續錯誤已達 3 次，為保障您的帳戶安全，本機台將退回金融卡。請洽客服專線 ", "Incorrect PIN entered 3 times. For your safety, your card will be ejected. Hotline: ")}${CFG.DEMO_DATA.hotline}</p>
            <div class="modal-actions">
              <button type="button" class="atm-btn atm-btn-danger" data-action="locked-eject">${zhEn("取回金融卡並結束", "Take Card & Exit")}</button>
            </div>
          </div>
        </div>
      `;
    }

    if (state.balanceDrawerOpen) {
      const d = CFG.DEMO_DATA;
      const balDisplay = state.drawerHideBalance ? "*********" : `NT$${fmtMoney(state.balance)}`;
      return `
        <div class="balance-drawer-backdrop" id="atm-modal-root" data-action="close-balance-drawer" aria-label="${zhEn("點擊空白處關閉抽屜", "Click overlay to close drawer")}">
          <div class="balance-drawer-sheet" role="dialog" aria-label="${zhEn("帳戶餘額查詢抽屜", "Balance Drawer")}">
            <div class="balance-drawer-top-strip">
              <div class="balance-drawer-tab">
                <strong>${zhEn("帳戶餘額", "Balance Inquiry")}</strong>
                <span>${state.lang === "zh" ? "Balance Inquiry" : "帳戶餘額"}</span>
              </div>
              <button type="button" class="balance-drawer-x" data-action="close-balance-drawer" aria-label="${zhEn("關閉抽屜", "Close Drawer")}">✕</button>
            </div>
            <div class="balance-drawer-body">
              <div class="balance-drawer-card">
                <div class="balance-drawer-row">
                  <div class="balance-drawer-lbl">
                    <strong>${zhEn("帳號", "A/C No.")}</strong>
                    <span>${state.lang === "zh" ? "A/C No." : "帳號"}</span>
                  </div>
                  <span class="balance-drawer-val">${d.maskedAccountNo}</span>
                </div>
                <div class="balance-drawer-row">
                  <div class="balance-drawer-lbl">
                    <strong>${zhEn("餘額", "Balance")}</strong>
                    <span>${state.lang === "zh" ? "Balance" : "餘額"}</span>
                  </div>
                  <div class="balance-drawer-bal-col">
                    <span class="balance-drawer-val">${balDisplay}</span>
                    <button type="button" class="balance-drawer-show-btn" data-action="toggle-drawer-balance">
                      ${state.drawerHideBalance ? zhEn("顯示餘額 Show", "Show 顯示餘額") : zhEn("隱藏餘額 Hide", "Hide 隱藏餘額")}
                    </button>
                  </div>
                </div>
              </div>
              <button type="button" class="balance-drawer-close-btn" data-action="close-balance-drawer">
                <span class="bd-num">0</span>
                <span class="bd-copy">
                  <strong>${zhEn("關閉畫面", "Hide")}</strong>
                  <span>${state.lang === "zh" ? "Hide" : "關閉畫面"}</span>
                </span>
              </button>
            </div>
          </div>
        </div>
      `;
    }

    if (state.receiptPreviewOpen) {
      const isTransfer = state.transactionType === "transfer";
      const txnLabel =
        state.transactionType === "balance"
          ? zhEn("餘額查詢", "Balance Inquiry")
          : isTransfer
          ? zhEn("跨行／本行轉帳", "Transfer")
          : zhEn("現金提款", "Cash Withdrawal");
      const amtLine = state.transactionType === "balance" ? "-" : `NT$${fmtMoney(state.withdrawAmount)}`;
      const slipFee = isTransfer ? state.transfer.fee : CFG.DEMO_DATA.fee;
      const isRetained = state.currentScreenId === "S09D_RETAIN_RECEIPT";
      return `
        <div class="atm-modal-backdrop" id="atm-modal-root" data-action="close-receipt-preview">
          <div class="receipt-slip">
            <h3>${t(CFG.DEMO_DATA.bankName)}<br/>ATM ${zhEn("交易明細表", "TRANSACTION RECEIPT")}</h3>
            <div class="receipt-slip-row"><span>${zhEn("交易時間", "DATE/TIME")}</span><span>${state.lastTxnTime}</span></div>
            <div class="receipt-slip-row"><span>${zhEn("機台編號", "ATM ID")}</span><span>${CFG.DEMO_DATA.atmId}</span></div>
            <div class="receipt-slip-row"><span>${zhEn("交易序號", "SEQ NO.")}</span><span>${state.lastTxnSeq}</span></div>
            <div class="receipt-slip-row"><span>${zhEn("交易類別", "TYPE")}</span><span>${txnLabel}</span></div>
            <div class="receipt-slip-row"><span>${zhEn("交易帳號", "ACCOUNT")}</span><span>${CFG.DEMO_DATA.maskedAccountNo}</span></div>
            <div class="receipt-slip-row"><span>${zhEn("交易金額", "AMOUNT")}</span><strong>${amtLine}</strong></div>
            <div class="receipt-slip-row"><span>${zhEn("手續費", "FEE")}</span><span>NT$${fmtMoney(slipFee)}</span></div>
            <div class="receipt-slip-row"><span>${zhEn("可用餘額", "BALANCE")}</span><strong>${state.hideBalance ? "*****" : "NT$" + fmtMoney(state.balance)}</strong></div>
            ${
              isRetained
                ? `<div class="receipt-slip-row" style="color:#b91c1c;font-weight:800;"><span>${zhEn("異常狀態", "STATUS")}</span><span>${zhEn("退卡失敗（卡片已回收）", "Card Retained")}</span></div>
                   ${state.transactionType === "withdrawal" ? `<div class="receipt-slip-row" style="color:#b45309;font-weight:800;"><span>${zhEn("鈔券處理", "NOTES")}</span><span>${zhEn("鈔券已回收沖正", "Reclaimed & Reversed")}</span></div>` : ""}`
                : ""
            }
            <div class="receipt-slip-foot">
              ${zhEn("客服專線：", "Hotline: ")}${CFG.DEMO_DATA.hotline}<br/>
              ${zhEn("請妥善保管本明細表（點擊任意處關閉）", "Keep this receipt safe (Click anywhere to close)")}
            </div>
          </div>
        </div>
      `;
    }

    if (state.contactModalOpen) {
      const d = CFG.DEMO_DATA;
      return `
        <div class="atm-modal-backdrop" id="atm-modal-root" data-action="close-contact-modal">
          <div class="atm-modal" style="border-color:#16a34a;">
            <div class="modal-icon-circle" style="background:#dcfce7;color:#166534;">☎</div>
            <h2>${zhEn("聯絡我們", "Contact Us")}</h2>
            <p style="margin-bottom:14px;">
              ${zhEn("24 小時客服專線：", "24/7 Customer Service: ")}<strong>${d.hotline}</strong><br/>
              ${zhEn("機台編號：", "ATM ID: ")}<code>${d.atmId}</code><br/>
              ${zhEn("據點名稱：", "Branch: ")}${t(d.standbyHeroLocation)}
            </p>
            <div class="modal-actions">
              <button type="button" class="atm-btn atm-btn-gold" data-action="close-contact-modal">${zhEn("關閉", "Close")}</button>
            </div>
          </div>
        </div>
      `;
    }

    return "";
  }

  function renderAtmModalOnly() {
    const el = document.getElementById("modal-grace-num");
    if (el) el.textContent = `${state.timeoutGraceSec}s`;
  }

  function updateLiveTimerUI() {
    const scr = currentScreen();
    const isCollectWaitCd = scr.id === "S09_TAKE_CARD" || scr.id === "S10_TAKE_CASH";
    const isReceiptSilent = scr.id === "S11_TAKE_RECEIPT" || scr.id === "S09D_RETAIN_RECEIPT";
    const timerBadge = document.getElementById("ribbon-timer");
    if (timerBadge) {
      if (isCollectWaitCd) {
        if (state.collectPhase === "countdown") {
          timerBadge.textContent = `⏱ ${zhEn("回收倒數", "Collect")} ${state.collectCountdownSec}${zhEn("秒", "s")}`;
          timerBadge.classList.toggle("is-urgent", state.collectCountdownSec <= 10);
        } else {
          timerBadge.textContent = `⏱ ${zhEn("等待取物", "Waiting")} ${state.collectWaitSec}${zhEn("秒", "s")}`;
          timerBadge.classList.remove("is-urgent");
        }
      } else if (isReceiptSilent) {
        timerBadge.textContent = `⏱ ${zhEn("靜默等待", "Silent")} ${state.collectWaitSec}${zhEn("秒", "s")}`;
        timerBadge.classList.remove("is-urgent");
      } else if (scr.timeoutSec > 0 && !scr.isAutoAdvance && !scr.noSessionTimeout) {
        timerBadge.textContent = `⏱ ${Math.ceil(state.remainingSec)}${zhEn("秒", "s")}`;
        timerBadge.classList.toggle("is-urgent", state.remainingSec <= 5);
      } else if (scr.isAutoAdvance) {
        timerBadge.textContent = `⏱ ${state.remainingSec.toFixed(1)}s`;
        timerBadge.classList.remove("is-urgent");
      } else {
        timerBadge.textContent = `⏱ ${zhEn("無逾時", "No Timeout")}`;
        timerBadge.classList.remove("is-urgent");
      }
    }

    if (isCollectWaitCd && state.collectPhase === "countdown") {
      const cdNum = document.getElementById("collect-cd-num");
      const cdEn = document.getElementById("collect-cd-en");
      if (cdNum) cdNum.textContent = String(state.collectCountdownSec);
      if (cdEn) {
        cdEn.textContent =
          scr.id === "S09_TAKE_CARD"
            ? `Please take your card back in ${state.collectCountdownSec} seconds.`
            : `Please take the notes in ${state.collectCountdownSec} seconds.`;
      }
    }

    const autoFill = document.getElementById("auto-progress-fill");
    if (autoFill && scr.isAutoAdvance && state.totalSec > 0) {
      const pct = Math.max(0, Math.min(100, ((state.totalSec - state.remainingSec) / state.totalSec) * 100));
      autoFill.style.width = `${pct}%`;
    }

    const thankEl = document.getElementById("thankyou-countdown");
    if (thankEl) {
      thankEl.textContent = zhEn(
        `${Math.ceil(state.remainingSec)} 秒後自動返回待機畫面（點擊立即返回）`,
        `Returning to Standby in ${Math.ceil(state.remainingSec)}s (Click to return)`
      );
    }

    const specFill = document.getElementById("spec-timeout-fill");
    const specVal = document.getElementById("spec-timeout-val");
    const specLabel = document.getElementById("spec-timeout-label");
    if (specFill && specVal) {
      if (isCollectWaitCd) {
        if (state.collectPhase === "countdown") {
          const total = scr.retentionCountdownSec || 30;
          const pct = Math.max(0, Math.min(100, (state.collectCountdownSec / total) * 100));
          specFill.style.width = `${pct}%`;
          specFill.classList.toggle("is-urgent", state.collectCountdownSec <= 10);
          specVal.textContent = `${state.collectCountdownSec} / ${total}s`;
          if (specLabel) specLabel.textContent = zhEn("畫面回收倒數中", "Retention Countdown");
        } else {
          const total = scr.waitDelaySec || 10;
          const pct = Math.max(0, Math.min(100, (state.collectWaitSec / total) * 100));
          specFill.style.width = `${pct}%`;
          specFill.classList.remove("is-urgent");
          specVal.textContent = `${state.collectWaitSec} / ${total}s`;
          if (specLabel) specLabel.textContent = zhEn("靜默等待（滿10秒跳倒數）", "Wait (then 30s cd)");
        }
      } else if (isReceiptSilent) {
        const total = scr.silentAutoAdvanceSec || 10;
        const pct = Math.max(0, Math.min(100, (state.collectWaitSec / total) * 100));
        specFill.style.width = `${pct}%`;
        specFill.classList.remove("is-urgent");
        specVal.textContent = `${state.collectWaitSec} / ${total}s`;
      } else if (state.totalSec > 0) {
        const pct = Math.max(0, Math.min(100, (state.remainingSec / state.totalSec) * 100));
        specFill.style.width = `${pct}%`;
        specFill.classList.toggle("is-urgent", !scr.isAutoAdvance && state.remainingSec <= 5);
        specVal.textContent = scr.isAutoAdvance
          ? `${state.remainingSec.toFixed(1)} / ${state.totalSec}s`
          : `${Math.ceil(state.remainingSec)} / ${state.totalSec}s`;
      }
    }
  }

  /* ---------------- Top Control Bar ---------------- */
  function renderDemoBar() {
    const bar = document.getElementById("demo-bar");
    if (!bar) return;

    const order = visibleScreenOrder();
    const idx = order.indexOf(state.currentScreenId);
    const options = CFG.SCREEN_ORDER.map((id) => {
      const s = CFG.SCREENS[id];
      const hiddenMark =
        id === "S03B_FACE_CHECK" && !state.enableFaceCheck
          ? zhEn(" (已隱藏)", " (off)")
          : s.isExceptionBranch
          ? zhEn(" (異常)", " (exc)")
          : "";
      return `<option value="${id}" ${id === state.currentScreenId ? "selected" : ""}>${s.id} · ${t(s.title)}${hiddenMark}</option>`;
    }).join("");

    bar.innerHTML = `
      <div class="demo-bar-group">
        <div class="demo-brand">
          <span class="demo-brand-dot"></span>
          <span>${zhEn("ATM 15吋互動原型 · 展示控制列", "ATM 15\" Demo Controls")}</span>
        </div>
        <button type="button" class="ctrl-btn" data-action="prev-screen" ${idx <= 0 ? "disabled" : ""}>◀ ${zhEn("上一頁", "Prev")}</button>
        <select class="ctrl-select" id="screen-jump-select" aria-label="Jump to screen">${options}</select>
        <button type="button" class="ctrl-btn" data-action="next-screen" ${idx >= order.length - 1 ? "disabled" : ""}>${zhEn("下一頁", "Next")} ▶</button>
        <button type="button" class="ctrl-btn" data-action="go-idle">↺ ${zhEn("回待機", "Standby")}</button>
      </div>
      <div class="demo-bar-group">
        <button type="button" class="ctrl-btn ${state.machineType === "withdraw_only" ? "is-active" : ""}" data-action="toggle-machine-type">
          🏧 ${state.machineType === "withdraw_only" ? zhEn("機型：單提機", "Withdraw-Only") : zhEn("機型：存提機", "Dep + WD")}
        </button>
        <button type="button" class="ctrl-btn ${state.enableFaceCheck ? "is-active" : ""}" data-action="toggle-face">
          ${state.enableFaceCheck ? "☑" : "☐"} ${zhEn("人臉辨識分支", "Face Check")}
        </button>
        <button type="button" class="ctrl-btn ${state.autoAdvance ? "is-active" : ""}" data-action="toggle-auto">
          ${state.autoAdvance ? "☑" : "☐"} ${zhEn("自動過場", "Auto Advance")}
        </button>
        <button type="button" class="ctrl-btn ${state.showHeaderRibbon ? "is-active" : ""}" data-action="toggle-ribbon">
          ${state.showHeaderRibbon ? "☑" : "☐"} ${zhEn("頂部語音條", "Voice Bar")}
        </button>
        <button type="button" class="ctrl-btn ${state.showSpecPanel ? "is-active" : ""}" data-action="toggle-spec">
          ${state.showSpecPanel ? "☑" : "☐"} ${zhEn("訊息說明框", "Spec Box")}
        </button>
        <button type="button" class="ctrl-btn" data-action="set-lang" data-lang="${state.lang === "zh" ? "en" : "zh"}">
          🌐 ${state.lang === "zh" ? "EN" : "繁中"}
        </button>
        <span class="ctrl-divider"></span>
        <button type="button" class="ctrl-btn is-warn" data-action="sim-error">⚠ ${zhEn("模擬錯誤", "Sim Error")}</button>
        <button type="button" class="ctrl-btn is-danger" data-action="sim-timeout" ${
          currentScreen().noSessionTimeout &&
          currentScreen().id !== "S09_TAKE_CARD" &&
          currentScreen().id !== "S10_TAKE_CASH"
            ? "disabled"
            : ""
        }>⏱ ${
          currentScreen().id === "S09_TAKE_CARD" || currentScreen().id === "S10_TAKE_CASH"
            ? zhEn("觸發30秒回收倒數", "Trigger 30s Cd")
            : zhEn("模擬逾時", "Sim Timeout")
        }</button>
        <button type="button" class="ctrl-btn is-accent" data-action="speak-voice">🔊 ${zhEn("語音播報", "Speak")}</button>
      </div>
    `;

    const sel = document.getElementById("screen-jump-select");
    if (sel) {
      sel.addEventListener("change", (e) => goToScreen(e.target.value));
    }
  }

  /* ---------------- Right Spec Panel (訊息說明框) ---------------- */
  function renderSpecPanel() {
    const panel = document.getElementById("spec-panel");
    if (!panel) return;
    const scr = currentScreen();
    const order = visibleScreenOrder();
    const posIdx = order.indexOf(scr.id);
    const totalCount = order.length;

    const timerPct = state.totalSec > 0 ? Math.max(0, Math.min(100, (state.remainingSec / state.totalSec) * 100)) : 100;

    const errorHtml =
      scr.errorSpecs && scr.errorSpecs.length > 0
        ? `<div class="error-spec-list">
            ${scr.errorSpecs
              .map((es) => {
                const isPrev = state.activeErrorCode === es.code;
                const isInfo = es.severity === "info";
                return `
                  <button type="button" class="error-spec-item ${isPrev ? "is-previewing" : ""} ${isInfo ? "is-info" : ""}" data-action="preview-error" data-code="${es.code}">
                    <div class="error-spec-head">
                      <span class="error-code-tag ${es.severity}">${es.code}</span>
                      <span style="font-size:11px;font-weight:700;color:${isPrev ? "#dc2626" : "#64748b"};">
                        ${isPrev ? zhEn("預覽中（點此清除）", "Active (Clear)") : zhEn("點擊預覽畫面變化", "Click to Preview")}
                      </span>
                    </div>
                    <div class="error-trigger">${t(es.trigger)}</div>
                    <div class="error-detail"><strong>${zhEn("UI 變化：", "UI Change: ")}</strong>${t(es.uiChange)}</div>
                    <div class="error-copy-quote">「${t(es.text)}」</div>
                  </button>
                `;
              })
              .join("")}
          </div>`
        : `<div class="spec-note">${zhEn("此頁無使用者輸入錯誤狀態（屬於結果／收尾畫面）。", "No input error states on this screen.")}</div>`;

    const effVoice = getEffectiveVoice(scr);
    const activeGreetingReason =
      scr.id === "S05_MAIN_MENU"
        ? resolveMenuGreetingAndVoice().reason
        : scr.id === "S01B_CARDLESS_MENU"
        ? resolveMenuGreetingAndVoice({ forceCardless: true }).reason
        : "";
    const isWithdrawOnly = state.machineType === "withdraw_only";

    const presets = CFG.MODULE_PRESETS || [];
    const presetOptions = presets
      .map(
        (p) =>
          `<option value="${p.id}" ${state.activeModulePreset === p.id ? "selected" : ""}>${t(p.label)}</option>`
      )
      .join("") + (state.activeModulePreset === "custom" ? `<option value="custom" selected>${zhEn("自訂模組組合", "Custom Combination")}</option>` : "");

    const m = state.modules;
    const moduleSimHtml = `
      <div class="spec-section">
        <div class="spec-label">
          <span>${zhEn("機型與硬體模組狀態模擬", "Machine Type & Modules")}</span>
          <span style="color:#0b6b23;">${zhEn("即時聯動", "Live")}</span>
        </div>
        <div class="module-sim-box">
          <div class="module-sim-field">
            <label for="mod-machine-type">${zhEn("機型模式", "ATM Machine Type")}</label>
            <select class="module-preset-select" id="mod-machine-type" aria-label="ATM machine type">
              <option value="deposit_withdraw" ${!isWithdrawOnly ? "selected" : ""}>${zhEn("存提機（支援存、提款）", "Deposit + Withdraw ATM")}</option>
              <option value="withdraw_only" ${isWithdrawOnly ? "selected" : ""}>${zhEn("單提機（純提款）", "Withdraw-Only ATM")}</option>
            </select>
          </div>
          <select class="module-preset-select" id="module-preset-select" aria-label="Module preset" style="background:#f8fafc;border-color:#cbd5e1;color:#0f172a;">
            ${presetOptions}
          </select>
          <div class="module-sim-grid">
            <div class="module-sim-field">
              <label for="mod-card-reader">${zhEn("讀卡模組", "Card Reader")}</label>
              <select class="module-sim-select" id="mod-card-reader" data-mod="cardReader">
                <option value="ok" ${m.cardReader === "ok" ? "selected" : ""}>${zhEn("正常", "OK")}</option>
                <option value="fault" ${m.cardReader === "fault" ? "selected" : ""}>${zhEn("異常", "Fault")}</option>
              </select>
            </div>
            <div class="module-sim-field">
              <label for="mod-withdraw">${zhEn("提款／鈔匣", "Withdraw / Cash")}</label>
              <select class="module-sim-select" id="mod-withdraw" data-mod="withdrawModule">
                <option value="ok" ${m.withdrawModule === "ok" ? "selected" : ""}>${zhEn("正常 (1000/100)", "OK (1000/100)")}</option>
                <option value="no_100" ${m.withdrawModule === "no_100" ? "selected" : ""}>${zhEn("百鈔用罄 (僅1000)", "100 Empty (1000)")}</option>
                <option value="no_1000" ${m.withdrawModule === "no_1000" ? "selected" : ""}>${zhEn("千鈔用罄 (異常)", "1000 Empty (Fault)")}</option>
                <option value="fault" ${m.withdrawModule === "fault" ? "selected" : ""}>${zhEn("提款異常 (餘鈔足)", "WD Fault")}</option>
              </select>
            </div>
            <div class="module-sim-field">
              <label for="mod-deposit">${zhEn("存款模組", "Deposit")}</label>
              <select class="module-sim-select" id="mod-deposit" data-mod="depositModule" ${isWithdrawOnly ? "disabled" : ""}>
                ${
                  isWithdrawOnly
                    ? `<option value="ok" selected>${zhEn("單提機無此模組", "N/A (WD-Only)")}</option>`
                    : `<option value="ok" ${m.depositModule === "ok" ? "selected" : ""}>${zhEn("正常", "OK")}</option>
                       <option value="fault" ${m.depositModule === "fault" ? "selected" : ""}>${zhEn("異常", "Fault")}</option>`
                }
              </select>
            </div>
            <div class="module-sim-field">
              <label for="mod-passbook">${zhEn("補摺模組", "Passbook")}</label>
              <select class="module-sim-select" id="mod-passbook" data-mod="passbookModule">
                <option value="ok" ${m.passbookModule === "ok" ? "selected" : ""}>${zhEn("正常", "OK")}</option>
                <option value="fault" ${m.passbookModule === "fault" ? "selected" : ""}>${zhEn("異常", "Fault")}</option>
              </select>
            </div>
            <div class="module-sim-field">
              <label for="mod-receipt">${zhEn("明細表模組", "Receipt Printer")}</label>
              <select class="module-sim-select" id="mod-receipt" data-mod="receiptModule">
                <option value="ok" ${m.receiptModule === "ok" ? "selected" : ""}>${zhEn("正常", "OK")}</option>
                <option value="fault" ${m.receiptModule === "fault" ? "selected" : ""}>${zhEn("故障／用罄", "Fault / Empty")}</option>
              </select>
            </div>
            <div class="module-sim-field">
              <label for="mod-card-context">${zhEn("卡別／入口", "Card / Entry")}</label>
              <select class="module-sim-select" id="mod-card-context">
                <option value="passbook" ${state.cardContext === "passbook" ? "selected" : ""}>${zhEn("存簿卡", "Passbook")}</option>
                <option value="giro" ${state.cardContext === "giro" ? "selected" : ""}>${zhEn("劃撥卡", "Giro")}</option>
                <option value="interbank" ${state.cardContext === "interbank" ? "selected" : ""}>${zhEn("他行卡", "Interbank")}</option>
                <option value="cardless" ${state.cardContext === "cardless" ? "selected" : ""}>${zhEn("無卡交易", "Cardless")}</option>
              </select>
            </div>
          </div>
          <div class="module-festival-row">
            <label class="module-festival-toggle">
              <input type="checkbox" id="mod-festival-toggle" ${state.festivalMode ? "checked" : ""} />
              <span>${zhEn("節慶招呼語", "Festival Greeting")}</span>
            </label>
            <label class="module-festival-toggle">
              <input type="checkbox" id="mod-all-suspended-toggle" ${state.previewAllSuspended ? "checked" : ""} />
              <span>${zhEn("全部按鈕暫停預覽", "Preview All Suspended")}</span>
            </label>
            <button type="button" class="mini-btn" data-action="reset-modules">${zhEn("全部正常", "Reset OK")}</button>
          </div>
          <div class="module-priority-note">
            ${zhEn("優先順序：", "Priority: ")}<strong>${(CFG.MODULE_RULES && CFG.MODULE_RULES.priorityOrder) || "明細故障 > 存提故障 > 節慶 > 預設招呼語"}</strong>
            ${activeGreetingReason ? `<br/>${zhEn("目前命中：", "Active Rule: ")}<strong>${activeGreetingReason}</strong>` : ""}
          </div>
          ${
            scr.id === "S01_IDLE" && m.cardReader === "fault"
              ? `<button type="button" class="mini-btn" style="width:100%;color:#166534;border-color:#86efac;background:#f0fdf4;font-weight:800;" data-action="sim-voice-card-error">
                  🎧 ${zhEn("模擬視障按「5」進入語音模式", "Sim Key '5' Voice Mode Error")}
                </button>`
              : ""
          }
        </div>
      </div>
    `;

    const isModuleFocusScreen =
      scr.id === "S01_IDLE" || scr.id === "S01B_CARDLESS_MENU" || scr.id === "S05_MAIN_MENU";

    panel.innerHTML = `
      <div class="spec-panel-header">
        <h2>${zhEn("訊息說明框", "Message & Spec Box")}</h2>
        <span class="spec-step-pill">${posIdx >= 0 ? posIdx + 1 : scr.stepIndex} / ${totalCount}</span>
      </div>
      <div class="spec-body">
        <div class="spec-section">
          <div class="spec-label">
            <span>${zhEn("畫面資訊", "Screen Info")}</span>
            <span>${t(scr.stageLabel)}</span>
          </div>
          <div class="spec-screen-title">
            <span class="spec-id-badge">${scr.id}</span>
            <span>${t(scr.title)}</span>
          </div>
          <p class="spec-note">${t(scr.systemNote)}</p>
        </div>

        <div class="spec-section">
          <div class="spec-label">
            <span>${zhEn("語音編號與播報文案", "Voice ID & Prompt")}</span>
            <span>${state.lang === "zh" ? "繁體中文" : "English"}</span>
          </div>
          <div class="voice-card">
            <div class="voice-card-top">
              <span class="voice-badge">${effVoice.voiceCode}</span>
              <button type="button" class="voice-play-btn" data-action="speak-voice">
                ${state.speaking ? "◼ " + zhEn("播報中…", "Speaking…") : "🔊 " + zhEn("試聽語音", "Play Audio")}
              </button>
            </div>
            <p class="voice-text">「${t(effVoice.voiceText)}」</p>
            ${state.voiceEventNote ? `<div class="voice-event-note" id="voice-event-note">🔔 ${state.voiceEventNote}</div>` : ""}
          </div>
        </div>

        ${isModuleFocusScreen ? moduleSimHtml : ""}

        <div class="spec-section">
          <div class="spec-label">
            <span>${zhEn("操作逾時設定", "Timeout Settings")}</span>
            <span>${t(scr.timeoutLabel)}</span>
          </div>
          ${(() => {
            if (scr.id === "S09_TAKE_CARD" || scr.id === "S10_TAKE_CASH") {
              const isCd = state.collectPhase === "countdown";
              const total = isCd ? scr.retentionCountdownSec || 30 : scr.waitDelaySec || 10;
              const val = isCd ? state.collectCountdownSec : state.collectWaitSec;
              const pct = Math.max(0, Math.min(100, (val / total) * 100));
              return `
                <div class="timeout-row">
                  <span id="spec-timeout-label">${isCd ? zhEn("畫面回收倒數中", "Retention Countdown") : zhEn("靜默等待（滿10秒跳倒數）", "Wait (then 30s cd)")}</span>
                  <span class="timeout-val" id="spec-timeout-val">${val} / ${total}s</span>
                </div>
                <div class="timeout-bar">
                  <div class="timeout-bar-fill ${isCd && val <= 10 ? "is-urgent" : ""}" id="spec-timeout-fill" style="width:${pct}%;"></div>
                </div>
                <div class="timeout-mini-actions" style="flex-wrap:wrap;">
                  <button type="button" class="mini-btn" data-action="toggle-timer-pause">${state.timerPaused ? "▶ " + zhEn("繼續倒數", "Resume") : "⏸ " + zhEn("暫停倒數", "Pause")}</button>
                  <button type="button" class="mini-btn" data-action="reset-timer">↺ ${zhEn("重置", "Reset")}</button>
                  ${
                    !isCd
                      ? `<button type="button" class="mini-btn" style="color:#c2410c;border-color:#fdba74;background:#fff7ed;" data-action="skip-collect-wait">⏩ ${zhEn("立即跳至30秒回收倒數", "Jump to 30s Cd")}</button>`
                      : ""
                  }
                  ${
                    scr.id === "S09_TAKE_CARD"
                      ? `<button type="button" class="mini-btn" style="width:100%;color:#991b1b;border-color:#fca5a5;background:#fef2f2;font-weight:800;" data-action="sim-eject-fail-wd">⚠ ${zhEn("模擬退卡失敗（提款→回收鈔券）", "Sim Eject Fail (Withdraw → Reclaim)")}</button>
                         <button type="button" class="mini-btn" style="width:100%;color:#9a3412;border-color:#fdba74;background:#fff7ed;font-weight:800;" data-action="sim-eject-fail-other">⚠ ${zhEn("模擬退卡失敗（其他交易）", "Sim Eject Fail (Other Txn)")}</button>`
                      : ""
                  }
                </div>
              `;
            }
            if (scr.id === "S11_TAKE_RECEIPT" || scr.id === "S09D_RETAIN_RECEIPT") {
              const total = scr.silentAutoAdvanceSec || 10;
              const val = state.collectWaitSec;
              const pct = Math.max(0, Math.min(100, (val / total) * 100));
              return `
                <div class="timeout-row">
                  <span id="spec-timeout-label">${zhEn("靜默等待（畫面不顯示倒數）", "Silent Wait (hidden)")}</span>
                  <span class="timeout-val" id="spec-timeout-val">${val} / ${total}s</span>
                </div>
                <div class="timeout-bar">
                  <div class="timeout-bar-fill" id="spec-timeout-fill" style="width:${pct}%;"></div>
                </div>
                <div class="timeout-mini-actions">
                  <button type="button" class="mini-btn" data-action="toggle-timer-pause">${state.timerPaused ? "▶ " + zhEn("繼續等待", "Resume") : "⏸ " + zhEn("暫停等待", "Pause")}</button>
                  <button type="button" class="mini-btn" data-action="reset-timer">↺ ${zhEn("重置 10 秒", "Reset 10s")}</button>
                </div>
              `;
            }
            if (scr.timeoutSec > 0 && !scr.noSessionTimeout) {
              return `
                <div class="timeout-row">
                  <span>${scr.isAutoAdvance ? zhEn("過場進度", "Auto-advance") : zhEn("剩餘操作時間", "Remaining Time")}</span>
                  <span class="timeout-val" id="spec-timeout-val">${scr.isAutoAdvance ? state.remainingSec.toFixed(1) : Math.ceil(state.remainingSec)} / ${state.totalSec}s</span>
                </div>
                <div class="timeout-bar">
                  <div class="timeout-bar-fill ${!scr.isAutoAdvance && state.remainingSec <= 5 ? "is-urgent" : ""}" id="spec-timeout-fill" style="width:${timerPct}%;"></div>
                </div>
                <div class="timeout-mini-actions">
                  <button type="button" class="mini-btn" data-action="toggle-timer-pause">${state.timerPaused ? "▶ " + zhEn("繼續倒數", "Resume") : "⏸ " + zhEn("暫停倒數", "Pause")}</button>
                  <button type="button" class="mini-btn" data-action="reset-timer">↺ ${zhEn("重置秒數", "Reset")}</button>
                </div>
              `;
            }
            if (scr.timeoutSec > 0 && scr.isAutoAdvance && scr.noSessionTimeout) {
              return `
                <div class="timeout-row">
                  <span>${zhEn("自動返回待機（無逾時彈窗）", "Auto-return (No Timeout)")}</span>
                  <span class="timeout-val" id="spec-timeout-val">${state.remainingSec.toFixed(1)} / ${state.totalSec}s</span>
                </div>
                <div class="timeout-bar">
                  <div class="timeout-bar-fill" id="spec-timeout-fill" style="width:${timerPct}%;"></div>
                </div>
                <div class="timeout-mini-actions">
                  <button type="button" class="mini-btn" data-action="toggle-timer-pause">${state.timerPaused ? "▶ " + zhEn("繼續倒數", "Resume") : "⏸ " + zhEn("暫停倒數", "Pause")}</button>
                  <button type="button" class="mini-btn" data-action="reset-timer">↺ ${zhEn("重置秒數", "Reset")}</button>
                </div>
              `;
            }
            return `<div class="spec-note" style="margin-top:0;">${
              scr.noSessionTimeout
                ? zhEn("交易成功頁（含）起無操作逾時彈窗。", "No session timeout from Transaction Successful onward.")
                : zhEn("待機畫面不觸發交易逾時。", "No session timeout on Standby.")
            }</div>`;
          })()}
          <p class="spec-note">${t(scr.timeoutBehavior)}</p>
        </div>

        <div class="spec-section">
          <div class="spec-label">
            <span>${zhEn("輸入錯誤提示變化與文案", "Error States & UI Changes")}</span>
            ${
              state.activeErrorCode
                ? `<button type="button" class="mini-btn" style="color:#dc2626;border-color:#fca5a5;" data-action="clear-error">${zhEn("清除預覽", "Clear")}</button>`
                : ""
            }
          </div>
          ${errorHtml}
        </div>

        ${!isModuleFocusScreen ? moduleSimHtml : ""}

        <div class="spec-section">
          <div class="spec-label"><span>${zhEn("下一步流向", "Next Transitions")}</span></div>
          <div class="spec-flow-chips">
            ${(scr.transitions || [])
              .map(
                (tr) => `<button type="button" class="flow-chip" data-action="jump-screen" data-target="${tr.target}">${t(tr.label)} →</button>`
              )
              .join("")}
          </div>
        </div>

        <div class="demo-data-box">
          <div class="demo-data-row">
            <strong>${zhEn("展示假資料（待後續討論）", "Placeholder Demo Data")}</strong>
            <button type="button" class="mini-btn" data-action="reset-balance">${zhEn("重設餘額", "Reset $")}</button>
          </div>
          <div class="demo-data-row" style="margin-top:4px;">
            <span>${zhEn("測試密碼：", "PIN: ")}<code>${CFG.DEMO_DATA.validPin}</code></span>
            <span>${zhEn("餘額：", "Bal: ")}<strong>NT$${fmtMoney(state.balance)}</strong></span>
          </div>
          ${
            state.currentScreenId === "S03_PIN_ENTRY"
              ? `<button type="button" class="mini-btn" style="margin-top:6px;width:100%;color:#166534;border-color:#86efac;background:#f0fdf4;" data-action="autofill-pin">
                  ✨ ${zhEn("一鍵填入測試密碼 123456", "Auto-fill Demo PIN 123456")}
                </button>
                <button type="button" class="mini-btn" style="margin-top:6px;width:100%;color:#1e3a8a;border-color:#93c5fd;background:#eff6ff;" data-action="toggle-face">
                  🔄 ${state.enableFaceCheck
                    ? zhEn("切換機台模式：改為「一般機台（無臉部辨識）」", "Switch Mode: Standard ATM (No Face Check)")
                    : zhEn("切換機台模式：改為「含臉部辨識機台」", "Switch Mode: Face Recognition ATM")}
                </button>`
              : ""
          }
        </div>
      </div>
    `;

    const machineTypeSel = document.getElementById("mod-machine-type");
    if (machineTypeSel) {
      machineTypeSel.addEventListener("change", (e) => {
        state.machineType = e.target.value;
        renderAll();
      });
    }
    const presetSel = document.getElementById("module-preset-select");
    if (presetSel) {
      presetSel.addEventListener("change", (e) => {
        if (e.target.value !== "custom") applyModulePreset(e.target.value);
      });
    }
    panel.querySelectorAll("[data-mod]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        state.modules[sel.dataset.mod] = e.target.value;
        syncPresetIdFromModules();
        renderAll();
      });
    });
    const ctxSel = document.getElementById("mod-card-context");
    if (ctxSel) {
      ctxSel.addEventListener("change", (e) => {
        state.cardContext = e.target.value;
        syncPresetIdFromModules();
        renderAll();
      });
    }
    const festToggle = document.getElementById("mod-festival-toggle");
    if (festToggle) {
      festToggle.addEventListener("change", (e) => {
        state.festivalMode = e.target.checked;
        renderAll();
      });
    }
    const allSuspToggle = document.getElementById("mod-all-suspended-toggle");
    if (allSuspToggle) {
      allSuspToggle.addEventListener("change", (e) => {
        state.previewAllSuspended = e.target.checked;
        renderAll();
      });
    }
  }

  /* ---------------- Bottom Flowchart Strip ---------------- */
  function renderFlowStrip() {
    const strip = document.getElementById("flow-strip");
    if (!strip) return;
    const order = visibleScreenOrder();
    strip.innerHTML = order
      .map((id, i) => {
        const s = CFG.SCREENS[id];
        const isCurrent = id === state.currentScreenId;
        const isOptional = id === "S03B_FACE_CHECK" || id === "S01B_CARDLESS_MENU";
        const arrow = i < order.length - 1 ? `<span class="flow-arrow">›</span>` : "";
        return `<button type="button" class="flow-node ${isCurrent ? "is-current" : ""} ${isOptional ? "is-optional" : ""}" data-action="jump-screen" data-target="${id}">${t(s.title)}</button>${arrow}`;
      })
      .join("");
  }

  /* ---------------- Main Render ---------------- */
  function renderAll() {
    const ws = document.getElementById("workspace");
    if (ws) ws.classList.toggle("spec-hidden", !state.showSpecPanel);

    renderDemoBar();

    const ribbon = document.getElementById("atm-spec-ribbon");
    const stageFrame = document.getElementById("atm-stage-frame");
    const scr = currentScreen();
    if (stageFrame) {
      stageFrame.classList.toggle("ribbon-hidden", !state.showHeaderRibbon);
    }
    if (ribbon) {
      ribbon.classList.toggle("is-hidden", !state.showHeaderRibbon);
      const isCollectWaitCd = scr.id === "S09_TAKE_CARD" || scr.id === "S10_TAKE_CASH";
      const isReceiptSilent = scr.id === "S11_TAKE_RECEIPT" || scr.id === "S09D_RETAIN_RECEIPT";
      let timerTxt = `⏱ ${zhEn("待機", "Idle")}`;
      let timerUrgent = false;
      if (isCollectWaitCd) {
        if (state.collectPhase === "countdown") {
          timerTxt = `⏱ ${zhEn("回收倒數", "Collect")} ${state.collectCountdownSec}${zhEn("秒", "s")}`;
          timerUrgent = state.collectCountdownSec <= 10;
        } else {
          timerTxt = `⏱ ${zhEn("等待取物", "Waiting")} ${state.collectWaitSec}${zhEn("秒", "s")}`;
        }
      } else if (isReceiptSilent) {
        timerTxt = `⏱ ${zhEn("靜默等待", "Silent")} ${state.collectWaitSec}${zhEn("秒", "s")}`;
      } else if (scr.timeoutSec > 0 && !scr.isAutoAdvance && !scr.noSessionTimeout) {
        timerTxt = `⏱ ${Math.ceil(state.remainingSec)}${zhEn("秒", "s")}`;
        timerUrgent = state.remainingSec <= 5;
      } else if (scr.isAutoAdvance) {
        timerTxt = `⏱ ${state.remainingSec.toFixed(1)}s`;
      } else if (scr.noSessionTimeout) {
        timerTxt = `⏱ ${zhEn("無逾時", "No Timeout")}`;
      }
      const effVoice = getEffectiveVoice(scr);
      ribbon.innerHTML = `
        <div class="ribbon-left">
          <span class="ribbon-code">${effVoice.voiceCode}</span>
          <span class="ribbon-text">${zhEn("語音：", "Voice: ")}${t(effVoice.voiceText)}</span>
        </div>
        <span class="ribbon-timer ${timerUrgent ? "is-urgent" : ""}" id="ribbon-timer">${timerTxt}</span>
      `;
    }

    const screenRoot = document.getElementById("atm-screen-root");
    if (screenRoot) {
      const fullBleedScreens = [
        "S01_IDLE",
        "S01B_CARDLESS_MENU",
        "S01C_VOICE_CARD_ERROR",
        "S03_PIN_ENTRY",
        "S05_MAIN_MENU",
        "S05B_WITHDRAW_AMOUNT",
        "S05E_TRANSFER_INPUT",
        "S05F_BANK_CODE_LOOKUP",
        "S05D_CHANGE_NOTES",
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
      ];
      screenRoot.classList.toggle("is-standby", fullBleedScreens.includes(state.currentScreenId));
      screenRoot.innerHTML = renderScreenBody() + renderAtmModal();
    }

    const bezelMeta = document.getElementById("bezel-lang-readout");
    if (bezelMeta) {
      bezelMeta.textContent = `${scr.id} · ${state.lang === "zh" ? "繁體中文" : "English"} · 1024×768 (4:3)`;
    }

    renderSpecPanel();
    renderFlowStrip();
  }

  /* ---------------- Event Delegation ---------------- */
  function handleClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) {
      if (state.langPopoverOpen && !e.target.closest(".s01-lang-popover")) {
        state.langPopoverOpen = false;
        renderAll();
      }
      return;
    }
    const action = btn.dataset.action;

    if (
      state.langPopoverOpen &&
      action !== "toggle-lang-popover" &&
      action !== "select-lang-option"
    ) {
      state.langPopoverOpen = false;
    }

    switch (action) {
      case "prev-screen":
        stepRelative(-1);
        break;
      case "next-screen":
        stepRelative(1);
        break;
      case "go-idle":
      case "return-idle":
        goToScreen("S01_IDLE");
        break;
      case "jump-screen":
        goToScreen(btn.dataset.target);
        break;
      case "set-lang":
        state.lang = btn.dataset.lang;
        renderAll();
        break;
      case "toggle-lang-popover":
        state.langPopoverOpen = !state.langPopoverOpen;
        renderAll();
        break;
      case "select-lang-option": {
        const picked = btn.dataset.lang;
        state.langPopoverOpen = false;
        if (picked === "zh" || picked === "en") {
          state.lang = picked;
          renderAll();
        } else {
          setError(
            "E-CARD-01",
            zhEn(
              "第一階段僅先開放「繁體中文／English」介面切換，其餘語系可於下階段擴充。",
              "Phase 1 supports Traditional Chinese & English. Additional languages are planned for Phase 2."
            ),
            "info"
          );
        }
        break;
      }
      case "open-contact-modal":
        state.contactModalOpen = true;
        renderAll();
        break;
      case "close-contact-modal":
        state.contactModalOpen = false;
        renderAll();
        break;
      case "toggle-machine-type":
        state.machineType =
          state.machineType === "deposit_withdraw" ? "withdraw_only" : "deposit_withdraw";
        renderAll();
        break;
      case "toggle-face":
        state.enableFaceCheck = !state.enableFaceCheck;
        if (!state.enableFaceCheck && state.currentScreenId === "S03B_FACE_CHECK") {
          goToScreen("S04_VERIFYING");
        } else {
          renderAll();
        }
        break;
      case "toggle-auto":
        state.autoAdvance = !state.autoAdvance;
        renderAll();
        break;
      case "toggle-ribbon":
        state.showHeaderRibbon = !state.showHeaderRibbon;
        renderAll();
        break;
      case "toggle-spec":
        state.showSpecPanel = !state.showSpecPanel;
        renderAll();
        requestAnimationFrame(updateStageScale);
        break;
      case "sim-error": {
        const specs = currentScreen().errorSpecs || [];
        if (specs.length === 0) {
          return;
        }
        const currIdx = specs.findIndex((s) => s.code === state.activeErrorCode);
        const nextSpec = specs[(currIdx + 1) % specs.length];
        setError(nextSpec.code);
        break;
      }
      case "sim-timeout":
        triggerTimeoutModal();
        break;
      case "speak-voice":
        speakCurrentVoice();
        break;
      case "preview-error":
        if (state.activeErrorCode === btn.dataset.code) {
          clearError();
        } else {
          setError(btn.dataset.code);
        }
        break;
      case "clear-error":
        clearError();
        break;
      case "toggle-timer-pause":
        state.timerPaused = !state.timerPaused;
        renderSpecPanel();
        break;
      case "reset-timer":
        resetCurrentTimer();
        break;
      case "reset-balance":
        state.balance = CFG.DEMO_DATA.initialBalance;
        renderAll();
        break;
      case "reset-modules":
        state.festivalMode = false;
        state.previewAllSuspended = false;
        applyModulePreset("all_ok");
        break;
      case "autofill-pin":
        state.pinInput = CFG.DEMO_DATA.validPin;
        clearError();
        break;
      case "insert-card":
        if (resolveStandbyModuleState().insertCardDisabled) return;
        goToScreen("S02_READING_CARD");
        break;
      case "cardless-demo":
        goToScreen("S01B_CARDLESS_MENU");
        break;
      case "cardless-service": {
        if (state.previewAllSuspended) return;
        const svc = btn.dataset.service;
        const mv = resolveMenuGreetingAndVoice({ forceCardless: true });
        if (svc === "withdraw" && mv.wdFault) return;
        if (svc === "deposit" && (mv.depFault || state.machineType === "withdraw_only")) return;
        setError(
          "E-SVC-01",
          svc === "withdraw"
            ? zhEn(
                "無卡提款子流程將於下一階段擴充；目前可切換「存提機／單提機」與模組狀態檢視按鈕與語音變化。",
                "Cardless withdrawal sub-flow is planned for Phase 2."
              )
            : zhEn(
                "無卡存款子流程將於下一階段擴充；單提機將不顯示此按鈕。",
                "Cardless deposit sub-flow is planned for Phase 2 (hidden on Withdraw-Only ATM)."
              ),
          "info"
        );
        break;
      }
      case "skip-auto":
        if (currentScreen().isAutoAdvance) {
          const target =
            state.currentScreenId === "S06_PROCESSING" && state.transactionType === "transfer"
              ? "S08_RESULT"
              : currentScreen().autoTarget;
          goToScreen(target);
        }
        break;
      case "kp-digit": {
        const d = btn.dataset.digit;
        if (state.currentScreenId === "S03_PIN_ENTRY") {
          if (state.pinInput.length < 12) {
            const hadErr = !!state.activeErrorCode;
            state.pinInput += d;
            if (hadErr) {
              state.voiceEventNote = zhEn(
                "重新輸入恢復 Focus（欄位 1 不重播語音）",
                "Typing restores Focus (no voice replay)"
              );
            }
            clearError();
          }
        } else if (state.currentScreenId === "S05B_WITHDRAW_AMOUNT") {
          if (state.amountInput.length < 9) {
            const hadErr = !!state.activeErrorCode;
            const next = (state.amountInput + d).replace(/^0+/, "");
            state.amountInput = next;
            if (hadErr) {
              state.voiceEventNote = zhEn(
                "重新輸入恢復 Focus（欄位 1 不重播語音）",
                "Typing restores Focus (no voice replay)"
              );
            }
            clearError();
          }
        } else if (state.currentScreenId === "S05E_TRANSFER_INPUT") {
          handleTransferDigit(d);
        }
        break;
      }
      case "kp-back":
        if (state.currentScreenId === "S03_PIN_ENTRY") {
          const hadErr = !!state.activeErrorCode;
          state.pinInput = state.pinInput.slice(0, -1);
          if (hadErr) {
            state.voiceEventNote = zhEn(
              "重新輸入恢復 Focus（欄位 1 不重播語音）",
              "Typing restores Focus (no voice replay)"
            );
          }
          clearError();
        } else if (state.currentScreenId === "S05B_WITHDRAW_AMOUNT") {
          const hadErr = !!state.activeErrorCode;
          state.amountInput = state.amountInput.slice(0, -1);
          if (hadErr) {
            state.voiceEventNote = zhEn(
              "重新輸入恢復 Focus（欄位 1 不重播語音）",
              "Typing restores Focus (no voice replay)"
            );
          }
          clearError();
        } else if (state.currentScreenId === "S05E_TRANSFER_INPUT") {
          handleTransferBackspace();
        }
        break;
      case "kp-clear":
        if (state.currentScreenId === "S03_PIN_ENTRY") {
          state.pinInput = "";
          clearError();
        } else if (state.currentScreenId === "S05B_WITHDRAW_AMOUNT") {
          state.amountInput = "";
          clearError();
        } else if (state.currentScreenId === "S05E_TRANSFER_INPUT") {
          handleTransferClear();
        }
        break;
      case "kp-confirm":
        if (state.currentScreenId === "S03_PIN_ENTRY") {
          handlePinConfirm();
        } else if (state.currentScreenId === "S05B_WITHDRAW_AMOUNT") {
          attemptWithdraw(state.amountInput);
        } else if (state.currentScreenId === "S05E_TRANSFER_INPUT") {
          handleTransferNext();
        }
        break;
      case "face-pass":
        goToScreen("S04_VERIFYING");
        break;
      case "quick-withdraw":
        if (state.previewAllSuspended || resolveMenuGreetingAndVoice().wdFault) return;
        if (quickKeyTimer) {
          clearTimeout(quickKeyTimer);
          quickKeyTimer = null;
        }
        state.quickKeyPrefix = null;
        attemptWithdraw(Number(btn.dataset.amount), true);
        break;
      case "change-notes":
        state.wantsChangeNotes = btn.dataset.change === "yes";
        state.balance -= state.withdrawAmount;
        goToScreen("S06_PROCESSING");
        break;
      case "skip-collect-wait":
        state.collectPhase = "countdown";
        state.collectWaitSec = 0;
        state.collectCountdownSec = currentScreen().retentionCountdownSec || 30;
        renderAll();
        break;
      case "menu-service": {
        if (state.previewAllSuspended) return;
        const svc = btn.dataset.service;
        const mv = resolveMenuGreetingAndVoice();
        if (svc === "withdraw") {
          if (mv.wdFault) return;
          goToScreen("S05B_WITHDRAW_AMOUNT");
        } else if (svc === "deposit" && mv.depFault) {
          return;
        } else if (svc === "transfer") {
          goToScreen("S05E_TRANSFER_INPUT");
        } else if (svc === "balance") {
          state.transactionType = "balance";
          goToScreen("S05C_BALANCE_RESULT");
        } else {
          setError("E-SVC-01");
        }
        break;
      }
      case "open-balance-drawer":
        state.activeErrorCode = null;
        state.activeErrorTextOverride = null;
        state.activeErrorSeverityOverride = null;
        state.drawerHideBalance = true;
        state.balanceDrawerOpen = true;
        state.voiceEventNote = zhEn(
          "開啟帳戶餘額抽屜：已清除錯誤並恢復目前欄位 Focus（保留已輸入資料、不重播語音）",
          "Balance Drawer opened: cleared error, kept values & Focus (no voice replay)"
        );
        renderAll();
        break;
      case "toggle-drawer-balance":
        e.stopPropagation();
        state.drawerHideBalance = !state.drawerHideBalance;
        renderAll();
        break;
      case "close-balance-drawer":
        if (btn.classList.contains("balance-drawer-backdrop") && e.target !== btn) return;
        state.balanceDrawerOpen = false;
        state.voiceEventNote = zhEn(
          "關閉帳戶餘額抽屜：停留原欄位並保留資料（不重播語音）",
          "Balance Drawer closed: stayed on same field with values intact (no voice replay)"
        );
        renderAll();
        break;
      case "trf-prev":
        handleTransferPrev();
        break;
      case "trf-next":
        handleTransferNext();
        break;
      case "open-bank-lookup":
        goToScreen("S05F_BANK_CODE_LOOKUP");
        break;
      case "lookup-cancel":
        goToScreen("S05E_TRANSFER_INPUT", { fromLookupCancel: true });
        break;
      case "pick-bank-code":
        state.transfer.bankCode = btn.dataset.code || "";
        state.transfer.bankName = btn.dataset.name || "";
        goToScreen("S05E_TRANSFER_INPUT", { fromLookupSelect: true });
        break;
      case "amt-chip":
        state.amountInput = String(btn.dataset.amount);
        clearError();
        break;
      case "back-menu":
        goToScreen("S05_MAIN_MENU");
        break;
      case "exit-card":
      case "locked-eject":
      case "timeout-exit":
        state.transactionType = "exit";
        state.wantsReceipt = false;
        state.continueAfterCollect = false;
        goToScreen("S09_TAKE_CARD");
        break;
      case "toggle-mask":
        state.hideBalance = !state.hideBalance;
        renderAll();
        break;
      case "finish-receipt":
        if (
          btn.dataset.receipt === "yes" &&
          (state.activeErrorCode === "E-PRN-01" || state.modules.receiptModule === "fault")
        )
          return;
        state.wantsReceipt = btn.dataset.receipt === "yes";
        if (state.isQuickWithdraw) {
          // 快速提款不能連續交易，直接進入請取出卡片
          state.continueAfterCollect = false;
          goToScreen("S09_TAKE_CARD");
        } else if (state.transactionType === "withdrawal") {
          goToScreen("S08B_CONTINUE_TXN");
        } else {
          state.continueAfterCollect = false;
          goToScreen("S09_TAKE_CARD");
        }
        break;
      case "continue-choice":
        if (btn.dataset.choice === "yes") {
          state.continueAfterCollect = true;
          goToScreen("S10_TAKE_CASH");
        } else {
          state.continueAfterCollect = false;
          goToScreen("S09_TAKE_CARD");
        }
        break;
      case "sim-voice-card-error":
        goToScreen("S01C_VOICE_CARD_ERROR");
        break;
      case "sim-eject-fail-wd":
        state.transactionType = "withdrawal";
        goToScreen("S09B_RETAIN_PROCESSING");
        break;
      case "sim-eject-fail-other":
        state.transactionType = "balance";
        goToScreen("S09C_CARD_RETURN_FAILED");
        break;
      case "collect-next": {
        if (e.target.closest("[data-action='open-receipt-preview']")) return;
        const curr = state.currentScreenId;
        if (curr === "S09_TAKE_CARD") {
          if (state.transactionType === "withdrawal") {
            goToScreen("S10_TAKE_CASH");
          } else if (
            (state.transactionType === "balance" || state.transactionType === "transfer") &&
            state.wantsReceipt
          ) {
            goToScreen("S11_TAKE_RECEIPT");
          } else {
            goToScreen("S12_THANK_YOU");
          }
        } else if (curr === "S10_TAKE_CASH") {
          if (state.wantsReceipt) {
            goToScreen("S11_TAKE_RECEIPT");
          } else {
            goToScreen(state.continueAfterCollect ? "S05_MAIN_MENU" : "S12_THANK_YOU");
          }
        } else if (curr === "S11_TAKE_RECEIPT") {
          goToScreen(state.continueAfterCollect ? "S05_MAIN_MENU" : "S12_THANK_YOU");
        } else if (curr === "S09D_RETAIN_RECEIPT") {
          goToScreen("S01_IDLE");
        }
        break;
      }
      case "open-receipt-preview":
        e.stopPropagation();
        state.receiptPreviewOpen = true;
        renderAll();
        break;
      case "close-receipt-preview":
        state.receiptPreviewOpen = false;
        renderAll();
        break;
      case "timeout-continue":
        resetCurrentTimer();
        break;
    }
  }

  /* ---------------- 3-Field Transfer Input Handlers ---------------- */
  function handleTransferDigit(d) {
    const tr = state.transfer;
    const hadErr = !!state.activeErrorCode;
    if (hadErr) {
      state.voiceEventNote = zhEn(
        "重新輸入恢復 Focus（不重播語音）",
        "Typing restores Focus (no voice replay)"
      );
    }
    if (tr.focusIdx === 0) {
      if (tr.bankCode.length < 3) {
        tr.bankCode += d;
        tr.bankName = "";
      }
    } else if (tr.focusIdx === 1) {
      if (tr.account.length < 16) {
        tr.account += d;
      }
    } else if (tr.focusIdx === 2) {
      if (tr.amount.length < 9) {
        tr.amount = (tr.amount + d).replace(/^0+/, "");
      }
    }
    clearError();
  }

  function handleTransferBackspace() {
    const tr = state.transfer;
    if (state.activeErrorCode) {
      state.voiceEventNote = zhEn(
        "重新輸入恢復 Focus（不重播語音）",
        "Typing restores Focus (no voice replay)"
      );
      clearError();
      return;
    }
    if (tr.focusIdx === 0) {
      if (tr.bankCode.length > 0) {
        tr.bankCode = tr.bankCode.slice(0, -1);
        tr.bankName = "";
      }
      renderAll();
      return;
    }
    if (tr.focusIdx === 1) {
      if (tr.account.length > 0) {
        tr.account = tr.account.slice(0, -1);
      } else {
        tr.account = "";
        tr.bankCode = "";
        tr.bankName = "";
        tr.focusIdx = 0;
        state.voiceEventNote = zhEn(
          "更正鍵退回欄位 1：清空欄位 2 及欄位 1、播報標題語音",
          "Correction stepped back to Field 1: cleared Fields 2 & 1, replayed title voice"
        );
      }
      renderAll();
      return;
    }
    if (tr.focusIdx === 2) {
      if (tr.amount.length > 0) {
        tr.amount = tr.amount.slice(0, -1);
      } else {
        tr.amount = "";
        tr.account = "";
        tr.focusIdx = 1;
        state.voiceEventNote = zhEn(
          "更正鍵退回欄位 2：清空欄位 3 及欄位 2（不重播標題語音）",
          "Correction stepped back to Field 2: cleared Fields 3 & 2 (no voice replay)"
        );
      }
      renderAll();
    }
  }

  function handleTransferClear() {
    const tr = state.transfer;
    if (tr.focusIdx === 0) {
      tr.bankCode = "";
      tr.bankName = "";
    } else if (tr.focusIdx === 1) {
      tr.account = "";
    } else if (tr.focusIdx === 2) {
      tr.amount = "";
    }
    clearError();
  }

  function handleTransferPrev() {
    const tr = state.transfer;
    if (tr.focusIdx === 0) {
      goToScreen("S05_MAIN_MENU");
      return;
    }
    if (tr.focusIdx === 1) {
      tr.account = "";
      tr.bankCode = "";
      tr.bankName = "";
      tr.focusIdx = 0;
      state.voiceEventNote = zhEn(
        "返回欄位 1：清空欄位 2 及欄位 1、播報標題語音",
        "Back to Field 1: cleared Fields 2 & 1, replayed title voice"
      );
      clearError();
      return;
    }
    if (tr.focusIdx === 2) {
      tr.amount = "";
      tr.account = "";
      tr.focusIdx = 1;
      state.voiceEventNote = zhEn(
        "返回欄位 2：清空欄位 3 及欄位 2（不重播標題語音）",
        "Back to Field 2: cleared Fields 3 & 2 (no voice replay)"
      );
      clearError();
    }
  }

  function handleTransferNext() {
    const tr = state.transfer;
    const banks = CFG.DEMO_DATA.banks || [];
    if (tr.focusIdx === 0) {
      if (!tr.bankCode) {
        resetTimeoutSilently(
          zhEn(
            "未輸入即按確認：無效動作（無提示、無語音、重置逾時秒數）",
            "Empty confirm: no-op (no prompt/voice, timer reset)"
          )
        );
        return;
      }
      const matched = banks.find((b) => b.code === tr.bankCode);
      if (!matched) {
        tr.bankCode = "";
        tr.bankName = "";
        setError("E-TRF-01");
        return;
      }
      tr.bankName = matched.name;
      tr.focusIdx = 1;
      state.voiceEventNote = "";
      clearError();
      return;
    }
    if (tr.focusIdx === 1) {
      if (!tr.account) {
        resetTimeoutSilently(
          zhEn(
            "未輸入即按確認：無效動作（無提示、無語音、重置逾時秒數）",
            "Empty confirm: no-op (no prompt/voice, timer reset)"
          )
        );
        return;
      }
      if (tr.account.length < 8 || tr.account.length > 16) {
        tr.account = "";
        setError("E-TRF-02");
        return;
      }
      tr.focusIdx = 2;
      state.voiceEventNote = "";
      clearError();
      return;
    }
    if (tr.focusIdx === 2) {
      if (!tr.amount) {
        resetTimeoutSilently(
          zhEn(
            "未輸入即按確認：無效動作（無提示、無語音、重置逾時秒數）",
            "Empty confirm: no-op (no prompt/voice, timer reset)"
          )
        );
        return;
      }
      const amt = Number(tr.amount);
      const fee = tr.bankCode === "700" ? 0 : CFG.DEMO_DATA.interbankTransferFee || 15;
      const limit = CFG.DEMO_DATA.transferSingleLimit || 30000;
      if (!Number.isFinite(amt) || amt < 1 || amt > limit || amt + fee > state.balance) {
        tr.amount = "";
        setError("E-TRF-03");
        return;
      }
      tr.fee = fee;
      state.balance -= amt + fee;
      state.transactionType = "transfer";
      state.withdrawAmount = amt;
      state.isQuickWithdraw = false;
      goToScreen("S06_PROCESSING");
    }
  }

  /* ---------------- Physical Keyboard Support ---------------- */
  function handleKeydown(e) {
    if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;

    if (state.balanceDrawerOpen) {
      if (e.key === "0" || e.key === "Escape") {
        e.preventDefault();
        state.balanceDrawerOpen = false;
        state.voiceEventNote = zhEn(
          "關閉帳戶餘額抽屜：停留原欄位並保留資料（不重播語音）",
          "Balance Drawer closed: stayed on same field with values intact (no voice replay)"
        );
        renderAll();
      }
      return;
    }

    const curr = state.currentScreenId;

    if (curr === "S01_IDLE") {
      if (e.key === "1") {
        goToScreen("S01B_CARDLESS_MENU");
      } else if (e.key === "5" && state.modules.cardReader === "fault") {
        goToScreen("S01C_VOICE_CARD_ERROR");
      } else if (e.key === "ArrowRight") {
        stepRelative(1);
      } else if (e.key === "ArrowLeft") {
        stepRelative(-1);
      }
      return;
    }

    if (curr === "S01C_VOICE_CARD_ERROR") {
      if (e.key === "0" || e.key === "Escape") {
        goToScreen("S01_IDLE");
      }
      return;
    }

    if (curr === "S01B_CARDLESS_MENU") {
      const mv = resolveMenuGreetingAndVoice({ forceCardless: true });
      if (e.key === "0") {
        goToScreen("S01_IDLE");
      } else if (e.key === "1" && !mv.wdFault && !state.previewAllSuspended) {
        setError(
          "E-SVC-01",
          zhEn(
            "無卡提款子流程將於下一階段擴充；目前可切換「存提機／單提機」與模組狀態檢視按鈕與語音變化。",
            "Cardless withdrawal sub-flow is planned for Phase 2."
          ),
          "info"
        );
      } else if (
        e.key === "2" &&
        state.machineType === "deposit_withdraw" &&
        !mv.depFault &&
        !state.previewAllSuspended
      ) {
        setError(
          "E-SVC-01",
          zhEn(
            "無卡存款子流程將於下一階段擴充；單提機將不顯示此按鈕。",
            "Cardless deposit sub-flow is planned for Phase 2 (hidden on Withdraw-Only ATM)."
          ),
          "info"
        );
      } else if (e.key === "ArrowRight") {
        stepRelative(1);
      } else if (e.key === "ArrowLeft") {
        stepRelative(-1);
      }
      return;
    }

    if (curr === "S03_PIN_ENTRY" && state.activeErrorCode !== "E-PIN-03") {
      if (/^[0-9]$/.test(e.key) && state.pinInput.length < 12) {
        const hadErr = !!state.activeErrorCode;
        state.pinInput += e.key;
        if (hadErr) {
          state.voiceEventNote = zhEn(
            "重新輸入恢復 Focus（欄位 1 不重播語音）",
            "Typing restores Focus (no voice replay)"
          );
        }
        clearError();
      } else if (e.key === "Backspace") {
        const hadErr = !!state.activeErrorCode;
        state.pinInput = state.pinInput.slice(0, -1);
        if (hadErr) {
          state.voiceEventNote = zhEn(
            "重新輸入恢復 Focus（欄位 1 不重播語音）",
            "Typing restores Focus (no voice replay)"
          );
        }
        clearError();
      } else if (e.key === "Enter") {
        handlePinConfirm();
      }
    } else if (curr === "S05_MAIN_MENU") {
      if (state.previewAllSuspended) return;
      const mv = resolveMenuGreetingAndVoice();
      if (state.quickKeyPrefix === "7") {
        const quickMap = { "1": 1000, "3": 3000, "5": 5000, "6": 10000, "7": 20000 };
        if (quickKeyTimer) {
          clearTimeout(quickKeyTimer);
          quickKeyTimer = null;
        }
        state.quickKeyPrefix = null;
        if (quickMap[e.key] && !mv.wdFault) {
          attemptWithdraw(quickMap[e.key], true);
          return;
        }
        renderAll();
        if (e.key === "Escape") return;
      }
      if (e.key === "7") {
        if (mv.wdFault) return;
        if (quickKeyTimer) clearTimeout(quickKeyTimer);
        state.quickKeyPrefix = "7";
        renderAll();
        quickKeyTimer = setTimeout(() => {
          state.quickKeyPrefix = null;
          quickKeyTimer = null;
          if (state.currentScreenId === "S05_MAIN_MENU") renderAll();
        }, 2000);
      } else if (e.key === "0") {
        state.transactionType = "balance";
        goToScreen("S05C_BALANCE_RESULT");
      } else if (e.key === "1") {
        if (mv.wdFault) return;
        goToScreen("S05B_WITHDRAW_AMOUNT");
      } else if (e.key === "3") {
        goToScreen("S05E_TRANSFER_INPUT");
      } else if (e.key === "2" && (mv.depFault || state.machineType === "withdraw_only")) {
        return;
      } else if (/^[2456]$/.test(e.key)) {
        setError("E-SVC-01");
      }
    } else if (curr === "S05B_WITHDRAW_AMOUNT") {
      if (/^[0-9]$/.test(e.key) && state.amountInput.length < 9) {
        const hadErr = !!state.activeErrorCode;
        state.amountInput = (state.amountInput + e.key).replace(/^0+/, "");
        if (hadErr) {
          state.voiceEventNote = zhEn(
            "重新輸入恢復 Focus（欄位 1 不重播語音）",
            "Typing restores Focus (no voice replay)"
          );
        }
        clearError();
      } else if (e.key === "Backspace") {
        const hadErr = !!state.activeErrorCode;
        state.amountInput = state.amountInput.slice(0, -1);
        if (hadErr) {
          state.voiceEventNote = zhEn(
            "重新輸入恢復 Focus（欄位 1 不重播語音）",
            "Typing restores Focus (no voice replay)"
          );
        }
        clearError();
      } else if (e.key === "Enter") {
        attemptWithdraw(state.amountInput);
      }
    } else if (curr === "S05E_TRANSFER_INPUT") {
      if (/^[0-9]$/.test(e.key)) {
        handleTransferDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleTransferBackspace();
      } else if (e.key === "Enter") {
        handleTransferNext();
      }
    } else if (curr === "S05F_BANK_CODE_LOOKUP") {
      if (e.key === "0" || e.key === "Escape") {
        goToScreen("S05E_TRANSFER_INPUT", { fromLookupCancel: true });
      }
    } else if (curr === "S05D_CHANGE_NOTES") {
      if (e.key === "8" || e.key === "9") {
        state.wantsChangeNotes = e.key === "9";
        state.balance -= state.withdrawAmount;
        goToScreen("S06_PROCESSING");
      }
    } else if (curr === "S08_RESULT") {
      if (e.key === "0") {
        state.hideBalance = !state.hideBalance;
        renderAll();
      } else if (e.key === "8") {
        if (state.activeErrorCode === "E-PRN-01" || state.modules.receiptModule === "fault") return;
        state.wantsReceipt = true;
        if (state.isQuickWithdraw) {
          state.continueAfterCollect = false;
          goToScreen("S09_TAKE_CARD");
        } else if (state.transactionType === "withdrawal") {
          goToScreen("S08B_CONTINUE_TXN");
        } else {
          state.continueAfterCollect = false;
          goToScreen("S09_TAKE_CARD");
        }
      } else if (e.key === "9") {
        state.wantsReceipt = false;
        if (state.isQuickWithdraw) {
          state.continueAfterCollect = false;
          goToScreen("S09_TAKE_CARD");
        } else if (state.transactionType === "withdrawal") {
          goToScreen("S08B_CONTINUE_TXN");
        } else {
          state.continueAfterCollect = false;
          goToScreen("S09_TAKE_CARD");
        }
      }
    } else if (curr === "S08B_CONTINUE_TXN") {
      if (e.key === "8") {
        state.continueAfterCollect = true;
        goToScreen("S10_TAKE_CASH");
      } else if (e.key === "9") {
        state.continueAfterCollect = false;
        goToScreen("S09_TAKE_CARD");
      }
    } else if (
      (curr === "S09_TAKE_CARD" ||
        curr === "S10_TAKE_CASH" ||
        curr === "S11_TAKE_RECEIPT" ||
        curr === "S09D_RETAIN_RECEIPT") &&
      e.key === "Enter"
    ) {
      e.preventDefault();
      if (curr === "S09_TAKE_CARD") {
        if (state.transactionType === "withdrawal") {
          goToScreen("S10_TAKE_CASH");
        } else if (
          (state.transactionType === "balance" || state.transactionType === "transfer") &&
          state.wantsReceipt
        ) {
          goToScreen("S11_TAKE_RECEIPT");
        } else {
          goToScreen("S12_THANK_YOU");
        }
      } else if (curr === "S10_TAKE_CASH") {
        if (state.wantsReceipt) {
          goToScreen("S11_TAKE_RECEIPT");
        } else {
          goToScreen(state.continueAfterCollect ? "S05_MAIN_MENU" : "S12_THANK_YOU");
        }
      } else if (curr === "S11_TAKE_RECEIPT") {
        goToScreen(state.continueAfterCollect ? "S05_MAIN_MENU" : "S12_THANK_YOU");
      } else if (curr === "S09D_RETAIN_RECEIPT") {
        goToScreen("S01_IDLE");
      }
    } else if (e.key === "ArrowRight") {
      stepRelative(1);
    } else if (e.key === "ArrowLeft") {
      stepRelative(-1);
    }
  }

  /* ---------------- Responsive 15" 4:3 Stage Scaler ---------------- */
  function updateStageScale() {
    const frame = document.getElementById("atm-stage-frame");
    const stage = document.getElementById("atm-stage");
    if (!frame || !stage) return;
    const width = frame.clientWidth;
    if (width > 0) {
      const scale = width / 1024;
      stage.style.transform = `scale(${scale})`;
    }
  }

  function init() {
    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKeydown);

    const frame = document.getElementById("atm-stage-frame");
    if (frame && "ResizeObserver" in window) {
      const ro = new ResizeObserver(() => updateStageScale());
      ro.observe(frame);
    }
    window.addEventListener("resize", updateStageScale);

    goToScreen("S01_IDLE");
    updateStageScale();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
