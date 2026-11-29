# Modular Building 3D

Prototype bangunan 3D modular berukuran **9 × 11 meter** menggunakan Three.js
dan Vite. Lantai, panel dinding, tiang struktur, dan atap dibuat sebagai
komponen terpisah sehingga dapat dipilih, digeser, dipecah, dan disusun kembali.

## Denah awal

- Area depan terbuka: 9 × 4 m
- Kamar depan kiri: 3 × 4 m
- Koridor tengah: 3 × 4 m
- Kamar depan kanan: 3 × 4 m
- Kamar belakang kiri: 3 × 3 m
- Area belakang tengah: 3 × 3 m
- Kamar belakang kanan: 3 × 3 m
- Tinggi dinding beton: 4 m
- Grid struktur: 16 tiang pada 4 garis X × 4 garis Z
- Pondasi konseptual: 16 poer dan pedestal dengan sloof dua arah
- Struktur atas: tiga baris depan pada elevasi 4 m; empat tiang baris belakang setinggi 3 m dengan dudukan atap mencapai sekitar 3,20 m
- Atap utama: limasan pada elevasi 4 m hanya sampai kamar master, dengan overstek 65 cm di sisi belakang seperti sisi lainnya
- Atap kamar belakang: bidang terpisah 50 cm di bawah limasan, panjang 3,5 m, lurus miring turun 30 cm dari elevasi 3,50 m ke 3,20 m menuju dapur
- Dua jendela pada dinding paling belakang dihilangkan; panel belakang kiri dan kanan menjadi dinding putih penuh
- Bagian atas seluruh dinding kamar belakang dipotong mengikuti kemiringan atap 3,50–3,20 m sehingga tidak menonjol di atas penutup atap
- Dinding: batako cokelat muka 15 × 20 cm dengan ikatan setengah bata, dilapisi panel plester putih yang dapat dilepas
- Dinding paling belakang: dinding dapur putih yang sudah ada, sehingga tidak memakai visual batako baru
- Fasad depan: dua jendela dipusatkan pada bidang kiri/kanan; ventilasi horizontal tinggi 20 cm dipasang 30 cm di atas kedua jendela dan pintu utama
- Nat mortar putih 10 mm; modul pasangan terpasang menjadi 16 × 21 cm
- Tidak ada dapur
- Skala: 1 unit Three.js = 1 meter

## Menjalankan project

Pastikan Node.js 20.19+ atau 22.12+ sudah terpasang. Node.js 24 LTS
direkomendasikan.

```bash
cd modular-building-3d
npm install
npm run dev
```

Buka URL yang ditampilkan Vite, biasanya `http://localhost:5173`.

## Kontrol

- Klik komponen di model atau panel untuk memilihnya.
- Tarik panah merah untuk menggeser pada sumbu X.
- Tarik panah biru untuk menggeser pada sumbu Z.
- Pergeseran menggunakan snap grid 0,5 meter.
- Drag area kosong untuk memutar kamera.
- Scroll untuk zoom.
- **Pecah semua** menampilkan exploded view seluruh komponen.
- **Pisahkan dinding** memindahkan seluruh panel dinding beserta lapisan putihnya dari grid tiang.
- **Lepas lapisan putih** memisahkan lapisan plester putih dari seluruh dinding dan menampilkan material di belakangnya.
- **Pisahkan tiang** memindahkan seluruh tiang struktur secara mandiri.
- **Pisahkan pondasi** memindahkan poer, pedestal, dan jaringan sloof.
- **Pisahkan rangka atas** memindahkan ring balok dan rangka baja ringan.
- **Susun kembali** mengembalikan denah awal.
- **Sembunyikan atap** memudahkan melihat denah interior.

## Production build

```bash
npm run build
npm run preview
```

Hasil production tersedia di folder `dist/`.

## Batas penggunaan struktur

Detail pondasi, sloof, kolom, ring balok, dan rangka atap pada model ini adalah
konsep visual awal berdasarkan prinsip jalur beban menerus. Model bukan dokumen
perhitungan atau gambar kerja. Dimensi, profil, ketebalan, mutu, angkur, sekrup,
dan sambungan wajib diverifikasi insinyur struktur berdasarkan penyelidikan
tanah, lokasi gempa, kecepatan angin, jenis penutup atap, serta beban aktual.

Acuan yang perlu digunakan pada desain final meliputi SNI 1726:2019,
SNI 1727:2020, SNI 2847:2019, SNI 7971:2013, dan SNI 8399:2025.

## Struktur utama

```text
src/
├── main.js
├── style.css
└── building/
    ├── createModule.js
    ├── createRoof.js
    ├── layout.js
    └── materials.js
```

Semua ukuran dan posisi awal berada di `src/building/layout.js`. Untuk
mengubah susunan, edit `position`. Untuk mengubah posisi exploded view, edit
`exploded`.
