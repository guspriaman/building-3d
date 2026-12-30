import { BUILDING, HIP_ROOF, MODULES, ROW_OFFSETS, gridAtRow, INTERIOR_DOOR, DINING_EXIT, ENSUITE, wallFaceOffset } from '../building/layout.js'

const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
const meters = (value) => `${number.format(value)} m`
const floorY = BUILDING.floorThickness + BUILDING.floorTileThickness
const formatPlan = (width, depth) => `${number.format(width)} × ${number.format(depth)} m`
function spans(row) {
  const grid = gridAtRow(row)
  return grid.slice(1).map((x, index) => number.format(x - grid[index])).join(' + ') + ' m'
}
const bathSize = formatPlan(ENSUITE.width, ENSUITE.depth)
const bathClear = formatPlan(ENSUITE.width - 2 * wallFaceOffset, ENSUITE.depth - 2 * wallFaceOffset)

export const guideSections = [
  {
    id: 'denah-lantai', group: 'Ruang dan bukaan', title: 'Denah dan lantai',
    subtitle: 'Susunan tujuh modul dan ukuran ruang.',
    intro: 'Jalan dan pintu utama berada di bawah denah. Dari depan rumah, Kamar 1 dan ruang makan berada di kiri. Kamar 2 dan Kamar 3 berada di kanan. Lorong tengah menyatu dengan ruang makan di belakang.',
    facts: [['Denah rumah', formatPlan(BUILDING.width, BUILDING.depth)], ['Jumlah modul', `${MODULES.length} bagian`], ['Pelat lantai pada model', meters(BUILDING.floorThickness)], ['Lapisan ubin', '2,5 cm']],
    details: MODULES.map(({ id, label }) => id === 'middle-left-bedroom' ? label + ', termasuk kamar mandi ' + bathSize : label),
  },
  {
    id: 'ruang-kerja', group: 'Ruang dan bukaan', title: 'Sudut kerja kamar 2',
    subtitle: 'Meja, komputer, dan lemari rak terbuka.',
    intro: 'Kamar 2 di kanan tengah memiliki pintu di sisi lorong, bersebelahan dengan pintu kamar 3. Meja komputer dan ranjang ganda berada di sisi dinding luar kanan.',
    facts: [['Ukuran ruang', '3 × 5 m'], ['Ranjang (panjang × lebar)', '200 × 160 cm'], ['Lebar meja model', '1,45 m'], ['Lemari terbuka', '1,06 × 0,38 × 1,85 m'], ['Titik stopkontak', '2 titik']],
    details: ['Monitor dan papan ketik di atas meja. Unit CPU berada di bawah meja.', 'Lemari tanpa pintu berada di dinding belakang.', 'Satu stopkontak berada dekat meja dan satu lagi di dinding sisi dalam.'],
  },
  {
    id: 'ruang-tamu', group: 'Ruang dan bukaan', title: 'Ruang tamu',
    subtitle: 'Dua sofa membentuk L dengan meja kecil di tengah.',
    intro: 'TV dan meja TV berada di tengah dinding kamar utama, di sisi kiri ruang tamu. Sofa dekat jendela kiri menghadap langsung ke layar. Sofa kedua berada di sepanjang dinding kiri.',
    facts: [['Modul area depan', '9 × 5 m'], ['Tempat duduk', '2 sofa kain'], ['Ukuran tiap sofa', '2,16 × 0,82 × 0,90 m'], ['Stopkontak ruang tamu', '3 titik']],
    details: ['Meja kayu berukuran 104 × 46 cm dengan tinggi 43,5 cm berada di tengah antara sofa utama dan TV.', 'Stopkontak TV berada di belakang perangkat.', 'Dua titik tambahan berada di ujung sofa sisi kiri dan di dinding antara jendela kiri dan pintu utama.'],
  },
  {
    id: 'kamar-tidur', group: 'Ruang dan bukaan', title: 'Kamar tidur',
    subtitle: 'Kamar utama dengan kamar mandi dalam dan dua kamar di kanan.',
    intro: 'Kamar 1 diakses dari ruang makan. Ranjang ganda dan dua nakas berada di dinding kiri, lemari di sisi lorong dan meja kerja di sisi ruang tamu. Kamar mandi menempati sudut kiri belakang. Pintu Kamar 2 dan 3 berdampingan di lorong.',
    facts: [['Kamar utama termasuk kamar mandi', '4 × 5 m'], ['Kamar mandi dalam', bathSize], ['Kamar 2', '3 × 5 m'], ['Kamar 3', '3 × 4 m'], ['Ranjang utama termasuk selimut', '1,80 × 2,00 m'], ['Ranjang Kamar 2 termasuk selimut', '1,60 × 2,00 m'], ['Ranjang Kamar 3 termasuk selimut', '1,60 × 2,00 m']],
    details: ['Di Kamar 3, lemari selebar 94 cm berada di kiri ranjang. Meja kerja selebar 90 cm menghadap dinding pemisah Kamar 2.', 'Setiap kamar memiliki satu lampu utama di tengah plafon dan dua titik stopkontak.', 'Sakelar lampu berada dekat pintu kamar.'],
  },
  {
    id: 'kamar-mandi', group: 'Ruang dan bukaan', title: 'Kamar mandi dalam',
    subtitle: 'Di sudut kiri belakang Kamar 1, dengan akses dari dalam kamar.',
    intro: 'Pintu P06 hanya dapat diakses dari dalam Kamar 1. Sekat kaca memisahkan pancuran dan kloset. Wastafel serta cermin berada di dinding yang berbatasan dengan area ranjang.',
    facts: [['Ukuran antarsumbu', bathSize], ['Ukuran antarpermukaan plester', bathClear], ['Bukaan P06', formatPlan(ENSUITE.doorWidth, ENSUITE.doorHeight)], ['Jendela tinggi J07', '1,30 × 0,50 m']],
    details: ['Lantai kamar mandi rata dengan lantai kamar. Kaki tiang A3 menonjol di sudut pancuran.', 'Jendela buram berengsel atas menghadap ke luar. Sakelar lampu terpasang di sisi kamar tidur.', 'Pilih Jelajah rumah lalu Kamar mandi dalam untuk masuk dari teras.'],
    note: 'Ukuran bersih belum memperhitungkan tonjolan kolom dan pelapis tambahan. Pipa air bersih masuk lewat dinding kiri. Air bekas dan buangan kloset keluar terpisah di bawah sloof A2–A3. Rangka L memuat tiga kolom praktis, dua sloof, dua pengikat atas, dua pengaku, lintel P06 serta poer dan pedestal K2. Tumpuan dan sambungannya perlu dihitung. Ven, sambungan luar, kemiringan lantai dan kedap air masih perlu dirancang.',
  },
  {
    id: 'ruang-makan', group: 'Ruang dan bukaan', title: 'Ruang makan terbuka',
    subtitle: 'Meja bundar untuk enam orang di sisi kiri lorong.',
    intro: 'Area kiri belakang terbuka ke lorong sepanjang sisi 4 m. Tiang di kedua ujung dan balok atas tetap terlihat. Pintu samping P07 di dekat tiang A4 membuka ke halaman kiri. Pintu belakang tetap berada di ujung lorong.',
    facts: [['Ruang makan', '4 × 4 m'], ['Lorong belakang', '2 × 4 m'], ['Luas gabungan', '24 m² antarsumbu'], ['Meja bundar', 'Ø 1,48 m × tinggi 0,75 m']],
    details: ['Enam kursi kayu mengelilingi meja di tengah ruang makan. Lorong menuju pintu belakang tetap bebas.', 'Lantai keramik menerus dari ruang makan ke lorong tanpa sekat.', 'Pintu di dekat ujung lorong membuka ke dalam kamar utama. Sakelar ruang makan berada di sampingnya. Stopkontak dipasang di dinding kiri dan belakang.'],
  },
  {
    id: 'dinding', group: 'Ruang dan bukaan', title: 'Dinding dan lapisan',
    subtitle: 'Panel batako, nat mortar, dan plester putih.',
    intro: 'Model memuat 19 panel dinding, termasuk dua partisi kamar mandi. Lapisan plester putih dapat dilepas lewat kontrol model utuh untuk memperlihatkan pola batako di belakangnya.',
    facts: [['Tinggi dinding', meters(BUILDING.wallHeight)], ['Tebal dinding dasar', meters(BUILDING.wallThickness)], ['Muka batako', '15 × 20 cm'], ['Nat mortar', '10 mm']],
    details: ['Model menampilkan ikatan setengah bata.', 'Lapisan plester pada model mempunyai tebal 18 mm.', 'Panel paling belakang digambarkan sebagai dinding putih sesuai kondisi yang dimodelkan.'],
  },
  {
    id: 'pintu', group: 'Ruang dan bukaan', title: 'Pintu',
    subtitle: 'Pintu utama, kamar tidur, kamar mandi dan pintu keluar.',
    intro: `Pintu utama mempunyai dua daun kayu selebar ${number.format(BUILDING.frontLeafWidth * 100)} cm per daun. Total lebar kedua daun ${number.format(BUILDING.frontLeafWidth * 200)} cm di luar kusen dan celah. Ketiga pintu kamar tidur dan pintu kamar mandi memakai satu daun kayu berpanel tanpa ventilasi atas. Pintu keluar di ujung koridor memakai kepala lengkung. Kusen, engsel, dan gagang terlihat pada model.`,
    facts: [['Bukaan dinding pintu utama', `${number.format(BUILDING.doorWidth * 100)} × ${number.format(BUILDING.doorHeight * 100)} cm`], ['Bukaan pintu kamar tidur dan kamar mandi', formatPlan(INTERIOR_DOOR.width, INTERIOR_DOOR.height)], ['Bukaan samping ruang makan · P07', formatPlan(DINING_EXIT.width, DINING_EXIT.height)], ['Daun pintu utama', `2 × ${number.format(BUILDING.frontLeafWidth * 100)} cm`]],
    details: ['Kamar utama diakses dari ruang makan. Pintu kamar 2 dan 3 mengapit tiang C3 di lorong. Ketiga pintu membuka ke dalam kamar.', 'P07 membuka ke luar dengan engsel di sisi tiang A4. Jendela tinggi J06 tetap di atasnya.', 'Ukuran bukaan ditulis sebagai lebar × tinggi dari datum model.', 'Klik daun pada pratinjau 3D untuk melihat ayunan pintu.'],
  },
  {
    id: 'jendela-ventilasi', group: 'Ruang dan bukaan', title: 'Jendela dan ventilasi',
    subtitle: 'Jendela depan, jendela tinggi, dan ventilasi terpisah.',
    intro: 'Dua jendela besar mengapit pintu utama. Jendela tinggi memanjang berada di panel samping kamar dan ruang makan. Angin-angin berupa roster hitam doff bermotif belah ketupat. Tepi baris sejajar dengan kusen. Dua baris di tengah dinding samping ruang tamu segaris dengan roster depan pada elevasi 2,80–3,10 m. Jarak bersih antar-roster 26,25 cm di samping dan di atas jendela, serta 23,95 cm di atas pintu.',
    facts: [['Jendela depan', '1,80 × 2 m'], ['Kamar 1 · J04', '2,68 × 0,50 m'], ['Kamar mandi · J07 buram', '1,30 × 0,50 m'], ['Kamar 2 · J03', '4,18 × 0,50 m'], ['Kamar 3 dan ruang makan', '3,18 × 0,50 m'], ['Roster tegak', '15 cm lebar × 30 cm tinggi'], ['Roster depan', '15 buah'], ['Roster samping ruang tamu', '10 kiri + 10 kanan'], ['Kanopi cor per jendela', '2,20 × 0,75 m'], ['Jarak roster dari kepala kusen', '30 cm']],
    note: 'Kanopi cor membantu mengurangi tampias. Tumpuan, tulangan dan sambungan perlu verifikasi insinyur struktur.',
    details: ['Kedua kanopi cor melindungi jendela dan roster dari atas. Bidang atas miring ke depan dan sisi bawah memiliki alur tetes.', 'Pada kedua jendela depan, daun tengah berengsel atas dan bagian bawahnya membuka ke luar. Daun kiri dan kanan tetap berengsel samping. Jendela tinggi berengsel atas.', 'Jendela samping J03–J07 membentang dari +2,60 m hingga +3,10 m. Tepi atas kusennya sejajar dengan tepi atas roster. Sisi bawah kanopi cor berada 9 cm di atas roster depan.', 'Klik daun jendela pada pratinjau 3D untuk membuka dan menutupnya.'],
  },
  {
    id: 'pondasi-sloof', group: 'Struktur', title: 'Pondasi dan sloof',
    subtitle: 'Grid poer, pedestal, dan sloof pengikat.',
    intro: 'Ada 16 poer dan pedestal di grid utama, satu pasang di K2 kamar mandi dan dua pasang di T1 dan T2 teras. Kedua sloof dari K2 bertemu A3–B3 dan A2–A3. Sumbu B2 di kiri lorong bergeser 1 m ke kanan dari B1 di fasad. Sloof B1–B2 mengikuti pergeseran ini. Pratinjau menampilkan rangkaian di bawah lantai.',
    facts: [['Jumlah poer', '19 titik'], ['Poer dalam model', '1 × 1 × 0,30 m'], ['Penampang sloof model', '20 × 25 cm'], ['Bentang sloof', '24 utama + 2 kamar mandi + 3 teras']],
    details: ['Pedestal utama berukuran 46 × 46 cm dengan tinggi 37 cm. Pedestal K2 setinggi 12 cm di bawah sloof kamar mandi.', 'Bagian atas sloof utama sejajar dasar ubin, 2,5 cm di bawah permukaan lantai jadi.'],
    note: 'Dimensi ini menggambarkan geometri model. Daya dukung pondasi, tulangan, dan beban masih memerlukan perhitungan dan data tanah.',
  },
  {
    id: 'kolom-ring-balok', group: 'Struktur', title: 'Kolom dan ring balok',
    subtitle: '16 kolom utama, 2 kolom teras dan rangka kamar mandi.',
    intro: `Baris 1–4 berjarak ${ROW_OFFSETS.join(', ')} m dari fasad. Dari jalan menghadap rumah, urutan tiang dari kiri ke kanan adalah A, B, C, D. Bentang fasad ${spans(0)}. Pada baris 2–4, bentangnya ${spans(1)}. Ring balok menerus di atas sisi terbuka ruang makan.`,
    facts: [['Kolom utama dan teras', '16 + 2 buah'], ['Tinggi kolom utama', meters(BUILDING.wallHeight)], ['Penampang batang kolom', '32 × 32 cm'], ['Penampang ring balok model', '20 × 25 cm']],
    details: ['Garis hijau menunjukkan jalur balok di atas ruang, termasuk sisi terbuka ruang makan. K1, K2 dan K3 menandai rangka kamar mandi.', 'Sumbu ring balok rumah berada di +4 m dan balok teras di +3,505 m.', 'Kepala kolom tampak melebar pada pertemuan ring balok.'],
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
    subtitle: 'Atap utama berbentuk limasan. Teras depan memakai dak beton cor.',
    intro: 'Atap limasan menutup seluruh denah. Empat bidang miring bertemu pada bubungan memanjang dan jurai. Overstek membentang di tiap sisi bangunan.',
    facts: [['Bentuk atap', 'Limasan rumah utama'], ['Panjang bubungan', meters(HIP_ROOF.ridgeFrontZ - HIP_ROOF.ridgeBackZ)], ['Overstek', '65 cm'], ['Kenaikan ke bubungan', meters(BUILDING.roofRise)]],
    details: ['Proyeksi penutup atap utama pada denah berukuran 10,30 × 15,30 m, termasuk overstek.', 'Bubungan memanjang dari arah depan ke belakang.'],
  },
  {
    id: 'rangka-atap', group: 'Struktur', title: 'Rangka baja ringan',
    subtitle: 'Skema kuda-kuda, jurai, reng, dan ikatan angin.',
    intro: 'Denah menunjukkan posisi kolom dan ring balok. Pilih 3D untuk melihat skema rangka di atas ring balok. Garis berwarna membedakan elemen utama dan lokasi tumpuan.',
    facts: [['Kuda-kuda utama', 'Contoh susunan melintang'], ['Kuda-kuda pemikul', '2 posisi kajian'], ['Jurai', '4 arah'], ['Pengaku', 'Ikatan angin silang']],
    details: ['Jingga untuk kuda-kuda pemikul. Biru muda untuk kaso anak.', 'Abu-abu untuk jalur reng. Hijau untuk ikatan angin.', 'Ungu menandai lokasi kajian tumpuan pada ring balok dan kepala kolom sudut.'],
    note: 'Profil, jumlah batang, jarak pemasangan, dan sambungan menunggu perhitungan rangka.',
  },
  {
    id: 'plafon', group: 'Interior dan instalasi', title: 'Plafon putih',
    subtitle: 'Delapan panel, termasuk satu panel khusus kamar mandi.',
    intro: 'Permukaan plafon mengikuti batas ruang dan mengelilingi kepala kolom. Seluruh panel berwarna putih. Permukaan bawah plafon segaris dengan sisi bawah ring balok.',
    facts: [['Jumlah panel', `${MODULES.length + 1} panel`], ['Warna', 'Putih'], ['Tinggi dari lantai jadi', meters(BUILDING.wallHeight - BUILDING.upperRingBeamHeight / 2 - floorY)], ['Tepi panel', 'Mengikuti balok, kolom dan partisi']],
    details: ['Lampu utama terpasang di tengah kamar dan ruang makan.', 'Rute kabel utama berada di atas ring balok dan turun dari sisi dalam ruangan.'],
  },
  {
    id: 'instalasi-listrik', group: 'Interior dan instalasi', title: 'Instalasi listrik',
    subtitle: 'Panel utama, lampu, sakelar, dan stopkontak.',
    intro: 'Panel listrik utama berada di sisi dalam rumah, di kanan pintu utama saat dilihat dari luar. Model menampilkan lima kelompok sirkit usulan untuk lampu rumah, lampu kanopi, dan tiga zona stopkontak.',
    facts: [['Lampu dalam rumah', '9 titik'], ['Lampu kanopi', '2 titik'], ['Stopkontak', '11 titik'], ['Kelompok sakelar', '8 kelompok'], ['Kamar mandi', '1 lampu, sakelar di luar, tanpa stopkontak']],
    details: ['Warna membedakan kelompok sirkit. Garis utuh menunjukkan jalur plafon dan pipa tempel, sedangkan garis putus-putus menunjukkan opsi tanam di panel pengisi baru atau lapisan tambahan.', 'Jalur berbelok untuk menghindari balok dan kolom. Kotak cabang di atas plafon memerlukan akses untuk inspeksi.', 'Kamar dan ruang makan memiliki satu lampu dan dua stopkontak per ruang. Lorong, taman depan, dan kanopi punya sakelar masing-masing.'],
    note: 'Model menunjukkan koordinasi geometri. Jumlah sirkit final, ukuran penghantar dan pipa, pembumian, jarak aman, serta proteksi menunggu perhitungan dan verifikasi instalatir.',
  },
  {
    id: 'kanopi', group: 'Halaman depan', title: 'Teras dak beton',
    subtitle: 'Dak cor di atas ring balok teras B1–C1.',
    intro: 'Dak teras bertemu sisi bawah lis atap rumah di +3,782 m dan turun ke +3,750 m di tepi depan. Air jatuh langsung dari tepi depan dak.',
    facts: [['Lantai teras', '4,30 × 3,35 m'], ['Tiang teras', 'T1 dan T2'], ['Lampu teras', '2 titik'], ['Lebar atap teras', '4,30 m']],
    details: ['Tiang T1 dan T2 segaris dengan B1 dan C1. Jarak sumbunya 3 m.', 'Dua poer dan tiga sloof teras terhubung ke B1 dan C1. Tiga ring balok melanjutkan rangka atas rumah.', 'Kedua lampu teras memakai satu sakelar dekat pintu utama.', 'Kanopi cor J01 dan J02 bisa dilepas sendiri di menu teras.'],
    note: 'Tebal dan tulangan dak, tumpuan, fondasi dan drainase perlu diverifikasi sebelum dibangun.',
  },
  {
    id: 'halaman-jalan', group: 'Halaman depan', title: 'Teras, halaman dan jalan raya',
    subtitle: 'Keramik abu-abu di teras dan batu andesit di halaman.',
    intro: 'Lantai teras rata dengan ruang tamu. Keramik abu-abu 1 × 1 m mengikuti garis nat ruang tamu hingga tepi teras. Batu andesit abu-abu 60 × 30 cm menutup kedua sisi halaman dan seluruh jalur masuk hingga jalan.',
    facts: [['Lantai teras', '4,30 × 3,35 m'], ['Lebar halaman per sisi', '2,35 m'], ['Jarak teras ke jalan', '1,65 m'], ['Kemiringan andesit', '1% ke arah jalan']],
    details: ['Ketebalan lantai teras dalam model 16 cm termasuk keramik.', 'T1 dan T2 berdiri di atas dua poer dan pedestal yang dihubungkan dengan sloof.'],
  },
]
