const CHAR_SETS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.<>?",
};

const AMBIGUOUS_REGEX = /[0Ol1I]/g;
const STORAGE_KEY = "pwgen_prefs_v2";

const elements = {
  passwordOutput: document.getElementById("passwordOutput"),
  refreshBtn: document.getElementById("refreshBtn"),
  copyBtn: document.getElementById("copyBtn"),
  copyLabel: document.getElementById("copyLabel"),
  strengthBar: document.getElementById("strengthBar"),
  strengthText: document.getElementById("strengthText"),
  countInput: document.getElementById("countInput"),
  generateBtn: document.getElementById("generateBtn"),
  batchPanel: document.getElementById("batchPanel"),
  batchList: document.getElementById("batchList"),
  copyAllBtn: document.getElementById("copyAllBtn"),

  tabButtons: Array.from(document.querySelectorAll(".tab-btn")),
  tabPanels: {
    standard: document.getElementById("tab-standard"),
    advanced: document.getElementById("tab-advanced"),
    passphrase: document.getElementById("tab-passphrase"),
  },

  // Standard
  lengthSlider: document.getElementById("lengthSlider"),
  lengthValue: document.getElementById("lengthValue"),
  optUppercase: document.getElementById("optUppercase"),
  optLowercase: document.getElementById("optLowercase"),
  optNumbers: document.getElementById("optNumbers"),
  optSymbols: document.getElementById("optSymbols"),
  optExcludeAmbiguous: document.getElementById("optExcludeAmbiguous"),

  // Advanced
  advLengthSlider: document.getElementById("advLengthSlider"),
  advLengthValue: document.getElementById("advLengthValue"),
  advMinUpper: document.getElementById("advMinUpper"),
  advMinLower: document.getElementById("advMinLower"),
  advMinNumbers: document.getElementById("advMinNumbers"),
  advMinSymbols: document.getElementById("advMinSymbols"),
  advCustomSymbols: document.getElementById("advCustomSymbols"),
  advExcludedChars: document.getElementById("advExcludedChars"),
  advNoConsecutive: document.getElementById("advNoConsecutive"),

  // Passphrase
  ppWordsSlider: document.getElementById("ppWordsSlider"),
  ppWordsValue: document.getElementById("ppWordsValue"),
  ppSeparator: document.getElementById("ppSeparator"),
  ppCapitalize: document.getElementById("ppCapitalize"),
  ppIncludeNumber: document.getElementById("ppIncludeNumber"),
};

const standardCheckboxes = [
  { key: "uppercase", el: elements.optUppercase },
  { key: "lowercase", el: elements.optLowercase },
  { key: "numbers", el: elements.optNumbers },
  { key: "symbols", el: elements.optSymbols },
];

let activeTab = "standard";
const currentLang = detectBrowserLanguage();
let lastEntropy = 0;

function t(key) {
  return TRANSLATIONS[currentLang]?.[key] || TRANSLATIONS.en[key] || key;
}

function applyLanguage() {
  document.documentElement.lang = currentLang;
  document.title = t("appTitle");

  for (const el of document.querySelectorAll("[data-i18n]")) {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  }

  elements.refreshBtn.title = t("refreshTitle");
  elements.refreshBtn.setAttribute("aria-label", t("refreshTitle"));
  elements.copyBtn.title = t("copy");
  elements.advExcludedChars.placeholder = t("excludePlaceholder");

  updateStrengthByEntropy(lastEntropy);
}

/**
 * Cryptographically secure uniform random integer in [0, max).
 * Uses rejection sampling to avoid modulo bias.
 */
function secureRandomInt(max) {
  if (max <= 0) {
    throw new Error("max must be positive");
  }
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let value;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}

function pickRandomChar(chars, avoidChar = null) {
  if (!avoidChar || chars.length <= 1) {
    return chars[secureRandomInt(chars.length)];
  }
  let ch;
  let attempts = 0;
  do {
    ch = chars[secureRandomInt(chars.length)];
    attempts++;
  } while (ch === avoidChar && attempts < 12);
  return ch;
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function filterChars(chars, excludedSet) {
  if (!excludedSet || excludedSet.size === 0) return chars;
  return Array.from(chars)
    .filter((c) => !excludedSet.has(c))
    .join("");
}

function setActiveTab(tabName) {
  if (!elements.tabPanels[tabName]) return;
  activeTab = tabName;
  for (const btn of elements.tabButtons) {
    const isMatch = btn.dataset.tab === tabName;
    btn.classList.toggle("active", isMatch);
    btn.setAttribute("aria-selected", String(isMatch));
  }
  for (const [key, panel] of Object.entries(elements.tabPanels)) {
    panel.classList.toggle("active", key === tabName);
  }
}

function updateStrengthByEntropy(entropy) {
  lastEntropy = entropy;
  if (entropy <= 0) {
    elements.strengthBar.style.width = "0%";
    elements.strengthBar.style.backgroundColor = "transparent";
    elements.strengthText.textContent = "—";
    elements.strengthText.style.color = "var(--text-muted)";
    return;
  }

  let label = t("strengthWeak");
  let color = "var(--danger)";
  let width = 25;

  if (entropy >= 100) {
    label = t("strengthVeryStrong");
    color = "var(--success)";
    width = 100;
  } else if (entropy >= 70) {
    label = t("strengthStrong");
    color = "var(--strong)";
    width = 75;
  } else if (entropy >= 45) {
    label = t("strengthMedium");
    color = "var(--warning)";
    width = 50;
  }

  elements.strengthBar.style.width = `${width}%`;
  elements.strengthBar.style.backgroundColor = color;
  elements.strengthText.textContent = label;
  elements.strengthText.style.color = color;
}

function generateStandard() {
  const length = Number(elements.lengthSlider.value);
  const excludeAmbiguous = elements.optExcludeAmbiguous.checked;
  const pools = [];

  for (const { key, el } of standardCheckboxes) {
    if (!el.checked) continue;
    const chars = excludeAmbiguous
      ? CHAR_SETS[key].replace(AMBIGUOUS_REGEX, "")
      : CHAR_SETS[key];
    if (chars.length > 0) pools.push(chars);
  }

  if (pools.length === 0) {
    return { value: "", entropy: 0 };
  }

  const combinedPool = pools.join("");
  const chars = [];

  for (const pool of pools) {
    if (chars.length < length) {
      chars.push(pickRandomChar(pool));
    }
  }
  while (chars.length < length) {
    chars.push(pickRandomChar(combinedPool));
  }

  shuffleArray(chars);
  return {
    value: chars.join(""),
    entropy: length * Math.log2(combinedPool.length),
  };
}

function generateAdvanced() {
  let length = Number(elements.advLengthSlider.value);
  const excludedSet = new Set(Array.from(elements.advExcludedChars.value || ""));
  const customSymbols = elements.advCustomSymbols.value || "";
  const noConsecutive = elements.advNoConsecutive.checked;

  const pools = {
    uppercase: filterChars(CHAR_SETS.uppercase, excludedSet),
    lowercase: filterChars(CHAR_SETS.lowercase, excludedSet),
    numbers: filterChars(CHAR_SETS.numbers, excludedSet),
    symbols: filterChars(customSymbols, excludedSet),
  };

  const mins = {
    uppercase: Math.max(0, Number(elements.advMinUpper.value) || 0),
    lowercase: Math.max(0, Number(elements.advMinLower.value) || 0),
    numbers: Math.max(0, Number(elements.advMinNumbers.value) || 0),
    symbols: Math.max(0, Number(elements.advMinSymbols.value) || 0),
  };

  const chars = [];
  let combinedPool = "";

  for (const [key, pool] of Object.entries(pools)) {
    if (pool.length === 0) continue;
    combinedPool += pool;
    for (let i = 0; i < mins[key]; i++) {
      chars.push(pickRandomChar(pool));
    }
  }

  if (combinedPool.length === 0) {
    return { value: "", entropy: 0 };
  }

  if (chars.length > length) {
    length = Math.min(64, chars.length);
    elements.advLengthSlider.value = String(length);
    elements.advLengthValue.textContent = String(length);
  }

  while (chars.length < length) {
    chars.push(pickRandomChar(combinedPool));
  }

  shuffleArray(chars);

  if (noConsecutive && combinedPool.length > 1) {
    for (let i = 1; i < chars.length; i++) {
      if (chars[i] === chars[i - 1]) {
        chars[i] = pickRandomChar(combinedPool, chars[i - 1]);
      }
    }
  }

  return {
    value: chars.slice(0, length).join(""),
    entropy: length * Math.log2(combinedPool.length),
  };
}

function generatePassphrase() {
  const wordCount = Number(elements.ppWordsSlider.value);
  const separator = elements.ppSeparator.value;
  const capitalize = elements.ppCapitalize.checked;
  const includeNumber = elements.ppIncludeNumber.checked;

  const words = [];
  for (let i = 0; i < wordCount; i++) {
    let word = PASSPHRASE_WORDS[secureRandomInt(PASSPHRASE_WORDS.length)];
    if (capitalize) {
      word = word.charAt(0).toUpperCase() + word.slice(1);
    }
    words.push(word);
  }

  if (includeNumber) {
    const num = String(secureRandomInt(90) + 10);
    const targetIdx = secureRandomInt(words.length);
    words[targetIdx] = `${words[targetIdx]}${num}`;
  }

  const entropy =
    wordCount * Math.log2(PASSPHRASE_WORDS.length) +
    (includeNumber ? Math.log2(90) : 0);

  return {
    value: words.join(separator),
    entropy,
  };
}

function generateSingle() {
  if (activeTab === "advanced") return generateAdvanced();
  if (activeTab === "passphrase") return generatePassphrase();
  return generateStandard();
}

let currentBatch = [];

function renderBatchList(list) {
  elements.batchList.innerHTML = "";
  if (list.length <= 1) {
    document.body.classList.remove("has-batch");
    elements.batchPanel.hidden = true;
    return;
  }

  document.body.classList.add("has-batch");
  elements.batchPanel.hidden = false;
  for (const pwd of list) {
    const li = document.createElement("li");
    li.className = "batch-item";

    const code = document.createElement("span");
    code.className = "batch-code";
    code.textContent = pwd;
    code.title = pwd;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "batch-copy";
    btn.textContent = t("copy");
    btn.addEventListener("click", async () => {
      await writeClipboard(pwd);
      btn.classList.add("copied");
      btn.textContent = t("copied");
      setTimeout(() => {
        btn.classList.remove("copied");
        btn.textContent = t("copy");
      }, 1200);
    });

    li.append(code, btn);
    elements.batchList.appendChild(li);
  }
}

function generateCurrent() {
  const count = Math.min(20, Math.max(1, Number(elements.countInput.value) || 1));
  currentBatch = [];
  let firstEntropy = 0;

  for (let i = 0; i < count; i++) {
    const res = generateSingle();
    if (i === 0) firstEntropy = res.entropy;
    if (res.value) currentBatch.push(res.value);
  }

  elements.passwordOutput.value = currentBatch[0] || "";
  updateStrengthByEntropy(firstEntropy);
  renderBatchList(currentBatch);
}

function savePrefs() {
  const prefs = {
    activeTab,
    standard: {
      length: Number(elements.lengthSlider.value),
      uppercase: elements.optUppercase.checked,
      lowercase: elements.optLowercase.checked,
      numbers: elements.optNumbers.checked,
      symbols: elements.optSymbols.checked,
      excludeAmbiguous: elements.optExcludeAmbiguous.checked,
    },
    advanced: {
      length: Number(elements.advLengthSlider.value),
      minUpper: Number(elements.advMinUpper.value) || 0,
      minLower: Number(elements.advMinLower.value) || 0,
      minNumbers: Number(elements.advMinNumbers.value) || 0,
      minSymbols: Number(elements.advMinSymbols.value) || 0,
      customSymbols: elements.advCustomSymbols.value,
      excludedChars: elements.advExcludedChars.value,
      noConsecutive: elements.advNoConsecutive.checked,
    },
    passphrase: {
      words: Number(elements.ppWordsSlider.value),
      separator: elements.ppSeparator.value,
      capitalize: elements.ppCapitalize.checked,
      includeNumber: elements.ppIncludeNumber.checked,
    },
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const prefs = JSON.parse(raw);
      if (prefs.activeTab && elements.tabPanels[prefs.activeTab]) {
        setActiveTab(prefs.activeTab);
      }

      if (prefs.standard) {
        const s = prefs.standard;
        if (typeof s.length === "number" && s.length >= 6 && s.length <= 64) {
          elements.lengthSlider.value = String(s.length);
          elements.lengthValue.textContent = String(s.length);
        }
        if (typeof s.uppercase === "boolean") elements.optUppercase.checked = s.uppercase;
        if (typeof s.lowercase === "boolean") elements.optLowercase.checked = s.lowercase;
        if (typeof s.numbers === "boolean") elements.optNumbers.checked = s.numbers;
        if (typeof s.symbols === "boolean") elements.optSymbols.checked = s.symbols;
        if (typeof s.excludeAmbiguous === "boolean") {
          elements.optExcludeAmbiguous.checked = s.excludeAmbiguous;
        }
        if (standardCheckboxes.every((item) => !item.el.checked)) {
          elements.optLowercase.checked = true;
        }
      }

      if (prefs.advanced) {
        const a = prefs.advanced;
        if (typeof a.length === "number" && a.length >= 6 && a.length <= 64) {
          elements.advLengthSlider.value = String(a.length);
          elements.advLengthValue.textContent = String(a.length);
        }
        if (typeof a.minUpper === "number") elements.advMinUpper.value = String(a.minUpper);
        if (typeof a.minLower === "number") elements.advMinLower.value = String(a.minLower);
        if (typeof a.minNumbers === "number") elements.advMinNumbers.value = String(a.minNumbers);
        if (typeof a.minSymbols === "number") elements.advMinSymbols.value = String(a.minSymbols);
        if (typeof a.customSymbols === "string") elements.advCustomSymbols.value = a.customSymbols;
        if (typeof a.excludedChars === "string") elements.advExcludedChars.value = a.excludedChars;
        if (typeof a.noConsecutive === "boolean") {
          elements.advNoConsecutive.checked = a.noConsecutive;
        }
      }

      if (prefs.passphrase) {
        const p = prefs.passphrase;
        if (typeof p.words === "number" && p.words >= 3 && p.words <= 10) {
          elements.ppWordsSlider.value = String(p.words);
          elements.ppWordsValue.textContent = String(p.words);
        }
        if (typeof p.separator === "string") elements.ppSeparator.value = p.separator;
        if (typeof p.capitalize === "boolean") elements.ppCapitalize.checked = p.capitalize;
        if (typeof p.includeNumber === "boolean") {
          elements.ppIncludeNumber.checked = p.includeNumber;
        }
      }
    }
  } catch {
    // Ignore malformed preferences
  }

  applyLanguage();
}

let copyTimer = null;
let copyAllTimer = null;

async function writeClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const temp = document.createElement("textarea");
    temp.value = text;
    document.body.appendChild(temp);
    temp.select();
    document.execCommand("copy");
    temp.remove();
  }
}

async function copyPassword() {
  const value = elements.passwordOutput.value;
  if (!value) return;

  await writeClipboard(value);

  elements.copyBtn.classList.add("copied");
  elements.copyLabel.textContent = t("copied");
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    elements.copyBtn.classList.remove("copied");
    elements.copyLabel.textContent = t("copy");
  }, 1500);
}

async function copyAllPasswords() {
  if (currentBatch.length === 0) return;
  await writeClipboard(currentBatch.join("\n"));

  elements.copyAllBtn.classList.add("copied");
  elements.copyAllBtn.textContent = t("copiedAll");
  clearTimeout(copyAllTimer);
  copyAllTimer = setTimeout(() => {
    elements.copyAllBtn.classList.remove("copied");
    elements.copyAllBtn.textContent = t("copyAll");
  }, 1500);
}

elements.countInput.addEventListener("change", () => {
  const clamped = Math.min(20, Math.max(1, Number(elements.countInput.value) || 1));
  elements.countInput.value = String(clamped);
  generateCurrent();
});

elements.copyAllBtn.addEventListener("click", copyAllPasswords);

// Tabs
for (const btn of elements.tabButtons) {
  btn.addEventListener("click", () => {
    setActiveTab(btn.dataset.tab);
    savePrefs();
    generateCurrent();
  });
}

// Standard listeners
elements.lengthSlider.addEventListener("input", () => {
  elements.lengthValue.textContent = elements.lengthSlider.value;
  savePrefs();
  generateCurrent();
});

for (const { el } of standardCheckboxes) {
  el.addEventListener("change", () => {
    if (standardCheckboxes.every((item) => !item.el.checked)) {
      el.checked = true;
      return;
    }
    savePrefs();
    generateCurrent();
  });
}

elements.optExcludeAmbiguous.addEventListener("change", () => {
  savePrefs();
  generateCurrent();
});

// Advanced listeners
elements.advLengthSlider.addEventListener("input", () => {
  elements.advLengthValue.textContent = elements.advLengthSlider.value;
  savePrefs();
  generateCurrent();
});

for (const el of [
  elements.advMinUpper,
  elements.advMinLower,
  elements.advMinNumbers,
  elements.advMinSymbols,
  elements.advCustomSymbols,
  elements.advExcludedChars,
  elements.advNoConsecutive,
]) {
  el.addEventListener("input", () => {
    savePrefs();
    generateCurrent();
  });
}

// Passphrase listeners
elements.ppWordsSlider.addEventListener("input", () => {
  elements.ppWordsValue.textContent = elements.ppWordsSlider.value;
  savePrefs();
  generateCurrent();
});

for (const el of [
  elements.ppSeparator,
  elements.ppCapitalize,
  elements.ppIncludeNumber,
]) {
  el.addEventListener("change", () => {
    savePrefs();
    generateCurrent();
  });
}

// Actions
elements.refreshBtn.addEventListener("click", generateCurrent);
elements.generateBtn.addEventListener("click", generateCurrent);
elements.copyBtn.addEventListener("click", copyPassword);

// Initialize
loadPrefs();
generateCurrent();
