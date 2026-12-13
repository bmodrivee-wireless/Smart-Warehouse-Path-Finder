/**
 * comparisonChart.js
 * Grafik batang HTML5 Canvas murni (tanpa library eksternal) untuk membandingkan
 * performa A*, BFS, dan Greedy Best-First Search.
 */
(function (root) {
  'use strict';

  const App = (root.WarehouseApp = root.WarehouseApp || {});

  function prepareCanvas(canvas) {
    const parent = canvas.parentElement;
    const width = parent ? parent.clientWidth : 460;
    const height = parent ? parent.clientHeight : 270;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function drawEmptyChart(canvas, message) {
    const { ctx, width, height } = prepareCanvas(canvas);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#64748b';
    ctx.font = '13px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, width / 2, height / 2);
  }

  /**
   * Menggambar grafik batang berkelompok untuk membandingkan 2 metrik per algoritma.
   */
  function drawGroupedBarChart(canvas, results, seriesA, seriesB) {
    if (!results || results.length === 0) {
      drawEmptyChart(canvas, 'Jalankan perbandingan untuk menampilkan grafik.');
      return;
    }

    const { ctx, width, height } = prepareCanvas(canvas);
    ctx.clearRect(0, 0, width, height);

    const pad = { top: 34, right: 18, bottom: 42, left: 48 };
    const plotW = Math.max(80, width - pad.left - pad.right);
    const plotH = Math.max(80, height - pad.top - pad.bottom);

    const maxVal = Math.max(
      1,
      ...results.map((r) => Math.max(r[seriesA.key] || 0, r[seriesB.key] || 0))
    );

    // Legenda atas
    ctx.font = '11.5px "Inter", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    ctx.fillStyle = seriesA.color;
    ctx.fillRect(pad.left, 10, 10, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(seriesA.label, pad.left + 16, 15);

    const offsetLegendB = pad.left + 150;
    ctx.fillStyle = seriesB.color;
    ctx.fillRect(offsetLegendB, 10, 10, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(seriesB.label, offsetLegendB + 16, 15);

    // Garis kisi horizontal
    const ticks = 4;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i <= ticks; i++) {
      const y = pad.top + plotH - (i / ticks) * plotH;
      const tickVal = (maxVal * i) / ticks;

      ctx.strokeStyle = '#263140';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      const label = Number.isInteger(tickVal) ? String(tickVal) : tickVal.toFixed(2);
      ctx.fillText(label, pad.left - 8, y);
    }

    // Batang per algoritma
    const groupW = plotW / results.length;
    const barW = Math.min(34, groupW * 0.26);
    const gap = Math.max(4, barW * 0.25);

    results.forEach((res, idx) => {
      const centerX = pad.left + idx * groupW + groupW / 2;
      const valA = res[seriesA.key] || 0;
      const valB = res[seriesB.key] || 0;

      const hA = (valA / maxVal) * plotH;
      const hB = (valB / maxVal) * plotH;

      const xA = centerX - barW - gap / 2;
      const xB = centerX + gap / 2;
      const yA = pad.top + plotH - hA;
      const yB = pad.top + plotH - hB;

      // Bar A
      ctx.fillStyle = seriesA.color;
      ctx.fillRect(xA, yA, barW, hA);

      // Bar B
      ctx.fillStyle = seriesB.color;
      ctx.fillRect(xB, yB, barW, hB);

      // Nilai di atas batang
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(seriesA.format ? seriesA.format(valA) : String(valA), xA + barW / 2, yA - 8);
      ctx.fillText(seriesB.format ? seriesB.format(valB) : String(valB), xB + barW / 2, yB - 8);

      // Label nama algoritma
      const shortName =
        res.algorithmId === 'astar' ? 'A* Search' : res.algorithmId === 'bfs' ? 'BFS' : 'Greedy BFS';
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px "Inter", sans-serif';
      ctx.fillText(shortName, centerX, pad.top + plotH + 20);
    });
  }

  App.ComparisonChart = {
    drawEmptyChart,
    drawGroupedBarChart,
  };
})(typeof window !== 'undefined' ? window : globalThis);
