import { BUILDING, HIP_ROOF, MODULES } from '../building/layout.js'

const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
const meters = (value) => `${number.format(value)} m`
const floorY = BUILDING.floorThickness + BUILDING.floorTileThickness
const formatPlan = (width, depth) => `${number.format(width)} × ${number.format(depth)} m`

export const guideSections = [
  {
    id: 'denah-lantai', group: 'Ruang dan bukaan', title: 'Denah dan lantai',
    subtitle: 'Susunan tujuh modul dan ukuran ruang.',
    intro: 'Denah dibagi menjadi area depan, bagian tengah, dan bagian belakang. Lantai abu-abu memperlihatkan batas tiap ruang serta hubungan ruang tamu, koridor, dan kamar.',
    facts: [['Denah rumah', formatPlan(BUILDING.width, BUILDING.depth)], ['Jumlah modul', `${MODULES.length} bagian`], ['Pelat lantai pada model', meters(BUILDING.floorThickness)], ['Lapisan ubin', '2,5 cm']],
    details: MODULES.map(({ label }) => label),
  },
  {
    id: 'ruang-kerja', group: 'Ruang dan bukaan', title: 'Ruang kerja',
    subtitle: 'Meja, komputer, dan lemari rak terbuka.',
    intro: 'Ruang kerja berada di sisi kiri bagian tengah denah, dengan pintu yang diakses dari ruang tamu. Meja menghadap dinding luar kiri dan pintu berada di samping depan posisi duduk.',
    facts: [['Ukuran ruang', '3 × 4 m'], ['Lebar meja model', '1,45 m'], ['Lemari terbuka', '1,06 × 0,38 × 1,85 m'], ['Titik stopkontak', '2 titik']],
    details: ['Monitor dan papan ketik di atas meja. Unit CPU berada di bawah meja.', 'Lemari tanpa pintu berada di dinding belakang.', 'Satu stopkontak berada dekat meja dan satu lagi di dinding sisi dalam.'],
  },
  {
    id: 'ruang-tamu', group: 'Ruang dan bukaan', title: 'Ruang tamu',
    subtitle: 'Dua sofa membentuk L di dekat jendela.',
    intro: 'Ruang tamu menempati bagian kiri area depan. Satu sofa mengikuti dinding kiri dan sofa kedua berada di belakang jendela kiri. Televisi menghadap area duduk dari dinding samping pintu ruang kerja.',
    facts: [['Modul area depan', '9 × 4 m'], ['Tempat duduk', '2 sofa × 3 dudukan'], ['Lebar setiap sofa', '2,16 m'], ['Stopkontak ruang tamu', '3 titik']],
    details: ['Stopkontak TV berada di belakang perangkat.', 'Dua titik tambahan berada di ujung sofa sisi kiri dan di dinding antara jendela kiri dan pintu utama.'],
  },
  {
    id: 'kamar-tidur', group: 'Ruang dan bukaan', title: 'Kamar tidur',
    subtitle: 'Satu kamar depan dan dua kamar belakang.',
    intro: 'Tiga kamar tidur menggunakan lemari pakaian dan meja kecil. Kamar depan kanan memiliki ranjang ganda. Kedua kamar belakang memiliki ranjang tunggal dan pintu yang menghadap koridor.',
    facts: [['Kamar depan kanan', '3 × 4 m'], ['Kamar belakang', '2 ruang × 3 × 3 m'], ['Ranjang ganda', '1,55 × 2 m'], ['Ranjang tunggal', '0,92 × 1,90 m']],
    details: ['Setiap kamar memiliki satu lampu utama di tengah plafon dan dua titik stopkontak.', 'Sakelar lampu berada dekat pintu kamar.'],
  },
  {
    id: 'dinding', group: 'Ruang dan bukaan', title: 'Dinding dan lapisan',
    subtitle: 'Panel batako, nat mortar, dan plester putih.',
    intro: 'Dinding dimodelkan sebagai panel di antara garis kolom. Lapisan plester putih dapat dilepas lewat kontrol model utuh untuk memperlihatkan pola batako di belakangnya.',
    facts: [['Tinggi dinding', meters(BUILDING.wallHeight)], ['Tebal dinding dasar', meters(BUILDING.wallThickness)], ['Muka batako', '15 × 20 cm'], ['Nat mortar', '10 mm']],
    details: ['Model menampilkan ikatan setengah bata.', 'Lapisan plester pada model mempunyai tebal 18 mm.', 'Panel paling belakang digambarkan sebagai dinding putih sesuai kondisi yang dimodelkan.'],
  },
  {
    id: 'pintu', group: 'Ruang dan bukaan', title: 'Pintu',
    subtitle: 'Pintu utama, pintu kamar, dan pintu keluar.',
    intro: 'Pintu utama mempunyai dua daun kayu. Pintu kamar memakai satu daun per bukaan, dan pintu keluar di ujung koridor memakai kepala lengkung. Kusen, engsel, dan gagang terlihat pada model.',
    facts: [['Bukaan pintu utama', formatPlan(BUILDING.doorWidth, BUILDING.doorHeight)], ['Bukaan pintu kamar', '1 × 2 m'], ['Ventilasi pintu kamar', '50 cm'], ['Pintu utama', '2 daun']],
    details: ['Ukuran bukaan ditulis sebagai lebar × tinggi.', 'Klik daun pada pratinjau 3D untuk melihat ayunan pintu.'],
  },
  {
    id: 'jendela-ventilasi', group: 'Ruang dan bukaan', title: 'Jendela dan ventilasi',
    subtitle: 'Jendela depan, jendela tinggi, dan ventilasi terpisah.',
    intro: 'Dua jendela besar mengapit pintu utama. Jendela tinggi memanjang berada di panel samping kamar. Ventilasi horizontal di fasad berada di atas pintu utama dan kedua jendela.',
    facts: [['Jendela depan', '1,80 × 2 m'], ['Jendela tinggi samping', '3,18 × 0,50 m atau 2,18 × 0,50 m'], ['Tinggi ventilasi fasad', '20 cm'], ['Jarak ventilasi di atas bukaan', '30 cm']],
    details: ['Daun jendela depan berengsel samping. Daun jendela tinggi berengsel atas.', 'Ambang bawah jendela tinggi berada pada elevasi +2,50 m dari dasar model.', 'Klik daun jendela pada pratinjau 3D untuk membuka dan menutupnya.'],
  },
  {
    id: 'pondasi-sloof', group: 'Struktur', title: 'Pondasi dan sloof',
    subtitle: 'Grid poer, pedestal, dan sloof pengikat.',
    intro: 'Poer dan pedestal berada di bawah kolom pada grid empat kali empat. Sloof mengikuti jalur grid memanjang dan melintang. Pratinjau menampilkan rangkaian di bawah lantai.',
    facts: [['Jumlah poer', '16 titik'], ['Poer dalam model', '1 × 1 × 0,30 m'], ['Penampang sloof model', '20 × 25 cm'], ['Bentang sloof', '12 melintang, 12 memanjang']],
    details: ['Pedestal dimodelkan berukuran 46 × 46 cm dengan tinggi 37 cm.', 'Bagian atas sloof sejajar dasar ubin, 2,5 cm di bawah permukaan lantai jadi.'],
    note: 'Dimensi ini menggambarkan geometri model. Daya dukung pondasi, tulangan, dan beban masih memerlukan perhitungan dan data tanah.',
  },
  {
    id: 'kolom-ring-balok', group: 'Struktur', title: 'Kolom dan ring balok',
    subtitle: 'Enam belas kolom dan jalur balok atas.',
    intro: 'Kolom mengikuti grid dari A1 hingga D4. Ring balok melintang di setiap baris, memanjang di kedua sisi luar, serta mengikuti dua sisi koridor pada bagian tengah dan belakang.',
    facts: [['Jumlah kolom', '16 buah'], ['Tinggi kolom model', meters(BUILDING.wallHeight)], ['Penampang batang kolom', '32 × 32 cm'], ['Penampang ring balok model', '20 × 25 cm']],
    details: ['Sumbu ring balok berada pada elevasi 4 m dari dasar model.', 'Kepala kolom tampak melebar pada pertemuan ring balok.'],
    note: 'Ukuran pada model bersifat konseptual. Kapasitas tumpuan, mutu beton, dan detail tulangan ditetapkan melalui perhitungan struktur.',
  },
  {
    id: 'pengaku-bukaan', group: 'Struktur', title: 'Opsi pengaku dan tumpuan bukaan',
    subtitle: 'Empat penanda untuk kajian struktur dinding.',
    intro: 'Opsi ini menandai jalur pengaku tengah, lintel, kolom praktis, dan tumpuan bawah jendela tinggi. Garis menunjukkan lokasi kajian pada denah.',
    facts: [['Pengaku tengah', 'Elevasi +2 m pada model'], ['Lintel', 'Di atas bukaan'], ['Kolom praktis', 'Di sisi bukaan'], ['Tumpuan bawah jendela tinggi', 'Kajian sloof dan poer']],
    details: ['Jingga menunjukkan sumbu pengaku tengah. Biru menandai kepala bukaan.', 'Hijau menandai sisi bukaan dan ungu menandai lokasi kajian pada pondasi.'],
    note: 'Ukuran penampang, tulangan, dan kebutuhan penguatan ditentukan setelah analisis kondisi dinding, bukaan, dan jalur beban.',
  },
  {
    id: 'atap-limasan', group: 'Struktur', title: 'Atap limasan',
    subtitle: 'Empat bidang miring dan bubungan pendek.',
    intro: 'Atap limasan menutup seluruh denah. Empat bidang miring bertemu pada bubungan pendek dan jurai. Overstek membentang di tiap sisi bangunan.',
    facts: [['Bentuk atap', 'Limasan empat sisi'], ['Panjang bubungan', meters(HIP_ROOF.ridgeFrontZ - HIP_ROOF.ridgeBackZ)], ['Overstek', '65 cm'], ['Kenaikan ke bubungan', meters(BUILDING.roofRise)]],
    details: ['Proyeksi penutup atap pada denah berukuran 10,30 × 12,30 m, termasuk overstek.', 'Bubungan memanjang dari arah depan ke belakang.'],
  },
  {
    id: 'rangka-atap', group: 'Struktur', title: 'Rangka baja ringan',
    subtitle: 'Skema kuda-kuda, jurai, reng, dan ikatan angin.',
    intro: 'Pratinjau memperlihatkan susunan konseptual rangka di atas ring balok. Garis berwarna membedakan elemen utama dan lokasi tumpuan.',
    facts: [['Kuda-kuda utama', 'Contoh susunan melintang'], ['Kuda-kuda pemikul', '2 posisi kajian'], ['Jurai', '4 arah'], ['Pengaku', 'Ikatan angin silang']],
    details: ['Jingga untuk kuda-kuda pemikul. Biru muda untuk kaso anak.', 'Abu-abu untuk jalur reng. Hijau untuk ikatan angin.', 'Ungu menandai lokasi kajian tumpuan pada ring balok dan kepala kolom sudut.'],
    note: 'Profil, jumlah batang, jarak pemasangan, dan sambungan menunggu perhitungan rangka.',
  },
  {
    id: 'plafon', group: 'Interior dan instalasi', title: 'Plafon putih',
    subtitle: 'Tujuh panel yang rata dengan sisi bawah ring balok.',
    intro: 'Permukaan plafon mengikuti batas ruang dan mengelilingi kepala kolom. Seluruh panel berwarna putih. Permukaan bawah plafon segaris dengan sisi bawah ring balok.',
    facts: [['Jumlah panel', `${MODULES.length} panel`], ['Warna', 'Putih'], ['Tinggi dari lantai jadi', meters(BUILDING.wallHeight - BUILDING.upperRingBeamHeight / 2 - floorY)], ['Tepi panel', 'Mengikuti balok dan kolom']],
    details: ['Lampu utama terpasang di tengah kamar dan ruang kerja.', 'Rute kabel utama berada di atas ring balok dan turun dari sisi dalam ruangan.'],
  },
  {
    id: 'instalasi-listrik', group: 'Interior dan instalasi', title: 'Instalasi listrik',
    subtitle: 'Panel utama, lampu, sakelar, dan stopkontak.',
    intro: 'Panel listrik utama berada di sisi dalam rumah, di kanan pintu utama saat dilihat dari luar. Model menampilkan lima kelompok sirkit usulan untuk lampu rumah, lampu kanopi, dan tiga zona stopkontak.',
    facts: [['Lampu dalam rumah', '8 titik'], ['Lampu kanopi', '2 titik'], ['Stopkontak', '11 titik'], ['Kelompok sakelar', '7 kelompok']],
    details: ['Warna membedakan kelompok sirkit. Garis utuh menunjukkan jalur plafon dan pipa tempel, sedangkan garis putus-putus menunjukkan opsi tanam di panel pengisi baru atau lapisan tambahan.', 'Jalur berbelok untuk menghindari balok dan kolom. Kotak cabang di atas plafon memerlukan akses untuk inspeksi.', 'Kamar dan ruang kerja memiliki satu lampu dan dua stopkontak per ruang. Lorong, taman depan, dan kanopi punya sakelar masing-masing.'],
    note: 'Model menunjukkan koordinasi geometri. Jumlah sirkit final, ukuran penghantar dan pipa, pembumian, jarak aman, serta proteksi menunggu perhitungan dan verifikasi instalatir.',
  },
  {
    id: 'kanopi', group: 'Halaman depan', title: 'Kanopi depan',
    subtitle: 'Empat tiang, atap miring, lampu, dan talang.',
    intro: 'Kanopi lebar mengikuti fasad dan menjorok ke depan. Bagian belakangnya berada di bawah ujung overstek atap utama, lalu bidang penutup menurun ke arah talang depan.',
    facts: [['Kanopi lebar', '9 × 3 m'], ['Tiang kanopi', '4 buah'], ['Lampu kanopi', '2 titik'], ['Talang', 'Pipa turun di kanan depan']],
    details: ['Dua tiang berada dekat fasad dan dua lainnya berada di baris depan.', 'Penutup kanopi turun 10 cm per meter ke arah talang depan.', 'Kedua lampu kanopi menyala bersama lewat satu sakelar dekat pintu utama.', 'Model utuh juga menyediakan pilihan kanopi pintu utama selebar 3,60 m.'],
    note: 'Profil rangka, sambungan tiang, dan fondasi kanopi masih membutuhkan desain struktur.',
  },
  {
    id: 'halaman-jalan', group: 'Halaman depan', title: 'Lantai cor dan jalan raya',
    subtitle: 'Beton di bawah kanopi dan jarak ke tepi jalan.',
    intro: 'Lantai beton cor membentang di bawah kanopi lebar. Permukaannya miring ringan ke arah depan. Antara ujung kanopi dan jalan raya terdapat jalur tanah terbuka.',
    facts: [['Lantai cor', '9 × 3 m'], ['Jarak ke tepi jalan', '2 m'], ['Kemiringan lantai model', '1,5% ke depan'], ['Lebar visual jalan', '6 m, ilustratif']],
    details: ['Pelat beton dalam model mempunyai tebal 16 cm.', 'Dudukan tiang kanopi mengikuti permukaan beton.', 'Pipa turun talang berhenti pada elevasi lantai cor di dekat tiang depan kanan.'],
  },
]
