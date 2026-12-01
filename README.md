# Formasi Informatika

[![Update formasi](https://github.com/Ryas-Yusenda/sscasn-2026/actions/workflows/update-formasi.yml/badge.svg?branch=main)](https://github.com/Ryas-Yusenda/sscasn-2026/actions/workflows/update-formasi.yml)

PWA untuk mencari formasi CPNS umum yang menerima S-1 Informatika. Mendukung pencarian, filter instansi, detail formasi, dan akses offline.

## Jalankan lokal

```powershell
python -m http.server 8000 --directory website
```

Buka <http://localhost:8000>.

## Perbarui data manual

```powershell
python -m pip install requests
python data/scrape.py
python data/clean.py
```

Hasil untuk deployment tersedia di `website/clean.json`; waktu pembaruan ada di `website/last-updated.json`.

## Deploy dan pembaruan otomatis

Hubungkan repository ke Cloudflare Pages dengan pengaturan berikut:

| Pengaturan             | Nilai     |
| ---------------------- | --------- |
| Framework preset       | None      |
| Root directory         | `website` |
| Build command          | Kosong    |
| Build output directory | `.`       |

Workflow [`.github/workflows/update-formasi.yml`](.github/workflows/update-formasi.yml) memperbarui data setiap 3 jam (UTC), lalu meng-commit hasilnya. Aktifkan **Settings → Actions → General → Workflow permissions → Read and write permissions**. Commit pada branch yang terhubung akan memicu deployment Cloudflare Pages.
