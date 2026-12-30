/**
 * table.js — Render & xử lý bảng IP 256 dòng
 * ✏️  Sửa tại đây khi muốn thêm/bớt cột
 */

const TABLE = {

  /** Render toàn bộ bảng */
  render() {
    const cidr = STATE.currentRange;
    if (!cidr) return;

    const tbody = document.getElementById('ip-tbody');
    if (!tbody) return;

    let html = '', used = 0, free = 0, res = 0;

    for (let i = 0; i < 256; i++) {
      const d = getRow(cidr, i);
      const isRes  = d.nat === 'Reserved';
      const isUsed = !!d.nat && !isRes;
      const isFree = !d.nat;

      if (isUsed) used++;
      if (isFree) free++;
      if (isRes)  res++;

      // Lọc filter
      if (STATE.filter === 'used'     && !isUsed) continue;
      if (STATE.filter === 'free'     && !isFree) continue;
      if (STATE.filter === 'reserved' && !isRes)  continue;

      // Lọc search
      if (STATE.search) {
        const hay = [
          cidr + '.' + i, d.local, d.loc,
          d.unit, d.nat, d.service, d.status, d.note,
        ].join(' ').toLowerCase();
        if (!hay.includes(STATE.search)) continue;
      }

      const dirty  = STATE.dirty[cidr]?.has(String(i));
      const rowCls = this._rowClass(d.nat) + (dirty ? ' row-dirty' : '');

      html += `<tr class="${rowCls}" id="tr-${i}">
        <td class="ip-num">${i}</td>
        <td class="ip-addr">${cidr}.${i}</td>
        <td>${this._input('local', esc(d.local), cidr, i, 'local', '10.x.x.x')}</td>
        <td>${this._locSelect(d.loc || '', cidr, i)}</td>
        <td>${this._catSelect('unit',   d.unit   || '', cidr, i)}</td>
        <td>${this._catSelect('nat',    d.nat    || '', cidr, i)}</td>
        <td>${this._input('service', esc(d.service), cidr, i, 'service', 'Tên dịch vụ...')}</td>
        <td>${this._catSelect('status', d.status || '', cidr, i)}</td>
        <td>${this._input('note', esc(d.note), cidr, i, 'note', 'Ghi chú...')}</td>
      </tr>`;
    }

    tbody.innerHTML = html ||
      `<tr><td colspan="9" style="text-align:center;padding:24px;color:#aaa;font-size:13px">
        Không có dữ liệu phù hợp với bộ lọc
      </td></tr>`;

    this._updateBadges(used, free, res);
    DASHBOARD.updateStats();
    APP.updateNavBadge(cidr, used);
  },

  // ── Builders ──────────────────────────────────────────

  _input(cls, val, cidr, i, field, ph) {
    return `<input class="ci ${cls === 'local' ? 'local' : ''}"
      value="${val}"
      placeholder="${ph}"
      data-cidr="${cidr}" data-i="${i}" data-field="${field}"
      oninput="TABLE.onCell(this)">`;
  },

  _locSelect(val, cidr, i) {
    const locs = [...new Set(CONFIG.RANGES.map(r => r.loc))];
    const opts = locs.map(l =>
      `<option value="${l}"${l === val ? ' selected' : ''}>${l}</option>`
    ).join('');
    return `<select class="cs" data-cidr="${cidr}" data-i="${i}" data-field="loc" onchange="TABLE.onCell(this)">
      <option value="">— Chọn —</option>${opts}
    </select>`;
  },

  _catSelect(type, val, cidr, i) {
    const opts = STATE.catalog[type].map(c =>
      `<option value="${c.name}"${c.name === val ? ' selected' : ''}>${c.name}</option>`
    ).join('');
    return `<select class="cs" data-cidr="${cidr}" data-i="${i}" data-field="${type}" onchange="TABLE.onCell(this)">
      <option value="">— Chọn —</option>${opts}
    </select>`;
  },

  _rowClass(nat) {
    if (nat === 'Reserved') return 'row-reserved';
    if (nat)                return 'row-used';
    return '';
  },

  // ── Event handler ─────────────────────────────────────

  onCell(el) {
    const { cidr, i, field } = el.dataset;
    getRow(cidr, i)[field] = el.value;
    markDirty(cidr, i);

    // Cập nhật màu row
    const tr = document.getElementById('tr-' + i);
    if (tr) {
      const nat = getRow(cidr, i).nat;
      tr.className = (this._rowClass(nat) + ' row-dirty').trim();
    }
  },

  // ── Filter / Search ───────────────────────────────────

  setFilter(f, el) {
    STATE.filter = f;
    document.querySelectorAll('.fbtn').forEach(b => b.classList.remove('active'));
    el.classList.add('active');
    this.render();
  },

  setSearch(v) {
    STATE.search = v.toLowerCase();
    this.render();
  },

  // ── Badges ────────────────────────────────────────────

  _updateBadges(used, free, res) {
    const bu = document.getElementById('badge-used');
    const bf = document.getElementById('badge-free');
    const br = document.getElementById('badge-res');
    if (bu) bu.textContent = used + ' đã dùng';
    if (bf) bf.textContent = free + ' trống';
    if (br) br.textContent = res  + ' reserved';

    document.querySelectorAll('.fbtn').forEach(b => {
      const f = b.dataset.filter;
      if (f === 'all')      b.textContent = `Tất cả (256)`;
      if (f === 'used')     b.textContent = `✅ Đã dùng (${used})`;
      if (f === 'free')     b.textContent = `⬜ Còn trống (${free})`;
      if (f === 'reserved') b.textContent = `🔒 Reserved (${res})`;
      b.classList.toggle('active', f === STATE.filter);
    });
  },

  // ── Save ──────────────────────────────────────────────

  saveRange() {
    const cidr = STATE.currentRange;
    if (!cidr) return;
    clearDirty(cidr);
    persistData();
    this.render();
    DASHBOARD.render();
    APP.updateNavBadge(cidr, countUsed(cidr));
    toast('✅ Đã lưu dải ' + cidr + '.0/24', 'success');
  },

  // ── Export CSV ────────────────────────────────────────

  exportCSV() {
    const cidr = STATE.currentRange;
    if (!cidr) { toast('Vui lòng chọn dải IP!', 'warn'); return; }

    const BOM = '\uFEFF';
    const hdr = 'STT,IP Public,IP Local,Vị trí,Đơn vị quản lý,Loại NAT,Dịch vụ,Trạng thái,Ghi chú\n';
    let rows = '';

    for (let i = 0; i < 256; i++) {
      const d = getRow(cidr, i);
      rows += [
        i, `${cidr}.${i}`,
        d.local || '', d.loc || '', d.unit || '',
        d.nat || '', d.service || '', d.status || '', d.note || '',
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',') + '\n';
    }

    const blob = new Blob([BOM + hdr + rows], { type: 'text/csv;charset=utf-8;' });
    const a    = document.createElement('a');
    a.href     = URL.createObjectURL(blob);
    a.download = `IP_${cidr.replace(/\./g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
    toast('📥 Đã xuất CSV: ' + cidr + '.x', 'info');
  },
};