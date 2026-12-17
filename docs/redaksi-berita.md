# Manual Moderasi SantriOnline News

SantriOnline News (`https://santrionline.com/berita`) hanya menayangkan naskah yang **disetujui
penyunting secara eksplisit**. Draf, naskah yang sedang ditelaah, dan naskah yang ditolak tidak pernah
masuk repo; semuanya hidup di folder privat editor. Repo hanya menerima naskah berstatus `terbit`
yang lolos gerbang `node scripts/redaksi.mjs validasi`.

Tidak ada AI penulis, tidak ada pengambil berita otomatis (AGC/news-fetcher), tidak ada D1, cron,
atau akun tambahan. Teks keagamaan tidak dikirim ke layanan AI mana pun.

## Status naskah

| Status | Di mana | Arti |
|---|---|---|
| `draf` | folder privat | sedang ditulis penulis |
| `review` | folder privat | diajukan, menunggu penyunting |
| `ditolak` | folder privat | dikembalikan dengan alasan (alasan tidak pernah ikut ke repo) |
| `disetujui` | folder privat | penyunting menyetujui; nama, waktu, dan **sidik sha256 isi** dicatat |
| `terbit` | `src/content/berita/<slug>.md` di repo | hanya bisa dibuat oleh perintah `terbitkan` |

Isi yang diubah **sesudah** disetujui membuat sidik tidak cocok → `terbitkan` dan gerbang repo
menolak sampai naskah diajukan dan disetujui ulang. Penyunting tidak boleh sama dengan penulis,
kecuali ditandai `--swasunting` (tercatat di naskah publik).

## Folder privat

Bawaan `~/.santrionline-redaksi` (izin 700, berkas 600). Ganti dengan `SO_REDAKSI_DIR=/jalur` atau
`--dir /jalur`. CLI menolak folder yang berada di dalam repo ini atau di dalam repositori git lain.
Cadangkan folder ini sendiri bila perlu; jangan pernah di-commit.

## Perintah

Jalankan dari checkout repo web (perlu `npm ci` sekali untuk paket `yaml`):

```bash
node scripts/redaksi.mjs baru <slug> --judul "…" --kategori <kategori> --penulis "Nama Penulis"
#   edit ~/.santrionline-redaksi/<slug>.md: ringkas (70–220 karakter), lokasi, sumber, gambar opsional, isi ≥ 80 kata
node scripts/redaksi.mjs cek <slug>                         # validasi isi + riwayat
node scripts/redaksi.mjs ajukan <slug> --oleh "Nama Penulis"
node scripts/redaksi.mjs tolak <slug> --oleh "Nama Penyunting" --alasan "apa yang harus diperbaiki"
node scripts/redaksi.mjs setujui <slug> --oleh "Nama Penyunting"
node scripts/redaksi.mjs terbitkan <slug> [--tanggal 2026-12-18T08:00:00+07:00] [--repo /jalur/worktree]
node scripts/redaksi.mjs terbitkan <slug> --perbarui --catatan "Koreksi yang tampil ke pembaca"
node scripts/redaksi.mjs daftar
node scripts/redaksi.mjs validasi [--repo /jalur]           # gerbang Git/build
```

Kategori: `kabar-pesantren`, `kabar-tpq`, `bahtsul-masail`, `dunia-santri`, `masjid-dan-musholla`,
`teknologi-pesantren`, `kabar-santrionline`.

Frontmatter naskah (contoh):

```yaml
slug: khataman-pondok-contoh-batu
judul: Khataman Al-Qur'an Pondok Contoh di Kota Batu
ringkas: Santri kelas tahfidz Pondok Contoh mengikuti khataman bersama wali santri pada Ahad pagi.
kategori: kabar-pesantren
penulis: Nama Penulis
lokasi: Kota Batu
gambar:            # opsional; wajib https + alt + kredit/izin + jenis
  url: https://files.santrionline.com/berita/khataman.jpg
  alt: Santri membaca Al-Qur'an di serambi masjid pondok
  kredit: Dokumentasi Pondok Contoh (dengan izin)
  jenis: foto       # foto = foto kejadian asli; ilustrasi = gambar buatan/AI
sumber:
  - nama: Panitia khataman Pondok Contoh
    url: ""        # opsional, https
```

Isi berupa Markdown. HTML mentah selalu di-escape; `<script>/<iframe>/<style>` dan tautan
`javascript:` ditolak validator; gambar sisipan tidak dirender (pakai `gambar` di frontmatter).

### Standar gambar berita: foto vs ilustrasi

- `jenis: foto` hanya untuk foto kejadian asli dari pemilik/pemberi izin yang disebut di `kredit`.
  Validator menolak `jenis: foto` bila kredit/alt menyebut AI (ChatGPT, GPT, Gemini, Midjourney, dll.).
- Gambar buatan AI atau desain = `jenis: ilustrasi`. Halaman menampilkan keterangan
  "Ilustrasi, bukan foto kejadian: <kredit>". Contoh kredit: `Ilustrasi AI (ChatGPT), SantriOnline`.
  `alt` ilustrasi menggambarkan isi gambar, tidak diawali "Foto/Dokumentasi/Suasana".
- Ilustrasi berita tidak boleh meniru peristiwa yang diberitakan (tanpa orang nyata, kerumunan,
  wajah santri, tokoh agama, papan nama lembaga, logo pihak lain, kaligrafi tiruan). Pakai benda/
  suasana simbolik (kitab di rehal, lengkung masjid, lentera), tanpa teks selain judul pendek Latin.
- Brief ke generator hanya deskripsi visual pendek; isi berita, nama orang, dan teks Arab tidak dikirim.
- Ukuran 16:9, lebar nyata minimal 1200 px (disarankan 1600x900 atau 1280x720) tanpa diperbesar
  dari gambar kecil, sesuai syarat `max-image-preview:large`. Periksa sebelum unggah, misalnya
  `python3 -c "from PIL import Image; print(Image.open('x.jpg').size)"`.
- Periksa visual sebelum terbit: tidak ada orang/wajah, tidak ada huruf Arab tiruan, judul terbaca benar.

## Menerbitkan lewat Git (wajib PR)

1. `git fetch origin && git worktree add -b berita/<slug> ~/worktrees/berita-<slug> origin/main`
2. `cd ~/worktrees/berita-<slug> && npm ci`
3. `node scripts/redaksi.mjs terbitkan <slug> --repo .` (atau `--tanggal` untuk embargo: berita tidak
   tampil sebelum waktunya, tetapi berkasnya sudah publik di GitHub — jangan taruh rahasia embargo).
4. `node scripts/redaksi.mjs validasi && npm test && npm run check`
5. Commit **hanya** `src/content/berita/<slug>.md`, buka PR, tunggu pratinjau Cloudflare Pages, merge.
6. Setelah deploy: cek `https://santrionline.com/berita/<slug>`, `/news-sitemap.xml` (hanya berita ≤ 2
   hari), `/berita/rss.xml`, `/rss.xml`.

`npm run build` (build Cloudflare Pages) menjalankan `validasi` lebih dulu: naskah yang disunting
langsung di repo tanpa persetujuan ulang, berstatus selain `terbit`, atau membawa kolom privat
(`jejak`, `alasan_tolak`) membuat build gagal sehingga tidak tayang.

## Koreksi dan hak jawab

Permintaan masuk lewat email `masyogik@santrionline.com` (lihat `/berita/koreksi`). Perbaiki draf
privat → `ajukan` → `setujui` → `terbitkan --perbarui --catatan "…"`. Tanggal terbit tetap,
`diperbarui` dan entri `koreksi` ditambahkan; catatan tampil di berita dan di `/berita/koreksi`.

Mencabut berita: hapus berkasnya lewat PR dan catat alasannya di PR. URL akan 404.

## Feed (P2A)

- `/berita/rss.xml` — hanya berita terbit.
- `/rss.xml`, `/feed.json` — gabungan berita + `https://app.santrionline.com/feed.json`.
- `/blog|bahtsul-masail|kitab|video/rss.xml` — RSS dari `https://app.santrionline.com/<bagian>/feed.json`.

Sumber hanya `https://app.santrionline.com` dengan path tetap; redirect tidak diikuti; batas 6 detik
dan 2 MB; butir wajib URL https di host aplikasi; dedup per URL kanonis (tanpa utm/fragmen);
tanggal tidak dikarang bila app tidak memberikannya. Bila app gagal: feed per bagian → **503**
(`x-feed-status: sumber-gagal`, `no-store`); feed gabungan → 503 bila berita juga kosong, atau 200
berisi berita saja dengan `x-feed-status: sebagian; app=…` dan cache 2 menit.
