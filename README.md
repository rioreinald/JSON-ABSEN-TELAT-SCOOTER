# Pembaruan Web: Fitur Extract Excel

Paket ini berisi implementasi fitur **Extract Excel** berbasis web (siap di-hosting di GitHub Pages dan diakses lewat HP/browser):

- `index.html` — Antarmuka utama *mobile-first* dengan tab **Extract Excel**, **Rekap Denda**, dan **Editor JSON**.
- `css/style.css` — Tata letak responsif ramah layar vertikal/HP dengan tabel yang mudah di-scroll.
- `js/excel-extractor.js` — Modul pembacaan & ekstraksi file `.xlsx`, `.xls`, dan `.csv` menggunakan SheetJS (`XLSX`), normalisasi baris, pencarian kata kunci, pemetaan otomatis ke rekap keterlambatan, serta ekspor ke `.xlsx`, `.csv`, dan `.json`.
- `js/app.js` — Logika antarmuka, sinkronisasi ke rekap denda, penyimpanan lokal (`localStorage`), unduh slip Excel, dan editor JSON.
