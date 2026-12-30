/* ═══════════════════════════════════════════════════════════
   app.js — Navigation, UI helpers, khởi tạo ứng dụng
   ✏️  Sửa file này khi thêm trang mới hoặc thay đổi navigation
═══════════════════════════════════════════════════════════ */

/* ══════════════════════════════════════════════════════════
   UI — Helpers dùng chung toàn app
══════════════════════════════════════════════════════════ */
const UI = {
  showLoading(text = 'Đang xử lý...') {
    const el = document.getElementById('loading-overlay');
    document.getElementById('loading-text').textContent = text;
    el.classList.add('show');
  },
  hideLoading() {
    document.getElementById('loading-overlay').classList.remove('show');
  },
  setSyncBadge(type, text) {
    const el = document.getElementById('sync-status');
    if (!el) return;
    el.className = 'sync-badge sync-' + type;
    el.textContent = text;
  },
  toast(msg, type = 'success') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className   = `toast ${type} show`;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 3200);
  },
};

/* ══════════════════════════════════════════════════════════
   NAVIGATION
══════════════════════════════════════════════════════════ */

/**
 * Chuyển sang trang tĩnh (dashboard, alerts, catalog)
 */
function gotoPage(pageId, title, section) {
  _activatePage(pageId);
  _setTopbar(title, section);
  if (pageId === 'catalog')   renderCatalogs();
  if (pageId === 'dashboard') updateDashStats();
}

/**
 * Chuyển sang trang dải IP
 */
function gotoRange(range) {
  STATE.currentRange  = range;
  STATE.currentFilter = 'all';
  STATE.currentSearch = '';

  // Reset filter bar
  document.querySelectorAll('.fbtn').forEach((b, i) => b.classList.toggle('active', i === 0));
  const fs = document.getElementById('range-search');
  if (fs) fs.value = '';

  // Header gradient
  const grad = CONFIG.RANGE_GRADIENT[range] || CONFIG.RANGE_GRADIENT['113.191.41'];
  const hdr  = document.getElementById('range-header');
  hdr.style.background = grad;
  hdr.innerHTML = `
    <div class="rh-icon">🌐</div>
    <div class="rh-info">
      <h2>${range}.x /24</h2>
      <p>Toàn bộ 256 địa chỉ IP — /24</p>
    </div>
    <div class="rh-meta">
      <div class="rh-range">${range}.0/24</div>
      <div class="rh-count">256 địa chỉ</div>
    </div>`;

  document.getElementById('range-title').textContent = `📋 Danh sách IP — ${range}.x/24`;

  _activatePage('range');
  _setTopbar(range + '.x /24', 'IP Public');
  renderTable();
}

function _activatePage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + id)?.classList.add('active');
}

function _setTopbar(title, section) {
  document.getElementById('page-title').textContent = title;
  document.getElementById('breadcrumb').innerHTML = section
    ? `${section} › <span>${title}</span>`
    : `<span>${title}</span>`;
}

function _setNavActive(el) {
  document.querySelectorAll('.nav-item, .nav-sub').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');
}

/* ══════════════════════════════════════════════════════════
   FILTER & SEARCH
══════════════════════════════════════════════════════════ */
function doFilter(filter, btn) {
  STATE.currentFilter = filter;
  document.querySelectorAll('.fbtn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderTable();
}

function doSearch(val) {
  STATE.currentSearch = val;
  renderTable();
}

/* ══════════════════════════════════════════════════════════
   KHỞI TẠO
══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {

  /* ── 1. Build sidebar IP list từ CONFIG ── */
  const navList = document.getElementById('nav-ip-list');
  CONFIG.IP_RANGES.forEach(({ range }) => {
    const el = document.createElement('div');
    el.className = 'nav-sub';
    el.innerHTML = `<span class="ip-pill">${range}.x /24</span><span class="ip-cnt">256</span>`;
    el.addEventListener('click', () => {
      _setNavActive(el);
      gotoRange(range);
    });
    navList.appendChild(el);
  });

  /* ── 2. Build dashboard table rows ── */
  const dashTbody = document.getElementById('dash-tbody');
  if (dashTbody) {
    dashTbody.innerHTML = CONFIG.IP_RANGES.map(({ range, loc }) => {
      const k = range.replace(/\./g, '-');
      return `<tr>
        <td class="ip-addr">${range}.0/24</td>
        <td>${loc}</td>
        <td>256</td>
        <td id="sum-${k}">—</td>
        <td id="free-${k}">—</td>
        <td><span class="tag t-green">● Active</span></td>
      </tr>`;
    }).join('');
  }

  /* ── 3. Nav items (trang tĩnh) ── */
  document.querySelectorAll('.nav-item[data-page]').forEach(el => {
    el.addEventListener('click', () => {
      _setNavActive(el);
      const page    = el.dataset.page;
      const titles  = { dashboard: 'Dashboard', alerts: 'Cảnh báo & Sự cố', catalog: 'Danh mục hệ thống' };
      const sections = { dashboard: 'Tổng Quan', alerts: 'Tổng Quan', catalog: 'Thông Tin Chung' };
      gotoPage(page, titles[page], sections[page]);
    });
  });

  /* ── 4. Filter buttons ── */
  document.querySelectorAll('.fbtn').forEach(btn => {
    btn.addEventListener('click', () => doFilter(btn.dataset.filter, btn));
  });

  /* ── 5. Search trong dải ── */
  document.getElementById('range-search')?.addEventListener('input', e => doSearch(e.target.value));

  /* ── 6. Action buttons ── */
  document.getElementById('btn-reload-all')?.addEventListener('click',   () => loadAllData());
  document.getElementById('btn-reload-range')?.addEventListener('click', () => reloadRange(STATE.currentRange));
  document.getElementById('btn-save-range')?.addEventListener('click',   () => saveRange(STATE.currentRange));
  document.getElementById('btn-export-csv')?.addEventListener('click',   () => exportCSV());

  /* ── 7. Catalog add buttons ── */
  document.querySelectorAll('.btn-add[data-type]').forEach(btn => {
    btn.addEventListener('click', () => addCatalogItem(btn.dataset.type));
  });

  /* ── 8. Modal ── */
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
  document.getElementById('modal-save')?.addEventListener('click',   saveModal);
  document.getElementById('modal-overlay')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });

  /* ── 9. Load dữ liệu ── */
  loadAllData();
});