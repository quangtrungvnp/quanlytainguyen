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

  // ══════════════════════════════════════════════════════
  //  IMPORT CSV
  // ══════════════════════════════════════════════════════

  /** Mở dialog import */
  openImport() {
    const cidr = STATE.currentRange;
    if (!cidr) { toast('Vui lòng chọn dải IP trước!', 'warn'); return; }
    document.getElementById('import-overlay').classList.add('open');
    document.getElementById('import-cidr-label').textContent = cidr + '.0/24';
    document.getElementById('import-file').value = '';
    document.getElementById('import-preview').innerHTML = '';
    document.getElementById('import-confirm-btn').style.display = 'none';
    TABLE._importData = null;
  },

  closeImport() {
    document.getElementById('import-overlay').classList.remove('open');
    TABLE._importData = null;
  },

  /** Đọc & preview file CSV */
  previewCSV(input) {
    const file = input.files[0];
    if (!file) return;
    if (!file.name.endsWith('.csv')) {
      toast('Vui lòng chọn file .csv!', 'warn'); return;
    }

    const reader = new FileReader();
    reader.onload = e => {
      try {
        const text   = e.target.result.replace(/^\uFEFF/, ''); // strip BOM
        const lines  = text.split('\n').filter(l => l.trim());
        const header = lines[0].split(',').map(h => h.replace(/"/g,'').trim().toLowerCase());

        // Map cột — linh hoạt theo tên cột
        const colMap = {
          stt     : header.indexOf('stt'),
          ip      : header.findIndex(h => h.includes('ip public') || h === 'ip'),
          local   : header.findIndex(h => h.includes('ip local') || h.includes('local')),
          loc     : header.findIndex(h => h.includes('vị trí') || h.includes('vi tri') || h.includes('location')),
          unit    : header.findIndex(h => h.includes('đơn vị') || h.includes('don vi') || h.includes('unit')),
          nat     : header.findIndex(h => h.includes('nat') || h.includes('loại nat')),
          service : header.findIndex(h => h.includes('dịch vụ') || h.includes('dich vu') || h.includes('service')),
          status  : header.findIndex(h => h.includes('trạng thái') || h.includes('trang thai') || h.includes('status')),
          note    : header.findIndex(h => h.includes('ghi chú') || h.includes('ghi chu') || h.includes('note')),
        };

        const parsed = [];
        const errors = [];

        for (let li = 1; li < lines.length; li++) {
          const cols = TABLE._parseCSVLine(lines[li]);
          const get  = idx => (idx >= 0 && cols[idx] !== undefined)
            ? cols[idx].replace(/^"|"$/g,'').trim() : '';

          const ipFull = get(colMap.ip);
          if (!ipFull) continue;

          // Lấy octet cuối
          const parts  = ipFull.split('.');
          const octet  = parseInt(parts[3] ?? get(colMap.stt));
          if (isNaN(octet) || octet < 0 || octet > 255) {
            errors.push(`Dòng ${li+1}: IP không hợp lệ "${ipFull}"`);
            continue;
          }

          parsed.push({
            octet,
            local  : get(colMap.local),
            loc    : get(colMap.loc),
            unit   : get(colMap.unit),
            nat    : get(colMap.nat),
            service: get(colMap.service),
            status : get(colMap.status),
            note   : get(colMap.note),
          });
        }

        TABLE._importData = parsed;

        // Render preview
        const prev = document.getElementById('import-preview');
        let html = `<div style="margin-bottom:8px;font-size:12px">
          <span style="color:#27ae60;font-weight:700">✅ ${parsed.length} dòng hợp lệ</span>
          ${errors.length ? `<span style="color:#e74c3c;margin-left:12px">⚠️ ${errors.length} lỗi</span>` : ''}
        </div>`;

        if (errors.length) {
          html += `<div style="background:#fdedec;border-radius:6px;padding:8px;font-size:11px;color:#922b21;margin-bottom:8px;max-height:80px;overflow-y:auto">
            ${errors.map(e => `<div>${e}</div>`).join('')}
          </div>`;
        }

        if (parsed.length > 0) {
          html += `<div style="overflow-x:auto;max-height:200px;overflow-y:auto">
            <table style="width:100%;border-collapse:collapse;font-size:11px">
              <thead>
                <tr style="background:#1a5fa8;color:#fff">
                  <th style="padding:5px 8px">IP</th>
                  <th style="padding:5px 8px">IP Local</th>
                  <th style="padding:5px 8px">Đơn vị</th>
                  <th style="padding:5px 8px">NAT</th>
                  <th style="padding:5px 8px">Dịch vụ</th>
                  <th style="padding:5px 8px">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                ${parsed.slice(0,20).map(row => `
                  <tr style="border-bottom:1px solid #f0f0f0">
                    <td style="padding:4px 8px;font-family:monospace;color:#1a5fa8">${STATE.currentRange}.${row.octet}</td>
                    <td style="padding:4px 8px;font-family:monospace;color:#27ae60">${row.local||'—'}</td>
                    <td style="padding:4px 8px">${row.unit||'—'}</td>
                    <td style="padding:4px 8px">${row.nat||'—'}</td>
                    <td style="padding:4px 8px">${row.service||'—'}</td>
                    <td style="padding:4px 8px">${row.status||'—'}</td>
                  </tr>`).join('')}
                ${parsed.length > 20 ? `<tr><td colspan="6" style="text-align:center;padding:6px;color:#aaa;font-size:11px">... và ${parsed.length-20} dòng nữa</td></tr>` : ''}
              </tbody>
            </table>
          </div>`;
          document.getElementById('import-confirm-btn').style.display = 'inline-flex';
        }

        prev.innerHTML = html;

      } catch(err) {
        toast('Lỗi đọc file: ' + err.message, 'error');
      }
    };
    reader.readAsText(file, 'UTF-8');
  },

  /** Parse 1 dòng CSV (xử lý dấu phẩy trong ngoặc kép) */
  _parseCSVLine(line) {
    const result = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQ = !inQ; }
      else if (ch === ',' && !inQ) { result.push(cur); cur = ''; }
      else { cur += ch; }
    }
    result.push(cur);
    return result;
  },

  /** Thực hiện import vào STATE */
  confirmImport() {
    const cidr = STATE.currentRange;
    if (!cidr || !TABLE._importData) return;

    const mode    = document.querySelector('input[name="import-mode"]:checked')?.value || 'merge';
    const data    = TABLE._importData;
    let   updated = 0;

    data.forEach(row => {
      const existing = getRow(cidr, row.octet);
      if (mode === 'overwrite') {
        // Ghi đè toàn bộ
        STATE.data[cidr][row.octet] = {
          local  : row.local   || '',
          loc    : row.loc     || existing.loc || '',
          unit   : row.unit    || '',
          nat    : row.nat     || '',
          service: row.service || '',
          status : row.status  || '',
          note   : row.note    || '',
        };
      } else {
        // Merge — chỉ ghi đè ô có giá trị
        if (row.local)   existing.local   = row.local;
        if (row.loc)     existing.loc     = row.loc;
        if (row.unit)    existing.unit    = row.unit;
        if (row.nat)     existing.nat     = row.nat;
        if (row.service) existing.service = row.service;
        if (row.status)  existing.status  = row.status;
        if (row.note)    existing.note    = row.note;
      }
      markDirty(cidr, row.octet);
      updated++;
    });

    persistData();
    TABLE.closeImport();
    TABLE.render();
    DASHBOARD.render();
    APP.updateNavBadge(cidr, countUsed(cidr));
    toast(`✅ Đã import ${updated} dòng vào ${cidr}.0/24`, 'success');
  },

  _importData: null,
};