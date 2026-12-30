/* ═══════════════════════════════════════════════════════════
   table.js — Render bảng IP 256 dòng
   ✏️  Sửa file này khi thêm cột mới hoặc thay đổi hiển thị
═══════════════════════════════════════════════════════════ */

/* ── Build select dropdowns ───────────────────────────── */
function _buildLocSelect(val, range, octet) {
  const opts = CONFIG.LOCATIONS.map(loc =>
    `<option value="${loc}"${loc === val ? ' selected' : ''}>${loc}</option>`
  ).join('');
  return `<select class="cs" data-range="${range}" data-octet="${octet}" data-field="loc">
    <option value="">— Chọn —</option>${opts}
  </select>`;
}

function _buildCatSelect(type, val, range, octet, field) {
  const opts = STATE.catalog[type].map(item =>
    `<option value="${item.name}"${item.name === val ? ' selected' : ''}>${item.name}</option>`
  ).join('');
  return `<select class="cs" data-range="${range}" data-octet="${octet}" data-field="${field}">
    <option value="">— Chọn —</option>${opts}
  </select>`;
}

/* ── Render toàn bộ bảng ─────────────────────────────── */
function renderTable() {
  const tbody = document.getElementById('ip-tbody');
  if (!tbody || !STATE.currentRange) return;

  const range  = STATE.currentRange;
  const filter = STATE.currentFilter;
  const search = STATE.currentSearch.toLowerCase();
  let html = '', usedCount = 0, freeCount = 0;

  for (let i = 0; i < 256; i++) {
    const d   = getRow(range, i);
    const ip  = `${range}.${i}`;
    const used = !isFree(d.nat) && !isReserved(d.nat);
    const res  = isReserved(d.nat);

    if (used) usedCount++;
    if (!used && !res) freeCount++;

    // Lọc theo filter
    if (filter === 'used'     && (!used || res)) continue;
    if (filter === 'free'     && (used  || res)) continue;
    if (filter === 'reserved' && !res)           continue;

    // Lọc theo search
    if (search) {
      const hay = [ip, d.local, d.loc, d.nat, d.service, d.unit, d.status, d.note]
        .join(' ').toLowerCase();
      if (!hay.includes(search)) continue;
    }

    const isDirty = STATE.dirty[range]?.has(String(i));
    const rowId   = `row-${range.replace(/\./g, '-')}-${i}`;

    html += `
      <tr class="${rowClass(d.nat)}${isDirty ? ' row-dirty' : ''}" id="${rowId}">
        <td class="ip-num">${i}</td>
        <td class="ip-addr">${ip}</td>
        <td>${_buildLocSelect(d.loc || '', range, i)}</td>
        <td>
          <input class="ci local" value="${_esc(d.local)}" placeholder="10.x.x.x"
            data-range="${range}" data-octet="${i}" data-field="local">
        </td>
        <td>${_buildCatSelect('unit',   d.unit   || '', range, i, 'unit')}</td>
        <td>${_buildCatSelect('nat',    d.nat    || '', range, i, 'nat')}</td>
        <td>
          <input class="ci" value="${_esc(d.service)}" placeholder="Tên dịch vụ..."
            data-range="${range}" data-octet="${i}" data-field="service">
        </td>
        <td>${_buildCatSelect('status', d.status || '', range, i, 'status')}</td>
        <td>
          <input class="ci" value="${_esc(d.note)}" placeholder="Ghi chú..."
            data-range="${range}" data-octet="${i}" data-field="note">
        </td>
      </tr>`;
  }

  tbody.innerHTML = html || `
    <tr><td colspan="9" style="text-align:center;padding:20px;color:#aaa">
      Không có dữ liệu phù hợp
    </td></tr>`;

  // Gắn event delegation cho toàn bộ tbody
  _bindTableEvents(tbody);

  // Cập nhật badge
  document.getElementById('badge-used').textContent = usedCount + ' đã dùng';
  document.getElementById('badge-free').textContent = freeCount + ' trống';

  // Cập nhật dashboard
  const k  = range.replace(/\./g, '-');
  const se = document.getElementById('sum-'  + k);
  const fe = document.getElementById('free-' + k);
  if (se) se.textContent = usedCount;
  if (fe) fe.innerHTML   = `<span style="color:#27ae60;font-weight:700">${freeCount}</span>`;
  updateDashStats();
}

/* ── Event delegation cho input / select ─────────────── */
function _bindTableEvents(tbody) {
  // Dùng event delegation — 1 listener cho toàn bảng
  tbody.addEventListener('change', _onCellChange);
  tbody.addEventListener('input',  _onCellChange);
}

function _onCellChange(e) {
  const el = e.target;
  if (!el.dataset.range) return;
  const { range, octet, field } = el.dataset;
  const val = el.value;

  getRow(range, octet)[field] = val;
  markDirty(range, octet);

  const tr = document.getElementById(`row-${range.replace(/\./g, '-')}-${octet}`);
  if (tr) {
    tr.className = rowClass(getRow(range, octet).nat) + ' row-dirty';
  }
}

/* ── Escape HTML ─────────────────────────────────────── */
function _esc(str) {
  return (str || '').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* ── Export CSV ──────────────────────────────────────── */
function exportCSV() {
  if (!STATE.currentRange) return;
  const range = STATE.currentRange;
  const BOM   = '\uFEFF';
  const header = 'STT,IP Public,Vị trí,IP Local,Đơn vị quản lý,Loại NAT,Dịch vụ,Trạng thái,Ghi chú\n';
  let rows = '';
  for (let i = 0; i < 256; i++) {
    const d = getRow(range, i);
    rows += [i, `${range}.${i}`, d.loc, d.local, d.unit, d.nat, d.service, d.status, d.note]
      .map(v => `"${(v || '').replace(/"/g, '""')}"`)
      .join(',') + '\n';
  }
  const blob = new Blob([BOM + header + rows], { type: 'text/csv;charset=utf-8;' });
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = `IP_${range.replace(/\./g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  UI.toast('📥 Đã xuất CSV: ' + range + '.x', 'info');
}