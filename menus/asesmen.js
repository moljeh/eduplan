/**
 * ============================================================================
 * KATEGORI 3: ASESMEN (8 Sub-Menu)
 * Sub-menu: Bank Soal, Kisi-Kisi, Asesmen Diagnostik, Asesmen Formatif,
 *           Asesmen Sumatif, Rubrik Penilaian, Lembar Observasi, Jurnal Sikap
 * ============================================================================
 */

const DIFFICULTY_OPTIONS = [
  { value: 'Sangat Mudah / PAUD-TK (Bermain & Mengenal Dasar)', text: 'Sangat Mudah (PAUD / TK)' },
  { value: 'Dasar / Mudah (C1–C2)', text: 'Dasar / Mudah (C1–C2)' },
  { value: 'Seimbang (30% Mudah · 50% Sedang · 20% HOTS)', text: 'Seimbang (Mudah–HOTS)' },
  { value: 'Kontekstual Literasi & Numerasi', text: 'Literasi & Numerasi' },
  { value: 'Dominan HOTS / Penalaran (C4–C6)', text: 'Dominan HOTS (C4–C6)' }
];

const BENTUK_SOAL_OPTIONS = [
  'Pilihan Ganda',
  'Uraian',
  'Isian Singkat',
  'Menjodohkan',
  'Campuran',
  'Praktik / Lisan & Observasi (PAUD/TK)'
];

function campuranBreakdownBox() {
  return `
    <div id="campuranBreakdownBox" class="campuran-box" style="display:none;">
      <div class="campuran-header">
        <span class="campuran-title">Rincian Jumlah Soal Campuran</span>
        <span id="campuranTotalBadge" class="campuran-badge">Total: 0 soal</span>
      </div>
      <div class="campuran-grid">
        <div class="campuran-field">
          <label>Pilihan Ganda</label>
          <input type="number" name="campuran_pg" min="0" max="100" placeholder="0" class="campuran-count-input">
        </div>
        <div class="campuran-field">
          <label>Menjodohkan</label>
          <input type="number" name="campuran_match" min="0" max="100" placeholder="0" class="campuran-count-input">
        </div>
        <div class="campuran-field">
          <label>Isian Singkat</label>
          <input type="number" name="campuran_isian" min="0" max="100" placeholder="0" class="campuran-count-input">
        </div>
        <div class="campuran-field">
          <label>Uraian</label>
          <input type="number" name="campuran_uraian" min="0" max="100" placeholder="0" class="campuran-count-input">
        </div>
      </div>
    </div>
  `;
}

function isPaudTkLevel(level) {
  return /\b(paud|tk|ra|kb|taman\s*kanak|kelompok\s*bermain)\b/i.test(String(level || ''));
}

function isPaudPraktikMode(bentukSoal) {
  return /praktik\s*\/\s*lisan/i.test(String(bentukSoal || ''));
}

function kunciJawabanTitle(subject) {
  const clean = String(subject || '').trim().toUpperCase();
  return clean ? `KUNCI JAWABAN ${clean}` : 'KUNCI JAWABAN';
}

function extractCampuranBreakdown(jumlahSoal, extraText = '', params = {}) {
  const cPg = parseInt(params.campuran_pg, 10);
  const cMatch = parseInt(params.campuran_match, 10);
  const cIsian = parseInt(params.campuran_isian, 10);
  const cUraian = parseInt(params.campuran_uraian, 10);

  const hasFormInputs = [cPg, cMatch, cIsian, cUraian].some((n) => Number.isFinite(n) && n > 0);
  if (hasFormInputs) {
    const pg = Number.isFinite(cPg) && cPg > 0 ? cPg : 0;
    const match = Number.isFinite(cMatch) && cMatch > 0 ? cMatch : 0;
    const isian = Number.isFinite(cIsian) && cIsian > 0 ? cIsian : 0;
    const uraian = Number.isFinite(cUraian) && cUraian > 0 ? cUraian : 0;
    return {
      hasExplicit: true,
      pg,
      match,
      isian,
      uraian,
      total: pg + match + isian + uraian
    };
  }

  const text = String(extraText || '');
  const pick = (patterns) => {
    for (const re of patterns) {
      const m = text.match(re);
      if (m && m[1]) return parseInt(m[1], 10);
    }
    return null;
  };

  const pg = pick([
    /(\d+)\s*(?:soal\s*)?(?:pilihan\s*ganda|pg\b)/i,
    /(?:pilihan\s*ganda|pg\b)\s*[:=]?\s*(\d+)/i
  ]);
  const match = pick([
    /(\d+)\s*(?:soal\s*)?menjodohkan/i,
    /menjodohkan\s*[:=]?\s*(\d+)/i
  ]);
  const isian = pick([
    /(\d+)\s*(?:soal\s*)?(?:isian\s*singkat|isian\b)/i,
    /(?:isian\s*singkat|isian\b)\s*[:=]?\s*(\d+)/i
  ]);
  const uraian = pick([
    /(\d+)\s*(?:soal\s*)?(?:uraian|esai|essay)/i,
    /(?:uraian|esai|essay)\s*[:=]?\s*(\d+)/i
  ]);

  if ([pg, match, isian, uraian].some((n) => Number.isFinite(n) && n > 0)) {
    const tPg = pg || 0;
    const tMatch = match || 0;
    const tIsian = isian || 0;
    const tUraian = uraian || 0;
    return {
      hasExplicit: true,
      pg: tPg,
      match: tMatch,
      isian: tIsian,
      uraian: tUraian,
      total: tPg + tMatch + tIsian + tUraian
    };
  }

  const total = parseInt(jumlahSoal, 10);
  return {
    hasExplicit: false,
    total: Number.isFinite(total) && total > 0 ? total : null
  };
}

function buildPaudSubjectRule(subject) {
  const s = String(subject || '').toLowerCase();
  if (/agama|pai|mengaji|hijaiyah|doa|surah|iqro|attanzil|budi\s*pekerti/i.test(s)) {
    return `- Fokus mapel Agama / Mengaji PAUD / TK / RA: gunakan materi yang akrab dan mudah dipahami anak usia 4–6 tahun seperti pengenalan huruf hijaiyah dasar (ا، ب، ت، ث، ج، ح، خ), hafalan doa harian (sebelum/sesudah makan, sebelum/sesudah tidur), hafalan surah pendek (Al-Fatihah, Al-Ikhlas, Al-Falaq, An-Nas), membaca jilid/iqro/attanzil sesuai tahap anak, serta rukun Islam, rukun iman, dan adab sehari-hari.
- Susun bahasa soal dengan jelas, sopan, dan ramah anak (hindari istilah rumit atau harakat yang membingungkan di tahap awal).`;
  }
  if (/matematika|berhitung|angka|numerasi/i.test(s)) {
    return '- Fokus mapel Matematika / Berhitung TK: gunakan angka 1–10 (maksimal 20 jika diminta), hitung jumlah benda/bentuk sederhana, penjumlahan/pengurangan dasar, dan mengenal bentuk/warna dengan bahasa yang jelas dan mudah dipahami anak.';
  }
  if (/bahasa|literasi|baca|huruf|keaksaraan/i.test(s)) {
    return '- Fokus mapel Bahasa / Keaksaraan TK: gunakan huruf vokal (a, i, u, e, o) dan huruf A–Z dasar, mencocokkan huruf atau kata benda sederhana (1–2 kata), menyebut nama benda sekitar, serta tanya jawab lisan singkat yang jelas.';
  }
  if (/seni|motorik|menggambar|mewarnai/i.test(s)) {
    return '- Fokus mapel Seni & Motorik TK: fokuskan pada kegiatan yang jelas dan terarah seperti menarik garis, mewarnai, menebalkan pola/huruf/angka, serta kerapian hasil karya anak.';
  }
  return '- Fokus mapel / tema TK: gunakan bahasa yang jelas, ramah anak usia 4–6 tahun, dan mudah dibacakan oleh guru untuk mengenalkan konsep dasar sehari-hari (huruf, angka, warna, bentuk, dan kebiasaan baik).';
}

function buildDifficultyRule(tingkatKesulitan, level, subject = '') {
  if (isPaudTkLevel(level)) {
    return `ATURAN MUTLAK JENJANG PAUD / TK / RA (USIA 4–6 TAHUN — BERGAMBAR & RAMAH ANAK BELUM LANCAR BACA-TULIS):
- DILARANG KERAS membuat soal sulit, berbelit, soal HOTS (C4–C6), soal cerita panjang, penalaran abstrak, teka-teki rumit, atau hitungan di atas 10 (kecuali diminta langsung di instruksi khusus).
- Ingat bahwa anak TK belum lancar membaca dan menulis: buat soal yang dibacakan guru secara lisan, sertakan ilustrasi <svg> sederhana pada SETIAP butir soal, dan rancang respon anak cukup dengan menunjuk/menyebut lisan, melingkari/mewarnai, menarik garis, atau menulis 1 angka/huruf/tanda saja (JANGAN menyuruh anak menulis kalimat atau kata panjang).
- Batasi jumlah butir pada lembar kerja TK maksimal 4–6 butir agar luas, jelas, dan tidak melelahkan.
- Gunakan kalimat super singkat (maksimal 5–7 kata) dengan kosakata sehari-hari yang jelas.
${buildPaudSubjectRule(subject)}`;
  }

  const chosen = tingkatKesulitan || 'Seimbang (30% Mudah · 50% Sedang · 20% HOTS)';
  if (/kelas\s*[12]\b|fase\s*a\b/i.test(String(level || '')) && /seimbang|hots/i.test(chosen)) {
    return `PROPORSI TINGKAT KESULITAN (DISESUAIKAN KELAS 1–2 SD / FASE A): ${chosen} — tetap jaga seluruh soal konkret, pendek, dan mudah dipahami anak usia 6–8 tahun; penalaran maksimal berupa penerapan sehari-hari yang sederhana, hindari soal berbelit.`;
  }

  return `PROPORSI TINGKAT KESULITAN / FOKUS SOAL: ${chosen} — pastikan komposisi soal, stimulus bacaan/kasus, dan variasi level kognitif mengikuti fokus ini secara konsisten.`;
}

function isianPrompt(isStudentSheet, isPaud = false) {
  if (isPaud) {
    return 'buat pertanyaan super pendek (4–7 kata) yang dibacakan guru, dengan jawaban singkat berupa 1 angka (1–10), 1 huruf, atau 1 kata pendek, akhiri dengan titik-titik pendek ("............."), dan WAJIB sertakan 1 ilustrasi <svg width="420" height="80" viewBox="0 0 420 80" style="max-width:100%;height:auto;display:block;margin:6px 0;"> yang rapi dan jelas (menggunakan <rect>, <circle>, <ellipse>, <polygon>, <line> dengan koordinat terpisah agar tidak saling bertumpuk).';
  }
  return isStudentSheet
    ? 'akhiri setiap pernyataan/pertanyaan dengan titik-titik isian yang rapi ("...........................") agar siap ditulis tangan siswa.'
    : 'gunakan titik-titik ("...........") untuk menandai bagian yang harus diisi peserta didik.';
}

function buildBentukSoalInstruction(bentukSoal, opsiPG, isStudentSheet = true, isPaud = false, extraContext = {}) {
  const bentuk = bentukSoal || 'Pilihan Ganda';

  if (isPaudPraktikMode(bentuk)) {
    return `STRUKTUR BENTUK UJIAN (PRAKTIK / LISAN & OBSERVASI PAUD / TK / RA):
- DILARANG membuat soal tertulis pilihan ganda (A, B, C, D) atau uraian panjang seperti anak SD.
- Susun penilaian berbasis ujian praktik, tanya jawab lisan, pengamatan, dan kegiatan sederhana yang jelas dan menyenangkan bagi anak usia 4–6 tahun.
- Sajikan bagian "1. MATERI UJIAN / ASPEK YANG DIUJI" dalam bentuk tabel Markdown utuh 7 kolom:
| No | Bidang / Aspek yang Diuji | Bentuk Ujian / Praktik | BB | MB | BSH | SB |
| --- | --- | --- | --- | --- | --- | --- |
(isi sesuai jumlah butir/aspek yang diminta, misalnya mengenal huruf hijaiyah/doa/surah pendek/rukun Islam jika agama, atau mengenal huruf/angka, warna & bentuk, praktik motorik menulis/menggambar/mewarnai, serta akhlak & kemandirian; biarkan kolom BB, MB, BSH, SB kosong agar guru tinggal memberi tanda centang ✓ saat menguji anak).
- Di bawah tabel, buat bagian "2. CONTOH PELAKSANAAN UJIAN (PANDUAN GURU)" berisi contoh skenario/kalimat tanya jawab lisan dan langkah praktik singkat per bidang agar guru langsung mudah mempraktikkannya bersama anak.`;
  }

  const pgRule = isPaud
    ? `Untuk Pilihan Ganda, gunakan kalimat pertanyaan super singkat (maksimal 5–7 kata) yang dibacakan guru, sertakan 1 ilustrasi <svg width="420" height="72" viewBox="0 0 420 72" style="max-width:100%;height:auto;display:block;margin:6px 0;"> sederhana per soal, dan tuliskan tepat 3 pilihan jawaban ${opsiPG} pada baris terpisah; setiap pilihan WAJIB hanya 1–2 kata atau 1 angka/huruf yang sangat mudah dilingkari anak TK (contoh: "A. Merah", "B. Biru", "C. Kuning").`
    : `Untuk Pilihan Ganda, tuliskan setiap opsi ${opsiPG} pada baris terpisah.`;
  const uraianSpaceRule = isPaud
    ? ` Susun pertanyaan lisan super sederhana yang bisa dijawab anak usia 4–6 tahun dengan menunjuk gambar atau menjawab lisan singkat (1–2 kata/angka), sertakan 1 ilustrasi <svg width="420" height="72" viewBox="0 0 420 72" style="max-width:100%;height:auto;display:block;margin:6px 0;"> sederhana per soal, dan${isStudentSheet ? ' sediakan 1 baris titik-titik pendek ("Catatan guru / jawaban: .........................").' : ''}`
    : (isStudentSheet
        ? ` Di bawah setiap soal Uraian, sediakan 2 baris ruang tulis tangan: baris pertama "Jawaban: ........................................................................" dan baris kedua cukup titik-titik saja "...................................................................................." (JANGAN mengulang kata "Jawaban:" di baris kedua).`
        : '');
  const isianSpaceRule = isianPrompt(isStudentSheet, isPaud);
  const matchRule = isPaud
    ? `Buat 4–5 pasangan saja agar halaman tetap luas, jelas, dan nyaman untuk anak TK (kecuali jumlah diminta lebih sedikit). Setiap baris pasangan WAJIB memakai format "[Nomor]. [Kiri] <==> [Kanan]" dengan isi sangat singkat (1–2 kata atau 1 huruf/angka/hijaiyah, misalnya: "Bentuk lingkaran <==> 1" atau "Huruf A <==> Apel" atau "Huruf ا <==> Huruf ب"). Di sisi kanan JANGAN memakai awalan huruf pilihan seperti "a. ", "b. ", atau "c. " — langsung tulis isi pasangannya saja. WAJIB MENGACAK urutan di sisi kanan agar tidak sejajar lurus dengan sisi kiri, dan JANGAN menulis kalimat "Petunjuk: Tariklah garis..." lagi jika di atas sudah ada petunjuk pengerjaan. Sertakan juga 1 ilustrasi <svg width="420" height="80" viewBox="0 0 420 80" style="max-width:100%;height:auto;display:block;margin:6px 0;"> sederhana di atas daftar pasangan agar anak langsung mendapat gambaran visual.`
    : `SETIAP baris pasangan WAJIB memakai format: "[Nomor]. [Pernyataan Kiri] <==> a. [Jawaban Kanan]" dengan urutan kanan diacak. JANGAN ada satu pun baris menjodohkan yang melewatkan simbol <==> atau menulis huruf pilihan di luar format tersebut agar seluruh baris menjodohkan tercetak seragam.`;

  if (bentuk === 'Campuran') {
    const breakdown = extractCampuranBreakdown(
      extraContext.jumlahSoal,
      `${extraContext.instructions || ''} ${extraContext.reference || ''}`,
      extraContext.params || {}
    );

    let countGuide = '- Bagi seluruh soal secara proporsional sesuai jumlah soal menjadi 4 bagian: BAGIAN A: PILIHAN GANDA, BAGIAN B: MENJODOHKAN, BAGIAN C: ISIAN SINGKAT, dan BAGIAN D: URAIAN.';
    if (breakdown.hasExplicit) {
      const startA = 1;
      const endA = breakdown.pg;
      const startB = endA + 1;
      const endB = endA + breakdown.match;
      const startC = endB + 1;
      const endC = endB + breakdown.isian;
      const startD = endC + 1;
      const endD = endC + breakdown.uraian;

      const lines = [];
      if (breakdown.pg > 0) lines.push(`BAGIAN A: PILIHAN GANDA = tepat ${breakdown.pg} soal (nomor ${startA} s.d. ${endA})`);
      if (breakdown.match > 0) lines.push(`BAGIAN B: MENJODOHKAN = tepat ${breakdown.match} soal (nomor ${startB} s.d. ${endB})`);
      if (breakdown.isian > 0) lines.push(`BAGIAN C: ISIAN SINGKAT = tepat ${breakdown.isian} soal (nomor ${startC} s.d. ${endC})`);
      if (breakdown.uraian > 0) lines.push(`BAGIAN D: URAIAN = tepat ${breakdown.uraian} soal (nomor ${startD} s.d. ${endD})`);

      countGuide = `- JUMLAH PER BAGIAN WAJIB TEPAT SESUAI RINCIAN BERIKUT (TOTAL ${endD} SOAL):
  * ${lines.join('\n  * ')}
- JANGAN menambah atau mengurangi jumlah soal pada tiap bagian di atas.`;
    } else if (breakdown.total) {
      countGuide = `- Bagi tepat ${breakdown.total} soal secara proporsional ke dalam 4 bagian: BAGIAN A: PILIHAN GANDA, BAGIAN B: MENJODOHKAN, BAGIAN C: ISIAN SINGKAT, dan BAGIAN D: URAIAN (total seluruh butir harus sama dengan ${breakdown.total}).`;
    }

    return `STRUKTUR BENTUK SOAL (CAMPURAN — PENOMORAN WAJIB BERURUTAN TERUS DARI AWAL SAMPAI AKHIR):
- ATURAN UTAMA PENOMORAN: Jangan mengulang nomor dari 1 di tiap bagian. Nomor soal WAJIB berlanjut terus berurutan dari BAGIAN A sampai BAGIAN D untuk semua kelas dan semua mata pelajaran.
${countGuide}
- ${pgRule}
- Khusus BAGIAN B (Menjodohkan), tuliskan petunjuk persis: "Petunjuk: Tariklah garis untuk memasangkan pernyataan di sebelah kiri dengan jawaban yang tepat di sebelah kanan!" (JANGAN menyebut simbol <==> di dalam teks petunjuk). Gunakan nomor urut yang melanjutkan nomor soal sebelumnya, dan ${matchRule}
- Untuk BAGIAN C (Isian Singkat), lanjutkan nomor urut soal dari bagian sebelumnya, lalu ${isianSpaceRule}
- Untuk BAGIAN D (Uraian), lanjutkan nomor urut soal dari bagian sebelumnya, susun pertanyaan bernomor urut.${uraianSpaceRule}
- Pastikan nomor pada bagian KUNCI JAWABAN juga memakai nomor urut soal yang sama persis dengan daftar soal di atas (dari nomor 1 sampai nomor soal terakhir).`;
  }
  if (bentuk === 'Menjodohkan') {
    return `STRUKTUR BENTUK SOAL (MENJODOHKAN):
- Buat SELURUH soal dalam bentuk menjodohkan (tarik garis). JANGAN membuat bagian Pilihan Ganda.
- Tuliskan petunjuk persis: "Petunjuk: Tariklah garis untuk memasangkan pernyataan di sebelah kiri dengan jawaban yang tepat di sebelah kanan!" (JANGAN menyebut simbol <==> di dalam teks petunjuk).
- ${matchRule}`;
  }
  if (bentuk === 'Pilihan Ganda') {
    return `STRUKTUR BENTUK SOAL (PILIHAN GANDA):
- Buat SELURUH soal dalam bentuk Pilihan Ganda bernomor urut.
- ${pgRule}`;
  }
  if (bentuk === 'Isian Singkat') {
    return `STRUKTUR BENTUK SOAL (ISIAN SINGKAT):
- Buat SELURUH soal dalam bentuk Isian Singkat bernomor urut. JANGAN membuat bagian Pilihan Ganda.
- ${isianSpaceRule}`;
  }
  if (bentuk === 'Uraian') {
    return `STRUKTUR BENTUK SOAL (URAIAN):
- Buat SELURUH soal dalam bentuk Uraian bernomor urut. JANGAN membuat bagian Pilihan Ganda.${uraianSpaceRule}`;
  }
  return `STRUKTUR BENTUK SOAL (${bentuk.toUpperCase()}):
- Buat SELURUH soal dalam bentuk ${bentuk} bernomor urut. JANGAN membuat bagian Pilihan Ganda.`;
}

const PENSKORAN_BLOCK = `PEDOMAN PENSKORAN DAN CARA PENILAIAN (wajib diletakkan tepat di bawah bagian KUNCI JAWABAN):
1. Tulis baris "1. Tabel Rincian Skor", lalu tepat di bawahnya WAJIB sajikan tabel Markdown utuh (DILARANG memakai tanda bullet - atau * di depan baris tabel) dengan format persis:
| Jenis Soal | Jumlah Soal | Skor per Soal | Skor Maksimal |
| --- | --- | --- | --- |
(isi tiap jenis soal yang digunakan, lalu akhiri dengan baris: | **Total Skor Maksimal** | ... | - | **...** |). Jika ada soal Uraian, tuliskan 1–2 kalimat singkat kriteria penskoran uraian di bawah tabel.
2. Tulis baris "2. Rumus Penilaian", lalu tuliskan: Nilai Akhir = (Total Skor Diperoleh ÷ Total Skor Maksimal) × 100.
3. Tulis baris "3. Contoh Perhitungan", berisi 1 contoh perhitungan singkat agar guru langsung paham.
4. Tulis baris "4. Kategori Predikat Nilai", lalu tepat di bawahnya WAJIB sajikan tabel Markdown utuh (DILARANG memakai tanda bullet) dengan kolom: | Rentang Nilai | Predikat | (90–100 Sangat Baik, 75–89 Baik, 60–74 Cukup, < 60 Perlu Bimbingan).`;

const PAUD_PRAKTIK_PENILAIAN_BLOCK = `PEDOMAN PENILAIAN PERKEMBANGAN ANAK (PAUD / TK / RA):
Sajikan tabel Markdown utuh penjelasan kategori penilaian berikut:
| Kode | Kategori Perkembangan | Deskripsi Singkat |
| --- | --- | --- |
| BB | Belum Berkembang | Anak masih memerlukan bimbingan penuh atau dicontohkan guru secara langsung. |
| MB | Mulai Berkembang | Anak mulai mampu melakukan/menjawab dengan sedikit bantuan atau dorongan guru. |
| BSH | Berkembang Sesuai Harapan | Anak mampu melakukan/menjawab secara mandiri dan tepat sesuai usianya. |
| SB | Berkembang Sangat Baik | Anak mampu melakukan/menjawab dengan sangat lancar, percaya diri, bahkan dapat membantu temannya. |`;

function buildStudentExamForm(ui, { countPlaceholder = 'Contoh: 10', showDifficulty = true } = {}) {
  return {
    grid: `
      ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Agama / Matematika / PAUD' })}
      ${ui.levelSelectBlock()}
      ${ui.field('topic', 'Materi / Bab / Lingkup Ujian *', '', { required: true, max: 200, placeholder: 'Contoh: Huruf Hijaiyah / Pecahan' })}
      ${ui.field('jumlah_soal', 'Jumlah Soal / Aspek', '', { type: 'number', max: 100, placeholder: countPlaceholder })}
      ${ui.selectField('bentuk_soal', 'Bentuk Soal', BENTUK_SOAL_OPTIONS)}
      ${campuranBreakdownBox()}
      ${showDifficulty ? ui.selectField('tingkat_kesulitan', 'Tingkat Kesulitan / Fokus', DIFFICULTY_OPTIONS) : ''}
      ${ui.field('duration', 'Alokasi Waktu Ujian', '', { max: 60, placeholder: 'Contoh: 60 Menit' })}
      ${ui.field('doc_date', 'Hari / Tanggal Ujian (opsional)', '', { type: 'date' })}
    `,
    textareas: `
      ${ui.textarea('reference', 'Indikator Soal / Kisi-kisi / Teks Bacaan / Ayat', ui.refPlaceholder)}
      ${ui.textarea('instructions', 'Instruksi Khusus', 'Contoh: Buat soal kontekstual, sertakan kunci jawaban dan pedoman penskoran.')}
    `
  };
}

export const asesmenCategory = {
  key: 'asesmen',
  title: 'Asesmen',
  icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></svg>`,

  items: {
    /* ----------------------------------------------------------------------
     * 1. Bank Soal (Dokumen Guru)
     * ---------------------------------------------------------------------- */
    bank_soal: {
      title: 'Bank Soal',
      description: 'Kumpulan butir soal arsip guru lengkap dengan pembahasan & pedoman penskoran.',
      tokenCost: 1000,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: {},
      referenceExample: [
        'Indikator Soal:\n1. Peserta didik dapat menghitung luas segitiga (HOTS C4).\n2. Peserta didik dapat menentukan keliling persegi panjang (C3).',
        'Konteks Bacaan: [Tempelkan teks bacaan singkat jika ada]',
        'Kondisi: Fokus pada soal cerita kontekstual yang variatif.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: Agama / Matematika / PAUD' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Lingkup Materi / Bab *', '', { required: true, max: 200, placeholder: 'Contoh: Bab 1–3 / Huruf Hijaiyah' })}
            ${ui.field('jumlah_soal', 'Jumlah Butir Soal / Aspek', '', { type: 'number', max: 100, placeholder: 'Contoh: 15' })}
            ${ui.selectField('bentuk_soal', 'Bentuk Soal', BENTUK_SOAL_OPTIONS)}
            ${campuranBreakdownBox()}
            ${ui.selectField('tingkat_kesulitan', 'Tingkat Kesulitan / Fokus', DIFFICULTY_OPTIONS)}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Indikator Soal / Kisi-kisi / Teks Bacaan / Ayat', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Instruksi Khusus', 'Contoh: Sertakan pembahasan singkat tiap nomor pada bagian kunci jawaban.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule, opsiPG }) {
        const isPaud = isPaudTkLevel(params.level);
        const isPraktik = isPaudPraktikMode(params.bentuk_soal);
        const bentukInstruction = buildBentukSoalInstruction(params.bentuk_soal, opsiPG, false, isPaud, {
          jumlahSoal: params.jumlah_soal,
          instructions: params.instructions,
          reference: params.reference,
          params
        });
        const diffRule = buildDifficultyRule(params.tingkat_kesulitan, params.level, params.subject);

        if (isPraktik) {
          return `${baseRule}
${diffRule}
STRUKTUR WAJIB BANK MATERI UJIAN PRAKTIK / LISAN PAUD / TK / RA:
1. A. IDENTITAS INSTRUMEN — tulis sebagai daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Lingkup Materi, Tahun Ajaran, Jumlah Aspek, Bentuk Ujian: Praktik / Lisan & Observasi).
2. B. DAFTAR MATERI UJIAN & PANDUAN PELAKSANAAN:
${bentukInstruction}
3. C. ${PAUD_PRAKTIK_PENILAIAN_BLOCK}
4. ${signRule}`;
        }

        const kunciTitle = kunciJawabanTitle(params.subject);
        const kunciRule = isPaud && params.bentuk_soal === 'Menjodohkan'
          ? `${kunciTitle} — tuliskan pasangan jawaban yang benar secara ringkas per nomor (contoh: "1. Bentuk lingkaran = 1"), JANGAN mengulang tabel tarik garis.`
          : `${kunciTitle} DAN PEMBAHASAN — tuliskan kunci jawaban lengkap dengan pembahasan singkat tiap nomor.`;

        return `${baseRule}
${diffRule}
STRUKTUR WAJIB BANK SOAL (DOKUMEN GURU):
1. A. IDENTITAS BANK SOAL — tulis sebagai daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Lingkup Materi, Tahun Ajaran, Jumlah Soal, Bentuk Soal).
2. B. DAFTAR BUTIR SOAL — susun seluruh soal bernomor urut sesuai aturan berikut (JANGAN menyisipkan kunci jawaban di bawah tiap butir soal):
${bentukInstruction}
3. ${signRule} (letakkan tepat di akhir B. DAFTAR BUTIR SOAL, sebelum bagian kunci jawaban agar kunci jawaban & penskoran mulai pada halaman baru).
4. ${kunciRule}
5. ${PENSKORAN_BLOCK}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 2. Kisi-Kisi
     * ---------------------------------------------------------------------- */
    kisi_kisi: {
      title: 'Kisi-Kisi',
      description: 'Cetak biru penyusunan soal resmi berisi TP, indikator, level kognitif, & nomor soal.',
      tokenCost: 1000,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: { jumlah: 'Total Nomor Soal' },
      referenceExample: [
        'Tujuan Pembelajaran: Menganalisis sistem pencernaan manusia.',
        'Materi Pokok: Organ pencernaan dan fungsinya.',
        'Sebaran Kognitif: 30% L1 (C1–C2), 50% L2 (C3), 20% L3 (C4–C5).'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran *', '', { required: true, max: 150, placeholder: 'Contoh: IPAS / Agama / Mengaji' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Lingkup Materi / Jenis Ujian *', '', { required: true, max: 200, placeholder: 'Contoh: Kisi-Kisi SAS Ganjil' })}
            ${ui.field('jumlah_soal', 'Total Nomor Soal / Aspek', '', { type: 'number', max: 100, placeholder: 'Contoh: 25' })}
            ${ui.selectField('bentuk_soal', 'Bentuk Soal', BENTUK_SOAL_OPTIONS)}
            ${campuranBreakdownBox()}
            ${ui.selectField('tingkat_kesulitan', 'Sebaran Level Kognitif', DIFFICULTY_OPTIONS)}
            ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Daftar TP / CP & Materi Pokok', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Catatan Khusus Kisi-Kisi', 'Contoh: Pastikan setiap indikator soal memakai kalimat operasional (Disajikan ..., peserta didik mampu ...).')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const isPaud = isPaudTkLevel(params.level);
        const diffRule = buildDifficultyRule(params.tingkat_kesulitan, params.level, params.subject);
        const levelRule = isPaud
          ? 'Khusus jenjang PAUD / TK, gunakan HANYA level dasar yang sangat mudah (Mengenal / C1 dan Menyebutkan atau Memahami Sederhana / C2) dengan bentuk penilaian Praktik / Lisan / Observasi; DILARANG mencantumkan level L3 atau C4–C6 (HOTS).'
          : 'Pastikan total nomor soal persis sesuai permintaan dan sebaran level kognitif (L1/C1–C2, L2/C3, L3/C4–C6) proporsional.';
        return `${baseRule}
${diffRule}
STRUKTUR WAJIB KISI-KISI PENULISAN SOAL:
1. A. IDENTITAS KISI-KISI — daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Jenis Ujian, Tahun Ajaran, Jumlah Soal, Bentuk Soal).
2. B. TABEL KISI-KISI SOAL — WAJIB sajikan dalam tabel Markdown 6 kolom: | No | Tujuan Pembelajaran / Materi | Indikator Soal | Level | Bentuk Soal | No. Soal |. Gunakan rumusan indikator operasional yang jelas. ${levelRule}
3. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 3. Asesmen Diagnostik (Lembar Siswa)
     * ---------------------------------------------------------------------- */
    asesmen_diagnostik: {
      title: 'Asesmen Diagnostik',
      description: 'Pemetaan kesiapan awal (Non-Kognitif & Kognitif) beserta panduan diferensiasi.',
      tokenCost: 500,
      headerMode: 'student_sheet',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: {},
      referenceExample: [
        'Tujuan asesmen: Mengetahui pemahaman dasar siswa tentang operasi hitung campuran sebelum masuk materi Aljabar.',
        'Materi prasyarat: Penjumlahan, pengurangan, perkalian, dan pembagian bilangan bulat.',
        'Konteks siswa: Latar belakang siswa beragam, butuh instrumen yang ramah dan tidak mengintimidasi.'
      ],
      buildForm(ui) {
        return buildStudentExamForm(ui, { countPlaceholder: 'Contoh: 6', showDifficulty: false });
      },
      buildPrompt({ params, baseRule, opsiPG }) {
        const isPaud = isPaudTkLevel(params.level);
        const isPraktik = isPaudPraktikMode(params.bentuk_soal);
        const bentukInstruction = buildBentukSoalInstruction(params.bentuk_soal, opsiPG, true, isPaud, {
          jumlahSoal: params.jumlah_soal,
          instructions: params.instructions,
          reference: params.reference,
          params
        });
        const diffRule = isPaud ? buildDifficultyRule('', params.level, params.subject) : '';

        if (isPraktik) {
          return `${baseRule}
${diffRule}
STRUKTUR WAJIB ASESMEN DIAGNOSTIK PAUD / TK / RA (PRAKTIK / LISAN & OBSERVASI):
- JANGAN menulis ulang judul dan JANGAN menulis kolom biodata siswa karena sistem sudah mencetak kotak biodata otomatis di atas.
- JANGAN menulis blok tanda tangan "Mengetahui,".
1. Mulai dari "PETUNJUK PELAKSANAAN:" (2–3 poin singkat untuk guru/orang tua agar penilaian dilakukan sambil bermain dan menyenangkan).
2. BAGIAN A: OBSERVASI KESIAPAN NON-KOGNITIF — 3–4 poin pengamatan singkat (suasana hati anak, keberanian berkomunikasi, dan minat bermain).
3. BAGIAN B: ASESMEN KOGNITIF & MOTORIK AWAL:
${bentukInstruction}
4. ${PAUD_PRAKTIK_PENILAIAN_BLOCK}`;
        }

        const baseKunciTitle = kunciJawabanTitle(params.subject);
        const kunciHeading = isPaud && params.bentuk_soal === 'Menjodohkan'
          ? `${baseKunciTitle} (tuliskan pasangan jawaban yang benar secara ringkas per nomor, JANGAN mengulang tabel tarik garis)`
          : baseKunciTitle;

        return `${baseRule}
${diffRule}
STRUKTUR WAJIB ASESMEN DIAGNOSTIK (LEMBAR SISWA):
- JANGAN menulis ulang judul dan JANGAN menulis kolom biodata siswa (Nama, Kelas, No. Absen, Hari/Tanggal, Waktu) karena sistem sudah mencetak kotak biodata siswa otomatis di atas.
- JANGAN menulis blok tanda tangan "Mengetahui," karena ini adalah lembar pengerjaan siswa.
1. Mulai dari "PETUNJUK PENGERJAAN:" (2–3 poin singkat, ramah, dan tidak mengintimidasi siswa${isPaud ? '; sebutkan bahwa guru membacakan soal secara lisan dan anak cukup menunjuk/melingkari/menjawab singkat tanpa perlu menulis kalimat panjang' : ''}).
2. BAGIAN A: ASESMEN NON-KOGNITIF — 3–4 pertanyaan singkat dan santai mengenai perasaan, minat, serta kebiasaan/gaya belajar siswa di rumah maupun di kelas (sertakan pilihan ceklis atau titik-titik jawaban singkat).
3. BAGIAN B: ASESMEN KOGNITIF AWAL — susun soal prasyarat ${isPaud ? 'yang bergambar, jelas, mudah dipahami, dan ramah anak usia 4–6 tahun' : 'dari mudah ke sedang'} untuk memetakan kemampuan dasar siswa sesuai aturan berikut:
${bentukInstruction}
4. Buat bagian terpisah di paling bawah berjudul "${kunciHeading}".
5. Tepat di bawah bagian kunci jawaban, buat subjudul "PANDUAN PEMETAAN DAN TINDAK LANJUT" berisi tabel Markdown 3 kelompok (Paham Utuh, Paham Sebagian, Belum Paham) dengan kolom: | No | Kategori Pemahaman | Kriteria Skor | Rencana Tindak Lanjut / Diferensiasi |.`;
      }
    },

    /* ----------------------------------------------------------------------
     * 4. Asesmen Formatif (Lembar Siswa)
     * ---------------------------------------------------------------------- */
    asesmen_formatif: {
      title: 'Asesmen Formatif',
      description: 'Evaluasi harian/tengah pembelajaran untuk memantau pemahaman & memberi umpan balik.',
      tokenCost: 500,
      headerMode: 'student_sheet',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: {},
      referenceExample: [
        'TP yang dinilai: Menyajikan hasil observasi lingkungan sekitar.',
        'Bukti yang diharapkan: Pemahaman konsep inti dan penerapan sederhana.',
        'Catatan: Fokus pada instrumen untuk memberi umpan balik langsung selama proses belajar.'
      ],
      buildForm(ui) {
        return buildStudentExamForm(ui, { countPlaceholder: 'Contoh: 10', showDifficulty: true });
      },
      buildPrompt({ params, baseRule, opsiPG }) {
        const isPaud = isPaudTkLevel(params.level);
        const isPraktik = isPaudPraktikMode(params.bentuk_soal);
        const bentukInstruction = buildBentukSoalInstruction(params.bentuk_soal, opsiPG, true, isPaud, {
          jumlahSoal: params.jumlah_soal,
          instructions: params.instructions,
          reference: params.reference,
          params
        });
        const diffRule = buildDifficultyRule(params.tingkat_kesulitan, params.level, params.subject);

        if (isPraktik) {
          return `${baseRule}
${diffRule}
STRUKTUR WAJIB ASESMEN FORMATIF PAUD / TK / RA (PRAKTIK / LISAN & OBSERVASI):
- JANGAN menulis ulang judul dan JANGAN menulis kolom biodata siswa karena sistem sudah mencetak kotak biodata otomatis di atas.
- JANGAN menulis blok tanda tangan "Mengetahui,".
1. Langsung mulai dari "PETUNJUK PELAKSANAAN:" (2–3 poin singkat bagi guru: beri tanda centang ✓ pada kolom BB, MB, BSH, atau SB sesuai pengamatan langsung terhadap anak).
2. Lanjutkan langsung ke isi penilaian:
${bentukInstruction}
3. ${PAUD_PRAKTIK_PENILAIAN_BLOCK}`;
        }

        const baseKunciTitle = kunciJawabanTitle(params.subject);
        const kunciHeading = isPaud && params.bentuk_soal === 'Menjodohkan'
          ? `${baseKunciTitle} (tuliskan pasangan jawaban yang benar secara ringkas per nomor, JANGAN mengulang tabel tarik garis)`
          : baseKunciTitle;

        return `${baseRule}
${diffRule}
STRUKTUR WAJIB ASESMEN FORMATIF (LEMBAR UJIAN SISWA):
- JANGAN menulis ulang judul ujian/mapel/fase/topik dan JANGAN menulis kolom biodata siswa (Nama, Kelas, No. Absen, Hari/Tanggal, Waktu) karena sistem sudah mencetak kotak biodata siswa otomatis di atas.
- JANGAN menulis blok tanda tangan "Mengetahui," karena ini adalah lembar pengerjaan siswa.
1. Langsung mulai dari "PETUNJUK PENGERJAAN:" (maksimal 3 poin singkat${isPaud ? ', ramah anak, dan sebutkan guru membacakan soal secara lisan serta anak cukup menunjuk/melingkari/menjawab singkat' : ''}).
2. Lanjutkan langsung ke daftar soal sesuai aturan berikut:
${bentukInstruction}
3. Pisahkan SOAL dan kunci jawaban: tuliskan SELURUH soal dulu sampai nomor terakhir, JANGAN menyisipkan kunci jawaban di bawah tiap soal.
4. Buat bagian baru berjudul "${kunciHeading}" di paling bawah dokumen.
5. ${PENSKORAN_BLOCK}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 5. Asesmen Sumatif (Lembar Siswa)
     * ---------------------------------------------------------------------- */
    asesmen_sumatif: {
      title: 'Asesmen Sumatif',
      description: 'Naskah ulangan bab, STS, atau SAS lengkap dengan kotak biodata, kunci, & penskoran.',
      tokenCost: 1000,
      headerMode: 'student_sheet',
      signatureMode: 'none',
      pageOrientation: 'portrait',
      allowSvg: true,
      labels: {},
      referenceExample: [
        'Lingkup Materi: Bab 1 hingga Bab 3 (Tata Surya, Bumi, Gerhana).',
        'Kriteria Ketercapaian: Siswa mampu membedakan gerhana bulan dan matahari dengan minimal skor 75.',
        'Catatan: Sertakan kunci jawaban dan pedoman penskoran di akhir dokumen.'
      ],
      buildForm(ui) {
        return buildStudentExamForm(ui, { countPlaceholder: 'Contoh: 15', showDifficulty: true });
      },
      buildPrompt({ params, baseRule, opsiPG }) {
        const isPaud = isPaudTkLevel(params.level);
        const isPraktik = isPaudPraktikMode(params.bentuk_soal);
        const bentukInstruction = buildBentukSoalInstruction(params.bentuk_soal, opsiPG, true, isPaud, {
          jumlahSoal: params.jumlah_soal,
          instructions: params.instructions,
          reference: params.reference,
          params
        });
        const diffRule = buildDifficultyRule(params.tingkat_kesulitan, params.level, params.subject);

        if (isPraktik) {
          return `${baseRule}
${diffRule}
STRUKTUR WAJIB ASESMEN SUMATIF PAUD / TK / RA (PRAKTIK / LISAN & OBSERVASI):
- JANGAN menulis ulang judul dan JANGAN menulis kolom biodata siswa karena sistem sudah mencetak kotak biodata otomatis di atas.
- JANGAN menulis blok tanda tangan "Mengetahui,".
1. Langsung mulai dari "PETUNJUK PELAKSANAAN:" (2–3 poin singkat bagi guru: penilaian dilakukan melalui praktik langsung, tanya jawab lisan, dan pengamatan; beri tanda centang ✓ pada kolom BB, MB, BSH, atau SB).
2. Lanjutkan langsung ke isi penilaian:
${bentukInstruction}
3. ${PAUD_PRAKTIK_PENILAIAN_BLOCK}`;
        }

        const baseKunciTitle = kunciJawabanTitle(params.subject);
        const kunciHeading = isPaud && params.bentuk_soal === 'Menjodohkan'
          ? `${baseKunciTitle} (tuliskan pasangan jawaban yang benar secara ringkas per nomor, JANGAN mengulang tabel tarik garis)`
          : baseKunciTitle;

        return `${baseRule}
${diffRule}
STRUKTUR WAJIB ASESMEN SUMATIF (LEMBAR UJIAN SISWA):
- JANGAN menulis ulang judul ujian/mapel/fase/topik dan JANGAN menulis kolom biodata siswa (Nama, Kelas, No. Absen, Hari/Tanggal, Waktu) karena sistem sudah mencetak kotak biodata siswa otomatis di atas.
- JANGAN menulis blok tanda tangan "Mengetahui," karena ini adalah lembar pengerjaan siswa.
1. Langsung mulai dari "PETUNJUK PENGERJAAN:" (maksimal 3 poin singkat${isPaud ? ', ramah anak, dan sebutkan guru membacakan soal secara lisan serta anak cukup menunjuk/melingkari/menjawab singkat' : ''}).
2. Lanjutkan langsung ke daftar soal sesuai aturan berikut:
${bentukInstruction}
3. Pisahkan SOAL dan kunci jawaban: tuliskan SELURUH soal dulu sampai nomor terakhir, JANGAN menyisipkan kunci jawaban di bawah tiap soal.
4. Buat bagian baru berjudul "${kunciHeading}" di paling bawah dokumen.
5. ${PENSKORAN_BLOCK}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 6. Rubrik Penilaian
     * ---------------------------------------------------------------------- */
    rubrik_penilaian: {
      title: 'Rubrik Penilaian',
      description: 'Standar penilaian objektif untuk karya, proyek, atau praktik lengkap dengan rumus nilai.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {
        bentuk: 'Skala Penilaian',
        topic: 'Produk / Praktik yang Dinilai',
        duration: 'Periode'
      },
      referenceExample: [
        'Produk yang dinilai: Presentasi kelompok / Poster edukasi hasil praktikum.',
        'Aspek penilaian: Ketepatan isi materi, kreativitas visual, kerapian, dan penyampaian lisan.',
        'Catatan: Sertakan rumus konversi nilai ke skala 0–100.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran / Dimensi P5 *', '', { required: true, max: 150, placeholder: 'Contoh: Bahasa Indonesia / P5' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Produk / Praktik yang Dinilai *', '', { required: true, max: 200, placeholder: 'Contoh: Presentasi / Poster' })}
            ${ui.selectField('bentuk_soal', 'Skala Penilaian', ['Skala 1–4 (Kurang–Sangat Baik)', 'Skala 1–4 (BB, MB, BSH, SB)', 'Ceklis (Ya / Tidak)', 'Catatan Anekdotal'])}
            ${ui.field('duration', 'Periode / Tanggal', '', { max: 100, placeholder: 'Contoh: Ganjil 2026/2027' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Aspek / Indikator yang Dinilai', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Tabel & Rumus Nilai', 'Contoh: Sajikan dalam tabel siap cetak lengkap dengan rumus konversi nilai akhir.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const skala = params.bentuk_soal || 'Skala 1–4 (Kurang–Sangat Baik)';
        let tableCols = '| No | Aspek Penilaian | Kurang (1) | Cukup (2) | Baik (3) | Sangat Baik (4) |';
        if (/bb|mb|bsh|sb/i.test(skala)) {
          tableCols = '| No | Aspek Penilaian | BB (1) | MB (2) | BSH (3) | SB (4) |';
        } else if (/ceklis|ya\s*\/\s*tidak/i.test(skala)) {
          tableCols = '| No | Aspek / Indikator Penilaian | Ya | Tidak | Catatan |';
        } else if (/anekdotal/i.test(skala)) {
          tableCols = '| No | Aspek Penilaian | Indikator Keberhasilan | Deskripsi Catatan Pengamatan |';
        }
        return `${baseRule}
STRUKTUR WAJIB RUBRIK PENILAIAN (SKALA: ${skala.toUpperCase()}):
1. A. IDENTITAS PENILAIAN — daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Produk, Skala Penilaian, Periode).
2. B. TABEL RUBRIK PENILAIAN — WAJIB sajikan dalam tabel Markdown dengan kolom: ${tableCols}. Gunakan deskripsi perilaku yang konkret dan terukur pada tiap tingkat skor.
3. C. PEDOMAN PENSKORAN DAN KONVERSI NILAI — tuliskan rumus Nilai Akhir = (Total Skor Diperoleh ÷ Skor Maksimal) × 100 serta tabel Markdown kategori predikat nilai (| Rentang Nilai | Predikat |).
4. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 7. Lembar Observasi
     * ---------------------------------------------------------------------- */
    lembar_observasi: {
      title: 'Lembar Observasi',
      description: 'Tabel pengamatan perilaku, kolaborasi, dan keaktifan siswa siap cetak & isi.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {
        bentuk: 'Skala Penilaian',
        topic: 'Fokus Pengamatan',
        duration: 'Periode'
      },
      referenceExample: [
        'Fokus pengamatan: Keaktifan diskusi kelompok dan kerja sama saat praktikum.',
        'Indikator perilaku: Berani bertanya, menghargai pendapat teman, menyelesaikan tugas tepat waktu, dan menjaga kebersihan.',
        'Jumlah baris: 10 baris kosong siap diisi nama siswa.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran / Dimensi P5 *', '', { required: true, max: 150, placeholder: 'Contoh: IPAS / P5' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Fokus Pengamatan / Aktivitas *', '', { required: true, max: 200, placeholder: 'Contoh: Kerja Sama & Diskusi' })}
            ${ui.selectField('bentuk_soal', 'Skala Pengamatan', ['Skala 1–4 (BB, MB, BSH, SB)', 'Skala 1–4 (Kurang–Sangat Baik)', 'Ceklis (Ya / Tidak)'])}
            ${ui.field('duration', 'Periode / Tanggal', '', { max: 100, placeholder: 'Contoh: Ganjil 2026/2027' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Aspek / Indikator yang Diamati', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Tabel', 'Contoh: Sajikan 4 indikator singkat yang mudah diamati dengan 10 baris kosong siap cetak.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        return `${baseRule}
STRUKTUR WAJIB LEMBAR OBSERVASI PESERTA DIDIK (SKALA: ${params.bentuk_soal || 'Skala 1–4'}):
1. A. IDENTITAS OBSERVASI — daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Fokus Pengamatan, Skala Penilaian, Periode).
2. B. PETUNJUK PENGISIAN — 2–3 poin singkat penjelasan kode/skor skala penilaian yang dipakai.
3. C. TABEL PENGAMATAN PESERTA DIDIK — WAJIB sajikan dalam tabel Markdown siap cetak dengan 7 kolom: | No | Nama Peserta Didik | [Aspek 1] | [Aspek 2] | [Aspek 3] | [Aspek 4] | Catatan |. Ganti [Aspek 1..4] dengan 4 indikator pengamatan konkret (judul kolom singkat 1–3 kata agar rapi saat dicetak), lalu buat 10 baris kosong bernomor 1 sampai 10 siap diisi guru.
4. ${signRule}`;
      }
    },

    /* ----------------------------------------------------------------------
     * 8. Jurnal Sikap
     * ---------------------------------------------------------------------- */
    jurnal_sikap: {
      title: 'Jurnal Sikap',
      description: 'Catatan anekdotal perkembangan karakter harian berbasis Profil Pelajar Pancasila.',
      tokenCost: 500,
      headerMode: 'official_doc',
      signatureMode: 'dual',
      pageOrientation: 'landscape',
      allowSvg: false,
      labels: {
        bentuk: 'Dimensi P5 / Sikap',
        topic: 'Fokus Sikap / Perilaku',
        duration: 'Periode'
      },
      referenceExample: [
        'Dimensi Profil Pelajar Pancasila: Beriman & Berakhlak Mulia, Gotong Royong, Mandiri, Bernalar Kritis.',
        'Isi tabel: Rekam kejadian menonjol (positif maupun yang perlu pembinaan) beserta tindak lanjutnya.',
        'Format: 2 contoh ilustratif di awal diikuti baris kosong siap cetak.'
      ],
      buildForm(ui) {
        return {
          grid: `
            ${ui.field('subject', 'Mata Pelajaran / Kelas *', '', { required: true, max: 150, placeholder: 'Contoh: Wali Kelas / PPKn' })}
            ${ui.levelSelectBlock()}
            ${ui.field('topic', 'Fokus Sikap / Pembiasaan *', '', { required: true, max: 200, placeholder: 'Contoh: Kedisiplinan & Adab' })}
            ${ui.selectField('bentuk_soal', 'Dimensi Profil Pelajar Pancasila', [
              'Semua Dimensi P5',
              'Beriman, Bertakwa & Berakhlak Mulia',
              'Gotong Royong & Kerja Sama',
              'Mandiri & Tanggung Jawab',
              'Bernalar Kritis & Kreatif',
              'Berkebinekaan Global'
            ])}
            ${ui.field('duration', 'Periode / Bulan', '', { max: 100, placeholder: 'Contoh: November 2026' })}
          `,
          textareas: `
            ${ui.textarea('reference', 'Kejadian Menonjol / Catatan Pembiasaan (opsional)', ui.refPlaceholder)}
            ${ui.textarea('instructions', 'Format Jurnal', 'Contoh: Sertakan 2 contoh pengisian (1 sikap positif & 1 perlu pembinaan) lalu 8 baris kosong siap cetak.')}
          `
        };
      },
      buildPrompt({ params, baseRule, signRule }) {
        const dimensi = params.bentuk_soal || 'Semua Dimensi P5';
        return `${baseRule}
FOKUS DIMENSI PROFIL PELAJAR PANCASILA: ${dimensi}
STRUKTUR WAJIB JURNAL SIKAP (CATATAN ANEKDOTAL):
1. A. IDENTITAS JURNAL — daftar singkat (Nama Penyusun, Instansi, Mata Pelajaran, Fase / Kelas, Fokus Pengamatan, Dimensi P5: ${dimensi}, Periode).
2. B. TABEL JURNAL PERKEMBANGAN SIKAP — WAJIB sajikan dalam tabel Markdown 6 kolom: | No | Tanggal | Nama Peserta Didik | Catatan Perilaku | Dimensi P5 / Sikap | Tindak Lanjut |. Isi nomor 1–2 sebagai contoh ilustratif yang relevan dengan "${dimensi}" (1 perilaku positif dan 1 perilaku perlu pembinaan), lalu buat nomor 3–10 berupa baris kosong siap cetak.
3. ${signRule}`;
      }
    }
  }
};