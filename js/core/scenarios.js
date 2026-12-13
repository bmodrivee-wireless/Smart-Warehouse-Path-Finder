/**
 * scenarios.js
 * Menyediakan minimal 5 skenario pengujian akademis untuk menguji perilaku,
 * keoptimalan, dan validasi algoritma pencarian jalur gudang.
 */
(function (root) {
  'use strict';

  const App = (root.WarehouseApp = root.WarehouseApp || {});

  function getGridModel() {
    if (App.GridModel) return App.GridModel;
    if (typeof require === 'function') return require('./gridModel');
    throw new Error('GridModel belum dimuat.');
  }

  const SCENARIOS = [
    {
      id: 'open-path',
      name: '1. Jalur Terbuka',
      badge: 'Optimal Mudah',
      description:
        'Area gudang terbuka dengan sedikit rak penghalang. Menguji efisiensi arah heuristik A* dan Greedy dibandingkan perluasan merata BFS.',
      build() {
        const GM = getGridModel();
        const state = GM.createGridState(15, 15);
        state.start = { row: 2, col: 2 };
        state.goal = { row: 12, col: 12 };

        // Hanya beberapa rak kecil di pinggir
        const racks = [
          [5, 4], [5, 5], [9, 9], [9, 10],
        ];
        racks.forEach(([r, c]) => {
          state.cells[r][c] = GM.CELL_TYPE.OBSTACLE;
        });
        return state;
      },
    },
    {
      id: 'dense-racks',
      name: '2. Gudang Banyak Obstacle',
      badge: 'Tata Letak Rak',
      description:
        'Simulasi gudang industri nyata dengan barisan rak penyimpanan dan lorong sempit. Menguji kemampuan navigasi robot melewati koridor logistik.',
      build() {
        const GM = getGridModel();
        const state = GM.createGridState(15, 15);
        state.start = { row: 1, col: 1 };
        state.goal = { row: 13, col: 13 };

        const rackCols = [3, 4, 7, 8, 11, 12];
        for (const c of rackCols) {
          for (let r = 2; r <= 12; r++) {
            // Sisakan lorong melintang pada baris 4 dan 9
            if (r === 4 || r === 9) continue;
            state.cells[r][c] = GM.CELL_TYPE.OBSTACLE;
          }
        }
        // Tambahkan palet/penghalang tambahan di beberapa lorong
        state.cells[4][7] = GM.CELL_TYPE.OBSTACLE;
        state.cells[9][3] = GM.CELL_TYPE.OBSTACLE;
        state.cells[9][11] = GM.CELL_TYPE.OBSTACLE;
        return state;
      },
    },
    {
      id: 'winding-maze',
      name: '3. Jalur Berliku & Jebakan Konkaf',
      badge: 'Uji Optimalitas',
      description:
        'Memuat rintangan berbentuk huruf-U (jebakan heuristik). Greedy BFS akan tertarik masuk ke jebakan dan mengambil jalur memutar yang lebih panjang, sedangkan A* dan BFS tetap menemukan jalur terpendek.',
      build() {
        const GM = getGridModel();
        const state = GM.createGridState(15, 15);
        state.start = { row: 7, col: 2 };
        state.goal = { row: 7, col: 12 };

        // Dinding jebakan U besar menghadap ke Start (mengundang Greedy masuk ke dalam kantong)
        for (let r = 3; r <= 11; r++) {
          state.cells[r][8] = GM.CELL_TYPE.OBSTACLE;
        }
        for (let c = 4; c <= 8; c++) {
          state.cells[3][c] = GM.CELL_TYPE.OBSTACLE;
          state.cells[11][c] = GM.CELL_TYPE.OBSTACLE;
        }
        // Tambahan penyekat di jalur atas agar jalur bawah menjadi rute optimal yang jelas
        for (let c = 9; c <= 12; c++) {
          state.cells[4][c] = GM.CELL_TYPE.OBSTACLE;
        }
        state.cells[2][10] = GM.CELL_TYPE.OBSTACLE;
        state.cells[1][10] = GM.CELL_TYPE.OBSTACLE;
        return state;
      },
    },
    {
      id: 'blocked-path',
      name: '4. Jalur Terhalang Sepenuhnya',
      badge: 'Rute Tidak Ada',
      description:
        'Titik Goal terisolasi penuh oleh dinding rak tanpa celah. Menguji deteksi kegagalan pencarian sehingga seluruh algoritma melaporkan "Rute tidak ditemukan".',
      build() {
        const GM = getGridModel();
        const state = GM.createGridState(15, 15);
        state.start = { row: 2, col: 2 };
        state.goal = { row: 11, col: 11 };

        // Dinding pemisah penuh dari baris 0 hingga baris 14 pada kolom 7
        for (let r = 0; r < state.rows; r++) {
          state.cells[r][7] = GM.CELL_TYPE.OBSTACLE;
        }
        return state;
      },
    },
    {
      id: 'invalid-config',
      name: '5. Start / Goal Tidak Valid',
      badge: 'Uji Validasi',
      description:
        'Skenario konfigurasi cacat di mana titik Goal belum ditentukan (atau berada di atas obstacle). Menguji sistem agar menolak simulasi dan menampilkan pesan validasi.',
      build() {
        const GM = getGridModel();
        const state = GM.createGridState(15, 15);
        state.start = { row: 2, col: 2 };
        // Sengaja dikosongkan untuk menguji validasi prasyarat simulasi
        state.goal = null;
        state.cells[5][5] = GM.CELL_TYPE.OBSTACLE;
        state.cells[5][6] = GM.CELL_TYPE.OBSTACLE;
        return state;
      },
    },
  ];

  function getScenarioById(id) {
    return SCENARIOS.find((s) => s.id === id) || null;
  }

  App.Scenarios = {
    SCENARIOS,
    getScenarioById,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = App.Scenarios;
  }
})(typeof window !== 'undefined' ? window : globalThis);
