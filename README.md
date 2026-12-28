# KPI Tim Ruang Rupa — dashboard publik (statis)

- Front-end: `index.html`, `app.js`, `app.css` (tanpa build).
- Data: `data.json` = snapshot tab 🌐 Web sheet *KPI Ruang Rupa — Skor* + blok Progress Individu hub, dibuat oleh
  `/workspace/ruangrupa_kpi/data_snapshot/build_data.py` dan di-push tiap jam (`publish.sh`).
- `?demo=1` = data contoh.
- Arsip bulanan: `history/<YYYY-MM>.json` (salinan permanen tiap bulan) + `history/index.json` (daftar bulan).
  Pemilih **Bulan** di bilah atas; tautan langsung `?bulan=YYYY-MM`. Bulan lama diberi lencana *Arsip*.
- Hosting: GitHub Pages (branch `main`, folder `/`) dan/atau Cloudflare Pages (production branch `main`, build command kosong, output directory `/`).
