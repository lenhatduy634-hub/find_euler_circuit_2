/**
 * euler-algorithm.js
 * Module thuật toán xử lý đồ thị vô hướng: kiểm tra liên thông,
 * kiểm tra điều kiện tồn tại chu trình/đường đi Euler, và tìm
 * chu trình/đường đi cụ thể bằng thuật toán Hierholzer.
 *
 * Không phụ thuộc UI - có thể test độc lập bằng Node.js:
 *   node euler-algorithm.js
 *
 * Định dạng đồ thị đầu vào:
 *   {
 *     vertices: [{ id: 1 }, { id: 2 }, ...],   // chỉ cần id là đủ cho thuật toán
 *     edges: [{ id: "e1", from: 1, to: 2 }, ...]
 *   }
 */

// ---------------------------------------------------------------
// 1. Xây dựng danh sách kề (adjacency list)
// ---------------------------------------------------------------
// Mỗi đỉnh trỏ tới danh sách các "lượt đi" (to, edgeId).
// Lưu edgeId để khi duyệt qua rồi thì đánh dấu đã dùng (đồ thị vô hướng
// nên 1 cạnh xuất hiện ở cả hai đầu, cần đánh dấu dùng chung theo edgeId).
// Tạo danh sách láng giềng; mỗi cạnh vô hướng được ghi nhận ở cả hai đầu.
function buildAdjacency(vertices, edges) {
  const adj = new Map();
  // Tạo trước danh sách rỗng cho từng đỉnh.
  vertices.forEach((v) => adj.set(v.id, []));

  // Thêm hai hướng đi để thuật toán duyệt đồ thị vô hướng.
  edges.forEach((e) => {
    if (!adj.has(e.from)) adj.set(e.from, []);
    if (!adj.has(e.to)) adj.set(e.to, []);
    adj.get(e.from).push({ to: e.to, edgeId: e.id });
    adj.get(e.to).push({ to: e.from, edgeId: e.id });
  });

  return adj;
}

// ---------------------------------------------------------------
// 2. Đếm số thành phần liên thông
// ---------------------------------------------------------------
// Đỉnh cô lập được tính thành một thành phần riêng khi includeIsolated bật.
// Duyệt các đỉnh bằng ngăn xếp để đếm và gom nhóm thành phần liên thông.
function countConnectedComponents(
  vertices,
  edges,
  { includeIsolated = true } = {},
) {
  const adj = buildAdjacency(vertices, edges);
  const visited = new Set();
  let componentCount = 0;
  const components = [];

  // Chọn toàn bộ đỉnh hoặc chỉ các đỉnh có cạnh tùy theo tùy chọn.
  const targetVertices = includeIsolated
    ? vertices.map((v) => v.id)
    : vertices.filter((v) => adj.get(v.id).length > 0).map((v) => v.id);

  for (const start of targetVertices) {
    if (visited.has(start)) continue;
    componentCount++;
    const stack = [start];
    const currentComponent = [];
    visited.add(start);

    while (stack.length > 0) {
      const u = stack.pop();
      currentComponent.push(u);
      for (const { to } of adj.get(u) || []) {
        if (!visited.has(to)) {
          visited.add(to);
          stack.push(to);
        }
      }
    }
    components.push(currentComponent);
  }

  return { componentCount, components };
}

// ---------------------------------------------------------------
// 3. Kiểm tra điều kiện tồn tại chu trình / đường đi Euler
// ---------------------------------------------------------------
// - Chu trình Euler: toàn bộ đồ thị liên thông (đỉnh cô lập cũng được tính) và
//   MỌI đỉnh có bậc chẵn.
// - Đường đi Euler (không kín): toàn bộ đồ thị liên thông
//   và có ĐÚNG 0 hoặc 2 đỉnh bậc lẻ.
//   (0 đỉnh bậc lẻ => thực ra vẫn là chu trình, nên "đường đi Euler
//   nhưng không phải chu trình" chỉ xảy ra khi có đúng 2 đỉnh bậc lẻ)
// Kiểm tra số đỉnh bậc lẻ và tính liên thông để xác định loại đường Euler.
function analyzeEuler(vertices, edges) {
  if (edges.length === 0) {
    return {
      type: "none",
      reason: "Đồ thị không có cạnh nào.",
    };
  }

  const adj = buildAdjacency(vertices, edges);

  // Tính bậc từng đỉnh
  const degree = new Map();
  // Gán cho mỗi đỉnh bậc bằng số cạnh kề với nó.
  vertices.forEach((v) => degree.set(v.id, (adj.get(v.id) || []).length));

  // Lọc các đỉnh bậc lẻ rồi lấy ID của chúng.
  const oddVertices = [...degree.entries()]
    .filter(([, d]) => d % 2 !== 0)
    .map(([id]) => id);

  // Kiểm tra liên thông, bỏ qua đỉnh cô lập (bậc 0)
  const { componentCount, components } = countConnectedComponents(
    vertices,
    edges,
    { includeIsolated: true },
  );

  if (componentCount > 1) {
    return {
      type: "none",
      reason: `Đồ thị không liên thông (có ${componentCount} thành phần, tính cả đỉnh cô lập), nên không thể có chu trình/đường đi Euler.`,
      componentCount,
      components,
      oddVertices,
    };
  }

  if (oddVertices.length === 0) {
    return {
      type: "cycle",
      oddVertices,
      reason: "Mọi đỉnh đều có bậc chẵn và đồ thị liên thông.",
    };
  }

  if (oddVertices.length === 2) {
    return {
      type: "path",
      oddVertices,
      reason: "Có đúng 2 đỉnh bậc lẻ và đồ thị liên thông.",
    };
  }

  return {
    type: "none",
    oddVertices,
    reason: `Có ${oddVertices.length} đỉnh bậc lẻ (phải là 0 hoặc 2).`,
  };
}

// ---------------------------------------------------------------
// 4. Thuật toán Hierholzer - tìm chu trình/đường đi Euler cụ thể
// ---------------------------------------------------------------
// Dùng thuật toán Hierholzer để dựng đường đi hoặc chu trình qua mọi cạnh.
function findEulerTrail(vertices, edges) {
  const analysis = analyzeEuler(vertices, edges);
  if (analysis.type === "none") {
    return { success: false, ...analysis };
  }

  const adj = buildAdjacency(vertices, edges);
  const usedEdges = new Set();
  const nextNeighborIndex = new Map();

  // Đỉnh bắt đầu: nếu có đường đi (2 đỉnh bậc lẻ) thì bắt đầu từ 1
  // trong 2 đỉnh đó; nếu là chu trình thì bắt đầu từ đỉnh bất kỳ có cạnh.
  let startVertex;
  if (analysis.type === "path") {
    startVertex = analysis.oddVertices[0];
  } else {
    // Với chu trình, bắt đầu ở đỉnh đầu tiên có cạnh kề.
    startVertex = vertices.find((v) => (adj.get(v.id) || []).length > 0).id;
  }

  // Hierholzer dùng stack, duyệt cạnh chưa dùng, khi "bí" (không còn
  // cạnh chưa dùng ở đỉnh hiện tại) thì đẩy đỉnh đó vào kết quả.
  const stack = [startVertex];
  const circuit = [];

  while (stack.length > 0) {
    const v = stack[stack.length - 1];
    const neighbors = adj.get(v) || [];
    let index = nextNeighborIndex.get(v) || 0;
    while (index < neighbors.length && usedEdges.has(neighbors[index].edgeId)) index++;
    nextNeighborIndex.set(v, index);
    const nextEdge = neighbors[index];

    if (nextEdge) {
      usedEdges.add(nextEdge.edgeId);
      stack.push(nextEdge.to);
    } else {
      circuit.push(stack.pop());
    }
  }

  circuit.reverse();

  // Kiểm tra đã dùng hết cạnh chưa (phòng trường hợp dữ liệu vào có
  // vấn đề - ví dụ đỉnh cô lập lẫn trong đồ thị nhiều thành phần)
  if (usedEdges.size !== edges.length) {
    return {
      success: false,
      type: "none",
      reason:
        "Không thể duyệt hết tất cả các cạnh (có thể do lỗi dữ liệu đồ thị).",
    };
  }

  return {
    success: true,
    type: analysis.type, // "cycle" hoặc "path"
    trail: circuit, // ví dụ: [1, 3, 4, 6, 2, 1]
    reason: analysis.reason,
  };
}

// ---------------------------------------------------------------
// 5. Hàm tổng hợp - dùng hàm này từ UI
// ---------------------------------------------------------------
// Ghép kết quả liên thông và kết quả Euler thành một kết quả cho giao diện.
function solveGraph(graph) {
  const { vertices, edges } = graph;
  const { componentCount, components } = countConnectedComponents(
    vertices,
    edges,
    {
      includeIsolated: true,
    },
  );
  const trailResult = findEulerTrail(vertices, edges);

  return {
    connectedComponents: componentCount,
    components,
    euler: trailResult,
  };
}

// ---------------------------------------------------------------
// Test nhanh với vài bộ dữ liệu mẫu
// ---------------------------------------------------------------
if (typeof require !== "undefined" && require.main === module) {
  // Ví dụ 1: chu trình Euler đơn giản (tam giác) 1-2-3-1
  const graphCycle = {
    vertices: [{ id: 1 }, { id: 2 }, { id: 3 }],
    edges: [
      { id: "e1", from: 1, to: 2 },
      { id: "e2", from: 2, to: 3 },
      { id: "e3", from: 3, to: 1 },
    ],
  };

  // Ví dụ 2: đường đi Euler (không kín) - hình vuông thiếu 1 cạnh
  const graphPath = {
    vertices: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }],
    edges: [
      { id: "e1", from: 1, to: 2 },
      { id: "e2", from: 2, to: 3 },
      { id: "e3", from: 3, to: 4 },
    ],
  };

  // Ví dụ 3: đồ thị không liên thông -> không có Euler
  const graphDisconnected = {
    vertices: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }],
    edges: [
      { id: "e1", from: 1, to: 2 },
      { id: "e2", from: 3, to: 4 },
    ],
  };

  console.log("--- Ví dụ 1: Chu trình Euler ---");
  console.log(JSON.stringify(solveGraph(graphCycle), null, 2));

  console.log("\n--- Ví dụ 2: Đường đi Euler ---");
  console.log(JSON.stringify(solveGraph(graphPath), null, 2));

  console.log("\n--- Ví dụ 3: Không liên thông ---");
  console.log(JSON.stringify(solveGraph(graphDisconnected), null, 2));
}

if (typeof module !== "undefined") {
  module.exports = {
    buildAdjacency,
    countConnectedComponents,
    analyzeEuler,
    findEulerTrail,
    solveGraph,
  };
}
