# PLAN — "Lampu Gang" (storybook-code-test, contoh gaya storybook PAKAI KODE)

Cerita ASLI (bukan salinan Tabib muda): satu kalimat hook.
- Hook: "Lampu gang itu menyala sendiri, padahal tidak ada yang menyalakannya."

| Shot | Frames | Kata | Setting / cahaya | Kamera | Karakter / pose | Efek |
|---|---|---|---|---|---|---|
| hook | 0–299 (10 dtk) | hook | Gang kampung Indonesia saat senja, langit jingga hangat, rumah warna-warni di ujung gang, rumah kosong kayu di kanan, lampu gang menyala | Slow push-in: dolly 8.0 m → 5.6 m + fov 50 → 46, tanpa potong | Dito (anak berkacamata, baju biru, tas ransel merah) berdiri di tengah jalan menengok ke lampu; idle bernapas + kedip | Lampu berdenyut lembut (glow scale), caption putih tebal 2 baris di bawah |

Teknik:
- Dunia 3D dari primitives + tekstur lukisan di paint.js (warmPlaster, fenceWood) — gaya storybook hangat.
- Karakter kartu canvas-drawn di roman.js (outfit `dito`: kacamata bulat + tali ransel).
- Caption sebagai card di depan kamera (pola chatCard), bukan ditempel di gambar.
- Render penuh nanti via GitHub Actions (render.yml), bukan lokal.
