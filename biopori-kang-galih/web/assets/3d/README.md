# Pustaka 3D CC0 — `kit/assets/3d/`

Model 3D low-poly gratis (public domain, **CC0**) dalam format **GLB**, siap
dipakai cerita apa saja lewat helper `kit/engine/assets3d.js`. Total **66 model,
1,75 MB** (file terbesar 82,9 KB — jauh di bawah batas 2 MB per file).

## Isi (per kategori)

| Kategori | Isi | Contoh |
|---|---|---|
| `rumah/` | 3 rumah kampung atap miring | `rumah-1`, `rumah-2`, `rumah-kembar` |
| `gedung/` | sekolah, puskesmas, balai desa | `sekolah`, `puskesmas`, `balai-desa` |
| `warung/` | pasar, toko, warung makan, kios | `pasar`, `toko`, `warung-makan`, `kios` |
| `jalan/` | jalan tanah/aspal, trotoar, alun-alun | `jalan-tanah`, `jalan-aspal`, `alun-alun` |
| `pohon/` | pohon, palem, pinus, semak, kebun, hutan | `pohon-kuning`, `palem`, `pohon-bengkok` |
| `pagar/` | pagar kayu, bangku, lampu jalan, halte | `pagar-kayu`, `lampu-jalan`, `halte` |
| `air/` | sumur bor, pompa, tandon air, bak air | `sumur-bor`, `tandon-air` |
| `kendaraan/` | sepeda, mobil, bus | `sepeda`, `mobil`, `bus` |
| `sungai/` | kano, perahu, dermaga, bangau | `kano`, `perahu`, `dermaga` |
| `alam/` | tile rumput/tanah/bukit/pasir | `rumput`, `tanah`, `bukit` |
| `prop/` | gerobak, los pasar, lampion, pagar, batu, api unggun, jagung | `gerobak`, `los-pasar-merah`, `lampion` |

Detail tiap model (ukuran file, dimensi meter, `scale_hint`): `catalog.json`.

## Sumber (semua CC0)

- **kayquer/kit-cidade-lowpoly** (GitHub, 129 model; 43 dipakai) — rumah, gedung,
  jalan, pohon, air. Dibuat dari skrip Blender, lisensi CC0 1.0.
- **shorepine/kenney** (GitHub, cermin aset Kenney CC0; 23 dipakai) — prop desa
  dan pohon dari Nature Kit + Fantasy Town Kit. Lisensi CC0 1.0.

## Cara pakai (di `story.js` proyek)

```js
export const ASSETS3D = [
  { name: 'rumah-1',   x: 60, y: 6, z: -6, rotY: 0.3 },           // scale ikut catalog
  { name: 'mangga',    x: 58, y: 6, z:  6, rotY: 1.2, scale: 4 }, // scale manual
];
```

`main.js` memuat model yang dipakai lalu menempatkannya **sekali sebelum
frame 0**; `renderFrame(f)` tetap murni fungsi dari `f` (deterministik,
seek-idempotent). Koordinat meter; `y` = alas model (semua model origin-nya
di tanah, kecuali `jalan-*`/tile yang alasnya 0,3 di bawah origin — tile
duduk 0,12 di atas tanah saat `y` = tinggi tanah). `rotY` radian.
`scale` boleh dikosongkan — dipakai `scale_hint` dari `catalog.json`
(kit-cidade skala 3, Kenney skala 1,5–2,5; keduanya jadi seukuran karakter
kit yang tingginya ~2,25 m).

## Catatan staging (kit)

- **Pita gelap di horizon:** kamera yang menatap datar menyusuri tanah datar
  membuat ink pass kit menghitamkan pita lebar di horizon (artefak kit, bukan
  cacat model). Hindari dengan menundukkan kamera ≥ ~20° atau menaruh horizon
  di balik bukit/pohon.
- **Bayangan:** `shadowExt`/`shadowAt` di `story.js` harus menutup seluruh
  adegan (untuk jalan kampung: `shadowExt` 45 + `shadowAt` di tengah jalan).
- **Orientasi depan rumah:** model kit-cidade menghadap +Z/−Z tergantung
  model; cek di still sebelum render penuh, putar `rotY` 180° bila yang
  terlihat hanya dinding belakang.

## Cara menambah model baru

1. Model harus **GLB** dan **CC0** — jangan masukkan aset berlisensi lain
   (CC-BY, non-komersial, dsb.).
2. Simpan sumber mentah di `~/workspace/shorts/kit-3d-assets/_src/` (jangan
   langsung ke kit).
3. Tambahkan baris ke `PICKS` di
   `~/workspace/shorts/kit-3d-assets/build_library.py`, lalu jalankan
   `python3 build_library.py` — `catalog.json` ikut diperbarui (dimensi
   dihitung otomatis dari file GLB).
4. Batas: tiap file < 2 MB, total library < 60 MB. Model di atas itu
   ditolak atau diperkecil dulu (mis. `gltf-transform`).

## Yang TIDAK dimasukkan (dan kenapa)

- **Gedung pencakar langit, hotel, mal, kantor, pabrik, pembangkit listrik,
  rumah sakit besar** (kit-cidade: `predio_alto`, `shopping`, `usina_*`,
  `industrial/*`, `hospital`, `universidade`) — tidak cocok untuk cerita
  kampung; menambah ukuran tanpa dipakai.
- **Kastil Eropa, taman musim dingin, kendaraan militer/modern berlebihan**
  — gaya dan tema tidak cocok; cerita kita kampung Indonesia.
- **Kincir angin Belanda** (Kenney `windmill.glb`) — modelnya Eropa dan
  origin-nya di tengah baling-baling, bukan di tanah; susah ditempatkan.
- **Sumur batu klasik** — tidak ada di kedua sumber (kit-cidade hanya punya
  `sumur-bor` berupa menara bor). Kalau cerita butuh sumur batu, bangun dari
  primitif kit (`paint.js`/`main.js`) atau cari di poly.pizza (Quaternius,
  CC0) dan tambahkan lewat `build_library.py`.
- **KayKit-Game-Assets** (City Builder Bits dkk.) — tidak dipakai: repo-nya
  hanya berisi `.gltf` + `.bin` terpisah (bukan `.glb`), jadi butuh konversi
  dulu; kit-cidade + Kenney sudah menutup semua kategori yang dibutuhkan.
- **poly.pizza / Quaternius** — tidak dipakai untuk putaran ini; kurasi di
  atas sudah menutup rumah, jalan, pohon, dan prop desa. Jadi cadangan kalau
  ada kategori yang kurang (mis. sumur batu, perabot dalam rumah).
