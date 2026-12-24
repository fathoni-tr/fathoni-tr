---
name: dot-lattice
description: Design system "Dot Lattice" milik fathoni.tr, yaitu latar hitam, dunia dari titik abu-abu yang beranimasi di grid, maskot daruma merah sebagai fokus, dan judul serif. Pakai saat membuat atau mengubah web portofolio, README profil GitHub, banner, atau adegan SVG/canvas untuk fathoni.tr, atau saat user minta "gaya dot", "dotted style", "maskot daruma", atau "ikuti frontend.md".
---

# Dot Lattice

Dunia digambar dari titik abu-abu di atas grid diam. Hanya satu benda yang merah, biasanya daruma.

Baca [frontend.md](frontend.md) sebelum menulis kode. Semua token, ukuran, dan tempo ada di sana. Kalau file ini berbeda dengan frontend.md, ikuti frontend.md.

## Mengubah panel README

Panelnya dibuat oleh [scripts/build.mjs](scripts/build.mjs) menjadi `assets/hero.svg`. Jangan mengedit SVG-nya langsung.

| Mau mengubah | Tempatnya |
|---|---|
| Nama dan penjelasan | `NAME` dan `ABOUT` di bagian atas file. Samakan juga `alt` di README.md |
| Wajah daruma | `FACE`, separuh kiri saja, sisanya dicerminkan |
| Gerakan ekstra daruma | `EXTRAS`. Panjang tiap gerakan harus kelipatan `SLOT` frame, dimulai dengan mendarat di x = 3 |
| Gerakan langka dan emas | `RARE`, `EPIC`, `GOLD`, `GHOST`. Aturan panjangnya sama. `EPIC` yang lebih pendek otomatis ditambah lompatan merah, selisihnya harus kelipatan satu lompatan, dan jumlahnya kelipatan `EPIC_SPOTS`. `GOLD` dan `GHOST` harus sepanjang beberapa lompatan utuh |
| Warna dan aksesori langka | `SKINS` dan `WEAR`. Hanya boleh berubah di udara, build menolak yang berubah di tanah. Pakai `soar` (melayang di puncak lompatan) |
| Seberapa langka | `RARE_CARDS`, `EPIC_SPOTS`, `GOLD_LOOPS` (lebih besar = emas dan hitodama lebih langka) |
| Urutan acak gerakan | `SHUFFLE` (angka lain = urutan lain) dan `ROUNDS`. Titik mulai diacak browser lewat `random()` |
| Bintang, globe, bukit | `hero()` |

```sh
pnpm install
pnpm build
```

README hanya berisi panel ini. Jangan menambah daftar proyek, badge, atau statistik kecuali diminta. Jangan mengarang jabatan atau pengalaman.

## Membuat adegan baru

Tentukan dulu satu kata kerja dan satu benda merah yang mengalaminya. Mesinnya di [scripts/dots.mjs](scripts/dots.mjs):

| Fungsi | Untuk |
|---|---|
| `new Grid(w, h)` | Kanvas sel. Nilai: 0 kosong, 1 kecil, 2 besar, 3 kertas, 4 merah |
| `grid.each(fn)`, `grid.set(x, y, v)` | Menggambar ke grid |
| `film(grids, tick, still)` | Animasi dari deretan grid. `still` = indeks frame untuk reduced-motion |
| `flip(items, tick, still)` | Sama, tetapi dari deretan potongan SVG |
| `scroll(tile, axis, cells, secs, dir)` | Latar yang bergeser satu sel per langkah |
| `sprite(rows, palette)` | Pixel solid dari baris teks |
| `doc({...})` | Membungkus jadi SVG, termasuk `title`, `desc`, dan reduced-motion. `calm: false` membuatnya selalu bergerak, hanya untuk panel README |

## Membuat halaman web

- Pasang token CSS dari frontend.md bagian 9, lalu ikuti layout di bagian 6.
- Hero canvas memakai logika `Grid` yang sama. Bulatkan posisi ke sel, dan gambar ulang hanya saat ada langkah baru.
- Sediakan tombol jeda dan hentikan canvas saat tidak terlihat.
- Jangan membuat satu elemen DOM per titik.

## Periksa hasilnya

Render ke gambar pada beberapa titik waktu, termasuk frame pertama dan terakhir, lalu lihat langsung. Kemudian jalankan daftar di frontend.md bagian 10.

Panel README selalu bergerak. Kalau adegan lain tampak diam, cek setting reduced-motion di komputer sebelum menganggapnya bug. Windows 10: Settings, Ease of Access, Display, Show animations in Windows. Windows 11: Settings, Accessibility, Visual effects, Animation effects.

## Kesalahan yang sering terjadi

| Gejala | Penyebab |
|---|---|
| Titik bergetar atau kabur | Geser halus atau setengah sel. Pakai `steps()` |
| Mata tidak tahu harus melihat ke mana | Benda merah lebih dari satu |
| Siluet tidak terbaca | Lapisan depan tidak punya isian `--bg`, atau semua titik berukuran sama |
| Daruma terlihat seperti burung hantu | Alisnya mengikuti lingkar mata. Harus menukik ke tengah |
