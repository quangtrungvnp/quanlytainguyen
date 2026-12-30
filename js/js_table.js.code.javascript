/* ═══════════════════════════════════════════════════════════
   table.js — Render bảng IP 256 dòng
   ✏️  Sửa file này khi thêm cột mới hoặc thay đổi hiển thị
═══════════════════════════════════════════════════════════ */

/* ── Build select: Vị trí ─────────────────────────────── */
function _buildLocSelect(val, range, octet) {
  const opts = CONFIG.LOCATIONS.map(loc =>
    `<option value="${loc}"${loc === val ? ' selected' : ''}>${loc}</option>`
  ).join('');
  return `<select class="cs" data-range="${range}" data-octet="${octet}" data-field="loc">
    <option value="">— Chọn —</option>${opts}
  </select>`;
}

/* ── Build select: Catalog (unit / nat / status) ─────── */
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
  let html = '', usedCount = 0, freeCount = 0, resCount = 0;

  for (let i = 0; i < 256; i++) {
    const d   = getRow(range, i);
    const ip  = `${range}.${i}`;
    const res  = isReserved(d.nat);
    const used = !isFree(d.nat) && !res;
    const free = isFree(d.nat) && !res;

    if (used) usedCount++;
    if (free) freeCount++;
    if (res)  resCount++;

    // ── Lọc theo filter ──
    if (filter === 'used'     && !used) continue;
    if (filter === 'free'     && !free) continue;
    if (filter === 'reserved' && !res)  continue;

    // ── Lọc theo search ──
    if (search) {
      const hay = [ip, d.local, d.loc, d.nat, d.service, d.unit, d.status, d.note]
        .join(' ').toLowerCase();
      if (!hay.includes(search)) continue;
    }

    const isDirty = STATE.dirty[range]?.has(String(i));
    const rowId   = `row-${range.replace(/\./g, '-')}-${i}`;

    // ── Xác định class row ──
    let trClass = rowClass(d.nat);
    if (isDirty) trClass += ' row-dirty';

    html += `
      <tr class="${trClass}" id="${rowId}">
        <td class="ip-num">${i}</td>
        <td class="ip-addr">${ip}</td>
        <td>${_buildLocSelect(d.loc || '', range, i)}</td>
        <td>
          <input class="ci local"
            value="${_esc(d.local)}"
            placeholder="10.x.x.x"
            data-range="${range}"
            data-octet="${i}"
            data-field="local">
        </td>
        <td>${_buildCatSelect('unit',   d.unit   || '', range, i, 'unit')}</td>
        <td>${_buildCatSelect('nat',    d.nat    || '', range, i, 'nat')}</td>
        <td>
          <input class="ci"
            value="${_esc(d.service)}"
            placeholder="Tên dịch vụ..."
            data-range="${range}"
            data-octet="${i}"
            data-field="service">
        </td>
        <td>${_buildCatSelect('status', d.status || '', range, i, 'status')}</td>
        <td>
          <input class="ci"
            value="${_esc(d.note)}"
            placeholder="Ghi chú..."
            data-range="${range}"
            data-octet="${i}"
            data-field="note">
        </td>
      </tr>`;
  }

  tbody.innerHTML = html ||
    `<tr><td colspan="9" style="text-align:center;padding:24px;color:#aaa;font-size:13px">
      Không có dữ liệu phù hợp với bộ lọc
    </td></tr>`;

  // ── Gắn event delegation ──
  // Xóa listener cũ trước khi gắn mới
  const newTbody = tbody.cloneNode(true);
  tbody.parentNode.replaceChild(newTbody, tbody);
  newTbody.addEventListener('change', _onCellChange);
  newTbody.addEventListener('input',  _onCellChange);

  // ── Cập nhật badges ──
  _updateRangeBadges(range, usedCount, freeCount, resCount);
  updateDashStats();
}

/* ── Cập nhật badge đã dùng / trống ─────────────────── */
function _updateRangeBadges(range, used, free, res) {
  const bu = document.getElementById('badge-used');
  const bf = document.getElementById('badge-free');
  const br = document.getElementById('badge-reserved');
  if (bu) bu.textContent = used + ' đã dùng';
  if (bf) bf.textContent = free + ' trống';
  if (br) br.textContent = res  + ' reserved';

  // Cập nhật nút filter: hiển thị số lượng
  document.querySelectorAll('.fbtn').forEach(btn => {
    const f = btn.dataset.filter;
    if (f === 'all')      btn.textContent = `Tất cả (256)`;
    if (f === 'used')     btn.textContent = `✅ Đã dùng (${used})`;
    if (f === 'free')     btn.textContent = `⬜ Còn trống (${free})`;
    if (f === 'reserved') btn.textContent = `🔒 Reserved (${res})`;
  });

  // Cập nhật dashboard table
  const k  = range.replace(/\./g, '-');
  const se = document.getElementById('sum-'  + k);
  const fe = document.getElementById('free-' + k);
  if (se) se.textContent = used;
  if (fe) fe.innerHTML   = `<span style="color:#27ae60;font-weight:700">${free}</span>`;
}

/* ── Xử lý thay đổi cell ─────────────────────────────── */
function _onCellChange(e) {
  const el = e.target;
  if (!el.dataset || !el.dataset.range) return;

  const { range, octet, field } = el.dataset;
  const val = el.value;

  // Cập nhật state
  getRow(range, octet)[field] = val;
  markDirty(range, octet);

  // Cập nhật class row (đổi màu nền theo NAT)
  const tr = document.getElementById(`row-${range.replace(/\./g, '-')}-${octet}`);
  if (tr) {
    const currentNat = getRow(range, octet).nat;
    tr.className = (rowClass(currentNat) + ' row-dirty').trim();
  }
}

/* ── Escape HTML ─────────────────────────────────────── */
function _esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/* ── Export CSV ──────────────────────────────────────── */
function exportCSV() {
  if (!STATE.currentRange) {
    UI.toast('Vui lòng chọn một dải IP trước!', 'warn');
    return;
  }
  const range  = STATE.currentRange;
  const BOM    = '\uFEFF';
  const header = 'STT,IP Public,Vị trí,IP Local,Đơn vị quản lý,Loại NAT,Dịch vụ,Trạng thái,Ghi chú\n';

  let rows = '';
  for (let i = 0; i < 256; i++) {
    const d = getRow(range, i);
    rows += [
      i,
      `${range}.${i}`,
      d.loc     || '',
      d.local   || '',
      d.unit    || '',
      d.nat     || '',
      d.service || '',
      d.status  || '',
      d.note    || '',
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',') + '\n';
  }

  const blob = new Blob([BOM + header + rows], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `IP_Planning_${range.replace(/\./g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  UI.toast('📥 Đã xuất CSV: ' + range + '.x', 'info');
}