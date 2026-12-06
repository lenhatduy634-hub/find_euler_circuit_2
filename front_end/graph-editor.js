import { cy } from "./graph.js";
import { updateLineNumbers } from "./graph-ui.js";

const canvasElement = document.querySelector("#graphCanvas");
const edgeInput = document.querySelector("#edge-input");

let sourceNode = null;
let pendingEditor = null;
let edgeSequence = 1;

// Tăng bộ đếm đến khi tìm được ID chưa được dùng trong đồ thị.
function makeUniqueEdgeId() {
  let id;

  do {
    id = `__edge_${edgeSequence}`;
    edgeSequence++;
  } while (cy.getElementById(id).length > 0);

  return id;
}

// Đóng ô nhập tên đỉnh; lưu đỉnh hợp lệ hoặc xóa đỉnh tạm.
export function finishNodeEditor(saveNode = true) {
  if (!pendingEditor) {
    return;
  }

  const input = pendingEditor.input;
  const node = pendingEditor.node;
  const label = input.value.trim();

  pendingEditor = null;
  input.remove();

  if (!saveNode || !label) {
    node.remove();
    return;
  }

  // Kiểm tra xem nhãn mới đã thuộc về một đỉnh khác chưa.
  const duplicateNode = cy.nodes().some((otherNode) => {
    return otherNode.id() === label && otherNode.id() !== node.id();
  });

  if (duplicateNode) {
    node.remove();
    alert(`Đã có đỉnh “${label}”. Hãy tạo đỉnh với số khác.`);
    return;
  }

  if (/\s/.test(label)) {
    node.remove();
    alert("Số đỉnh không được chứa khoảng trắng.");
    return;
  }

  const position = { ...node.position() };
  node.remove();
  cy.add({ data: { id: label, label }, position });
  edgeInput.value = graphToEdgeText();
  updateLineNumbers();
}

// Đặt ô nhập trùng với vị trí hiển thị của đỉnh tạm.
function positionNodeEditor() {
  if (!pendingEditor) {
    return;
  }

  const input = pendingEditor.input;
  const position = pendingEditor.node.renderedPosition();
  input.style.left = `${position.x}px`;
  input.style.top = `${position.y}px`;
}

// Tạo đỉnh tạm và mở ô nhập tại vị trí người dùng nhấp đúp.
function startNodeEditor(position) {
  if (pendingEditor) {
    finishNodeEditor(true);
  }

  const node = cy.add({
    data: { id: `__pending_${Date.now()}_${Math.random()}`, label: "" },
    position,
    classes: "pending",
    selectable: false,
  });

  const input = document.createElement("input");
  input.type = "text";
  input.inputMode = "numeric";
  input.className = "node-inline-input";
  input.setAttribute("aria-label", "Nhập số cho đỉnh mới");
  input.maxLength = 32;
  canvasElement.append(input);

  pendingEditor = { input, node };
  positionNodeEditor();
  input.focus();

  // Enter lưu đỉnh; Escape hủy thao tác nhập.
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      finishNodeEditor(true);
    }

    if (event.key === "Escape") {
      event.preventDefault();
      finishNodeEditor(false);
    }
  });

  // Lưu đỉnh khi người dùng rời khỏi ô nhập.
  input.addEventListener("blur", () => finishNodeEditor(true), { once: true });
}

// Chuyển các cạnh trên vùng vẽ thành văn bản, mỗi cạnh một dòng.
export function graphToEdgeText() {
  const lines = [];

  // Đọc hai đầu mút của từng cạnh và thêm thành một dòng.
  cy.edges().forEach((edge) => {
    const from = edge.data("source");
    const to = edge.data("target");
    lines.push(`${from} ${to}`);
  });

  return lines.join("\n");
}

// Tạo khóa giống nhau cho cạnh A-B và B-A vì đồ thị là vô hướng.
function makeEdgeKey(from, to) {
  const labels = [from, to].sort();
  return JSON.stringify(labels);
}

// Kiểm tra văn bản cạnh rồi cập nhật đỉnh và cạnh trên vùng vẽ.
export function applyEdgeText() {
  finishNodeEditor(true);

  const lines = edgeInput.value.split(/\r?\n/);
  const parsedEdges = [];
  const labels = new Set();

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();

    if (!line) {
      continue;
    }

    const parts = line.split(/\s+/);

    if (parts.length !== 2) {
      alert(
        `Dòng ${index + 1} không hợp lệ. Mỗi dòng cần đúng hai đỉnh, ví dụ: A B.`,
      );
      return false;
    }

    const from = parts[0];
    const to = parts[1];
    labels.add(from);
    labels.add(to);
    parsedEdges.push({ from, to });
  }

  const existingNodes = new Map();
  // Lập bản tra cứu ID đỉnh để tái sử dụng các đỉnh đang có.
  cy.nodes().forEach((node) => existingNodes.set(node.id(), node));

  const existingEdges = new Map();
  // Gom các cạnh theo cặp đầu mút để giữ lại cạnh có sẵn khi có thể.
  cy.edges().forEach((edge) => {
    const key = makeEdgeKey(edge.data("source"), edge.data("target"));

    if (!existingEdges.has(key)) {
      existingEdges.set(key, []);
    }

    existingEdges.get(key).push(edge);
  });

  const extent = cy.extent();
  const centerX = (extent.x1 + extent.x2) / 2;
  const centerY = (extent.y1 + extent.y2) / 2;
  const newLabels = [];

  // Chỉ lấy các nhãn chưa có trong đồ thị để tạo đỉnh mới.
  labels.forEach((label) => {
    if (!existingNodes.has(label)) {
      newLabels.push(label);
    }
  });

  const reservedIds = new Set(labels);

  // Gom nhiều thay đổi vào một lần cập nhật để vùng vẽ không nhấp nháy.
  cy.batch(() => {
    // Xóa các đỉnh không còn xuất hiện trong danh sách cạnh.
    cy.nodes()
      .filter((node) => !labels.has(node.id()))
      .remove();

    if (sourceNode && !labels.has(sourceNode.id())) {
      sourceNode = null;
    }

    for (let index = 0; index < newLabels.length; index++) {
      const id = newLabels[index];
      const ring = Math.floor(index / 8) + 1;
      const angle = (index % 8) * (Math.PI / 4);

      cy.add({
        data: { id, label: id },
        position: {
          x: centerX + Math.cos(angle) * 75 * ring,
          y: centerY + Math.sin(angle) * 75 * ring,
        },
      });
    }

    const neededEdges = new Map();

    // Đảm bảo mỗi cặp đỉnh có đúng số cạnh đã nhập.
    parsedEdges.forEach(({ from, to }) => {
      const key = makeEdgeKey(from, to);
      const count = (neededEdges.get(key) || 0) + 1;
      neededEdges.set(key, count);

      const availableEdges = existingEdges.get(key) || [];

      if (count <= availableEdges.length) {
        return;
      }

      let id = makeUniqueEdgeId();

      while (reservedIds.has(id)) {
        id = makeUniqueEdgeId();
      }

      reservedIds.add(id);
      cy.add({ data: { id, source: from, target: to } });
    });

    // Xóa các cạnh cũ dư ra sau khi đã thêm cạnh còn thiếu.
    existingEdges.forEach((edges, key) => {
      const keepCount = neededEdges.get(key) || 0;

      for (let index = keepCount; index < edges.length; index++) {
        edges[index].remove();
      }
    });
  });

  edgeInput.value = graphToEdgeText();
  updateLineNumbers();
  return true;
}

// Xóa đồ thị và làm rỗng ô nhập cạnh.
export function resetGraph() {
  finishNodeEditor(false);
  cy.elements().remove();
  sourceNode = null;
  edgeInput.value = "";
  updateLineNumbers();
}

// Gắn các thao tác nhấp, kéo và chọn đỉnh/cạnh vào vùng vẽ.
export function bindGraphEvents() {
  // Nhấp đúp vùng trống để thêm đỉnh; nhấp đúp phần tử để xóa nó.
  cy.on("dbltap", (event) => {
    if (event.target === cy) {
      startNodeEditor(event.position);
      return;
    }

    if (!event.target.isNode() && !event.target.isEdge()) {
      return;
    }

    const element = event.target;

    if (element.hasClass("pending")) {
      return;
    }

    const elementType = element.isNode() ? "đỉnh" : "cạnh";
    const elementName = element.isNode() ? ` “${element.id()}”` : "";

    if (!confirm(`Xóa ${elementType}${elementName}?`)) {
      return;
    }

    if (sourceNode && element.isNode() && sourceNode.id() === element.id()) {
      sourceNode = null;
    }

    element.remove();
    edgeInput.value = graphToEdgeText();
    updateLineNumbers();
  });

  // Hai lần nhấp đỉnh liên tiếp sẽ tạo cạnh nối giữa chúng.
  cy.on("tap", "node", (event) => {
    if (pendingEditor || event.target.hasClass("pending")) {
      return;
    }

    const node = event.target;

    if (!sourceNode) {
      sourceNode = node;
      node.select();
      return;
    }

    cy.add({
      data: {
        id: makeUniqueEdgeId(),
        source: sourceNode.id(),
        target: node.id(),
      },
    });

    sourceNode.unselect();
    sourceNode = null;
    edgeInput.value = graphToEdgeText();
    updateLineNumbers();
  });

  // Nhấp vùng trống để kết thúc nhập đỉnh hoặc bỏ chọn đỉnh đầu cạnh.
  cy.on("tap", (event) => {
    if (event.target === cy && pendingEditor) {
      finishNodeEditor(true);
    }

    if (event.target === cy && sourceNode) {
      sourceNode.unselect();
      sourceNode = null;
    }
  });

  cy.on("zoom pan resize", positionNodeEditor);
  // Giữ đỉnh trong vùng vẽ sau khi người dùng kéo nó.
  cy.on("drag dragfree", "node", (event) => {
    const node = event.target;

    if (node.hasClass("pending")) {
      return;
    }

    const point = node.renderedPosition();
    const padding = 24;
    const maxX = Math.max(padding, cy.width() - padding);
    const maxY = Math.max(padding, cy.height() - padding);

    node.renderedPosition({
      x: Math.min(maxX, Math.max(padding, point.x)),
      y: Math.min(maxY, Math.max(padding, point.y)),
    });
  });
}
