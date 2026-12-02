/**
 * ============================================================================
 * KATEGORI 4: ADMINISTRASI (7 Sub-Menu)
 * Sub-menu: Buku Tamu, Buku Agenda, Daftar Hadir, Notulen Rapat,
 *           Surat Tugas, Surat Pemberitahuan, Tata Tertib
 * ============================================================================
 */

export const administrasiCategory = {
  key: 'administrasi',
  title: 'Administrasi',
  icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>`,

  items: {
    /* ----------------------------------------------------------------------
     * 1. Buku Tamu
     * ---------------------------------------------------------------------- */
    buku_tamu: {
      title: 'Buku Tamu',
      description: 'Formulir tabel pencatatan tamu sekolah, dinas, atau supervisi siap cetak.',
      tokenCost: 500,
      isAdminDoc: true,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      rightSignerLabel: 'Petugas / Tata Usaha',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {
        topic: 'Judul / Peruntukan Buku Tamu',
        subject: 'Unit / Ruangan',
        year: 'Tahun Ajaran / Tahun',
        duration: 'Periode Pencatatan'
      },
      referenceExample: [
        'Kolom tabel: No, Hari/Tanggal, Nama & Jabatan/Instansi, Keperluan, Kesan/Pesan, Paraf.',
        'Jumlah baris kosong: 15 baris siap cetak.'
      ],
      buildForm(ui) {
        return {
          grid: `
            <input type="hidden" name="level" value="Administrasi Sekolah">
            ${ui.field('topic', 'Judul / Peruntukan Buku Tamu *', '', { required: true, max: 200, placeholder: 'Contoh: Buku Tamu Kunjungan Sekolah & Supervisi' })}
            ${ui.field('subject', 'Unit / Ruangan *', '', { required: true, max: 150, placeholder: 'Contoh: Kantor Kepala Sekolah / Tata Usaha' })}
            ${ui.field('year', 'Tahun Ajaran / Tahun', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
            ${ui.field('duration', 'Periode Pencatatan', '', { max: 120, placeholder: 'Contoh: Semester Ganjil 2026/2027' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Kolom Khusus yang Diinginkan (opsional)', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Cetak', 'Contoh: Buat tabel rapi siap cetak dengan 15 baris kosong.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB BUKU TAMU RESMI:
1. A. IDENTITAS BUKU TAMU — tulis sebagai daftar singkat (Instansi, Unit / Ruangan, Periode, Tahun Ajaran).
2. B. TABEL DAFTAR TAMU — WAJIB sajikan dalam tabel Markdown 6 kolom siap cetak: | No | Hari / Tanggal | Nama & Jabatan / Instansi | Keperluan | Kesan / Pesan | Paraf |. Buat minimal 15 baris kosong bernomor 1 sampai 15 (kecuali jumlah baris lain diminta di catatan khusus). JANGAN mengisi data tamu fiktif.
3. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 2. Buku Agenda
     * ---------------------------------------------------------------------- */
    buku_agenda: {
      title: 'Buku Agenda',
      description: 'Jurnal agenda mengajar harian guru, agenda surat masuk/keluar, atau kegiatan.',
      tokenCost: 500,
      isAdminDoc: true,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      rightSignerLabel: 'Guru / Penanggung Jawab',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {
        bentuk: 'Jenis Buku Agenda',
        topic: 'Judul Buku Agenda',
        subject: 'Unit / Kelas / Pengampu',
        year: 'Tahun Ajaran',
        duration: 'Bulan / Semester'
      },
      referenceExample: [
        'Jenis Agenda: Agenda Mengajar Harian Guru Kelas / Agenda Surat Masuk & Keluar.',
        'Jumlah baris: 15 baris kosong siap cetak (boleh minta 1 contoh isian di baris pertama).'
      ],
      buildForm(ui) {
        return {
          grid: `
            <input type="hidden" name="level" value="Administrasi Sekolah">
            ${ui.selectField('bentuk_soal', 'Jenis Buku Agenda', [
              'Agenda Mengajar Harian Guru',
              'Agenda Surat Masuk & Keluar',
              'Agenda Kegiatan Sekolah'
            ])}
            ${ui.field('topic', 'Judul Buku Agenda *', '', { required: true, max: 200, placeholder: 'Contoh: Buku Agenda Mengajar Harian Kelas 4' })}
            ${ui.field('subject', 'Unit / Kelas / Pengampu *', '', { required: true, max: 150, placeholder: 'Contoh: Wali Kelas 4 / Tata Usaha' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
            ${ui.field('duration', 'Bulan / Semester', '', { max: 120, placeholder: 'Contoh: Semester Ganjil · November 2026' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Rincian Kolom atau Contoh Isian (opsional)', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Tabel', 'Contoh: Buat format tabel siap cetak 15 baris lengkap dengan kolom Paraf dan Keterangan.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const jenis = params.bentuk_soal || 'Agenda Mengajar Harian Guru';
        let cols = '| No | Hari / Tanggal | Jam | Materi / Uraian Kegiatan | Hadir / Absen | Paraf |';
        if (/surat/i.test(jenis) || /surat/i.test(params.topic || '')) {
          cols = '| No | Tanggal | Nomor Surat | Asal / Tujuan Surat | Perihal / Ringkasan Isi | Keterangan |';
        } else if (/kegiatan/i.test(jenis)) {
          cols = '| No | Hari / Tanggal | Nama Kegiatan | Pelaksana / Sasaran | Hasil / Tindak Lanjut | Keterangan |';
        }
        return `${baseRule}
JENIS BUKU AGENDA: ${jenis.toUpperCase()}
STRUKTUR WAJIB BUKU AGENDA:
1. A. IDENTITAS BUKU AGENDA — daftar singkat (Instansi, Jenis Agenda: ${jenis}, Unit / Pengampu, Periode, Tahun Ajaran).
2. B. TABEL CATATAN AGENDA — WAJIB sajikan dalam tabel Markdown 6 kolom siap cetak: ${cols} (sesuaikan jika pengguna meminta kolom khusus di catatan). Buat 15 baris kosong bernomor 1 sampai 15 siap diisi (boleh mengisi nomor 1 sebagai contoh ilustratif hanya jika diminta pengguna, sisanya kosong).
3. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 3. Daftar Hadir
     * ---------------------------------------------------------------------- */
    daftar_hadir: {
      title: 'Daftar Hadir',
      description: 'Format daftar hadir rapat/kegiatan, absensi siswa di kelas, atau presensi pegawai.',
      tokenCost: 500,
      isAdminDoc: true,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      rightSignerLabel: 'Panitia / Penanggung Jawab',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {
        bentuk: 'Jenis Daftar Hadir',
        topic: 'Nama Kegiatan / Kelas',
        subject: 'Kelompok Peserta',
        duration: 'Hari, Tanggal / Bulan',
        year: 'Tahun Ajaran / Tahun'
      },
      referenceExample: [
        'Format rapat: No, Nama Lengkap, Jabatan/Unsur, Instansi/Keterangan, Tanda Tangan (20 baris kosong).',
        'Atau tempelkan daftar nama peserta/siswa (1 nama per baris) agar langsung masuk ke tabel.'
      ],
      buildForm(ui) {
        return {
          grid: `
            <input type="hidden" name="level" value="Administrasi Sekolah">
            ${ui.selectField('bentuk_soal', 'Jenis Daftar Hadir', [
              'Daftar Hadir Rapat / Kegiatan',
              'Daftar Hadir Siswa (Absensi Kelas)',
              'Daftar Hadir Guru / Pegawai'
            ])}
            ${ui.field('topic', 'Nama Kegiatan / Kelas *', '', { required: true, max: 200, placeholder: 'Contoh: Rapat Wali Murid / Absensi Siswa Kelas 5A' })}
            ${ui.field('subject', 'Kelompok Peserta *', '', { required: true, max: 150, placeholder: 'Contoh: Wali Murid / Peserta Didik / Dewan Guru' })}
            ${ui.field('duration', 'Hari, Tanggal / Bulan', '', { max: 150, placeholder: 'Contoh: Bulan Desember 2026' })}
            ${ui.field('year', 'Tahun Ajaran / Tahun', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Daftar Nama Peserta / Siswa (opsional, 1 nama per baris)', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Kolom Tabel & Jumlah Baris', 'Contoh: Buat tabel siap cetak berisi 20 baris kosong (atau sesuai daftar nama yang ditempel).')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const jenis = params.bentuk_soal || 'Daftar Hadir Rapat / Kegiatan';
        let tableInstruction = `WAJIB sajikan dalam tabel Markdown 5 kolom rapi: | No | Nama Lengkap | Jabatan / Unsur | Instansi / Keterangan | Tanda Tangan |.`;
        let rekapInstruction = `3. C. REKAPITULASI KEHADIRAN — daftar singkat 3 baris kosong siap isi (Jumlah Hadir: ...... orang, Jumlah Tidak Hadir: ...... orang, Total Peserta: ...... orang).`;

        if (/siswa|absensi/i.test(jenis)) {
          tableInstruction = `WAJIB sajikan dalam tabel Markdown 8 kolom rapi siap cetak: | No | NIS | Nama Peserta Didik | L/P | Kehadiran (M1–M4) | S | I | A | (kolom S = Sakit, I = Izin, A = Alfa).`;
          rekapInstruction = `3. C. REKAPITULASI BULANAN — 1 baris keterangan singkat (Total Siswa: ...... · Laki-laki: ...... · Perempuan: ...... · Persentase Kehadiran: ......%).`;
        } else if (/guru|pegawai/i.test(jenis)) {
          tableInstruction = `WAJIB sajikan dalam tabel Markdown 6 kolom rapi siap cetak: | No | Nama & NIP / NIY | Jabatan | Jam Datang | Jam Pulang | Tanda Tangan |.`;
        }

        return `${baseRule}
JENIS DAFTAR HADIR: ${jenis.toUpperCase()}
STRUKTUR WAJIB DAFTAR HADIR:
1. A. IDENTITAS KEGIATAN — daftar singkat (Instansi, Nama Kegiatan / Kelas, Kelompok Peserta, Hari / Tanggal, Tahun Ajaran).
2. B. TABEL DAFTAR HADIR — ${tableInstruction} Jika pengguna menyertakan daftar nama di kolom Rincian Data, masukkan seluruh nama tersebut secara akurat tanpa menambah/mengurangi; jika tidak ada daftar nama, buat 20 baris kosong bernomor 1 sampai 20 siap cetak (JANGAN mengarang nama fiktif).
${rekapInstruction}
4. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 4. Notulen Rapat
     * ---------------------------------------------------------------------- */
    notulen_rapat: {
      title: 'Notulen Rapat',
      description: 'Berita acara resmi hasil rapat lengkap dengan susunan acara & matriks tindak lanjut.',
      tokenCost: 500,
      isAdminDoc: true,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      rightSignerLabel: 'Notulis / Sekretaris',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        topic: 'Agenda / Judul Rapat',
        subject: 'Pemimpin & Peserta Rapat',
        duration: 'Hari, Tanggal, Waktu & Tempat',
        year: 'Nomor / Periode Rapat'
      },
      referenceExample: [
        'Susunan Acara: Pembukaan, Sambutan Kepala Sekolah, Pembahasan Utama, Tanya Jawab, Penutup.',
        'Poin Diskusi:\n1. Persiapan jadwal ujian\n2. Pembagian panitia dan pengawas',
        'Keputusan Final: Ujian dimulai tanggal 7 Desember 2026.'
      ],
      buildForm(ui) {
        return {
          grid: `
            <input type="hidden" name="level" value="Administrasi Sekolah">
            ${ui.field('topic', 'Agenda / Judul Rapat *', '', { required: true, max: 200, placeholder: 'Contoh: Rapat Persiapan Asesmen Sumatif Akhir Semester' })}
            ${ui.field('subject', 'Pemimpin & Peserta Rapat *', '', { required: true, max: 180, placeholder: 'Contoh: Kepala Sekolah dan Dewan Guru' })}
            ${ui.field('duration', 'Hari, Tanggal, Waktu & Tempat', '', { max: 180, placeholder: 'Contoh: Rabu, 25 Nov 2026 · 10.00 WIB di Ruang Guru' })}
            ${ui.field('year', 'Nomor / Periode Rapat (opsional)', '', { max: 60, placeholder: 'Contoh: Rapat Rutin Bulan November 2026' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Poin Pembahasan, Tanya Jawab & Keputusan Rapat', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Tambahan', 'Contoh: Sajikan kesimpulan dalam tabel rencana tindak lanjut lengkap dengan penanggung jawab.')}
          `
        };
      },
      buildPrompt({ baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB NOTULEN RAPAT RESMI:
1. A. IDENTITAS RAPAT — tulis sebagai daftar singkat (Agenda Rapat, Hari / Tanggal / Waktu / Tempat, Pemimpin Rapat, Peserta Rapat, Nomor / Periode).
2. B. SUSUNAN ACARA — poin bernomor runtut (Pembukaan, Sambutan, Pembahasan Inti, Tanya Jawab, Kesimpulan, Penutup).
3. C. JALANNYA RAPAT DAN POKOK PEMBAHASAN — uraikan secara formal, objektif, dan terstruktur berdasarkan poin diskusi pengguna.
4. D. KEPUTUSAN RAPAT DAN RENCANA TINDAK LANJUT — WAJIB sajikan dalam tabel Markdown dengan kolom: | No | Keputusan / Program Kerja | Penanggung Jawab | Target Waktu | Keterangan |.
5. E. PENUTUP — 1 paragraf singkat penutupan rapat.
6. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 5. Surat Tugas
     * ---------------------------------------------------------------------- */
    surat_tugas: {
      title: 'Surat Tugas',
      description: 'Surat mandat dinas resmi (diklat, lomba, rapat luar) bertanda tangan Kepala Sekolah.',
      tokenCost: 500,
      isAdminDoc: true,
      headerMode: 'official_letter',
      signatureMode: 'principal_only',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        topic: 'Tujuan / Nama Penugasan',
        subject: 'Nama & Jabatan yang Ditugaskan',
        year: 'Nomor Surat',
        duration: 'Hari, Tanggal & Tempat Pelaksanaan'
      },
      referenceExample: [
        'Dasar Surat: Undangan Dinas Pendidikan No. 420/112/2026.',
        'Daftar Pegawai/Guru:\n1. Nama Lengkap, NIP/NIY, Jabatan\n2. Nama Lengkap, NIP/NIY, Jabatan',
        'Keterangan: Wajib melaporkan hasil kegiatan secara tertulis kepada Kepala Sekolah.'
      ],
      buildForm(ui) {
        return {
          grid: `
            <input type="hidden" name="level" value="Administrasi Sekolah">
            ${ui.field('topic', 'Tujuan / Nama Penugasan *', '', { required: true, max: 200, placeholder: 'Contoh: Mengikuti Pelatihan Kurikulum Merdeka' })}
            ${ui.field('subject', 'Nama & Jabatan yang Ditugaskan *', '', { required: true, max: 180, placeholder: 'Contoh: Arom Kobama. (Guru Kelas 5)' })}
            ${ui.field('year', 'Nomor Surat (opsional)', '', { max: 60, placeholder: 'Contoh: 421/015/SD/XI/2026' })}
            ${ui.field('doc_date', 'Tanggal Surat (opsional)', '', { type: 'date' })}
            ${ui.field('duration', 'Hari, Tanggal & Tempat Pelaksanaan', '', { max: 180, placeholder: 'Contoh: Senin, 2 Des 2026 di Aula Dinas Pendidikan', full: true })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Dasar Surat & Daftar Peserta Tugas (jika lebih dari satu)', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Catatan Tambahan / Tembusan', 'Contoh: Sertakan bagian Dasar, rincian pelaksanaan, dan tembusan kepada pengawas sekolah.')}
          `
        };
      },
      buildPrompt({ params, baseRule, principalSignRule }) {
        return `${baseRule}
STRUKTUR WAJIB SURAT TUGAS (TATA NASKAH DINAS INDONESIA):
1. Judul surat persis di baris atas: **SURAT TUGAS** diikuti baris berikutnya: Nomor: ${params.year || '....../....../....../2026'}.
2. Bagian Dasar / Konsideran (Menimbang / Dasar) yang singkat dan relevan dengan tujuan penugasan.
3. Baris pembuka: "Yang bertanda tangan di bawah ini Kepala ${params.school || 'Sekolah'}, dengan ini menugaskan kepada:"
4. Identitas penerima tugas: jika hanya 1 orang, sajikan rapi dalam daftar singkat (Nama, NIP / NIY, Jabatan, Unit Kerja); jika lebih dari 1 orang, WAJIB sajikan dalam tabel Markdown dengan kolom: | No | Nama | NIP / NIY | Jabatan |.
5. Rincian Pelaksanaan Tugas (Untuk / Kegiatan, Hari / Tanggal, Waktu, Tempat).
6. Kalimat penutup resmi (kewajiban melaporkan hasil pelaksanaan tugas kepada Kepala Sekolah dan ucapan terima kasih).
7. ${principalSignRule}
8. Tembusan (jika diminta di catatan khusus, letakkan paling bawah setelah baris "Kepala Sekolah," diawali baris "Tembusan:").`;
      }
    },

    /* ----------------------------------------------------------------------
     * 6. Surat Pemberitahuan
     * ---------------------------------------------------------------------- */
    surat_pemberitahuan: {
      title: 'Surat Pemberitahuan',
      description: 'Surat edaran resmi kepada wali murid atau instansi lengkap dengan opsi lembar konfirmasi.',
      tokenCost: 500,
      isAdminDoc: true,
      headerMode: 'official_letter',
      signatureMode: 'principal_only',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        topic: 'Perihal / Hal Surat',
        subject: 'Tujuan Surat (Kepada Yth.)',
        year: 'Nomor Surat',
        duration: 'Hari, Tanggal, Waktu & Tempat'
      },
      referenceExample: [
        'Isi Pokok: Menginformasikan jadwal pengambilan rapor Semester Ganjil dan libur akhir semester.',
        'Persyaratan: Orang tua/wali hadir tepat waktu membawa buku penghubung.',
        'Kontak Narahubung: Wali Kelas masing-masing.'
      ],
      buildForm(ui) {
        return {
          grid: `
            <input type="hidden" name="level" value="Administrasi Sekolah">
            ${ui.field('topic', 'Perihal / Hal Surat *', '', { required: true, max: 200, placeholder: 'Contoh: Pemberitahuan Pengambilan Rapor Semester Ganjil' })}
            ${ui.field('subject', 'Tujuan Surat (Kepada Yth.) *', '', { required: true, max: 180, placeholder: 'Contoh: Bapak/Ibu Wali Murid Kelas 1–6' })}
            ${ui.field('year', 'Nomor Surat (opsional)', '', { max: 60, placeholder: 'Contoh: 421/022/SD/XII/2026' })}
            ${ui.field('doc_date', 'Tanggal Surat (opsional)', '', { type: 'date' })}
            ${ui.field('duration', 'Hari, Tanggal, Waktu & Tempat Acara', '', { max: 180, placeholder: 'Contoh: Sabtu, 19 Des 2026 · 08.00 WIB di Ruang Kelas', full: true })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Isi Pokok Pemberitahuan / Rincian Informasi', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Catatan Tambahan / Format Khusus', 'Contoh: Gunakan bahasa santun dan sertakan potongan lembar konfirmasi kehadiran di bawah surat.')}
          `
        };
      },
      buildPrompt({ params, baseRule, principalSignRule }) {
        return `${baseRule}
STRUKTUR WAJIB SURAT PEMBERITAHUAN RESMI:
1. Blok Kepala Surat — tuliskan persis 3 baris TANPA tanda bullet (- atau *) di depannya:
Nomor : ${params.year || '....../....../....../2026'}
Lampiran : -
Hal : ${params.topic || '-'}
2. Alamat Tujuan (tanpa bullet):
Yth. ${params.subject || 'Bapak/Ibu Orang Tua / Wali Murid'}
di Tempat
3. Salam Pembuka ("Dengan hormat,"), paragraf pengantar singkat, dan rincian jadwal/pelaksanaan (Hari / Tanggal, Waktu, Tempat, Acara / Keperluan) jika relevan.
4. Paragraf isi pemberitahuan yang santun, tegas, jelas, dan mudah dipahami, disertai poin persyaratan/catatan penting jika ada.
5. Paragraf penutup dan ucapan terima kasih atas perhatian serta kerja samanya.
6. ${principalSignRule}
7. Jika pengguna meminta potongan lembar konfirmasi kehadiran di catatan khusus, tambahkan di paling bawah setelah baris "Kepala Sekolah," dengan judul "LEMBAR KONFIRMASI KEHADIRAN" berisi isian singkat titik-titik siap potong.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 7. Tata Tertib
     * ---------------------------------------------------------------------- */
    tata_tertib: {
      title: 'Tata Tertib',
      description: 'Aturan sekolah, kelas, atau laboratorium berbasis disiplin positif & tahapan pembinaan.',
      tokenCost: 500,
      isAdminDoc: true,
      headerMode: 'official_doc',
      signatureMode: 'principal_only',
      pageOrientation: 'portrait',
      allowSvg: false,
      labels: {
        topic: 'Judul Tata Tertib',
        subject: 'Berlaku Untuk (Sasaran)',
        year: 'Tahun Ajaran',
        duration: 'Ruang Lingkup / Lokasi'
      },
      referenceExample: [
        'Ruang Lingkup: Kehadiran, seragam, kerapian, sopan santun, penggunaan gawai, dan kebersihan kelas.',
        'Ketentuan: Cantumkan bagian Hak, Kewajiban, Larangan, dan Tahapan Pembinaan/Sanksi.'
      ],
      buildForm(ui) {
        return {
          grid: `
            <input type="hidden" name="level" value="Administrasi Sekolah">
            ${ui.field('topic', 'Judul Tata Tertib *', '', { required: true, max: 200, placeholder: 'Contoh: Tata Tertib Peserta Didik & Lingkungan Sekolah' })}
            ${ui.field('subject', 'Berlaku Untuk (Sasaran) *', '', { required: true, max: 150, placeholder: 'Contoh: Seluruh Siswa / Pengunjung Perpustakaan' })}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
            ${ui.field('duration', 'Ruang Lingkup / Lokasi', '', { max: 150, placeholder: 'Contoh: Lingkungan Sekolah / Ruang Kelas / Laboratorium' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Poin Aturan Utama (Hak, Kewajiban, Larangan, Sanksi)', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Gaya Bahasa & Format', 'Contoh: Gunakan pendekatan disiplin positif yang tegas namun mendidik, susun per bagian/pasal.')}
          `
        };
      },
      buildPrompt({ baseRule, principalSignRule }) {
        return `${baseRule}
STRUKTUR WAJIB TATA TERTIB RESMI:
1. A. IDENTITAS PERATURAN — daftar singkat (Instansi, Sasaran, Ruang Lingkup / Lokasi, Tahun Ajaran).
2. B. KETENTUAN UMUM DAN HAK — poin bernomor mengenai tujuan tata tertib serta hak yang dijamin.
3. C. KEWAJIBAN — poin bernomor konkret (kehadiran, kerapian/seragam, etika sopan santun, menjaga kebersihan dan fasilitas).
4. D. LARANGAN — poin bernomor yang jelas dan tegas.
5. E. TAHAPAN PEMBINAAN DAN TINDAK LANJUT — WAJIB sajikan dalam tabel Markdown dengan kolom: | No | Kategori Pelanggaran | Contoh Perilaku | Bentuk Pembinaan / Tindak Lanjut | menggunakan pendekatan disiplin positif yang mendidik.
6. F. PENUTUP — ketentuan pemberlakuan tata tertib.
7. ${principalSignRule}`;
      }
    }
  }
};