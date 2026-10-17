import { cy } from "./graph.js";

const edgeInput = document.querySelector("#edge-input");
const lineNumbers = document.querySelector("#line-numbers");
const edgeCount = document.querySelector("#edge-count");
const resultOutput = document.querySelector("#resultOutput");

// Hiển thị số dòng và đếm các dòng có đúng hai đỉnh.
export function updateLineNumbers() {
  const lines = edgeInput.value.split("\n");
  const lineNumberLabels = [];
  let validEdgeCount = 0;

  for (let index = 0; index < lines.length; index++) {
    lineNumberLabels.push(index + 1);

    if (/^\S+\s+\S+$/.test(lines[index].trim())) {
      validEdgeCount++;
    }
  }

  lineNumbers.textContent = lineNumberLabels.join("\n");
  edgeCount.textContent = `Số cung: ${validEdgeCount}`;
}

// Xóa dòng trống thừa khi người dùng rời khỏi ô nhập, giữ nguyên các cạnh đã gõ.
export function cleanEdgeInput() {
  const lines = edgeInput.value.split(/\r?\n/);
  const nonEmptyLines = [];

  for (const line of lines) {
    const trimmedLine = line.trim();

    if (trimmedLine) {
      nonEmptyLines.push(trimmedLine);
    }
  }

  edgeInput.value = nonEmptyLines.join("\n");
  updateLineNumbers();
}

// Xóa dòng trống thừa khi người dùng rời khỏi ô nhập, giữ nguyên các cạnh đã gõ.
export function cleanEdgeInput() {
  const lines = edgeInput.value.split(/\r?\n/);
  const nonEmptyLines = [];

  for (const line of lines) {
    const trimmedLine = line.trim();

    if (trimmedLine) {
      nonEmptyLines.push(trimmedLine);
    }
  }

  edgeInput.value = nonEmptyLines.join("\n");
  updateLineNumbers();
}

// Chạy thuật toán và hiện các thành phần liên thông cùng lời giải Euler.
export function displayResult() {
  const vertices = cy.nodes().map((node) => ({ id: node.id() }));
  const edges = cy.edges().map((edge) => ({
    id: edge.id(),
    from: edge.data("source"),
    to: edge.data("target"),
  }));
  const solution = window.solveGraph({ vertices, edges });
  const componentLines = [];

  for (let index = 0; index < solution.components.length; index++) {
    const component = solution.components[index];
    componentLines.push(`  ${index + 1}. {${component.join(", ")}}`);
  }

  if (componentLines.length === 0) {
    componentLines.push("  (không có đỉnh)");
  }

  const euler = solution.euler;
  let eulerDetails;

  if (euler.success) {
    const pathType = euler.type === "cycle" ? "Chu trình Euler" : "Đường đi Euler";
    eulerDetails = `${pathType}: ${euler.trail.join(" → ")}`;
  } else {
    eulerDetails = `Không có đường đi/chu trình Euler. ${euler.reason}`;
  }

  resultOutput.textContent =
    `Số thành phần liên thông: ${solution.connectedComponents}\n` +
    `Các thành phần (đỉnh cô lập tính riêng):\n${componentLines.join("\n")}\n\n` +
    eulerDetails;

  cy.edges().removeClass("euler");
}

export function showMessage(message) {
  resultOutput.textContent = message;
}
