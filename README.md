# Modular Building 3D

Kamar mandi dalam menjadi bagian tetap Kamar 1 di seluruh tampilan. Gunakan `?tampilan=kamar-mandi` untuk fokus pada modul kamar utama, atau pilih “Jelajah rumah” lalu “Kamar mandi dalam” untuk masuk.

Prototype bangunan 3D modular berukuran **9 × 14 meter** menggunakan Three.js
dan Vite. Lantai, panel dinding, tiang struktur, dan atap dibuat sebagai
komponen terpisah sehingga dapat dipilih, digeser, dipecah, dan disusun kembali.

## Orientasi denah

Di `?tampilan=denah`, jalan berada di bawah dan bagian belakang rumah di atas. Kiri dan kanan mengikuti pandangan dari jalan ke pintu utama. Huruf A sampai D dibaca dari kiri ke kanan.

| Jarak dari fasad | Kiri | Tengah | Kanan |
| --- | --- | --- | --- |
| 10–14 m | Ruang makan terbuka | Lorong belakang | Kamar 3 |
| 5–10 m | Kamar 1 (utama) dan kamar mandi | Lorong | Kamar 2 |
| 0–5 m | Ruang tamu | Ruang tamu | Ruang tamu |

Nama ruang, posisi dan ukuran pada denah panduan serta gambar A-01 dan A-03 mengikuti `src/building/layout.js`. Buka `/panduan/kolom-ring-balok/` untuk melihat posisi tiang pada denah.

## Tampilan 16 tiang A1–D4

Pilih **Atur 16 tiang · A1–D4** atau buka `?tampilan=tiang`. Pilih kode pada denah atau daftar, lalu **Rata** atau **Menonjol**. Tiang di keliling rumah memiliki pengaturan **Dalam** dan **Luar** yang terpisah. Pada tiang sudut, pilihan luar berlaku di kedua sisi luar. Empat tiang interior B2, C2, B3 dan C3 memiliki satu pengaturan masing-masing.

Gunakan **Tampak depan** pada baris 1 atau buka `?tampilan=fasad` untuk membandingkan keempat tiang depan. Browser menyimpan pilihan per tiang. Pengaturan lama B1 dan C1 berlaku sebagai nilai awal untuk sisi luar keduanya. **Pulihkan rekomendasi** meratakan seluruh sisi dalam serta sisi luar B1, C1, B4 dan C4. Sisi luar A dan D menonjol. Klik **Selesai** atau tekan Escape untuk kembali.

Mode rata menambahkan lapisan visual pada dinding dan muka tiang. Ukuran beton 32 × 32 cm, kaki, kepala, ring balok, teras dan kanopi tetap. Lapisan disembunyikan saat komponen terkait dipisahkan dan muncul kembali setelah disusun. Ini simulasi tampilan, bukan spesifikasi pekerjaan plester.

## Teras dan kanopi depan

Buka `?tampilan=kanopi` atau **Teras dan kanopi · Pisah dan susun**. Pilih satu komponen atau semuanya. Dak beton teras dapat dipisahkan dari atap limasan rumah. **Tampak depan** memperlihatkan posisi kedua tiang dari jalan. **Selesai** kembali ke model utama.

Lantai teras 4,30 × 3,35 m mengikuti tepi dak dan sejajar dengan lantai jadi rumah. Keramik abu-abu bermodul 1 × 1 m mengikuti garis nat ruang tamu melewati ambang pintu utama. Ketebalan lantai 16 cm sudah termasuk keramik. Batu andesit abu-abu 60 × 30 cm berpola berselang-seling menutup halaman di kedua sisi selebar 2,35 m serta area 9 × 1,65 m di depan teras sampai jalan. Permukaan batu turun 1% ke jalan. Di depan teras, batu berada sekitar 11,4 cm di bawah keramik teras.

Permukaan dak beton sedikit menurun ke tepi depan. Air jatuh langsung dari tepi dak tanpa talang atau pipa. Tebal tepi depan 12 cm hanya untuk visualisasi. Overstek 65 cm menghasilkan lebar atap teras 4,30 m. T1 dan T2 berjarak 3 m antarsumbu, masing-masing segaris dengan B1 dan C1. Sumbu tiang teras berada 2,70 m dari muka plester dan sekitar 2,78 m dari sumbu fasad. Dua poer dan tiga sloof mengikuti jalur B1–T1–T2–C1. Ring balok di atas mengikuti jalur yang sama.

Kanopi cor J01 dan J02 dapat dipilih terpisah. Komponen yang saling mengunci berpindah dengan transisi memudar agar tidak menembus bagian lain. Posisi terpasang mengikuti sumbu semula.

Jalankan `node scripts/check-canopy.mjs` untuk menguji sambungan dan tampilan bongkar-pasang.

Menu juga menyediakan kanopi miring 3 × 3 m, kanopi lebar 9 × 3 m dan pilihan tanpa kanopi. Talang dan pipa turun hanya ada pada kedua pilihan kanopi miring. Dimensi, sambungan, beda elevasi sloof teras, kapasitas pondasi dan tulangan dak masih perlu perhitungan.


## Atur perabot rumah

Buka `?tampilan=perabot` atau pilih **Atur perabot** di denah. Pilih salah satu dari tiga kamar tidur, ruang tamu, atau ruang makan. Seret perabot langsung di lantai atau pilih namanya di daftar. Meja dan kursi bisa dipindahkan sendiri-sendiri. Komputer ikut meja, buku ikut rak, dan perlengkapan kamar mandi tetap di tempatnya.

- Di `?tampilan=perabot&ruang=ruang-tamu`, kedua sofa, meja tamu, meja TV, dan TV bisa diatur terpisah. Saat meja dipindah, TV tetap di posisi semula dan turun ke lantai bila tidak tertopang. Pilih TV atau mejanya lalu tekan **Letakkan TV di atas meja TV** untuk menyelaraskan keduanya. Buku di meja tamu ikut bergeser bersama meja.
- Di `?tampilan=perabot&ruang=ruang-makan`, meja bundar dan masing-masing dari enam kursi dapat digeser dan diputar di area 4 × 4 m.
- Tombol panah menggeser 1 cm. Tahan Shift sambil menekan panah untuk 10 cm.
- Tekan R untuk memutar 90° searah jarum jam atau Shift+R untuk arah sebaliknya. Penggeser sudut mengatur putaran per derajat.
- Peringatan oranye menunjukkan potensi benturan perabot, kaki tiang, atau ayunan pintu. Posisi yang berbenturan tetap dapat disimpan.
- Pilih **Urungkan**, **Ulangi**, **Posisi awal perabot**, atau **Reset kamar** / **Reset ruang** untuk mengoreksi penataan. **Selesai** kembali ke tampilan sebelumnya.
- Perubahan disimpan otomatis di browser untuk alamat dan port yang sama. Gambar kerja statis A04 tetap menunjukkan susunan awal.

Posisi perabot dari denah lama dibaca dengan sumbu kiri–kanan dan sudut putar yang dicerminkan. Perubahan berikutnya disimpan terpisah dari data lama.

## Rangka kamar mandi utama

Pilih **Rangka kamar mandi** atau buka `?tampilan=rangka-km`. Gunakan daftar atau klik bagian pada model. **Pisahkan** dan **Susun kembali** berlaku pada pilihan aktif. **Pilih semua** mengatur 12 bagian sekaligus. Tutup untuk kembali ke kondisi rumah sebelumnya. Pada model rumah, komponen juga masuk ke daftar modul, Pecah semua, Pisahkan pondasi, Pisahkan tiang, Pisahkan rangka atas dan Susun kembali.

- Dua sloof dan dua pengikat atas membentuk L dari K1 di jalur A3–B3, melalui K2 di sudut partisi, ke K3 di jalur A2–A3 antara J04 dan J07. Panjang masing-masing jalur L sekitar 3,81 m antarsumbu.
- Tiga kolom praktis dan dua pengaku pintu mengikuti ketebalan inti partisi 12 cm. Lintel P06 berada di atas bukaan. Dalam model, tinggi lintel 18 cm, pengikat atas 20 cm dan sloof mengikuti grid utama 20 × 25 cm. Ini asumsi visual untuk memeriksa pertemuan geometri, bukan spesifikasi pelaksanaan.
- Di bawah K2 terdapat poer 100 × 100 × 30 cm dan pedestal 46 × 46 × 12 cm yang dapat dilepas satu per satu. Dasar poer sejajar grid utama pada −0,55 m. Pedestal mengisi celah dari −0,25 m sampai bawah kedua sloof pada −0,13 m. Ukuran ini untuk koordinasi model. Beban, tanah, penurunan, sambungan dan tulangan perlu diperiksa insinyur struktur. Rangka L tidak dimodelkan sebagai penyangga atap.
- Periksa dua cabang di **Jalur Pondasi** dan jalur pipa pada **Jalur air dan pembuangan**. Jarak hasil uji merupakan jarak kotak pembatas geometri, bukan toleransi konstruksi.

## Tata ruang

- Dua sofa kain berukuran 2,16 × 0,82 × 0,90 m membentuk L di sisi kiri ruang tamu depan 9 × 5 m. Sofa dekat jendela menghadap TV dan meja TV yang berada di tengah dinding kamar utama.
- Meja tamu kayu 104 × 46 × 43,5 cm berada di tengah antara sofa utama dan TV. Model diadaptasi dari ruang tamu di `perumahan-arunika-3d/src/residence-model.js`.
- Kamar 2 kanan tengah berukuran 3 × 5 m dengan ranjang ganda 200 × 160 cm, lemari, rak, dan meja komputer.
- Modul Kamar 1 di kiri berukuran 4 × 5 m, termasuk kamar mandi di sudut kiri belakang seluas 3,62 m² antarsumbu. Sisa area antarsumbu sekitar 16,38 m². Akses kamar dari ruang makan dekat lorong.
- Kamar mandi berukuran 2 × 1,81 m antarsumbu, sekitar 1,84 × 1,65 m antarpermukaan plester sebelum tonjolan kolom. P06 membuka ke dalam. Bukaan J07 berkaca buram dipisahkan dari J04 oleh dinding selebar 20 cm. Lantai kamar mandi rata dengan lantai kamar, dengan plafon dan lampu sendiri.
- Dua partisi kamar mandi serta lapisan plesternya dapat dipisahkan. Tumpuan partisi dimodelkan secara konseptual. Kemiringan lantai dan lapisan kedap air belum dirancang.
- Pintu kamar 2 dan 3 berdampingan di sisi kanan lorong, masing-masing 88 cm dari sumbu tiang C3. Ketiga pintu kamar membuka ke dalam dan mengikuti model pintu kamar mandi P06. Lebar bukaan 90 cm, kepala kusen di elevasi +2,25 m dan dinding penuh di atas kusen tanpa ventilasi.
- Kamar 3 kanan belakang berukuran 3 × 4 m dengan ranjang ganda 200 × 160 cm, lemari 94 cm di kiri ranjang dan meja kerja 90 cm di seberangnya. Buka `?tampilan=kamar-3` untuk melihat penataan kamar.
- Lorong tengah berukuran 2 × 5 m. Lorong belakang 2 × 4 m menyatu dengan ruang makan 4 × 4 m tanpa dinding atau pintu. Luas gabungannya 24 m² antarsumbu.
- Lebar bentang fasad 3 + 3 + 3 m. Tiga baris berikutnya memakai 4 + 2 + 3 m. Sloof B1–B2 mengikuti pergeseran 1 m. Model ini memerlukan verifikasi struktur.
- Pintu samping P07 di dinding kiri ruang makan membuka ke luar dengan engsel dekat A4. Bukaan 1 m, kepala kusen pada +2,25 m. Jendela tinggi J06 tetap di atasnya. Buka `?tampilan=pintu-samping` atau pilih **Halaman samping ruang makan** di Jelajah rumah.
- Meja makan bundar berdiameter 1,48 m dengan enam kursi kayu menempati sisi kiri. Lorong belakang tetap terbuka.
- Sofa, ranjang, meja dan kursi makan menggunakan salinan lokal model GLB Kota Node 3D dari `perumahan-arunika-3d/public/models`. Ukuran keseluruhan ranjang termasuk selimut adalah 1,80 × 2,00 m untuk kamar utama dan 1,60 × 2,00 m untuk Kamar 2 dan Kamar 3.
- Tinggi dinding beton: 4 m
- Grid struktur: 16 tiang pada empat baris, masing-masing empat tiang. Sumbu baris dari depan berada pada 0, 5, 10, dan 14 m. Luas antarsumbu 126 m², di luar kanopi depan 3 m.
- Pondasi konsep terdiri dari 19 pasang poer dan pedestal, yaitu 16 utama, satu di K2 dan dua di teras. Total 29 bentang sloof terdiri dari 24 bentang utama, dua cabang kamar mandi dan tiga di teras.
- Sumbu ring balok pada 16 tiang rumah tetap di +4 m. Sumbu balok teras T1 dan T2 berada di +3,505 m.
- Bidang limasan, rangka dan lis depan tetap utuh di atas dak teras. Permukaan dak menyentuh sisi bawah lis di +3,782 m dan turun ke +3,750 m di tepi depan. Bubungan memanjang 5 m dari depan ke belakang dengan overstek 65 cm di semua sisi.
- Skema rangka menunjukkan satu kuda-kuda utama melintang, sepasang kuda-kuda pemikul, empat jurai, contoh kaso anak, jalur reng, dan ikatan angin silang. Penanda tumpuan terletak pada ring balok samping dan kepala kolom sudut. Profil, jumlah batang, jarak, dan sambungan menunggu perhitungan.
- Dua jendela pada dinding paling belakang dihilangkan; panel belakang kiri dan kanan menjadi dinding putih penuh
- Dinding: batako cokelat muka 15 × 20 cm dengan ikatan setengah bata, dilapisi panel plester putih yang dapat dilepas
- Dinding paling belakang: dinding dapur putih yang sudah ada, sehingga tidak memakai visual batako baru
- P01 memakai dua daun pintu masing-masing 80 cm (160 cm total). Bukaan dinding 170,8 cm mencakup kusen 4,4 cm dan celah 0,6 cm per sisi serta celah tengah 0,8 cm. Kepala kusen tetap pada +2,50 m. V02 berukuran 170,8 × 30 cm. Baris roster dimulai 30 cm di atas kepala kusen. Buka `?tampilan=pintu-utama` untuk melihatnya dari teras.
- Jendela samping J03–J07 memiliki ambang +2,60 m dan puncak kusen beserta lis +3,10 m dari datum model, sejajar dengan tepi atas roster. Kusen bawah J03–J07 tanpa ambang cor menonjol. Kedua kanopi cor berada 9 cm di atas roster. Permukaan atas kanopi turun dari +3,315 m di dinding ke +3,290 m di tepi luar. Periksa sejajar mata di `?tampilan=jendela-kiri` atau `?tampilan=jendela-kanan`.
- Buka `?tampilan=angin-angin` untuk melihat roster fasad. V01, V02 dan V03 masing-masing memiliki 5 roster hitam doff selebar 15 cm dan tinggi 30 cm. Tepi luar roster pertama dan terakhir segaris dengan tepi bukaan. Empat jarak bersih dibagi rata, masing-masing 26,25 cm untuk jendela dan 23,95 cm untuk pintu. Ketiga baris berada di elevasi +2,80 sampai +3,10 m. Luas bebas ventilasi tergantung pada motif produk.
- Dinding samping ruang tamu memiliki V04 di kiri dan V05 di kanan. Setiap baris berisi 10 roster hitam tegak 15 × 30 cm, panjang baris 3,8625 m dan jarak bersih antar-roster 26,25 cm. Kedua ujung baris berjarak sekitar 41 cm dari muka tiang. Pusat baris berjarak 2,50 m dari sumbu fasad dan ketinggiannya sama dengan V01–V03, yaitu +2,80 sampai +3,10 m. Buka `?tampilan=roster-kiri` atau `?tampilan=roster-kanan` untuk melihatnya.
- Dua kanopi cor di atas J01 dan J02 dimodelkan selebar 2,20 m dengan proyeksi 75 cm dari muka plester dasar, bidang atas turun 2,5 cm, dan alur tetes di bawah ujung depan. Tujuannya mengurangi tampias. Geometri visual belum menentukan detail tulangan, penjangkaran ke struktur, kedap air atau kapasitas beban.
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

- **Jelajah rumah** menyediakan delapan tujuan di dalam rumah, teras depan dan halaman belakang. Pilih tujuan, gunakan WASD atau tombol gerak untuk berjalan, dan seret untuk menoleh.
- **Tata ruang** atau `?tampilan=denah` memperlihatkan ruang dari atas tanpa atap, rangka baja ringan, dan plafon.
- **Potongan & Ukur** membuka potongan B–B melalui kedua jendela tinggi. Pilih A–A untuk melihat bangunan dari jalan ke belakang, geser bidang, atau balik sisi pandang. Aktifkan **Ukur 2 titik** dan klik permukaan yang terlihat untuk membaca jarak 3D, jarak datar, serta beda tinggi dari geometri model.
- **Kembali ke model** mengembalikan susunan komponen dan pengaturan tampilan model sebelumnya. **Grid model** menampilkan kembali kisi saat diperlukan.
- Klik komponen di model atau panel untuk memilihnya.
- Klik daun pintu atau jendela untuk membuka dan menutupnya. Tombol yang sama tersedia saat memilih dinding yang memuat bukaan tersebut. Setiap daun bergerak sendiri. Pada J01 dan J02, daun tengah berengsel atas dan membuka ke luar dari bawah hingga 35°. Kedua daun samping tetap berengsel samping dengan bukaan 75°. Jendela tinggi tetap berengsel atas. Buka `?tampilan=jendela-depan` untuk melihat kedua daun tengah terbuka.
- Tarik panah merah untuk menggeser pada sumbu X.
- Tarik panah biru untuk menggeser pada sumbu Z.
- Pergeseran menggunakan snap grid 0,5 meter.
- Drag area kosong untuk memutar kamera.
- Scroll untuk zoom.
- **Hanya struktur** atau `?tampilan=struktur` memperlihatkan pondasi, sloof, tiang, balok atas dan lintel rumah utama beserta rangka kamar mandi dan teras. Gunakan tombol **Pondasi** (poer dan pedestal), **Sloof**, **Tiang** dan **Ring balok** (termasuk lintel) secara terpisah. Tanda centang menunjukkan kelompok yang terlihat. Klik **Kembali ke model** atau tekan Esc untuk memulihkan tampilan sebelumnya.
- **Pecah semua** menampilkan exploded view seluruh komponen.
- **Pisahkan dinding** memindahkan seluruh panel dinding beserta lapisan putihnya dari grid tiang.
- **Lepas lapisan putih** memisahkan lapisan plester putih dari seluruh dinding dan menampilkan material di belakangnya.
- **Pisahkan tiang** memindahkan seluruh tiang struktur secara mandiri.
- **Pisahkan pondasi** memindahkan poer, pedestal, dan jaringan sloof.
- **Jalur Pondasi** mengisolasi sloof, pedestal, dan poer pada posisi terpasang. Gunakan filter melintang, memanjang, atau sisi jendela tinggi A2–A4 dan D2–D4. Pilih sloof atau poer untuk melihat bentang antarsumbu dan titik yang terhubung.
- **Pisahkan rangka atas** memindahkan ring balok dan rangka baja ringan.
- **Susun kembali** mengembalikan denah awal.
- **Sembunyikan atap dan rangka** membuka tampilan rumah tanpa penutup atap dan baja ringan. Tiang, ring balok, dinding dan perabot tetap pada posisinya. Klik **Tampilkan atap dan rangka** untuk memasang keduanya kembali. Tautan langsung `?tampilan=tanpa-atap` membuka pandangan dari atas secara diagonal.
- **Sembunyikan atap** memperlihatkan skema rangka baja ringan dan legenda tumpuan, kuda-kuda pemikul, serta ikatan angin.
- **Opsi balok pengaku tengah** menampilkan garis sumbu usulan pada tengah tinggi dua dinding samping depan (+2,00 m). Penampang dan tulangan menunggu perhitungan.
- **Opsi balok lintel** menandai kepala bukaan pintu, jendela, dan ventilasi terpisah dengan garis biru. Pada P03–P06, garis mengikuti kepala kusen di elevasi +2,25 m. Tumpuan, penampang, dan tulangan menunggu perhitungan.
- **Opsi kolom praktis** menandai lokasi kajian tumpuan di kedua sisi bukaan dengan garis hijau. Bukaan dengan ventilasi terpisah yang bertumpuk di fasad berbagi penanda sisi.
- **Opsi poer jendela tinggi** menampilkan proyeksi sisi jendela tinggi pada poer model untuk kajian poer bersama atau perluasan. Gunakan bersama **Pisahkan pondasi**.

- **Jalur listrik** membuka usulan rute pipa dari panel di dekat pintu utama. Pilih kondisi dinding, kelompok sirkit, dan penanda persilangan pada panel.

## Audit rute pipa listrik

Model menunjukkan lima kelompok usulan pada teras dak beton dan kedua varian kanopi. Pilihan tanpa kanopi menunjukkan empat kelompok.

| ID | Kelompok | Perangkat | Panjang pipa tempel dalam model |
| --- | --- | ---: | ---: |
| L1 | Lampu dalam rumah | 9 lampu, 7 sakelar | 72,4 m |
| L2 | Lampu kanopi | 2 lampu, 1 sakelar | 14,1 m (teras), 14,2 m (tengah) atau 17,8 m (lebar) |
| S1 | Stopkontak kamar utama dan kamar 2 | 4 stopkontak | 38,2 m |
| S2 | Stopkontak kamar 3 dan ruang makan | 4 stopkontak | 45,7 m |
| S3 | Stopkontak ruang tamu dan TV | 3 stopkontak | 27,0 m |

Panjang adalah jumlah ruas sumbu pipa dari panel ke perangkat, termasuk cabang. Panjang penghantar untuk perhitungan jatuh voltase mengikuti masing-masing lintasan. Jalur dari meter ke panel, belokan produk akhir, dan cadangan pemasangan masih perlu survei.

- **Dinding eksisting.** Pipa ada di permukaan. Rute memakai ruang plafon dan turun di sisi balok atau kolom. Metode dan lokasi pengikat pada elemen struktural menunggu pemeriksaan struktur dan posisi tulangan.
- **Panel baru.** Garis putus-putus menunjukkan kandidat pipa di dalam panel pengisi nonstruktural atau lapisan tambahan. Kotak transisi dan cabang perlu akses inspeksi. Persilangan antar kelompok memakai elevasi berbeda tanpa sambungan di titik silang.
- **Pemeriksaan model.** `npm run check:electrical` memeriksa keterhubungan jalur dari panel, benturan pipa dengan balok dan kolom, jarak terhadap garis rangka baja yang tergambar, serta persinggungan pipa dan kotak antarjalur. Sakelar area depan bergeser 12 cm pada gambar agar jalurnya terpisah dari keluaran panel. Dimensi pipa, kotak, dan jarak pada model bersifat visual.

Instalatir memerlukan daya dan fasa PLN, daftar beban dan dayanya, posisi meter dan panel di lapangan, jenis dinding dan ruang plafon, gambar struktur dan jalur utilitas lain, serta data sistem pembumian. Data tersebut digunakan untuk menentukan jumlah sirkit, kemampuan hantar arus dan koreksi pengelompokan, jatuh voltase, ukuran pipa dan radius belok, proteksi arus lebih dan arus sisa, serta perlindungan peralatan kanopi. Pemeriksaan dan pengujian lapangan mendasari proses laik operasi. [PUIL sistem perkawatan dan proteksi kejut](https://pesta.bsn.go.id/produk/by_ics/37?ics_no=13&key=) · [PUIL desain dan verifikasi](https://pesta.bsn.go.id/produk/detail/12857-sni0225-22020) · [Panduan SLO ESDM](https://esdm.go.id/id/berita-unit/direktorat-jenderal-ketenagalistrikan/mengenal-slo-syarat-penyambungan-listrik-yang-aman)

## Production build

### Jalur air Kamar 1

Buka **Jalur air dan pembuangan** atau `?tampilan=air`. Pilih warna untuk menampilkan satu jaringan, pilih lagi untuk melihat semuanya. **Pisahkan pipa** dan **Susun kembali** mengubah detail sementara. Tutup detail untuk kembali ke posisi model sebelumnya. Di model utama, ketiga jaringan dapat digeser sendiri dan ikut dalam Pecah semua dan Susun kembali.

- Biru menunjukkan titik pasok di sisi kiri, katup isolasi dan distribusi ke keran, pancuran dan tangki kloset. Dua selongsong menembus panel dinding di atas sloof.
- Hijau menunjukkan sifon wastafel dan saluran lantai menuju kolektor air bekas. Jingga menunjukkan buangan kloset. Keduanya lewat di bawah bentang A2–A3 dengan akses pembersihan terpisah. Kemiringan model pada jalur mendatar masing-masing 2,2% dan 2%. [IPC 704.1](https://codes.iccsafe.org/s/IPC2021P1/chapter-7-sanitary-drainage/IPC2021P1-Ch07-Sec704.1) dipakai sebagai pembanding kemiringan.
- Ujung pipa di luar hanya menunjukkan arah sambungan. Posisi batas lahan, sumber, tekanan, kapasitas, ven, elevasi penerima, pengolahan air limbah dan detail konstruksi perlu dikonfirmasi. Diameter adalah ukuran visual. Siku, sambungan dan selongsong disederhanakan. Periksa kelayakan galian, perlindungan pondasi dan ketentuan plambing setempat sebelum pelaksanaan.
- `npm run check:plumbing` memeriksa lintasan, arah penurunan, bukaan, jarak geometri terhadap struktur dan posisi pisah-susun.

Jalankan `npm run check:ensuite` untuk memeriksa kesesuaian posisi ruang dan kode tiang pada panduan, label ruang pada gambar, akses kamar mandi, ayunan pintu, panel lantai dan plafon, posisi komponen saat dipisahkan serta kode bukaan pada gambar.

Halaman **Denah dan potongan** (`/panduan/gambar-kerja/`) menampilkan denah A-01,
potongan memanjang A-02, potongan melintang A-03 serta detail Kamar 1 dan potongan C–C pada A-04.
Untuk skala denah 1:100, potongan rumah 1:75 dan detail 1:25, cetak keempat lembar pada A3 lanskap, ukuran 100%, tanpa header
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
