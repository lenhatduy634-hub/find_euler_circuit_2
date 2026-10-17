import { cy } from "./graph.js";
import { finishNodeEditor, graphToEdgeText } from "./graph-editor.js";
import { showMessage, updateLineNumbers } from "./graph-ui.js";

const edgeInput = document.querySelector("#edge-input");

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function saveJson() {
  finishNodeEditor(true);

  const graph = {
    version: 1,
    vertices: cy.nodes().map((node) => ({
      id: node.id(),
      label: node.data("label"),
      position: node.position(),
    })),
    edges: cy.edges().map((edge) => ({
      id: edge.id(),
      source: edge.data("source"),
      target: edge.data("target"),
    })),
  };

  const json = JSON.stringify(graph, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  downloadBlob(blob, "do-thi.json");
}

export function openJsonFile(file) {
  const reader = new FileReader();

  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);

      if (!Array.isArray(data.vertices) || !Array.isArray(data.edges)) {
        throw new Error("Tệp cần có danh sách vertices và edges.");
      }

      const vertexIds = new Set();
      const vertices = [];

      for (const vertex of data.vertices) {
        const id = String(vertex.id ?? "").trim();

        if (!id || vertexIds.has(id)) {
          throw new Error("ID đỉnh bị trống hoặc trùng.");
        }

        vertexIds.add(id);

        let position;
        if (
          vertex.position &&
          Number.isFinite(vertex.position.x) &&
          Number.isFinite(vertex.position.y)
        ) {
          position = vertex.position;
        }

        vertices.push({
          data: { id, label: String(vertex.label ?? id) },
          position,
        });
      }

      const edgeIds = new Set();
      const edges = [];

      for (let index = 0; index < data.edges.length; index++) {
        const edge = data.edges[index];
        const id = String(edge.id ?? `e${index + 1}`);
        const source = String(edge.source ?? edge.from ?? "");
        const target = String(edge.target ?? edge.to ?? "");

        if (!vertexIds.has(source) || !vertexIds.has(target) || edgeIds.has(id)) {
          throw new Error("Cạnh có ID trùng hoặc đầu mút không tồn tại.");
        }

        edgeIds.add(id);
        edges.push({ data: { id, source, target } });
      }

      finishNodeEditor(false);
      cy.elements().remove();
      cy.add([...vertices, ...edges]);

      const hasMissingPosition = vertices.some((vertex) => !vertex.position);
      if (hasMissingPosition) {
        cy.layout({ name: "cose", animate: true, padding: 35 }).run();
      }

      edgeInput.value = graphToEdgeText();
      updateLineNumbers();
      showMessage("Đã mở đồ thị từ JSON.");
    } catch (error) {
      alert(`Không thể mở JSON: ${error.message}`);
    }
  };

  reader.readAsText(file);
}

export function exportPng() {
  finishNodeEditor(true);

  const dataUrl = cy.png({ full: true, scale: 2, bg: "#ffffff" });
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = "do-thi.png";
  link.click();
}

export function exportJpg() {
  finishNodeEditor(true);

  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;

    const context = canvas.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0);

    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, "do-thi.jpg");
      }
    }, "image/jpeg", 0.92);
  };

  image.src = cy.png({ full: true, scale: 2, bg: "#ffffff" });
}
