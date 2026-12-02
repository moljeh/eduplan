/**
 * ============================================================================
 * KATEGORI 6: REFLEKSI & PENGEMBANGAN (4 Sub-Menu)
 * Sub-menu: Refleksi Pembelajaran, Jurnal Evaluasi,
 *           Catatan Tindak Lanjut, Laporan Pengembangan
 * ============================================================================
 */

export const refleksiCategory = {
  key: 'refleksi',
  title: 'Refleksi & Pengembangan',
  icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>`,

  items: {
    /* ----------------------------------------------------------------------
     * 1. Refleksi Pembelajaran
     * ---------------------------------------------------------------------- */
    refleksi_pembelajaran: {
      title: 'Refleksi Pembelajaran',
      description: 'Jurnal evaluasi mandiri pasca-mengajar: kekuatan, kendala, respons siswa, & perbaikan.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        topic: 'Materi / Pertemuan yang Dievaluasi',
        duration: 'Tanggal / Periode Pelaksanaan'
      },
      referenceExample: [
        'Hal yang berjalan baik: Siswa antusias saat praktik kelompok menggunakan alat peraga sederhana.',
        'Kendala di kelas: Sebagian siswa masih pasif dan kesulitan menyelesaikan soal cerita dalam waktu yang tersedia.',
        'Rencana awal: Menambah contoh bertahap dan membagi peran kelompok lebih jelas.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Matematika' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Materi / Pertemuan yang Dievaluasi *', '', { required: true, max: 200, placeholder: 'Contoh: Bab 2 Pecahan · Pertemuan ke-3' })}
            ${ui.field('duration', 'Tanggal / Periode Pelaksanaan', '', { max: 100, placeholder: 'Contoh: Minggu ke-3 November 2026' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Catatan Kejadian di Kelas / Kendala / Capaian Siswa', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Evaluasi', 'Contoh: Ubah catatan lapangan menjadi bahasa refleksi akademis yang objektif dan konstruktif.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB REFLEKSI PEMBELAJARAN GURU:
1. A. IDENTITAS REFLEKSI — tulis sebagai daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Materi, Waktu Pelaksanaan, Tahun Ajaran).
2. B. HAL YANG SUDAH BERJALAN BAIK DAN RESPONS SISWA — uraikan 3–4 poin konkret mengenai keberhasilan strategi ajar, antusiasme, serta keterlibatan peserta didik.
3. C. KENDALA DAN ANALISIS PENYEBAB — uraikan hambatan pembelajaran yang muncul di kelas secara objektif dengan bahasa refleksi akademis yang konstruktif.
4. D. RENCANA PERBAIKAN PEMBELAJARAN BERIKUTNYA — WAJIB sajikan dalam tabel Markdown rapi dengan kolom: | No | Aspek yang Diperbaiki | Akar Permasalahan | Strategi Perbaikan Konkret | Target Pertemuan |.
5. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 2. Jurnal Evaluasi
     * ---------------------------------------------------------------------- */
    jurnal_evaluasi: {
      title: 'Jurnal Evaluasi',
      description: 'Rekap capaian belajar kelas bulanan/semester lengkap dengan matriks analisis SWOT.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {
        topic: 'Materi / Periode yang Dievaluasi',
        duration: 'Tanggal / Periode Pelaksanaan'
      },
      referenceExample: [
        'Periode: Evaluasi pembelajaran bulan November 2026 (Bab 2–3).',
        'Capaian kelas: Sekitar 78% siswa mencapai KKTP, 22% masih memerlukan penguatan konsep dasar.',
        'Fokus analisis: Efektivitas media ajar, manajemen waktu, dan strategi pendampingan.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Matematika' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Materi / Periode yang Dievaluasi *', '', { required: true, max: 200, placeholder: 'Contoh: Evaluasi Bab 1–3 Semester Ganjil' })}
            ${ui.field('duration', 'Periode Evaluasi', '', { max: 100, placeholder: 'Contoh: Bulan November 2026 / Semester Ganjil' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Data Capaian Siswa / Kendala / Efektivitas Pembelajaran', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Evaluasi', 'Contoh: Sertakan analisis SWOT (Kekuatan, Kelemahan, Peluang, Tantangan) dan rekomendasi strategis.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB JURNAL EVALUASI PEMBELAJARAN:
1. A. IDENTITAS JURNAL EVALUASI — daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Materi, Periode, Tahun Ajaran).
2. B. RINGKASAN PROGRESIVITAS DAN CAPAIAN HASIL BELAJAR — 1–2 paragraf singkat mengenai ketercapaian tujuan belajar, tren pemahaman kelas, dan kelompok siswa yang perlu pendampingan.
3. C. MATRIKS EVALUASI DAN ANALISIS (SWOT / ASPEK PEMBELAJARAN) — WAJIB sajikan dalam tabel Markdown 5 kolom: | No | Aspek Evaluasi | Temuan di Kelas | Analisis Penyebab | Rekomendasi Strategis | (mencakup Kekuatan, Kelemahan, Peluang, dan Tantangan).
4. D. KESIMPULAN DAN RENCANA TINDAK LANJUT — 3 poin konkret perbaikan untuk periode berikutnya.
5. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 3. Catatan Tindak Lanjut
     * ---------------------------------------------------------------------- */
    catatan_tindak_lanjut: {
      title: 'Catatan Tindak Lanjut',
      description: 'Matriks rencana aksi perbaikan mutu (SMART) sebagai respons hasil supervisi akademik.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      rightSignerLabel: 'Guru / Penyusun',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {
        topic: 'Fokus Supervisi / Tindak Lanjut',
        subject: 'Penilai / Supervisor',
        duration: 'Waktu & Tempat Pelaksanaan',
        year: 'Tahun Ajaran / Tahun'
      },
      referenceExample: [
        'Masukan supervisor: Alokasi waktu kegiatan inti masih kurang proporsional dan asesmen formatif belum terdokumentasi rapi.',
        'Area perbaikan: Penyusunan lembar ceklis formatif singkat dan pengaturan timer per sintaks.',
        'Target waktu: Diimplementasikan pada supervisi lanjutan bulan depan.'
      ],
      buildForm(ui) {
        return {
          grid: `
            <input type="hidden" name="level" value="Pengembangan Profesi Guru">
            ${ui.field('topic', 'Fokus Supervisi / Tindak Lanjut *', '', { required: true, max: 200, placeholder: 'Contoh: Tindak Lanjut Supervisi Akademik Semester Ganjil' })}
            ${ui.field('subject', 'Penilai / Supervisor *', '', { required: true, max: 150, placeholder: 'Contoh: Kepala Sekolah / Pengawas' })}
            ${ui.field('duration', 'Waktu & Tempat Pelaksanaan', '', { max: 150, placeholder: 'Contoh: 20–22 November 2026 · Ruang Kelas 5' })}
            ${ui.field('year', 'Tahun Ajaran / Tahun', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Catatan Masukan Supervisor & Area Perbaikan', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Laporan', 'Contoh: Susun langkah aksi SMART yang konkret, realistis, dan terukur.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB CATATAN TINDAK LANJUT SUPERVISI AKADEMIK:
1. A. IDENTITAS DOKUMEN — daftar singkat (Nama Penyusun, Instansi, Fokus Supervisi, Penilai / Supervisor, Waktu Pelaksanaan, Tahun Ajaran).
2. B. RINGKASAN HASIL DAN MASUKAN SUPERVISOR — uraikan poin kekuatan yang perlu dipertahankan serta area prioritas yang memerlukan peningkatan.
3. C. MATRIKS RENCANA AKSI TINDAK LANJUT (SMART) — WAJIB sajikan dalam tabel Markdown 6 kolom: | No | Area Perbaikan | Langkah Aksi Nyata | Pihak / Sumber Daya | Target Waktu | Indikator Keberhasilan |. Susun langkah yang konkret, rasional, dan langsung bisa diterapkan guru.
4. D. KOMITMEN PELAKSANAAN — 1 paragraf singkat pernyataan kesiapan melaksanakan perbaikan mutu secara berkelanjutan.
5. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 4. Laporan Pengembangan
     * ---------------------------------------------------------------------- */
    laporan_pengembangan: {
      title: 'Laporan Pengembangan',
      description: 'Laporan resmi diklat, workshop, KKG/MGMP standar PKB lengkap dengan matriks rekap JP.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      rightSignerLabel: 'Guru / Penyusun',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        topic: 'Nama Kegiatan Diklat / KKG / MGMP',
        subject: 'Penyelenggara Kegiatan',
        bentuk: 'Peran dalam Kegiatan',
        duration: 'Waktu, Tempat & Jumlah JP',
        year: 'Tahun Ajaran / Tahun'
      },
      referenceExample: [
        'Kegiatan: Workshop Penyusunan Modul Ajar dan Asesmen Berbasis AI (32 JP).',
        'Materi yang diperoleh: Perancangan ATP/TP, diferensiasi pembelajaran, pembuatan rubrik, dan pemanfaatan perangkat digital.',
        'Dampak di kelas: Perangkat ajar lebih sistematis dan evaluasi belajar siswa lebih cepat terpetakan.'
      ],
      buildForm(ui) {
        return {
          grid: `
            <input type="hidden" name="level" value="Pengembangan Profesi Guru">
            ${ui.field('topic', 'Nama Kegiatan Diklat / KKG / MGMP *', '', { required: true, max: 200, placeholder: 'Contoh: Workshop Penyusunan Modul Ajar Berbasis AI' })}
            ${ui.field('subject', 'Penyelenggara Kegiatan *', '', { required: true, max: 150, placeholder: 'Contoh: Dinas Pendidikan / KKG Kecamatan' })}
            ${ui.selectField('bentuk_soal', 'Peran dalam Kegiatan', ['Peserta', 'Narasumber / Pemateri', 'Moderator', 'Panitia'])}
            ${ui.field('duration', 'Waktu, Tempat & Jumlah JP', '', { max: 150, placeholder: 'Contoh: 20–22 Nov 2026 · 32 JP (Daring/Luring)' })}
            ${ui.field('year', 'Tahun Ajaran / Tahun', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Ringkasan Materi Kegiatan & Hasil yang Diperoleh', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Laporan PKB', 'Contoh: Susun formal standar PKB lengkap dengan matriks rekapitulasi kegiatan dan rencana pengimbasan.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const peran = params.bentuk_soal || 'Peserta';
        return `${baseRule}
PERAN DALAM KEGIATAN: ${peran}
STRUKTUR WAJIB LAPORAN PENGEMBANGAN DIRI (STANDAR PKB / DIKLAT / KKG / MGMP):
1. A. IDENTITAS KEGIATAN — daftar singkat (Nama Penyusun, Instansi, Nama Kegiatan, Peran: ${peran}, Penyelenggara, Waktu Pelaksanaan, Tahun Ajaran).
2. B. LATAR BELAKANG DAN TUJUAN — 1 paragraf latar belakang peningkatan kompetensi guru diikuti 3 poin tujuan kegiatan.
3. C. RINGKASAN MATERI DAN PELAKSANAAN KEGIATAN — WAJIB sajikan dalam tabel Markdown 4 kolom: | No | Pokok Materi / Sesi | Ringkasan Kompetensi & Isi | Estimasi JP / Waktu | diikuti 1 paragraf singkat uraian pelaksanaan.
4. D. DAMPAK DAN RENCANA IMPLEMENTASI DI SEKOLAH — uraikan dampak nyata terhadap kualitas pembelajaran, peserta didik, serta rencana pengimbasan kepada rekan sejawat.
5. E. MATRIKS REKAPITULASI PENGEMBANGAN DIRI (STANDAR PKB) — WAJIB sajikan tabel Markdown 5 kolom: | Nama Diklat / Kegiatan | Peran | Waktu & JP | Penyelenggara | Dampak terhadap Pembelajaran |.
6. F. PENUTUP — 1 paragraf penutup formal.
7. ${signRule}`;
      }
    }
  }
};