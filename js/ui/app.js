/**
 * app.js
 * Kontroler utama UI Smart Warehouse Path Finder.
 * Menghubungkan GridModel, Scenarios, AlgorithmRunner, WarehouseRenderer, dan ComparisonChart.
 */
(function (root) {
  'use strict';

  const App = (root.WarehouseApp = root.WarehouseApp || {});

  document.addEventListener('DOMContentLoaded', () => {
    const { GridModel, Scenarios, AlgorithmRunner, WarehouseRenderer, ComparisonChart } = App;

    // State aplikasi
    const state = {
      activeView: 'dashboard',
      grid: Scenarios.getScenarioById('dense-racks').build(),
      activeTool: 'obstacle', // 'obstacle' | 'erase' | 'start' | 'goal'
      selectedAlgo: 'astar',
      speedLevel: 3, // 1..5
      lastResult: null,
      history: [],
      comparisonResults: [],
      playback: {
        status: 'idle', // 'idle' | 'searching' | 'paused' | 'animating_robot' | 'completed'
        result: null,
        stepIndex: 0,
        visitedSet: new Set(),
        exploredSet: new Set(),
        timerId: null,
        rafId: null,
      },
    };

    // Referensi DOM
    const dom = {
      sidebar: document.getElementById('sidebar'),
      sidebarBackdrop: document.getElementById('sidebarBackdrop'),
      mobileMenuBtn: document.getElementById('mobileMenuBtn'),
      mobileActiveAlgoBadge: document.getElementById('mobileActiveAlgoBadge'),
      navBtns: document.querySelectorAll('.nav-item-btn'),
      views: {
        dashboard: document.getElementById('view-dashboard'),
        simulation: document.getElementById('view-simulation'),
        comparison: document.getElementById('view-comparison'),
        documentation: document.getElementById('view-documentation'),
      },

      // Dashboard
      dashGoSimBtn: document.getElementById('dashGoSimBtn'),
      dashRunCompareBtn: document.getElementById('dashRunCompareBtn'),
      dashStatusBadge: document.getElementById('dashStatusBadge'),
      dashAlgoName: document.getElementById('dashAlgoName'),
      dashAlgoFormula: document.getElementById('dashAlgoFormula'),
      dashVisitedExplored: document.getElementById('dashVisitedExplored'),
      dashStepsLength: document.getElementById('dashStepsLength'),
      dashExecTime: document.getElementById('dashExecTime'),
      dashGridSummary: document.getElementById('dashGridSummary'),
      dashHistoryContainer: document.getElementById('dashHistoryContainer'),
      dashMapValidityBadge: document.getElementById('dashMapValidityBadge'),
      dashDimText: document.getElementById('dashDimText'),
      dashStartText: document.getElementById('dashStartText'),
      dashGoalText: document.getElementById('dashGoalText'),
      dashObsText: document.getElementById('dashObsText'),
      dashQuickScenarios: document.getElementById('dashQuickScenarios'),

      // Simulasi
      warehouseCanvas: document.getElementById('warehouseCanvas'),
      scenarioSelect: document.getElementById('scenarioSelect'),
      goCompareFromSimBtn: document.getElementById('goCompareFromSimBtn'),
      simAlertBanner: document.getElementById('simAlertBanner'),
      simAlertTitle: document.getElementById('simAlertTitle'),
      simAlertMessage: document.getElementById('simAlertMessage'),
      simMetricAlgo: document.getElementById('simMetricAlgo'),
      simMetricVisited: document.getElementById('simMetricVisited'),
      simMetricExplored: document.getElementById('simMetricExplored'),
      simMetricSteps: document.getElementById('simMetricSteps'),
      simMetricLength: document.getElementById('simMetricLength'),
      simMetricTime: document.getElementById('simMetricTime'),
      simStatusBadge: document.getElementById('simStatusBadge'),
      simStepProgressText: document.getElementById('simStepProgressText'),
      hoverCoordReadout: document.getElementById('hoverCoordReadout'),
      toolBtns: document.querySelectorAll('.tool-btn'),
      gridSizeSelect: document.getElementById('gridSizeSelect'),
      randomWarehouseBtn: document.getElementById('randomWarehouseBtn'),
      clearObstaclesBtn: document.getElementById('clearObstaclesBtn'),
      algoSelect: document.getElementById('algoSelect'),
      algoHintBox: document.getElementById('algoHintBox'),
      speedRange: document.getElementById('speedRange'),
      speedValueLabel: document.getElementById('speedValueLabel'),
      startSimBtn: document.getElementById('startSimBtn'),
      stepSimBtn: document.getElementById('stepSimBtn'),
      pauseSimBtn: document.getElementById('pauseSimBtn'),
      resetSimBtn: document.getElementById('resetSimBtn'),

      // Perbandingan
      runComparisonBtn: document.getElementById('runComparisonBtn'),
      cmpAlertBanner: document.getElementById('cmpAlertBanner'),
      cmpAlertMessage: document.getElementById('cmpAlertMessage'),
      cmpMapMeta: document.getElementById('cmpMapMeta'),
      comparisonTableBody: document.getElementById('comparisonTableBody'),
      cmpInsightBox: document.getElementById('cmpInsightBox'),
      cmpInsightText: document.getElementById('cmpInsightText'),
      nodesChartCanvas: document.getElementById('nodesChartCanvas'),
      stepsTimeChartCanvas: document.getElementById('stepsTimeChartCanvas'),

      toast: document.getElementById('toast'),
    };

    // Toast helper
    let toastTimer = null;
    function showToast(message) {
      dom.toast.textContent = message;
      dom.toast.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        dom.toast.classList.remove('is-visible');
      }, 2800);
    }

    // Inisialisasi Canvas Renderer
    const renderer = new WarehouseRenderer(dom.warehouseCanvas, {
      onCellAction(row, col) {
        if (state.playback.status === 'searching' || state.playback.status === 'animating_robot') {
          showToast('Hentikan atau reset simulasi sebelum mengedit peta.');
          return;
        }
        // Bersihkan hasil pencarian sebelumnya saat peta diubah
        if (state.playback.status !== 'idle') {
          resetSimulationOverlays();
        }

        let res = { ok: true };
        if (state.activeTool === 'obstacle') {
          res = GridModel.setObstacle(state.grid, row, col, true);
        } else if (state.activeTool === 'erase') {
          res = GridModel.setObstacle(state.grid, row, col, false);
        } else if (state.activeTool === 'start') {
          res = GridModel.setStart(state.grid, row, col);
        } else if (state.activeTool === 'goal') {
          res = GridModel.setGoal(state.grid, row, col);
        }

        if (!res.ok) {
          showToast(res.message);
          return;
        }

        renderer.setGridState(state.grid);
        syncDashboardMapStatus();
        hideSimAlert();
      },
      onHoverCell(coord) {
        if (!coord) {
          dom.hoverCoordReadout.textContent = 'Sel: (-, -) | Status: -';
          return;
        }
        const { row, col } = coord;
        let status = 'Lorong';
        if (GridModel.isSameCoord(state.grid.start, coord)) status = 'Start';
        else if (GridModel.isSameCoord(state.grid.goal, coord)) status = 'Goal';
        else if (state.grid.cells[row][col] === GridModel.CELL_TYPE.OBSTACLE) status = 'Rak/Obstacle';

        dom.hoverCoordReadout.textContent = `Sel: (${row}, ${col}) | ${status}`;
      },
    });

    // Navigasi antar halaman
    function switchView(viewName) {
      state.activeView = viewName;
      Object.entries(dom.views).forEach(([key, el]) => {
        el.classList.toggle('is-active', key === viewName);
      });
      dom.navBtns.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.view === viewName);
      });
      closeMobileDrawer();

      if (viewName === 'simulation') {
        requestAnimationFrame(() => renderer.resize() || renderer.render());
      } else if (viewName === 'comparison') {
        requestAnimationFrame(() => renderComparisonCharts());
      }
    }

    function closeMobileDrawer() {
      dom.sidebar.classList.remove('is-open');
      dom.sidebarBackdrop.classList.remove('is-open');
    }

    dom.mobileMenuBtn.addEventListener('click', () => {
      dom.sidebar.classList.toggle('is-open');
      dom.sidebarBackdrop.classList.toggle('is-open');
    });
    dom.sidebarBackdrop.addEventListener('click', closeMobileDrawer);

    dom.navBtns.forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    dom.dashGoSimBtn.addEventListener('click', () => switchView('simulation'));
    dom.dashRunCompareBtn.addEventListener('click', () => {
      switchView('comparison');
      executeComparison();
    });
    dom.goCompareFromSimBtn.addEventListener('click', () => {
      switchView('comparison');
      executeComparison();
    });

    // Pengaturan Skenario
    function populateScenarios() {
      Scenarios.SCENARIOS.forEach((sc) => {
        const opt = document.createElement('option');
        opt.value = sc.id;
        opt.textContent = sc.name;
        dom.scenarioSelect.appendChild(opt);

        const quickBtn = document.createElement('button');
        quickBtn.type = 'button';
        quickBtn.className = 'btn btn-sm';
        quickBtn.textContent = sc.name;
        quickBtn.addEventListener('click', () => {
          loadScenario(sc.id);
          switchView('simulation');
        });
        dom.dashQuickScenarios.appendChild(quickBtn);
      });
      dom.scenarioSelect.value = 'dense-racks';
    }

    function loadScenario(scenarioId) {
      const sc = Scenarios.getScenarioById(scenarioId);
      if (!sc) return;
      stopPlaybackTimers();
      state.grid = sc.build();
      dom.gridSizeSelect.value = String(state.grid.rows);
      dom.scenarioSelect.value = sc.id;
      resetSimulationOverlays();
      renderer.setGridState(state.grid);
      syncDashboardMapStatus();

      const validation = GridModel.validateGrid(state.grid);
      if (!validation.valid) {
        showSimAlert('error', 'Konfigurasi Tidak Valid:', validation.errors.join(' '));
      } else {
        showSimAlert('info', `${sc.name}:`, sc.description);
      }
    }

    dom.scenarioSelect.addEventListener('change', (e) => {
      if (e.target.value) loadScenario(e.target.value);
    });

    // Alert Helpers
    function showSimAlert(type, title, message) {
      dom.simAlertBanner.className = `alert-banner is-visible is-${type}`;
      dom.simAlertTitle.textContent = title;
      dom.simAlertMessage.textContent = message;
    }

    function hideSimAlert() {
      dom.simAlertBanner.className = 'alert-banner';
    }

    // Editor Alat & Grid
    dom.toolBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTool = btn.dataset.tool;
        dom.toolBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });

    dom.gridSizeSelect.addEventListener('change', (e) => {
      const size = parseInt(e.target.value, 10);
      stopPlaybackTimers();
      state.grid = GridModel.createGridState(size, size);
      dom.scenarioSelect.value = '';
      resetSimulationOverlays();
      renderer.setGridState(state.grid);
      syncDashboardMapStatus();
      hideSimAlert();
    });

    dom.randomWarehouseBtn.addEventListener('click', () => {
      stopPlaybackTimers();
      const size = parseInt(dom.gridSizeSelect.value, 10) || 15;
      state.grid = GridModel.generateRandomWarehouse(size, size);
      dom.scenarioSelect.value = '';
      resetSimulationOverlays();
      renderer.setGridState(state.grid);
      syncDashboardMapStatus();
      hideSimAlert();
      showToast('Konfigurasi gudang acak berhasil dibuat.');
    });

    dom.clearObstaclesBtn.addEventListener('click', () => {
      stopPlaybackTimers();
      GridModel.clearObstacles(state.grid);
      dom.scenarioSelect.value = '';
      resetSimulationOverlays();
      renderer.setGridState(state.grid);
      syncDashboardMapStatus();
      hideSimAlert();
    });

    // Pemilih Algoritma
    const ALGO_HINTS = {
      astar:
        'A* menggabungkan biaya aktual g(n) dan estimasi heuristik Manhattan h(n), menjamin jalur paling optimal pada bobot langkah seragam.',
      bfs:
        'BFS menjelajahi grid lapis demi lapis (FIFO). Menjamin langkah minimum tanpa heuristik, tetapi mengeksplorasi lebih banyak sel.',
      greedy:
        'Greedy Best-First Search hanya melihat nilai heuristik h(n). Cepat pada area terbuka, namun tidak menjamin jalur optimal pada rintangan berliku.',
    };

    dom.algoSelect.addEventListener('change', (e) => {
      state.selectedAlgo = e.target.value;
      const meta = AlgorithmRunner.ALGORITHM_META[state.selectedAlgo];
      dom.algoHintBox.textContent = ALGO_HINTS[state.selectedAlgo];
      dom.simMetricAlgo.textContent = meta.name;
      dom.mobileActiveAlgoBadge.textContent = meta.shortName;
      if (state.playback.status !== 'idle') {
        resetSimulationOverlays();
      }
    });

    // Kecepatan
    const SPEED_LABELS = { 1: 'Sangat Lambat', 2: 'Lambat', 3: 'Sedang', 4: 'Cepat', 5: 'Instan' };
    const SPEED_DELAY_MS = { 1: 95, 2: 50, 3: 24, 4: 8, 5: 1 };

    dom.speedRange.addEventListener('input', (e) => {
      state.speedLevel = parseInt(e.target.value, 10);
      dom.speedValueLabel.textContent = SPEED_LABELS[state.speedLevel];
    });

    // Playback & Animasi Robot
    function stopPlaybackTimers() {
      if (state.playback.timerId) {
        clearTimeout(state.playback.timerId);
        state.playback.timerId = null;
      }
      if (state.playback.rafId) {
        cancelAnimationFrame(state.playback.rafId);
        state.playback.rafId = null;
      }
    }

    function resetSimulationOverlays() {
      stopPlaybackTimers();
      state.playback.status = 'idle';
      state.playback.result = null;
      state.playback.stepIndex = 0;
      state.playback.visitedSet = new Set();
      state.playback.exploredSet = new Set();

      renderer.clearOverlays();
      updateSimStatusBadge('Siap Dijalankan', 'badge-neutral');
      dom.simStepProgressText.textContent = '';
      dom.pauseSimBtn.disabled = true;
      dom.pauseSimBtn.textContent = 'Jeda';
      updateSimMetricsDisplay(null);
    }

    function updateSimStatusBadge(text, badgeClass) {
      dom.simStatusBadge.textContent = text;
      dom.simStatusBadge.className = `badge ${badgeClass}`;
    }

    function updateSimMetricsDisplay(res) {
      const meta = AlgorithmRunner.ALGORITHM_META[state.selectedAlgo];
      dom.simMetricAlgo.textContent = res ? res.algorithmName : meta.name;
      dom.simMetricVisited.textContent = res ? String(res.visitedNodes) : '0';
      dom.simMetricExplored.textContent = res ? String(res.exploredNodes) : '0';
      dom.simMetricSteps.textContent = res ? String(res.totalSteps) : '0';
      dom.simMetricLength.textContent = res ? String(res.pathLength) : '0';
      dom.simMetricTime.textContent = res ? res.executionTimeMs.toFixed(3) : '0.000';
    }

    function prepareSimulationRun() {
      const run = AlgorithmRunner.runAlgorithm(state.selectedAlgo, state.grid);
      if (!run.valid) {
        showSimAlert('error', 'Simulasi Ditolak:', run.errors.join(' '));
        updateSimStatusBadge('Konfigurasi Tidak Valid', 'badge-error');
        return null;
      }
      hideSimAlert();
      state.playback.result = run.result;
      state.playback.stepIndex = 0;
      state.playback.visitedSet = new Set();
      state.playback.exploredSet = new Set();
      updateSimMetricsDisplay(run.result);
      recordResultToHistory(run.result);
      return run.result;
    }

    function applySingleSearchStep() {
      const pb = state.playback;
      if (!pb.result || pb.stepIndex >= pb.result.steps.length) return false;

      const step = pb.result.steps[pb.stepIndex++];
      const key = `${step.row},${step.col}`;
      if (step.type === 'visit') {
        pb.visitedSet.add(key);
      } else if (step.type === 'explore') {
        pb.exploredSet.add(key);
      }

      dom.simStepProgressText.textContent = `Langkah visualisasi: ${pb.stepIndex}/${pb.result.steps.length}`;
      renderer.setOverlays({
        visitedSet: pb.visitedSet,
        exploredSet: pb.exploredSet,
        path: [],
        robotPos: state.grid.start ? { ...state.grid.start, angle: 0 } : null,
      });
      return pb.stepIndex < pb.result.steps.length;
    }

    function finishSearchVisualization() {
      const res = state.playback.result;
      if (!res) return;

      if (res.status === 'not_found') {
        state.playback.status = 'completed';
        dom.pauseSimBtn.disabled = true;
        updateSimStatusBadge('Rute Tidak Ditemukan', 'badge-error');
        showSimAlert(
          'error',
          'Rute Tidak Ditemukan:',
          `Algoritma ${res.algorithmName} telah mengeksplorasi ${res.exploredNodes} node yang terjangkau, tetapi tidak ada jalur menuju Goal.`
        );
        renderer.setOverlays({
          visitedSet: state.playback.visitedSet,
          exploredSet: state.playback.exploredSet,
          path: [],
          robotPos: state.grid.start ? { ...state.grid.start, angle: 0 } : null,
        });
        return;
      }

      updateSimStatusBadge('Menggerakkan Robot...', 'badge-cyan');
      animateRobotAlongPath(res.path);
    }

    function animateRobotAlongPath(path) {
      if (!path || path.length < 2) {
        state.playback.status = 'completed';
        dom.pauseSimBtn.disabled = true;
        updateSimStatusBadge('Jalur Ditemukan', 'badge-success');
        return;
      }

      state.playback.status = 'animating_robot';
      dom.pauseSimBtn.disabled = true;

      const msPerSegment = Math.max(45, SPEED_DELAY_MS[state.speedLevel] * 3.2);
      const totalSegments = path.length - 1;
      let startTime = null;

      function frame(ts) {
        if (!startTime) startTime = ts;
        const elapsed = ts - startTime;
        const rawProgress = elapsed / msPerSegment;
        const segIdx = Math.min(totalSegments - 1, Math.floor(rawProgress));
        const t = Math.min(1, rawProgress - segIdx);

        const from = path[segIdx];
        const to = path[segIdx + 1];
        const row = from.row + (to.row - from.row) * t;
        const col = from.col + (to.col - from.col) * t;
        const angle = Math.atan2(to.row - from.row, to.col - from.col);

        renderer.setOverlays({
          visitedSet: state.playback.visitedSet,
          exploredSet: state.playback.exploredSet,
          path,
          robotPos: { row, col, angle },
        });

        if (rawProgress < totalSegments) {
          state.playback.rafId = requestAnimationFrame(frame);
        } else {
          state.playback.status = 'completed';
          const last = path[path.length - 1];
          const prev = path[path.length - 2];
          renderer.setOverlays({
            visitedSet: state.playback.visitedSet,
            exploredSet: state.playback.exploredSet,
            path,
            robotPos: {
              row: last.row,
              col: last.col,
              angle: Math.atan2(last.row - prev.row, last.col - prev.col),
            },
          });
          updateSimStatusBadge('Rute Selesai Ditempuh', 'badge-success');
        }
      }

      state.playback.rafId = requestAnimationFrame(frame);
    }

    function runPlaybackLoop() {
      if (state.playback.status !== 'searching') return;
      const hasMore = applySingleSearchStep();
      if (hasMore) {
        const delay = SPEED_DELAY_MS[state.speedLevel];
        state.playback.timerId = setTimeout(runPlaybackLoop, delay);
      } else {
        finishSearchVisualization();
      }
    }

    dom.startSimBtn.addEventListener('click', () => {
      stopPlaybackTimers();
      resetSimulationOverlays();
      const res = prepareSimulationRun();
      if (!res) return;

      state.playback.status = 'searching';
      dom.pauseSimBtn.disabled = false;
      dom.pauseSimBtn.textContent = 'Jeda';
      updateSimStatusBadge('Mencari Jalur...', 'badge-cyan');
      runPlaybackLoop();
    });

    dom.stepSimBtn.addEventListener('click', () => {
      if (state.playback.status === 'animating_robot') return;
      if (state.playback.status === 'idle' || state.playback.status === 'completed') {
        resetSimulationOverlays();
        const res = prepareSimulationRun();
        if (!res) return;
        state.playback.status = 'paused';
        dom.pauseSimBtn.disabled = false;
        dom.pauseSimBtn.textContent = 'Lanjutkan';
        updateSimStatusBadge('Mode Langkah demi Langkah', 'badge-warning');
      } else if (state.playback.status === 'searching') {
        stopPlaybackTimers();
        state.playback.status = 'paused';
        dom.pauseSimBtn.textContent = 'Lanjutkan';
        updateSimStatusBadge('Dijeda', 'badge-warning');
      }

      const hasMore = applySingleSearchStep();
      if (!hasMore) {
        finishSearchVisualization();
      }
    });

    dom.pauseSimBtn.addEventListener('click', () => {
      if (state.playback.status === 'searching') {
        stopPlaybackTimers();
        state.playback.status = 'paused';
        dom.pauseSimBtn.textContent = 'Lanjutkan';
        updateSimStatusBadge('Dijeda', 'badge-warning');
      } else if (state.playback.status === 'paused') {
        state.playback.status = 'searching';
        dom.pauseSimBtn.textContent = 'Jeda';
        updateSimStatusBadge('Mencari Jalur...', 'badge-cyan');
        runPlaybackLoop();
      }
    });

    dom.resetSimBtn.addEventListener('click', () => {
      resetSimulationOverlays();
      hideSimAlert();
      showToast('Simulasi dikembalikan ke kondisi awal.');
    });

    // Dashboard Sync & Riwayat
    function countObstacles(gridState) {
      let count = 0;
      for (let r = 0; r < gridState.rows; r++) {
        for (let c = 0; c < gridState.cols; c++) {
          if (gridState.cells[r][c] === GridModel.CELL_TYPE.OBSTACLE) count++;
        }
      }
      return count;
    }

    function syncDashboardMapStatus() {
      const obsCount = countObstacles(state.grid);
      const validation = GridModel.validateGrid(state.grid);

      dom.dashDimText.textContent = `${state.grid.rows} × ${state.grid.cols}`;
      dom.dashStartText.textContent = state.grid.start
        ? `(${state.grid.start.row}, ${state.grid.start.col})`
        : 'Belum ditentukan';
      dom.dashGoalText.textContent = state.grid.goal
        ? `(${state.grid.goal.row}, ${state.grid.goal.col})`
        : 'Belum ditentukan';
      dom.dashObsText.textContent = `${obsCount} sel`;
      dom.dashGridSummary.textContent = `Grid ${state.grid.rows}×${state.grid.cols} • ${obsCount} obstacle`;

      if (validation.valid) {
        dom.dashMapValidityBadge.textContent = 'Valid';
        dom.dashMapValidityBadge.className = 'badge badge-success';
      } else {
        dom.dashMapValidityBadge.textContent = 'Tidak Valid';
        dom.dashMapValidityBadge.className = 'badge badge-error';
      }
    }

    function recordResultToHistory(res) {
      state.lastResult = res;
      const meta = AlgorithmRunner.ALGORITHM_META[res.algorithmId];

      // Update kartu KPI Dashboard
      dom.dashAlgoName.textContent = res.algorithmName;
      dom.dashAlgoFormula.textContent = `${meta.formula} • ${meta.optimalNote}`;
      dom.dashVisitedExplored.textContent = `${res.visitedNodes} / ${res.exploredNodes}`;
      dom.dashStepsLength.textContent = `${res.totalSteps} / ${res.pathLength}`;
      dom.dashExecTime.textContent = `${res.executionTimeMs.toFixed(3)} ms`;

      if (res.status === 'found') {
        dom.dashStatusBadge.textContent = 'Berhasil';
        dom.dashStatusBadge.className = 'badge badge-success';
      } else {
        dom.dashStatusBadge.textContent = 'Tidak Ditemukan';
        dom.dashStatusBadge.className = 'badge badge-error';
      }

      // Tambahkan ke riwayat sesi (maks 8 entri terbaru)
      state.history.unshift({
        time: new Date().toLocaleTimeString('id-ID', { hour12: false }),
        algorithmName: res.algorithmName,
        status: res.status,
        visitedNodes: res.visitedNodes,
        exploredNodes: res.exploredNodes,
        totalSteps: res.totalSteps,
        executionTimeMs: res.executionTimeMs,
      });
      if (state.history.length > 8) state.history.pop();
      renderDashboardHistory();
    }

    function renderDashboardHistory() {
      if (state.history.length === 0) return;
      const rowsHtml = state.history
        .map(
          (item) => `
          <tr>
            <td style="font-family:var(--font-mono);color:var(--text-muted);">${item.time}</td>
            <td><strong>${item.algorithmName}</strong></td>
            <td>
              <span class="badge ${item.status === 'found' ? 'badge-success' : 'badge-error'}">
                ${item.status === 'found' ? 'Ditemukan' : 'Tidak Ada'}
              </span>
            </td>
            <td class="num">${item.visitedNodes}</td>
            <td class="num">${item.exploredNodes}</td>
            <td class="num">${item.totalSteps}</td>
            <td class="num">${item.executionTimeMs.toFixed(3)}</td>
          </tr>
        `
        )
        .join('');

      dom.dashHistoryContainer.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Algoritma</th>
              <th>Status</th>
              <th class="num">Dikunjungi</th>
              <th class="num">Dieksplorasi</th>
              <th class="num">Langkah</th>
              <th class="num">Durasi (ms)</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      `;
    }

    // Perbandingan Algoritma
    function executeComparison() {
      const cmp = AlgorithmRunner.runComparison(state.grid);
      if (!cmp.valid) {
        dom.cmpAlertBanner.className = 'alert-banner is-visible is-error';
        dom.cmpAlertMessage.textContent = cmp.errors.join(' ');
        state.comparisonResults = [];
        dom.cmpInsightBox.style.display = 'none';
        dom.comparisonTableBody.innerHTML = `
          <tr><td colspan="9" class="empty-state">Perbandingan dibatalkan: ${cmp.errors.join(' ')}</td></tr>
        `;
        renderComparisonCharts();
        return;
      }

      dom.cmpAlertBanner.className = 'alert-banner';
      state.comparisonResults = cmp.results;
      dom.cmpMapMeta.textContent = `Grid ${state.grid.rows}×${state.grid.cols} • ${countObstacles(state.grid)} obstacle`;

      // Catat hasil terakhir ke dashboard
      cmp.results.forEach((r) => recordResultToHistory(r));

      renderComparisonTable(cmp.results);
      renderComparisonInsight(cmp.results);
      renderComparisonCharts();
    }

    function renderComparisonTable(results) {
      dom.comparisonTableBody.innerHTML = results
        .map(
          (res) => `
          <tr>
            <td><strong>${res.algorithmName}</strong></td>
            <td>
              <span class="badge ${res.status === 'found' ? 'badge-success' : 'badge-error'}">
                ${res.status === 'found' ? 'Berhasil' : 'Rute Tidak Ditemukan'}
              </span>
            </td>
            <td class="num">${res.visitedNodes}</td>
            <td class="num">${res.exploredNodes}</td>
            <td class="num">${res.totalSteps}</td>
            <td class="num">${res.pathLength}</td>
            <td class="num">${res.executionTimeMs.toFixed(3)}</td>
            <td>
              <span class="badge ${res.isOptimalGuaranteed ? 'badge-cyan' : 'badge-warning'}">
                ${res.isOptimalGuaranteed ? 'Dijamin Optimal' : 'Tidak Dijamin'}
              </span>
            </td>
            <td>
              <button class="btn btn-sm preview-algo-btn" data-algo="${res.algorithmId}" type="button">
                Visualisasikan
              </button>
            </td>
          </tr>
        `
        )
        .join('');

      dom.comparisonTableBody.querySelectorAll('.preview-algo-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const algoId = btn.dataset.algo;
          state.selectedAlgo = algoId;
          dom.algoSelect.value = algoId;
          dom.algoHintBox.textContent = ALGO_HINTS[algoId];
          dom.mobileActiveAlgoBadge.textContent = AlgorithmRunner.ALGORITHM_META[algoId].shortName;
          switchView('simulation');
          dom.startSimBtn.click();
        });
      });
    }

    function renderComparisonInsight(results) {
      const [astar, bfs, greedy] = results;
      dom.cmpInsightBox.style.display = 'block';

      if (astar.status === 'not_found') {
        dom.cmpInsightText.textContent =
          'Ketiga algoritma tidak menemukan jalur menuju Goal karena target terisolasi penuh oleh obstacle. ' +
          `A* mengeksplorasi ${astar.exploredNodes} node, BFS ${bfs.exploredNodes} node, dan Greedy ${greedy.exploredNodes} node sebelum memastikan tidak ada rute.`;
        return;
      }

      const optimalityDiff = greedy.totalSteps - astar.totalSteps;
      const efficiencyNote =
        astar.exploredNodes < bfs.exploredNodes
          ? `A* mengeksplorasi lebih sedikit node (${astar.exploredNodes}) dibanding BFS (${bfs.exploredNodes}) berkat panduan heuristik Manhattan.`
          : `Pada konfigurasi ini, A* mengeksplorasi ${astar.exploredNodes} node sedangkan BFS ${bfs.exploredNodes} node.`;

      const greedyNote =
        optimalityDiff > 0
          ? `Greedy BFS menghasilkan jalur lebih panjang (${greedy.totalSteps} langkah, selisih +${optimalityDiff} langkah dari jalur optimal ${astar.totalSteps} langkah) karena mengabaikan biaya g(n).`
          : `Pada peta ini Greedy BFS kebetulan mencapai panjang langkah yang sama (${greedy.totalSteps} langkah), meskipun secara teoritis tidak menjamin optimalitas.`;

      dom.cmpInsightText.textContent = `${efficiencyNote} ${greedyNote}`;
    }

    function renderComparisonCharts() {
      const results = state.comparisonResults;
      ComparisonChart.drawGroupedBarChart(
        dom.nodesChartCanvas,
        results,
        { key: 'visitedNodes', label: 'Node Dikunjungi', color: '#38bdf8' },
        { key: 'exploredNodes', label: 'Node Dieksplorasi', color: '#6366f1' }
      );
      ComparisonChart.drawGroupedBarChart(
        dom.stepsTimeChartCanvas,
        results,
        { key: 'totalSteps', label: 'Total Langkah', color: '#22d3ee' },
        {
          key: 'executionTimeMs',
          label: 'Waktu (ms)',
          color: '#f59e0b',
          format: (v) => v.toFixed(2),
        }
      );
    }

    dom.runComparisonBtn.addEventListener('click', executeComparison);

    // Resize listener agar Canvas tetap tajam saat ukuran layar berubah
    window.addEventListener('resize', () => {
      if (state.activeView === 'simulation') {
        renderer.resize();
        renderer.render();
      } else if (state.activeView === 'comparison') {
        renderComparisonCharts();
      }
    });

    // Inisialisasi Awal
    populateScenarios();
    renderer.setGridState(state.grid);
    syncDashboardMapStatus();
    renderComparisonCharts();
  });
})(typeof window !== 'undefined' ? window : globalThis);
