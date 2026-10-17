// Khởi tạo vùng vẽ và quy định cách hiển thị đỉnh, cạnh.
const canvasElement = document.querySelector("#graphCanvas");

export const cy = window.cytoscape({
  container: canvasElement,
  style: [
    {
      selector: "node",
      style: {
        "background-color": "#9ecbef",
        "border-width": 2,
        "border-color": "#0055aa",
        label: "data(label)",
        "text-valign": "center",
        "text-halign": "center",
        color: "#000",
        "font-size": 14,
        width: 40,
        height: 40,
      },
    },
    {
      selector: "node.pending",
      style: {
        label: "",
        "border-style": "dashed",
        "background-color": "#eaf5ff",
      },
    },
    {
      selector: "node:selected",
      style: { "border-color": "#ff9800", "border-width": 4 },
    },
    {
      selector: "edge",
      style: {
        width: 2,
        "line-color": "#366b91",
        "curve-style": "bezier",
        "target-arrow-shape": "none",
      },
    },
    { selector: "edge.euler", style: { "line-color": "#e53935", width: 5 } },
  ],
  elements: [],
  minZoom: 0.35,
  maxZoom: 2.5,
  wheelSensitivity: 0.2,
});
