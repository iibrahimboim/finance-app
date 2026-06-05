'use strict';

// ── DATA ─────────────────────────────────────────────────────
const STORE_TXS   = 'fin_txs_v2';
const STORE_USERS = 'fin_users_v2';
const STORE_ME    = 'fin_me_v2';

const CAT_ICONS = {
  Makanan:'🍜', Transport:'🚌', Belanja:'🛍️', Hiburan:'🎮',
  Kesehatan:'❤️', Gaji:'💼', Bisnis:'📈', Umum:'📌', Lainnya:'•'
};

let currentUser = null;
let transactions = [];
let filterType = 'all';

function loadUsers()  { try { return JSON.parse(localStorage.getItem(STORE_USERS) || '[]'); } catch { return []; } }
function saveUsers(u) { localStorage.setItem(STORE_USERS, JSON.stringify(u)); }
function loadTxs()    { try { return JSON.parse(localStorage.getItem(STORE_TXS) || '[]'); } catch { return []; } }
function saveTxs()    { localStorage.setItem(STORE_TXS, JSON.stringify(transactions)); }
function loadMe()     { try { return JSON.parse(localStorage.getItem(STORE_ME) || 'null'); } catch { return null; } }
function saveMe(u)    { localStorage.setItem(STORE_ME, JSON.stringify(u)); }
function clearMe()    { localStorage.removeItem(STORE_ME); }

// ── FORMAT ───────────────────────────────────────────────────
function fmtRp(n) {
  return 'Rp\u00A0' + Math.round(n).toLocaleString('id-ID');
}
function fmtDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' })
    + ' · ' + d.toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' });
}
function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

// ── SCREENS ──────────────────────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}
function showTab(tab) {
  document.querySelectorAll('.app-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  document.getElementById('nav-' + tab).classList.add('active');
}

// ── AUTH ─────────────────────────────────────────────────────
function switchAuthTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.form-wrap').forEach(f => f.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  document.getElementById('form-' + tab).classList.add('active');
  document.getElementById('alert-login').className = 'f-alert';
  document.getElementById('alert-reg').className   = 'f-alert';
}

function doLogin() {
  const email    = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-pass').value;
  const alertEl  = document.getElementById('alert-login');
  const btn      = document.getElementById('btn-login');
  alertEl.className = 'f-alert';

  if (!email || !password) {
    alertEl.textContent = 'Email dan password wajib diisi.';
    alertEl.className   = 'f-alert error'; return;
  }
  const users = loadUsers();
  const user  = users.find(u => u.email === email);
  if (!user || user.password !== btoa(password)) {
    alertEl.textContent = 'Email atau password salah.';
    alertEl.className   = 'f-alert error'; return;
  }
  btn.disabled = true; btn.textContent = 'Masuk...';
  saveMe(user);
  setTimeout(() => { btn.disabled = false; btn.textContent = 'Masuk'; initApp(user); }, 400);
}

function doRegister() {
  const name     = document.getElementById('reg-name').value.trim();
  const email    = document.getElementById('reg-email').value.trim().toLowerCase();
  const password = document.getElementById('reg-pass').value;
  const alertEl  = document.getElementById('alert-reg');
  const btn      = document.getElementById('btn-reg');
  alertEl.className = 'f-alert';

  if (!name || !email || !password) {
    alertEl.textContent = 'Semua field wajib diisi.';
    alertEl.className   = 'f-alert error'; return;
  }
  if (password.length < 6) {
    alertEl.textContent = 'Password minimal 6 karakter.';
    alertEl.className   = 'f-alert error'; return;
  }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk) {
    alertEl.textContent = 'Format email tidak valid.';
    alertEl.className   = 'f-alert error'; return;
  }
  const users = loadUsers();
  if (users.find(u => u.email === email)) {
    alertEl.textContent = 'Email sudah terdaftar.';
    alertEl.className   = 'f-alert error'; return;
  }
  const newUser = { id: Date.now(), name, email, password: btoa(password) };
  users.push(newUser);
  saveUsers(users);
  saveMe(newUser);
  alertEl.textContent = 'Akun berhasil dibuat!';
  alertEl.className   = 'f-alert success';
  btn.disabled = true; btn.textContent = 'Daftar...';
  setTimeout(() => { btn.disabled = false; btn.textContent = 'Daftar'; initApp(newUser); }, 600);
}

function doLogout() {
  if (!confirm('Yakin mau keluar?')) return;
  clearMe(); currentUser = null; transactions = [];
  document.getElementById('login-email').value = '';
  document.getElementById('login-pass').value  = '';
  switchAuthTab('login');
  showScreen('screen-login');
}

// ── INIT APP ─────────────────────────────────────────────────
function initApp(user) {
  currentUser = user;
  transactions = loadTxs().filter(t => t.userId === user.id);
  document.getElementById('user-name').textContent = user.name.split(' ')[0];
  showScreen('screen-app');
  showTab('home');
  renderAll();
}

// ── SUMMARY ──────────────────────────────────────────────────
function renderSummary() {
  const income  = transactions.filter(t => t.type === 'income').reduce((s,t) => s + t.amount, 0);
  const expense = transactions.filter(t => t.type === 'expense').reduce((s,t) => s + t.amount, 0);
  const bal     = income - expense;

  const balEl = document.getElementById('balance-val');
  balEl.textContent = fmtRp(Math.abs(bal));
  balEl.className   = 'balance-amount' + (bal < 0 ? ' negative' : '');
  document.getElementById('label-bal').textContent = bal < 0 ? 'Saldo (Minus)' : 'Saldo';
  document.getElementById('sum-income').textContent  = fmtRp(income);
  document.getElementById('sum-expense').textContent = fmtRp(expense);
}

// ── CHART ─────────────────────────────────────────────────────
function renderChart() {
  const cats = ['Makanan','Transport','Belanja','Hiburan','Kesehatan','Gaji','Bisnis','Umum','Lainnya'];
  const data  = {};
  cats.forEach(c => { data[c] = { income:0, expense:0 }; });
  transactions.forEach(t => { if (data[t.category]) data[t.category][t.type] += t.amount; });
  const active = cats.filter(c => data[c].income > 0 || data[c].expense > 0);
  const el = document.getElementById('cat-chart');
  if (!active.length) { el.innerHTML = '<div style="color:var(--b5);font-size:13px;padding:.5rem 0">Belum ada data.</div>'; return; }
  const maxVal = Math.max(...active.map(c => Math.max(data[c].income, data[c].expense)), 1);
  el.innerHTML = active.map(c => {
    const iH = Math.round((data[c].income / maxVal)  * 56);
    const eH = Math.round((data[c].expense / maxVal) * 56);
    return `<div class="bar-wrap">
      <div class="bars">
        <div class="bar inc" style="height:${Math.max(iH, data[c].income  > 0 ? 3 : 0)}px"></div>
        <div class="bar exp" style="height:${Math.max(eH, data[c].expense > 0 ? 3 : 0)}px"></div>
      </div>
      <div class="bar-lbl">${c.substring(0,5)}</div>
    </div>`;
  }).join('');
}

// ── LIST ─────────────────────────────────────────────────────
function setFilter(type, el) {
  filterType = type;
  document.querySelectorAll('.chip[data-filter]').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  renderList();
}
function applyCatFilter() { renderList(); }

function renderList() {
  const catF = document.getElementById('cat-filter').value;
  let txs = transactions;
  if (filterType !== 'all') txs = txs.filter(t => t.type === filterType);
  if (catF !== 'all') txs = txs.filter(t => t.category === catF);

  const el    = document.getElementById('tx-list');
  const cntEl = document.getElementById('tx-count');
  cntEl.textContent = txs.length ? txs.length + ' transaksi' : '';

  if (!txs.length) {
    el.innerHTML = `<div class="empty"><div class="empty-icon">📭</div>Belum ada transaksi${filterType!=='all'||catF!=='all'?' sesuai filter ini':' yang dicatat'}.</div>`;
    return;
  }
  el.innerHTML = txs.map(t => `
    <div class="tx-item">
      <div class="tx-icon ${t.type}">${CAT_ICONS[t.category] || '•'}</div>
      <div class="tx-info">
        <div class="tx-name">${esc(t.description)}</div>
        <div class="tx-meta">${fmtDate(t.date)}<span class="cat-tag ${t.type}">${t.category}</span></div>
      </div>
      <div class="tx-right">
        <div class="tx-amount ${t.type}">${t.type==='income'?'+':'−'}${fmtRp(t.amount)}</div>
        <button class="tx-del" onclick="deleteTx(${t.id})" aria-label="Hapus">🗑</button>
      </div>
    </div>
  `).join('');
}

// ── ADD ───────────────────────────────────────────────────────
function addTx(type) {
  const desc   = document.getElementById('inp-desc').value.trim();
  const amount = parseFloat(document.getElementById('inp-amount').value);
  const cat    = document.getElementById('inp-cat').value;
  const msgEl  = document.getElementById('form-msg');
  msgEl.textContent = '';

  if (!desc)               { msgEl.textContent = 'Deskripsi tidak boleh kosong.'; return; }
  if (!amount || amount<=0){ msgEl.textContent = 'Nominal harus lebih dari 0.'; return; }

  const tx = { id: Date.now(), userId: currentUser.id, type, description: desc.substring(0,100), amount, category: cat, date: Date.now() };
  transactions.unshift(tx);

  // Simpan ke semua transaksi
  const allTxs = loadTxs();
  allTxs.unshift(tx);
  localStorage.setItem(STORE_TXS, JSON.stringify(allTxs));

  document.getElementById('inp-desc').value   = '';
  document.getElementById('inp-amount').value = '';
  renderAll();

  // Feedback animasi tombol
  const btn = document.querySelector(type === 'income' ? '.btn-inc' : '.btn-exp');
  btn.textContent = type === 'income' ? '✓ Tersimpan!' : '✓ Tersimpan!';
  setTimeout(() => { btn.textContent = type === 'income' ? '+ Pemasukan' : '− Pengeluaran'; }, 1200);
}

// ── DELETE ────────────────────────────────────────────────────
function deleteTx(id) {
  if (!confirm('Hapus transaksi ini?')) return;
  transactions = transactions.filter(t => t.id !== id);
  const allTxs = loadTxs().filter(t => t.id !== id);
  localStorage.setItem(STORE_TXS, JSON.stringify(allTxs));
  renderAll();
}

// ── RENDER ALL ────────────────────────────────────────────────
function renderAll() { renderSummary(); renderChart(); renderList(); }

// ── KEYBOARD ─────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const loginActive = document.getElementById('form-login').classList.contains('active');
    const regActive   = document.getElementById('form-reg').classList.contains('active');
    if (document.getElementById('screen-login').classList.contains('active')) {
      if (loginActive) doLogin();
      else if (regActive) doRegister();
    }
  }
});

// ── BOOT ─────────────────────────────────────────────────────
(function boot() {
  const me = loadMe();
  if (me) {
    // Validasi user masih ada
    const users = loadUsers();
    const valid = users.find(u => u.id === me.id);
    if (valid) { initApp(valid); return; }
    clearMe();
  }
  switchAuthTab('login');
  showScreen('screen-login');
})();
