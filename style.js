const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const themeToggle = document.getElementById("themeToggle");
const buttons = document.querySelectorAll(".btn");

let expression = "";
let justEvaluated = false;
let hasError = false;

const OPERATORS = ["+", "−", "×", "÷"];

function updateDisplay() {
  if (hasError) {
    expressionEl.textContent = "";
    resultEl.textContent = "Error";
    resultEl.style.fontSize = "2.35rem";
    return;
  }

  if (expression === "") {
    expressionEl.textContent = "";
    resultEl.textContent = "0";
    resultEl.style.fontSize = "2.35rem";
    return;
  }

  expressionEl.textContent = justEvaluated ? `${expression} =` : expression;

  // Show current number being typed, or result if evaluated
  if (justEvaluated) {
    resultEl.textContent = expression;
  } else {
    const lastNumber = getLastNumber(expression);
    resultEl.textContent = lastNumber === "" ? "0" : lastNumber;
  }

  // Auto-scale font for long values
  const len = resultEl.textContent.length;
  if (len > 12) {
    resultEl.style.fontSize = "1.6rem";
  } else if (len > 9) {
    resultEl.style.fontSize = "2rem";
  } else {
    resultEl.style.fontSize = "2.35rem";
  }
}

function getLastNumber(expr) {
  const parts = expr.split(/[+−×÷]/);
  return parts[parts.length - 1] || "";
}

function appendNumber(num) {
  if (hasError) resetState();

  if (justEvaluated) {
    expression = "";
    justEvaluated = false;
  }

  const lastNumber = getLastNumber(expression);

  // Prevent leading zeros like "05"
  if (lastNumber === "0" && num !== ".") {
    if (num === "0") return;
    expression = expression.slice(0, -1) + num;
    updateDisplay();
    return;
  }

  if (num === "." && lastNumber.includes(".")) return;

  if (num === "." && lastNumber === "") {
    expression += "0.";
  } else {
    expression += num;
  }

  updateDisplay();
}

function appendOperator(op) {
  if (hasError) resetState();

  // Replace existing operator at the end
  if (OPERATORS.includes(expression.slice(-1))) {
    expression = expression.slice(0, -1) + op;
    updateDisplay();
    return;
  }

  if (expression === "") {
    if (op === "−") {
      expression = "−";
      updateDisplay();
    }
    return;
  }

  expression += op;
  justEvaluated = false;
  updateDisplay();
}

function appendPercent() {
  if (hasError) resetState();

  const lastNumber = getLastNumber(expression);
  if (lastNumber === "") return;

  const num = parseFloat(lastNumber);
  if (Number.isNaN(num)) return;

  // Smart percentage:
  // Example: 200 + 10% -> 200 + 20
  // Example: 50% -> 0.5
  const match = expression.match(/^(.*?)([+−])(\d*\.?\d+)$/);
  let replacement;

  if (match) {
    const baseExpr = match[1].replace(/[+−×÷]$/, "");
    const operator = match[2];
    const baseVal = evaluateExpression(baseExpr);
    if (!Number.isNaN(baseVal)) {
      const percentVal = (baseVal * num) / 100;
      replacement = formatNumber(percentVal);
      expression = baseExpr + operator + replacement;
      justEvaluated = false;
      updateDisplay();
      return;
    }
  }

  replacement = formatNumber(num / 100);
  expression = expression.slice(0, -lastNumber.length) + replacement;
  justEvaluated = false;
  updateDisplay();
}

function deleteLast() {
  if (hasError) {
    resetState();
    return;
  }
  if (expression === "" || justEvaluated) {
    resetState();
    return;
  }
  expression = expression.slice(0, -1);
  updateDisplay();
}

function resetState() {
  expression = "";
  justEvaluated = false;
  hasError = false;
  updateDisplay();
}

function calculate() {
  if (hasError || expression === "") return;

  // Remove trailing operator if user presses "=" early
  const cleaned = expression.replace(/[+−×÷]+$/, "");
  if (cleaned === "") {
    resetState();
    return;
  }

  try {
    const value = evaluateExpression(cleaned);
    if (!Number.isFinite(value)) throw new Error("Math error");

    const formatted = formatNumber(value);
    const originalExpr = cleaned;
    expression = formatted;
    justEvaluated = true;

    expressionEl.textContent = `${originalExpr} =`;
    resultEl.textContent = formatted;
    const len = formatted.length;
    resultEl.style.fontSize = len > 12 ? "1.6rem" : len > 9 ? "2rem" : "2.35rem";
  } catch {
    hasError = true;
    updateDisplay();
  }
}

function formatNumber(num) {
  if (Number.isInteger(num)) return String(num);
  return String(parseFloat(num.toFixed(10)));
}

/* --- Safe Recursive Descent Math Parser (No eval / No new Function) --- */
function evaluateExpression(expr) {
  const normalized = expr
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-");

  const tokens = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i];

    if (ch === " ") {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      while (i < normalized.length && /[0-9.]/.test(normalized[i])) {
        numStr += normalized[i++];
      }
      const num = Number(numStr);
      if (Number.isNaN(num)) throw new Error("Invalid number");
      tokens.push({ type: "num", value: num });
    } else if (["+", "-", "*", "/"].includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
    } else {
      throw new Error("Invalid character");
    }
  }

  let pos = 0;

  function parseExpression() {
    let left = parseTerm();
    while (pos < tokens.length && (tokens[pos].value === "+" || tokens[pos].value === "-")) {
      const op = tokens[pos++].value;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm() {
    let left = parseFactor();
    while (pos < tokens.length && (tokens[pos].value === "*" || tokens[pos].value === "/")) {
      const op = tokens[pos++].value;
      const right = parseFactor();
      if (op === "/") {
        if (right === 0) throw new Error("Division by zero");
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseFactor() {
    if (pos >= tokens.length) throw new Error("Unexpected end");

    const token = tokens[pos];
    if (token.value === "-" || token.value === "+") {
      pos++;
      const val = parseFactor();
      return token.value === "-" ? -val : val;
    }

    if (token.type === "num") {
      pos++;
      return token.value;
    }

    throw new Error("Unexpected token");
  }

  const result = parseExpression();
  if (pos !== tokens.length) throw new Error("Invalid expression");
  return result;
}

/* --- Event Listeners --- */
buttons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const action = btn.dataset.action;
    const value = btn.dataset.value;

    if (action === "clear") resetState();
    else if (action === "delete") deleteLast();
    else if (action === "equals") calculate();
    else if (value === "%") appendPercent();
    else if (OPERATORS.includes(value)) appendOperator(value);
    else if (value) appendNumber(value);
  });
});

/* --- Keyboard Support --- */
document.addEventListener("keydown", (e) => {
  const key = e.key;

  if (/^[0-9]$/.test(key)) {
    triggerButton(`[data-value="${key}"]`);
  } else if (key === ".") {
    triggerButton('[data-value="."]');
  } else if (key === "+") {
    triggerButton('[data-value="+"]');
  } else if (key === "-") {
    triggerButton('[data-value="−"]');
  } else if (key === "*" || key.toLowerCase() === "x") {
    e.preventDefault();
    triggerButton('[data-value="×"]');
  } else if (key === "/") {
    e.preventDefault();
    triggerButton('[data-value="÷"]');
  } else if (key === "%") {
    triggerButton('[data-value="%"]');
  } else if (key === "Enter" || key === "=") {
    e.preventDefault();
    triggerButton('[data-action="equals"]');
  } else if (key === "Backspace") {
    e.preventDefault();
    triggerButton('[data-action="delete"]');
  } else if (key === "Escape" || key === "Delete") {
    triggerButton('[data-action="clear"]');
  }
});

function triggerButton(selector) {
  const btn = document.querySelector(selector);
  if (!btn) return;
  btn.click();
  btn.classList.add("is-active");
  setTimeout(() => btn.classList.remove("is-active"), 100);
}

/* --- Theme Toggle --- */
themeToggle.addEventListener("click", () => {
  const html = document.documentElement;
  const isLight = html.getAttribute("data-theme") === "light";
  html.setAttribute("data-theme", isLight ? "dark" : "light");
  themeToggle.textContent = isLight ? "🌙" : "☀️";
});

updateDisplay();
