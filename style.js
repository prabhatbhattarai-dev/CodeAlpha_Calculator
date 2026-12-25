const resultEl = document.getElementById("result");
const historyEl = document.getElementById("history");
const buttons = document.querySelectorAll(".btn");

let expression = "";

function updateDisplay() {
  resultEl.textContent = expression || "0";
}

function appendValue(value) {
  const lastChar = expression.slice(-1);
  const operators = ["+", "-", "×", "÷", "%"];

  // Prevent multiple operators in a row
  if (operators.includes(value) && operators.includes(lastChar)) {
    expression = expression.slice(0, -1) + value;
    updateDisplay();
    return;
  }

  // Prevent starting with operator except minus
  if (expression === "" && operators.includes(value) && value !== "-") {
    return;
  }

  expression += value;
  updateDisplay();
}

function clearAll() {
  expression = "";
  historyEl.textContent = "";
  updateDisplay();
}

function deleteLast() {
  expression = expression.slice(0, -1);
  updateDisplay();
}

function calculate() {
  if (!expression) return;

  try {
    const safeExpression = expression
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/%/g, "/100");

    // Only allow numbers and operators
    if (!/^[0-9+\-*/().\s]+$/.test(safeExpression)) {
      throw new Error("Invalid expression");
    }

    const result = Function(`"use strict"; return (${safeExpression})`)();

    if (!isFinite(result)) {
      throw new Error("Math error");
    }

    historyEl.textContent = expression + " =";
    expression = String(Number(result.toFixed(10)));
    updateDisplay();
  } catch {
    resultEl.textContent = "Error";
    expression = "";
  }
}

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    const value = button.dataset.value;
    const action = button.dataset.action;

    if (action === "clear") clearAll();
    else if (action === "delete") deleteLast();
    else if (action === "equals") calculate();
    else if (value) appendValue(value);
  });
});

// Keyboard support (bonus)
document.addEventListener("keydown", (event) => {
  const key = event.key;

  if (/[0-9.]/.test(key)) appendValue(key);
  else if (key === "+" || key === "-") appendValue(key);
  else if (key === "*") appendValue("×");
  else if (key === "/") {
    event.preventDefault();
    appendValue("÷");
  } else if (key === "%") appendValue("%");
  else if (key === "Enter" || key === "=") {
    event.preventDefault();
    calculate();
  } else if (key === "Backspace") deleteLast();
  else if (key === "Escape") clearAll();
});
