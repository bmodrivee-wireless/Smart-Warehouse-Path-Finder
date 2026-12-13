/**
 * greedy.js
 * Implementasi algoritma Greedy Best-First Search untuk navigasi robot gudang.
 *
 * Konsep Akademis:
 * - Informed Search yang hanya memprioritaskan nilai heuristik menuju tujuan:
 *   f(n) = h(n) (Manhattan Distance), tanpa memperhitungkan biaya jarak yang telah ditempuh g(n).
 * - Sangat cepat pada lintasan terbuka, namun TIDAK MENJAMIN jalur paling optimal (terpendek),
 *   terutama ketika terdapat rintangan konkaf (bentuk-U) atau jalur berliku.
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
   * Menjalankan Greedy Best-First Search pada state grid gudang.
   * @param {{ rows: number, cols: number, cells: number[][], start: {row:number,col:number}, goal: {row:number,col:number} }} gridState
   */
  function runGreedyBFS(gridState) {
    const MinHeap = getMinHeap();
    const startTime = performance.now();

    const { rows, cols, cells, start, goal } = gridState;
    const DIRECTIONS = [
      [-1, 0], // Atas
      [0, 1],  // Kanan
      [1, 0],  // Bawah
      [0, -1], // Kiri
    ];

    const visitedSet = new Set();
    const exploredSet = new Set();
    const cameFrom = new Map();
    const steps = [];

    let sequence = 0;
    // Prioritas murni berdasarkan h(n) terkecil (jarak heuristik ke Goal)
    const openHeap = new MinHeap((a, b) => {
      if (a.h !== b.h) return a.h - b.h;
      return a.seq - b.seq;
    });

    const startKey = coordKey(start.row, start.col);
    const startH = manhattanDistance(start, goal);
    visitedSet.add(startKey);

    steps.push({
      type: 'visit',
      row: start.row,
      col: start.col,
      g: null,
      h: startH,
      f: startH,
    });

    openHeap.push({
      row: start.row,
      col: start.col,
      h: startH,
      seq: sequence++,
    });

    while (!openHeap.isEmpty()) {
      const current = openHeap.pop();
      const currentKey = coordKey(current.row, current.col);

      if (exploredSet.has(currentKey)) continue;
      exploredSet.add(currentKey);

      steps.push({
        type: 'explore',
        row: current.row,
        col: current.col,
        g: null,
        h: current.h,
        f: current.h,
      });

      if (current.row === goal.row && current.col === goal.col) {
        const path = reconstructPath(cameFrom, goal);
        const executionTimeMs = Number((performance.now() - startTime).toFixed(3));
        return {
          algorithmId: 'greedy',
          algorithmName: 'Greedy Best-First Search',
          status: 'found',
          path,
          visitedNodes: visitedSet.size,
          exploredNodes: exploredSet.size,
          totalSteps: Math.max(0, path.length - 1),
          pathLength: path.length,
          executionTimeMs,
          steps,
          isOptimalGuaranteed: false,
        };
      }

      for (const [dr, dc] of DIRECTIONS) {
        const nr = current.row + dr;
        const nc = current.col + dc;

        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (cells[nr][nc] === 1) continue;

        const neighborKey = coordKey(nr, nc);
        if (visitedSet.has(neighborKey)) continue;

        visitedSet.add(neighborKey);
        cameFrom.set(neighborKey, currentKey);
        const h = manhattanDistance({ row: nr, col: nc }, goal);

        steps.push({
          type: 'visit',
          row: nr,
          col: nc,
          g: null,
          h,
          f: h,
        });

        openHeap.push({
          row: nr,
          col: nc,
          h,
          seq: sequence++,
        });
      }
    }

    const executionTimeMs = Number((performance.now() - startTime).toFixed(3));
    return {
      algorithmId: 'greedy',
      algorithmName: 'Greedy Best-First Search',
      status: 'not_found',
      path: [],
      visitedNodes: visitedSet.size,
      exploredNodes: exploredSet.size,
      totalSteps: 0,
      pathLength: 0,
      executionTimeMs,
      steps,
      isOptimalGuaranteed: false,
    };
  }

  App.Algorithms = App.Algorithms || {};
  App.Algorithms.runGreedyBFS = runGreedyBFS;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runGreedyBFS };
  }
})(typeof window !== 'undefined' ? window : globalThis);
