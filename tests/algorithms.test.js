/**
 * tests/algorithms.test.js
 * Pengujian otomatis untuk memverifikasi kebenaran MinHeap, GridModel, validasi,
 * ketiga algoritma pencarian (A*, BFS, Greedy BFS), serta kelima skenario uji.
 */
'use strict';

const assert = require('assert');
const { MinHeap } = require('../js/algorithms/priorityQueue');
const GridModel = require('../js/core/gridModel');
const Scenarios = require('../js/core/scenarios');
const AlgorithmRunner = require('../js/algorithms/index');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err.message}`);
    failed++;
  }
}

function assertValidPath(gridState, path) {
  assert(Array.isArray(path) && path.length >= 2, 'Jalur harus berupa array minimal 2 titik.');
  assert.deepStrictEqual(path[0], gridState.start, 'Titik pertama jalur harus sama dengan Start.');
  assert.deepStrictEqual(path[path.length - 1], gridState.goal, 'Titik terakhir jalur harus sama dengan Goal.');

  for (let i = 0; i < path.length; i++) {
    const { row, col } = path[i];
    assert(GridModel.isInBounds(gridState, row, col), `Sel (${row},${col}) berada di luar batas grid.`);
    assert.strictEqual(
      gridState.cells[row][col],
      GridModel.CELL_TYPE.EMPTY,
      `Jalur menabrak obstacle pada (${row},${col}).`
    );
    if (i > 0) {
      const prev = path[i - 1];
      const manhattanStep = Math.abs(row - prev.row) + Math.abs(col - prev.col);
      assert.strictEqual(manhattanStep, 1, `Langkah tidak ortogonal antara (${prev.row},${prev.col}) dan (${row},${col}).`);
    }
  }
}

console.log('\n=== PENGUJIAN SMART WAREHOUSE PATH FINDER ===\n');

console.log('1. Pengujian MinHeap Priority Queue');
test('MinHeap mengeluarkan elemen dari nilai terkecil ke terbesar', () => {
  const heap = new MinHeap((a, b) => a - b);
  [14, 3, 9, 1, 7, 22, 2].forEach((n) => heap.push(n));
  const out = [];
  while (!heap.isEmpty()) out.push(heap.pop());
  assert.deepStrictEqual(out, [1, 2, 3, 7, 9, 14, 22]);
});

console.log('\n2. Pengujian GridModel & Validasi');
test('Grid minimal 10x10 dan menolak Start/Goal di atas obstacle', () => {
  const state = GridModel.createGridState(10, 10);
  assert.strictEqual(state.rows, 10);
  assert.strictEqual(state.cols, 10);

  GridModel.setObstacle(state, 5, 5, true);
  const resStart = GridModel.setStart(state, 5, 5);
  assert.strictEqual(resStart.ok, false);

  const resGoal = GridModel.setGoal(state, 5, 5);
  assert.strictEqual(resGoal.ok, false);

  const resObsOnStart = GridModel.setObstacle(state, state.start.row, state.start.col, true);
  assert.strictEqual(resObsOnStart.ok, false);
});

test('validateGrid menolak konfigurasi tanpa Goal atau Start pada obstacle', () => {
  const noGoal = GridModel.createGridState(12, 12);
  noGoal.goal = null;
  const v1 = GridModel.validateGrid(noGoal);
  assert.strictEqual(v1.valid, false);
  assert(v1.errors.length > 0);

  const startOnObs = GridModel.createGridState(12, 12);
  startOnObs.cells[startOnObs.start.row][startOnObs.start.col] = GridModel.CELL_TYPE.OBSTACLE;
  const v2 = GridModel.validateGrid(startOnObs);
  assert.strictEqual(v2.valid, false);
});

console.log('\n3. Pengujian 5 Skenario Akademis pada A*, BFS, dan Greedy BFS');
test('Skenario 1 (open-path): Ketiga algoritma menemukan jalur valid dan A* == BFS optimal', () => {
  const scenario = Scenarios.getScenarioById('open-path').build();
  const cmp = AlgorithmRunner.runComparison(scenario);
  assert.strictEqual(cmp.valid, true);
  assert.strictEqual(cmp.results.length, 3);

  const [astar, bfs, greedy] = cmp.results;
  for (const res of cmp.results) {
    assert.strictEqual(res.status, 'found');
    assertValidPath(scenario, res.path);
    assert(res.visitedNodes >= res.exploredNodes, `${res.algorithmName}: visitedNodes harus >= exploredNodes`);
    assert.strictEqual(res.totalSteps, res.pathLength - 1);
    assert(res.executionTimeMs >= 0);
  }
  assert.strictEqual(astar.totalSteps, bfs.totalSteps, 'A* harus menghasilkan panjang langkah sama dengan BFS');
  assert.strictEqual(astar.isOptimalGuaranteed, true);
  assert.strictEqual(bfs.isOptimalGuaranteed, true);
  assert.strictEqual(greedy.isOptimalGuaranteed, false);
});

test('Skenario 2 (dense-racks): Navigasi melalui lorong rak gudang tanpa tabrakan', () => {
  const scenario = Scenarios.getScenarioById('dense-racks').build();
  const cmp = AlgorithmRunner.runComparison(scenario);
  assert.strictEqual(cmp.valid, true);
  const [astar, bfs, greedy] = cmp.results;

  for (const res of cmp.results) {
    assert.strictEqual(res.status, 'found');
    assertValidPath(scenario, res.path);
  }
  assert.strictEqual(astar.totalSteps, bfs.totalSteps);
  assert(greedy.totalSteps >= astar.totalSteps);
});

test('Skenario 3 (winding-maze): A* & BFS optimal, Greedy mengambil jalur lebih panjang pada jebakan konkaf', () => {
  const scenario = Scenarios.getScenarioById('winding-maze').build();
  const cmp = AlgorithmRunner.runComparison(scenario);
  assert.strictEqual(cmp.valid, true);
  const [astar, bfs, greedy] = cmp.results;

  for (const res of cmp.results) {
    assert.strictEqual(res.status, 'found');
    assertValidPath(scenario, res.path);
  }
  assert.strictEqual(astar.totalSteps, bfs.totalSteps, 'A* dan BFS harus sama-sama optimal');
  assert(
    greedy.totalSteps > astar.totalSteps,
    `Greedy (${greedy.totalSteps}) diharapkan lebih panjang daripada A* (${astar.totalSteps}) pada jebakan konkaf`
  );
  assert(astar.exploredNodes <= bfs.exploredNodes, 'A* semestinya mengeksplorasi node lebih sedikit/sama dibanding BFS');
});

test('Skenario 4 (blocked-path): Seluruh algoritma mengembalikan status not_found', () => {
  const scenario = Scenarios.getScenarioById('blocked-path').build();
  const cmp = AlgorithmRunner.runComparison(scenario);
  assert.strictEqual(cmp.valid, true);

  for (const res of cmp.results) {
    assert.strictEqual(res.status, 'not_found');
    assert.strictEqual(res.path.length, 0);
    assert.strictEqual(res.totalSteps, 0);
    assert.strictEqual(res.pathLength, 0);
    assert(res.visitedNodes >= res.exploredNodes);
  }
});

test('Skenario 5 (invalid-config): Sistem menolak eksekusi dan mengembalikan pesan validasi', () => {
  const scenario = Scenarios.getScenarioById('invalid-config').build();
  const single = AlgorithmRunner.runAlgorithm('astar', scenario);
  assert.strictEqual(single.valid, false);
  assert(single.errors.length > 0);

  const cmp = AlgorithmRunner.runComparison(scenario);
  assert.strictEqual(cmp.valid, false);
  assert(cmp.errors.length > 0);
});

test('Random Warehouse Generator menghasilkan konfigurasi valid dan Start/Goal bebas obstacle', () => {
  for (let i = 0; i < 10; i++) {
    const state = GridModel.generateRandomWarehouse(15, 15);
    const v = GridModel.validateGrid(state);
    assert.strictEqual(v.valid, true);
  }
});

console.log(`\nRingkasan: ${passed} lulus, ${failed} gagal.\n`);
if (failed > 0) process.exit(1);
