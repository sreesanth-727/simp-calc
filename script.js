// --- DOM Elements ---
const currentDisplay = document.getElementById('calc-current-display');
const historyDisplay = document.getElementById('calc-history-display');
const themeToggleBtn = document.getElementById('theme-toggle');
const historyList = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history-btn');

// --- Calculator State Variables ---
let currentInput = '0';
let previousInput = '';
let activeOperator = '';
let shouldResetScreen = false;
let calculationsHistory = [];

// --- Theme Management ---
// Initialize theme on load
const savedTheme = localStorage.getItem('calc-theme') || 'dark';
document.body.className = savedTheme === 'dark' ? 'dark-theme' : 'light-theme';

themeToggleBtn.addEventListener('click', () => {
  if (document.body.classList.contains('dark-theme')) {
    document.body.className = 'light-theme';
    localStorage.setItem('calc-theme', 'light');
  } else {
    document.body.className = 'dark-theme';
    localStorage.setItem('calc-theme', 'dark');
  }
});

// Load history items from localStorage on startup
try {
  const savedHistory = localStorage.getItem('calc-history');
  if (savedHistory) {
    calculationsHistory = JSON.parse(savedHistory);
    updateHistoryTape();
  }
} catch (e) {
  console.error("Error loading history from localStorage:", e);
}

// --- Calculator Logic Engines ---

// Update Screen Displays
function updateScreen() {
  currentDisplay.textContent = formatDisplayNumber(currentInput);
  
  if (activeOperator && previousInput !== '') {
    const displayOp = activeOperator === '*' ? '×' : activeOperator === '/' ? '÷' : activeOperator;
    historyDisplay.textContent = `${formatDisplayNumber(previousInput)} ${displayOp}`;
  } else {
    historyDisplay.textContent = '';
  }
}

// Format number representation for display (add thousand separators, keep scientific for long figures)
function formatDisplayNumber(numStr) {
  if (numStr === 'Error' || numStr === 'NaN' || numStr === 'Infinity') return numStr;
  
  // Split into integer and decimal parts
  const parts = numStr.split('.');
  let integerPart = parts[0];
  const decimalPart = parts[1];

  // Add commas to integer part
  const numericVal = parseFloat(integerPart);
  if (!isNaN(numericVal)) {
    integerPart = numericVal.toLocaleString('en-US', { maximumFractionDigits: 0 });
  }

  // Handle decimal dot trailing
  if (decimalPart !== undefined) {
    return `${integerPart}.${decimalPart}`;
  }
  return integerPart;
}

// Add Number / Decimal digit
function appendNumber(num) {
  if (currentInput === '0' || shouldResetScreen) {
    if (num === '.') {
      currentInput = '0.';
    } else {
      currentInput = num;
    }
    shouldResetScreen = false;
  } else {
    if (num === '.' && currentInput.includes('.')) return; // Prevent double decimals
    
    // Prevent overly long numbers on display
    if (currentInput.replace('.', '').length >= 12) return;
    
    currentInput += num;
  }
  updateScreen();
}

// Set active mathematical operator
function chooseOperator(op) {
  if (currentInput === 'Error') return;

  if (activeOperator && !shouldResetScreen) {
    calculate();
  }
  
  previousInput = currentInput;
  activeOperator = op;
  shouldResetScreen = true;
  updateScreen();
}

// Perform core calculation logic
function calculate() {
  if (!activeOperator || previousInput === '') return;
  
  const prev = parseFloat(previousInput);
  const current = parseFloat(currentInput);
  
  if (isNaN(prev) || isNaN(current)) return;
  
  let result = 0;
  
  switch (activeOperator) {
    case '+':
      result = prev + current;
      break;
    case '-':
      result = prev - current;
      break;
    case '*':
      result = prev * current;
      break;
    case '/':
      if (current === 0) {
        currentInput = 'Error';
        activeOperator = '';
        previousInput = '';
        shouldResetScreen = true;
        updateScreen();
        return;
      }
      result = prev / current;
      break;
    default:
      return;
  }
  
  // Format long float answers to avoid precision overflow
  const rawResult = result.toString();
  if (rawResult.includes('.') && rawResult.split('.')[1].length > 8) {
    result = parseFloat(result.toFixed(8));
  }
  
  // Record calculation in history tape list
  const exprOp = activeOperator === '*' ? '×' : activeOperator === '/' ? '÷' : activeOperator;
  saveHistoryItem(`${formatDisplayNumber(previousInput)} ${exprOp} ${formatDisplayNumber(currentInput)}`, result.toString());

  currentInput = result.toString();
  activeOperator = '';
  previousInput = '';
  shouldResetScreen = true;
  updateScreen();
}

// Clear display & resets calculator memory
function clearAll() {
  currentInput = '0';
  previousInput = '';
  activeOperator = '';
  shouldResetScreen = false;
  updateScreen();
}

// Deletes the last character typed
function handleBackspace() {
  if (shouldResetScreen || currentInput === 'Error') return;
  
  if (currentInput.length > 1) {
    currentInput = currentInput.slice(0, -1);
  } else {
    currentInput = '0';
  }
  updateScreen();
}

// Computes percentage
function handlePercent() {
  if (currentInput === 'Error') return;
  const val = parseFloat(currentInput);
  if (!isNaN(val)) {
    currentInput = (val / 100).toString();
    updateScreen();
  }
}

// Negates value (toggles +/-)
function handleNegate() {
  if (currentInput === 'Error' || currentInput === '0') return;
  if (currentInput.startsWith('-')) {
    currentInput = currentInput.substring(1);
  } else {
    currentInput = '-' + currentInput;
  }
  updateScreen();
}

// --- History Tape Actions ---

// Save item to history
function saveHistoryItem(expression, result) {
  const newItem = { expression, result, id: Date.now() };
  calculationsHistory.unshift(newItem); // Add to the top of list
  
  // Limit list to last 20 calculations
  if (calculationsHistory.length > 20) {
    calculationsHistory.pop();
  }
  
  // Persist list
  localStorage.setItem('calc-history', JSON.stringify(calculationsHistory));
  updateHistoryTape();
}

// Update DOM History display panel
function updateHistoryTape() {
  if (calculationsHistory.length === 0) {
    historyList.innerHTML = '<p class="empty-msg">No calculations yet</p>';
    return;
  }
  
  historyList.innerHTML = '';
  calculationsHistory.forEach(item => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `
      <span class="history-expr">${item.expression} =</span>
      <span class="history-res">${formatDisplayNumber(item.result)}</span>
    `;
    
    // Load result back onto screen if user clicks a history card item
    div.addEventListener('click', () => {
      currentInput = item.result;
      activeOperator = '';
      previousInput = '';
      shouldResetScreen = true;
      updateScreen();
    });
    
    historyList.appendChild(div);
  });
}

// Clear calculations history
clearHistoryBtn.addEventListener('click', () => {
  calculationsHistory = [];
  localStorage.removeItem('calc-history');
  updateHistoryTape();
});

// --- Event Listeners Mapping ---

// Buttons click event
document.querySelector('.calc-buttons').addEventListener('click', (e) => {
  const target = e.target;
  if (!target.classList.contains('btn')) return;
  
  const val = target.getAttribute('data-value');
  const action = target.getAttribute('data-action');
  
  if (action) {
    switch (action) {
      case 'operator':
        chooseOperator(val);
        break;
      case 'clear':
        clearAll();
        break;
      case 'backspace':
        handleBackspace();
        break;
      case 'percent':
        handlePercent();
        break;
      case 'negate':
        handleNegate();
        break;
      case 'equals':
        calculate();
        break;
    }
  } else if (val) {
    appendNumber(val);
  }
});

// Keyboards bindings event
document.addEventListener('keydown', (e) => {
  const key = e.key;
  
  // Number inputs
  if (/[0-9.]/.test(key)) {
    e.preventDefault();
    appendNumber(key);
  }
  // Math operators
  else if (['+', '-', '*', '/'].includes(key)) {
    e.preventDefault();
    chooseOperator(key);
  }
  // Equals trigger
  else if (key === 'Enter' || key === '=') {
    e.preventDefault();
    calculate();
  }
  // Clear trigger
  else if (key === 'Escape') {
    e.preventDefault();
    clearAll();
  }
  // Backspace delete trigger
  else if (key === 'Backspace') {
    e.preventDefault();
    handleBackspace();
  }
  // Percent trigger
  else if (key === '%') {
    e.preventDefault();
    handlePercent();
  }
});
