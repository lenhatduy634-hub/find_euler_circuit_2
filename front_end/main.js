const $ = (selector) => document.querySelector(selector);
const edgeInput = $("#edge-input");
const lineNumbers = $("#line-numbers");
const edgeCount = $("#edge-count");
const canvasElement = $("#graphCanvas");
const resultOutput = $("#resultOutput");
let sourceNode = null;
let pendingEditor = null;
let edgeSequence = 1;

const cy = cytoscape({
  container: canvasElement,
  style: [
    { selector: "node", style: { "background-color": "#9ecbef", "border-width": 2, "border-color": "#0055aa", label: "data(label)", "text-valign": "center", "text-halign": "center", color: "#000", "font-size": 14, width: 40, height: 40 } },
    { selector: "node.pending", style: { label: "", "border-style": "dashed", "background-color": "#eaf5ff" } },
    { selector: "node:selected", style: { "border-color": "#ff9800", "border-width": 4 } },
    { selector: "edge", style: { width: 2, "line-color": "#366b91", "curve-style": "bezier", "target-arrow-shape": "none" } },
    { selector: "edge.euler", style: { "line-color": "#e53935", width: 5 } },
  ],
  elements: [],
  minZoom: 0.35,
  maxZoom: 2.5,
  wheelSensitivity: 0.2,
});

function updateLineNumbers() {
  const lines = edgeInput.value.split("\n");
  lineNumbers.textContent = lines.map((_, index) => index + 1).join("\n");
  edgeCount.textContent = `Số cung: ${lines.filter((line) => /^\S+\s+\S+$/.test(line.trim())).length}`;
}

function graphFromCanvas() {
  return {
    vertices: cy.nodes().map((node) => ({ id: node.id() })),
    edges: cy.edges().map((edge) => ({ id: edge.id(), from: edge.data("source"), to: edge.data("target") })),
  };
}

function uniqueEdgeId() {
  let id;
  do id = `__edge_${edgeSequence++}`; while (cy.getElementById(id).length);
  return id;
}

function finishNodeEditor(commit = true) {
  if (!pendingEditor) return;
  const { input, node } = pendingEditor;
  const label = input.value.trim();
  pendingEditor = null;
  input.remove();
  if (!commit || !label) {
    node.remove();
    return;
  }
  if (cy.nodes().some((other) => other.id() === label && other.id() !== node.id())) {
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

function positionNodeEditor() {
  if (!pendingEditor) return;
  const { input, node } = pendingEditor;
  const position = node.renderedPosition();
  input.style.left = `${position.x}px`;
  input.style.top = `${position.y}px`;
}

function startNodeEditor(position) {
  if (pendingEditor) finishNodeEditor(true);
  const node = cy.add({ data: { id: `__pending_${Date.now()}_${Math.random()}`, label: "" }, position, classes: "pending", selectable: false });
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
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); finishNodeEditor(true); }
    if (event.key === "Escape") { event.preventDefault(); finishNodeEditor(false); }
  });
  input.addEventListener("blur", () => finishNodeEditor(true), { once: true });
}

function graphToEdgeText() {
  return cy.edges().map((edge) => `${edge.data("source")} ${edge.data("target")}`).join("\n");
}

function edgeKey(from, to) {
  return JSON.stringify([from, to].sort());
}

function applyEdgeText() {
  finishNodeEditor(true);
  const lines = edgeInput.value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const parsed = [];
  const labels = new Set();
  for (let index = 0; index < lines.length; index++) {
    const parts = lines[index].split(/\s+/);
    if (parts.length !== 2) {
      alert(`Dòng ${index + 1} không hợp lệ. Mỗi dòng cần đúng hai đỉnh, ví dụ: A B.`);
      return;
    }
    const [from, to] = parts;
    labels.add(from); labels.add(to);
    parsed.push({ from, to });
  }
  const existingNodes = new Map(cy.nodes().map((node) => [node.id(), node]));
  const existingEdges = new Map();
  cy.edges().forEach((edge) => {
    const key = edgeKey(edge.data("source"), edge.data("target"));
    if (!existingEdges.has(key)) existingEdges.set(key, []);
    existingEdges.get(key).push(edge);
  });
  const center = cy.extent();
  const centerX = (center.x1 + center.x2) / 2;
  const centerY = (center.y1 + center.y2) / 2;
  const newLabels = [...labels].filter((label) => !existingNodes.has(label));
  const reservedIds = new Set(labels);
  cy.batch(() => {
    cy.nodes().filter((node) => !labels.has(node.id())).remove();
    if (sourceNode && !labels.has(sourceNode.id())) sourceNode = null;
    newLabels.forEach((id, index) => {
      const ring = Math.floor(index / 8) + 1;
      const angle = (index % 8) * (Math.PI / 4);
      cy.add({
        data: { id, label: id },
        position: { x: centerX + Math.cos(angle) * 75 * ring, y: centerY + Math.sin(angle) * 75 * ring },
      });
    });

    const needed = new Map();
    parsed.forEach(({ from, to }) => {
      const key = edgeKey(from, to);
      const count = (needed.get(key) || 0) + 1;
      needed.set(key, count);
      const available = existingEdges.get(key) || [];
      if (count <= available.length) return;
      let id;
      do id = uniqueEdgeId(); while (reservedIds.has(id));
      reservedIds.add(id);
      cy.add({ data: { id, source: from, target: to } });
    });
    existingEdges.forEach((edges, key) => {
      const keepCount = needed.get(key) || 0;
      edges.slice(keepCount).forEach((edge) => edge.remove());
    });
  });
  edgeInput.value = graphToEdgeText();
  updateLineNumbers();
  resultOutput.textContent = "Đồ thị đã được cập nhật. Bấm “Chạy” để phân tích.";
}

function displayResult() {
  finishNodeEditor(true);
  const solution = solveGraph(graphFromCanvas());
  const components = solution.components.map((component, index) => `  ${index + 1}. {${component.join(", ")}}`).join("\n") || "  (không có đỉnh)";
  const euler = solution.euler;
  const details = euler.success
    ? `${euler.type === "cycle" ? "Chu trình Euler" : "Đường đi Euler"}: ${euler.trail.join(" → ")}`
    : `Không có đường đi/chu trình Euler. ${euler.reason}`;
  resultOutput.textContent = `Số thành phần liên thông: ${solution.connectedComponents}\nCác thành phần (đỉnh cô lập tính riêng):\n${components}\n\n${details}`;
  cy.edges().removeClass("euler");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function saveJson() {
  finishNodeEditor(true);
  const graph = {
    version: 1,
    vertices: cy.nodes().map((node) => ({ id: node.id(), label: node.data("label"), position: node.position() })),
    edges: cy.edges().map((edge) => ({ id: edge.id(), source: edge.data("source"), target: edge.data("target") })),
  };
  downloadBlob(new Blob([JSON.stringify(graph, null, 2)], { type: "application/json" }), "do-thi.json");
}

function openJsonFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!Array.isArray(data.vertices) || !Array.isArray(data.edges)) throw new Error("Tệp cần có danh sách vertices và edges.");
      const ids = new Set();
      const vertices = data.vertices.map((vertex) => {
        const id = String(vertex.id ?? "").trim();
        if (!id || ids.has(id)) throw new Error("ID đỉnh bị trống hoặc trùng.");
        ids.add(id);
        return { data: { id, label: String(vertex.label ?? id) }, position: vertex.position && Number.isFinite(vertex.position.x) && Number.isFinite(vertex.position.y) ? vertex.position : undefined };
      });
      const edgeIds = new Set();
      const edges = data.edges.map((edge, index) => {
        const id = String(edge.id ?? `e${index + 1}`);
        const source = String(edge.source ?? edge.from ?? "");
        const target = String(edge.target ?? edge.to ?? "");
        if (!ids.has(source) || !ids.has(target) || edgeIds.has(id)) throw new Error("Cạnh có ID trùng hoặc đầu mút không tồn tại.");
        edgeIds.add(id);
        return { data: { id, source, target } };
      });
      finishNodeEditor(false);
      cy.elements().remove(); cy.add([...vertices, ...edges]);
      if (vertices.some((vertex) => !vertex.position)) cy.layout({ name: "cose", animate: true, padding: 35 }).run();
      edgeInput.value = graphToEdgeText(); updateLineNumbers();
      resultOutput.textContent = "Đã mở đồ thị từ JSON.";
    } catch (error) { alert(`Không thể mở JSON: ${error.message}`); }
  };
  reader.readAsText(file);
}

function exportPng() {
  finishNodeEditor(true);
  const dataUrl = cy.png({ full: true, scale: 2, bg: "#ffffff" });
  const link = document.createElement("a"); link.href = dataUrl; link.download = "do-thi.png"; link.click();
}

function exportJpg() {
  finishNodeEditor(true);
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement("canvas"); canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext("2d"); context.fillStyle = "#ffffff"; context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(image, 0, 0);
    canvas.toBlob((blob) => blob && downloadBlob(blob, "do-thi.jpg"), "image/jpeg", 0.92);
  };
  image.src = cy.png({ full: true, scale: 2, bg: "#ffffff" });
}

$("#hamburgerBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
edgeInput.addEventListener("input", updateLineNumbers);
edgeInput.addEventListener("scroll", () => { lineNumbers.scrollTop = edgeInput.scrollTop; });
$("#applyEdgesBtn").addEventListener("click", applyEdgeText);
$("#runEulerBtn").addEventListener("click", displayResult);
$("#resetGraphBtn").addEventListener("click", () => {
  finishNodeEditor(false); cy.elements().remove(); sourceNode = null; edgeInput.value = ""; updateLineNumbers();
  resultOutput.textContent = "Đồ thị đã được làm mới. Bấm “Chạy” để xem kết quả.";
});
$("#saveOptionsBtn").addEventListener("click", (event) => {
  const options = $("#saveOptions");
  options.hidden = !options.hidden;
  event.currentTarget.setAttribute("aria-expanded", String(!options.hidden));
});
$("#saveJsonBtn").addEventListener("click", saveJson);
$("#exportPngBtn").addEventListener("click", exportPng);
$("#exportJpgBtn").addEventListener("click", exportJpg);
$("#openJsonBtn").addEventListener("click", () => $("#openJsonInput").click());
$("#openJsonInput").addEventListener("change", (event) => { if (event.target.files[0]) openJsonFile(event.target.files[0]); event.target.value = ""; });
$("#edgeFileInput").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (file) { edgeInput.value = await file.text(); updateLineNumbers(); applyEdgeText(); }
  event.target.value = "";
});

cy.on("dbltap", (event) => {
  if (event.target === cy) { startNodeEditor(event.position); return; }
  if (event.target.isNode() || event.target.isEdge()) {
    const element = event.target;
    if (element.hasClass("pending")) return;
    if (confirm(`Xóa ${element.isNode() ? "đỉnh" : "cạnh"} “${element.isNode() ? element.id() : ""}”?`)) {
      if (element === sourceNode || (sourceNode && element.isNode() && sourceNode.id() === element.id())) sourceNode = null;
      element.remove(); edgeInput.value = graphToEdgeText(); updateLineNumbers();
    }
  }
});

cy.on("tap", "node", (event) => {
  if (pendingEditor || event.target.hasClass("pending")) return;
  const node = event.target;
  if (!sourceNode) { sourceNode = node; node.select(); return; }
  const edge = { data: { id: uniqueEdgeId(), source: sourceNode.id(), target: node.id() } };
  cy.add(edge);
  sourceNode.unselect(); sourceNode = null;
  edgeInput.value = graphToEdgeText(); updateLineNumbers();
});

cy.on("tap", (event) => {
  if (event.target === cy && pendingEditor) finishNodeEditor(true);
  if (event.target === cy && sourceNode) { sourceNode.unselect(); sourceNode = null; }
});
cy.on("zoom pan resize", positionNodeEditor);
cy.on("drag dragfree", "node", (event) => {
  const node = event.target;
  if (node.hasClass("pending")) return;
  const point = node.renderedPosition();
  const padding = 24;
  const maxX = Math.max(padding, cy.width() - padding);
  const maxY = Math.max(padding, cy.height() - padding);
  node.renderedPosition({
    x: Math.min(maxX, Math.max(padding, point.x)),
    y: Math.min(maxY, Math.max(padding, point.y)),
  });
});
updateLineNumbers();
