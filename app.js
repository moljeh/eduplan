/**
 * ============================================================================
 * EDUPLAN AI — FULL FRONTEND + FIREBASE (Versi Final dengan Pemformatan Resmi)
 * ============================================================================
 * 
 * DAFTAR ISI KELOMPOK FUNGSI:
 * F01          : Sistem Notifikasi (EduNotify)
 * F02 - F15    : Utilitas (DOM, Format, Elemen HTML)
 * F16          : Koneksi Database & Server (Firebase & Gemini API)
 * F17 - F21    : Autentikasi & Sesi (Login, Logout, Boot)
 * F22 - F28    : Antarmuka Utama & Navigasi (Shell, Menu, Breadcrumb)
 * F29 - F30    : Halaman Dashboard & Kategori
 * F31 - F33    : Fitur AI Generator (Borang & Proses Generate)
 * F34 - F42    : Editor Dokumen & Ekspor (Simpan, Unduh Word/PDF, Salin)
 * F43 - F45    : Pengelolaan Dokumen (Riwayat, Favorit, Sampah)
 * F46 - F47    : Pengaturan Profil Guru
 * F48 - F55    : Panel Administrator (Pengguna, Provider AI, Kuota, Log)
 * F56          : Halaman Bantuan
 * F57 - F62    : Penanganan Event (Klik, Input, Submit, Tema, Inisialisasi)
 * ============================================================================
 */

'use strict';

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";

import { getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, increment, query, where, writeBatch } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";


import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, updatePassword, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

import {
  buildAppCatalog,
  getMenuConfig,
  getMenuTitle,
  getMenuDescription,
  getMenuTokenCost,
  getMenuReferenceExample,
  getMenuFormConfig,
  buildMenuPrompt
} from "./menus/index.js";

const firebaseConfig = {
  apiKey: "AIzaSyBAOx9xheoXL_pzhpmQvGS5ZGwE3VSc0W8",
  authDomain: "eduplan-ai-85e82.firebaseapp.com",
  projectId: "eduplan-ai-85e82",
  storageBucket: "eduplan-ai-85e82.firebasestorage.app",
  messagingSenderId: "267997672998",
  appId: "1:267997672998:web:e331c0531e65789cd518e7"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);

export const auth = getAuth(app);

const CONFIG = Object.freeze({
  SESSION_KEY: 'eduplan-session',
  CACHE_KEY: 'eduplan-boot-cache',
  THEME_KEY: 'eduplan-theme',
  PAGE_SIZE: 12
});

const state = {
  token: localStorage.getItem(CONFIG.SESSION_KEY) || '',
  user: null,
  catalog: {},
  providers: [],
  documents: [],
  usage: {used: 0, limit: 0},
  route: 'dashboard',
  category: '',
  generatorType: '',
  editor: null,
  dirty: false,
  busy: false,
  admin: null,
  filters: {query: '', type: '', provider: '', page: 1},
  toastTimer: null,
  tempReference: '',
  tempSubject: '',
  tempLevel: '',
  tempTopic: '',
  tempDuration: '',
  tempYear: '',
  tempSemester: '',
  tempCurriculum: '',
  tempJumlahSoal: ''
};

/* ==========================================================================
 * F01 | EduNotify
 * Deskripsi: Sistem kustom untuk menampilkan pop-up notifikasi (toast) 
 *            dan kotak dialog konfirmasi (modal) tanpa bawaan browser.
 * ========================================================================== */
const EduNotify = (() => {
  let stack = null;
  let dialog = null;
  let activeResolve = null;
  let previousFocus = null;
  let previousOverflow = '';
  let queue = Promise.resolve();

  const types = {
    success: {title: 'Berhasil', icon: '✓'},
    error: {title: 'Terjadi kendala', icon: '!'},
    info: {title: 'Informasi', icon: 'i'},
    warning: {title: 'Perhatian', icon: '!'}
  };

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function toast(message, options = {}) {
    if (!stack) {
      stack = make('div', 'edu-toast-stack');
      stack.setAttribute('aria-label', 'Notifikasi aplikasi');
      document.body.appendChild(stack);
    }
    const type = types[options.type] ? options.type : 'success';
    const settings = types[type];
    const duration = Math.max(3000, Number(options.duration) || (type === 'error' ? 10000 : 6000));
    const card = make('section', 'edu-toast');
    card.dataset.type = type;
    card.setAttribute('role', type === 'error' ? 'alert' : 'status');
    card.setAttribute('aria-atomic', 'true');
    card.style.setProperty('--duration', `${duration}ms`);
    const icon = make('div', 'edu-toast-icon', settings.icon);
    icon.setAttribute('aria-hidden', 'true');
    const content = make('div');
    content.append(make('h3', 'edu-toast-title', options.title || settings.title));
    content.append(make('p', 'edu-toast-message', String(message)));
    const close = make('button', 'edu-icon-button', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Tutup notifikasi');
    const progress = make('div', 'edu-toast-progress');
    progress.setAttribute('aria-hidden', 'true');
    card.append(icon, content, close, progress);
    stack.prepend(card);
    let remaining = duration;
    let started = Date.now();
    let timer;
    const remove = () => { clearTimeout(timer); card.remove(); };
    const resume = () => { started = Date.now(); timer = setTimeout(remove, remaining); };
    const pause = () => { clearTimeout(timer); remaining = Math.max(0, remaining - (Date.now() - started)); };
    close.addEventListener('click', remove);
    card.addEventListener('mouseenter', pause);
    card.addEventListener('mouseleave', resume);
    card.addEventListener('focusin', () => { pause(); progress.style.animationPlayState = 'paused'; });
    card.addEventListener('focusout', event => {
      if (!card.contains(event.relatedTarget)) { resume(); progress.style.animationPlayState = ''; }
    });
    resume();
    while (stack.children.length > 4) stack.lastElementChild.remove();
    return remove;
  }

  function finish(value) {
    if (!activeResolve) return;
    const resolve = activeResolve;
    activeResolve = null;
    dialog.close();
    document.body.style.overflow = previousOverflow;
    if (previousFocus && previousFocus.isConnected) previousFocus.focus();
    resolve(value);
  }

  function createDialog() {
    if (dialog) return;
    dialog = make('dialog', 'edu-dialog');
    dialog.setAttribute('aria-labelledby', 'edu-dialog-title');
    dialog.setAttribute('aria-describedby', 'edu-dialog-message');
    const body = make('div', 'edu-dialog-body');
    const top = make('div', 'edu-dialog-top');
    const icon = make('div', 'edu-dialog-icon', '?');
    icon.setAttribute('aria-hidden', 'true');
    const close = make('button', 'edu-icon-button', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Batalkan dan tutup');
    close.addEventListener('click', () => finish(false));
    top.append(icon, close);
    const title = make('h2'); title.id = 'edu-dialog-title';
    const message = make('p'); message.id = 'edu-dialog-message';
    body.append(top, title, message);
    const footer = make('div', 'edu-dialog-footer');
    const cancel = make('button', 'edu-dialog-button');
    cancel.type = 'button'; cancel.id = 'edu-dialog-cancel';
    const accept = make('button', 'edu-dialog-button edu-dialog-button-primary');
    accept.type = 'button'; accept.id = 'edu-dialog-accept';
    cancel.addEventListener('click', () => finish(false));
    accept.addEventListener('click', () => finish(true));
    footer.append(cancel, accept);
    dialog.append(body, footer);
    dialog.addEventListener('cancel', event => { event.preventDefault(); finish(false); });
    document.body.appendChild(dialog);
  }

  function ask(options = {}) {
    const job = () => new Promise(resolve => {
      createDialog();
      previousFocus = document.activeElement;
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      dialog.dataset.danger = String(Boolean(options.danger));
      dialog.querySelector('.edu-dialog-icon').textContent = options.danger ? '!' : (options.icon || '?');
      dialog.querySelector('#edu-dialog-title').textContent = options.title || 'Konfirmasi tindakan';
      dialog.querySelector('#edu-dialog-message').textContent = options.message || 'Lanjutkan tindakan ini?';
      const cancel = dialog.querySelector('#edu-dialog-cancel');
      const accept = dialog.querySelector('#edu-dialog-accept');
      cancel.textContent = options.cancelText || 'Batal';
      accept.textContent = options.confirmText || 'Lanjutkan';
      activeResolve = resolve;
      dialog.showModal();
      cancel.focus();
    });
    const result = queue.then(job);
    queue = result.catch(() => false);
    return result;
  }

  return Object.freeze({toast, ask});
})();

/* ==========================================================================
 * KELOMPOK UTILITAS (F02 - F15)
 * Deskripsi: Fungsi-fungsi kecil pembantu untuk manipulasi teks, 
 *            pembuatan elemen HTML, dan pengelolaan *loading*.
 * ========================================================================== */
const $ = selector => document.querySelector(selector);
const escapeHTML = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const title = key => getMenuTitle(key);

function getSignatureData(user = {}, docMeta = {}, rightSignerLabel = 'Guru Mata Pelajaran') {
  const city = String(user?.city || '').trim();
  const rawDate = String(docMeta?.doc_date || '').trim();
  const dateLine = city && rawDate
    ? `${city}, ${rawDate}`
    : (city
        ? `${city}, ..............................`
        : (rawDate ? `......................., ${rawDate}` : '......................., ..............................'));

  const principalName = String(user?.principalName || '').trim();
  const principalNip = String(user?.principalNip || '').trim();
  const teacherName = String(user?.name || '').trim();
  const teacherNip = String(user?.nip || '').trim();

  return {
    dateLine,
    rightRole: rightSignerLabel || 'Guru Mata Pelajaran',
    principalNameDisplay: principalName || '______________________________',
    principalNamePdf: principalName ? escapeHTML(principalName) : '&nbsp;',
    principalNipLine: principalNip ? `NIP. ${principalNip}` : 'NIP. ........................................',
    principalNipPdf: principalNip ? `NIP. ${escapeHTML(principalNip)}` : 'NIP.',
    teacherNameDisplay: teacherName || '______________________________',
    teacherNamePdf: teacherName ? escapeHTML(teacherName) : '..................................................',
    teacherNipLine: teacherNip ? `NIP. ${teacherNip}` : 'NIP. ........................................',
    teacherNipPdf: teacherNip ? `NIP. ${escapeHTML(teacherNip)}` : 'NIP.'
  };
}

function syncDifficultyForLevel(levelValue) {
  const diffSelect = document.querySelector('select[name="tingkat_kesulitan"]');
  if (!diffSelect) return;
  const isPaud = /\b(paud|tk|ra|kb|taman\s*kanak|kelompok\s*bermain)\b/i.test(String(levelValue || ''));
  if (isPaud) {
    const paudOpt = Array.from(diffSelect.options).find(opt => /paud/i.test(opt.value));
    if (paudOpt) diffSelect.value = paudOpt.value;
  } else if (/paud/i.test(diffSelect.value)) {
    diffSelect.selectedIndex = 0;
  }
}

const formatIndoDate = value => {
  if (!value) return '';
  const parts = String(value).split('-');
  if (parts.length !== 3) return value;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
};

const dateText = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('id-ID', {dateStyle: 'medium', timeStyle: 'short'});
};

const button = (text, action, attrs = '', kind = '') => `<button type="button" class="btn ${kind}" data-action="${action}" ${attrs}>${text}</button>`;
const badge = (text, kind = '') => `<span class="badge ${kind}">${escapeHTML(text)}</span>`;
const field = (name, label, value = '', options = {}) => `
  <label class="field ${options.full ? 'span-2' : ''}">
    <span>${escapeHTML(label)}</span>
    <input name="${name}" type="${options.type || 'text'}" value="${escapeHTML(value)}"
      ${options.required ? 'required' : ''} ${options.disabled ? 'disabled' : ''}
      ${options.max ? `maxlength="${options.max}"` : ''}
      ${options.placeholder ? `placeholder="${escapeHTML(options.placeholder)}"` : ''}
      ${options.autocomplete ? `autocomplete="${options.autocomplete}"` : ''}>
  </label>`;
const selectField = (name, label, items, selected = '') => `
  <label class="field"><span>${escapeHTML(label)}</span><select name="${name}">
    ${items.map(item => {
      const value = typeof item === 'string' ? item : item.value;
      const text = typeof item === 'string' ? title(item) : item.text;
      return `<option value="${escapeHTML(value)}" ${value === selected ? 'selected' : ''}>${escapeHTML(text)}</option>`;
    }).join('')}
  </select></label>`;
const textarea = (name, label, placeholder = '') => `
  <label class="field"><span>${escapeHTML(label)}</span><textarea
    name="${escapeHTML(name)}"
    placeholder="${escapeHTML(placeholder)}"
    rows="${name === 'reference' ? 14 : 5}"
  ></textarea></label>`;
const check = (name, text, checked = false) => `
  <label class="check"><input name="${name}" type="checkbox" ${checked ? 'checked' : ''}>${escapeHTML(text)}</label>`;

function showToast(message, error = false) {
  const legacy = document.querySelector('#toast');
  if (legacy) legacy.hidden = true;
  EduNotify.toast(message, {type: error ? 'error' : 'success'});
}



let progressInterval = null;

function setBusy(isBusy, message = 'Memproses...') {
  state.busy = isBusy;
  let overlay = document.getElementById('busy-overlay');
  
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'busy-overlay';
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(15, 23, 42, 0.65); backdrop-filter: blur(4px); display: none; align-items: center; justify-content: center; z-index: 9999;';
    document.body.appendChild(overlay);
  }

  if (isBusy) {
    const textLower = message.toLowerCase();
    const isGenerating = textLower.includes('menyusun dokumen') || textLower.includes('generate');

    if (isGenerating) {
      overlay.innerHTML = `
        <div style="background: var(--surface, #ffffff); border: 1px solid var(--line, #e2e8f0); padding: 32px 24px; border-radius: 16px; text-align: center; width: 90%; max-width: 340px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.25);">
          <div style="margin-bottom: 20px; font-size: 0.95rem; font-weight: 600; color: var(--text, #1e293b); line-height: 1.4;">${escapeHTML(message)}</div>
          <div style="background: var(--line, #e2e8f0); border-radius: 99px; height: 8px; width: 100%; overflow: hidden; margin-bottom: 10px;">
            <div id="busy-progress-bar" style="background: var(--primary, #6254dc); width: 0%; height: 100%; transition: width 0.4s ease-out; border-radius: 99px;"></div>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
             <div id="busy-progress-text" style="font-size: 0.875rem; font-weight: bold; color: var(--primary, #6254dc);">0%</div>
             <div id="busy-progress-status" style="font-size: 0.75rem; color: var(--muted, #64748b); font-weight: 500;">Memulai AI...</div>
          </div>
          <div style="font-size: 0.7rem; color: var(--muted, #94a3b8); margin-top: 16px;">Mohon tunggu dan jangan mengirim ulang permintaan.</div>
        </div>
      `;
      
      let percent = 0;
      if (progressInterval) clearInterval(progressInterval);
      progressInterval = setInterval(() => {
        if (percent < 95) {
          let increment = Math.random() * 8 + 2; 
          if (percent > 50) increment = Math.random() * 4 + 1;
          if (percent > 85) increment = Math.random() * 1.5;
          percent += increment;
          if (percent > 95) percent = 95;
          
          const currentPercent = Math.floor(percent);
          const bar = document.getElementById('busy-progress-bar');
          const text = document.getElementById('busy-progress-text');
          const status = document.getElementById('busy-progress-status');
          
          if (bar && text && status) {
            bar.style.width = currentPercent + '%';
            text.textContent = currentPercent + '%';
            if (currentPercent > 15 && currentPercent < 45) status.textContent = 'Menghubungkan ...';
            else if (currentPercent >= 45 && currentPercent < 80) status.textContent = 'Menyusun dokumen...';
            else if (currentPercent >= 80) status.textContent = 'Merapikan format...';
          }
        }
      }, 600);

    } else {
      if (progressInterval) clearInterval(progressInterval);
      overlay.innerHTML = `
        <div style="background: var(--surface, #ffffff); border: 1px solid var(--line, #e2e8f0); padding: 24px 32px; border-radius: 16px; text-align: center; display: flex; flex-direction: column; align-items: center; box-shadow: 0 10px 25px -3px rgba(0, 0, 0, 0.25);">
          
		  
		  <style>
            @keyframes edu-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
            .edu-spinner { width: 36px; height: 36px; border: 4px solid var(--line, #e0e7ff); border-top: 4px solid var(--primary, #6254dc); border-radius: 50%; animation: edu-spin 1s linear infinite; margin-bottom: 16px; }
          </style>
		  
		  
          <div class="edu-spinner"></div>
          <div style="font-size: 0.9rem; font-weight: 600; color: var(--text, #1e293b);">${escapeHTML(message)}</div>
        </div>
      `;
    }
    overlay.style.display = 'flex';
    
  } else {
    const bar = document.getElementById('busy-progress-bar');
    const text = document.getElementById('busy-progress-text');
    const status = document.getElementById('busy-progress-status');
    
    if (bar && text && status) {
      if (progressInterval) clearInterval(progressInterval);
      bar.style.width = '100%';
      text.textContent = '100%';
      status.textContent = 'Selesai!';
      setTimeout(() => { if (overlay) overlay.style.display = 'none'; }, 500);
    } else {
      if (overlay) overlay.style.display = 'none';
    }
  }
}



async function run(task, message) {
  if (state.busy) return null;
  setBusy(true, message);
  try { 
    return await task(); 
  }
  catch (error) {
    let errorMsg = error.message || 'Terjadi kesalahan sistem.';
    
    // --- TRANSLASI PESAN ERROR FIREBASE & JARINGAN AGAR LEBIH PROFESIONAL ---
    if (error.code) {
      switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/user-not-found':
        case 'auth/wrong-password':
          errorMsg = 'Alamat email atau kata sandi tidak sesuai. Silakan periksa kembali.';
          break;
        case 'auth/network-request-failed':
          errorMsg = 'Koneksi terputus. Pastikan perangkat Anda terhubung ke internet lalu coba lagi.';
          break;
        case 'auth/email-already-in-use':
          errorMsg = 'Alamat email ini sudah terdaftar. Silakan langsung masuk ke akun Anda.';
          break;
        case 'auth/weak-password':
          errorMsg = 'Kata sandi terlalu lemah. Harap gunakan minimal 6 karakter demi keamanan.';
          break;
        case 'auth/too-many-requests':
          errorMsg = 'Akses ditangguhkan sementara karena terlalu banyak percobaan gagal. Silakan coba lagi nanti.';
          break;
        case 'auth/invalid-email':
          errorMsg = 'Format alamat email tidak valid. Pastikan penulisan email sudah benar.';
          break;
        case 'permission-denied':
          errorMsg = 'Akses ditolak. Anda tidak memiliki izin untuk melakukan tindakan ini.';
          break;
      }
    } 
    // Tangani error jaringan umum dari sistem (jika bukan dari Firebase)
    else if (errorMsg.includes('Failed to fetch') || errorMsg.includes('NetworkError')) {
      errorMsg = 'Gagal menghubungi server. Silakan periksa koneksi internet Anda.';
    }

    // Tampilkan notifikasi yang sudah disesuaikan
    showToast(errorMsg, true);
    
    // Jika sesi habis, kembalikan ke halaman login
    if (error.code === 'AUTH' || errorMsg.includes('Sesi tidak valid')) { 
      clearSession(); 
      renderLogin(); 
    }
    
    return null;
  } finally { 
    setBusy(false); 
  }
}

function formValues(form) { return Object.fromEntries(new FormData(form).entries()); }

const IDENTITY_KEY_RE = /^(nama penyusun|penyusun|nama guru|guru|instansi|satuan pendidikan|sekolah|jenjang|mata pelajaran|mapel|fase\s*\/\s*kelas|kelas\s*\/\s*fase|kelas|fase|topik|materi(?: pokok| pembelajaran)?|bab|tema|tema\s*\/\s*mapel|elemen|alokasi waktu|total alokasi|jumlah jp|tahun ajaran|tahun pelajaran|tahun|semester|kurikulum|model(?: pembelajaran)?|pendekatan(?: kktp)?|target peserta(?: didik)?|target pendengar|target durasi|estimasi durasi|sarana(?: dan prasarana)?|kompetensi awal|profil pelajar(?: pancasila)?|bentuk aktivitas|nama program|nama ekstrakurikuler|nama kegiatan(?:\s*\/\s*kelas)?|sasaran(?: peserta)?|pembina|penanggung jawab|jumlah minggu efektif|minggu efektif|jadwal(?: kegiatan)?|waktu pelaksanaan|batas tuntas|kkm|kktp|jenis ujian|lingkup materi|jumlah soal|bentuk soal|produk|praktik|fokus pengamatan|fokus supervisi|skala penilaian|periode|dimensi p5|hari\s*\/\s*tanggal(?:\s*\/\s*waktu\s*\/\s*tempat)?|waktu|unit\s*\/\s*(?:ruangan|pengampu)|jenis agenda|kelompok peserta|agenda rapat|pemimpin rapat|peserta rapat|nomor\s*\/\s*periode|ruang lingkup\s*\/\s*lokasi|penilai\s*\/\s*supervisor|penyelenggara|judul (?:video|episode|skenario)|pemeran\s*\/\s*narator|pembicara\s*\/\s*karakter|jumlah pemeran|pesan utama)$/i;


const IS_KUNCI_HEADING_RE = /^(?:(?:[A-Z]|[IVX]+)\.\s+|(?:BAGIAN\s+[A-Z]\s*[:\.\-]\s*)?)?(?:LEMBAR\s+)?KUNCI JAWABAN(?:\s*(?:DAN|&)\s*[\w\s]+)?\s*:?$/;

function normalizeLooseTables(rawText) {
  const lines = String(rawText || '').split('\n');
  const out = [];
  let i = 0;

  const parseLoosePipeLine = (line) => {
    const t = line.trim();
    if (!t || (t.startsWith('|') && t.endsWith('|'))) return null;
    const stripped = t.replace(/^[\-\*\u2022]\s+/, '').replace(/^\||\|$/g, '').trim();
    if (!stripped.includes('|') || /<svg|<\/svg/i.test(stripped)) return null;
    if (!/\s\|\s/.test(stripped) && !t.startsWith('|') && !t.endsWith('|')) return null;
    const parts = stripped.split('|').map(s => s.trim());
    return parts.length >= 2 ? parts : null;
  };

  while (i < lines.length) {
    const first = parseLoosePipeLine(lines[i]);
    if (!first) {
      out.push(lines[i]);
      i++;
      continue;
    }

    const block = [first];
    let j = i + 1;
    while (j < lines.length) {
      const next = parseLoosePipeLine(lines[j]);
      if (next && next.length === first.length) {
        block.push(next);
        j++;
      } else {
        break;
      }
    }

    if (block.length >= 2) {
      const colCount = first.length;
      const sepRow = `| ${Array(colCount).fill('---').join(' | ')} |`;
      const isSecondSep = block[1].every(c => /^[\-\:\s]+$/.test(c));

      if (isSecondSep) {
        block.forEach(cols => out.push(`| ${cols.join(' | ')} |`));
      } else {
        const firstJoined = block[0].join(' ');
        const looksLikeScoreData = colCount === 4 && /(pilihan ganda|menjodohkan|isian|uraian)/i.test(firstJoined) && !/jenis soal/i.test(firstJoined);
        const looksLikePredikatData = colCount === 2 && /(\d+\s*[-–]\s*\d+|<\s*\d+)/.test(block[0][0]) && !/nilai|rentang|interval/i.test(firstJoined);

        if (looksLikeScoreData) {
          out.push('| Jenis Soal | Jumlah Soal | Skor per Soal | Skor Maksimal |');
          out.push(sepRow);
          block.forEach(cols => out.push(`| ${cols.join(' | ')} |`));
        } else if (looksLikePredikatData) {
          out.push('| Rentang Nilai | Predikat |');
          out.push(sepRow);
          block.forEach(cols => out.push(`| ${cols.join(' | ')} |`));
        } else {
          out.push(`| ${block[0].join(' | ')} |`);
          out.push(sepRow);
          block.slice(1).forEach(cols => out.push(`| ${cols.join(' | ')} |`));
        }
      }
      i = j;
    } else {
      out.push(lines[i]);
      i++;
    }
  }

  return out.join('\n');
}


function sanitizeDocumentLine(line, isExamDoc) {
  let out = String(line || '');
  // Perbaiki typo kapitalisasi pada judul petunjuk soal
  out = out.replace(/\bpetunjukan\b/gi, 'PETUNJUK');

  // Ubah panah teks (->, -->, <-->) menjadi panah satu arah yang rapi (→)
  out = out.replace(/\s*(?:<-->|-->|->)\s*/g, ' → ');

  // Sembunyikan label tingkat kesulitan/kognitif di awal soal pada lembar ujian/LKPD siswa
  if (isExamDoc) {
    out = out.replace(
      /^(\s*(?:[\-\*\u2022]\s*)?(?:\d+[\.\)]\s*)?)(?:\*\*)?[\(\[]\s*(?:sangat\s*mudah|mudah|sedang|sulit|sukar|hots|l[1-3]|c[1-6](?:\s*[-–]\s*c[1-6])?|paud(?:\s*\/\s*tk)?|tk)\s*[\)\]](?:\*\*)?\s*/i,
      '$1'
    );
  }
  return out;
}



function stripExamMetaPreamble(rawText, isExamDoc) {
  if (!isExamDoc) return normalizeLooseTables(rawText);
  const lines = String(rawText || '').split('\n');
  let startIdx = 0;
  while (startIdx < lines.length && startIdx < 20) {
    const trimmed = lines[startIdx].trim();
    if (!trimmed || /^[\-\*_]{3,}$/.test(trimmed)) {
      startIdx++;
      continue;
    }
    const plain = trimmed.replace(/^[#>\-\*\s]+/, '').replace(/[\*_]/g, '').trim();
    const isRedundantTitle = /^(?:asesmen\s+(?:sumatif|formatif|diagnostik)|lembar\s+kerja\s+peserta\s+didik|lkpd\b|penilaian\s+(?:harian|tengah|akhir)|ulangan\s+|soal\s+)/i.test(plain) && plain.length < 110;
    const isMetaLine = /^(?:(?:[a-z]\.\s+)?(?:identitas(?:\s+\w+)?|informasi umum)\s*:?|(?:nama penyusun|penyusun|nama guru|guru|instansi|satuan pendidikan|sekolah|mata pelajaran|mapel|fase\s*\/\s*kelas|kelas\s*\/\s*fase|kelas|fase|topik|materi(?: pokok| pembelajaran)?|lingkup materi|hari\s*\/\s*tanggal|tanggal|alokasi waktu|waktu|tahun ajaran|tahun pelajaran|semester|kurikulum|jumlah soal|bentuk soal)(?:\s*\/\s*[^:]+)?\s*:)/i.test(plain);
    if (isRedundantTitle || isMetaLine) {
      startIdx++;
      continue;
    }
    break;
  }
  return normalizeLooseTables(lines.slice(startIdx).join('\n'));
}



/* ==========================================================================
 * F16 | api (KONEKSI SERVER / DATABASE)
 * ========================================================================== */
async function api(action, params = {}) {
  try {
    switch (action) {
      case 'resetPassword':
        await sendPasswordResetEmail(auth, params.email);
        return true;
      
      case 'register':
        const userCredential = await createUserWithEmailAndPassword(auth, params.email, params.password);
        const newUser = userCredential.user;
        
        const settingsSnapReg = await getDoc(doc(db, "Settings", "global"));
        let initialToken = 0;
        if (settingsSnapReg.exists()) {
          const s = settingsSnapReg.data();
          if (s.bonusEnabled) initialToken = Number(s.bonusAmount) || 0;
        }
        
        const registerData = { 
          email: params.email, 
          name: params.name, 
          school: params.school, 
          whatsapp: params.whatsapp,
          role: 'guru', 
          active: true, 
          tokenBalance: initialToken, 
          dailyQuota: 10
        };
        await setDoc(doc(db, "Users", params.email), registerData);
       return { token: params.email, user: registerData };

      case 'login':
        const loginCredential = await signInWithEmailAndPassword(auth, params.email, params.password);
        
        const userRefLogin = doc(db, "Users", params.email);
        const userSnapLogin = await getDoc(userRefLogin);
        
        if (!userSnapLogin.exists()) throw new Error("Profil pengguna tidak ditemukan di dalam sistem.");
        const userData = userSnapLogin.data();
        if (userData.active === false) throw new Error("Akun Anda sedang dinonaktifkan. Silakan hubungi Administrator.");
        
       return { token: params.email, user: userData };

     case 'boot':
        const userRef = doc(db, "Users", state.token);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) throw new Error("Sesi login Anda sudah berakhir. Silakan masuk ulang.");
        const bootUserData = userSnap.data();

        const provQ = query(collection(db, "Providers"), where("enabled", "==", true));
        const provSnap = await getDocs(provQ);
        const activeProviders = provSnap.docs.map(d => d.data());

        const docsRefBoot = collection(db, "Documents");
        const qDocsBoot = bootUserData.role === 'admin'
          ? docsRefBoot
          : query(docsRefBoot, where("owner", "==", bootUserData.email));
        const docsSnapBoot = await getDocs(qDocsBoot);
		
        const userDocs = docsSnapBoot.docs.map(d => {
           const data = d.data();
           return { id: data.id, title: data.title, type: data.type, provider: data.provider, owner: data.owner, updated: data.updated, created: data.created, revision: data.revision, deleted: data.deleted || false, favorite: data.favorite || false };
        }).sort((a, b) => b.updated - a.updated);

        const settingsRefBoot = doc(db, "Settings", "global");
        const settingsSnapBoot = await getDoc(settingsRefBoot);
        
        // PERBAIKAN: Jadikan limit global sebagai satu-satunya penentu kuota di dashboard
        const globalLimit = settingsSnapBoot.exists() ? settingsSnapBoot.data().dailyLimit : 50;
        const userDailyLimit = globalLimit;
        
        // Pastikan Dashboard membaca jumlah 'Klik' (usedToday), bukan jumlah dokumen
        const todayStr = new Date().toLocaleDateString('id-ID');
        let displayUsed = bootUserData.usedToday || 0;
        
        // Jika hari sudah berganti tapi user belum melakukan generate, tampilkan 0 di dashboard
        if (bootUserData.lastResetDate !== todayStr) {
            displayUsed = 0; 
        }

        const appCatalog = buildAppCatalog();

return {
          user: bootUserData,
          catalog: appCatalog,
          providers: activeProviders,
          documents: userDocs,
          usage: { used: displayUsed, limit: userDailyLimit } // <-- Gunakan userDailyLimit
        };

      case 'adminData':
        const usersListSnap = await getDocs(collection(db, "Users"));
        const usersList = usersListSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        
        const allProvSnap = await getDocs(collection(db, "Providers"));
        const provList = allProvSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        
        const defaultProv = ['gemini', 'openai', 'claude'];
        const finalProv = defaultProv.map(id => {
          return provList.find(p => p.id === id) || { id, model: '', key: '', enabled: false, configured: false };
        });

       const settingsSnapAdmin = await getDoc(doc(db, "Settings", "global"));
       const adminSettings = settingsSnapAdmin.exists() ? settingsSnapAdmin.data() : { dailyLimit: 10, bonusEnabled: false, bonusAmount: 0 };

        const logsSnap = await getDocs(collection(db, "Logs"));
        const logsList = logsSnap.docs.map(d => d.data()).sort((a, b) => b.created - a.created).slice(0, 200);

        return { users: usersList, providers: finalProv, settings: adminSettings, logs: logsList };

      case 'saveProvider':
        const provRef = doc(db, "Providers", params.id);
        const provData = { id: params.id, model: params.model, enabled: params.enabled };
        if (params.key && !params.clear) {
          provData.key = params.key;
          provData.configured = true;
        } else if (params.clear) {
          provData.key = '';
          provData.configured = false;
        }
        await setDoc(provRef, provData, { merge: true });
        return true;
		
      case 'testProvider':
        const testProvRef = doc(db, "Providers", params.id);
        const testProvSnap = await getDoc(testProvRef);
        if (!testProvSnap.exists() || !testProvSnap.data().key) {
          throw new Error("Konfigurasi layanan belum lengkap. Silakan hubungi Administrator.");
        }
        const apiKey = testProvSnap.data().key;
        const modelName = testProvSnap.data().model || 'gemini-3.8-flash';
        
        if (params.id === 'gemini') {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: "Halo, balas dengan kalimat singkat: 'Koneksi ke sistem AI berhasil!' jika kamu menerima pesan ini." }] }]
            })
          });
          const data = await response.json();
          if (!response.ok) throw new Error("Gagal terhubung ke layanan cerdas. Silakan coba lagi.");
          return { text: data.candidates[0].content.parts[0].text };
        } else {
          throw new Error(`Pengujian layanan ini belum tersedia di sistem.`);
        }
		
		
		case 'refineText':
        const refProvRef = doc(db, "Providers", params.provider || 'gemini');
        const refProvSnap = await getDoc(refProvRef);
        if (!refProvSnap.exists() || !refProvSnap.data().key) throw new Error("Sistem AI belum siap digunakan.");
        
        const rApiKey = refProvSnap.data().key;
        const rModel = refProvSnap.data().model || (params.provider === 'openai' ? 'gpt-4o' : params.provider === 'claude' ? 'claude-3-5-sonnet-20241022' : 'gemini-3.8-flash');
        
        const rPrompt = `Sebagai asisten pendidikan profesional, perbaiki dan rapikan teks berikut agar tata bahasa dan strukturnya lebih baik. Hanya berikan hasil perbaikannya saja tanpa menambahkan kalimat pembuka atau penutup:\n\n${params.text}`;
        
        let rFullText = "";
        
        if (params.provider === 'gemini' || !params.provider) {
          const rResp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${rModel}:generateContent?key=${rApiKey}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: rPrompt }] }] })
          });
          const rData = await rResp.json();
          if (!rResp.ok) throw new Error(rData.error?.message || "Gagal memperbaiki teks dari Gemini.");
          rFullText = rData.candidates[0].content.parts[0].text;
        } 
        else if (params.provider === 'openai') {
          const rResp = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${rApiKey}` },
            body: JSON.stringify({ model: rModel, messages: [{ role: 'user', content: rPrompt }] })
          });
          const rData = await rResp.json();
          if (!rResp.ok) throw new Error("Gagal memperbaiki teks dari OpenAI.");
          rFullText = rData.choices[0].message.content;
        } 
        else if (params.provider === 'claude') {
          const rResp = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': rApiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
            body: JSON.stringify({ model: rModel, max_tokens: 1500, messages: [{ role: 'user', content: rPrompt }] })
          });
          const rData = await rResp.json();
          if (!rResp.ok) throw new Error("Gagal memperbaiki teks dari Claude.");
          rFullText = rData.content[0].text;
        }
        
        return { text: rFullText };
		
		
		
		
case 'generateImage':
        // Mengamankan prompt dengan menyaring karakter aneh atau spasi menjadi format URL yang valid
        const safePrompt = String(params.prompt || '')
          .trim()
          .replace(/[\n\r]/g, ' ')
          .replace(/\s+/g, ' ');

        if (safePrompt.length < 5) {
          throw new Error("Deskripsi gambar terlalu singkat untuk diproses AI.");
        }

        // Kita gunakan pola generator gambar acak unik (seed) berbasis waktu dan teks agar hasilnya selalu bervariasi dan segar
        const randomSeed = Math.floor(Math.random() * 999999);
        
        // Memastikan karakter kurung di-encode agar tidak merusak format markdown gambar saat diekspor
        const encodedPrompt = encodeURIComponent(safePrompt).replace(/\(/g, '%28').replace(/\)/g, '%29');
        const imageGenerateUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=512&height=512&nologo=true&seed=${randomSeed}`;
        
        // Kembalikan URL langsung. URL ini dapat langsung dipasang ke draf Markdown.
        return { imageUrl: imageGenerateUrl };
		

case 'generate':
        const genProvRef = doc(db, "Providers", params.provider || 'gemini');
        const genProvSnap = await getDoc(genProvRef);
        if (!genProvSnap.exists() || !genProvSnap.data().key) {
          throw new Error(`Sistem AI belum siap digunakan. Silakan hubungi Administrator.`);
        }
        const apiKeyGen = genProvSnap.data().key;
        const modelNameGen = genProvSnap.data().model || (params.provider === 'openai' ? 'gpt-4o' : params.provider === 'claude' ? 'claude-3-5-sonnet-20241022' : 'gemini-3.8-flash');

        const levelStr = String(params.level || '');
        const subjectStr = String(params.subject || '');
        const isPaudTk = /\b(paud|tk|ra|kb|taman\s*kanak|kelompok\s*bermain)\b/i.test(levelStr);
        const isLowerGrade = !isPaudTk && /kelas\s*[12]\b|fase\s*a\b/i.test(levelStr);
        const isMidElementary = /kelas\s*[34]\b|fase\s*b\b/i.test(levelStr);
        const isUpperElementary = /kelas\s*[56]\b|fase\s*c\b/i.test(levelStr);
        const isJuniorHigh = /kelas\s*[789]\b|fase\s*d\b|smp|mts/i.test(levelStr);
        const isSeniorHigh = /kelas\s*(10|11|12)\b|fase\s*(e|f)\b|sma|smk|ma/i.test(levelStr);

        let levelPedagogyInstruction = "";
        if (isPaudTk) {
          levelPedagogyInstruction = `KALIBRASI MUTLAK — JENJANG PAUD / TK / RA (USIA 4–6 TAHUN — SANGAT MUDAH):
- Gunakan bahasa bermain yang ceria, hangat, konkret, dan kalimat super pendek (maksimal 5–8 kata) agar cocok dibacakan lisan oleh guru.
- DILARANG KERAS membuat materi atau soal yang sulit, agak sulit, abstrak, berhitung di atas angka 10, bacaan panjang, maupun soal HOTS (C4–C6).
- Fokus HANYA pada pengenalan dasar yang sangat akrab bagi anak usia dini: huruf A–Z, berhitung benda 1–10, warna, bentuk dasar, hewan, buah, anggota tubuh, keluarga, dan pembiasaan baik sehari-hari.
- Jika terdapat soal pilihan ganda, WAJIB gunakan tepat 3 pilihan jawaban (A., B., C.) yang masing-masing HANYA 1–2 kata sederhana.
- Khusus mata pelajaran Bahasa Inggris atau bahasa asing, gunakan pertanyaan Bahasa Indonesia super singkat (contoh: "Bahasa Inggrisnya warna merah adalah ...") dengan pilihan 1 kata dasar (Red / Blue / Yellow).`;
        } else if (isLowerGrade) {
          levelPedagogyInstruction = `KALIBRASI TINGKAT KESULITAN — KELAS 1–2 SD/MI (FASE A):
- Gunakan kalimat sangat pendek, konkret, sederhana, dan akrab dengan pengalaman sehari-hari anak usia 6–8 tahun.
- Hindari istilah abstrak atau kalimat majemuk yang berbelit.
- Untuk soal pilihan ganda, WAJIB gunakan tepat 3 pilihan jawaban (A., B., C.) agar tidak membingungkan siswa.
- Khusus mata pelajaran Bahasa Inggris atau bahasa asing, gunakan kalimat pengantar/pertanyaan dalam Bahasa Indonesia singkat dan jelas (contoh: "Bahasa Inggrisnya 'selamat pagi' adalah ..." atau "Arti kata 'Book' adalah ..."), sedangkan kosakata sasaran atau pilihan jawabannya menggunakan kata/frasa dasar 1–2 kata.`;
        } else if (isMidElementary) {
          levelPedagogyInstruction = `KALIBRASI TINGKAT KESULITAN — KELAS 3-4 SD/MI (FASE B):
- Gunakan bahasa Indonesia yang jelas, komunikatif, dan terstruktur untuk usia 8–10 tahun.
- Padukan pemahaman konsep dasar (C1–C2) dengan penerapan sederhana (C3) melalui contoh sehari-hari yang wajar.
- Gunakan 4 pilihan jawaban (A., B., C., D.) untuk pilihan ganda.`;
        } else if (isUpperElementary) {
          levelPedagogyInstruction = `KALIBRASI TINGKAT KESULITAN — KELAS 5-6 SD/MI (FASE C):
- Gunakan bahasa baku yang rapi dan mudah dipahami usia 10–12 tahun.
- Seimbangkan soal pemahaman konsep, penerapan (C3), serta penalaran/analisis bertahap (C4) sesuai kompetensi fase akhir SD/MI.
- Gunakan 4 pilihan jawaban (A., B., C., D.) untuk pilihan ganda.`;
        } else if (isJuniorHigh) {
          levelPedagogyInstruction = `KALIBRASI TINGKAT KESULITAN — SMP/MTs (FASE D):
- Gunakan terminologi akademik yang tepat sesuai mata pelajaran untuk usia 12–15 tahun.
- Tekankan pemahaman konsep, pemecahan masalah terstruktur, dan analisis data/kasus (C3–C4) dengan pengecoh pilihan ganda yang logis.
- Gunakan 4 pilihan jawaban (A., B., C., D.) untuk pilihan ganda.`;
        } else if (isSeniorHigh) {
          levelPedagogyInstruction = `KALIBRASI TINGKAT KESULITAN — SMA/SMK/MA (FASE E-F):
- Gunakan bahasa ilmiah/akademik yang matang, presisi, dan sesuai karakteristik tingkat lanjut.
- Utamakan analisis kritis, evaluasi, dan pemecahan masalah kontekstual/kompleks (C4–C6) tanpa mengabaikan ketepatan konsep inti.
- Gunakan 4 atau 5 pilihan jawaban (A.–D. atau A.–E.) secara konsisten.`;
        } else {
          levelPedagogyInstruction = `KALIBRASI TINGKAT KESULITAN: Sesuaikan kedalaman bahasa, kosakata, dan tingkat kognitif dengan jenjang "${levelStr || 'Umum'}" secara proporsional.`;
        }

        const isEnglishElementaryBasic = /inggris|english/i.test(subjectStr) && (isPaudTk || /kelas\s*[123]\b|fase\s*a\b/i.test(levelStr));
        if (isEnglishElementaryBasic) {
          levelPedagogyInstruction += `
ATURAN KHUSUS BAHASA INGGRIS PAUD–KELAS 3 (SANGAT MUDAH):
- Gunakan kalimat pertanyaan dalam Bahasa Indonesia yang sangat pendek dan sederhana.
- Fokus HANYA pada materi dasar yang sangat mudah: berhitung angka (one, two, three...), terjemahan 1–2 kata (Inggris ke Indonesia atau sebaliknya), warna, sapaan (Good morning, Thank you), benda di kelas, buah, hewan, atau anggota tubuh.
- Contoh bentuk soal yang WAJIB diikuti:
  • "Bahasa Inggrisnya angka 5 adalah ..." (pilihan: Five / Four / Six)
  • "Arti kata 'Book' adalah ..." (pilihan: Pensil / Buku / Meja)
  • "Bahasa Inggrisnya 'Selamat pagi' adalah ..."
  • "3 + 2 = ... (dalam Bahasa Inggris)"
- DILARANG membuat paragraf bacaan panjang, dialog rumit, atau soal tata bahasa (grammar/tenses).`;
        }

        const menuConfig = getMenuConfig(params.type);
        const opsiPG = (isPaudTk || isLowerGrade) ? '(A., B., C.)' : '(A., B., C., D.)';
        const formattedDocDate = params.doc_date ? formatIndoDate(params.doc_date) : '';

        const isVisualHeavySubject = menuConfig.allowSvg && /\b(matematika|ipas|ipa|fisika|kimia|biologi|geografi|informatika|tik|denah|peta|grafik|pecahan|bangun datar|bangun ruang|rangkaian listrik|ekosistem|tata surya)\b/i.test(
          `${subjectStr} ${params.topic || ''}`
        );

       const svgInstruction = isVisualHeavySubject
          ? `STANDAR ILUSTRASI 2D MINIMALIS GAYA BUKU CETAK MODERN:
- Sisipkan kode <svg xmlns="http://www.w3.org/2000/svg" width="320" height="140" viewBox="0 0 320 140">...</svg> HANYA pada butir soal yang benar-benar merujuk gambar (contoh: "Perhatikan gambar berikut!"). JANGAN menyisipkan gambar pada soal hafalan/konsep umum yang tidak membutuhkan visual.
- POSISI WAJIB: Letakkan <svg> tepat di bawah kalimat pertanyaan dan SEBELUM opsi pilihan jawaban (A., B., C., D.). DILARANG KERAS meletakkan <svg> di bawah opsi D atau menggantung di antara dua nomor soal.
- DESAIN BERSIH & PADAT MENYATU DENGAN KERTAS:
  1. DILARANG menggambar bingkai kotak luar atau latar abu-abu (<rect> pembungkus). Biarkan latar belakang transparan/putih bersih menyatu langsung dengan kertas.
  2. Sesuaikan tinggi height dan viewBox dengan bentuk objek (misalnya 320x100 untuk gambar mendatar seperti magnet/garis bilangan, atau 320x150 untuk bangun ruang/diagram) agar TIDAK ada ruang kosong lebar di atas maupun bawah gambar.
  3. Gunakan gaya vektor buku pelajaran modern yang minimalis: isi bangun dengan warna pastel lembut (biru muda #e0f2fe, hijau muda #dcfce7, kuning lembut #fef3c7, atau merah muda #fee2e2) dan garis tepi tegas rapi (stroke="#0f172a" stroke-width="2").
  4. TIPOGRAFI PRESISI: Gunakan font-family="Arial, sans-serif" font-size="13" font-weight="600" fill="#0f172a" text-anchor="middle". Beri jarak yang cukup antara angka ukuran dan sisi bangun agar tidak pernah menumpuk.
  5. TANDA GEOMETRI: Jika menggambar bangun sama kaki/sama sisi/siku-siku, tambahkan tanda garis sama panjang kecil atau kotak sudut siku-siku yang presisi.
  6. KHUSUS PECAHAN / BAGIAN DIARSIR: Gambar setiap potongan sebagai elemen <path> atau <rect> TERPISAH. Isi bagian diarsir dengan #38bdf8 atau #60a5fa dan bagian kosong dengan #ffffff, bergaris tepi stroke="#0f172a" stroke-width="1.8", agar jumlah potongan 100% akurat.
  7. AKURASI & LARANGAN TABEL: Semua angka di dalam SVG WAJIB 100% sama dengan teks soal. DILARANG menggambar tabel data di dalam <svg>, dan DILARANG menaruh kode <svg> di dalam sel tabel Markdown (|...|); letakkan selalu pada baris sendiri di luar tabel.
- JANGAN membungkus <svg> dengan tanda backtick (\`\`\`). Gunakan notasi pangkat biasa seperti cm^2, cm^3, atau simbol standar (×, ÷, √).`
          : `ATURAN VISUAL:
- DILARANG menyisipkan kode <svg> maupun URL gambar eksternal pada dokumen ini.
- Sajikan seluruh isi berbasis teks dan tabel Markdown yang bersih, rapi, dan siap cetak.`;

        const promptText = buildMenuPrompt({
          params,
          user: state.user,
          levelPedagogyInstruction,
          opsiPG,
          formattedDocDate,
          svgInstruction
        });

        let fullText = "";

        const activeProvider = params.provider || 'gemini';
        let response;

        if (activeProvider === 'gemini') {
          response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelNameGen}:streamGenerateContent?alt=sse&key=${apiKeyGen}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
          });
        } 
        else if (activeProvider === 'openai') {
          response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKeyGen}` },
            body: JSON.stringify({ model: modelNameGen, messages: [{ role: 'user', content: promptText }], stream: true })
          });
        } 
        else if (activeProvider === 'claude') {
          response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-api-key': apiKeyGen, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
            body: JSON.stringify({ model: modelNameGen, max_tokens: 4000, messages: [{ role: 'user', content: promptText }], stream: true })
          });
        } else {
          throw new Error(`Sistem pengolah ini tidak dikenali.`);
        }

        if (!response.ok) throw new Error("Sistem gagal merespons. Silakan coba lagi.");

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          buffer += decoder.decode(value, { stream: true });
          let newlineIndex;
          
          while ((newlineIndex = buffer.indexOf('\n')) >= 0) {
            let line = buffer.slice(0, newlineIndex).trim();
            buffer = buffer.slice(newlineIndex + 1);
            
            if (line.startsWith('data:')) {
              const dataStr = line.substring(5).trim();
              if (dataStr === "[DONE]" || !dataStr) continue;
              
              try {
                const data = JSON.parse(dataStr);
                let textPiece = "";
                
                if (activeProvider === 'gemini' && data.candidates && data.candidates[0].content?.parts[0]?.text) {
                  textPiece = data.candidates[0].content.parts[0].text;
                } else if (activeProvider === 'openai' && data.choices && data.choices[0].delta?.content) {
                  textPiece = data.choices[0].delta.content;
                } else if (activeProvider === 'claude' && data.type === 'content_block_delta' && data.delta?.text) {
                  textPiece = data.delta.text;
                }
                
                if (textPiece) {
                  fullText += textPiece;
                  if (params.onUpdate) params.onUpdate(textPiece); 
                }
              } catch (e) {
                 
              }
            }
          }
        }

        const updateRef = doc(db, "Documents", params.docId);
        await setDoc(updateRef, { content: fullText, updated: Date.now() }, { merge: true });

        return { text: fullText };

      case 'saveDocument':
        const saveDocRef = doc(db, "Documents", params.id);
        await setDoc(saveDocRef, {
          title: params.title,
          content: params.text,
          updated: Date.now(),
          revision: params.revision + 1
        }, { merge: true });
        const updatedSnap = await getDoc(saveDocRef);
        return updatedSnap.data();

     case 'listDocuments':
        const docsRef = collection(db, "Documents");
        const qDocs = state.user.role === 'admin'
          ? docsRef
          : query(docsRef, where("owner", "==", state.user.email));
        const docsSnap = await getDocs(qDocs);
		
        return docsSnap.docs.map(docSnap => {
          const data = docSnap.data();
          return { id: data.id, title: data.title, type: data.type, provider: data.provider, owner: data.owner, updated: data.updated, revision: data.revision, deleted: data.deleted || false, favorite: data.favorite || false };
        }).sort((a, b) => b.updated - a.updated);

      case 'readDocument':
        const readRef = doc(db, "Documents", params.id);
        const readSnap = await getDoc(readRef);
        if (!readSnap.exists()) throw new Error("Dokumen tidak ditemukan di dalam sistem.");
        const readData = readSnap.data();
       
	   return {
          doc: {
            id: readData.id,
            title: readData.title,
            type: readData.type,
            provider: readData.provider,
            owner: readData.owner,
            subject: readData.subject || '',
            level: readData.level || '',
            duration: readData.duration || '',
			doc_date: readData.doc_date || '',
            formInputs: readData.formInputs || null,
            updated: readData.updated,
            revision: readData.revision,
            deleted: readData.deleted,
            favorite: readData.favorite
          },
          text: readData.content
        };

      case 'trashDocument':
        const trashRef = doc(db, "Documents", params.id);
        await setDoc(trashRef, { deleted: params.value, updated: Date.now() }, { merge: true });
        const trashSnap = await getDoc(trashRef);
        return trashSnap.data();
		
		case 'deletePermanently':
        const batch = writeBatch(db);
        params.ids.forEach(id => {
          batch.delete(doc(db, "Documents", id));
        });
        await batch.commit();
        return true;

      case 'favoriteDocument':
        const favRef = doc(db, "Documents", params.id);
        await setDoc(favRef, { favorite: params.value, updated: Date.now() }, { merge: true });
        const favSnap = await getDoc(favRef);
        return favSnap.data();

case 'updateProfile':
        await updateDoc(doc(db, "Users", params.email), {
          name: params.name,
          school: params.school,
          region: params.region,
          address: params.address,
          phone: params.phone,
          city: params.city || '',
          nip: params.nip || '',
          principalName: params.principalName || '',
          principalNip: params.principalNip || '',
          logoLeft: params.logoLeft || '',
          logoRight: params.logoRight || ''
        });
        if (params.newPassword && params.newPassword.trim() !== '') {
          await updatePassword(auth.currentUser, params.newPassword);
        }
        return true;

      case 'saveUser':
        const userDocRef = params.id ? doc(db, "Users", params.id) : doc(collection(db, "Users"));
        const newUserData = { email: params.email, name: params.name, school: params.school || '', role: params.role, active: params.active };
        await setDoc(userDocRef, newUserData, { merge: true });
        return true;

      case 'deleteUser':
        const batchDelUser = writeBatch(db);
        batchDelUser.delete(doc(db, "Users", params.id));
        await batchDelUser.commit();
        return true;

      case 'saveSettings':
        const settingsRef = doc(db, "Settings", "global");
        await setDoc(settingsRef, { 
          dailyLimit: Number(params.dailyLimit),
          bonusEnabled: params.bonusEnabled,
          bonusAmount: Number(params.bonusAmount)
        }, { merge: true });
        return true;

     case 'logActivity':
        const logRef = doc(collection(db, "Logs"));
        await setDoc(logRef, {
          id: logRef.id,
          email: state.user.email,
          action: params.action,
          target: params.target,
          created: Date.now()
        });
        return true;

     case 'logout':
        await signOut(auth);
        return true;

      default:
        throw new Error("Tindakan tidak dapat diproses oleh sistem saat ini.");
    }
  } catch (error) {
    throw error;
  }
}



/* ==========================================================================
 * KELOMPOK AUTENTIKASI & SESI (F17 - F21)
 * Deskripsi: Mengelola penyimpanan token pengguna di peramban, rendering
 *            layar login, verifikasi login, dan memuat data awal (boot).
 * ========================================================================== */
function clearSession() {
  localStorage.removeItem(CONFIG.SESSION_KEY);
  localStorage.removeItem(CONFIG.CACHE_KEY);
  state.token = '';
  state.user = null;
  state.editor = null;
  state.dirty = false;
  document.body.classList.remove('menu-open');
}





function renderLogin() {
  $('#app').innerHTML = `
    <main class="login" id="content">
      <section class="login-hero">
        <div class="login-brand">
          <span class="brand-mark" aria-hidden="true">✦</span>
          <div class="login-brand-text">
            <span class="login-brand-name">EduPlan AI</span>
          </div>
        </div>
        <span class="eyebrow">✦ SMART EDUCATOR WORKSPACE</span>
        <h1>Lebih sedikit administrasi.<br>Lebih banyak inspirasi.</h1>
        <p>Susun perangkat ajar, rencanakan pembelajaran, dan kelola dokumen dalam satu ruang kerja.</p>
        <div class="login-points"><span>Keamanan Standar Industri</span><span>Sistem Multi-AI</span><span>Cloud Terenkripsi</span></div>
      </section>

      <section class="login-panel" style="flex-direction: column;">
        <div class="login-box" id="login-form-container">
          <h1>Selamat datang 👋</h1>
          <p class="muted">Masuk ke ruang kerja dengan email dan sandi Anda.</p>
          <form data-form="login">
            ${field('email', 'Alamat email', '', {type: 'email', required: true, max: 254, autocomplete: 'email', placeholder: 'Masukkan email'})}
            <label class="field" style="position: relative;">
              <span>Kata sandi</span>
              <input name="password" type="password" required maxlength="100" placeholder="Masukkan password" style="padding-right: 40px;">
              <button type="button" data-action="toggle-password" style="position: absolute; right: 10px; bottom: 8px; background: transparent; border: none; cursor: pointer; padding: 4px; color: #64748b; display: flex; align-items: center;" title="Lihat/Sembunyikan">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none;"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              </button>
            </label>

            <div style="text-align: right; margin-top: -8px; margin-bottom: 16px;">
              <button type="button" data-action="forgot-password" style="background: transparent; border: none; color: #4f46e5; font-size: 0.85rem; font-weight: 600; cursor: pointer; padding: 0; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.8'" onmouseout="this.style.opacity='1'">Lupa kata sandi?</button>
            </div>

            <button type="submit" class="btn btn-primary full">Masuk ke ruang kerja →</button>
          </form>
          <div style="margin-top: 24px; text-align: center; border-top: 1px solid rgba(128,128,128,0.2); padding-top: 20px;">
            <p style="font-size: 0.9rem; color: #64748b; margin-bottom: 12px;">Belum memiliki akun?</p>
            <button type="button" class="btn btn-outline full" onclick="document.getElementById('login-form-container').style.display='none'; document.getElementById('register-form-container').style.display='block';">Daftar Akun Baru</button>
          </div>
        </div>

        <div class="login-box" id="register-form-container" style="display: none;">
          <h1>Buat Akun Baru 🚀</h1>
          <p class="muted">Lengkapi data diri Anda untuk membuat ruang kerja.</p>
          <form data-form="register">
            <div class="form-grid">
              ${field('name', 'Nama lengkap', '', {required: true, max: 100, full: true, placeholder: 'Masukkan nama lengkap'})}
              ${field('school', 'Nama instansi/sekolah', '', {required: true, max: 150, placeholder: 'Masukkan nama sekolah'})}
              ${field('whatsapp', 'No. WhatsApp', '', {type: 'tel', required: true, max: 20, placeholder: 'Contoh: 08123456789'})}
              ${field('email', 'Alamat email', '', {type: 'email', required: true, max: 254, full: true, placeholder: 'Masukkan email'})}
              <label class="field span-2" style="position: relative;">
                <span>Buat kata sandi</span>
                <input name="password" type="password" required maxlength="100" placeholder="Masukkan password (minimal 6 karakter)" style="padding-right: 40px;">
                <button type="button" data-action="toggle-password" style="position: absolute; right: 10px; bottom: 8px; background: transparent; border: none; cursor: pointer; padding: 4px; color: #64748b; display: flex; align-items: center;" title="Lihat/Sembunyikan">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none;"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                </button>
              </label>
            </div>
            <button type="submit" class="btn btn-primary full mt-20">Daftar Sekarang →</button>
          </form>
          <div style="margin-top: 24px; text-align: center; border-top: 1px solid rgba(128,128,128,0.2); padding-top: 20px;">
            <span style="font-size: 0.9rem; color: #64748b;">Sudah memiliki akun?</span>
            <button type="button" style="background: transparent; border: none; color: #4f46e5; font-weight: 600; font-size: 0.9rem; cursor: pointer; padding: 0 0 0 4px; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.8'" onmouseout="this.style.opacity='1'" onclick="document.getElementById('register-form-container').style.display='none'; document.getElementById('login-form-container').style.display='block';">Masuk di sini</button>
          </div>
        </div>
        
        <!-- TAMBAHAN FOOTER LOGIN -->
        <div class="login-footer" style="width: 100%; max-width: 430px; margin-top: 40px; margin-bottom: -20px;">
          EduPlan AI &copy; ${new Date().getFullYear()}<br>
          Dikembangkan oleh <a href="https://www.tiktok.com/@putramadasa" target="_blank" rel="noopener noreferrer" style="color: var(--primary); text-decoration: none; font-weight: 600; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.8'" onmouseout="this.style.opacity='1'">Tim EduPlan AI</a>
        </div>
      </section>
    </main>`;
}





async function register(form) {
  const values = formValues(form);
  if (values.password.length < 6) {
    EduNotify.toast('Kata sandi minimal 6 karakter.', {type: 'error'});
    return;
  }
  await run(async () => {
    const session = await api('register', {
      email: values.email.trim().toLowerCase(),
      password: values.password,
      name: values.name.trim(),
      school: values.school.trim(),
      whatsapp: values.whatsapp.trim()
    });
    // Otomatis masuk setelah daftar berhasil
    state.token = session.token;
    localStorage.setItem(CONFIG.SESSION_KEY, state.token);
    applyBoot(await api('boot'));
    renderShell();
    renderDashboard();
    window.Swal.fire('Pendaftaran Berhasil', 'Selamat datang di ruang kerja baru Anda!', 'success');
  }, 'Mendaftarkan akun Anda...');
}



async function login(form) {
  const values = formValues(form);
  await run(async () => {
    // Parameter password kini ditambahkan ke dalam pemanggilan API
    const session = await api('login', {
      email: values.email.trim().toLowerCase(),
      password: values.password
    });
    
    state.token = session.token;
    localStorage.setItem(CONFIG.SESSION_KEY, state.token);
    applyBoot(await api('boot'));
    renderShell();
    renderDashboard();
  }, 'Memverifikasi akun...');
}

function applyBoot(data) {
  Object.assign(state, {user: data.user, catalog: data.catalog, providers: data.providers, documents: data.documents, usage: data.usage});
  try {
    const safeCache = {
      user: data.user,
      catalog: data.catalog,
      providers: (data.providers || []).map(({ id, model, enabled }) => ({ id, model, enabled })),
      documents: data.documents,
      usage: data.usage
    };
    localStorage.setItem(CONFIG.CACHE_KEY, JSON.stringify(safeCache));
  } catch (_) {}
}

async function logout() {
  if (!(await mayLeave())) return;
  const accepted = await EduNotify.ask({
    title: 'Keluar dari ruang kerja?',
    message: 'Dokumen yang sudah disimpan tetap tersedia saat Anda masuk kembali.',
    confirmText: 'Ya, keluar', cancelText: 'Tetap di sini', icon: '↪'
  });
  if (!accepted) return;
  await run(async () => {
    try { await api('logout'); }
    finally { clearSession(); renderLogin(); }
  }, 'Keluar...');
}

/* ==========================================================================
 * KELOMPOK ANTARMUKA UTAMA & NAVIGASI (F22 - F28)
 * Deskripsi: Merender kerangka tata letak utama (bilah sisi, header), 
 *            mengatur ikon pengguna, dan mengontrol pindah halaman.
 * ========================================================================== */
function navItem(route, text, icon, extra = '') {
  return `<button type="button" class="nav-item" data-action="navigate" data-route="${route}" ${extra}>
    <span class="nav-icon" aria-hidden="true">${icon}</span>${escapeHTML(text)}</button>`;
}

function renderRoleAvatar(role) {
  const isAdmin = role === 'admin';
  const roleLabel = isAdmin ? 'Administrator' : 'Guru';
  const adminIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3 4.5 6v5.2c0 4.3 3 7.8 7.5 9.8 4.5-2 7.5-5.5 7.5-9.8V6L12 3Z"/><path d="m8.5 11.8 2.3 2.3 4.7-4.8" /></svg>`;
  const teacherIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="5.5" r="2.5" /><path d="M7.5 11a5.5 5.5 0 0 1 9 0" /><path d="M3.5 12.5c3-.7 5.8-.1 8.5 1.7 2.7-1.8 5.5-2.4 8.5-1.7v7 c-3-.7-5.8-.1-8.5 1.5 -2.7-1.6-5.5-2.2-8.5-1.5v-7Z"/><path d="M12 14.2V21" /></svg>`;
  return `<span class="role-avatar ${isAdmin ? 'role-avatar-admin' : 'role-avatar-teacher'}" role="img" aria-label="${roleLabel}" title="${roleLabel}">${isAdmin ? adminIcon : teacherIcon}</span>`;
}

function renderShell() {
  const user = state.user;
  const categories = Object.entries(state.catalog).map(([key, value]) => navItem('category', value.title, value.icon, `data-category="${key}"`)).join('');
  const admin = user.role === 'admin' ? `
    <div class="nav-title">ADMINISTRATOR</div>
    ${navItem('users', 'Manajemen pengguna', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>')}
    ${navItem('settings', 'Pengaturan AI & kuota', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>')}
    ${navItem('logs', 'Log aktivitas', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>')}` : '';
  
  $('#app').innerHTML = `
    <button class="backdrop" type="button" data-action="close-menu" aria-label="Tutup menu"></button>
    <aside class="sidebar" aria-label="Menu utama">
      <div class="brand-block">
        <span class="brand-mark" aria-hidden="true">✦</span>
        <div class="brand-text">
          <span class="brand-name">EduPlan <span class="brand-ai">AI</span></span>
          <a class="developer-credit" href="https://www.tiktok.com/@putramadasa" target="_blank" rel="noopener noreferrer" aria-label="Buka TikTok Arom Kobama, @putramadasa">
            Developed by <span>Arom Kobama</span>
          </a>
        </div>
      </div>
      <nav>
        <div class="nav-title">RUANG KERJA</div>
        ${navItem('dashboard', 'Dashboard', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>')}
        ${categories}
        <div class="nav-title">DOKUMEN</div>
        ${navItem('history', 'Riwayat dokumen', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>')}
        ${navItem('favorites', 'Favorit', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>')}
        ${navItem('trash', 'Sampah', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>')}
        ${navItem('profile', 'Profil guru & sekolah', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>')}
        ${admin}
       
	   <div class="nav-title">LAINNYA</div>
        ${navItem('help', 'Panduan penggunaan', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>')}
        <button type="button" class="nav-item" data-action="theme"><span class="nav-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg></span>Ganti tema</button>
        
        <!-- Tautan grup WA sudah diperbarui di sini -->
        <a href="https://chat.whatsapp.com/LkVwIJaLGWPLLyx6yxRDHs?s=cl&p=a&mlu=4&ilr=4&iam=2" target="_blank" rel="noopener noreferrer" class="nav-item" style="text-decoration: none;">
          <span class="nav-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg></span>Forum Diskusi WA
        </a>

        <!-- Tombol keluar berjarak di bawah -->
        <button type="button" class="nav-item" data-action="logout" style="margin-top: 32px;"><span class="nav-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg></span>Keluar</button>
        
      </nav>
	   
      <div class="sidebar-footer">Hasil AI adalah draf. Tinjau kembali isi dan rujukan sebelum digunakan.</div>
    </aside>
    
    <main class="main" style="display: flex; flex-direction: column; min-height: 100vh;">
     
	<header class="topbar" style="display: flex; justify-content: space-between; align-items: center; gap: 8px; width: 100%; overflow: hidden;">
        
        <!-- Wadah Kiri: Tombol Menu -->
        <div class="row" style="display: flex; align-items: center; gap: 10px; flex-wrap: nowrap; min-width: 0; overflow: hidden;">
          ${button('☰', 'toggle-menu', 'aria-label="Buka menu"', 'btn-outline btn-icon mobile-only')}
          
          <!-- TEKS BREADCRUMB DISEMBUNYIKAN (Agar fungsi setRoute tidak error) -->
          <span id="breadcrumb" style="display: none;">Dashboard</span>
        </div>
        
        <!-- Wadah Kanan: Lencana Guru Aktif & Profil User -->
        <div style="display: flex; align-items: center; gap: 12px; flex-shrink: 0;">
          
          <!-- LENCANA GURU AKTIF (Dipindah sebelum profil) -->
          <span id="topbar-user-badge" style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; background: rgba(16, 185, 129, 0.1); border-radius: 99px; font-size: 0.7rem; font-weight: 600; letter-spacing: 0.5px; color: #10b981; white-space: nowrap; transition: all 0.3s ease;">
            <style>@keyframes edu-spin { 100% { transform: rotate(360deg); } }</style>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="animation: edu-spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>
            MEMUAT...
          </span>

         <!-- PROFIL USER -->
          <div class="user-chip" data-action="show-profile-popup" style="margin-left: 0; cursor: pointer;" title="Lihat Profil">
            ${renderRoleAvatar(user.role)}
            <div class="user-label"><span>${escapeHTML(user.name)}</span><small>${user.role === 'admin' ? 'Administrator' : 'Guru'}</small></div>
          </div>

        </div>
        
      </header>
      
      <div class="content" id="content" tabindex="-1" style="flex: 1;"></div>
      
      <div style="margin-top: auto; padding-top: 48px;">
        <footer style="padding: 24px 32px; border-top: 1px solid rgba(128, 128, 128, 0.15); background-color: rgba(128, 128, 128, 0.02); color: var(--muted, #64748b) ; font-size: 0.85rem;">
          <div style="display: flex; flex-wrap: wrap; justify-content: center; align-items: center; max-width: 1200px; margin: 0 auto; gap: 28px;">
            
            <div style="display: flex; align-items: center; gap: 10px;">
               <span style="display: inline-block; width: 8px; height: 8px; background-color: #10b981; border-radius: 50%; box-shadow: 0 0 8px rgba(16, 185, 129, 0.4);" title="Sistem Aktif"></span>
               <span style="font-weight: 600; color: var(--text, #1e293b); letter-spacing: 0.3px;">EduPlan AI</span>
               <span>&copy; ${new Date().getFullYear()}</span>
            </div>
            
           <div style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap;">
               <!-- Badge Versi dihapus sesuai permintaan -->
               
               <span style="display: flex; align-items: center; gap: 6px;">
                 Dikembangkan oleh 
                 <a href="https://www.tiktok.com/@putramadasa" target="_blank" rel="noopener noreferrer" style="color: var(--primary, #4f46e5); text-decoration: none; font-weight: 600; display: flex; align-items: center; gap: 4px; transition: opacity 0.2s;">
                   Tim EduPlan AI
                   <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom: 1px;"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                 </a>
               </span>
            </div>
            
          </div>
        </footer>
      </div>
    </main>`;
	
	
	fetchTopbarUserCount();
}



// Fungsi mengambil total pengguna aktif (Khusus Admin)
async function fetchTopbarUserCount() {
  const badge = document.getElementById('topbar-user-badge');
  if (!badge) return;

  // Sembunyikan lencana jumlah user untuk akun non-admin (Guru)
  if (!state.user || state.user.role !== 'admin') {
    badge.style.display = 'none';
    return;
  }

  const renderBadge = (text) => {
    badge.style.display = 'inline-flex';
    badge.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg> 
      ${text}
    `;
  };

  try {
    const cachedCount = sessionStorage.getItem('eduplan_active_users');
    if (cachedCount) {
      renderBadge(`${cachedCount} GURU AKTIF`);
      return;
    }

    const statsSnap = await getDoc(doc(db, 'Settings', 'stats'));
    if (statsSnap.exists() && statsSnap.data().activeUsers !== undefined) {
      const count = statsSnap.data().activeUsers;
      sessionStorage.setItem('eduplan_active_users', String(count));
      renderBadge(`${count} GURU AKTIF`);
    } else {
      // Jika Settings/stats belum ada, Admin langsung hitung dari koleksi Users lalu simpan
      const usersSnap = await getDocs(collection(db, 'Users'));
      let count = 0;
      usersSnap.forEach(d => { if (d.data().active !== false) count++; });
      await setDoc(doc(db, 'Settings', 'stats'), { activeUsers: count }, { merge: true }).catch(() => {});
      sessionStorage.setItem('eduplan_active_users', String(count));
      renderBadge(`${count} GURU AKTIF`);
    }
  } catch (error) {
    badge.style.display = 'none';
  }
}


function setRoute(route, text, category = '') {
  state.route = route;
  state.category = category;
  $('#breadcrumb').textContent = text;
 if (document.body.classList.contains('menu-open')) document.body.classList.remove('menu-open');
  document.querySelectorAll('.nav-item[data-route]').forEach(item => {
    const active = item.dataset.route === route && (route !== 'category' || item.dataset.category === category);
    item.classList.toggle('active', active);
    if (active) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
  });
}

async function mayLeave() {
  if (!state.dirty) return true;
  const accepted = await EduNotify.ask({
    title: 'Perubahan belum disimpan',
    message: 'Dokumen ini memiliki perubahan yang belum disimpan. Jika Anda meninggalkan editor, perubahan tersebut akan hilang.',
    confirmText: 'Tinggalkan editor',
    cancelText: 'Kembali mengedit',
    danger: true
  });
  if (accepted) state.dirty = false;
  return accepted;
}

async function navigate(route, category = '', isBack = false) {
  if (!(await mayLeave())) return;
  
  // Tutup menu secara visual jika sedang terbuka
  if (document.body.classList.contains('menu-open')) {
    document.body.classList.remove('menu-open');
    // Ganti state riwayat menu agar tombol kembali di HP tidak berantakan
    if (history.state && history.state.menu === 'open') {
      history.replaceState({ action: 'navigate', route: route, category: category }, '');
      isBack = true; // Mencegah rekam riwayat ganda
    }
  }
  
  // Jika pindah secara normal (bukan lewat tombol kembali), rekam riwayatnya
  if (!isBack) {
    if (route === 'category') {
      history.pushState({ action: 'navigate', route: route, category: category }, '');
    } else {
      history.pushState({ action: 'navigate', route: route }, '');
    }
  }
  
  if (route === 'dashboard') {
    renderDashboard();
    api('boot').then(freshData => {
      applyBoot(freshData);
      if (state.route === 'dashboard') renderDashboard();
    }).catch(() => {});
    return;
  }
  if (route === 'category') return renderCategory(category);
  if (route === 'profile') return renderProfile();
  if (route === 'help') return renderHelp();
  if (['history', 'favorites', 'trash'].includes(route)) {
    await run(async () => {
      state.documents = await api('listDocuments');
      state.filters = {query: '', type: '', provider: '', page: 1};
      renderHistory(route);
    }, 'Memuat dokumen...');
    return;
  }
  if (['users', 'settings', 'logs'].includes(route)) {
    await run(async () => {
      state.admin = await api('adminData');
      if (route === 'users') renderUsers();
      if (route === 'settings') renderSettings();
      if (route === 'logs') renderLogs();
    }, 'Memuat data admin...');
  }
}


function pageHead(heading, description) {
  return `<div class="page-head"><h1>${escapeHTML(heading)}</h1><p>${escapeHTML(description)}</p></div>`;
}

/* ==========================================================================
 * KELOMPOK HALAMAN DASHBOARD & KATEGORI (F29 - F30)
 * Deskripsi: Halaman beranda yang menampilkan statistik penggunaan AI, 
 *            dan halaman daftar menu untuk membuat perangkat ajar baru.
 * ========================================================================== */
function renderDashboard() {
  setRoute('dashboard', 'Dashboard');
  const documents = state.documents.filter(doc => !doc.deleted);
  const tokenBalance = state.user.tokenBalance || 0;
  const aiLabel = state.user.role === 'admin' ? 'Provider AI aktif' : 'Mesin AI aktif';

  const stats = [
    ['Sisa Saldo Token', tokenBalance.toLocaleString('id-ID')],
    ['Dokumen tersimpan', documents.length],
    [aiLabel, state.providers.length],
    ['Percobaan generate hari ini', `${state.usage.used} / ${state.usage.limit}`]
  ];
  
  const cards = Object.entries(state.catalog).map(([key, category]) => `
    <button type="button" class="card tile" data-action="navigate" data-route="category" data-category="${key}">
      <span class="tile-icon">${category.icon}</span>
      <h2>${escapeHTML(category.title)}</h2>
      <p>${category.items.length} jenis dokumen untuk mendukung kegiatan pembelajaran.</p>
      <span class="tile-link">Buka generator →</span>
    </button>`).join('');
    
  $('#content').innerHTML = `<div class="stack">
   <section class="hero">
      <span class="eyebrow">✦ AI TEACHING CO-PILOT</span>
      <h1>Selamat berkarya, ${escapeHTML(state.user.name)}.</h1>
      <p>Mulai dari perencanaan hingga refleksi. Buat draf perangkat ajar, sesuaikan isinya, lalu simpan dalam satu ruang kerja.</p>
      
      <div class="row" style="display: flex; gap: 10px; align-items: center;">
        <button type="button" onclick="showTopUpOptions('${state.user.email}')" style="background: rgba(255, 255, 255, 0.15); color: #ffffff; border: 1px solid rgba(255, 255, 255, 0.4); padding: 12px 20px; border-radius: 8px; font-size: 0.9rem; font-weight: 600; text-decoration: none; display: inline-flex; justify-content: center; align-items: center; gap: 6px; backdrop-filter: blur(5px); white-space: nowrap; cursor: pointer;" title="Pilih Paket Top-Up Token">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg> 
          Top-Up Saldo
        </button>
      </div>
    </section>
    
    <div class="grid" style="grid-template-columns: repeat(2, 1fr); gap: 16px;">
      ${stats.map(([name, value]) => `
        <div class="card" style="margin-bottom: 0; padding: 16px;">
          <div class="stat-label" style="font-size: 0.8rem; margin-bottom: 6px; color: #64748b;">${name}</div>
          <div class="stat-number" style="font-size: 1.6rem; font-weight: bold; ${name === 'Sisa Saldo Token' ? 'color: #10b981;' : ''}">${escapeHTML(value)}</div>
        </div>
      `).join('')}
    </div>

    <section><h2 class="section-title">Apa yang ingin Anda buat?</h2><div class="grid">${cards}</div></section>
    <div class="notice">Verifikasi CP, regulasi, perhitungan, dan kalender pendidikan sebelum dipakai. Hindari memasukkan data pribadi siswa ke layanan AI.</div>
  </div>`;
}



// --- FUNGSI BARU: Menampilkan Pilihan Paket Top-Up (Desain Modern) ---
window.showTopUpOptions = async function(userEmail) {
  const adminWhatsApp = '6282333166659'; // Ganti dengan nomor WhatsApp Admin

  // KODE BARU: Mencegah HP keluar aplikasi saat back ditekan
  history.pushState({ popup: 'topup' }, '');
  const closeOnBack = () => Swal.close();
  window.addEventListener('popstate', closeOnBack);

  const { value: selectedPackage } = await Swal.fire({
    title: 'Pilih Paket Top-Up',
    width: '460px',
    html: `
      <style>
        .pkg-label {
          display: block; position: relative; margin-bottom: 12px; cursor: pointer;
          user-select: none; -webkit-tap-highlight-color: transparent;
        }
        .pkg-input {
          position: absolute; opacity: 0; cursor: pointer; height: 0; width: 0;
        }
        .pkg-card {
          display: flex; justify-content: space-between; align-items: center;
          padding: 16px; border: 2px solid #e2e8f0; border-radius: 12px;
          background: #fff; transition: all 0.25s ease;
        }
        .pkg-label:hover .pkg-card {
          border-color: #cbd5e1; background: #f8fafc;
        }
        .pkg-input:checked ~ .pkg-card {
          border-color: #10b981; background: #ecfdf5;
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.15);
        }
        .pkg-title { font-weight: 700; color: #1e293b; font-size: 1.05rem; margin-bottom: 4px; text-align: left; }
        .pkg-desc { font-size: 0.85rem; color: #64748b; text-align: left; display: flex; align-items: center; gap: 4px;}
        .pkg-price { font-weight: 800; color: #1e293b; font-size: 1.1rem; text-align: right; }
        .pkg-input:checked ~ .pkg-card .pkg-price { color: #10b981; }
        .pkg-popular {
          position: absolute; top: -10px; right: 20px; background: #f59e0b;
          color: #fff; font-size: 0.7rem; font-weight: 800; padding: 3px 10px;
          border-radius: 99px; letter-spacing: 0.5px; z-index: 2;
          box-shadow: 0 2px 4px rgba(245, 158, 11, 0.2);
        }
        .pkg-check {
           width: 24px; height: 24px; border-radius: 50%; border: 2px solid #cbd5e1;
           display: flex; align-items: center; justify-content: center;
           transition: all 0.2s ease; flex-shrink: 0; background: #fff;
        }
        .pkg-input:checked ~ .pkg-card .pkg-check {
           border-color: #10b981; background: #10b981;
        }
        .pkg-input:checked ~ .pkg-card .pkg-check::after {
           content: ''; width: 6px; height: 10px; border: solid white;
           border-width: 0 2px 2px 0; transform: rotate(45deg); margin-top: -2px;
        }
      </style>

      <div style="margin-top: 10px;">
        <!-- PAKET BASIC -->
        <label class="pkg-label">
          <input type="radio" name="topup-package" value="Basic (50.000 Token) - Rp 25.000" class="pkg-input">
          <div class="pkg-card">
             <div style="display: flex; align-items: center; gap: 14px;">
                <div class="pkg-check"></div>
                <div>
                   <div class="pkg-title">Paket Basic</div>
                   <div class="pkg-desc">50.000 Token</div>
                </div>
             </div>
             <div class="pkg-price">Rp 25.000</div>
          </div>
        </label>

        <!-- PAKET STANDARD (DEFAULT CHECKED) -->
        <label class="pkg-label">
          <input type="radio" name="topup-package" value="Standard (150.000 Token) - Rp 50.000" class="pkg-input" checked>
          <div class="pkg-popular">TERLARIS</div>
          <div class="pkg-card">
             <div style="display: flex; align-items: center; gap: 14px;">
                <div class="pkg-check"></div>
                <div>
                   <div class="pkg-title">Paket Standard</div>
                   <div class="pkg-desc">
                     <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                     150.000 Token
                   </div>
                </div>
             </div>
             <div class="pkg-price">Rp 50.000</div>
          </div>
        </label>

        <!-- PAKET PRO -->
        <label class="pkg-label">
          <input type="radio" name="topup-package" value="Pro (400.000 Token) - Rp 100.000" class="pkg-input">
          <div class="pkg-card">
             <div style="display: flex; align-items: center; gap: 14px;">
                <div class="pkg-check"></div>
                <div>
                   <div class="pkg-title">Paket Pro</div>
                   <div class="pkg-desc">400.000 Token</div>
                </div>
             </div>
             <div class="pkg-price">Rp 100.000</div>
          </div>
        </label>
      </div>
      
      <div style="font-size: 0.85rem; color: #64748b; margin-top: 20px; display: flex; align-items: center; justify-content: center; gap: 8px;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
        Pemesanan akan dilanjutkan ke WhatsApp Admin
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Lanjutkan ke WhatsApp',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#10b981',
    cancelButtonColor: '#94a3b8',
    reverseButtons: true,

customClass: {
      confirmButton: 'btn-primary',
      popup: 'modern-popup'
    },
    willClose: () => {
      // KODE BARU: Hapus event listener saat popup ditutup, dan sesuaikan riwayat kembali
      window.removeEventListener('popstate', closeOnBack);
      if (history.state && history.state.popup === 'topup') {
        history.back();
      }
    },
    preConfirm: () => {

      const selected = document.querySelector('input[name="topup-package"]:checked');
      if (!selected) {
        Swal.showValidationMessage('Silakan pilih salah satu paket Top-Up');
      }
      return selected ? selected.value : null;
    }
  });

  if (selectedPackage) {
    const textMessage = `Halo Admin EduPlan AI,\n\nSaya ingin memesan paket Top-Up:\n*${selectedPackage}*\n\nUntuk akun:\n*${userEmail}*\n\nMohon informasi pembayarannya. Terima kasih.`;
    const waUrl = `https://wa.me/${adminWhatsApp}?text=${encodeURIComponent(textMessage)}`;
    window.open(waUrl, '_blank');
  }
};



function renderCategory(key) {
  const category = state.catalog[key];
  if (!category) return;
  setRoute('category', category.title, key);
  $('#content').innerHTML = `
    ${pageHead(category.title, 'Pilih jenis dokumen yang ingin disusun.')}
    <div class="toolbar mb-20"><input id="type-search" aria-label="Cari jenis dokumen" placeholder="Cari jenis dokumen..."></div>
    <div class="grid" id="type-grid">
      ${category.items.map(type => {
        const cost = getMenuTokenCost(type);
        const desc = getMenuDescription(type);
        return `
        <button type="button" class="card tile" data-action="generator" data-type="${type}" data-search="${escapeHTML(`${title(type)} ${desc}`.toLowerCase())}">
          <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-bottom:4px;">
            <span class="tile-icon" style="margin-bottom:0;">✦</span>
            <span class="badge" style="font-size:11px; font-weight:700;">${cost.toLocaleString('id-ID')} Token</span>
          </div>
          <h2>${escapeHTML(title(type))}</h2>
          <p>${escapeHTML(desc)}</p>
          <span class="tile-link">Buat sekarang →</span>
        </button>`;
      }).join('')}
    </div>`;
}

/* ==========================================================================
 * KELOMPOK FITUR AI GENERATOR (F31 - F33)
 * Deskripsi: Memuat formulir cerdas (berubah sesuai dokumen yang dipilih), 
 *            menyusun instruksi otomatis, dan mengirim permintaan ke Gemini.
 * ========================================================================== */
function getReferenceExample(type) {
  return getMenuReferenceExample(type);
}

function getFormConfig(type, providers) {
  const classOptions = ['PAUD / TK', 'Kelas 1 SD/MI (Fase A)', 'Kelas 2 SD/MI (Fase A)', 'Kelas 3 SD/MI (Fase B)', 'Kelas 4 SD/MI (Fase B)', 'Kelas 5 SD/MI (Fase C)', 'Kelas 6 SD/MI (Fase C)', 'Kelas 7 SMP/MTs (Fase D)', 'Kelas 8 SMP/MTs (Fase D)', 'Kelas 9 SMP/MTs (Fase D)', 'Kelas 10 SMA/SMK/MA (Fase E)', 'Kelas 11 SMA/SMK/MA (Fase F)', 'Kelas 12 SMA/SMK/MA (Fase F)', 'Lainnya / Umum'];
  const providerLabel = state.user && state.user.role === 'admin' ? 'Provider AI (Mode Admin)' : 'Mesin Pemroses AI';
  const providerField = selectField('provider', providerLabel, providers);

  const levelSelectBlock = (label = 'Jenjang / kelas / fase *') => `
    <label class="field">
      <span>${escapeHTML(label)}</span>
      <select name="level_select" id="level-select" required>
        ${classOptions.map(opt => `<option value="${opt}">${opt}</option>`).join('')}
      </select>
    </label>
    <div id="custom-level-container" style="display: none;">
      ${field('level_custom', 'Ketikkan jenjang/kelas spesifik *', '', { max: 100, placeholder: 'Contoh: Semester 1 / Umum' })}
    </div>
  `;

  return getMenuFormConfig(
    type,
    { field, selectField, textarea, levelSelectBlock },
    providerField
  );
}

async function renderGenerator(type, isBack = false) {
  if (!(await mayLeave())) return;
  
  if (!isBack) history.pushState({ action: 'generator', type: type }, '');
  
  state.generatorType = type;
  setRoute('generator', `Generator / ${title(type)}`);
  
  const providers = state.providers.map(p => {
    let displayName = `${title(p.id)} · ${p.model}`;
    if (state.user && state.user.role !== 'admin') {
       if (p.id === 'gemini') displayName = 'EduPlan AI (Standard)';
       else if (p.id === 'openai') displayName = 'EduPlan AI (Pro)';
       else if (p.id === 'claude') displayName = 'EduPlan AI (Premium)';
       else displayName = 'EduPlan AI (Utama)';
    }
    return { value: p.id, text: displayName };
  });
  const noProvider = providers.length === 0;
  const config = getFormConfig(type, providers);
  const tokenCost = getMenuTokenCost(type);

  document.querySelector('#content').innerHTML = `<div class="stack">
    ${pageHead(`Generator ${title(type)}`, getMenuDescription(type))}
    <div class="notice">Isian dikirim ke mesin AI pilihan Anda. Gunakan data anonim dan rujukan terverifikasi.</div>
    <form class="card" data-form="generate">
      <h2>Konteks dokumen</h2>
      <div class="form-grid">${config.formGrid}</div>
      ${config.textareas}
      <p class="muted">Contoh di dalam kolom hanya ilustrasi. Guru: ${escapeHTML(state.user.name)} · Sekolah: ${escapeHTML(state.user.school || '[belum diisi]')}</p>
      <div class="row">
        <button class="btn btn-primary" type="submit" ${noProvider ? 'disabled' : ''}>✦ Generate (${tokenCost.toLocaleString('id-ID')} Token)</button>
        ${button('Profil guru & sekolah', 'navigate', 'data-route="profile"', 'btn-outline')}
      </div>
      ${noProvider ? '<p class="notice mt-20">Belum ada provider aktif. Hubungi admin.</p>' : ''}
    </form>
  </div>`;

  // Sinkronkan default tingkat kesulitan saat PAUD / TK terpilih pertama kali
  const initialLevelSelect = document.getElementById('level-select');
  if (initialLevelSelect) syncDifficultyForLevel(initialLevelSelect.value);
  
  if (state.editPromptValues) {
    const saved = state.editPromptValues;
    state.editPromptValues = null;
    const formEl = document.querySelector('form[data-form="generate"]');
    if (formEl) {
      Object.entries(saved).forEach(([key, val]) => {
        const el = formEl.elements[key];
        if (!el || val == null) return;
        if (el.type === 'checkbox') el.checked = Boolean(val);
        else el.value = val;
      });

      const levelSelect = document.getElementById('level-select');
      const customContainer = document.getElementById('custom-level-container');
      const levelCustom = formEl.elements['level_custom'];
      if (levelSelect && levelSelect.value === 'Lainnya / Umum') {
        if (customContainer) customContainer.style.display = 'block';
        if (levelCustom) levelCustom.required = true;
      }

      if (typeof syncCampuranBreakdownUI === 'function') {
        syncCampuranBreakdownUI();
      }
      showToast('Isian perintah sebelumnya dimuat kembali. Silakan ubah lalu Generate ulang.');
    }
  }
  
  if (state.tempReference) {
    setTimeout(() => {
      const referenceField = document.querySelector('textarea[name="reference"]');
      if (referenceField) referenceField.value = state.tempReference;
      
      const subjectField = document.querySelector('input[name="subject"]');
      const topicField = document.querySelector('input[name="topic"]');
      const durationField = document.querySelector('input[name="duration"]');
      const curriculumField = document.querySelector('input[name="curriculum"]');
      const yearField = document.querySelector('input[name="year"]');
      const semesterSelect = document.querySelector('select[name="semester"]');
      const jumlahSoalField = document.querySelector('input[name="jumlah_soal"]');
      const levelSelect = document.getElementById('level-select');
      const levelCustom = document.querySelector('input[name="level_custom"]');
      const customContainer = document.getElementById('custom-level-container');

      if (state.tempSubject && subjectField) subjectField.value = state.tempSubject;
      if (state.tempTopic && topicField) topicField.value = state.tempTopic;
      if (state.tempDuration && durationField) durationField.value = state.tempDuration;
      if (state.tempCurriculum && curriculumField) curriculumField.value = state.tempCurriculum;
      if (state.tempYear && yearField) yearField.value = state.tempYear;
      if (state.tempSemester && semesterSelect) semesterSelect.value = state.tempSemester;
      if (jumlahSoalField && state.tempJumlahSoal) jumlahSoalField.value = state.tempJumlahSoal;
      
      if (state.tempLevel && levelSelect) {
        let matched = false;
        let tLevel = state.tempLevel.toLowerCase();
         
        for (let i = 0; i < levelSelect.options.length; i++) {
          let optVal = levelSelect.options[i].value.toLowerCase();
          if (optVal.includes(tLevel) || tLevel.includes(optVal)) {
            levelSelect.selectedIndex = i;
            matched = true;
            break;
          }
        }
         
        if (!matched) {
          const romanMap = {'i': '1', 'ii': '2', 'iii': '3', 'iv': '4', 'v': '5', 'vi': '6', 'vii': '7', 'viii': '8', 'ix': '9', 'x': '10', 'xi': '11', 'xii': '12'};
          let classNum = null;
          let numMatch = tLevel.match(/\b(1[0-2]|[1-9])\b/);
          if (numMatch) {
            classNum = numMatch[1];
          } else {
            let romanMatch = tLevel.match(/\b(viii|vii|vi|iv|v|iii|ii|ix|xi|xii|x|i)\b/);
            if (romanMatch) classNum = romanMap[romanMatch[1]];
          }
          if (classNum) {
            for (let i = 0; i < levelSelect.options.length; i++) {
              let optVal = levelSelect.options[i].value.toLowerCase();
              if (optVal.includes('kelas ' + classNum + ' ')) {
                levelSelect.selectedIndex = i;
                matched = true;
                break;
              }
            }
          }
        }

        if (!matched) {
          levelSelect.value = 'Lainnya / Umum';
          if (customContainer) customContainer.style.display = 'block';
          if (levelCustom) {
            levelCustom.value = state.tempLevel;
            levelCustom.required = true;
          }
        } else {
          if (customContainer) customContainer.style.display = 'none';
          if (levelCustom) levelCustom.required = false;
        }
         
        setTimeout(() => {
          levelSelect.dispatchEvent(new Event('change', { bubbles: true }));
          syncDifficultyForLevel(matched ? levelSelect.value : state.tempLevel);
        }, 10);
      }

      state.tempReference = '';
      state.tempSubject = '';
      state.tempLevel = '';
      state.tempTopic = '';
      state.tempDuration = '';
      state.tempYear = '';
      state.tempSemester = '';
      state.tempCurriculum = '';
      state.tempJumlahSoal = '';
    }, 50);
  }
}


async function generate(form) {
  const values = formValues(form);
  let finalLevel = values.level_select || values.level;
  if (finalLevel === 'Lainnya / Umum') finalLevel = values.level_custom;
  
  const params = { ...values, level: finalLevel, type: state.generatorType };
  delete params.level_select;
  delete params.level_custom;

  const tokenCost = getMenuTokenCost(state.generatorType);

  const userIdentifier = state.token || state.user?.email;

  // 1. LANGSUNG pindah ke layar Editor seketika saat tombol Generate diklik
  const menuName = title(params.type);
  const shortLevel = String(params.level || '').replace(/\s*\(Fase[^)]*\)/i, '').trim();
  const autoTitleMain = [menuName, params.subject, shortLevel].filter(Boolean).join(' ');
  const autoTitle = params.topic ? `${autoTitleMain} - ${params.topic}` : autoTitleMain;

const docData = {
    id: '',
    owner: userIdentifier,
    title: autoTitle.slice(0, 180),
    type: params.type,
    provider: params.provider || 'gemini',
    subject: params.subject || '',
    level: params.level || '',
    duration: params.duration || '',
    doc_date: params.doc_date ? formatIndoDate(params.doc_date) : '',
    formInputs: values,
    created: Date.now(),
    updated: Date.now(),
    revision: 1,
    deleted: false,
    favorite: false,
    content: ""
  };

  state.editor = { doc: docData, text: "" };
  renderEditor();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const editorArea = document.getElementById('editor-text');
  const statusLabel = document.getElementById('editor-status');
  const saveBtn = document.querySelector('[data-form="save-document"] button[type="submit"]');
  const noticeBox = document.querySelector('#content .notice');

  editorArea.value = "";
  editorArea.placeholder = "✦ AI sedang menyusun dokumen Anda, mohon tunggu sebentar...";
  editorArea.disabled = true;
  if (saveBtn) saveBtn.disabled = true;
  document.querySelectorAll('[data-action="export"]').forEach(btn => btn.disabled = true);
  if (statusLabel) statusLabel.innerHTML = `<span style="color:#10b981; font-weight:bold;">● AI sedang menyusun dokumen...</span>`;

  // Helper untuk menampilkan pesan kendala langsung di layar Editor
  const showInlineError = (titleText, detailHtml, showTopUp = false) => {
    editorArea.placeholder = titleText;
    if (statusLabel) statusLabel.innerHTML = `<span style="color:#ef4444; font-weight:bold;">● ${escapeHTML(titleText)}</span>`;
    if (noticeBox) {
      noticeBox.style.background = '#fef2f2';
      noticeBox.style.borderColor = '#fecaca';
      noticeBox.style.color = '#991b1b';
      noticeBox.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:10px;">
          <div><strong>${escapeHTML(titleText)}</strong><br>${detailHtml}</div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${showTopUp ? `<button type="button" class="btn btn-primary btn-small" onclick="showTopUpOptions('${escapeHTML(state.user?.email || '')}')">+ Top-Up Saldo</button>` : ''}
            <button type="button" class="btn btn-outline btn-small" data-action="generator" data-type="${escapeHTML(params.type)}">← Kembali ke Generator</button>
          </div>
        </div>
      `;
    }
  };

  // 2. Cek Provider, Saldo Token, & Kuota Harian di latar belakang
  let newDocId = null;
  try {
    const provRef = doc(db, "Providers", params.provider || 'gemini');
    const provSnap = await getDoc(provRef);
    if (!provSnap.exists() || !provSnap.data().key) {
      showInlineError('Sistem AI Belum Siap', 'API Key belum dikonfigurasi. Silakan hubungi Administrator.');
      return;
    }

    const userRef = doc(db, 'Users', userIdentifier);
    let userSnap = await getDoc(userRef);
    if (!userSnap.exists() && state.user?.email) userSnap = await getDoc(doc(db, 'Users', state.user.email));

    if (!userSnap.exists()) {
      showInlineError('Akses Ditolak', 'Akun tidak ditemukan. Silakan login ulang.');
      return;
    }

    const userData = userSnap.data();
    const currentBalance = userData.tokenBalance || 0;
    if (currentBalance < tokenCost) {
      showInlineError(
        'Saldo Token Tidak Mencukupi',
        `Pembuatan dokumen ini memerlukan <b>${tokenCost.toLocaleString('id-ID')} token</b>. Saldo Anda saat ini: <b>${currentBalance.toLocaleString('id-ID')} token</b>.`,
        true
      );
      return;
    }

    const isQuotaOk = await checkQuotaBeforeGenerate(userIdentifier);
    if (!isQuotaOk) {
      showInlineError('Batas Harian Tercapai', 'Batas klik generate harian Anda sudah habis. Silakan coba lagi besok.');
      return;
    }

    // 3. Buat draf resmi di Firestore
    const newDocRef = doc(collection(db, "Documents"));
    newDocId = newDocRef.id;
    docData.id = newDocId;
    await setDoc(newDocRef, docData);
    state.documents.unshift(docData);
  } catch (err) {
    showInlineError('Gagal Menghubungkan', escapeHTML(err.message || 'Periksa koneksi internet Anda lalu coba lagi.'));
    return;
  }

  // 4. Mulai Proses Streaming AI ke layar Editor
  try {
    const result = await api('generate', {
      ...params,
      docId: newDocId,
      onUpdate: (chunk) => {
        editorArea.value += chunk;
        editorArea.scrollTop = editorArea.scrollHeight;
        updateEditorStats();
      }
    });

    // 5. Potong Saldo & Buka Kunci Editor setelah selesai
    await deductTokenAfterGenerate(userIdentifier, tokenCost);
    state.usage.used += 1;
    state.editor.text = result.text;
    
    editorArea.disabled = false;
    if (saveBtn) saveBtn.disabled = false;
    document.querySelectorAll('[data-action="export"]').forEach(btn => btn.disabled = false);
    if (statusLabel) statusLabel.textContent = `Tersimpan otomatis · revisi 1`;
    updateEditorStats();
	
	window.switchEditorTab('preview');
    
    EduNotify.toast(`Selesai! Saldo dipotong ${tokenCost} token.`);
  } catch (error) {
    editorArea.disabled = false;
    if (saveBtn) saveBtn.disabled = false;
    document.querySelectorAll('[data-action="export"]').forEach(btn => btn.disabled = false);
    showInlineError('Koneksi Terputus', escapeHTML(error.message || 'Gagal menerima respons dari AI.'));
    updateEditorStats();
  }
}

async function refineSelectedText() {
  const editorArea = document.getElementById('editor-text');
  if (!editorArea) return;
  
  const start = editorArea.selectionStart;
  const end = editorArea.selectionEnd;
  if (start === end) return;
  
  const selectedText = editorArea.value.substring(start, end);
  if (selectedText.trim().length < 10) {
     EduNotify.toast('Teks terlalu pendek untuk diperbaiki AI.', {type: 'warning'});
     return;
  }

  const tokenCost = 150; // Harga khusus perbaikan teks (lebih hemat)
  const userIdentifier = state.token || state.user?.email;
  
  const canProceed = await run(async () => {
    const userRef = doc(db, 'Users', userIdentifier);
    let userSnap = await getDoc(userRef);
    if (!userSnap.exists() && state.user?.email) userSnap = await getDoc(doc(db, 'Users', state.user.email));

    if (userSnap.exists()) {
      const data = userSnap.data();
      if ((data.tokenBalance || 0) < tokenCost) {
        setBusy(false); // Hentikan loading sebelum memunculkan popup
        await window.Swal.fire('Saldo Tidak Mencukupi', `Fitur perbaikan ini memerlukan ${tokenCost} token.\nSaldo Anda saat ini: ${(data.tokenBalance||0).toLocaleString('id-ID')}.`, 'warning');
        return false; 
      }
    }
    return true;
  }, 'Menganalisis teks...');

  if (!canProceed) return;
  
  await run(async () => {
     const result = await api('refineText', { 
        text: selectedText, 
        provider: state.editor.doc.provider 
     });
     
     await deductTokenAfterGenerate(userIdentifier, tokenCost);
     
     // 1. Ekstrak bagian yang tidak diseleksi
     const before = editorArea.value.substring(0, start);
     const after = editorArea.value.substring(end);
     const newText = result.text.trim();
     
     // 2. Jahit kembali teks baru di tengah-tengahnya
     editorArea.value = before + newText + after;
     
     // 3. Update status editor
     state.editor.text = editorArea.value;
     state.dirty = true;
     document.getElementById('editor-status').textContent = 'Perubahan belum disimpan';
     updateEditorStats();
     
     // 4. Sembunyikan tombol setelah selesai
     document.getElementById('btn-refine-ai').style.display = 'none';
     
     EduNotify.toast(`Teks berhasil dirapikan! Saldo dipotong ${tokenCost} token.`);
  }, 'AI sedang memperbaiki kalimat...');
}


/* ==========================================================================
 * KELOMPOK EDITOR DOKUMEN & EKSPOR (F34 - F42)
 * Deskripsi: Layar untuk menyunting hasil teks AI, fungsi penyimpanan, 
 *            serta mesin utama untuk mencetak PDF dan Word resmi.
 * ========================================================================== */
async function openDocument(id, isBack = false) {
  if (!(await mayLeave())) return;
  
  if (!isBack) history.pushState({ action: 'editor', id: id }, '');
  
  await run(async () => {
    state.editor = await api('readDocument', {id});
    state.dirty = false;
    renderEditor();
  }, 'Membuka dokumen...');
}

function updateEditorStats() {
  const el = document.getElementById('editor-text');
  const statsEl = document.getElementById('editor-word-stats');
  if (!el || !statsEl) return;
  const text = el.value.trim();
  const words = text ? text.split(/\s+/).length : 0;
  const chars = el.value.length;
  const pages = Math.max(1, Math.ceil(words / 350)); // Estimasi 1 halaman A4 = ~350 kata
  statsEl.textContent = `${words.toLocaleString('id-ID')} kata · ${chars.toLocaleString('id-ID')} karakter · ~${pages} hal A4`;
}

window.insertEditorFormat = function(type) {
  const textarea = document.getElementById('editor-text');
  if (!textarea || textarea.disabled) return;

  // 1. Kunci posisi gulir (scroll) layar dan halaman saat ini agar tidak loncat
  const savedScrollTop = textarea.scrollTop;
  const savedWindowScroll = window.scrollY;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = textarea.value.substring(start, end);
  let replacement = '';

  // 2. Logika Toggle Pintar (Bisa pasang & lepas tanda bintang)
  if (type === 'bold') {
    if (selected.startsWith('**') && selected.endsWith('**') && selected.length > 4) {
      replacement = selected.slice(2, -2); // Lepas tebal jika sudah tebal
    } else {
      replacement = `**${selected || 'teks tebal'}**`;
    }
  } else if (type === 'italic') {
    if (selected.startsWith('*') && selected.endsWith('*') && !selected.startsWith('**') && selected.length > 2) {
      replacement = selected.slice(1, -1); // Lepas miring jika sudah miring
    } else {
      replacement = `*${selected || 'teks miring'}*`;
    }
  } else if (type === 'heading') {
    replacement = `\nA. ${(selected.replace(/^\*+|\*+$/g, '') || 'JUDUL BAGIAN').toUpperCase()}\n`;
  } else if (type === 'table') {
    replacement = `\n| No | Komponen | Deskripsi |\n|---|---|---|\n| 1 | Materi Pokok | Penjelasan singkat |\n| 2 | Evaluasi | Penjelasan singkat |\n`;
  }

  // 3. Gunakan setRangeText agar peramban TIDAK mereset posisi scroll ke bawah
  textarea.focus({ preventScroll: true });
  textarea.setRangeText(replacement, start, end, 'select');

  // 4. Paksa kembalikan posisi scroll ke titik semula
  textarea.scrollTop = savedScrollTop;
  window.scrollTo(window.scrollX, savedWindowScroll);

  state.dirty = true;
  const statusEl = document.getElementById('editor-status');
  if (statusEl) statusEl.textContent = 'Perubahan belum disimpan';
  updateEditorStats();
};

window.switchEditorTab = function(mode) {
  const editWrap = document.getElementById('editor-edit-wrap');
  const previewWrap = document.getElementById('editor-preview-wrap');
  const tabEdit = document.getElementById('tab-editor-edit');
  const tabPreview = document.getElementById('tab-editor-preview');
  const refineBtn = document.getElementById('btn-refine-ai');
  if (!editWrap || !previewWrap) return;

  const isPreview = mode === 'preview';
  editWrap.style.display = isPreview ? 'none' : 'block';
  previewWrap.style.display = isPreview ? 'block' : 'none';

  if (tabEdit) tabEdit.classList.toggle('is-active', !isPreview);
  if (tabPreview) tabPreview.classList.toggle('is-active', isPreview);

  if (isPreview) {
    if (refineBtn) refineBtn.style.display = 'none';
    renderPaperPreview();
  }
};


function getActiveOrientation(docMeta = state.editor?.doc) {
  const saved = state.editor?.orientation;
  if (saved === 'landscape' || saved === 'portrait') return saved;
  return getMenuConfig(docMeta?.type).pageOrientation === 'landscape' ? 'landscape' : 'portrait';
}

window.setPaperOrientation = function(mode) {
  if (!state.editor) return;
  state.editor.orientation = mode === 'landscape' ? 'landscape' : 'portrait';
  const btnP = document.getElementById('btn-orient-portrait');
  const btnL = document.getElementById('btn-orient-landscape');
  if (btnP) btnP.classList.toggle('is-active', state.editor.orientation === 'portrait');
  if (btnL) btnL.classList.toggle('is-active', state.editor.orientation === 'landscape');
  renderPaperPreview();
};

function renderPaperPreview() {
  const container = document.getElementById('editor-paper-body');
  const editorEl = document.getElementById('editor-text');
  const titleInput = document.querySelector('[data-form="save-document"] input[name="title"]');
  if (!container || !editorEl) return;

  const rawText = editorEl.value || '';
  const docTitle = (titleInput ? titleInput.value : state.editor?.doc?.title) || 'Dokumen';
  const docMeta = state.editor?.doc || {};
  const menuCfg = getMenuConfig(docMeta.type);
  const isLandscape = getActiveOrientation(docMeta) === 'landscape';
  const isLeftAlign = menuCfg.textAlign === 'left';
  const isOfficialLetter = menuCfg.headerMode === 'official_letter';
  const isExamDoc = menuCfg.headerMode === 'student_sheet';
  const sig = getSignatureData(state.user, docMeta, menuCfg.rightSignerLabel);

  // Sesuaikan dimensi kertas A4 Potret / Lanskap di pratinjau
  container.style.width = isLandscape ? '1123px' : '794px';
  container.style.minHeight = isLandscape ? '794px' : '1123px';
  container.style.padding = isLandscape ? '48px 60px' : '60px 72px';

  const btnP = document.getElementById('btn-orient-portrait');
  const btnL = document.getElementById('btn-orient-landscape');
  if (btnP) btnP.classList.toggle('is-active', !isLandscape);
  if (btnL) btnL.classList.toggle('is-active', isLandscape);

  if (!rawText.trim()) {
    container.innerHTML = `<p style="text-align:center; color:#64748b; padding:40px 0;">Belum ada isi dokumen untuk ditampilkan.</p>`;
    requestAnimationFrame(fitPaperPreview);
    return;
  }

  const cleanMath = (str) => String(str || '')
    .replace(/\\left\b/gi, '').replace(/\\right\b/gi, '').replace(/\\cdot\b/gi, '×')
    .replace(/\\times/gi, '×').replace(/\\dots/gi, '...').replace(/\\div/gi, '÷')
    .replace(/\\leq/gi, '≤').replace(/\\geq/gi, '≥').replace(/\\pm/gi, '±')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\^2\b/g, '²').replace(/\^3\b/g, '³')
    .replace(/[\$\\]/g, '');

  // Ekstrak semua <svg> tanpa memecah baris tabel Markdown
  const svgBlocks = [];
  const normalized = stripExamMetaPreamble(rawText, isExamDoc)
    .replace(/```(?:svg|xml|html)?\s*(<svg[\s\S]*?<\/svg>)\s*```/gi, '$1')
    .replace(/[ \t]*\n?[ \t]*<svg[\s\S]*?<\/svg>[ \t]*\n?[ \t]*/gi, (fullMatch, offset, fullStr) => {
      const svgOnly = fullMatch.match(/<svg[\s\S]*?<\/svg>/i)[0];
      const idx = svgBlocks.length;
      svgBlocks.push(svgOnly);
      const prevLineStart = fullStr.lastIndexOf('\n', Math.max(0, offset - 1)) + 1;
      const prevText = fullStr.slice(prevLineStart, offset).trim();
      if (prevText.startsWith('|') && !prevText.endsWith('|')) {
        return ` [[SVG_INLINE_${idx}]] `;
      }
      return `\n[[SVG_PREVIEW_${idx}]]\n`;
    });

  const formatInline = (text) => escapeHTML(cleanMath(text))
    .replace(/&lt;br\s*\/?&gt;/gi, '<br>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\[\[SVG_INLINE_(\d+)\]\]/g, (_, idx) => `<div style="margin:6px 0; text-align:center;">${svgBlocks[Number(idx)] || ''}</div>`);

  const rows = normalized.split('\n');
  const out = [];
  let inTable = false;
  let isHead = true;
  let tableColSpecs = [];
  let kvItems = [];
  let letterMetaItems = [];
  let skipSig = false;

  const flushPreviewKv = () => {
    if (!kvItems.length) return;
    out.push(`
      <table style="width:100%; border-collapse:collapse; border:1px solid #0f172a; margin:8px 0 16px 0; font-size:14px;">
        <tr><td style="padding:8px 12px; border:1px solid #0f172a;">
          <table style="width:100%; border-collapse:collapse; border:none;">
            ${kvItems.map(([k, v]) => `
              <tr>
                <td style="width:28%; padding:2px 4px; vertical-align:top; font-weight:600;">${escapeHTML(k)}</td>
                <td style="width:3%; padding:2px 0; vertical-align:top; text-align:center;">:</td>
                <td style="width:69%; padding:2px 4px; vertical-align:top; text-align:justify;">${formatInline(v)}</td>
              </tr>`).join('')}
          </table>
        </td></tr>
      </table>
    `);
    kvItems = [];
  };

  const flushPreviewLetterMeta = () => {
    if (!letterMetaItems.length) return;
    if (letterMetaItems.length === 1 && /^nomor$/i.test(letterMetaItems[0][0])) {
      out.push(`<p style="margin:-6px 0 14px 0; text-align:center;">${escapeHTML(letterMetaItems[0][0])}: ${formatInline(letterMetaItems[0][1])}</p>`);
      letterMetaItems = [];
      return;
    }
    out.push(`
      <table style="width:100%; border-collapse:collapse; border:none; margin:4px 0 14px 0; font-size:15px;">
        ${letterMetaItems.map(([k, v]) => `
          <tr>
            <td style="width:15%; padding:2px 4px 2px 0; border:none; vertical-align:top;">${escapeHTML(k)}</td>
            <td style="width:3%; padding:2px 0; border:none; vertical-align:top; text-align:center;">:</td>
            <td style="width:82%; padding:2px 0 2px 4px; border:none; vertical-align:top; text-align:left;">${formatInline(v)}</td>
          </tr>`).join('')}
      </table>
    `);
    letterMetaItems = [];
  };

  // Kop Surat & Judul adaptif sesuai peran sub-menu
  const logoLeftUrl = state.user?.logoLeft === '' ? '' : (state.user?.logoLeft || `${window.location.origin}/asset/logo.png`);
  const logoRightUrl = state.user?.logoRight || '';
  const cleanTitle = docTitle.replace(/^Draf\s+/i, '').trim();

  if (menuCfg.headerMode !== 'clean') {
    out.push(`
      <table style="width:100%; border-collapse:collapse; border:none; border-bottom:3px double #0f172a; margin-bottom:16px;">
        <tr>
          ${logoLeftUrl ? `<td style="width:15%; border:none; text-align:center; vertical-align:middle; padding:0 0 8px 0;"><img src="${logoLeftUrl}" alt="" onerror="this.style.display='none'" style="max-width:74px; max-height:74px; object-fit:contain;"></td>` : ''}
          <td style="border:none; text-align:center; vertical-align:middle; padding:0 8px 8px 8px;">
            <div style="font-size:15px; font-weight:700; text-transform:uppercase; letter-spacing:0.3px;">${escapeHTML(state.user?.region || 'PEMERINTAH PROVINSI / KABUPATEN')}</div>
            <div style="font-size:17px; font-weight:800; text-transform:uppercase;">${escapeHTML(state.user?.school || 'EDUPLAN AI')}</div>
            <div style="font-size:12px; color:#334155; margin-top:2px;">Alamat : ${escapeHTML(state.user?.address || 'Jalan Pendidikan No. 7')}<br>Kontak : ${escapeHTML(state.user?.phone || '-')}, E-mail : ${escapeHTML(state.user?.email || '-')}</div>
          </td>
          ${logoRightUrl ? `<td style="width:15%; border:none; text-align:center; vertical-align:middle; padding:0 0 8px 0;"><img src="${logoRightUrl}" alt="" onerror="this.style.display='none'" style="max-width:74px; max-height:74px; object-fit:contain;"></td>` : ''}
        </tr>
      </table>
    `);
  }

  if (menuCfg.headerMode !== 'official_letter') {
    out.push(`<h2 style="text-align:center; font-size:16px; font-weight:700; text-transform:uppercase; margin:0 0 14px 0;">${escapeHTML(cleanTitle)}</h2>`);
  }

  if (isExamDoc) {
    out.push(`
      <table style="width:100%; border-collapse:collapse; border:1px solid #0f172a; margin-bottom:18px; font-size:13.5px;">
        <tr>
          <td style="width:50%; border:1px solid #0f172a; padding:8px 10px; vertical-align:top;">
            <div>Nama Siswa : ....................................</div>
            <div>Kelas / Fase : ${escapeHTML(docMeta.level || '........................')}</div>
            <div>Nomor Absen : ....................................</div>
            <div>Mata Pelajaran : ${escapeHTML(docMeta.subject || '........................')}</div>
          </td>
          <td style="width:50%; border:1px solid #0f172a; padding:8px 10px; vertical-align:top;">
            <div>Hari / Tanggal : ${escapeHTML(docMeta.doc_date || '........................')}</div>
            <div>Waktu : ${escapeHTML(docMeta.duration ? (/^\d+$/.test(String(docMeta.duration).trim()) ? `${String(docMeta.duration).trim()} Menit` : docMeta.duration) : '............ Menit')}</div>
            <div>Nilai : </div>
          </td>
        </tr>
      </table>
    `);
  }

  for (let i = 0; i < rows.length; i++) {
    const tRow = rows[i].trim();

    const svgPh = tRow.match(/^\[\[SVG_PREVIEW_(\d+)\]\]$/);
    if (svgPh) {
      if (inTable) { out.push('</tbody></table>'); inTable = false; isHead = true; }
      flushPreviewKv();
      flushPreviewLetterMeta();
     out.push(`<div style="display:flex; justify-content:center; align-items:center; margin:14px 0; max-width:100%; overflow:visible;">${svgBlocks[Number(svgPh[1])]}</div>`);
      continue;
    }

    if (tRow === '---' || tRow === '***' || tRow === '___' || tRow === '$$') continue;

    // Blok Tanda Tangan Adaptif (Otomatis dari Profil + Aman untuk Tembusan & Lembar Konfirmasi)
    const plainSig = tRow.replace(/[\*\_]/g, '').trim();
    if (skipSig) {
      if (/^(tembusan|lembar konfirmasi|catatan|lampiran)\b/i.test(plainSig)) {
        skipSig = false;
      } else if (/Kepala|NIP|Guru|Pelajaran|Tata Usaha|Dibuat oleh|Disusun oleh|Penyusun|Tanda Tangan|Sekretaris|Ketua|Panitia|Koordinator|Pembina|Notulis|____|\.\.\.\.|\[Nama|\(|wali\s+kelas/i.test(plainSig) || /^[\W_]+$/.test(plainSig) || plainSig === '') {
        continue;
      } else {
        skipSig = false;
      }
    }
    if (menuCfg.signatureMode === 'principal_only' && /^(Kepala Sekolah|Mengetahui),?\s*$/i.test(plainSig)) {
      if (inTable) { out.push('</tbody></table>'); inTable = false; isHead = true; }
      flushPreviewKv();
      flushPreviewLetterMeta();
      skipSig = true;
      out.push(`
        <table style="width:100%; border:none; border-collapse:collapse; margin-top:28px; margin-bottom:20px; font-size:15px;">
          <tr>
            <td style="width:50%; border:none;"></td>
            <td style="width:50%; border:none; text-align:center; vertical-align:top; padding:0 16px;">
              ${escapeHTML(sig.dateLine)}<br>Kepala Sekolah
              <div style="height:64px;"></div>
              <div style="font-weight:700; text-decoration:underline;">${escapeHTML(sig.principalNameDisplay)}</div>
              <div>${escapeHTML(sig.principalNipLine)}</div>
            </td>
          </tr>
        </table>
      `);
      continue;
    }
    if (menuCfg.signatureMode !== 'none' && /^Mengetahui,?/i.test(plainSig)) {
      if (inTable) { out.push('</tbody></table>'); inTable = false; isHead = true; }
      flushPreviewKv();
      flushPreviewLetterMeta();
      skipSig = true;
      out.push(`
        <table style="width:100%; border:none; border-collapse:collapse; margin-top:28px; margin-bottom:20px; font-size:15px;">
          <tr>
            <td style="width:50%; border:none; text-align:center; vertical-align:top; padding:0 16px;">
              Mengetahui,<br>Kepala Sekolah
              <div style="height:64px;"></div>
              <div style="font-weight:700; text-decoration:underline;">${escapeHTML(sig.principalNameDisplay)}</div>
              <div>${escapeHTML(sig.principalNipLine)}</div>
            </td>
            <td style="width:50%; border:none; text-align:center; vertical-align:top; padding:0 16px;">
              ${escapeHTML(sig.dateLine)}<br>${escapeHTML(sig.rightRole)}
              <div style="height:64px;"></div>
              <div style="font-weight:700; text-decoration:underline;">${escapeHTML(sig.teacherNameDisplay)}</div>
              <div>${escapeHTML(sig.teacherNipLine)}</div>
            </td>
          </tr>
        </table>
      `);
      continue;
    }

    // Tabel Markdown (kolom No, JP, Semester otomatis ramping & font adaptif)
    if (tRow.startsWith('|') && tRow.endsWith('|')) {
      flushPreviewKv();
      flushPreviewLetterMeta();
      if (tRow.match(/^\|(?=[^|]*-)[\s\-\:\|]+\|$/)) continue;
      let cells = tRow.split('|');
      if (cells[0].trim() === '') cells.shift();
      if (cells[cells.length - 1].trim() === '') cells.pop();
      if (!inTable) {
        tableColSpecs = cells.length >= 3 ? cells.map((hCell) => {
          const h = String(hCell || '').replace(/[\*\_\s\.]/g, '').toLowerCase();
          if (h === 'no' || h === 'nomor' || h === 'nosoal') return '44px';
          if (h === 'jp' || h === 'alokasijp' || h === 'semester' || h === 'jam' || h === 'skor' || h === 'bobot' || h === 'nilai' || h === 'level' || h === 'levelkognitif' || h === 'ya' || h === 'tidak' || h === 's' || h === 'i' || h === 'a' || h === 'l/p') return '62px';
          return '';
        }) : [];
        const tFont = cells.length >= 6 ? (isLandscape ? '13px' : '12px') : '13.5px';
        out.push(`<table style="width:100%; border-collapse:collapse; margin:12px 0 16px 0; font-size:${tFont};">`);
        inTable = true;
        isHead = true;
      }
      const tag = isHead ? 'th' : 'td';
      const pad = tableColSpecs.length >= 6 ? '6px 5px' : '7px 8px';
      const rowHtml = `<tr>${cells.map((c, cIdx) => {
        const wSpec = tableColSpecs[cIdx] || '';
        const cellStyle = isHead
          ? `border:1px solid #0f172a; padding:${pad}; background:#f1f5f9; font-weight:700; text-align:center; ${wSpec ? `width:${wSpec};` : ''}`
          : `border:1px solid #0f172a; padding:${pad}; vertical-align:top; ${wSpec ? `width:${wSpec}; text-align:center;` : 'text-align:left;'}`;
        return `<${tag} style="${cellStyle}">${formatInline(c.trim()) || '&nbsp;'}</${tag}>`;
      }).join('')}</tr>`;
      if (isHead) { out.push(`<thead>${rowHtml}</thead><tbody>`); isHead = false; }
      else out.push(rowHtml);
      continue;
    } else if (inTable) {
      out.push('</tbody></table>');
      inTable = false;
      isHead = true;
      tableColSpecs = [];
    }

   const cleanRow = sanitizeDocumentLine(tRow.replace(/^([#>\s]+)/g, '').trim(), isExamDoc);
    if (!cleanRow) {
      flushPreviewKv();
      flushPreviewLetterMeta();
      out.push(`<div style="height:${isLeftAlign ? '12px' : '6px'};"></div>`);
      continue;
    }

    // Blok Kepala Surat Dinas (Nomor / Lampiran / Hal sejajar tanpa bullet)
    if (isOfficialLetter && !cleanRow.includes('|')) {
      const letterMetaMatch = cleanRow.match(/^(?:[\-\*\u2022]\s*)?(?:\*\*)?(Nomor|Lampiran|Hal|Perihal|Sifat)(?:\*\*)?\s*:\s*(.*)$/i);
      if (letterMetaMatch) {
        flushPreviewKv();
        letterMetaItems.push([letterMetaMatch[1].trim(), letterMetaMatch[2].trim()]);
        continue;
      } else {
        flushPreviewLetterMeta();
      }
    } else {
      flushPreviewLetterMeta();
    }

    // Kotak Identitas / Informasi Umum (khusus key metadata)
    const kvMatch = cleanRow.match(/^[\-\*\>]\s*(?:>\s*)?(?:\*\*)?([^:\*]{2,50})(?:\*\*)?\s*:\s*(.+)$/i);
    if (kvMatch && !cleanRow.includes('|') && IDENTITY_KEY_RE.test(kvMatch[1].trim())) {
      kvItems.push([kvMatch[1].trim(), kvMatch[2].trim()]);
      continue;
    } else {
      flushPreviewKv();
    }

// Menjodohkan (<==>)
    const matchRow = cleanRow.match(/^(.+?)\s*(?:<==>|<=>|<->)\s*(.+)$/);
    if (matchRow && !/^petunjuk/i.test(cleanRow)) {
      const items = [{ l: matchRow[1].trim(), r: matchRow[2].trim() }];
      let n = i + 1;
      while (n < rows.length) {
        const nc = rows[n].trim().replace(/^([#>\s]+)/g, '').trim();
        if (!nc) { n++; continue; }
        const nm = nc.match(/^(.+?)\s*(?:<==>|<=>|<->)\s*(.+)$/);
        if (nm && !/^petunjuk/i.test(nc)) { items.push({ l: nm[1].trim(), r: nm[2].trim() }); n++; }
        else break;
      }
      const formatMatchCell = (str) => {
        const m = String(str || '').match(/^(\d+\.|[a-z][\.\)])\s+(.+)$/i);
        if (m) {
          return `<div style="display:flex; gap:6px; align-items:flex-start;"><span style="min-width:24px; flex-shrink:0;">${escapeHTML(m[1])}</span><span style="flex:1;">${formatInline(m[2])}</span></div>`;
        }
        return formatInline(str);
      };
      out.push(`<table style="width:100%; border-collapse:collapse; margin:10px 0 16px 0;">${items.map(it => `
        <tr>
          <td style="width:40%; padding:8px 6px; vertical-align:middle;">${formatMatchCell(it.l)}</td>
          <td style="width:4%; text-align:center; vertical-align:middle;">■</td>
          <td style="width:14%;"></td>
          <td style="width:4%; text-align:center; vertical-align:middle;">■</td>
          <td style="width:38%; padding:8px 6px; vertical-align:middle;">${formatMatchCell(it.r)}</td>
        </tr>`).join('')}</table>`);
      i = n - 1;
      continue;
    }

    // Pilihan Ganda (A., B., C., D., E.)
    const mcStart = cleanRow.match(/^([A-Ea-e])[\.\)]\s+(.+)$/);
    if (mcStart && mcStart[1].toUpperCase() === 'A') {
      const mcItems = [{ label: 'A.', text: mcStart[2].trim() }];
      let n = i + 1;
      const expected = ['B', 'C', 'D', 'E'];
      let pos = 0;
      while (n < rows.length && pos < expected.length) {
        const nc = rows[n].trim().replace(/^([#>\s]+)/g, '').trim();
        if (!nc) { n++; continue; }
        const nm = nc.match(/^([A-Ea-e])[\.\)]\s+(.+)$/);
        if (nm && nm[1].toUpperCase() === expected[pos]) {
          mcItems.push({ label: nm[1].toUpperCase() + '.', text: nm[2].trim() });
          pos++; n++;
        } else break;
      }
      if (mcItems.length >= 2) {
        const maxLen = Math.max(...mcItems.map(it => it.text.replace(/\*\*/g, '').length));
        const cols = (maxLen <= 12 && mcItems.length <= 4) ? mcItems.length : (maxLen <= 42 ? 2 : 1);
        out.push(`<div style="display:grid; grid-template-columns:repeat(${cols}, minmax(0,1fr)); gap:4px 16px; margin:4px 0 14px 26px;">
          ${mcItems.map(it => `<div><strong>${it.label}</strong> ${formatInline(it.text)}</div>`).join('')}
        </div>`);
        i = n - 1;
        continue;
      }
    }

    const plainUpper = cleanRow.replace(/[\*\_]/g, '').toUpperCase();
    const isKunciPageBreak = IS_KUNCI_HEADING_RE.test(plainUpper) && cleanRow.length < 120;
    const isLampiranPageBreak = /^([A-Z]|[IVX]+)\.\s+LAMPIRAN\b|^LAMPIRAN\b/.test(plainUpper) && cleanRow.length < 120;
    const isHeading = isKunciPageBreak || isLampiranPageBreak || /^([A-Z]|[IVX]+)\.\s+/.test(plainUpper) || /^(BAGIAN\s+[A-D]|KUNCI JAWABAN|PEDOMAN PENSKORAN|PANDUAN PEMETAAN|PETUNJUK PENGERJAAN|LAMPIRAN|RUBRIK|KISI-KISI|LEMBAR KONFIRMASI)/.test(plainUpper);
    const listMatch = cleanRow.match(/^([0-9]+\.|[a-z][\.\)]|\-|\*)\s+(.+)$/i);
    const hasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(cleanRow);

    if (isHeading && cleanRow.length < 120) {
      if (isKunciPageBreak || isLampiranPageBreak) {
        const padX = isLandscape ? 60 : 72;
        const breakLabel = isKunciPageBreak
          ? '✂ Halaman Baru · Lembar Kunci Jawaban (Terpisah dari Soal Siswa)'
          : 'Halaman Baru · Lampiran';
        out.push(`<div style="margin:36px -${padX}px 28px -${padX}px; padding:12px 16px; background:#e2e8f0; border-top:1px solid #cbd5e1; border-bottom:1px solid #cbd5e1; box-shadow:inset 0 4px 8px rgba(15,23,42,0.07), inset 0 -4px 8px rgba(15,23,42,0.05); text-align:center; font-family:system-ui,-apple-system,sans-serif; font-size:11px; font-weight:700; letter-spacing:0.4px; color:#475569; text-transform:uppercase;">${breakLabel}</div>`);
      }
      out.push(`<h3 style="font-size:15px; font-weight:700; text-transform:uppercase; margin:18px 0 8px 0; color:#0f172a;">${formatInline(cleanRow)}</h3>`);
   } else if (hasArabic && !listMatch && !/[a-zA-Z]{3,}/.test(cleanRow)) {
      out.push(`<div class="arabic-block" dir="rtl">${formatInline(cleanRow)}</div>`);
    } else if (listMatch) {
      const marker = (listMatch[1] === '-' || listMatch[1] === '*') ? '•' : listMatch[1];
      out.push(`<div style="display:flex; gap:8px; margin-bottom:6px; text-align:${isLeftAlign ? 'left' : 'justify'};"><span style="font-weight:700; min-width:22px;">${escapeHTML(marker)}</span><div style="flex:1;">${formatInline(listMatch[2])}</div></div>`);
    } else if (/^(?:Jawaban\s*:\s*)?\.{8,}$/i.test(cleanRow)) {
      const hasAnsLabel = /^Jawaban\s*:/i.test(cleanRow);
      out.push(`<div style="display:flex; align-items:flex-end; gap:6px; margin:4px 0 10px 30px; min-height:20px;">${hasAnsLabel ? '<span>Jawaban:</span>' : ''}<span style="flex:1; border-bottom:1.5px dotted #0f172a; margin-bottom:4px;"></span></div>`);
    } else {
      const isLetterSalutation = isOfficialLetter && /^(Yth\.|Kepada\s+Yth\.|di\s+Tempat|Dengan\s+hormat|Assalamu|Wassalamu|Hormat\s+kami|Tembusan\s*:)/i.test(cleanRow);
      const isAllCapsCenter = !isLeftAlign && cleanRow === cleanRow.toUpperCase() && /[A-Z]/.test(cleanRow) && cleanRow.length < 90;
      const align = isAllCapsCenter ? 'center' : ((isLeftAlign || isLetterSalutation) ? 'left' : 'justify');
      const marginBottom = isLeftAlign ? '3px' : (isLetterSalutation ? '4px' : '8px');
      const extraWeight = isAllCapsCenter ? 'font-weight:700; margin-top:10px;' : '';
      out.push(`<p style="margin:0 0 ${marginBottom} 0; text-align:${align}; ${extraWeight}">${formatInline(cleanRow)}</p>`);
    }
  }

 if (inTable) out.push('</tbody></table>');
  flushPreviewKv();
  flushPreviewLetterMeta();
  container.innerHTML = formatArabicTextInHtml(out.join('\n'));
  requestAnimationFrame(fitPaperPreview);
}

let paperZoomFactor = 1; // 1 = mentok Full A4

function applyPaperScale() {
  const wrap = document.getElementById('editor-preview-wrap');
  const viewport = document.getElementById('editor-preview-viewport');
  const scaler = document.getElementById('editor-paper-scaler');
  const paper = document.getElementById('editor-paper-body');
  const label = document.getElementById('paper-zoom-label');
  if (!wrap || !viewport || !scaler || !paper || wrap.style.display === 'none') return;

  const paperW = parseFloat(paper.style.width) || 794;
  const availableW = Math.max(240, wrap.clientWidth - 24);
  const baseScale = Math.min(1, availableW / paperW);
  const maxZoom = Math.max(2, 1.4 / baseScale);

  paperZoomFactor = Math.min(maxZoom, Math.max(1, paperZoomFactor));
  const finalScale = baseScale * paperZoomFactor;

  paper.style.transform = `scale(${finalScale})`;
  scaler.style.width = `${Math.floor(paperW * finalScale)}px`;
  scaler.style.height = `${Math.ceil(paper.offsetHeight * finalScale)}px`;

  if (label) {
    label.textContent = paperZoomFactor <= 1.01
      ? (paperW > 900 ? 'Full Lanskap' : 'Full A4')
      : `${Math.round(paperZoomFactor * 100)}%`;
  }
}

window.zoomPaperPreview = function(delta) {
  paperZoomFactor = delta === 0 ? 1 : paperZoomFactor + delta;
  applyPaperScale();
};

function bindPaperPinchZoom() {
  const viewport = document.getElementById('editor-preview-viewport');
  if (!viewport || viewport.dataset.pinchBound) return;
  viewport.dataset.pinchBound = '1';

  let startDist = 0;
  let startZoom = 1;
  const getDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

  viewport.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      startDist = getDist(e.touches);
      startZoom = paperZoomFactor;
    }
  }, { passive: true });

  viewport.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && startDist > 0) {
      e.preventDefault();
      paperZoomFactor = startZoom * (getDist(e.touches) / startDist);
      applyPaperScale();
    }
  }, { passive: false });

  viewport.addEventListener('touchend', () => { startDist = 0; }, { passive: true });
}

function fitPaperPreview() {
  paperZoomFactor = 1;
  bindPaperPinchZoom();
  applyPaperScale();
}

window.addEventListener('resize', applyPaperScale);

function renderEditor() {
  setRoute('editor', 'Editor dokumen');
  const doc = state.editor.doc;
  const hasContent = Boolean((state.editor.text || '').trim());
  const activeOrient = getActiveOrientation(doc);
  const isLand = activeOrient === 'landscape';
  
  let displayProvider = title(doc.provider);
  if (state.user && state.user.role !== 'admin') {
     if (doc.provider === 'gemini') displayProvider = 'EduPlan AI (Standard)';
     else if (doc.provider === 'openai') displayProvider = 'EduPlan AI (Pro)';
     else if (doc.provider === 'claude') displayProvider = 'EduPlan AI (Premium)';
     else displayProvider = 'EduPlan AI';
  }
  
 $('#content').innerHTML = `
  <style>
    #content, #content .stack, #content .card {
      min-width: 0 !important;
      max-width: 100% !important;
      box-sizing: border-box;
    }
    #editor-preview-wrap {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      overflow: hidden !important;
      contain: inline-size;
    }
    #editor-preview-viewport {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      overflow: auto !important;
    }
    .edu-toolbar-panel {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin: 14px 0 16px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--line);
    }
    .edu-action-grid {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .edu-action-grid .btn {
      height: 40px;
      min-height: 40px;
      padding: 0 14px;
      font-size: 13px;
      font-weight: 600;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      white-space: nowrap;
      margin: 0;
    }
    .edu-seg-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .edu-seg-control {
      display: inline-grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px;
      padding: 4px;
      background: var(--surface-alt, #f1f5f9);
      border: 1px solid var(--line, #e2e8f0);
      border-radius: 11px;
    }
    .edu-seg-btn {
      border: none;
      background: transparent;
      color: var(--muted, #64748b);
      font-size: 13px;
      font-weight: 600;
      padding: 8px 14px;
      min-height: 34px;
      border-radius: 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: all 0.2s ease;
      white-space: nowrap;
    }
    .edu-seg-btn:hover {
      color: var(--text, #0f172a);
    }
    .edu-seg-btn.is-active {
      background: var(--primary, #5b4de0);
      color: #ffffff;
      box-shadow: 0 2px 6px rgba(91, 77, 224, 0.28);
    }
    .edu-seg-btn:focus {
      outline: none;
    }
    .edu-seg-btn:focus-visible {
      box-shadow: 0 0 0 2px rgba(91, 77, 224, 0.35);
    }
    .edu-orient-group {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 2px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 7px;
    }
    .edu-orient-btn {
      height: 24px;
      min-height: 24px;
      padding: 0 8px;
      border: none;
      border-radius: 5px;
      background: transparent;
      color: #475569;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s ease;
    }
    .edu-orient-btn.is-active {
      background: var(--primary, #5b4de0);
      color: #ffffff;
    }
    .edu-format-bar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      padding: 8px 10px;
      background: var(--surface-alt, #f8fafc);
      border: 1px solid var(--line, #e2e8f0);
      border-bottom: none;
      border-radius: 10px 10px 0 0;
    }
    .edu-format-label {
      font-size: 12px;
      font-weight: 600;
      color: var(--muted, #64748b);
      margin-right: 4px;
    }
    .edu-format-btn {
      height: 34px;
      min-height: 34px;
      padding: 0 11px;
      font-size: 12.5px;
      font-weight: 600;
      border-radius: 8px;
      border: 1px solid var(--line, #e2e8f0);
      background: var(--surface, #ffffff);
      color: var(--text, #1e293b);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      cursor: pointer;
      white-space: nowrap;
      margin: 0;
      transition: background 0.15s ease, border-color 0.15s ease;
    }
    .edu-format-btn:hover {
      background: #f1f5f9;
      border-color: #cbd5e1;
    }
    .edu-format-btn-ai {
      margin-left: auto;
      background: linear-gradient(135deg, #eeebff, #e0e7ff);
      color: var(--primary, #5b4de0);
      border-color: rgba(91, 77, 224, 0.35);
    }
    @media (max-width: 640px) {
      .edu-action-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .edu-action-grid .edu-btn-save {
        grid-column: 1 / -1;
      }
      .edu-action-grid .btn {
        width: 100%;
        padding: 0 10px;
        font-size: 12.5px;
      }
      .edu-seg-control {
        width: 100%;
      }
      .edu-seg-btn {
        padding: 8px 10px;
        font-size: 12.5px;
      }
      .edu-format-bar {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px;
        padding: 10px;
      }
      .edu-format-label {
        grid-column: 1 / -1;
        margin: 0 0 2px 0;
      }
      .edu-format-btn {
        width: 100%;
        height: 36px;
        min-height: 36px;
        padding: 0 8px;
      }
      .edu-format-btn-ai {
        grid-column: 1 / -1;
        margin-left: 0;
      }
    }
  </style>
  <div class="stack">
    <div class="row between">
      <div><h1>Editor dokumen</h1><p class="muted mb-0">${escapeHTML(title(doc.type))} · ${escapeHTML(displayProvider)} · ${escapeHTML(doc.owner)}</p></div>
      ${button('← Riwayat', 'navigate', 'data-route="history"', 'btn-outline')}
    </div>
    <div class="notice">Anda dapat melihat pratinjau kertas, mengganti orientasi Potret/Lanskap, atau menyunting draf sebelum mengunduhnya ke PDF atau Microsoft Word (.docx).</div>
    <form class="card" data-form="save-document">
      ${field('title', 'Judul dokumen', doc.title, {required: true, max: 180})}

      <div class="edu-toolbar-panel">
        <!-- BARIS 1: TOMBOL AKSI UTAMA -->
        <div class="edu-action-grid">
          <button class="btn btn-primary edu-btn-save" type="submit">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
            Simpan perubahan
          </button>
          <button type="button" class="btn" data-action="export" data-format="pdf">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            Unduh PDF
          </button>
          <button type="button" class="btn" data-action="export" data-format="docx">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
            Unduh Word
          </button>
          <button type="button" class="btn btn-outline" data-action="copy">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
            Salin teks
          </button>
          <button type="button" class="btn btn-outline" data-action="use-as-reference" title="Buat dokumen lanjutan dari isi ini">
            ✦ Rujukan AI
          </button>
          <button type="button" class="btn btn-outline" data-action="edit-prompt" title="Kembali ke form untuk mengubah perintah sebelumnya">
            ✎ Edit Perintah
          </button>
        </div>

        <!-- BARIS 2: TAB MODE PRATINJAU KERTAS VS EDIT TEKS -->
        <div class="edu-seg-row">
          <div class="edu-seg-control" role="tablist" aria-label="Mode tampilan editor">
            <button type="button" id="tab-editor-preview" class="edu-seg-btn ${hasContent ? 'is-active' : ''}" onclick="switchEditorTab('preview')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
              Pratinjau Kertas
            </button>
            <button type="button" id="tab-editor-edit" class="edu-seg-btn ${hasContent ? '' : 'is-active'}" onclick="switchEditorTab('edit')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
              Edit Teks
            </button>
          </div>
        </div>
      </div>

      <!-- TOMBOL AI REFINE MELAYANG -->
      <button type="button" data-action="refine-selected" id="btn-refine-ai" style="display: none; position: fixed; bottom: 40px; left: 50%; transform: translateX(-50%); z-index: 9999; background: linear-gradient(135deg, #a855f7, #6366f1); color: white; border: none; box-shadow: 0 10px 25px rgba(99, 102, 241, 0.5); padding: 12px 24px; border-radius: 50px; font-size: 14px; font-weight: bold; align-items: center; gap: 8px; cursor: pointer; transition: transform 0.2s;">
         <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83"></path></svg>
         Perbaiki Teks AI
      </button>

      <!-- WADAH PRATINJAU KERTAS A4 -->
      <div id="editor-preview-wrap" style="display:${hasContent ? 'block' : 'none'}; width:100%; max-width:100%; box-sizing:border-box; background:#e2e8f0; border:1px solid var(--line); border-radius:12px; padding:10px; margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px; padding:6px 8px; background:#ffffff; border-radius:8px; border:1px solid #cbd5e1;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <small style="color:#475569; font-weight:600; font-size:12px;">Kertas A4</small>
            <div class="edu-orient-group" role="group" aria-label="Orientasi kertas cetak">
              <button type="button" id="btn-orient-portrait" class="edu-orient-btn ${isLand ? '' : 'is-active'}" onclick="setPaperOrientation('portrait')" title="Cetak Tegak (Portrait)">Potret</button>
              <button type="button" id="btn-orient-landscape" class="edu-orient-btn ${isLand ? 'is-active' : ''}" onclick="setPaperOrientation('landscape')" title="Cetak Mendatar (Landscape)">Lanskap</button>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <button type="button" onclick="zoomPaperPreview(-0.25)" style="width:28px; height:28px; min-height:28px; padding:0; border:1px solid #cbd5e1; border-radius:6px; background:#f8fafc; color:#0f172a; font-weight:700; cursor:pointer;">−</button>
            <button type="button" id="paper-zoom-label" onclick="zoomPaperPreview(0)" style="height:28px; min-height:28px; padding:0 10px; border:1px solid #cbd5e1; border-radius:6px; background:#ffffff; color:#0f172a; font-size:12px; font-weight:600; cursor:pointer;" title="Reset ukuran pas layar">${isLand ? 'Full Lanskap' : 'Full A4'}</button>
            <button type="button" onclick="zoomPaperPreview(0.25)" style="width:28px; height:28px; min-height:28px; padding:0; border:1px solid #cbd5e1; border-radius:6px; background:#f8fafc; color:#0f172a; font-weight:700; cursor:pointer;">+</button>
          </div>
        </div>
        <div id="editor-preview-viewport" style="width:100%; max-height:70vh; overflow:auto; -webkit-overflow-scrolling:touch; touch-action:pan-x pan-y;">
          <div id="editor-paper-scaler" style="position:relative; margin:0 auto; overflow:hidden;">
            <div id="editor-paper-body" style="position:absolute; top:0; left:0; background:#ffffff; color:#0f172a; width:${isLand ? '1123px' : '794px'}; min-height:${isLand ? '794px' : '1123px'}; padding:${isLand ? '48px 60px' : '60px 72px'}; box-sizing:border-box; border-radius:2px; box-shadow:0 6px 24px rgba(15,23,42,0.16); font-family:'Times New Roman', Times, serif; font-size:15px; line-height:1.55; transform-origin:top left;"></div>
          </div>
        </div>
      </div>

      <!-- WADAH EDIT TEKS -->
      <div id="editor-edit-wrap" style="display:${hasContent ? 'none' : 'block'};">
       <div class="edu-format-bar">
          <span class="edu-format-label">Format Cepat</span>
          <button type="button" class="edu-format-btn" onmousedown="event.preventDefault()" onclick="insertEditorFormat('bold')" title="Teks Tebal"><b>B</b> Tebal</button>
          <button type="button" class="edu-format-btn" onmousedown="event.preventDefault()" onclick="insertEditorFormat('italic')" title="Teks Miring"><i>I</i> Miring</button>
          <button type="button" class="edu-format-btn" onmousedown="event.preventDefault()" onclick="insertEditorFormat('heading')" title="Subjudul Baru"><b>H</b> Judul Bagian</button>
          <button type="button" class="edu-format-btn" onmousedown="event.preventDefault()" onclick="insertEditorFormat('table')" title="Sisipkan Tabel">+ Tabel</button>
          <button type="button" class="edu-format-btn edu-format-btn-ai" onmousedown="event.preventDefault()" onclick="triggerAIImage()" title="Buat Gambar Ilustrasi dengan AI">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
            Gambar AI
          </button>
        </div>

        <label class="field" style="margin-top: 0;">
          <textarea class="editor" name="text" id="editor-text" maxlength="150000" style="border-top-left-radius: 0; border-top-right-radius: 0;"></textarea>
        </label>
      </div>

      <div class="row between">
        <small id="editor-status" class="muted">Tersimpan · revisi ${doc.revision}</small>
        <small id="editor-word-stats" class="muted">0 kata · 0 karakter · ~1 hal A4</small>
      </div>
    </form>
  </div>`;
  $('#editor-text').value = state.editor.text;
  updateEditorStats();
  if (hasContent) renderPaperPreview();
}

function editorValues() {
  const values = formValues($('[data-form="save-document"]'));
  return {id: state.editor.doc.id, revision: state.editor.doc.revision, title: values.title, text: values.text};
}

function syncDocument(doc) {
  const index = state.documents.findIndex(d => d.id === doc.id);
  if (index >= 0) state.documents[index] = doc;
}

async function persistEditor() {
  const prevOrient = state.editor?.orientation;
  const values = editorValues();
  const doc = await api('saveDocument', values);
  state.editor = {doc, text: values.text, orientation: prevOrient};
  state.dirty = false;
  syncDocument(doc);
  $('#editor-status').textContent = `Tersimpan · revisi ${doc.revision}`;
}



async function saveDocument() {
  await run(async () => { await persistEditor(); showToast('Perubahan disimpan.'); }, 'Menyimpan dokumen...');
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name.replace(/[\\/:*?"<>|]/g, '-');
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}



async function svgToPngDataUrl(svgString) {
  return new Promise((resolve) => {
    try {
      let cleanSvg = svgString.trim();
      if (!cleanSvg.includes('xmlns=')) {
        cleanSvg = cleanSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      // Amankan karakter '&' yang tidak ter-escape di dalam teks SVG agar tidak gagal render
      cleanSvg = cleanSvg.replace(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[\da-f]+;)/gi, '&amp;');

      const vbMatch = cleanSvg.match(/viewBox=["']?\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)/i);
      const wMatch = cleanSvg.match(/\bwidth=["']?(\d+)/i);
      const hMatch = cleanSvg.match(/\bheight=["']?(\d+)/i);
      const width = wMatch ? Math.min(Math.max(Number(wMatch[1]), 120), 520) : (vbMatch ? Math.min(Math.max(Number(vbMatch[1]), 120), 520) : 320);
      const height = hMatch ? Math.min(Math.max(Number(hMatch[1]), 80), 420) : (vbMatch ? Math.min(Math.max(Number(vbMatch[2]), 80), 420) : 200);

      const svgBlob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width * 3;
        canvas.height = height * 3;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve({ src: canvas.toDataURL('image/png'), width, height });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    } catch (_) {
      resolve(null);
    }
  });
}



async function buildNativeDocx(cfg) {
  let docxLib;
  try {
    docxLib = await import('https://cdn.jsdelivr.net/npm/docx@8.5.0/+esm');
  } catch (_) {
    docxLib = await import('https://esm.sh/docx@8.5.0');
  }

  const {
    Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
    ImageRun, WidthType, AlignmentType, BorderStyle, VerticalAlign, ShadingType, PageOrientation
  } = docxLib;

  const FONT = 'Times New Roman';
  const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const THIN_BORDER = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
  const DOUBLE_BORDER = { style: BorderStyle.DOUBLE, size: 12, color: '000000' };
  const NO_BORDERS = { top: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER };
  const BOX_BORDERS = { top: THIN_BORDER, bottom: THIN_BORDER, left: THIN_BORDER, right: THIN_BORDER, insideHorizontal: THIN_BORDER, insideVertical: THIN_BORDER };

  const base64ToBytes = (dataUrl) => {
    const b64 = dataUrl.split(',')[1] || '';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  };

  const loadImageAsPng = async (src, maxW = 420, maxH = 260) => {
    if (!src) return null;
    try {
      let dataUrl = src;
      if (!src.startsWith('data:')) {
        const res = await fetch(src);
        if (!res.ok) return null;
        const blob = await res.blob();
        dataUrl = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onloadend = () => resolve(r.result);
          r.onerror = reject;
          r.readAsDataURL(blob);
        });
      }
      const dims = await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth || 200, h: img.naturalHeight || 200 });
        img.onerror = () => resolve(null);
        img.src = dataUrl;
      });
      if (!dims) return null;

      let pngUrl = dataUrl;
      if (!dataUrl.startsWith('data:image/png')) {
        pngUrl = await new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            c.width = dims.w;
            c.height = dims.h;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0);
            resolve(c.toDataURL('image/png'));
          };
          img.onerror = () => resolve(null);
          img.src = dataUrl;
        });
      }
      if (!pngUrl) return null;

      const scale = Math.min(1, maxW / dims.w, maxH / dims.h);
      return {
        data: base64ToBytes(pngUrl),
        width: Math.max(24, Math.round(dims.w * scale)),
        height: Math.max(24, Math.round(dims.h * scale))
      };
    } catch (_) {
      return null;
    }
  };

  const cleanMathText = (str) => String(str || '')
    .replace(/\\left\b/gi, '').replace(/\\right\b/gi, '').replace(/\\cdot\b/gi, '×')
    .replace(/\\times/gi, '×').replace(/\\dots/gi, '...').replace(/\\div/gi, '÷')
    .replace(/\\leq/gi, '≤').replace(/\\geq/gi, '≥').replace(/\\pm/gi, '±')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\^2\b/g, '²').replace(/\^3\b/g, '³')
    .replace(/[\$\\]/g, '');

  const parseInlineRuns = (text, baseOpts = {}) => {
    const runs = [];
    const lines = String(text || '').split(/<br\s*\/?>/i);
    const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
    lines.forEach((line, lineIdx) => {
      let last = 0;
      let m;
      tokenRegex.lastIndex = 0;
      let firstInLine = true;
      const pushRun = (runText, extra = {}) => {
        const opts = { text: runText, font: FONT, size: 24, ...baseOpts, ...extra };
        if (lineIdx > 0 && firstInLine) {
          opts.break = 1;
          firstInLine = false;
        }
        runs.push(new TextRun(opts));
      };
      while ((m = tokenRegex.exec(line)) !== null) {
        if (m.index > last) pushRun(line.slice(last, m.index));
        const tok = m[0];
        if (tok.startsWith('**')) pushRun(tok.slice(2, -2), { bold: true });
        else pushRun(tok.slice(1, -1), { italics: true });
        last = m.index + tok.length;
      }
      if (last < line.length) pushRun(line.slice(last));
      else if (lineIdx > 0 && firstInLine) pushRun('');
    });
    if (!runs.length) runs.push(new TextRun({ text: '', font: FONT, size: 24, ...baseOpts }));
    return runs;
  };

  const children = [];

  // 1. KOP SURAT & PENGATURAN ORIENTASI (Potret = 9072 DXA, Lanskap = 14570 DXA)
  const menuCfg = getMenuConfig(cfg.docType);
  const isLandscape = (cfg.orientation || menuCfg.pageOrientation) === 'landscape';
  const isLeftAlign = menuCfg.textAlign === 'left';
  const isOfficialLetter = menuCfg.headerMode === 'official_letter';
  const PAGE_W = isLandscape ? 14570 : 9072;
  const sig = cfg.sig || getSignatureData(state.user, state.editor?.doc, menuCfg.rightSignerLabel);
  const principalRunOpts = sig.principalNameDisplay.startsWith('_')
    ? { bold: true }
    : { bold: true, underline: {} };
  const teacherRunOpts = sig.teacherNameDisplay.startsWith('_')
    ? { bold: true }
    : { bold: true, underline: {} };

  if (menuCfg.headerMode !== 'clean') {
    const [leftLogo, rightLogo] = await Promise.all([
      loadImageAsPng(cfg.logoLeftUrl, 68, 68),
      loadImageAsPng(cfg.logoRightUrl, 68, 68)
    ]);

    const LOGO_W = 1400;
    const TEXT_W = PAGE_W - (leftLogo ? LOGO_W : 0) - (rightLogo ? LOGO_W : 0);

    const kopColWidths = [];
    const kopCells = [];
    const kopCellBorders = { top: NO_BORDER, left: NO_BORDER, right: NO_BORDER, bottom: DOUBLE_BORDER };

    if (leftLogo) {
      kopColWidths.push(LOGO_W);
      kopCells.push(new TableCell({
        width: { size: LOGO_W, type: WidthType.DXA },
        borders: kopCellBorders,
        verticalAlign: VerticalAlign.CENTER,
        margins: { top: 0, bottom: 100, left: 0, right: 60 },
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new ImageRun({ data: leftLogo.data, transformation: { width: leftLogo.width, height: leftLogo.height } })]
        })]
      }));
    }

    kopColWidths.push(TEXT_W);
    kopCells.push(new TableCell({
      width: { size: TEXT_W, type: WidthType.DXA },
      borders: kopCellBorders,
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 0, bottom: 100, left: 80, right: 80 },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 40 },
          children: [
            new TextRun({ text: String(cfg.schoolRegion || '').toUpperCase(), font: FONT, size: 26, bold: true }),
            new TextRun({ text: String(cfg.schoolName || '').toUpperCase(), font: FONT, size: 28, bold: true, break: 1 })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 0 },
          children: [
            new TextRun({ text: `Alamat : ${cfg.schoolAddress}`, font: FONT, size: 19 }),
            new TextRun({ text: `Kontak : ${cfg.schoolPhone}, E-mail : ${cfg.userEmail}`, font: FONT, size: 19, break: 1 })
          ]
        })
      ]
    }));

    if (rightLogo) {
      kopColWidths.push(LOGO_W);
      kopCells.push(new TableCell({
        width: { size: LOGO_W, type: WidthType.DXA },
        borders: kopCellBorders,
        verticalAlign: VerticalAlign.CENTER,
        margins: { top: 0, bottom: 100, left: 60, right: 0 },
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new ImageRun({ data: rightLogo.data, transformation: { width: rightLogo.width, height: rightLogo.height } })]
        })]
      }));
    }

    children.push(new Table({
      width: { size: PAGE_W, type: WidthType.DXA },
      columnWidths: kopColWidths,
      borders: NO_BORDERS,
      rows: [new TableRow({ cantSplit: true, children: kopCells })]
    }));

    children.push(new Paragraph({ spacing: { before: 120, after: 80 }, children: [] }));
  }

  // 2. JUDUL & KOTAK BIODATA UJIAN / HEADER DOKUMEN
  if (cfg.isExamDoc) {
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 140 },
      children: [new TextRun({ text: String(cfg.cleanExamTitle || '').toUpperCase(), font: FONT, size: 26, bold: true })]
    }));

    const HALF_W = Math.floor(PAGE_W / 2);
    const makeBioLines = (pairs) => pairs.map(([k, v]) => new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 40 },
      children: [new TextRun({ text: `${k}\t: ${v}`, font: FONT, size: 21 })],
      tabStops: [{ type: 'left', position: 1450 }]
    }));

    children.push(new Table({
      width: { size: PAGE_W, type: WidthType.DXA },
      columnWidths: [HALF_W, HALF_W],
      borders: BOX_BORDERS,
      rows: [new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: HALF_W, type: WidthType.DXA },
            margins: { top: 80, bottom: 80, left: 100, right: 80 },
            children: makeBioLines([
              ['Nama Siswa', '.........................'],
              ['Kelas / Fase', cfg.kelasText],
              ['Nomor Absen', '.........................'],
              ['Mata Pelajaran', cfg.mapelText]
            ])
          }),
          new TableCell({
            width: { size: HALF_W, type: WidthType.DXA },
            margins: { top: 80, bottom: 80, left: 100, right: 80 },
            children: makeBioLines([
              ['Hari / Tanggal', cfg.tanggalText],
              ['Waktu', cfg.waktuText],
              ['Nilai', '']
            ])
          })
        ]
      })]
    }));
    children.push(new Paragraph({ spacing: { after: 140 }, children: [] }));

  } else if (menuCfg.headerMode !== 'official_letter') {
    const cleanDocTitle = String(cfg.docTitle || '').replace(/^Draf\s+/i, '').trim();
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      children: [new TextRun({ text: cleanDocTitle.toUpperCase(), font: FONT, size: 28, bold: true })]
    }));
  }

  // 3. EKSTRAK & KONVERSI SEMUA <svg> KE PNG BYTES
  const svgBlocks = [];
  const normalizedText = stripExamMetaPreamble(cfg.rawText, cfg.isExamDoc)
    .replace(/```(?:svg|xml|html)?\s*(<svg[\s\S]*?<\/svg>)\s*```/gi, '$1')
    .replace(/[ \t]*\n?[ \t]*<svg[\s\S]*?<\/svg>[ \t]*\n?[ \t]*/gi, (fullMatch, offset, fullStr) => {
      const svgOnly = fullMatch.match(/<svg[\s\S]*?<\/svg>/i)[0];
      const idx = svgBlocks.length;
      svgBlocks.push(svgOnly);
      const prevLineStart = fullStr.lastIndexOf('\n', Math.max(0, offset - 1)) + 1;
      const prevText = fullStr.slice(prevLineStart, offset).trim();
      if (prevText.startsWith('|') && !prevText.endsWith('|')) {
        return ` [[SVG_INLINE_${idx}]] `;
      }
      return `\n[[SVG_BLOCK_${idx}]]\n`;
    });

  const svgImages = await Promise.all(svgBlocks.map(async (svgCode) => {
    const png = await svgToPngDataUrl(svgCode);
    if (!png) return null;
    const scale = Math.min(1, 400 / png.width);
    return {
      data: base64ToBytes(png.src),
      width: Math.round(png.width * scale),
      height: Math.round(png.height * scale)
    };
  }));

  // 4. PARSE ISI DOKUMEN KE ELEMEN WORD ASLI
  const rows = normalizedText.split('\n');
  let tableBuffer = [];
  let kvBuffer = [];
  let letterMetaBuffer = [];
  let skipSignatureLines = false;
  let forcePageBreak = false;
  let contentCounter = 0;

  const flushTable = () => {
    if (!tableBuffer.length) return;
    const colCount = Math.max(1, tableBuffer[0].length);
    const getColWidth = (headerText) => {
      const h = String(headerText || '').replace(/[\*\_\s\.]/g, '').toLowerCase();
      if (h === 'no' || h === 'nomor' || h === 'nosoal') return 560;
      if (h === 'jp' || h === 'alokasijp' || h === 'jam' || h === 'semester' || h === 'skor' || h === 'bobot' || h === 'nilai' || h === 'level' || h === 'levelkognitif' || h === 'ya' || h === 'tidak' || h === 's' || h === 'i' || h === 'a' || h === 'l/p') return 820;
      return 0;
    };
    const fixedWidths = colCount >= 3 ? tableBuffer[0].map(getColWidth) : Array(colCount).fill(0);
    const usedFixed = fixedWidths.reduce((a, b) => a + b, 0);
    const flexCount = fixedWidths.filter(w => w === 0).length;
    const colWidths = (flexCount > 0 && usedFixed < PAGE_W - 1500)
      ? fixedWidths.map(w => w || Math.floor((PAGE_W - usedFixed) / flexCount))
      : Array(colCount).fill(Math.floor(PAGE_W / colCount));

    const cellFontSize = colCount >= 6 ? (isLandscape ? 20 : 18) : 21;
    const cellSideMargin = colCount >= 6 ? 55 : 80;

    const docRows = tableBuffer.map((cells, rIdx) => {
      const padded = [...cells];
      while (padded.length < colCount) padded.push('');
      const isHead = rIdx === 0;
      return new TableRow({
        cantSplit: true,
        tableHeader: isHead,
        children: padded.slice(0, colCount).map((c, cIdx) => new TableCell({
          width: { size: colWidths[cIdx], type: WidthType.DXA },
          shading: isHead ? { type: ShadingType.CLEAR, fill: 'F2F2F2' } : undefined,
          verticalAlign: isHead ? VerticalAlign.CENTER : VerticalAlign.TOP,
          margins: { top: 70, bottom: 70, left: cellSideMargin, right: cellSideMargin },
          children: (() => {
            const cellParts = String(c || '').split(/(\[\[SVG_INLINE_\d+\]\])/g).filter(p => p.trim() !== '');
            if (!cellParts.length) return [new Paragraph({ spacing: { after: 0 }, children: [] })];
            return cellParts.map(part => {
              const sm = part.match(/^\[\[SVG_INLINE_(\d+)\]\]$/);
              if (sm) {
                const imgObj = svgImages[Number(sm[1])];
                if (imgObj) {
                  const maxCellW = Math.max(90, Math.floor(colWidths[cIdx] / 18));
                  const s = Math.min(1, maxCellW / imgObj.width);
                  return new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 40, after: 40 },
                    children: [new ImageRun({ data: imgObj.data, transformation: { width: Math.round(imgObj.width * s), height: Math.round(imgObj.height * s) } })]
                  });
                }
                return new Paragraph({ spacing: { after: 0 }, children: [] });
              }
              return new Paragraph({
                alignment: (isHead || fixedWidths[cIdx] > 0) ? AlignmentType.CENTER : AlignmentType.LEFT,
                spacing: { after: 0 },
                children: parseInlineRuns(cleanMathText(part), { size: cellFontSize, bold: isHead })
              });
            });
          })()
        }))
      });
    });

    children.push(new Table({
      width: { size: PAGE_W, type: WidthType.DXA },
      columnWidths: colWidths,
      borders: BOX_BORDERS,
      rows: docRows
    }));
    children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
    tableBuffer = [];
  };

  const flushKv = () => {
    if (!kvBuffer.length) return;
    const kW = isLandscape ? 3000 : 2400;
    const cW = 360;
    const vW = PAGE_W - kW - cW;
    const kvRows = kvBuffer.map(([k, v]) => new TableRow({
      cantSplit: true,
      children: [
        new TableCell({ width: { size: kW, type: WidthType.DXA }, borders: NO_BORDERS, margins: { top: 40, bottom: 40, left: 80, right: 40 }, children: [new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: k, font: FONT, size: 24 })] })] }),
        new TableCell({ width: { size: cW, type: WidthType.DXA }, borders: NO_BORDERS, margins: { top: 40, bottom: 40, left: 0, right: 0 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: ':', font: FONT, size: 24 })] })] }),
        new TableCell({ width: { size: vW, type: WidthType.DXA }, borders: NO_BORDERS, margins: { top: 40, bottom: 40, left: 40, right: 80 }, children: [new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 0 }, children: parseInlineRuns(v) })] })
      ]
    }));
    children.push(new Table({
      width: { size: PAGE_W, type: WidthType.DXA },
      columnWidths: [kW, cW, vW],
      borders: { top: THIN_BORDER, bottom: THIN_BORDER, left: THIN_BORDER, right: THIN_BORDER, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER },
      rows: kvRows
    }));
    children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
    kvBuffer = [];
  };

  const flushLetterMeta = () => {
    if (!letterMetaBuffer.length) return;
    if (letterMetaBuffer.length === 1 && /^nomor$/i.test(letterMetaBuffer[0][0])) {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 160 },
        children: [new TextRun({ text: `${letterMetaBuffer[0][0]}: `, font: FONT, size: 24 }), ...parseInlineRuns(letterMetaBuffer[0][1])]
      }));
      letterMetaBuffer = [];
      return;
    }
    const kW = 1500;
    const cW = 300;
    const vW = PAGE_W - kW - cW;
    const metaRows = letterMetaBuffer.map(([k, v]) => new TableRow({
      cantSplit: true,
      children: [
        new TableCell({ width: { size: kW, type: WidthType.DXA }, borders: NO_BORDERS, margins: { top: 20, bottom: 20, left: 0, right: 40 }, children: [new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: k, font: FONT, size: 24 })] })] }),
        new TableCell({ width: { size: cW, type: WidthType.DXA }, borders: NO_BORDERS, margins: { top: 20, bottom: 20, left: 0, right: 0 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: ':', font: FONT, size: 24 })] })] }),
        new TableCell({ width: { size: vW, type: WidthType.DXA }, borders: NO_BORDERS, margins: { top: 20, bottom: 20, left: 40, right: 0 }, children: [new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 0 }, children: parseInlineRuns(v) })] })
      ]
    }));
    children.push(new Table({
      width: { size: PAGE_W, type: WidthType.DXA },
      columnWidths: [kW, cW, vW],
      borders: NO_BORDERS,
      rows: metaRows
    }));
    children.push(new Paragraph({ spacing: { after: 140 }, children: [] }));
    letterMetaBuffer = [];
  };

  for (let i = 0; i < rows.length; i++) {
    const tRow = rows[i].trim();

    const svgPh = tRow.match(/^\[\[SVG_BLOCK_(\d+)\]\]$/);
    if (svgPh) {
      flushTable();
      flushKv();
      flushLetterMeta();
      const imgObj = svgImages[Number(svgPh[1])];
      if (imgObj) {
        children.push(new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 140 },
          children: [new ImageRun({ data: imgObj.data, transformation: { width: imgObj.width, height: imgObj.height } })]
        }));
      }
      contentCounter++;
      continue;
    }

    if (tRow === '---' || tRow === '***' || tRow === '___' || tRow === '$$') continue;

    // Gambar Markdown ![alt](url)
    const mdImg = tRow.match(/^!\[(.*?)\]\((.*?)\)$/);
    if (mdImg) {
      flushTable();
      flushKv();
      flushLetterMeta();
      const imgObj = await loadImageAsPng(mdImg[2].replace(/&amp;/g, '&'), 380, 240);
      if (imgObj) {
        children.push(new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 40 },
          children: [new ImageRun({ data: imgObj.data, transformation: { width: imgObj.width, height: imgObj.height } })]
        }));
        if (mdImg[1]) {
          children.push(new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 140 },
            children: [new TextRun({ text: `Gambar: ${mdImg[1]}`, font: FONT, size: 20, italics: true, color: '555555' })]
          }));
        }
      }
      contentCounter++;
      continue;
    }

    const cleanTextForMatch = tRow.replace(/^[#>\s]+/, '').replace(/[\*\_]/g, '').trim();

    if (skipSignatureLines) {
      if (/^(tembusan|lembar konfirmasi|catatan|lampiran)\b/i.test(cleanTextForMatch)) {
        skipSignatureLines = false;
      } else if (cleanTextForMatch.match(/Kepala|NIP|Guru|Pelajaran|Tata Usaha|Dibuat oleh|Disusun oleh|Penyusun|Tanda Tangan|Sekretaris|Ketua|Panitia|Koordinator|Pembina|Notulis|____|\.\.\.\.|\[Nama|\(|wali\s+kelas/i) || cleanTextForMatch.match(/^[\W_]+$/) || cleanTextForMatch === '') {
        continue;
      } else {
        skipSignatureLines = false;
      }
    }

    if (menuCfg.signatureMode === 'principal_only' && /^(Kepala Sekolah|Mengetahui),?\s*$/i.test(cleanTextForMatch)) {
      flushTable();
      flushKv();
      flushLetterMeta();
      skipSignatureLines = true;
      contentCounter++;

      const sigW = Math.floor(PAGE_W / 2);
      children.push(new Table({
        width: { size: PAGE_W, type: WidthType.DXA },
        columnWidths: [sigW, sigW],
        borders: NO_BORDERS,
        rows: [new TableRow({
          cantSplit: true,
          children: [
            new TableCell({ width: { size: sigW, type: WidthType.DXA }, borders: NO_BORDERS, children: [new Paragraph({ children: [] })] }),
            new TableCell({
              width: { size: sigW, type: WidthType.DXA },
              borders: NO_BORDERS,
              children: [
                new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240, after: 0 }, children: [new TextRun({ text: sig.dateLine, font: FONT, size: 24 }), new TextRun({ text: 'Kepala Sekolah', font: FONT, size: 24, break: 1 })] }),
                new Paragraph({ spacing: { before: 600, after: 0 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: sig.principalNameDisplay, font: FONT, size: 24, ...principalRunOpts })] }),
                new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: sig.principalNipLine, font: FONT, size: 24 })] })
              ]
            })
          ]
        })]
      }));
      continue;
    }

    if (menuCfg.signatureMode !== 'none' && cleanTextForMatch.match(/^Mengetahui,?/i)) {
      flushTable();
      flushKv();
      flushLetterMeta();
      skipSignatureLines = true;
      forcePageBreak = true;
      contentCounter++;

      const sigW = Math.floor(PAGE_W / 2);
      children.push(new Table({
        width: { size: PAGE_W, type: WidthType.DXA },
        columnWidths: [sigW, sigW],
        borders: NO_BORDERS,
        rows: [new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: sigW, type: WidthType.DXA },
              borders: NO_BORDERS,
              children: [
                new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240, after: 0 }, children: [new TextRun({ text: 'Mengetahui,', font: FONT, size: 24 }), new TextRun({ text: 'Kepala Sekolah', font: FONT, size: 24, break: 1 })] }),
                new Paragraph({ spacing: { before: 600, after: 0 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: sig.principalNameDisplay, font: FONT, size: 24, ...principalRunOpts })] }),
                new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: sig.principalNipLine, font: FONT, size: 24 })] })
              ]
            }),
            new TableCell({
              width: { size: sigW, type: WidthType.DXA },
              borders: NO_BORDERS,
              children: [
                new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240, after: 0 }, children: [new TextRun({ text: sig.dateLine, font: FONT, size: 24 }), new TextRun({ text: sig.rightRole, font: FONT, size: 24, break: 1 })] }),
                new Paragraph({ spacing: { before: 600, after: 0 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: sig.teacherNameDisplay, font: FONT, size: 24, ...teacherRunOpts })] }),
                new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: sig.teacherNipLine, font: FONT, size: 24 })] })
              ]
            })
          ]
        })]
      }));
      continue;
    }

    // Tabel Markdown
    if (tRow.startsWith('|') && tRow.endsWith('|')) {
      flushKv();
      flushLetterMeta();
      if (tRow.match(/^\|(?=[^|]*-)[\s\-\:\|]+\|$/)) continue;
      let cells = tRow.split('|');
      if (cells.length > 0 && cells[0].trim() === '') cells.shift();
      if (cells.length > 0 && cells[cells.length - 1].trim() === '') cells.pop();
      tableBuffer.push(cells.map(c => c.trim()));
      contentCounter++;
      continue;
    } else {
      flushTable();
    }

   let cleanRow = sanitizeDocumentLine(cleanMathText(tRow.replace(/^([#>\s]+)/g, '').trim()), cfg.isExamDoc);
    cleanRow = cleanRow.replace(/^([0-9]+\.|[a-z][\.\)]|\-|\*)\s*>\s*/i, '$1 ');

    // Blok Kepala Surat Dinas (Nomor / Lampiran / Hal tanpa bullet)
    if (isOfficialLetter && !cleanRow.includes('|')) {
      const letterMetaMatch = cleanRow.match(/^(?:[\-\*\u2022]\s*)?(?:\*\*)?(Nomor|Lampiran|Hal|Perihal|Sifat)(?:\*\*)?\s*:\s*(.*)$/i);
      if (letterMetaMatch) {
        flushKv();
        letterMetaBuffer.push([letterMetaMatch[1].trim(), letterMetaMatch[2].trim()]);
        contentCounter++;
        continue;
      } else {
        flushLetterMeta();
      }
    } else {
      flushLetterMeta();
    }

    // Kotak Key-Value (- **Key** : Value)
    const kvMatch = cleanRow.match(/^[\-\*\>]\s*(?:>\s*)?(?:\*\*)?([^:\*]{2,50})(?:\*\*)?\s*:\s*(.+)$/i);
    if (kvMatch && !cleanRow.includes('|') && IDENTITY_KEY_RE.test(kvMatch[1].trim())) {
      kvBuffer.push([kvMatch[1].trim(), kvMatch[2].trim()]);
      contentCounter++;
      continue;
    } else {
      flushKv();
    }

// Soal Menjodohkan (<==>)
    const matchRow = cleanRow.match(/^(.+?)\s*(?:<==>|<=>|<->)\s*(.+)$/);
    if (matchRow && !/^petunjuk/i.test(cleanRow)) {
      const matchItems = [{ left: matchRow[1].trim(), right: matchRow[2].trim() }];
      let nextIdx = i + 1;
      while (nextIdx < rows.length) {
        const nextClean = cleanMathText(rows[nextIdx].trim().replace(/^([#>\s]+)/g, '').trim());
        if (nextClean === '') { nextIdx++; continue; }
        const nextMatch = nextClean.match(/^(.+?)\s*(?:<==>|<=>|<->)\s*(.+)$/);
        if (nextMatch && !/^petunjuk/i.test(nextClean)) {
          matchItems.push({ left: nextMatch[1].trim(), right: nextMatch[2].trim() });
          nextIdx++;
        } else break;
      }

      const makeMatchParagraph = (text) => {
        const m = String(text || '').match(/^(\d+\.|[a-z][\.\)])\s+(.+)$/i);
        if (m) {
          return new Paragraph({
            indent: { left: 360, hanging: 360 },
            spacing: { after: 0 },
            children: [new TextRun({ text: `${m[1]} `, font: FONT, size: 24 }), ...parseInlineRuns(m[2])]
          });
        }
        return new Paragraph({ spacing: { after: 0 }, children: parseInlineRuns(text) });
      };

      const mLeft = Math.floor(PAGE_W * 0.38);
      const mGap = Math.floor(PAGE_W * 0.20);
      const mRight = PAGE_W - mLeft - mGap - 720;
      const mCols = [mLeft, 360, mGap, 360, mRight];
      children.push(new Table({
        width: { size: PAGE_W, type: WidthType.DXA },
        columnWidths: mCols,
        borders: NO_BORDERS,
        rows: matchItems.map(item => new TableRow({
          cantSplit: true,
          children: [
            new TableCell({ width: { size: mCols[0], type: WidthType.DXA }, borders: NO_BORDERS, verticalAlign: VerticalAlign.CENTER, margins: { top: 100, bottom: 100, left: 120, right: 60 }, children: [makeMatchParagraph(item.left)] }),
            new TableCell({ width: { size: mCols[1], type: WidthType.DXA }, borders: NO_BORDERS, verticalAlign: VerticalAlign.CENTER, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: '■', font: FONT, size: 18 })] })] }),
            new TableCell({ width: { size: mCols[2], type: WidthType.DXA }, borders: NO_BORDERS, children: [new Paragraph({ spacing: { after: 0 }, children: [] })] }),
            new TableCell({ width: { size: mCols[3], type: WidthType.DXA }, borders: NO_BORDERS, verticalAlign: VerticalAlign.CENTER, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: '■', font: FONT, size: 18 })] })] }),
            new TableCell({ width: { size: mCols[4], type: WidthType.DXA }, borders: NO_BORDERS, verticalAlign: VerticalAlign.CENTER, margins: { top: 100, bottom: 100, left: 60, right: 60 }, children: [makeMatchParagraph(item.right)] })
          ]
        }))
      }));

      children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
      i = nextIdx - 1;
      contentCounter++;
      continue;
    }

    // Pilihan Ganda (A., B., C., D., E.)
    const mcStart = cleanRow.match(/^([A-Ea-e])[\.\)]\s+(.+)$/);
    if (mcStart && mcStart[1].toUpperCase() === 'A') {
      const mcItems = [{ label: 'A.', text: mcStart[2].trim() }];
      let nextIdx = i + 1;
      const expected = ['B', 'C', 'D', 'E'];
      let pos = 0;
      while (nextIdx < rows.length && pos < expected.length) {
        const nextClean = cleanMathText(rows[nextIdx].trim().replace(/^([#>\s]+)/g, '').trim());
        if (nextClean === '') { nextIdx++; continue; }
        const nextMatch = nextClean.match(/^([A-Ea-e])[\.\)]\s+(.+)$/);
        if (nextMatch && nextMatch[1].toUpperCase() === expected[pos]) {
          mcItems.push({ label: nextMatch[1].toUpperCase() + '.', text: nextMatch[2].trim() });
          pos++;
          nextIdx++;
        } else break;
      }

      if (mcItems.length >= 2) {
        const maxLen = Math.max(...mcItems.map(it => it.text.replace(/\*\*/g, '').length));
        const cols = (maxLen <= 12 && mcItems.length <= 4) ? mcItems.length : (maxLen <= 42 ? 2 : 1);

        if (cols === 1) {
          mcItems.forEach(it => {
            children.push(new Paragraph({
              indent: { left: 680, hanging: 280 },
              spacing: { after: 40 },
              children: [new TextRun({ text: `${it.label} `, font: FONT, size: 24 }), ...parseInlineRuns(it.text)]
            }));
          });
        } else {
          const indentW = 420;
          const colW = Math.floor((PAGE_W - indentW) / cols);
          const mcColWidths = [indentW, ...Array(cols).fill(colW)];
          const mcRows = [];
          for (let r = 0; r < mcItems.length; r += cols) {
            const rowCells = [new TableCell({ width: { size: indentW, type: WidthType.DXA }, borders: NO_BORDERS, children: [new Paragraph({ spacing: { after: 0 }, children: [] })] })];
            for (let c = 0; c < cols; c++) {
              const it = mcItems[r + c];
              rowCells.push(new TableCell({
                width: { size: colW, type: WidthType.DXA },
                borders: NO_BORDERS,
                margins: { top: 20, bottom: 40, left: 0, right: 80 },
                children: [new Paragraph({
                  spacing: { after: 0 },
                  children: it ? [new TextRun({ text: `${it.label} `, font: FONT, size: 24 }), ...parseInlineRuns(it.text)] : []
                })]
              }));
            }
            mcRows.push(new TableRow({ cantSplit: true, children: rowCells }));
          }
          children.push(new Table({ width: { size: PAGE_W, type: WidthType.DXA }, columnWidths: mcColWidths, borders: NO_BORDERS, rows: mcRows }));
          children.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
        }
        i = nextIdx - 1;
        contentCounter++;
        continue;
      }
    }

    // Heading, List, Arab, dan Paragraf biasa
    const listMatch = cleanRow.match(/^([0-9]+\. |[a-z][\.\)] |\- |\* )/i);
    const cleanUpper = cleanTextForMatch.toUpperCase();
    let isHeading = cleanTextForMatch.match(/^([A-Z]|[IVX]+)\.\s+/) || cleanUpper.match(/^(BAGIAN\s+[A-D]|PETUNJUK PENGERJAAN|KUNCI JAWABAN|PEDOMAN PENSKORAN|PANDUAN PEMETAAN|LAMPIRAN|ASESMEN|RUBRIK|KISI-KISI|LEMBAR KERJA|LEMBAR KONFIRMASI)/);
    const isMandatoryNewPage = forcePageBreak || IS_KUNCI_HEADING_RE.test(cleanUpper) || /^([A-Z]|[IVX]+)\.\s+LAMPIRAN\b|^LAMPIRAN\b/.test(cleanUpper);

    if (isMandatoryNewPage && cleanTextForMatch.length < 120) isHeading = true;

    if (isHeading && cleanTextForMatch.length < 120) {
      const addBreak = isMandatoryNewPage && contentCounter > 0;
      if (isMandatoryNewPage) forcePageBreak = false;
      children.push(new Paragraph({
        pageBreakBefore: addBreak,
        keepNext: true,
        spacing: { before: 240, after: 120 },
        children: parseInlineRuns(cleanRow.toUpperCase(), { size: 26, bold: true })
      }));
      contentCounter++;
    } else if (listMatch) {
      let marker = listMatch[0].trim();
      if (marker === '-' || marker === '*') marker = '•';
      const listText = cleanRow.substring(listMatch[0].length).trim().replace(/^>\s*/, '');
      children.push(new Paragraph({
        alignment: isLeftAlign ? AlignmentType.LEFT : AlignmentType.JUSTIFIED,
        indent: { left: 420, hanging: 420 },
        keepNext: true,
        spacing: { after: 60, line: 276 },
        children: [new TextRun({ text: `${marker}  `, font: FONT, size: 24 }), ...parseInlineRuns(listText)]
      }));
      contentCounter++;
    } else if (cleanRow === '') {
      children.push(new Paragraph({ spacing: { after: isLeftAlign ? 120 : 80 }, children: [] }));
    } else if (/^(?:Jawaban\s*:\s*)?\.{8,}$/i.test(cleanRow)) {
      const hasAnsLabel = /^Jawaban\s*:/i.test(cleanRow);
      children.push(new Paragraph({
        indent: { left: 420 },
        spacing: { before: 40, after: 120, line: 276 },
        tabStops: [{ type: 'right', position: PAGE_W, leader: 'dot' }],
        children: [new TextRun({ text: hasAnsLabel ? 'Jawaban: \t' : '\t', font: FONT, size: 24 })]
      }));
      contentCounter++;
    } else {
      const hasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(cleanRow);
      if (hasArabic) {
        children.push(new Paragraph({
          alignment: AlignmentType.RIGHT,
          bidirectional: true,
          spacing: { before: 80, after: 120, line: 340 },
          children: parseInlineRuns(cleanRow, { font: 'Traditional Arabic', size: 32 })
        }));
      } else {
        const isLetterSalutation = isOfficialLetter && /^(Yth\.|Kepada\s+Yth\.|di\s+Tempat|Dengan\s+hormat|Assalamu|Wassalamu|Hormat\s+kami|Tembusan\s*:)/i.test(cleanRow);
        const isAllCaps = !isLeftAlign && cleanRow === cleanRow.toUpperCase() && /[A-Z]/.test(cleanRow) && cleanRow.length < 90;
        const pAlign = isAllCaps ? AlignmentType.CENTER : ((isLeftAlign || isLetterSalutation) ? AlignmentType.LEFT : AlignmentType.JUSTIFIED);
        children.push(new Paragraph({
          alignment: pAlign,
          spacing: { before: isAllCaps ? 140 : 0, after: isAllCaps ? 120 : (isLeftAlign ? 40 : (isLetterSalutation ? 40 : 80)), line: 276 },
          children: parseInlineRuns(cleanRow, isAllCaps ? { bold: true } : {})
        }));
      }
      contentCounter++;
    }
  }

  flushTable();
  flushKv();
  flushLetterMeta();

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          size: isLandscape
            ? { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE }
            : { width: 11906, height: 16838 },
          margin: isLandscape
            ? { top: 1134, right: 1134, bottom: 1134, left: 1134 }
            : { top: 1134, right: 1417, bottom: 1417, left: 1417 }
        }
      },
      children
    }]
  });

  return Packer.toBlob(doc);
}



function buildWordMhtml(htmlString) {
  const boundary = '----=_NextPart_EDUPLAN_DOC';
  const parts = [];
  let imgIndex = 0;

  // Ubah semua gambar Base64 (ilustrasi SVG & logo) menjadi lampiran MIME resmi Word
  const mhtmlHtml = htmlString.replace(
    /src=["']data:image\/(png|jpeg|jpg|gif|webp);base64,([^"']+)["']/gi,
    (match, ext, base64Data) => {
      const cleanExt = ext.toLowerCase() === 'jpg' ? 'jpeg' : ext.toLowerCase();
     const location = `img_${imgIndex++}.${cleanExt}`;
      const wrappedBase64 = base64Data.replace(/\s+/g, '').replace(/(.{76})/g, '$1\r\n');
      parts.push(
        `--${boundary}\r\n` +
        `Content-Location: ${location}\r\n` +
        `Content-Transfer-Encoding: base64\r\n` +
        `Content-Type: image/${cleanExt}\r\n\r\n` +
        `${wrappedBase64}\r\n`
      );
      return `src="${location}"`;
    }
  );

  // Encode HTML dengan Base64 UTF-8 agar simbol matematika (×, ÷, √, ², ³) tidak rusak di Word
  const utf8Bytes = new TextEncoder().encode(mhtmlHtml);
  let binary = '';
  for (let i = 0; i < utf8Bytes.length; i++) {
    binary += String.fromCharCode(utf8Bytes[i]);
  }
  const htmlBase64 = btoa(binary).replace(/(.{76})/g, '$1\r\n');

  return (
    `MIME-Version: 1.0\r\n` +
    `Content-Type: multipart/related; boundary="${boundary}"\r\n\r\n` +
    `--${boundary}\r\n` +
   `Content-Location: document.html\r\n` +
    `Content-Transfer-Encoding: base64\r\n` +
    `Content-Type: text/html; charset="utf-8"\r\n\r\n` +
    `${htmlBase64}\r\n` +
    parts.join('') +
    `--${boundary}--\r\n`
  );
}




/* -----------------------------------------------------------------
 * F41 | exportDocument (Optimasi Ekspor - Rapi Layaknya Google Docs)
 * ----------------------------------------------------------------- */
async function exportDocument(format) {
  await run(async () => {
    if (state.dirty) await persistEditor();
    
    const docTitle = state.editor.doc.title;
    const title = docTitle.replace(/[\\/:*?"<>|]/g, '-');
    const rawText = state.editor.text;

    if (format === 'txt') {
      downloadBlob(new Blob([rawText], {type: 'text/plain;charset=utf-8'}), `${title}.txt`);
      return;
    }

    const logoUrl = window.location.origin + '/asset/logo.png';
    let logoBase64 = logoUrl; 
    
    if (format === 'pdf') {
      try {
        const response = await fetch(logoUrl);
        const blob = await response.blob();
        logoBase64 = await new Promise(resolve => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(blob);
        });
      } catch (e) {
        console.warn("Logo Base64 gagal, menggunakan URL normal.");
      }
    }

    const finalLogo = format === 'pdf' ? logoBase64 : logoUrl;
    
    const schoolName = escapeHTML(state.user.school || 'EDUPLAN AI'); 
    const schoolRegion = escapeHTML(state.user.region || 'PEMERINTAH PROVINSI / KABUPATEN'); 
    const schoolAddress = escapeHTML(state.user.address || 'Jalan Pendidikan No. 7, Bangkalan, Madura 69155');
    const schoolPhone = escapeHTML(state.user.phone || '087846666636');
    const userEmail = escapeHTML(state.user.email || 'admin@eduplanai.com');

    let logoLeftUrl = '';
    if (state.user.logoLeft === '') {
      logoLeftUrl = ''; 
    } else if (state.user.logoLeft) {
      logoLeftUrl = state.user.logoLeft; 
    } else {
      logoLeftUrl = finalLogo; 
    }
    
    const logoRightUrl = state.user.logoRight || '';

    let textWidth = 100;
    let logoLeftHtml = '';
    let logoRightHtml = '';

    const isPdf = format === 'pdf';
    const tdBorder = isPdf
      ? 'border: none;'
      : 'border: none; border-bottom: 4.5pt double black; mso-border-bottom-alt: thick-thin-small-gap black 4.5pt;';
    const tdPadBottom = isPdf ? '6px' : '8px';

    if (logoLeftUrl) {
      textWidth -= 15; 
      logoLeftHtml = `
        <td width="15%" style="width: 15%; text-align: center; vertical-align: middle; ${tdBorder} padding: 0 0 ${tdPadBottom} 0;">
          <img src="${logoLeftUrl}" width="90" height="90" alt="Logo Kiri" style="width: 90px; height: 90px; object-fit: contain; display: block; margin: 0 auto;">
        </td>`;
    }

    if (logoRightUrl) {
      textWidth -= 15; 
      logoRightHtml = `
        <td width="15%" style="width: 15%; text-align: center; vertical-align: middle; ${tdBorder} padding: 0 0 ${tdPadBottom} 0;">
          <img src="${logoRightUrl}" width="90" height="90" alt="Logo Kanan" style="width: 90px; height: 90px; object-fit: contain; display: block; margin: 0 auto;">
        </td>`;
    }

    const pdfKopLine = isPdf
      ? `<div style="border-top: 3pt solid black; border-bottom: 1pt solid black; height: 2px; margin: 2px 0 16pt 0;"></div>`
      : '';

    const docMeta = state.editor.doc || {};
    const menuCfg = getMenuConfig(docMeta.type);
    const orientation = getActiveOrientation(docMeta);
    const isLandscape = orientation === 'landscape';
    const isLeftAlign = menuCfg.textAlign === 'left';
    const isOfficialLetter = menuCfg.headerMode === 'official_letter';
    const isExamDoc = menuCfg.headerMode === 'student_sheet';
    const sig = getSignatureData(state.user, docMeta, menuCfg.rightSignerLabel);
    const cleanExamTitle = docTitle.replace(/^Draf\s+/i, '').trim();

    const kelasMatch = rawText.match(/(?:Kelas\s*\/\s*Fase|Fase\s*\/\s*Kelas|Kelas|Fase)\s*\**\s*:\s*\**\s*([^\n\*]+)/i);
    const mapelMatch = rawText.match(/(?:Mata Pelajaran|Mapel)\s*\**\s*:\s*\**\s*([^\n\*]+)/i);
    const waktuMatch = rawText.match(/(?:Alokasi Waktu|Waktu)\s*\**\s*:\s*\**\s*([^\n\*]+)/i);

    const kelasText = docMeta.level ? escapeHTML(docMeta.level) : (kelasMatch ? escapeHTML(kelasMatch[1].trim()) : '........................................');
    const mapelText = docMeta.subject ? escapeHTML(docMeta.subject) : (mapelMatch ? escapeHTML(mapelMatch[1].trim()) : '........................................');
    const rawWaktuVal = docMeta.duration ? String(docMeta.duration).trim() : (waktuMatch ? waktuMatch[1].trim() : '');
    const waktuClean = rawWaktuVal ? (/^\d+$/.test(rawWaktuVal) ? `${rawWaktuVal} Menit` : rawWaktuVal) : '............ Menit';
    const waktuText = escapeHTML(waktuClean);
    const tanggalText = docMeta.doc_date ? escapeHTML(docMeta.doc_date) : '........................................';

    const examHeaderBlock = isExamDoc ? `
      <div align="center" style="text-align: center !important; margin-bottom: 12px;">
        <h2 align="center" style="margin: 0; font-size: 13pt; font-family: 'Times New Roman', Times, serif; text-transform: uppercase; font-weight: bold; text-align: center !important;">${escapeHTML(cleanExamTitle)}</h2>
      </div>
      <table width="100%" border="1" cellspacing="0" cellpadding="4" style="width: 100%; border-collapse: collapse; border: 1pt solid black; margin-top: 6px; margin-bottom: 16px;">
        <tr>
          <td width="50%" style="width: 50%; border: 1pt solid black; padding: 6px 8px; vertical-align: top;">
            <table width="100%" border="0" cellspacing="0" cellpadding="2" style="width: 100%; border: none; border-collapse: collapse; margin: 0;">
              <tr>
                <td width="38%" style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif; white-space: nowrap;">Nama Siswa</td>
                <td width="4%" style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">:</td>
                <td width="58%" style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">........................................</td>
              </tr>
              <tr>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif; white-space: nowrap;">Kelas / Fase</td>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">:</td>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">${kelasText}</td>
              </tr>
              <tr>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif; white-space: nowrap;">Nomor Absen</td>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">:</td>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">........................................</td>
              </tr>
              <tr>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif; white-space: nowrap;">Mata Pelajaran</td>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">:</td>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">${mapelText}</td>
              </tr>
            </table>
          </td>
          <td width="50%" style="width: 50%; border: 1pt solid black; padding: 6px 8px; vertical-align: top;">
            <table width="100%" border="0" cellspacing="0" cellpadding="2" style="width: 100%; border: none; border-collapse: collapse; margin: 0;">
              <tr>
                <td width="38%" style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif; white-space: nowrap;">Hari / Tanggal</td>
                <td width="4%" style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">:</td>
                <td width="58%" style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">${tanggalText}</td>
              </tr>
              <tr>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif; white-space: nowrap;">Waktu</td>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">:</td>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">${waktuText}</td>
              </tr>
              <tr>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif; white-space: nowrap;">Nilai</td>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">:</td>
                <td style="border: none; padding: 2px 0; font-size: 11pt; font-family: 'Times New Roman', Times, serif;">&nbsp;</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    ` : (isOfficialLetter ? '' : `
      <div align="center" style="text-align: center !important; margin-bottom: 18px;">
        <h2 align="center" style="margin: 0; font-size: 14pt; font-family: 'Times New Roman', Times, serif; text-transform: uppercase; font-weight: bold; text-align: center !important;">${escapeHTML(cleanExamTitle)}</h2>
      </div>
    `);

    const kopSurat = menuCfg.headerMode === 'clean' ? examHeaderBlock : `
      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="width: 100%; margin-top: 0; margin-bottom: ${isPdf ? '0' : '16pt'}; border-collapse: collapse; border: none;">
        <tr>
          ${logoLeftHtml}
          <td width="${textWidth}%" align="center" style="width: ${textWidth}%; text-align: center !important; vertical-align: middle; ${tdBorder} line-height: 1.2; padding: 0 10px ${tdPadBottom} 10px;">
            <p align="center" style="text-align: center !important; font-size: 16pt; font-family: 'Times New Roman', Times, serif; font-weight: bold; text-transform: uppercase; margin: 0;">${schoolRegion}<br>${schoolName}</p>
            <p align="center" style="text-align: center !important; font-size: 10pt; font-family: 'Times New Roman', Times, serif; margin-top: 4px; margin-bottom: 0;">Alamat : ${schoolAddress}<br>Kontak : ${schoolPhone}, E-mail : ${userEmail}</p>
          </td>
          ${logoRightHtml}
        </tr>
      </table>
      ${pdfKopLine}
      ${examHeaderBlock}
    `;

    // Ekstrak semua blok <svg>...</svg> tanpa memecah baris tabel Markdown
    const svgBlocks = [];
    const normalizedText = stripExamMetaPreamble(rawText, isExamDoc)
      .replace(/```(?:svg|xml|html)?\s*(<svg[\s\S]*?<\/svg>)\s*```/gi, '$1')
      .replace(/[ \t]*\n?[ \t]*<svg[\s\S]*?<\/svg>[ \t]*\n?[ \t]*/gi, (fullMatch, offset, fullStr) => {
        const svgOnly = fullMatch.match(/<svg[\s\S]*?<\/svg>/i)[0];
        const idx = svgBlocks.length;
        svgBlocks.push(svgOnly);
        const prevLineStart = fullStr.lastIndexOf('\n', Math.max(0, offset - 1)) + 1;
        const prevText = fullStr.slice(prevLineStart, offset).trim();
        if (prevText.startsWith('|') && !prevText.endsWith('|')) {
          return ` [[SVG_INLINE_${idx}]] `;
        }
        return `\n[[SVG_BLOCK_${idx}]]\n`;
      });

    // Untuk ekspor MS Word fallback, ubah semua SVG menjadi gambar PNG Base64
    const svgRendered = await Promise.all(svgBlocks.map(async (svgCode) => {
      if (format === 'docx' || format === 'doc') {
        const png = await svgToPngDataUrl(svgCode);
        if (png) {
          return `<div style="text-align: center; margin: 12px 0; page-break-inside: avoid;"><img src="${png.src}" width="${png.width}" height="${png.height}" style="max-width: 100%; height: auto; border: 1px solid #e2e8f0; border-radius: 6px; padding: 4px; background: #ffffff;"></div>`;
        }
      }
      return `<div style="text-align: center; margin: 12px 0; page-break-inside: avoid;">${svgCode}</div>`;
    }));

    const rows = normalizedText.split('\n');
    let htmlRows = [];
    let inTable = false;
    let isHeaderRow = true;
    let expectedCols = 0; 
    let pdfColSpecs = [];
    let skipSignatureLines = false;
    let inKvTable = false;
    let letterMetaRows = [];
    let forcePageBreak = false; 
    let contentCounter = 0; 

    const formatMarkdown = (text) => {
      return text
        .replace(/&lt;br\s*\/?&gt;/gi, '<br>')
        .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
        .replace(/\*(.*?)\*/g, '<i>$1</i>')
        .replace(/\[\[SVG_INLINE_(\d+)\]\]/g, (_, idx) => svgRendered[Number(idx)] || '')
        .replace(/!\[(.*?)\]\((.*?)\)/g, (match, alt, src) => {
          return `<br><span style="display:block; text-align:center; margin:16px 0; page-break-inside:avoid;"><img src="${src.replace(/&amp;/g, '&')}" alt="${alt}" style="max-width:100%; max-height:280px; border:1px solid #ddd; padding:4px; border-radius:6px; background:#fff;"><br><span style="font-size:10pt; font-style:italic; color:#555;">Gambar: ${alt}</span></span>`;
        });
    };

    const flushLetterMetaHtml = () => {
      if (!letterMetaRows.length) return;
      if (letterMetaRows.length === 1 && /^nomor$/i.test(letterMetaRows[0][0])) {
        htmlRows.push(`<div style="margin-top: -6px; margin-bottom: 14px; text-align: center; font-size: 12pt; font-family: 'Times New Roman', Times, serif;">${escapeHTML(letterMetaRows[0][0])}: ${formatMarkdown(escapeHTML(letterMetaRows[0][1]))}</div>`);
        letterMetaRows = [];
        return;
      }
      htmlRows.push(`
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="width: 100%; border: none !important; border-collapse: collapse; margin-top: 4px; margin-bottom: 14px;">
          ${letterMetaRows.map(([k, v]) => `
            <tr>
              <td width="16%" style="width: 16%; padding: 2px 4px 2px 0; border: none !important; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: top;">${escapeHTML(k)}</td>
              <td width="3%" style="width: 3%; padding: 2px 0; border: none !important; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: top; text-align: center;">:</td>
              <td width="81%" style="width: 81%; padding: 2px 0 2px 4px; border: none !important; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: top; text-align: left;">${formatMarkdown(escapeHTML(v))}</td>
            </tr>`).join('')}
        </table>
      `);
      letterMetaRows = [];
    };

    for (let i = 0; i < rows.length; i++) {
      let row = rows[i];
      let tRow = row.trim();

      const svgPlaceholder = tRow.match(/^\[\[SVG_BLOCK_(\d+)\]\]$/);
      if (svgPlaceholder) {
        if (inTable) { htmlRows.push('</tbody></table>'); inTable = false; isHeaderRow = true; }
        if (inKvTable) { htmlRows.push('</table></td></tr></table>'); inKvTable = false; }
        flushLetterMetaHtml();
        htmlRows.push(svgRendered[Number(svgPlaceholder[1])] || '');
        contentCounter++;
        continue;
      }

      if (tRow === '---' || tRow === '***' || tRow === '___' || tRow === '$$') continue;

      let cleanTextForMatch = tRow.replace(/^[#>\s]+/, '').replace(/[\*\_]/g, '').trim();

      if (skipSignatureLines) {
        if (/^(tembusan|lembar konfirmasi|catatan|lampiran)\b/i.test(cleanTextForMatch)) {
          skipSignatureLines = false;
        } else if (cleanTextForMatch.match(/Kepala|NIP|Guru|Pelajaran|Tata Usaha|Dibuat oleh|Disusun oleh|Penyusun|Tanda Tangan|Sekretaris|Ketua|Panitia|Koordinator|Pembina|Notulis|____|\.\.\.\.|\[Nama|\(|wali\s+kelas/i) || cleanTextForMatch.match(/^[\W_]+$/) || cleanTextForMatch === '') {
          continue; 
        } else {
          skipSignatureLines = false; 
        }
      }

      if (menuCfg.signatureMode === 'principal_only' && /^(Kepala Sekolah|Mengetahui),?\s*$/i.test(cleanTextForMatch)) {
        if (inTable) { htmlRows.push('</tbody></table>'); inTable = false; isHeaderRow = true; }
        if (inKvTable) { htmlRows.push('</table></td></tr></table>'); inKvTable = false; }
        flushLetterMetaHtml();
        skipSignatureLines = true;
        contentCounter++;

        htmlRows.push(`
          <table width="100%" border="0" cellspacing="0" cellpadding="0" style="width: 100%; border: none !important; margin-top: 30px; margin-bottom: 20px; border-collapse: collapse; page-break-inside: avoid;">
            <tr>
              <td width="50%" style="width: 50%; border: none !important;">&nbsp;</td>
              <td width="50%" style="width: 50%; text-align: center; border: none !important; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: bottom; line-height: 1.15; padding-left: 20px;">
                ${escapeHTML(sig.dateLine)}<br>
                Kepala Sekolah
                <div style="height: 70px;"></div>
                <table align="center" width="240" border="0" cellspacing="0" cellpadding="0" style="width: 240px !important; border-collapse: collapse; margin: 0 auto; border: none !important;">
                  <tr>
                    <td style="border: none !important; border-bottom: 1pt solid black !important; text-align: center; font-weight: bold; padding-bottom: 2px; font-size: 12pt; font-family: 'Times New Roman', Times, serif; height: 18px; vertical-align: bottom;">
                      ${sig.principalNamePdf}
                    </td>
                  </tr>
                  <tr>
                    <td style="border: none !important; text-align: left; padding-top: 6px; font-size: 12pt; font-family: 'Times New Roman', Times, serif; white-space: nowrap; vertical-align: top;">
                      ${sig.principalNipPdf}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        `);
        continue;
      }

      if (menuCfg.signatureMode !== 'none' && cleanTextForMatch.match(/^Mengetahui,?/i)) {
        if (inTable) { htmlRows.push('</tbody></table>'); inTable = false; isHeaderRow = true; }
        if (inKvTable) { htmlRows.push('</table></td></tr></table>'); inKvTable = false; }
        flushLetterMetaHtml();
        skipSignatureLines = true;
        forcePageBreak = true; 
        contentCounter++;
        
        htmlRows.push(`
          <table width="100%" border="0" cellspacing="0" cellpadding="0" style="width: 100%; border: none !important; margin-top: 30px; margin-bottom: 20px; border-collapse: collapse; page-break-inside: avoid;">
            <tr>
              <td width="50%" style="width: 50%; text-align: center; border: none !important; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: bottom; line-height: 1.15; padding-right: 20px;">
                Mengetahui,<br>
                Kepala Sekolah
                <div style="height: 70px;"></div>
                <table align="center" width="240" border="0" cellspacing="0" cellpadding="0" style="width: 240px !important; border-collapse: collapse; margin: 0 auto; border: none !important;">
                  <tr>
                    <td style="border: none !important; border-bottom: 1pt solid black !important; text-align: center; font-weight: bold; padding-bottom: 2px; font-size: 12pt; font-family: 'Times New Roman', Times, serif; height: 18px; vertical-align: bottom;">
                      ${sig.principalNamePdf}
                    </td>
                  </tr>
                  <tr>
                    <td style="border: none !important; text-align: left; padding-top: 6px; font-size: 12pt; font-family: 'Times New Roman', Times, serif; white-space: nowrap; vertical-align: top;">
                      ${sig.principalNipPdf}
                    </td>
                  </tr>
                </table>
              </td>
              <td width="50%" style="width: 50%; text-align: center; border: none !important; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: bottom; line-height: 1.15; padding-left: 20px;">
                ${escapeHTML(sig.dateLine)}<br>
                ${escapeHTML(sig.rightRole)}
                <div style="height: 70px;"></div>
                <table align="center" width="240" border="0" cellspacing="0" cellpadding="0" style="width: 240px !important; border-collapse: collapse; margin: 0 auto; border: none !important;">
                  <tr>
                    <td style="border: none !important; border-bottom: 1pt solid black !important; text-align: center; font-weight: bold; padding-bottom: 2px; font-size: 12pt; font-family: 'Times New Roman', Times, serif; height: 18px; vertical-align: bottom;">
                      ${sig.teacherNamePdf}
                    </td>
                  </tr>
                  <tr>
                    <td style="border: none !important; text-align: left; padding-top: 6px; font-size: 12pt; font-family: 'Times New Roman', Times, serif; white-space: nowrap; vertical-align: top;">
                      ${sig.teacherNipPdf}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        `);
        continue;
      }

      if (tRow.startsWith('|') && tRow.endsWith('|')) {
        flushLetterMetaHtml();
        if (tRow.match(/^\|(?=[^|]*-)[\s\-\:\|]+\|$/)) continue;
        if (!inTable) {
          htmlRows.push('<table width="100%" border="1" cellspacing="0" cellpadding="4" style="width: 100%; border-collapse: collapse; border: 1pt solid black; margin-top: 10px; margin-bottom: 15px;">');
          inTable = true;
          isHeaderRow = true;
          expectedCols = 0;
          pdfColSpecs = [];
        }

        let cells = tRow.split('|');
        if (cells.length > 0 && cells[0].trim() === '') cells.shift();
        if (cells.length > 0 && cells[cells.length - 1].trim() === '') cells.pop();

        if (isHeaderRow) {
          if (cells.length > 0 && cells[cells.length - 1].trim() === '') cells.pop();
          expectedCols = cells.length;
          pdfColSpecs = expectedCols >= 3 ? cells.map((hCell) => {
            const h = String(hCell || '').replace(/[\*\_\s\.]/g, '').toLowerCase();
            if (h === 'no' || h === 'nomor' || h === 'nosoal') return '5%';
            if (h === 'jp' || h === 'alokasijp' || h === 'semester' || h === 'jam' || h === 'skor' || h === 'bobot' || h === 'nilai' || h === 'level' || h === 'levelkognitif' || h === 'ya' || h === 'tidak' || h === 's' || h === 'i' || h === 'a' || h === 'l/p') return '8%';
            return '';
          }) : [];
        } else {
          while (cells.length < expectedCols) cells.push(' ');
          if (cells.length > expectedCols) cells = cells.slice(0, expectedCols);
        }

        const pdfFont = expectedCols >= 6 ? (isLandscape ? '10.5pt' : '9.5pt') : '11pt';
        const pdfPad = expectedCols >= 6 ? '5px 5px' : '6px 8px';

        let rowHtml = '<tr>' + cells.map((c, cIdx) => {
          const cleanCellMath = c.trim()
            .replace(/\\left\b/gi, '').replace(/\\right\b/gi, '').replace(/\\cdot\b/gi, '×')
            .replace(/\\times/gi, '×').replace(/\\dots/gi, '...').replace(/\\div/gi, '÷')
            .replace(/\\leq/gi, '≤').replace(/\\geq/gi, '≥').replace(/\\pm/gi, '±')
            .replace(/\\text\{([^}]+)\}/g, '$1')
            .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
            .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
            .replace(/\^2\b/g, '²').replace(/\^3\b/g, '³')
            .replace(/[\$\\]/g, '');
          let cellContent = formatMarkdown(escapeHTML(cleanCellMath));
          if (!cellContent || cellContent === '---') cellContent = '&nbsp;';
          let tag = isHeaderRow ? 'th' : 'td';
          let wSpec = pdfColSpecs[cIdx] || '';
          let style = tag === 'th'
            ? `padding: ${pdfPad}; border: 1pt solid black; background-color: #f2f2f2; text-align: center; font-weight: bold; font-size: ${pdfFont}; vertical-align: middle; font-family: 'Times New Roman', Times, serif; ${wSpec ? `width: ${wSpec};` : ''}`
            : `padding: ${pdfPad}; border: 1pt solid black; font-size: ${pdfFont}; vertical-align: top; text-align: ${wSpec ? 'center' : 'left'}; font-family: 'Times New Roman', Times, serif; ${wSpec ? `width: ${wSpec};` : ''}`;
          return `<${tag} style="${style}">${cellContent}</${tag}>`;
        }).join('') + '</tr>';

        if (isHeaderRow) {
          htmlRows.push('<thead>' + rowHtml + '</thead><tbody>');
          isHeaderRow = false;
        } else {
          htmlRows.push(rowHtml);
        }
        contentCounter++;

      } else {
        if (inTable) {
          htmlRows.push('</tbody></table>'); 
          inTable = false;
          isHeaderRow = true;
        }

        let cleanRow = sanitizeDocumentLine(tRow.replace(/^([#>\s]+)/g, '').trim(), isExamDoc);
        cleanRow = cleanRow.replace(/\\left\b/gi, '').replace(/\\right\b/gi, '').replace(/\\cdot\b/gi, '×');
        cleanRow = cleanRow.replace(/\\times/gi, '×'); 
        cleanRow = cleanRow.replace(/\\dots/gi, '...'); 
        cleanRow = cleanRow.replace(/\\div/gi, '÷'); 
        cleanRow = cleanRow.replace(/\\leq/gi, '≤'); 
        cleanRow = cleanRow.replace(/\\geq/gi, '≥'); 
        cleanRow = cleanRow.replace(/\\pm/gi, '±'); 
        cleanRow = cleanRow.replace(/\\text\{([^}]+)\}/g, '$1');
        cleanRow = cleanRow.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2');
        cleanRow = cleanRow.replace(/\\sqrt\{([^}]+)\}/g, '√($1)');
        cleanRow = cleanRow.replace(/\^2\b/g, '²').replace(/\^3\b/g, '³');
        cleanRow = cleanRow.replace(/[\$\\]/g, '');

        cleanRow = cleanRow.replace(/^([0-9]+\.|[a-z][\.\)]|\-|\*)\s*>\s*/i, '$1 ');

        // Blok Kepala Surat Dinas (Nomor / Lampiran / Hal sejajar tanpa bullet)
        if (isOfficialLetter && !cleanRow.includes('|')) {
          const letterMetaMatch = cleanRow.match(/^(?:[\-\*\u2022]\s*)?(?:\*\*)?(Nomor|Lampiran|Hal|Perihal|Sifat)(?:\*\*)?\s*:\s*(.*)$/i);
          if (letterMetaMatch) {
            if (inKvTable) { htmlRows.push('</table></td></tr></table>'); inKvTable = false; }
            letterMetaRows.push([letterMetaMatch[1].trim(), letterMetaMatch[2].trim()]);
            contentCounter++;
            continue;
          } else {
            flushLetterMetaHtml();
          }
        } else {
          flushLetterMetaHtml();
        }

        let kvMatch = cleanRow.match(/^[\-\*\>]\s*(?:>\s*)?(?:\*\*)?([^:\*]{2,50})(?:\*\*)?\s*:\s*(.+)$/i);
        
        if (kvMatch && !cleanRow.includes('|') && IDENTITY_KEY_RE.test(kvMatch[1].trim())) {
          if (!inKvTable) {
            htmlRows.push(`
              <table width="100%" border="1" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse; border: 1pt solid black; margin-top: 5px; margin-bottom: 15px;">
                <tr style="page-break-inside: avoid;">
                  <td style="padding: 6px 10px; border: 1pt solid black; vertical-align: top;">
                    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="width: 100%; border: none; border-collapse: collapse;">
            `);
            inKvTable = true;
          }
          
          let key = escapeHTML(kvMatch[1].trim());
          let val = formatMarkdown(escapeHTML(kvMatch[2].trim()));
              
          htmlRows.push(`
                    <tr>
                      <td width="26%" style="width: 26%; padding: 2px 4px; border: none; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: top;">${key}</td>
                      <td width="3%" style="width: 3%; padding: 2px 0; border: none; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: top; text-align: center;">:</td>
                      <td width="71%" style="width: 71%; padding: 2px 4px; border: none; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: top; text-align: justify; line-height: 1.5;">${val}</td>
                    </tr>
          `);
          contentCounter++; 
          continue; 
        } else if (inKvTable) {
          htmlRows.push(`
                  </table>
                </td>
              </tr>
            </table>
          `);
          inKvTable = false;
        }

// --- PENATA OTOMATIS SOAL MENJODOHKAN (TARIK GARIS) ---
        let matchRow = cleanRow.match(/^(.+?)\s*(?:<==>|<=>|<->)\s*(.+)$/);
        if (matchRow && !/^petunjuk/i.test(cleanRow)) {
          const cleanMath = (str) => str
            .replace(/\\times/gi, '×').replace(/\\div/gi, '÷')
            .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
            .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
            .replace(/\^2\b/g, '²').replace(/\^3\b/g, '³')
            .replace(/[\$\\]/g, '');

          let matchItems = [{ left: cleanMath(matchRow[1].trim()), right: cleanMath(matchRow[2].trim()) }];
          let nextIdx = i + 1;

          while (nextIdx < rows.length) {
            let nextClean = rows[nextIdx].trim().replace(/^([#>\s]+)/g, '').trim();
            if (nextClean === '') { nextIdx++; continue; }
            let nextMatch = nextClean.match(/^(.+?)\s*(?:<==>|<=>|<->)\s*(.+)$/);
            if (nextMatch && !/^petunjuk/i.test(nextClean)) {
              matchItems.push({ left: cleanMath(nextMatch[1].trim()), right: cleanMath(nextMatch[2].trim()) });
              nextIdx++;
            } else {
              break;
            }
          }

          const formatPdfMatch = (raw) => {
            const m = String(raw || '').match(/^(\d+\.|[a-z][\.\)])\s+(.+)$/i);
            if (m) {
              return `<div style="display:flex; gap:6px; align-items:flex-start;"><span style="min-width:24px; flex-shrink:0;">${escapeHTML(m[1])}</span><span style="flex:1;">${formatMarkdown(escapeHTML(m[2]))}</span></div>`;
            }
            return formatMarkdown(escapeHTML(raw));
          };

          let matchHtml = `<table width="100%" border="0" cellspacing="0" cellpadding="0" style="width: 100%; table-layout: fixed; border: none !important; mso-border-alt: none; border-collapse: collapse; margin-top: 10px; margin-bottom: 18px;">`;
          matchItems.forEach(item => {
            let leftTxt = formatPdfMatch(item.left);
            let rightTxt = formatPdfMatch(item.right);
            matchHtml += `
              <tr style="page-break-inside: avoid;">
                <td width="38%" style="width: 38%; border: none !important; mso-border-alt: none; padding: 12px 8px 12px 18px; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: middle; text-align: left; line-height: 1.4;">${leftTxt}</td>
                <td width="4%" style="width: 4%; border: none !important; mso-border-alt: none; padding: 12px 0; font-size: 9pt; font-family: 'Times New Roman', Times, serif; vertical-align: middle; text-align: center; color: #000;">&#9632;</td>
                <td width="20%" style="width: 20%; border: none !important; mso-border-alt: none; padding: 12px 0;">&nbsp;</td>
                <td width="4%" style="width: 4%; border: none !important; mso-border-alt: none; padding: 12px 0; font-size: 9pt; font-family: 'Times New Roman', Times, serif; vertical-align: middle; text-align: center; color: #000;">&#9632;</td>
                <td width="34%" style="width: 34%; border: none !important; mso-border-alt: none; padding: 12px 8px 12px 8px; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: middle; text-align: left; line-height: 1.4;">${rightTxt}</td>
              </tr>`;
          });
          matchHtml += `</table>`;
          htmlRows.push(matchHtml);

          i = nextIdx - 1;
          contentCounter++;
          continue;
        }

        // --- PENATA OTOMATIS OPSI PILIHAN GANDA (A, B, C, D, E) ---
        let mcStart = cleanRow.match(/^([A-Ea-e])[\.\)]\s+(.+)$/);
        if (mcStart && mcStart[1].toUpperCase() === 'A') {
          let mcItems = [{ label: mcStart[1].toUpperCase() + '.', text: mcStart[2].trim() }];
          let nextIdx = i + 1;
          const expectedLetters = ['B', 'C', 'D', 'E'];
          let expPos = 0;

          while (nextIdx < rows.length && expPos < expectedLetters.length) {
            let nextClean = rows[nextIdx].trim().replace(/^([#>\s]+)/g, '').trim();
            if (nextClean === '') { nextIdx++; continue; }
            let nextMatch = nextClean.match(/^([A-Ea-e])[\.\)]\s+(.+)$/);
            if (nextMatch && nextMatch[1].toUpperCase() === expectedLetters[expPos]) {
              let optText = nextMatch[2].trim()
                .replace(/\\times/gi, '×').replace(/\\div/gi, '÷')
                .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
                .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
                .replace(/\^2\b/g, '²').replace(/\^3\b/g, '³')
                .replace(/[\$\\]/g, '');
              mcItems.push({ label: nextMatch[1].toUpperCase() + '.', text: optText });
              expPos++;
              nextIdx++;
            } else {
              break;
            }
          }

          if (mcItems.length >= 2) {
            const maxLen = Math.max(...mcItems.map(item => item.text.replace(/\*\*/g, '').length));
            let cols = 1;
           if (maxLen <= 12 && mcItems.length <= 4) cols = mcItems.length;
            else if (maxLen <= 42) cols = 2;
            else cols = 1;

            if (cols === 1) {
              mcItems.forEach(item => {
                let txt = formatMarkdown(escapeHTML(item.text));
                htmlRows.push(`<div style="margin-left: 48px; text-indent: -20px; margin-bottom: 3px; text-align: justify; font-size: 12pt; font-family: 'Times New Roman', Times, serif; line-height: 1.4;">${item.label}&nbsp;${txt}</div>`);
              });
            } else {
              const colWidth = Math.floor(95 / cols);
              let mcHtml = `<table width="100%" border="0" cellspacing="0" cellpadding="0" style="width: 100%; border: none !important; border-collapse: collapse; margin-top: 2px; margin-bottom: 10px; page-break-inside: avoid;">`;
              for (let r = 0; r < mcItems.length; r += cols) {
                mcHtml += `<tr><td width="5%" style="width: 5%; border: none !important; padding: 0;">&nbsp;</td>`;
                for (let c = 0; c < cols; c++) {
                  let item = mcItems[r + c];
                  if (item) {
                    let txt = formatMarkdown(escapeHTML(item.text));
                    mcHtml += `<td width="${colWidth}%" style="width: ${colWidth}%; border: none !important; padding: 2px 8px 2px 0; font-size: 12pt; font-family: 'Times New Roman', Times, serif; vertical-align: top; text-align: left; line-height: 1.4;">${item.label}&nbsp;${txt}</td>`;
                  } else {
                    mcHtml += `<td width="${colWidth}%" style="width: ${colWidth}%; border: none !important; padding: 2px 8px 2px 0;">&nbsp;</td>`;
                  }
                }
                mcHtml += `</tr>`;
              }
              mcHtml += `</table>`;
              htmlRows.push(mcHtml);
            }

            i = nextIdx - 1;
            contentCounter++;
            continue;
          }
        }

        let listMatch = cleanRow.match(/^([0-9]+\. |[a-z][\.\)] |\- |\* )/i);
        let cleanUpper = cleanTextForMatch.toUpperCase();
        
        let isHeading = cleanTextForMatch.match(/^([A-Z]|[IVX]+)\.\s+/) || cleanUpper.match(/^(BAGIAN\s+[A-D]|PETUNJUK PENGERJAAN|KUNCI JAWABAN|PEDOMAN PENSKORAN|PANDUAN PEMETAAN|LAMPIRAN|ASESMEN|RUBRIK|KISI-KISI|LEMBAR KERJA|LEMBAR KONFIRMASI)/);
        let isMandatoryNewPage = forcePageBreak || IS_KUNCI_HEADING_RE.test(cleanUpper) || /^([A-Z]|[IVX]+)\.\s+LAMPIRAN\b|^LAMPIRAN\b/.test(cleanUpper);

        if (isMandatoryNewPage && cleanTextForMatch.length < 120) {
          isHeading = true;
        }

        if (isHeading && cleanTextForMatch.length < 120) {
          let breakStyle = '';
          if (isMandatoryNewPage) {
            if (contentCounter > 0) {
              breakStyle = 'page-break-before: always; break-before: page; ';
            }
            forcePageBreak = false; 
          }
          let formattedRow = formatMarkdown(escapeHTML(cleanRow));
          htmlRows.push(`<h3 style="${breakStyle}margin-top: 24px; margin-bottom: 12px; font-size: 13pt; font-weight: bold; font-family: 'Times New Roman', Times, serif; text-align: left; text-transform: uppercase;">${formattedRow}</h3>`);
          contentCounter++;
        } else if (listMatch) {
          let marker = listMatch[0].trim(); 
          if (marker === '-' || marker === '*') marker = '&#8226;'; 
          let rawListText = cleanRow.substring(listMatch[0].length).trim();
          rawListText = rawListText.replace(/^>\s*/, '');
          let listText = formatMarkdown(escapeHTML(rawListText));
          htmlRows.push(`<div style="margin-left: 28px; text-indent: -28px; margin-bottom: 4px; text-align: ${isLeftAlign ? 'left' : 'justify'}; font-size: 12pt; font-family: 'Times New Roman', Times, serif; line-height: 1.5; page-break-after: avoid; break-after: avoid;">${marker}&nbsp;&nbsp;${listText}</div>`);
          contentCounter++; 
        } else if (cleanRow === '') {
          htmlRows.push(`<div style="height: ${isLeftAlign ? '12px' : '8px'};"></div>`);
        } else if (/^(?:Jawaban\s*:\s*)?\.{8,}$/i.test(cleanRow)) {
          const hasAnsLabel = /^Jawaban\s*:/i.test(cleanRow);
          htmlRows.push(`<div style="display:flex; align-items:flex-end; gap:6px; margin:4px 0 10px 28px; min-height:20px; font-size:12pt; font-family:'Times New Roman', Times, serif;">${hasAnsLabel ? '<span>Jawaban:</span>' : ''}<span style="flex:1; border-bottom:1.2pt dotted black; margin-bottom:4px;">&nbsp;</span></div>`);
          contentCounter++;
        } else {
          let formattedRow = formatMarkdown(escapeHTML(cleanRow));
          const hasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(cleanRow);
          if (hasArabic) {
            htmlRows.push(`<div dir="rtl" style="margin-top: 6px; margin-bottom: 10px; text-align: right; font-size: 16pt; font-family: 'Traditional Arabic', 'Scheherazade New', 'Amiri', 'Times New Roman', serif; line-height: 1.9;">${formattedRow}</div>`);
          } else {
            const isLetterSalutation = isOfficialLetter && /^(Yth\.|Kepada\s+Yth\.|di\s+Tempat|Dengan\s+hormat|Assalamu|Wassalamu|Hormat\s+kami|Tembusan\s*:)/i.test(cleanRow);
            let isAllCaps = !isLeftAlign && cleanRow === cleanRow.toUpperCase() && cleanRow.match(/[A-Z]/) && cleanRow.length < 90;
            let pStyle = isAllCaps 
              ? 'margin-top: 12px; margin-bottom: 12px; text-align: center; font-weight: bold;'
              : (isLeftAlign
                  ? 'margin-bottom: 3px; text-align: left;'
                  : (isLetterSalutation
                      ? 'margin-bottom: 4px; text-align: left;'
                      : 'margin-bottom: 6px; text-align: justify;'));
            htmlRows.push(`<div style="${pStyle} font-size: 12pt; font-family: 'Times New Roman', Times, serif; line-height: 1.5;">${formattedRow}</div>`);
          }
          contentCounter++; 
        }
      }
    }
    
    if (inTable) htmlRows.push('</tbody></table>');
    if (inKvTable) htmlRows.push('</table></td></tr></table>');
    flushLetterMetaHtml();

   const processedHTML = formatArabicTextInHtml(htmlRows.join('\n'));

    const finalHTML = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
		<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap" rel="stylesheet">
		
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
            <w:PunctuationKerning/>
            <w:ValidateAgainstSchemas/>
            <w:SaveIfXMLInvalid>false</w:SaveIfXMLInvalid>
            <w:IgnoreMixedContent>false</w:IgnoreMixedContent>
            <w:AlwaysShowPlaceholderText>false</w:AlwaysShowPlaceholderText>
            <w:Compatibility>
              <w:BreakWrappedTables/>
              <w:SnapToGridInCell/>
              <w:WrapTextWithPunct/>
              <w:UseAsianBreakRules/>
              <w:DontGrowAutofit/>
            </w:Compatibility>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          @page { 
            size: A4 ${isLandscape ? 'landscape' : 'portrait'}; 
            margin: ${isLandscape ? '1.8cm 2cm 2cm 2cm' : '2cm 2.5cm 2.5cm 2.5cm'}; 
            @bottom-right {
              content: counter(page);
              font-family: 'Times New Roman', Times, serif;
              font-size: 10pt;
            }
          }
          body { 
            font-family: 'Times New Roman', Times, serif; 
            font-size: 12pt; 
            line-height: 1.5; 
            color: black; 
            background: white; 
            margin: 0; 
            padding: 0; 
            text-rendering: optimizeLegibility;
            -webkit-font-smoothing: antialiased;
          }
          p, div { 
            margin-bottom: 8px; 
            text-align: ${isLeftAlign ? 'left' : 'justify'}; 
            orphans: 3; 
            widows: 3; 
          }
          h1, h2, h3, h4 {
            page-break-after: avoid; 
            margin-top: 18px;
            margin-bottom: 8px;
            line-height: 1.2;
          }
          table { 
            width: 100% !important; 
            border-collapse: collapse; 
            page-break-inside: auto; 
            margin-top: 12px;
            margin-bottom: 20px;
          }
          tr { 
            page-break-inside: avoid; 
            page-break-after: auto; 
          }
          thead { display: table-header-group; }
          tfoot { display: table-footer-group; }
          th, td {
            padding: 8px 10px;
            border: 1pt solid black;
            vertical-align: top; 
          }
          th {
            background-color: #f2f2f2; 
            font-weight: bold;
            text-align: center !important; 
            vertical-align: middle;
          }
          ul, ol {
            margin-top: 4px;
            margin-bottom: 12px;
            padding-left: 28px;
          }
          li {
            margin-bottom: 4px;
            text-align: ${isLeftAlign ? 'left' : 'justify'};
          }
		  
		  .arabic-text {
  font-family: 'Traditional Arabic', 'Amiri', 'Scheherazade New', serif;
  font-size: 1.45em;
  line-height: 2;
  direction: rtl;
  unicode-bidi: isolate;
  display: inline-block;
  vertical-align: middle;
  padding: 0 2px;
}
		  
		  
          @media print {
            body { width: 100%; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            svg, img { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .no-print { display: none !important; }
            table { border-color: black; }
            th { -webkit-print-color-adjust: exact; print-color-adjust: exact; background-color: #f2f2f2 !important; }
          }
        </style>
      </head>
      <body>
        ${kopSurat}
        ${processedHTML}
      </body>
      </html>
    `;

    if (format === 'pdf') {
      const printWin = window.open('', '_blank');
      printWin.document.write(finalHTML);
      printWin.document.close();
      printWin.focus();

      const waitImages = () => {
        const imgs = Array.from(printWin.document.images || []);
        if (!imgs.length) {
          printWin.print();
          return;
        }
        let done = false;
        const triggerPrint = () => {
          if (done) return;
          done = true;
          setTimeout(() => printWin.print(), 300);
        };
        const loaders = imgs.map(img => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve();
          return new Promise(resolve => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          });
        });
        Promise.race([
          Promise.all(loaders),
          new Promise(resolve => setTimeout(resolve, 12000))
        ]).then(triggerPrint);
      };

      if (printWin.document.readyState === 'complete') waitImages();
      else printWin.addEventListener('load', waitImages, { once: true });
      return;
    }

    if (format === 'docx' || format === 'doc') {
      try {
        const docxBlob = await buildNativeDocx({
          rawText,
          docTitle,
          docType: docMeta.type,
          orientation,
          sig,
          isExamDoc,
          cleanExamTitle,
          kelasText: docMeta.level || (kelasMatch ? kelasMatch[1].trim() : '........................................'),
          mapelText: docMeta.subject || (mapelMatch ? mapelMatch[1].trim() : '........................................'),
          waktuText: waktuClean,
          tanggalText: docMeta.doc_date || '........................................',
          schoolName: state.user.school || 'EDUPLAN AI',
          schoolRegion: state.user.region || 'PEMERINTAH PROVINSI / KABUPATEN',
          schoolAddress: state.user.address || 'Jalan Pendidikan No. 7, Bangkalan, Madura 69155',
          schoolPhone: state.user.phone || '087846666636',
          userEmail: state.user.email || 'admin@eduplanai.com',
          userName: state.user.name || '..................................................',
          logoLeftUrl,
          logoRightUrl
        });
        downloadBlob(docxBlob, `${title}.docx`);
      } catch (err) {
        console.warn('Gagal membuat .docx asli, menggunakan fallback .doc:', err);
        const mhtmlContent = buildWordMhtml(finalHTML);
        downloadBlob(new Blob([mhtmlContent], {type: 'application/msword;charset=utf-8'}), `${title}.doc`);
      }
    }
  }, 'Menyiapkan dokumen resmi...');
}




async function copyDocument() {
  try {
    await navigator.clipboard.writeText(document.querySelector('#editor-text').value);
    showToast('Teks dokumen berhasil disalin.');
  } catch (_) {
    document.querySelector('#editor-text').select();
    EduNotify.toast('Tekan Ctrl+C atau gunakan menu salin pada perangkat Anda.', {type: 'info'});
  }
}


/* ==========================================================================
 * KELOMPOK PENGELOLAAN DOKUMEN (F43 - F45)
 * ========================================================================== */
function renderHistory(mode) {
  const names = {history: 'Riwayat dokumen', favorites: 'Favorit', trash: 'Sampah'};
  setRoute(mode, names[mode]);
  const types = Object.values(state.catalog).flatMap(category => category.items);
  
  // PERBAIKAN: Desain tombol Pilih Semua & Hapus agar modern, seimbang, dan sejajar di HP
  const extraTrashButton = mode === 'trash' ? `
    <div style="display: flex; gap: 10px; width: 100%; margin-top: 12px; padding-top: 16px; border-top: 1px dashed var(--line);">
      <label style="display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; margin: 0; padding: 10px 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface-alt); color: var(--text); font-size: 13px; font-weight: 600; flex: 1; transition: background 0.2s;">
        <input type="checkbox" id="check-all-trash" style="width: 20px !important; height: 20px !important; min-height: 20px !important; padding: 0 !important; margin: 0; accent-color: var(--primary); cursor: pointer;"> 
        <span>Pilih Semua</span>
      </label>
      <button type="button" class="btn btn-danger" data-action="delete-selected-trash" style="margin: 0; padding: 10px 14px; font-size: 13px; flex: 1; justify-content: center; display: flex; align-items: center; gap: 6px; border-radius: 10px;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
        Hapus Terpilih
      </button>
    </div>
  ` : '';

  // PERBAIKAN: Seluruh Toolbar dimasukkan ke dalam Card agar rapi dan terpusat
  $('#content').innerHTML = `<div class="stack">
    ${pageHead(names[mode], state.user.role === 'admin' ? 'Admin dapat mengelola dokumen seluruh pengguna.' : 'Kelola dokumen milik akun Anda.')}
    
    <div class="card" style="padding: 18px; margin-bottom: 8px;">
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <input id="doc-search" aria-label="Cari dokumen" placeholder="Cari judul, pemilik, atau jenis..." style="width: 100%;">
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
              <select id="doc-type" aria-label="Filter jenis" style="flex: 1; min-width: 120px;"><option value="">Semua jenis</option>${types.map(type => `<option value="${type}">${escapeHTML(title(type))}</option>`).join('')}</select>
              <select id="doc-provider" aria-label="Filter mesin" style="flex: 1; min-width: 120px;">
                <option value="">${state.user.role === 'admin' ? 'Semua provider' : 'Semua Mesin AI'}</option>
                <option value="gemini">${state.user.role === 'admin' ? 'Gemini' : 'EduPlan AI (Standard)'}</option>
                <option value="openai">${state.user.role === 'admin' ? 'OpenAI' : 'EduPlan AI (Pro)'}</option>
                <option value="claude">${state.user.role === 'admin' ? 'Claude' : 'EduPlan AI (Premium)'}</option>
              </select>
          </div>
          <button type="button" class="btn btn-outline" data-action="refresh-documents" style="width: 100%; justify-content: center; padding: 10px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;"><path d="M21 2v6h-6"></path><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path></svg> Muat ulang daftar dokumen
          </button>
          ${extraTrashButton}
        </div>
    </div>

    <div id="document-results"></div>
  </div>`;
  $('#doc-search').value = state.filters.query;
  $('#doc-type').value = state.filters.type;
  $('#doc-provider').value = state.filters.provider;
  renderDocumentResults();
}

function renderDocumentResults() {
  const f = state.filters;
  const mode = state.route;
  const docs = state.documents.filter(doc => {
    const visible = mode === 'trash' ? doc.deleted : !doc.deleted;
    return visible && (mode !== 'favorites' || doc.favorite) && (!f.type || doc.type === f.type) &&
      (!f.provider || doc.provider === f.provider) &&
      [doc.title, doc.owner, title(doc.type)].join(' ').toLowerCase().includes(f.query.toLowerCase());
  });
  const pages = Math.max(1, Math.ceil(docs.length / CONFIG.PAGE_SIZE));
  f.page = Math.min(Math.max(1, f.page), pages);
  const shown = docs.slice((f.page - 1) * CONFIG.PAGE_SIZE, f.page * CONFIG.PAGE_SIZE);
  if (!shown.length) {
    $('#document-results').innerHTML = '<div class="card empty"><div class="empty-icon">▤</div><h2>Belum ada dokumen</h2><p>Dokumen yang sesuai akan muncul di sini.</p></div>';
    return;
  }
  
  const isTrash = mode === 'trash';

  const rows = shown.map(doc => {
    let displayProvider = title(doc.provider);
    if (state.user && state.user.role !== 'admin') {
       if (doc.provider === 'gemini') displayProvider = 'EduPlan Standard';
       else if (doc.provider === 'openai') displayProvider = 'EduPlan Pro';
       else if (doc.provider === 'claude') displayProvider = 'EduPlan Premium';
       else displayProvider = 'EduPlan AI';
    }
    
    // PERBAIKAN TAMPILAN CHECKBOX DAFTAR: Memaksa ukuran dan posisi presisi dengan margin
    const titleContent = isTrash 
        ? `<div style="display: flex; gap: 14px; align-items: flex-start; padding: 4px 0;">
             <input type="checkbox" class="trash-checkbox" value="${doc.id}" style="width: 22px !important; height: 22px !important; min-height: 22px !important; margin-top: 0; padding: 0 !important; cursor: pointer; flex-shrink: 0; accent-color: var(--primary);">
             <div><strong style="font-size: 14px; color: var(--text);">${escapeHTML(doc.title)}</strong><br><small class="muted" style="font-size: 12px; margin-top: 2px; display: block;">${escapeHTML(doc.owner)}</small></div>
           </div>`
        : `<div><strong style="font-size: 14px; color: var(--text);">${escapeHTML(doc.title)}</strong><br><small class="muted" style="font-size: 12px; margin-top: 2px; display: block;">${escapeHTML(doc.owner)}</small></div>`;

    return `
    <tr style="transition: all 0.2s ease;">
      <td class="doc-title">${titleContent}</td>
      <td>${badge(title(doc.type))}<br><small class="muted" style="margin-top: 6px; display: inline-block;">${escapeHTML(displayProvider)}</small></td>
      <td class="nowrap"><small>${escapeHTML(dateText(doc.updated))}</small></td>
      <td><div class="actions">
        ${isTrash
          ? button('Pulihkan', 'trash-document', `data-id="${doc.id}" data-value="false"`, 'btn-small')
          : `${button('Buka', 'open-document', `data-id="${doc.id}"`, 'btn-small')}
             ${button(doc.favorite ? '★' : '☆', 'favorite-document', `data-id="${doc.id}" data-value="${!doc.favorite}" aria-label="Ubah favorit"`, 'btn-small')}
             ${button('Sampah', 'trash-document', `data-id="${doc.id}" data-value="true"`, 'btn-small btn-danger')}`}
      </div></td>
    </tr>`;
  }).join('');

  $('#document-results').innerHTML = `
    <div class="card table-wrap"><table>
      <thead><tr><th>DOKUMEN</th><th>JENIS / PROVIDER</th><th>DIPERBARUI</th><th>AKSI</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="row between pager"><small class="muted">${docs.length} dokumen · Halaman ${f.page} dari ${pages}</small>
      <div class="row">${button('←', 'page', `data-page="${f.page - 1}" ${f.page <= 1 ? 'disabled' : ''}`, 'btn-small')}
      ${button('→', 'page', `data-page="${f.page + 1}" ${f.page >= pages ? 'disabled' : ''}`, 'btn-small')}</div>
    </div></div>`;
}


// === FUNGSI EKSEKUSI HAPUS PERMANEN ===
async function deleteSelectedTrash() {
  const checkboxes = document.querySelectorAll('.trash-checkbox:checked');
  const ids = Array.from(checkboxes).map(cb => cb.value);
  
  if (ids.length === 0) {
    EduNotify.toast('Tandai minimal satu dokumen yang ingin dihapus permanen.', {type: 'warning'});
    return;
  }
  
  const accepted = await EduNotify.ask({
    title: 'Hapus Permanen?',
    message: `Anda akan menghapus ${ids.length} dokumen secara permanen dari EduPlan AI. Tindakan ini TIDAK BISA dibatalkan. Lanjutkan?`,
    confirmText: 'Ya, Hapus Permanen',
    cancelText: 'Batal',
    danger: true,
    icon: '!'
  });
  
  if (!accepted) return;

  await run(async () => {
    await api('deletePermanently', { ids });
    
    // Hapus dokumen dari state memori browser agar tabel langsung terupdate
    state.documents = state.documents.filter(d => !ids.includes(d.id));
    
    renderDocumentResults();
    showToast(`${ids.length} dokumen berhasil dihapus permanen.`);
  }, 'Menghapus dokumen secara permanen...');
}

async function mutateDocument(action, id, value) {
  if (action === 'trashDocument') {
    const accepted = await EduNotify.ask({
      title: value ? 'Pindahkan ke sampah?' : 'Pulihkan dokumen?',
      message: value ? 'Dokumen akan dipindahkan ke sampah, bukan dihapus permanen. Anda dapat memulihkannya nanti.' : 'Dokumen akan dikembalikan ke riwayat dan dapat dibuka kembali.',
      confirmText: value ? 'Pindahkan ke sampah' : 'Pulihkan dokumen',
      cancelText: 'Batal', danger: value
    });
    if (!accepted) return;
  }
  await run(async () => {
    const doc = await api(action, {id, value});
    syncDocument(doc);
    renderDocumentResults();
    showToast(action === 'trashDocument' ? (value ? 'Dokumen dipindahkan ke sampah.' : 'Dokumen berhasil dipulihkan.') : (value ? 'Dokumen ditambahkan ke favorit.' : 'Dokumen dihapus dari favorit.'));
  }, 'Memperbarui dokumen...');
}



/* ==========================================================================
 * KELOMPOK PENGATURAN PROFIL GURU (F46 - F47)
 * ========================================================================== */
// Utilitas Global untuk Pratinjau & Kompresi Logo agar Ringan di Database
window.previewLogo = function(input, previewId, textId) {
  if (input.files && input.files[0]) {
     const reader = new FileReader();
     reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
           const canvas = document.createElement('canvas');
           const MAX_SIZE = 250; // Kompres ukuran agar sangat ringan
           let width = img.width;
           let height = img.height;
           if (width > height) {
             if (width > MAX_SIZE) { height *= MAX_SIZE / width; width = MAX_SIZE; }
           } else {
             if (height > MAX_SIZE) { width *= MAX_SIZE / height; height = MAX_SIZE; }
           }
           canvas.width = width; canvas.height = height;
           const ctx = canvas.getContext('2d');
           ctx.drawImage(img, 0, 0, width, height);
           const dataUrl = canvas.toDataURL('image/png'); // Konversi ke Base64 (PNG untuk transparansi)
           
           document.getElementById(previewId).src = dataUrl;
           document.getElementById(previewId).style.display = 'block';
           if (textId) document.getElementById(textId).style.display = 'none';
           input.dataset.base64 = dataUrl; // Simpan data base64 ke elemen
        };
        img.src = e.target.result;
     };
     reader.readAsDataURL(input.files[0]);
  }
}

function renderProfile() {
  setRoute('profile', 'Profil guru & sekolah');
  
  $('#content').innerHTML = `
    <style>input[type="password"]::-ms-reveal, input[type="password"]::-ms-clear { display: none !important; }</style>
    <div class="stack">
    ${pageHead('Profil Anda', 'Perbarui informasi pribadi, instansi, dan data penandatangan untuk kop & tanda tangan otomatis.')}
    
    <form class="card" data-form="profile">
      <h2>Data Diri & Sekolah</h2>
      <div class="form-grid">
        ${field('name', 'Nama lengkap', state.user.name, {required: true, max: 100})}
        ${field('school', 'Nama instansi/sekolah', state.user.school, {required: true, max: 150})}
        ${field('region', 'Wilayah / Pemerintah Daerah', state.user.region || '', {max: 150, placeholder: 'Contoh: PEMERINTAH KABUPATEN BANGKALAN'})}
        ${field('address', 'Alamat instansi/sekolah', state.user.address || '', {max: 200, placeholder: 'Contoh: Jl. Pendidikan No. 7, Bangkalan'})}
        ${field('phone', 'No. Kontak / Telepon', state.user.phone || '', {max: 30, placeholder: 'Contoh: 087846666636'})}
      </div>

      <h2 style="margin-top: 32px;">Penandatangan & Titimangsa (Opsional)</h2>
      <div class="notice">Data di bawah ini otomatis muncul di blok tanda tangan seluruh dokumen resmi (RPP, Prota, Promes, Surat Dinas, Laporan) saat pratinjau maupun ekspor PDF/Word. Kosongkan jika ingin diisi manual setelah dicetak.</div>
      <div class="form-grid">
        ${field('city', 'Kota / Kabupaten Titimangsa', state.user.city || '', {max: 100, placeholder: 'Contoh: Bangkalan'})}
        ${field('nip', 'NIP / NIY Guru (opsional)', state.user.nip || '', {max: 60, placeholder: 'Contoh: 19880512 201503 1 002'})}
        ${field('principalName', 'Nama Kepala Sekolah (opsional)', state.user.principalName || '', {max: 120, placeholder: 'Contoh: Drs. H. Ahmad, M.Pd.'})}
        ${field('principalNip', 'NIP / NIY Kepala Sekolah (opsional)', state.user.principalNip || '', {max: 60, placeholder: 'Contoh: 19720110 199802 1 001'})}
      </div>

      <h2 style="margin-top: 32px;">Logo Instansi (Kop Surat)</h2>
      <div class="notice">Unggah logo resmi (format PNG transparan disarankan) untuk Kop Surat dokumen PDF/Word. Anda bebas mengisi salah satu saja atau keduanya.</div>
      <div class="form-grid">
        <!-- Logo KIRI -->
        <div style="border: 1px solid var(--line); border-radius: 12px; padding: 16px; background: var(--surface-alt);">
          <label style="font-size: 13px; font-weight: 650; display: block; margin-bottom: 8px;">Logo Kiri (Opsional - Cth: Logo Pemkab)</label>
          <input type="file" id="upload-logo-left" accept="image/png, image/jpeg, image/webp" onchange="previewLogo(this, 'preview-left', 'text-left')" style="width: 100%; font-size: 12px; margin-bottom: 12px;">
          <div style="height: 100px; border: 1px dashed #cbd5e1; display: flex; align-items: center; justify-content: center; background: white; border-radius: 8px;">
             <img id="preview-left" src="${state.user.logoLeft === '' ? '' : (state.user.logoLeft || './asset/logo.png')}" style="max-height: 80px; max-width: 100%; object-fit: contain; display: ${state.user.logoLeft === '' ? 'none' : 'block'};">
             <span id="text-left" style="color: #94a3b8; font-size: 12px; display: ${state.user.logoLeft === '' ? 'block' : 'none'};">Belum ada logo</span>
          </div>
          <button type="button" onclick="document.getElementById('preview-left').style.display='none'; document.getElementById('text-left').style.display='block'; document.getElementById('upload-logo-left').dataset.base64='delete';" style="margin-top: 8px; color: #ef4444; background: none; border: none; font-size: 12px; cursor: pointer; padding: 0;">Hapus Logo Kiri</button>
        </div>
        
        <!-- Logo KANAN -->
        <div style="border: 1px solid var(--line); border-radius: 12px; padding: 16px; background: var(--surface-alt);">
          <label style="font-size: 13px; font-weight: 650; display: block; margin-bottom: 8px;">Logo Kanan (Opsional - Cth: Logo Sekolah)</label>
          <input type="file" id="upload-logo-right" accept="image/png, image/jpeg, image/webp" onchange="previewLogo(this, 'preview-right', 'text-right')" style="width: 100%; font-size: 12px; margin-bottom: 12px;">
          <div style="height: 100px; border: 1px dashed #cbd5e1; display: flex; align-items: center; justify-content: center; background: white; border-radius: 8px;">
             <img id="preview-right" src="${state.user.logoRight || ''}" style="max-height: 80px; max-width: 100%; object-fit: contain; display: ${state.user.logoRight ? 'block' : 'none'};">
             <span id="text-right" style="color: #94a3b8; font-size: 12px; display: ${state.user.logoRight ? 'none' : 'block'};">Belum ada logo</span>
          </div>
          <button type="button" onclick="document.getElementById('preview-right').style.display='none'; document.getElementById('text-right').style.display='block'; document.getElementById('upload-logo-right').dataset.base64='delete';" style="margin-top: 8px; color: #ef4444; background: none; border: none; font-size: 12px; cursor: pointer; padding: 0;">Hapus Logo Kanan</button>
        </div>
      </div>
      
      <h2 style="margin-top: 32px;">Keamanan Akun</h2>
      <div class="notice">Kosongkan kolom sandi jika tidak ingin menggantinya. Email tidak dapat diubah.</div>
      <input type="text" name="fake_username_decoy" style="display: none;" aria-hidden="true" autocomplete="username">
      <div class="form-grid">
        <label class="field">
          <span>Kata sandi baru</span>
          <div style="position: relative; display: flex; align-items: center;">
            <input id="profile-password" name="newPassword" type="password" autocomplete="new-password" minlength="6" placeholder="Minimal 6 karakter" style="width: 100%; padding-right: 40px; box-sizing: border-box;">
          </div>
        </label>
        ${field('email', 'Email akun', state.user.email, {disabled: true})}
      </div>
      
      <button class="btn btn-primary mt-20" type="submit">Simpan Perubahan</button>
    </form>
  </div>`;
}

async function saveProfile(form) {
  const values = formValues(form);
  
  if (values.newPassword && values.newPassword.length < 6) {
    Swal.fire('Gagal', 'Kata sandi baru minimal harus 6 karakter.', 'warning');
    return;
  }

  const leftInput = document.getElementById('upload-logo-left');
  const rightInput = document.getElementById('upload-logo-right');
  
  let finalLogoLeft = state.user.logoLeft;
  if (leftInput && leftInput.dataset.base64) {
      finalLogoLeft = leftInput.dataset.base64 === 'delete' ? '' : leftInput.dataset.base64;
  }
  
  let finalLogoRight = state.user.logoRight;
  if (rightInput && rightInput.dataset.base64) {
      finalLogoRight = rightInput.dataset.base64 === 'delete' ? '' : rightInput.dataset.base64;
  }

  await run(async () => {
    await api('updateProfile', { 
      email: state.user.email, 
      name: values.name, 
      school: values.school, 
      region: values.region,
      address: values.address,
      phone: values.phone,
      city: (values.city || '').trim(),
      nip: (values.nip || '').trim(),
      principalName: (values.principalName || '').trim(),
      principalNip: (values.principalNip || '').trim(),
      newPassword: values.newPassword,
      logoLeft: finalLogoLeft || '',
      logoRight: finalLogoRight || ''
    });
    
    state.user.name = values.name;
    state.user.school = values.school;
    state.user.region = values.region;
    state.user.address = values.address;
    state.user.phone = values.phone;
    state.user.city = (values.city || '').trim();
    state.user.nip = (values.nip || '').trim();
    state.user.principalName = (values.principalName || '').trim();
    state.user.principalNip = (values.principalNip || '').trim();
    state.user.logoLeft = finalLogoLeft || '';
    state.user.logoRight = finalLogoRight || '';
    
    const userLabelSpan = document.querySelector('.user-label span');
    if (userLabelSpan) userLabelSpan.textContent = values.name;

    showToast('Profil, data penandatangan, dan logo berhasil diperbarui!');
    form.elements.newPassword.value = '';
    
  }, 'Menyimpan profil...');
}


/* ==========================================================================
 * KELOMPOK PANEL ADMINISTRATOR (F48 - F55)
 * Deskripsi: Area khusus admin untuk memanajemen pengguna, menyimpan 
 *            API Key, mengubah model, dan melihat log/kuota.
 * ========================================================================== */
async function renderUsers() {
  $('#content').innerHTML = `<div style="padding: 40px; text-align: center; color: #666;">Sedang memuat data pengguna...</div>`;
  setRoute('users', 'Manajemen pengguna');

 try {
    const [usersSnap, settingsSnap] = await Promise.all([
      getDocs(collection(db, 'Users')),
      getDoc(doc(db, 'Settings', 'global'))
    ]);
    const globalQuota = settingsSnap.exists() && settingsSnap.data().dailyLimit !== undefined
      ? Number(settingsSnap.data().dailyLimit)
      : 20;
    let tableRows = '';
    let no = 1;
    
    // Variabel untuk menghitung rekapan
    let totalUsers = 0;
    let totalActive = 0;
    let totalAdmins = 0;
    let totalTeachers = 0;

    usersSnap.forEach(docSnap => {
      totalUsers++;
      const u = docSnap.data();
      const email = docSnap.id;
      
      // Hitung rekap
      if (u.active) totalActive++;
      if (u.role === 'admin') totalAdmins++;
      else totalTeachers++;
      
      const roleBadge = u.role === 'admin' 
        ? '<span style="background: #e0e7ff; color: #4f46e5; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: bold;">Admin</span>' 
        : '<span style="background: #f3f4f6; color: #4b5563; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: bold;">Guru</span>';
      
     const quota = globalQuota;
      const token = u.tokenBalance || 0;
      const statusBadge = badge(u.active ? 'Aktif' : 'Nonaktif', u.active ? 'badge-success' : 'badge-danger');
      
      tableRows += `
        <tr style="border-bottom: 1px solid #f3f4f6; transition: background 0.2s;">
          <td data-label="No." style="padding: 16px 12px;">${no++}</td>
         <td data-label="Identitas" style="padding: 16px 12px;">
             <div>
               <strong style="color: inherit;">${escapeHTML(u.name || 'Tanpa Nama')}</strong><br>
               <small style="opacity: 0.7;">${email}</small>
             </div>
          </td>
          <td data-label="Status" style="padding: 16px 12px;">
             <div style="display: flex; gap: 6px; align-items: center; justify-content: flex-end;">
               ${roleBadge} ${statusBadge}
             </div>
          </td>
          <td data-label="Batas Klik" style="padding: 16px 12px; font-weight: 500;">${quota}x / Hari</td>
          <td data-label="Saldo AI" style="padding: 16px 12px; font-weight: bold; color: #10b981;">${token.toLocaleString('id-ID')}</td>
          <td style="padding: 16px 12px;">
            <div style="display: flex; gap: 6px; justify-content: center; flex-wrap: wrap;">
              ${button('Ubah', 'edit-user', `data-id="${email}"`, 'btn-small')}
              ${button('Hapus', 'delete-user', `data-id="${email}"`, 'btn-small btn-danger')}
              <button type="button" onclick="editUserQuota('${email}', ${quota})" style="padding: 6px 12px; background: white; color: #374151; border: 1px solid #d1d5db; border-radius: 6px; cursor: pointer; font-size: 0.75rem; font-weight: 600;">Edit Kuota</button>
              <button type="button" onclick="topUpUserToken('${email}')" style="padding: 6px 12px; background: #ecfdf5; color: #10b981; border: 1px solid #10b981; border-radius: 6px; cursor: pointer; font-size: 0.75rem; font-weight: 600;">+ Top-Up</button>
            </div>
          </td>
        </tr>
      `;
    });

    setDoc(doc(db, 'Settings', 'stats'), { activeUsers: totalActive }, { merge: true }).catch(() => {});

    $('#content').innerHTML = `
      <style>
        /* CSS Khusus agar Tabel Admin Rapi di HP (PWA) */
        @media (max-width: 760px) {
          .admin-table td {
            display: flex !important;
            justify-content: space-between !important;
            align-items: center;
            padding: 12px 0 !important;
            text-align: right;
            border-bottom: 1px solid #f1f5f9;
          }
          .admin-table td::before {
            content: attr(data-label);
            font-weight: 650;
            font-size: 12px;
            color: #64748b;
            text-align: left;
            margin-right: 10px;
          }
          .admin-table td[data-label="Identitas"] div {
            text-align: right;
          }
          /* Baris Tombol Aksi */
          .admin-table td:last-child {
            display: block !important;
            border-bottom: none !important;
            border-top: 1px dashed #cbd5e1 !important;
            margin-top: 10px;
            padding-top: 16px !important;
          }
          .admin-table td:last-child::before {
            display: none;
          }
          .admin-table td:last-child > div {
            justify-content: center !important;
          }
        }
      </style>

      <div class="stack">
        ${pageHead('Manajemen pengguna', 'Kelola batas klik harian, saldo token AI, dan daftarkan pengguna baru.')}
        <div class="notice">Login tidak memverifikasi kepemilikan email. Orang yang mengetahui email admin dapat masuk sebagai admin. Gunakan hanya untuk lingkungan tepercaya.</div>
        
        <form class="card" data-form="user" id="user-form">
          <h2 id="user-form-heading">Tambah akun (Manual)</h2>
          <input type="hidden" name="id" value="">
          <div class="form-grid">
            ${field('email', 'Email', '', {type: 'email', required: true, max: 254})}
            ${field('name', 'Nama', '', {required: true, max: 100})}
            ${selectField('role', 'Peran', ['guru', 'admin'])}
            ${field('school', 'Sekolah', '', {max: 200})}
          </div>
          ${check('active', 'Akun aktif', true)}
          <div class="row"><button class="btn btn-primary" type="submit">Simpan akun</button>${button('Batal / Bersihkan Form', 'new-user', '', 'btn-outline')}</div>
        </form>
		
		
		
		<!-- KIRIM KUOTA GRATIS KE SEMUA PENGGUNA -->
        <div class="card" style="padding: 18px; margin-bottom: 4px;">
          <h2 style="margin-bottom: 6px;">Kirim Kuota Gratis ke Semua Pengguna</h2>
          <p class="muted" style="font-size: 0.85rem; margin-bottom: 14px;">
            Token akan ditambahkan langsung ke saldo pengguna saat ini tanpa menghapus saldo yang sudah ada.
          </p>
          <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center;">
            <input
              type="text"
              id="broadcast-token-amount"
              placeholder="Contoh: 10.000"
              oninput="const d = this.value.replace(/[^0-9]/g, ''); this.value = d ? Number(d).toLocaleString('id-ID') : '';"
              style="flex: 1; min-width: 180px; margin: 0;"
            >
            <button
              type="button"
              class="btn btn-primary"
              onclick="broadcastTokenToAllUsers('broadcast-token-amount')"
              style="white-space: nowrap;"
            >
              ✦ Kirim ke Semua
            </button>
          </div>
        </div>
		
		

        <!-- KARTU REKAP DATA -->
        <h2 style="margin-top: 10px; margin-bottom: 0;">Rekap Pengguna</h2>
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; margin-bottom: 10px;">
          <div class="card" style="padding: 16px; text-align: center; margin-bottom: 0;">
            <div style="font-size: 0.8rem; color: #64748b;">Total Pendaftar</div>
            <div style="font-size: 1.8rem; font-weight: bold;">${totalUsers}</div>
          </div>
          <div class="card" style="padding: 16px; text-align: center; margin-bottom: 0;">
            <div style="font-size: 0.8rem; color: #64748b;">Akun Aktif</div>
            <div style="font-size: 1.8rem; font-weight: bold; color: #10b981;">${totalActive}</div>
          </div>
          <div class="card" style="padding: 16px; text-align: center; margin-bottom: 0;">
            <div style="font-size: 0.8rem; color: #64748b;">Total Guru</div>
            <div style="font-size: 1.8rem; font-weight: bold;">${totalTeachers}</div>
          </div>
          <div class="card" style="padding: 16px; text-align: center; margin-bottom: 0;">
            <div style="font-size: 0.8rem; color: #64748b;">Total Admin</div>
            <div style="font-size: 1.8rem; font-weight: bold; color: #4f46e5;">${totalAdmins}</div>
          </div>
        </div>

        <div class="card table-wrap" style="overflow-x: auto;">
          <table class="admin-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem;">
            <thead style="background: #f9fafb; border-bottom: 2px solid #e5e7eb; color: #374151;">
              <tr>
                <th style="padding: 16px 12px;">No</th>
                <th style="padding: 16px 12px;">Identitas Pengguna</th>
                <th style="padding: 16px 12px; text-align: right;">Status</th>
                <th style="padding: 16px 12px;">Batas Klik</th>
                <th style="padding: 16px 12px;">Saldo AI</th>
                <th style="padding: 16px 12px; text-align: center;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${tableRows || '<tr><td colspan="6" style="text-align:center; padding: 32px; color: #6b7280;">Belum ada akun terdaftar.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (error) {
    console.error("Gagal memuat pengguna:", error);
    $('#content').innerHTML = `<div style="padding: 40px; text-align: center; color: #ef4444;">Gagal memuat data pengguna.</div>`;
  }
}

window.editUserQuota = async function(email, currentQuota) {
  const { value: amount } = await Swal.fire({
    title: 'Edit Kuota Harian',
    text: `Tentukan batas klik generate harian untuk ${email}:`,
    input: 'number',
    inputValue: currentQuota,
    showCancelButton: true,
    confirmButtonText: 'Simpan',
    cancelButtonText: 'Batal',
    inputValidator: (value) => {
      if (value === '' || value < 0) return 'Masukkan angka yang valid!';
    }
  });

  if (amount !== undefined) {
    try {
      await updateDoc(doc(db, 'Users', email), { dailyQuota: Number(amount) });
      Swal.fire('Tersimpan!', 'Batas klik harian diperbarui.', 'success');
      renderUsers(); 
    } catch (err) {
      console.error(err);
      Swal.fire('Gagal', 'Terjadi kendala saat menyimpan.', 'error');
    }
  }
};

window.topUpUserToken = async function(userEmail) {
  const { value: amount } = await Swal.fire({
    title: 'Kelola Saldo Token',
    html: `
      <div style="text-align: left; margin-bottom: 8px; font-size: 0.9rem; color: #555;">
        Ketik angka untuk <b>menambah</b>, atau gunakan tanda minus ( - ) di awal untuk <b>mengurangi</b> token ${userEmail}:
      </div>
      <input id="swal-input-token" class="swal2-input" placeholder="Contoh: 50000 atau -10000" style="margin: 0 auto; width: 80%; text-align: center;" autofocus>
      <div id="swal-token-preview" style="margin-top: 8px; font-weight: bold; font-size: 0.95rem;"></div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Simpan',
    cancelButtonText: 'Batal',
    didOpen: () => {
      const input = document.getElementById('swal-input-token');
      const preview = document.getElementById('swal-token-preview');
      
      input.addEventListener('input', (e) => {
        // Izinkan tanda minus di depan dan karakter angka
        let rawValue = e.target.value.replace(/[^\d\-]/g, '');
        
        // Pastikan tanda minus hanya boleh ada di paling depan
        if (rawValue.indexOf('-') > 0) {
            rawValue = rawValue.replace(/-/g, '');
        }

        if (rawValue && rawValue !== '-') {
          let isNegative = rawValue.startsWith('-');
          let cleanNum = rawValue.replace('-', '');
          let formatted = Number(cleanNum).toLocaleString('id-ID');
          
          input.value = isNegative ? '-' + formatted : formatted;
          
          // Teks preview cerdas
          if (isNegative) {
            preview.textContent = `Akan dikurangi: ${formatted} Token`;
            preview.style.color = '#ef4444'; // Warna merah
          } else {
            preview.textContent = `Akan ditambahkan: ${formatted} Token`;
            preview.style.color = '#10b981'; // Warna hijau
          }
        } else {
          input.value = rawValue;
          preview.textContent = '';
        }
      });
    },
    preConfirm: () => {
      const input = document.getElementById('swal-input-token').value;
      // Bersihkan titik ribuan sebelum dikirim
      const rawNumber = Number(input.replace(/\./g, ''));
      if (isNaN(rawNumber) || rawNumber === 0) {
        Swal.showValidationMessage('Masukkan angka yang valid!');
      }
      return rawNumber;
    }
  });

  if (amount) {
    try {
      await updateDoc(doc(db, 'Users', userEmail), { tokenBalance: increment(Number(amount)) });
      const actionText = amount > 0 ? 'ditambahkan' : 'ditarik/dikurangi';
      Swal.fire('Berhasil!', `Saldo berhasil ${actionText} sebanyak ${Math.abs(amount).toLocaleString('id-ID')} token.`, 'success');
      renderUsers();
    } catch (error) {
      console.error(error);
      Swal.fire('Gagal', 'Terjadi kesalahan sistem.', 'error');
    }
  }
};




window.broadcastTokenToAllUsers = async function(inputId = 'broadcast-token-amount') {
  const inputEl = document.getElementById(inputId);
  const rawNumber = Number(String(inputEl ? inputEl.value : '').replace(/\./g, ''));

  if (isNaN(rawNumber) || rawNumber <= 0) {
    EduNotify.toast('Masukkan jumlah token yang valid (lebih dari 0).', { type: 'warning' });
    return;
  }

  const usersSnap = await getDocs(collection(db, 'Users'));
  const totalTargets = usersSnap.size;

  if (totalTargets === 0) {
    EduNotify.toast('Belum ada pengguna terdaftar di database.', { type: 'info' });
    return;
  }

  const accepted = await EduNotify.ask({
    title: 'Kirim kuota ke semua pengguna?',
    message: `Sebanyak ${rawNumber.toLocaleString('id-ID')} token akan DITAMBAHKAN ke saldo saat ini milik ${totalTargets} pengguna terdaftar.`,
    confirmText: 'Ya, Kirim Sekarang',
    cancelText: 'Batal',
    icon: '✦'
  });

  if (!accepted) return;

  await run(async () => {
    const batch = writeBatch(db);
    usersSnap.forEach(docSnap => {
      batch.update(docSnap.ref, {
        tokenBalance: increment(rawNumber)
      });
    });
    await batch.commit();

    try {
      await api('logActivity', {
        action: 'Kirim Token Massal',
        target: `+${rawNumber.toLocaleString('id-ID')} token ke ${totalTargets} pengguna`
      });
    } catch (_) {}

    if (inputEl) inputEl.value = '';
    await renderUsers();
    showToast(`Berhasil menambah ${rawNumber.toLocaleString('id-ID')} token ke ${totalTargets} pengguna.`);
  }, 'Mengirim kuota ke semua pengguna...');
};



async function checkQuotaBeforeGenerate(userEmail) {
  try {
    const userRef = doc(db, 'Users', userEmail);
    const snap = await getDoc(userRef);
    
    // Ambil pengaturan global terlebih dahulu
    const settingsSnap = await getDoc(doc(db, 'Settings', 'global'));
    const globalLimit = settingsSnap.exists() ? settingsSnap.data().dailyLimit : 50;

    if (snap.exists()) {
      const data = snap.data();
      const tokenBalance = data.tokenBalance || 0;
      
      // PERBAIKAN: Selalu gunakan globalLimit sebagai patokan utama
      const dailyQuota = globalLimit; 
      
      let usedToday = data.usedToday || 0;
      const lastResetDate = data.lastResetDate || '';
      const today = new Date().toLocaleDateString('id-ID');

      // Reset kuota otomatis jika hari berganti
      if (lastResetDate !== today) {
         await updateDoc(userRef, { usedToday: 0, lastResetDate: today });
         usedToday = 0; 
      }
      
    if (usedToday >= dailyQuota) {
         return false;
      }
      if (tokenBalance <= 0) {
         return false;
      }
      return true;
    }
    return false;
  } catch (error) {
    console.error("Gagal cek kuota:", error);
    return false;
  }
}

async function deductTokenAfterGenerate(userEmail, usedTokens) {
  try {
    await updateDoc(doc(db, 'Users', userEmail), {
      tokenBalance: increment(-usedTokens),
      usedToday: increment(1)
    });
  } catch (error) {
    console.error("Gagal memotong token:", error);
  }
}

function editUser(id) {
  // Dalam setup baru kita, ID dokumen pengguna adalah email mereka
  const user = state.admin.users.find(item => item.id === id || item.email === id);
  if (!user) return;
  const form = $('#user-form');
  ['id', 'email', 'name', 'school', 'role'].forEach(key => { form.elements[key].value = user[key] || ''; });
  form.elements.email.readOnly = true;
  form.elements.active.checked = user.active;
  $('#user-form-heading').textContent = 'Ubah akun';
  form.scrollIntoView({behavior: 'smooth', block: 'start'});
}

async function saveUser(form) {
  const values = formValues(form);
  values.active = form.elements.active.checked;
  const accepted = await EduNotify.ask({
    title: values.id ? 'Simpan perubahan akun?' : 'Tambahkan pengguna baru?',
    message: `Nama: ${values.name}\nEmail: ${values.email}\nPeran: ${values.role === 'admin' ? 'Administrator' : 'Guru'}\nStatus: ${values.active ? 'Aktif' : 'Nonaktif'}`,
    confirmText: values.id ? 'Simpan perubahan' : 'Tambahkan pengguna',
    cancelText: 'Periksa kembali', icon: '♙'
  });
  if (!accepted) return;
  await run(async () => {
    if(!values.id) values.id = values.email; 
    await api('saveUser', values);
    state.admin = await api('adminData');
    renderUsers();
    showToast(values.id ? 'Perubahan akun berhasil disimpan.' : 'Pengguna baru berhasil ditambahkan.');
  }, 'Menyimpan akun...');
}

// KODE BARU: Fungsi Hapus Akun oleh Admin
async function deleteUser(id) {
  if (id === state.user.email) {
    EduNotify.toast('Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif.', {type: 'warning'});
    return;
  }
  const accepted = await EduNotify.ask({
    title: 'Hapus akun pengguna?',
    message: `Akun "${id}" akan dihapus dari database. Pengguna ini tidak akan bisa login lagi. Lanjutkan?`,
    confirmText: 'Ya, Hapus Akun',
    cancelText: 'Batal',
    danger: true,
    icon: '!'
  });
  if (!accepted) return;
  await run(async () => {
    await api('deleteUser', { id });
    await api('logActivity', { action: 'Hapus Pengguna', target: id });
    state.admin = await api('adminData');
    renderUsers();
    showToast(`Akun ${id} berhasil dihapus.`);
  }, 'Menghapus akun pengguna...');
}

function renderSettings() {
  setRoute('settings', 'Pengaturan AI & kuota');
  const providers = state.admin.providers.map(provider => {
    let modelOptions = [];
    if (provider.id === 'gemini') {
      modelOptions = ['gemini-4-argon', 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-pro-preview', 'gemini-2.5-flash', 'Lainnya'];
    } else if (provider.id === 'openai') {
      modelOptions = ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo', 'Lainnya'];
    } else if (provider.id === 'claude') {
      modelOptions = ['claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022', 'claude-3-opus-20240229', 'Lainnya'];
    }

    const isCustomModel = provider.model && !modelOptions.includes(provider.model);
    const selectValue = isCustomModel ? 'Lainnya' : (provider.model || '');

    return `
    <form class="card" data-form="provider">
      <input type="hidden" name="id" value="${provider.id}">
      <div class="row between mb-20"><h2 class="mb-0">${escapeHTML(title(provider.id))}</h2>${badge(provider.configured ? 'Key tersimpan' : 'Belum diisi', provider.configured ? 'badge-success' : '')}</div>
      <label class="field">
        <span>ID model</span>
        <select name="model_select" class="provider-model-select">
          <option value="">-- Pilih Model --</option>
          ${modelOptions.map(opt => `<option value="${opt}" ${opt === selectValue ? 'selected' : ''}>${opt}</option>`).join('')}
        </select>
      </label>
      <div class="custom-model-container" style="display: ${isCustomModel ? 'block' : 'none'};">
        ${field('model_custom', 'Ketikkan ID model spesifik', isCustomModel ? provider.model : '', {max: 160})}
      </div>
      ${field('key', 'API key baru', '', {type: 'password', max: 2000, autocomplete: 'new-password', placeholder: 'Kosong = pertahankan key lama'})}
      ${check('enabled', 'Aktifkan provider', provider.enabled)}
      ${check('clear', 'Hapus key tersimpan')}
      <div class="row mt-20"><button class="btn btn-primary" type="submit">Simpan</button>${button('Tes koneksi', 'test-provider', `data-id="${provider.id}"`, 'btn-outline')}</div>
    </form>`;
  }).join('');

  $('#content').innerHTML = `<div class="stack">
    ${pageHead('Pengaturan AI & kuota', 'Kunci API hanya disimpan di backend. Pilih ID model yang tersedia pada akun provider Anda.')}
    <div class="notice">API key disimpan dengan aman di Firestore. Tes koneksi dapat dikenai biaya oleh provider.</div>
    <div class="provider-grid">${providers}</div>
    <form class="card" data-form="settings">
      <h2>Pengaturan Global</h2>
      ${field('dailyLimit', 'Maksimum percobaan per akun per hari WIB (1–500)', state.admin.settings.dailyLimit || 10, {type: 'number', required: true})}
      
      <h2 style="margin-top: 32px;">Bonus Token Pengguna Baru</h2>
      ${check('bonusEnabled', 'Aktifkan pemberian token gratis otomatis untuk pendaftar baru', state.admin.settings.bonusEnabled)}
     ${field('bonusAmount', 'Jumlah Token Gratis (Misal: 20.000)', (state.admin.settings.bonusAmount || 0).toLocaleString('id-ID'), {type: 'text'})}
      
      <p class="muted mt-20">Percobaan yang gagal tetap dihitung. Kuota percobaan bukan batas tagihan token provider.</p>
      <button class="btn btn-primary" type="submit">Simpan pengaturan</button>
    </form>
  </div>`;
}

async function saveProvider(form) {
  const values = formValues(form);
  let finalModel = values.model_select;
  if (finalModel === 'Lainnya') finalModel = values.model_custom;
  values.model = finalModel;
  values.enabled = form.elements.enabled.checked;
  values.clear = form.elements.clear.checked;
  
  const accepted = await EduNotify.ask({
    title: values.clear ? 'Hapus API key tersimpan?' : 'Simpan konfigurasi AI?',
    message: `Provider: ${title(values.id)}\nModel: ${values.model || '[belum diisi]'}\nStatus: ${values.enabled ? 'Aktif' : 'Nonaktif'}\n\n` +
      (values.clear ? 'API key lama akan dihapus. Jangan aktifkan provider tanpa key yang valid.' : 'Konfigurasi ini akan digunakan untuk permintaan AI berikutnya.'),
    confirmText: values.clear ? 'Hapus key & simpan' : 'Simpan konfigurasi',
    cancelText: 'Batal', danger: values.clear, icon: '⚙'
  });
  if (!accepted) return;
  
  await run(async () => {
    await api('saveProvider', values);
    form.elements.key.value = '';
    state.admin = await api('adminData');
    applyBoot(await api('boot'));
    renderSettings();
    showToast('Konfigurasi provider berhasil disimpan.');
  }, 'Menyimpan provider...');
}

async function testProvider(id) {
  await run(async () => {
    const result = await api('testProvider', {id});
    showToast(`${title(id)}: ${result.text}`);
  }, 'Menguji koneksi. Pengaturan yang diuji adalah yang sudah disimpan...');
}

async function saveSettings(form) {
  const values = formValues(form);
  values.bonusEnabled = form.elements.bonusEnabled.checked;
  
  // --- TAMBAHAN: Bersihkan titik ribuan dan ubah kembali jadi angka murni ---
  values.bonusAmount = Number(String(values.bonusAmount).replace(/\./g, '')) || 0;

  const accepted = await EduNotify.ask({
    title: 'Simpan pengaturan global?',
    message: `Batas percobaan harian: ${values.dailyLimit}x.\nBonus Token Baru: ${values.bonusEnabled ? values.bonusAmount.toLocaleString('id-ID') + ' Token (Aktif)' : 'Nonaktif'}.`,
    confirmText: 'Simpan', cancelText: 'Batal', icon: '⚙'
  });
  
  if (!accepted) return;
  await run(async () => {
    await api('saveSettings', values);
    
    await api('logActivity', { 
      action: 'Ubah Pengaturan', 
      target: `Batas generate: ${values.dailyLimit}, Bonus Pendaftar: ${values.bonusEnabled ? 'ON ('+values.bonusAmount+')' : 'OFF'}` 
    });
    
    state.admin = await api('adminData');
    applyBoot(await api('boot'));
    renderSettings();
    showToast('Pengaturan berhasil diperbarui.');
  }, 'Menyimpan pengaturan...');
}

function renderLogs() {
  setRoute('logs', 'Log aktivitas');
  const rows = state.admin.logs.map(log => `<tr>
    <td class="nowrap">${escapeHTML(dateText(log.created))}</td><td>${escapeHTML(log.email)}</td>
    <td>${badge(log.action)}</td><td><small>${escapeHTML(log.target)}</small></td>
  </tr>`).join('');
  $('#content').innerHTML = `<div class="stack">
    ${pageHead('Log aktivitas', '200 aktivitas terbaru. Catatan aktivitas bukan bukti identitas karena login cukup email.')}
    <div>${button('↻ Muat ulang', 'navigate', 'data-route="logs"', 'btn-outline')}</div>
    <div class="card table-wrap"><table><thead><tr><th>WAKTU</th><th>EMAIL</th><th>AKTIVITAS</th><th>TARGET</th></tr></thead><tbody>${rows || '<tr><td colspan="4">Belum ada aktivitas.</td></tr>'}</tbody></table></div>
  </div>`;
}



/* ==========================================================================
 * F56 | HALAMAN BANTUAN & GLOSARIUM MENU LENGKAP
 * Deskripsi: Panduan operasional dan penjelasan 44 jenis dokumen secara detail.
 * ========================================================================== */
function renderHelp() {
  setRoute('help', 'Panduan penggunaan');
  $('#content').innerHTML = `<div class="stack">
    ${pageHead('Buku Pintar EduPlan AI', 'Glosarium lengkap mencakup fungsi, komponen, dan tips instruksi (prompt) untuk 44 jenis dokumen.')}
    
    <div class="notice mb-20">
      <strong>💡 TIPS PRO:</strong> Gunakan panduan <strong>"Tips Prompt AI"</strong> pada masing-masing menu di bawah ini dengan menuliskannya ke dalam kolom <strong>Instruksi Khusus</strong> saat Anda men-generate dokumen untuk hasil yang sangat akurat.
    </div>

    <!-- 1. KATEGORI PERENCANAAN -->
    <section class="card">
      <h2>1. Kategori: PERENCANAAN (Manajemen Kelas & Strategi Mengajar)</h2>
      <p class="muted" style="margin-bottom: 16px; font-size: 13px;">Kategori ini adalah pusat kendali persiapan akademis. Penyusunan yang tepat di sini menentukan arah keberhasilan di dalam kelas.</p>
      
      <ul class="help-list" style="margin-bottom: 0;">
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">RPP (Rencana Pelaksanaan Pembelajaran)</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Panduan operasional langkah demi langkah untuk satu hingga tiga kali tatap muka.<br>
            <strong>Komponen Utama:</strong> Identitas mata pelajaran, Tujuan Pembelajaran (TP), Langkah Pembelajaran (Pendahuluan, Inti, Penutup), dan Asesmen ringkas.<br>
            <strong>Tips Prompt AI:</strong> Sebutkan metode/model spesifik (misal: <em>Problem Based Learning</em>) dan alokasi waktu per sintaks (misal: Pendahuluan 15 menit, Inti 60 menit).
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Modul Ajar</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Versi komprehensif dari RPP khas Kurikulum Merdeka yang dirancang untuk satu bab atau satu topik utuh.<br>
            <strong>Komponen Utama:</strong> Informasi Umum, Profil Pelajar Pancasila, Pemahaman Bermakna, Pertanyaan Pemantik, Langkah Detail, LKPD, Rubrik, dan Glosarium.<br>
            <strong>Tips Prompt AI:</strong> Masukkan konteks lokal atau karakteristik siswa agar bagian "Pemahaman Bermakna" lebih relevan dengan kehidupan sehari-hari anak.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">ATP (Alur Tujuan Pembelajaran)</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Peta jalan (roadmap) yang menyusun Tujuan Pembelajaran secara kronologis dan logis dalam satu Fase.<br>
            <strong>Komponen Utama:</strong> Elemen mata pelajaran, Capaian Pembelajaran (CP), urutan TP dari yang konkret ke abstrak, dan perkiraan Jam Pelajaran (JP).<br>
            <strong>Tips Prompt AI:</strong> Tempelkan teks CP resmi dari kementerian, lalu perintahkan AI untuk memecahnya menjadi urutan yang sistematis.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">TP (Tujuan Pembelajaran)</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Target kompetensi spesifik turunan dari Capaian Pembelajaran.<br>
            <strong>Komponen Utama:</strong> Kata Kerja Operasional (KKO) yang terukur dan Lingkup Materi inti.<br>
            <strong>Tips Prompt AI:</strong> Instruksikan penggunaan Taksonomi Bloom (misal: C4 Menganalisis) agar target pembelajaran lebih terukur.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">KKTP (Kriteria Ketercapaian Tujuan Pembelajaran)</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Standar evaluasi pengganti KKM untuk menentukan apakah siswa sudah tuntas atau perlu intervensi.<br>
            <strong>Komponen Utama:</strong> Interval nilai (skala 0-100), deskripsi ketuntasan (Mulai Berkembang hingga Sangat Mahir), dan tindak lanjut.<br>
            <strong>Tips Prompt AI:</strong> Minta AI menyajikannya dalam format rubrik deskriptif atau persentase interval agar mudah dipindahkan ke buku nilai.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">LKPD (Lembar Kerja Peserta Didik)</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Instrumen praktik, panduan eksperimen, atau lembar diskusi pemecahan masalah untuk siswa.<br>
            <strong>Komponen Utama:</strong> Tujuan tugas, petunjuk pengerjaan, langkah kerja/soal, dan ruang jawaban atau tabel pengamatan.<br>
            <strong>Tips Prompt AI:</strong> Tentukan gaya bahasa (misal: bahasa santai untuk SD, analitis untuk SMA) dan jenis aktivitas (individu/kelompok).
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Distribusi TP</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Papan strategi untuk membagi habis semua TP ke dalam kalender akademik yang tersedia.<br>
            <strong>Komponen Utama:</strong> Daftar urutan TP, alokasi JP per TP, dan plot minggu/bulan eksekusi.<br>
            <strong>Tips Prompt AI:</strong> Cantumkan total minggu efektif di kolom rujukan agar pembagian JP presisi dan tidak kekurangan waktu.
          </div>
        </li>
      </ul>
    </section>

    <!-- 2. KATEGORI PROGRAM -->
    <section class="card">
      <h2>2. Kategori: PROGRAM (Pemetaan Jangka Panjang & Menengah)</h2>
      <p class="muted" style="margin-bottom: 16px; font-size: 13px;">Kategori ini mengatur ritme kerja guru selama satu tahun ajaran penuh dan memastikan tidak ada target kurikulum yang terlewat.</p>
      
      <ul class="help-list" style="margin-bottom: 0;">
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Prota (Program Tahunan)</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Rencana induk distribusi alokasi waktu untuk seluruh elemen materi selama setahun.<br>
            <strong>Komponen Utama:</strong> Semester, Elemen/Bab, Tujuan Pembelajaran, dan Alokasi Waktu Total.<br>
            <strong>Tips Prompt AI:</strong> Masukkan total minggu efektif setahun dan daftar bab agar AI bisa menghitung persentase JP secara logis.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Promes (Program Semester)</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Pecahan detail dari Prota untuk dieksekusi per pekan dalam satu semester.<br>
            <strong>Komponen Utama:</strong> Pemetaan materi per bulan, per minggu (Minggu 1, 2, 3, dst.), dan tanda hari libur/ujian.<br>
            <strong>Tips Prompt AI:</strong> Instruksikan AI untuk menandai minggu-minggu tertentu sebagai jeda PTS/SAS atau libur nasional berdasarkan kalender daerah Anda.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Program Literasi</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Desain aktivitas untuk meningkatkan minat baca dan daya kritis siswa di luar jam pelajaran inti.<br>
            <strong>Komponen Utama:</strong> Latar belakang, tujuan, bentuk kegiatan (misal: baca 15 menit, bedah buku), jadwal, dan instrumen evaluasi.<br>
            <strong>Tips Prompt AI:</strong> Sebutkan target (misal: kemampuan membaca pemahaman) agar AI merancang kegiatan yang fokus pada output karya (resume/infografis).
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Program Ekstrakurikuler</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Dokumen legalitas dan silabus pembinaan kegiatan bakat minat siswa.<br>
            <strong>Komponen Utama:</strong> Visi misi ekskul, struktur kepengurusan, silabus latihan per pertemuan, dan target lomba/prestasi.<br>
            <strong>Tips Prompt AI:</strong> Sebutkan jenis ekskul secara spesifik (PMR, Basket, Jurnalistik) agar silabus latihannya relevan.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Program Remedial</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Skenario intervensi medis akademis bagi siswa yang tertinggal.<br>
            <strong>Komponen Utama:</strong> Daftar kompetensi yang belum tuntas, bentuk perlakuan (tutor sebaya, bimbingan khusus), dan soal evaluasi ulang.<br>
            <strong>Tips Prompt AI:</strong> Minta AI merancang soal remedial yang tingkat kesulitannya diturunkan satu level dari soal aslinya.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Program Pengayaan</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Modul tantangan ekstra agar siswa fast-learner tidak bosan menunggu temannya.<br>
            <strong>Komponen Utama:</strong> Materi eksplorasi lanjutan, proyek mandiri, atau penugasan literasi tingkat tinggi.<br>
            <strong>Tips Prompt AI:</strong> Instruksikan pembuatan proyek berbasis studi kasus (Case Study) agar siswa menganalisis, bukan sekadar menghafal ulang.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Kalender Pendidikan</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Instrumen dasar perhitungan waktu kerja riil guru di kelas.<br>
            <strong>Komponen Utama:</strong> Rincian minggu efektif, minggu tidak efektif, jadwal ujian, pembagian rapor, dan libur jeda semester.<br>
            <strong>Tips Prompt AI:</strong> Masukkan data mentah dari Dinas Pendidikan wilayah Anda, lalu minta AI menghitung ulang total hari efektifnya.
          </div>
        </li>
      </ul>
    </section>

    <!-- 3. KATEGORI ASESMEN -->
    <section class="card">
      <h2>3. Kategori: ASESMEN (Evaluasi & Pengukuran Kompetensi)</h2>
      <p class="muted" style="margin-bottom: 16px; font-size: 13px;">Kategori untuk memvalidasi keberhasilan belajar siswa melalui instrumen yang valid, reliabel, dan terukur.</p>
      
      <ul class="help-list" style="margin-bottom: 0;">
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Bank Soal</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Cadangan amunisi instrumen tes untuk berbagai keperluan evaluasi mendadak atau terencana.<br>
            <strong>Komponen Utama:</strong> Indikator, batang tubuh soal, opsi jawaban (jika PG), dan kunci jawaban/pembahasan.<br>
            <strong>Tips Prompt AI:</strong> Tentukan proporsi tingkat kesulitan (misal: 20% Mudah, 50% Sedang, 30% HOTS/Sulit).
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Kisi-Kisi</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Cetak biru (blueprint) kerangka naskah ujian agar soal tidak melenceng dari materi yang diajarkan.<br>
            <strong>Komponen Utama:</strong> KD/TP, Materi, Indikator Soal, Level Kognitif (C1-C6), Bentuk Soal, dan Nomor Soal.<br>
            <strong>Tips Prompt AI:</strong> Minta AI menyajikannya dalam format tabel vertikal/horizontal yang rapi.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Asesmen Diagnostik</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Alat scanning awal untuk mendeteksi baseline pengetahuan (Kognitif) atau kondisi psikologis (Non-Kognitif) siswa.<br>
            <strong>Komponen Utama:</strong> Pertanyaan esai pendek, kuesioner skala likert, atau soal pemantik dasar.<br>
            <strong>Tips Prompt AI:</strong> Instruksikan untuk membuat soal dengan bahasa santai dan tidak mengintimidasi agar siswa menjawab jujur.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Asesmen Formatif</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Checkpoint pemahaman harian untuk memberikan feedback langsung, bukan sekadar nilai rapor.<br>
            <strong>Komponen Utama:</strong> Pertanyaan lisan, kuis singkat, tiket keluar (exit ticket), atau lembar peer-assessment.<br>
            <strong>Tips Prompt AI:</strong> Minta AI membuat skenario kuis interaktif (seperti True/False cepat) yang bisa diselesaikan dalam 5-10 menit di akhir kelas.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Asesmen Sumatif</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Alat penghakiman akademis di akhir bab (UH) atau akhir semester (STS/SAS) sebagai komponen utama nilai rapor.<br>
            <strong>Komponen Utama:</strong> Instruksi pengerjaan, naskah soal berbobot tinggi, kunci jawaban utuh, dan pedoman penskoran (skoring).<br>
            <strong>Tips Prompt AI:</strong> Tempelkan semua TP yang diajarkan, lalu minta AI merancang soal kasus berbasis literasi dan numerasi.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Rubrik Penilaian</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Standar penjamin mutu agar penilaian tugas praktik/karya tidak bersifat subjektif (like and dislike guru).<br>
            <strong>Komponen Utama:</strong> Aspek yang dinilai (Kerapian, Konten, Presentasi), Bobot, dan Deskripsi untuk tiap skor (1, 2, 3, 4).<br>
            <strong>Tips Prompt AI:</strong> Tentukan produk yang dinilai secara spesifik (misal: Rubrik penilaian Poster Canva, Rubrik penilaian Pidato).
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Lembar Observasi</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Instrumen perekam jejak aktivitas fisik, kolaborasi, dan antusiasme siswa secara real-time.<br>
            <strong>Komponen Utama:</strong> Daftar nama siswa, indikator pengamatan (misal: berani bertanya, membantu teman), dan kolom ceklis/skala.<br>
            <strong>Tips Prompt AI:</strong> Minta indikator yang mudah diamati secara kasat mata (perilaku spesifik), bukan indikator abstrak.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Jurnal Sikap</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Catatan insidental harian (anekdotal) untuk merekam kejadian positif/negatif yang signifikan.<br>
            <strong>Komponen Utama:</strong> Waktu kejadian, nama siswa, deskripsi kejadian, butir sikap (Tanggung Jawab/Jujur), dan tindak lanjut.<br>
            <strong>Tips Prompt AI:</strong> Minta AI menyusun format matriks yang sesuai dengan enam dimensi Profil Pelajar Pancasila.
          </div>
        </li>
      </ul>
    </section>

    <!-- 4. KATEGORI ADMINISTRASI -->
    <section class="card">
      <h2>4. Kategori: ADMINISTRASI (Birokrasi & Kepatuhan Tata Kelola)</h2>
      <p class="muted" style="margin-bottom: 16px; font-size: 13px;">Kategori pendukung birokrasi kelas agar alur kerja fisik dan komunikasi dengan manajemen sekolah/orang tua tertata rapi.</p>
      
      <ul class="help-list" style="margin-bottom: 0;">
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Buku Tamu</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Rekam jejak fisik validasi pengawasan kelas atau kunjungan pihak luar.<br>
            <strong>Komponen Utama:</strong> Tanggal, Nama Tamu, Instansi, Tujuan Kunjungan, Kesan/Pesan, dan Tanda Tangan.<br>
            <strong>Tips Prompt AI:</strong> Minta format minimalis yang ramah cetak (Portrait/Landscape).
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Buku Agenda</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Jurnal bukti fisik bahwa guru telah melaksanakan tugas mengajar sesuai jam yang ditentukan.<br>
            <strong>Komponen Utama:</strong> Hari/Tanggal, Jam Ke-, Kelas, Materi/Topik yang diajarkan, Jumlah Hadir/Absen, dan Keterangan.<br>
            <strong>Tips Prompt AI:</strong> Minta ditambahkan kolom persentase ketuntasan materi hari tersebut.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Daftar Hadir</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Dokumen rekapitulasi kehadiran siswa sebagai syarat kelengkapan evaluasi akhir semester.<br>
            <strong>Komponen Utama:</strong> Nomor Urut, NIS/NISN, Nama Siswa, Kolom Tanggal/Bulan, Rekap S, I, A.<br>
            <strong>Tips Prompt AI:</strong> Minta AI membuat struktur tabel untuk format 31 hari dalam satu bulan (Landscape).
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Notulen Rapat</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Bukti autentik hasil musyawarah dan keputusan mengikat antar guru atau dengan komite sekolah.<br>
            <strong>Komponen Utama:</strong> Waktu, Tempat, Pemimpin Rapat, Agenda Utama, Dinamika Tanya Jawab, Keputusan Final, dan Daftar Hadir.<br>
            <strong>Tips Prompt AI:</strong> Masukkan poin-poin mentah hasil diskusi, lalu minta AI merangkumnya menjadi bahasa birokrasi yang formal.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Surat Tugas</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Mandat legal formal (SPPD) untuk melakukan perjalanan dinas, diklat, atau mendampingi siswa lomba.<br>
            <strong>Komponen Utama:</strong> Kop Surat, Konsideran (Menimbang/Mengingat), Identitas yang ditugaskan, Tujuan Penugasan, dan Tembusan.<br>
            <strong>Tips Prompt AI:</strong> Sebutkan landasan hukum atau peraturan menteri terkait jika diperlukan untuk konsideran surat.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Surat Pemberitahuan</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Media komunikasi publik satu arah dari institusi sekolah kepada wali murid.<br>
            <strong>Komponen Utama:</strong> Nomor Surat, Hal, Salam Pembuka, Isi (Jadwal/Lokasi/Biaya), Penutup, dan Tanda Tangan Kepala Sekolah.<br>
            <strong>Tips Prompt AI:</strong> Instruksikan AI membuat bahasa yang tegas namun tetap sopan, serta sertakan format potongan konfirmasi di bagian bawah surat.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Tata Tertib</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Kontrak sosial yang mengikat warga kelas/sekolah untuk menciptakan iklim belajar yang aman dan disiplin.<br>
            <strong>Komponen Utama:</strong> Hak siswa, Kewajiban siswa, Larangan keras, dan Mekanisme sanksi/poin pelanggaran.<br>
            <strong>Tips Prompt AI:</strong> Minta AI menggunakan pendekatan disiplin positif (bahasa apresiatif), bukan sekadar ancaman hukuman.
          </div>
        </li>
      </ul>
    </section>

    <!-- 5. KATEGORI BAHAN & MEDIA -->
    <section class="card">
      <h2>5. Kategori: BAHAN & MEDIA (Pengayaan Visual, Audio & Teks)</h2>
      <p class="muted" style="margin-bottom: 16px; font-size: 13px;">Kategori produksi konten kreatif. Berfungsi memecah kebosanan teori teks buku paket dengan pendekatan multimedia dan literasi yang menarik.</p>
      
      <ul class="help-list" style="margin-bottom: 0;">
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Bahan Bacaan</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Suplemen literasi untuk apersepsi atau pendalaman materi bagi siswa.<br>
            <strong>Komponen Utama:</strong> Judul menarik, teks naratif/informatif, glosarium (kosakata sulit), dan pertanyaan reflektif di akhir.<br>
            <strong>Tips Prompt AI:</strong> Instruksikan gaya penulisan storytelling atau diksi Gen-Z jika mengajar siswa SMP/SMA.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Skenario Video</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Cetak biru produksi konten audio-visual agar alur gambar dan suara sinkron saat proses shooting/editing.<br>
            <strong>Komponen Utama:</strong> Tabel Scene, Visual (Deskripsi Video), Audio (Teks Voice Over / Musik), dan Durasi per scene.<br>
            <strong>Tips Prompt AI:</strong> Minta format Two-Column Script (Visual di kiri, Audio di kanan) khusus untuk format Reels/Shorts (Vertical 9:16).
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Naskah Podcast</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Skrip rekaman suara untuk penugasan listening atau materi pengayaan berbasis auditory.<br>
            <strong>Komponen Utama:</strong> Bumper in/out, pengenalan host, naskah wawancara/monolog bergaya kasual, dan efek suara (SFX).<br>
            <strong>Tips Prompt AI:</strong> Tambahkan karakter pembicara (misal: Host energik, Narasumber ahli sejarah) agar AI menyesuaikan diksi dialognya.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Slide Presentasi</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Kerangka informasi padat untuk ditayangkan, mencegah presentasi berubah menjadi dinding teks (wall of text).<br>
            <strong>Komponen Utama:</strong> Slide Judul, Hook/Apersepsi, Poin Materi Inti, Infografis/Chart (Saran visual), Kesimpulan, dan Kuis interaktif.<br>
            <strong>Tips Prompt AI:</strong> Beri batasan ketat (misal: "Maksimal 6 slide, setiap slide maksimal 3 poin bullet, tanpa kalimat panjang").
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Ide Games</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Desain aktivitas kinestetik atau kompetisi ringan untuk meningkatkan engagement siswa.<br>
            <strong>Komponen Utama:</strong> Nama permainan, alat/bahan yang disiapkan, aturan main, hukuman edukatif, dan makna filosofis permainan.<br>
            <strong>Tips Prompt AI:</strong> Sebutkan batasan ruang (misal: "Hanya bisa dimainkan sambil duduk di dalam kelas tanpa properti").
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Flashcard</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Media drill & practice memori jangka pendek untuk mengingat konsep, rumus, atau kosakata.<br>
            <strong>Komponen Utama:</strong> Sisi Depan (Gambar/Soal singkat), Sisi Belakang (Jawaban ringkas/Definisi).<br>
            <strong>Tips Prompt AI:</strong> Minta AI mengurutkan 20 konsep dari yang paling dasar hingga paling kompleks.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Poster Edukasi</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Kampanye visual satu lembar untuk kampanye kebersihan, tata tertib, atau ringkasan rumus.<br>
            <strong>Komponen Utama:</strong> Headline utama (catchy), Poin informasi singkat pendukung, dan Ide ilustrasi grafis.<br>
            <strong>Tips Prompt AI:</strong> Minta AI fokus memproduksi frasa pendek bergaya copywriting persuasif, bukan kalimat deskriptif.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Teks Pidato</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Naskah komunikasi massa untuk upacara, peringatan hari besar, atau lomba.<br>
            <strong>Komponen Utama:</strong> Salam pembuka (protokoler), mukadimah, isi pesan, himbauan bertindak (call to action), dan penutup.<br>
            <strong>Tips Prompt AI:</strong> Tentukan durasi baca (misal: pidato 3 menit) dan target audiens (siswa SD vs guru) agar nada bahasanya pas.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Teks Puisi</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Karya sastra berirama untuk pembelajaran Bahasa Indonesia, peringatan hari besar, atau penanaman karakter.<br>
            <strong>Komponen Utama:</strong> Judul, susunan bait rata kiri yang ritmis, citraan, majas, dan amanat tersirat.<br>
            <strong>Tips Prompt AI:</strong> Sebutkan jumlah bait dan suasana puisi (haru, semangat, atau ceria) agar diksinya pas untuk usia siswa.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Cerita Pendek</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Bacaan fiksi edukatif untuk menanamkan nilai karakter tanpa menggurui.<br>
            <strong>Komponen Utama:</strong> Tokoh yang hidup, latar akrab dengan siswa, konflik wajar, dialog natural, dan penyelesaian berkesan.<br>
            <strong>Tips Prompt AI:</strong> Masukkan pesan moral spesifik (misal: kejujuran atau antikekerasan) agar AI menyisipkannya lewat tindakan tokoh.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Skenario Roleplay</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Naskah bermain peran singkat di depan kelas untuk melatih empati, komunikasi, dan pemecahan masalah.<br>
            <strong>Komponen Utama:</strong> Daftar tokoh & watak, latar sederhana, naskah dialog disertai petunjuk ekspresi, dan pertanyaan refleksi kelas.<br>
            <strong>Tips Prompt AI:</strong> Tentukan jumlah pemeran sesuai anggota kelompok siswa agar setiap anak mendapat porsi dialog seimbang.
          </div>
        </li>
      </ul>
    </section>

    <!-- 6. KATEGORI REFLEKSI -->
    <section class="card">
      <h2>6. Kategori: REFLEKSI & PENGEMBANGAN (Peningkatan Mutu Berkelanjutan)</h2>
      <p class="muted" style="margin-bottom: 16px; font-size: 13px;">Kategori untuk profesionalisme guru, pelaporan administrasi kelembagaan, dan pemenuhan dokumen kenaikan pangkat.</p>
      
      <ul class="help-list" style="margin-bottom: 0;">
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Refleksi Pembelajaran</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Jurnal evaluasi mandiri guru pasca-mengajar untuk mendeteksi celah kegagalan instruksional.<br>
            <strong>Komponen Utama:</strong> Hal yang sudah berjalan baik, hal yang masih menjadi kendala, respons siswa, dan rencana perbaikan.<br>
            <strong>Tips Prompt AI:</strong> Masukkan keluhan mentah Anda (misal: "Siswa banyak yang tidur saat materi ini"), lalu minta AI mengubahnya menjadi bahasa refleksi akademis.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Jurnal Evaluasi</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Rekapitulasi progresivitas hasil belajar kelas selama satu bulan atau akhir semester.<br>
            <strong>Komponen Utama:</strong> Periode evaluasi, metrik ketercapaian nilai rata-rata, analisis penyebab ketidaktuntasan, dan rekomendasi strategis.<br>
            <strong>Tips Prompt AI:</strong> Minta AI membuat format analisis SWOT (Kekuatan, Kelemahan, Peluang, Ancaman) terhadap metode mengajar Anda.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Catatan Tindak Lanjut</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Dokumen janji komitmen perbaikan mutu sebagai respons dari hasil Supervisi Kepala Sekolah.<br>
            <strong>Komponen Utama:</strong> Area perbaikan, langkah aksi nyata (SMART), target waktu penyelesaian, dan pihak yang dilibatkan.<br>
            <strong>Tips Prompt AI:</strong> Perintahkan AI menyusun langkah-langkah yang rasional dan terjangkau (actionable), bukan solusi teoretis muluk.
          </div>
        </li>
        <li style="margin-bottom: 16px;">
          <strong style="font-size: 14px; color: var(--primary);">Laporan Pengembangan</strong>
          <div style="margin-top: 4px; font-size: 13px; line-height: 1.6; color: var(--text);">
            <strong>Fungsi & Kegunaan:</strong> Laporan portofolio sah untuk pengajuan angka kredit setelah mengikuti KKG/MGMP/Diklat.<br>
            <strong>Komponen Utama:</strong> Latar belakang, nama kegiatan, waktu pelaksanaan, ringkasan materi yang diperoleh, dan dampak terhadap kinerja di kelas.<br>
            <strong>Tips Prompt AI:</strong> Masukkan poin-poin materi diklat secara acak, lalu minta AI menstrukturnya menjadi laporan deskriptif 3-4 paragraf yang profesional.
          </div>
        </li>
      </ul>
    </section>

  </div>`;
}



/* ==========================================================================
 * KELOMPOK PENANGANAN EVENT & INISIALISASI (F57 - F62)
 * Deskripsi: Pengendali utama (*Event Listener*) saat tombol diklik, 
 *            formulir dikirim, ketikan diinput, serta fungsi muat awal.
 * ========================================================================== */
async function onClick(event) {
  const target = event.target.closest('[data-action]');
  if (!target || state.busy) return;
  const data = target.dataset;
  
  switch (data.action) {
    case 'toggle-password':
      const pwdInput = target.parentElement.querySelector('input[name="password"]');
      if (pwdInput) {
        const isHidden = pwdInput.type === 'password';
        pwdInput.type = isHidden ? 'text' : 'password';
        
        const iconEye = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none;"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
        const iconEyeOff = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none;"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
        
        target.innerHTML = isHidden ? iconEyeOff : iconEye;
      }
      return;
    case 'forgot-password': return resetPasswordHandler();
    case 'show-profile-popup': return showProfilePopup();
    case 'generator': return renderGenerator(data.type);
    case 'logout': return logout();
    case 'navigate': return navigate(data.route, data.category);
    case 'theme': return toggleTheme();
    case 'toggle-menu':
      if (document.body.classList.contains('menu-open')) {
        history.back(); 
      } else {
        history.pushState({ menu: 'open' }, ''); 
        document.body.classList.add('menu-open'); 
      }
      return;
    case 'close-menu': 
      if (document.body.classList.contains('menu-open')) {
         history.back(); 
      }
      return;
    case 'open-document': return openDocument(data.id);
    case 'export': return exportDocument(data.format);
    case 'copy': return copyDocument();
    case 'refine-selected': return refineSelectedText();
    case 'favorite-document': return mutateDocument('favoriteDocument', data.id, data.value === 'true');
    case 'trash-document': return mutateDocument('trashDocument', data.id, data.value === 'true');
	
	case 'delete-selected-trash': return deleteSelectedTrash();
	
    case 'refresh-documents': return navigate(state.route);
    case 'page': state.filters.page = Number(data.page); renderDocumentResults(); return;
    case 'edit-user': return editUser(data.id);
    case 'delete-user': return deleteUser(data.id);
    case 'new-user': return renderUsers();
    case 'test-provider': return testProvider(data.id);
	
	case 'edit-prompt': {
      const docMeta = state.editor?.doc;
      if (!docMeta || !docMeta.type) return;
      state.editPromptValues = docMeta.formInputs || {
        subject: docMeta.subject || '',
        level_select: docMeta.level || '',
        duration: docMeta.duration || ''
      };
      return renderGenerator(docMeta.type);
    }
	
     case 'use-as-reference': 
      const rawText = document.querySelector('#editor-text').value;
      const docMetaRef = state.editor?.doc || {};
      const docTitleInput = document.querySelector('input[name="title"]')?.value || docMetaRef.title || '';
      state.tempReference = rawText;
      
      const cleanVal = (val) => val ? val.replace(/^\**|\**$/g, '').trim() : '';

      // 1. Deteksi Mata Pelajaran (fallback ke metadata dokumen ujian/LKPD)
      const matchSubject = rawText.match(/(?:Mata Pelajaran|Mapel)\s*\**\s*:\s*\**\s*([^\n\*]+)/i);
      state.tempSubject = (matchSubject ? cleanVal(matchSubject[1]) : '') || docMetaRef.subject || '';

      // 2. Deteksi Kelas / Fase (fallback ke metadata dokumen ujian/LKPD)
      const matchLevel = rawText.match(/(?:Fase\s*\/\s*Kelas|Kelas\s*\/\s*Fase|Kelas|Fase)[^\:\n]*:\s*\**\s*([^\n\*]+)/i);
      state.tempLevel = (matchLevel ? cleanVal(matchLevel[1]) : '') || docMetaRef.level || '';

      // 3. Deteksi Topik / Materi / Bab / Tema (Prioritas isi teks -> fallback ke Judul Dokumen)
      const matchTopic = rawText.match(/(?:Topik|Materi(?: Pokok| Pembelajaran)?|Bab\s*\/\s*Tema|Tema\s*\/\s*Topik|Bab|Tema|Submateri)\s*\**\s*:\s*\**\s*([^\n\*]+)/i);
      let extractedTopic = matchTopic ? cleanVal(matchTopic[1]) : '';
      if (!extractedTopic && docTitleInput.includes(' - ')) {
        extractedTopic = docTitleInput.split(' - ').slice(1).join(' - ').trim();
      }
      state.tempTopic = extractedTopic;

      // 4. Deteksi Alokasi Waktu (fallback ke metadata dokumen ujian/LKPD)
      const matchDuration = rawText.match(/(?:Alokasi Waktu|Waktu|Durasi)\s*\**\s*:\s*\**\s*([^\n\*]+)/i);
      state.tempDuration = (matchDuration ? cleanVal(matchDuration[1]) : '') || docMetaRef.duration || '';

      // 5. Deteksi Tahun Ajaran / Tahun Penyusunan
      const matchYear = rawText.match(/(?:Tahun Ajaran|Tahun Pelajaran|Tahun Penyusunan|Tahun)\s*\**\s*:\s*\**\s*([^\n\*]+)/i);
      state.tempYear = matchYear ? cleanVal(matchYear[1]) : '';

      // 6. Deteksi Semester (Ganjil / Genap)
      const matchSem = rawText.match(/Semester\s*\**\s*:\s*\**\s*([^\n\*]+)/i);
      if (matchSem) {
        const semStr = matchSem[1].toLowerCase();
        if (semStr.includes('ganjil') || /\bi\b|1|satu/.test(semStr)) state.tempSemester = 'Ganjil';
        else if (semStr.includes('genap') || /\bii\b|2|dua/.test(semStr)) state.tempSemester = 'Genap';
      } else {
        state.tempSemester = '';
      }

      // 7. Deteksi Kurikulum
      if (/kurikulum merdeka/i.test(rawText)) state.tempCurriculum = 'Kurikulum Merdeka';
      else if (/kurikulum 2013|k-?13/i.test(rawText)) state.tempCurriculum = 'Kurikulum 2013';
      else state.tempCurriculum = '';

      // 8. Deteksi Jumlah Soal (jika ada di dokumen sumber)
      const matchSoal = rawText.match(/Jumlah Soal\s*\**\s*:\s*\**\s*(\d+)/i) || rawText.match(/(\d+)\s*(?:butir\s*)?soal/i);
      state.tempJumlahSoal = matchSoal ? matchSoal[1] : '';

      showToast('Konteks dokumen (Mapel, Kelas, Materi, dan Rujukan) berhasil dideteksi ke memori AI.');
      return navigate('dashboard');
    default: return;
  }
}
function onSubmit(event) {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  if (state.busy) return;
  
  const handlers = {login, register, generate, 'save-document': saveDocument, profile: saveProfile, user: saveUser, provider: saveProvider, settings: saveSettings};
  
  const handler = handlers[form.dataset.form];
  if (handler) handler(form);
}

function onInput(event) {
  const target = event.target;
  
if (target.closest('[data-form="save-document"]')) {
    state.dirty = true;
    $('#editor-status').textContent = 'Perubahan belum disimpan';
    updateEditorStats();
  }
  if (target.id === 'type-search') {
    const query = target.value.toLowerCase();
    document.querySelectorAll('#type-grid [data-search]').forEach(card => { card.hidden = !card.dataset.search.includes(query); });
  }
  if (target.id === 'doc-search') {
    state.filters.query = target.value;
    state.filters.page = 1;
    renderDocumentResults();
  }
  
  // --- TAMBAHAN: OTOMATIS FORMAT RIBUAN SAAT MENGETIK BONUS ---
  if (target.name === 'bonusAmount') {
    let rawValue = target.value.replace(/\D/g, ''); // Hapus huruf/simbol selain angka
    if (rawValue) {
      target.value = Number(rawValue).toLocaleString('id-ID'); // Format ke ribuan Indonesia
    } else {
      target.value = '';
    }
  }
}

function onChange(event) {
  // Tambahan fitur Pilih Semua di menu Sampah
  if (event.target.id === 'check-all-trash') {
    const isChecked = event.target.checked;
    document.querySelectorAll('.trash-checkbox').forEach(cb => {
        cb.checked = isChecked;
    });
    return;
  }
  
// Penanganan dropdown Fase/Kelas & sinkronisasi kesulitan PAUD/TK
  if (event.target.name === 'level_select') {
    const customContainer = document.getElementById('custom-level-container');
    const customInput = document.querySelector('input[name="level_custom"]');
    if (event.target.value === 'Lainnya / Umum') {
      if (customContainer) customContainer.style.display = 'block';
      if (customInput) customInput.required = true;
    } else {
      if (customContainer) customContainer.style.display = 'none';
      if (customInput) {
          customInput.required = false;
          customInput.value = '';
      }
    }
    syncDifficultyForLevel(event.target.value);
    return;
  }
  
  // Penanganan dropdown Model AI di Panel Admin
  if (event.target.name === 'model_select') {
    const form = event.target.closest('form');
    const customContainer = form.querySelector('.custom-model-container');
    const customInput = form.querySelector('input[name="model_custom"]');
    if (event.target.value === 'Lainnya') {
      if (customContainer) customContainer.style.display = 'block';
      if (customInput) customInput.required = true;
    } else {
      if (customContainer) customContainer.style.display = 'none';
      if (customInput) {
          customInput.required = false;
          customInput.value = '';
      }
    }
    return;
  }
  
  // Penanganan Filter di Riwayat/Sampah
  if (event.target.id === 'doc-type') state.filters.type = event.target.value;
  else if (event.target.id === 'doc-provider') state.filters.provider = event.target.value;
  else return;
  
  state.filters.page = 1;
  renderDocumentResults();
}

function toggleTheme() {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  localStorage.setItem(CONFIG.THEME_KEY, dark ? 'dark' : 'light');
}

async function init() {
  document.documentElement.dataset.theme = localStorage.getItem(CONFIG.THEME_KEY) || 'light';
  
  document.addEventListener('selectionchange', () => {
    const editorArea = document.getElementById('editor-text');
    const refineBtn = document.getElementById('btn-refine-ai');
    
    if (editorArea && refineBtn) {
      if (editorArea.selectionStart !== editorArea.selectionEnd) {
        refineBtn.style.display = 'flex';
      } else {
        refineBtn.style.display = 'none';
      }
    }
  });

  window.addEventListener('popstate', (event) => {
    if (document.body.classList.contains('menu-open')) {
      document.body.classList.remove('menu-open');
      return;
    }
    if (typeof Swal !== 'undefined' && Swal.isVisible()) {
      Swal.close();
      return;
    }
    
    const s = event.state;
    if (s) {
      if (s.action === 'generator') {
        renderGenerator(s.type, true);
      } 
      else if (s.action === 'editor') {
        openDocument(s.id, true);
      } 
      else if (s.action === 'navigate') {
        if (s.route === 'category' && s.category) {
          navigate('category', s.category, true);
        } else {
          navigate(s.route, '', true);
        }
      }
    } else if (state.token) {
      navigate('dashboard', '', true);
    }
  });

  document.addEventListener('click', onClick);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') document.body.classList.remove('menu-open'); });
  window.addEventListener('beforeunload', event => {
    if (!state.dirty) return;
    event.preventDefault(); event.returnValue = '';
  });

  // Jika belum login / sudah logout, langsung tampilkan halaman login
  if (!state.token) {
    renderLogin();
    return;
  }

  // Jika ada cache sesi, langsung masuk ke Dashboard tanpa layar login & tanpa loading
  let bootedFromCache = false;
  try {
    const rawCache = localStorage.getItem(CONFIG.CACHE_KEY);
    if (rawCache) {
      const cached = JSON.parse(rawCache);
      if (cached && cached.user && cached.catalog) {
        Object.assign(state, cached);
        renderShell();
        history.replaceState({ action: 'navigate', route: 'dashboard' }, '');
        renderDashboard();
        bootedFromCache = true;
      }
    }
  } catch (_) {}

  // Verifikasi sesi Firebase & sinkronkan data terbaru secara diam-diam di latar belakang
  await auth.authStateReady();
  if (!auth.currentUser) {
    clearSession();
    renderLogin();
    return;
  }

  try {
    const freshData = await api('boot');
    applyBoot(freshData);
    if (!bootedFromCache) {
      renderShell();
      history.replaceState({ action: 'navigate', route: 'dashboard' }, '');
      renderDashboard();
    } else if (state.route === 'dashboard') {
      renderDashboard();
    }
  } catch (error) {
    if (!bootedFromCache) {
      clearSession();
      renderLogin();
    }
  }
}


async function resetPasswordHandler() {
  const { value: email } = await Swal.fire({
    title: 'Reset Kata Sandi',
    text: 'Masukkan alamat email Anda untuk menerima tautan pemulihan.',
    input: 'email',
    inputPlaceholder: 'nama@sekolah.sch.id',
    showCancelButton: true,
    confirmButtonText: 'Kirim Tautan',
    cancelButtonText: 'Batal'
  });

  if (email) {
    await run(async () => {
      await api('resetPassword', { email: email.trim().toLowerCase() });
      Swal.fire('Terkirim!', 'Tautan reset sandi telah dikirim. Silakan cek kotak masuk atau folder spam email Anda.', 'success');
    }, 'Mengirim email pemulihan...');
  }
}


function showProfilePopup() {
  const user = state.user;
  const roleText = user.role === 'admin' ? 'Administrator' : 'Guru';
  
  // Mencegah HP keluar dari aplikasi saat tombol 'back' ditekan
  history.pushState({ popup: 'profile' }, '');
  const closeOnBack = () => Swal.close();
  window.addEventListener('popstate', closeOnBack);
  
  Swal.fire({
    title: false,
    html: `
      <style>
        /* Memperbaiki bentrok CSS global agar tombol X menjadi kecil dan proporsional */
        .swal2-close {
          min-height: auto !important;
          width: 32px !important;
          height: 32px !important;
          padding: 0 !important;
          border: none !important;
          border-radius: 50% !important;
          background: transparent !important;
          color: #94a3b8 !important;
          font-size: 24px !important;
          line-height: 1 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          margin: 10px 10px 0 0 !important;
        }
        .swal2-close:hover {
          background: #f1f5f9 !important;
          color: #1e293b !important;
        }
      </style>
      <div style="display: flex; flex-direction: column; align-items: center; padding: 10px 0;">
        <div style="transform: scale(1.6); margin-bottom: 28px; pointer-events: none;">
          ${renderRoleAvatar(user.role)}
        </div>
        <h3 style="margin: 0 0 6px 0; font-size: 1.3rem; font-weight: 800; color: #1e293b;">${escapeHTML(user.name)}</h3>
        <div style="font-size: 0.9rem; color: #64748b; margin-bottom: 16px;">${escapeHTML(user.email)}</div>
        
        <span style="background: ${user.role === 'admin' ? '#e0e7ff' : '#f3f4f6'}; color: ${user.role === 'admin' ? '#4f46e5' : '#4b5563'}; padding: 4px 16px; border-radius: 99px; font-size: 0.75rem; font-weight: bold; letter-spacing: 0.5px; text-transform: uppercase;">
          ${roleText}
        </span>
        
        <div style="width: 100%; height: 1px; background: #e2e8f0; margin: 24px 0 20px 0;"></div>
        
        <button type="button" class="btn btn-outline full" onclick="Swal.close(); setTimeout(() => document.querySelector('[data-action=\\'navigate\\'][data-route=\\'profile\\']').click(), 150);" style="justify-content: center; font-size: 0.9rem; padding: 12px;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
          Pengaturan Profil
        </button>
      </div>
    `,
    showConfirmButton: false,
    showCloseButton: true,
    width: '320px',
    padding: '10px 20px 20px',
    customClass: {
      popup: 'modern-popup'
    },
    willClose: () => {
      // Hapus event listener saat popup ditutup
      window.removeEventListener('popstate', closeOnBack);
      
      // Jika popup ditutup manual (klik X atau luar area), sesuaikan kembali history-nya
      if (history.state && history.state.popup === 'profile') {
        history.back();
      }
    }
  });
}

init();


// Fungsi Popup Tutorial Pembuatan Gambar via Flow AI
window.triggerAIImage = async function() {
  const textarea = document.getElementById('editor-text');
  if (!textarea || textarea.disabled) return;

  // Sembunyikan tombol "Perbaiki Teks AI" agar tidak menutupi popup
  const refineBtn = document.getElementById('btn-refine-ai');
  if (refineBtn) {
    refineBtn.style.display = 'none';
  }

  // 1. Ambil teks yang disorot oleh guru di editor
  const startPos = textarea.selectionStart;
  const endPos = textarea.selectionEnd;
  let selectedText = textarea.value.substring(startPos, endPos)
    .replace(/^[\*\(\[\s]+|[\*\)\]\s]+$/g, '')
    .replace(/^Ilustrasi\s*:\s*/i, '')
    .trim();

  // Jika guru lupa menyorot teks, berikan contoh default
  if (!selectedText) {
    selectedText = "A circle divided into two equal halves, simple 2d vector";
  }

  // PERBAIKAN: Mencegah HP keluar dari aplikasi saat tombol 'back' ditekan
  history.pushState({ popup: 'flowTutorial' }, '');
  const closeOnBack = () => Swal.close();
  window.addEventListener('popstate', closeOnBack);

  // 2. Tampilkan Popup Modern & Tutorial
  await Swal.fire({
    title: 'Buat Ilustrasi Gambar 🎨',
    html: `
      <div style="text-align: left;">
        <p style="font-size: 14px; color: #64748b; margin-bottom: 16px; line-height: 1.5;">
          Untuk hasil gambar yang lebih maksimal, tanpa batas limit, dan bebas error, silakan buat ilustrasi Anda menggunakan platform <b>Flow</b>, lalu sisipkan ke dokumen secara manual.
        </p>

        <!-- KOTAK PROMPT & TOMBOL SALIN -->
        <div style="background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 16px; margin-bottom: 20px; position: relative;">
          <div style="font-size: 12px; font-weight: 800; color: #475569; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px;">Teks Instruksi (Prompt):</div>
          
          <div id="prompt-to-copy" style="font-family: ui-monospace, monospace; font-size: 13px; color: #1e293b; word-break: break-word; line-height: 1.5; margin-bottom: 12px; background: #fff; padding: 10px; border: 1px solid #e2e8f0; border-radius: 8px;">${selectedText}</div>
          
          <button onclick="navigator.clipboard.writeText(document.getElementById('prompt-to-copy').innerText); const btn = this; const oldText = btn.innerHTML; btn.innerHTML = '✅ Tersalin!'; setTimeout(() => btn.innerHTML = oldText, 2000);" style="padding: 8px 14px; font-size: 12px; font-weight: 700; background: #e0e7ff; color: #4f46e5; border: none; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: background 0.2s;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
            Salin Teks
          </button>
        </div>

        <!-- KOTAK TUTORIAL / LANGKAH-LANGKAH -->
        <div style="font-size: 13.5px; color: #334155; line-height: 1.6; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <div style="font-weight: 800; margin-bottom: 10px; color: #0f172a; display: flex; align-items: center; gap: 6px;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            Panduan Langkah:
          </div>
          <ol style="margin-top: 0; margin-bottom: 0; padding-left: 22px; color: #475569;">
            <li style="margin-bottom: 8px;">Klik tombol <b>Salin Teks</b> di atas.</li>
            <li style="margin-bottom: 8px;">Klik tombol <b>Buka Flow</b> di bawah.</li>
            <li style="margin-bottom: 8px;">Tempel teks tadi di website Flow, lalu buat dan <b>Unduh Gambarnya</b>.</li>
            <li style="margin-bottom: 8px;">Kembali ke EduPlan AI, pastikan Anda mengklik <b>Unduh Word</b>.</li>
            <li>Buka file Word tersebut, masuk ke menu <i>Insert > Pictures</i> untuk memasukkan gambar.</li>
          </ol>
        </div>
      </div>
    `,
    showCancelButton: true,
    confirmButtonColor: '#10b981',
    cancelButtonColor: '#94a3b8',
    confirmButtonText: 'Buka Flow <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline; vertical-align:text-bottom; margin-left:4px;"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>',
    cancelButtonText: 'Tutup',
    width: '520px',
    customClass: {
      popup: 'modern-popup',
      confirmButton: 'btn-primary'
    },
    willClose: () => {
      // PERBAIKAN: Hapus event listener saat popup ditutup (baik manual atau lewat back)
      window.removeEventListener('popstate', closeOnBack);
      
      // Jika popup ditutup manual (klik Tutup atau klik area luar popup), sesuaikan kembali riwayatnya
      if (history.state && history.state.popup === 'flowTutorial') {
        history.back();
      }
    }
  }).then((result) => {
    if (result.isConfirmed) {
      // 3. Mengarahkan pengguna ke web Flow saat tombol diklik
      // Jangan lupa ganti URL di bawah ini dengan link aplikasi Flow yang sebenarnya
      window.open('https://flow.google.com', '_blank'); 
    }
  });
};

// Sinkronisasi Kotak Rincian Dinamis untuk Bentuk Soal "Campuran"
function syncCampuranBreakdownUI() {
  const bentukEl = document.querySelector('[name="bentuk_soal"]');
  const box = document.getElementById('campuranBreakdownBox');
  if (!bentukEl || !box) return;

  const isCampuran = bentukEl.value === 'Campuran';
  box.style.display = isCampuran ? 'block' : 'none';

  if (isCampuran) {
    const inputs = box.querySelectorAll('.campuran-count-input');
    let total = 0;
    inputs.forEach((inp) => {
      const val = parseInt(inp.value, 10);
      if (Number.isFinite(val) && val > 0) total += val;
    });

    const badge = document.getElementById('campuranTotalBadge');
    if (badge) badge.textContent = `Total: ${total} soal`;

   const jumlahEl = document.querySelector('[name="jumlah_soal"]');
    if (jumlahEl) jumlahEl.value = total > 0 ? total : '';
  }
}

document.addEventListener('change', (e) => {
  if (e.target && e.target.name === 'bentuk_soal') {
    syncCampuranBreakdownUI();
  }
});

document.addEventListener('input', (e) => {
  if (e.target && e.target.classList.contains('campuran-count-input')) {
    syncCampuranBreakdownUI();
  }
});


function formatArabicTextInHtml(html) {
  // Pisahkan tag HTML agar atribut/tag tidak ikut tersentuh regex
  return String(html || '').replace(/(<[^>]+>)|([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+(?:[\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF،؛؟ـ]*[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF])?)/g, (match, tag, arabic) => {
    if (tag) return tag;
    if (arabic) return `<span class="arabic-text" dir="rtl">${arabic}</span>`;
    return match;
  });
}

