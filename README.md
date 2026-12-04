# Scooter Operations - Auto Calculate Lateness & Penalty

1. **Fitur Kalkulasi Otomatis Jam Kedatangan**: Admin tinggal memilih Shift (Pagi / Sore) dan menginput Jam Kedatangan karyawan (misal: 07:45). Sistem secara otomatis menghitung selisih menit keterlambatan terhadap jadwal acuan (misal: 07:30 -> 15 menit) dan mengalkulasikan total denda (Rp 1.000/menit).
2. **Rekapitulasi & Log Otomatis**: Menambah/menghapus riwayat log telat secara otomatis meng-update Total Menit, Jumlah Kejadian, dan Total Denda karyawan.
3. **Export Excel (.xlsx)**: Pas 1 halaman per slip individual + Sheet Rekapitulasi Bulanan dengan formula otomatis.
4. **Export Gambar (PNG)**: Render resolusi tinggi tanpa terpotong di HP.
5. **JSON & State Storage**: Perubahan langsung tersimpan di LocalStorage browser dan dapat diekstrak ke dalam ZIP JSON.
