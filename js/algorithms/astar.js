/**
 * astar.js
 * Implementasi algoritma A* (A-Star) Search untuk navigasi robot gudang.
 *
 * Konsep Akademis:
 * - Menggabungkan biaya aktual dari titik awal g(n) dan estimasi heuristik ke tujuan h(n):
 *   f(n) = g(n) + h(n)
 * - Menggunakan heuristik Manhattan Distance: h(n) = |r1 - r2| + |c1 - c2|,
 *   yang bersifat admissible dan consistent pada grid 4-arah dengan bobot seragam (1 per langkah).
 * - Karena admissible & consistent, A* Search MENJAMIN jalur paling optimal (terpendek).
 */
(function (root) {
  'use strict';

  const App = (root.WarehouseApp = root.WarehouseApp || {});

  function getMinHeap() {
    if (App.MinHeap) return App.MinHeap;
    if (typeof require === 'function') return require('./priorityQueue').MinHeap;
    throw new Error('MinHeap belum dimuat.');
  }

  function manhattanDistance(a, b) {
    return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
  }

  function coordKey(row, col) {
    return `${row},${col}`;
  }

  function reconstructPath(cameFrom, goal) {
    const path = [];
    let currentKey = coordKey(goal.row, goal.col);
    while (currentKey) {
      const [r, c] = currentKey.split(',').map(Number);
      path.push({ row: r, col: c });
      currentKey = cameFrom.get(currentKey) || null;
    }
    path.reverse();
    return path;
  }

  /**
   * Menjalankan A* Search pada state grid gudang.
   * @param {{ rows: number, cols: number, cells: number[][], start: {row:number,col:number}, goal: {row:number,col:number} }} gridState
   */
  function runAStar(gridState) {
    const MinHeap = getMinHeap();
    const startTime = performance.now();

    const { rows, cols, cells, start, goal } = gridState;
    const DIRECTIONS = [
      [-1, 0], // Atas
      [0, 1],  // Kanan
      [1, 0],  // Bawah
      [0, -1], // Kiri
    ];

    // gScore menyimpan biaya jarak terpendek yang diketahui dari Start ke node n
    const gScore = new Map();
    // cameFrom menyimpan parent node untuk rekonstruksi jalur optimal
    const cameFrom = new Map();
    // visitedSet mencatat seluruh node unik yang pernah masuk antrean (dikunjungi)
    const visitedSet = new Set();
    // closedSet mencatat node yang sudah selesai dieksplorasi
    const closedSet = new Set();
    const steps = [];

    let sequence = 0;
    // Prioritas: f(n) terkecil; jika seri, pilih h(n) terkecil agar lebih terarah ke Goal
    const openHeap = new MinHeap((a, b) => {
      if (a.f !== b.f) return a.f - b.f;
      if (a.h !== b.h) return a.h - b.h;
      return a.seq - b.seq;
    });

    const startKey = coordKey(start.row, start.col);
    const startH = manhattanDistance(start, goal);
    gScore.set(startKey, 0);
    visitedSet.add(startKey);
    steps.push({
      type: 'visit',
      row: start.row,
      col: start.col,
      g: 0,
      h: startH,
      f: startH,
    });

    openHeap.push({
      row: start.row,
      col: start.col,
      g: 0,
      h: startH,
      f: startH,
      seq: sequence++,
    });

    while (!openHeap.isEmpty()) {
      const current = openHeap.pop();
      const currentKey = coordKey(current.row, current.col);

      // Abaikan entri usang (lazy deletion) jika node sudah dieksplorasi atau ada gScore lebih baik
      if (closedSet.has(currentKey)) continue;
      if (current.g > (gScore.get(currentKey) ?? Infinity)) continue;

      closedSet.add(currentKey);
      steps.push({
        type: 'explore',
        row: current.row,
        col: current.col,
        g: current.g,
        h: current.h,
        f: current.f,
      });

      // Tujuan tercapai
      if (current.row === goal.row && current.col === goal.col) {
        const path = reconstructPath(cameFrom, goal);
        const executionTimeMs = Number((performance.now() - startTime).toFixed(3));
        return {
          algorithmId: 'astar',
          algorithmName: 'A* Search',
          status: 'found',
          path,
          visitedNodes: visitedSet.size,
          exploredNodes: closedSet.size,
          totalSteps: Math.max(0, path.length - 1),
          pathLength: path.length,
          executionTimeMs,
          steps,
          isOptimalGuaranteed: true,
        };
      }

      // Evaluasi 4 tetangga ortogonal
      for (const [dr, dc] of DIRECTIONS) {
        const nr = current.row + dr;
        const nc = current.col + dc;

        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (cells[nr][nc] === 1) continue; // Hindari obstacle (rak barang)

        const neighborKey = coordKey(nr, nc);
        if (closedSet.has(neighborKey)) continue;

        const tentativeG = current.g + 1; // Bobot langkah seragam = 1
        const prevG = gScore.get(neighborKey);

        if (prevG === undefined || tentativeG < prevG) {
          const h = manhattanDistance({ row: nr, col: nc }, goal);
          const f = tentativeG + h;
          cameFrom.set(neighborKey, currentKey);
          gScore.set(neighborKey, tentativeG);

          if (!visitedSet.has(neighborKey)) {
            visitedSet.add(neighborKey);
          }
          steps.push({
            type: 'visit',
            row: nr,
            col: nc,
            g: tentativeG,
            h,
            f,
          });

          openHeap.push({
            row: nr,
            col: nc,
            g: tentativeG,
            h,
            f,
            seq: sequence++,
          });
        }
      }
    }

    const executionTimeMs = Number((performance.now() - startTime).toFixed(3));
    return {
      algorithmId: 'astar',
      algorithmName: 'A* Search',
      status: 'not_found',
      path: [],
      visitedNodes: visitedSet.size,
      exploredNodes: closedSet.size,
      totalSteps: 0,
      pathLength: 0,
      executionTimeMs,
      steps,
      isOptimalGuaranteed: true,
    };
  }

  App.Algorithms = App.Algorithms || {};
  App.Algorithms.runAStar = runAStar;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runAStar, manhattanDistance };
  }
})(typeof window !== 'undefined' ? window : globalThis);
