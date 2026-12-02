/**
 * ============================================================================
 * KATEGORI 5: BAHAN & MEDIA (11 Sub-Menu)
 * Sub-menu: Bahan Bacaan, Skenario Video, Naskah Podcast, Slide Presentasi,
 *           Ide Games, Flashcard, Poster Edukasi, Teks Pidato, Teks Puisi,
 *           Cerita Pendek, Skenario Roleplay
 * ============================================================================
 */

export const bahanMediaCategory = {
  key: 'bahan_media',
  title: 'Bahan & Media',
  icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,

  items: {
    /* ----------------------------------------------------------------------
     * 1. Bahan Bacaan
     * ---------------------------------------------------------------------- */
    bahan_bacaan: {
      title: 'Bahan Bacaan',
      description: 'Modul bacaan siswa bergaya modern lengkap dengan glosarium & pertanyaan pemahaman.',
      tokenCost: 800,
      headerMode: 'clean',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: {
        bentuk: 'Gaya Penulisan',
        duration: 'Target Panjang Bacaan'
      },
      referenceExample: [
        'Materi pokok: Proses siklus air (evaporasi, kondensasi, presipitasi, infiltrasi).',
        'Fokus: Gunakan contoh sehari-hari seperti menjemur pakaian dan terjadinya hujan.',
        'Tambahan: Glosarium istilah penting dan 3 pertanyaan pemahaman di akhir.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Bahasa Indonesia / IPAS' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Judul / Bab Materi *', '', { required: true, max: 200, placeholder: 'Contoh: Bab 2 - Siklus Air di Bumi' })}
            ${ui.selectField('bentuk_soal', 'Gaya Penulisan', ['Informatif & Ringkas', 'Bercerita (Storytelling)', 'Tanya-Jawab Populer', 'Ringkasan Poin Bab'])}
            ${ui.field('duration', 'Target Panjang Bacaan', '', { max: 80, placeholder: 'Contoh: 2 Halaman / 500 Kata' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Poin Materi Pokok / Sumber Buku', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Elemen Tambahan', 'Contoh: Sertakan kotak fakta menarik, glosarium kata sulit, dan 3–5 pertanyaan pemahaman di akhir bacaan.')}
          `
        };
      },
      buildPrompt({ params, baseRule }) {
        return `${baseRule}
STRUKTUR WAJIB BAHAN BACAAN PESERTA DIDIK (GAYA: ${(params.bentuk_soal || 'Informatif & Ringkas').toUpperCase()}):
- JANGAN menulis kop surat dinas dan JANGAN menulis blok tanda tangan "Mengetahui," karena ini adalah handout/bahan bacaan modern untuk siswa.
1. Ringkasan Identitas Bacaan (tulis singkat sebagai daftar: Mata Pelajaran, Fase / Kelas, Topik, Penyusun).
2. A. PENGANTAR — 1 paragraf pemantik yang akrab dengan kehidupan sehari-hari siswa.
3. B. URAIAN MATERI — susun bacaan yang mengalir, jelas, terbagi dalam subbagian singkat dengan contoh konkret, sesuai gaya penulisan (${params.bentuk_soal || 'Informatif & Ringkas'}) dan target panjang (${params.duration || 'proporsional'}).
4. C. RANGKUMAN DAN GLOSARIUM — 3–4 poin rangkuman singkat diikuti tabel Markdown Glosarium: | No | Istilah Penting | Pengertian Singkat |.
5. D. PERTANYAAN PEMAHAMAN — 3–5 pertanyaan pemahaman bernomor (JANGAN menaruh jawaban di bawah soal).
6. KUNCI JAWABAN — buat bagian terpisah di paling bawah dokumen sebagai panduan guru.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 2. Skenario Video
     * ---------------------------------------------------------------------- */
    skenario_video: {
      title: 'Skenario Video',
      description: 'Naskah storyboard 4 kolom (Adegan, Durasi, Visual, Audio) untuk video ajar/Reels.',
      tokenCost: 500,
      headerMode: 'clean',
      signatureMode: 'none',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {
        subject: 'Mata Pelajaran / Tema',
        topic: 'Judul Video',
        bentuk: 'Format Video',
        duration: 'Target Durasi',
        year: 'Pemeran / Narator'
      },
      referenceExample: [
        'Alur: Hook 5 detik pertama -> Penjelasan inti 3 poin -> Contoh konkret -> Penutup & ajakan praktik.',
        'Gaya: Komunikatif, ceria, dan mudah diikuti siswa.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran / Tema *', '', { required: true, max: 150, placeholder: 'Contoh: IPAS / Pendidikan Pancasila' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Judul Video Pembelajaran *', '', { required: true, max: 200, placeholder: 'Contoh: Cara Bijak Menggunakan Media Sosial' })}
            ${ui.selectField('bentuk_soal', 'Format Video', ['Video Pendek Vertikal 9:16 (Reels/TikTok/Shorts)', 'Video Pembelajaran Horizontal 16:9 (YouTube/Kelas)', 'Animasi / Motion Graphic Edukasi'])}
            ${ui.field('duration', 'Target Durasi', '', { max: 80, placeholder: 'Contoh: 1–2 Menit / 5 Menit' })}
            ${ui.field('year', 'Pemeran / Narator', '', { max: 80, placeholder: 'Contoh: 1 Host Guru / 2 Siswa' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Alur Utama / Pesan yang Disampaikan', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Arahan Produksi', 'Contoh: Mulai dengan hook 5 detik yang menarik perhatian dan sertakan teks layar (on-screen text).')}
          `
        };
      },
      buildPrompt({ params, baseRule }) {
        return `${baseRule}
FORMAT VIDEO: ${params.bentuk_soal || 'Video Pembelajaran'}
STRUKTUR WAJIB SKENARIO VIDEO PEMBELAJARAN:
- JANGAN menulis blok tanda tangan "Mengetahui,".
1. A. KONSEP PRODUKSI — tulis daftar singkat (Judul Video, Tema / Mapel, Sasaran, Format: ${params.bentuk_soal || 'Video Edukasi'}, Target Durasi, Pemeran / Narator, Pesan Utama).
2. B. TABEL SKENARIO ADEGAN (STORYBOARD NASKAH) — WAJIB sajikan dalam tabel Markdown 4 kolom rapi: | No | Adegan & Estimasi Durasi | Visual / Tampilan Layar & Teks | Audio / Narasi / Dialog & Musik |. Pastikan dimulai dari Hook yang menarik perhatian, dilanjutkan isi inti, dan diakhiri penutup/ajakan.
3. C. CATATAN PRODUKSI — 3 poin singkat saran properti, pencahayaan, atau pengeditan.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 3. Naskah Podcast
     * ---------------------------------------------------------------------- */
    naskah_podcast: {
      title: 'Naskah Podcast',
      description: 'Skrip rekaman audio/dialog santai lengkap dengan segmen, penanda musik, & SFX.',
      tokenCost: 500,
      headerMode: 'clean',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        subject: 'Mata Pelajaran / Tema',
        topic: 'Judul Episode Podcast',
        duration: 'Target Durasi',
        year: 'Pembicara / Karakter'
      },
      referenceExample: [
        'Pembicara: Host (enerjik & ramah) dan Narasumber (guru/siswa narasumber).',
        'Segmen: Pembukaan, tanya-jawab santai 3 topik inti, tips praktis, dan penutup.',
        'Nuansa audio: Sertakan penanda musik pengiring dan efek suara ringan.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran / Tema *', '', { required: true, max: 150, placeholder: 'Contoh: Bahasa Indonesia / Sejarah / BK' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Judul Episode Podcast *', '', { required: true, max: 200, placeholder: 'Contoh: Tips Belajar Fokus Tanpa Bosan' })}
            ${ui.field('duration', 'Target Durasi', '', { max: 80, placeholder: 'Contoh: 5–7 Menit' })}
            ${ui.field('year', 'Pembicara / Karakter', '', { max: 100, placeholder: 'Contoh: 2 Orang (Host & Narasumber)' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Topik Pembahasan & Pesan Utama', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Gaya Bahasa & Nuansa Audio', 'Contoh: Gunakan dialog santai dan natural yang mudah dibacakan siswa saat rekaman.')}
          `
        };
      },
      buildPrompt({ baseRule }) {
        return `${baseRule}
STRUKTUR WAJIB NASKAH PODCAST EDUKASI:
- JANGAN menulis blok tanda tangan "Mengetahui,".
1. A. INFORMASI EPISODE — daftar singkat (Judul Episode, Tema, Target Pendengar, Target Durasi, Pembicara / Karakter).
2. B. NASKAH REKAMAN AUDIO — susun alur lengkap meliputi:
   - [BUMPER IN / MUSIK PEMBUKA]
   - Pembukaan & pengenalan topik oleh Host
   - Segmen Pembahasan Inti (dialog/monolog natural dengan label nama pembicara tebal, misal **Host:** / **Narasumber:**, serta penanda singkat seperti [Musik Latar] atau [SFX: ...])
   - Rangkuman pesan & penutup [BUMPER OUT]
3. C. CATATAN REKAMAN — 2–3 tips singkat intonasi, jarak mikrofon, dan tempo baca.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 4. Slide Presentasi
     * ---------------------------------------------------------------------- */
    slide_presentasi: {
      title: 'Slide Presentasi',
      description: 'Kerangka slide padat per halaman lengkap dengan saran visual & catatan presenter.',
      tokenCost: 800,
      headerMode: 'clean',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: {
        jumlah: 'Jumlah Slide',
        bentuk: 'Gaya Slide'
      },
      referenceExample: [
        'Materi inti: Pengertian Tata Surya, susunan 8 planet, perbedaan planet dalam & luar, serta fakta menarik.',
        'Target: 8 slide ringkas untuk ditayangkan di proyektor kelas.',
        'Tambahan: 1 slide kuis interaktif di akhir presentasi.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: IPAS / Sejarah' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Topik Presentasi *', '', { required: true, max: 200, placeholder: 'Contoh: Tata Surya dan Planet' })}
            ${ui.field('jumlah_soal', 'Jumlah Slide', '', { type: 'number', max: 30, placeholder: 'Contoh: 8' })}
            ${ui.selectField('bentuk_soal', 'Gaya Slide', ['Ringkas & Visual', 'Interaktif + Kuis', 'Formal / Akademik'])}
          `,
          textareas: `
            ${ui.textarea('reference', 'Materi Inti yang Harus Masuk', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Arahan Tata Letak', 'Contoh: Maksimal 4 poin singkat per slide dan sertakan saran visual untuk setiap slide.')}
          `
        };
      },
      buildPrompt({ params, baseRule }) {
        const jml = params.jumlah_soal || '8';
        return `${baseRule}
STRUKTUR WAJIB KERANGKA SLIDE PRESENTASI (JUMLAH: ${jml} SLIDE · GAYA: ${(params.bentuk_soal || 'Ringkas & Visual').toUpperCase()}):
- JANGAN menulis blok tanda tangan "Mengetahui,".
- Susun tepat ${jml} slide berurutan dengan format judul **SLIDE 1: [JUDUL SLIDE]**, **SLIDE 2: ...**, dan seterusnya.
- Hindari paragraf panjang (wall of text): setiap slide maksimal 3–5 poin singkat padat yang langsung siap tempel ke PowerPoint/Canva.
- Pada setiap slide, wajib sertakan 2 baris panduan ringkas di bawah poinnya:
  - **Saran Visual:** (ide gambar, ikon, diagram, atau tata letak slide)
  - **Catatan Presenter:** (1–2 kalimat panduan bicara guru saat menayangkan slide tersebut)
- Slide 1 berisi judul & pemantik; slide terakhir berisi kesimpulan dan kuis/pertanyaan interaktif singkat.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 5. Ide Games
     * ---------------------------------------------------------------------- */
    ide_games: {
      title: 'Ide Games',
      description: 'Inspirasi permainan edukatif kelas yang seru, aman, minim properti, & sesuai materi.',
      tokenCost: 500,
      headerMode: 'clean',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        jumlah: 'Jumlah Ide Permainan',
        duration: 'Durasi & Ruang Main'
      },
      referenceExample: [
        'Materi: Latihan cepat kosakata Bahasa Inggris / perkalian dasar.',
        'Kondisi kelas: 28 siswa, dimainkan di dalam kelas tanpa properti mahal.',
        'Tujuan: Memecah kebosanan dan melatih kerja sama tim.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Bahasa Inggris / Matematika' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Topik / Konsep Inti *', '', { required: true, max: 200, placeholder: 'Contoh: Kosakata Buah-buahan / Perkalian Dasar' })}
            ${ui.field('jumlah_soal', 'Jumlah Ide Permainan', '', { type: 'number', max: 20, placeholder: 'Contoh: 5' })}
            ${ui.field('duration', 'Durasi & Ruang Main', '', { max: 100, placeholder: 'Contoh: 15 Menit · Di Dalam Kelas' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Daftar Kosakata / Rumus / Kondisi Kelas', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Catatan Khusus', 'Contoh: Utamakan permainan seru tanpa properti rumit dan tanpa hukuman yang mempermalukan siswa.')}
          `
        };
      },
      buildPrompt({ params, baseRule }) {
        const jml = params.jumlah_soal || '5';
        return `${baseRule}
STRUKTUR WAJIB IDE GAMES PEMBELAJARAN (${jml} IDE PERMAINAN):
- JANGAN menulis blok tanda tangan "Mengetahui,".
1. Sajikan ${jml} ide permainan edukatif yang konkret, seru, aman, dan relevan dengan topik serta batasan ruang/durasi (${params.duration || 'di dalam kelas'}).
2. Setiap ide permainan WAJIB memuat komponen rapi berikut:
   - **Nama Permainan** (judul menarik)
   - **Tujuan Belajar & Estimasi Waktu**
   - **Alat / Persiapan** (utamakan sederhana/tanpa biaya)
   - **Cara Bermain** (langkah bernomor jelas yang mudah dijelaskan ke siswa)
   - **Contoh Materi / Tantangan dalam Game** (langsung terhubung dengan topik)
   - **Apresiasi / Refleksi Singkat** (pendekatan positif, tanpa hukuman yang mempermalukan siswa).`;
      }
    },

    /* ----------------------------------------------------------------------
     * 6. Flashcard
     * ---------------------------------------------------------------------- */
    flashcard: {
      title: 'Flashcard',
      description: 'Kartu hafalan dua sisi (Depan & Belakang) dalam tabel siap cetak, lipat, & gunting.',
      tokenCost: 500,
      headerMode: 'clean',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: {
        jumlah: 'Jumlah Kartu',
        duration: 'Format Kartu'
      },
      referenceExample: [
        'Daftar konsep: 15 kosakata benda di kelas (Bahasa Inggris - Indonesia) atau rumus bangun datar.',
        'Urutan: Mulai dari yang paling dasar hingga yang lebih menantang.',
        'Format: Tabel Sisi Depan dan Sisi Belakang siap cetak dan gunting.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Bahasa Inggris / Matematika / PAI' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Topik / Konsep Inti *', '', { required: true, max: 200, placeholder: 'Contoh: Kosakata Benda di Kelas / Rumus Bangun Datar' })}
            ${ui.field('jumlah_soal', 'Jumlah Kartu', '', { type: 'number', max: 50, placeholder: 'Contoh: 15' })}
            ${ui.field('duration', 'Ukuran / Format', '', { max: 100, placeholder: 'Contoh: Siap Cetak A4 (Gunting & Lipat)' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Daftar Kosakata / Rumus / Konsep', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Catatan Khusus', 'Contoh: Urutkan dari yang termudah ke tersulit, pastikan teks singkat dan jelas di tiap sisi kartu.')}
          `
        };
      },
      buildPrompt({ params, baseRule }) {
        const jml = params.jumlah_soal || '15';
        return `${baseRule}
STRUKTUR WAJIB FLASHCARD PEMBELAJARAN (${jml} KARTU SIAP CETAK & GUNTING):
- JANGAN menulis blok tanda tangan "Mengetahui,".
1. A. PETUNJUK CETAK DAN CARA BERMAIN — 3 poin singkat cara mencetak di kertas tebal/A4, menggunting per baris, melipat tengah antara Sisi Depan dan Sisi Belakang, lalu memainkannya berpasangan.
2. B. DAFTAR KARTU FLASHCARD — WAJIB sajikan dalam tabel Markdown 3 kolom persis sebanyak ${jml} kartu (urut dari konsep termudah ke tersulit): | No | Sisi Depan (Pertanyaan / Kata / Konsep) | Sisi Belakang (Jawaban / Arti / Penjelasan Singkat) |. Pastikan isi tiap sel padat, jelas, dan langsung terbaca saat digunting menjadi kartu.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 7. Poster Edukasi
     * ---------------------------------------------------------------------- */
    poster_edukasi: {
      title: 'Poster Edukasi',
      description: 'Konsep teks poster bergaya copywriting lengkap dengan panduan tata letak Canva.',
      tokenCost: 500,
      headerMode: 'clean',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: {
        jumlah: 'Jumlah Poin',
        duration: 'Ukuran / Format'
      },
      referenceExample: [
        'Tema: Hemat Energi di Sekolah / Langkah Cuci Tangan / Ringkasan Rumus Keliling & Luas.',
        'Gaya teks: Frasa pendek bergaya copywriting yang mudah dibaca dari jarak jauh.',
        'Target: Siap dipasang di mading kelas atau diolah ke Canva.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran / Tema *', '', { required: true, max: 150, placeholder: 'Contoh: IPAS / Kesehatan / Matematika' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Judul / Konsep Poster *', '', { required: true, max: 200, placeholder: 'Contoh: 5 Kebiasaan Hemat Listrik di Sekolah' })}
            ${ui.field('jumlah_soal', 'Jumlah Poin Informasi', '', { type: 'number', max: 20, placeholder: 'Contoh: 5' })}
            ${ui.field('duration', 'Ukuran / Format', '', { max: 100, placeholder: 'Contoh: Poster A4 / Mading Kelas' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Poin Materi / Pesan Utama Poster', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Catatan Desain & Gaya Bahasa', 'Contoh: Buat kalimat singkat, menarik, dan sertakan rekomendasi palet warna serta ikon.')}
          `
        };
      },
      buildPrompt({ params, baseRule }) {
        const jml = params.jumlah_soal || '5';
        return `${baseRule}
STRUKTUR WAJIB KONSEP & TEKS POSTER EDUKASI (${jml} POIN):
- JANGAN menulis blok tanda tangan "Mengetahui,".
1. A. HEADLINE & SUBHEADLINE — 1 judul utama yang kuat/menarik perhatian (maksimal 8 kata) dan 1 subjudul penjelas singkat.
2. B. ISI POIN POSTER — tepat ${jml} poin informasi bergaya copywriting edukatif (tiap poin terdiri dari judul frasa singkat tebal + penjelasan maksimal 1 kalimat padat agar mudah terbaca dari jauh).
3. C. AJAKAN BERTINDAK (CALL TO ACTION) — 1 slogan penutup yang menggugah.
4. D. PANDUAN DESAIN & TATA LETAK (UNTUK CANVA / CETAK) — saran palet warna (beserta kode warna hex), pembagian area atas–tengah–bawah, dan ide ilustrasi/ikon tiap poin.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 8. Teks Pidato
     * ---------------------------------------------------------------------- */
    teks_pidato: {
      title: 'Teks Pidato',
      description: 'Naskah pidato/amanat upacara siap baca di podium dengan intonasi komunikatif.',
      tokenCost: 500,
      headerMode: 'clean',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        subject: 'Tema / Acara',
        level: 'Target Audiens',
        duration: 'Durasi Baca'
      },
      referenceExample: [
        'Acara: Amanat Pembina Upacara Senin / Peringatan Hari Guru Nasional.',
        'Pesan utama: Pentingnya disiplin waktu, kejujuran, dan saling menghormati.',
        'Durasi baca: Sekitar 3–5 menit dengan nada hangat dan memotivasi.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Tema / Acara *', '', { required: true, max: 150, placeholder: 'Contoh: Hari Guru Nasional / Upacara Bendera' })}
            ${ui.levelSelectBlock('Target Audiens *')}
            ${ui.field('topic', 'Judul / Pesan Utama *', '', { required: true, max: 200, placeholder: 'Contoh: Pentingnya Disiplin dan Kejujuran' })}
            ${ui.field('duration', 'Durasi Baca', '', { max: 80, placeholder: 'Contoh: 3–5 Menit' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Poin Pesan Utama / Kutipan Penting', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Gaya Bahasa & Nada', 'Contoh: Gunakan bahasa yang hangat, santun, memotivasi, dan enak dibacakan di podium.')}
          `
        };
      },
      buildPrompt({ params, baseRule }) {
        return `${baseRule}
STRUKTUR WAJIB NASKAH PIDATO SIAP BACA (DURASI: ${params.duration || '3–5 Menit'}):
- JANGAN menulis blok tanda tangan "Mengetahui," dan JANGAN menulis label bab kaku (seperti "A. PEMBUKAAN", "B. ISI") agar naskah langsung siap dibacakan di podium.
- Susun mengalir secara utuh dalam paragraf pidato yang enak dilisankan:
  1. Salam pembuka yang santun dan penghormatan protokoler sesuai acara (${params.subject || 'kegiatan sekolah'}).
  2. Mukadimah / ungkapan syukur singkat.
  3. Isi pidato (2–4 paragraf runtut, komunikatif, menyentuh, dan tepat sasaran untuk audiens).
  4. Ajakan bertindak (call to action) yang konkret.
  5. Permohonan maaf, ucapan terima kasih, dan salam penutup.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 9. Teks Puisi
     * ---------------------------------------------------------------------- */
    teks_puisi: {
      title: 'Teks Puisi',
      description: 'Karya puisi sastra dengan rima, citraan, dan pesan karakter yang halus (rata kiri).',
      tokenCost: 500,
      headerMode: 'clean',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      textAlign: 'left',
      allowSvg: false,
      labels: {
        subject: 'Tema Puisi',
        level: 'Target Pembaca',
        duration: 'Jumlah Bait'
      },
      referenceExample: [
        'Tema: Cinta Lingkungan / Bakti kepada Guru & Orang Tua.',
        'Panjang: 4–5 bait dengan pilihan kata indah namun mudah dipahami siswa.',
        'Pesan moral: Disampaikan secara halus melalui citraan dan majas.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Tema Puisi *', '', { required: true, max: 150, placeholder: 'Contoh: Bakti pada Guru / Cinta Lingkungan' })}
            ${ui.levelSelectBlock('Target Pembaca *')}
            ${ui.field('topic', 'Judul Puisi *', '', { required: true, max: 200, placeholder: 'Contoh: Pelita di Pagi Hari' })}
            ${ui.field('duration', 'Jumlah Bait', '', { max: 80, placeholder: 'Contoh: 4–5 Bait' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Suasana, Pesan Moral, atau Kata Kunci', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Gaya Bahasa & Nada', 'Contoh: Gunakan diksi indah, ritmis, menyentuh, dan mudah dideklamasikan siswa.')}
          `
        };
      },
      buildPrompt({ params, baseRule }) {
        return `${baseRule}
ATURAN PENULISAN KARYA PUISI (PANJANG: ${params.duration || '4–5 Bait'}):
- JANGAN menulis blok tanda tangan "Mengetahui," dan JANGAN menulis struktur bab A./B./C. maupun catatan penjelasan di akhir.
- Sajikan langsung bait-bait puisi dengan larik yang ritmis, pilihan diksi indah, citraan kuat, dan majas yang sesuai usia pembaca.
- Sisipkan pesan moral secara halus (show, don't tell) tanpa menggurui.
- Pisahkan setiap bait dengan satu baris kosong.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 10. Cerita Pendek
     * ---------------------------------------------------------------------- */
    cerita_pendek: {
      title: 'Cerita Pendek',
      description: 'Cerpen edukatif dengan tokoh hidup, dialog natural, dan nilai karakter tersirat.',
      tokenCost: 500,
      headerMode: 'clean',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        subject: 'Tema Cerita',
        level: 'Target Pembaca',
        duration: 'Panjang Cerita'
      },
      referenceExample: [
        'Tokoh & latar: Dua sahabat di sekolah desa yang menemukan dompet terjatuh di halaman.',
        'Pesan moral: Kejujuran dan saling menolong membawa ketenangan hati.',
        'Panjang: Sekitar 500–700 kata dengan dialog yang hidup.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Tema Cerita *', '', { required: true, max: 150, placeholder: 'Contoh: Persahabatan / Kejujuran / Peduli Lingkungan' })}
            ${ui.levelSelectBlock('Target Pembaca *')}
            ${ui.field('topic', 'Judul Cerpen *', '', { required: true, max: 200, placeholder: 'Contoh: Sepeda Pinjaman untuk Raka' })}
            ${ui.field('duration', 'Panjang Cerita', '', { max: 80, placeholder: 'Contoh: 500–700 Kata' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Tokoh, Latar, Konflik & Pesan Moral', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Gaya Bahasa & Alur', 'Contoh: Gunakan alur yang menyentuh dengan dialog natural dan pesan moral tersirat tanpa ceramah.')}
          `
        };
      },
      buildPrompt({ params, baseRule }) {
        return `${baseRule}
ATURAN PENULISAN CERITA PENDEK (PANJANG: ${params.duration || '500–700 Kata'}):
- JANGAN menulis blok tanda tangan "Mengetahui," dan JANGAN menulis label bab kaku ("Orientasi:", "Komplikasi:", dll.) di dalam teks cerita.
- Tulis karya cerpen sastra utuh yang mengalir mulus: pengenalan tokoh & latar yang hidup, konflik yang wajar dan menyentuh, dialog natural antar tokoh, hingga penyelesaian yang berkesan.
- Sampaikan nilai karakter/pesan moral secara halus melalui tindakan dan pilihan tokoh (show, don't tell), tanpa ceramah di paragraf terakhir.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 11. Skenario Roleplay
     * ---------------------------------------------------------------------- */
    skenario_roleplay: {
      title: 'Skenario Roleplay',
      description: 'Naskah bermain peran di kelas lengkap dengan daftar tokoh, dialog, & refleksi.',
      tokenCost: 500,
      headerMode: 'clean',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        subject: 'Mata Pelajaran / Tema',
        topic: 'Judul Skenario Roleplay',
        duration: 'Estimasi Durasi',
        year: 'Jumlah Pemeran'
      },
      referenceExample: [
        'Situasi: Menyelesaikan perbedaan pendapat saat kerja kelompok di kelas.',
        'Pemeran: 4 siswa dengan karakter berbeda (ketua kelompok, pencatat, penyampai ide, penengah).',
        'Output: Naskah dialog praktis 10 menit + 3 pertanyaan refleksi pasca-roleplay.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran / Tema *', '', { required: true, max: 150, placeholder: 'Contoh: Pendidikan Pancasila / Bahasa Inggris / BK' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Judul Skenario Roleplay *', '', { required: true, max: 200, placeholder: 'Contoh: Musyawarah Memilih Ketua Kelompok' })}
            ${ui.field('duration', 'Estimasi Durasi Tampil', '', { max: 80, placeholder: 'Contoh: 10 Menit' })}
            ${ui.field('year', 'Jumlah Pemeran', '', { max: 60, placeholder: 'Contoh: 4 Siswa' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Situasi Konflik, Daftar Peran & Nilai Karakter', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Naskah', 'Contoh: Buat dialog pendek yang mudah diperankan di depan kelas dilengkapi petunjuk ekspresi.')}
          `
        };
      },
      buildPrompt({ baseRule }) {
        return `${baseRule}
STRUKTUR WAJIB SKENARIO ROLEPLAY (BERMAIN PERAN DI KELAS):
- JANGAN menulis blok tanda tangan "Mengetahui,".
1. A. INFORMASI SKENARIO — daftar singkat (Judul Skenario, Tema / Mapel, Sasaran, Estimasi Durasi, Jumlah Pemeran).
2. B. DAFTAR TOKOH DAN LATAR — tabel Markdown singkat tokoh: | No | Nama Tokoh | Peran & Watak Singkat | diikuti 1–2 kalimat latar tempat dan properti sederhana yang ada di kelas.
3. C. NASKAH DIALOG BERMAIN PERAN — bagi menjadi 2–3 adegan singkat dengan dialog natural yang mudah dihafal/dibaca siswa, lengkap dengan petunjuk ekspresi atau gerakan dalam tanda kurung (misal: *(tersenyum sambil menunjuk buku)*).
4. D. PERTANYAAN REFLEKSI KELAS — 3 pertanyaan diskusi singkat setelah siswa selesai memerankan skenario.`;
      }
    }
  }
};