# IP Insight

Website statis untuk menampilkan perkiraan informasi geografis dan jaringan dari alamat IP publik.

## Jalankan secara lokal

```bash
python3 -m http.server 4173
```

Buka `http://localhost:4173`.

## Batas penggunaan

- Menolak alamat IPv4/IPv6 privat, loopback, link-local, dan multicast.
- Menampilkan perkiraan wilayah dan penyedia layanan, bukan alamat rumah atau identitas seseorang.
- Koordinat berasal dari database pihak ketiga dan dapat tidak akurat.

Website diterbitkan melalui GitHub Pages menggunakan workflow pada `.github/workflows/pages.yml`.
