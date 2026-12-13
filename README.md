# Smart Warehouse Path Finder

Aplikasi simulasi pencarian jalur robot pada lingkungan gudang menggunakan tiga algoritma *Intelligent Search*: **A\\***, **Breadth-First Search (BFS)**, dan **Greedy Best-First Search**. Proyek ini dibuat sebagai aplikasi berbasis web untuk Proyek UAS Kecerdasan Buatan.

## 1. Gambaran Umum

Smart Warehouse Path Finder menyimulasikan robot yang bergerak dari titik **Start** menuju titik **Goal** pada peta gudang berbentuk grid. Sel-sel penghalang (*obstacle*) mewakili rak atau benda yang tidak dapat dilewati robot.

Pengguna dapat memilih skenario, menentukan algoritma pencarian, menjalankan simulasi, melihat proses pencarian dan jalur yang ditemukan, serta membandingkan hasil ketiga algoritma.

Aplikasi berjalan di sisi browser dan tidak memerlukan backend atau database eksternal.

## 2. Fitur Utama

- Dashboard untuk menampilkan ringkasan hasil simulasi.
- Simulasi gudang berbasis grid.
- Pemilihan skenario pengujian yang telah disediakan.
- Pencarian jalur menggunakan A*, BFS, dan Greedy Best-First Search.
- Visualisasi proses pencarian dan pergerakan robot.
- Pengaturan simulasi langkah demi langkah, jeda, dan reset.
- Informasi metrik, seperti node yang dikunjungi/dieksplorasi, jumlah langkah, panjang jalur, dan waktu eksekusi.
- Perbandingan hasil dari ketiga algoritma pada peta yang sama.
- Dokumentasi singkat di dalam aplikasi.

## 3. Algoritma yang Digunakan

### A* Search

A* menentukan prioritas node menggunakan fungsi:

```text
f(n) = g(n) + h(n)
```

- `g(n)` adalah biaya dari titik awal menuju node saat ini.
- `h(n)` adalah estimasi biaya dari node saat ini menuju tujuan.
- Proyek ini menggunakan heuristik Manhattan Distance.

Pada grid dengan gerakan empat arah dan biaya setiap langkah yang sama, heuristik Manhattan dapat digunakan untuk mencari jalur terpendek.

### Breadth-First Search (BFS)

BFS menelusuri node berdasarkan urutan antrean (*FIFO*), dimulai dari node awal dan melebar ke tetangga pada setiap tingkat. Pada grid dengan biaya setiap langkah yang sama, BFS dapat menemukan jalur dengan jumlah langkah minimum.

### Greedy Best-First Search

Greedy Best-First Search memilih node berdasarkan nilai heuristik `h(n)` yang paling kecil, yaitu node yang diperkirakan paling dekat dengan tujuan. Algoritma ini dapat mengarahkan pencarian menuju tujuan dengan cepat, tetapi tidak menjamin jalur terpendek karena tidak memperhitungkan seluruh biaya perjalanan dari titik awal.

## 4. Skenario Pengujian Bawaan

Aplikasi menyediakan lima skenario berikut:

| No. | Skenario | Tujuan Pengujian |
|---|---|---|
| 1 | Jalur Terbuka | Menguji pencarian pada area yang relatif terbuka dan membandingkan pola eksplorasi algoritma. |
| 2 | Gudang Banyak Obstacle | Menguji navigasi pada susunan rak dan lorong yang lebih padat. |
| 3 | Jalur Berliku & Jebakan Konkaf | Menguji perilaku algoritma pada rintangan berbentuk jebakan. |
| 4 | Jalur Terhalang Sepenuhnya | Memastikan algoritma dapat melaporkan bahwa jalur tidak ditemukan. |
| 5 | Start / Goal Tidak Valid | Memastikan konfigurasi yang tidak memenuhi syarat ditolak melalui validasi. |

## 5. Struktur Folder

```text
warehouse-path-finder/
├── index.html
├── README.md
├── css/
│   ├── tokens.css
│   ├── layout.css
│   └── components.css
├── js/
│   ├── algorithms/
│   │   ├── astar.js
│   │   ├── bfs.js
│   │   ├── greedy.js
│   │   ├── index.js
│   │   └── priorityQueue.js
│   ├── core/
│   │   ├── gridModel.js
│   │   └── scenarios.js
│   └── ui/
│       ├── app.js
│       ├── comparisonChart.js
│       └── warehouseRenderer.js
└── tests/
    └── algorithms.test.js
```

Keterangan folder:

- `css/`: pengaturan tema, tata letak, dan komponen antarmuka.
- `js/algorithms/`: implementasi algoritma pencarian dan struktur antrean prioritas.
- `js/core/`: model grid, validasi peta, generator gudang, dan skenario pengujian.
- `js/ui/`: pengelolaan antarmuka, visualisasi gudang, dan grafik perbandingan.
- `tests/`: pengujian otomatis untuk komponen inti dan algoritma.

## 6. Cara Menjalankan Aplikasi

### Melalui Acode di Android

1. Ekstrak seluruh isi file ZIP proyek ke sebuah folder.
2. Buka Acode dan pilih folder utama proyek yang berisi `index.html`, `css/`, dan `js/`.
3. Buka file `index.html`.
4. Jalankan menggunakan fitur **Preview** Acode.
5. Pastikan folder `css` dan `js` tetap berada pada lokasi dan susunan semula.

### Melalui Browser

Aplikasi perlu dibuka dengan cara yang memungkinkan browser mengakses seluruh file proyek. Jika membuka `index.html` secara langsung dari pengelola file menghasilkan halaman tanpa gaya atau fitur interaktif, jalankan proyek melalui fitur server lokal/localhost yang tersedia di editor atau aplikasi server lokal Android.

Jangan memindahkan `index.html` sendirian keluar dari folder proyek karena file tersebut memanggil stylesheet dan script dengan jalur relatif.

### Catatan Koneksi Internet

Aplikasi tidak menggunakan backend eksternal. Namun, `index.html` memuat font Inter dan JetBrains Mono dari Google Fonts. Jika perangkat tidak terhubung ke internet, font tersebut mungkin tidak termuat dan browser akan menggunakan font pengganti.

## 7. Cara Menggunakan Aplikasi

1. Buka menu **Simulasi Gudang**.
2. Pilih salah satu skenario pengujian.
3. Pilih algoritma A*, BFS, atau Greedy Best-First Search.
4. Tekan tombol **Jalankan Simulasi**.
5. Amati node yang dieksplorasi, jalur yang ditemukan, dan pergerakan robot.
6. Gunakan kontrol langkah demi langkah, jeda, atau reset jika diperlukan.
7. Buka menu **Perbandingan Algoritma** untuk menjalankan dan membandingkan ketiga algoritma pada peta yang sama.
8. Buka menu **Dashboard** untuk melihat ringkasan dan riwayat eksekusi sesi.

Nama tombol dapat sedikit berbeda mengikuti tampilan antarmuka aplikasi.

## 8. Pengujian Otomatis

Pengujian otomatis menggunakan Node.js dan modul bawaan `assert`. Tidak diperlukan instalasi paket npm tambahan untuk menjalankan berkas tes ini.

Dari folder utama proyek, jalankan:

```bash
node tests/algorithms.test.js
```

Tes mencakup MinHeap, model grid dan validasi, lima skenario akademis, serta generator gudang acak. Jika semua tes berhasil, program menampilkan ringkasan jumlah tes yang lulus dan gagal.

> Catatan: perintah pengujian otomatis dijalankan melalui terminal yang memiliki Node.js. Fitur ini terpisah dari cara menjalankan aplikasi web di browser.

## 9. Batasan Proyek

- Peta gudang direpresentasikan sebagai grid dua dimensi, bukan kondisi gudang fisik sebenarnya.
- Gerakan pencarian menggunakan empat arah (atas, bawah, kiri, kanan) sesuai model grid.
- Perbandingan waktu eksekusi dapat dipengaruhi perangkat, browser, dan kondisi saat pengujian.
- Greedy Best-First Search tidak menjamin jalur terpendek.
- Aplikasi berjalan di browser dan tidak menyediakan layanan backend, akun pengguna, atau penyimpanan data server.

## 10. Teknologi

- HTML5
- CSS3
- JavaScript
- Node.js (opsional, untuk menjalankan pengujian otomatis)

---

**Nama Proyek:** Smart Warehouse Path Finder  
**Bidang:** Kecerdasan Buatan – Intelligent Search  
**Algoritma:** A*, Breadth-First Search (BFS), Greedy Best-First Search
