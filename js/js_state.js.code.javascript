/* ═══════════════════════════════════════════════════════════
   state.js — Quản lý dữ liệu trung tâm (Single Source of Truth)
   ✏️  Không cần sửa file này trong quá trình sử dụng bình thường
═══════════════════════════════════════════════════════════ */

const STATE = {
  /* Danh mục */
  catalog: { unit: [], nat: [], status: [] },

  /* Dữ liệu IP: { '113.191.41': { '0': rowObj, '1': rowObj, ... } } */
  ipData: {},

  /* Các dòng đã thay đổi chưa lưu: { '113.191.41': Set<octet_string> } */
  dirty: {},

  /* Navigation */
  currentRange:  null,
  currentFilter: 'all',
  currentSearch: '',

  /* UI */
  selectedColor: {
    unit:   CONFIG.COLORS[0],
    nat:    CONFIG.COLORS[0],
    status: CONFIG.COLORS[0],
  },
  modalColor: CONFIG.COLORS[0],

  /* Timer autosave */
  _autoTimer: null,
};

/* ── Helpers truy cập dữ liệu ─────────────────────────── */

/**
 * Lấy row của 1 IP, tạo mới nếu chưa có
 */
function getRow(range, octet) {
  if (!STATE.ipData[range]) STATE.ipData[range] = {};
  const key = String(octet);
  if (!STATE.ipData[range][key]) {
    const meta = CONFIG.IP_RANGES.find(r => r.range === range) || {};
    STATE.ipData[range][key] = {
      range,
      octet:   key,
      ip:      `${range}.${octet}`,
      local:   '',
      loc:     meta.loc || '',
      unit:    '',
      nat:     '',
      service: '',
      status:  'Chưa sử dụng',
      note:    '',
    };
  }
  return STATE.ipData[range][key];
}

/**
 * Đánh dấu 1 dòng là dirty (chưa lưu)
 */
function markDirty(range, octet) {
  if (!STATE.dirty[range]) STATE.dirty[range] = new Set();
  STATE.dirty[range].add(String(octet));
  document.getElementById('unsaved-badge')?.classList.add('show');
  _scheduleAutosave(range);
}

/**
 * Xóa dirty sau khi lưu thành công
 */
function clearDirty(range) {
  if (STATE.dirty[range]) STATE.dirty[range].clear();
  const anyDirty = Object.values(STATE.dirty).some(s => s.size > 0);
  if (!anyDirty) document.getElementById('unsaved-badge')?.classList.remove('show');
}

/**
 * Lên lịch autosave
 */
function _scheduleAutosave(range) {
  clearTimeout(STATE._autoTimer);
  STATE._autoTimer = setTimeout(() => {
    if (typeof saveRange === 'function') saveRange(range, true);
  }, CONFIG.AUTOSAVE_DELAY);
}

/* ── Helpers phân loại IP ─────────────────────────────── */
function isFree(nat)     { return !nat || nat === '' || nat === 'Chưa sử dụng'; }
function isReserved(nat) { return nat === 'Reserved'; }
function rowClass(nat) {
  if (isReserved(nat)) return 'row-reserved';
  if (!isFree(nat))    return 'row-used';
  return '';
}

/* ── Load dữ liệu từ API hoặc Demo ───────────────────── */
async function loadAllData() {
  UI.showLoading('Đang tải dữ liệu...');
  UI.setSyncBadge('loading', '⏳ Đang tải...');

  try {
    const data = await API.getAllData();
    _applyServerData(data);
    UI.setSyncBadge('ok', '✅ Đã đồng bộ ' + new Date().toLocaleTimeString('vi-VN'));
    UI.toast('✅ Tải dữ liệu thành công!', 'success');
  } catch (err) {
    if (err.message === 'NO_API') {
      _applyDemoData();
      UI.setSyncBadge('ok', '⚠️ Chế độ Demo — chưa kết nối Sheets');
      UI.toast('⚠️ Chạy chế độ Demo (offline)', 'warn');
    } else {
      UI.setSyncBadge('error', '❌ Lỗi kết nối');
      UI.toast('❌ ' + err.message, 'error');
      _applyDemoData();
    }
  } finally {
    UI.hideLoading();
    updateDashStats();
  }
}

function _applyServerData(data) {
  STATE.catalog.unit   = data.unit   || [];
  STATE.catalog.nat    = data.nat    || [];
  STATE.catalog.status = data.status || [];
  STATE.ipData = {};
  (data.ip || []).forEach(row => {
    const r = row.range, o = String(row.octet);
    if (!r || o === undefined) return;
    if (!STATE.ipData[r]) STATE.ipData[r] = {};
    STATE.ipData[r][o] = row;
  });
}

function _applyDemoData() {
  STATE.catalog.unit   = [...CONFIG.DEMO.unit];
  STATE.catalog.nat    = [...CONFIG.DEMO.nat];
  STATE.catalog.status = [...CONFIG.DEMO.status];
  STATE.ipData = {};
  // Seed IP mẫu
  Object.entries(CONFIG.DEMO.seedIP || {}).forEach(([range, rows]) => {
    STATE.ipData[range] = {};
    rows.forEach(r => {
      STATE.ipData[range][r.octet] = { range, ...r };
    });
  });
}

async function reloadRange(range) {
  UI.showLoading('Đang tải dải ' + range + '...');
  try {
    API.clearCache();
    const rows = await API.getIPRange(range);
    if (!STATE.ipData[range]) STATE.ipData[range] = {};
    rows.forEach(row => { STATE.ipData[range][String(row.octet)] = row; });
    if (typeof renderTable === 'function') renderTable();
    UI.toast('🔄 Đã tải lại ' + range + '.x', 'info');
  } catch (err) {
    UI.toast('❌ ' + err.message, 'error');
  } finally {
    UI.hideLoading();
  }
}

async function saveRange(range, isAuto = false) {
  const dirty = STATE.dirty[range];
  if (!dirty || dirty.size === 0) {
    if (!isAuto) UI.toast('Không có thay đổi nào cần lưu', 'warn');
    return;
  }
  const rows = Array.from(dirty).map(o => getRow(range, o));
  if (!isAuto) UI.showLoading(`Đang lưu ${rows.length} dòng...`);
  try {
    await API.saveBatch(range, rows);
    clearDirty(range);
    UI.setSyncBadge('ok', '✅ Đã lưu ' + new Date().toLocaleTimeString('vi-VN'));
    if (!isAuto) UI.toast(`✅ Đã lưu ${rows.length} IP lên Google Sheets`, 'success');
  } catch (err) {
    UI.setSyncBadge('error', '❌ Lỗi lưu');
    UI.toast('❌ Lỗi lưu: ' + err.message, 'error');
  } finally {
    if (!isAuto) UI.hideLoading();
  }
}

/* ── Dashboard stats ─────────────────────────────────── */
function updateDashStats() {
  let used = 0, reserved = 0;
  CONFIG.IP_RANGES.forEach(({ range }) => {
    for (let i = 0; i < 256; i++) {
      const nat = STATE.ipData[range]?.[String(i)]?.nat || '';
      if (isReserved(nat)) reserved++;
      else if (!isFree(nat)) used++;
    }
  });
  const eu = document.getElementById('dash-used');
  const er = document.getElementById('dash-reserved');
  if (eu) eu.textContent = used;
  if (er) er.textContent = reserved;

  // Cập nhật bảng dashboard
  CONFIG.IP_RANGES.forEach(({ range }) => {
    let u = 0, f = 0;
    for (let i = 0; i < 256; i++) {
      const nat = STATE.ipData[range]?.[String(i)]?.nat || '';
      if (isReserved(nat)) { /* skip */ }
      else if (!isFree(nat)) u++;
      else f++;
    }
    const k = range.replace(/\./g, '-');
    const se = document.getElementById('sum-'  + k);
    const fe = document.getElementById('free-' + k);
    if (se) se.textContent = u;
    if (fe) fe.innerHTML   = `<span style="color:#27ae60;font-weight:700">${f}</span>`;
  });
}