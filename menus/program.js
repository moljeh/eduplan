/**
 * ============================================================================
 * KATEGORI 2: PROGRAM (7 Sub-Menu)
 * Sub-menu: Prota, Promes, Program Literasi, Program Ekstrakurikuler,
 *           Program Remedial, Program Pengayaan, Kalender Pendidikan
 * ============================================================================
 */

export const programCategory = {
  key: 'program',
  title: 'Program',
  icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`,

  items: {
    /* ----------------------------------------------------------------------
     * 1. Prota (Program Tahunan)
     * ---------------------------------------------------------------------- */
    prota: {
      title: 'Prota',
      description: 'Rencana induk pembagian alokasi JP seluruh elemen materi selama 1 tahun ajaran.',
      tokenCost: 1200,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: { duration: 'Jumlah Minggu Efektif' },
      referenceExample: [
        'Mata pelajaran: Matematika\nKelas / fase: IV / B',
        'Lingkup materi: Bilangan, pengukuran, dan geometri (Semester Ganjil & Genap).',
        'Kalender pendidikan: 36 minggu efektif setahun (18 minggu Ganjil + 18 minggu Genap).'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Matematika' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Judul Program / Lingkup Materi *', '', { required: true, max: 200, placeholder: 'Contoh: Program Tahunan 2026/2027' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
            ${ui.selectField('semester', 'Cakupan Semester', ['Setahun Penuh', 'Ganjil', 'Genap'])}
            ${ui.field('duration', 'Jumlah Minggu Efektif', '', { max: 80, placeholder: 'Contoh: 36 Minggu Efektif' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Daftar Bab / TP / Data Kalender Dinas', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Jadwal Libur / Ujian (STS, SAS)', 'Contoh: Seimbangkan pembagian JP Semester Ganjil dan Genap serta sertakan alokasi cadangan ujian.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB PROGRAM TAHUNAN (PROTA):
1. A. IDENTITAS DOKUMEN — tulis sebagai daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Tahun Ajaran, Semester, Jumlah Minggu Efektif).
2. B. TABEL PROGRAM TAHUNAN — WAJIB sajikan dalam tabel Markdown rapi dengan kolom: | No | Semester | Elemen / Lingkup Materi | Tujuan Pembelajaran (TP) | Alokasi JP | Keterangan |. Cantumkan baris terakhir berisi **Total Alokasi JP**.
3. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 2. Promes (Program Semester)
     * ---------------------------------------------------------------------- */
    promes: {
      title: 'Promes',
      description: 'Pemetaan jadwal materi, JP, pekan efektif, serta agenda STS/SAS dalam 1 semester.',
      tokenCost: 1200,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: { duration: 'Jumlah Minggu Efektif' },
      referenceExample: [
        'Semester: Ganjil (Juli – Desember)',
        'Materi / TP:\n1. Bilangan Cacah (16 JP)\n2. Pecahan (16 JP)\n3. Keliling & Luas (20 JP)',
        'Kegiatan sekolah: STS di minggu ke-9, SAS di minggu ke-17.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Matematika' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Judul Program / Lingkup Materi *', '', { required: true, max: 200, placeholder: 'Contoh: Program Semester Ganjil 2026/2027' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
            ${ui.selectField('semester', 'Semester', ['Ganjil', 'Genap'])}
            ${ui.field('duration', 'Jumlah Minggu Efektif', '', { max: 80, placeholder: 'Contoh: 18 Minggu Efektif' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Daftar Bab / TP / Data Kalender Dinas', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Jadwal Libur / Ujian (STS, SAS)', 'Contoh: Tandai STS di minggu ke-9 dan SAS di minggu ke-17 dalam tabel.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB PROGRAM SEMESTER (PROMES):
1. A. IDENTITAS DOKUMEN — tulis sebagai daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Tahun Ajaran, Semester, Jumlah Minggu Efektif).
2. B. PERHITUNGAN MINGGU EFEKTIF — ringkasan singkat (Total Minggu, Minggu Tidak Efektif, Minggu Efektif, dan Total JP).
3. C. TABEL PROGRAM SEMESTER — WAJIB sajikan dalam tabel Markdown rapi 6 kolom: | No | Materi / Tujuan Pembelajaran | JP | Bulan | Minggu Ke- | Keterangan |. (JANGAN membuat kolom pekan terlalu banyak hingga 20 kolom agar rapi saat dicetak; tuliskan rentang pekan seperti "M1–M2" di kolom Minggu Ke- dan tandai jadwal STS/SAS/Libur di kolom Keterangan). Tambahkan baris **Total JP** di akhir tabel.
4. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 3. Program Literasi
     * ---------------------------------------------------------------------- */
    program_literasi: {
      title: 'Program Literasi',
      description: 'Desain kegiatan budaya baca sekolah, jadwal pelaksanaan, produk siswa, & evaluasi.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      rightSignerLabel: 'Koordinator Literasi',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        subject: 'Sasaran Peserta / Pembina',
        topic: 'Nama Program Literasi',
        duration: 'Jadwal Kegiatan'
      },
      referenceExample: [
        'Fokus kegiatan: Pembiasaan membaca 15 menit sebelum pelajaran dan pojok baca kelas.',
        'Target produk siswa: Jurnal bacaan mingguan, ringkasan cerita, atau mading kelas.',
        'Fasilitas: Buku cerita bergambar, koleksi perpustakaan, dan papan apresiasi.'
      ],
      buildForm(ui) {
        return {
          grid: `
            <input type="hidden" name="level" value="Program Sekolah">
            ${ui.field('topic', 'Nama Program Literasi *', '', { required: true, max: 200, placeholder: 'Contoh: Gerakan 15 Menit Membaca & Pojok Baca' })}
            ${ui.field('subject', 'Sasaran Peserta / Pembina *', '', { required: true, max: 150, placeholder: 'Contoh: Siswa Kelas 1–6 / Tim Literasi Sekolah' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
            ${ui.selectField('semester', 'Semester', ['Setahun Penuh', 'Ganjil', 'Genap'])}
            ${ui.field('duration', 'Jadwal & Frekuensi Kegiatan', '', { max: 120, placeholder: 'Contoh: Senin–Jumat · 07.00–07.15 WIB' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Tujuan, Target Karya / Materi Pembinaan', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Dokumen', 'Contoh: Sertakan latar belakang, jadwal kegiatan dalam tabel, serta indikator keberhasilan.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB PROGRAM LITERASI SEKOLAH:
1. A. IDENTITAS PROGRAM — daftar singkat (Nama Penyusun, Instansi, Nama Program, Sasaran Peserta, Tahun Ajaran, Semester, Jadwal Kegiatan).
2. B. LATAR BELAKANG DAN TUJUAN — 1 paragraf singkat latar belakang dan 3–4 poin tujuan terukur.
3. C. BENTUK KEGIATAN DAN JADWAL PELAKSANAAN — WAJIB sajikan dalam tabel Markdown dengan kolom: | No | Periode / Pekan | Nama Kegiatan Literasi | Sasaran | Produk / Tagihan | Penanggung Jawab |.
4. D. EVALUASI DAN TINDAK LANJUT — 2–3 poin singkat indikator keberhasilan dan cara pemantauan.
5. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 4. Program Ekstrakurikuler
     * ---------------------------------------------------------------------- */
    program_ekstrakurikuler: {
      title: 'Program Ekstrakurikuler',
      description: 'Program kerja, silabus latihan berkala, tata tertib, dan evaluasi pembinaan ekskul.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      rightSignerLabel: 'Pembina Ekstrakurikuler',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        subject: 'Sasaran Peserta / Pembina',
        topic: 'Nama Ekstrakurikuler',
        duration: 'Jadwal Kegiatan'
      },
      referenceExample: [
        'Jenis ekskul: Pramuka Penggalang / Drumband / Kaligrafi.',
        'Materi pembinaan: Keterampilan dasar, latihan kekompakan, dan persiapan lomba tingkat kecamatan.',
        'Target: Membentuk kedisiplinan serta mengirim perwakilan pada ajang kompetisi tahunan.'
      ],
      buildForm(ui) {
        return {
          grid: `
            <input type="hidden" name="level" value="Program Sekolah">
            ${ui.field('topic', 'Nama Ekstrakurikuler *', '', { required: true, max: 200, placeholder: 'Contoh: Pramuka / Drumband / Kaligrafi' })}
            ${ui.field('subject', 'Sasaran Peserta / Pembina *', '', { required: true, max: 150, placeholder: 'Contoh: Siswa Kelas 4–6 / Pembina Ekskul' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
            ${ui.selectField('semester', 'Semester', ['Setahun Penuh', 'Ganjil', 'Genap'])}
            ${ui.field('duration', 'Jadwal & Frekuensi Kegiatan', '', { max: 120, placeholder: 'Contoh: Setiap Sabtu · 14.00–16.00 WIB' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Tujuan, Target Prestasi / Materi Pembinaan', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Dokumen', 'Contoh: Sertakan tujuan pembinaan, silabus latihan mingguan dalam tabel, dan kriteria penilaian rapor ekskul.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB PROGRAM EKSTRAKURIKULER:
1. A. IDENTITAS EKSTRAKURIKULER — daftar singkat (Nama Penyusun, Instansi, Nama Ekstrakurikuler, Sasaran Peserta, Tahun Ajaran, Semester, Jadwal Kegiatan).
2. B. TUJUAN DAN TARGET CAPAIAN — 3–4 poin tujuan pembinaan karakter, keterampilan, dan target prestasi.
3. C. SILABUS DAN JADWAL PEMBINAAN — WAJIB sajikan dalam tabel Markdown dengan kolom: | No | Bulan / Pertemuan | Materi Pembinaan | Bentuk Latihan / Praktik | Target Capaian |.
4. D. TATA TERTIB SINGKAT DAN EVALUASI — 3 poin aturan kehadiran/keaktifan serta kriteria penilaian (SB, B, C, K).
5. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 5. Program Remedial
     * ---------------------------------------------------------------------- */
    program_remedial: {
      title: 'Program Remedial',
      description: 'Skenario bimbingan ulang, soal latihan bertahap, & tabel rekap nilai siswa belum tuntas.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: { kktp: 'Batas Tuntas (KKTP)' },
      referenceExample: [
        'Indikator belum tuntas: Menjumlahkan dan mengurangkan pecahan berpenyebut berbeda.',
        'Kondisi siswa: 6 peserta didik memperoleh nilai di bawah KKTP (75).',
        'Bentuk perlakuan: Bimbingan kelompok kecil dan latihan soal bertahap.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Matematika' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Materi / TP yang Ditindaklanjuti *', '', { required: true, max: 200, placeholder: 'Contoh: Operasi Hitung Pecahan' })}
            ${ui.field('kktp_limit', 'Batas Tuntas / KKTP', '', { max: 50, placeholder: 'Contoh: 75 / Kategori Baik' })}
            ${ui.field('jumlah_soal', 'Jumlah Soal Latihan', '', { type: 'number', max: 50, placeholder: 'Contoh: 5' })}
            ${ui.field('duration', 'Waktu Pelaksanaan', '', { max: 100, placeholder: 'Contoh: 1 x 35 Menit' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Indikator Belum Tuntas / Kesulitan Siswa', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Bentuk Perlakuan & Catatan Khusus', 'Contoh: Sertakan bimbingan ulang singkat dan soal latihan bertahap dari mudah ke sedang.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const kktp = params.kktp_limit || '75';
        return `${baseRule}
BATAS KETUNTASAN (KKTP): ${kktp}
STRUKTUR WAJIB PROGRAM REMEDIAL:
1. A. IDENTITAS DOKUMEN — daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Materi, Batas Tuntas: ${kktp}, Waktu Pelaksanaan).
2. B. SASARAN DAN BENTUK PELAKSANAAN REMEDIAL — jelaskan singkat kriteria siswa peserta remedial (nilai di bawah ${kktp}) serta pilihan perlakuannya (bimbingan perorangan, belajar kelompok, tutor sebaya, atau pembelajaran ulang).
3. C. SOAL / LATIHAN REMEDIAL — susun soal latihan bertahap (mudah ke sedang) sesuai jumlah soal yang diminta. JANGAN menyelipkan kunci jawaban di bawah masing-masing soal.
4. D. FORMAT REKAPITULASI PELAKSANAAN REMEDIAL — sajikan tabel Markdown siap cetak berisi 5 baris kosong bernomor 1–5 dengan kolom: | No | Nama Siswa | Nilai Awal | Bentuk Remedial | Nilai Akhir | Keterangan |.
5. ${signRule} (letakkan tepat sebelum bagian KUNCI JAWABAN).
6. KUNCI JAWABAN — buat bagian terpisah di paling bawah dokumen.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 6. Program Pengayaan
     * ---------------------------------------------------------------------- */
    program_pengayaan: {
      title: 'Program Pengayaan',
      description: 'Tugas eksplorasi lanjutan, soal tantangan HOTS, & rubrik bagi siswa melampaui KKTP.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: { kktp: 'Batas Tuntas (KKTP)' },
      referenceExample: [
        'Sasaran: Peserta didik yang telah mencapai nilai ≥ 85 pada materi Operasi Hitung Pecahan.',
        'Target eksplorasi: Memecahkan soal cerita multi-langkah dan studi kasus belanja/resep.',
        'Output: Lembar jawaban analitis atau proyek mini.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Matematika' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Materi / TP yang Ditindaklanjuti *', '', { required: true, max: 200, placeholder: 'Contoh: Operasi Hitung Pecahan' })}
            ${ui.field('kktp_limit', 'Batas Tuntas / KKTP', '', { max: 50, placeholder: 'Contoh: 75 / Kategori Baik' })}
            ${ui.field('jumlah_soal', 'Jumlah Soal / Tugas Tantangan', '', { type: 'number', max: 50, placeholder: 'Contoh: 5' })}
            ${ui.field('duration', 'Waktu Pelaksanaan', '', { max: 100, placeholder: 'Contoh: 1 x 35 Menit' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Target Eksplorasi / Materi Pengayaan', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Bentuk Perlakuan & Catatan Khusus', 'Contoh: Berikan soal tantangan studi kasus atau proyek mini untuk siswa yang sudah tuntas cepat.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const kktp = params.kktp_limit || '75';
        return `${baseRule}
BATAS KETUNTASAN (KKTP): ${kktp}
STRUKTUR WAJIB PROGRAM PENGAYAAN:
1. A. IDENTITAS DOKUMEN — daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Materi, Batas Tuntas: ${kktp}, Waktu Pelaksanaan).
2. B. TUJUAN DAN BENTUK KEGIATAN PENGAYAAN — jelaskan singkat target eksplorasi lanjutan (proyek mini, studi kasus, atau pemecahan masalah HOTS) bagi peserta didik yang telah mencapai/melampaui KKTP (${kktp}).
3. C. TUGAS / SOAL TANTANGAN PENGAYAAN — susun tugas atau soal analitis bernomor sesuai jumlah soal yang diminta tanpa menyisipkan kunci jawaban di bawah soal.
4. D. RUBRIK PENILAIAN SINGKAT — sajikan dalam tabel Markdown dengan kolom: | No | Aspek Penilaian | Kriteria Sangat Baik | Kriteria Baik | Kriteria Cukup |.
5. ${signRule} (letakkan tepat sebelum bagian KUNCI JAWABAN).
6. KUNCI JAWABAN — buat bagian terpisah di paling bawah dokumen sebagai rujukan jawaban/panduan guru.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 7. Kalender Pendidikan
     * ---------------------------------------------------------------------- */
    kalender_pendidikan: {
      title: 'Kalender Pendidikan',
      description: 'Perhitungan rincian minggu efektif, hari tidak efektif, serta agenda akademik & libur.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {
        subject: 'Satuan Pendidikan',
        level: 'Jenjang Pendidikan',
        duration: 'Jumlah Minggu Efektif'
      },
      referenceExample: [
        'Periode: Semester Ganjil (Juli – Desember 2026).',
        'Agenda utama: MPLS minggu ke-3 Juli, STS akhir September, SAS awal Desember, pembagian rapor pertengahan Desember.',
        'Hari libur nasional & cuti bersama sesuai ketetapan dinas pendidikan.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Satuan Pendidikan / Sekolah *', '', { required: true, max: 150, placeholder: 'Contoh: SD/MI Negeri / Yayasan Pendidikan' })}
            ${ui.selectField('level', 'Jenjang Pendidikan *', ['SD / MI', 'PAUD / TK', 'SMP / MTs', 'SMA / SMK / MA', 'Madrasah / Pesantren', 'Semua Jenjang'])}
            ${ui.field('topic', 'Judul Kalender / Periode *', '', { required: true, max: 200, placeholder: 'Contoh: Kalender Pendidikan Semester Ganjil 2026/2027' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
            ${ui.selectField('semester', 'Semester', ['Setahun Penuh', 'Ganjil', 'Genap'])}
            ${ui.field('duration', 'Target Minggu Efektif', '', { max: 80, placeholder: 'Contoh: 18 Minggu Efektif / Semester' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Data Kalender Dinas / Jadwal Libur & Ujian', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Agenda Khusus Sekolah', 'Contoh: Masukkan jadwal MPLS, PTS/STS, PAS/SAS, pembagian rapor, dan libur semester.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB KALENDER PENDIDIKAN & RINCIAN MINGGU EFEKTIF:
1. A. IDENTITAS DOKUMEN — daftar singkat (Nama Penyusun, Instansi, Satuan Pendidikan, Jenjang, Tahun Ajaran, Semester, Jumlah Minggu Efektif).
2. B. TABEL PERHITUNGAN MINGGU EFEKTIF — WAJIB sajikan dalam tabel Markdown dengan kolom: | No | Bulan | Jumlah Minggu | Minggu Tidak Efektif | Minggu Efektif | Keterangan |. Tambahkan baris **Jumlah Total** di baris terakhir.
3. C. AGENDA KEGIATAN AKADEMIK DAN HARI LIBUR — WAJIB sajikan dalam tabel Markdown dengan kolom: | No | Perkiraan Tanggal | Kegiatan Pendidikan / Libur | Keterangan |.
4. ${signRule}`;
      }
    }
  }
};