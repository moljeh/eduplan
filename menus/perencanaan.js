/**
 * ============================================================================
 * KATEGORI 1: PERENCANAAN (7 Sub-Menu)
 * Sub-menu: RPP, Modul Ajar, ATP, TP, KKTP, LKPD, Distribusi TP
 * ============================================================================
 */

const MODEL_BELAJAR_OPTIONS = [
  'Problem Based Learning (PBL)',
  'Project Based Learning (PjBL)',
  'Discovery Learning',
  'Inquiry Learning',
  'Pembelajaran Mendalam (Deep Learning)',
  'Pembelajaran Berdiferensiasi',
  'Cooperative Learning'
];

export const perencanaanCategory = {
  key: 'perencanaan',
  title: 'Perencanaan',
  icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>`,

  items: {
    /* ----------------------------------------------------------------------
     * 1. RPP (Rencana Pelaksanaan Pembelajaran)
     * ---------------------------------------------------------------------- */
    rpp: {
      title: 'RPP',
      description: 'Panduan langkah mengajar 1–3 pertemuan (Pendahuluan, Inti, Penutup, & Asesmen).',
      tokenCost: 1500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: {},
      referenceExample: [
        'TP: Peserta didik mampu membandingkan dua pecahan dengan penyebut berbeda menggunakan gambar.',
        'Kondisi awal: Sebagian masih kesulitan membandingkan nilai pecahan.',
        'CP / sumber: [Tempelkan kutipan CP resmi]'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Matematika / IPAS' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Materi / Topik Pembelajaran *', '', { required: true, max: 200, placeholder: 'Contoh: Bab 2 - Pecahan Senilai' })}
            ${ui.field('duration', 'Alokasi Waktu (JP / Menit)', '', { max: 100, placeholder: 'Contoh: 2 x 35 Menit (1 Pertemuan)' })}
            ${ui.selectField('model_belajar', 'Model / Pendekatan Belajar', MODEL_BELAJAR_OPTIONS)}
            ${ui.field('curriculum', 'Kurikulum', '', { max: 150, placeholder: 'Contoh: Kurikulum Merdeka' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Tujuan Pembelajaran (TP) / CP / Rujukan Materi', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Kebutuhan Khusus (Diferensiasi, Media, Asesmen)', 'Contoh: Sertakan ice breaking singkat, pertanyaan pemantik, dan rubrik asesmen formatif.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const model = params.model_belajar || 'Problem Based Learning (PBL)';
        return `${baseRule}
MODEL / PENDEKATAN PEMBELAJARAN PILIHAN: ${model}
STRUKTUR WAJIB RPP (${(params.curriculum || 'KURIKULUM MERDEKA').toUpperCase()}):
1. A. INFORMASI UMUM — tulis sebagai daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Topik, Alokasi Waktu, Kurikulum, Model Pembelajaran: ${model}).
2. B. TUJUAN PEMBELAJARAN — poin bernomor yang operasional, spesifik, dan terukur.
3. C. KEGIATAN PEMBELAJARAN — dibagi jelas menjadi:
   - 1. Pendahuluan (dengan estimasi menit, apersepsi, dan motivasi)
   - 2. Kegiatan Inti (WAJIB runtut mengikuti sintaks resmi model "${model}" dengan estimasi menit tiap fase)
   - 3. Penutup (refleksi siswa, kesimpulan, umpan balik, dan doa/salam).
4. D. ASESMEN PEMBELAJARAN — sertakan teknik asesmen (diagnostik/formatif/sumatif), instrumen singkat, dan kriteria penilaian. Jika ada soal latihan, JANGAN menulis kunci jawaban di bawah tiap soal; kumpulkan di bagian paling bawah berjudul "KUNCI JAWABAN".
5. ${signRule} (letakkan tepat sebelum KUNCI JAWABAN jika ada kunci jawaban, atau di paling akhir dokumen).`;
      }
    },

    /* ----------------------------------------------------------------------
     * 2. Modul Ajar
     * ---------------------------------------------------------------------- */
    modul_ajar: {
      title: 'Modul Ajar',
      description: 'Perangkat ajar Kurikulum Merdeka lengkap: Komponen Inti, LKPD, Rubrik, & Glosarium.',
      tokenCost: 1500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: {},
      referenceExample: [
        'TP: Peserta didik mampu menjelaskan perubahan wujud benda.',
        'Data anonim: Dari 30 peserta didik, 10 masih memerlukan contoh konkret.',
        'Konteks: Pengamatan es yang mencair.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Matematika / IPAS' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Materi / Topik Pembelajaran *', '', { required: true, max: 200, placeholder: 'Contoh: Bab 2 - Perubahan Wujud Benda' })}
            ${ui.field('duration', 'Alokasi Waktu (JP / Menit)', '', { max: 100, placeholder: 'Contoh: 4 x 35 Menit (2 Pertemuan)' })}
            ${ui.selectField('model_belajar', 'Model / Pendekatan Belajar', MODEL_BELAJAR_OPTIONS)}
            ${ui.field('curriculum', 'Kurikulum', '', { max: 150, placeholder: 'Contoh: Kurikulum Merdeka' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Tujuan Pembelajaran (TP) / CP / Rujukan Materi', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Kebutuhan Khusus (Diferensiasi, Media, Asesmen)', 'Contoh: Sertakan diferensiasi konten/proses, LKPD ringkas, dan rubrik penilaian formatif.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const model = params.model_belajar || 'Problem Based Learning (PBL)';
        return `${baseRule}
MODEL / PENDEKATAN PEMBELAJARAN PILIHAN: ${model}
STRUKTUR WAJIB MODUL AJAR (${(params.curriculum || 'KURIKULUM MERDEKA').toUpperCase()}):
1. A. INFORMASI UMUM — tulis sebagai daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Topik, Alokasi Waktu, Kompetensi Awal, Profil Pelajar Pancasila, Sarana dan Prasarana, Target Peserta Didik, Model Pembelajaran: ${model}).
2. B. KOMPONEN INTI — meliputi:
   - 1. Tujuan Pembelajaran
   - 2. Pemahaman Bermakna
   - 3. Pertanyaan Pemantik
   - 4. Kegiatan Pembelajaran (Pendahuluan, Kegiatan Inti runtut sesuai sintaks "${model}", dan Penutup lengkap dengan estimasi waktu)
   - 5. Asesmen (Formatif & Sumatif)
   - 6. Pengayaan dan Remedial.
3. ${signRule} (letakkan tepat di akhir B. KOMPONEN INTI, sebelum C. LAMPIRAN agar Lampiran otomatis dimulai pada halaman baru).
4. C. LAMPIRAN — meliputi: 1. Lembar Kerja Peserta Didik (LKPD) singkat, 2. Rubrik Penilaian (WAJIB tabel Markdown), 3. Bahan Bacaan Ringkas, 4. Glosarium. Jika menyertakan soal latihan, kumpulkan jawabannya di bagian terpisah berjudul "KUNCI JAWABAN" di paling bawah. Untuk tabel nilai tempat/data gunakan tabel Markdown biasa, bukan <svg>.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 3. ATP (Alur Tujuan Pembelajaran)
     * ---------------------------------------------------------------------- */
    atp: {
      title: 'ATP',
      description: 'Peta jalan kronologis Tujuan Pembelajaran per elemen lengkap dengan alokasi JP.',
      tokenCost: 1200,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {},
      referenceExample: [
        'CP resmi: [Tempelkan kutipan CP sesuai mata pelajaran]',
        'Urutan TP awal:\n1. Mengenali pembilang dan penyebut\n2. Membandingkan pecahan penyebut sama',
        'Kemampuan awal: Peserta didik memahami pembagian benda menjadi bagian sama besar.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Bahasa Indonesia' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Elemen / Lingkup Materi *', '', { required: true, max: 200, placeholder: 'Contoh: Membaca dan Memirsa / Bab 1–4' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
            ${ui.selectField('semester', 'Semester', ['Setahun (Ganjil & Genap)', 'Ganjil', 'Genap'])}
            ${ui.field('duration', 'Total Alokasi JP', '', { max: 80, placeholder: 'Contoh: 144 JP / Tahun' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Kutipan Capaian Pembelajaran (CP) / Daftar Bab', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format & Urutan Khusus', 'Contoh: Urutkan TP dari konkret ke abstrak dalam tabel lengkap dengan alokasi JP dan dimensi Profil Pelajar Pancasila.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB ALUR TUJUAN PEMBELAJARAN (ATP):
1. A. IDENTITAS DOKUMEN — daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Tahun Ajaran, Semester, Total Alokasi JP).
2. B. CAPAIAN PEMBELAJARAN (CP) — tuliskan ringkasan CP yang menjadi rujukan.
3. C. TABEL ALUR TUJUAN PEMBELAJARAN — WAJIB sajikan dalam tabel Markdown rapi dengan kolom: | No | Elemen | Tujuan Pembelajaran (TP) | Lingkup Materi | Alokasi JP | Profil Pelajar Pancasila |. Urutkan TP secara logis dari konkret ke abstrak dan tambahkan baris terakhir berisi Total Alokasi JP.
4. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 4. TP (Tujuan Pembelajaran)
     * ---------------------------------------------------------------------- */
    tp: {
      title: 'TP',
      description: 'Penurunan Capaian Pembelajaran (CP) menjadi rumusan TP terukur berbasis KKO.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: { bentuk: 'Acuan Taksonomi / KKO' },
      referenceExample: [
        'CP resmi: [Tempelkan kutipan CP]',
        'Fokus materi: Pecahan sederhana dan operasinya.',
        'Kemampuan yang dituju: Mengidentifikasi, membandingkan, dan memecahkan masalah sehari-hari.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Matematika / Bahasa Indonesia' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Elemen / Fokus Materi *', '', { required: true, max: 200, placeholder: 'Contoh: Bilangan / Pecahan Sederhana' })}
            ${ui.selectField('bentuk_soal', 'Acuan Taksonomi / KKO', ['Taksonomi Bloom Revisi (C1–C6)', 'Taksonomi SOLO (Deep Learning)', '6 Aspek Pemahaman (UbD)'])}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
            ${ui.selectField('semester', 'Semester', ['Ganjil', 'Genap', 'Setahun (Ganjil & Genap)'])}
          `,
          textareas: `
            ${ui.textarea('reference', 'Kutipan Capaian Pembelajaran (CP) / Daftar Materi', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Catatan Perumusan KKO', 'Contoh: Gunakan kata kerja operasional yang terukur dan sertakan kode level kognitifnya.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const acuan = params.bentuk_soal || 'Taksonomi Bloom Revisi (C1–C6)';
        return `${baseRule}
ACUAN PERUMUSAN KOMPETENSI: ${acuan}
STRUKTUR WAJIB TUJUAN PEMBELAJARAN (TP):
1. A. IDENTITAS DOKUMEN — daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Elemen, Tahun Ajaran, Semester).
2. B. PENURUNAN CP MENJADI TUJUAN PEMBELAJARAN — WAJIB sajikan dalam tabel Markdown rapi dengan kolom: | No | Elemen | Capaian Pembelajaran | Kompetensi (KKO) | Lingkup Materi | Rumusan Tujuan Pembelajaran |. Pastikan kompetensi dan rumusan TP merujuk pada "${acuan}" serta terukur secara operasional.
3. C. CATATAN PELAKSANAAN — 2–3 poin singkat strategi pencapaian dan asesmen TP.
4. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 5. KKTP (Kriteria Ketercapaian Tujuan Pembelajaran)
     * ---------------------------------------------------------------------- */
    kktp: {
      title: 'KKTP',
      description: 'Standar ketuntasan belajar pengganti KKM (Interval, Rubrik 4 Level, atau Deskripsi).',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {
        bentuk: 'Pendekatan KKTP',
        duration: 'Batas Minimal Tuntas'
      },
      referenceExample: [
        'TP: Peserta didik mampu menjelaskan perubahan wujud benda melalui pengamatan sederhana.',
        'Indikator: Mengidentifikasi wujud benda, menjelaskan proses mencair/membeku/menguap, dan menyajikan hasil pengamatan.',
        'Batas tuntas: Minimal kategori Baik / Interval 75–85.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: IPAS' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Tujuan Pembelajaran / Materi *', '', { required: true, max: 200, placeholder: 'Contoh: Perubahan Wujud Benda' })}
            ${ui.selectField('bentuk_soal', 'Pendekatan KKTP', ['Rubrik Deskriptif (4 Level)', 'Interval Nilai (0-100)', 'Deskripsi Kriteria (Ceklis)'])}
            ${ui.field('duration', 'Batas Minimal Tuntas (opsional)', '', { max: 80, placeholder: 'Contoh: Kategori Baik / Nilai 75' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Daftar TP & Indikator Ketercapaian', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Catatan Tindak Lanjut', 'Contoh: Sertakan kriteria batas tuntas, rencana remedial, dan pengayaan.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const pendekatan = params.bentuk_soal || 'Rubrik Deskriptif (4 Level)';
        let tableFormat = '| No | Aspek / Indikator | Perlu Bimbingan (1) | Cukup (2) | Baik (3) | Sangat Baik (4) |';
        if (/interval/i.test(pendekatan)) {
          tableFormat = '| No | Interval Nilai | Kategori Ketercapaian | Kriteria & Tindak Lanjut |';
        } else if (/deskripsi|ceklis/i.test(pendekatan)) {
          tableFormat = '| No | Kriteria / Indikator Ketercapaian | Memadai | Tidak Memadai |';
        }
        return `${baseRule}
STRUKTUR WAJIB KKTP (PENDEKATAN: ${pendekatan.toUpperCase()}):
1. A. IDENTITAS DOKUMEN — daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Topik, Pendekatan KKTP, Batas Tuntas: ${params.duration || 'Minimal Cakap / Baik'}, Tahun Ajaran).
2. B. TABEL KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN — WAJIB sajikan dalam tabel Markdown dengan kolom: ${tableFormat}.
3. C. KESIMPULAN KETUNTASAN DAN TINDAK LANJUT — jelaskan batas minimal tuntas (${params.duration || 'sesuai pendekatan KKTP'}), rencana remedial bagi yang belum tuntas, dan pengayaan bagi yang sudah mahir.
4. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 6. LKPD (Lembar Kerja Peserta Didik)
     * ---------------------------------------------------------------------- */
    lkpd: {
      title: 'LKPD',
      description: 'Lembar aktivitas praktik, diskusi, atau latihan terbimbing siap bagikan ke siswa.',
      tokenCost: 500,
      headerMode: 'student_sheet',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: { bentuk: 'Bentuk Aktivitas' },
      referenceExample: [
        'Tujuan kegiatan: Siswa mampu membedakan rangkaian listrik seri dan paralel melalui pengamatan.',
        'Alat & bahan: Baterai, kabel kecil, sakelar, dan 2 lampu bohlam mini.',
        'Output: Tabel hasil pengamatan dan kesimpulan kelompok.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: IPA / Matematika' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Judul / Materi LKPD *', '', { required: true, max: 200, placeholder: 'Contoh: Praktikum Rangkaian Listrik Seri & Paralel' })}
            ${ui.selectField('bentuk_soal', 'Bentuk Aktivitas', ['Individu', 'Kelompok / Diskusi', 'Eksperimen / Praktikum', 'Latihan Terbimbing'])}
            ${ui.field('duration', 'Alokasi Waktu Pengerjaan', '', { max: 80, placeholder: 'Contoh: 35 Menit' })}
            ${ui.field('doc_date', 'Hari / Tanggal Pelaksanaan (opsional)', '', { type: 'date' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Tujuan & Ringkasan Materi / Alat Bahan', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Instruksi Khusus', 'Contoh: Sertakan langkah kerja bernomor, tabel pengamatan kosong, dan 3 pertanyaan refleksi.')}
          `
        };
      },
      buildPrompt({ params, baseRule }) {
        return `${baseRule}
STRUKTUR WAJIB LKPD (LEMBAR KERJA PESERTA DIDIK — AKTIVITAS: ${params.bentuk_soal || 'Individu'}):
- JANGAN menulis ulang judul LKPD dan JANGAN menulis kolom biodata siswa (Nama, Kelas, No. Absen, Mapel, Hari/Tanggal, Waktu) karena sistem sudah mencetak kotak biodata siswa otomatis di atas.
- JANGAN menulis blok tanda tangan "Mengetahui," karena ini adalah lembar kerja siswa.
1. A. TUJUAN KEGIATAN — 1–3 poin singkat tujuan belajar yang dicapai siswa.
2. B. PETUNJUK PENGERJAAN — maksimal 3 poin singkat sesuai bentuk aktivitas (${params.bentuk_soal || 'Individu'}).
3. C. ALAT, BAHAN, DAN RINGKASAN MATERI — ringkas, konkret, dan relevan dengan topik.
4. D. LANGKAH KEGIATAN DAN TUGAS — susun tugas bernomor urut siap tulis tangan (sertakan tabel pengamatan kosong atau baris titik-titik jawaban "Jawaban: ........................................................................" di bawah tiap pertanyaan terbuka). JANGAN memaksa format Pilihan Ganda kecuali diminta di instruksi khusus, dan JANGAN menyelipkan kunci jawaban di bawah soal.
5. E. REFLEKSI DIRI SISWA — 2–3 pertanyaan reflektif singkat beserta ruang titik-titik jawaban.
6. KUNCI JAWABAN — buat bagian terpisah di paling bawah dokumen sebagai panduan guru.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 7. Distribusi TP
     * ---------------------------------------------------------------------- */
    distribusi_tp: {
      title: 'Distribusi TP',
      description: 'Pembagian alokasi JP dan perkiraan bulan/minggu pelaksanaan seluruh TP.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {},
      referenceExample: [
        'Total minggu efektif: 18 minggu (72 JP untuk 4 JP/minggu).',
        'Bab / Lingkup materi:\n1. Bilangan Cacah (16 JP)\n2. Pecahan (16 JP)\n3. Keliling & Luas Bangun Datar (20 JP)',
        'Catatan: Sisakan 4 JP untuk Sumatif Tengah Semester dan 4 JP untuk Sumatif Akhir Semester.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Matematika' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Lingkup Materi / Daftar Bab *', '', { required: true, max: 200, placeholder: 'Contoh: Bab 1–4 Semester Ganjil' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
            ${ui.selectField('semester', 'Semester', ['Ganjil', 'Genap', 'Setahun (Ganjil & Genap)'])}
            ${ui.field('duration', 'Total Alokasi JP & Minggu Efektif', '', { max: 80, placeholder: 'Contoh: 72 JP (18 Minggu Efektif)' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Daftar TP / Bab & Data Minggu Efektif', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format & Pembagian Waktu', 'Contoh: Bagi habis total JP secara proporsional termasuk cadangan STS/SAS.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB DISTRIBUSI TUJUAN PEMBELAJARAN:
1. A. IDENTITAS DOKUMEN — daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Tahun Ajaran, Semester, Total Alokasi JP).
2. B. TABEL DISTRIBUSI TUJUAN PEMBELAJARAN — WAJIB sajikan dalam tabel Markdown rapi dengan kolom: | No | Semester | Lingkup Materi / Bab | Tujuan Pembelajaran (TP) | Alokasi JP | Perkiraan Bulan / Minggu |. Pastikan jumlah JP per baris sesuai dengan total alokasi dan tambahkan baris terakhir bertuliskan **Total Alokasi JP**.
3. ${signRule}`;
      }
    }
  }
};