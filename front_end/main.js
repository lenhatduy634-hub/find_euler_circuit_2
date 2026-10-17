import {
  applyEdgeText,
  bindGraphEvents,
  finishNodeEditor,
  resetGraph,
} from "./graph-editor.js";
import { exportJpg, exportPng, openJsonFile, saveJson } from "./graph-files.js";
import {
  cleanEdgeInput,
  displayResult,
  showMessage,
  updateLineNumbers,
} from "./graph-ui.js";

const edgeInput = document.querySelector("#edge-input");
const lineNumbers = document.querySelector("#line-numbers");

function connectButton(id, action) {
  document.querySelector(id).addEventListener("click", action);
}

bindGraphEvents();
updateLineNumbers();

connectButton("#hamburgerBtn", () => {
  document.querySelector("#sidebar").classList.toggle("open");
});

edgeInput.addEventListener("input", updateLineNumbers);
edgeInput.addEventListener("blur", cleanEdgeInput);
edgeInput.addEventListener("scroll", () => {
  lineNumbers.scrollTop = edgeInput.scrollTop;
});

connectButton("#applyEdgesBtn", () => {
  const applied = applyEdgeText();

  if (applied) {
    showMessage("Đồ thị đã được cập nhật. Bấm “Chạy” để phân tích.");
  }
});
connectButton("#runEulerBtn", () => {
  finishNodeEditor(true);
  displayResult();
});
connectButton("#resetGraphBtn", () => {
  resetGraph();
  showMessage("Đồ thị đã được làm mới. Bấm “Chạy” để xem kết quả.");
});

connectButton("#saveOptionsBtn", (event) => {
  const options = document.querySelector("#saveOptions");
  options.hidden = !options.hidden;
  event.currentTarget.setAttribute("aria-expanded", String(!options.hidden));
});

connectButton("#saveJsonBtn", saveJson);
connectButton("#exportPngBtn", exportPng);
connectButton("#exportJpgBtn", exportJpg);
connectButton("#openJsonBtn", () => {
  document.querySelector("#openJsonInput").click();
});

document.querySelector("#openJsonInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (file) openJsonFile(file);
  event.target.value = "";
});

document.querySelector("#edgeFileInput").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (file) {
    edgeInput.value = await file.text();
    updateLineNumbers();
    const applied = applyEdgeText();

    if (applied) {
      showMessage("Đồ thị đã được cập nhật. Bấm “Chạy” để phân tích.");
    }
  }
  event.target.value = "";
});
