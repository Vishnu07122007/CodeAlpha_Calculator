(function () {
  const historyEl = document.getElementById('history');
  const currentEl = document.getElementById('current');
  const keysEl = document.querySelector('.keys');
  const themeToggleBtn = document.getElementById('themeToggle');

  let current = '0';
  let operand = null; 
  let operator = null;
  let justEvaluated = false;

  const MAX_LEN = 16;

  function formatNumberString(numStr) {
    if (numStr === 'Error') return numStr;
    const n = Number(numStr);
    if (!isFinite(n)) return 'Error';
    const asStr = n.toLocaleString(undefined, { maximumFractionDigits: 12 });
    return asStr.length > 18 ? n.toExponential(8) : asStr;
  }

  function formatTypedString(str) {
    if (str === 'Error') return str;
    const negative = str.startsWith('-');
    const raw = negative ? str.slice(1) : str;
    const hasDot = raw.includes('.');
    const [intRaw] = raw.split('.');
    let intPart = intRaw.replace(/^0+(?=\d)/, '');
    if (intPart === '') intPart = '0';
    const intNum = Number(intPart);
    const intFormatted = isNaN(intNum)
      ? intPart
      : intNum.toLocaleString(undefined, { maximumFractionDigits: 0 });
    let out = (negative ? '-' : '') + intFormatted;
    if (hasDot) {
      const frac = raw.slice(raw.indexOf('.') + 1);
      out += '.' + frac;
    }
    return out;
  }

  function updateDisplay() {
    const toShow = justEvaluated ? formatNumberString(current) : formatTypedString(current);
    currentEl.textContent = toShow;
    const hist = operand !== null && operator ? `${formatNumberString(String(operand))} ${displayOp(operator)}` : '';
    historyEl.textContent = hist;
  }

  function displayOp(op) {
    return op === '*' ? '×' : op === '/' ? '÷' : op;
  }

  function clearAll() {
    current = '0';
    operand = null;
    operator = null;
    justEvaluated = false;
    updateDisplay();
  }

  function backspace() {
    if (current === 'Error') {
      current = '0';
      updateDisplay();
      return;
    }
    if (justEvaluated) {
      justEvaluated = false;
    }
    if (current.length <= 1 || (current.length === 2 && current.startsWith('-'))) {
      current = '0';
    } else {
      current = current.slice(0, -1);
    }
    updateDisplay();
  }

  function inputDigit(d) {
    if (current === 'Error' || justEvaluated) { current = '0'; justEvaluated = false; }
    if (current.replace('-', '').length >= MAX_LEN) return; // length cap

    if (current === '0') {
      current = d;
    } else if (current === '-0') {
      current = '-' + d;
    } else {
      current += d;
    }
    updateDisplay();
  }

  function inputDot() {
    if (current === 'Error' || justEvaluated) { current = '0'; justEvaluated = false; }
    if (!current.includes('.')) {
      current += '.';
      updateDisplay();
    }
  }

  function setOperator(op) {
    if (operator && operand !== null && !justEvaluated) {
      const res = compute(operand, operator, Number(current));
      operand = res;
      current = '0';
    } else {
      operand = Number(current);
      current = '0';
    }
    operator = op;
    justEvaluated = false;
    updateDisplay();
  }

  function equals() {
    if (operator && operand !== null) {
      const res = compute(operand, operator, Number(current));
      current = String(res);
      operand = null;
      operator = null;
      justEvaluated = true;
      updateDisplay();
    }
  }

  function compute(a, op, b) {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '*') return a * b;
    if (op === '/') return b === 0 ? 'Error' : a / b;
    if (op === '%') return a % b;
    return b;
  }

  function handleAction(action) {
    switch (action) {
      case 'clear':
        clearAll();
        break;
      case 'backspace':
        backspace();
        break;
      case 'equals':
        equals();
        break;
      default:
        break;
    }
  }

  function handleValue(value) {
    if (/^\d$/.test(value)) return inputDigit(value);
    if (value === '.') return inputDot();
    if ('+-*/%'.includes(value)) return setOperator(value);
  }

  keysEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const value = btn.getAttribute('data-value');
    const action = btn.getAttribute('data-action');
    if (action) handleAction(action);
    else if (value) handleValue(value);
  });

  window.addEventListener('keydown', (e) => {
    const { key } = e;
    if (/^\d$/.test(key)) return handleValue(key);
    if (key === '.') return handleValue('.');
    if (key === '+' || key === '-' || key === '*' || key === '/' || key === '%') return handleValue(key);
    if (key === 'Enter' || key === '=') { e.preventDefault(); return handleAction('equals'); }
    if (key === 'Backspace') return handleAction('backspace');
    if (key === 'Escape' || key === 'Delete') return handleAction('clear');
  });

  
  updateDisplay();

  const root = document.documentElement;
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  function getStoredTheme() { return localStorage.getItem('theme'); }
  function setStoredTheme(v) { try { localStorage.setItem('theme', v); } catch(_) {} }
  function applyTheme(theme) {
    if (theme) {
      root.setAttribute('data-theme', theme);
    } else {
      root.removeAttribute('data-theme');
    }
    const isDark = (theme ? theme === 'dark' : prefersDark);
    // Update toggle text/icon
    const textEl = themeToggleBtn?.querySelector('.theme-toggle__text');
    const iconEl = themeToggleBtn?.querySelector('span[aria-hidden="true"]');
    if (textEl) textEl.textContent = isDark ? 'Dark' : 'Light';
    if (iconEl) iconEl.textContent = isDark ? '🌙' : '☀️';
    themeToggleBtn?.setAttribute('aria-pressed', String(isDark));
  }
  function initTheme() {
    const saved = getStoredTheme();
    applyTheme(saved);
  }
  initTheme();

  themeToggleBtn?.addEventListener('click', () => {
    const currentThemeAttr = root.getAttribute('data-theme');
    let next;
    if (currentThemeAttr) {
      next = currentThemeAttr === 'dark' ? 'light' : 'dark';
    } else {
      next = prefersDark ? 'light' : 'dark';
    }
    root.setAttribute('data-theme', next);
    setStoredTheme(next);
    applyTheme(next);
  });
})();
