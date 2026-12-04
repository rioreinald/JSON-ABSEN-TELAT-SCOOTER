# Scooter Operations - Excel Slip & Recap + Uncropped PNG Export

1. Export Excel (`.xlsx`) menghasilkan lembar **REKAPITULASI** bulanan serta slip potongan per individual yang diatur `fitToWidth: 1, fitToHeight: 1` (1 lembar).
2. Export Gambar PNG merender konten pada kanvas terpisah (`#renderStaging` dengan `html2canvas` skala 2x) sehingga teks dan tabel tidak terpotong layar HP.
3. Data perubahan di browser tetap tersimpan (`localStorage`) dan fitur Extract ZIP JSON tetap tersedia.
