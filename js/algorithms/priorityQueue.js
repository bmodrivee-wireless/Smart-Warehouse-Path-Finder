/**
 * priorityQueue.js
 * Implementasi Binary Min-Heap sebagai Priority Queue untuk algoritma A* dan Greedy BFS.
 * Mendukung komparator kustom agar urutan prioritas (f-score atau h-score) fleksibel.
 */
(function (root) {
  'use strict';

  const App = (root.WarehouseApp = root.WarehouseApp || {});

  class MinHeap {
    /**
     * @param {(a: any, b: any) => number} compareFn Fungsi pembanding (negatif jika a < b)
     */
    constructor(compareFn) {
      this.heap = [];
      this.compare = compareFn || ((a, b) => a - b);
    }

    /** Mengembalikan jumlah elemen saat ini di dalam heap */
    size() {
      return this.heap.length;
    }

    /** Memeriksa apakah heap kosong */
    isEmpty() {
      return this.heap.length === 0;
    }

    /** Memasukkan elemen baru dan menjaga sifat Min-Heap (bubble up) */
    push(item) {
      this.heap.push(item);
      this._bubbleUp(this.heap.length - 1);
    }

    /** Mengeluarkan dan mengembalikan elemen dengan prioritas tertinggi (nilai terkecil) */
    pop() {
      if (this.isEmpty()) return null;
      const top = this.heap[0];
      const last = this.heap.pop();
      if (this.heap.length > 0) {
        this.heap[0] = last;
        this._sinkDown(0);
      }
      return top;
    }

    _bubbleUp(index) {
      while (index > 0) {
        const parentIdx = Math.floor((index - 1) / 2);
        if (this.compare(this.heap[index], this.heap[parentIdx]) < 0) {
          this._swap(index, parentIdx);
          index = parentIdx;
        } else {
          break;
        }
      }
    }

    _sinkDown(index) {
      const length = this.heap.length;
      while (true) {
        const leftIdx = 2 * index + 1;
        const rightIdx = 2 * index + 2;
        let smallest = index;

        if (leftIdx < length && this.compare(this.heap[leftIdx], this.heap[smallest]) < 0) {
          smallest = leftIdx;
        }
        if (rightIdx < length && this.compare(this.heap[rightIdx], this.heap[smallest]) < 0) {
          smallest = rightIdx;
        }

        if (smallest !== index) {
          this._swap(index, smallest);
          index = smallest;
        } else {
          break;
        }
      }
    }

    _swap(i, j) {
      const temp = this.heap[i];
      this.heap[i] = this.heap[j];
      this.heap[j] = temp;
    }
  }

  App.MinHeap = MinHeap;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MinHeap };
  }
})(typeof window !== 'undefined' ? window : globalThis);
