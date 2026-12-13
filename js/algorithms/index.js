/**
 * index.js
 * Registry dan orkestrator eksekusi algoritma pencarian jalur.
 * Menjamin validasi grid sebelum eksekusi serta perbandingan adil pada peta yang sama.
 */
(function (root) {
  'use strict';

  const App = (root.WarehouseApp = root.WarehouseApp || {});

  function getDependencies() {
    if (App.GridModel && App.Algorithms && App.Algorithms.runAStar && App.Algorithms.runBFS && App.Algorithms.runGreedyBFS) {
      return {
        GridModel: App.GridModel,
        runAStar: App.Algorithms.runAStar,
        runBFS: App.Algorithms.runBFS,
        runGreedyBFS: App.Algorithms.runGreedyBFS,
      };
    }
    if (typeof require === 'function') {
      return {
        GridModel: require('../core/gridModel'),
        runAStar: require('./astar').runAStar,
        runBFS: require('./bfs').runBFS,
        runGreedyBFS: require('./greedy').runGreedyBFS,
      };
    }
    throw new Error('Dependensi algoritma atau GridModel belum dimuat.');
  }

  const ALGORITHM_META = {
    astar: {
      id: 'astar',
      name: 'A* Search',
      shortName: 'A*',
      category: 'Informed Search',
      heuristic: 'Manhattan Distance',
      formula: 'f(n) = g(n) + h(n)',
      optimalNote: 'Dijamin optimal (bobot langkah seragam)',
      isOptimalGuaranteed: true,
    },
    bfs: {
      id: 'bfs',
      name: 'Breadth-First Search (BFS)',
      shortName: 'BFS',
      category: 'Uninformed Search',
      heuristic: 'Tidak ada (FIFO Level-Order)',
      formula: 'Ekspansi kedalaman bertingkat',
      optimalNote: 'Dijamin optimal (jumlah langkah minimum)',
      isOptimalGuaranteed: true,
    },
    greedy: {
      id: 'greedy',
      name: 'Greedy Best-First Search',
      shortName: 'Greedy',
      category: 'Informed Search',
      heuristic: 'Manhattan Distance',
      formula: 'f(n) = h(n)',
      optimalNote: 'Tidak menjamin jalur optimal',
      isOptimalGuaranteed: false,
    },
  };

  /**
   * Menjalankan satu algoritma pada gridState dengan validasi terlebih dahulu.
   * @param {'astar'|'bfs'|'greedy'} algoId
   * @param {object} gridState
   */
  function runAlgorithm(algoId, gridState) {
    const { GridModel, runAStar, runBFS, runGreedyBFS } = getDependencies();
    const validation = GridModel.validateGrid(gridState);

    if (!validation.valid) {
      return {
        valid: false,
        errors: validation.errors,
        result: null,
      };
    }

    const snapshot = GridModel.cloneGridState(gridState);
    let result;

    if (algoId === 'astar') {
      result = runAStar(snapshot);
    } else if (algoId === 'bfs') {
      result = runBFS(snapshot);
    } else if (algoId === 'greedy') {
      result = runGreedyBFS(snapshot);
    } else {
      throw new Error(`Algoritma tidak dikenal: ${algoId}`);
    }

    return {
      valid: true,
      errors: [],
      result,
    };
  }

  /**
   * Menjalankan ketiga algoritma (A*, BFS, Greedy) pada snapshot peta yang persis sama.
   * @param {object} gridState
   */
  function runComparison(gridState) {
    const { GridModel, runAStar, runBFS, runGreedyBFS } = getDependencies();
    const validation = GridModel.validateGrid(gridState);

    if (!validation.valid) {
      return {
        valid: false,
        errors: validation.errors,
        results: [],
      };
    }

    const snapshot = GridModel.cloneGridState(gridState);
    const results = [
      runAStar(snapshot),
      runBFS(snapshot),
      runGreedyBFS(snapshot),
    ];

    return {
      valid: true,
      errors: [],
      results,
    };
  }

  App.AlgorithmRunner = {
    ALGORITHM_META,
    runAlgorithm,
    runComparison,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = App.AlgorithmRunner;
  }
})(typeof window !== 'undefined' ? window : globalThis);
