/**
 * bfs.js
 * Implementasi algoritma Breadth-First Search (BFS) untuk navigasi robot gudang.
 *
 * Konsep Akademis:
 * - Uninformed Search: tidak menggunakan fungsi heuristik.
 * - Menjelajahi node lapis demi lapis (level-order) menggunakan antrean FIFO (First-In, First-Out).
 * - Pada graf/grid tanpa bobot (biaya langkah seragam = 1), BFS MENJAMIN jalur dengan
 *   jumlah langkah minimum (optimal), namun cenderung mengeksplorasi lebih banyak node
 *   karena menyebar ke segala arah secara merata.
 */
(function (root) {
  'use strict';

  const App = (root.WarehouseApp = root.WarehouseApp || {});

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
   * Menjalankan Breadth-First Search pada state grid gudang.
   * @param {{ rows: number, cols: number, cells: number[][], start: {row:number,col:number}, goal: {row:number,col:number} }} gridState
   */
  function runBFS(gridState) {
    const startTime = performance.now();
    const { rows, cols, cells, start, goal } = gridState;
    const DIRECTIONS = [
      [-1, 0], // Atas
      [0, 1],  // Kanan
      [1, 0],  // Bawah
      [0, -1], // Kiri
    ];

    // Antrean FIFO dengan pointer head agar dequeue O(1) tanpa Array.shift()
    const queue = [];
    let head = 0;

    const visitedSet = new Set();
    const exploredSet = new Set();
    const cameFrom = new Map();
    const steps = [];

    const startKey = coordKey(start.row, start.col);
    visitedSet.add(startKey);
    queue.push({ row: start.row, col: start.col, depth: 0 });
    steps.push({
      type: 'visit',
      row: start.row,
      col: start.col,
      g: 0,
      h: null,
      f: null,
    });

    while (head < queue.length) {
      const current = queue[head++];
      const currentKey = coordKey(current.row, current.col);

      exploredSet.add(currentKey);
      steps.push({
        type: 'explore',
        row: current.row,
        col: current.col,
        g: current.depth,
        h: null,
        f: null,
      });

      // Tujuan ditemukan pada kedalaman minimum
      if (current.row === goal.row && current.col === goal.col) {
        const path = reconstructPath(cameFrom, goal);
        const executionTimeMs = Number((performance.now() - startTime).toFixed(3));
        return {
          algorithmId: 'bfs',
          algorithmName: 'Breadth-First Search (BFS)',
          status: 'found',
          path,
          visitedNodes: visitedSet.size,
          exploredNodes: exploredSet.size,
          totalSteps: Math.max(0, path.length - 1),
          pathLength: path.length,
          executionTimeMs,
          steps,
          isOptimalGuaranteed: true,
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
        const nextDepth = current.depth + 1;

        steps.push({
          type: 'visit',
          row: nr,
          col: nc,
          g: nextDepth,
          h: null,
          f: null,
        });
        queue.push({ row: nr, col: nc, depth: nextDepth });
      }
    }

    const executionTimeMs = Number((performance.now() - startTime).toFixed(3));
    return {
      algorithmId: 'bfs',
      algorithmName: 'Breadth-First Search (BFS)',
      status: 'not_found',
      path: [],
      visitedNodes: visitedSet.size,
      exploredNodes: exploredSet.size,
      totalSteps: 0,
      pathLength: 0,
      executionTimeMs,
      steps,
      isOptimalGuaranteed: true,
    };
  }

  App.Algorithms = App.Algorithms || {};
  App.Algorithms.runBFS = runBFS;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runBFS };
  }
})(typeof window !== 'undefined' ? window : globalThis);
