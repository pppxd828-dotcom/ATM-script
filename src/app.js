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
    lastTxnTime: formatNow(),
    lastTxnSeq: "A082941",
    speaking: false,
  };

  let tickTimer = null;
  let toastTimer = null;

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

  function currentScreen() {
    return CFG.SCREENS[state.currentScreenId];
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
    const text = t(scr.voiceText);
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
    state.timerPaused = false;

    if (screenId === "S01_IDLE") {
      state.pinInput = "";
      state.pinErrorAttempts = 0;
      state.amountInput = "";
      state.transactionType = opts.keepTxn ? state.transactionType : "withdrawal";
    }
    if (screenId === "S03_PIN_ENTRY") {
      state.pinInput = "";
    }
    if (screenId === "S05B_WITHDRAW_AMOUNT") {
      state.amountInput = "";
    }
    if (screenId === "S08_RESULT" || screenId === "S05C_BALANCE_RESULT") {
      state.lastTxnTime = formatNow();
      state.lastTxnSeq = "A" + String(Math.floor(100000 + Math.random() * 899999));
    }

    const scr = currentScreen();
    state.totalSec = scr.timeoutSec || 0;
    state.remainingSec = scr.timeoutSec || 0;

    renderAll();
    startTimerForCurrentScreen();
  }

  function startTimerForCurrentScreen() {
    clearTicker();
    const scr = currentScreen();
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
          const next =
            scr.id === "S03_PIN_ENTRY" && state.enableFaceCheck
              ? "S03B_FACE_CHECK"
              : scr.autoTarget;
          goToScreen(next);
        }
      } else {
        state.remainingSec = Math.max(0, state.remainingSec - 1);
        updateLiveTimerUI();
        if (state.remainingSec <= 0) {
          triggerTimeoutModal();
        }
      }
    }, scr.isAutoAdvance ? 100 : 1000);
  }

  function triggerTimeoutModal() {
    state.timeoutWarningOpen = true;
    state.timeoutGraceSec = 10;
    renderAll();
  }

  function resetCurrentTimer() {
    const scr = currentScreen();
    state.remainingSec = scr.timeoutSec || 0;
    state.totalSec = scr.timeoutSec || 0;
    state.timeoutWarningOpen = false;
    state.timerPaused = false;
    renderAll();
  }

  function visibleScreenOrder() {
    return CFG.SCREEN_ORDER.filter((id) => {
      if (id === "S03B_FACE_CHECK" && !state.enableFaceCheck) return false;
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
    if (state.pinInput.length < 6) {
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

  function attemptWithdraw(amt) {
    const n = Number(amt);
    if (!n || n <= 0 || n % 1000 !== 0) {
      setError("E-AMT-01");
      return;
    }
    if (n > CFG.DEMO_DATA.singleLimit) {
      setError("E-AMT-02");
      return;
    }
    if (n > state.balance) {
      setError("E-AMT-03");
      return;
    }
    state.transactionType = "withdrawal";
    state.withdrawAmount = n;
    state.balance -= n;
    goToScreen("S06_PROCESSING");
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
                <div class="s01-interbank-info">
                  <div class="s01-interbank-text">
                    <strong>${zhEn("本ATM提供<br>跨行存款服務", "Inter-bank<br>Deposit Here")}</strong>
                    <span>${zhEn("Inter-bank Deposit Available.<br>Please Insert Your Card.", "Insert card to begin.")}</span>
                  </div>
                  ${ILL.interbankDepositIcon()}
                </div>
              </div>

              <div class="s01-service-alert">
                <span class="s01-service-alert-icon">!</span>
                <div class="s01-service-alert-text">
                  <strong>${t(d.standbyServiceAlert)}</strong>
                  <span>${state.lang === "zh" ? d.standbyServiceAlert.en : d.standbyServiceAlert.zh}</span>
                </div>
              </div>
            </div>

            <button type="button" class="s01-insert-bare ${outOfService ? "is-disabled" : ""}" data-action="insert-card" ${outOfService ? "disabled" : ""} aria-label="${zhEn("請插入卡片", "Insert Card")}">
              <span class="s01-insert-title">${outOfService ? zhEn("暫停服務", "Unavailable") : zhEn("請插入卡片", "Insert Card")}</span>
              <span class="s01-insert-sub">${outOfService ? zhEn("維護中", "Out of Service") : zhEn("Insert Card", "Tap to simulate")}</span>
              ${ILL.insertCardSlot(162)}
            </button>
          </div>

          <div class="s01-bottom-bar">
            <div class="s01-denom-group">
              <span>${zhEn("本機可提領面額", "Available Notes")}</span>
              <span class="s01-denom-bills">
                ${(d.availableDenominations || [1000, 100]).map((amt) => ILL.billBadge(amt)).join("")}
              </span>
            </div>
            <div class="s01-util-actions">
              ${langPopover}
              <button type="button" class="s01-util-pill ${state.langPopoverOpen ? "is-open" : ""}" data-action="toggle-lang-popover">
                <span>${zhEn("語言 Language", "Language 語言")}</span>
                ${ILL.langFlags()}
              </button>
              <button type="button" class="s01-util-pill" data-action="open-contact-modal">
                <span>${zhEn("聯絡我們 Contact Us", "Contact Us 聯絡我們")}</span>
              </button>
            </div>
          </div>
        </div>
      `;
    }

    if (id === "S02_READING_CARD" || id === "S04_VERIFYING" || id === "S06_PROCESSING" || id === "S07_COUNTING_CASH") {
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
          ? Array.from({ length: state.pinInput.length }, () => `<span class="pin-dot"></span>`).join("")
          : isFieldError
          ? ""
          : `<span class="pin-dot-placeholder">${zhEn("● 請輸入密碼", "● Enter PIN")}</span>`;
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
      const quickButtons = CFG.DEMO_DATA.quickAmounts
        .map(
          (amt) => `
          <button type="button" class="quick-amt-btn ${err && err.code === "E-AMT-03" && amt > state.balance ? "is-error-hl" : ""}" data-action="quick-withdraw" data-amount="${amt}">
            $${fmtMoney(amt)}
          </button>`
        )
        .join("");

      const tiles = [
        { key: "withdraw", icon: "withdraw", zh: "提款", en: "Withdrawal", subZh: "自訂金額", subEn: "Custom Amount", primary: true, badge: zhEn("完整流程", "Ready") },
        { key: "deposit", icon: "deposit", zh: "存款", en: "Deposit", subZh: "現金存入", subEn: "Cash Deposit", primary: false },
        { key: "transfer", icon: "transfer", zh: "轉帳", en: "Transfer", subZh: "本行 / 跨行", subEn: "Funds Transfer", primary: false },
        { key: "balance", icon: "balance", zh: "餘額查詢", en: "Balance", subZh: "即時餘額", subEn: "Check Balance", primary: true, badge: zhEn("可體驗", "Ready") },
        { key: "pin", icon: "pin", zh: "更改密碼", en: "Change PIN", subZh: "晶片卡密碼", subEn: "Security PIN", primary: false },
        { key: "more", icon: "more", zh: "其他服務", en: "More Services", subZh: "繳費 / 查詢", subEn: "Bills & Others", primary: false },
      ];

      return `
        ${renderTopBar()}
        ${renderActiveErrorBanner()}
        <div class="menu-layout">
          <div class="quick-cash-col">
            <div class="quick-cash-title">${zhEn("快速提款", "Quick Cash")}</div>
            ${quickButtons}
            <button type="button" class="menu-exit-btn" data-action="exit-card">
              ⏏ ${zhEn("退出 / 退卡", "Exit / Card")}
            </button>
          </div>
          <div class="menu-right-col">
            <div class="menu-section-heading">
              <div>${zhEn("請選擇服務項目", "Please Select a Service")}</div>
              <span>${zhEn("帳戶：", "Acct: ")}${CFG.DEMO_DATA.maskedAccountNo}</span>
            </div>
            <div class="service-grid">
              ${tiles
                .map(
                  (item) => `
                  <button type="button" class="service-tile ${item.primary ? "is-primary" : ""}" data-action="menu-service" data-service="${item.key}">
                    ${item.badge ? `<span class="tile-badge">${item.badge}</span>` : ""}
                    ${ILL.serviceIcon(item.icon)}
                    <strong>${zhEn(item.zh, item.en)}</strong>
                    <span>${zhEn(item.subZh, item.subEn)}</span>
                  </button>`
                )
                .join("")}
            </div>
            ${renderPromoBanner(true)}
          </div>
        </div>
      `;
    }

    if (id === "S05B_WITHDRAW_AMOUNT") {
      const isFieldError = err && ["E-AMT-01", "E-AMT-02", "E-AMT-03"].includes(err.code);
      const boxCls = isFieldError ? "is-field-error" : "";
      const displayVal = state.amountInput ? fmtMoney(Number(state.amountInput)) : "0";
      return `
        ${renderTopBar()}
        <div class="atm-title-center">
          <h1>${zhEn("請輸入提款金額", "Enter Withdrawal Amount")}</h1>
          <p>${zhEn("限千元鈔，輸入完畢請按「確認」鍵", "NT$1,000 notes only. Press Confirm when done.")}</p>
        </div>
        <div class="amount-layout">
          <div style="display:flex;flex-direction:column;align-items:center;">
            <div class="amount-box ${boxCls}">
              <span class="currency">NT$</span>
              <span class="value">${displayVal}</span>
            </div>
            <div class="input-error-slot">
              ${renderInlineFieldError(["E-AMT-01", "E-AMT-02", "E-AMT-03"])}
            </div>
            <div class="amount-chips">
              ${[1000, 3000, 5000, 10000, 20000]
                .map((amt) => `<button type="button" class="amt-chip" data-action="amt-chip" data-amount="${amt}">$${fmtMoney(amt)}</button>`)
                .join("")}
            </div>
            <div class="amount-rules">
              <div>• ${zhEn("單筆提款上限：", "Single limit: ")}<strong>NT$${fmtMoney(CFG.DEMO_DATA.singleLimit)}</strong></div>
              <div>• ${zhEn("當日累積上限：", "Daily limit: ")}<strong>NT$${fmtMoney(CFG.DEMO_DATA.dailyLimit)}</strong></div>
              <div>• ${zhEn("目前可用餘額：", "Available balance: ")}<strong>NT$${fmtMoney(state.balance)}</strong></div>
            </div>
          </div>
          <div>
            ${renderNumericKeypad(zhEn("確認提款", "Confirm"), "back-menu", zhEn("回選單", "Menu"))}
          </div>
        </div>
      `;
    }

    if (id === "S05C_BALANCE_RESULT") {
      const balStr = state.hideBalance ? "*****" : `NT$${fmtMoney(state.balance)}`;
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
              <div class="val is-gold" style="font-size:38px;">${balStr}</div>
            </div>
            <div class="summary-kpi">
              <div class="label">${zhEn("查詢帳號", "Account Number")}</div>
              <div class="val" style="font-size:28px;">${CFG.DEMO_DATA.maskedAccountNo}</div>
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

    if (id === "S08_RESULT") {
      const balStr = state.hideBalance ? "*****" : `NT$${fmtMoney(state.balance)}`;
      return `
        ${renderTopBar()}
        ${renderActiveErrorBanner()}
        <div class="result-card">
          <div class="result-header">
            <div class="result-success-title">
              <div class="success-check-circle">✓</div>
              <div>
                <h2>${zhEn("交易成功", "Transaction Successful")}</h2>
                <p>${zhEn("請確認畫面資訊，並選擇是否列印交易明細表", "Please choose whether to print a transaction receipt")}</p>
              </div>
            </div>
            <button type="button" class="mask-toggle-btn" data-action="toggle-mask">
              ${state.hideBalance ? "👁 " + zhEn("顯示餘額", "Show Balance") : "🙈 " + zhEn("隱藏餘額", "Hide Balance")}
            </button>
          </div>
          <div class="result-summary-grid">
            <div class="summary-kpi">
              <div class="label">${zhEn("交易項目", "Transaction")}</div>
              <div class="val">${zhEn("現金提款", "Withdrawal")}</div>
            </div>
            <div class="summary-kpi">
              <div class="label">${zhEn("提款金額", "Amount")}</div>
              <div class="val is-gold">NT$${fmtMoney(state.withdrawAmount)}</div>
            </div>
            <div class="summary-kpi">
              <div class="label">${zhEn("手續費", "Fee")}</div>
              <div class="val">NT$${fmtMoney(CFG.DEMO_DATA.fee)}</div>
            </div>
            <div class="summary-kpi">
              <div class="label">${zhEn("帳戶餘額", "Balance")}</div>
              <div class="val">${balStr}</div>
            </div>
          </div>
          <div class="result-meta-table">
            <div class="m-label">${zhEn("交易帳號", "Account No.")}</div>
            <div class="m-val">${CFG.DEMO_DATA.maskedAccountNo}</div>
            <div class="m-label">${zhEn("交易時間", "Timestamp")}</div>
            <div class="m-val">${state.lastTxnTime}</div>
            <div class="m-label">${zhEn("交易序號", "Reference No.")}</div>
            <div class="m-val">${state.lastTxnSeq}</div>
          </div>
        </div>
        <div class="result-actions">
          <button type="button" class="atm-btn atm-btn-white" data-action="finish-receipt" data-receipt="yes" ${err && err.code === "E-PRN-01" ? "disabled" : ""}>
            🖨 ${zhEn("列印明細表", "Print Receipt")}
          </button>
          <button type="button" class="atm-btn atm-btn-gold" data-action="finish-receipt" data-receipt="no">
            ${zhEn("不列印明細表", "No Receipt")} →
          </button>
        </div>
        <div style="text-align:center;margin-top:8px;">
          <button type="button" style="background:none;border:none;color:#ecfccb;font-size:15px;font-weight:700;text-decoration:underline;cursor:pointer;" data-action="back-menu">
            ${zhEn("繼續其他交易（返回主選單）", "Perform Another Transaction")}
          </button>
        </div>
      `;
    }

    if (id === "S09_TAKE_CARD" || id === "S10_TAKE_CASH" || id === "S11_TAKE_RECEIPT") {
      const needCash = state.transactionType === "withdrawal";
      const needReceipt = state.transactionType !== "exit" && state.wantsReceipt;

      const step1Cls = id === "S09_TAKE_CARD" ? "is-active" : "is-done";
      const step2Cls = !needCash
        ? "is-skipped"
        : id === "S10_TAKE_CASH"
        ? "is-active"
        : id === "S11_TAKE_RECEIPT"
        ? "is-done"
        : "";
      const step3Cls = !needReceipt ? "is-skipped" : id === "S11_TAKE_RECEIPT" ? "is-active" : "";

      const rightSvg =
        id === "S09_TAKE_CARD"
          ? ILL.takeCardIllustration()
          : id === "S10_TAKE_CASH"
          ? ILL.takeCashIllustration()
          : ILL.takeReceiptIllustration();

      const ctaText =
        id === "S09_TAKE_CARD"
          ? zhEn("點擊模擬：取回金融卡", "Click to Take Card")
          : id === "S10_TAKE_CASH"
          ? zhEn("點擊模擬：取回鈔票", "Click to Take Cash")
          : zhEn("點擊模擬：取回明細表", "Click to Take Receipt");

      return `
        ${renderTopBar()}
        ${renderActiveErrorBanner()}
        <div class="collect-layout">
          <div class="collect-steps">
            <div class="collect-step-item ${step1Cls}">
              <div class="step-circle">${step1Cls === "is-done" ? "✓" : "1"}</div>
              <div class="step-copy">
                <h3>${zhEn("請取回金融卡", "Take Your Card")}</h3>
                <p>${step1Cls === "is-done" ? zhEn("已取回", "Collected") : zhEn("卡片已退出，請確認取回", "Card ejected from reader")}</p>
              </div>
            </div>
            <div class="collect-step-item ${step2Cls}">
              <div class="step-circle">${step2Cls === "is-done" ? "✓" : "2"}</div>
              <div class="step-copy">
                <h3>${zhEn("請取回鈔票", "Take Your Cash")}</h3>
                <p>${
                  !needCash
                    ? zhEn("本次無提款項目", "Not applicable")
                    : step2Cls === "is-done"
                    ? zhEn("已取回", "Collected")
                    : zhEn("請當面點清鈔票金額", "Verify note count at slot")
                }</p>
              </div>
            </div>
            <div class="collect-step-item ${step3Cls}">
              <div class="step-circle">${step3Cls === "is-done" ? "✓" : "3"}</div>
              <div class="step-copy">
                <h3>${zhEn("請取回交易明細表", "Take Your Receipt")}</h3>
                <p>${
                  !needReceipt
                    ? zhEn("未選擇列印明細表", "No receipt selected")
                    : zhEn("請取回紙本明細表", "Paper receipt printed")
                }</p>
              </div>
            </div>
          </div>
          <div class="collect-visual-card" data-action="collect-next">
            ${id === "S10_TAKE_CASH" ? `<div class="collect-amount-pill">NT$${fmtMoney(state.withdrawAmount)}</div>` : ""}
            ${rightSvg}
            <div class="collect-tap-cta">${ctaText} →</div>
            ${
              id === "S11_TAKE_RECEIPT"
                ? `<button type="button" class="receipt-preview-btn" data-action="open-receipt-preview">🔍 ${zhEn("檢視明細表內容", "Preview Receipt Slip")}</button>`
                : ""
            }
          </div>
        </div>
      `;
    }

    if (id === "S12_THANK_YOU") {
      return `
        ${renderTopBar()}
        <div class="thankyou-wrap" data-action="return-idle">
          <div style="margin-top:16px;">
            ${ILL.mascot("wave", 170)}
          </div>
          <div class="atm-title-center">
            <h1 style="font-size:48px;">${zhEn("謝謝光臨", "Thank You")}</h1>
            <p style="font-size:21px;">${zhEn("感謝您的使用，歡迎再度光臨", "Thank you for banking with us")}</p>
            <p id="thankyou-countdown" style="margin-top:14px;background:rgba(0,0,0,0.22);display:inline-block;padding:6px 18px;border-radius:999px;font-size:16px;">
              ${zhEn(`${Math.ceil(state.remainingSec)} 秒後自動返回待機畫面（點擊立即返回）`, `Returning to Standby in ${Math.ceil(state.remainingSec)}s (Click to return)`)}
            </p>
          </div>
          <div style="width:100%;">
            ${renderPromoBanner(false)}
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

    if (state.receiptPreviewOpen) {
      const txnLabel = state.transactionType === "balance" ? zhEn("餘額查詢", "Balance Inquiry") : zhEn("現金提款", "Cash Withdrawal");
      const amtLine = state.transactionType === "balance" ? "-" : `NT$${fmtMoney(state.withdrawAmount)}`;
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
            <div class="receipt-slip-row"><span>${zhEn("手續費", "FEE")}</span><span>NT$${fmtMoney(CFG.DEMO_DATA.fee)}</span></div>
            <div class="receipt-slip-row"><span>${zhEn("可用餘額", "BALANCE")}</span><strong>${state.hideBalance ? "*****" : "NT$" + fmtMoney(state.balance)}</strong></div>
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
    const timerBadge = document.getElementById("ribbon-timer");
    if (timerBadge) {
      if (scr.timeoutSec > 0 && !scr.isAutoAdvance) {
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
    if (specFill && specVal && state.totalSec > 0) {
      const pct = Math.max(0, Math.min(100, (state.remainingSec / state.totalSec) * 100));
      specFill.style.width = `${pct}%`;
      specFill.classList.toggle("is-urgent", !scr.isAutoAdvance && state.remainingSec <= 5);
      specVal.textContent = scr.isAutoAdvance
        ? `${state.remainingSec.toFixed(1)} / ${state.totalSec}s`
        : `${Math.ceil(state.remainingSec)} / ${state.totalSec}s`;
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
      const hiddenMark = id === "S03B_FACE_CHECK" && !state.enableFaceCheck ? zhEn(" (已隱藏)", " (off)") : "";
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
        <button type="button" class="ctrl-btn is-danger" data-action="sim-timeout">⏱ ${zhEn("模擬逾時", "Sim Timeout")}</button>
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
              <span class="voice-badge">${scr.voiceCode}</span>
              <button type="button" class="voice-play-btn" data-action="speak-voice">
                ${state.speaking ? "◼ " + zhEn("播報中…", "Speaking…") : "🔊 " + zhEn("試聽語音", "Play Audio")}
              </button>
            </div>
            <p class="voice-text">「${t(scr.voiceText)}」</p>
          </div>
        </div>

        <div class="spec-section">
          <div class="spec-label">
            <span>${zhEn("操作逾時設定", "Timeout Settings")}</span>
            <span>${t(scr.timeoutLabel)}</span>
          </div>
          ${
            scr.timeoutSec > 0
              ? `<div class="timeout-row">
                  <span>${scr.isAutoAdvance ? zhEn("過場進度", "Auto-advance") : zhEn("剩餘操作時間", "Remaining Time")}</span>
                  <span class="timeout-val" id="spec-timeout-val">${scr.isAutoAdvance ? state.remainingSec.toFixed(1) : Math.ceil(state.remainingSec)} / ${state.totalSec}s</span>
                </div>
                <div class="timeout-bar">
                  <div class="timeout-bar-fill ${!scr.isAutoAdvance && state.remainingSec <= 5 ? "is-urgent" : ""}" id="spec-timeout-fill" style="width:${timerPct}%;"></div>
                </div>
                <div class="timeout-mini-actions">
                  <button type="button" class="mini-btn" data-action="toggle-timer-pause">${state.timerPaused ? "▶ " + zhEn("繼續倒數", "Resume") : "⏸ " + zhEn("暫停倒數", "Pause")}</button>
                  <button type="button" class="mini-btn" data-action="reset-timer">↺ ${zhEn("重置秒數", "Reset")}</button>
                </div>`
              : `<div class="spec-note" style="margin-top:0;">${zhEn("待機畫面不觸發交易逾時。", "No session timeout on Standby.")}</div>`
          }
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
        const isOptional = id === "S03B_FACE_CHECK";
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
      const timerTxt =
        scr.timeoutSec > 0 && !scr.isAutoAdvance
          ? `⏱ ${Math.ceil(state.remainingSec)}${zhEn("秒", "s")}`
          : scr.isAutoAdvance
          ? `⏱ ${state.remainingSec.toFixed(1)}s`
          : `⏱ ${zhEn("待機", "Idle")}`;
      ribbon.innerHTML = `
        <div class="ribbon-left">
          <span class="ribbon-code">${scr.voiceCode}</span>
          <span class="ribbon-text">${zhEn("語音：", "Voice: ")}${t(scr.voiceText)}</span>
        </div>
        <span class="ribbon-timer ${scr.timeoutSec > 0 && !scr.isAutoAdvance && state.remainingSec <= 5 ? "is-urgent" : ""}" id="ribbon-timer">${timerTxt}</span>
      `;
    }

    const screenRoot = document.getElementById("atm-screen-root");
    if (screenRoot) {
      screenRoot.classList.toggle(
        "is-standby",
        state.currentScreenId === "S01_IDLE" || state.currentScreenId === "S03_PIN_ENTRY"
      );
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
      case "autofill-pin":
        state.pinInput = CFG.DEMO_DATA.validPin;
        clearError();
        break;
      case "insert-card":
        goToScreen("S02_READING_CARD");
        break;
      case "cardless-demo":
        setError(
          "E-CARD-01",
          zhEn("目前優先展示「插入金融卡」完整正常流程，無卡提款將於下一階段擴充。", "Cardless flow is planned for Phase 2. Click 'Insert Card' for the full flow."),
          "info"
        );
        break;
      case "skip-auto":
        if (currentScreen().isAutoAdvance) {
          goToScreen(currentScreen().autoTarget);
        }
        break;
      case "kp-digit": {
        const d = btn.dataset.digit;
        if (state.currentScreenId === "S03_PIN_ENTRY") {
          if (state.pinInput.length < 12) {
            state.pinInput += d;
            clearError();
          }
        } else if (state.currentScreenId === "S05B_WITHDRAW_AMOUNT") {
          if (state.amountInput.length < 6) {
            const next = (state.amountInput + d).replace(/^0+/, "");
            state.amountInput = next;
            clearError();
          }
        }
        break;
      }
      case "kp-back":
        if (state.currentScreenId === "S03_PIN_ENTRY") {
          state.pinInput = state.pinInput.slice(0, -1);
          clearError();
        } else if (state.currentScreenId === "S05B_WITHDRAW_AMOUNT") {
          state.amountInput = state.amountInput.slice(0, -1);
          clearError();
        }
        break;
      case "kp-clear":
        if (state.currentScreenId === "S03_PIN_ENTRY") {
          state.pinInput = "";
          clearError();
        } else if (state.currentScreenId === "S05B_WITHDRAW_AMOUNT") {
          state.amountInput = "";
          clearError();
        }
        break;
      case "kp-confirm":
        if (state.currentScreenId === "S03_PIN_ENTRY") {
          handlePinConfirm();
        } else if (state.currentScreenId === "S05B_WITHDRAW_AMOUNT") {
          attemptWithdraw(state.amountInput);
        }
        break;
      case "face-pass":
        goToScreen("S04_VERIFYING");
        break;
      case "quick-withdraw":
        attemptWithdraw(Number(btn.dataset.amount));
        break;
      case "menu-service": {
        const svc = btn.dataset.service;
        if (svc === "withdraw") {
          goToScreen("S05B_WITHDRAW_AMOUNT");
        } else if (svc === "balance") {
          state.transactionType = "balance";
          goToScreen("S05C_BALANCE_RESULT");
        } else {
          setError("E-SVC-01");
        }
        break;
      }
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
        goToScreen("S09_TAKE_CARD");
        break;
      case "toggle-mask":
        state.hideBalance = !state.hideBalance;
        renderAll();
        break;
      case "finish-receipt":
        state.wantsReceipt = btn.dataset.receipt === "yes";
        goToScreen("S09_TAKE_CARD");
        break;
      case "collect-next": {
        if (e.target.closest("[data-action='open-receipt-preview']")) return;
        const curr = state.currentScreenId;
        if (curr === "S09_TAKE_CARD") {
          if (state.transactionType === "withdrawal") {
            goToScreen("S10_TAKE_CASH");
          } else if (state.transactionType === "balance" && state.wantsReceipt) {
            goToScreen("S11_TAKE_RECEIPT");
          } else {
            goToScreen("S12_THANK_YOU");
          }
        } else if (curr === "S10_TAKE_CASH") {
          goToScreen(state.wantsReceipt ? "S11_TAKE_RECEIPT" : "S12_THANK_YOU");
        } else if (curr === "S11_TAKE_RECEIPT") {
          goToScreen("S12_THANK_YOU");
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

  /* ---------------- Physical Keyboard Support ---------------- */
  function handleKeydown(e) {
    if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
    if (state.currentScreenId === "S03_PIN_ENTRY" && state.activeErrorCode !== "E-PIN-03") {
      if (/^[0-9]$/.test(e.key) && state.pinInput.length < 12) {
        state.pinInput += e.key;
        clearError();
      } else if (e.key === "Backspace") {
        state.pinInput = state.pinInput.slice(0, -1);
        clearError();
      } else if (e.key === "Enter") {
        handlePinConfirm();
      }
    } else if (state.currentScreenId === "S05B_WITHDRAW_AMOUNT") {
      if (/^[0-9]$/.test(e.key) && state.amountInput.length < 6) {
        state.amountInput = (state.amountInput + e.key).replace(/^0+/, "");
        clearError();
      } else if (e.key === "Backspace") {
        state.amountInput = state.amountInput.slice(0, -1);
        clearError();
      } else if (e.key === "Enter") {
        attemptWithdraw(state.amountInput);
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
