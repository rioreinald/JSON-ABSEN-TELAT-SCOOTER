# Scooter Operations - Extract ZIP JSON & Browser Persistence

1. Fitur **Extract ZIP JSON** mengemas `data.json` dan `shift_config.json` sesuai data aktif tanpa mereset data di browser Anda.
2. Perubahan yang dilakukan di browser ditandai dan disimpan di `localStorage` sehingga tidak kereset saat halaman dibuka ulang.
3. Untuk pengguna lain / link yang sama: saat `data.json` diperbarui di folder/repository web dan dibuka oleh perangkat yang belum mengubah data secara lokal, aplikasi akan otomatis memuat `data.json` terbaru (`cache: "no-store"`).
