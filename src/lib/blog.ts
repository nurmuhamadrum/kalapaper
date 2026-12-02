export interface BlogSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  excerpt: string;
  category: string;
  keywords: string[];
  publishedAt: string;
  updatedAt: string;
  readingTime: string;
  coverImage: string;
  coverAlt: string;
  sections: BlogSection[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "apa-itu-photo-zine-panduan-lengkap",
    title: "Apa Itu Photo Zine? Panduan Lengkap Buku Saku Foto Jilid Jahit Tangan",
    description:
      "Kenali apa itu photo zine, perbedaannya dengan photobook biasa, dan mengapa buku saku jilid jahit benang manual cocok untuk menyimpan cerita visual.",
    excerpt:
      "Berbeda dari photobook tebal yang kaku, photo zine hadir ringkas seukuran saku dengan jilid jahit benang manual yang hangat, personal, dan mudah dibawa ke mana saja.",
    category: "Panduan Zine",
    keywords: [
      "apa itu photo zine",
      "buku saku foto",
      "custom photo zine",
      "jilid jahit benang",
      "pocket photobook Indonesia",
    ],
    publishedAt: "2026-11-20",
    updatedAt: "2026-12-01",
    readingTime: "4 menit baca",
    coverImage: "/images/gallery-finished-v2.jpg",
    coverAlt:
      "Koleksi buku saku photo zine Kalapaper ukuran A5 dan A6 dengan empat pilihan warna cover pastel",
    sections: [
      {
        heading: "Mengenal Konsep Zine dan Photo Zine",
        paragraphs: [
          "Kata \"zine\" berasal dari \"magazine\" atau \"fanzine\" — terbitan independen berskala kecil yang dibuat untuk merayakan karya visual, tulisan, atau dokumentasi personal tanpa aturan kaku penerbit besar.",
          "Ketika medium ini diisi oleh rangkaian foto yang bercerita, lahirlah photo zine: buku saku fotografi yang menonjolkan alur cerita, tekstur kertas, dan kehangatan proses cetak independen.",
        ],
      },
      {
        heading: "Bedanya Photo Zine dengan Photobook Konvensional",
        paragraphs: [
          "Photobook konvensional umumnya berukuran besar, memakai hardcover tebal, dan kertas art paper mengilap yang sering kali memantulkan cahaya. Sementara itu, photo zine Kalapaper dirancang agar nyaman digenggam dan dibalik halamannya setiap hari.",
        ],
        bullets: [
          "Ukuran ringkas A6 dan A5 yang pas masuk saku jaket atau tas harian.",
          "Jilid jahit benang manual (saddle-stitch) sehingga buku bisa dibuka rata tanpa merusak punggung.",
          "Kertas foto matte dua sisi 120 gsm bebas silau dengan nuansa warna hangat ala cetakan editorial.",
          "Cover bertekstur Concorde/Linen 220 gsm yang memberi sensasi taktil saat disentuh.",
        ],
      },
      {
        heading: "Kapan Waktu Terbaik Membuat Photo Zine?",
        paragraphs: [
          "Kamu tidak perlu menunggu pameran fotografi untuk mencetak karyamu sendiri. Photo zine sangat pas untuk merangkum perjalanan liburan, album tahun pertama bersama pasangan, dokumentasi konser, hingga portofolio mini fotografer jalanan dan analog.",
        ],
      },
    ],
  },
  {
    slug: "memilih-kertas-cover-concorde-linen-dan-matte-120gsm",
    title: "Mengenal Kertas Cover Concorde/Linen 220 gsm dan Kertas Foto Matte 120 gsm",
    description:
      "Pelajari karakter serat kertas cover Concorde & Linen 220 gsm serta keunggulan kertas foto matte double side 120 gsm untuk hasil cetak zine yang tahan lama.",
    excerpt:
      "Pemilihan kertas menentukan setengah dari rasa sebuah buku. Simak alasan kami memadukan cover bertekstur 220 gsm dengan isi kertas matte 120 gsm.",
    category: "Material & Cetak",
    keywords: [
      "kertas concorde linen",
      "kertas foto matte",
      "spesifikasi cetak zine",
      "kertas 220 gsm",
      "cetak photobook matte",
    ],
    publishedAt: "2026-11-24",
    updatedAt: "2026-12-01",
    readingTime: "4 menit baca",
    coverImage: "/images/gallery-covers-pastel-v2.jpg",
    coverAlt:
      "Empat varian warna cover kertas bertekstur Concorde dan Linen 220 gsm Kalapaper",
    sections: [
      {
        heading: "Karakter Kertas Cover Concorde & Linen 220 gsm",
        paragraphs: [
          "Kesan pertama sebuah buku saku selalu dimulai dari sampulnya. Kertas Concorde memiliki tekstur bergaris halus menyerupai riak air, sedangkan kertas Linen menampilkan anyaman serat lembut seperti kain tenun.",
          "Dengan ketebalan 220 gsm, sampul terasa kokoh melindungi halaman dalam namun tetap lentur saat dilipat dan dijahit benang secara manual.",
        ],
        bullets: [
          "Kuning Pastel: cerah, hangat, cocok untuk foto musim panas atau perjalanan pantai.",
          "Biru Pastel: tenang dan bersih, pas untuk dokumentasi kota atau arsitektur.",
          "Hijau Pastel: natural dan membumi, serasi untuk foto alam, pendakian, atau kebun.",
          "Merah Muda Pastel: lembut dan romantis, favorit untuk hadiah anniversary dan kenangan personal.",
        ],
      },
      {
        heading: "Mengapa Kertas Isi Memakai Matte Double Side 120 gsm?",
        paragraphs: [
          "Banyak buku foto dicetak di kertas glossy yang mudah meninggalkan sidik jari dan memantulkan lampu ruangan. Kertas foto matte dua sisi 120 gsm menyerap tinta dengan lembut sehingga bayangan dan highlight tampil seimbang.",
          "Ketebalan 120 gsm juga menjadi titik temu terbaik untuk buku 24–32 halaman: tidak menerawang ke halaman sebelahnya, namun tetap ringan ketika dijilid jahit benang.",
        ],
      },
      {
        heading: "Perpaduan dengan Jahitan Benang Hijau Pinus",
        paragraphs: [
          "Sebagai sentuhan khas bengkel Kalapaper, setiap punggung zine dijahit menggunakan benang linen berwarna hijau pinus. Selain mengikat halaman dengan kuat, detail jahitan tangan ini menjadi penanda bahwa bukumu dibuat satu per satu dengan perhatian penuh.",
        ],
      },
    ],
  },
  {
    slug: "ide-hadiah-photo-zine-untuk-pasangan-sahabat-wisuda",
    title: "5 Ide Hadiah Photo Zine Unik untuk Pasangan, Sahabat, dan Momen Wisuda",
    description:
      "Sedang mencari kado yang berkesan dan personal? Ini 5 ide tema custom photo zine untuk anniversary, ulang tahun sahabat, hingga hadiah wisuda.",
    excerpt:
      "Daripada memberi kado yang cepat terlupakan, rangkum 24–32 foto kenangan bersama ke dalam satu buku saku photo zine lengkap dengan judul dan catatan kolofon.",
    category: "Inspirasi Hadiah",
    keywords: [
      "ide kado photobook",
      "hadiah photo zine",
      "kado anniversary unik",
      "kado wisuda berkesan",
      "buku kenangan custom",
    ],
    publishedAt: "2026-11-28",
    updatedAt: "2026-12-01",
    readingTime: "5 menit baca",
    coverImage: "/images/gallery-stitch-pastel.jpg",
    coverAlt:
      "Detail jahit benang manual pada punggung buku saku photo zine Kalapaper sebagai ide hadiah personal",
    sections: [
      {
        heading: "Mengapa Photo Zine Terasa Lebih Personal sebagai Hadiah?",
        paragraphs: [
          "Ribuan foto sering kali hanya mengendap di galeri ponsel atau grup chat. Ketika foto-foto tersebut dipilih, diberi judul sampul khusus, dan dicetak menjadi buku saku nyata, penerimanya langsung merasakan waktu dan perhatian yang kamu curahkan.",
        ],
      },
      {
        heading: "5 Tema Favorit Pelanggan Kalapaper",
        paragraphs: [
          "Jika kamu bingung menentukan alur foto sebelum memesan, berikut lima konsep yang paling sering dibuat:",
        ],
        bullets: [
          "Anniversary & Tahun Pertama: susun kronologi kencan pertama hingga momen kecil sehari-hari.",
          "Trip & Road Trip Bareng Sahabat: kumpulkan foto candid, tiket perjalanan, dan pemandangan selama liburan.",
          "Hadiah Wisuda & Perpisahan Kampus: abadikan foto masa kuliah dari ospek hingga foto toga bersama teman seangkatan.",
          "Tumbuh Kembang Anak atau Hewan Peliharaan: buat edisi berkala setiap enam bulan agar mudah dikoleksi di rak.",
          "Surat Visual untuk Sahabat yang Pindah Kota: padukan foto kenangan dengan pesan hangat di kolofon belakang.",
        ],
      },
      {
        heading: "Tips Menulis Judul Cover & Kolofon Belakang",
        paragraphs: [
          "Gunakan judul cover yang singkat (2–5 kata) seperti \"Dua Belas Purnama\" atau \"Bandung, Oktober Lalu\". Di halaman belakang (kolofon), kamu bisa menuliskan tanggal pembuatan, lokasi, dan pesan singkat agar zine terasa seperti terbitan edisi terbatas.",
        ],
      },
    ],
  },
  {
    slug: "tips-menyiapkan-foto-dari-hp-atau-analog-untuk-zine",
    title: "Tips Memilih & Menyiapkan 24–32 Foto dari HP atau Kamera Analog untuk Zine",
    description:
      "Panduan praktis menyortir 24–32 foto terbaik dari galeri smartphone atau scan rol film analog agar alur cerita photo zine rapi dan tajam saat dicetak.",
    excerpt:
      "Punya ratusan foto di galeri HP atau Google Drive? Ikuti langkah kurasi sederhana ini agar hasil cetak photo zine 24 atau 32 halamanmu terasa mengalir seperti film.",
    category: "Tips Kurasi",
    keywords: [
      "cetak foto dari hp",
      "tips kurasi foto",
      "ukuran foto photobook",
      "cetak foto analog",
      "cara buat photo zine",
    ],
    publishedAt: "2026-12-01",
    updatedAt: "2026-12-02",
    readingTime: "5 menit baca",
    coverImage: "/images/gallery-spread-pastel.jpg",
    coverAlt:
      "Tampilan spread dua halaman photo zine A5 pada kertas foto matte 120 gsm",
    sections: [
      {
        heading: "1. Mulai dari Jumlah Halaman yang Sesuai",
        paragraphs: [
          "Untuk paket 24 halaman, siapkan sekitar 20–28 foto terbaik. Jika ceritamu lebih panjang, pilih paket 32 halaman dengan 26–36 foto. Mengurangi jumlah foto yang mirip justru membuat setiap halaman punya ruang bernapas yang lebih lega.",
        ],
      },
      {
        heading: "2. Variasikan Jarak Pengambilan Gambar",
        paragraphs: [
          "Buku foto yang nyaman dilihat biasanya memadukan tiga jenis komposisi secara bergantian:",
        ],
        bullets: [
          "Wide shot (pemandangan atau suasana tempat) sebagai pembuka bab.",
          "Medium shot (interaksi orang atau aktivitas) untuk membangun emosi.",
          "Close-up (detail tangan, kopi, tiket, atau tekstur) sebagai jeda visual yang puitis.",
        ],
      },
      {
        heading: "3. Perhatikan Pencahayaan & Resolusi File",
        paragraphs: [
          "Hindari mengirim foto hasil tangkapan layar (screenshot) atau file yang sudah terkompresi berkali-kali lewat aplikasi pesan jika masih ada file aslinya. Foto asli dari kamera ponsel modern maupun hasil scan standar rol film 35mm sudah sangat cukup untuk dicetak tajam pada ukuran A6 dan A5.",
        ],
      },
      {
        heading: "4. Gunakan Upload Langsung atau Link Google Drive",
        paragraphs: [
          "Di formulir pemesanan Kalapaper, kamu bisa langsung mengunggah foto dari perangkatmu (file akan otomatis dihapus dari server setelah 7 hari demi privasi), atau cukup menempelkan tautan folder Google Drive yang sudah berisi foto terpilih.",
        ],
      },
    ],
  },
];

export function getAllBlogPosts(): BlogPost[] {
  return [...BLOG_POSTS].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt)
  );
}

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}

export function formatIndonesianDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00+07:00`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
