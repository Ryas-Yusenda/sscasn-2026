# Formasi Informatika

PWA statis untuk mencari formasi CPNS jenis umum yang menerima pendidikan S-1 Informatika.

## Menjalankan secara lokal

Dari folder utama proyek, jalankan:

```powershell
python -m http.server 8000 --directory website
```

Buka <http://localhost:8000>. Server lokal diperlukan agar data JSON dan service worker dapat dimuat.

## Memperbarui data

Simpan sumber data SSCASN sebagai `data/formasi.json`, lalu jalankan dari folder utama:

```powershell
python data/clean.py
```

Script menghasilkan `data/clean.json` untuk penggunaan lokal dan `website/clean.json` untuk situs yang dipublikasikan. Commit `website/clean.json` bersama perubahan lainnya agar data terbaru masuk ke deployment.

## Deploy ke Cloudflare Pages

1. Push proyek ke GitHub dan buat proyek **Pages** baru dengan menghubungkan repository tersebut.
2. Atur **Root directory** ke `website`.
3. Biarkan **Build command** kosong karena situs ini tidak memerlukan proses build.
4. Atur **Build output directory** ke `.`.
5. Simpan pengaturan dan jalankan deployment.

Pastikan `website/clean.json` sudah ada dan ikut di-commit sebelum deployment. Folder `data/` tidak perlu dipublikasikan.
