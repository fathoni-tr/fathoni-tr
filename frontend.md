# frontend.md: Dot Lattice

Design system untuk profil dan portofolio **fathoni.tr**.

Satu kalimat: **dunia digambar dari titik abu-abu yang bergerak di atas grid diam, dan hanya satu benda yang berwarna merah.** Mata orang selalu jatuh ke benda merah itu.

Sumber: adegan bertitik Claude ("Happy holidays", "edwin", Clawd's Quest) untuk teknik dot, serta boneka daruma Jepang untuk maskot dan warna. Maskot Clawd dan warna oranyenya tidak dipakai.

---

## 1. Lima aturan inti

1. **Grid tidak pernah bergerak.** Benda "bergerak" karena titik di grid menyala dan padam. Pergeseran selalu kelipatan satu sel, tidak pernah setengah sel.
2. **Satu benda merah per adegan.** Dua benda merah berarti tidak ada fokus. Di panel profil, benda itu adalah daruma. Pada momen langka warnanya boleh berganti, tetapi tetap hanya satu benda berwarna. Pengecualian: mini daruma, hitodama, dan portal, karena semuanya bagian dari momen itu.
3. **Dunia = titik. Maskot = pixel solid.** Bedanya bentuk, bukan hanya warna, jadi maskot tetap terbaca oleh orang buta warna.
4. **Ruang kosong adalah bahan.** Minimal 40% kanvas adegan tetap hitam polos.
5. **Setiap adegan punya cerita.** Gerakannya menjelaskan karya atau orangnya. Kalau tidak bisa dijelaskan dalam satu kalimat, buang.

---

## 2. Warna

### Token

| Token | Hex | Untuk | Kontras di `--bg` |
|---|---|---|---|
| `--bg` | `#141412` | Latar semua halaman dan adegan | - |
| `--surface` | `#1e1e1b` | Panel, input, baris saat hover | - |
| `--dot` | `#6a6a68` | Titik, garis batas. **Bukan untuk teks** | 3.40 |
| `--muted` | `#a3a39e` | Teks sekunder | 7.28 |
| `--paper` | `#e8e6df` | Teks utama, titik huruf, percikan | 14.77 |
| `--red` | `#ca1a1d` | Benda fokus, tombol utama | 3.23 |
| `--red-text` | `#f2555a` | Merah untuk teks dan tautan | 5.47 |

Teks `--paper` di atas tombol `--red` punya kontras 4.57, lolos WCAG AA.

### Warna khusus maskot

Hanya untuk sprite daruma, jangan dipakai di UI.

| Bagian | Hex |
|---|---|
| Badan, sisi terang dan gelap | `#ca1a1d` `#a3080c` |
| Tepi dan lipatan | `#7c0909` |
| Wajah | `#f4f1e8` |
| Lingkar mata, garis emas | `#d98a16` |
| Alis dan kumis, pupil | `#141412`, `#000000` |
| Hidung, mulut | `#a49a9c`, `#8f1230` |

Warna langka: biru `#2f9be6`, pink `#ee66a6`, ungu `#9a62e0`, hijau `#45b873`, emas `#f6c62f`, hitam `#2a2a33`, orange `#f0801f`, putih astronot `#eceaf0` (ungu keabuan, dengan aksen merah), putih hitodama `#e0f0fb`. Daftar lengkapnya di `SKINS` (`scripts/build.mjs`). Badan putih harus bertepi lebih gelap dan wajahnya dipisahkan dengan garis (`LINED`), karena putih polos menyatu dengan wajah. Dua warna putih tidak boleh mirip: hitodama kebiruan sampai ke wajahnya (tanpa hitam dan oranye), astronot keunguan dengan aksen merah. Hitam wajib bertepi terang `#77778a` supaya tidak hilang di latar.

Tidak ada gradien, glow, atau warna aksen kedua. Tema hanya gelap.

---

## 3. Grid titik

Semua ukuran memakai satuan **sel** (`p`). Pada video referensi 1920x1080, `p` = 15 px dan gridnya 128x72.

| Media | `p` | Catatan |
|---|---|---|
| Panel README (viewBox 1200x528) | 12 | 100x44 sel |
| Hero web desktop | 12 sampai 15 px | `round(lebar / 110)`, dibatasi ke rentang ini |
| Hero web mobile | 8 px | Kurangi jumlah objek, jangan perkecil titik lagi |

### Kosakata titik

| Jenis | Diameter | Warna | Arti |
|---|---|---|---|
| Kosong | 0 | - | Langit, laut, jalan |
| Kecil | 0.28 p | `--dot` | Isi, sisi gelap, bintang |
| Besar | 0.56 p | `--dot` | Tepi, sisi terang, daratan |
| Kertas | 0.66 p | `--paper` | Status aktif, bila perlu |
| Merah | 0.72 p | `--red` | Benda fokus kecil, hanya bila adegannya tanpa maskot |

Tidak ada ukuran di antaranya, dan tidak memakai opacity untuk membuat abu-abu lain. Terang dan gelap ditentukan oleh **ukuran** titik.

### Cahaya

Cahaya selalu datang dari **kiri atas**. Lereng kiri memakai titik besar, lereng kanan titik kecil. Tepi globe kiri besar, kanan kecil. Bayangan daruma selalu di kanan bawah, juga saat badannya miring atau berguling.

### Kedalaman

Dari belakang ke depan: bintang, globe, gunung, terasering, jalan, tulisan, maskot. Setiap lapisan bukit punya isian `--bg` solid supaya menutupi yang di belakangnya. Makin dekat, makin cepat dan makin padat.

---

## 4. Maskot: daruma

Daruma terus melompat maju dan selalu mendarat tegak.

- Pixel solid 36x36, tepi tajam (`shape-rendering: crispEdges`), tanpa anti-alias.
- Satu pixel sprite = 0.5 p, supaya lebih rapat dari titik grid dan terasa di depan.
- Ciri wajib: badan bulat beralas datar, wajah putih, alis hitam tebal menukik ke tengah, lingkar mata emas, mulut melengkung ke bawah.
- Tanpa tangan atau kaki. Kedua pupil terisi. Aksesori hanya pada momen langka: kacamata hitam, kuping kucing, hachimaki, payung, mikan, perlengkapan ninja (topeng, ikat kepala merah, katana), helm astronot, dan ikat kepala segitiga hantu. Kacamata selalu hitam.
- Saat berputar, sprite digambar ulang di grid pixelnya. Jangan memakai `rotate()`, tepinya akan miring.
- Lompatannya terikat pada kecepatan jalan. Selama menyentuh tanah, daruma ikut terbawa mundur bersama jalan, jadi tidak pernah meluncur, kecuali saat spin dash atau melesat. Jangan sampai terbawa melewati x = -36, karena akan menutupi tulisan. Di udara ia mengejar jarak itu.
- Mendarat: badan memendek dan melebar sedikit. Debu ikut bergeser dengan jalan.

---

## 5. Tipografi

| Peran | Font | Pemakaian |
|---|---|---|
| Nama dan judul | Source Serif 4 Subhead, 600 | Huruf kecil, `letter-spacing: -0.03em`, warna `#f9faf6` |
| Penjelasan dan isi | Source Serif 4, 400 | Warna `--muted`, atau `--paper` untuk teks panjang |
| Label dan data | Geist Mono, fallback `ui-monospace, monospace` | Tanggal, perintah, nav |

Source Serif 4 dipilih karena paling dekat dengan serif di video "2x usage" dan lisensinya bebas (SIL OFL). File font ada di `scripts/fonts/`.

- Skala web: 14, 16, 20, 28, 40, 64 px. Isi 16/1.6, lebar maksimal 65ch.
- Judul: line-height 1.1. Penjelasan di bawah nama maksimal 3 baris pendek, ukurannya sekitar seperempat nama.
- Nama ditulis `fathoni.tr`, huruf kecil semua dan satu warna.
- Di dalam SVG, tulisan digambar sebagai outline. Isi yang sama wajib ada di `alt`.

---

## 6. Layout dan komponen web

- Radius **0** di semua tempat. Jarak kelipatan 8 px. Lebar konten maksimal 1200 px.
- Pemisah memakai garis titik, bukan kartu berbayang:

```css
.rule { height: 4px; background: radial-gradient(circle, var(--dot) 1.5px, transparent 1.6px) 0 50% / 12px 4px repeat-x; }
```

| Komponen | Aturan |
|---|---|
| Nav | Satu baris, 64 px, Geist Mono 14 px. Logotype kiri, maksimal 4 tautan kanan |
| Hero | `min-height: 100dvh`. Nama dan penjelasan kiri atas, daruma di sepertiga kanan, globe di belakangnya |
| Tombol utama | `--red`, teks `--paper`, tinggi 44 px. Satu per layar |
| Tombol kedua | Tanpa isian, garis 1 px `--dot`, teks `--paper` |
| Proyek | Adegan titik + nama + satu kalimat. Satu proyek unggulan penuh, sisanya 2 kolom |
| Tautan | `--paper` bergaris bawah, hover `--red-text` |
| Fokus keyboard | `outline: 2px solid var(--paper); outline-offset: 3px` |

Di bawah 768 px: satu kolom, maskot pindah ke bawah judul, target sentuh minimal 44 px.

Urutan halaman portofolio: Hero, Proyek, Tentang, Kontak. Setiap proyek mendapat adegan titiknya sendiri, dibuat dengan aturan yang sama.

---

## 7. Gerak

**Semua gerak dunia memakai langkah, bukan geser halus.** Di CSS: `steps(n)` atau `step-end`. Di canvas: bulatkan posisi ke sel.

| Gerak | Tempo |
|---|---|
| Globe berputar | 0.5 dtk per langkah 6 derajat, 30 dtk per putaran |
| Gunung jauh | 0.9 dtk per sel |
| Terasering | 0.24 dtk per sel |
| Jalan | 0.06 dtk per sel (`STEP`). Barisnya harus punya celah dan rumput, baris seragam terlihat diam |
| Bintang berkedip | 0.25 dtk per frame, loop 10 dtk |
| Daruma | 0.03 dtk per frame, satu lompatan 0.72 dtk = 12 sel jalan. Setiap 1 sampai 4 lompatan diselingi satu gerakan ekstra: salto depan, menoleh ke belakang, lompat tinggi, berhenti lalu mengejar, atau berguling maju. Semua putaran searah dengan jalannya (ke depan). Loop sekitar 6 menit |
| Adegan proyek | 0.1 sampai 0.125 dtk per frame, loop 5 sampai 16 dtk |
| UI (hover, fokus) | 160 ms, `cubic-bezier(0.2, 0, 0, 1)`, hanya `opacity` dan `transform` |

### Kelangkaan gerakan daruma

Urutannya dikocok saat build. Titik mulainya dipilih `random()` di CSS setiap gambar dimuat, jadi tiap refresh berbeda tanpa skrip dan tanpa server.

| Tingkat | Isi | Muncul |
|---|---|---|
| Biasa (`EXTRAS`) | 5 gerakan, 16 kali per loop | Tiap 4 sampai 5 dtk |
| Langka (`RARE`) | Ngerem kaget, tornado, spin dash, pusing. 3 kali per loop | Sekitar tiap 30 dtk |
| Sangat langka (`EPIC`) | Biru + kacamata, pink + kuping kucing, ungu + hachimaki, hijau + payung, hitam jadi ninja, merah + mikan, putih jadi astronot, orange + dua mini daruma. Bergiliran di 2 tempat per loop | Tiap 3 menit |
| Emas (`GOLD`) | Mengisi daya di udara sampai emas | Sekali dalam 10 loop (sekitar 1 jam), pada waktu acak |
| Hitodama (`GHOST`) | Putih kebiruan, melayang tanpa menyentuh tanah dengan dua api roh | Sama seperti emas, dengan jatah sendiri (selisih 5 loop) |

Browser tanpa `random()` memakai urutan tetap dari awal, hitodama baru muncul di loop ke-5, dan emas di loop ke-10.

**Warna dan aksesori hanya boleh berubah saat daruma di udara**, baik ketika muncul maupun ketika kembali merah. Ia mendarat dengan tampilan yang sudah selesai. Aturan ini berlaku juga untuk warna dan aksesori baru, dan `pnpm build` berhenti dengan pesan error kalau dilanggar (`checkLook`).

Perubahannya tidak boleh terasa dipaksa. Semuanya memakai lompatan `soar`: naik, melayang sekitar 0.8 dtk di puncak untuk berubah bertahap, lalu jatuh dengan gravitasi lompatan biasa. Perubahan selesai sebelum mulai jatuh, dan daruma mendarat di tempat biasanya. Pengecualian: hijau turun pelan dengan payungnya, dan astronot tidak melayang di puncak karena langsung tersedot vortex.

Tiap warna punya cara berubah sendiri. Ungu dan orange bergeser ke kanan, yang lain berubah di tempat. Di antaranya daruma melompat 6 sampai 8 kali (emas 10 kali). Pengecualian: astronot 3 lompatan yang empat kali lebih lama, dan hitodama melayang terus. Kalau transisinya dipanjangkan, tambah durasinya, jangan kurangi lompatannya. Cara kembali merah ada di `REVERT`:

| Warna | Muncul | Kembali merah |
|---|---|---|
| Biru | Beam tegak membuka di tengah, menutupi perubahan, lalu menutup | Sama, beam merah |
| Pink | Menggeleng, warnanya naik dan kuping tumbuh | Menggeleng, warnanya luntur dan kuping masuk ke kepala |
| Ungu | Melesat ke kanan dan mendarat di sana, lalu kembali pelan lewat dua lompatan | Sama, keluar dari badan ungunya, hachimaki terbang |
| Hijau | Lompat sampai keluar dari atas panel, jeda sekitar 0.8 dtk, lalu turun pelan dengan payung | Bersembunyi di balik payung, lalu payung memudar sebelum jatuh |
| Ninja | Berputar jadi bola dengan sedikit asap abu-abu, lalu perlengkapannya muncul | Sama, keluar merah |
| Emas | Mengisi daya, emas mengisi badan dari bawah ke atas | Lapisan emas terkelupas dari bawah ke atas |
| Astronot | Baru lompat, langsung tersedot ke cosmic vortex kecil (inti gelap, cincin biru, cincin putih, tepi pink bergelombang halus, bukan lingkaran sempurna), lalu keluar sebagai astronot sambil jatuh pelan, tanpa jeda di udara | Sama, keluar merah dan langsung jatuh |
| Orange | Memipih dan bergetar di udara sambil kulit merahnya rontok. Masih di udara, badannya terbuka sebentar di tengah seperti matryoshka dan dua mini (besar dan kecil) melompat keluar, lalu ia mendarat agak ke kanan | Kedua mini melesat masuk ke badan sebagai cahaya, lalu warnanya berubah merata dari orange ke merah di udara |
| Hitodama | Api roh datang dari kanan dan merasukinya, badan berkedip pucat 2 frame | Arwah keluar dari kepala, badan memudar jadi merah, lalu jatuh |

Jangan membuat badan menyempit jadi garis (terlihat seperti koin berputar), dan jangan menutup layar dengan cahaya putih.

Jangan mengganti warna tiba-tiba di depan mata, dan jangan menutupi daruma dengan asap putih.

### Aturan umum

- **Loop tanpa sambungan.** Frame terakhir harus mengalir ke frame pertama. Ubin latar diulang persis selebar kanvas.
- Beri jeda. Adegan proyek diam sebentar pada momen pentingnya.
- Yang tidak dianimasikan: teks isi, nav, dan navigasi lewat keyboard.

### Wajib

- `prefers-reduced-motion: reduce` menghentikan semua gerak dan menampilkan **satu frame terpilih** yang tetap menjelaskan adegannya. **Pengecualian: panel README** selalu bergerak atas permintaan pemilik (`calm: false` di `scripts/build.mjs`).
- Di web, sediakan tombol jeda untuk adegan yang berjalan lebih dari 5 detik.
- Hentikan canvas saat keluar layar (`IntersectionObserver`) atau tab tidak aktif.

---

## 8. Panel profil

README GitHub hanya berisi satu gambar, `assets/hero.svg`: nama, penjelasan singkat, daruma, globe, dan perbukitan. Tidak ada daftar proyek.

Untuk adegan baru di web: tentukan satu kata kerja, pilih satu benda yang mengalaminya, warnai benda itu merah, gambar sisanya dengan titik.

---

## 9. Implementasi

### Token CSS

```css
:root {
  color-scheme: dark;
  --bg: #141412;
  --surface: #1e1e1b;
  --dot: #6a6a68;
  --muted: #a3a39e;
  --paper: #e8e6df;
  --red: #ca1a1d;
  --red-text: #f2555a;
  --font-serif: "Source Serif 4", Georgia, serif;
  --font-mono: "Geist Mono", ui-monospace, monospace;
  --ease: cubic-bezier(0.2, 0, 0, 1);
}
```

### Pilih teknik sesuai tempat

| Tempat | Teknik |
|---|---|
| README GitHub | SVG dari `scripts/build.mjs`. GitHub membuang JavaScript dan CSS luar, jadi animasi ada di dalam file SVG |
| Hero web | Satu `<canvas>`, digambar ulang hanya saat ada sel berubah |
| Adegan kecil di web | SVG dari mesin yang sama, `scripts/dots.mjs` |

Jangan membuat satu elemen DOM per titik. Di SVG, satu baris titik adalah satu garis putus-putus: `stroke-dasharray: 0 1` dengan `stroke-linecap: round`.

### Batas

- Maksimal 700 KB untuk panel README, 100 KB untuk adegan kecil.
- Semua teks di dalam gambar juga ada di `alt`.
- Tidak ada font luar di dalam SVG. Pakai outline.

---

## 10. Pemeriksaan sebelum selesai

- [ ] Tepat satu benda berwarna, dan merah di luar momen langka
- [ ] Semua titik berada di grid, di setiap frame
- [ ] Cahaya dari kiri atas
- [ ] Sambungan loop tidak terlihat
- [ ] Versi reduced-motion masih bercerita (kecuali panel README)
- [ ] Terbaca pada lebar 360 px
- [ ] `alt`, atau `<title>` dan `<desc>`, terisi
- [ ] Tidak ada `--dot` atau `--red` untuk teks
