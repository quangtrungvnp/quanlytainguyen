/**
 * state.js — Quản lý dữ liệu & trạng thái toàn cục
 * ✏️  Sửa danh mục mặc định tại đây
 */

const STATE = {

  // ── Trang/dải đang xem ───────────────────────────────
  currentRange : null,   // cidr string, vd: '113.191.41'
  currentRangeIdx: null,
  filter       : 'all',
  search       : '',

  // ── Dữ liệu IP ───────────────────────────────────────
  // Cấu trúc: { cidr: { octet(0-255): { local, loc, unit, nat, service, status, note } } }
  data: {},

  // ── Các ô đã sửa chưa lưu ────────────────────────────
  // Cấu trúc: { cidr: Set<string(octet)> }
  dirty: {},

  // ── Danh mục hệ thống ─────────────────────────────────
  catalog: {
    unit: [
      { name: 'VNPT VAS',       color: '#2980d9', desc: '' },
      { name: 'TSC',            color: '#27ae60', desc: '' },
      { name: 'FINTECH',        color: '#e67e22', desc: '' },
      { name: 'GDS',            color: '#8e44ad', desc: '' },
      { name: 'VNPT Media',     color: '#e74c3c', desc: '' },
      { name: 'VNPT IT',        color: '#1abc9c', desc: '' },
      { name: 'Phòng Hạ tầng', color: '#95a5a6', desc: '' },
      { name: 'Phòng An ninh',  color: '#2c3e50', desc: '' },
    ],
    nat: [
      { name: 'Static NAT',      color: '#27ae60', desc: '' },
      { name: 'Source NAT',      color: '#2980d9', desc: '' },
      { name: 'Destination NAT', color: '#8e44ad', desc: '' },
      { name: 'PAT/Overload',    color: '#e67e22', desc: '' },
      { name: 'VPN NAT',         color: '#1abc9c', desc: '' },
      { name: 'Management',      color: '#95a5a6', desc: '' },
      { name: 'Voice/SIP',       color: '#f1c40f', desc: '' },
      { name: 'Sandbox',         color: '#e74c3c', desc: '' },
      { name: 'Reserved',        color: '#bdc3c7', desc: 'Gateway / Broadcast / Network' },
    ],
    status: [
      { name: 'Đang sử dụng', color: '#27ae60', desc: '' },
      { name: 'Chưa sử dụng', color: '#95a5a6', desc: '' },
      { name: 'Dự phòng',     color: '#e67e22', desc: '' },
      { name: 'Tạm ngưng',    color: '#e74c3c', desc: '' },
      { name: 'Hủy bỏ',       color: '#c0392b', desc: '' },
      { name: 'Kiểm thử',     color: '#f1c40f', desc: '' },
    ],
  },

  // ── Modal context ─────────────────────────────────────
  modalType: null,
  modalIdx : null,
};

/* ── Helpers ──────────────────────────────────────────── */

/** Lấy row data, tạo mới nếu chưa có */
function getRow(cidr, i) {
  if (!STATE.data[cidr]) STATE.data[cidr] = {};
  if (!STATE.data[cidr][i]) STATE.data[cidr][i] = { local:'', loc:'', unit:'', nat:'', service:'', status:'', note:'' };
  return STATE.data[cidr][i];
}

/** Đánh dấu ô đã sửa */
function markDirty(cidr, i) {
  if (!STATE.dirty[cidr]) STATE.dirty[cidr] = new Set();
  STATE.dirty[cidr].add(String(i));
  document.getElementById('unsaved-badge').classList.add('show');
}

/** Xóa dirty cho 1 dải */
function clearDirty(cidr) {
  STATE.dirty[cidr] = new Set();
  document.getElementById('unsaved-badge').classList.remove('show');
}

/** Lưu toàn bộ data vào localStorage */
function persistData() {
  try { localStorage.setItem('ipp_data', JSON.stringify(STATE.data)); } catch(e) {}
}

/** Lưu catalog vào localStorage */
function persistCatalog() {
  try { localStorage.setItem('ipp_catalog', JSON.stringify(STATE.catalog)); } catch(e) {}
}

/** Khởi tạo dữ liệu cho tất cả dải */
function initData() {
  // Load từ localStorage
  const savedData = localStorage.getItem('ipp_data');
  if (savedData) {
    try { Object.assign(STATE.data, JSON.parse(savedData)); } catch(e) {}
  }
  const savedCat = localStorage.getItem('ipp_catalog');
  if (savedCat) {
    try { Object.assign(STATE.catalog, JSON.parse(savedCat)); } catch(e) {}
  }

  // Khởi tạo từng dải
  CONFIG.RANGES.forEach(r => {
    if (!STATE.data[r.cidr]) STATE.data[r.cidr] = {};
    STATE.dirty[r.cidr] = new Set();

    for (let i = 0; i < 256; i++) {
      if (!STATE.data[r.cidr][i]) {
        const pre = CONFIG.PREFILL[i] || {};
        STATE.data[r.cidr][i] = {
          local  : '',
          loc    : r.loc,
          unit   : '',
          nat    : '',
          service: '',
          status : '',
          note   : '',
          ...pre,
        };
      }
    }
  });
}

/** Đếm số IP đã dùng trong 1 dải */
function countUsed(cidr) {
  let n = 0;
  for (let i = 0; i < 256; i++) {
    const d = STATE.data[cidr]?.[i];
    if (d && d.nat && d.nat !== 'Reserved') n++;
  }
  return n;
}

/** Đếm số IP reserved trong 1 dải */
function countReserved(cidr) {
  let n = 0;
  for (let i = 0; i < 256; i++) {
    const d = STATE.data[cidr]?.[i];
    if (d && d.nat === 'Reserved') n++;
  }
  return n;
}

/** Escape HTML */
function esc(s) {
  if (!s) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Toast helper */
function toast(msg, type = 'info') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast ' + type + ' show';
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 3000);
}