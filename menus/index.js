/**
 * ============================================================================
 * REGISTRY PUSAT MENU EDUPLAN AI (6 Kategori · 44 Sub-Menu)
 * Menghubungkan seluruh file kategori di folder menus/ ke app.js
 * ============================================================================
 */

import { perencanaanCategory } from './perencanaan.js';
import { programCategory } from './program.js';
import { asesmenCategory } from './asesmen.js';
import { administrasiCategory } from './administrasi.js';
import { bahanMediaCategory } from './bahan_media.js';
import { refleksiCategory } from './refleksi.js';

export const MENU_CATEGORIES = [
  perencanaanCategory,
  programCategory,
  asesmenCategory,
  administrasiCategory,
  bahanMediaCategory,
  refleksiCategory
];

const LEGACY_TITLES = {
  cp_rujukan: 'CP Rujukan'
};

export const MENU_ITEMS = {};
for (const cat of MENU_CATEGORIES) {
  for (const [itemKey, itemConfig] of Object.entries(cat.items)) {
    MENU_ITEMS[itemKey] = {
      ...itemConfig,
      key: itemKey,
      categoryKey: cat.key,
      categoryTitle: cat.title
    };
  }
}

const DEFAULT_MENU_CONFIG = Object.freeze({
  title: '',
  description: '',
  tokenCost: 500,
  isAdminDoc: false,
  headerMode: 'official_doc',
  signatureMode: 'dual',
  rightSignerLabel: 'Guru Mata Pelajaran',
  pageOrientation: 'portrait',
  textAlign: 'justify',
  allowSvg: false,
  labels: {},
  referenceExample: null
});

/**
 * Mengembalikan katalog 6 kategori dalam format ringkas (aman untuk JSON cache)
 */
export function buildAppCatalog() {
  const catalog = {};
  for (const cat of MENU_CATEGORIES) {
    catalog[cat.key] = {
      title: cat.title,
      icon: cat.icon,
      items: Object.keys(cat.items)
    };
  }
  return catalog;
}

/**
 * Mengambil konfigurasi lengkap satu sub-menu (selalu aman walau tipe lama/fallback)
 */
export function getMenuConfig(type) {
  const found = MENU_ITEMS[type];
  if (!found) {
    return {
      ...DEFAULT_MENU_CONFIG,
      key: type || '',
      tokenCost: type === 'silabus' ? 1200 : 500
    };
  }
  return {
    ...DEFAULT_MENU_CONFIG,
    ...found,
    labels: found.labels || {}
  };
}

/**
 * Mengambil judul tampilan rapi untuk sebuah tipe dokumen
 */
export function getMenuTitle(key) {
  if (MENU_ITEMS[key]?.title) return MENU_ITEMS[key].title;
  if (LEGACY_TITLES[key]) return LEGACY_TITLES[key];
  return String(key || '').replace(/_/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
}

/**
 * Mengambil deskripsi singkat spesifik untuk kartu menu kategori
 */
export function getMenuDescription(type) {
  const desc = MENU_ITEMS[type]?.description;
  if (desc) return desc;
  return `Susun draf ${getMenuTitle(type).toLowerCase()} berdasarkan materi dan konteks sekolah Anda.`;
}

/**
 * Mengambil biaya token per jenis dokumen
 */
export function getMenuTokenCost(type) {
  return getMenuConfig(type).tokenCost;
}

/**
 * Menyusun contoh isian placeholder pada textarea Rujukan/Konteks
 */
export function getMenuReferenceExample(type) {
  const menu = MENU_ITEMS[type];
  const fallback = [
    'Rujukan/Konteks:',
    'Silakan tempelkan referensi materi, indikator, atau data pendukung lainnya yang relevan dengan dokumen ini.',
    'Contoh: [Kutipan materi / TP / Catatan khusus / Kondisi kelas]'
  ];
  const parts = Array.isArray(menu?.referenceExample) && menu.referenceExample.length
    ? menu.referenceExample
    : fallback;
  return [
    `Contoh isian untuk ${getMenuTitle(type)}:`,
    ...parts,
    'Contoh ini hanya ilustrasi. Ganti dengan konteks Anda; jangan masukkan identitas pribadi yang sensitif.'
  ].join('\n\n');
}

/**
 * Menyusun konfigurasi formulir HTML per sub-menu (dengan fallback aman)
 */
export function getMenuFormConfig(type, uiHelpers, providerField) {
  const menu = MENU_ITEMS[type];
  const ui = {
    ...uiHelpers,
    refPlaceholder: getMenuReferenceExample(type)
  };

  if (menu && typeof menu.buildForm === 'function') {
    const built = menu.buildForm(ui);
    return {
      formGrid: `${built.grid}${providerField}`,
      textareas: built.textareas
    };
  }

  const defaultGrid = `
    ${ui.field('subject', 'Mata Pelajaran / Bidang *', '', { required: true, max: 150, placeholder: 'Contoh: Pendidikan Agama Islam' })}
    ${ui.levelSelectBlock()}
    ${ui.field('topic', 'Topik / Judul Dokumen *', '', { required: true, max: 200, placeholder: 'Contoh: Bab 1' })}
    ${ui.field('year', 'Tahun Ajaran', '', { max: 40, placeholder: 'Contoh: 2026/2027' })}
    ${ui.selectField('semester', 'Semester', ['Ganjil', 'Genap'])}
  `;
  const defaultTextareas = `
    ${ui.textarea('reference', 'Rujukan / Data Pendukung (opsional)', ui.refPlaceholder)}
    ${ui.textarea('instructions', 'Catatan Khusus', 'Contoh: Susun rapi dan terstruktur.')}
  `;
  return {
    formGrid: `${defaultGrid}${providerField}`,
    textareas: defaultTextareas
  };
}

/**
 * Menyusun prompt akhir AI sesuai peran, struktur, dan aturan masing-masing sub-menu
 */
export function buildMenuPrompt({
  params,
  user,
  levelPedagogyInstruction,
  opsiPG,
  formattedDocDate,
  svgInstruction
}) {
  const menu = getMenuConfig(params.type);
  const labels = menu.labels || {};
  const enrichedParams = {
    ...params,
    school: user?.school || '',
    city: user?.city || '',
    formattedDocDate: formattedDocDate || ''
  };

  const signRule = `PENUTUP TANDA TANGAN: Di baris paling akhir bagian inti dokumen, tuliskan HANYA satu baris persis "Mengetahui," (JANGAN menulis baris Kepala Sekolah, Guru, NIP, atau garis tanda tangan lainnya karena sistem otomatis mencetak blok tanda tangan 2 kolom yang rapi).`;
  const principalSignRule = `PENUTUP TANDA TANGAN: Di baris paling akhir bagian isi surat/peraturan (sebelum Tembusan atau Lembar Konfirmasi jika ada), tuliskan HANYA satu baris persis "Kepala Sekolah," (JANGAN menulis baris tempat/tanggal, nama, NIP, atau garis tanda tangan lainnya karena sistem otomatis mencetak blok tanda tangan resmi Kepala Sekolah di sebelah kanan).`;

  // 1. Jalur Khusus Dokumen Administrasi & Tata Usaha
  if (menu.isAdminDoc) {
    const adminBaseRule = `PENTING: JANGAN menulis ulang kop surat karena sistem sudah mencetak kop surat resmi instansi secara otomatis. Gunakan tata naskah dinas Indonesia yang baku, sopan, rapi, dan siap cetak. JANGAN menyisipkan gambar atau kode <svg>. Jangan menambahkan basa-basi pembuka/penutup.`;
    const adminStructure = typeof menu.buildPrompt === 'function'
      ? menu.buildPrompt({
          params: enrichedParams,
          baseRule: adminBaseRule,
          signRule,
          principalSignRule,
          opsiPG
        })
      : adminBaseRule;

    const adminExtraLines = [
      params.bentuk_soal ? `${labels.bentuk || 'Jenis Dokumen'}: ${params.bentuk_soal}` : '',
      formattedDocDate ? `Tanggal Surat / Dokumen: ${formattedDocDate}` : ''
    ].filter(Boolean).join('\n');

    return `Anda adalah staf tata usaha dan administrasi pendidikan profesional di Indonesia. Buat draf resmi ${params.type.replace(/_/g, ' ')}.
Instansi / Sekolah: ${user?.school || '-'}
Nama Penyusun / Petugas: ${user?.name || '-'}
${adminExtraLines ? adminExtraLines + '\n' : ''}${labels.topic || 'Perihal / Nama Kegiatan'}: ${params.topic || '-'}
${labels.subject || 'Pihak / Unit / Sasaran'}: ${params.subject || '-'}
${labels.duration || 'Waktu / Tempat / Periode'}: ${params.duration || '-'}
${labels.year || 'Nomor Surat / Tahun'}: ${params.year || '-'}
Rincian Data / Konteks: ${params.reference || '-'}
Catatan Khusus: ${params.instructions || '-'}
${adminStructure}
Berikan hasil langsung berupa isi dokumen tanpa basa-basi atau kalimat pembuka/penutup.`;
  }

  // 2. Jalur Dokumen Akademik, Perencanaan, Program, Asesmen, Bahan & Media, Refleksi
  const baseRule = `PENTING: JANGAN menulis kop surat karena sistem sudah mencetak kop surat resmi otomatis. Jangan menambahkan basa-basi pembuka/penutup.\n${levelPedagogyInstruction}`;
  const extraPrompt = typeof menu.buildPrompt === 'function'
    ? menu.buildPrompt({
        params: enrichedParams,
        baseRule,
        signRule,
        principalSignRule,
        opsiPG
      })
    : levelPedagogyInstruction;

  const detailTambahan = [
    params.model_belajar ? `Model / Pendekatan Belajar: ${params.model_belajar}` : '',
    params.kktp_limit ? `${labels.kktp || 'Batas Tuntas (KKTP)'}: ${params.kktp_limit}` : '',
    params.jumlah_soal ? `${labels.jumlah || 'Jumlah Soal'}: ${params.jumlah_soal}` : '',
    params.bentuk_soal ? `${labels.bentuk || 'Bentuk Soal'}: ${params.bentuk_soal}` : '',
    params.tingkat_kesulitan ? `Tingkat Kesulitan / Fokus: ${params.tingkat_kesulitan}` : '',
    params.duration ? `${labels.duration || 'Alokasi Waktu'}: ${params.duration}` : '',
    formattedDocDate ? `Hari / Tanggal: ${formattedDocDate}` : '',
    params.curriculum ? `Kurikulum: ${params.curriculum}` : '',
    params.year ? `${labels.year || 'Tahun Ajaran'}: ${params.year}` : '',
    params.semester ? `Semester: ${params.semester}` : ''
  ].filter(Boolean).join('\n');

  let identityPromptRule = `WAJIB: Jika dokumen memiliki bagian Informasi Umum / Identitas, isi 'Nama Penyusun' persis dengan "${user?.name || '-'}" dan 'Instansi' persis dengan "${user?.school || '-'}" (DILARANG menulis "Asisten AI").`;
  if (menu.headerMode === 'student_sheet') {
    identityPromptRule = `DILARANG KERAS menulis ulang identitas/metadata di atas soal (seperti Nama Penyusun/Guru, Instansi/Sekolah, Mata Pelajaran, Fase/Kelas, Topik, Hari/Tanggal, atau Alokasi Waktu) karena kotak biodata ujian sudah dicetak otomatis oleh sistem. Mulai baris pertama langsung pada PETUNJUK PENGERJAAN atau bagian pertama.`;
  } else if (menu.headerMode === 'clean') {
    identityPromptRule = `JANGAN menulis kop surat maupun kotak identitas administrasi yang kaku di bagian atas kecuali diminta pada struktur dokumen. Jika struktur meminta nama penyusun, isi persis dengan "${user?.name || '-'}" (DILARANG menulis "Asisten AI").`;
  }

  return `Anda adalah asisten AI profesional untuk guru di Indonesia. Buat draf ${params.type.replace(/_/g, ' ')}.
Nama Penyusun / Guru: ${user?.name || '-'}
Instansi / Sekolah: ${user?.school || '-'}
${labels.subject || 'Mata Pelajaran'}: ${params.subject || '-'}
${labels.level || 'Fase/Kelas'}: ${params.level || '-'}
${labels.topic || 'Topik'}: ${params.topic || '-'}
${detailTambahan ? detailTambahan + '\n' : ''}Konteks/Referensi: ${params.reference || '-'}
Instruksi Khusus: ${params.instructions || '-'}
${identityPromptRule}
${svgInstruction}
${extraPrompt}
Berikan hasil langsung berupa isi dokumen yang terstruktur, rapi, dan siap digunakan tanpa basa-basi atau kalimat pembuka/penutup.`;
}