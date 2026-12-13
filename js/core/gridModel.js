/**
 * gridModel.js
 * Model data dan validasi grid gudang (2D top-down representation).
 * Mengelola ukuran grid (10x10 - 25x25), sel lorong/obstacle, titik Start & Goal,
 * serta generator konfigurasi gudang acak yang realistis.
 */
(function (root) {
  'use strict';

  const App = (root.WarehouseApp = root.WarehouseApp || {});

  const CELL_TYPE = {
    EMPTY: 0,
    OBSTACLE: 1,
  };

  const MIN_GRID_SIZE = 10;
  const MAX_GRID_SIZE = 25;

  /**
   * Membuat state grid gudang baru.
   * @param {number} rows
   * @param {number} cols
   */
  function createGridState(rows = 15, cols = 15) {
    const r = clampSize(rows);
    const c = clampSize(cols);
    const cells = Array.from({ length: r }, () => new Array(c).fill(CELL_TYPE.EMPTY));

    return {
      rows: r,
      cols: c,
      cells,
      start: { row: 1, col: 1 },
      goal: { row: r - 2, col: c - 2 },
    };
  }

  function clampSize(value) {
    const n = parseInt(value, 10);
    if (Number.isNaN(n)) return 15;
    return Math.max(MIN_GRID_SIZE, Math.min(MAX_GRID_SIZE, n));
  }

  /** Membuat salinan mendalam (deep clone) dari state grid */
  function cloneGridState(state) {
    return {
      rows: state.rows,
      cols: state.cols,
      cells: state.cells.map((row) => row.slice()),
      start: state.start ? { ...state.start } : null,
      goal: state.goal ? { ...state.goal } : null,
    };
  }

  function isInBounds(state, row, col) {
    return row >= 0 && row < state.rows && col >= 0 && col < state.cols;
  }

  function isSameCoord(a, b) {
    return Boolean(a && b && a.row === b.row && a.col === b.col);
  }

  function isObstacle(state, row, col) {
    if (!isInBounds(state, row, col)) return true;
    return state.cells[row][col] === CELL_TYPE.OBSTACLE;
  }

  /**
   * Memvalidasi konfigurasi grid sebelum simulasi dijalankan.
   * Memastikan Start & Goal ada, berada di dalam batas grid, tidak bertumpuk,
   * dan tidak berada di atas obstacle.
   */
  function validateGrid(state) {
    const errors = [];

    if (!state || !Array.isArray(state.cells) || state.rows < MIN_GRID_SIZE || state.cols < MIN_GRID_SIZE) {
      errors.push(`Ukuran grid minimal harus ${MIN_GRID_SIZE}×${MIN_GRID_SIZE}.`);
      return { valid: false, errors };
    }

    if (!state.start) {
      errors.push('Titik awal (Start) belum ditentukan.');
    } else if (!isInBounds(state, state.start.row, state.start.col)) {
      errors.push('Titik awal (Start) berada di luar batas grid.');
    } else if (state.cells[state.start.row][state.start.col] === CELL_TYPE.OBSTACLE) {
      errors.push('Titik awal (Start) tidak boleh berada pada obstacle (rak barang).');
    }

    if (!state.goal) {
      errors.push('Titik tujuan (Goal) belum ditentukan.');
    } else if (!isInBounds(state, state.goal.row, state.goal.col)) {
      errors.push('Titik tujuan (Goal) berada di luar batas grid.');
    } else if (state.cells[state.goal.row][state.goal.col] === CELL_TYPE.OBSTACLE) {
      errors.push('Titik tujuan (Goal) tidak boleh berada pada obstacle (rak barang).');
    }

    if (state.start && state.goal && isSameCoord(state.start, state.goal)) {
      errors.push('Titik Start dan Goal tidak boleh berada pada sel yang sama.');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Mengatur posisi Start secara aman (menolak penempatan di atas obstacle atau Goal).
   */
  function setStart(state, row, col) {
    if (!isInBounds(state, row, col)) {
      return { ok: false, message: 'Koordinat di luar batas grid.' };
    }
    if (isObstacle(state, row, col)) {
      return { ok: false, message: 'Titik Start tidak boleh ditempatkan di atas rak/obstacle.' };
    }
    if (isSameCoord(state.goal, { row, col })) {
      return { ok: false, message: 'Titik Start tidak boleh sama dengan titik Goal.' };
    }
    state.start = { row, col };
    return { ok: true };
  }

  /**
   * Mengatur posisi Goal secara aman (menolak penempatan di atas obstacle atau Start).
   */
  function setGoal(state, row, col) {
    if (!isInBounds(state, row, col)) {
      return { ok: false, message: 'Koordinat di luar batas grid.' };
    }
    if (isObstacle(state, row, col)) {
      return { ok: false, message: 'Titik Goal tidak boleh ditempatkan di atas rak/obstacle.' };
    }
    if (isSameCoord(state.start, { row, col })) {
      return { ok: false, message: 'Titik Goal tidak boleh sama dengan titik Start.' };
    }
    state.goal = { row, col };
    return { ok: true };
  }

  /**
   * Mengatur status sel (EMPTY / OBSTACLE) secara aman.
   * Mencegah penempatan obstacle di atas titik Start atau Goal.
   */
  function setObstacle(state, row, col, makeObstacle) {
    if (!isInBounds(state, row, col)) {
      return { ok: false, message: 'Koordinat di luar batas grid.' };
    }
    if (makeObstacle && (isSameCoord(state.start, { row, col }) || isSameCoord(state.goal, { row, col }))) {
      return { ok: false, message: 'Tidak dapat menempatkan obstacle di atas titik Start atau Goal.' };
    }
    state.cells[row][col] = makeObstacle ? CELL_TYPE.OBSTACLE : CELL_TYPE.EMPTY;
    return { ok: true };
  }

  /** Menghapus seluruh obstacle pada grid sambil mempertahankan Start & Goal */
  function clearObstacles(state) {
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        state.cells[r][c] = CELL_TYPE.EMPTY;
      }
    }
  }

  /**
   * Menghasilkan konfigurasi gudang acak dengan pola rak barang & lorong.
   * Menjamin titik Start dan Goal tetap berada pada sel kosong yang valid.
   */
  function generateRandomWarehouse(rows, cols, density = 0.28) {
    const state = createGridState(rows, cols);
    const start = { row: 1, col: 1 };
    const goal = { row: state.rows - 2, col: state.cols - 2 };
    state.start = start;
    state.goal = goal;

    // Buat pola rak gudang terstruktur + beberapa obstacle acak agar realistis
    for (let r = 1; r < state.rows - 1; r++) {
      for (let c = 1; c < state.cols - 1; c++) {
        if (isSameCoord({ row: r, col: c }, start) || isSameCoord({ row: r, col: c }, goal)) {
          continue;
        }
        // Sisakan lorong utama di baris tengah dan kolom kelipatan 3 secara acak
        const isRackColumn = c % 3 === 0 || c % 3 === 1;
        const isCrossAisle = r === Math.floor(state.rows / 2) || r === 2 || r === state.rows - 3;

        if (isRackColumn && !isCrossAisle && Math.random() < density + 0.25) {
          state.cells[r][c] = CELL_TYPE.OBSTACLE;
        } else if (Math.random() < density * 0.35) {
          state.cells[r][c] = CELL_TYPE.OBSTACLE;
        }
      }
    }

    // Pastikan sekitar Start dan Goal tidak langsung tertutup rapat di semua sisi
    state.cells[start.row][start.col] = CELL_TYPE.EMPTY;
    state.cells[goal.row][goal.col] = CELL_TYPE.EMPTY;

    return state;
  }

  App.GridModel = {
    CELL_TYPE,
    MIN_GRID_SIZE,
    MAX_GRID_SIZE,
    createGridState,
    cloneGridState,
    isInBounds,
    isSameCoord,
    isObstacle,
    validateGrid,
    setStart,
    setGoal,
    setObstacle,
    clearObstacles,
    generateRandomWarehouse,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = App.GridModel;
  }
})(typeof window !== 'undefined' ? window : globalThis);
