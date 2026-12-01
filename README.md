# Modular Building 3D

Prototype bangunan 3D modular berukuran **9 × 11 meter** menggunakan Three.js
dan Vite. Lantai, panel dinding, tiang struktur, dan atap dibuat sebagai
komponen terpisah sehingga dapat dipilih, digeser, dipecah, dan disusun kembali.

## Denah awal

- Area depan terbuka: 9 × 4 m
- Ruang kerja kiri depan: 3 × 4 m, dengan meja, kursi, komputer desktop, dan lemari rak terbuka
- Koridor tengah: 3 × 4 m
- Kamar depan kanan: 3 × 4 m
- Kamar belakang kiri: 3 × 3 m
- Area belakang tengah: 3 × 3 m
- Kamar belakang kanan: 3 × 3 m
- Tinggi dinding beton: 4 m
- Grid struktur: 16 tiang pada 4 garis X × 4 garis Z
- Pondasi konseptual: 16 poer dan pedestal pada grid 4 × 4 dengan 12 bentang sloof melintang dan 12 bentang memanjang. Pada model, puncak sloof berada di dasar ubin, 2,5 cm di bawah permukaan lantai.
- Semua 16 tiang setinggi 4 m dengan ring balok pada satu elevasi.
- Atap limasan empat sisi menutup seluruh denah. Bubungan memanjang 2 m dari depan ke belakang dengan overstek 65 cm di semua sisi.
- Skema rangka menunjukkan satu kuda-kuda utama melintang, sepasang kuda-kuda pemikul, empat jurai, contoh kaso anak, jalur reng, dan ikatan angin silang. Penanda tumpuan terletak pada ring balok samping dan kepala kolom sudut. Profil, jumlah batang, jarak, dan sambungan menunggu perhitungan.
- Dua jendela pada dinding paling belakang dihilangkan; panel belakang kiri dan kanan menjadi dinding putih penuh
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

- **Jelajah rumah** membuka tampilan setinggi mata untuk tujuh area denah dan teras depan serta halaman belakang. Pilih tujuan, gunakan WASD atau tombol gerak untuk berjalan, dan seret untuk menoleh.
- **Potongan & Ukur** membuka potongan B–B melalui kedua jendela tinggi. Pilih A–A untuk melihat bangunan dari jalan ke belakang, geser bidang, atau balik sisi pandang. Aktifkan **Ukur 2 titik** dan klik permukaan yang terlihat untuk membaca jarak 3D, jarak datar, serta beda tinggi dari geometri model.
- **Kembali ke model** mengembalikan susunan komponen dan pengaturan tampilan model sebelumnya. **Grid model** menampilkan kembali kisi saat diperlukan.
- Klik komponen di model atau panel untuk memilihnya.
- Klik daun pintu atau jendela untuk membuka dan menutupnya. Tombol yang sama tersedia saat memilih dinding yang memuat bukaan tersebut. Setiap daun bergerak sendiri. Jendela depan berengsel samping dan jendela tinggi berengsel atas.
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
- **Jalur Pondasi** mengisolasi sloof, pedestal, dan poer pada posisi terpasang. Gunakan filter melintang, memanjang, atau sisi jendela tinggi A2–A4 dan D2–D4. Pilih sloof atau poer untuk melihat bentang antarsumbu dan titik yang terhubung.
- **Pisahkan rangka atas** memindahkan ring balok dan rangka baja ringan.
- **Susun kembali** mengembalikan denah awal.
- **Sembunyikan atap** memperlihatkan skema rangka baja ringan dan legenda tumpuan, kuda-kuda pemikul, serta ikatan angin.
- **Opsi balok pengaku tengah** menampilkan garis sumbu usulan pada tengah tinggi dua dinding samping depan (+2,00 m). Penampang dan tulangan menunggu perhitungan.
- **Opsi balok lintel** menandai kepala bukaan pintu, jendela, dan ventilasi terpisah dengan garis biru. Untuk pintu kamar dengan ventilasi menyatu, garis berada di atas seluruh bukaan. Tumpuan, penampang, dan tulangan menunggu perhitungan.
- **Opsi kolom praktis** menandai lokasi kajian tumpuan di kedua sisi bukaan dengan garis hijau. Bukaan dengan ventilasi terpisah yang bertumpuk di fasad berbagi penanda sisi.
- **Opsi poer jendela tinggi** menampilkan proyeksi sisi jendela tinggi pada poer model untuk kajian poer bersama atau perluasan. Gunakan bersama **Pisahkan pondasi**.

- **Jalur listrik** membuka usulan rute pipa dari panel di dekat pintu utama. Pilih kondisi dinding, kelompok sirkit, dan penanda persilangan pada panel.

## Audit rute pipa listrik

Model menunjukkan lima kelompok usulan pada varian kanopi lebar. Pilihan tanpa lampu kanopi menunjukkan empat kelompok.

| ID | Kelompok | Perangkat | Panjang pipa tempel dalam model |
| --- | --- | ---: | ---: |
| L1 | Lampu dalam rumah | 8 lampu, 6 sakelar | 63,5 m |
| L2 | Lampu kanopi | 2 lampu, 1 sakelar | 17,6 m |
| S1 | Stopkontak ruang kerja dan kamar depan kanan | 4 stopkontak | 38,1 m |
| S2 | Stopkontak kedua kamar belakang | 4 stopkontak | 40,3 m |
| S3 | Stopkontak ruang tamu dan TV | 3 stopkontak | 29,6 m |

Panjang adalah jumlah ruas sumbu pipa dari panel ke perangkat, termasuk cabang. Panjang penghantar untuk perhitungan jatuh voltase mengikuti masing-masing lintasan. Jalur dari meter ke panel, belokan produk akhir, dan cadangan pemasangan masih perlu survei.

- **Dinding eksisting.** Pipa ada di permukaan. Rute memakai ruang plafon dan turun di sisi balok atau kolom. Metode dan lokasi pengikat pada elemen struktural menunggu pemeriksaan struktur dan posisi tulangan.
- **Panel baru.** Garis putus-putus menunjukkan kandidat pipa di dalam panel pengisi nonstruktural atau lapisan tambahan. Kotak transisi dan cabang perlu akses inspeksi. Persilangan antar kelompok memakai elevasi berbeda tanpa sambungan di titik silang.
- **Pemeriksaan model.** `npm run check:electrical` memeriksa keterhubungan jalur dari panel, benturan pipa dengan balok dan kolom, jarak terhadap garis rangka baja yang tergambar, serta persinggungan pipa dan kotak antarjalur. Sakelar area depan bergeser 12 cm pada gambar agar jalurnya terpisah dari keluaran panel. Dimensi pipa, kotak, dan jarak pada model bersifat visual.

Instalatir memerlukan daya dan fasa PLN, daftar beban dan dayanya, posisi meter dan panel di lapangan, jenis dinding dan ruang plafon, gambar struktur dan jalur utilitas lain, serta data sistem pembumian. Data tersebut digunakan untuk menentukan jumlah sirkit, kemampuan hantar arus dan koreksi pengelompokan, jatuh voltase, ukuran pipa dan radius belok, proteksi arus lebih dan arus sisa, serta perlindungan peralatan kanopi. Pemeriksaan dan pengujian lapangan mendasari proses laik operasi. [PUIL sistem perkawatan dan proteksi kejut](https://pesta.bsn.go.id/produk/by_ics/37?ics_no=13&key=) · [PUIL desain dan verifikasi](https://pesta.bsn.go.id/produk/detail/12857-sni0225-22020) · [Panduan SLO ESDM](https://esdm.go.id/id/berita-unit/direktorat-jenderal-ketenagalistrikan/mengenal-slo-syarat-penyambungan-listrik-yang-aman)

## Production build

Halaman **Denah dan potongan** (`/panduan/gambar-kerja/`) menampilkan denah A-01,
potongan memanjang A-02, dan potongan melintang A-03 dari geometri model yang sama.
Untuk skala 1:75, cetak ketiga lembar pada A3 lanskap, ukuran 100%, tanpa header
dan footer browser. Lembar R0 dipakai untuk koordinasi dan pengecekan data tapak.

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
SNI 1727:2020, SNI 2847:2019, SNI 8460:2017, SNI 7971:2013, dan SNI 8399:2025.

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
