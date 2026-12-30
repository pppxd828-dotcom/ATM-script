/**
 * Bespoke Inline SVG Illustrations for 15" ATM Touch Simulator
 *
 * 全部採用純向量 SVG 繪製，不依賴任何外部圖片或 CDN，確保離線單檔與 CSP 環境 100% 正常顯示。
 */
window.ATM_ILLUSTRATIONS = {
  /** 綠色 ATM 吉祥物（pose: 'idle' | 'cash' | 'wave' | 'standby'） */
  mascot(pose = "idle", size = 110) {
    if (pose === "standby") {
      return `
        <svg width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- Left & right waving wings/arms -->
          <path d="M36 96 Q16 86 12 68" stroke="#16A34A" stroke-width="14" stroke-linecap="round" fill="none"/>
          <path d="M12 68 Q10 62 16 62" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" fill="none"/>
          <path d="M84 96 Q104 86 108 68" stroke="#16A34A" stroke-width="14" stroke-linecap="round" fill="none"/>
          <path d="M108 68 Q110 62 104 62" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" fill="none"/>
          <!-- Uniform torso -->
          <path d="M34 120 C34 88, 42 78, 60 78 C78 78, 86 88, 86 120 Z" fill="#15803D"/>
          <path d="M46 80 L60 95 L74 80" fill="#FFFFFF" opacity="0.92"/>
          <rect x="57" y="88" width="6" height="18" rx="3" fill="#0F766E"/>
          <circle cx="60" cy="108" r="2.2" fill="#FDE047"/>
          <!-- Round grey head -->
          <ellipse cx="60" cy="56" rx="32" ry="28" fill="#8C9398"/>
          <!-- Inner cream face mask -->
          <path d="M36 58 C36 46, 52 44, 60 50 C68 44, 84 46, 84 58 C84 72, 72 80, 60 80 C48 80, 36 72, 36 58 Z" fill="#D4D8DB"/>
          <!-- Eyes -->
          <circle cx="48" cy="57" r="3.6" fill="#0F172A"/>
          <circle cx="72" cy="57" r="3.6" fill="#0F172A"/>
          <circle cx="49.2" cy="55.8" r="1.2" fill="#FFFFFF"/>
          <circle cx="73.2" cy="55.8" r="1.2" fill="#FFFFFF"/>
          <!-- Small beak / smile -->
          <path d="M54 64 Q60 69 66 64" stroke="#475569" stroke-width="2.4" stroke-linecap="round" fill="none"/>
          <!-- White cap -->
          <ellipse cx="60" cy="36" rx="35" ry="12" fill="#E2E8F0"/>
          <path d="M26 34 C28 14, 92 14, 94 34 Z" fill="#FFFFFF"/>
          <path d="M25 36 Q60 44 95 36" stroke="#CBD5E1" stroke-width="2.5" fill="none"/>
          <!-- Cap emblem -->
          <circle cx="60" cy="25" r="7" fill="#DC2626"/>
          <rect x="55" y="23.5" width="10" height="3" rx="1.5" fill="#FFFFFF"/>
        </svg>
      `;
    }

    const armLeft =
      pose === "wave"
        ? `<g class="svg-wave-arm"><path d="M36 74 Q16 56 20 34" stroke="#ffffff" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="20" cy="31" r="8" fill="#ffffff"/></g>`
        : `<path d="M36 74 Q22 80 26 94" stroke="#ffffff" stroke-width="10" stroke-linecap="round" fill="none"/>`;

    const armRight =
      pose === "cash"
        ? `<path d="M84 74 Q98 66 92 52" stroke="#ffffff" stroke-width="10" stroke-linecap="round" fill="none"/>`
        : pose === "wave"
        ? `<path d="M84 74 Q98 84 92 96" stroke="#ffffff" stroke-width="10" stroke-linecap="round" fill="none"/>`
        : `<path d="M84 74 Q98 64 96 52" stroke="#ffffff" stroke-width="10" stroke-linecap="round" fill="none"/>`;

    const cashStack =
      pose === "cash"
        ? `<g class="svg-cash-bob">
            <rect x="6" y="54" width="44" height="24" rx="4" fill="#60A5FA" stroke="#1D4ED8" stroke-width="2"/>
            <rect x="10" y="58" width="36" height="16" rx="2" fill="#93C5FD"/>
            <circle cx="28" cy="66" r="5" fill="#1D4ED8" opacity="0.25"/>
            <text x="28" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="#1E3A8A">$</text>
           </g>`
        : "";

    const sparkles =
      pose === "wave"
        ? `<path d="M12 22 L15 28 L21 31 L15 34 L12 40 L9 34 L3 31 L9 28 Z" fill="#FDE047"/>
           <path d="M100 24 L102 28 L106 30 L102 32 L100 36 L98 32 L94 30 L98 28 Z" fill="#FDE047"/>`
        : "";

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${sparkles}
        <ellipse cx="60" cy="106" rx="34" ry="8" fill="#064E1B" opacity="0.35"/>
        <!-- Body -->
        <rect x="34" y="64" width="52" height="36" rx="20" fill="#22C55E" stroke="#ffffff" stroke-width="3"/>
        <path d="M44 76 L60 88 L76 76" fill="#15803D"/>
        <rect x="57" y="78" width="6" height="14" rx="3" fill="#FACC15"/>
        ${armLeft}
        ${armRight}
        <!-- Head -->
        <ellipse cx="60" cy="44" rx="31" ry="27" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.5"/>
        <!-- Cap / Hair -->
        <path d="M31 38 C32 16, 88 16, 89 38 C76 28, 44 28, 31 38 Z" fill="#16A34A"/>
        <rect x="48" y="21" width="24" height="7" rx="3.5" fill="#FACC15"/>
        <!-- Eyes -->
        <circle cx="48" cy="46" r="4.2" fill="#0F172A"/>
        <circle cx="72" cy="46" r="4.2" fill="#0F172A"/>
        <circle cx="49.5" cy="44.5" r="1.4" fill="#ffffff"/>
        <circle cx="73.5" cy="44.5" r="1.4" fill="#ffffff"/>
        <!-- Cheeks -->
        <ellipse cx="40" cy="53" rx="5" ry="3" fill="#FCA5A5" opacity="0.7"/>
        <ellipse cx="80" cy="53" rx="5" ry="3" fill="#FCA5A5" opacity="0.7"/>
        <!-- Smile -->
        <path d="M51 54 Q60 62 69 54" stroke="#0F172A" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        ${cashStack}
      </svg>
    `;
  },

  /** 待機頁左側主視覺（604×339 比例，參考阿里山景觀建築風格） */
  standbyHero() {
    return `
      <svg viewBox="0 0 604 339" width="604" height="339" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="skyRef" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4A88D9"/>
            <stop offset="52%" stop-color="#8CBCEB"/>
            <stop offset="100%" stop-color="#D2E8F9"/>
          </linearGradient>
          <linearGradient id="roofGreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1E6B4F"/>
            <stop offset="100%" stop-color="#124532"/>
          </linearGradient>
          <linearGradient id="roofRed" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#D66270"/>
            <stop offset="100%" stop-color="#A83A49"/>
          </linearGradient>
          <linearGradient id="heroScrim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#051F10" stop-opacity="0"/>
            <stop offset="55%" stop-color="#051F10" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#04170C" stop-opacity="0.88"/>
          </linearGradient>
        </defs>
        <!-- Sky & clouds -->
        <rect width="604" height="339" fill="url(#skyRef)"/>
        <g fill="#FFFFFF" opacity="0.82">
          <ellipse cx="145" cy="48" rx="70" ry="20"/>
          <ellipse cx="210" cy="36" rx="48" ry="18"/>
          <ellipse cx="320" cy="54" rx="85" ry="22"/>
          <ellipse cx="75" cy="86" rx="54" ry="18"/>
        </g>
        <!-- Background lush mountain foliage (right & left) -->
        <circle cx="520" cy="70" r="105" fill="#1F4D2A"/>
        <circle cx="578" cy="140" r="95" fill="#193F21"/>
        <circle cx="480" cy="148" r="82" fill="#275D31"/>
        <circle cx="430" cy="36" r="56" fill="#2F6E39"/>
        <circle cx="28" cy="160" r="78" fill="#1D4B26"/>
        <circle cx="88" cy="180" r="56" fill="#2C6937"/>
        <!-- Main heritage building -->
        <g>
          <!-- Upper pitched green roof -->
          <polygon points="274,10 100,118 448,118" fill="url(#roofGreen)" stroke="#0F3527" stroke-width="2"/>
          <path d="M56 122 Q274 86 492 122 L470 134 Q274 102 78 134 Z" fill="#17523C"/>
          <!-- Upper floor walls & railings -->
          <rect x="86" y="130" width="376" height="68" fill="#F1E5DF" stroke="#9E8276" stroke-width="1.5"/>
          <!-- Upper eaves trim -->
          <rect x="86" y="130" width="376" height="10" fill="#B84B59"/>
          <!-- White lattice railing -->
          <rect x="78" y="170" width="392" height="28" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
          <g stroke="#94A3B8" stroke-width="1.5">
            <line x1="100" y1="170" x2="100" y2="198"/><line x1="126" y1="170" x2="126" y2="198"/>
            <line x1="152" y1="170" x2="152" y2="198"/><line x1="178" y1="170" x2="178" y2="198"/>
            <line x1="204" y1="170" x2="204" y2="198"/><line x1="230" y1="170" x2="230" y2="198"/>
            <line x1="256" y1="170" x2="256" y2="198"/><line x1="282" y1="170" x2="282" y2="198"/>
            <line x1="308" y1="170" x2="308" y2="198"/><line x1="334" y1="170" x2="334" y2="198"/>
            <line x1="360" y1="170" x2="360" y2="198"/><line x1="386" y1="170" x2="386" y2="198"/>
            <line x1="412" y1="170" x2="412" y2="198"/><line x1="438" y1="170" x2="438" y2="198"/>
          </g>
          <!-- Upper windows -->
          <g fill="#2F3B46" opacity="0.85">
            <rect x="122" y="142" width="38" height="28"/><rect x="176" y="142" width="38" height="28"/>
            <rect x="230" y="142" width="44" height="28"/><rect x="290" y="142" width="44" height="28"/>
            <rect x="350" y="142" width="38" height="28"/><rect x="404" y="142" width="38" height="28"/>
          </g>
          <!-- Lower red eaves -->
          <path d="M10 218 L66 196 H482 L538 218 L526 228 H22 Z" fill="url(#roofRed)" stroke="#7F2430" stroke-width="1.5"/>
          <!-- Ground floor colonnade -->
          <rect x="44" y="226" width="460" height="106" fill="#EDE3DD"/>
          <!-- Ground doors & recessed shadow -->
          <rect x="116" y="242" width="60" height="90" fill="#1E293B"/>
          <rect x="206" y="242" width="136" height="90" fill="#24303D"/>
          <rect x="372" y="242" width="60" height="90" fill="#1E293B"/>
          <!-- Red pillars -->
          <g fill="#B64253">
            <rect x="64" y="226" width="18" height="106"/>
            <rect x="178" y="226" width="18" height="106"/>
            <rect x="352" y="226" width="18" height="106"/>
            <rect x="466" y="226" width="18" height="106"/>
          </g>
          <!-- Hanging red lanterns -->
          <g>
            <line x1="120" y1="228" x2="120" y2="238" stroke="#7F1D1D" stroke-width="1.5"/>
            <ellipse cx="120" cy="246" rx="9" ry="11" fill="#DC2626"/>
            <line x1="428" y1="228" x2="428" y2="238" stroke="#7F1D1D" stroke-width="1.5"/>
            <ellipse cx="428" cy="246" rx="9" ry="11" fill="#DC2626"/>
          </g>
          <!-- Wooden plaque signboard -->
          <rect x="210" y="200" width="128" height="32" rx="3" fill="#6E4735" stroke="#D4AF37" stroke-width="2.5"/>
          <text x="274" y="222" text-anchor="middle" font-size="15" font-weight="800" fill="#FDE68A" letter-spacing="2">山中示範據點</text>
        </g>
        <!-- Foreground right foliage & wooden rail -->
        <g stroke="#6D4C41" stroke-width="6" stroke-linecap="round">
          <line x1="0" y1="286" x2="165" y2="246"/>
          <line x1="0" y1="316" x2="155" y2="278"/>
          <line x1="448" y1="252" x2="604" y2="294"/>
          <line x1="452" y1="282" x2="604" y2="324"/>
          <line x1="60" y1="274" x2="60" y2="339"/>
          <line x1="128" y1="256" x2="128" y2="339"/>
          <line x1="504" y1="268" x2="504" y2="339"/>
          <line x1="566" y1="286" x2="566" y2="339"/>
        </g>
        <!-- Soft tree overlay top-right -->
        <g fill="#2C5E2E" opacity="0.88">
          <circle cx="546" cy="52" r="44"/>
          <circle cx="586" cy="96" r="38"/>
          <circle cx="516" cy="108" r="28"/>
        </g>
        <!-- Bottom gradient scrim for legible white text -->
        <rect y="196" width="604" height="143" fill="url(#heroScrim)"/>
      </svg>
    `;
  },

  /** 裝飾性 QR Code */
  qrCode(size = 86) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="88" height="88" rx="8" fill="#FFFFFF"/>
        <rect x="8" y="8" width="24" height="24" rx="3" stroke="#0F172A" stroke-width="5"/>
        <rect x="15" y="15" width="10" height="10" fill="#16A34A"/>
        <rect x="56" y="8" width="24" height="24" rx="3" stroke="#0F172A" stroke-width="5"/>
        <rect x="63" y="15" width="10" height="10" fill="#0F172A"/>
        <rect x="8" y="56" width="24" height="24" rx="3" stroke="#0F172A" stroke-width="5"/>
        <rect x="15" y="63" width="10" height="10" fill="#0F172A"/>
        <g fill="#0F172A">
          <rect x="40" y="10" width="6" height="6"/>
          <rect x="40" y="22" width="6" height="6"/>
          <rect x="10" y="40" width="6" height="6"/>
          <rect x="22" y="40" width="6" height="6"/>
          <rect x="34" y="40" width="12" height="6"/>
          <rect x="52" y="40" width="6" height="12"/>
          <rect x="64" y="40" width="6" height="6"/>
          <rect x="74" y="40" width="6" height="12"/>
          <rect x="40" y="52" width="6" height="12"/>
          <rect x="52" y="58" width="12" height="6"/>
          <rect x="68" y="58" width="12" height="6"/>
          <rect x="40" y="70" width="12" height="10"/>
          <rect x="58" y="70" width="8" height="10"/>
          <rect x="72" y="70" width="8" height="10"/>
        </g>
        <circle cx="44" cy="44" r="7" fill="#FFFFFF"/>
        <circle cx="44" cy="44" r="5" fill="#16A34A"/>
      </svg>
    `;
  },

  /** 底部暖黃宣導橫幅用的金融卡插圖 */
  promoCard() {
    return `
      <svg width="168" height="108" viewBox="0 0 168 108" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g transform="rotate(-10 84 54)">
          <rect x="14" y="18" width="136" height="82" rx="12" fill="url(#cardGrad)" stroke="#059669" stroke-width="1.5"/>
          <defs>
            <linearGradient id="cardGrad" x1="14" y1="18" x2="150" y2="100" gradientUnits="userSpaceOnUse">
              <stop stop-color="#34D399"/>
              <stop offset="1" stop-color="#059669"/>
            </linearGradient>
          </defs>
          <rect x="28" y="44" width="24" height="18" rx="4" fill="#FDE047" stroke="#CA8A04" stroke-width="1.2"/>
          <path d="M28 53 H52 M40 44 V62" stroke="#CA8A04" stroke-width="1"/>
          <rect x="28" y="74" width="66" height="6" rx="3" fill="#ECFDF5" opacity="0.78"/>
          <rect x="108" y="30" width="26" height="12" rx="4" fill="#FFFFFF" opacity="0.88"/>
          <circle cx="128" cy="78" r="10" fill="#FACC15" opacity="0.9"/>
          <circle cx="116" cy="78" r="10" fill="#F97316" opacity="0.8"/>
        </g>
        <!-- Flying coins -->
        <circle cx="136" cy="20" r="8" fill="#FACC15" stroke="#CA8A04" stroke-width="1.5"/>
        <circle cx="152" cy="36" r="5" fill="#FDE047" stroke="#CA8A04" stroke-width="1"/>
      </svg>
    `;
  },

  /** 待機頁右下角插入卡片動態圖示（參考圖透視藍卡＋金屬卡槽＋黃色箭頭） */
  insertCardSlot(width = 162) {
    return `
      <svg width="${width}" height="${Math.round(width * 0.96)}" viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="refBlueCard" x1="90" y1="24" x2="90" y2="136" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#3BA9F5"/>
            <stop offset="65%" stop-color="#1E8DF2"/>
            <stop offset="100%" stop-color="#0B74E5"/>
          </linearGradient>
          <linearGradient id="slotMetal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#F1F5F9"/>
            <stop offset="100%" stop-color="#CBD5E1"/>
          </linearGradient>
        </defs>
        <!-- Metallic horizontal card slot -->
        <rect x="14" y="10" width="152" height="32" rx="10" fill="url(#slotMetal)" stroke="#94A3B8" stroke-width="2"/>
        <rect x="26" y="21" width="128" height="10" rx="5" fill="#475569"/>
        <rect x="30" y="24" width="120" height="4" rx="2" fill="#0F172A"/>
        <!-- Perspective blue IC card -->
        <g class="svg-insert-card">
          <path d="M40 27 H140 L156 122 Q157 134 145 134 H35 Q23 134 24 122 Z" fill="url(#refBlueCard)" stroke="#0284C7" stroke-width="1.2"/>
          <!-- Small top sheen -->
          <path d="M42 29 H138 L142 52 H38 Z" fill="#FFFFFF" opacity="0.16"/>
          <!-- Subtle triangle indicator inside slot -->
          <path d="M84 30 L90 25 L96 30 Z" fill="#94A3B8"/>
          <!-- Centered gold EMV chip -->
          <rect x="75" y="38" width="30" height="22" rx="4" fill="#F2C879" stroke="#C69546" stroke-width="1.4"/>
          <path d="M75 46 H105 M75 53 H105 M85 38 V60 M95 38 V60" stroke="#B58338" stroke-width="1.2"/>
        </g>
        <!-- Golden yellow upward triangle cue -->
        <g class="svg-bounce-up">
          <path d="M74 170 Q90 152 106 170 Q90 173 74 170 Z" fill="#FACC15"/>
        </g>
      </svg>
    `;
  },

  /** 待機頁中段：跨行存款雙卡與金幣向量圖 */
  interbankDepositIcon() {
    return `
      <svg width="112" height="72" viewBox="0 0 112 72" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Back white card -->
        <rect x="26" y="4" width="80" height="52" rx="7" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
        <rect x="26" y="15" width="80" height="10" fill="#CBD5E1" opacity="0.7"/>
        <rect x="36" y="34" width="12" height="9" rx="2" fill="#94A3B8" opacity="0.6"/>
        <circle cx="94" cy="44" r="4" fill="#CBD5E1"/>
        <!-- Front mint-green contactless card -->
        <rect x="8" y="30" width="52" height="35" rx="5" fill="#7CE4A8" stroke="#FFFFFF" stroke-width="1.5"/>
        <rect x="14" y="40" width="11" height="8" rx="2" fill="#FDE68A" stroke="#CA8A04" stroke-width="0.9"/>
        <path d="M46 41 C49 44, 49 49, 46 52 M49 38 C54 43, 54 50, 49 55" stroke="#166534" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <!-- Gold coin -->
        <circle cx="62" cy="54" r="13" fill="#FBBF24" stroke="#FEF08A" stroke-width="2"/>
        <text x="62" y="59" text-anchor="middle" font-size="14" font-weight="900" fill="#92400E">$</text>
      </svg>
    `;
  },

  /** 底部列面額紙鈔徽章（1000 藍鈔／100 粉紅鈔） */
  billBadge(amount) {
    if (Number(amount) === 100) {
      return `
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="100元">
          <defs>
            <linearGradient id="bill100" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#F7C7CD"/>
              <stop offset="50%" stop-color="#FBE8EA"/>
              <stop offset="100%" stop-color="#EEA2AC"/>
            </linearGradient>
          </defs>
          <rect width="64" height="28" rx="2" fill="url(#bill100)" stroke="#D47E88" stroke-width="1"/>
          <rect x="3" y="3" width="58" height="22" rx="1" stroke="#D47E88" stroke-width="0.6" stroke-dasharray="2 1" opacity="0.7"/>
          <circle cx="52" cy="14" r="7" fill="#DC2626" opacity="0.16"/>
          <text x="32" y="20" text-anchor="middle" font-size="17" font-weight="900" fill="#B91C1C" letter-spacing="0.5">100</text>
        </svg>
      `;
    }
    return `
      <svg width="64" height="28" viewBox="0 0 64 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="1000元">
        <defs>
          <linearGradient id="bill1000" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#9AC2EE"/>
            <stop offset="50%" stop-color="#E3EFFB"/>
            <stop offset="100%" stop-color="#7BA9E0"/>
          </linearGradient>
        </defs>
        <rect width="64" height="28" rx="2" fill="url(#bill1000)" stroke="#5A8BC4" stroke-width="1"/>
        <rect x="3" y="3" width="58" height="22" rx="1" stroke="#5A8BC4" stroke-width="0.6" stroke-dasharray="2 1" opacity="0.7"/>
        <circle cx="52" cy="14" r="7" fill="#1D4ED8" opacity="0.16"/>
        <text x="32" y="20" text-anchor="middle" font-size="17" font-weight="900" fill="#1E3A8A" letter-spacing="0.3">1000</text>
      </svg>
    `;
  },

  /** 底部語言按鈕內的 4 國國旗圖示（日、印尼、泰、越） */
  langFlags() {
    return `
      <span class="lang-flags" aria-hidden="true">
        <svg width="21" height="16" viewBox="0 0 21 16"><rect width="21" height="16" rx="3" fill="#FFFFFF"/><circle cx="10.5" cy="8" r="4.2" fill="#DC2626"/></svg>
        <svg width="21" height="16" viewBox="0 0 21 16"><clipPath id="flId"><rect width="21" height="16" rx="3"/></clipPath><g clip-path="url(#flId)"><rect width="21" height="8" fill="#DC2626"/><rect y="8" width="21" height="8" fill="#FFFFFF"/></g></svg>
        <svg width="21" height="16" viewBox="0 0 21 16"><clipPath id="flTh"><rect width="21" height="16" rx="3"/></clipPath><g clip-path="url(#flTh)"><rect width="21" height="16" fill="#DC2626"/><rect y="3" width="21" height="10" fill="#FFFFFF"/><rect y="5.5" width="21" height="5" fill="#1E3A8A"/></g></svg>
        <svg width="21" height="16" viewBox="0 0 21 16"><rect width="21" height="16" rx="3" fill="#DA251D"/><polygon points="10.5,3.6 11.7,7.2 15.5,7.2 12.4,9.4 13.6,13 10.5,10.8 7.4,13 8.6,9.4 5.5,7.2 9.3,7.2" fill="#FACC15"/></svg>
      </span>
    `;
  },

  /** 頂部公告列白色鈴鐺圖示 */
  bellIcon(size = 20) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>
        <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
      </svg>
    `;
  },

  /** 據點位置圖釘圖示 */
  pinIcon(size = 15) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
        <circle cx="12" cy="10" r="3"/>
      </svg>
    `;
  },

  /** 警報／警示燈圖示（輸入密碼頁右上角珊瑚紅圓底專用） */
  sirenIcon(size = 46) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Radiating light rays -->
        <g stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round">
          <line x1="32" y1="6" x2="32" y2="12"/>
          <line x1="15" y1="13" x2="19.5" y2="17.5"/>
          <line x1="49" y1="13" x2="44.5" y2="17.5"/>
          <line x1="8" y1="30" x2="14" y2="30"/>
          <line x1="56" y1="30" x2="50" y2="30"/>
        </g>
        <!-- Dome -->
        <path d="M19 42 V30 C19 22.8 24.8 17 32 17 C39.2 17 45 22.8 45 30 V42 Z" stroke="#FFFFFF" stroke-width="3.8" stroke-linejoin="round" fill="none"/>
        <!-- Exclamation inside dome -->
        <line x1="32" y1="25" x2="32" y2="33.5" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="32" cy="38.2" r="2" fill="#FFFFFF"/>
        <!-- Base -->
        <rect x="14" y="42" width="36" height="8" rx="3" stroke="#FFFFFF" stroke-width="3.8" fill="none"/>
      </svg>
    `;
  },

  /** 輸入密碼頁：雙手遮蔽鍵盤示意圖（比照附圖扁平向量風格） */
  handCoverKeypad() {
    return `
      <svg width="248" height="205" viewBox="0 0 260 215" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- 3x3 crisp white rounded keypad buttons -->
        <g fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2">
          <rect x="64" y="16" width="38" height="24" rx="4"/>
          <rect x="111" y="16" width="38" height="24" rx="4"/>
          <rect x="158" y="16" width="38" height="24" rx="4"/>
          <rect x="64" y="50" width="38" height="24" rx="4"/>
          <rect x="111" y="50" width="38" height="24" rx="4"/>
          <rect x="158" y="50" width="38" height="24" rx="4"/>
          <rect x="64" y="84" width="38" height="24" rx="4"/>
          <rect x="111" y="84" width="38" height="24" rx="4"/>
          <rect x="158" y="84" width="38" height="24" rx="4"/>
        </g>
        <!-- Left shielding hand -->
        <g transform="translate(26, 20) rotate(12 52 80)">
          <path d="M18 118 C10 100, 14 78, 16 58 L20 26 C21 16, 30 16, 31 27 L30 56 L36 16 C37 6, 47 7, 46 18 L43 56 L51 18 C53 9, 62 11, 60 22 L54 60 L64 28 C67 19, 76 22, 72 34 L63 72 C68 62, 78 60, 77 72 C75 96, 62 132, 46 144 C26 154, 14 142, 18 118 Z" fill="#F9C9C0" stroke="#E09E93" stroke-width="1.5"/>
          <g stroke="#D99488" stroke-width="2" stroke-linecap="round" opacity="0.65">
            <line x1="30" y1="60" x2="26" y2="96"/>
            <line x1="43" y1="62" x2="38" y2="98"/>
            <line x1="55" y1="66" x2="50" y2="100"/>
          </g>
        </g>
        <!-- Right typing hand (index finger pressing center key) -->
        <g transform="translate(122, 48) rotate(-14 54 78)">
          <!-- Index finger extended -->
          <path d="M36 62 L32 10 C31 0, 44 0, 45 10 L49 60 Z" fill="#F9C9C0" stroke="#E09E93" stroke-width="1.5"/>
          <!-- Curled fingers & palm -->
          <path d="M22 72 C18 62, 28 58, 36 64 L50 56 C55 48, 65 50, 64 60 L66 60 C72 54, 80 58, 79 68 L80 68 C87 64, 94 70, 91 82 L88 116 C86 138, 68 150, 46 148 C24 146, 16 128, 18 106 L22 72 Z" fill="#F9C9C0" stroke="#E09E93" stroke-width="1.5"/>
          <!-- Subtle crease lines -->
          <g stroke="#D99488" stroke-width="2" stroke-linecap="round" opacity="0.65">
            <line x1="50" y1="68" x2="50" y2="88"/>
            <line x1="64" y1="70" x2="64" y2="90"/>
            <line x1="77" y1="74" x2="77" y2="92"/>
          </g>
        </g>
      </svg>
    `;
  },

  /** 防詐人臉辨識引導圖（中央人臉掃描框＋左右禁止遮蔽圖示） */
  faceCheckGuide() {
    return `
      <svg width="640" height="310" viewBox="0 0 640 310" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="20" y="16" width="600" height="278" rx="22" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="3"/>
        <!-- Left forbidden: Mask & Sunglasses -->
        <g transform="translate(116, 150)">
          <circle cx="0" cy="0" r="56" fill="#FEE2E2" stroke="#FCA5A5" stroke-width="2.5"/>
          <!-- Face base -->
          <circle cx="0" cy="4" r="30" fill="#FDE2C4" stroke="#CBD5E1" stroke-width="2"/>
          <!-- Sunglasses -->
          <rect x="-24" y="-8" width="20" height="12" rx="4" fill="#1E293B"/>
          <rect x="4" y="-8" width="20" height="12" rx="4" fill="#1E293B"/>
          <line x1="-4" y1="-3" x2="4" y2="-3" stroke="#1E293B" stroke-width="3"/>
          <!-- Mask -->
          <path d="M-22 10 Q0 4 22 10 L20 26 Q0 36 -20 26 Z" fill="#93C5FD" stroke="#3B82F6" stroke-width="2"/>
          <!-- Red X -->
          <line x1="-38" y1="-38" x2="38" y2="38" stroke="#DC2626" stroke-width="8" stroke-linecap="round"/>
          <line x1="38" y1="-38" x2="-38" y2="38" stroke="#DC2626" stroke-width="8" stroke-linecap="round"/>
        </g>

        <!-- Center clear portrait + scan frame -->
        <g transform="translate(320, 155)">
          <rect x="-92" y="-116" width="184" height="232" rx="18" fill="#E0F2FE" stroke="#0EA5E9" stroke-width="3.5" stroke-dasharray="10 6"/>
          <!-- Corner brackets -->
          <path d="M-92 -82 V-116 H-58" stroke="#0284C7" stroke-width="6" stroke-linecap="round"/>
          <path d="M58 -116 H92 V-82" stroke="#0284C7" stroke-width="6" stroke-linecap="round"/>
          <path d="M-92 82 V116 H-58" stroke="#0284C7" stroke-width="6" stroke-linecap="round"/>
          <path d="M58 116 H92 V82" stroke="#0284C7" stroke-width="6" stroke-linecap="round"/>
          <!-- Shoulders -->
          <path d="M-60 112 C-56 76, 56 76, 60 112 Z" fill="#16A34A"/>
          <!-- Neck & face -->
          <rect x="-14" y="56" width="28" height="26" fill="#FAD6B0"/>
          <ellipse cx="0" cy="4" rx="48" ry="60" fill="#FDE2C4" stroke="#E0A57C" stroke-width="2"/>
          <!-- Hair -->
          <path d="M-48 -2 C-48 -60, 48 -60, 48 -2 C32 -28, -32 -28, -48 -2 Z" fill="#1E293B"/>
          <!-- Ears -->
          <ellipse cx="-48" cy="6" rx="8" ry="13" fill="#FAD6B0"/>
          <ellipse cx="48" cy="6" rx="8" ry="13" fill="#FAD6B0"/>
          <!-- Eyes -->
          <circle cx="-18" cy="2" r="5" fill="#0F172A"/>
          <circle cx="18" cy="2" r="5" fill="#0F172A"/>
          <circle cx="-16" cy="0" r="1.6" fill="#FFFFFF"/>
          <circle cx="20" cy="0" r="1.6" fill="#FFFFFF"/>
          <!-- Nose & smile -->
          <path d="M0 6 L-3 22 L3 24" stroke="#D99B6F" stroke-width="2.5" stroke-linecap="round" fill="none"/>
          <path d="M-16 34 Q0 46 16 34" stroke="#B45309" stroke-width="3" stroke-linecap="round" fill="none"/>
          <!-- Animated scan bar -->
          <line x1="-84" y1="-60" x2="84" y2="-60" stroke="#0EA5E9" stroke-width="4" opacity="0.85" class="svg-scan-line"/>
        </g>

        <!-- Right forbidden: Helmet / Cap -->
        <g transform="translate(524, 150)">
          <circle cx="0" cy="0" r="56" fill="#FEE2E2" stroke="#FCA5A5" stroke-width="2.5"/>
          <circle cx="0" cy="10" r="26" fill="#FDE2C4" stroke="#CBD5E1" stroke-width="2"/>
          <!-- Helmet dome -->
          <path d="M-32 4 C-32 -32, 32 -32, 32 4 Z" fill="#334155"/>
          <rect x="-34" y="0" width="68" height="10" rx="5" fill="#64748B"/>
          <!-- Red X -->
          <line x1="-38" y1="-38" x2="38" y2="38" stroke="#DC2626" stroke-width="8" stroke-linecap="round"/>
          <line x1="38" y1="-38" x2="-38" y2="38" stroke="#DC2626" stroke-width="8" stroke-linecap="round"/>
        </g>
      </svg>
    `;
  },

  /** 步驟 1/3：請取回金融卡插圖 */
  takeCardIllustration() {
    return `
      <svg width="310" height="320" viewBox="0 0 310 320" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- ATM Card Slot bezel -->
        <rect x="86" y="34" width="168" height="44" rx="14" fill="#CBD5E1" stroke="#64748B" stroke-width="3"/>
        <rect x="104" y="50" width="132" height="12" rx="6" fill="#0F172A"/>
        <rect x="114" y="54" width="112" height="4" rx="2" fill="#22C55E" class="svg-pulse-glow"/>
        <!-- Yellow bouncing downward arrow -->
        <g class="svg-bounce-down">
          <path d="M56 96 L56 172" stroke="#FACC15" stroke-width="18" stroke-linecap="round"/>
          <path d="M32 152 L56 184 L80 152" fill="#FACC15"/>
        </g>
        <!-- Emerging card + hand -->
        <g class="svg-eject-card">
          <rect x="116" y="58" width="108" height="148" rx="14" fill="url(#takeBlueCard)" stroke="#E0F2FE" stroke-width="3"/>
          <defs>
            <linearGradient id="takeBlueCard" x1="116" y1="58" x2="224" y2="206" gradientUnits="userSpaceOnUse">
              <stop stop-color="#38BDF8"/>
              <stop offset="1" stop-color="#0284C7"/>
            </linearGradient>
          </defs>
          <rect x="136" y="96" width="32" height="24" rx="4" fill="#FDE047" stroke="#CA8A04" stroke-width="1.5"/>
          <path d="M136 108 H168 M152 96 V120" stroke="#CA8A04" stroke-width="1.2"/>
          <rect x="136" y="138" width="68" height="8" rx="4" fill="#FFFFFF" opacity="0.85"/>
          <rect x="136" y="156" width="46" height="6" rx="3" fill="#FFFFFF" opacity="0.55"/>
          <!-- Hand pinching card -->
          <path d="M150 184 C140 164, 152 152, 166 158 L178 164 C182 146, 198 148, 200 164 C208 156, 222 162, 222 178 C230 176, 240 188, 236 212 C232 240, 220 278, 212 296 L154 296 C152 268, 146 238, 140 218 C134 202, 142 190, 150 184 Z" fill="#FAD6B0" stroke="#D99B6F" stroke-width="3"/>
        </g>
      </svg>
    `;
  },

  /** 步驟 2/3：請取回鈔票插圖 */
  takeCashIllustration() {
    return `
      <svg width="340" height="320" viewBox="0 0 340 320" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Cash shutter frame -->
        <rect x="76" y="88" width="212" height="148" rx="22" fill="#E2E8F0" stroke="#64748B" stroke-width="4"/>
        <rect x="96" y="114" width="172" height="96" rx="12" fill="#0F172A"/>
        <!-- Bouncing yellow up arrow -->
        <g class="svg-bounce-up">
          <path d="M44 206 L44 128" stroke="#FACC15" stroke-width="18" stroke-linecap="round"/>
          <path d="M20 148 L44 116 L68 148" fill="#FACC15"/>
        </g>
        <!-- Stack of NT$1000 blue notes -->
        <g class="svg-eject-cash">
          <rect x="116" y="122" width="132" height="72" rx="6" fill="#60A5FA" stroke="#1D4ED8" stroke-width="2.5"/>
          <rect x="112" y="96" width="136" height="76" rx="6" fill="#93C5FD" stroke="#1D4ED8" stroke-width="2.5"/>
          <rect x="124" y="106" width="112" height="56" rx="4" fill="#BFDBFE"/>
          <text x="180" y="142" text-anchor="middle" font-size="26" font-weight="900" fill="#1E3A8A">NT$</text>
          <text x="136" y="122" font-size="11" font-weight="800" fill="#1E3A8A">1000</text>
          <!-- Hand pulling cash upward -->
          <path d="M206 118 C206 88, 224 72, 248 76 C268 78, 286 96, 306 118 L314 170 C286 168, 260 156, 244 142 C226 146, 206 138, 206 118 Z" fill="#FAD6B0" stroke="#D99B6F" stroke-width="3"/>
          <path d="M214 108 H242 M212 122 H240" stroke="#D99B6F" stroke-width="2.5" stroke-linecap="round"/>
        </g>
        <!-- Sparkle stars -->
        <path d="M104 64 L108 74 L118 78 L108 82 L104 92 L100 82 L90 78 L100 74 Z" fill="#FDE047"/>
      </svg>
    `;
  },

  /** 步驟 3/3：請取回交易明細表插圖 */
  takeReceiptIllustration() {
    return `
      <svg width="310" height="320" viewBox="0 0 310 320" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Receipt dispenser slot -->
        <rect x="86" y="34" width="168" height="44" rx="14" fill="#CBD5E1" stroke="#64748B" stroke-width="3"/>
        <rect x="104" y="50" width="132" height="12" rx="6" fill="#0F172A"/>
        <rect x="114" y="54" width="112" height="4" rx="2" fill="#22C55E" class="svg-pulse-glow"/>
        <!-- Bouncing yellow down arrow -->
        <g class="svg-bounce-down">
          <path d="M56 96 L56 172" stroke="#FACC15" stroke-width="18" stroke-linecap="round"/>
          <path d="M32 152 L56 184 L80 152" fill="#FACC15"/>
        </g>
        <!-- Thermal paper receipt -->
        <g class="svg-eject-card">
          <path d="M118 58 H222 V196 L210 188 L198 196 L186 188 L174 196 L162 188 L150 196 L138 188 L126 196 L118 188 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
          <rect x="136" y="80" width="68" height="8" rx="4" fill="#16A34A"/>
          <rect x="136" y="100" width="52" height="6" rx="3" fill="#94A3B8"/>
          <rect x="136" y="116" width="64" height="6" rx="3" fill="#CBD5E1"/>
          <rect x="136" y="132" width="44" height="6" rx="3" fill="#CBD5E1"/>
          <rect x="136" y="148" width="58" height="6" rx="3" fill="#CBD5E1"/>
          <!-- Hand holding receipt -->
          <path d="M150 192 C142 172, 154 160, 168 166 L178 172 C182 154, 198 156, 200 172 C208 164, 222 170, 222 186 C230 184, 240 196, 236 220 C232 246, 220 280, 212 296 L154 296 C152 270, 146 242, 140 222 C134 206, 142 198, 150 192 Z" fill="#FAD6B0" stroke="#D99B6F" stroke-width="3"/>
        </g>
      </svg>
    `;
  },

  /** 主選單 2×3 服務圖示 */
  serviceIcon(type) {
    const common = `width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`;
    const icons = {
      withdraw: `<svg ${common}><rect x="4" y="9" width="32" height="22" rx="4"/><circle cx="20" cy="20" r="5"/><path d="M9 15h1M30 25h1"/></svg>`,
      deposit: `<svg ${common}><rect x="6" y="18" width="28" height="16" rx="3"/><path d="M20 4v14m-6-5l6 6 6-6"/><path d="M13 26h14"/></svg>`,
      transfer: `<svg ${common}><path d="M6 14h24m-6-6l6 6-6 6"/><path d="M34 26H10m6-6l-6 6 6 6"/></svg>`,
      balance: `<svg ${common}><rect x="6" y="7" width="28" height="26" rx="4"/><path d="M12 15h16M12 21h10M12 27h6"/><circle cx="27" cy="25" r="3"/></svg>`,
      pin: `<svg ${common}><rect x="8" y="18" width="24" height="16" rx="3"/><path d="M13 18v-5a7 7 0 0 1 14 0v5"/><circle cx="20" cy="26" r="2"/></svg>`,
      more: `<svg ${common}><circle cx="12" cy="12" r="4"/><circle cx="28" cy="12" r="4"/><circle cx="12" cy="28" r="4"/><circle cx="28" cy="28" r="4"/></svg>`,
    };
    return icons[type] || icons.more;
  },
};
