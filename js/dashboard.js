/**
 * dashboard.js — Dashboard & thống kê tổng quan
 */

const DASHBOARD = {

  render() {
    this.updateStats();
    this.renderTable();
  },

  /** Render bảng tổng quan các dải */
  renderTable() {
    const tbody = document.getElementById('dash-tbody');
    if (!tbody) return;

    if (!CONFIG || !CONFIG.RANGES || CONFIG.RANGES.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:20px;color:#aaa">
        Không có dữ liệu</td></tr>`;
      return;
    }

    tbody.innerHTML = CONFIG.RANGES.map((r, idx) => {
      const used = countUsed(r.cidr);
      const res  = countReserved(r.cidr);
      const free = 256 - used - res;

      return `<tr>
        <td>
          <span class="range-code"
            style="cursor:pointer"
            onclick="APP.showRange('${r.cidr}', ${idx})">
            ${r.cidr}.0/24
          </span>
        </td>
        <td>${r.loc || '—'}</td>
        <td>${r.idc || '—'}</td>
        <td style="text-align:center;font-weight:600">256</td>
        <td style="text-align:center">
          <span style="color:#1e8449;font-weight:700">${used}</span>
        </td>
        <td style="text-align:center">
          <span style="color:#27ae60;font-weight:700">${free}</span>
        </td>
        <td>
          <span class="status-dot"></span>
          <span style="color:#27ae60;font-weight:600">Active</span>
        </td>
      </tr>`;
    }).join('');
  },

  /** Cập nhật 4 stat cards */
  updateStats() {
    let totalUsed = 0, totalRes = 0;
    CONFIG.RANGES.forEach(r => {
      totalUsed += countUsed(r.cidr);
      totalRes  += countReserved(r.cidr);
    });
    const el1 = document.getElementById('dash-used');
    const el2 = document.getElementById('dash-res');
    if (el1) el1.textContent = totalUsed;
    if (el2) el2.textContent = totalRes;
  },

  refresh() {
    this.render();
    toast('🔄 Đã làm mới dashboard', 'info');
  },
};