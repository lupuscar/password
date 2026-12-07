const CHAR_SETS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.<>?",
};

const AMBIGUOUS_REGEX = /[0Ol1I]/g;
const STORAGE_KEY = "pwgen_prefs_v1";

const elements = {
  passwordOutput: document.getElementById("passwordOutput"),
  refreshBtn: document.getElementById("refreshBtn"),
  copyBtn: document.getElementById("copyBtn"),
  copyLabel: document.getElementById("copyLabel"),
  strengthBar: document.getElementById("strengthBar"),
  strengthText: document.getElementById("strengthText"),
  lengthSlider: document.getElementById("lengthSlider"),
  lengthValue: document.getElementById("lengthValue"),
  optUppercase: document.getElementById("optUppercase"),
  optLowercase: document.getElementById("optLowercase"),
  optNumbers: document.getElementById("optNumbers"),
  optSymbols: document.getElementById("optSymbols"),
  optExcludeAmbiguous: document.getElementById("optExcludeAmbiguous"),
  generateBtn: document.getElementById("generateBtn"),
};

const setCheckboxes = [
  { key: "uppercase", el: elements.optUppercase },
  { key: "lowercase", el: elements.optLowercase },
  { key: "numbers", el: elements.optNumbers },
  { key: "symbols", el: elements.optSymbols },
];

/**
 * Returns a cryptographically secure uniform random integer in [0, max).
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

function pickRandomChar(chars) {
  return chars[secureRandomInt(chars.length)];
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getActivePools() {
  const excludeAmbiguous = elements.optExcludeAmbiguous.checked;
  const pools = [];

  for (const { key, el } of setCheckboxes) {
    if (!el.checked) continue;
    const chars = excludeAmbiguous
      ? CHAR_SETS[key].replace(AMBIGUOUS_REGEX, "")
      : CHAR_SETS[key];
    if (chars.length > 0) {
      pools.push(chars);
    }
  }

  return pools;
}

function generatePassword() {
  const length = Number(elements.lengthSlider.value);
  const pools = getActivePools();

  if (pools.length === 0) {
    elements.passwordOutput.value = "";
    updateStrength(0, 0);
    return;
  }

  const combinedPool = pools.join("");
  const chars = [];

  // Guarantee at least one character from each selected category
  for (const pool of pools) {
    if (chars.length < length) {
      chars.push(pickRandomChar(pool));
    }
  }

  while (chars.length < length) {
    chars.push(pickRandomChar(combinedPool));
  }

  shuffleArray(chars);
  elements.passwordOutput.value = chars.join("");
  updateStrength(length, combinedPool.length);
}

function updateStrength(length, poolSize) {
  if (length === 0 || poolSize === 0) {
    elements.strengthBar.style.width = "0%";
    elements.strengthBar.style.backgroundColor = "transparent";
    elements.strengthText.textContent = "—";
    elements.strengthText.style.color = "var(--text-muted)";
    return;
  }

  const entropy = length * Math.log2(poolSize);
  let label = "Débil";
  let color = "var(--danger)";
  let width = 25;

  if (entropy >= 100) {
    label = "Muy fuerte";
    color = "var(--success)";
    width = 100;
  } else if (entropy >= 70) {
    label = "Fuerte";
    color = "var(--strong)";
    width = 75;
  } else if (entropy >= 45) {
    label = "Media";
    color = "var(--warning)";
    width = 50;
  }

  elements.strengthBar.style.width = `${width}%`;
  elements.strengthBar.style.backgroundColor = color;
  elements.strengthText.textContent = label;
  elements.strengthText.style.color = color;
}

function savePrefs() {
  const prefs = {
    length: Number(elements.lengthSlider.value),
    uppercase: elements.optUppercase.checked,
    lowercase: elements.optLowercase.checked,
    numbers: elements.optNumbers.checked,
    symbols: elements.optSymbols.checked,
    excludeAmbiguous: elements.optExcludeAmbiguous.checked,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const prefs = JSON.parse(raw);
    if (typeof prefs.length === "number" && prefs.length >= 6 && prefs.length <= 64) {
      elements.lengthSlider.value = String(prefs.length);
      elements.lengthValue.textContent = String(prefs.length);
    }
    if (typeof prefs.uppercase === "boolean") elements.optUppercase.checked = prefs.uppercase;
    if (typeof prefs.lowercase === "boolean") elements.optLowercase.checked = prefs.lowercase;
    if (typeof prefs.numbers === "boolean") elements.optNumbers.checked = prefs.numbers;
    if (typeof prefs.symbols === "boolean") elements.optSymbols.checked = prefs.symbols;
    if (typeof prefs.excludeAmbiguous === "boolean") {
      elements.optExcludeAmbiguous.checked = prefs.excludeAmbiguous;
    }

    // Ensure at least one character set remains enabled
    if (setCheckboxes.every((item) => !item.el.checked)) {
      elements.optLowercase.checked = true;
    }
  } catch {
    // Ignore malformed stored preferences
  }
}

let copyTimer = null;

async function copyPassword() {
  const value = elements.passwordOutput.value;
  if (!value) return;

  try {
    await navigator.clipboard.writeText(value);
  } catch {
    elements.passwordOutput.select();
    document.execCommand("copy");
  }

  elements.copyBtn.classList.add("copied");
  elements.copyLabel.textContent = "¡Copiada!";
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    elements.copyBtn.classList.remove("copied");
    elements.copyLabel.textContent = "Copiar";
  }, 1500);
}

// Event listeners
elements.lengthSlider.addEventListener("input", () => {
  elements.lengthValue.textContent = elements.lengthSlider.value;
  savePrefs();
  generatePassword();
});

for (const { el } of setCheckboxes) {
  el.addEventListener("change", () => {
    const checkedCount = setCheckboxes.filter((item) => item.el.checked).length;
    if (checkedCount === 0) {
      el.checked = true;
      return;
    }
    savePrefs();
    generatePassword();
  });
}

elements.optExcludeAmbiguous.addEventListener("change", () => {
  savePrefs();
  generatePassword();
});

elements.refreshBtn.addEventListener("click", generatePassword);
elements.generateBtn.addEventListener("click", generatePassword);
elements.copyBtn.addEventListener("click", copyPassword);

// Initialize
loadPrefs();
generatePassword();
