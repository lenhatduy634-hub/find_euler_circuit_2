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

// Tìm nút theo ID rồi gắn hàm xử lý khi người dùng nhấp vào nút.
function connectButton(id, action) {
  document.querySelector(id).addEventListener("click", action);
}

bindGraphEvents();
updateLineNumbers();

// Mở hoặc đóng thanh điều hướng trên giao diện.
connectButton("#hamburgerBtn", () => {
  document.querySelector("#sidebar").classList.toggle("open");
});

edgeInput.addEventListener("input", updateLineNumbers);
edgeInput.addEventListener("blur", cleanEdgeInput);
// Cuộn số dòng cùng lúc với nội dung ô nhập.
edgeInput.addEventListener("scroll", () => {
  lineNumbers.scrollTop = edgeInput.scrollTop;
});

// Áp dụng danh sách cạnh; chỉ hiện thông báo thành công khi dữ liệu hợp lệ.
connectButton("#applyEdgesBtn", () => {
  const applied = applyEdgeText();

  if (applied) {
    showMessage("Đồ thị đã được cập nhật. Bấm “Chạy” để phân tích.");
  }
});
// Hoàn tất ô nhập đỉnh đang mở rồi mới chạy phân tích.
connectButton("#runEulerBtn", () => {
  finishNodeEditor(true);
  displayResult();
});
// Xóa đồ thị và báo cho người dùng biết vùng vẽ đã được làm mới.
connectButton("#resetGraphBtn", () => {
  resetGraph();
  showMessage("Đồ thị đã được làm mới. Bấm “Chạy” để xem kết quả.");
});

// Đóng/mở nhóm nút lưu và cập nhật trạng thái trợ năng của nút.
connectButton("#saveOptionsBtn", (event) => {
  const options = document.querySelector("#saveOptions");
  options.hidden = !options.hidden;
  event.currentTarget.setAttribute("aria-expanded", String(!options.hidden));
});

connectButton("#saveJsonBtn", saveJson);
connectButton("#exportPngBtn", exportPng);
connectButton("#exportJpgBtn", exportJpg);
// Mở hộp thoại chọn tệp JSON của trình duyệt.
connectButton("#openJsonBtn", () => {
  document.querySelector("#openJsonInput").click();
});

// Đọc tệp JSON đã chọn rồi đặt lại input để có thể chọn lại cùng tệp.
document.querySelector("#openJsonInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (file) openJsonFile(file);
  event.target.value = "";
});

// Đọc tệp văn bản cạnh, cập nhật ô nhập rồi đồng bộ đồ thị.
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
