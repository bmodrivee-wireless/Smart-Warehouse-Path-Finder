/**
 * warehouseRenderer.js
 * Renderer HTML5 Canvas (top-down view) untuk simulasi gudang dan animasi robot AGV.
 * Mendukung HiDPI (devicePixelRatio), interaksi pointer (klik & seret), serta overlay pencarian.
 */
(function (root) {
  'use strict';

  const App = (root.WarehouseApp = root.WarehouseApp || {});

  class WarehouseRenderer {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {object} callbacks { onCellAction(row, col, isDrag), onHoverCell(coord|null) }
     */
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks;

      this.gridState = null;
      this.visitedSet = new Set();
      this.exploredSet = new Set();
      this.path = [];
      this.robotPos = null; // { row, col, angle }
      this.hoverCell = null;

      this.cellSize = 32;
      this.padding = 24;
      this.isPointerDown = false;
      this.lastActedKey = null;

      this._bindEvents();
    }

    setGridState(gridState) {
      this.gridState = gridState;
      this.resize();
      this.render();
    }

    setOverlays({ visitedSet, exploredSet, path, robotPos }) {
      if (visitedSet) this.visitedSet = visitedSet;
      if (exploredSet) this.exploredSet = exploredSet;
      if (path) this.path = path;
      if (robotPos !== undefined) this.robotPos = robotPos;
      this.render();
    }

    clearOverlays() {
      this.visitedSet.clear();
      this.exploredSet.clear();
      this.path = [];
      this.robotPos = null;
      this.render();
    }

    resize() {
      if (!this.gridState || !this.canvas.parentElement) return;
      const parentWidth = this.canvas.parentElement.clientWidth || 640;
      const maxCanvasSize = Math.min(parentWidth - 4, 680);
      const gridDim = Math.max(this.gridState.rows, this.gridState.cols);

      this.padding = 22;
      const available = Math.max(260, maxCanvasSize - this.padding * 2);
      this.cellSize = Math.floor(available / gridDim);

      const logicalWidth = this.gridState.cols * this.cellSize + this.padding * 2;
      const logicalHeight = this.gridState.rows * this.cellSize + this.padding * 2;
      const dpr = window.devicePixelRatio || 1;

      this.canvas.width = logicalWidth * dpr;
      this.canvas.height = logicalHeight * dpr;
      this.canvas.style.width = `${logicalWidth}px`;
      this.canvas.style.height = `${logicalHeight}px`;

      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;
    }

    _getCellFromEvent(e) {
      if (!this.gridState) return null;
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      const x = clientX - rect.left - this.padding;
      const y = clientY - rect.top - this.padding;

      const col = Math.floor(x / this.cellSize);
      const row = Math.floor(y / this.cellSize);

      if (row < 0 || row >= this.gridState.rows || col < 0 || col >= this.gridState.cols) {
        return null;
      }
      return { row, col };
    }

    _bindEvents() {
      const handleStart = (e) => {
        const cell = this._getCellFromEvent(e);
        if (!cell) return;
        this.isPointerDown = true;
        this.lastActedKey = `${cell.row},${cell.col}`;
        if (this.callbacks.onCellAction) {
          this.callbacks.onCellAction(cell.row, cell.col, false);
        }
      };

      const handleMove = (e) => {
        const cell = this._getCellFromEvent(e);
        this.hoverCell = cell;
        if (this.callbacks.onHoverCell) {
          this.callbacks.onHoverCell(cell);
        }

        if (this.isPointerDown && cell) {
          const key = `${cell.row},${cell.col}`;
          if (key !== this.lastActedKey) {
            this.lastActedKey = key;
            if (this.callbacks.onCellAction) {
              this.callbacks.onCellAction(cell.row, cell.col, true);
            }
          }
        }
        this.render();
      };

      const handleEnd = () => {
        this.isPointerDown = false;
        this.lastActedKey = null;
      };

      this.canvas.addEventListener('mousedown', handleStart);
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleEnd);

      this.canvas.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          handleStart(e);
        },
        { passive: false }
      );
      this.canvas.addEventListener(
        'touchmove',
        (e) => {
          e.preventDefault();
          handleMove(e);
        },
        { passive: false }
      );
      window.addEventListener('touchend', handleEnd);
      this.canvas.addEventListener('mouseleave', () => {
        this.hoverCell = null;
        if (this.callbacks.onHoverCell) this.callbacks.onHoverCell(null);
        this.render();
      });
    }

    render() {
      if (!this.gridState) return;
      const ctx = this.ctx;
      const { rows, cols, cells, start, goal } = this.gridState;
      const cs = this.cellSize;
      const pad = this.padding;

      ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);

      // Latar belakang lantai gudang
      ctx.fillStyle = '#0c1016';
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

      // Label indeks baris & kolom
      ctx.fillStyle = '#64748b';
      ctx.font = `500 ${Math.max(9, Math.min(11, Math.floor(cs * 0.34)))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let c = 0; c < cols; c++) {
        ctx.fillText(String(c), pad + c * cs + cs / 2, pad / 2);
      }
      for (let r = 0; r < rows; r++) {
        ctx.fillText(String(r), pad / 2, pad + r * cs + cs / 2);
      }

      // Render setiap sel
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = pad + c * cs;
          const y = pad + r * cs;
          const key = `${r},${c}`;

          // Lantai lorong dasar
          ctx.fillStyle = '#131922';
          ctx.fillRect(x, y, cs, cs);

          // Overlay Visited & Explored
          if (this.exploredSet.has(key)) {
            ctx.fillStyle = 'rgba(99, 102, 241, 0.34)';
            ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
          } else if (this.visitedSet.has(key)) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.20)';
            ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
          }

          // Rak Barang / Obstacle (top-down industrial rack look)
          if (cells[r][c] === 1) {
            const inset = Math.max(1.5, cs * 0.07);
            ctx.fillStyle = '#2b3646';
            ctx.fillRect(x + inset, y + inset, cs - inset * 2, cs - inset * 2);

            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + inset + 0.5, y + inset + 0.5, cs - inset * 2 - 1, cs - inset * 2 - 1);

            // Garis rak di tengah untuk memberi kesan rak penyimpanan top-down
            ctx.strokeStyle = '#1e2733';
            ctx.beginPath();
            ctx.moveTo(x + inset + 2, y + cs / 2);
            ctx.lineTo(x + cs - inset - 2, y + cs / 2);
            ctx.stroke();
          }

          // Garis grid tipis
          ctx.strokeStyle = '#1e2733';
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, cs, cs);
        }
      }

      // Gambar Jalur Terpilih (Optimal/Found Path)
      if (this.path && this.path.length > 1) {
        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = Math.max(3, cs * 0.22);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = 'rgba(34, 211, 238, 0.55)';
        ctx.shadowBlur = 10;

        ctx.beginPath();
        this.path.forEach((pt, idx) => {
          const px = pad + pt.col * cs + cs / 2;
          const py = pad + pt.row * cs + cs / 2;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Titik Start (Docking Bay S)
      if (start) {
        this._drawMarker(start.row, start.col, '#10b981', 'S');
      }

      // Titik Goal (Target Bay G)
      if (goal) {
        this._drawMarker(goal.row, goal.col, '#f59e0b', 'G');
      }

      // Highlight Hover
      if (this.hoverCell) {
        const hx = pad + this.hoverCell.col * cs;
        const hy = pad + this.hoverCell.row * cs;
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(hx + 1, hy + 1, cs - 2, cs - 2);
      }

      // Robot AGV (Animated Top-Down View)
      const robotCoord = this.robotPos || (start ? { row: start.row, col: start.col, angle: 0 } : null);
      if (robotCoord) {
        this._drawRobot(robotCoord.row, robotCoord.col, robotCoord.angle || 0);
      }
    }

    _drawMarker(row, col, color, label) {
      const ctx = this.ctx;
      const cs = this.cellSize;
      const x = this.padding + col * cs;
      const y = this.padding + row * cs;
      const inset = Math.max(2, cs * 0.1);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x + inset, y + inset, cs - inset * 2, cs - inset * 2, Math.max(3, cs * 0.16));
      ctx.fill();

      ctx.fillStyle = '#071018';
      ctx.font = `700 ${Math.max(10, Math.floor(cs * 0.44))}px "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + cs / 2, y + cs / 2 + 0.5);
    }

    _drawRobot(row, col, angle) {
      const ctx = this.ctx;
      const cs = this.cellSize;
      const cx = this.padding + col * cs + cs / 2;
      const cy = this.padding + row * cs + cs / 2;
      const radius = Math.max(6, cs * 0.34);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Badan AGV robot
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = Math.max(1.8, cs * 0.08);
      ctx.shadowColor = 'rgba(34, 211, 238, 0.65)';
      ctx.shadowBlur = 8;

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Indikator arah depan robot (panah/visor cyan)
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(radius * 0.65, 0);
      ctx.lineTo(-radius * 0.2, -radius * 0.42);
      ctx.lineTo(-radius * 0.2, radius * 0.42);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  App.WarehouseRenderer = WarehouseRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
